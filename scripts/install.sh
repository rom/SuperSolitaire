#!/usr/bin/env bash
# Installs Super Solitaire as a hardened systemd service.
#
# Usage: sudo scripts/install.sh [-b BINARY] [-p PORT] [-n] [-S] [-A]
#        sudo scripts/install.sh --uninstall
#   -b BINARY   server binary                       (default: ./bin/supersolitaire, see 'make build')
#   -p PORT     port written into a new /etc/supersolitaire/supersolitaire.json (default: 8080)
#   -n          do not enable/start the service
#   -S          skip the SELinux module
#   -A          skip the AppArmor profile
#   -h          this help
#
# What it does:
#   * creates the system user and group "supersolitaire"
#   * installs the binary to /usr/local/bin/supersolitaire (root owned, 0755)
#   * creates /etc/supersolitaire/supersolitaire.json (if absent) from configs/supersolitaire.json
#     with data-dir /var/lib/supersolitaire and listen 127.0.0.1, plus /etc/supersolitaire/tls
#   * creates /var/lib/supersolitaire (supersolitaire:supersolitaire, 0700)
#   * installs deploy/systemd/* (service + certificate reload path unit)
#   * loads the SELinux module (SELinux enabled and policy devel files present)
#     or the AppArmor profile (AppArmor enabled)
#   * enables and starts supersolitaire.service
# Configuration and data are kept on --uninstall.
set -euo pipefail

usage() { sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; }

root=$(cd "$(dirname "$0")/.." && pwd)
units=(supersolitaire.service supersolitaire-certs-reload.path supersolitaire-certs-reload.service)

if [ "${1:-}" = "--uninstall" ]; then
  [ "$(id -u)" -eq 0 ] || { echo "run as root (sudo)" >&2; exit 1; }
  systemctl disable --now supersolitaire.service supersolitaire-certs-reload.path 2>/dev/null || true
  for u in "${units[@]}"; do rm -f "/etc/systemd/system/$u"; done
  systemctl daemon-reload
  rm -f /usr/local/bin/supersolitaire
  rm -rf /usr/local/share/doc/supersolitaire
  if command -v semodule >/dev/null && grep -qw supersolitaire < <(semodule -l 2>/dev/null); then semodule -r supersolitaire || true; fi
  if [ -f /etc/apparmor.d/usr.local.bin.supersolitaire ]; then
    apparmor_parser -R /etc/apparmor.d/usr.local.bin.supersolitaire 2>/dev/null || true
    rm -f /etc/apparmor.d/usr.local.bin.supersolitaire
  fi
  echo "Uninstalled. Configuration (/etc/supersolitaire) and data (/var/lib/supersolitaire) were kept."
  exit 0
fi

bin=$root/bin/supersolitaire port=8080 start=1 selinux=1 apparmor=1
while getopts "b:p:nSAh" o; do
  case "$o" in
    b) bin=$OPTARG ;;
    p) port=$OPTARG ;;
    n) start=0 ;;
    S) selinux=0 ;;
    A) apparmor=0 ;;
    h) usage; exit 0 ;;
    *) usage >&2; exit 1 ;;
  esac
done
shift $((OPTIND - 1))
[ $# -eq 0 ] || { echo "unexpected argument: $1" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || { echo "run as root (sudo)" >&2; exit 1; }
[ -x "$bin" ] || { echo "binary $bin not found; run 'make build' first" >&2; exit 1; }
[[ "$port" =~ ^[0-9]+$ ]] && [ "$port" -ge 1 ] && [ "$port" -le 65535 ] || { echo "invalid port: $port" >&2; exit 1; }
command -v systemctl >/dev/null || { echo "systemd is required" >&2; exit 1; }

if ! getent group supersolitaire >/dev/null; then groupadd --system supersolitaire; fi
if ! id supersolitaire >/dev/null 2>&1; then
  useradd --system --gid supersolitaire --no-create-home --home-dir /var/lib/supersolitaire \
    --shell "$(command -v nologin || echo /bin/false)" --comment "Super Solitaire" supersolitaire
  echo "created system user supersolitaire"
fi

install -o root -g root -m 0755 "$bin" /usr/local/bin/supersolitaire
install -d -o root -g root -m 0755 /usr/local/share/doc/supersolitaire
for f in INSTALL.md SECURITY.md; do
  [ -f "$root/docs/$f" ] && install -m 0644 "$root/docs/$f" /usr/local/share/doc/supersolitaire/
done

install -d -o root -g supersolitaire -m 0750 /etc/supersolitaire
install -d -o root -g supersolitaire -m 0750 /etc/supersolitaire/tls
install -d -o supersolitaire -g supersolitaire -m 0700 /var/lib/supersolitaire
for f in /etc/supersolitaire/tls/*.pem; do
  [ -e "$f" ] || continue
  chown root:supersolitaire "$f"
  case "$f" in */ca.pem|*/fullchain.pem) chmod 0644 "$f" ;; *) chmod 0640 "$f" ;; esac
done
if [ ! -f /etc/supersolitaire/supersolitaire.json ]; then
  # the example config with production paths; TLS stays off until certificates exist
  /usr/local/bin/supersolitaire -config "$root/configs/supersolitaire.json" -data-dir /var/lib/supersolitaire \
    -listen 127.0.0.1 -port "$port" -tls-cert "" -tls-key "" -http-redirect-port 0 -acme-webroot "" \
    -web-dir "" -print-config > /etc/supersolitaire/supersolitaire.json.new
  chown root:supersolitaire /etc/supersolitaire/supersolitaire.json.new
  chmod 0640 /etc/supersolitaire/supersolitaire.json.new
  mv /etc/supersolitaire/supersolitaire.json.new /etc/supersolitaire/supersolitaire.json
  echo "created /etc/supersolitaire/supersolitaire.json"
fi
setpriv=()
command -v setpriv >/dev/null && setpriv=(setpriv --reuid=supersolitaire --regid=supersolitaire --init-groups --)
"${setpriv[@]}" /usr/local/bin/supersolitaire -config /etc/supersolitaire/supersolitaire.json -check-config

for u in "${units[@]}"; do install -m 0644 "$root/deploy/systemd/$u" "/etc/systemd/system/$u"; done

if [ "$selinux" -eq 1 ] && command -v selinuxenabled >/dev/null && selinuxenabled; then
  if [ -f /usr/share/selinux/devel/Makefile ]; then
    "$root/deploy/selinux/build.sh" "$port"
  else
    echo "SELinux is enabled but selinux-policy-devel is missing; supersolitaire runs without its own SELinux domain." >&2
  fi
elif [ "$apparmor" -eq 1 ] && [ -d /sys/kernel/security/apparmor ] && command -v apparmor_parser >/dev/null; then
  install -m 0644 "$root/deploy/apparmor/usr.local.bin.supersolitaire" /etc/apparmor.d/usr.local.bin.supersolitaire
  apparmor_parser -r /etc/apparmor.d/usr.local.bin.supersolitaire
  echo "AppArmor profile loaded (supersolitaire)"
fi

systemctl daemon-reload
if [ "$start" -eq 1 ]; then
  systemctl enable supersolitaire.service
  systemctl restart supersolitaire.service
  if [ -f /etc/supersolitaire/tls/fullchain.pem ]; then systemctl enable --now supersolitaire-certs-reload.path; fi
  systemctl --no-pager status supersolitaire.service | head -5 || true
fi
cat <<MSG

Installed. Next steps:
  * edit /etc/supersolitaire/supersolitaire.json and: systemctl restart supersolitaire
  * HTTPS: scripts/gen-selfsigned-cert.sh -o /etc/supersolitaire/tls -g supersolitaire
           or scripts/letsencrypt.sh -d your.host.name
  * security exposure report: systemd-analyze security supersolitaire.service
  * logs: journalctl -u supersolitaire -f
MSG
