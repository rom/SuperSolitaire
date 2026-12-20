// Super Solitaire: the variant catalogue.
//
// Every variant is data: how many decks, which piles exist, how they are
// dealt, how cards may be built on each pile and how many cards move at once.
// rules.js interprets these definitions; layout.js places the piles.
//
// Tableau building rules (`build`, `seq`):
//   'alt-down'   one lower, alternating colour          (Klondike, FreeCell)
//   'suit-down'  one lower, same suit                   (Baker's Game, Forty Thieves, Yukon-Russian)
//   'any-down'   one lower, any suit                    (Spider building, Beleaguered Castle)
//   'color-down' one lower, same colour
//   'suit-updown' one higher or lower, same suit        (Alaska)
//   'none'       nothing may be built on the pile        (Golf, Aces Up, Pyramid)
// Moving (`move`):
//   'one'        one card at a time
//   'seq'        any ordered run (by `seq`, defaults to `build`)
//   'supermove'  runs limited by free cells and empty columns (FreeCell)
//   'any'        any face-up card with everything above it (Yukon, Scorpion)
// Foundations (`foundation.build`):
//   'suit-up'    A..K by suit (base may be another rank, see base 'first')
//   'updown'     one higher or lower, any suit (Golf / TriPeaks discard pile)
//   'run'        receives complete K..A same-suit runs from the tableau (Spider)
//   'pairs13'    discard pile for Pyramid pairs
//   'acesup'     discard pile for Aces Up

const N = (en, sv) => ({ en, sv });

export const FAMILIES = {
  klondike: N('Klondike family', 'Klondike-familjen'),
  freecell: N('FreeCell family', 'FreeCell-familjen'),
  spider: N('Spider family', 'Spindel-familjen'),
  yukon: N('Yukon family', 'Yukon-familjen'),
  forty: N('Forty Thieves family', 'Fyrtio rövare-familjen'),
  castle: N('Castles and fans', 'Slott och solfjädrar'),
  pairing: N('Pairing and peaks', 'Par och toppar'),
};

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export const VARIANTS = [
  {
    id: 'klondike', family: 'klondike', decks: 1, layout: 'klondike',
    name: N('Klondike', 'Klondike'),
    blurb: N('The classic. Build down in alternating colours, move kings to empty columns, turn the stock one or three cards at a time.',
      'Klassikern. Bygg nedåt i växlande färger, flytta kungar till tomma högar och vänd talongen ett eller tre kort i taget.'),
    tableau: { count: 7, deal: range(7, (i) => i + 1), build: 'alt-down', move: 'seq', empty: 'K' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: { to: 'waste', draw: 1, redeals: Infinity },
    options: ['draw', 'redeals', 'scoring', 'empty', 'takeBack'],
    difficulty: 2,
  },
  {
    id: 'vegas', family: 'klondike', decks: 1, layout: 'klondike',
    name: N('Vegas Klondike', 'Vegas-Klondike'),
    blurb: N('Klondike played for money: you pay $52 for the deck and win $5 for every card on a foundation. Three cards per turn, a single pass through the stock.',
      'Klondike om pengar: du betalar 52 dollar för leken och får 5 dollar för varje kort på en grundhög. Tre kort åt gången och bara ett varv genom talongen.'),
    tableau: { count: 7, deal: range(7, (i) => i + 1), build: 'alt-down', move: 'seq', empty: 'K' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: { to: 'waste', draw: 3, redeals: 0 },
    scoring: 'vegas',
    options: ['draw', 'redeals', 'scoring'],
    difficulty: 4,
  },
  {
    id: 'thumbandpouch', family: 'klondike', decks: 1, layout: 'klondike',
    name: N('Thumb and Pouch', 'Tumme och pung'),
    blurb: N('Like Klondike, but build down in any suit except your own, and any card may fill an empty column.',
      'Som Klondike, men bygg nedåt i vilken svit som helst utom samma, och vilket kort som helst får fylla en tom hög.'),
    tableau: { count: 7, deal: range(7, (i) => i + 1), build: 'notsuit-down', move: 'seq', empty: 'any' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: { to: 'waste', draw: 1, redeals: 0 },
    options: ['draw', 'redeals', 'scoring'],
    difficulty: 2,
  },
  {
    id: 'whitehead', family: 'klondike', decks: 1, layout: 'klondike',
    name: N('Whitehead', 'Whitehead'),
    blurb: N('All cards are dealt face up. Build down in the same colour; runs of one suit move together. One pass through the stock.',
      'Alla kort ligger med framsidan upp. Bygg nedåt i samma färg; följder i en svit flyttas tillsammans. Ett varv genom talongen.'),
    tableau: { count: 7, deal: range(7, (i) => i + 1), faceUp: 'all', build: 'color-down', seq: 'suit-down', move: 'seq', empty: 'any' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: { to: 'waste', draw: 1, redeals: 0 },
    options: ['redeals', 'scoring'],
    difficulty: 3,
  },
  {
    id: 'canfield', family: 'klondike', decks: 1, layout: 'canfield',
    name: N('Canfield', 'Canfield'),
    blurb: N('Thirteen cards wait in the reserve. The first foundation card sets the base rank for all foundations; ranks wrap from king to ace. Empty columns are filled from the reserve.',
      'Tretton kort väntar i reserven. Första kortet på grundhögarna bestämmer startvalören för alla; valörerna går runt från kung till ess. Tomma högar fylls från reserven.'),
    tableau: { count: 4, deal: [1, 1, 1, 1], build: 'alt-down', move: 'seq', empty: 'reserve', wrap: true },
    reserve: { count: 1, deal: 13, faceUp: 'top' },
    foundation: { count: 4, build: 'suit-up', base: 'first', wrap: true },
    stock: { to: 'waste', draw: 3, redeals: Infinity },
    options: ['draw', 'redeals', 'scoring'],
    difficulty: 5,
  },
  {
    id: 'freecell', family: 'freecell', decks: 1, layout: 'freecell',
    name: N('FreeCell', 'FreeCell'),
    blurb: N('Every card is dealt face up. Four free cells hold one card each. Build down in alternating colours; almost every deal can be won.',
      'Alla kort ligger öppna. Fyra fria celler rymmer ett kort var. Bygg nedåt i växlande färger; nästan varje giv går att vinna.'),
    tableau: { count: 8, deal: [7, 7, 7, 7, 6, 6, 6, 6], faceUp: 'all', build: 'alt-down', move: 'supermove', empty: 'any' },
    cells: 4,
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['cells', 'scoring'],
    difficulty: 2,
  },
  {
    id: 'bakersgame', family: 'freecell', decks: 1, layout: 'freecell',
    name: N("Baker's Game", 'Bagarens spel'),
    blurb: N('The ancestor of FreeCell: the same layout, but you build down in suit. Harder than it looks.',
      'FreeCells förfader: samma uppläggning, men du bygger nedåt i svit. Svårare än det ser ut.'),
    tableau: { count: 8, deal: [7, 7, 7, 7, 6, 6, 6, 6], faceUp: 'all', build: 'suit-down', move: 'supermove', empty: 'any' },
    cells: 4,
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['cells', 'scoring'],
    difficulty: 4,
  },
  {
    id: 'eightoff', family: 'freecell', decks: 1, layout: 'freecell',
    name: N('Eight Off', 'Åtta av'),
    blurb: N('Eight free cells, four of them already filled. Build down in suit; only kings may enter an empty column.',
      'Åtta fria celler, varav fyra redan är fyllda. Bygg nedåt i svit; bara kungar får läggas i en tom hög.'),
    tableau: { count: 8, deal: range(8, () => 6), faceUp: 'all', build: 'suit-down', move: 'supermove', empty: 'K' },
    cells: 8, cellDeal: 4,
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['scoring'],
    difficulty: 3,
  },
  {
    id: 'seahaven', family: 'freecell', decks: 1, layout: 'freecell',
    name: N('Seahaven Towers', 'Seahaven-tornen'),
    blurb: N('Ten columns of five, two cards in the four cells. Build down in suit; only kings go into empty columns.',
      'Tio högar med fem kort, två kort i de fyra cellerna. Bygg nedåt i svit; bara kungar får läggas i tomma högar.'),
    tableau: { count: 10, deal: range(10, () => 5), faceUp: 'all', build: 'suit-down', move: 'supermove', empty: 'K' },
    cells: 4, cellDeal: 2,
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['scoring'],
    difficulty: 3,
  },
  {
    id: 'spider', family: 'spider', decks: 2, layout: 'spider',
    name: N('Spider', 'Spindel'),
    blurb: N('Two decks, ten columns. Build down regardless of suit, but only runs of one suit move together. Complete a king-to-ace run in one suit to clear it. Choose one, two or four suits.',
      'Två lekar, tio högar. Bygg nedåt oavsett svit, men bara följder i samma svit flyttas tillsammans. En hel följd från kung till ess i en svit tas bort. Välj en, två eller fyra sviter.'),
    tableau: { count: 10, deal: [6, 6, 6, 6, 5, 5, 5, 5, 5, 5], build: 'any-down', seq: 'suit-down', move: 'seq', empty: 'any' },
    foundation: { count: 8, build: 'run' },
    stock: { to: 'tableau', draw: 10, redeals: 0, needFull: true },
    suits: 2,
    scoring: 'spider',
    options: ['suits', 'spiderEmpty', 'scoring'],
    difficulty: 4,
  },
  {
    id: 'spiderette', family: 'spider', decks: 1, layout: 'klondike',
    name: N('Spiderette', 'Lillspindel'),
    blurb: N('Spider with a single deck and the Klondike layout of seven columns.',
      'Spindel med en enda lek och Klondikes uppläggning med sju högar.'),
    tableau: { count: 7, deal: range(7, (i) => i + 1), build: 'any-down', seq: 'suit-down', move: 'seq', empty: 'any' },
    foundation: { count: 4, build: 'run' },
    stock: { to: 'tableau', draw: 7, redeals: 0, needFull: true },
    suits: 4,
    scoring: 'spider',
    options: ['suits', 'spiderEmpty', 'scoring'],
    difficulty: 4,
  },
  {
    id: 'scorpion', family: 'spider', decks: 1, layout: 'spider',
    name: N('Scorpion', 'Skorpion'),
    blurb: N('Any face-up card can be moved with everything on top of it, as long as it lands on the next higher card of its suit. Clear four king-to-ace runs.',
      'Vilket öppet kort som helst kan flyttas med allt som ligger ovanpå, om det hamnar på närmast högre kort i samma svit. Bygg fyra följder från kung till ess.'),
    tableau: { count: 7, deal: [7, 7, 7, 7, 7, 7, 7], down: [3, 3, 3, 3, 0, 0, 0], build: 'suit-down', move: 'any', empty: 'K' },
    foundation: { count: 4, build: 'run' },
    stock: { to: 'tableau', draw: 3, redeals: 0, first: 3 },
    options: ['empty', 'scoring'],
    difficulty: 5,
  },
  {
    id: 'yukon', family: 'yukon', decks: 1, layout: 'klondike-nostock',
    name: N('Yukon', 'Yukon'),
    blurb: N('Klondike without a stock: every card is dealt, and any face-up card may be moved with all the cards above it, ordered or not.',
      'Klondike utan talong: alla kort delas ut, och vilket öppet kort som helst får flyttas med alla kort ovanpå, i ordning eller inte.'),
    tableau: { count: 7, deal: [1, 6, 7, 8, 9, 10, 11], down: [0, 1, 2, 3, 4, 5, 6], build: 'alt-down', move: 'any', empty: 'K' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['empty', 'scoring'],
    difficulty: 3,
  },
  {
    id: 'russian', family: 'yukon', decks: 1, layout: 'klondike-nostock',
    name: N('Russian Solitaire', 'Rysk patiens'),
    blurb: N('Yukon with a twist: you must build down in the same suit. One of the hardest classics.',
      'Yukon med en knorr: du måste bygga nedåt i samma svit. En av de svåraste klassikerna.'),
    tableau: { count: 7, deal: [1, 6, 7, 8, 9, 10, 11], down: [0, 1, 2, 3, 4, 5, 6], build: 'suit-down', move: 'any', empty: 'K' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['empty', 'scoring'],
    difficulty: 6,
  },
  {
    id: 'alaska', family: 'yukon', decks: 1, layout: 'klondike-nostock',
    name: N('Alaska', 'Alaska'),
    blurb: N('Like Russian Solitaire, but you may build up or down in suit.',
      'Som Rysk patiens, men du får bygga både uppåt och nedåt i svit.'),
    tableau: { count: 7, deal: [1, 6, 7, 8, 9, 10, 11], down: [0, 1, 2, 3, 4, 5, 6], build: 'suit-updown', move: 'any', empty: 'K' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    options: ['empty', 'scoring'],
    difficulty: 4,
  },
  {
    id: 'fortythieves', family: 'forty', decks: 2, layout: 'forty',
    name: N('Forty Thieves', 'Fyrtio rövare'),
    blurb: N('Two decks, ten columns of four cards, all face up. Build down in suit, one card at a time. A single pass through the stock.',
      'Två lekar, tio högar med fyra öppna kort. Bygg nedåt i svit, ett kort i taget. Ett enda varv genom talongen.'),
    tableau: { count: 10, deal: range(10, () => 4), faceUp: 'all', build: 'suit-down', move: 'one', empty: 'any' },
    foundation: { count: 8, build: 'suit-up', base: 1 },
    stock: { to: 'waste', draw: 1, redeals: 0 },
    options: ['redeals', 'forty', 'scoring'],
    difficulty: 6,
  },
  {
    id: 'lucas', family: 'forty', decks: 2, layout: 'forty',
    name: N('Lucas', 'Lucas'),
    blurb: N('Forty Thieves with the eight aces already on the foundations and thirteen columns of three.',
      'Fyrtio rövare där de åtta essen redan ligger på grundhögarna och tretton högar med tre kort.'),
    tableau: { count: 13, deal: range(13, () => 3), faceUp: 'all', build: 'suit-down', move: 'one', empty: 'any' },
    foundation: { count: 8, build: 'suit-up', base: 1, acesFirst: true },
    stock: { to: 'waste', draw: 1, redeals: 0 },
    options: ['redeals', 'forty', 'scoring'],
    difficulty: 5,
  },
  {
    id: 'castle', family: 'castle', decks: 1, layout: 'castle',
    name: N('Beleaguered Castle', 'Belägrade slottet'),
    blurb: N('The aces start on the foundations; the other cards form eight rows. Build down regardless of suit, one card at a time.',
      'Essen ligger redan på grundhögarna och resten bildar åtta rader. Bygg nedåt oavsett svit, ett kort i taget.'),
    tableau: { count: 8, deal: range(8, () => 6), faceUp: 'all', build: 'any-down', move: 'one', empty: 'any', fan: 'right' },
    foundation: { count: 4, build: 'suit-up', base: 1, acesFirst: true },
    stock: null,
    options: ['scoring'],
    difficulty: 4,
  },
  {
    id: 'labellelucie', family: 'castle', decks: 1, layout: 'fans',
    name: N('La Belle Lucie', 'La Belle Lucie'),
    blurb: N('Seventeen fans of three cards and one of one. Build down in suit, one card at a time. Two redeals gather and reshuffle the fans.',
      'Sjutton solfjädrar med tre kort och en med ett. Bygg nedåt i svit, ett kort i taget. Två omgivningar samlar ihop och blandar om solfjädrarna.'),
    tableau: { count: 18, deal: [...range(17, () => 3), 1], faceUp: 'all', build: 'suit-down', move: 'one', empty: 'none', fan: 'right' },
    foundation: { count: 4, build: 'suit-up', base: 1 },
    stock: null,
    reshuffles: 2,
    options: ['scoring'],
    difficulty: 4,
  },
  {
    id: 'golf', family: 'pairing', decks: 1, layout: 'golf',
    name: N('Golf', 'Golf'),
    blurb: N('Clear the seven columns by moving their top cards to the discard pile, one rank higher or lower than its top card. Kings stop the run unless wrapping is on.',
      'Töm de sju högarna genom att flytta översta kortet till slänghögen, en valör högre eller lägre än dess översta kort. Kungar stoppar om inte runtgång är på.'),
    tableau: { count: 7, deal: range(7, () => 5), faceUp: 'all', build: 'none', move: 'one', empty: 'none' },
    foundation: { count: 1, build: 'updown', base: 'stock' },
    stock: { to: 'foundation', draw: 1, redeals: 0 },
    winWhen: 'tableauEmpty',
    options: ['wrap', 'scoring'],
    difficulty: 3,
  },
  {
    id: 'tripeaks', family: 'pairing', decks: 1, layout: 'peaks',
    name: N('TriPeaks', 'Tre toppar'),
    blurb: N('Three peaks of overlapping cards. Move any uncovered card that is one higher or lower than the discard pile; ranks wrap around. Long chains score big.',
      'Tre toppar av överlappande kort. Flytta ett frilagt kort som är en valör högre eller lägre än slänghögen; valörerna går runt. Långa kedjor ger mycket poäng.'),
    peaks: 'tripeaks',
    foundation: { count: 1, build: 'updown', base: 'stock', wrap: true },
    stock: { to: 'foundation', draw: 1, redeals: 0 },
    winWhen: 'tableauEmpty',
    options: ['wrap', 'scoring'],
    difficulty: 2,
  },
  {
    id: 'pyramid', family: 'pairing', decks: 1, layout: 'pyramid',
    name: N('Pyramid', 'Pyramid'),
    blurb: N('Remove pairs of uncovered cards that add up to 13 (jack 11, queen 12); kings go alone. Clear the whole pyramid.',
      'Ta bort par av frilagda kort som tillsammans blir 13 (knekt 11, dam 12); kungar tas bort ensamma. Töm hela pyramiden.'),
    peaks: 'pyramid',
    foundation: { count: 1, build: 'pairs13' },
    stock: { to: 'waste', draw: 1, redeals: 2 },
    winWhen: 'tableauEmpty',
    options: ['redeals', 'scoring'],
    difficulty: 4,
  },
  {
    id: 'acesup', family: 'pairing', decks: 1, layout: 'acesup',
    name: N('Aces Up', 'Ess upp'),
    blurb: N('Deal a card to each of four columns. Discard any top card if a higher card of the same suit is on top of another column. Win with only the four aces left.',
      'Ge ett kort till var och en av fyra högar. Släng ett översta kort om ett högre kort i samma svit ligger överst i en annan hög. Du vinner när bara de fyra essen är kvar.'),
    tableau: { count: 4, deal: [1, 1, 1, 1], faceUp: 'all', build: 'none', move: 'one', empty: 'any' },
    foundation: { count: 1, build: 'acesup' },
    stock: { to: 'tableau', draw: 4, redeals: 0 },
    winWhen: 'acesup',
    aceHigh: true,
    options: ['scoring'],
    difficulty: 5,
  },
];

export const VARIANT_IDS = VARIANTS.map((v) => v.id);
const BY_ID = new Map(VARIANTS.map((v) => [v.id, v]));
export const variantById = (id) => BY_ID.get(id) || VARIANTS[0];

// ---------------------------------------------------------------- options
// Player-selectable rule options. `applies` lists the variant option keys
// that show the option; `values` are presented in order, `def` per variant
// comes from the variant definition when not given.

export const RULE_OPTIONS = {
  draw: { name: N('Cards per turn', 'Kort per vändning'), values: [1, 3] },
  redeals: { name: N('Passes through the stock', 'Varv genom talongen'), values: [0, 1, 2, 3, Infinity],
    label: (v) => (v === Infinity ? N('Unlimited', 'Obegränsat') : v === 0 ? N('One pass', 'Ett varv') : N(`${v + 1} passes`, `${v + 1} varv`)) },
  scoring: { name: N('Scoring', 'Poängräkning'), values: ['standard', 'vegas', 'vegas-cumulative', 'none'],
    label: (v) => ({ standard: N('Standard', 'Standard'), vegas: N('Vegas', 'Vegas'), 'vegas-cumulative': N('Vegas, cumulative', 'Vegas, ackumulerad'), none: N('None', 'Ingen') }[v]) },
  empty: { name: N('Empty columns take', 'Tomma högar tar'), values: ['K', 'any'],
    label: (v) => (v === 'K' ? N('Kings only', 'Bara kungar') : N('Any card', 'Vilket kort som helst')) },
  takeBack: { name: N('Take cards back from foundations', 'Ta tillbaka kort från grundhögar'), values: [true, false] },
  cells: { name: N('Free cells', 'Fria celler'), values: [1, 2, 3, 4, 5, 6] },
  suits: { name: N('Suits', 'Sviter'), values: [1, 2, 4] },
  spiderEmpty: { name: N('Deal onto empty columns', 'Ge till tomma högar'), values: [false, true],
    label: (v) => (v ? N('Allowed', 'Tillåtet') : N('Not allowed (classic)', 'Inte tillåtet (klassiskt)')) },
  wrap: { name: N('Wrap king and ace', 'Gå runt mellan kung och ess'), values: [false, true] },
  forty: { name: N('Move runs', 'Flytta följder'), values: [false, true],
    label: (v) => (v ? N('Whole runs (relaxed)', 'Hela följder (förenklat)') : N('One card (classic)', 'Ett kort (klassiskt)')) },
  autoplay: { name: N('Auto-move to foundations', 'Flytta automatiskt till grundhögar'), values: ['safe', 'all', 'off'],
    label: (v) => ({ safe: N('Safe cards', 'Säkra kort'), all: N('Always', 'Alltid'), off: N('Off', 'Av') }[v]) },
};

/** Default rule values for a variant. */
export function defaultRules(v) {
  const r = {
    draw: v.stock ? v.stock.draw : 1,
    redeals: v.stock ? v.stock.redeals : 0,
    scoring: v.scoring || 'standard',
    empty: v.tableau ? v.tableau.empty : 'any',
    takeBack: true,
    cells: v.cells || 0,
    suits: v.suits || 4,
    spiderEmpty: false,
    wrap: !!v.foundation.wrap,
    forty: false,
    autoplay: 'safe',
  };
  return r;
}

/** The option keys shown for a variant (plus auto-move for every variant with suit foundations). */
export function optionKeys(v) {
  const keys = [...(v.options || [])];
  if (v.foundation.build === 'suit-up') keys.push('autoplay');
  return keys;
}
