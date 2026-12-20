// The cast of Super Solitaire: seven hosts (one per venue), fourteen guests
// and four challengers (bosses at levels 10, 20, 30 and 40).
//
// Each entry pins the traits that define the persona (outfit, hair, props,
// accessories ...) and a seeded RNG fills in the rest (face shape, nose,
// eyes, brows ...), so everyone looks distinct and stays the same on every run.

import { rng, hashString } from './util.js';
import { quotesFor, BOSS_QUOTES } from './quotes.js';

// Quote categories are from the player's point of view everywhere: 'win' is
// said when the player wins, 'lose' when the player loses. The challengers'
// pools are written from their own side, so swap them here.
function bossQuotes(boss) {
  const q = BOSS_QUOTES[boss];
  return { ...q, win: q.lose, lose: q.win };
}

export const VENUES = ['bar', 'resort', 'lounge', 'livingroom', 'breakroom', 'cafe', 'beach'];

export const SKIN = ['#f7dfcc', '#efcbb0', '#e3b593', '#d5a07b', '#c68c62', '#b2774e', '#9a613d', '#7e4c2f', '#633924', '#4b2b1b'];
export const HAIR = {
  black: '#1b1311', dark: '#352015', brown: '#5b3820', chestnut: '#86522c', auburn: '#7d321a', red: '#a8431d',
  blonde: '#c99d5c', sandy: '#b8864a', platinum: '#e8dcc2', grey: '#8e8a86', white: '#ece9e4', blueblack: '#151a26', pink: '#e07ab0',
};
export const EYES = { brown: '#5a3416', dark: '#36200f', hazel: '#7d6a2a', green: '#4c7d3c', blue: '#3c6ea8', grey: '#6a7884', amber: '#a66b1c' };

const FACES = ['oval', 'round', 'square', 'long', 'heart', 'diamond'];
const NOSES = ['straight', 'button', 'roman', 'wide', 'aquiline'];
const EYE_TYPES = ['almond', 'round', 'hooded', 'narrow', 'down'];
const VENUE_DRINK = { bar: 'cocktail', resort: 'coconut', lounge: 'whisky', livingroom: 'teacup', breakroom: 'mug', cafe: 'mug', beach: 'coconut' };

/** Fill in every trait not given explicitly, deterministically from the id. */
export function generateTraits(id, base, scene) {
  const R = rng(hashString(id));
  const pick = (a) => a[Math.floor(R() * a.length)];
  const fem = !!base.fem;
  const t = {
    seed: hashString(id) % 100000,
    face: pick(FACES), jaw: fem ? 0.9 + R() * 0.1 : 1 + R() * 0.12,
    nose: pick(NOSES), noseW: 0.9 + R() * 0.3,
    eyes: pick(EYE_TYPES), eyeColor: pick([EYES.brown, EYES.brown, EYES.dark, EYES.hazel, EYES.green, EYES.amber]),
    eyeGap: 22 + R() * 2.5,
    skin: pick(SKIN),
    lashes: fem, lipFull: fem ? 1.15 + R() * 0.25 : 0.9 + R() * 0.2, mouthW: 0.92 + R() * 0.18,
    brow: fem ? 0.75 + R() * 0.2 : 1.05 + R() * 0.4, arch: fem ? 3 : 1.5,
    blush: fem ? 0.4 : 0.22,
    build: fem ? pick(['slim', 'curvy']) : pick(['average', 'broad', 'slim', 'heavy']),
    age: 0.2, hair: 'short', hairColor: HAIR.dark, facial: 'none', eyewear: 'none', hat: 'none',
    outfit: 'tshirt', outfitColor: '#f3ede0', pattern: 'plain', acc: [], prop: 'none',
    drinkType: VENUE_DRINK[scene] || 'mug',
    ...base,
  };
  if (!base.acc) t.acc = [];
  return t;
}

const L = (en, sv) => ({ en, sv });

// [id, kind, scene, name, title, bio, archetype, personal lines, colour, traits]
const CAST = [
  // ---------------------------------------------------------------- hosts
  ['max', 'host', 'bar', 'Max Malone', L('The Bartender', 'Bartendern'),
    L('Runs the Ace of Clubs bar. Shakes a mean cocktail and deals an even meaner Klondike.', 'Driver baren Klöver Ess. Skakar en vass cocktail och lägger en ännu vassare Klondike.'),
    'cool', { greet: ['Welcome to the Ace of Clubs! What\'ll it be, Klondike on the rocks?', 'Välkommen till Klöver Ess! Vad får det vara, Klondike on the rocks?'] }, '#c0392b',
    { skin: SKIN[2], age: 0.35, hair: 'slick', hairColor: HAIR.dark, facial: 'handlebar', outfit: 'vest', outfitColor: '#1f1a18', pattern: 'pinstripe', patternColor: '#4a3a34', outfitColor2: '#f7f3ea', neck: 'bowtie', tieColor: '#8b1e2b', acc: ['watchchain'], badge: 'MAX', tattoo: true, build: 'broad', face: 'square', eyeColor: EYES.hazel, drink: '#ff6b5a', accent: '#f6d24a' }],
  ['leilani', 'host', 'resort', 'Leilani Kahale', L('The Pool Concierge', 'Poolvärdinnan'),
    L('Knows every sun lounger by name and every card game by heart. Brings coconuts.', 'Kan varje solstol vid namn och varje kortspel utantill. Bjuder på kokosnötter.'),
    'sunny', { greet: ['Aloha! Your lounger, your coconut, your cards. Relax and deal!', 'Aloha! Din solstol, din kokosnöt, dina kort. Slappna av och lägg ut!'] }, '#11a3a3',
    { fem: true, skin: SKIN[5], hair: 'long', hairColor: HAIR.black, outfit: 'dress', outfitColor: '#0f8a8a', pattern: 'hibiscus', patternColor: '#ff5a6e', patternColor2: '#ffe0b2', acc: ['flower', 'earrings', 'bangles'], flowerColor: '#ff4f6d', lips: '#c2484a', build: 'curvy', face: 'heart', eyes: 'almond', eyeColor: EYES.dark, age: 0.1, dimples: true }],
  ['velvet', 'host', 'lounge', 'Dexter "Velvet" Vaughn', L('The Jazz Crooner', 'Jazzcroonern'),
    L('Plays piano at the Blue Note Lounge and sings between deals. Never misses a beat or a free cell.', 'Spelar piano på Blue Note Lounge och sjunger mellan givarna. Missar aldrig ett taktslag eller en ledig cell.'),
    'cool', { greet: ['Good evening. Let\'s make this game swing.', 'God afton. Nu får vi det här partiet att svänga.'] }, '#5c6bc0',
    { skin: SKIN[8], age: 0.62, hair: 'short', hairColor: HAIR.grey, facial: 'goatee', hat: 'fedora', hatColor: '#2a2430', hatBand: '#8b1e2b', outfit: 'suit', outfitColor: '#15131a', outfitColor2: '#fbf8f2', neck: 'bowtie', tieColor: '#141414', pocketSquare: '#c0392b', acc: ['rings', 'cufflinks'], build: 'average', face: 'long', eyes: 'hooded', eyeColor: EYES.dark }],
  ['greta', 'host', 'livingroom', 'Greta Lindqvist', L('The Patience Grandma', 'Patiensmormor'),
    L('Has played a game of patience every morning since 1962. Bakes cinnamon buns while the cards settle.', 'Har lagt en patiens varje morgon sedan 1962. Bakar kanelbullar medan korten lägger sig.'),
    'wise', { greet: ['Come in, come in! The coffee is on and the cards are shuffled.', 'Kom in, kom in! Kaffet är på och korten är blandade.'], win: ['Now that deserves a cinnamon bun!', 'Det där förtjänar en kanelbulle!'] }, '#c96a7a',
    { fem: true, skin: SKIN[0], age: 0.88, hair: 'perm', hairColor: HAIR.white, eyes: 'hooded', eyeColor: EYES.blue, eyewear: 'round', frameColor: '#8a5a8a', glassChain: true, outfit: 'cardigan', outfitColor: '#c96a7a', outfitColor2: '#f6f1e6', buttonColor: '#f4e6c8', acc: ['pearls', 'studs'], drinkType: 'teacup', accent: '#4a6ac8', build: 'curvy', face: 'round', blush: 0.55, dimples: true, lips: '#c06a74' }],
  ['priya', 'host', 'breakroom', 'Priya Raman', L('The Office Champion', 'Kontorets mästare'),
    L('Senior accountant, break-room legend. Can finish a FreeCell in the time it takes the kettle to boil.', 'Senior redovisningsekonom och fikarumslegend. Klarar en FreeCell på den tid det tar för vattnet att koka.'),
    'chatty', { greet: ['Fifteen minutes of break. Plenty of time for a quick game!', 'Femton minuters rast. Gott om tid för ett snabbt parti!'] }, '#e53935',
    { fem: true, skin: SKIN[6], hair: 'ponytail', hairColor: HAIR.black, accent: '#e53935', eyewear: 'cateye', frameColor: '#3a1a2a', outfit: 'shirt', outfitColor: '#dfe8f5', acc: ['lanyard', 'watch', 'studs'], lanyardColor: '#e53935', bindi: '#b0103a', mugText: 'BRB', mugColor: '#ffd54f', mugInk: '#4a2a00', nails: '#c2185b', build: 'slim', face: 'oval', eyes: 'almond', eyeColor: EYES.dark, age: 0.2, lips: '#a04a5a' }],
  ['mateo', 'host', 'cafe', 'Mateo Rossi', L('The Barista', 'Baristan'),
    L('Draws a heart in every latte and plays Spider on the counter between orders.', 'Ritar ett hjärta i varje latte och lägger Spindelharpan på disken mellan beställningarna.'),
    'friendly', { greet: ['One flat white and one fresh deal, coming right up!', 'En flat white och en ny giv, kommer strax!'] }, '#8d5a3a',
    { skin: SKIN[3], age: 0.2, hair: 'topknot', hairColor: HAIR.dark, facial: 'beard', outfit: 'apron', outfitColor: '#6a4a32', outfitColor2: '#2b2b2b', logo: '☕', tattoo: true, acc: ['studs'], latteArt: true, build: 'average', face: 'oval', eyeColor: EYES.green }],
  ['kai', 'host', 'beach', 'Kai Nakamura', L('The Lifeguard', 'Livräddaren'),
    L('Watches the waves all day and plays Golf solitaire in the lifeguard tower. Wears sunscreen like war paint.', 'Vakar över vågorna hela dagen och lägger Golfpatiens i livräddartornet. Bär solkräm som krigsmålning.'),
    'sunny', { greet: ['Surf\'s up and so are the cards! Grab a spot on the sand.', 'Vågorna är höga och korten är framme! Ta en plats i sanden.'] }, '#ff7043',
    { skin: SKIN[4], age: 0.15, hair: 'shaggy', hairColor: HAIR.sandy, zinc: true, eyewear: 'onhead', frameColor: '#ff6f00', outfit: 'lifeguard', outfitColor: '#e53935', acc: ['whistle'], lanyardColor: '#ffeb3b', freckles: true, build: 'broad', face: 'oval', eyes: 'almond', eyeColor: EYES.brown }],

  // ---------------------------------------------------------------- guests
  ['lucia', 'guest', 'bar', 'Lucía Moreno', L('The Salsa Dancer', 'Salsadansösen'),
    L('Dances until midnight, then plays Klondike until dawn. Every move has rhythm.', 'Dansar till midnatt och lägger Klondike till gryningen. Varje drag har rytm.'),
    'cheeky', { greet: ['One, two, three... deal! Keep up!', 'Ett, två, tre... ge! Häng med!'] }, '#ff2d55',
    { fem: true, skin: SKIN[4], hair: 'wavy', hairColor: HAIR.auburn, acc: ['flower', 'earrings', 'bangles'], flowerColor: '#ff2d55', outfit: 'dress', outfitColor: '#c2102e', pattern: 'dots', patternColor: '#fff4e6', lips: '#c2102e', gloss: true, eyeliner: true, eyeshadow: '#8a3a3a', drink: '#ff7aa2', nails: '#c2102e', build: 'curvy', face: 'heart', age: 0.12 }],
  ['tony', 'guest', 'bar', 'Big Tony Russo', L('The Trucker', 'Långtradarchauffören'),
    L('Two million miles on the road and a deck of cards in every glovebox.', 'Tvåhundra tusen mil på vägarna och en kortlek i varje handskfack.'),
    'friendly', { greet: ['Pull up a stool, buddy. I got time till my next haul.', 'Ta en pall, kompis. Jag har tid till nästa körning.'] }, '#2e7d32',
    { skin: SKIN[1], age: 0.5, hair: 'buzz', hairColor: HAIR.brown, facial: 'beard', hat: 'cap', hatColor: '#2e5a32', visorLogo: '♣', accent: '#f6d24a', outfit: 'tshirt', outfitColor: '#3a3a44', acc: ['chain'], tattoo: true, hairyArms: true, drinkType: 'whisky', build: 'heavy', face: 'round', eyeColor: EYES.blue }],
  ['liv', 'guest', 'resort', 'Olivia "Liv" Bennett', L('The Tourist', 'Turisten'),
    L('On her first holiday in ten years. Has brought three novels, two hats and one very lucky deck.', 'På sin första semester på tio år. Har med sig tre romaner, två hattar och en mycket tursam kortlek.'),
    'chatty', { greet: ['Is this seat taken? Oh, I just love a game by the pool!', 'Är det ledigt här? Åh, jag älskar ett parti vid poolen!'] }, '#ffb300',
    { fem: true, skin: SKIN[0], freckles: true, hair: 'bob', hairColor: HAIR.red, hat: 'sunhat', hatColor: '#e8cf94', hatBand: '#2a7ab8', hatFlower: '#ff8a65', eyewear: 'sunglasses', frameColor: '#ffffff', outfit: 'dress', outfitColor: '#fdf6d8', pattern: 'floral', patternColor: '#ffb300', patternColor2: '#4fc3f7', acc: ['bangles'], drinkType: 'cocktail', drink: '#ffd34a', build: 'slim', age: 0.3, eyeColor: EYES.green, lips: '#d0606a' }],
  ['ingrid', 'guest', 'resort', 'Ingrid Holm', L('The Yoga Instructor', 'Yogainstruktören'),
    L('Teaches sunrise yoga, then lays out a calm game of patience. Breathes in, plays an ace.', 'Håller soluppgångsyoga och lägger sedan en lugn patiens. Andas in, spelar ett ess.'),
    'cool', { greet: ['Breathe in... and deal. Namaste.', 'Andas in... och ge. Namaste.'] }, '#7e57c2',
    { fem: true, skin: SKIN[0], hair: 'bun', hairColor: HAIR.platinum, outfit: 'tank', outfitColor: '#7e57c2', acc: ['studs'], drinkType: 'teacup', accent: '#43a047', build: 'slim', face: 'oval', eyes: 'almond', eyeColor: EYES.blue, age: 0.25 }],
  ['jamal', 'guest', 'lounge', 'Jamal Carter', L('The Saxophonist', 'Saxofonisten'),
    L('Plays the late set at the Blue Note and solitaire on the tour bus. Improvises everything.', 'Spelar sena setet på Blue Note och patiens i turnébussen. Improviserar allt.'),
    'cool', { greet: ['Hey, cat. Let\'s improvise a little game.', 'Tjena, polarn. Vi improviserar ett litet parti.'] }, '#8e44ad',
    { skin: SKIN[7], age: 0.35, hair: 'short', hairColor: HAIR.black, facial: 'goatee', hat: 'beret', hatColor: '#1d1d24', eyewear: 'round', frameColor: '#c9a44a', outfit: 'vest', outfitColor: '#3a2440', outfitColor2: '#e8d8b8', acc: ['rings'], build: 'slim', face: 'long', eyeColor: EYES.brown }],
  ['vivienne', 'guest', 'lounge', 'Vivienne Noir', L('The Chanteuse', 'Sångerskan'),
    L('Sings torch songs under a single spotlight. Plays Forty Thieves with silk gloves on.', 'Sjunger sorgsna ballader i en ensam strålkastare. Lägger Fyrtio rövare med sidenhandskar.'),
    'cool', { greet: ['Darling... shall we play something slow and dramatic?', 'Älskling... ska vi spela något långsamt och dramatiskt?'] }, '#3949ab',
    { fem: true, skin: SKIN[2], hair: 'long', hairColor: HAIR.platinum, outfit: 'gown', outfitColor: '#1a3a7a', acc: ['earrings', 'pearls'], gloves: '#141418', lips: '#a0102a', gloss: true, eyeliner: true, mole: true, eyeshadow: '#3a4a8a', drinkType: 'champagne', build: 'curvy', face: 'heart', eyes: 'almond', eyeColor: EYES.grey, age: 0.3 }],
  ['kofi', 'guest', 'livingroom', 'Kofi Mensah', L('The Retired Teacher', 'Den pensionerade läraren'),
    L('Taught mathematics for forty years. Now he plays patience and explains the odds to anyone who listens.', 'Undervisade i matematik i fyrtio år. Nu lägger han patiens och förklarar oddsen för alla som lyssnar.'),
    'wise', { greet: ['Ah, a student! Sit, let us study the cards together.', 'Ah, en elev! Sätt dig, så studerar vi korten tillsammans.'] }, '#e0a419',
    { skin: SKIN[9], age: 0.82, hair: 'balding', hairColor: HAIR.white, facial: 'beard', eyewear: 'reading', frameColor: '#3a2a1a', outfit: 'shirt', outfitColor: '#f4ead0', pattern: 'kente', patternColor: '#e0a419', patternColor2: '#1d7a3a', drinkType: 'teacup', accent: '#c62828', build: 'average', face: 'square', eyes: 'hooded', eyeColor: EYES.dark }],
  ['meilin', 'guest', 'livingroom', 'Mei Lin Chen', L('The Mahjong Champion', 'Mahjongmästarinnan'),
    L('Undefeated at the community centre for thirty years. Switched to solitaire because nobody would play her anymore.', 'Obesegrad på träffpunkten i trettio år. Började med patiens eftersom ingen längre ville spela mot henne.'),
    'cheeky', { greet: ['You again? Good. I need someone to beat.', 'Du igen? Bra. Jag behöver någon att slå.'] }, '#b71c1c',
    { fem: true, skin: SKIN[1], age: 0.76, hair: 'bob', hairColor: HAIR.dark, outfit: 'dress', outfitColor: '#b71c1c', pattern: 'floral', patternColor: '#ffd54f', patternColor2: '#ffecb3', acc: ['earrings', 'bangles', 'pearls'], drinkType: 'teacup', accent: '#2e7d32', build: 'slim', face: 'oval', eyes: 'narrow', eyeColor: EYES.dark, lips: '#a83a3a' }],
  ['fatima', 'guest', 'breakroom', 'Fatima Haddad', L('The Engineer', 'Ingenjören'),
    L('Designs bridges by day. Solves Spider with four suits during lunch and calls it a warm-up.', 'Konstruerar broar på dagarna. Löser Spindelharpan med fyra färger på lunchen och kallar det uppvärmning.'),
    'nerdy', { greet: ['I calculated a ninety-two percent chance this deal comes out. Shall we test it?', 'Jag räknade ut nittiotvå procents chans att den här går ut. Ska vi testa?'] }, '#2f5d8a',
    { fem: true, skin: SKIN[4], hair: 'hijab', hijabColor: '#2f5d8a', eyewear: 'glasses', frameColor: '#222', outfit: 'suit', outfitColor: '#3e4a5a', outfitColor2: '#f3efe6', acc: ['lanyard', 'watch'], lanyardColor: '#43a047', mugText: 'Σ', mugColor: '#e0f2f1', mugInk: '#00695c', build: 'slim', face: 'oval', eyes: 'almond', eyeColor: EYES.hazel, age: 0.28 }],
  ['henrik', 'guest', 'breakroom', 'Dr. Henrik Berg', L('The Lab Chemist', 'Labbkemisten'),
    L('Has worked in the same lab for thirty years. Grumbles at the coffee machine, smiles at a good game.', 'Har jobbat i samma labb i trettio år. Muttrar åt kaffemaskinen, ler åt ett bra parti.'),
    'grumpy', { greet: ['Hmph. Five minutes. Then back to the experiments.', 'Hmpf. Fem minuter. Sen tillbaka till experimenten.'] }, '#1565c0',
    { skin: SKIN[0], age: 0.66, hair: 'balding', hairColor: HAIR.grey, facial: 'moustache', eyewear: 'glasses', frameColor: '#3a3a3a', outfit: 'labcoat', outfitColor2: '#dfe8f5', neck: 'tie', tieColor: '#1565c0', mugText: 'E=mc²', mugColor: '#ffffff', mugInk: '#1565c0', build: 'heavy', face: 'long', nose: 'roman', eyes: 'down', eyeColor: EYES.grey }],
  ['aiko', 'guest', 'cafe', 'Aiko Tanaka', L('The Gamer', 'Gamern'),
    L('Speedruns video games and solitaire alike. Holds the café record for the fastest Klondike.', 'Speedrunnar både tv-spel och patiens. Håller kaféets rekord i snabbaste Klondike.'),
    'cheeky', { greet: ['New personal best incoming! Ready... go!', 'Nytt personbästa på väg! Klara... gå!'] }, '#7c4dff',
    { fem: true, skin: SKIN[1], hair: 'bob', hairColor: HAIR.pink, hat: 'headphones', hatColor: '#f4f4f8', accent: '#7c4dff', outfit: 'hoodie', outfitColor: '#9fa8da', shirtText: '★', mugColor: '#ede7f6', mugText: 'GG', mugInk: '#7c4dff', build: 'slim', face: 'round', eyes: 'round', eyeColor: EYES.brown, age: 0, freckles: true, lips: '#d06a7a' }],
  ['chloe', 'guest', 'cafe', 'Chloé Dubois', L('The Painter', 'Konstnären'),
    L('Sketches the café regulars and plays solitaire with paint on her fingers. Sees colours in every suit.', 'Skissar kaféets stamgäster och lägger patiens med färg på fingrarna. Ser färger i varje svit.'),
    'friendly', { greet: ['Bonjour! Red on black... like a painting, non?', 'Bonjour! Rött på svart... som en målning, eller hur?'] }, '#1d2a5a',
    { fem: true, skin: SKIN[2], hair: 'pixie', hairColor: HAIR.dark, hat: 'beret', hatColor: '#c62828', outfit: 'tshirt', outfitColor: '#ffffff', pattern: 'stripes', patternColor: '#1d2a5a', outfitColor2: '#e53935', acc: ['earrings', 'scarf'], drinkType: 'teacup', accent: '#c62828', build: 'slim', face: 'heart', eyes: 'almond', eyeColor: EYES.hazel, eyeliner: true, lips: '#b8283a', mole: true, age: 0.2 }],
  ['sven', 'guest', 'beach', 'Sven Ek', L('The Old Fisherman', 'Gamle fiskaren'),
    L('Sixty years at sea. Mends nets, tells tall tales and plays patience while the herring bite.', 'Sextio år till sjöss. Lagar nät, drar skepparhistorier och lägger patiens medan strömmingen nappar.'),
    'wise', { greet: ['Sit down, young one. The tide is out and the cards are in.', 'Sätt dig, unge. Det är ebb och korten är framme.'] }, '#1f3f78',
    { skin: SKIN[1], age: 0.88, hair: 'short', hairColor: HAIR.white, facial: 'beard', hat: 'beanie', hatColor: '#1f3f78', outfit: 'sweater', outfitColor: '#e8e0cc', mugColor: '#1f3f78', drinkType: 'mug', build: 'broad', face: 'square', eyes: 'hooded', eyeColor: EYES.blue, nose: 'roman', hairyArms: true }],
  ['zara', 'guest', 'beach', 'Zara Okafor', L('The Volleyball Star', 'Beachvolleystjärnan'),
    L('National beach volleyball champion. Plays solitaire between matches to keep her focus razor sharp.', 'Nationell mästare i beachvolleyboll. Lägger patiens mellan matcherna för att hålla fokus knivskarpt.'),
    'cheeky', { greet: ['Bump, set, deal! Let\'s go!', 'Bagger, fingerslag, giv! Nu kör vi!'] }, '#00acc1',
    { fem: true, skin: SKIN[8], hair: 'locs', hairColor: HAIR.black, locWrap: '#ffeb3b', hat: 'visor', hatColor: '#ffeb3b', outfit: 'tank', outfitColor: '#00acc1', acc: ['studs', 'watch'], drinkType: 'cocktail', drink: '#ff8a65', build: 'slim', face: 'oval', eyes: 'almond', eyeColor: EYES.dark, age: 0.1, lips: '#7a3a3a' }],
];

const BOSSES = [
  ['vic', 10, 'lounge', 'Slick Vic Valentino', L('Challenger · The Card Shark', 'Utmanare · Korthajen'),
    L('Green visor, quick hands and an ace up every sleeve. Has never lost a game he dealt himself.', 'Grön skärm, snabba händer och ett ess i varje ärm. Har aldrig förlorat ett parti han gett själv.'),
    '#1f9a5a', 'shark',
    { skin: SKIN[3], age: 0.45, hair: 'slick', hairColor: HAIR.black, facial: 'pencil', eyes: 'narrow', eyeColor: EYES.grey, hat: 'visor', visorClear: true, hatColor: '#1f9a5a', outfit: 'vest', outfitColor: '#2a2a30', pattern: 'pinstripe', patternColor: '#6a6a80', outfitColor2: '#f7f3ea', neck: 'bowtie', tieColor: '#0f6a4a', garters: '#c62828', acc: ['rings', 'watchchain'], goldTooth: true, prop: 'toothpick', gem: '#3fe0b0', restR: 'card', drinkType: 'whisky', build: 'broad', face: 'diamond', brow: 1.3 }],
  ['goldie', 20, 'cafe', 'Duchess Goldie Sterling', L('Challenger · The High Roller', 'Utmanare · Storspelaren'),
    L('Owns three casinos, two yachts and a diamond for every day of the week. Bets the yacht on every deal.', 'Äger tre kasinon, två jakter och en diamant för varje veckodag. Satsar jakten på varje giv.'),
    '#ffc107', 'roller',
    { fem: true, skin: SKIN[2], age: 0.55, hair: 'wavy', hairColor: HAIR.platinum, eyewear: 'cateye', frameColor: '#c9a030', outfit: 'gown', outfitColor: '#d4a017', acc: ['stole', 'pearls', 'earrings', 'rings', 'bangles'], gem: '#7fd8ff', lips: '#b0103a', gloss: true, mole: true, eyeshadow: '#8a6a3a', eyeliner: true, nails: '#b0103a', restR: 'chip', accent: '#c62828', drinkType: 'champagne', build: 'curvy', face: 'heart', eyes: 'almond', eyeColor: EYES.green }],
  ['marvello', 30, 'resort', 'The Great Marvello', L('Challenger · The Magician', 'Utmanare · Trollkarlen'),
    L('Pulls aces from thin air and doves from his hat. Swears every one of his deals is perfectly fair.', 'Trollar fram ess ur tomma luften och duvor ur hatten. Svär på att varje giv är helt rättvis.'),
    '#9c27b0', 'magician',
    { skin: SKIN[5], age: 0.5, hair: 'short', hairColor: HAIR.black, facial: 'handlebar', hat: 'tophat', hatColor: '#121216', hatBand: '#7b1fa2', hatCard: true, outfit: 'suit', outfitColor: '#1a1424', outfitColor2: '#ffffff', neck: 'bowtie', tieColor: '#7b1fa2', pocketSquare: '#ce93d8', gloves: '#fbfbfb', restR: 'wand', capeColor: '#1a0f2a', capeLining: '#7b1fa2', drinkType: 'none', build: 'average', face: 'diamond', brow: 1.4, eyes: 'almond', eyeColor: EYES.amber }],
  ['queen', 40, 'breakroom', 'Queen Regina of Patience', L('Final Challenger · The Solitaire Grandmaster', 'Sista utmanaren · Patiensens stormästarinna'),
    L('The undefeated Grandmaster of every patience ever laid. Crowned in kings and queens, she awaits at the fortieth table.', 'Den obesegrade stormästarinnan i varje patiens som någonsin lagts. Krönt med kungar och damer väntar hon vid det fyrtionde bordet.'),
    '#e91e63', 'queen',
    { fem: true, skin: SKIN[7], age: 0.4, hair: 'long', hairColor: HAIR.blueblack, outfit: 'gown', outfitColor: '#6a0f3a', acc: ['earrings', 'pearls', 'rings'], gem: '#ff2d6a', capeColor: '#5a0a2a', capeLining: '#e8c060', lips: '#8a0f3a', eyeshadow: '#9a2a6a', eyeliner: true, gloss: true, restL: 'showfan', drinkType: 'champagne', build: 'curvy', face: 'heart', eyes: 'almond', eyeColor: EYES.amber, portraitBox: [60, -6, 280, 280] }],
];

export const ROSTER = [
  ...CAST.map(([id, kind, scene, name, title, bio, arch, personal, color, tr]) => Object.freeze({
    id, kind, scene, name, title, bio, color, archetype: arch,
    quotes: quotesFor(arch, personal), traits: generateTraits(id, { ...tr, name }, scene),
  })),
  ...BOSSES.map(([id, level, scene, name, title, bio, color, boss, tr]) => Object.freeze({
    id, kind: 'boss', level, scene, name, title, bio, color,
    quotes: bossQuotes(boss), traits: generateTraits(id, { ...tr, boss, name }, scene),
  })),
];
