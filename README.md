# Super Solitaire

**Twenty-three solitaires. Seven venues. Forty levels. One deck.**
A solitaire collection for the browser with the look and feel of the
classic desktop card games, and a lot more around it:

- Klondike, FreeCell, Spider, Forty Thieves, Pyramid, TriPeaks and 17 other
  games, each with selectable rules.
- A 40-level campaign through a bar, a resort, a jazz lounge, a living room,
  an office break room, a Paris café and a beach.
- Animated hosts and bosses, and a different ending film for every level.
- 2D and 3D tables, a song for every level, English and Swedish.
- Runs on phones, tablets, desktops and 4K TVs.

The server is one hardened Go binary. Everything you see and hear is
generated in the browser: cards, characters, venues, music and sound effects.
There are no image or audio files.

<p align="center"><img src="docs/images/title.jpg" alt="Title screen in the bar, with language flags in the corner" width="900"></p>

| 2D table | 3D table |
|---|---|
| ![Klondike in 2D at the bar](docs/images/klondike-2d.jpg) | ![The same game switched to 3D](docs/images/klondike-3d.jpg) |
| ![FreeCell by the resort pool](docs/images/freecell-resort.jpg) | ![Spider in 3D on the beach at sunset](docs/images/spider-beach.jpg) |
| ![Pyramid in the Paris café](docs/images/pyramid-cafe.jpg) | ![TriPeaks in 3D in the jazz lounge](docs/images/tripeaks-lounge.jpg) |
| ![Beleaguered Castle in the living room](docs/images/castle-livingroom.jpg) | ![Golf in the office break room](docs/images/golf-breakroom.jpg) |

| Level intro | Boss intro |
|---|---|
| ![Level 2: the resort's host introduces Golf](docs/images/level-intro.jpg) | ![The final boss, Queen Regina of Patience, at level 40](docs/images/boss-intro.jpg) |
| ![Ending of level 14: Fireworks on the Beach](docs/images/ending.jpg) | ![The finale after level 40](docs/images/finale.jpg) |

<p align="center"><img src="docs/images/endings.jpg" alt="Nine of the forty level endings" width="900"><br><em>Nine of the forty ending animations</em></p>

<p align="center"><img src="docs/images/characters.jpg" alt="The cast: 7 hosts, 14 guests and 4 bosses" width="900"></p>

| Campaign map | Quick play | Hint |
|---|---|---|
| ![The 40 levels with XP, stamina and strength](docs/images/campaign-map.jpg) | ![Quick play: every variant and its rules](docs/images/quick-play.jpg) | ![A hint highlights the best move](docs/images/hint.jpg) |

| Top 10 (Swedish) | Help (Swedish) | Settings (Swedish) |
|---|---|---|
| ![Topp 10](docs/images/top10-sv.jpg) | ![Hjälp: varianter](docs/images/help-sv.jpg) | ![Inställningar: kort](docs/images/settings-sv.jpg) |

| Phone | Phone game | Demo on a 4K screen |
|---|---|---|
| <img src="docs/images/phone-title.jpg" alt="Title on a phone" width="220"> | <img src="docs/images/phone-game.jpg" alt="Klondike on a phone" width="220"> | ![Demo mode at 3840×2160](docs/images/demo-4k.jpg) |

## Features

- **23 games in 7 families**:
  - **Klondike:** Klondike, Vegas Klondike, Thumb and Pouch, Whitehead, Canfield
  - **FreeCell:** FreeCell, Baker's Game, Eight Off, Seahaven Towers
  - **Spider:** Spider, Spiderette, Scorpion
  - **Yukon:** Yukon, Russian Solitaire, Alaska
  - **Forty Thieves:** Forty Thieves, Lucas
  - **Builders:** Beleaguered Castle, La Belle Lucie
  - **Pairing:** Golf, TriPeaks, Pyramid, Aces Up
- **Rule options**, chosen per game:
  - Draw one or three cards, number of passes through the stock.
  - Standard, Vegas or cumulative Vegas scoring.
  - What may fill an empty column, and whether cards can be taken back from
    the foundations.
  - Number of free cells, Spider suits (1, 2 or 4), and wrapping K–A in Golf
    and TriPeaks.
  - Auto-move to the foundations.
  - Deals are numbered, so any deal can be replayed.
- **Campaign**:
  - 40 levels that cycle through the seven venues, each with its own host.
  - Bosses at levels 10, 20 and 30, and the Grandmaster at level 40.
  - Every level has its own **ending animation** and its own **music**.
  - Every won level raises your **XP**, **stamina** (more time and extra
    undos) and **strength** (a points multiplier and extra hints).
  - Three lives; each boss you beat gives one more.
- **Six difficulties**: Super easy, Easy, Normal, Hard, Super hard and
  Insane. They change the rules (draw count, passes, suits, cells), hints,
  undos and the clock. Super easy and Easy deals are checked by a solver to
  be winnable.
- **Characters**: 25 detailed SVG characters: 7 hosts, 14 guests and 4 bosses.
  They breathe, blink, look around, change mood, talk and gesture (deal,
  shuffle, cheer, clap, dance, facepalm, sip …). The host at the table reacts
  to your game.
- **Film sequences**: an intro, level and boss intros, 40 level endings, a
  finale and game over. Any of them can be skipped.
- **2D and 3D**: switch at any time with **V**. The 3D table (three.js) has
  real card thickness, shadows and 3D flips.
- **Looks**:
  - 12 card face designs, 21 card backs and 12 table cloths.
  - 7 colour themes, including high contrast, and a custom accent colour.
  - Text size, graphics quality, reduced motion and a left-handed layout.
- **Music and sound**: a synthesized track in the venue's style for each of
  the 40 levels:
  - **Bar:** blues and boogie
  - **Resort:** bossa and exotica
  - **Lounge:** jazz
  - **Living room:** cosy acoustic
  - **Break room:** lo-fi and funk
  - **Café:** musette and manouche
  - **Beach:** surf, reggae and ska

  There are also title, menu, victory and game-over themes, and 22 sound
  effects.
- **Hints, undo, auto-finish**, stuck detection and a demo mode that starts
  from the menu or after a minute of inactivity.
- **Top 10** per difficulty and overall, kept by the server.
- **Online help** with the rules of every game. Choose **English or Swedish**
  with one click on a flag in the top right corner, or in Settings.
- **Controls**:
  - Mouse and touch: drag, or tap to send a card to its best place.
  - Keyboard: every key can be remapped.
  - Gamepad.
- **Responsive**: from phones in portrait to 4K TVs.
- **Hardened server**:
  - Landlock, seccomp-bpf, capability dropping and no_new_privs.
  - Strict security headers and rate limiting.
  - systemd, SELinux and AppArmor profiles.

  See [docs/SECURITY.md](docs/SECURITY.md).
- **Arcade launcher**: plugs into
  [rom/arcadelauncher](https://github.com/rom/arcadelauncher). The launcher
  starts it and shows its hall of fame, and the game has an *Exit to arcade*
  entry in its menus.

## Quick start

You need Go 1.24 or newer and make. Node 18 or newer is only needed for the
JS tests and the screenshots.

```bash
make build
```

```bash
bin/supersolitaire -port 8080
```

Open <http://localhost:8080/>. Scores are stored in `./data`.

Every option can be set in three ways:

- on the command line;
- in a JSON config file: `-config configs/supersolitaire.json`;
- with `SUPERSOLITAIRE_*` environment variables.

For example, to change the port:

```bash
bin/supersolitaire -port 9000
```

```bash
SUPERSOLITAIRE_PORT=9000 bin/supersolitaire
```

`bin/supersolitaire -help` lists all options. `-print-config` prints the
effective configuration as JSON.

To serve HTTPS with a self-signed certificate:

```bash
scripts/gen-selfsigned-cert.sh -o tls
```

```bash
bin/supersolitaire -port 8443 -tls-cert tls/cert.pem -tls-key tls/key.pem
```

For Let's Encrypt, use `scripts/letsencrypt.sh`. To install as a hardened
systemd service, use `sudo scripts/install.sh` (or `make install`).

## Documentation

- [docs/INSTALL.md](docs/INSTALL.md): building, every configuration option,
  changing the port, systemd, HTTPS (self-signed and Let's Encrypt), reverse
  proxy, SELinux and AppArmor, the Arcade launcher and the HTTP API.
- [docs/USAGE.md](docs/USAGE.md): playing, controls, the games, rule
  options, campaign, difficulties and settings.
- [docs/DESIGN.md](docs/DESIGN.md): architecture, rules engine and solver,
  campaign, rendering, characters, audio and responsive design.
- [docs/INTERFACES.md](docs/INTERFACES.md): the client module contracts.
- [docs/SECURITY.md](docs/SECURITY.md): threat model and hardening layers.

## Arcade launcher

1. Add [`deploy/arcade/arcade-entry.json`](deploy/arcade/arcade-entry.json)
   to the launcher's `configs/arcade.json`.
2. Run the launcher's `scripts/build-games.sh supersolitaire`.

The launcher starts the game with `-listen`, `-port`, `-data-dir` and
`-trusted-proxies`, and reads `/api/scores?difficulty=all` for its hall of
fame. Inside the launcher, the menus offer *Exit to arcade*; holding Esc
also returns to the launcher.

## Layout

| Path | Contents |
|------|----------|
| `cmd/supersolitaire/` | main: flags, startup, signals |
| `internal/config/` | defaults, config file, environment, flags, validation |
| `internal/server/` | HTTP handlers, security headers, rate limiting |
| `internal/scores/` | the top 10 store |
| `internal/sandbox/` | Landlock, seccomp, capabilities |
| `web/` | the client (embedded into the binary) |
| `web/js/engine/` | rules engine, the 23 variants, solver, campaign |
| `web/js/render/` | layout, 2D and 3D tables, card art |
| `web/js/art/` | venues, characters, cinematics |
| `web/js/audio/` | synthesizer, composer, music, sound effects |
| `web/dev/` | preview pages for art and audio (served only with `-web-dir web`) |
| `deploy/` | systemd, SELinux, AppArmor, nginx, Arcade launcher entry |
| `scripts/` | certificates, install, screenshots |

## Tests

```bash
make test
```

This runs the Go tests with the race detector, and the rules, solver and
music tests with Node. `make screenshots` regenerates the images above.

## Licence

GPL-3.0, see [LICENSE](LICENSE). three.js (MIT) is vendored in
`web/vendor/` with its licence.
