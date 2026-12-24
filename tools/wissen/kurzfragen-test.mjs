// Prüft die Suche von Bot und Web-Chat (chat-api/hub.js) bei kurzen Fragen ohne Kartennamen: node tools/wissen/kurzfragen-test.mjs
// "best memory for peak", "what is crit", "which SP should I save for": Zu jeder Karte gibt es eigene Einträge, ohne Namen kam früher irgendeiner davon oder eine lange
// Liste. Jede Zeile war in einem Vergleich mit rund 30 000 Kurzfragen am 23.12.2026 einmal falsch oder schlechter als auf der Seite davor.
import assert from "node:assert/strict";
import DATA from "../../chat-api/daten.js";
import { searchWiki } from "../../chat-api/hub.js";

const day = new Date("2026-12-24T12:00:00Z"), top = (q) => [...searchWiki(DATA, q, 5, day).matchAll(/^### (.*)$/gm)].map((m) => m[1]);
const R = (x) => `Checked rule: ${x}`, CC = "Club Contest: how it works", PEAK = "Peak Challenge rules", OPP = "Club Contest opponent school of the week", vs = (x) => `Best CC team Global vs ${x}`;
const MEM = "Best memories", POT = "Best potentials", COACH = "Best coaches", SOON = "Upcoming SP cards in Global", PICK = R("Which SP should I pick"), F2P = "Hub video: Complete F2P guide", BEGIN = "Hub video: Beginner start guide";
const RANK = "CC ranking: best cards of all positions", PRANK = "Peak ranking: best cards of all positions", BLOCK = R("How often does our block touch"), MULTI = R("Two or three players block together"), SERVE = R("Who has to receive the serve in Peak");
const QUICK = R("What does the team rating do in a Peak match"), LEVEL = R("My memory is at level 20"), STAM = R("How does stamina work"), SPEC = R("How much does the lineup specialty bring"), CRIT = R("Is a PERFECT the same as a critical hit"), MORALE = R("How does Team Morale Awakening start"), FULL = R("When does a full morale bar switch on");
const TESTED = "Tested in the game", SUBS = "Substitutions: which skill", CODES = "Gift codes (Global)", BONDS = "How bonds work", COUNT = R("How are R1 to R6 counted"), COPIES = R("How many copies"), CLEAN = "List: Debuff cleansers", BACK = "Limited players and reruns", MBACK = "Limited memories and reruns";
const FREE = "Free diamonds and tickets", SWAP = "Resonance Swap event", MANY = "How many cards are in the game", RARITY = "CC ranking by rarity", PRARITY = "Peak ranking by rarity", ALLSCHOOL = "All school bonuses at a glance", ODDS = "Banner odds", TRUST = "How accurate is the CC simulator", LOSE = 'How to use the page "Improve Peak team"', RESET = R("Can I reset a card"), FIRST = "What should I upgrade first";

// [Fragen, { n: was unter den ersten n stehen muss }, was nicht unter den ersten drei stehen darf]
const CASES = [
  // Überblicke statt einer beliebigen Karte
  [["best memories for peak", "peak memories", "which memory for peak", "which memory in cc", "best memory cc", "welche Memory im Peak", "beste Memories", "memory guide", "best memory"], { 1: [MEM] }],
  [["peak potentials", "best peak potentials", "welche Peak Potentials", "best potentials", "beste Substats", "best substats cc", "potential guide cc"], { 1: [POT] }],
  [["best coach for peak", "best peak coach", "peak coach", "which coach should I use in peak", "bester Coach für Peak", "bester Trainer", "which coach for cc"], { 1: [COACH] }],
  [["beste Bonds", "best bonds", "bond guide", "how do bonds work", "Bonds"], { 1: [BONDS] }],
  // eine Position dahinter: weiter die normale Suche
  [["memory for setters", "best memory for liberos", "memories for middle blockers"], { 2: ["List: all memories for"] }, [MEM]],
  // Kaufberatung
  [["which SP should I save for", "who should I save for", "should I pull or save", "when should I save", "should I save for anniversary", "für welchen SP soll ich sparen", "auf wen soll ich sparen", "worauf soll ich sparen SP"], { 1: [SOON], 2: [F2P] }],
  [["which SP should I pull", "who should I summon", "which SP should I get", "which SP to buy", "welchen SP soll ich ziehen", "wen soll ich ziehen"], { 1: [SOON] }],
  [["which SP should I pick", "which SP should I choose", "welchen SP soll ich auswählen", "welchen SP soll ich holen", "wen soll ich auswählen", "which SP do you recommend", "which free sp to take", "free SP which one"], { 1: [PICK] }],
  [["which SP should I use for peak", "who should I use in peak", "which cards do I need in peak"], { 1: [PRANK] }], [["who should I use in cc", "welche Karten brauche ich im CC"], { 1: [RANK] }],
  [["next global banner", "global banners", "global banner", "upcoming banner", "nächstes Banner Global"], { 1: [SOON], 5: ["Hub video: Global roadmap"] }],
  [["SSR cc team", "cc team with SSR", "budget cc team", "cc team without SP", "günstiges CC Team"], { 1: ["Hub video: Best CC teams vs every boss + budget swaps"] }], [["beginner cc team", "beginner team", "Anfänger Team"], { 2: [BEGIN] }],
  [["beginner memory", "beginner bonds", "beginner tips", "Tipps für Anfänger"], { 1: [BEGIN] }],
  // Erklärungen statt langer Listen
  [["what is crit", "what does crit do", "what is critical", "was ist ein Krit", "crit"], { 2: [CRIT] }],
  [["what is morale", "what does morale do", "was macht Moral", "was bringt Moral", "how does morale work", "Moral erklärt", "team morale", "morale bar in peak"], { 3: [MORALE, FULL] }], [["does morale carry over"], { 1: [MORALE] }],
  [["how does stamina work in cc", "how does stamina work in peak", "was macht Ausdauer im Peak"], { 1: [STAM] }], [["how much does specialty matter", "does specialty matter in cc", "what does specialty do", "what counters power in peak", "which specialty is good against block"], { 3: [SPEC] }],
  [["what is resonance", "resonance", "what does resonance do", "what does R4 do"], { 1: [COUNT] }], [["R2 vs R4", "R4 vs R2", "R2 gegen R4", "Unterschied R2 R4", "R2 or R4 in cc", "R2 or R4 in peak", "R2 oder R4 im Peak", "is R2 enough"], { 1: ["Resonance steps: is R2 enough"], 3: [COPIES] }],
  [["do I need a cleanser", "do I need a cleanser in peak", "should I use a cleanser", "how does cleanse work", "is a cleanser needed"], { 1: [CLEAN] }],
  // eine Regel, die den Modus in der Überschrift trägt
  [["who receives in peak", "who should receive in peak", "how does receive work in peak", "who gets the serve in peak", "how does the serve work in peak", "who receives peak", "wer nimmt den Aufschlag an", "who does the opponent serve to"], { 1: [SERVE] }],
  [["is block good in cc", "block cc", "block in cc", "does block matter in cc", "how good is block in cc", "block value cc", "is block important in cc", "bringt Block was im CC"], { 2: [BLOCK] }],
  [["block together", "2 blockers", "when 2 players block", "do blocks add up", "whose block counts"], { 1: [MULTI] }],
  [["how does quick win work", "what does quick win mean", "quick win percentage", "quick win vs normal win", "does quick win give less points", "win without playing", "quick win in cc"], { 1: [QUICK] }],
  [["how does memory level work", "max memory level", "how to upgrade memories", "memory level effect", "what level should my memory be"], { 1: [LEVEL] }],
  [["how many copies do I need", "dupes needed in club contest"], { 1: [COPIES] }], [["can the libero set"], { 1: [R("On auto")] }], [["can I sub the libero", "sub libero in peak"], { 1: [R("Can I swap my libero")] }], [["how does the libero work in peak"], { 1: [R("Two players of the libero")] }],
  [["who can I sub out", "what stays after a sub", "substitution timing", "Substitutions", "what happens when I sub"], { 1: [SUBS] }], [["how many subs are allowed", "wie viele Wechsel habe ich im CC"], { 1: [CC] }],
  // beste Karten, auch ohne "best"
  [["beste Karten", "beste Charaktere", "wer ist der beste Charakter", "wer ist die beste Karte", "best characters", "best players", "best cards"], { 2: [RANK, PRANK] }], [["good cards for peak", "cards for peak"], { 1: [PRANK] }], [["which cards are good in cc", "good cards for cc", "gute Karten für CC"], { 1: [RANK] }],
  // ziehen ohne weiteres Wort, ein Banner, aber nicht "wie viele"
  [["should I pull", "soll ich ziehen", "soll ich jetzt ziehen", "best SP to pull", "which banner should I save for", "which banner should I pull", "should I pull on this banner", "für welches Banner soll ich sparen"], { 1: [SOON] }],
  [["how many pulls should I save for SP", "how many diamonds should I save for an SP"], { 1: ["Banner odds"], 2: ["Hub video: Gacha math"] }, [SOON]], [["200 pulls sp", "sp at 200 pulls"], { 1: [R("Which SP should I pick")] }],
  [["next memory banner", "which memory banner comes next", "welches Memory-Banner kommt als nächstes", "wann läuft das Memory-Banner", "memory banner schedule"], { 1: ["Memory banners"] }],
  [["memory banner pity", "how many pulls for a memory", "wie viele Züge brauche ich für eine Memory"], { 1: ["Banner odds"] }],
  [["next banner", "which next banner is best", "what is next banner", "best banner for peak", "cc banner"], { 1: [SOON], 2: ["Hub video: Global roadmap"] }],
  [["best SP to pull jp", "which SP should I pull in japan"], { 1: [R("Which SP should I pick")] }, [SOON]], [["should I buy diamonds", "soll ich Diamanten kaufen"], { 2: ["Real-money packs"] }, [SOON]],
  [["how many copies should I pull", "how many copies of SP should I pull"], { 1: [R("How many copies")] }], [["how to level up fast"], { 1: [R("My memory is at level")] }],
  // Angriffsarten sind keine Specialty, außer bei der Frage nach einem Team
  [["best team against power attack", "best cc team vs power spikes"], { 1: ["Best CC team Global vs Power"] }],
  // das Match dauert, nicht der Buff
  [["how long does cc morale last"], { 1: [MORALE] }], [["how long does cc buff last"], {}, [R("How many rallies")]],
  [["wie bekomme ich mehr Ausdauer", "Ausdauer erhöhen", "wie erhöhe ich Ausdauer", "how to get more stamina"], { 1: ["List: stamina"] }],
  // der ausgeschriebene Modus zählt wie die Abkürzung
  [["wer heilt Ausdauer in club contest", "who heals stamina in club contest", "wer gibt Ausdauer in peak challenge", "Ausdauer auffüllen", "wie spare ich Ausdauer in club contest", "wie bekomme ich Ausdauer zurück in cc"], { 1: ["List: stamina"] }], [["ist Ausdauer wichtig in club contest", "how does stamina work"], { 1: [R("How does stamina work")] }],
  // Budget: das Video der richtigen Region, bei genanntem Gegner hinter dem Bestteam
  [["budget team jp", "budget cc team japan"], { 1: ["Hub video: Best CC teams vs every boss + budget swaps (Japan)"] }], [["budget team vs Power", "budget cc team vs Quick", "budget team against Karasuno"], { 3: ["Hub video: Best CC teams vs every boss + budget swaps (Global)"] }],
  // Coach, Memory oder Block gegen eine Specialty: nicht zuerst die allgemeine Regel
  [["which coach against Block", "best coach against receive", "which memory against Block"], { 2: [vs("")] }], [["who can block against quick attacks"], { 5: ["List:"] }],
  [["best potentials for wing spikers", "best potentials for setters", "best potentials for opposite hitters"], { 1: [POT] }, ["List: all memories"]],
  [["how long is cc", "how long does cc take", "how long is a cc match"], { 1: [R("How many rallies")] }, [MORALE]], [["how long is a club contest match"], { 1: [R("How many rallies")] }],
  // der Modus selbst
  [["how does cc work", "how does club contest work", "club contest", "wie funktioniert CC"], { 1: [CC] }, ["List:"]], [["how does peak work", "how does peak challenge work", "how do points work in peak", "how do peak points work", "how to rank up in peak", "Peak Punkte", "wie steige ich im Peak auf"], { 1: [PEAK] }, ["List:"]],
  [["how do points work"], { 2: [CC, PEAK] }], [["how does the simulator work", "is the simulator accurate", "simulator accuracy in peak"], { 3: ["How accurate is the CC simulator"] }],
  // der Gegner der Woche, nicht wer den Gegner schwächt
  [["cc opponent", "opponent cc", "who is the cc opponent", "who is the opponent in cc", "what is the cc opponent", "cc opponent today", "CC Gegner", "wer ist der Gegner im CC"], { 1: [OPP] }, ["List:"]],
  // Codes, auch wenn ein Modus dabeisteht
  [["codes", "new codes", "gibt es neue Codes", "gibt es neue Codes im CC", "current codes in club contest", "where to enter codes"], { 1: [CODES] }],
  // die eigene Specialty des Teams
  [["best cc team block", "bestes CC Team Block", "best block cc team"], { 2: [vs("Power")] }], [["best cc team receive"], { 2: [vs("Quick")] }],
  // allgemeine Einträge bleiben vor den Regeln, in denen das Wort nur vorkommt
  [["Was bringt am meisten Rating?", "what gives rating"], { 1: ["What gives how much rating"] }], [["how many liberos are in the game", "all liberos"], { 1: ["List: all liberos"] }], [["how many diamonds are 200 pulls"], { 1: ["Banner odds"] }],
  // Test-Stand der Bestteams ("Tested in the game: ..."): kommt erst, wenn die Frage nach getestet/bestätigt fragt, und nie vor der Aufstellung.
  // (Die Einträge gibt es nur, solange teams/tested.json zum Team der Seite passt; tools/wissen/teststand-test.mjs prüft sie einzeln.)
  [["best cc team global vs power", "best cc team jp vs receive", "best peak defense team global", "help the sim", "substitutions", "what still counts after a substitution in the best cc team"], {}, [TESTED]],
  ...(DATA.chunks.some((c) => c.title === `${TESTED}: best CC team Global vs Power`) ? [[["best cc team global vs power tested in the game", "tested in the game best CC team Global vs Power"], { 1: [vs("Power")], 2: [`${TESTED}: best CC team Global vs Power`] }]] : []),
  // Limitiert? Kommt der Banner zurück? Bis 24.12.2026 fand keine dieser Fragen einen Eintrag dazu
  [["Which cards are limited?", "who is limited", "Are SSR limited?", "are ur players limited", "is he permanent or limited", "are limited units ever coming back", "do banners rerun", "do SP banners come back?", "how often do banners rerun", "how long until a rerun", "next rerun", "which SP get a rerun next?", "rerun", "rerun order",
    "Welche Karten sind limitiert?", "Kommen SP Karten nochmal?", "Wie oft kommen SP Banner wieder?", "Wann ist der nächste Rerun?", "Welche SP hatten noch keinen Rerun?", "are SP cards in the permanent pool", "can i still get old sp cards", "Kann ich alte SP Karten noch bekommen?", "list of past banners"], { 1: [BACK] }],
  [["when is the next UR select banner", "how often are select banners", "is there an SP select banner in the future?", "does the select banner come back", "when was the last select banner", "wann kommt das nächste Auswahl-Banner"], { 1: [BACK] }],
  [["is Korai Winter Sports limited?", "will Korai (Winter Sports) come back?", "Kommt der Banner von Korai zurück?"], { 2: [BACK, "Korai Hoshiumi"] }], [["when is the rerun of Lev Term-End", "is lev te limited"], { 2: [BACK, "Lev Haiba"] }], [["when will Kageyama Jazz return", "is Kageyama UR permanent?"], { 2: [BACK, "Tobio Kageyama"] }],
  [["I missed Kuroo Fireworks, will he come back?", "Kommt Kuroo Fireworks nochmal?"], { 2: [BACK, "Tetsuro Kuroo"] }], [["Ich habe Bokuto Blazing Beach verpasst, kommt er wieder?", "did bokuto bb have a rerun"], { 2: [BACK, "Kotaro Bokuto"] }], [["when was the last Tendo Winter Break banner", "Wann kommt Tendo Winter Break wieder?"], { 2: [BACK, "Satori Tendo"] }],
  [["when was the last time Tendo had a banner", "Wie oft gab es Tendo Winter Break Banner"], { 2: [BACK, "Satori Tendo"] }], [["how many times did Bokuto have a rerun", "when does Bokuto UR come back", "Wann hatte Bokuto Blazing Beach einen Banner"], { 2: [BACK, "Kotaro Bokuto"] }], [["does Nishinoya libero rerun"], { 2: [BACK, "Yu Nishinoya"] }], [["do Karasuno SPs come back"], { 1: [BACK] }],
  // was ein Banner kostet, auch das letzte oder ein Rerun: die Chancen
  [["how many standard pulls for an SSR", "how much does a standard pull cost", "what pity does the standard banner have", "does pity from the last SP banner carry over", "what pity does a rerun banner have", "rewards of the last SP banner", "Wie viele Züge kostet der letzte SP Banner"], { 1: ["Banner odds"] }],
  // dieselben Wörter, aber etwas anderes gemeint
  [["does the buff come back after a sub", "limited to 1 time per match what does it mean", "does stamina come back on the bench", "when does the libero come back on court", "how many attempts in cc, is it limited", "who gives stamina back", "Wer gibt Ausdauer zurück?", "kommt der Libero wieder rein", "does Kuroo's maintain return after subbing", "does Yaku return the ball",
    "is the debuff permanent", "when is nekoma week again", "is Ukai coach limited", "returning player tips", "does match streak come back",
    "best old cards", "what returns after a timeout", "are coaches limited", "who missed the serve", "is the number of substitutions limited", "does Aran come back into the lineup", "Wann kommen meine Versuche wieder", "which packs are limited"], {}, [BACK]],
  [["next mem banner", "mem banner", "nächstes Mem Banner", "upcoming memory banners"], { 1: ["Memory banners"] }], [["does the memory banner come back", "when was the last memory banner", "do memory banners rerun", "when is the next memory select banner"], { 1: [MBACK], 3: ["Memory banners"] }],
  [["are memories limited"], { 1: [MBACK] }], [["when does the Tendo memory banner come back", "will the Tendo memory rerun", "Kommt die Tendo Memory wieder", "is the Tendo memory limited"], { 1: [MBACK], 2: ["Awareness Boost: SATORI TENDO"] }], [["does the memory effect come back after a sub", "Tendo memory", "best memories"], {}, [MBACK]],
  [["who should I pick from the select banner", "who should I choose from supreme select recruit", "best SP from the select banner", "which SP should I take from the select banner", "Wen soll ich aus dem Auswahl-Banner nehmen", "Welche SP aus dem Auswahlbanner"], { 1: [PICK] }], [["next global banner", "should I pull on the current banner or wait", "is the current banner worth it", "current banner", "which banner is running now", "welches Banner läuft gerade", "aktuelles Banner"], { 1: [SOON] }, ["Memory banners"]], [["banner schedule"], { 1: ["Hub video: Global roadmap"] }, ["Memory banners"]], [["are packs limited", "is the monthly pass limited"], { 1: ["Real-money packs and passes"] }],
  // Einsteigerfragen (24.12.2026): 87 typische Fragen durchprobiert, bei rund 30 stand vorn etwas Falsches oder nichts Passendes
  [["how do I get diamonds", "how do I get SP tickets for free", "how to get memory tickets", "where can I farm diamonds", "how many diamonds can I get per month as f2p", "how much diamonds per day", "where's the best place to get SP tickets", "diamond sources", "free diamonds", "wie bekomme ich Diamanten",
    "wo bekomme ich SP Tickets her", "wie viele Diamanten bekommt man im Monat", "Diamanten sammeln", "f2p income"], { 1: [FREE] }],
  [["can I use SP tickets on UR banner", "do SP tickets expire", "how many pulls for a memory", "how many diamonds do I need for an SP", "wie viele Tickets brauche ich für eine SP"], { 1: [ODDS] }], [["what should I spend my diamonds on", "what should I use my diamonds for", "wofür soll ich Diamanten ausgeben"], { 1: [F2P] }],
  [["how does resonance swap work", "can I swap resonance between cards", "can I move skill levels to another player", "transfer dupes to another card", "when does resonance swap come to global", "what is an SP Resonance Volleyball", "swap resonance from Lev to Kuroo", "Resonanz auf andere Karte übertragen", "Resonanztausch"], { 1: [SWAP] }],
  [["how does resonance work", "should I swap Lev out after rally 2", "when does the libero swap back", "what does resonance do when I sub him out"], {}, [SWAP]],
  [["how many characters are in the game", "how many cards are there", "how many SPs are there", "how many UR cards exist", "how many memories are there in the game", "how many bonds are there", "how many schools are in the game", "how many coaches are there", "wie viele Karten gibt es", "wie viele Charaktere gibt es insgesamt", "Wie viele SP gibt es?"], { 1: [MANY] }],
  [["how many players can I use in cc", "how many SP cards do I need", "how many bonds do I need", "how many cards are limited", "how many copies for R4"], {}, [MANY]],
  [["can I reset a card", "can I refund a card", "do I lose materials when I reset a card", "Karte zurücksetzen"], { 1: [RESET] }], [["when does peak reset", "when do daily missions reset", "wann ist Reset"], {}, [RESET]],
  [["who is the best UR", "best SR card", "which ur first", "which SSR should I wish for", "should I level SSR or SR", "best SSR in peak", "welche SSR zuerst leveln", "beste UR Karte", "which SR should I build", "strongest SR cards"], { 2: [RARITY, PRARITY] }], [["best SR setter", "best SSR libero"], {}, [RARITY]],
  [["which cards work in both cc and peak", "which old SP is still good", "are old SPs still worth it"], { 2: [RANK, PRANK] }], [["newest SP", "latest SP card", "which SP came out last", "letzte SP", "neueste Karte"], { 1: [SOON] }],
  [["what's the difference between CC and Peak", "is cc or peak more important", "was ist der Unterschied zwischen CC und Peak"], { 2: [CC, PEAK] }], [["how do I get to master", "how to reach diamond rank in peak", "wie erreiche ich Master"], { 1: [PEAK] }],
  [["why do I lose in peak", "why do I always lose in peak", "how to win more in peak", "warum verliere ich im Peak"], { 1: [LOSE] }], [["why is my cc score so low", "how to improve my cc score", "how do I get a higher score in cc", "wie bekomme ich mehr Punkte im CC"], { 1: [CC] }],
  [["simulator score vs game score", "why is my real score lower than the simulator", "does the sim match the real game", "is the sim the same as the game"], { 1: [TRUST] }],
  [["does the school bonus matter", "does the school bonus count in peak", "how do school buffs work", "is a mono school team good", "is it good to use only one school"], { 1: [BONDS] }], [["which school has the best bonus", "which school has the best bond", "all school bonuses", "welche Schulboni gibt es"], { 1: [ALLSCHOOL] }],
  [["what are the main stats for a libero", "which main stats for a setter", "main stats"], { 1: [POT] }],
  [["who's next in global", "what's next in global", "who comes next", "wer kommt als nächstes"], { 1: [SOON] }], [["f2p potentials", "f2p skills", "best f2p cards"], { 1: [F2P] }, [FREE]], [["sub out libero in peak challenge", "sub out the libero"], { 1: [R("Can I swap my libero")] }],
  [["what does select mean", "what is a select recruit"], { 1: [PICK] }], [["what's new", "what is new", "what's new in the game", "was ist neu", "was gibt es Neues"], { 1: ["What's new"] }],
  // "permanent", "limited" und "come back" meinen auch Wirkungen im Match, und "last banner" steht oft in Fragen nach Chancen und Pity
  [["is Kuroo Fireworks strength bonus permanent", "does Tendo's cooldown come back", "is Kageyama Jazz's speed boost limited", "how do I beat Kuroo when he comes back", "does Korai's attack boost come back after a timeout", "is the block increase of Aone permanent"], {}, [BACK, MBACK]],
  [["odds of the last SP banner", "does the pull count reset after the last SP banner", "did I lose the 50/50 on the last banner", "does my counter from the last banner stay", "chance to get him on the last banner"], { 1: [ODDS] }, [BACK]],
  [["is there a chance that Korai's banner comes back", "gibt es eine Chance, dass Kuroo Fireworks zurückkommt", "which card counters Korai", "is Kuroo Fireworks permanent or limited"], {}, [ODDS]], [["is there a chance that Korai's banner comes back", "is Kuroo Fireworks permanent or limited"], { 2: [BACK] }],
  // Memorys heißen "Block Boost" oder "Power ATK Boost", und "odds that he gets a rerun" fragt nach dem Banner, nicht nach Prozenten
  [["is the Block Boost memory limited", "does the Sakura attack boost memory come back", "is the Set Boost memory limited", "will the Power ATK Boost memory come back", "is the Sakura memory limited"], { 2: [MBACK] }],
  [["what are the odds that Kuroo Fireworks gets a rerun", "what are the odds Korai comes back", "what are the odds of Lev coming back", "odds that Tendo gets a rerun"], { 2: [BACK] }], [["pull odds", "odds of an SP", "what are the odds on the SP banner"], { 1: [ODDS] }], [["odds on the select banner"], { 2: [ODDS] }], [["what are the odds of getting Korai"], {}, [BACK, MBACK]],
  [["odds of me getting an SP from a limited banner", "what are the odds that I get an SP"], { 1: [ODDS] }], [["what are the odds I get Kageyama from the limited banner"], { 2: [ODDS] }, [BACK]], [["odds that Kita gets another banner", "what are the odds Kita is returning"], { 2: [BACK] }],
  // Eine Karte und ihr Preis: erst die Karte mit ihrem Banner, dann was ein Banner kostet
  [["how many pulls for Kita", "how many pulls do I need for Kita Fireworks", "how many diamonds do I need for Kita", "pity for Kita", "Wie viele Züge brauche ich für Kita?", "Wie hoch ist die Chance auf Kita Fireworks?"], { 1: ["Shinsuke Kita (Fireworks Festival)"], 2: [ODDS] }], [["chance to pull Kita", "how many pulls for Korai and Lev"], { 2: [ODDS] }],
  [["what are the odds Lev blocks the spike", "how many blocks does Lev get per match", "how many copies of Kita do I need"], {}, [ODDS]],
  // Positionsbuchstaben wie im Spiel
  [["which S is best", "best S", "who's the best S", "what's the best S"], { 1: ["CC ranking: best setters"], 2: ["Peak ranking: best setters"] }], [["which S is best in peak"], { 1: ["Peak ranking: best setters"] }],
  [["best L", "which L is best", "who is the best L"], { 1: ["CC ranking: best liberos"], 2: ["Peak ranking: best liberos"] }], [["best L in peak", "good L for peak", "good libero for peak", "guter Libero für Peak"], { 1: ["Peak ranking: best liberos"] }], [["good setter for cc", "good setters", "strong setter cc", "guter Zuspieler für CC"], { 1: ["CC ranking: best setters"] }], [["a good middle blocker in peak"], { 1: ["Peak ranking: best middle blockers"] }], [["which characters are S tier", "S tier cards"], {}, ["CC ranking: best setters"]],
  // "what's", "who's", "Korai's": s und t zählen nicht als Wort, "best S" ist die Position
  [["what's the best S in peak", "best S in peak"], { 1: ["Peak ranking: best setters"] }], [["who's the best libero", "What's the best libero?"], { 1: ["CC ranking: best liberos"] }], [["what's Korai's best team"], { 1: ["Korai Hoshiumi (Winter Sports) CC tier test"] }], [["what's stamina", "what's crit"], { 1: ["Checked rule"] }],
  // Was zuerst verbessern? Gemessen mit tools/reso/verbessern.cjs
  [["what should I upgrade first", "who should I upgrade first", "which card should I upgrade first", "upgrade order", "upgrade priority", "what to upgrade first in cc", "what to upgrade first in peak", "what to level up first", "should I level memories or players first", "which player should I resonate first", "who should I build first", "what to invest in first", "what should I focus on first", "what should I prioritize", "what to prioritize for cc",
    "wen soll ich zuerst leveln", "was soll ich zuerst verbessern", "was zuerst aufwerten", "wen zuerst hochziehen", "welche Karte zuerst ausbauen"], { 1: [FIRST] }],
  [["skills or levels first", "potentials or memories first", "memories before potentials?", "what is more important memory or potentials", "what matters more skills or potentials", "is memory more important than potentials", "sind Potentials wichtiger als Memorys", "was ist wichtiger Memory oder Potentials"], { 1: [FIRST] }],
  [["how do I get stronger", "how to get better", "how do I make my team stronger", "how to improve my team", "tips to get stronger", "wie werde ich stärker", "wie verbessere ich mein Team", "how to improve my cc team"], { 1: [FIRST], 3: ['How to use the page "Team Coach (CC)"'] }], [["how to improve my peak team"], { 1: [FIRST], 2: ['How to use the page "Team Coach (Peak)"'] }],
  [["is it worth leveling to 80", "is level 80 worth it", "lohnt sich Level 80", "do levels matter", "do potentials matter", "how much do potentials matter", "do skill levels matter", "how much does a memory bring"], { 1: [FIRST] }], [["do memories matter"], { 1: [MEM], 2: [FIRST] }],
  [["what should I upgrade first on Korai", "should I sub Lev in first", "who serves first in cc", "which SSR should I upgrade first", "do sets matter", "is the UR banner worth it", "who should start first", "should I block first", "best cards to build a team"], {}, [FIRST]],
];
const bad = [];
let n = 0;
for (const [qs, want, never = []] of CASES) for (const q of qs) {
  const t = top(q); n++;
  for (const [k, l] of Object.entries(want)) for (const w of l) if (!t.slice(0, +k).some((x) => x.startsWith(w))) bad.push(`„${q}“: „${w}“ fehlt unter den ersten ${k}\n    ${t.join("\n    ")}`);
  for (const w of never) if (t.slice(0, 3).some((x) => x.startsWith(w))) bad.push(`„${q}“: „${w}“ gehört nicht nach vorn\n    ${t.join("\n    ")}`);
}
assert.deepEqual(bad, [], `${bad.length} von ${n} Kurzfragen falsch:\n${bad.join("\n")}`);
console.log(`Kurzfragen ok: ${n} Fragen`);
