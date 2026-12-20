# Playing Super Solitaire

Super Solitaire runs in any modern browser: desktop, phone, tablet or a 4K
TV. Open the address of the server (for example <http://localhost:8080/>).
Everything is also explained in the game itself: press **F1** or choose
**Help** in the title menu or the pause menu.

## Main menu

| Entry | What it does |
|-------|--------------|
| **Continue** | resume the campaign in progress (saved in the browser) |
| **Campaign** | start a new 40-level campaign: enter a name and choose a difficulty |
| **Quick play** | play any of the 23 variants with any rules, as often as you like |
| **Top 10** | the best campaign runs on this server, per difficulty |
| **Settings** | language, difficulty, look, cards, sound and keys |
| **Help** | the built-in manual: basics, controls, every variant, rule options, campaign, scoring |
| **Demo** | watch the computer play; it also starts by itself when the title screen is left alone (`demo-idle-seconds`) |
| **Exit to arcade** | only shown inside the Arcade launcher |

The **flags** in the top right corner of the title screen switch the language
(English or Swedish) with one click. The same choice is under
**Settings → Game → Language**; both stay in sync and are remembered.

## Playing

- **Drag** a card, or a run of cards, onto another pile. Legal targets light up.
- **Tap / click** a card to send it to the best place it can go: a
  foundation first, then another column, then an empty column, then a free
  cell. Settings → Game → *Tap / click* switches to "tap to select, tap to
  place".
- **Tap the stock** to turn cards onto the waste (or to deal a row in Spider
  games). When the stock is empty and passes are left, tap it again to turn
  the waste over.
- **Undo**, **Hint**, **Finish** (shown when everything left can be played
  automatically) and **Redeal** (La Belle Lucie) are in the bottom bar.
- Cards that can never be needed in the tableau again go to the foundations
  by themselves (rule option *Auto-move to foundations*: safe / always / off).
- The **2D / 3D** button (or **V**) switches between the flat table and the 3D
  table at any time, also in the middle of a game.
- When no move is left, a dialog offers undo, restart or giving up.

## Variants

| Family | Variants |
|--------|----------|
| Klondike | Klondike, Vegas Klondike, Thumb and Pouch, Whitehead, Canfield |
| FreeCell | FreeCell, Baker's Game, Eight Off, Seahaven Towers |
| Spider | Spider (1, 2 or 4 suits), Spiderette, Scorpion |
| Yukon | Yukon, Russian Solitaire, Alaska |
| Forty Thieves | Forty Thieves, Lucas |
| Castles and fans | Beleaguered Castle, La Belle Lucie |
| Pairing and peaks | Golf, TriPeaks, Pyramid, Aces Up |

Rule options (per variant, remembered in the browser): cards per turn (1 or
3), passes through the stock (1, 2, 3, 4 or unlimited), scoring (standard,
Vegas, cumulative Vegas, none), what may fill an empty column (kings or any
card), taking cards back from foundations, number of free cells (1–6), Spider
suits (1, 2, 4), dealing onto empty columns in Spider, wrapping king/ace on
the Golf and TriPeaks discard pile, moving whole runs in Forty Thieves, and
the auto-move mode.

Quick play also lets you choose the venue and a **deal number**: the same
number always gives the same deal, so you can replay a game or challenge a
friend.

## The campaign

- 40 levels in seven venues (bar, resort, lounge, living room, break room,
  café, beach), each with its own host character, music and look. Every
  level ends with its own ending animation (40 in all).
- Levels 10, 20, 30 and 40 are **bosses**: night-time, on the clock, against
  the Card Shark, the High Roller, the Magician and finally the Grandmaster.
- You have three lives; a lost level costs one, a beaten boss gives one back
  (at most five).
- Every won level raises **XP** (ranks from Rookie to Grandmaster),
  **stamina** (more time and more undos) and **strength** (score multiplier
  and more hints).
- When the run ends (all lives lost, or level 40 won) the score is sent to
  the top 10 list of its difficulty.

### Difficulties

| | Hints | Undos | Clock | Winnable deals | Rule changes |
|-|-------|-------|-------|----------------|--------------|
| Super Easy | ∞ | ∞ | none | yes | draw one, unlimited passes, 1-suit Spider, an extra free cell, wrap in Golf |
| Easy | 12 | ∞ | bosses only | yes | draw one, at most 2 Spider suits |
| Normal | 6 | ∞ | bosses only | | the level's rules |
| Hard | 3 | 15 | every level | | draw three, 3 passes |
| Super Hard | 1 | 5 | tight | | draw three, 2 passes, no auto-moves |
| Insane | 0 | 0 | merciless | | one pass, 4-suit Spider, one free cell fewer |

## Controls

All keys can be changed in Settings → Keys.

| Action | Keys | Gamepad |
|--------|------|---------|
| Move the cursor | arrow keys | D-pad / left stick |
| Pick up / put down | Space, Enter | A |
| Send the card under the cursor to its best place | A | LB |
| Deal from the stock | D, 0 | B |
| Undo | Z, Backspace | X |
| Hint | H | Y |
| Finish automatically | E | RB |
| 2D / 3D | V | Select |
| Restart the deal | R | |
| Pause menu | Esc, P | Start |
| Help | F1, / | |
| Full screen | F | |
| Sound on / off | M | |

## Settings

- **Game:** language (English / Svenska), default difficulty, tap mode,
  animation speed, automatic finish, timer, host character, film sequences,
  left-handed layout, reset settings, clear progress.
- **Look:** 2D / 3D, venue (the level's or a fixed one), colour theme
  (classic green, royal blue, sunset, ocean, neon, noir, high contrast),
  accent colour, highlight colour, text size, graphics quality, reduced
  motion, full screen.
- **Cards:** card faces, card backs and table cloths.
- **Sound:** music and effects volume, mute.
- **Keys:** rebind every action (two keys each).

## Inside the Arcade launcher

The game detects the [Arcade launcher](https://github.com/rom/arcadelauncher)
and adds **Exit to arcade** to its menus. Holding **Esc** (or Select + Start
on a gamepad) also leaves. Finished campaign runs appear in the launcher's
hall of fame. See [INSTALL.md](INSTALL.md#arcade-launcher-integration).
