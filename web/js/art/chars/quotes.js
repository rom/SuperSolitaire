// Dialogue pools (English + Swedish). Characters share a pool by personality
// archetype plus personal lines; the four challengers are bespoke.

const P = (en, sv) => ({ en, sv });

export const POOLS = {
  friendly: {
    greet: P(['Pull up a chair, the cards are waiting!', 'Oh good, you made it! Shall we deal?', 'A fresh deck and a fresh start. Lovely.'], ['Dra fram en stol, korten väntar!', 'Åh, vad bra att du kom! Ska vi lägga ut?', 'En ny kortlek och en ny start. Härligt.']),
    win: P(['Every card in its place. Beautiful!', 'You cleared the whole table!', 'Now that is how it is done!'], ['Varje kort på sin plats. Vackert!', 'Du rensade hela bordet!', 'Så ska det gå till!']),
    lose: P(['So close! One more shuffle?', 'The cards were stubborn today.', 'Never mind, patience is a virtue.'], ['Så nära! En blandning till?', 'Korten var envisa i dag.', 'Strunt i det, tålamod är en dygd.']),
    taunt: P(['Have you spotted the free ace?', 'Psst, check the stock.'], ['Har du sett det lediga esset?', 'Psst, kolla högen.']),
    think: P(['Hmm, red on black...', 'Let me see...'], ['Hmm, rött på svart...', 'Låt mig se...']),
  },
  chatty: {
    greet: P(['Did I tell you about my cousin? Later. Deal!', 'Finally someone to talk to! Oh, and play.', 'Sit, sit! I have so many stories.'], ['Har jag berättat om min kusin? Sen. Ge!', 'Äntligen någon att prata med! Och spela.', 'Sätt dig, sätt dig! Jag har så mycket att berätta.']),
    win: P(['Wait till everyone hears about this!', 'Ha! I knew it, I said it, I called it!', 'What a game! Tell me everything!'], ['Vänta bara tills alla får höra!', 'Ha! Vad var det jag sa!', 'Vilket parti! Berätta allt!']),
    lose: P(['I was talking too much, wasn\'t I?', 'Nobody needs to hear about this one.', 'Ah well, rematch over coffee?'], ['Jag pratade för mycket, va?', 'Det här behöver ingen få veta.', 'Äsch, revansch över en kopp kaffe?']),
    taunt: P(['Tick tock, the queen won\'t move herself!', 'Everybody\'s watching, you know.'], ['Tick tack, damen flyttar inte sig själv!', 'Alla tittar, vet du.']),
    think: P(['Where was I?', 'Hmm, hmm, hmm...'], ['Var var jag?', 'Hmm, hmm, hmm...']),
  },
  cool: {
    greet: P(['Evening. The table\'s all yours.', 'Smooth and steady. Let\'s play.', 'Relax. The cards know the way.'], ['God kväll. Bordet är ditt.', 'Lugnt och stadigt. Nu spelar vi.', 'Slappna av. Korten hittar rätt.']),
    win: P(['Smooth. Real smooth.', 'Now that\'s style.', 'Like a well-mixed drink.'], ['Snyggt. Riktigt snyggt.', 'Det kallar jag stil.', 'Som en välblandad drink.']),
    lose: P(['Easy come, easy go.', 'Cards have moods too.', 'Shake it off. Next round.'], ['Lätt fånget, lätt förgånget.', 'Korten har också humör.', 'Skaka av dig. Nästa runda.']),
    taunt: P(['No rush. Or maybe a little.', 'You see it? I see it.'], ['Ingen brådska. Eller lite kanske.', 'Ser du det? Jag ser det.']),
    think: P(['Mm-hm.', 'Let it breathe...'], ['Mm-hm.', 'Låt det andas...']),
  },
  wise: {
    greet: P(['Sit, dear. Patience is a game for the clever.', 'I have dealt this game since before you were born.', 'Slowly now. Every card has its turn.'], ['Sätt dig, kära du. Patiens är ett spel för de kloka.', 'Jag har lagt den här patiensen sedan före din tid.', 'Sakta nu. Varje kort får sin tur.']),
    win: P(['Patience rewarded, as always.', 'Splendid. Your grandmother would be proud.', 'You think before you move. Good.'], ['Tålamodet lönar sig, som alltid.', 'Utmärkt. Din mormor skulle vara stolt.', 'Du tänker innan du flyttar. Bra.']),
    lose: P(['Even the best decks don\'t always come out.', 'Tomorrow the cards will be kinder.', 'Shuffle, breathe, begin again.'], ['Även de bästa patienserna går inte alltid ut.', 'I morgon är korten snällare.', 'Blanda, andas, börja om.']),
    taunt: P(['Haste makes a stuck patience.', 'Look before you leap, dear.'], ['Brådska ger en patiens som låser sig.', 'Tänk efter före, kära du.']),
    think: P(['Let the cards speak.', 'Mm, yes, yes...'], ['Låt korten tala.', 'Mm, ja, ja...']),
  },
  cheeky: {
    greet: P(['Ready to get schooled by a deck of cards?', 'Bet you can\'t clear this one!', 'Oh, it\'s you again. Good luck!'], ['Redo att få stryk av en kortlek?', 'Slår vad om att du inte klarar den här!', 'Jaså, du igen. Lycka till!']),
    win: P(['Okay, okay, I\'m impressed. A bit.', 'Show-off!', 'Fine, you win this round.'], ['Okej, okej, jag är imponerad. Lite.', 'Skrytmåns!', 'Okej då, du vinner den här rundan.']),
    lose: P(['Ha! The deck wins again!', 'Better luck next shuffle!', 'Don\'t worry, I won\'t tell anyone.'], ['Ha! Kortleken vinner igen!', 'Bättre lycka nästa blandning!', 'Oroa dig inte, jag säger inget.']),
    taunt: P(['Is that your best move?', 'Ooh, risky!'], ['Är det ditt bästa drag?', 'Oj, vågat!']),
    think: P(['Thinking? Really?', 'La la la...'], ['Tänker du? Seriöst?', 'La la la...']),
  },
  grumpy: {
    greet: P(['Hmph. Deal them and be quick.', 'Another player. Wonderful.', 'Don\'t touch my coffee.'], ['Hmpf. Lägg ut och gör det snabbt.', 'Ännu en spelare. Underbart.', 'Rör inte mitt kaffe.']),
    win: P(['Hmph. Not bad.', 'Fine. You earned it.', 'Don\'t let it go to your head.'], ['Hmpf. Inte illa.', 'Okej. Du förtjänade det.', 'Låt det inte stiga dig åt huvudet.']),
    lose: P(['Told you. Rigged deck.', 'Bah. Shuffle again.', 'I need more coffee.'], ['Vad var det jag sa. Fixad kortlek.', 'Bah. Blanda igen.', 'Jag behöver mer kaffe.']),
    taunt: P(['Today, please.', 'Is that all?'], ['I dag, tack.', 'Är det allt?']),
    think: P(['Quiet.', 'Hmm.'], ['Tyst.', 'Hmm.']),
  },
  sunny: {
    greet: P(['Aloha! Sun\'s out, cards out!', 'Kick off your shoes and deal!', 'Perfect weather for a game, right?'], ['Aloha! Solen skiner, fram med korten!', 'Sparka av dig skorna och ge!', 'Perfekt väder för ett parti, eller hur?']),
    win: P(['Woo! Totally rad!', 'That was a perfect wave!', 'Cheers to that!'], ['Woo! Helt grymt!', 'Det där var en perfekt våg!', 'Skål för det!']),
    lose: P(['Wipeout! Paddle back out!', 'No stress, the sun is still shining.', 'Next wave is yours.'], ['Wipeout! Paddla ut igen!', 'Ingen stress, solen skiner fortfarande.', 'Nästa våg är din.']),
    taunt: P(['Ride the flow, friend!', 'Hang loose, take your time.'], ['Följ flödet, kompis!', 'Ta det lugnt, ingen brådska.']),
    think: P(['Chill...', 'Hmm, nice...'], ['Lugnt...', 'Hmm, schysst...']),
  },
  nerdy: {
    greet: P(['Statistically, this deal is very winnable!', 'I ran the numbers. Let\'s play!', 'Ooh, a fresh shuffle. 52 factorial possibilities!'], ['Statistiskt sett går den här given att vinna!', 'Jag har räknat på det. Nu kör vi!', 'Åh, en ny blandning. 52-fakultet möjligheter!']),
    win: P(['Optimal play! Chef\'s kiss!', 'Quod erat demonstrandum!', 'That was elegant. Truly.'], ['Optimalt spel! Perfekt!', 'Vilket skulle bevisas!', 'Det där var elegant. Verkligen.']),
    lose: P(['Fascinating. An unsolvable deal!', 'I need to update my model.', 'Variance, pure variance.'], ['Fascinerande. En olöslig giv!', 'Jag måste uppdatera min modell.', 'Slumpen, ren och skär slump.']),
    taunt: P(['I count three useful moves.', 'Have you considered the tableau?'], ['Jag räknar till tre bra drag.', 'Har du tänkt på spelplanen?']),
    think: P(['Calculating...', 'Hmm, probability says...'], ['Räknar...', 'Hmm, sannolikheten säger...']),
  },
};

export const BOSS_QUOTES = {
  shark: {
    greet: P(['Friendly game? Sure... friendly.', 'Fresh deck. Mine. Sit down.', 'I can smell a beginner from across the room.'], ['Vänskapsmatch? Visst... vänskaplig.', 'Ny kortlek. Min. Sätt dig.', 'Jag känner lukten av en nybörjare tvärs över rummet.']),
    win: P(['Pleasure doing business.', 'The house always wins. I am the house.', 'Better luck next deck, kid.'], ['Ett nöje att göra affärer.', 'Huset vinner alltid. Jag är huset.', 'Bättre lycka med nästa lek, grabben.']),
    lose: P(['Nobody beats Slick Vic... nobody but you.', 'Who taught you that?', 'Double or nothing? No? Fine.'], ['Ingen slår Slick Vic... ingen utom du.', 'Vem har lärt dig det där?', 'Dubbelt eller kvitt? Nej? Okej.']),
    taunt: P(['I know what\'s under every card.', 'Tick tock.', 'Nice deck. Shame about the player.'], ['Jag vet vad som ligger under varje kort.', 'Tick tack.', 'Fin lek. Synd om spelaren.']),
    think: P(['Let me read your tell...', 'Mm. Interesting.'], ['Får se vad du avslöjar...', 'Mm. Intressant.']),
  },
  roller: {
    greet: P(['Darling, I only play for the highest stakes.', 'Diamonds are forever. So is my winning streak.', 'Chips, champagne and cards. Shall we?'], ['Älskling, jag spelar bara om de högsta insatserna.', 'Diamanter är för evigt. Det är min vinstsvit också.', 'Marker, champagne och kort. Ska vi?']),
    win: P(['Jackpot, darling!', 'Put it on my tab.', 'Fortune adores me.'], ['Jackpott, älskling!', 'Skriv upp det på min nota.', 'Lyckan avgudar mig.']),
    lose: P(['How... expensive.', 'Keep the change, darling.', 'You have a gift. I want it.'], ['Hur... dyrt.', 'Behåll växeln, älskling.', 'Du har en gåva. Jag vill ha den.']),
    taunt: P(['All in? I always am.', 'Feeling lucky, sweetie?'], ['All in? Det är jag alltid.', 'Känner du dig lyckosam, raring?']),
    think: P(['Hmm, which diamond today...', 'Let fortune decide.'], ['Hmm, vilken diamant i dag...', 'Låt lyckan avgöra.']),
  },
  magician: {
    greet: P(['Pick a card. Any card. It will be the wrong one.', 'Ladies and gentlemen... the impossible deal!', 'Now you see the aces... now you don\'t!'], ['Dra ett kort. Vilket som helst. Det blir fel.', 'Mina damer och herrar... den omöjliga given!', 'Nu ser du essen... nu gör du det inte!']),
    win: P(['Ta-daaa!', 'And the deck vanishes into thin air!', 'A magician never reveals his secrets.'], ['Ta-daaa!', 'Och kortleken försvinner som genom ett trollslag!', 'En trollkarl avslöjar aldrig sina hemligheter.']),
    lose: P(['Impossible! Was that... real magic?', 'You saw through my illusion!', 'Bravo! Encore! ...For me, I mean.'], ['Omöjligt! Var det... riktig magi?', 'Du genomskådade min illusion!', 'Bravo! Extranummer! ...För mig, alltså.']),
    taunt: P(['Is this your card?', 'Abracadabra!', 'Watch the hand, not the deck.'], ['Är det här ditt kort?', 'Abrakadabra!', 'Titta på handen, inte på leken.']),
    think: P(['The spirits of the deck are whispering...', 'Hocus... pocus...'], ['Kortlekens andar viskar...', 'Hokus... pokus...']),
  },
  queen: {
    greet: P(['At last. You have played forty tables to reach my throne.', 'I am the Queen of Patience. Kneel, and deal.', 'Every king falls to me. Let us see about you.'], ['Äntligen. Du har spelat fyrtio bord för att nå min tron.', 'Jag är Patiensens drottning. Knäfall, och ge.', 'Varje kung faller för mig. Låt oss se om dig.']),
    win: P(['The crown remains mine.', 'Patience, child. Come back when you have more.', 'Long live the Queen!'], ['Kronan förblir min.', 'Tålamod, barn. Kom tillbaka när du har mer.', 'Länge leve drottningen!']),
    lose: P(['A new Grandmaster rises... Take the crown.', 'Magnificent. Truly magnificent.', 'You have the patience of a queen.'], ['En ny stormästare reser sig... Ta kronan.', 'Storartat. Verkligen storartat.', 'Du har en drottnings tålamod.']),
    taunt: P(['Patience is my kingdom.', 'Every card bows to me.', 'Do hurry, the court is waiting.'], ['Tålamod är mitt kungarike.', 'Varje kort bugar för mig.', 'Skynda dig, hovet väntar.']),
    think: P(['Hmm. A royal decision.', 'The deck obeys...'], ['Hmm. Ett kungligt beslut.', 'Kortleken lyder...']),
  },
};

/** Build a quote set from an archetype pool plus personal lines {greet:[en,sv], ...}. */
export function quotesFor(archetype, personal = {}) {
  const base = POOLS[archetype] || POOLS.friendly;
  const out = {};
  for (const [k, v] of Object.entries(base)) out[k] = { en: [...v.en], sv: [...v.sv] };
  for (const [k, pair] of Object.entries(personal)) {
    if (!out[k]) out[k] = { en: [], sv: [] };
    out[k].en.unshift(pair[0]);
    out[k].sv.unshift(pair[1]);
  }
  return out;
}
