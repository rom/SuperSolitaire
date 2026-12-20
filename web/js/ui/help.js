// Built-in online help: the game, controls, every variant, the rule options,
// the campaign and scoring. Text lives here as {en, sv} so the help travels
// with the variant catalogue it describes.

import { tr, t } from '../i18n.js';
import { esc } from '../app.js';
import { VARIANTS, FAMILIES, RULE_OPTIONS } from '../engine/variants.js';
import { DIFFICULTIES, DIFF_TUNING, LEVELS, levelSpec, RANKS, xpForRank } from '../engine/campaign.js';
import { keys, keyLabel, ACTIONS } from '../settings.js';
import { variantById } from '../engine/variants.js';

export const HELP_TABS = ['basics', 'controls', 'variants', 'options', 'campaign', 'scoring', 'about'];

const N = (en, sv) => ({ en, sv });
const P = (o) => `<p>${tr(o)}</p>`;

const BASICS = [
  N('<b>Solitaire</b> (in Swedish <i>patiens</i>) is played alone with one or two decks of cards. The aim of most games is to move every card to the <b>foundations</b>, building each suit up from ace to king.',
    '<b>Patiens</b> spelas ensam med en eller två kortlekar. I de flesta varianter är målet att flytta alla kort till <b>grundhögarna</b> och bygga varje svit från ess till kung.'),
  N('The <b>tableau</b> is the set of columns in the middle of the table. In most games you build down in the tableau, for example a red 9 on a black 10. Only face-up cards can be moved; when you uncover a face-down card it turns over by itself.',
    '<b>Spelbordet</b> (tablån) är högarna mitt på bordet. I de flesta varianter bygger du nedåt där, till exempel en röd nia på en svart tia. Bara kort med framsidan upp kan flyttas; när ett dolt kort friläggs vänds det automatiskt.'),
  N('The <b>stock</b> holds the cards that were not dealt. Click it to turn cards onto the <b>waste</b>, or, in Spider-like games, to deal a new row. When the stock is empty you may be able to turn the waste over and go through it again.',
    '<b>Talongen</b> innehåller korten som inte delades ut. Klicka på den för att vända kort till <b>slänghögen</b>, eller i spindelvarianter för att ge en ny rad. När talongen är tom kan du ibland vända slänghögen och gå igenom den igen.'),
  N('<b>Free cells</b> (FreeCell family) hold one card each and are your parking spaces. <b>Reserves</b> (Canfield) are cards waiting to be played.',
    '<b>Fria celler</b> (FreeCell-familjen) rymmer ett kort var och är dina parkeringsplatser. <b>Reserven</b> (Canfield) är kort som väntar på att spelas.'),
  N('<b>Moving cards.</b> Drag a card (or a run of cards) and drop it on another pile. Or simply tap / click a card: it jumps to the best place it can go, foundations first. In the settings you can switch to <i>tap to select, tap to place</i>.',
    '<b>Flytta kort.</b> Dra ett kort (eller en följd av kort) och släpp det på en annan hög. Eller tryck/klicka bara på ett kort: det hoppar till bästa möjliga plats, grundhögarna först. I inställningarna kan du byta till <i>tryck för att välja, tryck för att lägga</i>.'),
  N('<b>Help while playing.</b> <i>Hint</i> shows a good move, <i>Undo</i> takes moves back, and <i>Finish</i> appears when the rest of the game can be played automatically. Cards that can safely go to the foundations move there by themselves (you can change that per variant).',
    '<b>Hjälp under spelet.</b> <i>Tips</i> visar ett bra drag, <i>Ångra</i> tar tillbaka drag och <i>Avsluta</i> visas när resten av spelet kan spelas automatiskt. Kort som säkert kan gå till grundhögarna flyttas dit av sig själva (det går att ändra för varje variant).'),
  N('<b>Modes.</b> <i>Campaign</i>: 40 levels in seven venues with bosses every tenth level, lives and progression. <i>Quick play</i>: any variant with any rules, as often as you like. <i>Demo</i>: watch the computer play; it starts by itself when the title screen is left alone.',
    '<b>Spellägen.</b> <i>Kampanj</i>: 40 nivåer i sju miljöer med en boss var tionde nivå, liv och utveckling. <i>Snabbspel</i>: vilken variant som helst med vilka regler som helst, hur ofta du vill. <i>Demo</i>: se datorn spela; den startar av sig själv när titelskärmen lämnas orörd.'),
  N('<b>Views.</b> Switch between the flat 2D table and the 3D table at any time with the 2D/3D button or <kbd>V</kbd>.',
    '<b>Vyer.</b> Växla mellan det platta 2D-bordet och 3D-bordet när som helst med 2D/3D-knappen eller <kbd>V</kbd>.'),
];

const CONTROLS = [
  N('<b>Mouse / touch:</b> drag cards, tap a card to send it to its best place, tap the stock to deal. Pinch-zoom is disabled so that dragging works on phones.',
    '<b>Mus / pekskärm:</b> dra kort, tryck på ett kort för att skicka det till bästa plats, tryck på talongen för att ge. Nypzoom är avstängd så att dragning fungerar på telefoner.'),
  N('<b>Keyboard:</b> the arrow keys move a cursor between the piles (up/down also move inside a column). Space or Enter picks up the cards under the cursor; move to another pile and press again to put them down. All keys can be changed in Settings → Keys.',
    '<b>Tangentbord:</b> piltangenterna flyttar en markör mellan högarna (upp/ned flyttar också inom en hög). Mellanslag eller Enter tar upp korten under markören; gå till en annan hög och tryck igen för att lägga ned dem. Alla tangenter kan ändras under Inställningar → Tangenter.'),
  N('<b>Gamepad:</b> D-pad or left stick moves the cursor, A picks up / puts down, B deals, X undoes, Y gives a hint, Start opens the menu.',
    '<b>Handkontroll:</b> styrkorset eller vänster spak flyttar markören, A tar upp / lägger ned, B ger från talongen, X ångrar, Y ger ett tips, Start öppnar menyn.'),
  N('<b>Language:</b> click a flag in the top right corner of the title screen to switch between English and Swedish, or choose it in Settings → Game → Language.',
    '<b>Språk:</b> klicka på en flagga uppe till höger på titelskärmen för att byta mellan engelska och svenska, eller välj under Inställningar → Spel → Språk.'),
  N('<b>Arcade launcher:</b> when the game runs inside the Arcade launcher, hold <kbd>Esc</kbd> (or Select + Start) to go back to the arcade, or use <i>Exit to arcade</i> in the menu.',
    '<b>Arkadstartaren:</b> när spelet körs i arkadstartaren håller du ned <kbd>Esc</kbd> (eller Select + Start) för att gå tillbaka till arkaden, eller väljer <i>Tillbaka till arkaden</i> i menyn.'),
];

const OPTION_HELP = {
  draw: N('How many cards are turned from the stock at once. With three, only the top one can be played, which makes the game much harder.', 'Hur många kort som vänds från talongen åt gången. Med tre kan bara det översta spelas, vilket gör spelet mycket svårare.'),
  redeals: N('How many times you may go through the stock. "One pass" means no redeal at all.', 'Hur många gånger du får gå igenom talongen. "Ett varv" betyder ingen omgivning alls.'),
  scoring: N('Standard: points for every card to a foundation and for turning cards. Vegas: you pay $52 for the deck and win $5 per foundation card. Cumulative Vegas carries your bank from game to game. None: no score.', 'Standard: poäng för varje kort till en grundhög och för vända kort. Vegas: du betalar 52 dollar för leken och får 5 dollar per kort på grundhögarna. Ackumulerad Vegas sparar kassan mellan spelen. Ingen: ingen poäng.'),
  empty: N('Which cards may be moved into an empty column: only kings (classic Klondike), or any card.', 'Vilka kort som får läggas i en tom hög: bara kungar (klassisk Klondike) eller vilket kort som helst.'),
  takeBack: N('Whether cards may be taken back from the foundations to the tableau.', 'Om kort får tas tillbaka från grundhögarna till spelbordet.'),
  cells: N('The number of free cells in FreeCell. Fewer cells make the game much harder.', 'Antalet fria celler i FreeCell. Färre celler gör spelet mycket svårare.'),
  suits: N('Spider with one suit is relaxing, two suits is a real challenge, four suits is for experts.', 'Spindel med en svit är avkopplande, två sviter är en riktig utmaning och fyra sviter är för experter.'),
  spiderEmpty: N('Classic Spider forbids dealing a new row while a column is empty. You can relax that rule.', 'Klassisk Spindel förbjuder att ge en ny rad medan en hög är tom. Du kan mildra den regeln.'),
  wrap: N('Whether an ace may follow a king (and a king an ace) on the discard pile.', 'Om ett ess får följa på en kung (och en kung på ett ess) på slänghögen.'),
  forty: N('Classic Forty Thieves moves one card at a time. The relaxed rule moves whole runs of one suit.', 'Klassiska Fyrtio rövare flyttar ett kort i taget. Den förenklade regeln flyttar hela följder i en svit.'),
  autoplay: N('Safe: cards that can never be needed in the tableau any more move to the foundations by themselves. Always: every card that can go up goes up. Off: you do it.', 'Säkra: kort som aldrig mer kan behövas på spelbordet flyttas till grundhögarna av sig själva. Alltid: varje kort som kan flyttas upp gör det. Av: du gör det själv.'),
};

const CAMPAIGN = [
  N('The campaign has <b>40 levels</b>, played in seven venues: the bar, the resort, the lounge, the living room, the break room, the café and the beach. Every venue has its own host, music and atmosphere, and every level ends with its own ending animation.',
    'Kampanjen har <b>40 nivåer</b> som spelas i sju miljöer: baren, resorten, loungen, vardagsrummet, fikarummet, kaféet och stranden. Varje miljö har sin egen värd, musik och stämning, och varje nivå slutar med en egen slutanimation.'),
  N('Every tenth level is a <b>boss</b>: a challenger plays against you at night with a clock. Level 40 is the Grandmaster.',
    'Var tionde nivå är en <b>boss</b>: en utmanare möter dig på natten med klockan tickande. Nivå 40 är Stormästaren.'),
  N('You start with <b>three lives</b>. Losing a level (running out of moves, out of time, or giving up) costs a life; beating a boss gives one back. When the lives are gone, your run ends and your score goes to the top 10 list.',
    'Du börjar med <b>tre liv</b>. Att förlora en nivå (inga drag kvar, tiden ute eller att ge upp) kostar ett liv; att besegra en boss ger tillbaka ett. När liven är slut är omgången över och poängen hamnar på topp 10-listan.'),
  N('Every won level raises your <b>XP</b>, <b>stamina</b> and <b>strength</b>. XP gives you ranks. Stamina gives you more time on the clock (+1 % per point) and an extra undo for every 5 points. Strength multiplies your score (+2 % per point, at most double) and gives an extra hint for every 4 points. Bosses, flawless games (no undo, no hint) and fast games give extra.',
    'Varje vunnen nivå höjer din <b>XP</b>, <b>uthållighet</b> och <b>styrka</b>. XP ger dig grader. Uthållighet ger mer tid på klockan (+1 % per poäng) och en extra ångring för var femte poäng. Styrka multiplicerar poängen (+2 % per poäng, högst dubbelt) och ger ett extra tips för var fjärde poäng. Bossar, felfria spel (ingen ångring, inget tips) och snabba spel ger extra.'),
];

const DIFF_TEXT = N('Difficulty changes the rules (draw three instead of one, fewer passes through the stock, more Spider suits, fewer free cells), how much help you get, and whether there is a clock. On Super Easy and Easy every deal is checked by the computer to make sure it can be won.',
  'Svårighetsgraden ändrar reglerna (tre kort i stället för ett, färre varv genom talongen, fler sviter i Spindel, färre fria celler), hur mycket hjälp du får och om det finns en klocka. På Superlätt och Lätt kontrolleras varje giv av datorn så att den går att vinna.');

const SCORING = [
  N('<b>Standard scoring</b> (Klondike family and most others): +10 for each card to a foundation, +5 for a card from the waste to the tableau, +5 for every card turned over, −15 for a card taken back from a foundation, and a penalty for going through the stock again when passes are unlimited (−100 with draw one, −20 with draw three).',
    '<b>Standardpoäng</b> (Klondike-familjen och de flesta andra): +10 för varje kort till en grundhög, +5 för ett kort från slänghögen till spelbordet, +5 för varje vänt kort, −15 för ett kort som tas tillbaka från en grundhög, och avdrag för nya varv genom talongen när antalet är obegränsat (−100 med ett kort, −20 med tre).'),
  N('<b>Vegas scoring:</b> the deck costs $52, each card on a foundation pays $5. Winning a whole game gives $208 profit.',
    '<b>Vegaspoäng:</b> leken kostar 52 dollar och varje kort på en grundhög ger 5 dollar. En helt vunnen giv ger 208 dollar i vinst.'),
  N('<b>Spider scoring:</b> you start with 500 points, each move costs one, each completed king-to-ace run gives 100.',
    '<b>Spindelpoäng:</b> du börjar med 500 poäng, varje drag kostar en poäng och varje färdig följd från kung till ess ger 100.'),
  N('<b>Golf and TriPeaks:</b> every card in an unbroken chain is worth more than the one before; turning a stock card breaks the chain.',
    '<b>Golf och Tre toppar:</b> varje kort i en obruten kedja är värt mer än det förra; att vända ett kort från talongen bryter kedjan.'),
  N('<b>Campaign points</b> for a won level: 1000 + 150 per level number + the game score + a time bonus (5 per second under par) + 2500 for a boss, minus 15 per undo and 60 per hint, multiplied by the difficulty (×0.5 Super Easy … ×3 Insane) and by your strength.',
    '<b>Kampanjpoäng</b> för en vunnen nivå: 1000 + 150 per nivånummer + spelets poäng + tidsbonus (5 per sekund under normaltid) + 2500 för en boss, minus 15 per ångring och 60 per tips, multiplicerat med svårighetsgraden (×0,5 Superlätt … ×3 Galen) och med din styrka.'),
];

const ABOUT = [
  N('Super Solitaire is free software under the GNU GPL version 3. All graphics, characters, animations and music are generated by the program itself while you play: there is not a single image or sound file in the game.',
    'Super Solitaire är fri programvara under GNU GPL version 3. All grafik, alla figurer, animationer och all musik skapas av programmet medan du spelar: det finns inte en enda bild- eller ljudfil i spelet.'),
  N('The server is a single Go program. It keeps the top 10 lists and serves the game; it can run on its own or inside the Arcade launcher. See the docs folder for installation, configuration and security hardening.',
    'Servern är ett enda Go-program. Den håller topp 10-listorna och levererar spelet; det kan köras fristående eller i arkadstartaren. I mappen docs finns installation, konfiguration och säkerhetshärdning.'),
];

function variantSection(v) {
  const facts = [];
  facts.push(`${v.decks === 2 ? tr(N('Two decks', 'Två lekar')) : tr(N('One deck', 'En lek'))}`);
  if (v.tableau && !v.peaks) facts.push(tr(N(`${v.tableau.count} columns`, `${v.tableau.count} högar`)));
  if (v.cells) facts.push(tr(N(`${v.cells} free cells`, `${v.cells} fria celler`)));
  facts.push(tr(N(`${v.foundation.count} foundation${v.foundation.count > 1 ? 's' : ''}`, `${v.foundation.count} grundhög${v.foundation.count > 1 ? 'ar' : ''}`)));
  return `<section id="help-${v.id}" class="help-v"><h4>${esc(tr(v.name))} <small>${'★'.repeat(Math.min(5, Math.ceil(v.difficulty / 1.2)))}</small></h4><p>${esc(tr(v.blurb))}</p><p class="small">${esc(facts.join(' · '))}</p></section>`;
}

export function helpBody(tab) {
  switch (tab) {
    case 'basics': return BASICS.map(P).join('');
    case 'controls': {
      const k = keys();
      return CONTROLS.map(P).join('') + `<table class="kv keys-table">${ACTIONS.map((a) => `<tr><td>${t('key.' + a)}</td><td>${(k[a] || []).map((c) => `<kbd>${esc(keyLabel(c))}</kbd>`).join(' ')}</td></tr>`).join('')}</table>`;
    }
    case 'variants':
      return Object.keys(FAMILIES).map((f) => `<h3>${esc(tr(FAMILIES[f]))}</h3>${VARIANTS.filter((v) => v.family === f).map(variantSection).join('')}`).join('');
    case 'options':
      return Object.keys(RULE_OPTIONS).map((k) => `<h4>${esc(tr(RULE_OPTIONS[k].name))}</h4><p>${esc(tr(OPTION_HELP[k]))}</p>`).join('');
    case 'campaign': {
      const rows = [];
      for (let l = 1; l <= LEVELS; l++) {
        const s = levelSpec(l, 'normal');
        rows.push(`<tr class="${s.boss ? 'boss' : ''}"><td>${l}</td><td>${esc(tr(s.name))}</td><td>${esc(tr(variantById(s.variant).name))}</td><td>${t('venue.' + s.scene)}</td></tr>`);
      }
      const diffs = DIFFICULTIES.map((d) => { const x = DIFF_TUNING[d]; return `<tr><td>${t('diff.' + d)}</td><td>${x.hints === Infinity ? '∞' : x.hints}</td><td>${x.undos === Infinity ? '∞' : x.undos}</td><td>${x.time ? '×' + x.time : '—'}</td><td>${x.winnable ? '✓' : ''}</td></tr>`; }).join('');
      return CAMPAIGN.map(P).join('') + P(DIFF_TEXT)
        + `<table class="kv"><tr><th>${t('common.difficulty')}</th><th>${t('game.hint')}</th><th>${t('game.undo')}</th><th>${t('help.clock')}</th><th>${t('help.winnable')}</th></tr>${diffs}</table>`
        + `<h4>${t('help.ranks')}</h4><p class="small">${RANKS.map((r, i) => `${esc(tr(r))} (${xpForRank(i).toLocaleString()} XP)`).join(' · ')}</p>`
        + `<h4>${t('help.levels')}</h4><table class="kv levels-table">${rows.join('')}</table>`;
    }
    case 'scoring': return SCORING.map(P).join('');
    case 'about': return ABOUT.map(P).join('');
    default: return '';
  }
}
