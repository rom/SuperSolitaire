// Super Solitaire: musical style data for the 40 level tracks and the themes.
//
// Pure data (no WebAudio); composer.js turns a style + seed into a score.
//
// Pattern notation, one character per step ('.' rest, '-' hold the previous
// note), one string per bar or per two bars (the bar index picks the half):
//
//   drums:  X accent, x normal, o soft, g ghost
//   bass:   R/r root (loud/soft), 3 third, 5 fifth, 6 major sixth, 7 seventh,
//           8 octave, Q fifth below, N next chord's root (anticipation),
//           A chromatic approach from below to the next root, B from above
//   comp:   C/c chord (accent/soft), b/f low root/fifth, B root + chord,
//           0-5 arpeggio (0 = low root, 1.. = voicing from the bottom),
//           D/d strum down, U/u strum up, x muted chuck
//   riffs:  X short stab, L long note
//   melody: x onset (pitches come from the composer)
//
// A step is a 16th note in 4/4 and 3/4 ({beats, sub: 4}); in 12/8 it is an
// eighth-note triplet ({beats: 4, sub: 3}).

export const VENUES = ['bar', 'resort', 'lounge', 'livingroom', 'breakroom', 'cafe', 'beach'];

/** Playable (and test-enforced) range of every pitched instrument, MIDI. */
export const INSTRUMENT_RANGES = {
  piano: [24, 100], honkytonk: [28, 96], lofipiano: [36, 96], rhodes: [36, 91], organ: [36, 96],
  vibes: [53, 89], marimba: [45, 96], glock: [72, 108], musicbox: [60, 100], celesta: [55, 100],
  nylon: [38, 86], steelgtr: [38, 88], jazzgtr: [38, 88], ukulele: [57, 86], surfgtr: [38, 88],
  lapsteel: [48, 88], accordion: [48, 93], melodica: [53, 89], harmonica: [57, 93],
  sax: [49, 84], trumpet: [54, 86], muted: [55, 86], trombone: [38, 72], flute: [60, 96],
  clarinet: [50, 91], whistle: [67, 96], violin: [55, 96], strings: [36, 90], steeldrum: [55, 91],
  clav: [43, 84], bass: [26, 60], ebass: [26, 62], synthbass: [24, 60],
};

/** Where a lead line lives on each instrument (inside INSTRUMENT_RANGES). */
export const LEAD_RANGE = {
  piano: [64, 86], honkytonk: [64, 86], lofipiano: [62, 81], rhodes: [62, 82], organ: [62, 84],
  vibes: [62, 86], marimba: [64, 88], glock: [76, 98], musicbox: [72, 96], celesta: [70, 94],
  nylon: [57, 79], steelgtr: [57, 79], jazzgtr: [57, 81], ukulele: [64, 84], surfgtr: [52, 76],
  lapsteel: [60, 81], accordion: [64, 86], melodica: [64, 86], harmonica: [64, 86],
  sax: [56, 77], trumpet: [62, 82], muted: [62, 81], trombone: [50, 67], flute: [72, 91],
  clarinet: [62, 84], whistle: [74, 93], violin: [64, 89], strings: [62, 84], steeldrum: [62, 86],
  clav: [60, 79],
};

// ---------------------------------------------------------------------------
// Melody rhythm cells
// ---------------------------------------------------------------------------

export const CELLS = {
  swing: {
    busy: ['x-x-x-x-x---x---', 'x---x-x-x-x-x---', '..x-x-x-x---x-x-', 'x-x---x-x-x-x---',
      'x--x--x-x---x---', '..x-x---x-x-x---', 'x-----x-x-x-x---', 'x---x---x-x-x-x-'],
    end: ['x-----------....', 'x---x-------....', 'x-x-x-------....', '..x-x-------....',
      'x-------x-------', 'x--x--x-----....'],
    cad: ['x-x-x-----------', 'x---------------', '..x-x-x---------', 'x-----x---------'],
    fill: ['x-x-x-x-x---....', '..x-x-x-x-x-x---', 'x-x-x-x-x-x-x---', '....x-x-x-x-x---'],
  },
  straight: {
    busy: ['x---x---x-x-x---', 'x-x-x---x---x---', 'x---x-x-x---x---', '..x-x---x---x---',
      'x-------x-x-x---', 'x--x--x---x-x---', 'x-x-x-x-x-------'],
    end: ['x-----------....', 'x---x-------....', 'x-------x-------', 'x---x---x-------'],
    cad: ['x---x---x-------', 'x---------------', 'x-------x-------'],
    fill: ['x-x-x-x-x---....', '..x-x-x-x-x-x---', 'x-x-x-x-x-x-x---'],
  },
  bossa: {
    busy: ['x--x--x---x-x---', '..x--x--x---x---', 'x-x--x--x-x-----', 'x---x--x--x-x---',
      '..x-x-x--x--x---', 'x--x---x--x-x---'],
    end: ['x--x--x---------', 'x-----------....', '..x--x----------', 'x---------x-----'],
    cad: ['x--x--x---------', 'x---------------', '..x-x--x--------'],
    fill: ['x-x-x--x--x-....', '..x-x-x-x--x----', 'x--x--x-x-x-x---'],
  },
  ballad: {
    busy: ['x---x--xx-------', 'x--x--x-x---x---', 'x-------x--x--x-', '....x-x-x-------',
      'x---x---x-x-x---', 'x-x-x-------x---'],
    end: ['x---------------', 'x-------x-------', 'x-----x---------'],
    cad: ['x---------------', 'x-------x-------', 'x--x--x---------'],
    fill: ['x-x-x-x-x-------', '....x-x-x-x-x---', 'x--x--x-x-x-----'],
  },
  funk: {
    busy: ['x-.x-.x---x-x---', '..x-x.x---x.x---', 'x--x-x----x-x---', '...x-x-x----x---',
      'x-x-..x-x-x-....'],
    end: ['x-----x---------', 'x-x---------....', '..x-x-----------', 'x-----------....'],
    cad: ['x---------------', 'x-x-x-----------'],
    fill: ['x.x.x.x.x-x-....', '..x.x.x-x.x-x---', 'x-x-x.x.x-......'],
  },
  reggae: {
    busy: ['..x-x-x-x---....', 'x---x-x---x-x---', '....x-x-x-x-x---', 'x--x--x-x-------',
      '..x-x---x-x-....'],
    end: ['x-----------....', 'x---x-------....', '..x-x-------....'],
    cad: ['x---x---x-------', 'x---------------'],
    fill: ['..x-x-x-x-x-....', 'x-x-x-x-x---....'],
  },
  waltz: {
    busy: ['x---x---x---', 'x-----x-x---', 'x-x-x---x---', '..x-x-x-x---', 'x---x-x-x-x-',
      'x-------x-x-'],
    end: ['x-----------', 'x-------x---', 'x---x-------'],
    cad: ['x-----------', 'x-x-x-------'],
    fill: ['x-x-x-x-x---', '..x-x-x-x-x-'],
  },
  twelve: {
    busy: ['x--x--x-xx--', 'x-xx--x--x--', '..xx-xx--x--', 'x--x-xx-----', 'x-----x-xx-x'],
    end: ['x-----------', 'x--x--x-----', 'x-----x-----'],
    cad: ['x-----------', 'x--x--x-----'],
    fill: ['x-xx-xx-xx--', '..xx-xx-xx-x'],
  },
};

// ---------------------------------------------------------------------------
// Drum sets: main (full replacement), alt (full replacement, B sections and
// bosses), fill (overrides lanes in the last bar of a section), crash.
// ---------------------------------------------------------------------------

export const DRUMSETS = {
  none: { main: {} },
  shuffle: {
    main: { kick: 'X.......x.......', snare: '....X.......X...', hat: 'x.o.x.o.x.o.x.o.', phat: '....x.......x...' },
    alt: { kick: 'X...x...X...x...', snare: '....X.....o.X...', ride: 'X.x.X.x.X.x.X.x.', phat: '....x.......x...' },
    fill: { snare: '....X...x.x.x.X.' },
    crash: true,
  },
  boogie: {
    main: { kick: 'X...x...X...x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.' },
    alt: { kick: 'X...x...X...x...', snare: '....X..o....X..o', ride: 'X.x.X.x.X.x.X.x.' },
    fill: { snare: '........x.x.X.X.' },
    crash: true,
  },
  slow12: {
    main: { kick: 'X.....x.....', snare: '...X.....X..', ride: 'xggxggxggxgg', phat: '...x.....x..' },
    alt: { kick: 'X.....x..x..', snare: '...X.....X..', ride: 'Xggxggxggxgg', phat: '...x.....x..' },
    fill: { snare: '......x.xxXX' },
    crash: true,
  },
  honky: {
    main: { kick: 'X.......X.......', snare: '....x.......x...', hat: '..x...x...x...x.' },
    alt: { kick: 'X.......X.......', snare: '....x.......x...', hat: '..x...x...x...x.', tamb: 'x.x.x.x.x.x.x.x.' },
    fill: { snare: '........x.x.x.x.' },
  },
  swing: {
    main: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', brush: 'x...x...x...x...', kick: 'g...g...g...g...' },
    alt: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', snare: '......o.......o.', kick: 'g.......g.....x.' },
    fill: { snare: '........x.x.X.o.' },
  },
  swingUp: {
    main: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', snare: '..o.....o..x....', kick: 'x.....x.......x.' },
    alt: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', snare: 'o..x..o...x.o..x', kick: 'x.......x..x....' },
    fill: { snare: 'x.x.x.x.X.x.X...', tomL: '..............X.' },
    crash: true,
  },
  ballad: {
    main: { brush: 'x.......x.......', ride: '....o.......o...', phat: '....g.......g...' },
    alt: { brush: 'x...x...x...x...', ride: 'o...o.o.o...o.o.', phat: '....g.......g...' },
  },
  jazzwaltz: {
    main: { ride: 'X...x.x.x...', phat: '....x...x...', kick: 'g...........', brush: 'x...........' },
    alt: { ride: 'X...x.x.x.x.', phat: '....x...x...', kick: 'g.......g...', snare: '......o.....' },
    fill: { snare: '....x.x.x.X.' },
  },
  modal: {
    main: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', kick: 'x.........x.....', snare: '......o.......o.' },
    alt: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', kick: 'x.....x...x.....', snare: '..o...o...o...o.' },
    fill: { snare: '......x.x.x.X.x.' },
    crash: true,
  },
  fourbeat: {
    main: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', kick: 'g...g...g...g...', rim: '............x...' },
    alt: { ride: 'X...x.x.X...x.x.', phat: '....x.......x...', kick: 'g...g...g...g...', snare: '......g.......o.' },
    fill: { snare: '........o.x.x.x.' },
  },
  bossa: {
    main: { kick: 'X..xx..xX..xx..x', rim: 'x..x..x...x..x....x..x..x..x....', shaker: 'xgxgxgxgxgxgxgxg' },
    alt: { kick: 'X..xx..xX..xx..x', rim: 'x..x..x...x..x....x..x..x..x....', shaker: 'xgxgxgxgxgxgxgxg', ride: 'x.x.x.x.x.x.x.x.' },
    fill: { rim: 'x..x..x...x.x.x.' },
  },
  exotica: {
    main: { bongoH: 'X.xgx.xgX.xgx.xg', bongoL: '......x.......x.', shaker: 'x.x.x.x.x.x.x.x.', kick: 'x.......x.......' },
    alt: { bongoH: 'X.xgx.xgX.xgx.xg', bongoL: '...x..x....x..x.', shaker: 'xgxgxgxgxgxgxgxg', kick: 'x.......x.......', congaL: 'x.......x.......' },
  },
  bossaSlow: {
    main: { kick: 'X..x....X..x....', rim: 'x..x..x...x..x..', shaker: '.x.x.x.x.x.x.x.x' },
    alt: { kick: 'X..x....X..x....', rim: 'x..x..x...x..x..', shaker: 'gxgxgxgxgxgxgxgx', ride: 'o.o.o.o.o.o.o.o.' },
  },
  beguine: {
    main: { kick: 'X.......x.......', congaH: '..x.x.x...x.x.x.', congaL: '......X.......X.', rim: 'x..x..x.....x...', shaker: 'xgxgxgxgxgxgxgxg' },
    alt: { kick: 'X.......x.......', congaH: '..x.x.x...x.x.x.', congaL: '......X.......X.', rim: 'x..x..x.....x...', ride: 'x.x.x.x.x.x.x.x.' },
    fill: { congaH: '........x.x.xxX.' },
  },
  samba: {
    main: { surdo: 'x...X...x...X...', kick: 'x..xx..xx..xx..x', tamborim: 'x.xx.x.xx.x.x.x.', shaker: 'XxxxXxxxXxxxXxxx', snare: 'g.gxg.gxg.gxg.gx' },
    alt: { surdo: 'x...X...x...X...', kick: 'x..xx..xx..xx..x', tamborim: 'x.xx.x.xx.xx.x.x', shaker: 'XxxxXxxxXxxxXxxx', snare: 'gxgxgxgXgxgxgxgX', cowbell: 'x..x..x...x..x..' },
    fill: { snare: 'x.x.x.x.xxxxXxXX' },
    crash: true,
  },
  lagoon: {
    main: { shaker: 'o..oo..oo..oo..o', congaH: '......x.......x.' },
    alt: { shaker: 'o..oo..oo..oo..o', congaH: '......x.......x.', congaL: 'x.......x.......', rim: 'x..x..x...x..x..' },
  },
  folkwaltz: {
    main: { kick: 'x...........', btap: '....x...x...', shaker: 'x.x.x.x.x.x.' },
    alt: { kick: 'x...........', btap: '....x...x...', shaker: 'xgxgxgxgxgxg', tamb: '....x...x...' },
  },
  folk: {
    main: { kick: 'x.......x.......', rim: '....x.......x...', shaker: 'x.x.x.x.x.x.x.x.' },
    alt: { kick: 'x.......x..x....', rim: '....x.......x...', shaker: 'xgxgxgxgxgxgxgxg', tamb: '....x.......x...' },
  },
  uke: {
    main: { kick: 'x.......x.......', snap: '....x.......x...', shaker: 'xgxgxgxgxgxgxgxg' },
    alt: { kick: 'x.....x.x.......', clap: '....x.......x...', shaker: 'xgxgxgxgxgxgxgxg', tamb: '..x...x...x...x.' },
  },
  cozy: {
    main: { kick: 'x.......x.......', btap: '....x.......x...', brush: 'x...x...x...x...' },
    alt: { kick: 'x.......x.......', btap: '....x.......x...', brush: 'x...x...x...x...', shaker: 'x.x.x.x.x.x.x.x.' },
  },
  lofi: {
    main: { lkick: 'X......x..X.....', lsnare: '....X.......X...', hat: 'x.x.x.x.x.x.x.g.', ohat: '..............x.' },
    alt: { lkick: 'X......x..X..x..', lsnare: '....X.......X...', hat: 'x.xgx.xgx.xgx.g.', ohat: '..............x.', shaker: '.x.x.x.x.x.x.x.x' },
    fill: { lsnare: '....X.......X.g.', lkick: 'X......x..x.x...' },
  },
  lofi2: {
    main: { lkick: 'X.....x...X..x..', lsnare: '....X.......X...', hat: 'x.xgx.xgx.xgx.xg' },
    alt: { lkick: 'X.....x...X..x..', lsnare: '....X.......X...', hat: 'x.xgx.xgx.xgx.xg', rim: '..........x.....' },
    fill: { lsnare: '....X.......X..g' },
  },
  muzak: {
    main: { kick: 'x..x....x..x....', rim: '..x..x....x..x..', hat: 'x.x.x.x.x.x.x.x.' },
    alt: { kick: 'x..x....x..x....', rim: '..x..x....x..x..', hat: 'x.x.x.x.x.x.x.x.', shaker: 'gxgxgxgxgxgxgxgx' },
  },
  funk: {
    main: { kick: 'X..x..x...X..x..', snare: '....X..g.g..X..g', hat: 'xgxgxgxgxgxgxgxg', ohat: '..............x.' },
    alt: { kick: 'X.x...x.X..x..x.', snare: '....X..g.g..X.gg', hat: 'XgxgXgxgXgxgXgxg', ohat: '......x.......x.' },
    fill: { snare: '....X..g.gxgXxXx' },
    crash: true,
  },
  easy: {
    main: { kick: 'X.......x.......', rim: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    alt: { kick: 'X.......x.x.....', rim: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', shaker: '.x.x.x.x.x.x.x.x' },
  },
  funkBoss: {
    main: { kick: 'X..x..x.X..x..x.', snare: '....X.......X...', clap: '....X.......X...', hat: 'XxXxXxXxXxXxXxXx', ohat: '..x...x...x...x.' },
    alt: { kick: 'X.xx..x.X..x.xx.', snare: '....X..o.o..X..o', clap: '....X.......X...', hat: 'XxXxXxXxXxXxXxXx', ohat: '..x...x...x...x.' },
    fill: { tomH: '........xx......', tomM: '..........xx....', tomL: '............xxxx' },
    crash: true,
  },
  musette: {
    main: { kick: 'x...........', btap: '....x...x...' },
    alt: { kick: 'x...........', btap: '....x...x...', brush: 'x...........' },
  },
  manouche: {
    main: { brush: 'x...x...x...x...', kick: 'g.......g.......' },
    alt: { brush: 'x...x...x...x...', kick: 'g.......g.......', btap: '....x.......x...' },
  },
  manoucheBoss: {
    main: { brush: 'x...x...x...x...', snare: '....x.......x...', kick: 'x.......x.......', ride: 'X...x.x.X...x.x.' },
    alt: { brush: 'x...x...x...x...', snare: '....X..o....X..o', kick: 'x.......x.......', ride: 'X...x.x.X...x.x.' },
    fill: { snare: 'x.x.x.x.x.x.X.X.' },
    crash: true,
  },
  chanson: {
    main: { brush: 'x.......x.......', btap: '....x.......x...' },
    alt: { brush: 'x...x...x...x...', btap: '....x.......x...' },
  },
  java: {
    main: { kick: 'x...........', btap: '....x...x...', tamb: '..x...x...x.' },
    alt: { kick: 'x...........', btap: '....x...x...', tamb: 'x.x.x.x.x.x.' },
  },
  surf: {
    main: { kick: 'X...X...X...X...', snare: '....X.......X...', ride: 'x.x.x.x.x.x.x.x.' },
    alt: { kick: 'X...X...X...X...', tomL: 'X.xxX.xxX.xxX.xx', snare: '....X.......X...' },
    fill: { tomH: '........xx......', tomM: '..........xx....', tomL: '............xxxx' },
    crash: true,
  },
  onedrop: {
    main: { kick: '........X.......', rim: '........X.......', hat: 'x.x.x.x.x.x.x.x.' },
    alt: { kick: 'X.......X.......', rim: '........X.......', hat: 'xgxgxgxgxgxgxgxg', ohat: '......x.........' },
    fill: { rim: '........X...x.x.' },
  },
  calypso: {
    main: { kick: 'X...x...X...x...', rim: '...x..x....x..x.', congaH: '..x...x...x...x.', congaL: 'x.......x.......', shaker: 'xgxgxgxgxgxgxgxg' },
    alt: { kick: 'X...x...X...x...', snare: '...x..x....x..x.', congaH: '..x.x.x...x.x.x.', congaL: 'x.......x.......', shaker: 'xgxgxgxgxgxgxgxg', cowbell: 'x...x...x...x...' },
    fill: { congaH: '........x.x.x.X.' },
  },
  hula: {
    main: { bongoH: 'x...x.x.x...x.x.', bongoL: '..x.......x.....', shaker: 'x.x.x.x.x.x.x.x.' },
    alt: { bongoH: 'x...x.x.x...x.x.', bongoL: '..x.......x.....', shaker: 'x.x.x.x.x.x.x.x.', kick: 'x.......x.......' },
  },
  ska: {
    main: { kick: 'X...x...X...x...', snare: '....X.......X...', hat: '..x...x...x...x.' },
    alt: { kick: 'X...x...X...x...', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', ohat: '..x...x...x...x.' },
    fill: { snare: '........x.x.xxXX' },
    crash: true,
  },
};

// ---------------------------------------------------------------------------
// Chord progressions. Each section is a list of bars; "A B" splits a bar.
// The tonic arrival is usually in bar 7 (of 8) or 15 (of 16), the last bar
// turns around.
// ---------------------------------------------------------------------------

const BLUES = [
  ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
  ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7 VI7', 'ii7 V7'],
  ['I7', 'IV7', 'I7', 'v7 I7', 'IV7', '#iv°7', 'I7', 'VI7', 'ii7', 'V7', 'I7 VI7', 'ii7 V7'],
  ['I7', 'IV7', 'I7', 'I7', 'IV7', '#iv°7', 'I7', 'I7', 'V7', 'IV7', 'I7 IV7', 'I7 V7'],
];
const MINOR_BLUES = [
  ['i7', 'i7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'i7', 'bVI7', 'V7', 'i7', 'V7'],
  ['i7', 'iv7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'i7', 'bVI7', 'V7', 'i7 iv7', 'i7 V7'],
  ['i7', 'iv7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'bVI7', 'iiø', 'V7', 'i7 bVI7', 'iiø V7'],
];

export const PROGS = {
  blues: { major: { H: BLUES, S: BLUES }, minor: { H: MINOR_BLUES, S: MINOR_BLUES } },
  country: {
    major: {
      A: [['I', 'I', 'IV', 'IV', 'I', 'V7', 'I', 'V7'], ['I', 'IV', 'V7', 'I', 'I', 'IV', 'I', 'V7'],
        ['I', 'I', 'II7', 'II7', 'V7', 'V7', 'I', 'V7']],
      B: [['IV', 'IV', 'I', 'I', 'II7', 'II7', 'V', 'V7'], ['IV', 'I', 'IV', 'I', 'VI7', 'II7', 'V', 'V7']],
    },
  },
  jazz: {
    major: {
      A: [['Imaj7 vi7', 'ii7 V7', 'iii7 VI7', 'ii7 V7', 'Imaj7', 'IV7', 'Imaj7 vi7', 'ii7 V7'],
        ['Imaj7', 'vi7', 'ii7', 'V7', 'iii7 VI7', 'ii7 V7', 'I6', 'ii7 V7'],
        ['Imaj7', 'I7', 'IVmaj7', 'iv7 bVII7', 'iii7 VI7', 'ii7 V7', 'I6', 'ii7 V7'],
        ['ii7', 'V7', 'Imaj7', 'VI7', 'ii7', 'V7', 'Imaj7 vi7', 'ii7 V7']],
      B: [['III7', 'III7', 'VI7', 'VI7', 'II7', 'II7', 'ii7', 'V7'],
        ['iv7', 'bVII7', 'Imaj7', 'vi7', 'ii7', 'V7', 'iii7 VI7', 'ii7 V7'],
        ['IVmaj7', 'iv7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'ii7 V7']],
    },
    minor: {
      A: [['i7', 'iv7', 'iiø', 'V7', 'i7', 'iv7', 'i7', 'iiø V7'],
        ['i6', 'i6', 'iiø', 'V7', 'i6', 'i6', 'iv7', 'iiø V7'],
        ['i7', 'i7', 'iv7', 'bVII7', 'bIIImaj7', 'bVImaj7', 'iiø V7', 'i7']],
      B: [['iv7', 'iv7', 'i7', 'i7', 'bVI7', 'V7', 'i7', 'iiø V7'],
        ['bIIImaj7', 'bVImaj7', 'iiø', 'V7', 'i7', 'iv7', 'bVI7', 'V7']],
    },
  },
  modal: {
    minor: { A: [['i7', 'i7', 'i7', 'i7', 'i7', 'i7', 'i7', 'i7']], B: [['bii7', 'bii7', 'bii7', 'bii7', 'bii7', 'bii7', 'bii7', 'bii7']] },
  },
  jazzwaltz: {
    major: {
      A: [['Imaj7', 'Imaj7', 'vi7', 'vi7', 'ii7', 'ii7', 'V7', 'V7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'Imaj7', 'ii7', 'V7'],
        ['Imaj7', 'vi7', 'ii7', 'V7', 'Imaj7', 'vi7', 'II7', 'V7', 'IVmaj7', 'iv7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'V7']],
      B: [['IVmaj7', 'IVmaj7', 'iv7', 'bVII7', 'iii7', 'VI7', 'II7', 'V7', 'IVmaj7', 'IVmaj7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'V7']],
    },
    minor: {
      A: [['i7', 'i7', 'iv7', 'iv7', 'bVII7', 'bVII7', 'bIIImaj7', 'bIIImaj7', 'bVImaj7', 'bVImaj7', 'iiø', 'V7', 'i7', 'i7', 'iiø', 'V7']],
      B: [['iv7', 'iv7', 'i7', 'i7', 'bVI7', 'bVI7', 'V7', 'V7', 'iv7', 'iv7', 'i7', 'bVI7', 'iiø', 'V7', 'i7', 'V7']],
    },
  },
  bossa: {
    major: {
      A: [['Imaj7', 'Imaj7', 'II7', 'II7', 'ii7', 'bII7', 'Imaj7', 'ii7 V7'],
        ['Imaj7', 'vi7', 'ii7', 'V7', 'Imaj7', 'IV7', 'iii7 VI7', 'ii7 V7'],
        ['Imaj7', 'I6', 'ii7', 'V7', 'iii7', 'VI7', 'Imaj7', 'ii7 V7']],
      B: [['IVmaj7', 'IVmaj7', 'iv7', 'bVII7', 'iii7', 'VI7', 'ii7', 'V7'],
        ['bIImaj7', 'bIImaj7', 'vi7', 'II7', 'ii7', 'V7', 'ii7', 'V7']],
    },
    minor: {
      A: [['i7', 'i7', 'iv7', 'iv7', 'iiø', 'V7', 'i7', 'iiø V7'],
        ['i6', 'iv7', 'bVII7', 'bIIImaj7', 'bVImaj7', 'iiø V7', 'i6', 'V7']],
      B: [['bVImaj7', 'bVImaj7', 'iv7', 'iv7', 'bIImaj7', 'bIImaj7', 'iiø', 'V7']],
    },
  },
  exotica: {
    minor: {
      A: [['i', 'i', 'iv', 'i', 'bVI7', 'V7', 'i', 'V7'], ['i', 'bVI', 'iv', 'V7', 'i', 'bVI', 'i', 'V7']],
      B: [['bVII', 'bIII', 'iv', 'i', 'bVI', 'bVI', 'iiø', 'V7']],
    },
  },
  beguine: {
    major: {
      A: [['I', 'I', 'I6', 'vi7', 'ii7', 'V7', 'I', 'V7'], ['I', 'IV', 'ii7', 'V7', 'I', 'vi7', 'I6', 'V7']],
      B: [['IV', 'iv6', 'I', 'VI7', 'II7', 'II7', 'ii7', 'V7']],
    },
  },
  samba: {
    minor: {
      A: [['i7', 'iv7', 'bVII7', 'bIIImaj7', 'bVImaj7', 'iiø', 'V7', 'i7'], ['i7', 'i7', 'iv7', 'iv7', 'V7', 'V7', 'i7', 'V7']],
      B: [['bVImaj7', 'bVImaj7', 'iv7', 'iv7', 'i7', 'i7', 'iiø', 'V7']],
    },
  },
  folk: {
    major: {
      A: [['I', 'V', 'vi', 'IV', 'I', 'IV', 'I', 'V'], ['I', 'vi', 'IV', 'V', 'I', 'vi', 'I', 'V7'],
        ['I', 'IV', 'I', 'V', 'vi', 'IV', 'I', 'V']],
      B: [['IV', 'V', 'iii', 'vi', 'IV', 'V', 'IV', 'V'], ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'ii', 'V7']],
    },
    minor: {
      A: [['i', 'bVI', 'bIII', 'bVII', 'i', 'bVI', 'i', 'V'], ['i', 'iv', 'bVII', 'bIII', 'bVI', 'iv', 'i', 'V7']],
      B: [['bVI', 'bVII', 'i', 'i', 'iv', 'bVII', 'bIII', 'V']],
    },
  },
  waltz: {
    major: {
      A: [['I', 'I', 'IV', 'I', 'vi', 'ii', 'V7', 'V7', 'I', 'I', 'IV', 'iv', 'I', 'V7', 'I', 'I'],
        ['I', 'vi', 'ii', 'V7', 'I', 'vi', 'ii', 'V7', 'IV', 'IV', 'I', 'vi', 'ii', 'V7', 'I', 'V7'],
        ['I', 'IV', 'I', 'V', 'I', 'IV', 'V7', 'V7', 'I', 'IV', 'I', 'vi', 'ii', 'V7', 'I', 'I']],
      B: [['IV', 'IV', 'I', 'I', 'II7', 'II7', 'V', 'V7', 'IV', 'iv', 'I', 'vi', 'II7', 'V7', 'I', 'V7'],
        ['vi', 'vi', 'iii', 'iii', 'IV', 'IV', 'V7', 'V7', 'vi', 'vi', 'II7', 'II7', 'IV', 'V7', 'I', 'V7']],
    },
    minor: {
      A: [['i', 'i', 'iv', 'iv', 'i', 'i', 'V7', 'V7', 'i', 'I7', 'iv', 'iv', 'i', 'V7', 'i', 'V7'],
        ['i', 'iv', 'V7', 'i', 'i', 'iv', 'V7', 'V7', 'bVI', 'iv', 'i', 'bVI', 'iiø', 'V7', 'i', 'i']],
      B: [['bVI', 'bVI', 'bIII', 'bIII', 'iv', 'iv', 'V7', 'V7', 'bVI', 'bVI', 'i', 'i', 'iiø', 'V7', 'i', 'V7'],
        ['bIII', 'bVII', 'bIII', 'bIII', 'iv', 'i', 'V7', 'V7', 'iv', 'iv', 'i', 'bVI', 'iiø', 'V7', 'i', 'V7']],
    },
  },
  musette: {
    major: {
      A: [['I', 'I', 'I', 'V7', 'V7', 'V7', 'V7', 'I', 'I', 'I', 'I7', 'IV', 'IV', 'V7', 'I', 'V7'],
        ['I', 'I', 'VI7', 'VI7', 'ii', 'V7', 'V7', 'I', 'I', 'I7', 'IV', 'iv', 'I', 'V7', 'I', 'I']],
      B: [['IV', 'IV', 'I', 'I', 'V7', 'V7', 'I', 'I', 'IV', 'iv', 'I', 'VI7', 'II7', 'V7', 'I', 'V7']],
    },
  },
  ballad: {
    major: {
      A: [['I', 'iii', 'vi', 'IV', 'I', 'IV', 'I', 'V'], ['Imaj7', 'IVmaj7', 'iii7', 'vi7', 'ii7', 'V7', 'Imaj7', 'V7'],
        ['I', 'vi', 'IV', 'V', 'I', 'vi', 'ii7 V7', 'I']],
      B: [['vi', 'iii', 'IV', 'I', 'ii', 'V', 'IV', 'V'], ['IVmaj7', 'V7', 'iii7', 'vi7', 'ii7', 'iii7', 'IVmaj7', 'V7']],
    },
    minor: {
      A: [['i', 'bVI', 'bIII', 'bVII', 'i', 'bVI', 'i', 'V'], ['i', 'iv', 'bVII', 'bIIImaj7', 'bVImaj7', 'iiø V7', 'i', 'V7']],
      B: [['bVI', 'bVII', 'i', 'i', 'iv', 'bVII', 'bIII', 'V']],
    },
  },
  lofi: {
    major: {
      A: [['IVmaj7', 'iii7', 'ii9', 'Imaj7', 'IVmaj7', 'iii7 VI7', 'Imaj7', 'V9'],
        ['ii9', 'V9', 'Imaj7', 'vi7', 'ii9', 'V9', 'Imaj7', 'VI7']],
      B: [['IVmaj7', 'IVmaj7', 'iii7', 'vi7', 'ii9', 'ii9', 'V9', 'V9']],
    },
    minor: {
      A: [['i9', 'iv9', 'bVIImaj7', 'bIIImaj7', 'bVImaj7', 'iiø V7', 'i9', 'V7'],
        ['i9', 'i9', 'iv9', 'iv9', 'bVImaj7', 'V7', 'i9', 'V7']],
      B: [['bVImaj7', 'bVImaj7', 'bVIImaj7', 'bIIImaj7', 'iv9', 'iv9', 'V7', 'V7']],
    },
  },
  muzak: {
    major: {
      A: [['Imaj7', 'IV7', 'iii7', 'vi7', 'ii7', 'V7', 'I6', 'V7'], ['Imaj7', 'vi7', 'ii7', 'V7', 'Imaj7', 'vi7', 'Imaj7', 'V7']],
      B: [['IVmaj7', 'iv6', 'iii7', 'VI7', 'ii7', 'V7', 'ii7', 'V7']],
    },
  },
  funk: {
    minor: {
      A: [['i7', 'IV7', 'i7', 'IV7', 'i7', 'IV7', 'i7', 'IV7'], ['i7', 'i7', 'IV7', 'IV7', 'i7', 'i7', 'bVII7', 'IV7']],
      B: [['bVIImaj7', 'bVIImaj7', 'bIIImaj7', 'bIIImaj7', 'bVImaj7', 'bVImaj7', 'V7', 'V7']],
    },
    major: {
      A: [['Imaj7', 'IVmaj7', 'Imaj7', 'IVmaj7', 'iii7', 'vi7', 'ii7', 'V7'], ['I7', 'IV7', 'I7', 'IV7', 'I7', 'IV7', 'ii7', 'V7']],
      B: [['IVmaj7', 'iii7', 'ii7', 'Imaj7', 'IVmaj7', 'iii7', 'ii7', 'V7']],
    },
  },
  manouche: {
    minor: {
      A: [['i6', 'i6', 'iv6', 'iv6', 'iiø', 'V7', 'i6', 'iiø V7'], ['i6', 'i6', 'i6', 'I7', 'iv6', 'iv6', 'V7', 'i6']],
      B: [['iv6', 'iv6', 'i6', 'i6', 'bVI7', 'V7', 'i6', 'V7']],
    },
    major: {
      A: [['I6', 'I6', 'VI7', 'VI7', 'ii7', 'V7', 'I6', 'ii7 V7'], ['I6', 'vi7', 'ii7', 'V7', 'I6', 'VI7', 'II7 V7', 'I6']],
      B: [['I7', 'I7', 'IV6', 'IV6', 'II7', 'II7', 'ii7', 'V7']],
    },
  },
  chanson: {
    major: {
      A: [['I', 'vi', 'ii', 'V7', 'I', 'vi', 'I', 'V7'], ['I', 'I7', 'IV', 'iv', 'I', 'VI7', 'II7 V7', 'I']],
      B: [['IV', 'V7', 'iii', 'vi', 'ii', 'V7', 'IV', 'V7']],
    },
    minor: {
      A: [['i', 'iv', 'V7', 'i', 'i', 'iv', 'i', 'V7']],
      B: [['bVI', 'bIII', 'iv', 'i', 'bVI', 'V7', 'i', 'V7']],
    },
  },
  surf: {
    minor: {
      A: [['i', 'bVII', 'bVI', 'V', 'i', 'bVII', 'i', 'V'], ['i', 'i', 'iv', 'iv', 'bVI', 'V', 'i', 'V']],
      B: [['iv', 'iv', 'i', 'i', 'bVI', 'V', 'bVI', 'V']],
    },
    major: {
      A: [['I', 'I', 'IV', 'IV', 'V', 'IV', 'I', 'V'], ['I', 'vi', 'IV', 'V', 'I', 'vi', 'I', 'V']],
      B: [['IV', 'IV', 'I', 'I', 'II7', 'II7', 'IV', 'V']],
    },
  },
  reggae: {
    major: {
      A: [['I', 'IV', 'I', 'V', 'I', 'IV', 'I', 'V'], ['I', 'V', 'vi', 'IV', 'I', 'V', 'I', 'IV']],
      B: [['IV', 'I', 'IV', 'V', 'IV', 'I', 'ii', 'V']],
    },
    minor: {
      A: [['i', 'iv', 'i', 'bVII', 'i', 'iv', 'i', 'bVII'], ['i', 'bVII', 'bVI', 'bVII', 'i', 'bVII', 'i', 'V']],
      B: [['iv', 'iv', 'i', 'i', 'bVI', 'bVII', 'iv', 'V']],
    },
  },
  calypso: {
    major: {
      A: [['I', 'IV', 'V7', 'I', 'I', 'IV', 'V7 I', 'V7'], ['I', 'I', 'V7', 'V7', 'V7', 'V7', 'I', 'V7']],
      B: [['IV', 'IV', 'I', 'I', 'V7', 'V7', 'I', 'V7'], ['IV', 'iv', 'I', 'VI7', 'II7', 'V7', 'I', 'V7']],
    },
  },
  hula: {
    major: {
      A: [['I', 'I', 'II7', 'II7', 'V7', 'V7', 'I', 'V7'], ['I', 'I6', 'II7', 'V7', 'I', 'VI7', 'II7 V7', 'I']],
      B: [['IV', 'IV', 'I', 'VI7', 'II7', 'V7', 'I', 'V7']],
    },
  },
  ska: {
    major: {
      A: [['I', 'vi', 'IV', 'V', 'I', 'vi', 'I', 'V7'], ['I', 'I', 'IV', 'V7', 'I', 'IV', 'I', 'V7']],
      B: [['IV', 'I', 'IV', 'V', 'ii', 'V7', 'I', 'V7']],
    },
  },
};

// ---------------------------------------------------------------------------
// Phrase plans: one token per two bars (see composer.js).
// ---------------------------------------------------------------------------

export const PLANS = {
  A8: ['M', 'm', 'N', 'C'],
  B8: ['N', 'n', 'M', 'H'],
  A8call: ['M', 'R', 'm', 'C'],
  B8call: ['N', 'R', 'n', 'H'],
  A16: ['M', 'm', 'N', 'H', 'M', 'm', 'N', 'C'],
  B16: ['N', 'n', 'M', 'H', 'N', 'n', 'M', 'C'],
  blues: ['M', 'R', 'm', 'R', 'N', 'C'],
  bluesSolo: ['N', 'n', 'M', 'm', 'N', 'C'],
};

// ---------------------------------------------------------------------------
// Family defaults and the 40 level tracks
// ---------------------------------------------------------------------------

const FAMILY = {
  bar: {
    styleName: { en: 'Blues & boogie', sv: 'Blues och boogie' },
    meter: { beats: 4, sub: 4 }, swing: 0.9, mode: 'major', scale: { major: 'blues', minor: 'dorian' },
    prog: 'blues', form: ['H', 'H', 'S'], plans: { H: 'blues', S: 'bluesSolo' },
    cells: 'swing', keys: [7, 9, 2, 0, 4, 5, 10],
    bass: { inst: 'bass', pats: ['R---3---5---6---8---6---5---3---'], vol: 0.8 },
    comp: { inst: 'piano', lo: 55, hi: 74, voices: 4, pats: ['....C.c.....C.c.'], vol: 0.45, pan: -0.15 },
    drums: 'shuffle', verb: 0.22,
  },
  resort: {
    styleName: { en: 'Bossa & tropical lounge', sv: 'Bossa och tropisk lounge' },
    meter: { beats: 4, sub: 4 }, swing: 0, mode: 'major', prog: 'bossa', form: ['A', 'A', 'B', 'A'],
    cells: 'bossa', keys: [2, 4, 9, 7, 0, 5],
    bass: { inst: 'bass', pats: ['R-----r-5-----5-'], vol: 0.75 },
    comp: { inst: 'nylon', lo: 52, hi: 71, voices: 4, pats: ['B..c..c.f..c..c.b.c..c..f.c..c..'], vol: 0.5, pan: -0.2, anticipate: true },
    drums: 'bossa', verb: 0.3,
  },
  lounge: {
    styleName: { en: 'Cool jazz & swing', sv: 'Cool jazz och swing' },
    meter: { beats: 4, sub: 4 }, swing: 0.75, mode: 'major', prog: 'jazz', form: ['A', 'A', 'B', 'A'],
    cells: 'swing', keys: [5, 10, 3, 0, 8, 7],
    bass: { inst: 'bass', walk: true, vol: 0.8 },
    comp: { inst: 'piano', lo: 52, hi: 72, voices: 4, pats: ['C-....c-..........c-....C-......'], vol: 0.42, pan: -0.15, anticipate: true },
    drums: 'swing', verb: 0.28,
  },
  livingroom: {
    styleName: { en: 'Cozy acoustic', sv: 'Mysig akustiskt' },
    meter: { beats: 4, sub: 4 }, swing: 0, mode: 'major', prog: 'folk', form: ['A', 'A', 'B', 'A'],
    cells: 'straight', keys: [7, 2, 9, 4, 0, 5],
    bass: { inst: 'bass', pats: ['R-------5-------'], vol: 0.65 },
    comp: { inst: 'steelgtr', lo: 52, hi: 71, voices: 4, pats: ['b-3-f-4-b-2-f-4-'], vol: 0.45, pan: -0.2 },
    drums: 'folk', verb: 0.25,
  },
  breakroom: {
    styleName: { en: 'Lo-fi & office muzak', sv: 'Lo-fi och kontorsmuzak' },
    meter: { beats: 4, sub: 4 }, swing: 0.5, mode: 'major', prog: 'lofi', form: ['A', 'A', 'B', 'A'],
    cells: 'funk', keys: [5, 0, 3, 8, 10, 2],
    bass: { inst: 'ebass', pats: ['R-------5---3---'], vol: 0.7 },
    comp: { inst: 'rhodes', lo: 53, hi: 74, voices: 4, pats: ['C-----------....', '..c-------C-----'], vol: 0.45, pan: -0.1 },
    drums: 'lofi', verb: 0.24,
  },
  cafe: {
    styleName: { en: 'French musette & manouche', sv: 'Fransk musette och manouche' },
    meter: { beats: 3, sub: 4 }, swing: 0, mode: 'major', prog: 'musette', form: ['A', 'A', 'B', 'A'],
    plans: { A: 'A16', B: 'B16' }, cells: 'waltz', keys: [2, 7, 9, 0, 5, 10],
    bass: { inst: 'bass', pats: ['R---........5---........'], vol: 0.7 },
    comp: { inst: 'jazzgtr', lo: 52, hi: 70, voices: 3, pats: ['....c---c---'], vol: 0.42, pan: -0.2 },
    drums: 'musette', verb: 0.26,
  },
  beach: {
    styleName: { en: 'Surf, reggae & calypso', sv: 'Surf, reggae och calypso' },
    meter: { beats: 4, sub: 4 }, swing: 0, mode: 'major', prog: 'reggae', form: ['A', 'A', 'B', 'A'],
    cells: 'straight', keys: [4, 9, 2, 7, 0],
    bass: { inst: 'ebass', pats: ['R---5---R---5---'], vol: 0.75 },
    comp: { inst: 'steelgtr', lo: 52, hi: 72, voices: 4, pats: ['D---d-U-D---d-U-'], vol: 0.42, pan: -0.2 },
    drums: 'folk', verb: 0.26,
  },
};

/**
 * Level tracks in venue order: TRACK_STYLES[venue][k] is used by level
 * 7k + venueIndex + 1. Bosses (10, 20, 30, 40) are flagged.
 */
const VENUE_TRACKS = {
  bar: [
    { // L1
      name: { en: 'Last Call Shuffle', sv: 'Sista beställningen' }, groove: 'Shuffle blues',
      bpm: [112, 120], lead: { inst: ['sax'] }, keys: [7, 9],
    },
    { // L8
      name: { en: 'Boogie on the Bar Stool', sv: 'Boogie på barstolen' }, groove: 'Boogie-woogie',
      bpm: [150, 162], swing: 0.85, keys: [0, 5, 7],
      lead: { inst: ['piano'], range: [67, 88] },
      bass: { inst: 'piano', lo: 36, pats: ['R-3-5-6-8-6-5-3-'], vol: 0.55 },
      comp: { inst: 'piano', lo: 60, hi: 77, voices: 3, pats: ['C.......c.C.......c.C.......C.c.'], vol: 0.32, pan: 0.1 },
      drums: 'boogie',
    },
    { // L15
      name: { en: 'Neon Slow Blues', sv: 'Långsam neonblues' }, groove: '12/8 slow blues',
      meter: { beats: 4, sub: 3 }, bpm: [56, 62], swing: 0, cells: 'twelve', keys: [9, 4, 2],
      lead: { inst: ['sax'], alt: 'organ' },
      bass: { inst: 'bass', pats: ['R--3--5--6--8--6--5--3--'], vol: 0.8 },
      comp: { inst: 'piano', lo: 57, hi: 76, voices: 4, pats: ['c.cc.cc.cc.c'], vol: 0.3, pan: -0.15 },
      pad: { inst: 'organ', lo: 52, hi: 72, voices: 4, vol: 0.22, pan: 0.2 },
      drums: 'slow12',
    },
    { // L22
      name: { en: 'Honky-Tonk Saturday', sv: 'Honky-tonk-lördag' }, groove: 'Honky-tonk two-step',
      bpm: [124, 134], swing: 0.3, prog: 'country', form: ['A', 'A', 'B', 'A'], plans: {}, cells: 'straight',
      scale: { major: 'major' }, keys: [7, 2, 9, 4],
      lead: { inst: ['violin'], alt: 'honkytonk' },
      bass: { inst: 'bass', pats: ['R-------5-------R-------Q-------'], vol: 0.75 },
      comp: { inst: 'honkytonk', lo: 55, hi: 74, voices: 3, pats: ['b...C...f...C...'], vol: 0.42, pan: -0.15 },
      drums: 'honky',
    },
    { // L29
      name: { en: 'Jump Joint Jive', sv: 'Jumpin’ på krogen' }, groove: 'Jump blues',
      bpm: [172, 184], swing: 0.8, keys: [10, 5, 3],
      lead: { inst: ['sax'], alt: 'trumpet' },
      bass: { inst: 'bass', walk: true, vol: 0.8 },
      comp: { inst: 'piano', lo: 55, hi: 74, voices: 4, pats: ['C-....c-..........c-....C-......'], vol: 0.36, pan: -0.15, anticipate: true },
      riff: { inst: 'brass', lo: 62, hi: 77, pats: ['L-X...X.L-------..X.X...L-------'], vol: 0.36, in: 'S' },
      drums: 'swingUp',
    },
    { // L36
      name: { en: 'Midnight Minor Blues', sv: 'Midnattsblues i moll' }, groove: 'Minor blues',
      bpm: [92, 100], mode: 'minor', keys: [9, 2, 7, 4],
      lead: { inst: ['harmonica'], alt: 'sax' },
      bass: { inst: 'bass', pats: ['R---5---8---5---R---3---5---A---'], vol: 0.8 },
      comp: { inst: 'organ', lo: 53, hi: 72, voices: 4, pats: ['C---------c-....', '....C-------c---'], vol: 0.28, pan: 0.15 },
      drums: 'shuffle',
    },
  ],
  resort: [
    { // L2
      name: { en: 'Poolside Bossa', sv: 'Bossa vid poolen' }, groove: 'Bossa nova',
      bpm: [128, 138], lead: { inst: ['flute'] }, keys: [2, 4],
    },
    { // L9
      name: { en: 'Coconut Exotica', sv: 'Kokosnötsexotica' }, groove: 'Exotica',
      bpm: [100, 108], mode: 'minor', prog: 'exotica', scale: { minor: 'harmonic' }, cells: 'straight', keys: [9, 2, 4],
      lead: { inst: ['vibes'], alt: 'marimba' },
      bass: { inst: 'bass', pats: ['R---..R-5---..5-'], vol: 0.7 },
      comp: { inst: 'piano', lo: 55, hi: 74, voices: 3, pats: ['C...c.c.....c...'], vol: 0.3, pan: -0.15 },
      pad: { inst: 'strings', lo: 55, hi: 76, voices: 3, vol: 0.2, in: 'B' },
      drums: 'exotica', verb: 0.38,
    },
    { // L16
      name: { en: 'Sunset Cabana', sv: 'Solnedgång vid cabanan' }, groove: 'Slow bossa',
      bpm: [100, 108], keys: [5, 0, 10],
      lead: { inst: ['sax'] },
      comp: { inst: 'rhodes', lo: 53, hi: 74, voices: 4, pats: ['C-....c-..c-......C-....c-..c-..'], vol: 0.4, pan: -0.15, anticipate: true },
      pad: { inst: 'strings', lo: 57, hi: 79, voices: 4, vol: 0.2, in: 'B' },
      drums: 'bossaSlow',
    },
    { // L23
      name: { en: 'Marimba Breeze', sv: 'Marimbabris' }, groove: 'Tropical beguine',
      bpm: [116, 126], prog: 'beguine', cells: 'straight', keys: [7, 0, 9],
      lead: { inst: ['marimba'], alt: 'flute' },
      bass: { inst: 'bass', pats: ['R-----R-5-------'], vol: 0.72 },
      comp: { inst: 'nylon', lo: 52, hi: 71, voices: 4, pats: ['D.d.U.d.D.d.U.d.'], vol: 0.36, pan: -0.2 },
      drums: 'beguine',
    },
    { // L30 boss
      boss: true, name: { en: 'Carnival Storm', sv: 'Karnevalsstorm' }, groove: 'Samba batucada',
      bpm: [148, 156], mode: 'minor', prog: 'samba', cells: 'bossa', keys: [9, 2, 7],
      lead: { inst: ['trumpet'], alt: 'flute' },
      bass: { inst: 'bass', pats: ['R---5-R-R---5-R-'], vol: 0.8 },
      comp: { inst: 'nylon', lo: 55, hi: 72, voices: 4, pats: ['c.cc.c.cc.c.c.c.'], vol: 0.3, pan: -0.2 },
      riff: { inst: 'brass', lo: 64, hi: 79, pats: ['X..X..X...X.L---X..X..X.X.X.L---'], vol: 0.36, in: 'AB' },
      drums: 'samba', verb: 0.24,
    },
    { // L37
      name: { en: 'Moonlit Lagoon', sv: 'Månsken över lagunen' }, groove: 'Bossa ballad',
      bpm: [88, 96], mode: 'minor', cells: 'ballad', keys: [2, 9, 4],
      lead: { inst: ['vibes'], alt: 'flute' },
      comp: { inst: 'nylon', lo: 50, hi: 71, voices: 4, pats: ['0-2-3-4-2-3-4-3-'], vol: 0.4, pan: -0.2 },
      pad: { inst: 'strings', lo: 55, hi: 76, voices: 4, vol: 0.2 },
      drums: 'lagoon', verb: 0.38,
    },
  ],
  lounge: [
    { // L3
      name: { en: 'Velvet Rope Swing', sv: 'Sammetsrepets swing' }, groove: 'Medium swing',
      bpm: [132, 142], lead: { inst: ['vibes'] }, keys: [5, 10],
    },
    { // L10 boss
      boss: true, name: { en: 'Smoke and Mirrors', sv: 'Rök och speglar' }, groove: 'Up-tempo hard bop',
      bpm: [200, 212], mode: 'minor', swing: 0.65, keys: [0, 5, 7],
      lead: { inst: ['sax'], alt: 'trumpet' },
      riff: { inst: 'brass', lo: 62, hi: 77, pats: ['X.X...X...L-----X.X...X.X.L-----'], vol: 0.34, in: 'B' },
      drums: 'swingUp',
    },
    { // L17
      name: { en: 'Martini Ballad', sv: 'Martiniballad' }, groove: 'Jazz ballad',
      bpm: [66, 72], swing: 0.55, cells: 'ballad', keys: [3, 8, 0],
      lead: { inst: ['piano'], range: [62, 84], alt: 'sax' },
      bass: { inst: 'bass', pats: ['R-------5-------'], vol: 0.75 },
      comp: { inst: 'piano', lo: 48, hi: 67, voices: 4, pats: ['C-------c-------'], vol: 0.3, pan: -0.15 },
      pad: { inst: 'strings', lo: 55, hi: 79, voices: 4, vol: 0.22 },
      drums: 'ballad', verb: 0.36,
    },
    { // L24
      name: { en: 'Waltz for the Lounge', sv: 'Vals för loungen' }, groove: 'Jazz waltz',
      meter: { beats: 3, sub: 4 }, bpm: [150, 160], prog: 'jazzwaltz', plans: { A: 'A16', B: 'B16' }, cells: 'waltz',
      swing: 0.6, keys: [10, 3, 5],
      lead: { inst: ['rhodes'], alt: 'vibes' },
      bass: { inst: 'bass', walk: true, vol: 0.78 },
      comp: { inst: 'piano', lo: 52, hi: 72, voices: 4, pats: ['C---..c-....', '....c-..c-..'], vol: 0.34, pan: -0.15 },
      drums: 'jazzwaltz',
    },
    { // L31
      name: { en: 'Blue Hour Modal', sv: 'Den blå timmen' }, groove: 'Modal jazz',
      bpm: [128, 138], mode: 'minor', prog: 'modal', scale: { minor: 'dorian' }, keys: [2, 0, 7],
      lead: { inst: ['sax'], alt: 'muted' },
      comp: { inst: 'piano', lo: 52, hi: 74, voices: 4, pats: ['C-------................c-c-....'], vol: 0.36, pan: -0.15 },
      drums: 'modal',
    },
    { // L38
      name: { en: 'Last Set Swing', sv: 'Sista setet' }, groove: 'Four-to-the-bar swing',
      bpm: [108, 116], swing: 0.85, keys: [7, 3, 10],
      lead: { inst: ['muted'], alt: 'sax' },
      comp: { inst: 'jazzgtr', lo: 50, hi: 67, voices: 3, pats: ['c-..c-..c-..c-..'], vol: 0.36, pan: -0.25 },
      drums: 'fourbeat',
    },
  ],
  livingroom: [
    { // L4
      name: { en: 'Fireside Waltz', sv: 'Vals vid brasan' }, groove: 'Folk waltz',
      meter: { beats: 3, sub: 4 }, bpm: [138, 148], prog: 'waltz', plans: { A: 'A16', B: 'B16' }, cells: 'waltz',
      lead: { inst: ['clarinet'], alt: 'flute' },
      bass: { inst: 'bass', pats: ['R-----------5-----------'], vol: 0.7 },
      comp: { inst: 'nylon', lo: 52, hi: 71, voices: 4, pats: ['b---c---c---f---c---c---'], vol: 0.42, pan: -0.2 },
      drums: 'folkwaltz',
    },
    { // L11
      name: { en: 'Sunday Morning Coffee', sv: 'Söndagskaffe' }, groove: 'Fingerpicked folk',
      bpm: [92, 100], lead: { inst: ['whistle'], alt: 'flute' }, keys: [7, 2, 0],
    },
    { // L18
      name: { en: 'Music Box Lullaby', sv: 'Speldosans vaggvisa' }, groove: 'Music-box lullaby',
      meter: { beats: 3, sub: 4 }, bpm: [96, 106], prog: 'waltz', plans: { A: 'A16', B: 'B16' }, cells: 'waltz',
      keys: [5, 10, 3],
      lead: { inst: ['musicbox'] },
      bass: { inst: 'bass', pats: ['R-----------', '5-----------'], vol: 0.5 },
      comp: { inst: 'celesta', lo: 60, hi: 79, voices: 3, pats: ['1---2---3---'], vol: 0.3, pan: -0.2 },
      pad: { inst: 'strings', lo: 53, hi: 74, voices: 3, vol: 0.2 },
      drums: 'none', verb: 0.42,
    },
    { // L25
      name: { en: 'Ukulele Sofa', sv: 'Ukulele i soffan' }, groove: 'Ukulele strum',
      bpm: [116, 126], swing: 0.4, keys: [0, 7, 5],
      lead: { inst: ['glock'], alt: 'whistle' },
      bass: { inst: 'ebass', pats: ['R-----5-R---5---'], vol: 0.6 },
      comp: { inst: 'ukulele', lo: 60, hi: 76, voices: 4, pats: ['D---D-U---U-D-U-'], vol: 0.4, pan: -0.2 },
      drums: 'uke',
    },
    { // L32
      name: { en: 'Rainy Window Piano', sv: 'Regn mot rutan' }, groove: 'Piano ballad',
      bpm: [72, 80], mode: 'either', prog: 'ballad', cells: 'ballad', keys: [4, 9, 2],
      lead: { inst: ['piano'], range: [64, 86] },
      bass: { inst: 'bass', pats: ['R---------------'], vol: 0.55 },
      comp: { inst: 'piano', lo: 48, hi: 67, voices: 3, pats: ['0-1-2-3-2-1-2-3-'], vol: 0.36, pan: -0.1 },
      pad: { inst: 'strings', lo: 55, hi: 76, voices: 3, vol: 0.2, in: 'B' },
      drums: 'none', verb: 0.4,
    },
    { // L39
      name: { en: 'Cozy Blanket Shuffle', sv: 'Filt och mys' }, groove: 'Acoustic shuffle',
      bpm: [108, 116], swing: 0.55, keys: [9, 4, 2],
      lead: { inst: ['harmonica'], alt: 'steelgtr' },
      comp: { inst: 'steelgtr', lo: 52, hi: 71, voices: 4, pats: ['D---d-U-D---d-U-'], vol: 0.42, pan: -0.2 },
      bass: { inst: 'bass', pats: ['R---5---R---5---'], vol: 0.65 },
      drums: 'cozy',
    },
  ],
  breakroom: [
    { // L5
      name: { en: 'Coffee Break Lo-Fi', sv: 'Lo-fi på kafferasten' }, groove: 'Lo-fi hip-hop',
      bpm: [78, 86], lead: { inst: ['lofipiano'] }, texture: 'vinyl', keys: [5, 2],
    },
    { // L12
      name: { en: 'Elevator to Floor 12', sv: 'Hissen till våning 12' }, groove: 'Elevator muzak',
      bpm: [112, 120], swing: 0, prog: 'muzak', cells: 'bossa', keys: [10, 0, 3],
      lead: { inst: ['organ'], range: [64, 84], alt: 'vibes' },
      bass: { inst: 'bass', pats: ['R---5---R---5---'], vol: 0.65 },
      comp: { inst: 'vibes', lo: 57, hi: 76, voices: 3, pats: ['C-------c---c---'], vol: 0.3, pan: -0.2 },
      pad: { inst: 'strings', lo: 55, hi: 76, voices: 4, vol: 0.2 },
      drums: 'muzak', verb: 0.3,
    },
    { // L19
      name: { en: 'Smooth Operator Funk', sv: 'Smidig kontorsfunk' }, groove: 'Smooth funk',
      bpm: [100, 108], swing: 0.2, mode: 'either', prog: 'funk', keys: [4, 9, 2],
      lead: { inst: ['sax'] },
      bass: { inst: 'ebass', pats: ['R..R..8.R-..5-7-'], vol: 0.75 },
      comp: { inst: 'clav', lo: 55, hi: 74, voices: 3, pats: ['.c.c..c..c.c..c.'], vol: 0.26, pan: 0.2 },
      pad: { inst: 'rhodes', lo: 53, hi: 72, voices: 4, vol: 0.24, pan: -0.2 },
      drums: 'funk',
    },
    { // L26
      name: { en: 'Photocopier Dreams', sv: 'Kopiatordrömmar' }, groove: 'Lo-fi jazz',
      bpm: [70, 76], swing: 0.6, mode: 'minor', texture: 'vinyl', keys: [9, 0, 7],
      lead: { inst: ['vibes'] },
      comp: { inst: 'lofipiano', lo: 52, hi: 72, voices: 4, pats: ['..C-----....c---', 'C-------..c-----'], vol: 0.4, pan: -0.15 },
      bass: { inst: 'bass', pats: ['R-----5-----R---'], vol: 0.7 },
      drums: 'lofi2',
    },
    { // L33
      name: { en: 'Hold Music Bossa', sv: 'Väntmusik-bossa' }, groove: 'Easy-listening bossa',
      bpm: [120, 126], swing: 0, prog: 'muzak', cells: 'bossa', keys: [7, 2, 5],
      lead: { inst: ['marimba'], alt: 'strings' },
      bass: { inst: 'bass', pats: ['R-----r-5-----5-'], vol: 0.65 },
      comp: { inst: 'nylon', lo: 52, hi: 71, voices: 4, pats: ['B..c..c.f..c..c.b.c..c..f.c..c..'], vol: 0.38, pan: -0.2, anticipate: true },
      pad: { inst: 'strings', lo: 55, hi: 76, voices: 4, vol: 0.18, in: 'B' },
      drums: 'easy', verb: 0.3,
    },
    { // L40 boss
      boss: true, name: { en: 'Overtime Overdrive', sv: 'Övertid på högvarv' }, groove: 'Hard funk',
      bpm: [118, 124], swing: 0.12, mode: 'minor', prog: 'funk', keys: [4, 9, 2],
      lead: { inst: ['sax'], alt: 'organ' },
      bass: { inst: 'synthbass', pats: ['R.rR..8.R.r.5.7.'], vol: 0.7 },
      comp: { inst: 'organ', lo: 55, hi: 74, voices: 3, pats: ['.C..C..C.C..C...'], vol: 0.24, pan: 0.2 },
      riff: { inst: 'brass', lo: 62, hi: 77, pats: ['..X..X....X.L-----X..X..X.X.....'], vol: 0.36, in: 'AB' },
      drums: 'funkBoss', verb: 0.2,
    },
  ],
  cafe: [
    { // L6
      name: { en: 'Valse Musette', sv: 'Valse musette' }, groove: 'Valse musette',
      bpm: [176, 188], lead: { inst: ['accordion'] }, keys: [2, 7],
    },
    { // L13
      name: { en: 'Café Manouche', sv: 'Café manouche' }, groove: 'Gypsy-jazz swing',
      meter: { beats: 4, sub: 4 }, bpm: [180, 192], swing: 0.65, mode: 'minor', prog: 'manouche',
      plans: {}, cells: 'swing', keys: [2, 9, 7],
      lead: { inst: ['jazzgtr'], alt: 'violin' },
      bass: { inst: 'bass', pats: ['R-------5-------'], vol: 0.75 },
      comp: { inst: 'jazzgtr', lo: 52, hi: 69, voices: 3, pats: ['c..uC...c..uC...'], vol: 0.32, pan: -0.25 },
      drums: 'manouche',
    },
    { // L20 boss
      boss: true, name: { en: 'Paris After Midnight', sv: 'Paris efter midnatt' }, groove: 'Fast minor manouche',
      meter: { beats: 4, sub: 4 }, bpm: [216, 228], swing: 0.55, mode: 'minor', prog: 'manouche',
      plans: {}, cells: 'swing', keys: [4, 7, 0],
      lead: { inst: ['violin'], alt: 'accordion' },
      bass: { inst: 'bass', walk: true, vol: 0.8 },
      comp: { inst: 'jazzgtr', lo: 52, hi: 69, voices: 3, pats: ['c..uC..uc..uC..u'], vol: 0.3, pan: -0.25 },
      riff: { inst: 'accordion', lo: 60, hi: 79, pats: ['L-------X.X.X...L-------X.X.L---'], vol: 0.3, in: 'B' },
      drums: 'manoucheBoss',
    },
    { // L27
      name: { en: 'Croissant Chanson', sv: 'Croissantens chanson' }, groove: 'Chanson',
      meter: { beats: 4, sub: 4 }, bpm: [96, 104], prog: 'chanson', plans: {}, cells: 'ballad', keys: [5, 0, 10],
      lead: { inst: ['accordion'], alt: 'clarinet' },
      bass: { inst: 'bass', pats: ['R-------5-------'], vol: 0.65 },
      comp: { inst: 'piano', lo: 50, hi: 70, voices: 3, pats: ['b---c---f---c---'], vol: 0.36, pan: -0.15 },
      drums: 'chanson',
    },
    { // L34
      name: { en: 'Cobblestone Java', sv: 'Kullerstensjava' }, groove: 'Minor java',
      bpm: [140, 150], mode: 'minor', prog: 'waltz', scale: { minor: 'harmonic' }, keys: [9, 4, 2],
      lead: { inst: ['clarinet'], alt: 'accordion' },
      comp: { inst: 'accordion', lo: 53, hi: 69, voices: 3, pats: ['....c-..c-..'], vol: 0.24, pan: 0.2 },
      drums: 'java',
    },
  ],
  beach: [
    { // L7
      name: { en: "Surf's Up Solitaire", sv: 'Surfa på vågen' }, groove: 'Surf rock',
      bpm: [160, 170], mode: 'minor', prog: 'surf', keys: [4, 9, 2],
      lead: { inst: ['surfgtr'] },
      bass: { inst: 'ebass', pats: ['R-R-R-R-5-5-5-5-'], vol: 0.7 },
      comp: { inst: 'organ', lo: 55, hi: 74, voices: 3, pats: ['C-.CC-.CC-.CC-.C'], vol: 0.2, pan: 0.25 },
      drums: 'surf', verb: 0.34,
    },
    { // L14
      name: { en: 'Reggae Hammock', sv: 'Reggae i hängmattan' }, groove: 'One-drop reggae',
      bpm: [72, 78], swing: 0.3, mode: 'either', cells: 'reggae', keys: [7, 9, 2],
      lead: { inst: ['melodica'] },
      bass: { inst: 'ebass', pats: ['..R-R---5-3-R---'], vol: 0.85 },
      comp: { inst: 'jazzgtr', lo: 57, hi: 74, voices: 3, pats: ['....c.......c...'], vol: 0.36, pan: 0.25 },
      comp2: { inst: 'organ', lo: 52, hi: 70, voices: 3, pats: ['..c.c.....c.c...'], vol: 0.16, pan: -0.25 },
      drums: 'onedrop',
    },
    { // L21
      name: { en: 'Steel Pan Sunrise', sv: 'Steelpan i gryningen' }, groove: 'Calypso',
      bpm: [112, 120], prog: 'calypso', keys: [0, 7, 5],
      lead: { inst: ['steeldrum'] },
      bass: { inst: 'ebass', pats: ['R--R..5-R--R..5-'], vol: 0.75 },
      comp: { inst: 'steelgtr', lo: 55, hi: 72, voices: 4, pats: ['D..ud.u.D..ud.u.'], vol: 0.32, pan: -0.2 },
      drums: 'calypso',
    },
    { // L28
      name: { en: 'Tiki Torch Hula', sv: 'Hula vid tikifacklan' }, groove: 'Hawaiian slack-key',
      bpm: [84, 92], swing: 0.45, prog: 'hula', cells: 'ballad', keys: [7, 2, 0],
      lead: { inst: ['lapsteel'] },
      bass: { inst: 'bass', pats: ['R-----5-R---5---'], vol: 0.6 },
      comp: { inst: 'ukulele', lo: 60, hi: 76, voices: 4, pats: ['D---d-u-D-u-d-u-'], vol: 0.36, pan: -0.2 },
      drums: 'hula', verb: 0.36,
    },
    { // L35
      name: { en: 'Beach Party Ska', sv: 'Strandfest med ska' }, groove: 'Ska',
      bpm: [150, 160], swing: 0.15, prog: 'ska', keys: [10, 3, 5],
      lead: { inst: ['trumpet'], alt: 'sax' },
      bass: { inst: 'bass', walk: true, vol: 0.75 },
      comp: { inst: 'organ', lo: 55, hi: 72, voices: 3, pats: ['..c...c...c...c.'], vol: 0.26, pan: 0.2 },
      riff: { inst: 'brass', lo: 62, hi: 77, pats: ['L---..X...X.L---X...X...L-------'], vol: 0.32, in: 'B' },
      drums: 'ska',
    },
  ],
};

/** Family-specific defaults that individual tracks inherit (beyond FAMILY). */

function merge(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])
      && ['lead', 'bass', 'comp'].includes(k)) {
      out[k] = { ...base[k], ...v };
      // a new bass/comp instrument replaces the default patterns unless given
      if (k === 'bass' && v.walk === undefined && v.pats) delete out[k].walk;
      if (k === 'bass' && v.walk) delete out[k].pats;
    } else out[k] = v;
  }
  return out;
}

/** Style for level L (1..40). */
export function levelStyle(level) {
  const venue = VENUES[(level - 1) % 7];
  const k = Math.floor((level - 1) / 7);
  const st = merge(FAMILY[venue], VENUE_TRACKS[venue][k]);
  if (!st.plans || !Object.keys(st.plans).length) {
    st.plans = st.meter.beats === 3 ? { A: 'A16', B: 'B16' } : { A: 'A8', B: 'B8' };
  }
  return { ...st, venue, level, id: `L${String(level).padStart(2, '0')}` };
}

/** Theme tracks (title screen, menus) and the short stings. */
export const THEMES = {
  title: merge(FAMILY.lounge, {
    name: { en: 'Super Solitaire Theme', sv: 'Super Solitaire-temat' }, groove: 'Big-band swing',
    bpm: [138, 138], keys: [5], mode: 'major', seed: 0x50117,
    lead: { inst: ['sax'], alt: 'vibes' },
    riff: { inst: 'brass', lo: 62, hi: 79, pats: ['X..X..L---......X..X..L---..X...'], vol: 0.34, in: 'B' },
    drums: 'swingUp', plans: { A: 'A8', B: 'B8' },
  }),
  menu: merge(FAMILY.resort, {
    name: { en: 'Shuffle the Deck', sv: 'Blanda leken' }, groove: 'Lounge bossa',
    bpm: [112, 112], keys: [10], mode: 'major', seed: 0x3e7a,
    lead: { inst: ['vibes'] },
    comp: { inst: 'rhodes', lo: 53, hi: 74, voices: 4, pats: ['C-....c-..c-......C-....c-..c-..'], vol: 0.4, pan: -0.15, anticipate: true },
    drums: 'bossaSlow', plans: { A: 'A8', B: 'B8' },
  }),
};

/**
 * Mastering trims in dB, measured: every track rendered offline (first 16 s)
 * and brought to about -18 LUFS at the default music volume (bosses -17).
 */
export const MIX_TRIM = {
  L01: -0.8, L02: -2.2, L03: -1.8, L04: -1.9, L05: -0.8, L06: -1.1, L07: -1.5, L08: -0.3, L09: -0.3,
  L10: -1.8, L11: 0.2, L12: -1.5, L13: -0.9, L14: -0.5, L15: -0.4, L16: -1.4, L17: 1.2, L18: 3.0, L19: -1.6,
  L20: -1.8, L21: -1.1, L22: -1.2, L23: -1.5, L24: -1.3, L25: -1.4, L26: 0.3, L27: -1.1, L28: -0.7,
  L29: -1.0, L30: -2.6, L31: -1.0, L32: 2.2, L33: 0.2, L34: -0.5, L35: -1.2, L36: -1.4, L37: -0.3, L38: -1.5,
  L39: -1.9, L40: -1.3, title: -1.5, menu: -0.9, victory: -0.3, gameover: 2.5,
};
