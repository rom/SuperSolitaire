# Super Solitaire: design and architecture

## 1. Goals

- A solitaire collection with the look and feel of the classic desktop
  solitaire games, but richer: 23 variants with player-selectable rules, a
  40-level campaign, animated venues, illustrated characters, film sequences
  and an ending animation of its own for every level.
- Runs in any browser from a phone to a 4K TV, in 2D or 3D, in English and
  Swedish, with mouse, touch, keyboard or gamepad.
- One static Go binary with the whole client embedded, so installing means
  copying one file. No database, no external services.
- Hardened for a Linux server: it confines itself (Landlock, seccomp,
  capabilities, no_new_privs) on top of systemd, SELinux and AppArmor.
- Plays well standalone and inside the
  [Arcade launcher](https://github.com/rom/arcadelauncher).

## 2. Architecture

```
 browser ──HTTP(S)──▶ supersolitaire (Go)
                        ├─ static client  (web/, go:embed, gzip, ETag, immutable caching)
                        ├─ GET  /api/config   client defaults from flags / config file
                        ├─ GET  /api/scores   top 10 per difficulty
                        ├─ POST /api/scores   submit a finished campaign
                        └─ GET  /healthz
                     data-dir/scores.json   (atomic write, 0600)
```

The server knows nothing about card games beyond validating score entries.
All game logic, art and sound live in the browser client, written as plain
ES modules with no build step and no runtime dependencies except the
vendored three.js for the 3D table.

### Server (`cmd/`, `internal/`)

| Package | Role |
|---------|------|
| `cmd/supersolitaire` | flags, logging, startup order: config → listen → sandbox → serve; SIGHUP reloads the certificate, SIGTERM drains |
| `internal/config` | defaults < JSON file (`-config`) < `SUPERSOLITAIRE_*` environment < flags; strict validation; `-print-config`, `-check-config` |
| `internal/server` | HTTP handlers, security headers (CSP, COOP, CORP, nosniff, Permissions-Policy, HSTS on TLS), same-origin check for POST, per-IP rate limit, trusted-proxy aware client IP, gzip static files |
| `internal/scores` | the top 10 store: validation, plausibility limits, name sanitizing, atomic persistence |
| `internal/sandbox` | Landlock (read-only for config/TLS, read-write for the data dir), seccomp allow-list filter, dropping all capabilities, no_new_privs, optional uid/gid switch |
| `web` | `embed.FS` of the client |

### Client (`web/js`)

```
main.js            boot, frame loop, keyboard and gamepad routing
app.js             shared state: background scene, table renderers, overlays
settings.js        settings in localStorage, themes, key bindings
i18n.js            en / sv dictionaries (web/i18n/*.json) and {en, sv} objects
api.js, arcade.js  server API (with offline fallback), launcher integration
game.js            Match: one running game; input, clock, hints, undo, auto-moves, sound
ui/screens.js      title, campaign, level map, quick play, top 10, settings, pause, results
ui/help.js         the built-in online help
engine/            rules (generic engine), variants (data), solver, campaign
render/            layout (view model), table2d, table3d, tablecommon, cardart/*
art/               scenes + scene/*, characters + chars/*, cinematics + cine/*
audio/             engine, composer, instruments, music, sfx
```

The module contracts are in [INTERFACES.md](INTERFACES.md).

## 3. The rules engine

`engine/variants.js` describes every variant as data:

- decks, the number of tableau columns and how they are dealt (row by row,
  with a per-column face-down count), free cells, reserve, foundations, stock;
- **building rule** of the tableau (`alt-down`, `suit-down`, `any-down`,
  `color-down`, `notsuit-down`, `suit-updown`, `none`) and separately the rule
  for **moving runs** (`seq`; Spider builds in any suit but moves only
  same-suit runs);
- **move mode**: one card, ordered runs, FreeCell *supermoves* limited to
  (free cells + 1) × 2^(empty columns), or Yukon's "any face-up card with
  everything on it";
- foundation kind: suit-up from a base rank (Canfield sets the base with the
  first card and wraps), the up-or-down discard pile of Golf / TriPeaks,
  complete-run removal (Spider, Scorpion), Pyramid pairs adding to 13, the
  Aces Up discard rule;
- peaks layouts (TriPeaks, Pyramid) as positions with a cover graph.

`engine/rules.js` interprets these definitions: `newGame(variant, rules,
seed)` deals deterministically from a seeded PRNG (mulberry32), `canPick`,
`canDrop`, `apply(move)` (returns events for animation and sound),
`undo` (snapshot stack of card ids), auto-moves with the classic "safe to
foundation" test, stuck detection, auto-finish detection, and
serialization. The engine has no DOM dependency and is tested in Node
(`make jstest`): every variant deals each card exactly once, random play
conserves cards, undo restores positions exactly, saves round-trip, and the
solver's solutions replay to a win.

`engine/solver.js` rates moves with a heuristic (foundation moves, uncovering
face-down cards and the next cards the foundations need, emptying columns,
avoiding pointless shuffles) and runs a depth-first search with a canonical
position key (columns and cells are order-independent), forced safe
foundation moves and a node budget. It powers:

- **hints** (the best rated move, otherwise the stock);
- the **demo** (follow the solver's plan, else the best non-repeating move);
- **winnable deals** on Super Easy and Easy: candidate seeds are tried until
  the solver wins one.

## 4. Campaign and progression

`engine/campaign.js` defines the 40 levels (variant, rule overrides, name,
boss), the venue cycle (bar, resort, lounge, living room, break room, café,
beach), and the six difficulties. A difficulty adjusts rules (draw count,
passes, Spider suits, free cells, wrap, relaxed variants), hints, undos, the
clock (a multiple of the variant's par time, bosses always timed except on
Super Easy), and whether deals must be winnable.

Winning a level adds XP, stamina (+1, +2 more for bosses, +1 for a flawless
game) and strength (+1, +1 for beating par, +2 for bosses). Stamina extends
the clock by 1 % per point and grants an undo per 5 points; strength
multiplies level points by up to 2 and grants a hint per 4 points. Lives:
three, +1 per boss (max five). The run state is saved in localStorage after
every level; the finished run is posted to `/api/scores`.

## 5. Rendering

`render/layout.js` turns a state into a **view model**: table extent in card
units (a card is 1 × 1.4), slots with drop areas, and every card's position,
z order, face and glow. Columns are fanned and squeezed to the visible
height (face-down cards first), so the scale stays constant while columns
grow. Layout families: Klondike, FreeCell (cells + foundations top row),
Spider/Forty Thieves, Canfield (reserve), Beleaguered Castle (wings around a
foundation spine), La Belle Lucie (fans), Golf, TriPeaks and Pyramid.

Both renderers implement the same interface and are swapped at runtime:

- **table2d.js** draws with Canvas 2D: wooden rail, felt texture, slot
  emblems, shadows, glows, and tweened movement with arcs, flips and drag
  lift. Static layers are cached; idle frames cost nothing.
- **table3d.js** uses three.js: a perspective camera fitted to the table,
  cards as thin rounded boxes with face/back/edge materials and textures
  from the card art module, real shadows, lights, flips in 3D. Pointer input
  is mapped to table units by ray casting, so drag and drop work the same
  in both views.

`render/cardart.js` paints card faces (12 decks, including double-ended court
cards with 12 distinct characters per deck style), 21 backs and 12 cloths
procedurally, with an LRU cache sized by device pixels.

## 6. Venues, characters and cinematics

- `art/scenes.js` paints seven animated venues with Canvas 2D: static
  layers are baked on resize, only moving parts (water, fire, steam,
  people, neon) are drawn per frame. Boss levels use a night tint. The music
  beat drives subtle light pulses.
- `art/characters.js` builds layered SVG characters (hosts for each venue,
  guests and four bosses) driven by a rig: breathing, blinking, eye
  saccades, moods, lip shapes and keyframed gestures (deal, shuffle, cheer,
  clap, dance, facepalm, sip …). The venue's host stands next to the table
  and reacts to the game.
- `art/cinematics.js` plays the film sequences (intro, level intro, boss
  intro, level won / lost, finale, game over) and the 40 distinct level
  endings on a canvas with characters, particles and real card images.

## 7. Audio

Everything is synthesized with WebAudio: a composer writes the 40 level
tracks (a style family per venue: blues and boogie at the bar, bossa nova at
the resort, cool jazz in the lounge, cosy acoustic in the living room,
lo-fi in the break room, musette in the café, surf and calypso on the beach)
plus title, menu, victory and game-over cues, played by a look-ahead
sequencer through synthesized instruments, a compressor and a generated
reverb. Sound effects (deal, flip, place, shuffle riffle, foundation chime,
fanfares, applause …) are synthesized per play with small random variation.

## 8. Input and accessibility

- Pointer: drag with target highlighting; tap / click sends a card to its
  best place (or select-then-place mode); the stock is a button.
- Keyboard: a cursor ring moves between piles, Space picks up and puts down,
  every action is rebindable (two keys each), F1 help.
- Gamepad: standard mapping, with key repeat on the D-pad.
- Text size, high-contrast theme, reduced motion (also from the OS),
  left-handed layout, large-index deck, screen-reader labels on controls.

## 9. Responsive design

The root font size follows the viewport (`clamp(13px, …, 46px)`), so menus
scale from a phone to a 4K TV. The table always fits its area: the view
model is sized for the canvas aspect ratio, the renderers scale to fit, and
device pixel ratio is honoured up to the quality setting. On narrow screens
the HUD wraps, the quick-play list stacks, and the host character shrinks.

## 10. Arcade launcher integration

The launcher starts the binary with `-listen -port -data-dir
-trusted-proxies`, checks `/healthz`, frames the game and injects its bridge.
The game:

- sends `frame-ancestors` (rewritten by the launcher) and no
  `X-Frame-Options`;
- detects being framed (`arcade-mode auto`) and offers *Exit to arcade*,
  which posts the bridge's `exit` message; holding Esc works through the
  bridge as well;
- reads the gamepad itself (`nativeGamepad: true`) and its default keys match
  the catalog's `keys` map;
- reports finished runs with `POST /api/scores`, which the bridge turns into
  the launcher's "round over" and hall of fame refresh.

The catalog entry is [`deploy/arcade/arcade-entry.json`](../deploy/arcade/arcade-entry.json).

## 11. Security

See [SECURITY.md](SECURITY.md): threat model, input handling, headers, TLS,
the in-process sandbox, the systemd unit, the SELinux module and the
AppArmor profile.
