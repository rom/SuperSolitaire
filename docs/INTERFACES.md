# Super Solitaire: client module interfaces

This file is the contract between the client modules in `web/js`. Every
module is a plain ES module (no build step, no npm dependencies at runtime);
the only vendored library is three.js (`web/vendor/three.module.min.js`,
imported as `../../vendor/three.module.min.js` relative to `web/js/render/`).

All art is procedural (Canvas 2D / SVG / WebGL generated at runtime), all
audio is synthesized with WebAudio. No image or audio files are shipped,
except `web/img/favicon.svg`.

Language: every user-visible string is either looked up with `t(key)` from
`web/js/i18n.js` or given as `{en: '...', sv: '...'}` objects (resolve with
`tr(obj)`). Swedish must be real, idiomatic Swedish.

Respect `prefers-reduced-motion` and the `reducedMotion` option where noted.

## Table units and cards

Cards: `{id: 'S1'..'C13' (+ '#2' suffix for the second deck), suit: 'S'|'H'|'D'|'C', rank: 1..13, faceUp: bool}`.
Red suits: H, D. Rank 1 = Ace, 11 = Jack, 12 = Queen, 13 = King.

The table is measured in *table units*: a card is `CARD_W = 1` wide and
`CARD_H = 1.4` high (`web/js/render/layout.js`). The layout produces a view
model that both renderers draw.

```js
// view model, produced by layout.js
vm = {
  width, height,                // table extent in units (origin top-left, y down)
  slots: [ {id, kind, x, y, w, h, label?, hint?, empty?: 'K'|'A'|'any'|'none'} ],
           // kind: 'stock'|'waste'|'foundation'|'tableau'|'cell'|'reserve'
  cards: [ {id, suit, rank, faceUp, x, y, z, pile, index,
            glow?: 'hint'|'select'|'target'|'bad', dim?: bool} ],
}
```

## Renderer (web/js/render/table2d.js, web/js/render/table3d.js)

```js
createTable2D(canvas, opts) / createTable3D(canvas, opts) -> renderer
opts = { deck, back, felt, accent, reducedMotion, maxDpr, quality }

renderer = {
  kind: '2d' | '3d',
  resize(),                          // read canvas.clientWidth/Height
  frame(dt),                         // called every animation frame
  setOptions(partialOpts),           // deck / back / felt / accent change
  setView(vm, {animate=true, duration=0.22, stagger=0}),
                                     // tween every card from its old to its new spot (by id);
                                     // flips animate when faceUp changes
  setDrag(ids | null, dx, dy),       // cards lifted and offset by (dx, dy) units
  toTable(clientX, clientY) -> {x, y} | null   // pointer -> table units
  fromTable(x, y) -> {x, y}          // table units -> client px (for popups)
  shake(ids), pulse(ids),            // invalid move / reward feedback
  destroy(),
}
```

## Card art (web/js/render/cardart.js)

```js
DECKS: [{id, name: {en, sv}}]      // >= 8 front designs
BACKS: [{id, name: {en, sv}}]      // >= 16 back designs
FELTS: [{id, name: {en, sv}, color}]  // table cloths
drawCardFace(ctx, card, deckId, w, h)   // into ctx at (0,0), rounded corners
drawCardBack(ctx, backId, w, h)
faceCanvas(card, deckId, pxWidth) -> HTMLCanvasElement (cached)
backCanvas(backId, pxWidth) -> HTMLCanvasElement (cached)
feltCanvas(feltId, w, h) -> HTMLCanvasElement (cached, tileable texture)
```

## Scenes (web/js/art/scenes.js)

```js
SCENES: [{id, name: {en, sv}, mood: 'day'|'dusk'|'night'}]
  // ids: bar, resort, lounge, livingroom, breakroom, cafe, beach
createScene(id, canvas, {night, seed, quality: 'low'|'medium'|'high', beat: () => 0..1})
  -> {resize(w, h, dpr), update(dt), render(), setQuality(q), destroy()}
sceneThumbnail(id, w, h) -> HTMLCanvasElement
```

## Characters and cinematics (web/js/art/characters.js, web/js/art/cinematics.js)

```js
ROSTER: [{id, name, title: {en, sv}, kind: 'host'|'guest'|'boss', scene, ...}]
characterForLevel(level) -> roster entry        // 1..40
createCharacter(id, {size}) -> {el, play(anim), setMood(m), say(text, ms), destroy()}
   // anim: 'idle'|'wave'|'cheer'|'clap'|'think'|'shrug'|'facepalm'|'dance'|'point'|'sip'|'shuffle'|'deal'
   // mood: 'neutral'|'happy'|'excited'|'sad'|'surprised'|'smug'|'worried'
portraitSVG(id, size) -> string

ENDINGS: [{id, name: {en, sv}}]   // exactly 40, one per level, all different
playCinematic(container, {type, level, ending?, title?, subtitle?, stats?, deck?, back?})
   -> Promise<void> (resolves when finished or skipped by click / key)
   // type: 'intro' | 'levelIntro' | 'levelWin' | 'levelLose' | 'bossIntro' | 'finale' | 'gameOver'
```

## Audio (web/js/audio/engine.js, music.js, sfx.js)

```js
audio() -> {unlock(), suspend(), resume(), setMusicVolume(0..1), setSfxVolume(0..1), setMuted(bool)}
playMusic(trackIndex 0..39 | 'title' | 'menu' | 'victory' | 'gameover')
stopMusic(fadeSec), getBeat() -> 0..1, TRACKS: [{id, name: {en, sv}, scene}]
sfx(name, {pan?, rate?, vel?})
  // names: click, hover, deal, flip, pickup, place, foundation, invalid, shuffle,
  //        stock, recycle, undo, hint, combo, levelup, win, lose, star, coin, whoosh, cheer, tick
```

## Engine (web/js/engine/*.js)

`rules.js` is a generic, data-driven solitaire engine; `variants.js` holds the
variant definitions; `campaign.js` the 40 levels, difficulties and the XP /
stamina / strength progression; `solver.js` hints, auto-moves and the demo
player.
