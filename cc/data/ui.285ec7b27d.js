/* CC-Sim: die anderen Unterseiten, Fenster und ihre Texte aus ui.js (tools/cc_kapitel.py), von tools/cc-schlank.py aus cc/index.html ausgelagert. Nicht von Hand ändern. */
//~X_UI.1
const POS_DE = {WS: 'WS', MB: 'MB', S: 'S', OP: 'OP', Li: 'Li'};
//~X_UI.2
// 24.12.2026: the coaches of the version (Global does not have Kurosu and Takeda); one the team already has stays in the list
const vCoaches = own => D.coaches.filter(x => VER.v === 'jp' || x.id === +own || !(HFH.GL_MISSING_COACH || {})[x.id]);
//~X_UI.3
const OWNER_HASH = 0x6ce7172f;
const ownerHash = v => { let h = 0x811c9dc5; for (const c of 'hfh-owner:' + v) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
const relIdx = id => { const i = HFH.SP_ORDER.indexOf(id); return i < 0 ? 999 : i; };
//~X_UI.4
const STATDE = {Power: 'Power ATK', Quick: 'Quick ATK', Set: 'Set', Serve: 'Serve', Awareness: 'Awareness', Strength: 'Strength', Block: 'Block', Receive: 'Receive', Save: 'Save', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'ATK Technique', DefTech: 'DEF Technique'};
//~X_UI.5
// 24.12.2026: the players of the four Global teams, for "Bald in Global": it says so when its numbers still compare with the teams before them
HFH.BEST_GL = o => { const k = {receive: 'b_g_r', power: 'b_g_p', quick: 'b_g_q', block: 'b_g_b'}[o], t = FIXED[k].team();
  return {ids: [...new Set([...Object.values(t.slots || {}), t.libero, ...(t.bench || [])].filter(p => p && p.id).map(p => +p.id).concat((t.subs || []).filter(x => x && x.in).map(x => +x.in)))], sc: (BEST_WHY[k] || {}).score}; };
//~X_UI.6
// why each team looks like it does: per player role, share of the score, best replacement on his spot and what it costs
// what each memory worn in a fixed tab does (12.11.2026, the user: "schreibe auch zu den Memorys … eine Erklärung"), German / English;
// row.mv: the team without that one memory, same seeds (tools/teamsearch/mem_value.js); row.mo: other good memories (mem_alts.js)
const MEM_WHY = {"211704":["Power ATK +24 %; bei jedem Awakening +8 % Power ATK (bis 3 Stapel); solange er auf dem Feld steht, dauert das Awakening 2 Ballkontakte länger.","Power ATK +24 %; every Awakening gives +8 % Power ATK (up to 3 stacks); while he is on court the Awakening lasts 2 touches longer."],"212510":["Power ATK +24 %; nach jeder Annahme ATK Technique +15 % (2 Netzüberquerungen) und Spirit +8 % (bis 4 Stapel). Passt zu Korai, der selbst annimmt und danach spikt.","Power ATK +24 %; after every receive ATK Technique +15 % (2 net crossings) and Spirit +8 % (up to 4 stacks). Fits Korai, who receives himself and then spikes."],"215004":["Power ATK +24 %; hat der gegnerische Blocker einen Debuff, zählt beim Spike 120 % Power ATK zusätzlich. Korai verteilt viele Debuffs, darum wirkt das bei ihm fast immer.","Power ATK +24 %; if the opposing blocker has a debuff, the spike gets another 120 % of Power ATK. Korai hands out many debuffs, so it works for him almost every time."],"215104":["Power ATK +24 %; jede Power-Spike-Ult des Trägers gibt dem Team einen Stapel [Offense and Defense]: Block, Power ATK und Quick ATK +10 % auf dem Feld, bis 2 Stapel. Die Stapel bleiben nach dem Auswechseln.","Power ATK +24 %; each Power Spike Ult of the wearer gives the team a stack of [Offense and Defense]: Block, Power ATK and Quick ATK +10 % on court, up to 2 stacks. The stacks stay after he is substituted."],"215201":["Strength +24 %; bei jedem Spike ATK Technique +5 %, in einer Team-Morale-Awakening von mindestens 6 Ballkontakten noch +20 %. Passt zu Bokuto, der ständig spikt und dessen Team oft im Awakening ist.","Strength +24 %; every spike gives ATK Technique +5 %, +20 % more in a Team Morale Awakening of at least 6 touches. Fits Bokuto, who spikes all the time with the team often awakened."],"215206":["Receive +24 %; außerhalb des Awakenings zählt bei seinen Annahmen 100 % des Receive-Werts zusätzlich.","Receive +24 %; outside the Awakening his receives get another 100 % of his Receive stat."],"215304":["Receive +24 %; wenn das Team aufschlägt und der Träger auf dem Feld ist, bekommt jeder eigene Spieler mit Debuff für die nächste Ballberührung +60 % des passenden Werts.","Receive +24 %; when the team serves with the wearer on court, every own player with a debuff gets +60 % of the matching stat on his next touch."],"215701":["Alle Grundwerte +12 %; wechselt er die Art der Ballberührung (z. B. Annahme nach Spike), ATK und DEF Technique +2 % (bis 10 Stapel). Passt zu Korai, der annimmt, aufschlägt und spikt.","All basic stats +12 %; when he switches the kind of touch (e.g. a receive after a spike), ATK and DEF Technique +2 % (up to 10 stacks). Fits Korai, who receives, serves and spikes."],"221311":["Solange er auf dem Feld steht: Receive +12 % für die hintere Reihe; nach PERFECT-Annahmen ist seine nächste Quick-Spike-Ult stärker.","While he is on court: Receive +12 % for the back row; after PERFECT receives his next Quick Spike Ult is stronger."],"221331":["Awareness +16 %; beim Blocken DEF Technique +24 % seiner Strength.","Awareness +16 %; when blocking, DEF Technique +24 % of his Strength."],"221605":["Block +28 %; jeder kritische Treffer des Trägers verkürzt den Cooldown seiner Block-Ult um 3 Netzüberquerungen.","Block +28 %; every critical hit of the wearer cuts his Block Ult cooldown by 3 net crossings."],"225001":["Strength +24 %; kritische Quick-Spikes geben Strength +2 % (bis 5) und schwächen die gegnerische vordere Reihe.","Strength +24 %; critical Quick Spikes give Strength +2 % (up to 5) and weaken the opposing front row."],"225103":["Block +24 %; jede Block-Ult des Trägers gibt ihm ATK und DEF Technique +10 % (bis 2 Stapel), ein kritischer Block noch Block +10 % für eine Runde. Gut für Spieler, die oft ihre Block-Ult nutzen.","Block +24 %; each Block Ult of the wearer gives him ATK and DEF Technique +10 % (up to 2 stacks), a critical block another Block +10 % for one round. Good for players who use their Block Ult often."],"225203":["DEF Technique +12,8 %; bei Mehrfachblocks Block +12 % für die vordere Reihe (2 Netzüberquerungen) und für ihn selbst noch +15 %.","DEF Technique +12.8 %; in multi-player blocks Block +12 % for the front row (2 net crossings) and another +15 % for himself."],"225302":["Block +24 %; bei Block oder Annahme DEF Technique +20 % für 4 Netzüberquerungen, wenn ein Gegner einen Debuff hat.","Block +24 %; on a block or receive DEF Technique +20 % for 4 net crossings if an opponent has a debuff."],"225601":["Awareness +20 %; jede Ult gibt ihm Quick ATK, Block und DEF Technique +8 % (bis 2 Stapel, 6 Netzüberquerungen).","Awareness +20 %; every Ult gives him Quick ATK, Block and DEF Technique +8 % (up to 2 stacks, 6 net crossings)."],"225702":["Block +24 %; mit mindestens 4 Block-Spielern im Team bekommen alle Block und Quick ATK +10 % für eine Runde.","Block +24 %; with at least 4 Block-type players in the team everybody gets Block and Quick ATK +10 % for one round."],"225802":["Quick ATK +24 %; jedes PERFECT-Zuspiel und jede PERFECT-Annahme des Teams gibt ihm ATK Technique +10 % für 2 Netzüberquerungen.","Quick ATK +24 %; every PERFECT set and PERFECT receive of the team gives him ATK Technique +10 % for 2 net crossings."],"226001":["Receive +24 %; Block +7 % für jeden Mitspieler aus seiner Schule.","Receive +24 %; Block +7 % for every teammate from his school."],"230005":["Solange er auf dem Feld steht und das Team hinten liegt: Block +12 % fürs Team. Im CC liegt man fast nie hinten; hier ist sie nur Platzhalter.","While he is on court and the team is behind: Block +12 % for the team. In the CC you are almost never behind; here it is only a placeholder."],"231610":["Set +16 %; nach einem kritischen Zuspiel Strength +32 % für die Power-Spikes des Teams (1 Netzüberquerung).","Set +16 %; after a critical set Strength +32 % for the team's Power Spikes (1 net crossing)."],"231705":["Set +12 %; im Team-Morale-Awakening bekommt der Angreifer bei jedem Zuspiel des Trägers 4 Ausdauer und +16 % ATK Technique für diesen Spike.","Set +12 %; in a Team Morale Awakening every set of the wearer gives the spiker 4 Stamina and +16 % ATK Technique for that spike."],"235102":["Alle Grundwerte +16 %; bei jedem Zuspiel bekommt der Angreifer je 6 Ausdauer des Zuspielers +2 % Power/Quick ATK (bis 30 %) für 2 Netzüberquerungen. Der stärkste Zuspieler-Memory für Bokutos und Korais Spikes.","All basic stats +16 %; every set gives the spiker +2 % Power/Quick ATK per 6 Stamina of the setter (up to 30 %) for 2 net crossings. The strongest setter memory for Bokuto's and Korai's spikes."],"235402":["Block +24 %; bei Mehrfachblocks Set +3 % (bis 5 Stapel); wenn das Team aufschlägt, DEF Technique +10 % für die vordere Reihe.","Block +24 %; in multi-player blocks Set +3 % (up to 5 stacks); when the team serves, DEF Technique +10 % for the front row."],"240004":["Jede Annahme, die nicht BAD ist, macht den nächsten Spike des Teams um 44 % des Power- bzw. Quick-ATK-Werts des Angreifers stärker. Als Libero-Memory direkt Kraft für den Hauptangreifer.","Every receive that is not BAD makes the team's next spike stronger by 44 % of the spiker's Power or Quick ATK. As a libero memory it is straight power for the main attacker."],"241711":["Receive und Save +16 %; jede Annahme oder Rettung, die nicht BAD ist, gibt dem Team 10 Moral, und der nächste Power-Spike bekommt 10 % Power ATK dazu. Bringt das Team schneller ins Awakening.","Receive and Save +16 %; every receive or save that is not BAD gives the team 10 Morale, and the next Power Spike gets 10 % of Power ATK on top. Gets the team into the Awakening faster."],"242513":["Receive +24 %; Annahmen geben der hinteren Reihe DEF Technique (+2 %, bis 3); jede Receive-Skill-Annahme gibt dem Annehmenden 2 Ausdauer und +15 % Power/Quick ATK für 2 Netzüberquerungen.","Receive +24 %; receives give the back row DEF Technique (+2 %, up to 3); every receive with a Receive skill gives the receiver 2 Stamina and +15 % Power/Quick ATK for 2 net crossings."],"245507":["Receive +24 %; über 100 Team-Moral zählt bei jeder seiner Ballberührungen 100 % des passenden Werts zusätzlich.","Receive +24 %; above 100 Team Morale every touch of his gets another 100 % of the matching stat."],"245903":["Receive +24 %; jede Ballberührung gibt Spirit +6 % (bis 5 Stapel), dazu Receive +50 % des Save-Werts (bis 2000).","Receive +24 %; every touch gives Spirit +6 % (up to 5 stacks), plus Receive +50 % of the Save stat (up to 2000)."],"251101":["Receive +20 %; solange der Träger auf dem Feld steht, bekommen die Power-Spieler je 20 verbrauchte Ausdauer einen Stapel „Grit“ (+4 % Power ATK als Spike-Kraft, bis 10). Die Stapel bleiben nach dem Auswechseln.","Receive +20 %; while the wearer is on court, Power-type players get a stack of “Grit” per 20 Stamina used (+4 % of Power ATK as spike power, up to 10). The stacks stay after he is substituted."],"255401":["Power ATK +24 %; unter 80 Ausdauer ATK Technique +12 %; jede Ausdauer-Erholung Strength +6 % (bis 5 Stapel).","Power ATK +24 %; below 80 Stamina ATK Technique +12 %; every Stamina recovery Strength +6 % (up to 5 stacks)."],"255503":["Strength +24 % und Awareness +40 %; jeder Spike tauscht 10 % Awareness gegen +8 % Strength (bis 3 Stapel).","Strength +24 % and Awareness +40 %; every spike trades 10 % Awareness for +8 % Strength (up to 3 stacks)."],"255603":["Quick ATK +24 %; jedes Zuspiel des Teams gibt ihm Strength +2 % (bis 15 Stapel), sein eigenes Zuspiel 2 Stapel.","Quick ATK +24 %; every set of the team gives him Strength +2 % (up to 15 stacks), his own set 2 stacks."],"235205":["Set +24 %; solange er auf dem Feld steht und das Team nicht im Awakening ist, bekommt jeder Mitspieler bei seiner Ballberührung +15 % Strength für 2 Netzüberquerungen.","Set +24 %; while he is on the court and the team is not in the awakening, every teammate gets +15 % Strength on his touch for 2 net crossings."],"215703":["Power ATK +24 %; nutzt er ein Power-Skill mit weniger als 40 Ausdauer, werden seine Spikes um 120 % des Power ATK stärker (2 Netzüberquerungen).","Power ATK +24 %; when he uses a power skill with less than 40 stamina, his spikes get 120 % of his Power ATK stronger (2 net crossings)."],"235202":["Set +24 %; im Awakening Awareness +10 %; Spieler mit [Fired Up] haben +15 % Grundwerte, und wenn es endet, bekommt das Team +10 % Reflex (8 Netzüberquerungen).","Set +24 %; Awareness +10 % during the awakening; players with [Fired Up] have +15 % basic stats, and when it ends the team gets +10 % Reflex (8 net crossings)."],"231305":["Set +8 %; solange er auf dem Feld steht, Receive +12 % für die hintere Reihe; dazu „Keep It Alive“-Stapel mit je +1 % Receive fürs Team (bis 6).","Set +8 %; while he is on the court, Receive +12 % for the back row; plus “Keep It Alive” stacks with +1 % Receive each for the team (up to 6)."],"226102":["Serve +24 %; ein kritischer Aufschlag wird um 150 % des Serve-Werts stärker.","Serve +24 %; a critical serve gets 150 % of his Serve stat stronger."],"225301":["Quick ATK +27 %; jede kritische Ballberührung gibt ihm Block +10 % (bis 3 Stapel) und schwächt einen zufälligen Gegner um 5 % Grundwerte (8 Netzüberquerungen).","Quick ATK +27 %; every critical touch gives him Block +10 % (up to 3 stacks) and weakens a random opponent by 5 % basic stats (8 net crossings)."],"221702":["Block +24 %; blockt er gegen einen kritischen Spike, ist der Block sicher kritisch; jeder Block, der nicht BAD ist, gibt Block +5 % (bis 3 Stapel).","Block +24 %; when he blocks a critical spike, the block is surely critical; every block that is not BAD gives Block +5 % (up to 3 stacks)."],"235704":["Set +24 %; nutzt er ein Zuspiel-Skill, bekommen alle auf dem Feld +5 % Strength je 8 fehlende Ausdauer bei ihm (bis 30 %, 2 Netzüberquerungen); ein Aufschlag-Skill bringt 20 Moral.","Set +24 %; when he uses a set skill, everyone on the court gets +5 % Strength per 8 stamina he is missing (up to 30 %, 2 net crossings); a serve skill brings 20 morale."],"235902":["ATK Technique auf Zuspiele +24 %; nutzt ein Mitspieler ein Zuspiel-Ultimate, bekommt dieser Strength +15 % (bis 2 Stapel).","ATK Technique on sets +24 %; a teammate who casts a set ultimate gets Strength +15 % (up to 2 stacks)."],"215502":["Receive +24 %; sein Annahme-Ultimate wird um 70 % des Receive-Werts stärker und gibt ihm Power ATK +5 % bis zum nächsten Spike (bis 3 Stapel).","Receive +24 %; his receive ultimate gets 70 % of his Receive stat stronger and gives him Power ATK +5 % until the next spike (up to 3 stacks)."],"250005":["Zu Beginn jeder Runde Grundwerte +2 % (bis 5 Stapel).","Basic stats +2 % at the start of every round (up to 5 stacks)."],"221507":["DEF Technique +16 %; ein Block, der nicht BAD ist, kostet den gegnerischen Angreifer 2 Ausdauer, einen Power-Spieler 3.","DEF Technique +16 %; a block that is not BAD costs the opposing spiker 2 stamina, a Power player 3."]};
const BEST_WHY = {"b_jp_r":{"score":610.4,"spec":"power 6","opp":"Receive","intro":[[],[]],"rows":[{"n":"Kotaro Bokuto (School Festival)","r":["Pos 1, ganzes Match","Pos 1, whole match"],"s":87.8,"a":"Korai Hoshiumi (Winter Sports)","c":-57.9,"m":["",""],"mem":"Overall Offense Boost: KOTARO BOKUTO (Blazing Beach) (SP)","ma":true,"alts":[["ATK Technique & Strength Boost: KOTARO BOKUTO (School Festival) (SP)",-0.4]],"rmin":6,"rmax":6,"sk":[["R4","",-41.7,"If your side is in the [Team Morale Awakening] state, when KOTARO BOKUTO (School Festival) spikes the ball, the power of the spike increases by 100% of his Power Attack stat, up to 1000%, lasting until KOTARO BOKUTO (School Festival) leaves the court or your side exits the [Team Morale Awakening] state; at the start of the round, if KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, all players on the court randomly have 1 stack of a Debuff removed.",false],["R2","",-25.4,"While KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, the Basic Stats of both sides' players increase by 40%, KOTARO BOKUTO (School Festival)'s skills do not go on cooldown, and his strength increases by 40%; after your side exits the [Team Morale Awakening] state, at the start of the next round, if KOTARO BOKUTO (School Festival) is on the court, your team's Morale increases by 120 points.",false],["S3","ACE'S SPIRIT",-21.9,"While KOTARO BOKUTO (School Festival) is on the court, both teams' Morale increases by 60 points at the start of the round; while KOTARO BOKUTO (School Festival) is on the court and your side enters the [Team Morale Awakening] state, the opponent also enters the [Team Morale Awakening] state; while KOTARO BOKUTO (School Festival) is on the court, at the end of each round, if your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival) Strength increases by 20%, up to 200%, lasting until your side exits the [Team Morale Awakening] state.",false],["S4","HIGH SPIRITS SPIKE",-20.4,"KOTARO BOKUTO (School Festival) performs a Power Spike with 330% of his Power Attack stat; if your side is in the [Team Morale Awakening] state, the power of the spike increases by 100% of his Power Attack stat.",true],["S1","FIRED UP",-20,"While KOTARO BOKUTO (School Festival) is on the court, for every 10 points of Morale your side gains, KOTARO BOKUTO (School Festival)'s Power Attack increases by 50 points, up to a maximum of 20000 points; when your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival)'s Awareness increases by 100%; while KOTARO BOKUTO (School Festival) is on the court, the effect of your [Team Morale Awakening] status is modified to: increase the Basic Stats of players on the court by 30%, lasting until KOTARO BOKUTO (School Festival) leaves the court.",false],["S2","OUTSTANDING SERVE",-3.2,"KOTARO BOKUTO (School Festival) performs a Serve with 180% of his Serve stat; when both sides are in the [Team Morale Awakening] state, the power of this serve increases by an additional 200% of his Serve stat, and the Ultimate cooldown of both sides' players is reduced by 2 net crossings.",false]],"id":5505,"ai":5701,"al":[[5701,-57.9]],"mid":215201,"mv":-16.9},{"n":"Akinori Konoha (School Festival)","r":["Pos 2, geht nach Rallye 4 raus","Pos 2, out after rally 4"],"s":null,"a":"Shinsuke Kita (Fireworks Festival)","c":-5.5,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":true,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":5506,"ai":5304,"al":[[5304,-5.5]],"mid":251101,"mv":-1.9},{"n":"Kenjiro Shirabu (Blazing Beach)","r":["Pos 3, geht nach Rallye 1 raus","Pos 3, out after rally 1"],"s":null,"a":"Wakatoshi Ushijima (Blazing Beach)","c":-2.2,"m":["",""],"mem":"Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[["S3","HIGH-LEVEL COORDINATION",-3.5,"While your side is in [Team Morale Awakening] and KENJIRO SHIRABU (Blazing Beach) casts [FOCUSED SET], your players' Awareness increases by 110% and Strength by 225% for 2 net crossings, and your side exits [Team Morale Awakening] after the spike resolves; while he is on court and your side is not in [Team Morale Awakening], your players' Strength increases by 25%, after your side accumulates 600 Team Morale their Strength gains an additional 40%, and after accumulating 1200 Team Morale it gains an additional 55%",false]],"id":5205,"ai":5204,"al":[[5204,-2.2]],"mid":235205,"mv":0.6},{"n":"Aran Ojiro (Winter Sports)","r":["Pos 4, geht nach Rallye 1 raus","Pos 4, out after rally 1"],"s":null,"a":"Wakatoshi Ushijima (Blazing Beach)","c":-10.1,"m":["",""],"mem":"Strength & Power Attack Boost: ARAN OJIRO (Winter Sports) (SP)","ma":true,"alts":[["ATK Technique & Strength Boost: KOTARO BOKUTO (School Festival) (SP)",0],["Attack & Defense Boost: KORAI HOSHIUMI (UR)",0],["Power ATK & ATK/DEF Technique Boost: TAKERU NAKASHIMA (UR)",0],["Power ATK/ATK Technique Boost: KIYOOMI SAKUSA (UR)",0],["Power ATK Boost: RYUNOSUKE TANAKA (Sakura) (SP)",0],["Power ATK & Strength Boost: TAKETORA YAMAMOTO (Sakura) (SP)",0]],"rmin":5,"rmax":6,"sk":[["S1","ULTIMATE OFFENSE",-0.9,"ARAN OJIRO (Winter Sports)'s Power Attack stat increases by 16%; at the start of each round, while ARAN OJIRO (Winter Sports) is on the court, he gains 4 stack(s) of the [Bold and Carefree] Debuff, each stack reducing his Awareness by 5%, up to a maximum of 10 stacks; for every 1 stack(s) of the [Bold and Carefree] Debuff ARAN OJIRO (Winter Sports) gains, his Stamina decreases by 12 points; for every 1 stack(s) of the [Bold and Carefree] Debuff ARAN OJIRO (Winter Sports) loses, he recovers 10 Stamina points.",false]],"id":5703,"ai":5204,"al":[[5204,-10.1]],"mid":215703,"mv":-0.9},{"n":"Koshi Sugawara (Winter Sports)","r":["Pos 5, ganzes Match","Pos 5, whole match"],"s":3.3,"a":"Lev Haiba (Term-End)","c":-28,"m":["",""],"mem":"Set Boost: KEIJI AKAASHI (SSR)","ma":true,"alts":[],"rmin":5,"rmax":6,"sk":[["S3","STRONG-WILLED",-14,"While KOSHI SUGAWARA (Winter Sports) is on the court, when a player on your side uses a ball-touching skill, 2 stack(s) of KOSHI SUGAWARA (Winter Sports)'s [Cooperation] Buff is consumed, and the player's Attack and Defense Technique increase by 4%, up to a maximum of 40%. At the end of each round, for every 1 stack(s) of the [Cooperation] Buff consumed by KOSHI SUGAWARA (Winter Sports) in that round, players on your side recover 1 Stamina and their Basic stats increase by 3% for 1 round(s).",false],["S4","CAREFUL SET",-10.7,"KOSHI SUGAWARA (Winter Sports) performs a Set with 320% of his Set stat. The Stamina of players on your side decreases by 10% of their current Stamina. For every 1 Stamina lost by the player who spikes the ball in this way, their Attack Technique increases by 2% for 2 net crossings. When KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, this Set and Spike are guaranteed to be Critical. If the player who spikes the ball has less than 40 Stamina, the power of this Spike increases by 150% of the corresponding stat.",true],["S1","COURT AWARENESS",-10.1,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, the Stamina of players on your side decreases by 20% of their current Stamina; for every 10 Stamina lost by your players, KOSHI SUGAWARA (Winter Sports) gains 1 stack(s) of the [Cooperation] Buff, each stack increasing Set and Serve attributes by 1.5%, up to a maximum of 20 stacks.",false],["R4","",-9.1,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, for every 1 points that your players' current Stamina is below their maximum Stamina, that player’s Basic stats increase by 0.5%, up to a maximum of 30%, for 1 round. When KOSHI SUGAWARA (Winter Sports) first enters the game, his Stamina decreases by 24 points, and his Serve and Set stats increase by 2000 points. At the end of each round, if KOSHI SUGAWARA (Winter Sports) is on the court, players on your side with less than 40 Stamina recover 10 Stamina.",false],["R2","",-8.8,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round: If KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, his Set stat increases by 1500 points for 1 round, and he gains 4 stacks of the [Cooperation] Buff; if KOSHI SUGAWARA (Winter Sports)'s stamina is below 60, he additionally gains 2 stacks of the [Cooperation] Buff; if the total stamina of your players on the court is below 540, your players' Attack Technique and Defense Technique increase by 20% for 1 round; when KOSHI SUGAWARA (Winter Sports) uses [DISRUPTIVE SERVE], it is guaranteed to be Critical, and the effect of [DISRUPTIVE SERVE] which reduces the opposing receiver's Basic stats lasts for 1 round.",false]],"id":5704,"ai":5802,"al":[[5802,-28]],"mid":231705,"mv":-5.9},{"n":"Keiji Akaashi","r":["Pos 6, ganzes Match","Pos 6, whole match"],"s":null,"a":"Shigeru Yahaba","c":-0.3,"m":["",""],"mem":"Set & Basic Stats Boost: KEIJI AKAASHI (Blazing Beach) (SP)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":1705,"ai":1206,"al":[[1206,-0.3]],"mid":235202,"mv":0},{"n":"Haruki Komi (School Festival)","r":["Libero (für S)","Libero (for S)"],"s":6.1,"a":"Yu Nishinoya (Jazz)","c":-15.9,"m":["",""],"mem":"Receive Boost: HARUKI KOMI (SSR)","ma":true,"alts":[["Receive & Touch Power Boost: HARUKI KOMI (School Festival) (SP)",-0.1],["Receive Boost: YU NISHINOYA (Jazz) (SP)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-10.2,"When HARUKI KOMI (School Festival) touches the ball, the power of the next spiker increases by 200% of the corresponding stat, lasting for 1 round; when HARUKI KOMI (School Festival) touches the ball, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, the power of the touch increases by 200% of the corresponding stat.",false],["S4","DEFENSIVE SPECIALIST",-9.3,"HARUKI KOMI (School Festival) performs a Receive with 310% of his Receive stat; if the opponent performed a Power Spike, the power of this Receive increases by 120% of his Receive stat; if the opponent performed a Quick Spike, the power of this Receive increases by 60% of his Receive stat.",true],["S1","SMOOTH OPERATOR",-3,"For every 1 player on your side with the skill tag, \"Team Morale,\" your team's Morale increases by 10 points, and HARUKI KOMI (School Festival)'s Receive and Save Stats increase by 7%, up to 42%, lasting for 1 round; when there are more than 3 players on your side with the skill tag \"Team Morale,\" HARUKI KOMI (School Festival)'s Receives are guaranteed to be Critical.",false],["S3","HYPED UP",-1.9,"While HARUKI KOMI (School Festival) is on the court and your side exits the [Team Morale Awakening] state, the cooldown of DEFENSIVE SPECIALIST is reset; HARUKI KOMI (School Festival)'s Receive stat increases by 30%, lasting until HARUKI KOMI (School Festival)'s next Receive; while HARUKI KOMI (School Festival) is on the court and your side is in the [Team Morale Awakening] state, DEFENSIVE SPECIALIST does not enter cooldown after being cast, and HARUKI KOMI (School Festival)'s Defense Technique increases by 15%; while HARUKI KOMI (School Festival) is on the court, at the end of the round, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, HARUKI KOMI (School Festival)'s Spirit increases by 30%, up to 180%.",false],["R2","",-0.9,"When your side is in the [Team Morale Awakening] state, HARUKI KOMI (School Festival)'s Receive stat increases by 2000 points. If your opponent is also in the [Team Morale Awakening] state, his Receive stat increases by another 1000 points; if HARUKI KOMI (School Festival) performs a PERFECT Save, the next spiker's Power Attack stat increases by 2000 points, lasting for 1 round.",false]],"id":5507,"ai":5903,"al":[[5903,-15.9]],"mid":241711,"mv":-2.3},{"n":"Ryunosuke Tanaka","r":["kommt nach Rallye 1 auf Pos 4, geht nach Rallye 2 raus","comes in on pos 4 after rally 1, out after rally 2"],"s":0.3,"a":"Tobio Kageyama (Jazz)","c":-4.2,"m":["",""],"mem":"Power ATK Boost: KENJI FUTAKUCHI (After-School) (SP)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["S4","SUPER INNER CROSS",-5.1,"RYUNOSUKE TANAKA consumes 5 extra Stamina to perform a Short Diagonal Spike with 305% of Power Attack stat as power; when this is TANAKA's first spike in this set, increases spike power by an additional 30% of TANAKA's Power Attack stat",true],["R4","",-4,"When scoring with SUPER INNER CROSS, players on your side gain +40% Power Attack stat. Can be triggered 1 time per set",false]],"id":1105,"ai":5902,"al":[[5902,-4.2]],"mid":215104,"mv":-1.2},{"n":"Tetsuro Kuroo (Fireworks Festival)","r":["kommt nach Rallye 4 auf Pos 2","comes in on pos 2 after rally 4"],"s":2.1,"a":"Lev Haiba (Term-End)","c":-0.3,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-6.3,"When TETSURO KUROO (Fireworks Festival) touches the ball, your side's next spiker's Power ATK/Quick ATK stats increase by 20% of TETSURO KUROO (Fireworks Festival)'s Block stats, up to 1600 points. When the spiker is in the back row, ATK Technique increases by 20% for 2 net crossing(s)",false],["S3","FLAWLESS PLAYER",-6,"When TETSURO KUROO (Fireworks Festival) touches the ball, TETSURO KUROO (Fireworks Festival)'s Reflex and Spirit increase; Reflex increases by 50% of each other player's Reflex in the same row, up to 100%, Spirit increases by 50% of each other player's Spirit in the same row, up to 100%;\\nWhen TETSURO KUROO (Fireworks Festival) is in the front row, your side's players' ATK Technique increases by 20%, TETSURO KUROO (Fireworks Festival)'s Block power increases by 45% of his Block stat;\\nWhen TETSURO KUROO (Fireworks Festival) is in the back row, your side's players' DEF Technique increases by 20%, TETSURO KUROO (Fireworks Festival)'s Receive power increases by 45% of his Receive stat",false],["S4","DISGUSTING BLOCK",-2.5,"TETSURO KUROO (Fireworks Festival) performs a Block with 360% of his Block stat; if this Block result is not PERFECT but does not lose the point, your side's next Receive will not lose the point; if this Block result is PERFECT, your side's players' Basic Stats increase by 15%, lasting for 8 net crossing(s)",true]],"id":5302,"ai":5802,"al":[[5802,-0.3]],"mid":221605,"mv":-1.3},{"n":"Sachiro Hirugami (Winter Sports)","r":["kommt nach Rallye 1 auf Pos 3","comes in on pos 3 after rally 1"],"s":0.4,"a":"Shinsuke Kita (Fireworks Festival)","c":-6.7,"m":["",""],"mem":"Receive/Quick Spike Boost: LEV HAIBA (SSR)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["S3","UNWAVERING BLOCK",-12.1,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-7,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S1","STRESSFUL BLOCK",-0.5,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false]],"id":5702,"ai":5304,"al":[[5304,-6.7]],"mid":221311,"mv":-0.3},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 2 auf Pos 4","comes in on pos 4 after rally 2"],"s":null,"a":"Shinsuke Kita (Fireworks Festival)","c":-14.4,"m":["",""],"mem":"Set Boost: KENMA KOZUME (SSR)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-18,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-9.4,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-4.5,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false]],"id":5501,"ai":5304,"al":[[5304,-14.4]],"mid":231305,"mv":-0.2},{"n":"Akira Kunimi (Sports Festival)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-2.9,"m":["",""],"mem":"ATK & Stamina Boost: AKIRA KUNIMI (Sports Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-2,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":1557,"al":[[1557,-2.9]],"mid":255401,"mv":0},{"n":"Tadashi Yamaguchi (Halloween)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-3.2,"m":["",""],"mem":"Serve & Serve Power Boost: TADASHI YAMAGUCHI (Halloween) (SP)","ma":false,"alts":[],"rmin":2,"rmax":6,"sk":[["R2","",-3.2,"When TADASHI YAMAGUCHI (Halloween)'s Serve skill is not on cooldown (can be from the bench), your players' Attack Technique and Defense Technique increase by 10%; when more than 10 stacks of [Effort] are consumed, TADASHI YAMAGUCHI (Halloween)'s Strength increases by 200%.",false]],"id":6102,"ai":1557,"al":[[1557,-3.2]],"mid":226102,"mv":0}],"subv":[["Strength",300,-14.4],["PowerPct",30,-2.2],["AtkTech",60,-2.1],["PowerFlat",30,-1.4],["Spirit",66,-1.4],["Reflex",36,-0.7],["DefTech",18,-0.3],["ReceivePct",6,-0.2]],"subV":20},"b_jp_q":{"score":561.3,"spec":"receive 6","opp":"Quick","intro":[[],[]],"rows":[{"n":"Kotaro Bokuto (School Festival)","r":["Pos 1, ganzes Match","Pos 1, whole match"],"s":86.3,"a":"Aran Ojiro (Winter Sports)","c":-63.4,"m":["",""],"mem":"Overall Offense Boost: KOTARO BOKUTO (Blazing Beach) (SP)","ma":true,"alts":[["ATK Technique & Strength Boost: KOTARO BOKUTO (School Festival) (SP)",-0.5]],"rmin":6,"rmax":6,"sk":[["R4","",-42.2,"If your side is in the [Team Morale Awakening] state, when KOTARO BOKUTO (School Festival) spikes the ball, the power of the spike increases by 100% of his Power Attack stat, up to 1000%, lasting until KOTARO BOKUTO (School Festival) leaves the court or your side exits the [Team Morale Awakening] state; at the start of the round, if KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, all players on the court randomly have 1 stack of a Debuff removed.",false],["R2","",-28.2,"While KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, the Basic Stats of both sides' players increase by 40%, KOTARO BOKUTO (School Festival)'s skills do not go on cooldown, and his strength increases by 40%; after your side exits the [Team Morale Awakening] state, at the start of the next round, if KOTARO BOKUTO (School Festival) is on the court, your team's Morale increases by 120 points.",false],["S3","ACE'S SPIRIT",-22.9,"While KOTARO BOKUTO (School Festival) is on the court, both teams' Morale increases by 60 points at the start of the round; while KOTARO BOKUTO (School Festival) is on the court and your side enters the [Team Morale Awakening] state, the opponent also enters the [Team Morale Awakening] state; while KOTARO BOKUTO (School Festival) is on the court, at the end of each round, if your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival) Strength increases by 20%, up to 200%, lasting until your side exits the [Team Morale Awakening] state.",false],["S1","FIRED UP",-22,"While KOTARO BOKUTO (School Festival) is on the court, for every 10 points of Morale your side gains, KOTARO BOKUTO (School Festival)'s Power Attack increases by 50 points, up to a maximum of 20000 points; when your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival)'s Awareness increases by 100%; while KOTARO BOKUTO (School Festival) is on the court, the effect of your [Team Morale Awakening] status is modified to: increase the Basic Stats of players on the court by 30%, lasting until KOTARO BOKUTO (School Festival) leaves the court.",false],["S4","HIGH SPIRITS SPIKE",-20.8,"KOTARO BOKUTO (School Festival) performs a Power Spike with 330% of his Power Attack stat; if your side is in the [Team Morale Awakening] state, the power of the spike increases by 100% of his Power Attack stat.",true],["S2","OUTSTANDING SERVE",-6.9,"KOTARO BOKUTO (School Festival) performs a Serve with 180% of his Serve stat; when both sides are in the [Team Morale Awakening] state, the power of this serve increases by an additional 200% of his Serve stat, and the Ultimate cooldown of both sides' players is reduced by 2 net crossings.",false]],"id":5505,"ai":5703,"al":[[5703,-63.4]],"mid":215201,"mv":-16.9},{"n":"Tetsuro Kuroo (School Flag)","r":["Pos 2, geht nach Rallye 2 raus","Pos 2, out after rally 2"],"s":0.2,"a":"Yamato Sarukui","c":-8.2,"m":["",""],"mem":"Strength Boost: SHOYO HINATA (Sakura) (SP)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-7.8,"Increases your players' Strength and Spirit by 50% of TETSURO KUROO (School Flag)'s corresponding stats, up to 60%; when [MAINTAIN] Buff is at least 2 stacks, TETSURO KUROO (School Flag)'s offensive plays are guaranteed to be Critical, and his Strength increases by 60%",false],["S2","STEADFAST RECEIVE",-0.3,"TETSURO KUROO (School Flag) performs a Receive with 180% of his Receive stat; while TETSURO KUROO (School Flag) is on the court, when your team's Receive or Save result is PERFECT, increases your players' SET stat by 2000 points, for 1 round(s)",false]],"id":6001,"ai":1703,"al":[[1703,-8.2]],"mid":225001,"mv":-1.9},{"n":"Akinori Konoha (School Festival)","r":["Pos 3, geht nach Rallye 3 raus","Pos 3, out after rally 3"],"s":null,"a":"Chikara Ennoshita","c":-12.6,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":true,"alts":[],"rmin":1,"rmax":3,"sk":[["S3","TIME TO SHINE",-4.6,"While AKINORI KONOHA (School Festival) is on the court, if the number of [Spirited] buff stacks is less than 4, all of AKINORI KONOHA (School Festival)'s defensive plays will be Critical, and the power of his defensive plays increases by 100% of the corresponding stat; when a player on your side uses a defensive ball-touching skill, if AKINORI KONOHA (School Festival)'s ADAPTIVE SPIKE is not on cooldown, ADAPTIVE SPIKE enters cooldown, and that player's Reflex and Spirit increase by 150% for 2 net crossings; the maximum cooldown of ADAPTIVE SPIKE is reduced by 4 net crossings; when the number of [Spirited] Buff stacks is at least 4, AKINORI KONOHA (School Festival) Strength increases by 150%, and each stack of the [Spirited] Buff increases his Power Attack stat by an additional 3000 points.",false]],"id":5506,"ai":1106,"al":[[1106,-12.6]],"mid":251101,"mv":-1.9},{"n":"Takahiro Hanamaki (Blazing Beach)","r":["Pos 4, geht nach Rallye 1 raus","Pos 4, out after rally 1"],"s":null,"a":"Yamato Sarukui","c":-3.9,"m":["",""],"mem":"Defense Boost: CHIKARA ENNOSHITA (SR)","ma":false,"alts":[],"rmin":5,"rmax":6,"sk":[["R4","",-1.8,"After TAKAHIRO HANAMAKI (Blazing Beach) enters the court, at the end of your first round [ADAPTIVE DEFENSE]'s cooldown is reset and your side gains 150 Team Morale; when he casts an Ultimate, your players' Attack Technique increases by 20% for 2 net crossings",false],["S1","CALM DEFENSE",-1.1,"TAKAHIRO HANAMAKI (Blazing Beach)'s Defense Technique increases by 15%; when your side enters [Team Morale Awakening], his Set stat increases by 10% and his Receive stat by 20% for 2 rounds; when your side exits [Team Morale Awakening], his Receive stat increases by 10% and his Set stat by 20% for 2 rounds",false]],"id":5206,"ai":1703,"al":[[1703,-3.9]],"mid":210002,"mv":-0.1},{"n":"Shinsuke Kita (Fireworks Festival)","r":["Pos 5, geht nach Rallye 2 raus","Pos 5, out after rally 2"],"s":null,"a":"Hajime Iwaizumi (School Festival)","c":-6,"m":["",""],"mem":"Receive & Ball Contact Boost: SHINSUKE KITA (Fireworks Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-9.4,"At the end of SHINSUKE KITA (Fireworks Festival)'s first round on court, all Debuffs are cleared from your on-court players, and their Awareness drops by 100% while their Strength rises by 60%, until SHINSUKE KITA (Fireworks Festival) leaves the court; while he is on court, at each round end, both sides' players gain 1 stacks of the [Tranquil] Debuff, each reducing Awareness and Reflex by 10%, up to 5 stacks; [RALLY THE TROOPS]'s maximum cooldown is reduced by 8 net crossings",false],["S3","EMERGENCY RESCUE",-8.7,"While SHINSUKE KITA (Fireworks Festival) is on court and your players lose a Debuff, he gains 1 stack of [Defense] Buff, and each stack increases Receive and Save power by 2% of the corresponding stat, up to 100 stacks; while he is on court and your players touch the ball, each [Defense] Buff stack increases that player's Strength by 2.5%, up to 50%",false],["S1","FULL POTENTIAL",-1.8,"When SHINSUKE KITA (Fireworks Festival) touches the ball, for every 1% Defense Technique he has, his Receive stat increases by 5% and his Save stat by 5%, up to 180%; when SHINSUKE KITA (Fireworks Festival) enters play, both sides' players gain 5 stacks of [Tranquil] Debuff, and each stack reduces Awareness and Reflex by 10%, up to 5 stacks; SHINSUKE KITA (Fireworks Festival) cannot land a Critical",false]],"id":5304,"ai":5502,"al":[[5502,-6]],"mid":215304,"mv":-0.1},{"n":"Akira Kunimi (Sports Festival)","r":["Pos 6, ganzes Match","Pos 6, whole match"],"s":null,"a":"Daichi Sawamura","c":-1,"m":["",""],"mem":"ATK & Stamina Boost: AKIRA KUNIMI (Sports Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-1.1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":1101,"al":[[1101,-1]],"mid":255401,"mv":0},{"n":"Haruki Komi (School Festival)","r":["Libero (für OP)","Libero (for OP)"],"s":9.8,"a":"Yu Nishinoya (Jazz)","c":-15.7,"m":["",""],"mem":"Receive & Touch Power Boost: HARUKI KOMI (School Festival) (SP)","ma":true,"alts":[["Receive Boost: YU NISHINOYA (Jazz) (SP)",-0.1],["Receive Boost: HARUKI KOMI (SSR)",-0.2]],"rmin":4,"rmax":6,"sk":[["S4","DEFENSIVE SPECIALIST",-11.7,"HARUKI KOMI (School Festival) performs a Receive with 310% of his Receive stat; if the opponent performed a Power Spike, the power of this Receive increases by 120% of his Receive stat; if the opponent performed a Quick Spike, the power of this Receive increases by 60% of his Receive stat.",true],["R4","",-10.3,"When HARUKI KOMI (School Festival) touches the ball, the power of the next spiker increases by 200% of the corresponding stat, lasting for 1 round; when HARUKI KOMI (School Festival) touches the ball, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, the power of the touch increases by 200% of the corresponding stat.",false],["S1","SMOOTH OPERATOR",-5.1,"For every 1 player on your side with the skill tag, \"Team Morale,\" your team's Morale increases by 10 points, and HARUKI KOMI (School Festival)'s Receive and Save Stats increase by 7%, up to 42%, lasting for 1 round; when there are more than 3 players on your side with the skill tag \"Team Morale,\" HARUKI KOMI (School Festival)'s Receives are guaranteed to be Critical.",false],["S3","HYPED UP",-2.7,"While HARUKI KOMI (School Festival) is on the court and your side exits the [Team Morale Awakening] state, the cooldown of DEFENSIVE SPECIALIST is reset; HARUKI KOMI (School Festival)'s Receive stat increases by 30%, lasting until HARUKI KOMI (School Festival)'s next Receive; while HARUKI KOMI (School Festival) is on the court and your side is in the [Team Morale Awakening] state, DEFENSIVE SPECIALIST does not enter cooldown after being cast, and HARUKI KOMI (School Festival)'s Defense Technique increases by 15%; while HARUKI KOMI (School Festival) is on the court, at the end of the round, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, HARUKI KOMI (School Festival)'s Spirit increases by 30%, up to 180%.",false],["R2","",-2.4,"When your side is in the [Team Morale Awakening] state, HARUKI KOMI (School Festival)'s Receive stat increases by 2000 points. If your opponent is also in the [Team Morale Awakening] state, his Receive stat increases by another 1000 points; if HARUKI KOMI (School Festival) performs a PERFECT Save, the next spiker's Power Attack stat increases by 2000 points, lasting for 1 round.",false]],"id":5507,"ai":5903,"al":[[5903,-15.7]],"mid":245507,"mv":-4.6},{"n":"Koshi Sugawara (Winter Sports)","r":["kommt nach Rallye 2 auf Pos 2","comes in on pos 2 after rally 2"],"s":1.7,"a":"Koshi Sugawara (After-School)","c":-16.8,"m":["",""],"mem":"Set Boost: KEIJI AKAASHI (SSR)","ma":true,"alts":[["Set Boost: KENJIRO SHIRABU (SSR)",-0.4],["Set & Strength & Team Morale Boost: KOSHI SUGAWARA (Winter Sports) (SP)",-0.5]],"rmin":4,"rmax":6,"sk":[["S3","STRONG-WILLED",-12.8,"While KOSHI SUGAWARA (Winter Sports) is on the court, when a player on your side uses a ball-touching skill, 2 stack(s) of KOSHI SUGAWARA (Winter Sports)'s [Cooperation] Buff is consumed, and the player's Attack and Defense Technique increase by 4%, up to a maximum of 40%. At the end of each round, for every 1 stack(s) of the [Cooperation] Buff consumed by KOSHI SUGAWARA (Winter Sports) in that round, players on your side recover 1 Stamina and their Basic stats increase by 3% for 1 round(s).",false],["S1","COURT AWARENESS",-11.8,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, the Stamina of players on your side decreases by 20% of their current Stamina; for every 10 Stamina lost by your players, KOSHI SUGAWARA (Winter Sports) gains 1 stack(s) of the [Cooperation] Buff, each stack increasing Set and Serve attributes by 1.5%, up to a maximum of 20 stacks.",false],["R2","",-7.4,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round: If KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, his Set stat increases by 1500 points for 1 round, and he gains 4 stacks of the [Cooperation] Buff; if KOSHI SUGAWARA (Winter Sports)'s stamina is below 60, he additionally gains 2 stacks of the [Cooperation] Buff; if the total stamina of your players on the court is below 540, your players' Attack Technique and Defense Technique increase by 20% for 1 round; when KOSHI SUGAWARA (Winter Sports) uses [DISRUPTIVE SERVE], it is guaranteed to be Critical, and the effect of [DISRUPTIVE SERVE] which reduces the opposing receiver's Basic stats lasts for 1 round.",false],["R4","",-7.2,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, for every 1 points that your players' current Stamina is below their maximum Stamina, that player’s Basic stats increase by 0.5%, up to a maximum of 30%, for 1 round. When KOSHI SUGAWARA (Winter Sports) first enters the game, his Stamina decreases by 24 points, and his Serve and Set stats increase by 2000 points. At the end of each round, if KOSHI SUGAWARA (Winter Sports) is on the court, players on your side with less than 40 Stamina recover 10 Stamina.",false],["S4","CAREFUL SET",-4.9,"KOSHI SUGAWARA (Winter Sports) performs a Set with 320% of his Set stat. The Stamina of players on your side decreases by 10% of their current Stamina. For every 1 Stamina lost by the player who spikes the ball in this way, their Attack Technique increases by 2% for 2 net crossings. When KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, this Set and Spike are guaranteed to be Critical. If the player who spikes the ball has less than 40 Stamina, the power of this Spike increases by 150% of the corresponding stat.",true]],"id":5704,"ai":5102,"al":[[5102,-16.8]],"mid":231705,"mv":-2.1},{"n":"Lev Haiba (Term-End)","r":["kommt nach Rallye 3 auf Pos 3","comes in on pos 3 after rally 3"],"s":null,"a":"Satori Tendo (Winter Break)","c":-3.6,"m":["",""],"mem":"Quick ATK Boost: LEV HAIBA (Term-End) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-7.4,"When your players with [Scoring Ace] touch the ball, each PERFECT touch by your team this round increases its power by 20% of the corresponding stats, up to 300% maximum, lasting 2 net crossings; for every 1 point your team scores, players with [Scoring Ace] have their Strength and Spirit increased by 5%, up to a maximum of 50%",false],["R2","",-1.1,"Your players with [Scoring Ace] have their Basic Stats increased by 15%; when LEV HAIBA (Term-End) has [Scoring Ace], his Basic Stats are additionally increased by 15%; at the end of each round, players with [Scoring Ace] recover 5 Stamina",false],["S3","ACE RESERVE",-0.5,"At match start, LEV HAIBA (Term-End) gains [Scoring Ace]; when your players gain [Scoring Ace], that player's next 2 touches have their power increased by 60% of corresponding stats; LEV HAIBA (Term-End)'s stats increase by 50% of that of the player with [Scoring Ace] (up to 2000 points for Basic Stats, 100% for Awareness, Reflex, Strength, Spirit, and 20% for ATK and DEF Techniques)",false]],"id":5802,"ai":5601,"al":[[5601,-3.6]],"mid":225802,"mv":0},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 1 auf Pos 4","comes in on pos 4 after rally 1"],"s":2,"a":"Atsumu Miya (Winter Break)","c":-15.5,"m":["",""],"mem":"Set Boost: KEIJI AKAASHI (SSR)","ma":true,"alts":[["Set & Strength & Team Morale Boost: KOSHI SUGAWARA (Winter Sports) (SP)",-0.1],["Set Boost: KENJIRO SHIRABU (SSR)",-0.1]],"rmin":4,"rmax":6,"sk":[["S1","100% PERFORMANCE",-21.6,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["R4","",-17.3,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S3","VICTORIOUS CONTROL TOWER",-5,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false],["S4","SYNCHRONIZED PASS",-4.7,"TORU OIKAWA (School Festival) performs a Set with 320% of his Set stat; opponent's back row players' Receive stat decreases by 20% for 2 net crossings; when your side's spiking player is in the [Inspired] state, opponent's front row players' Block stat decreases by 20% for 2 net crossings; when used for the first time each game, your side gains 5 stacks of [Attack Tempo]",true],["R2","",-2.9,"TORU OIKAWA (School Festival)'s Strength increases by 20%; TORU OIKAWA (School Festival) always performs exceptionally when touching the ball; when your side's players perform exceptionally, [SYNCHRONIZED PASS]'s cooldown time decreases by 1 net crossings; for every 1 stacks of [Attack Tempo] your side has gained, your side's setters' Set stats and Serve stats increase by 2% when touching the ball, up to 20%, lasting 2 net crossings",false]],"id":5501,"ai":5602,"al":[[5602,-15.5]],"mid":231705,"mv":-1.9},{"n":"Sachiro Hirugami (Winter Sports)","r":["kommt nach Rallye 2 auf Pos 5","comes in on pos 5 after rally 2"],"s":null,"a":"Atsumu Miya (Winter Break)","c":-6.2,"m":["",""],"mem":"Receive/Quick Spike Boost: LEV HAIBA (SSR)","ma":true,"alts":[["Quick Attack Boost: MB (SSR)",-0.4],["Serve Boost: TADASHI YAMAGUCHI (SR)",-0.4],["Awareness/Block Boost: YUTARO KINDAICHI (SR)",-0.4],["Block Boost: ISSEI MATSUKAWA (SR)",-0.4],["Reflex Boost: SHOYO HINATA (YUKIGAOKA) (R)",-0.4],["Block Boost: YUTARO KINDAICHI (KITAGAWA DAIICHI) (R)",-0.4]],"rmin":4,"rmax":6,"sk":[["S3","UNWAVERING BLOCK",-12.9,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-3,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false]],"id":5702,"ai":5602,"al":[[5602,-6.2]],"mid":221311,"mv":-0.4},{"n":"Tadashi Yamaguchi (Halloween)","r":["nur Bank","bench only"],"s":null,"a":"So Inuoka","c":-3.6,"m":["",""],"mem":null,"ma":false,"alts":[],"rmin":2,"rmax":6,"sk":[["R2","",-3.7,"When TADASHI YAMAGUCHI (Halloween)'s Serve skill is not on cooldown (can be from the bench), your players' Attack Technique and Defense Technique increase by 10%; when more than 10 stacks of [Effort] are consumed, TADASHI YAMAGUCHI (Halloween)'s Strength increases by 200%.",false]],"id":6102,"ai":1307,"al":[[1307,-3.6]]}],"subv":[["Strength",210,-12.2],["AtkTech",42,-2.3],["PowerPct",18,-2.2],["Spirit",126,-2],["PowerFlat",18,-1.3],["DefTech",54,-0.4],["ReceivePct",18,-0.3],["SetPct",12,-0.1]],"subV":24},"b_g_r":{"score":392.7,"spec":"power 4","opp":"Receive","intro":[["Neu seit dem 24.12.2026: im Schnitt 17,6 % mehr Score als das Team davor (2.000 Matches auf denselben Zufallszahlen, Zufall ±0,8 %).","Die Starter bringen die Tags: 4× Power beim Anpfiff gibt gegen Receive das ganze Match +15 % Konter-Bonus, auch wenn sie später rausgehen. Stehen Kenma, Oikawa, Lev und Shirabu von Anfang an auf dem Feld, gibt es keinen Konter, und das Team macht 54 % weniger.","Nicht zu früh wechseln: Shirabu kommt nach Rallye 1, die anderen drei erst nach Rallye 3. Alle vier schon nach Rallye 1: −8 %.","Der vierte Wechsel zählt: Ohne Shirabu (Blazing Beach) sind es 18 % weniger. Hast du ihn nicht, kostet Koganegawa (Sports Festival) auf seinem Platz nur 2 bis 3 %.","Libero Yaku (Fireworks Festival) kommt für den Diagonalspieler (OP). Für den MB statt für den OP: −29 %. Mit Watari statt Yaku: −15 %.","Den ersten Punkt hier nicht abgeben: Mit dem Aufschlag-Trick wären es 28 % weniger."],["New since 24.12.2026: on average 17.6 % more score than the team before (2,000 matches on the same random numbers, chance ±0.8 %).","The starters bring the tags: 4× Power at kick-off gives +15 % counter bonus against Receive for the whole match, even after they went out. With Kenma, Oikawa, Lev and Shirabu on the court from the start there is no counter, and the team makes 54 % less.","Do not sub too early: Shirabu comes in after rally 1, the other three only after rally 3. All four after rally 1: −8 %.","The fourth sub counts: without Shirabu (Blazing Beach) it is 18 % less. If you do not have him, Koganegawa (Sports Festival) in his place costs only 2 to 3 %.","Libero Yaku (Fireworks Festival) comes in for the OP. For the MB instead of the OP: −29 %. With Watari instead of Yaku: −15 %.","Do not give away the first point here: with the serve trick it would be 28 % less."]],"rows":[{"n":"Korai Hoshiumi (Winter Sports)","r":["Pos 1, ganzes Match","Pos 1, whole match"],"s":87.2,"a":"Hitoshi Ginjima (Cleanup)","c":-55.7,"m":["",""],"mem":"ATK & DEF Boost: KORAI HOSHIUMI (Winter Sports) (SP)","ma":true,"alts":[],"rmin":6,"rmax":6,"sk":[["R4","",-50.3,"When KORAI HOSHIUMI (Winter Sports) uses [VERSATILE ATTACKS], he always performs Critical plays, and all ball contact skills within [VERSATILE ATTACKS] are treated as Ultimates;\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Strength and Spirit increase by 40%, stacking up to 200%, lasting 1 turn(s).",false],["S2","VERSATILE ATTACKS",-47.9,"KORAI HOSHIUMI (Winter Sports) can use multiple ball contact skills;\\nJump Serve: KORAI HOSHIUMI (Winter Sports) performs a Jump Serve with 180% Serve stat power, cooldown: 6 net crossings, KORAI HOSHIUMI (Winter Sports)'s Power ATK and Quick ATK stats increase by 1000 point(s), lasting 1 turn(s);\\nReceive: KORAI HOSHIUMI (Winter Sports) performs a Receive with 180% Receive stat power, cooldown: 6 net crossings;\\nBlock: KORAI HOSHIUMI (Winter Sports) performs a Block with 180% Block stat power, cooldown: 10 net crossings;\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block stats increase by 3000 point(s); when your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive stats increase by 3000 points.",false],["S4","SCORING MACHINE",-33.4,"KORAI HOSHIUMI (Winter Sports) performs a Power Spike with 335% Power ATK stat power;\\nWhen your Lineup Specialty is Block or Quick ATK, for every 500 Quick ATK stat point(s) KORAI HOSHIUMI (Winter Sports) has, Power ATK stats increase by 5%, stacking up to 60%, lasting 2 net crossing(s), [SCORING MACHINE] is also treated as a Quick Spike skill;\\nWhen your Lineup Specialty is Power ATK or Receive, [SCORING MACHINE]'s power increases by 50% of Power ATK stats, and it can increase by an additional 50% of Power ATK stats when performing Critical plays.",true],["R2","",-20.5,"When KORAI HOSHIUMI (Winter Sports) uses Skills, Spike power increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Spike power additionally increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen your Lineup Specialty counters the opponent, KORAI HOSHIUMI (Winter Sports)'s Power ATK stats increase by 20%, with matching specialty stats gaining an additional 20%.",false],["S3","ALL-ROUNDER",-12.3,"When your players use skills of the same type as your Lineup Specialty, KORAI HOSHIUMI (Winter Sports) gains 2 stack(s) of [Well-Rounded], each stack increases Basic Stats by 2.5%, stacking up to 10 time(s). When KORAI HOSHIUMI (Winter Sports) uses an Ultimate matching your Lineup Specialty, gain 1 stack(s) of [Well-Rounded];\\nWhen KORAI HOSHIUMI (Winter Sports) uses skills, Awareness and Reflex increase by 70%, and each stack of [Well-Rounded] increases Awareness and Reflex by 20%, lasting for 2 net crossing(s);\\nWhen KORAI HOSHIUMI (Winter Sports)'s Awareness exceeds 105%, Strength increases by 50%, lasting for 1 turn(s). When Reflex exceeds 100%, Spirit increases by 70%, lasting 1 turn(s);\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block power increases by 200% of Block stats;\\nWhen your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive power increases by 200% of Receive stats.",false],["S1","DOMINANT PLAYER",-4.8,"When KORAI HOSHIUMI (Winter Sports) is on the court, when your players with Block skills touch the ball, that player's Block, Power ATK, and Quick ATK stats increase by 6%, stacking up to 3 time(s), lasting 2 turn(s); when that player has a Block Ultimate, their Block, Power ATK, and Quick ATK stats additionally increase by 6%, stacking up to 3 time(s), lasting 2 turn(s).",false]],"id":5701,"ai":5504,"al":[[5504,-55.7]],"mid":215701,"mv":-24.7},{"n":"Sachiro Hirugami (Winter Sports)","r":["Pos 2, ganzes Match","Pos 2, whole match"],"s":6.9,"a":"Satori Tendo (Winter Break)","c":-36.8,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":true,"alts":[["Quick Attack & Block Boost: TETSURO KUROO (UR)",-0.4]],"rmin":5,"rmax":6,"sk":[["S1","STRESSFUL BLOCK",-26.9,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false],["S3","UNWAVERING BLOCK",-16.8,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-5.8,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S4","UNASSAILABLE WALL",-3,"SACHIRO HIRUGAMI (Winter Sports) performs a Block with 335% Block stat power; when the opponent performs a Critical Spike, SACHIRO HIRUGAMI (Winter Sports)'s Reflex increases by 100%.",true]],"id":5702,"ai":5601,"al":[[5601,-36.8]],"mid":221605,"mv":-1.9},{"n":"Kenji Futakuchi (After-School)","r":["Pos 3, geht nach Rallye 3 raus","Pos 3, out after rally 3"],"s":0.2,"a":"Takahiro Hanamaki (Blazing Beach)","c":-11.9,"m":["",""],"mem":"Power ATK Boost: KENJI FUTAKUCHI (After-School) (SP)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["S4","ULTRA SPIKE",-9.8,"KENJI FUTAKUCHI (After-School) performs a spike with power equal to 320% of his Power Attack stat; when [EVER-EVOLVING BLOCK]'s cooldown is longer than 2 net crossings, this spike's power increases by 70% of Power Attack stat; [EVER-EVOLVING BLOCK]'s cooldown is reset",true],["R2","",-6,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] comes off cooldown, your players' Basic Stats increase by 10%, up to 30%; in the same situation, KENJI FUTAKUCHI (After-School) gains 1 stacks of the [Conversion] effect, each increasing his Power Attack by 5%, up to 4 stacks",false],["S3","MORALE BOOST",-5.7,"When KENJI FUTAKUCHI (After-School) casts [ULTRA SPIKE], your players' Power Attack and Quick Attack stats increase by 5%, up to 20%, for 1 rounds; while [ULTRA SPIKE] is on cooldown, your players' spike power increases by 100% of the corresponding stat; at round start, KENJI FUTAKUCHI (After-School)'s Power Attack stat increases by 6% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds",false],["R4","",-2.1,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] comes off cooldown, your players' Strength increases by 10%, up to 20%; in the same situation, KENJI FUTAKUCHI (After-School)'s Power Spike power increases by 50% of his Power Attack stat, up to 2 stacks",false],["S1","OFFENSE-DEFENSE UNITY",-0.6,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] is on cooldown, your players' spike power increases by 100% of the corresponding stat when they spike; when [EVER-EVOLVING BLOCK] enters cooldown, KENJI FUTAKUCHI (After-School)'s Awareness and Reflex increase by 50% for 1 rounds; while he is on court and your players cast a Block Ultimate, his Strength increases by 10% for 2 net crossings",false]],"id":5104,"ai":5206,"al":[[5206,-11.9]],"mid":215104,"mv":-1.9},{"n":"Takanobu Aone (After-School)","r":["Pos 4, geht nach Rallye 3 raus","Pos 4, out after rally 3"],"s":1.8,"a":"Kotaro Bokuto","c":-16.2,"m":["",""],"mem":"Block Boost: TAKANOBU AONE (After-School) (SP)","ma":true,"alts":[["Block & Quick ATK Boost: SACHIRO HIRUGAMI (Winter Sports) (SP)",-0.1],["Quick Attack & Block Boost: TETSURO KUROO (UR)",-0.2],["Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)",-0.2],["Block Boost: SATORI TENDO (SSR)",-0.2]],"rmin":5,"rmax":6,"sk":[["S4","FORGED BLOCK",-14.2,"TAKANOBU AONE (After-School) performs a Block with power equal to 310% of his Block stat; when this is a multi-player block, his Reflex increases by 100% for 2 net crossings; when this block doesn't concede a point, your Team Morale increases by 15 points",true],["S1","DEFENSIVE ADVANTAGE",-9.2,"While TAKANOBU AONE (After-School) is on court, the Block stat of your players who have a block skill increases by 10%; at round start, TAKANOBU AONE (After-School)'s Block stat increases by 7% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds; when TAKANOBU AONE (After-School) casts a Block Ultimate, all your block skills not on cooldown enter cooldown, and for each skill that enters cooldown this way, his Block power increases by 50% of Block stat while the cooldown of all your block skills already on cooldown drops by 4 net crossings",false],["R4","",-8.1,"While TAKANOBU AONE (After-School) is on court and your players' block skills enter cooldown, the Attack Technique and Defense Technique of your players with a block skill increase by 5%, up to 20%; at round start, if you have more than 3 players with a block skill on court, every player on your court gains 10% Block for 1 rounds",false],["R2","",-5.8,"When TAKANOBU AONE (After-School) casts a Block Ultimate, increases the Power Attack and Quick Attack of your players with a block skill by 5%, up to 20%; their next spike's power increases by 50% of the matching stat for 2 net crossings; while TAKANOBU AONE (After-School) is on court, if a player with a block skill spikes while that block skill is on cooldown, that spike is always a Critical",false],["S3","SEAMLESS DEFENSE",-1.8,"While TAKANOBU AONE (After-School) is on court and your players' block skills finish cooldown, [FORGED BLOCK]'s cooldown is reset and TAKANOBU AONE (After-School) recovers 10 Stamina; when [FORGED BLOCK] is cast, the Spirit and Reflex of your players who have a block skill increase by 10%, up to 50%, and TAKANOBU AONE (After-School)'s Spirit by 10%, up to 5 stacks",false]],"id":5103,"ai":1704,"al":[[1704,-16.2]],"mid":225103,"mv":-8.6},{"n":"Akira Kunimi (Sports Festival)","r":["Pos 5, geht nach Rallye 3 raus","Pos 5, out after rally 3"],"s":null,"a":"Akira Kunimi","c":-20.9,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-18.9,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1.1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":1213,"al":[[1213,-20.9]],"mid":251101,"mv":-1.2},{"n":"Wakatoshi Ushijima","r":["Pos 6, geht nach Rallye 1 raus","Pos 6, out after rally 1"],"s":null,"a":"Kentaro Kyotani","c":0,"m":["",""],"mem":"Overall Offense Boost: WAKATOSHI USHIJIMA (School Festival) (SP)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":1601,"ai":1216,"al":[[1216,0]],"mid":255503,"mv":0},{"n":"Morisuke Yaku (Fireworks Festival)","r":["Libero (für OP)","Libero (for OP)"],"s":0.4,"a":"Yu Nishinoya (Jazz)","c":-14.5,"m":["",""],"mem":"DEF/ATK Stat Boost: MOTOYA KOMORI (UR)","ma":true,"alts":[["Receive Boost: YU NISHINOYA (Jazz) (SP)",-0.3],["Attack Boost: Li (SSR)",-0.4],["Defense Boost: MICHINARI AKAGI (SSR)",-0.4],["Receive & Spirit Boost: MORISUKE YAKU (Fireworks Festival) (SP)",-0.4],["Overall DEF Boost: YU NISHINOYA (After-School) (SP)",-0.4],["Receive Boost: HAYATO YAMAGATA (SSR)",-0.4]],"rmin":4,"rmax":6,"sk":[["S1","PREDICTIVE RECEIVE",-13,"MORISUKE YAKU (Fireworks Festival)'s Receive stat increases by 15%; while he is on court and your players' ball contact result is PERFECT, he gains 1 stacks of [Analysis] Buff, and each stack increases Receive and Save stats by 1%",false],["R4","",-12.2,"At match start, MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, each increasing his Receive and Save stats by 1%; while he is on court, once he has gained 10 stacks of [Analysis], your players' Defense Technique increases by 30%, and once he has gained 20 stacks, your players' Attack Technique increases by 30%",false],["S4","DEFENSIVE CORE",-9.1,"MORISUKE YAKU (Fireworks Festival) performs a Receive with power equal to 310% of his Receive stat; when his [Analysis] Buff exceeds 2 stacks, all [Analysis] Buffs are cleared, your on-court players recover 10 Stamina, and your other players' Receive stat increases by 2000 points until his next receive",true],["R2","",-1.4,"Every time MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, his next Receive is always a Critical; MORISUKE YAKU (Fireworks Festival) makes a Save with power equal to 390% of his Save stat that is always a Critical, his Spirit increases by 60% for 1 rounds, cooldown 6 net crossings",false],["S3","GAP-FILLING RECEIVE",-1.3,"While MORISUKE YAKU (Fireworks Festival) is on court and your other players cast a Receive skill, [DEFENSIVE CORE]'s cooldown is reset and your players' Receive power increases by 160% of Receive stat until his next receive; while he is on court and your Receive result is NORMAL, that Receive result is changed to PERFECT; while he is on court, your first Save each round is always PERFECT",false]],"id":5303,"ai":5903,"al":[[5903,-14.5]],"mid":242513,"mv":-0.5},{"n":"Kenma Kozume (Term-End)","r":["kommt nach Rallye 3 auf Pos 3","comes in on pos 3 after rally 3"],"s":1.7,"a":"Kanji Koganegawa (Sports Festival)","c":-9.4,"m":["",""],"mem":"Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)","ma":true,"alts":[["Set Boost: KENJIRO SHIRABU (SSR)",0]],"rmin":5,"rmax":6,"sk":[["S3","TEAM CORE",-7.1,"When KENMA KOZUME (Term-End) is on the court, when your players' ball contacts are PERFECT, if the next ball contact player has receive skills, that player's Basic Stats increase by 15%, the team gains 2 stack(s) of [Maintain]; when KENMA KOZUME (Term-End) is on the court, at the end of each round, consume all [Maintain] stacks; when KENMA KOZUME (Term-End) is on the court, when your receives are BAD, 1 time per 1 round, consume all [Maintain] stacks, this receive is changed to PERFECT; when KENMA KOZUME (Term-End) is on the court, and the round starts, for every 1 stack(s) of [Maintain] consumed last round, your players with receive skills have their Strength and Spirit increased by 1.5%, up to a maximum of 60%, lasting 1 round(s)",false],["R4","",-4.6,"When KENMA KOZUME (Term-End) is on the court, when your players' set is PERFECT, your players with Receive skills have their Power ATK/Quick ATK stats increased by 40% for 2 net crossing(s); when KENMA KOZUME (Term-End) receives, your back row players' receive power increases by 200% of their Receive stats, lasting until your next receive",false],["S1","FILL THE GAPS",-4.2,"When KENMA KOZUME (Term-End) is on the court, when your team makes a touch that is not BAD, and if the next player to touch the ball has receive skills, that player's Basic Stats increase by 10%, the team gains 1 stack(s) of [Maintain], each stack increasing your on-court players' Awareness and Reflex by 10%, up to a maximum of 60%; when the team gains [Maintain], KENMA KOZUME (Term-End)'s Set and Receive stats increase by 1%, up to a maximum of 25%",false],["R2","",-2.2,"When KENMA KOZUME (Term-End) is on the court, at the start of each round, if you are in the lead, the team gains 5 stack(s) of [Maintain]; if your team is behind, the team gains 3 stack(s) of [Maintain], and your players' Receive stats increase by 20%; for every 1 stack(s) of [Maintain] the team gains, your players' Spirit increases by 2%, up to 40%",false],["S4","EFFECTIVE TECHNIQUE",-1.6,"KENMA KOZUME (Term-End) performs one set with power equal to 320% of Set stats; when your players' receives are PERFECT, this set is guaranteed to be Critical and doesn't enter cooldown; when your players' receives are not PERFECT, this set's power increases by 200% of Set stats, the team gains 2 stack(s) of [Maintain]",true]],"id":5801,"ai":5402,"al":[[5402,-9.4]],"mid":235102,"mv":-1.4},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 3 auf Pos 4","comes in on pos 4 after rally 3"],"s":0.1,"a":"Kanji Koganegawa (Sports Festival)","c":-13.6,"m":["",""],"mem":"DEF Boost: KANJI KOGANEGAWA (Sports Festival) (SP)","ma":true,"alts":[["Set & Setter Dump Boost: TOBIO KAGEYAMA (UR)",0.2],["Set Boost: ATSUMU MIYA (UR)",0.2],["Set & Basic Stats Boost: KEIJI AKAASHI (Blazing Beach) (SP)",-0.5],["Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)",-0.5],["Set Boost: KENMA KOZUME (Term-End) (SP)",-0.5]],"rmin":4,"rmax":6,"sk":[["R4","",-14.2,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-10.8,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-6.5,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false]],"id":5501,"ai":5402,"al":[[5402,-13.6]],"mid":235402,"mv":-0.4},{"n":"Lev Haiba (Term-End)","r":["kommt nach Rallye 3 auf Pos 5","comes in on pos 5 after rally 3"],"s":null,"a":"Kanji Koganegawa (Sports Festival)","c":-9.9,"m":["",""],"mem":"Receive/Quick Spike Boost: LEV HAIBA (SSR)","ma":true,"alts":[["Quick Attack Boost: MB (SSR)",-0.3],["Serve Boost: TADASHI YAMAGUCHI (SR)",-0.3],["Awareness/Block Boost: YUTARO KINDAICHI (SR)",-0.3],["Block Boost: ISSEI MATSUKAWA (SR)",-0.3],["Reflex Boost: SHOYO HINATA (YUKIGAOKA) (R)",-0.3],["Block Boost: YUTARO KINDAICHI (KITAGAWA DAIICHI) (R)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-11.4,"When your players with [Scoring Ace] touch the ball, each PERFECT touch by your team this round increases its power by 20% of the corresponding stats, up to 300% maximum, lasting 2 net crossings; for every 1 point your team scores, players with [Scoring Ace] have their Strength and Spirit increased by 5%, up to a maximum of 50%",false],["R2","",-2.5,"Your players with [Scoring Ace] have their Basic Stats increased by 15%; when LEV HAIBA (Term-End) has [Scoring Ace], his Basic Stats are additionally increased by 15%; at the end of each round, players with [Scoring Ace] recover 5 Stamina",false],["S3","ACE RESERVE",-0.6,"At match start, LEV HAIBA (Term-End) gains [Scoring Ace]; when your players gain [Scoring Ace], that player's next 2 touches have their power increased by 60% of corresponding stats; LEV HAIBA (Term-End)'s stats increase by 50% of that of the player with [Scoring Ace] (up to 2000 points for Basic Stats, 100% for Awareness, Reflex, Strength, Spirit, and 20% for ATK and DEF Techniques)",false]],"id":5802,"ai":5402,"al":[[5402,-9.9]],"mid":221311,"mv":-0.3},{"n":"Kenjiro Shirabu (Blazing Beach)","r":["kommt nach Rallye 1 auf Pos 6","comes in on pos 6 after rally 1"],"s":1.7,"a":"Kanji Koganegawa (Sports Festival)","c":-1.9,"m":["",""],"mem":"Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)","ma":true,"alts":[],"rmin":5,"rmax":6,"sk":[["S4","FOCUSED SET",-12.5,"KENJIRO SHIRABU (Blazing Beach) performs a Set with power equal to 310% of his Set stat; while your side is in [Team Morale Awakening], your next Power Spike's power increases by 225% of the spiking player's Power Attack stat; while your side is not in [Team Morale Awakening], [FOCUSED SET]'s cooldown drops by 4 net crossings",true],["S3","HIGH-LEVEL COORDINATION",-6.2,"While your side is in [Team Morale Awakening] and KENJIRO SHIRABU (Blazing Beach) casts [FOCUSED SET], your players' Awareness increases by 110% and Strength by 225% for 2 net crossings, and your side exits [Team Morale Awakening] after the spike resolves; while he is on court and your side is not in [Team Morale Awakening], your players' Strength increases by 25%, after your side accumulates 600 Team Morale their Strength gains an additional 40%, and after accumulating 1200 Team Morale it gains an additional 55%",false],["R4","",-4.3,"When your side has gained a total of 600 Team Morale, KENJIRO SHIRABU (Blazing Beach)'s Strength increases by 100%; when [HIGH-LEVEL COORDINATION] makes your side exit [Team Morale Awakening], your players' Strength increases by 40% and Spirit by 40% until your side next enters [Team Morale Awakening]",false],["S1","ABSOLUTE TRUST",-4.2,"For every 8 Team Morale your side gains, KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 0.5%, up to 60%, and his Awareness by 10%, up to 200%; while he is on court and your players cast an Ultimate, that player's Power Attack stat increases by 3%, up to 15%",false],["R2","",-4,"When [FOCUSED SET] is cast, your players' Power Attack increases by 40% for 2 net crossing; when your side enters [Team Morale Awakening], [FOCUSED SET]'s cooldown is reset and KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 40% for 4 net crossings",false]],"id":5205,"ai":5402,"al":[[5402,-1.9]],"mid":235205,"mv":-8.5},{"n":"Koshi Sugawara (After-School)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-1.7,"m":["",""],"mem":"Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-1.9,"While KOSHI SUGAWARA (After-School) is on the court, your players' Basic Stats increase by 10%; when your side scores, your players' ATK Technique increases by 4% for 8 net crossings, up to 3 stacks; when your side loses a point, your players' DEF Technique increases by 4% for 8 net crossings, up to 3 stacks; if the ball crosses the net 5 times or fewer, your players' DEF Technique additionally increases by 4% for 8 net crossings, up to 3 stacks.",false]],"id":5102,"ai":1557,"al":[[1557,-1.7]],"mid":235102,"mv":0}],"re":[8,300,400],"ver":"4.63.322","date":"2026-12-24","v":23,"subv":[["Strength",246,-12.2],["AtkTech",78,-2.4],["PowerPct",24,-2.1],["Spirit",90,-1.7],["PowerFlat",24,-1.3],["BlockPct",12,-0.3],["DefTech",18,-0.3],["BlockFlat",12,-0.2]],"subV":23},"b_g_q":{"score":358.6,"spec":"receive 5","opp":"Quick","intro":[["Neu seit dem 24.12.2026: im Schnitt 15,4 % mehr Score als das Team davor (2.000 Matches auf denselben Zufallszahlen, Zufall ±0,8 %).","Die Starter bringen die Tags: 5× Receive beim Anpfiff gibt gegen Quick das ganze Match +15 % Konter-Bonus, auch wenn sie später rausgehen. Stehen Lev, Kenma, Oikawa und Shirabu von Anfang an auf dem Feld, gibt es keinen Konter, und das Team macht 49 % weniger.","Ersten Punkt abgeben (Aufschlag-Trick): Ohne ihn sind es 25 % weniger.","Die Wechsel genau so setzen: drei nach Rallye 1, Daichi erst nach Rallye 4. Alle vier nach Rallye 1: −7 %, alle vier nach Rallye 2: −10 %.","Der vierte Wechsel zählt: Ohne Shirabu (Blazing Beach) sind es 17 % weniger. Hast du ihn nicht, kostet Koganegawa (Sports Festival) auf seinem Platz nur 2 bis 3 %.","Libero Yaku (Fireworks Festival) kommt für den Diagonalspieler (OP). Für den MB statt für den OP: −27 %. Mit Nishinoya statt Yaku: −14 %."],["New since 24.12.2026: on average 15.4 % more score than the team before (2,000 matches on the same random numbers, chance ±0.8 %).","The starters bring the tags: 5× Receive at kick-off gives +15 % counter bonus against Quick for the whole match, even after they went out. With Lev, Kenma, Oikawa and Shirabu on the court from the start there is no counter, and the team makes 49 % less.","Give away the first point (serve trick): without it, it is 25 % less.","Set the subs exactly like this: three after rally 1, Daichi only after rally 4. All four after rally 1: −7 %, all four after rally 2: −10 %.","The fourth sub counts: without Shirabu (Blazing Beach) it is 17 % less. If you do not have him, Koganegawa (Sports Festival) in his place costs only 2 to 3 %.","Libero Yaku (Fireworks Festival) comes in for the OP. For the MB instead of the OP: −27 %. With Nishinoya instead of Yaku: −14 %."]],"rows":[{"n":"Taro Onagawa","r":["Pos 1, geht nach Rallye 1 raus","Pos 1, out after rally 1"],"s":null,"a":"Tetsuro Kuroo (Fireworks Festival)","c":-0.7,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":true,"alts":[],"rmin":0,"rmax":3,"sk":[],"id":1508,"ai":5302,"al":[[5302,-0.7]],"mid":251101,"mv":-1.3},{"n":"Korai Hoshiumi (Winter Sports)","r":["Pos 2, ganzes Match","Pos 2, whole match"],"s":86.8,"a":"Hitoshi Ginjima (Cleanup)","c":-53.8,"m":["",""],"mem":"ATK & DEF Boost: KORAI HOSHIUMI (Winter Sports) (SP)","ma":true,"alts":[],"rmin":6,"rmax":6,"sk":[["S2","VERSATILE ATTACKS",-48.2,"KORAI HOSHIUMI (Winter Sports) can use multiple ball contact skills;\\nJump Serve: KORAI HOSHIUMI (Winter Sports) performs a Jump Serve with 180% Serve stat power, cooldown: 6 net crossings, KORAI HOSHIUMI (Winter Sports)'s Power ATK and Quick ATK stats increase by 1000 point(s), lasting 1 turn(s);\\nReceive: KORAI HOSHIUMI (Winter Sports) performs a Receive with 180% Receive stat power, cooldown: 6 net crossings;\\nBlock: KORAI HOSHIUMI (Winter Sports) performs a Block with 180% Block stat power, cooldown: 10 net crossings;\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block stats increase by 3000 point(s); when your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive stats increase by 3000 points.",false],["R4","",-43.8,"When KORAI HOSHIUMI (Winter Sports) uses [VERSATILE ATTACKS], he always performs Critical plays, and all ball contact skills within [VERSATILE ATTACKS] are treated as Ultimates;\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Strength and Spirit increase by 40%, stacking up to 200%, lasting 1 turn(s).",false],["S4","SCORING MACHINE",-34.2,"KORAI HOSHIUMI (Winter Sports) performs a Power Spike with 335% Power ATK stat power;\\nWhen your Lineup Specialty is Block or Quick ATK, for every 500 Quick ATK stat point(s) KORAI HOSHIUMI (Winter Sports) has, Power ATK stats increase by 5%, stacking up to 60%, lasting 2 net crossing(s), [SCORING MACHINE] is also treated as a Quick Spike skill;\\nWhen your Lineup Specialty is Power ATK or Receive, [SCORING MACHINE]'s power increases by 50% of Power ATK stats, and it can increase by an additional 50% of Power ATK stats when performing Critical plays.",true],["R2","",-21.1,"When KORAI HOSHIUMI (Winter Sports) uses Skills, Spike power increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Spike power additionally increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen your Lineup Specialty counters the opponent, KORAI HOSHIUMI (Winter Sports)'s Power ATK stats increase by 20%, with matching specialty stats gaining an additional 20%.",false],["S3","ALL-ROUNDER",-13.3,"When your players use skills of the same type as your Lineup Specialty, KORAI HOSHIUMI (Winter Sports) gains 2 stack(s) of [Well-Rounded], each stack increases Basic Stats by 2.5%, stacking up to 10 time(s). When KORAI HOSHIUMI (Winter Sports) uses an Ultimate matching your Lineup Specialty, gain 1 stack(s) of [Well-Rounded];\\nWhen KORAI HOSHIUMI (Winter Sports) uses skills, Awareness and Reflex increase by 70%, and each stack of [Well-Rounded] increases Awareness and Reflex by 20%, lasting for 2 net crossing(s);\\nWhen KORAI HOSHIUMI (Winter Sports)'s Awareness exceeds 105%, Strength increases by 50%, lasting for 1 turn(s). When Reflex exceeds 100%, Spirit increases by 70%, lasting 1 turn(s);\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block power increases by 200% of Block stats;\\nWhen your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive power increases by 200% of Receive stats.",false],["S1","DOMINANT PLAYER",-5.2,"When KORAI HOSHIUMI (Winter Sports) is on the court, when your players with Block skills touch the ball, that player's Block, Power ATK, and Quick ATK stats increase by 6%, stacking up to 3 time(s), lasting 2 turn(s); when that player has a Block Ultimate, their Block, Power ATK, and Quick ATK stats additionally increase by 6%, stacking up to 3 time(s), lasting 2 turn(s).",false]],"id":5701,"ai":5504,"al":[[5504,-53.8]],"mid":215701,"mv":-16.6},{"n":"Takanobu Aone (After-School)","r":["Pos 3, geht nach Rallye 1 raus","Pos 3, out after rally 1"],"s":0.3,"a":"Hajime Iwaizumi (School Festival)","c":-8.3,"m":["",""],"mem":"Quick ATK & Block Boost: KEI TSUKISHIMA (Fireworks Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["S4","FORGED BLOCK",-12.9,"TAKANOBU AONE (After-School) performs a Block with power equal to 310% of his Block stat; when this is a multi-player block, his Reflex increases by 100% for 2 net crossings; when this block doesn't concede a point, your Team Morale increases by 15 points",true],["R4","",-8,"While TAKANOBU AONE (After-School) is on court and your players' block skills enter cooldown, the Attack Technique and Defense Technique of your players with a block skill increase by 5%, up to 20%; at round start, if you have more than 3 players with a block skill on court, every player on your court gains 10% Block for 1 rounds",false],["R2","",-4.9,"When TAKANOBU AONE (After-School) casts a Block Ultimate, increases the Power Attack and Quick Attack of your players with a block skill by 5%, up to 20%; their next spike's power increases by 50% of the matching stat for 2 net crossings; while TAKANOBU AONE (After-School) is on court, if a player with a block skill spikes while that block skill is on cooldown, that spike is always a Critical",false],["S1","DEFENSIVE ADVANTAGE",-0.4,"While TAKANOBU AONE (After-School) is on court, the Block stat of your players who have a block skill increases by 10%; at round start, TAKANOBU AONE (After-School)'s Block stat increases by 7% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds; when TAKANOBU AONE (After-School) casts a Block Ultimate, all your block skills not on cooldown enter cooldown, and for each skill that enters cooldown this way, his Block power increases by 50% of Block stat while the cooldown of all your block skills already on cooldown drops by 4 net crossings",false],["S3","SEAMLESS DEFENSE",-0.3,"While TAKANOBU AONE (After-School) is on court and your players' block skills finish cooldown, [FORGED BLOCK]'s cooldown is reset and TAKANOBU AONE (After-School) recovers 10 Stamina; when [FORGED BLOCK] is cast, the Spirit and Reflex of your players who have a block skill increase by 10%, up to 50%, and TAKANOBU AONE (After-School)'s Spirit by 10%, up to 5 stacks",false]],"id":5103,"ai":5502,"al":[[5502,-8.3]],"mid":225301,"mv":-0.2},{"n":"Sachiro Hirugami (Winter Sports)","r":["Pos 4, ganzes Match","Pos 4, whole match"],"s":7.9,"a":"Tetsuro Kuroo (Fireworks Festival)","c":-37,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":true,"alts":[["Block Boost: TAKANOBU AONE (After-School) (SP)",-0.3],["Quick Attack & Block Boost: TETSURO KUROO (UR)",-0.4]],"rmin":5,"rmax":6,"sk":[["S1","STRESSFUL BLOCK",-28.9,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false],["S3","UNWAVERING BLOCK",-17,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-5.9,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S4","UNASSAILABLE WALL",-3.8,"SACHIRO HIRUGAMI (Winter Sports) performs a Block with 335% Block stat power; when the opponent performs a Critical Spike, SACHIRO HIRUGAMI (Winter Sports)'s Reflex increases by 100%.",true],["R2","",-0.4,"When the opponent player performs a Critical spike, [UNASSAILABLE WALL] cooldown is reduced by 2 net crossing(s), SACHIRO HIRUGAMI (Winter Sports)' Spirit increases by 40%, lasting 2 net crossing(s);\\nSACHIRO HIRUGAMI (Winter Sports) performs a Jump Float Serve with 200% Serve Stats power, the opponent loses 40 Team Morale points and cannot gain Morale for 1 turn(s).",false]],"id":5702,"ai":5302,"al":[[5302,-37]],"mid":221605,"mv":-2},{"n":"Takahiro Hanamaki (Blazing Beach)","r":["Pos 5, geht nach Rallye 1 raus","Pos 5, out after rally 1"],"s":0.1,"a":"Hajime Iwaizumi (School Festival)","c":-0.8,"m":["",""],"mem":"Receive Boost: TAKAHIRO HANAMAKI (Blazing Beach) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-2.6,"After TAKAHIRO HANAMAKI (Blazing Beach) enters the court, at the end of your first round [ADAPTIVE DEFENSE]'s cooldown is reset and your side gains 150 Team Morale; when he casts an Ultimate, your players' Attack Technique increases by 20% for 2 net crossings",false],["S4","ADAPTIVE DEFENSE",-1,"TAKAHIRO HANAMAKI (Blazing Beach) performs a Receive with power equal to 300% of his Receive stat; if your side has not yet entered [Team Morale Awakening] this match, your Team Morale increases by 20 points; if your side has already entered [Team Morale Awakening] this match, this Receive's power increases by 40% of Receive stat and your Team Morale increases by 10 points",true],["S2","STEADY SET",-0.5,"TAKAHIRO HANAMAKI (Blazing Beach) performs a Set with power equal to 180% of his Set stat; while your side is not in [Team Morale Awakening], your Team Morale increases by 20 points; while your side is in [Team Morale Awakening], your players' Power Attack and Quick Attack stats increase by 10% for 2 net crossings",false]],"id":5206,"ai":5502,"al":[[5502,-0.8]],"mid":215206,"mv":-0.2},{"n":"Daichi Sawamura","r":["Pos 6, geht nach Rallye 4 raus","Pos 6, out after rally 4"],"s":null,"a":"Daichi Sawamura (Practice)","c":-2.2,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":1101,"ai":1131,"al":[[1131,-2.2]],"mid":251101,"mv":0},{"n":"Morisuke Yaku (Fireworks Festival)","r":["Libero (für OP)","Libero (for OP)"],"s":0.6,"a":"Motoya Komori","c":-12.8,"m":["",""],"mem":"Receive Boost: HARUKI KOMI (SSR)","ma":true,"alts":[["DEF/ATK Stat Boost: MOTOYA KOMORI (UR)",-0.2],["Attack Boost: Li (SSR)",-0.4],["Defense Boost: MICHINARI AKAGI (SSR)",-0.4],["Receive & Spirit Boost: MORISUKE YAKU (Fireworks Festival) (SP)",-0.4],["Overall DEF Boost: YU NISHINOYA (After-School) (SP)",-0.5],["Receive Boost: HAYATO YAMAGATA (SSR)",-0.5]],"rmin":4,"rmax":6,"sk":[["S1","PREDICTIVE RECEIVE",-13.6,"MORISUKE YAKU (Fireworks Festival)'s Receive stat increases by 15%; while he is on court and your players' ball contact result is PERFECT, he gains 1 stacks of [Analysis] Buff, and each stack increases Receive and Save stats by 1%",false],["R4","",-11.3,"At match start, MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, each increasing his Receive and Save stats by 1%; while he is on court, once he has gained 10 stacks of [Analysis], your players' Defense Technique increases by 30%, and once he has gained 20 stacks, your players' Attack Technique increases by 30%",false],["S3","GAP-FILLING RECEIVE",-1.2,"While MORISUKE YAKU (Fireworks Festival) is on court and your other players cast a Receive skill, [DEFENSIVE CORE]'s cooldown is reset and your players' Receive power increases by 160% of Receive stat until his next receive; while he is on court and your Receive result is NORMAL, that Receive result is changed to PERFECT; while he is on court, your first Save each round is always PERFECT",false],["S2","A-SET",-1.1,"MORISUKE YAKU (Fireworks Festival) performs a Set with power equal to 190% of his Set stat; when your side's Receive result is PERFECT, this Set is always a Critical; at round start, if [A-SET] is not on cooldown, your players' Spirit increases by 30% for 1 rounds",false],["S4","DEFENSIVE CORE",-0.4,"MORISUKE YAKU (Fireworks Festival) performs a Receive with power equal to 310% of his Receive stat; when his [Analysis] Buff exceeds 2 stacks, all [Analysis] Buffs are cleared, your on-court players recover 10 Stamina, and your other players' Receive stat increases by 2000 points until his next receive",true]],"id":5303,"ai":2513,"al":[[2513,-12.8]],"mid":241711,"mv":-1.2},{"n":"Lev Haiba (Term-End)","r":["kommt nach Rallye 1 auf Pos 1","comes in on pos 1 after rally 1"],"s":0.1,"a":"Kanji Koganegawa (Sports Festival)","c":-12.5,"m":["",""],"mem":"Receive/Quick Spike Boost: LEV HAIBA (SSR)","ma":true,"alts":[["Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)",-0.3],["Defense Boost: TAKANOBU AONE (SSR)",-0.3],["DEF Technique & Block Boost: TAKANOBU AONE (Blazing Beach) (SP)",-0.3],["Strength Boost: SHOYO HINATA (Sakura) (SP)",-0.3],["Quick ATK Boost: LEV HAIBA (Term-End) (SP)",-0.3],["Quick Attack Boost: SHOYO HINATA (Jazz) (SP)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-12.8,"When your players with [Scoring Ace] touch the ball, each PERFECT touch by your team this round increases its power by 20% of the corresponding stats, up to 300% maximum, lasting 2 net crossings; for every 1 point your team scores, players with [Scoring Ace] have their Strength and Spirit increased by 5%, up to a maximum of 50%",false],["R2","",-2.5,"Your players with [Scoring Ace] have their Basic Stats increased by 15%; when LEV HAIBA (Term-End) has [Scoring Ace], his Basic Stats are additionally increased by 15%; at the end of each round, players with [Scoring Ace] recover 5 Stamina",false],["S3","ACE RESERVE",-0.7,"At match start, LEV HAIBA (Term-End) gains [Scoring Ace]; when your players gain [Scoring Ace], that player's next 2 touches have their power increased by 60% of corresponding stats; LEV HAIBA (Term-End)'s stats increase by 50% of that of the player with [Scoring Ace] (up to 2000 points for Basic Stats, 100% for Awareness, Reflex, Strength, Spirit, and 20% for ATK and DEF Techniques)",false]],"id":5802,"ai":5402,"al":[[5402,-12.5]],"mid":221311,"mv":-0.4},{"n":"Kenma Kozume (Term-End)","r":["kommt nach Rallye 1 auf Pos 3","comes in on pos 3 after rally 1"],"s":2.6,"a":"Kanji Koganegawa (Sports Festival)","c":-12.4,"m":["",""],"mem":"Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)","ma":true,"alts":[],"rmin":5,"rmax":6,"sk":[["S3","TEAM CORE",-8.8,"When KENMA KOZUME (Term-End) is on the court, when your players' ball contacts are PERFECT, if the next ball contact player has receive skills, that player's Basic Stats increase by 15%, the team gains 2 stack(s) of [Maintain]; when KENMA KOZUME (Term-End) is on the court, at the end of each round, consume all [Maintain] stacks; when KENMA KOZUME (Term-End) is on the court, when your receives are BAD, 1 time per 1 round, consume all [Maintain] stacks, this receive is changed to PERFECT; when KENMA KOZUME (Term-End) is on the court, and the round starts, for every 1 stack(s) of [Maintain] consumed last round, your players with receive skills have their Strength and Spirit increased by 1.5%, up to a maximum of 60%, lasting 1 round(s)",false],["S1","FILL THE GAPS",-5.8,"When KENMA KOZUME (Term-End) is on the court, when your team makes a touch that is not BAD, and if the next player to touch the ball has receive skills, that player's Basic Stats increase by 10%, the team gains 1 stack(s) of [Maintain], each stack increasing your on-court players' Awareness and Reflex by 10%, up to a maximum of 60%; when the team gains [Maintain], KENMA KOZUME (Term-End)'s Set and Receive stats increase by 1%, up to a maximum of 25%",false],["R4","",-5.5,"When KENMA KOZUME (Term-End) is on the court, when your players' set is PERFECT, your players with Receive skills have their Power ATK/Quick ATK stats increased by 40% for 2 net crossing(s); when KENMA KOZUME (Term-End) receives, your back row players' receive power increases by 200% of their Receive stats, lasting until your next receive",false],["S4","EFFECTIVE TECHNIQUE",-3.4,"KENMA KOZUME (Term-End) performs one set with power equal to 320% of Set stats; when your players' receives are PERFECT, this set is guaranteed to be Critical and doesn't enter cooldown; when your players' receives are not PERFECT, this set's power increases by 200% of Set stats, the team gains 2 stack(s) of [Maintain]",true],["R2","",-2.6,"When KENMA KOZUME (Term-End) is on the court, at the start of each round, if you are in the lead, the team gains 5 stack(s) of [Maintain]; if your team is behind, the team gains 3 stack(s) of [Maintain], and your players' Receive stats increase by 20%; for every 1 stack(s) of [Maintain] the team gains, your players' Spirit increases by 2%, up to 40%",false]],"id":5801,"ai":5402,"al":[[5402,-12.4]],"mid":235102,"mv":-1.4},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 1 auf Pos 5","comes in on pos 5 after rally 1"],"s":0.1,"a":"Kanji Koganegawa (Sports Festival)","c":-15.9,"m":["",""],"mem":"Set Boost: KENJIRO SHIRABU (SSR)","ma":true,"alts":[["Set Boost: KENMA KOZUME (SSR)",0],["Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)",0],["Set Boost: ATSUMU MIYA (UR)",-0.1],["Set & Setter Dump Boost: TOBIO KAGEYAMA (UR)",-0.1],["DEF Boost: KANJI KOGANEGAWA (Sports Festival) (SP)",-0.2],["Set Boost: S (SSR)",-0.5]],"rmin":5,"rmax":6,"sk":[["R4","",-16.3,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-13.4,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-7.9,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false],["S4","SYNCHRONIZED PASS",-1,"TORU OIKAWA (School Festival) performs a Set with 320% of his Set stat; opponent's back row players' Receive stat decreases by 20% for 2 net crossings; when your side's spiking player is in the [Inspired] state, opponent's front row players' Block stat decreases by 20% for 2 net crossings; when used for the first time each game, your side gains 5 stacks of [Attack Tempo]",true],["R2","",-0.9,"TORU OIKAWA (School Festival)'s Strength increases by 20%; TORU OIKAWA (School Festival) always performs exceptionally when touching the ball; when your side's players perform exceptionally, [SYNCHRONIZED PASS]'s cooldown time decreases by 1 net crossings; for every 1 stacks of [Attack Tempo] your side has gained, your side's setters' Set stats and Serve stats increase by 2% when touching the ball, up to 20%, lasting 2 net crossings",false]],"id":5501,"ai":5402,"al":[[5402,-15.9]],"mid":231610,"mv":-0.6},{"n":"Kenjiro Shirabu (Blazing Beach)","r":["kommt nach Rallye 4 auf Pos 6","comes in on pos 6 after rally 4"],"s":1.5,"a":"Kanji Koganegawa (Sports Festival)","c":-2.5,"m":["",""],"mem":"Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)","ma":true,"alts":[],"rmin":5,"rmax":6,"sk":[["S4","FOCUSED SET",-8.8,"KENJIRO SHIRABU (Blazing Beach) performs a Set with power equal to 310% of his Set stat; while your side is in [Team Morale Awakening], your next Power Spike's power increases by 225% of the spiking player's Power Attack stat; while your side is not in [Team Morale Awakening], [FOCUSED SET]'s cooldown drops by 4 net crossings",true],["S3","HIGH-LEVEL COORDINATION",-5.3,"While your side is in [Team Morale Awakening] and KENJIRO SHIRABU (Blazing Beach) casts [FOCUSED SET], your players' Awareness increases by 110% and Strength by 225% for 2 net crossings, and your side exits [Team Morale Awakening] after the spike resolves; while he is on court and your side is not in [Team Morale Awakening], your players' Strength increases by 25%, after your side accumulates 600 Team Morale their Strength gains an additional 40%, and after accumulating 1200 Team Morale it gains an additional 55%",false],["S1","ABSOLUTE TRUST",-3.5,"For every 8 Team Morale your side gains, KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 0.5%, up to 60%, and his Awareness by 10%, up to 200%; while he is on court and your players cast an Ultimate, that player's Power Attack stat increases by 3%, up to 15%",false],["R4","",-3.5,"When your side has gained a total of 600 Team Morale, KENJIRO SHIRABU (Blazing Beach)'s Strength increases by 100%; when [HIGH-LEVEL COORDINATION] makes your side exit [Team Morale Awakening], your players' Strength increases by 40% and Spirit by 40% until your side next enters [Team Morale Awakening]",false],["R2","",-3,"When [FOCUSED SET] is cast, your players' Power Attack increases by 40% for 2 net crossing; when your side enters [Team Morale Awakening], [FOCUSED SET]'s cooldown is reset and KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 40% for 4 net crossings",false]],"id":5205,"ai":5402,"al":[[5402,-2.5]],"mid":235205,"mv":-5.7},{"n":"Akira Kunimi (Sports Festival)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-8.8,"m":["",""],"mem":"ATK & Stamina Boost: AKIRA KUNIMI (Sports Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-7.9,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1.1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":1557,"al":[[1557,-8.8]],"mid":255401,"mv":0},{"n":"Koshi Sugawara (After-School)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-1.7,"m":["",""],"mem":"Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-1.9,"While KOSHI SUGAWARA (After-School) is on the court, your players' Basic Stats increase by 10%; when your side scores, your players' ATK Technique increases by 4% for 8 net crossings, up to 3 stacks; when your side loses a point, your players' DEF Technique increases by 4% for 8 net crossings, up to 3 stacks; if the ball crosses the net 5 times or fewer, your players' DEF Technique additionally increases by 4% for 8 net crossings, up to 3 stacks.",false]],"id":5102,"ai":1557,"al":[[1557,-1.7]],"mid":235102,"mv":0}],"re":[8,300,400],"ver":"4.63.322","date":"2026-12-24","v":23,"subv":[["Strength",210,-13],["AtkTech",42,-2.4],["PowerPct",12,-2.1],["Spirit",180,-1.8],["PowerFlat",12,-1.3],["DefTech",36,-0.3],["Reflex",18,-0.3],["BlockFlat",18,-0.2]],"subV":23},"b_g_b":{"score":367.2,"spec":"quick 4","opp":"Block","intro":[["Neu seit dem 24.12.2026: im Schnitt 13,4 % mehr Score als das Team davor (2.000 Matches auf denselben Zufallszahlen, Zufall ±0,8 %).","Die Starter bringen die Tags: 4× Quick beim Anpfiff gibt gegen Block das ganze Match +15 % Konter-Bonus, auch wenn sie später rausgehen. Stehen Kenma, Lev, Oikawa und Shirabu von Anfang an auf dem Feld, gibt es keinen Konter, und das Team macht 51 % weniger.","Ersten Punkt abgeben (Aufschlag-Trick): Ohne ihn sind es 22 % weniger, also rund 288 Mio. Wer den Trick nicht nutzt, nimmt hier besser das Team von vor dem 24.12. (rund 326 Mio. ohne Trick): 1 Korai (Winter Sports), 2 Hirugami (Winter Sports), 3 Osamu (Winter Break) → Lev (Term-End) nach Rallye 1, 4 Aone (After-School) → Oikawa (School Festival) nach Rallye 2, 5 Atsumu (Winter Break) → Kenma (Term-End) nach Rallye 1, 6 Tendo (Winter Break) → Koganegawa (Sports Festival) nach Rallye 3, Libero Nishinoya für den WS.","Nicht zu früh wechseln: Tendo, Aone und Futakuchi gehen nach Rallye 2, Tsukishima nach Rallye 4. Alle vier schon nach Rallye 1: −9 %.","Der vierte Wechsel zählt: Ohne Shirabu (Blazing Beach) sind es 16 % weniger. Hast du ihn nicht, kostet Atsumu (Winter Break) auf seinem Platz rund 3 %, Koganegawa (Sports Festival) 4 %.","Libero Yaku (Fireworks Festival) kommt für den MB. Für den OP statt für den MB: −12 %. Mit Nishinoya statt Yaku: −14 %."],["New since 24.12.2026: on average 13.4 % more score than the team before (2,000 matches on the same random numbers, chance ±0.8 %).","The starters bring the tags: 4× Quick at kick-off gives +15 % counter bonus against Block for the whole match, even after they went out. With Kenma, Lev, Oikawa and Shirabu on the court from the start there is no counter, and the team makes 51 % less.","Give away the first point (serve trick): without it, it is 22 % less, about 288 M. If you do not use the trick, take the team from before 24.12. here (about 326 M without the trick): 1 Korai (Winter Sports), 2 Hirugami (Winter Sports), 3 Osamu (Winter Break) → Lev (Term-End) after rally 1, 4 Aone (After-School) → Oikawa (School Festival) after rally 2, 5 Atsumu (Winter Break) → Kenma (Term-End) after rally 1, 6 Tendo (Winter Break) → Koganegawa (Sports Festival) after rally 3, libero Nishinoya for the WS.","Do not sub too early: Tendo, Aone and Futakuchi go out after rally 2, Tsukishima after rally 4. All four after rally 1: −9 %.","The fourth sub counts: without Shirabu (Blazing Beach) it is 16 % less. If you do not have him, Atsumu (Winter Break) in his place costs about 3 %, Koganegawa (Sports Festival) 4 %.","Libero Yaku (Fireworks Festival) comes in for the MB. For the OP instead of the MB: −12 %. With Nishinoya instead of Yaku: −14 %."]],"rows":[{"n":"Satori Tendo (Winter Break)","r":["Pos 1, geht nach Rallye 2 raus","Pos 1, out after rally 2"],"s":0.1,"a":"Shoyo Hinata (Sakura)","c":-2,"m":["",""],"mem":"Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)","ma":false,"alts":[],"rmin":5,"rmax":6,"sk":[["R4","",-1,"When SATORI TENDO (Winter Break) is on the court, when your players cast Ultimates, your on-court players' base stats increase by 1%, up to 20 stacks, lasting 1 sets;\\nWhen SATORI TENDO (Winter Break) leaves the court for the first time, the substituting player's DEF Technique increases by 15% for 1 turns, and the next 1 receives are guaranteed to not lose points and to be Critical",false],["S3","UNORTHODOX STYLE",-0.6,"At the start of the match, SATORI TENDO (Winter Break)'s Awareness increases by 50%; when SATORI TENDO (Winter Break) makes a Critical play, Awareness decreases by 10%, Block stat increases by 5%, up to 6 stacks;\\nWhen SATORI TENDO (Winter Break) makes a Critical play, power increases by 65% of corresponding stat; when not making a Critical play, power decreases by 85% of corresponding stat;\\nWhen your players cast Ultimates, the casting player gains 1 stack(s) of [Multiplicative Effect]; when [Multiplicative Effect] stacks equal 2, remove all [Multiplicative Effect] stacks, that player's ATK Technique and DEF Technique increase by 15%, lasting 2 turns, your Team Morale increases by 10 points",false],["R2","",-0.3,"SATORI TENDO (Winter Break)'s Awareness increases by 25%; SATORI TENDO (Winter Break)'s Spirit increases by 60% of Strength, up to 60%",false]],"id":5601,"ai":5001,"al":[[5001,-2]],"mid":225302,"mv":-0.3},{"n":"Korai Hoshiumi (Winter Sports)","r":["Pos 2, ganzes Match","Pos 2, whole match"],"s":86.5,"a":"Hitoshi Ginjima (Cleanup)","c":-64.5,"m":["",""],"mem":"ATK & DEF Boost: KORAI HOSHIUMI (Winter Sports) (SP)","ma":true,"alts":[],"rmin":6,"rmax":6,"sk":[["R4","",-50.1,"When KORAI HOSHIUMI (Winter Sports) uses [VERSATILE ATTACKS], he always performs Critical plays, and all ball contact skills within [VERSATILE ATTACKS] are treated as Ultimates;\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Strength and Spirit increase by 40%, stacking up to 200%, lasting 1 turn(s).",false],["S2","VERSATILE ATTACKS",-45.8,"KORAI HOSHIUMI (Winter Sports) can use multiple ball contact skills;\\nJump Serve: KORAI HOSHIUMI (Winter Sports) performs a Jump Serve with 180% Serve stat power, cooldown: 6 net crossings, KORAI HOSHIUMI (Winter Sports)'s Power ATK and Quick ATK stats increase by 1000 point(s), lasting 1 turn(s);\\nReceive: KORAI HOSHIUMI (Winter Sports) performs a Receive with 180% Receive stat power, cooldown: 6 net crossings;\\nBlock: KORAI HOSHIUMI (Winter Sports) performs a Block with 180% Block stat power, cooldown: 10 net crossings;\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block stats increase by 3000 point(s); when your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive stats increase by 3000 points.",false],["S4","SCORING MACHINE",-35.8,"KORAI HOSHIUMI (Winter Sports) performs a Power Spike with 335% Power ATK stat power;\\nWhen your Lineup Specialty is Block or Quick ATK, for every 500 Quick ATK stat point(s) KORAI HOSHIUMI (Winter Sports) has, Power ATK stats increase by 5%, stacking up to 60%, lasting 2 net crossing(s), [SCORING MACHINE] is also treated as a Quick Spike skill;\\nWhen your Lineup Specialty is Power ATK or Receive, [SCORING MACHINE]'s power increases by 50% of Power ATK stats, and it can increase by an additional 50% of Power ATK stats when performing Critical plays.",true],["R2","",-22.5,"When KORAI HOSHIUMI (Winter Sports) uses Skills, Spike power increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Spike power additionally increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen your Lineup Specialty counters the opponent, KORAI HOSHIUMI (Winter Sports)'s Power ATK stats increase by 20%, with matching specialty stats gaining an additional 20%.",false],["S3","ALL-ROUNDER",-10,"When your players use skills of the same type as your Lineup Specialty, KORAI HOSHIUMI (Winter Sports) gains 2 stack(s) of [Well-Rounded], each stack increases Basic Stats by 2.5%, stacking up to 10 time(s). When KORAI HOSHIUMI (Winter Sports) uses an Ultimate matching your Lineup Specialty, gain 1 stack(s) of [Well-Rounded];\\nWhen KORAI HOSHIUMI (Winter Sports) uses skills, Awareness and Reflex increase by 70%, and each stack of [Well-Rounded] increases Awareness and Reflex by 20%, lasting for 2 net crossing(s);\\nWhen KORAI HOSHIUMI (Winter Sports)'s Awareness exceeds 105%, Strength increases by 50%, lasting for 1 turn(s). When Reflex exceeds 100%, Spirit increases by 70%, lasting 1 turn(s);\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block power increases by 200% of Block stats;\\nWhen your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive power increases by 200% of Receive stats.",false],["S1","DOMINANT PLAYER",-4.7,"When KORAI HOSHIUMI (Winter Sports) is on the court, when your players with Block skills touch the ball, that player's Block, Power ATK, and Quick ATK stats increase by 6%, stacking up to 3 time(s), lasting 2 turn(s); when that player has a Block Ultimate, their Block, Power ATK, and Quick ATK stats additionally increase by 6%, stacking up to 3 time(s), lasting 2 turn(s).",false]],"id":5701,"ai":5504,"al":[[5504,-64.5]],"mid":215701,"mv":-23.5},{"n":"Sachiro Hirugami (Winter Sports)","r":["Pos 3, ganzes Match","Pos 3, whole match"],"s":6.2,"a":"Yasushi Kamasaki","c":-46.4,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":true,"alts":[["Quick Attack & Block Boost: TETSURO KUROO (UR)",-0.2],["Attack Boost: TETSURO KUROO (Practice) (SSR)",-0.2],["Block Boost: SACHIRO HIRUGAMI (UR)",-0.3],["Defense Boost: TAKANOBU AONE (SSR)",-0.4]],"rmin":5,"rmax":6,"sk":[["S1","STRESSFUL BLOCK",-27.7,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false],["S3","UNWAVERING BLOCK",-15.3,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-5.7,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S4","UNASSAILABLE WALL",-4.4,"SACHIRO HIRUGAMI (Winter Sports) performs a Block with 335% Block stat power; when the opponent performs a Critical Spike, SACHIRO HIRUGAMI (Winter Sports)'s Reflex increases by 100%.",true],["S2","FOLLOW-UP SPIKE",-0.7,"SACHIRO HIRUGAMI (Winter Sports) performs a Quick Spike with 180% Quick ATK stat power; when SACHIRO HIRUGAMI (Winter Sports) uses [UNASSAILABLE WALL], if [FOLLOW-UP SPIKE] is not on cooldown, SACHIRO HIRUGAMI (Winter Sports)'s DEF Technique increases by 10%, lasting 2 net crossing(s), and [FOLLOW-UP SPIKE] goes on cooldown.",false]],"id":5702,"ai":1501,"al":[[1501,-46.4]],"mid":221605,"mv":-1.1},{"n":"Takanobu Aone (After-School)","r":["Pos 4, geht nach Rallye 2 raus","Pos 4, out after rally 2"],"s":1.1,"a":"Shoyo Hinata (Sakura)","c":-15,"m":["",""],"mem":"Block Boost: TAKANOBU AONE (After-School) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["S4","FORGED BLOCK",-20.5,"TAKANOBU AONE (After-School) performs a Block with power equal to 310% of his Block stat; when this is a multi-player block, his Reflex increases by 100% for 2 net crossings; when this block doesn't concede a point, your Team Morale increases by 15 points",true],["R4","",-7.8,"While TAKANOBU AONE (After-School) is on court and your players' block skills enter cooldown, the Attack Technique and Defense Technique of your players with a block skill increase by 5%, up to 20%; at round start, if you have more than 3 players with a block skill on court, every player on your court gains 10% Block for 1 rounds",false],["R2","",-5.6,"When TAKANOBU AONE (After-School) casts a Block Ultimate, increases the Power Attack and Quick Attack of your players with a block skill by 5%, up to 20%; their next spike's power increases by 50% of the matching stat for 2 net crossings; while TAKANOBU AONE (After-School) is on court, if a player with a block skill spikes while that block skill is on cooldown, that spike is always a Critical",false],["S1","DEFENSIVE ADVANTAGE",-1.9,"While TAKANOBU AONE (After-School) is on court, the Block stat of your players who have a block skill increases by 10%; at round start, TAKANOBU AONE (After-School)'s Block stat increases by 7% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds; when TAKANOBU AONE (After-School) casts a Block Ultimate, all your block skills not on cooldown enter cooldown, and for each skill that enters cooldown this way, his Block power increases by 50% of Block stat while the cooldown of all your block skills already on cooldown drops by 4 net crossings",false],["S3","SEAMLESS DEFENSE",-0.8,"While TAKANOBU AONE (After-School) is on court and your players' block skills finish cooldown, [FORGED BLOCK]'s cooldown is reset and TAKANOBU AONE (After-School) recovers 10 Stamina; when [FORGED BLOCK] is cast, the Spirit and Reflex of your players who have a block skill increase by 10%, up to 50%, and TAKANOBU AONE (After-School)'s Spirit by 10%, up to 5 stacks",false]],"id":5103,"ai":5001,"al":[[5001,-15]],"mid":225103,"mv":-0.2},{"n":"Kenji Futakuchi (After-School)","r":["Pos 5, geht nach Rallye 2 raus","Pos 5, out after rally 2"],"s":0.4,"a":"Osamu Miya (Winter Break)","c":-5,"m":["",""],"mem":"Power ATK Boost: KENJI FUTAKUCHI (After-School) (SP)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["S4","ULTRA SPIKE",-11.8,"KENJI FUTAKUCHI (After-School) performs a spike with power equal to 320% of his Power Attack stat; when [EVER-EVOLVING BLOCK]'s cooldown is longer than 2 net crossings, this spike's power increases by 70% of Power Attack stat; [EVER-EVOLVING BLOCK]'s cooldown is reset",true],["S3","MORALE BOOST",-7.4,"When KENJI FUTAKUCHI (After-School) casts [ULTRA SPIKE], your players' Power Attack and Quick Attack stats increase by 5%, up to 20%, for 1 rounds; while [ULTRA SPIKE] is on cooldown, your players' spike power increases by 100% of the corresponding stat; at round start, KENJI FUTAKUCHI (After-School)'s Power Attack stat increases by 6% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds",false],["R2","",-2.6,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] comes off cooldown, your players' Basic Stats increase by 10%, up to 30%; in the same situation, KENJI FUTAKUCHI (After-School) gains 1 stacks of the [Conversion] effect, each increasing his Power Attack by 5%, up to 4 stacks",false],["R4","",-1.7,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] comes off cooldown, your players' Strength increases by 10%, up to 20%; in the same situation, KENJI FUTAKUCHI (After-School)'s Power Spike power increases by 50% of his Power Attack stat, up to 2 stacks",false],["S2","EVER-EVOLVING BLOCK",-0.6,"KENJI FUTAKUCHI (After-School) performs a Block with power equal to 170% of his Block stat; when allies cast a block skill, his Awareness and Reflex increase by 50% for 1 rounds; when [EVER-EVOLVING BLOCK] finishes cooldown, if [ULTRA SPIKE] is on cooldown, [ULTRA SPIKE]'s cooldown drops by 2 net crossings",false]],"id":5104,"ai":5603,"al":[[5603,-5]],"mid":215104,"mv":-1.9},{"n":"Kei Tsukishima (Fireworks Festival)","r":["Pos 6, geht nach Rallye 4 raus","Pos 6, out after rally 4"],"s":null,"a":"Kazuhito Narita","c":0,"m":["",""],"mem":"Quick ATK & Block Boost: KEI TSUKISHIMA (Fireworks Festival) (SP)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":5301,"ai":1108,"al":[[1108,0]],"mid":225301,"mv":0},{"n":"Morisuke Yaku (Fireworks Festival)","r":["Libero (für MB)","Libero (for MB)"],"s":0.6,"a":"Yu Nishinoya (Jazz)","c":-12.8,"m":["",""],"mem":"Receive Boost: HARUKI KOMI (SSR)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["S1","PREDICTIVE RECEIVE",-12.5,"MORISUKE YAKU (Fireworks Festival)'s Receive stat increases by 15%; while he is on court and your players' ball contact result is PERFECT, he gains 1 stacks of [Analysis] Buff, and each stack increases Receive and Save stats by 1%",false],["R4","",-12.1,"At match start, MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, each increasing his Receive and Save stats by 1%; while he is on court, once he has gained 10 stacks of [Analysis], your players' Defense Technique increases by 30%, and once he has gained 20 stacks, your players' Attack Technique increases by 30%",false],["S3","GAP-FILLING RECEIVE",-0.9,"While MORISUKE YAKU (Fireworks Festival) is on court and your other players cast a Receive skill, [DEFENSIVE CORE]'s cooldown is reset and your players' Receive power increases by 160% of Receive stat until his next receive; while he is on court and your Receive result is NORMAL, that Receive result is changed to PERFECT; while he is on court, your first Save each round is always PERFECT",false],["S4","DEFENSIVE CORE",-0.8,"MORISUKE YAKU (Fireworks Festival) performs a Receive with power equal to 310% of his Receive stat; when his [Analysis] Buff exceeds 2 stacks, all [Analysis] Buffs are cleared, your on-court players recover 10 Stamina, and your other players' Receive stat increases by 2000 points until his next receive",true],["R2","",-0.7,"Every time MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, his next Receive is always a Critical; MORISUKE YAKU (Fireworks Festival) makes a Save with power equal to 390% of his Save stat that is always a Critical, his Spirit increases by 60% for 1 rounds, cooldown 6 net crossings",false]],"id":5303,"ai":5903,"al":[[5903,-12.8]],"mid":241711,"mv":-0.3},{"n":"Kenma Kozume (Term-End)","r":["kommt nach Rallye 2 auf Pos 1","comes in on pos 1 after rally 2"],"s":0.6,"a":"Kanji Koganegawa (Sports Festival)","c":-9.2,"m":["",""],"mem":"DEF Boost: KANJI KOGANEGAWA (Sports Festival) (SP)","ma":true,"alts":[["Set Boost: KENJIRO SHIRABU (SSR)",0.1],["Set Boost: S (SSR)",-0.2],["Attack Technique Boost: TOBIO KAGEYAMA (Jazz) (SP)",-0.2],["Reflex Boost: KENMA KOZUME (Sakura) (SP)",-0.3],["Serve Boost: TORU OIKAWA (UR)",-0.3],["Attack Boost: TOBIO KAGEYAMA (Practice) (SSR)",-0.4]],"rmin":4,"rmax":6,"sk":[["S3","TEAM CORE",-7.8,"When KENMA KOZUME (Term-End) is on the court, when your players' ball contacts are PERFECT, if the next ball contact player has receive skills, that player's Basic Stats increase by 15%, the team gains 2 stack(s) of [Maintain]; when KENMA KOZUME (Term-End) is on the court, at the end of each round, consume all [Maintain] stacks; when KENMA KOZUME (Term-End) is on the court, when your receives are BAD, 1 time per 1 round, consume all [Maintain] stacks, this receive is changed to PERFECT; when KENMA KOZUME (Term-End) is on the court, and the round starts, for every 1 stack(s) of [Maintain] consumed last round, your players with receive skills have their Strength and Spirit increased by 1.5%, up to a maximum of 60%, lasting 1 round(s)",false],["R4","",-5,"When KENMA KOZUME (Term-End) is on the court, when your players' set is PERFECT, your players with Receive skills have their Power ATK/Quick ATK stats increased by 40% for 2 net crossing(s); when KENMA KOZUME (Term-End) receives, your back row players' receive power increases by 200% of their Receive stats, lasting until your next receive",false],["S1","FILL THE GAPS",-3.3,"When KENMA KOZUME (Term-End) is on the court, when your team makes a touch that is not BAD, and if the next player to touch the ball has receive skills, that player's Basic Stats increase by 10%, the team gains 1 stack(s) of [Maintain], each stack increasing your on-court players' Awareness and Reflex by 10%, up to a maximum of 60%; when the team gains [Maintain], KENMA KOZUME (Term-End)'s Set and Receive stats increase by 1%, up to a maximum of 25%",false],["S4","EFFECTIVE TECHNIQUE",-3.2,"KENMA KOZUME (Term-End) performs one set with power equal to 320% of Set stats; when your players' receives are PERFECT, this set is guaranteed to be Critical and doesn't enter cooldown; when your players' receives are not PERFECT, this set's power increases by 200% of Set stats, the team gains 2 stack(s) of [Maintain]",true],["R2","",-2,"When KENMA KOZUME (Term-End) is on the court, at the start of each round, if you are in the lead, the team gains 5 stack(s) of [Maintain]; if your team is behind, the team gains 3 stack(s) of [Maintain], and your players' Receive stats increase by 20%; for every 1 stack(s) of [Maintain] the team gains, your players' Spirit increases by 2%, up to 40%",false]],"id":5801,"ai":5402,"al":[[5402,-9.2]],"mid":235402,"mv":-0.4},{"n":"Lev Haiba (Term-End)","r":["kommt nach Rallye 2 auf Pos 4","comes in on pos 4 after rally 2"],"s":1.6,"a":"Kanji Koganegawa (Sports Festival)","c":-9.8,"m":["",""],"mem":"Attack Boost: TETSURO KUROO (Practice) (SSR)","ma":true,"alts":[["DEF Technique & Block Boost: TAKANOBU AONE (Blazing Beach) (SP)",0],["Receive/Quick Spike Boost: LEV HAIBA (SSR)",-0.2],["Block Boost: SACHIRO HIRUGAMI (UR)",-0.3],["Block Boost: TAKANOBU AONE (After-School) (SP)",-0.3],["Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)",-0.3],["Block & Quick ATK Boost: SACHIRO HIRUGAMI (Winter Sports) (SP)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-12.8,"When your players with [Scoring Ace] touch the ball, each PERFECT touch by your team this round increases its power by 20% of the corresponding stats, up to 300% maximum, lasting 2 net crossings; for every 1 point your team scores, players with [Scoring Ace] have their Strength and Spirit increased by 5%, up to a maximum of 50%",false],["R2","",-2.1,"Your players with [Scoring Ace] have their Basic Stats increased by 15%; when LEV HAIBA (Term-End) has [Scoring Ace], his Basic Stats are additionally increased by 15%; at the end of each round, players with [Scoring Ace] recover 5 Stamina",false],["S3","ACE RESERVE",-1.3,"At match start, LEV HAIBA (Term-End) gains [Scoring Ace]; when your players gain [Scoring Ace], that player's next 2 touches have their power increased by 60% of corresponding stats; LEV HAIBA (Term-End)'s stats increase by 50% of that of the player with [Scoring Ace] (up to 2000 points for Basic Stats, 100% for Awareness, Reflex, Strength, Spirit, and 20% for ATK and DEF Techniques)",false]],"id":5802,"ai":5402,"al":[[5402,-9.8]],"mid":221331,"mv":-0.6},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 2 auf Pos 5","comes in on pos 5 after rally 2"],"s":1.5,"a":"Kanji Koganegawa (Sports Festival)","c":-18.6,"m":["",""],"mem":"Set Boost: KENJIRO SHIRABU (SSR)","ma":true,"alts":[["Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)",0.2]],"rmin":5,"rmax":6,"sk":[["R4","",-16.5,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-14,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-8.7,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false],["S4","SYNCHRONIZED PASS",-2.1,"TORU OIKAWA (School Festival) performs a Set with 320% of his Set stat; opponent's back row players' Receive stat decreases by 20% for 2 net crossings; when your side's spiking player is in the [Inspired] state, opponent's front row players' Block stat decreases by 20% for 2 net crossings; when used for the first time each game, your side gains 5 stacks of [Attack Tempo]",true]],"id":5501,"ai":5402,"al":[[5402,-18.6]],"mid":231610,"mv":-2.1},{"n":"Kenjiro Shirabu (Blazing Beach)","r":["kommt nach Rallye 4 auf Pos 6","comes in on pos 6 after rally 4"],"s":1.4,"a":"Atsumu Miya (Winter Break)","c":-2.9,"m":["",""],"mem":"Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)","ma":true,"alts":[["Set Boost: KEIJI AKAASHI (SSR)",0.1],["Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)",0],["Set Boost: KENJIRO SHIRABU (SSR)",-0.4]],"rmin":2,"rmax":6,"sk":[["S4","FOCUSED SET",-9.9,"KENJIRO SHIRABU (Blazing Beach) performs a Set with power equal to 310% of his Set stat; while your side is in [Team Morale Awakening], your next Power Spike's power increases by 225% of the spiking player's Power Attack stat; while your side is not in [Team Morale Awakening], [FOCUSED SET]'s cooldown drops by 4 net crossings",true],["S3","HIGH-LEVEL COORDINATION",-5,"While your side is in [Team Morale Awakening] and KENJIRO SHIRABU (Blazing Beach) casts [FOCUSED SET], your players' Awareness increases by 110% and Strength by 225% for 2 net crossings, and your side exits [Team Morale Awakening] after the spike resolves; while he is on court and your side is not in [Team Morale Awakening], your players' Strength increases by 25%, after your side accumulates 600 Team Morale their Strength gains an additional 40%, and after accumulating 1200 Team Morale it gains an additional 55%",false],["S1","ABSOLUTE TRUST",-3.2,"For every 8 Team Morale your side gains, KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 0.5%, up to 60%, and his Awareness by 10%, up to 200%; while he is on court and your players cast an Ultimate, that player's Power Attack stat increases by 3%, up to 15%",false],["R2","",-3.2,"When [FOCUSED SET] is cast, your players' Power Attack increases by 40% for 2 net crossing; when your side enters [Team Morale Awakening], [FOCUSED SET]'s cooldown is reset and KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 40% for 4 net crossings",false],["R4","",-3.2,"When your side has gained a total of 600 Team Morale, KENJIRO SHIRABU (Blazing Beach)'s Strength increases by 100%; when [HIGH-LEVEL COORDINATION] makes your side exit [Team Morale Awakening], your players' Strength increases by 40% and Spirit by 40% until your side next enters [Team Morale Awakening]",false]],"id":5205,"ai":5602,"al":[[5602,-2.9]],"mid":235205,"mv":-3.5},{"n":"Akira Kunimi (Sports Festival)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-7.7,"m":["",""],"mem":"ATK & Stamina Boost: AKIRA KUNIMI (Sports Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-7,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":1557,"al":[[1557,-7.7]],"mid":255401,"mv":0},{"n":"Koshi Sugawara (After-School)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-1.9,"m":["",""],"mem":"Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-2.1,"While KOSHI SUGAWARA (After-School) is on the court, your players' Basic Stats increase by 10%; when your side scores, your players' ATK Technique increases by 4% for 8 net crossings, up to 3 stacks; when your side loses a point, your players' DEF Technique increases by 4% for 8 net crossings, up to 3 stacks; if the ball crosses the net 5 times or fewer, your players' DEF Technique additionally increases by 4% for 8 net crossings, up to 3 stacks.",false]],"id":5102,"ai":1557,"al":[[1557,-1.9]],"mid":235102,"mv":0}],"re":[8,300,400],"ver":"4.63.322","date":"2026-12-24","v":26,"subv":[["Strength",270,-13.2],["AtkTech",54,-2.5],["PowerPct",18,-2.3],["Spirit",120,-1.6],["PowerFlat",18,-1.4],["BlockPct",18,-0.3],["DefTech",24,-0.3],["BlockFlat",12,-0.2]],"subV":26},"b_g_p":{"score":425.2,"spec":"block 6","opp":"Power","intro":[["Neu seit dem 24.12.2026: im Schnitt 16,5 % mehr Score als das Team davor (2.000 Matches auf denselben Zufallszahlen, Zufall ±0,8 %).","Die Starter bringen die Tags: 6× Block beim Anpfiff gibt gegen Power das ganze Match +25 % Konter-Bonus, auch wenn sie später rausgehen. Stehen Kenma, Lev, Oikawa und Shirabu von Anfang an auf dem Feld, gibt es keinen Konter, und das Team macht 57 % weniger.","Ersten Punkt abgeben (Aufschlag-Trick): Ohne ihn sind es 22 % weniger.","Nicht zu früh wechseln: Futakuchi, Aone und Onagawa gehen nach Rallye 2, Kamasaki nach Rallye 4. Alle vier schon nach Rallye 1: −11 %.","Der vierte Wechsel zählt: Ohne Shirabu (Blazing Beach) sind es 15 % weniger. Hast du ihn nicht, kostet Koganegawa (Sports Festival) auf seinem Platz nur rund 2 %.","Libero Yaku (Fireworks Festival) kommt für den MB. Für den OP statt für den MB: −13 %. Mit Sakunami statt Yaku: −15 %.","Aone führt den Block, solange er auf dem Feld steht. Auf Auto: −7 %."],["New since 24.12.2026: on average 16.5 % more score than the team before (2,000 matches on the same random numbers, chance ±0.8 %).","The starters bring the tags: 6× Block at kick-off gives +25 % counter bonus against Power for the whole match, even after they went out. With Kenma, Lev, Oikawa and Shirabu on the court from the start there is no counter, and the team makes 57 % less.","Give away the first point (serve trick): without it, it is 22 % less.","Do not sub too early: Futakuchi, Aone and Onagawa go out after rally 2, Kamasaki after rally 4. All four after rally 1: −11 %.","The fourth sub counts: without Shirabu (Blazing Beach) it is 15 % less. If you do not have him, Koganegawa (Sports Festival) in his place costs only about 2 %.","Libero Yaku (Fireworks Festival) comes in for the MB. For the OP instead of the MB: −13 %. With Sakunami instead of Yaku: −15 %.","Aone leads the block while he is on the court. On Auto: −7 %."]],"rows":[{"n":"Kenji Futakuchi (After-School)","r":["Pos 1, geht nach Rallye 2 raus","Pos 1, out after rally 2"],"s":0.5,"a":"Kanji Koganegawa","c":-10.9,"m":["",""],"mem":"Power ATK Boost: KENJI FUTAKUCHI (After-School) (SP)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["S4","ULTRA SPIKE",-10.6,"KENJI FUTAKUCHI (After-School) performs a spike with power equal to 320% of his Power Attack stat; when [EVER-EVOLVING BLOCK]'s cooldown is longer than 2 net crossings, this spike's power increases by 70% of Power Attack stat; [EVER-EVOLVING BLOCK]'s cooldown is reset",true],["S3","MORALE BOOST",-7.2,"When KENJI FUTAKUCHI (After-School) casts [ULTRA SPIKE], your players' Power Attack and Quick Attack stats increase by 5%, up to 20%, for 1 rounds; while [ULTRA SPIKE] is on cooldown, your players' spike power increases by 100% of the corresponding stat; at round start, KENJI FUTAKUCHI (After-School)'s Power Attack stat increases by 6% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds",false],["R2","",-2.7,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] comes off cooldown, your players' Basic Stats increase by 10%, up to 30%; in the same situation, KENJI FUTAKUCHI (After-School) gains 1 stacks of the [Conversion] effect, each increasing his Power Attack by 5%, up to 4 stacks",false],["R4","",-1.7,"While KENJI FUTAKUCHI (After-School) is on court and [EVER-EVOLVING BLOCK] comes off cooldown, your players' Strength increases by 10%, up to 20%; in the same situation, KENJI FUTAKUCHI (After-School)'s Power Spike power increases by 50% of his Power Attack stat, up to 2 stacks",false],["S2","EVER-EVOLVING BLOCK",-0.6,"KENJI FUTAKUCHI (After-School) performs a Block with power equal to 170% of his Block stat; when allies cast a block skill, his Awareness and Reflex increase by 50% for 1 rounds; when [EVER-EVOLVING BLOCK] finishes cooldown, if [ULTRA SPIKE] is on cooldown, [ULTRA SPIKE]'s cooldown drops by 2 net crossings",false]],"id":5104,"ai":1527,"al":[[1527,-10.9]],"mid":215104,"mv":-1.9},{"n":"Korai Hoshiumi (Winter Sports)","r":["Pos 2, ganzes Match","Pos 2, whole match"],"s":86.7,"a":"Hitoshi Ginjima (Cleanup)","c":-60.4,"m":["",""],"mem":"ATK & DEF Boost: KORAI HOSHIUMI (Winter Sports) (SP)","ma":true,"alts":[],"rmin":6,"rmax":6,"sk":[["R4","",-50.5,"When KORAI HOSHIUMI (Winter Sports) uses [VERSATILE ATTACKS], he always performs Critical plays, and all ball contact skills within [VERSATILE ATTACKS] are treated as Ultimates;\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Strength and Spirit increase by 40%, stacking up to 200%, lasting 1 turn(s).",false],["S2","VERSATILE ATTACKS",-44.9,"KORAI HOSHIUMI (Winter Sports) can use multiple ball contact skills;\\nJump Serve: KORAI HOSHIUMI (Winter Sports) performs a Jump Serve with 180% Serve stat power, cooldown: 6 net crossings, KORAI HOSHIUMI (Winter Sports)'s Power ATK and Quick ATK stats increase by 1000 point(s), lasting 1 turn(s);\\nReceive: KORAI HOSHIUMI (Winter Sports) performs a Receive with 180% Receive stat power, cooldown: 6 net crossings;\\nBlock: KORAI HOSHIUMI (Winter Sports) performs a Block with 180% Block stat power, cooldown: 10 net crossings;\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block stats increase by 3000 point(s); when your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive stats increase by 3000 points.",false],["S4","SCORING MACHINE",-33.1,"KORAI HOSHIUMI (Winter Sports) performs a Power Spike with 335% Power ATK stat power;\\nWhen your Lineup Specialty is Block or Quick ATK, for every 500 Quick ATK stat point(s) KORAI HOSHIUMI (Winter Sports) has, Power ATK stats increase by 5%, stacking up to 60%, lasting 2 net crossing(s), [SCORING MACHINE] is also treated as a Quick Spike skill;\\nWhen your Lineup Specialty is Power ATK or Receive, [SCORING MACHINE]'s power increases by 50% of Power ATK stats, and it can increase by an additional 50% of Power ATK stats when performing Critical plays.",true],["R2","",-23.7,"When KORAI HOSHIUMI (Winter Sports) uses Skills, Spike power increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen KORAI HOSHIUMI (Winter Sports) uses Ultimate, Spike power additionally increases by 50% of Power ATK stats, stacking up to 150%, lasting 1 turn(s);\\nWhen your Lineup Specialty counters the opponent, KORAI HOSHIUMI (Winter Sports)'s Power ATK stats increase by 20%, with matching specialty stats gaining an additional 20%.",false],["S3","ALL-ROUNDER",-10.1,"When your players use skills of the same type as your Lineup Specialty, KORAI HOSHIUMI (Winter Sports) gains 2 stack(s) of [Well-Rounded], each stack increases Basic Stats by 2.5%, stacking up to 10 time(s). When KORAI HOSHIUMI (Winter Sports) uses an Ultimate matching your Lineup Specialty, gain 1 stack(s) of [Well-Rounded];\\nWhen KORAI HOSHIUMI (Winter Sports) uses skills, Awareness and Reflex increase by 70%, and each stack of [Well-Rounded] increases Awareness and Reflex by 20%, lasting for 2 net crossing(s);\\nWhen KORAI HOSHIUMI (Winter Sports)'s Awareness exceeds 105%, Strength increases by 50%, lasting for 1 turn(s). When Reflex exceeds 100%, Spirit increases by 70%, lasting 1 turn(s);\\nWhen your Lineup Specialty is Block or Quick ATK, KORAI HOSHIUMI (Winter Sports)'s Block power increases by 200% of Block stats;\\nWhen your Lineup Specialty is Power ATK or Receive, KORAI HOSHIUMI (Winter Sports)'s Receive power increases by 200% of Receive stats.",false],["S1","DOMINANT PLAYER",-4.6,"When KORAI HOSHIUMI (Winter Sports) is on the court, when your players with Block skills touch the ball, that player's Block, Power ATK, and Quick ATK stats increase by 6%, stacking up to 3 time(s), lasting 2 turn(s); when that player has a Block Ultimate, their Block, Power ATK, and Quick ATK stats additionally increase by 6%, stacking up to 3 time(s), lasting 2 turn(s).",false]],"id":5701,"ai":5504,"al":[[5504,-60.4]],"mid":215701,"mv":-25.4},{"n":"Sachiro Hirugami (Winter Sports)","r":["Pos 3, ganzes Match","Pos 3, whole match"],"s":6.3,"a":"Tetsuro Kuroo (Fireworks Festival)","c":-36.9,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":true,"alts":[],"rmin":5,"rmax":6,"sk":[["S1","STRESSFUL BLOCK",-25.8,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false],["S3","UNWAVERING BLOCK",-16,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-5.4,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S4","UNASSAILABLE WALL",-4.1,"SACHIRO HIRUGAMI (Winter Sports) performs a Block with 335% Block stat power; when the opponent performs a Critical Spike, SACHIRO HIRUGAMI (Winter Sports)'s Reflex increases by 100%.",true]],"id":5702,"ai":5302,"al":[[5302,-36.9]],"mid":221605,"mv":-2.1},{"n":"Takanobu Aone (After-School)","r":["Pos 4, geht nach Rallye 2 raus","Pos 4, out after rally 2"],"s":0.8,"a":"Shoyo Hinata (Jazz)","c":-17.9,"m":["",""],"mem":"Block Boost: TATSUKI WASHIO (SSR)","ma":true,"alts":[["Quick ATK & Block Boost: KEI TSUKISHIMA (Fireworks Festival) (SP)",0.1],["Block Boost: TAKANOBU AONE (After-School) (SP)",-0.1],["DEF Technique & Block Boost: TAKANOBU AONE (Blazing Beach) (SP)",-0.1],["Awareness Boost: SATORI TENDO (Winter Break) (SP)",-0.1],["Block & Quick ATK Boost: SACHIRO HIRUGAMI (Winter Sports) (SP)",-0.1],["Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)",-0.2]],"rmin":4,"rmax":6,"sk":[["S4","FORGED BLOCK",-19.2,"TAKANOBU AONE (After-School) performs a Block with power equal to 310% of his Block stat; when this is a multi-player block, his Reflex increases by 100% for 2 net crossings; when this block doesn't concede a point, your Team Morale increases by 15 points",true],["R4","",-7.9,"While TAKANOBU AONE (After-School) is on court and your players' block skills enter cooldown, the Attack Technique and Defense Technique of your players with a block skill increase by 5%, up to 20%; at round start, if you have more than 3 players with a block skill on court, every player on your court gains 10% Block for 1 rounds",false],["R2","",-5.3,"When TAKANOBU AONE (After-School) casts a Block Ultimate, increases the Power Attack and Quick Attack of your players with a block skill by 5%, up to 20%; their next spike's power increases by 50% of the matching stat for 2 net crossings; while TAKANOBU AONE (After-School) is on court, if a player with a block skill spikes while that block skill is on cooldown, that spike is always a Critical",false],["S1","DEFENSIVE ADVANTAGE",-1.2,"While TAKANOBU AONE (After-School) is on court, the Block stat of your players who have a block skill increases by 10%; at round start, TAKANOBU AONE (After-School)'s Block stat increases by 7% of the Block stat of your players who have a block skill, up to 1000 points per player, for 1 rounds; when TAKANOBU AONE (After-School) casts a Block Ultimate, all your block skills not on cooldown enter cooldown, and for each skill that enters cooldown this way, his Block power increases by 50% of Block stat while the cooldown of all your block skills already on cooldown drops by 4 net crossings",false],["S3","SEAMLESS DEFENSE",-0.7,"While TAKANOBU AONE (After-School) is on court and your players' block skills finish cooldown, [FORGED BLOCK]'s cooldown is reset and TAKANOBU AONE (After-School) recovers 10 Stamina; when [FORGED BLOCK] is cast, the Spirit and Reflex of your players who have a block skill increase by 10%, up to 50%, and TAKANOBU AONE (After-School)'s Spirit by 10%, up to 5 stacks",false]],"id":5103,"ai":5901,"al":[[5901,-17.9]],"mid":221702,"mv":-0.3},{"n":"Taro Onagawa","r":["Pos 5, geht nach Rallye 2 raus","Pos 5, out after rally 2"],"s":null,"a":"Satori Tendo (Winter Break)","c":-0.3,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":true,"alts":[],"rmin":0,"rmax":3,"sk":[],"id":1508,"ai":5601,"al":[[5601,-0.3]],"mid":251101,"mv":-2.4},{"n":"Yasushi Kamasaki","r":["Pos 6, geht nach Rallye 4 raus","Pos 6, out after rally 4"],"s":null,"a":"Jingo Fukiage","c":0,"m":["",""],"mem":"Quick Attack Boost: MB (SSR)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":1501,"ai":1511,"al":[[1511,0]],"mid":220001,"mv":0},{"n":"Morisuke Yaku (Fireworks Festival)","r":["Libero (für MB)","Libero (for MB)"],"s":0.6,"a":"Yu Nishinoya (Jazz)","c":-11.8,"m":["",""],"mem":"Receive Boost: HARUKI KOMI (SSR)","ma":true,"alts":[["DEF/ATK Stat Boost: MOTOYA KOMORI (UR)",-0.2],["Receive Boost: YU NISHINOYA (Jazz) (SP)",-0.3],["Attack Boost: Li (SSR)",-0.4],["Defense Boost: MICHINARI AKAGI (SSR)",-0.4],["Receive & Spirit Boost: MORISUKE YAKU (Fireworks Festival) (SP)",-0.4],["Overall DEF Boost: YU NISHINOYA (After-School) (SP)",-0.5]],"rmin":4,"rmax":6,"sk":[["R4","",-11.6,"At match start, MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, each increasing his Receive and Save stats by 1%; while he is on court, once he has gained 10 stacks of [Analysis], your players' Defense Technique increases by 30%, and once he has gained 20 stacks, your players' Attack Technique increases by 30%",false],["S1","PREDICTIVE RECEIVE",-11,"MORISUKE YAKU (Fireworks Festival)'s Receive stat increases by 15%; while he is on court and your players' ball contact result is PERFECT, he gains 1 stacks of [Analysis] Buff, and each stack increases Receive and Save stats by 1%",false],["S3","GAP-FILLING RECEIVE",-0.9,"While MORISUKE YAKU (Fireworks Festival) is on court and your other players cast a Receive skill, [DEFENSIVE CORE]'s cooldown is reset and your players' Receive power increases by 160% of Receive stat until his next receive; while he is on court and your Receive result is NORMAL, that Receive result is changed to PERFECT; while he is on court, your first Save each round is always PERFECT",false],["S2","A-SET",-0.8,"MORISUKE YAKU (Fireworks Festival) performs a Set with power equal to 190% of his Set stat; when your side's Receive result is PERFECT, this Set is always a Critical; at round start, if [A-SET] is not on cooldown, your players' Spirit increases by 30% for 1 rounds",false],["R2","",-0.6,"Every time MORISUKE YAKU (Fireworks Festival) gains 5 stacks of the [Analysis] Buff, his next Receive is always a Critical; MORISUKE YAKU (Fireworks Festival) makes a Save with power equal to 390% of his Save stat that is always a Critical, his Spirit increases by 60% for 1 rounds, cooldown 6 net crossings",false]],"id":5303,"ai":5903,"al":[[5903,-11.8]],"mid":241711,"mv":-1},{"n":"Kenma Kozume (Term-End)","r":["kommt nach Rallye 2 auf Pos 1","comes in on pos 1 after rally 2"],"s":1.9,"a":"Kanji Koganegawa (Sports Festival)","c":-9.3,"m":["",""],"mem":"Set Boost: KENJIRO SHIRABU (SSR)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["S3","TEAM CORE",-8,"When KENMA KOZUME (Term-End) is on the court, when your players' ball contacts are PERFECT, if the next ball contact player has receive skills, that player's Basic Stats increase by 15%, the team gains 2 stack(s) of [Maintain]; when KENMA KOZUME (Term-End) is on the court, at the end of each round, consume all [Maintain] stacks; when KENMA KOZUME (Term-End) is on the court, when your receives are BAD, 1 time per 1 round, consume all [Maintain] stacks, this receive is changed to PERFECT; when KENMA KOZUME (Term-End) is on the court, and the round starts, for every 1 stack(s) of [Maintain] consumed last round, your players with receive skills have their Strength and Spirit increased by 1.5%, up to a maximum of 60%, lasting 1 round(s)",false],["R4","",-5,"When KENMA KOZUME (Term-End) is on the court, when your players' set is PERFECT, your players with Receive skills have their Power ATK/Quick ATK stats increased by 40% for 2 net crossing(s); when KENMA KOZUME (Term-End) receives, your back row players' receive power increases by 200% of their Receive stats, lasting until your next receive",false],["S4","EFFECTIVE TECHNIQUE",-3.6,"KENMA KOZUME (Term-End) performs one set with power equal to 320% of Set stats; when your players' receives are PERFECT, this set is guaranteed to be Critical and doesn't enter cooldown; when your players' receives are not PERFECT, this set's power increases by 200% of Set stats, the team gains 2 stack(s) of [Maintain]",true],["S1","FILL THE GAPS",-3.3,"When KENMA KOZUME (Term-End) is on the court, when your team makes a touch that is not BAD, and if the next player to touch the ball has receive skills, that player's Basic Stats increase by 10%, the team gains 1 stack(s) of [Maintain], each stack increasing your on-court players' Awareness and Reflex by 10%, up to a maximum of 60%; when the team gains [Maintain], KENMA KOZUME (Term-End)'s Set and Receive stats increase by 1%, up to a maximum of 25%",false],["R2","",-2,"When KENMA KOZUME (Term-End) is on the court, at the start of each round, if you are in the lead, the team gains 5 stack(s) of [Maintain]; if your team is behind, the team gains 3 stack(s) of [Maintain], and your players' Receive stats increase by 20%; for every 1 stack(s) of [Maintain] the team gains, your players' Spirit increases by 2%, up to 40%",false]],"id":5801,"ai":5402,"al":[[5402,-9.3]],"mid":231610,"mv":-0.7},{"n":"Lev Haiba (Term-End)","r":["kommt nach Rallye 2 auf Pos 4","comes in on pos 4 after rally 2"],"s":1.6,"a":"Kanji Koganegawa (Sports Festival)","c":-7.7,"m":["",""],"mem":"Attack Boost: TETSURO KUROO (Practice) (SSR)","ma":true,"alts":[["DEF Technique & Block Boost: TAKANOBU AONE (Blazing Beach) (SP)",0],["Receive/Quick Spike Boost: LEV HAIBA (SSR)",-0.2],["Defense Boost: TAKANOBU AONE (SSR)",-0.3],["Block Boost: SACHIRO HIRUGAMI (UR)",-0.3],["Block Boost: TATSUKI WASHIO (SSR)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-12.4,"When your players with [Scoring Ace] touch the ball, each PERFECT touch by your team this round increases its power by 20% of the corresponding stats, up to 300% maximum, lasting 2 net crossings; for every 1 point your team scores, players with [Scoring Ace] have their Strength and Spirit increased by 5%, up to a maximum of 50%",false],["R2","",-1.8,"Your players with [Scoring Ace] have their Basic Stats increased by 15%; when LEV HAIBA (Term-End) has [Scoring Ace], his Basic Stats are additionally increased by 15%; at the end of each round, players with [Scoring Ace] recover 5 Stamina",false],["S3","ACE RESERVE",-1.2,"At match start, LEV HAIBA (Term-End) gains [Scoring Ace]; when your players gain [Scoring Ace], that player's next 2 touches have their power increased by 60% of corresponding stats; LEV HAIBA (Term-End)'s stats increase by 50% of that of the player with [Scoring Ace] (up to 2000 points for Basic Stats, 100% for Awareness, Reflex, Strength, Spirit, and 20% for ATK and DEF Techniques)",false],["S2","SPIRITED BLOCK",-0.8,"LEV HAIBA (Term-End) performs a Block with power equal to 180% of his Block stat; when your side's back row players have receive skills, LEV HAIBA (Term-End)'s Reflex increases by 50%; when your side's other front row players have block skills, [SPIRITED BLOCK]'s power increases by 150% of Block stat",false]],"id":5802,"ai":5402,"al":[[5402,-7.7]],"mid":221331,"mv":-0.6},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 2 auf Pos 5","comes in on pos 5 after rally 2"],"s":0.3,"a":"Kanji Koganegawa (Sports Festival)","c":-16.1,"m":["",""],"mem":"Set Boost: KENJIRO SHIRABU (SSR)","ma":true,"alts":[["DEF Boost: KANJI KOGANEGAWA (Sports Festival) (SP)",0.1],["Set Boost: KENMA KOZUME (SSR)",0],["Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)",0],["Set Boost: KEIJI AKAASHI (SSR)",-0.1],["Set Boost: S (SSR)",-0.2],["Attack Technique Boost: TOBIO KAGEYAMA (Jazz) (SP)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-16.2,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-12.6,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-8.2,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false],["S4","SYNCHRONIZED PASS",-0.5,"TORU OIKAWA (School Festival) performs a Set with 320% of his Set stat; opponent's back row players' Receive stat decreases by 20% for 2 net crossings; when your side's spiking player is in the [Inspired] state, opponent's front row players' Block stat decreases by 20% for 2 net crossings; when used for the first time each game, your side gains 5 stacks of [Attack Tempo]",true],["R2","",-0.4,"TORU OIKAWA (School Festival)'s Strength increases by 20%; TORU OIKAWA (School Festival) always performs exceptionally when touching the ball; when your side's players perform exceptionally, [SYNCHRONIZED PASS]'s cooldown time decreases by 1 net crossings; for every 1 stacks of [Attack Tempo] your side has gained, your side's setters' Set stats and Serve stats increase by 2% when touching the ball, up to 20%, lasting 2 net crossings",false]],"id":5501,"ai":5402,"al":[[5402,-16.1]],"mid":231610,"mv":-0.3},{"n":"Kenjiro Shirabu (Blazing Beach)","r":["kommt nach Rallye 4 auf Pos 6","comes in on pos 6 after rally 4"],"s":1.2,"a":"Kanji Koganegawa (Sports Festival)","c":-2.1,"m":["",""],"mem":"Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)","ma":true,"alts":[],"rmin":5,"rmax":6,"sk":[["S4","FOCUSED SET",-8.7,"KENJIRO SHIRABU (Blazing Beach) performs a Set with power equal to 310% of his Set stat; while your side is in [Team Morale Awakening], your next Power Spike's power increases by 225% of the spiking player's Power Attack stat; while your side is not in [Team Morale Awakening], [FOCUSED SET]'s cooldown drops by 4 net crossings",true],["S3","HIGH-LEVEL COORDINATION",-5.4,"While your side is in [Team Morale Awakening] and KENJIRO SHIRABU (Blazing Beach) casts [FOCUSED SET], your players' Awareness increases by 110% and Strength by 225% for 2 net crossings, and your side exits [Team Morale Awakening] after the spike resolves; while he is on court and your side is not in [Team Morale Awakening], your players' Strength increases by 25%, after your side accumulates 600 Team Morale their Strength gains an additional 40%, and after accumulating 1200 Team Morale it gains an additional 55%",false],["R2","",-5.3,"When [FOCUSED SET] is cast, your players' Power Attack increases by 40% for 2 net crossing; when your side enters [Team Morale Awakening], [FOCUSED SET]'s cooldown is reset and KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 40% for 4 net crossings",false],["S1","ABSOLUTE TRUST",-3.1,"For every 8 Team Morale your side gains, KENJIRO SHIRABU (Blazing Beach)'s Set stat increases by 0.5%, up to 60%, and his Awareness by 10%, up to 200%; while he is on court and your players cast an Ultimate, that player's Power Attack stat increases by 3%, up to 15%",false],["R4","",-3.1,"When your side has gained a total of 600 Team Morale, KENJIRO SHIRABU (Blazing Beach)'s Strength increases by 100%; when [HIGH-LEVEL COORDINATION] makes your side exit [Team Morale Awakening], your players' Strength increases by 40% and Spirit by 40% until your side next enters [Team Morale Awakening]",false]],"id":5205,"ai":5402,"al":[[5402,-2.1]],"mid":235205,"mv":-8.3},{"n":"Akira Kunimi (Sports Festival)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-18.5,"m":["",""],"mem":"ATK & Stamina Boost: AKIRA KUNIMI (Sports Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-17.8,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":1557,"al":[[1557,-18.5]],"mid":255401,"mv":0},{"n":"Koshi Sugawara (After-School)","r":["nur Bank","bench only"],"s":null,"a":"Kanji Koganegawa (Practice)","c":-1.9,"m":["",""],"mem":"Basic Stats Boost: KOSHI SUGAWARA (After-School) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-2.1,"While KOSHI SUGAWARA (After-School) is on the court, your players' Basic Stats increase by 10%; when your side scores, your players' ATK Technique increases by 4% for 8 net crossings, up to 3 stacks; when your side loses a point, your players' DEF Technique increases by 4% for 8 net crossings, up to 3 stacks; if the ball crosses the net 5 times or fewer, your players' DEF Technique additionally increases by 4% for 8 net crossings, up to 3 stacks.",false]],"id":5102,"ai":1557,"al":[[1557,-1.9]],"mid":235102,"mv":0}],"re":[8,300,400],"ver":"4.63.322","date":"2026-12-24","v":27,"subv":[["Strength",270,-13],["AtkTech",54,-2.6],["PowerPct",18,-2.3],["Spirit",120,-1.6],["PowerFlat",18,-1.4],["DefTech",24,-0.3],["BlockPct",18,-0.2],["SetPct",24,-0.2]],"subV":27},"b_jp_p":{"score":528,"spec":"block 4","opp":"Power","intro":[[],[]],"rows":[{"n":"Kotaro Bokuto (School Festival)","r":["Pos 1, ganzes Match","Pos 1, whole match"],"s":83.3,"a":"Aran Ojiro (Winter Sports)","c":-48.9,"m":["",""],"mem":"Overall Offense Boost: KOTARO BOKUTO (Blazing Beach) (SP)","ma":true,"alts":[],"rmin":6,"rmax":6,"sk":[["R4","",-38.6,"If your side is in the [Team Morale Awakening] state, when KOTARO BOKUTO (School Festival) spikes the ball, the power of the spike increases by 100% of his Power Attack stat, up to 1000%, lasting until KOTARO BOKUTO (School Festival) leaves the court or your side exits the [Team Morale Awakening] state; at the start of the round, if KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, all players on the court randomly have 1 stack of a Debuff removed.",false],["R2","",-30.5,"While KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, the Basic Stats of both sides' players increase by 40%, KOTARO BOKUTO (School Festival)'s skills do not go on cooldown, and his strength increases by 40%; after your side exits the [Team Morale Awakening] state, at the start of the next round, if KOTARO BOKUTO (School Festival) is on the court, your team's Morale increases by 120 points.",false],["S3","ACE'S SPIRIT",-22.9,"While KOTARO BOKUTO (School Festival) is on the court, both teams' Morale increases by 60 points at the start of the round; while KOTARO BOKUTO (School Festival) is on the court and your side enters the [Team Morale Awakening] state, the opponent also enters the [Team Morale Awakening] state; while KOTARO BOKUTO (School Festival) is on the court, at the end of each round, if your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival) Strength increases by 20%, up to 200%, lasting until your side exits the [Team Morale Awakening] state.",false],["S1","FIRED UP",-22.1,"While KOTARO BOKUTO (School Festival) is on the court, for every 10 points of Morale your side gains, KOTARO BOKUTO (School Festival)'s Power Attack increases by 50 points, up to a maximum of 20000 points; when your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival)'s Awareness increases by 100%; while KOTARO BOKUTO (School Festival) is on the court, the effect of your [Team Morale Awakening] status is modified to: increase the Basic Stats of players on the court by 30%, lasting until KOTARO BOKUTO (School Festival) leaves the court.",false],["S4","HIGH SPIRITS SPIKE",-21.5,"KOTARO BOKUTO (School Festival) performs a Power Spike with 330% of his Power Attack stat; if your side is in the [Team Morale Awakening] state, the power of the spike increases by 100% of his Power Attack stat.",true],["S2","OUTSTANDING SERVE",-8.9,"KOTARO BOKUTO (School Festival) performs a Serve with 180% of his Serve stat; when both sides are in the [Team Morale Awakening] state, the power of this serve increases by an additional 200% of his Serve stat, and the Ultimate cooldown of both sides' players is reduced by 2 net crossings.",false]],"id":5505,"ai":5703,"al":[[5703,-48.9]],"mid":215201,"mv":-16.2},{"n":"Satori Tendo (Winter Break)","r":["Pos 2, geht nach Rallye 4 raus","Pos 2, out after rally 4"],"s":0.9,"a":"Takanobu Aone (After-School)","c":-5.1,"m":["",""],"mem":"Awareness Boost: SATORI TENDO (Winter Break) (SP)","ma":true,"alts":[["Block Boost: TAKANOBU AONE (After-School) (SP)",0.1],["Block & Quick ATK Boost: KEI TSUKISHIMA (Halloween) (SP)",-0.1],["Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)",-0.1],["Block & Quick ATK Boost: SACHIRO HIRUGAMI (Winter Sports) (SP)",-0.1],["Attack Boost: TETSURO KUROO (Practice) (SSR)",-0.2],["DEF Technique & Block Boost: TAKANOBU AONE (Blazing Beach) (SP)",-0.2]],"rmin":4,"rmax":6,"sk":[["R4","",-5.1,"When SATORI TENDO (Winter Break) is on the court, when your players cast Ultimates, your on-court players' base stats increase by 1%, up to 20 stacks, lasting 1 sets;\\nWhen SATORI TENDO (Winter Break) leaves the court for the first time, the substituting player's DEF Technique increases by 15% for 1 turns, and the next 1 receives are guaranteed to not lose points and to be Critical",false],["S3","UNORTHODOX STYLE",-2.2,"At the start of the match, SATORI TENDO (Winter Break)'s Awareness increases by 50%; when SATORI TENDO (Winter Break) makes a Critical play, Awareness decreases by 10%, Block stat increases by 5%, up to 6 stacks;\\nWhen SATORI TENDO (Winter Break) makes a Critical play, power increases by 65% of corresponding stat; when not making a Critical play, power decreases by 85% of corresponding stat;\\nWhen your players cast Ultimates, the casting player gains 1 stack(s) of [Multiplicative Effect]; when [Multiplicative Effect] stacks equal 2, remove all [Multiplicative Effect] stacks, that player's ATK Technique and DEF Technique increase by 15%, lasting 2 turns, your Team Morale increases by 10 points",false],["S4","TOWERING BLOCKADE",-1.9,"SATORI TENDO (Winter Break) performs a Block with 300% of his Block stat; each time an Ultimate is cast, Ultimate power increases by 20% of Block stat, maximum cooldown increases by 2 net crossing(s)",true],["S1","INSTINCT BLOCK",-0.3,"SATORI TENDO (Winter Break)'s Block stat increases by 18%;\\nSATORI TENDO (Winter Break) uses Awareness for Critical performance calculations in defensive actions;\\nAt the start of the match, SATORI TENDO (Winter Break)'s Reflex decreases to 0%, for every 1% Reflex reduced this way, SATORI TENDO (Winter Break)'s Spirit increases by 2%",false]],"id":5601,"ai":5103,"al":[[5103,-5.1]],"mid":225601,"mv":-0.4},{"n":"Tetsuro Kuroo (School Flag)","r":["Pos 3, geht nach Rallye 1 raus","Pos 3, out after rally 1"],"s":null,"a":"Takanobu Aone (Blazing Beach)","c":-7.7,"m":["",""],"mem":"Strength Boost: SHOYO HINATA (Sakura) (SP)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-7.6,"Increases your players' Strength and Spirit by 50% of TETSURO KUROO (School Flag)'s corresponding stats, up to 60%; when [MAINTAIN] Buff is at least 2 stacks, TETSURO KUROO (School Flag)'s offensive plays are guaranteed to be Critical, and his Strength increases by 60%",false],["S3","LEADERSHIP",-2,"When a player with a Receive skill on your side touches the ball, each stack of [MAINTAIN] Buff increases their Attack Technique and Defense Technique by 4%, for 2 net crossings; when [MAINTAIN] Buff is at least 4 stacks, TETSURO KUROO (School Flag)'s defensive plays are guaranteed to be Critical, and his Spirit increases by 40%; when [MAINTAIN] Buff is at least 6 stacks, if your team's Save result is PERFECT, increases your players' Attack Technique and Defense Technique by 15%, for 1 round(s); TETSURO KUROO (School Flag) gains a skill: TETSURO KUROO (School Flag) performs a Save with 350% of his Save stat, cooldown 6 net crossings",false],["S4","SKILLED BLOCK",-0.5,"TETSURO KUROO (School Flag) performs a Block with 340% of his Block stat; when TETSURO KUROO (School Flag)'s block result is not PERFECT, the cooldown of [SKILLED BLOCK] is reset, and the power of his next Block increases by 60% of Block stat",true],["S2","STEADFAST RECEIVE",-0.3,"TETSURO KUROO (School Flag) performs a Receive with 180% of his Receive stat; while TETSURO KUROO (School Flag) is on the court, when your team's Receive or Save result is PERFECT, increases your players' SET stat by 2000 points, for 1 round(s)",false]],"id":6001,"ai":5203,"al":[[5203,-7.7]],"mid":225001,"mv":-1.4},{"n":"Yutaka Obara","r":["Pos 4, geht nach Rallye 1 raus","Pos 4, out after rally 1"],"s":null,"a":"Takanobu Aone (Blazing Beach)","c":-1.5,"m":["",""],"mem":null,"ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":1512,"ai":5203,"al":[[5203,-1.5]]},{"n":"Kanji Koganegawa (Practice)","r":["Pos 5, ganzes Match","Pos 5, whole match"],"s":null,"a":"Kaname Moniwa","c":-0.1,"m":["",""],"mem":null,"ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":1557,"ai":1502,"al":[[1502,-0.1]]},{"n":"Kenjiro Shirabu (Blazing Beach)","r":["Pos 6, geht nach Rallye 1 raus","Pos 6, out after rally 1"],"s":0.1,"a":"Takanobu Aone (Blazing Beach)","c":-3.6,"m":["",""],"mem":"Set & Strength Boost: KENJIRO SHIRABU (Blazing Beach) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-7.7,"When your side has gained a total of 600 Team Morale, KENJIRO SHIRABU (Blazing Beach)'s Strength increases by 100%; when [HIGH-LEVEL COORDINATION] makes your side exit [Team Morale Awakening], your players' Strength increases by 40% and Spirit by 40% until your side next enters [Team Morale Awakening]",false],["S3","HIGH-LEVEL COORDINATION",-3.3,"While your side is in [Team Morale Awakening] and KENJIRO SHIRABU (Blazing Beach) casts [FOCUSED SET], your players' Awareness increases by 110% and Strength by 225% for 2 net crossings, and your side exits [Team Morale Awakening] after the spike resolves; while he is on court and your side is not in [Team Morale Awakening], your players' Strength increases by 25%, after your side accumulates 600 Team Morale their Strength gains an additional 40%, and after accumulating 1200 Team Morale it gains an additional 55%",false],["S4","FOCUSED SET",-3.2,"KENJIRO SHIRABU (Blazing Beach) performs a Set with power equal to 310% of his Set stat; while your side is in [Team Morale Awakening], your next Power Spike's power increases by 225% of the spiking player's Power Attack stat; while your side is not in [Team Morale Awakening], [FOCUSED SET]'s cooldown drops by 4 net crossings",true]],"id":5205,"ai":5203,"al":[[5203,-3.6]],"mid":235205,"mv":0},{"n":"Haruki Komi (School Festival)","r":["Libero (für S)","Libero (for S)"],"s":7.6,"a":"Yu Nishinoya (Jazz)","c":-12.8,"m":["",""],"mem":"Receive Boost: HARUKI KOMI (SSR)","ma":true,"alts":[["Receive & Touch Power Boost: HARUKI KOMI (School Festival) (SP)",0.1],["Receive Boost: YU NISHINOYA (Jazz) (SP)",0],["Receive & Spirit Boost: MORISUKE YAKU (Fireworks Festival) (SP)",-0.5]],"rmin":4,"rmax":6,"sk":[["R4","",-10.2,"When HARUKI KOMI (School Festival) touches the ball, the power of the next spiker increases by 200% of the corresponding stat, lasting for 1 round; when HARUKI KOMI (School Festival) touches the ball, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, the power of the touch increases by 200% of the corresponding stat.",false],["S1","SMOOTH OPERATOR",-5.7,"For every 1 player on your side with the skill tag, \"Team Morale,\" your team's Morale increases by 10 points, and HARUKI KOMI (School Festival)'s Receive and Save Stats increase by 7%, up to 42%, lasting for 1 round; when there are more than 3 players on your side with the skill tag \"Team Morale,\" HARUKI KOMI (School Festival)'s Receives are guaranteed to be Critical.",false],["S4","DEFENSIVE SPECIALIST",-5.2,"HARUKI KOMI (School Festival) performs a Receive with 310% of his Receive stat; if the opponent performed a Power Spike, the power of this Receive increases by 120% of his Receive stat; if the opponent performed a Quick Spike, the power of this Receive increases by 60% of his Receive stat.",true],["S3","HYPED UP",-2.4,"While HARUKI KOMI (School Festival) is on the court and your side exits the [Team Morale Awakening] state, the cooldown of DEFENSIVE SPECIALIST is reset; HARUKI KOMI (School Festival)'s Receive stat increases by 30%, lasting until HARUKI KOMI (School Festival)'s next Receive; while HARUKI KOMI (School Festival) is on the court and your side is in the [Team Morale Awakening] state, DEFENSIVE SPECIALIST does not enter cooldown after being cast, and HARUKI KOMI (School Festival)'s Defense Technique increases by 15%; while HARUKI KOMI (School Festival) is on the court, at the end of the round, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, HARUKI KOMI (School Festival)'s Spirit increases by 30%, up to 180%.",false],["R2","",-1.7,"When your side is in the [Team Morale Awakening] state, HARUKI KOMI (School Festival)'s Receive stat increases by 2000 points. If your opponent is also in the [Team Morale Awakening] state, his Receive stat increases by another 1000 points; if HARUKI KOMI (School Festival) performs a PERFECT Save, the next spiker's Power Attack stat increases by 2000 points, lasting for 1 round.",false]],"id":5507,"ai":5903,"al":[[5903,-12.8]],"mid":241711,"mv":-2.8},{"n":"Lev Haiba (Term-End)","r":["kommt nach Rallye 4 auf Pos 2","comes in on pos 2 after rally 4"],"s":null,"a":"Atsumu Miya (Winter Break)","c":-4.5,"m":["",""],"mem":"Receive/Quick Spike Boost: LEV HAIBA (SSR)","ma":true,"alts":[["Block & Quick ATK Boost: KEI TSUKISHIMA (Halloween) (SP)",-0.2],["Block Boost: SACHIRO HIRUGAMI (UR)",-0.2],["Block Boost: TAKANOBU AONE (After-School) (SP)",-0.3],["Block & DEF Technique Boost: TETSURO KUROO (Fireworks Festival) (SP)",-0.3],["Block & Quick ATK Boost: SACHIRO HIRUGAMI (Winter Sports) (SP)",-0.3],["Block Boost: TATSUKI WASHIO (SSR)",-0.4]],"rmin":4,"rmax":6,"sk":[["R4","",-8,"When your players with [Scoring Ace] touch the ball, each PERFECT touch by your team this round increases its power by 20% of the corresponding stats, up to 300% maximum, lasting 2 net crossings; for every 1 point your team scores, players with [Scoring Ace] have their Strength and Spirit increased by 5%, up to a maximum of 50%",false],["R2","",-1.6,"Your players with [Scoring Ace] have their Basic Stats increased by 15%; when LEV HAIBA (Term-End) has [Scoring Ace], his Basic Stats are additionally increased by 15%; at the end of each round, players with [Scoring Ace] recover 5 Stamina",false],["S3","ACE RESERVE",-0.6,"At match start, LEV HAIBA (Term-End) gains [Scoring Ace]; when your players gain [Scoring Ace], that player's next 2 touches have their power increased by 60% of corresponding stats; LEV HAIBA (Term-End)'s stats increase by 50% of that of the player with [Scoring Ace] (up to 2000 points for Basic Stats, 100% for Awareness, Reflex, Strength, Spirit, and 20% for ATK and DEF Techniques)",false]],"id":5802,"ai":5602,"al":[[5602,-4.5]],"mid":221311,"mv":-0.3},{"n":"Sachiro Hirugami (Winter Sports)","r":["kommt nach Rallye 1 auf Pos 3","comes in on pos 3 after rally 1"],"s":3.9,"a":"Kenma Kozume (Term-End)","c":-14.3,"m":["",""],"mem":"Block Boost: TAKANOBU AONE (After-School) (SP)","ma":true,"alts":[["Attack Boost: TETSURO KUROO (Practice) (SSR)",0],["Block Boost: TATSUKI WASHIO (SSR)",-0.2]],"rmin":5,"rmax":6,"sk":[["S3","UNWAVERING BLOCK",-14.4,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-12.9,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S4","UNASSAILABLE WALL",-3.6,"SACHIRO HIRUGAMI (Winter Sports) performs a Block with 335% Block stat power; when the opponent performs a Critical Spike, SACHIRO HIRUGAMI (Winter Sports)'s Reflex increases by 100%.",true],["S1","STRESSFUL BLOCK",-3,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false]],"id":5702,"ai":5801,"al":[[5801,-14.3]],"mid":225103,"mv":-1.5},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 1 auf Pos 4","comes in on pos 4 after rally 1"],"s":2.2,"a":"Atsumu Miya (Winter Break)","c":-14.3,"m":["",""],"mem":"Set Boost: KEIJI AKAASHI (SSR)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-16.7,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-11.7,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-6,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false],["S4","SYNCHRONIZED PASS",-3.9,"TORU OIKAWA (School Festival) performs a Set with 320% of his Set stat; opponent's back row players' Receive stat decreases by 20% for 2 net crossings; when your side's spiking player is in the [Inspired] state, opponent's front row players' Block stat decreases by 20% for 2 net crossings; when used for the first time each game, your side gains 5 stacks of [Attack Tempo]",true],["R2","",-1.3,"TORU OIKAWA (School Festival)'s Strength increases by 20%; TORU OIKAWA (School Festival) always performs exceptionally when touching the ball; when your side's players perform exceptionally, [SYNCHRONIZED PASS]'s cooldown time decreases by 1 net crossings; for every 1 stacks of [Attack Tempo] your side has gained, your side's setters' Set stats and Serve stats increase by 2% when touching the ball, up to 20%, lasting 2 net crossings",false]],"id":5501,"ai":5602,"al":[[5602,-14.3]],"mid":231705,"mv":-2.5},{"n":"Koshi Sugawara (Winter Sports)","r":["kommt nach Rallye 1 auf Pos 6","comes in on pos 6 after rally 1"],"s":2.1,"a":"Atsumu Miya (Winter Break)","c":-18.3,"m":["",""],"mem":"Set Boost: KENJIRO SHIRABU (SSR)","ma":true,"alts":[["Set Boost: KEIJI AKAASHI (SSR)",-0.1],["Set & Strength & Team Morale Boost: KOSHI SUGAWARA (Winter Sports) (SP)",-0.3]],"rmin":4,"rmax":6,"sk":[["S3","STRONG-WILLED",-14.5,"While KOSHI SUGAWARA (Winter Sports) is on the court, when a player on your side uses a ball-touching skill, 2 stack(s) of KOSHI SUGAWARA (Winter Sports)'s [Cooperation] Buff is consumed, and the player's Attack and Defense Technique increase by 4%, up to a maximum of 40%. At the end of each round, for every 1 stack(s) of the [Cooperation] Buff consumed by KOSHI SUGAWARA (Winter Sports) in that round, players on your side recover 1 Stamina and their Basic stats increase by 3% for 1 round(s).",false],["S1","COURT AWARENESS",-11.6,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, the Stamina of players on your side decreases by 20% of their current Stamina; for every 10 Stamina lost by your players, KOSHI SUGAWARA (Winter Sports) gains 1 stack(s) of the [Cooperation] Buff, each stack increasing Set and Serve attributes by 1.5%, up to a maximum of 20 stacks.",false],["R4","",-9.5,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, for every 1 points that your players' current Stamina is below their maximum Stamina, that player’s Basic stats increase by 0.5%, up to a maximum of 30%, for 1 round. When KOSHI SUGAWARA (Winter Sports) first enters the game, his Stamina decreases by 24 points, and his Serve and Set stats increase by 2000 points. At the end of each round, if KOSHI SUGAWARA (Winter Sports) is on the court, players on your side with less than 40 Stamina recover 10 Stamina.",false],["R2","",-9.2,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round: If KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, his Set stat increases by 1500 points for 1 round, and he gains 4 stacks of the [Cooperation] Buff; if KOSHI SUGAWARA (Winter Sports)'s stamina is below 60, he additionally gains 2 stacks of the [Cooperation] Buff; if the total stamina of your players on the court is below 540, your players' Attack Technique and Defense Technique increase by 20% for 1 round; when KOSHI SUGAWARA (Winter Sports) uses [DISRUPTIVE SERVE], it is guaranteed to be Critical, and the effect of [DISRUPTIVE SERVE] which reduces the opposing receiver's Basic stats lasts for 1 round.",false],["S4","CAREFUL SET",-5.4,"KOSHI SUGAWARA (Winter Sports) performs a Set with 320% of his Set stat. The Stamina of players on your side decreases by 10% of their current Stamina. For every 1 Stamina lost by the player who spikes the ball in this way, their Attack Technique increases by 2% for 2 net crossings. When KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, this Set and Spike are guaranteed to be Critical. If the player who spikes the ball has less than 40 Stamina, the power of this Spike increases by 150% of the corresponding stat.",true]],"id":5704,"ai":5602,"al":[[5602,-18.3]],"mid":231610,"mv":-1.6},{"n":"Akira Kunimi (Sports Festival)","r":["nur Bank","bench only"],"s":null,"a":"Shinsuke Kita","c":-4,"m":["",""],"mem":null,"ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-2.8,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1.1,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":2701,"al":[[2701,-4]]},{"n":"Tadashi Yamaguchi (Halloween)","r":["nur Bank","bench only"],"s":null,"a":"Shinsuke Kita","c":-3.7,"m":["",""],"mem":null,"ma":false,"alts":[],"rmin":2,"rmax":6,"sk":[["R2","",-3.7,"When TADASHI YAMAGUCHI (Halloween)'s Serve skill is not on cooldown (can be from the bench), your players' Attack Technique and Defense Technique increase by 10%; when more than 10 stacks of [Effort] are consumed, TADASHI YAMAGUCHI (Halloween)'s Strength increases by 200%.",false]],"id":6102,"ai":2701,"al":[[2701,-3.7]]}],"subv":[["Strength",210,-11.8],["AtkTech",42,-2.3],["PowerPct",12,-2],["Spirit",156,-1.5],["PowerFlat",12,-1.3],["DefTech",60,-1.3],["ReceivePct",6,-0.2],["BlockPct",30,-0.1]],"subV":28},"b_jp_b":{"score":509.3,"spec":"quick 5","opp":"Block","intro":[[],[]],"rows":[{"n":"Kotaro Bokuto (School Festival)","r":["Pos 1, ganzes Match","Pos 1, whole match"],"s":84.3,"a":"Aran Ojiro (Winter Sports)","c":-53.5,"m":["",""],"mem":"Overall Offense Boost: KOTARO BOKUTO (Blazing Beach) (SP)","ma":true,"alts":[["ATK Technique & Strength Boost: KOTARO BOKUTO (School Festival) (SP)",-0.4]],"rmin":6,"rmax":6,"sk":[["R4","",-42.4,"If your side is in the [Team Morale Awakening] state, when KOTARO BOKUTO (School Festival) spikes the ball, the power of the spike increases by 100% of his Power Attack stat, up to 1000%, lasting until KOTARO BOKUTO (School Festival) leaves the court or your side exits the [Team Morale Awakening] state; at the start of the round, if KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, all players on the court randomly have 1 stack of a Debuff removed.",false],["R2","",-29.7,"While KOTARO BOKUTO (School Festival) is on the court and your side is in the [Team Morale Awakening] state, the Basic Stats of both sides' players increase by 40%, KOTARO BOKUTO (School Festival)'s skills do not go on cooldown, and his strength increases by 40%; after your side exits the [Team Morale Awakening] state, at the start of the next round, if KOTARO BOKUTO (School Festival) is on the court, your team's Morale increases by 120 points.",false],["S3","ACE'S SPIRIT",-28,"While KOTARO BOKUTO (School Festival) is on the court, both teams' Morale increases by 60 points at the start of the round; while KOTARO BOKUTO (School Festival) is on the court and your side enters the [Team Morale Awakening] state, the opponent also enters the [Team Morale Awakening] state; while KOTARO BOKUTO (School Festival) is on the court, at the end of each round, if your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival) Strength increases by 20%, up to 200%, lasting until your side exits the [Team Morale Awakening] state.",false],["S4","HIGH SPIRITS SPIKE",-22.2,"KOTARO BOKUTO (School Festival) performs a Power Spike with 330% of his Power Attack stat; if your side is in the [Team Morale Awakening] state, the power of the spike increases by 100% of his Power Attack stat.",true],["S1","FIRED UP",-20.4,"While KOTARO BOKUTO (School Festival) is on the court, for every 10 points of Morale your side gains, KOTARO BOKUTO (School Festival)'s Power Attack increases by 50 points, up to a maximum of 20000 points; when your side is in the [Team Morale Awakening] state, KOTARO BOKUTO (School Festival)'s Awareness increases by 100%; while KOTARO BOKUTO (School Festival) is on the court, the effect of your [Team Morale Awakening] status is modified to: increase the Basic Stats of players on the court by 30%, lasting until KOTARO BOKUTO (School Festival) leaves the court.",false],["S2","OUTSTANDING SERVE",-6,"KOTARO BOKUTO (School Festival) performs a Serve with 180% of his Serve stat; when both sides are in the [Team Morale Awakening] state, the power of this serve increases by an additional 200% of his Serve stat, and the Ultimate cooldown of both sides' players is reduced by 2 net crossings.",false]],"id":5505,"ai":5703,"al":[[5703,-53.5]],"mid":215201,"mv":-16.2},{"n":"Sachiro Hirugami (Winter Sports)","r":["Pos 2, ganzes Match","Pos 2, whole match"],"s":0.3,"a":"Lev Haiba (Term-End)","c":-11.6,"m":["",""],"mem":"Block Boost: TATSUKI WASHIO (SSR)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["S3","UNWAVERING BLOCK",-13.3,"When SACHIRO HIRUGAMI (Winter Sports) is on the court, when your players touch the ball, gain 1 stack(s) of [Role Swap], each stack increases SACHIRO HIRUGAMI (Winter Sports)'s Block stats by 5%;\\nAt the end of each turn, consume all [Role Swaps], and every 1 stack(s) consumed increases your players' ATK Technique and DEF Technique by 5.5%, stacking up to 60%;\\nAt the start of the match, [UNASSAILABLE WALL]'s cooldown duration decreases by 2 net crossing(s).",false],["R4","",-10.6,"When SACHIRO HIRUGAMI (Winter Sports) participates in multi-player blocks, your players with Block skills have their Basic Stats increased by 20%, and front row players' Block stats and Quick ATK stats increase by 2000 points, lasting 1 turn(s);\\nFor every 1 stack(s) of [Role Swap] consumed, your players' Reflex increases by 10% and Spirit increases by 6%, lasting 1 turn(s).",false],["S4","UNASSAILABLE WALL",-2.3,"SACHIRO HIRUGAMI (Winter Sports) performs a Block with 335% Block stat power; when the opponent performs a Critical Spike, SACHIRO HIRUGAMI (Winter Sports)'s Reflex increases by 100%.",true],["S1","STRESSFUL BLOCK",-2.1,"At the start of each turn, SACHIRO HIRUGAMI (Winter Sports)'s Block power increases by 10% of Block stats, stacking up to 6 time(s);\\nWhen SACHIRO HIRUGAMI (Winter Sports) is on the court, at the start of each turn, if your players' Block Ultimate cooldown duration exceeds 8 net crossing(s), that player's Ultimate cooldown durations decrease by 4; if your players' Block Ultimate cooldown duration is less than 8 net crossing(s), that player's Basic Stats increase by 15%.",false]],"id":5702,"ai":5802,"al":[[5802,-11.6]],"mid":221702,"mv":0},{"n":"Satori Tendo (Winter Break)","r":["Pos 3, geht nach Rallye 3 raus","Pos 3, out after rally 3"],"s":0.3,"a":"Aran Ojiro (Winter Sports)","c":-4.9,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R4","",-5.3,"When SATORI TENDO (Winter Break) is on the court, when your players cast Ultimates, your on-court players' base stats increase by 1%, up to 20 stacks, lasting 1 sets;\\nWhen SATORI TENDO (Winter Break) leaves the court for the first time, the substituting player's DEF Technique increases by 15% for 1 turns, and the next 1 receives are guaranteed to not lose points and to be Critical",false],["S4","TOWERING BLOCKADE",-2.2,"SATORI TENDO (Winter Break) performs a Block with 300% of his Block stat; each time an Ultimate is cast, Ultimate power increases by 20% of Block stat, maximum cooldown increases by 2 net crossing(s)",true],["S3","UNORTHODOX STYLE",-1.4,"At the start of the match, SATORI TENDO (Winter Break)'s Awareness increases by 50%; when SATORI TENDO (Winter Break) makes a Critical play, Awareness decreases by 10%, Block stat increases by 5%, up to 6 stacks;\\nWhen SATORI TENDO (Winter Break) makes a Critical play, power increases by 65% of corresponding stat; when not making a Critical play, power decreases by 85% of corresponding stat;\\nWhen your players cast Ultimates, the casting player gains 1 stack(s) of [Multiplicative Effect]; when [Multiplicative Effect] stacks equal 2, remove all [Multiplicative Effect] stacks, that player's ATK Technique and DEF Technique increase by 15%, lasting 2 turns, your Team Morale increases by 10 points",false]],"id":5601,"ai":5703,"al":[[5703,-4.9]],"mid":221605,"mv":-0.1},{"n":"Osamu Miya (Winter Break)","r":["Pos 4, geht nach Rallye 1 raus","Pos 4, out after rally 1"],"s":null,"a":"Tobio Kageyama (Jazz)","c":-3.6,"m":["",""],"mem":"Receive/Power Attack Boost: DAICHI SAWAMURA (SSR)","ma":true,"alts":[],"rmin":1,"rmax":6,"sk":[["S2","MASTERFUL SET",-0.5,"OSAMU MIYA (Winter Break) performs a Set with 150% of his Set stat; when OSAMU MIYA (Winter Break) is on the court, when your players cast Set skills, [MASTERFUL SET] power increases by 50% of Set stat, up to 250%",false]],"id":5603,"ai":5902,"al":[[5902,-3.6]],"mid":251101,"mv":-1},{"n":"Atsumu Miya (Winter Break)","r":["Pos 5, geht nach Rallye 1 raus","Pos 5, out after rally 1"],"s":null,"a":"Tobio Kageyama (Jazz)","c":-2.9,"m":["",""],"mem":"Set & ATK Boost: ATSUMU MIYA (Winter Break) (SP)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[["S4","PRECISELY GUIDED SET",-1.1,"ATSUMU MIYA (Winter Break) performs a Set with 320% of his Set stat; when ATSUMU MIYA (Winter Break)'s ATK Technique is not less than 40%, guarantees the next set is Critical",true]],"id":5602,"ai":5902,"al":[[5902,-2.9]],"mid":235602,"mv":0},{"n":"Korai Hoshiumi (Winter Sports)","r":["Pos 6, ganzes Match","Pos 6, whole match"],"s":null,"a":"Yuji Terushima (Fireworks Festival)","c":-4,"m":["",""],"mem":"ATK & DEF Boost: KORAI HOSHIUMI (Winter Sports) (SP)","ma":false,"alts":[],"rmin":1,"rmax":6,"sk":[],"id":5701,"ai":5306,"al":[[5306,-4]],"mid":215701,"mv":0},{"n":"Haruki Komi (School Festival)","r":["Libero (für WS)","Libero (for WS)"],"s":8.5,"a":"Yu Nishinoya (Jazz)","c":-10.8,"m":["",""],"mem":"Receive & Touch Power Boost: HARUKI KOMI (School Festival) (SP)","ma":true,"alts":[["Receive Boost: HARUKI KOMI (SSR)",0],["Receive Boost: YU NISHINOYA (Jazz) (SP)",-0.1]],"rmin":4,"rmax":6,"sk":[["R4","",-10.7,"When HARUKI KOMI (School Festival) touches the ball, the power of the next spiker increases by 200% of the corresponding stat, lasting for 1 round; when HARUKI KOMI (School Festival) touches the ball, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, the power of the touch increases by 200% of the corresponding stat.",false],["S4","DEFENSIVE SPECIALIST",-5.7,"HARUKI KOMI (School Festival) performs a Receive with 310% of his Receive stat; if the opponent performed a Power Spike, the power of this Receive increases by 120% of his Receive stat; if the opponent performed a Quick Spike, the power of this Receive increases by 60% of his Receive stat.",true],["S3","HYPED UP",-2.8,"While HARUKI KOMI (School Festival) is on the court and your side exits the [Team Morale Awakening] state, the cooldown of DEFENSIVE SPECIALIST is reset; HARUKI KOMI (School Festival)'s Receive stat increases by 30%, lasting until HARUKI KOMI (School Festival)'s next Receive; while HARUKI KOMI (School Festival) is on the court and your side is in the [Team Morale Awakening] state, DEFENSIVE SPECIALIST does not enter cooldown after being cast, and HARUKI KOMI (School Festival)'s Defense Technique increases by 15%; while HARUKI KOMI (School Festival) is on the court, at the end of the round, if your side is in the [Team Morale Awakening] state or has entered the [Team Morale Awakening] state this round, HARUKI KOMI (School Festival)'s Spirit increases by 30%, up to 180%.",false],["S1","SMOOTH OPERATOR",-2.5,"For every 1 player on your side with the skill tag, \"Team Morale,\" your team's Morale increases by 10 points, and HARUKI KOMI (School Festival)'s Receive and Save Stats increase by 7%, up to 42%, lasting for 1 round; when there are more than 3 players on your side with the skill tag \"Team Morale,\" HARUKI KOMI (School Festival)'s Receives are guaranteed to be Critical.",false],["R2","",-1.2,"When your side is in the [Team Morale Awakening] state, HARUKI KOMI (School Festival)'s Receive stat increases by 2000 points. If your opponent is also in the [Team Morale Awakening] state, his Receive stat increases by another 1000 points; if HARUKI KOMI (School Festival) performs a PERFECT Save, the next spiker's Power Attack stat increases by 2000 points, lasting for 1 round.",false]],"id":5507,"ai":5903,"al":[[5903,-10.8]],"mid":245507,"mv":-2.5},{"n":"Tetsuro Kuroo (Fireworks Festival)","r":["kommt nach Rallye 3 auf Pos 3","comes in on pos 3 after rally 3"],"s":3.4,"a":"Tetsuro Kuroo (School Flag)","c":-9.2,"m":["",""],"mem":"Block Boost: SATORI TENDO (SSR)","ma":true,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-6.7,"When TETSURO KUROO (Fireworks Festival) touches the ball, your side's next spiker's Power ATK/Quick ATK stats increase by 20% of TETSURO KUROO (Fireworks Festival)'s Block stats, up to 1600 points. When the spiker is in the back row, ATK Technique increases by 20% for 2 net crossing(s)",false],["S3","FLAWLESS PLAYER",-6.2,"When TETSURO KUROO (Fireworks Festival) touches the ball, TETSURO KUROO (Fireworks Festival)'s Reflex and Spirit increase; Reflex increases by 50% of each other player's Reflex in the same row, up to 100%, Spirit increases by 50% of each other player's Spirit in the same row, up to 100%;\\nWhen TETSURO KUROO (Fireworks Festival) is in the front row, your side's players' ATK Technique increases by 20%, TETSURO KUROO (Fireworks Festival)'s Block power increases by 45% of his Block stat;\\nWhen TETSURO KUROO (Fireworks Festival) is in the back row, your side's players' DEF Technique increases by 20%, TETSURO KUROO (Fireworks Festival)'s Receive power increases by 45% of his Receive stat",false],["S4","DISGUSTING BLOCK",-3.7,"TETSURO KUROO (Fireworks Festival) performs a Block with 360% of his Block stat; if this Block result is not PERFECT but does not lose the point, your side's next Receive will not lose the point; if this Block result is PERFECT, your side's players' Basic Stats increase by 15%, lasting for 8 net crossing(s)",true],["S1","COMMANDER",-0.3,"While TETSURO KUROO (Fireworks Festival) is on the court, players in the same row gain 30% Spirit; when TETSURO KUROO (Fireworks Festival) touches the ball, your side's next action of the same type gains power equal to 40% of the acting player's corresponding stat; when TETSURO KUROO (Fireworks Festival) touches the ball with a Critical hit, applies [Enrage] to 1 random players on the opponent's court (Power ATK/Quick ATK stats reduced by 10%)",false]],"id":5302,"ai":6001,"al":[[6001,-9.2]],"mid":221605,"mv":-1.7},{"n":"Toru Oikawa (School Festival)","r":["kommt nach Rallye 1 auf Pos 4","comes in on pos 4 after rally 1"],"s":1.7,"a":"Lev Haiba (Term-End)","c":-20.6,"m":["",""],"mem":"Set Boost: KEIJI AKAASHI (SSR)","ma":true,"alts":[["Set & Strength & Team Morale Boost: KOSHI SUGAWARA (Winter Sports) (SP)",-0.1],["Set Boost: KENJIRO SHIRABU (SSR)",-0.3]],"rmin":4,"rmax":6,"sk":[["R4","",-18.6,"TORU OIKAWA (School Festival)'s Strength increases by 40%; [Inspired] players have their offensive stats (Power ATK/Quick ATK/Set/Serve/Awareness/Strength/ATK Technique) increased by 50% of TORU OIKAWA (School Festival)'s corresponding stats, with base stats capped at 1500 points, Strength capped at 100%, and ATK Technique capped at 10%",false],["S1","100% PERFORMANCE",-12.6,"TORU OIKAWA (School Festival)'s Set stat increases by 16%; at round start, the player diagonal to TORU OIKAWA (School Festival) becomes [Inspired] until they leave the court; while [Inspired], the player's Awareness increases by 30%, Reflex increases by 30%, Basic Stats increase by 30%, and when touching the ball, your side gains 1 stack(s) of [Attack Tempo], each stack increases your side's on-court players' Awareness by 1%, up to 10 stacks; while TORU OIKAWA (School Festival) is on the court, when your side's players use ultimates, gain 1 stack(s) of [Attack Tempo]",false],["S3","VICTORIOUS CONTROL TOWER",-6.4,"While TORU OIKAWA (School Festival) is on the court, when your side's players spike, if [Attack Tempo] is not less than 6 stacks, consumes all [Attack Tempo] stacks and TORU OIKAWA (School Festival) gains 1 stack(s) of [Leading], up to 4 stacks; for every 1 stack(s) of [Attack Tempo] consumed, this spike's power increases by 20% of the spiking player's Power ATK/Quick ATK stat; each stack of [Leading] increases your side's players' Awareness: stack 1: 40%, stack 2: 30%, stack 3: 20%, stack 4: 10%; each stack of [Leading] increases TORU OIKAWA (School Festival)'s Strength by 15%, up to 60%; when [Leading] stacks reach 4, if a [Inspired] player scores, it resets TORU OIKAWA (School Festival)'s skill cooldowns",false],["S4","SYNCHRONIZED PASS",-4.6,"TORU OIKAWA (School Festival) performs a Set with 320% of his Set stat; opponent's back row players' Receive stat decreases by 20% for 2 net crossings; when your side's spiking player is in the [Inspired] state, opponent's front row players' Block stat decreases by 20% for 2 net crossings; when used for the first time each game, your side gains 5 stacks of [Attack Tempo]",true],["R2","",-2.7,"TORU OIKAWA (School Festival)'s Strength increases by 20%; TORU OIKAWA (School Festival) always performs exceptionally when touching the ball; when your side's players perform exceptionally, [SYNCHRONIZED PASS]'s cooldown time decreases by 1 net crossings; for every 1 stacks of [Attack Tempo] your side has gained, your side's setters' Set stats and Serve stats increase by 2% when touching the ball, up to 20%, lasting 2 net crossings",false]],"id":5501,"ai":5802,"al":[[5802,-20.6]],"mid":231705,"mv":-2.3},{"n":"Koshi Sugawara (Winter Sports)","r":["kommt nach Rallye 1 auf Pos 5","comes in on pos 5 after rally 1"],"s":1.4,"a":"Lev Haiba (Term-End)","c":-15.1,"m":["",""],"mem":"Set Boost: KENJIRO SHIRABU (SSR)","ma":true,"alts":[["Set Boost: KEIJI AKAASHI (SSR)",-0.2],["Set & Strength & Team Morale Boost: KOSHI SUGAWARA (Winter Sports) (SP)",-0.4]],"rmin":4,"rmax":6,"sk":[["S3","STRONG-WILLED",-13.8,"While KOSHI SUGAWARA (Winter Sports) is on the court, when a player on your side uses a ball-touching skill, 2 stack(s) of KOSHI SUGAWARA (Winter Sports)'s [Cooperation] Buff is consumed, and the player's Attack and Defense Technique increase by 4%, up to a maximum of 40%. At the end of each round, for every 1 stack(s) of the [Cooperation] Buff consumed by KOSHI SUGAWARA (Winter Sports) in that round, players on your side recover 1 Stamina and their Basic stats increase by 3% for 1 round(s).",false],["R4","",-10.1,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, for every 1 points that your players' current Stamina is below their maximum Stamina, that player’s Basic stats increase by 0.5%, up to a maximum of 30%, for 1 round. When KOSHI SUGAWARA (Winter Sports) first enters the game, his Stamina decreases by 24 points, and his Serve and Set stats increase by 2000 points. At the end of each round, if KOSHI SUGAWARA (Winter Sports) is on the court, players on your side with less than 40 Stamina recover 10 Stamina.",false],["S1","COURT AWARENESS",-9.9,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round, the Stamina of players on your side decreases by 20% of their current Stamina; for every 10 Stamina lost by your players, KOSHI SUGAWARA (Winter Sports) gains 1 stack(s) of the [Cooperation] Buff, each stack increasing Set and Serve attributes by 1.5%, up to a maximum of 20 stacks.",false],["R2","",-8.6,"While KOSHI SUGAWARA (Winter Sports) is on the court, at the start of each round: If KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, his Set stat increases by 1500 points for 1 round, and he gains 4 stacks of the [Cooperation] Buff; if KOSHI SUGAWARA (Winter Sports)'s stamina is below 60, he additionally gains 2 stacks of the [Cooperation] Buff; if the total stamina of your players on the court is below 540, your players' Attack Technique and Defense Technique increase by 20% for 1 round; when KOSHI SUGAWARA (Winter Sports) uses [DISRUPTIVE SERVE], it is guaranteed to be Critical, and the effect of [DISRUPTIVE SERVE] which reduces the opposing receiver's Basic stats lasts for 1 round.",false],["S4","CAREFUL SET",-4.6,"KOSHI SUGAWARA (Winter Sports) performs a Set with 320% of his Set stat. The Stamina of players on your side decreases by 10% of their current Stamina. For every 1 Stamina lost by the player who spikes the ball in this way, their Attack Technique increases by 2% for 2 net crossings. When KOSHI SUGAWARA (Winter Sports)'s Stamina is below 80, this Set and Spike are guaranteed to be Critical. If the player who spikes the ball has less than 40 Stamina, the power of this Spike increases by 150% of the corresponding stat.",true]],"id":5704,"ai":5802,"al":[[5802,-15.1]],"mid":231610,"mv":-1.9},{"n":"Akira Kunimi (Sports Festival)","r":["nur Bank","bench only"],"s":null,"a":"Yuji Terushima (Fireworks Festival)","c":-3.6,"m":["",""],"mem":"ATK & Stamina Boost: AKIRA KUNIMI (Sports Festival) (SP)","ma":false,"alts":[],"rmin":4,"rmax":6,"sk":[["R2","",-2.7,"[FULL POTENTIAL] condition modified: \"When AKIRA KUNIMI (Sports Festival) recovers stamina\" changed to \"While AKIRA KUNIMI (Sports Festival) is on the court, when your side's players recover stamina\"; when AKIRA KUNIMI (Sports Festival) is in the [Decisive Moment] state and uses a Spike Ultimate, your side's players recover 3 stamina points, and the player with the lowest stamina additionally recovers 8 stamina points; while AKIRA KUNIMI (Sports Festival) is on the bench, at the end of each round, your side's players recover 8 stamina points",false],["R4","",-1.2,"While AKIRA KUNIMI (Sports Festival) is in the formation, your side's players' base stats increase by 5%; while AKIRA KUNIMI (Sports Festival) is on the court, at match start, AKIRA KUNIMI (Sports Festival)'s max stamina decreases to 80 points. For every 1 max stamina points reduced this way, AKIRA KUNIMI's Strength increases by 1%, up to 120%;\\nAt the end of each round, AKIRA KUNIMI (Sports Festival)'s stamina recovers by 15 points. If AKIRA KUNIMI (Sports Festival)'s stamina is less than 40 points, additionally recover 15 stamina points",false]],"id":5401,"ai":5306,"al":[[5306,-3.6]],"mid":255401,"mv":0},{"n":"Tadashi Yamaguchi (Halloween)","r":["nur Bank","bench only"],"s":null,"a":"Yuji Terushima (Fireworks Festival)","c":-3.1,"m":["",""],"mem":null,"ma":false,"alts":[],"rmin":2,"rmax":6,"sk":[["R2","",-3.3,"When TADASHI YAMAGUCHI (Halloween)'s Serve skill is not on cooldown (can be from the bench), your players' Attack Technique and Defense Technique increase by 10%; when more than 10 stacks of [Effort] are consumed, TADASHI YAMAGUCHI (Halloween)'s Strength increases by 200%.",false]],"id":6102,"ai":5306,"al":[[5306,-3.1]]}],"subv":[["Strength",216,-17],["Spirit",120,-2.7],["PowerPct",18,-2.1],["Reflex",18,-2.1],["AtkTech",48,-2],["PowerFlat",18,-1.3],["DefTech",24,-0.4],["BlockFlat",6,-0.4]],"subV":28}};
//~X_UI.7

// kind "roster": idx is the character id; edits go to the team copy when it is in the active team (syncRoster carries them over)
const getSel = () => { const s = S.sel; if (s.kind === 'roster') return ownMembers().find(m => m.id === s.idx) || S.roster[s.idx] || (S.rdraft && S.rdraft.id === s.idx ? S.rdraft : null); if (s.kind === 'slot') return S.team.slots[s.idx]; if (s.kind === 'libero') return S.team.libero; return S.team.bench[s.idx]; };
//~X_UI.8
const LI_FOR = [['MB', 'MB'], ['WS', 'WS'], ['OP', 'OP'], ['S', 'S'], ['off', 'Aus']];
const liForOpts = T => LI_FOR.map(([v, l]) => `<option value="${v}" ${(T.liberoFor || 'MB') === v ? 'selected' : ''}>${l}</option>`).join('');
//~X_UI.9
// a bond works when all partners stand on the court (the bond 1183 needs Futakuchi AS and one more), like support.js
const bondPossible = (b, has) => b.id === 1183 ? has(5402) && b.chars.filter(has).length >= 2 : b.chars.every(has);
//~X_UI.10
const verOf = n => { const m = n.match(/\(([^)]+)\)/); return m ? m[1] : ''; };
//~X_UI.11
const MEM_COL = {attack: '#ff7a3d', quick: '#a06bff', receive: '#22b07a', block: '#3d7ef0', set: '#e0a21c', serve: '#ff5d8f', aware: '#2fb4cc', defense: '#5b6fe0', stats: '#d9a400'};
const tcase = s => String(s).replace(/\b([A-Z])([A-Z'.]+)\b/g, (_, a, b) => a + b.toLowerCase());
const splitMem = n => { const i = n.indexOf(':'); return i < 0 ? [n, ''] : [n.slice(0, i).trim(), tcase(n.slice(i + 1).trim())]; };
function memCardHtml(m, lv) {
  if (!m) return `<div class="mcard none"><div class="mi" style="--kc:#4a4a58">${HFH.ART.memIcon('stats')}</div><div class="mt"><b>Keine Memory</b><small>Tippen zum Wählen</small></div><div class="mm"><span>–</span></div></div>`;
  const k = HFH.ART.memKind(m.name), [title, owner] = splitMem(m.name);
  return `<div class="mcard r-${m.rarity.toLowerCase()}"><div class="mi" style="--kc:${MEM_COL[k]}">${HFH.ART.memIcon(k)}${HFH.ART.memPic(m)}<span class="kl">${HFH.ART.MEM_LABEL[k]}</span></div><div class="mt"><b>${esc(title)}</b><small>${esc(owner)}</small></div><div class="mm"><span>${m.pos} · ${m.rarity}</span><span class="st" aria-label="Level ${lv}">${'★'.repeat(lv)}${'☆'.repeat(Math.max(0, 5 - lv))}</span></div></div>`;
}
// memory picker card like on hfh-builder: the picture in a frame of the rarity colour, the name in a strip below
function memPickHtml(m, on) {
  const k = HFH.ART.memKind(m.name), pic = HFH.ART.memPic(m);
  return `<button type="button" class="mpc r-${m.rarity.toLowerCase()} ${on ? 'on' : ''}" data-mem="${m.id}" aria-pressed="${on}" title="${esc(m.rarity + ' · ' + m.name)}"><span class="mpp">${pic || `<span class="mpf" style="--kc:${MEM_COL[k]}">${HFH.ART.memIcon(k)}</span>`}</span><span class="mpn"><i style="--kc:${MEM_COL[k]}">${HFH.ART.memIcon(k)}</i><span>${esc(m.name)}</span></span>${on ? '<span class="mpok" aria-hidden="true">✓</span>' : ''}</button>`;
}
// ---------------------------------------------------------------- memory screen (05.11.2026)
// A tap on the memory card in the player window opens this screen: all memories of his position, his own memory first,
// with search, rarity and "Nur meine" (the memories you marked in the Team Coach, which also bring their tier along).
let memQ = '', memOwnOnly = false; const memRar = new Set();
//~X_UI.12
function memScreenHtml() {
  const p = getSel(), c = ch(p.id), own = aiOwnMems();
  const chipM = (g, v, label, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-mg="${g}" data-mv="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<div class="memscr">
    <p class="hint basic">Nur ${c.pos}-Memories passen auf ${esc(HFH.shortName(c.name))}. Ein Tipp auf eine Karte rüstet sie aus.</p>
    <div class="pk-top"><input class="pk-q mem-q" type="search" placeholder="Suche: Jazz, Block, Receive …" value="${esc(memQ)}" aria-label="Memory suchen" autocomplete="off"></div>
    <div class="chips">${own.size ? chipM('own', '1', 'Nur meine', memOwnOnly) : ''}${['SP', 'UR', 'SSR', 'SR', 'R'].map(v => chipM('rar', v, v, memRar.has(v))).join('')}</div>
    <p class="pk-count small muted" id="memCount" aria-live="polite"></p>
    <div class="mpick" id="memGrid" role="group" aria-label="Memory wählen"></div>
  </div>`;
}
function bindMemScreen(root) {
  const p = getSel(), c = ch(p.id), grid = root.querySelector('#memGrid'), count = root.querySelector('#memCount');
  const draw = () => {
    const own = aiOwnMems(), words = memQ.toLowerCase().split(/\s+/).filter(Boolean);
    const mine = m => m.name.includes(c.name);
    const list = D.memories.filter(m => m.pos === c.pos && (memGlobal(m) || m.id === (p.memory && p.memory.id)) && (!memRar.size || memRar.has(m.rarity)) && (!memOwnOnly || own.has(m.id)) && words.every(w => (m.name + ' ' + m.rarity).toLowerCase().includes(w)))
      .sort((a, b) => (mine(b) - mine(a)) || (own.has(b.id) - own.has(a.id)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || (memRel(a) - memRel(b)) || (a.id - b.id));
    count.textContent = list.length === 1 ? '1 Memory' : list.length + ' Memories';
    const cur = p.memory && p.memory.id;
    grid.innerHTML = `<button type="button" class="mpc none ${cur ? '' : 'on'}" data-mem="" aria-pressed="${!cur}"><span class="mpp"><span class="mpf">–</span></span><span class="mpn"><span>Keine Memory</span></span>${cur ? '' : '<span class="mpok" aria-hidden="true">✓</span>'}</button>`
      + list.map(m => memPickHtml(m, cur === m.id).replace('<button type="button" class="mpc', `<button type="button" class="mpc${own.has(m.id) ? ' owned' : ''}`).replace('</button>', `${own.has(m.id) ? `<span class="mpown" title="Hast du, Stufe ${own.get(m.id)}">★${own.get(m.id)}</span>` : ''}</button>`)).join('');
    grid.querySelectorAll('.mpc').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mem ? +b.dataset.mem : 0;
      if (id && !memFits(p, D.memById[id])) return;
      const t = id ? (aiOwnMems().get(id) || (p.memory && p.memory.lv) || 5) : 0;
      p.memory = id ? {id, lv: t} : null; delete p.fresh; resetAsk = 0;
      save(); S.memPick = false; renderAll();
      const f = $('#pmem'); if (f) f.focus({preventScroll: true});
    }));
  };
  root.querySelector('.mem-q').addEventListener('input', e => { memQ = e.target.value; draw(); });
  root.querySelectorAll('[data-mg]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.mg === 'own') memOwnOnly = !memOwnOnly; else if (memRar.has(b.dataset.mv)) memRar.delete(b.dataset.mv); else memRar.add(b.dataset.mv);
    const on = b.dataset.mg === 'own' ? memOwnOnly : memRar.has(b.dataset.mv); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    draw();
  }));
  draw();
}
function bigCardHtml(c, p) {
  return `<div class="pcard big r-${c.rarity.toLowerCase()}" style="--sc:${SCHOOL_COL[c.school] || '#777'};--rc:${ROLE_COL[c.pos]}" aria-hidden="true">
    <span class="tp"><i>${c.rarity}</i>${posIcon(c.pos)}</span>
    <span class="art">${HFH.ART.pic(c)}</span>${specStack(c)}
    <span class="nm">${esc(baseName(c.name))}</span>
    <span class="ver">Lv ${p.lv} · R${p.R}</span>
  </div>`;
}
//~X_UI.13
// the open window shows a copy in a lent team, not your own character
const lentCopy = () => lent(S.teams[S.cur]) && S.sel.kind !== 'roster';
//~X_UI.14
// 4.63.262 (02.12.2026, the user: "Kannst du bei den beschreibungen auch reinmachen warum diese memory die beste ist"): why this
// memory, for the "?" and for "Warum passen diese Spieler zusammen?". HFH.MEM_CMP (tools/bestavg/memcmp.js): the team without his
// memory, with only its basic stats (effect off) and with the best other memories of his position, each as [change %, standard
// error] in the mode of the page's switches. It says "best" only when the measurement does: another memory that is clearly ahead
// is named as better, one within the accuracy as equal. Null when this tab version or this memory was not measured.
const memEffect = (id, i) => { if (MEM_WHY[id]) return MEM_WHY[id][i]; const m = D.memById[id]; if (!m) return '';
  let d = String(m.desc || ''); (m.params || []).forEach((p, j) => { d = d.split('{' + j + '}').join(String(p).split('/').pop()); }); return d.split(String.fromCharCode(92) + 'n').join(' '); };
function memVerdict(k, id, memId) {
  const C = HFH.MEM_CMP, tb = C && C.tabs[k], e = tb && FIXED[k] && tb.v === FIXED[k].v && tb.mem[id]; if (!e || e.id !== +memId) return null;
  const M = e.modes[(bestPotMode() === 'perfect' ? 'perfect' : 'avg') + (bestCoachMode() === 'avg' ? 'C' : '')]; if (!M) return null;
  const de = HFH.LANG === 'de', EQ = 0.3, f = v => Math.abs(v).toLocaleString(LOC(), {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %';
  const up = x => x[0] >= EQ && x[0] > 2 * x[1], down = x => x[0] <= -EQ && -x[0] > 2 * x[1];
  const alts = Object.entries(M.alts).map(([a, x]) => ({m: D.memById[a], x})).filter(a => a.m).sort((a, b) => b.x[0] - a.x[0]);
  const twice = m => Object.entries(tb.mem).some(([p, x]) => +p !== +id && x.id === m);
  const nm = a => { const n = a.m.name, j = n.indexOf(':'); return `${HFH.shortName(j < 0 ? n : n.slice(j + 1).trim())} (${a.m.rarity}, ${j < 0 ? n : n.slice(0, j)}${twice(a.m.id) ? (de ? ', weiteres Exemplar nötig' : ', needs another copy') : ''})`; };
  const better = alts.filter(a => up(a.x)), equal = alts.filter(a => !up(a.x) && !down(a.x)), worse = alts.filter(a => down(a.x)), t = [];
  const needs = down(M.none), eff = -M.base[0], base = M.base[0] - M.none[0];
  if (needs) {
    t.push(de ? `Ohne Memory hätte das Team ${f(M.none[0])} weniger Score.` : `Without a memory the team would have ${f(M.none[0])} less score.`);
    t.push(!down(M.base) ? (de ? 'Das kommt fast ganz von ihren Grundwerten; der Effekt bringt hier kaum etwas.' : 'That comes almost entirely from its basic stats; the effect adds hardly anything here.')
      : base < EQ ? (de ? 'Das kommt fast ganz von ihrem Effekt.' : 'That comes almost entirely from its effect.')
      : (de ? `Davon kommen ${f(eff)} vom Effekt und ${f(base)} von den Grundwerten.` : `Of that, ${f(eff)} come from the effect and ${f(base)} from the basic stats.`));
  } else t.push(de ? 'Mit oder ohne Memory ist der Score hier praktisch gleich.' : 'With or without a memory the score is practically the same here.');
  let head;
  if (better.length) { head = de ? 'Nicht die beste' : 'Not the best';
    t.push(de ? `${nm(better[0])} wäre hier ${f(better[0].x[0])} besser.` : `${nm(better[0])} would be ${f(better[0].x[0])} better here.`); }
  else if (!needs) { head = de ? 'Egal welche' : 'Any one will do'; t.push(de ? 'Keine andere seiner Position bringt messbar mehr.' : 'No other one of his position measurably adds more.'); }
  else if (equal.length) { head = de ? 'Gleich gut wie andere' : 'As good as others';
    t.push(de ? `Keine ist messbar besser; gleichauf: ${equal.map(nm).join(', ')}.` : `None is measurably better; level with it: ${equal.map(nm).join(', ')}.`); }
  else if (worse.length) { head = de ? 'Die beste' : 'The best';
    t.push(de ? `Die nächstbeste, ${nm(worse[0])}, liegt ${f(worse[0].x[0])} dahinter.` : `The next best, ${nm(worse[0])}, is ${f(worse[0].x[0])} behind.`); }
  else return null;
  return {head, text: t.join(' '), none: M.none, needs, alts, kind: better.length ? 'no' : needs && !equal.length ? 'yes' : 'eq', n: e.n, N: C.N};
}
const memFoot = de => { const C = HFH.MEM_CMP; return !C ? '' : de
  ? `Memory: jeweils nur seine Memory getauscht. Verglichen mit allen Memories seiner Position, auch solchen, die schon ein Mitspieler trägt (dieselbe Memory darf mehrfach im Team sein; Global nur mit den dort verfügbaren): alle vorsortiert, die besten vier mit ${C.N} Matches nachgemessen, was dann vorne lag mit 3000 neuen, in der Einstellung von „Potentials“ und „Coach“. Unter 0,3 % oder innerhalb der Messgenauigkeit gilt als gleich.`
  : `Memory: only his memory swapped. Compared with every memory of his position, also those a teammate already wears (the same memory may be in the team more than once; Global: only those available there): all screened, the best four measured again with ${C.N} matches, whatever was ahead then with 3000 new ones, in the setting of “Potentials” and “Coach”. Below 0.3 % or within the accuracy counts as equal.`; };
// for the fit window: effect and verdict of the worn memory; own teams are not measured and only get the effect
function memFitHtml(k, pl) {
  if (!pl || !pl.memory || !D.memById[pl.memory.id]) return '';
  const de = HFH.LANG === 'de', m = D.memById[pl.memory.id], V = k ? memVerdict(k, +pl.id, m.id) : null;
  return `<div class="cf-h">${V ? (de ? 'Warum diese Memory' : 'Why this memory') : 'Memory'}</div><p class="mem-why"><b>${esc(memNm(m))}</b><br>${esc(memEffect(m.id, de ? 0 : 1))}${V ? `<br><b class="mv-${V.kind}">${esc(V.head)}.</b> ${esc(V.text)}` : ''}</p>`;
}
//~X_UI.15
// 16.11.2026: also for the teams of "Bald in Global" (src/soon.js): HFH.openWhy(why, title, from) with the same fields as BEST_WHY;
// why.foot [de, en] replaces the footnote (other match counts)
function openWhy$x(k, from, wx, title) {
  const w = wx || BEST_WHY[k], f = wx ? {name: title || ''} : FIXED[k]; if (!w || !f) return;
  let whyTeam = null; try { whyTeam = !wx && f.team ? f.team() : null; } catch (e) { whyTeam = null; }
  const de = HFH.LANG === 'de', i = de ? 0 : 1;
  const T = de ? {sub: 'Ø-Score', spec: 'Lineup Specialty', opp: 'gegen', who: 'Spieler', role: 'Rolle', share: 'Anteil', alt: 'Alternativen auf seinem Platz (Team so viel schlechter)', cost: 'ohne ihn', none: 'Platz leer', mem: 'Memory', any: 'egal welche, wirkt hier kaum', same: 'Gleich gut', why: 'Wozu im Team', wo: 'ohne:', noSk: 'Kein einzelner Skill ist wichtig: Er zählt über seine Werte, seinen Specialty-Tag oder seinen Platz.', res: 'mind.', resT: 'Niedrigste Resonance, bei der das Team höchstens 0,5 % verliert', close: 'Schließen',
    foot: 'Anteil am Score aus 400 Matches. „Alternativen“: die besten Charaktere auf genau seinem Platz (alle Charaktere mit 16 Matches vorsortiert, die besten acht mit mindestens 200 Matches gegen das Team selbst nachgerechnet), mit dem Verlust des Teams; die erste ist die beste. Gerechnet mit dem Simulator, Zuspieler automatisch wie im Spiel, Futakuchis Effekte enden auf der Bank. „mind. R…“: niedrigste Resonance (aus den Skill-Stufen, S1–S3 zuerst gesenkt, das Ult zuletzt), bei der das Team höchstens 0,5 % verliert. „Wozu im Team“: was das Team ohne jeden einzelnen seiner Skills (S1–S4) und R2/R4 verliert (300 Matches), ab 0,3 %. „Gleich gut“: andere Memories auf Stufe 5, die höchstens 0,5 % schlechter sind (400 Matches); kleinere Unterschiede sind Zufall. Mehr in „Bestes CC-Team v7“.'}
    : {sub: 'Avg. score', spec: 'Lineup specialty', opp: 'vs', who: 'Player', role: 'Role', share: 'Share', alt: 'Replacements on his spot (team this much worse)', cost: 'without him', none: 'empty slot', mem: 'Memory', any: 'any one, it barely matters here', same: 'About as good', why: 'Why in the team', wo: 'without:', noSk: 'No single skill matters: he counts through his stats, his specialty tag or his spot.', res: 'min.', resT: 'Lowest resonance at which the team loses at most 0.5 %', close: 'Close',
    foot: 'Share of the score from 400 matches. “Replacements”: the best characters on exactly his spot (all characters screened with 16 matches, the best eight re-checked with at least 200 matches against the team itself), with what the team loses; the first is the best. Calculated with the simulator, setter automatic as in the game, Futakuchi\'s effects end on the bench. “min. R…”: lowest resonance (from the skill levels, S1–S3 lowered first, the Ult last) at which the team loses at most 0.5 %. “Why in the team”: what the team loses without each of his skills (S1–S4) and R2/R4 (300 matches), from 0.3 %. “About as good”: other memories at level 5 that are at most 0.5 % worse (400 matches); smaller differences are noise. More in “Best CC team v7”.'};
  const num = x => x == null ? '–' : (de ? String(x).replace('.', ',') : String(x));
  // the skills that bring the most (12.11.2026): each one switched off in turn, same matches (tools/teamsearch/abl_page.js)
  T.topH = de ? 'Fähigkeiten, die am meisten bringen' : 'The skills that bring the most';
  T.topF = de ? `So viele Punkte hätte das Team am Ende der Simulation weniger, wenn nur diese eine Fähigkeit fehlt: 300 Matches, dieselben wie mit allen Fähigkeiten (Ø ${num(w.topBase)} Mio. mit Seitenstand ${w.topV}, alle Cheers auf Maximum). Die Verluste lassen sich nicht addieren, weil sich viele Fähigkeiten gegenseitig verstärken. Für dein eigenes Team rechnet die Seite dasselbe unter dem Ergebnis jeder Simulation („Was die Fähigkeiten bringen“).`
    : `How many points the team would have less at the end of the simulation if only this one skill were missing: 300 matches, the same ones as with all skills (avg. ${num(w.topBase)} M on page version ${w.topV}, all cheers at maximum). The losses do not add up, because many skills boost each other. For your own team the page works out the same under the result of every simulation (“What the skills bring”).`;
  const memByLabel = new Map(D.memories.map(m => [`${m.name} (${m.rarity})`, m]));
  const altTxt = a => `${esc(a[0])} (${a[1] > 0 ? '+' : a[1] < 0 ? '−' : '±'}${num(Math.abs(a[1]))} %)`;
  const sp = String(w.spec).split(' '), specTxt = sp.length > 1 ? sp[0][0].toUpperCase() + sp[0].slice(1) + ' ' + sp[1] : String(w.spec);
  const skHtml = r => { if (!r.sk) return '';
    // 19.11.2026: one line per skill (slot, name, level, Ult, loss without it); the description opens under the arrow
    const c0 = r.id ? ch(+r.id) : D.characters.find(c => c.name.toLowerCase() === String(r.n || '').toLowerCase()), pl = whyTeam && c0 ? [...Object.values(whyTeam.slots || {}), whyTeam.libero, ...(whyTeam.bench || [])].find(q => q && q.id === c0.id) : null;
    const lvOf = k => { if (k[0] !== 'S' || !c0) return ''; const v = pl && pl.skill ? HFH.skillLvOf(c0, pl.skill, k) : HFH.skillMaxOf(c0)[k]; return v ? `<span class="why-lv">Lv ${v}</span>` : ''; };
    // the skill text from the data when the explanation does not carry it (src/soon_why.js since 19.11.2026)
    const skLv = k => { if (!c0) return 0; return pl && pl.skill ? HFH.skillLvOf(c0, pl.skill, k) : (HFH.skillMaxOf(c0)[k] || 0); };
    const skTxt = s => { if (s[3]) return s[3]; const sd = c0 && c0.skills && c0.skills[s[0]]; if (!sd || !sd.desc) return '';
      let d = String(sd.desc).replace(/\[L[Vv]\.\{0\}\]: ?/, '').replace(/\[LV\.\d\]: ?/i, ''); const lv = skLv(s[0]);
      (sd.params || []).forEach((p, j) => { const parts = String(p).split('/'), v = s[0][0] === 'S' ? parts[Math.max(0, Math.min(parts.length, lv || parts.length) - 1)] : parts[parts.length - 1]; d = d.split('{' + j + '}').join(v); });
      return d; };
    const head = s => `<b>${esc(s[0])}${s[1] ? ' · ' + esc(s[1]) : ''}</b> ${lvOf(s[0])}${s[4] ? ` <span class="why-ult">Ult</span>` : ''} <span class="why-cost">${T.wo} −${num(Math.abs(s[2]))} %</span>`;
    const items = r.sk.length ? r.sk.map(s => skTxt(s) ? `<li><details class="why-skd"><summary>${head(s)}<i class="why-arr" aria-hidden="true">▾</i></summary><small>${String(skTxt(s)).split(String.fromCharCode(92) + 'n').map(esc).join('<br>')}</small></details></li>` : `<li>${head(s)}</li>`).join('') : `<li>${T.noSk}</li>`;
    return `<details class="why-sk"><summary>? ${T.why}</summary><ul>${items}</ul></details>`; };
  // pictures instead of names (12.11.2026): the player's card, and his replacements as small cards with how much worse the team is
  const pcard = (id, cls, sub) => { const c = id && ch(+id);
    return c ? `<span class="why-pc r-${c.rarity.toLowerCase()} ${cls}" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}" title="${esc(c.name)}"><span class="art why-pc-art">${HFH.ART.half(c)}</span><span class="why-pc-nm"${HFH.scRarCol ? ` style="background:${HFH.scRarCol(c.rarity)};color:${HFH.scRarTxt(c.rarity)}"` : ''}>${esc(HFH.shortName(c.name))}</span>${sub || ''}</span>`
      : `<span class="why-pc empty ${cls}"><span class="why-pc-art"></span><span class="why-pc-nm">${T.none}</span>${sub || ''}</span>`; };
  const pct = v => `<i class="why-pc-c${v < 0 ? ' neg' : ''}">${(v > 0 ? '+' : v < 0 ? '−' : '±') + num(Math.abs(v))} %</i>`;
  // what the memory does and what the team loses without it (12.11.2026)
  const memV = r => !wx && k && r.id && r.mid ? memVerdict(k, +r.id, r.mid) : null;
  const memWhy = r => { const V = memV(r);
    if (V) { const d1 = x => (x > 0 ? '+' : x < 0 ? '−' : '±') + num(Math.round(Math.abs(x) * 10) / 10) + ' %', card = (m, c, l, x) => mcard(m, c, `<i class="why-pc-c${x < 0 ? ' neg' : ''}">${l}${d1(x)}</i>`);
      return `<small class="why-memx">${esc(memEffect(r.mid, i))}<br><b class="mv-${V.kind}">${esc(V.head)}.</b> ${esc(V.text)}</small>` + (V.needs || V.kind === 'no' ? `<div class="why-pcs why-mcs">${card(D.memById[r.mid], 'me', T.wo + ' ', V.none[0])}${V.alts.map(a => card(a.m, 'alt', '', a.x[0])).join('')}</div>` : ''); }
    const t = r.mid && MEM_WHY[r.mid]; if (!t) return '';
    const v = r.mv == null || r.mv <= -0.3 ? '' : T.memNone;
    const seen = new Set([r.mem]), alts = [...(r.alts || []), ...(r.mo || [])].filter(a => !seen.has(a[0]) && seen.add(a[0])).sort((x, y) => y[1] - x[1]).slice(0, 6);
    const cur = memByLabel.get(r.mem), cards = alts.map(a => [memByLabel.get(a[0]), a[1]]).filter(x => x[0]);
    const pics = cur && r.mv != null && r.mv <= -0.3 ? `<div class="why-pcs why-mcs">${mcard(cur, 'me', `<i class="why-pc-c neg">${T.wo} −${num(Math.abs(r.mv))} %</i>`)}${cards.map(x => mcard(x[0], 'alt', pct(x[1]))).join('')}</div>` : '';
    return `<small class="why-memx">${esc(t[i])}${v ? ` <b>${v}</b>` : ''}</small>${pics}`; };
  // a memory as a small card like the players (12.11.2026): its picture, the owner's short name, below the number
  const mcard = (m, cls, sub) => { const k = HFH.ART.memKind(m.name), own = m.name.includes(':') ? m.name.slice(m.name.indexOf(':') + 1).trim() : m.name, pic = HFH.ART.memPic(m);
    return `<span class="why-pc why-mc r-${m.rarity.toLowerCase()} ${cls}" title="${esc(m.rarity + ' · ' + m.name)}"><span class="why-mc-art">${pic || `<span class="mpf" style="--kc:${MEM_COL[k]}">${HFH.ART.memIcon(k)}</span>`}</span><span class="why-pc-nm">${esc(HFH.shortName(own))}</span>${sub || ''}</span>`; };
  T.memNo = de ? 'Ohne diese Memory:' : 'Without this memory:';
  T.memNone = de ? 'Ohne Memory kaum Unterschied (unter 0,3 %).' : 'Without a memory barely any difference (below 0.3 %).';
  const altsHtml = r => r.al && r.al.length ? `<div class="why-pcs">${r.al.map(a => pcard(a[0], 'alt', pct(a[1]))).join('')}</div>`
    : `<div class="why-pcs">${pcard(r.ai || null, 'alt', pct(r.c))}</div>`;
  // 16.11.2026 (the user): every role with its symbol; substats that matter most with the loss without them
  const roleIc = r => { const c = r.id && ch(+r.id), u = c && HFH.scPosIcon ? HFH.scPosIcon(c.pos) : ''; return u ? `<img class="why-pi" src="${u}" alt="${esc(c.pos)}" title="${esc(c.pos)}">` : ''; };
  const SUBN = {Strength: 'Strength', Spirit: 'Spirit', Awareness: 'Awareness', Reflex: 'Reflex', AtkTech: 'ATK Technique', DefTech: 'DEF Technique'};
  const subNm = k => SUBN[k] || k.replace(/(Pct|Flat)$/, m => m === 'Pct' ? ' %' : (de ? ' (fest)' : ' (flat)'));
  T.subH = de ? 'Wichtigste Substats' : 'Most important substats';
  T.subF = de ? `So viel weniger Score hätte das Team, wenn dieser Substat bei allen Spielern aus allen Potentials fehlt (dieselben Matches wie mit allen; Würfe = wie oft er im ganzen Team vorkommt).` : `How much less score the team would have if this substat were missing from every player's potentials (the same matches as with all of them; rolls = how often it appears in the whole team).`;
  // 23.12.2026: like the coaches below only for the team they were counted with (subV, tools/cc/warum-daten.cjs)
  const subHtml = w.subv && w.subv.length && (w.subV == null || !k || w.subV === FIXED[k].v) ? `<div class="why-top why-subv"><h4>${T.subH}</h4><ol>${w.subv.slice(0, 8).map(x => `<li><b>${esc(subNm(x[0]))}</b> <small>(${x[1]} ${de ? 'Würfe' : 'rolls'})</small> <span class="why-cost">${T.wo} ${x[2] < 0 ? '−' : '±'}${num(Math.abs(x[2]))} %</span></li>`).join('')}</ol><p class="why-foot">${T.subF}</p></div>` : '';
  // 4.63.260 (the user: "zeig auch ... wie gut andere coaches im vergleich sind", and notes where a player stands for a situational
  // reason, like Konoha with R3): HFH.BEST_NOTES (src/bestnotes.js) and HFH.COACH_CMP (src/coachcmp_data.js, tools/bestavg/coachcmp.js),
  // both only for the tab version they were made for
  const NT = !wx && k && HFH.BEST_NOTES && HFH.BEST_NOTES[k], note = NT && (NT.v == null || NT.v === FIXED[k].v) ? NT : null;
  const rowNote = r => { const c0 = r.id && note && note.rows && note.rows[+r.id]; return c0 ? `<small class="why-note">${esc(c0[i])}</small>` : ''; };
  const coachHtml = (() => {
    const CC = !wx && k && HFH.COACH_CMP && HFH.COACH_CMP.tabs[k]; if (!CC || CC.v !== FIXED[k].v) return '';
    const mk = (bestPotMode() === 'perfect' ? 'perfect' : 'avg') + (bestCoachMode() === 'avg' ? 'C' : ''), M = CC.modes[mk] || CC.modes.perfect, own = M[CC.own]; if (!own) return '';
    const card = (id, v) => { const co = D.coaches.find(x => x.id === +id); if (!co) return '';
      const d = (v / own - 1) * 100, c = id === CC.own ? '' : `<i class="why-pc-c${d < 0 ? ' neg' : ''}">${(d > 0 ? '+' : d < 0 ? '−' : '±') + num(Math.round(Math.abs(d) * 10) / 10)} %</i>`;
      return `<span class="why-pc why-mc why-co${+id === CC.own ? ' me' : ' alt'}" title="${esc(co.name)}"><span class="why-mc-art">${HFH.ART.coachPic ? HFH.ART.coachPic(co) : ''}</span><span class="why-pc-nm">${esc(co.name.split(' ').pop())}</span>${c}</span>`; };
    const list = Object.entries(M).filter(([id]) => +id !== CC.own).sort((a, b) => b[1] - a[1]); const oppN = CC.opp.charAt(0).toUpperCase() + CC.opp.slice(1);
    const h = de ? 'Coach im Vergleich' : 'Coaches compared', f = de
      ? `Derselbe Coach-Level, dieselben Grundwerte und Positional Advantages, nur der Coach getauscht: Ø Score aus ${fmt(CC.n || HFH.COACH_CMP.N)} Matches gegen ${esc(oppN)}, mit den Potentials und dem Coach dieses Umschalters (Seitenstand ${esc(HFH.COACH_CMP.ver)}). Links der Coach des Teams.`
      : `Same coach level, basic stats and Positional Advantages, only the coach swapped: avg. score of ${fmt(CC.n || HFH.COACH_CMP.N)} matches against ${esc(oppN)}, with the potentials and coach of the switch above (page version ${esc(HFH.COACH_CMP.ver)}). Left: the team's coach.`;
    return `<div class="why-top why-coach"><h4>${h}</h4><div class="why-pcs why-mcs">${card(CC.own, own)}${list.map(([id, v]) => card(+id, v)).join('')}</div>${note && note.coach ? `<p class="why-note">${esc(note.coach[i])}</p>` : ''}<p class="why-foot">${f}</p></div>`;
  })();
  // 03.12.2026: team buffs compared, with calculation examples (src/optcmp.js)
  const OC = wx ? wx.opt : HFH.OPT_CMP && HFH.OPT_CMP.tabs[k], optHtml = OC && HFH.optHtml && (wx || OC.v === FIXED[k].v) ? HFH.optHtml(OC, de, w.rows) : '';
  const rows = w.rows.map(r => `<tr><td class="who"><div class="why-whorow">${r.id ? pcard(r.id, 'me', '') : ''}<div class="why-whotx">${r.id ? '' : `<b>${esc(r.n)}</b>`}${r.rmin ? `<span class="why-res" title="${T.resT}">${T.res} R${r.rmin}</span>` : ''}${r.m[i] ? `<small>${esc(r.m[i])}</small>` : ''}${rowNote(r)}${r.mem || r.ma === false ? `<small class="why-mem">${T.mem}: ${r.mem ? esc(r.mem) : '–'}${r.ma === false && !memV(r) ? ` · ${T.any}` : ''}</small>${memWhy(r)}` : ''}${skHtml(r)}</div></div></td><td data-l="${T.role}">${roleIc(r)}${esc(r.r[i])}</td><td class="num" data-l="${T.share}">${r.s == null ? '–' : num(r.s) + ' %'}</td><td class="why-altc" data-l="${T.alt}">${altsHtml(r)}</td></tr>`).join('');
  // 23.12.2026: der Score hier gilt für perfekte Potentials und den perfekten Coach, „Simulieren“ rechnet mit der Einstellung der Seite (Standard: durchschnittlich)
  const nowV = (() => { const e = !wx && k ? bestAvgOf(k) : null, own = e && ((e.cross && e.cross[k]) || e), a = bestPotMode() === 'avg', c = bestCoachMode() === 'avg'; return own && (a || c) ? own[(a ? 'avg' : 'perfect') + (c ? 'C' : '')] || 0 : 0; })();
  const nowHtml = nowV ? `<p class="why-sub why-now">${de ? `Mit perfekten Potentials und perfektem Coach. Mit der Einstellung auf der Seite sind es im Schnitt <b>${esc(fmtM(nowV))}</b>` : `With perfect potentials and the perfect coach. With the setting on the page it is <b>${esc(fmtM(nowV))}</b> on average.`}</p>` : '';
  const el = document.createElement('div');
  el.className = 'why-bg'; el.setAttribute('data-noi18n', '');
  el.innerHTML = `<div class="why-box" role="dialog" aria-modal="true" aria-labelledby="whyT"><button type="button" class="why-x" aria-label="${T.close}">×</button>
    <h3 id="whyT">${esc(f.name)}</h3><p class="why-sub">${T.sub} ${num(w.score)} ${de ? 'Mio.' : 'M'} · ${HFH.specVs(sp[0].toLowerCase(), sp[1] || '', String(w.opp).toLowerCase())}</p>${nowHtml}
    <ul class="why-intro">${w.intro[i].map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    ${HFH.shirabuNote(whyTeam, S.cc)}
    ${w.top && w.top.length ? `<div class="why-top"><h4>${T.topH}</h4><ol>${w.top.map(t => `<li><b>${esc(HFH.shortName(ch(t[0]) ? ch(t[0]).name : '?'))}</b> · ${esc(t[1])}${t[2] ? ' ' + esc(t[2]) : ''}${t[3] ? ` <span class="why-ult">Ult</span>` : ''} <span class="why-cost">${T.wo} −${num(Math.abs(t[4]))} ${de ? 'Mio.' : 'M'} (−${num(Math.abs(t[5]))} %)</span></li>`).join('')}</ol><p class="why-foot">${T.topF}</p></div>` : ''}
    ${subHtml}
    ${coachHtml}
    ${optHtml}
    <div class="why-tbl"><table><thead><tr><th>${T.who}</th><th>${T.role}</th><th class="num">${T.share}</th><th>${T.alt}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="why-foot">${w.foot ? esc(w.foot[i]) : T.foot}${!wx && w.rows.some(memV) ? ' ' + esc(memFoot(de)) : ''}</p></div>`;
  const close = () => { el.remove(); document.removeEventListener('keydown', key); if (from && from.isConnected) from.focus(); };
  const key = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el) close(); });
  el.querySelector('.why-x').addEventListener('click', close);
  document.addEventListener('keydown', key);
  document.body.appendChild(el); el.querySelector('.why-x').focus();
}
//~X_UI.16
const SPEC_COL = {power: '#ff7a3d', quick: '#a06bff', block: '#3d8bff', receive: '#2fc286'};
//~X_UI.17
// a character not yet in the roster opens as a draft; it joins the roster with the first change (see syncRoster)
// The window can step through the list it was opened from (06.11.2026, the owner's wish): the inventory's "Spieler" (also the
// Team Coach's) pass the characters you own in the order of the grid; the arrows in the head go one to the left or right
// (at the end of the list it starts again), also with the arrow keys outside of fields.
let rosterNav = null;
function openRoster(id, nav) {
  rosterNav = Array.isArray(nav) && nav.length > 1 && nav.includes(id) ? nav.slice() : null;
  S.rdraft = S.roster[id] || ownMembers().some(m => m.id === id) ? null : newPlayer(id);
  openModal('roster', id);
}
const NAV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg>', NAV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';
function rosterStep(d) {
  const nav = rosterNav; if (!nav || !S.modal || S.sel.kind !== 'roster') return;
  const i = nav.indexOf(S.sel.idx); if (i < 0) return;
  openRoster(nav[(i + d + nav.length) % nav.length], nav);
  const f = $(`#pmodal [data-pmnav="${d}"]`); if (f) f.focus();
}
//~X_UI.18
function openModal$x(kind, idx) {
  if (gwOpen) closeGW(true);
  if (coachOpen) closeCoach(true);
  if (planOpen) closePlan(true);
  if (qsOpen) closeQs(true);
  S.sel = {kind, idx: kind === 'libero' ? 0 : +idx};
  S.picking = !getSel(); S.modal = true; S.memPick = false; modalView = null; resetAsk = 0;
  renderCourt(); if (S.tab === 'lineup') renderSide();
  renderModal();
}
//~X_UI.19
function renderModal$x() {
  const el = $('#pmodal'); if (!S.modal) { if (!coachOpen) el.innerHTML = ''; return; }
  const view = !S.picking && getSel() ? (S.memPick ? 'mem' : 'edit') : 'pick';
  const old = el.querySelector('.pm-body'), keep = old && modalView === view ? old.scrollTop : 0;
  const first = modalView === null; modalView = view;
  const nav = view === 'edit' && S.sel.kind === 'roster' && rosterNav && rosterNav.includes(S.sel.idx) ? rosterNav : null, ni = nav ? nav.indexOf(S.sel.idx) : -1;
  const nb = d => { const c = ch(nav[(ni + d + nav.length) % nav.length]), l = `${d < 0 ? 'Vorheriger' : 'Nächster'} Charakter: ${c.name}`; return `<button class="pm-arr" type="button" data-pmnav="${d}" aria-label="${esc(l)}" title="${esc(l)}">${d < 0 ? NAV_L : NAV_R}</button>`; };
  el.innerHTML = `<div class="pm-back"><div class="pm-box" role="dialog" aria-modal="true" aria-labelledby="pmT">
    <div class="pm-head"><h2 id="pmT">${view === 'edit' ? 'Spieler einstellen' : view === 'mem' ? 'Memory wählen' : 'Spielerauswahl'}<small>${esc(view === 'mem' ? HFH.shortName(ch(getSel().id).name) : selLabel())}</small></h2><div class="pm-hr">${nav ? `<div class="pm-nav">${nb(-1)}<span class="pm-pos" data-noi18n>${ni + 1} / ${nav.length}</span>${nb(1)}</div>` : ''}<button class="pm-x" type="button" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div></div>
    <div class="pm-body">${view === 'edit' ? playerHtml() : view === 'mem' ? memScreenHtml() : pickerHtml('modal')}</div>
    ${view === 'edit' ? '<div class="pm-foot"><button class="tb go pm-done" type="button">Fertig</button></div>' : view === 'mem' ? '<div class="pm-foot"><button class="btn mem-back" type="button">← Zurück zum Spieler</button></div>' : ''}</div></div>`;
  const body = el.querySelector('.pm-body'); body.scrollTop = keep;
  el.querySelector('.pm-x').addEventListener('click', closeModal);
  const done = el.querySelector('.pm-done'); if (done) done.addEventListener('click', closeModal);
  el.querySelector('.pm-back').addEventListener('mousedown', e => { if (e.target === e.currentTarget) closeModal(); });
  if (view === 'edit') bindPlayer(body); else if (view === 'mem') bindMemScreen(body); else bindPicker(body, 'modal');
  if (nav) {
    el.querySelectorAll('[data-pmnav]').forEach(b => b.addEventListener('click', () => rosterStep(+b.dataset.pmnav)));
    // the arrow keys step too, unless a field, a list or a group with its own arrow keys has the focus
    el.querySelector('.pm-box').addEventListener('keydown', e => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target; if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable || t.closest('[role="tablist"], [role="radiogroup"], [role="listbox"], [role="menu"], [role="slider"]')) return;
      e.preventDefault(); rosterStep(e.key === 'ArrowLeft' ? -1 : 1);
    });
  }
  const app = $('#app'); if (app) app.inert = true;
  document.body.classList.add('noscroll');
  if (first) { const fine = window.matchMedia && matchMedia('(pointer: fine)').matches; const f = view === 'pick' && fine ? body.querySelector('.pk-q') : el.querySelector('.pm-x'); if (f) f.focus(); }
  const mb = el.querySelector('.mem-back'); if (mb) mb.addEventListener('click', () => memScreen(false));
}
//~X_UI.20
const selLabel = () => S.sel.kind === 'roster' ? 'Kader' : S.sel.kind === 'slot' ? `Position ${S.sel.idx} (${SLOT_ROLE[S.sel.idx]})` : S.sel.kind === 'libero' ? 'Libero' : `Bankplatz ${S.sel.idx + 1}`;
//~X_UI.21
const memRel = m => (window.hfhRelIdx ? window.hfhRelIdx(m.id % 10000) : 9999);   // Memories nach Erscheinen ihres Charakters (relorder.js, 20.12.2026)
const POS_CHIPS = [['auto', 'Passend'], ['Li', 'Libero'], ['MB', 'Middle Blocker'], ['OP', 'Opposite Hitter'], ['S', 'Setter'], ['WS', 'Wing Spiker'], ['all', 'Alle']];
//~X_UI.22
const SPEC_CHIPS = [['Block', 'Block'], ['Power', 'Power Attack'], ['Quick', 'Quick Attack'], ['Receive', 'Receive'], ['Serve', 'Serve'], ['Set', 'Set']];
const SCHOOLS = ['Karasuno', 'Aoba Johsai', 'Nekoma', 'Date Kogyo', 'Shiratorizawa', 'Fukurodani', 'Johzenji', 'Inarizaki', 'Kamomedai', 'Itachiyama', 'Tokonami', 'Ogiminami', 'Yukigaoka', 'Kitagawa Daiichi', 'Wakutani Minami'];
const chipOn = (g, v) => g === 'pos' ? pickPos === v : g === 'glob' ? pickGlobal : g === 'low' ? pickLow : g === 'own' ? pickOwnOn() : (g === 'rar' ? pickRar : g === 'spec' ? pickSpec : pickSchool).has(v);
const chip = (g, v, label) => { const on = chipOn(g, v); return `<button type="button" class="chip ${on ? 'on' : ''}" data-g="${g}" data-v="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`; };
function pickerHtml(mode) {
  return `<div class="picker ${mode}">
    <div class="pk-top">${tqWrap(`<input class="pk-q" type="search" placeholder="Suche: Korai, Jazz, Receive …" value="${esc(pickQ)}" aria-label="Spieler suchen" autocomplete="off">`)}${chip('low', '1', 'SR, R und N zeigen')}${chip('glob', '1', 'Nur Global')}${pickOwnCan() ? chip('own', '1', 'Nur meine') : ''}</div>
    <div class="tchips" hidden></div>
    <div class="fgroup"><p>Position</p><div class="chips">${POS_CHIPS.map(([v, l]) => chip('pos', v, l)).join('')}</div></div>
    <div class="fgroup"><p>Seltenheit</p><div class="chips">${RAR_CHIPS.map(v => chip('rar', v, v)).join('')}</div></div>
    <div class="fgroup${advCls(pickSpec.size > 0)}"><p>Specialty</p><div class="chips">${SPEC_CHIPS.map(([v, l]) => chip('spec', v, l)).join('')}</div></div>
    <div class="fgroup${advCls(pickSchool.size > 0)}"><p>Schule</p><div class="chips">${SCHOOLS.map(v => chip('school', v, v)).join('')}</div></div>
    <p class="pk-count small muted" aria-live="polite"></p>
    <div class="pgrid"></div>
    <p class="hint pk-legend"><span><span class="badge jp">JP</span> noch nicht auf Global</span><span><i class="svl" aria-hidden="true">✓</i> im Kader gespeichert (sobald du etwas an ihm änderst): kommt mit deinen Einstellungen</span></p>
    ${mode === 'modal' && getSel() ? '<div class="row"><button class="btn small pk-back" type="button">Zurück zum Spieler</button></div>' : ''}
  </div>`;
}
//~X_UI.23
// "Zurücksetzen" in the player window: the character goes back to the defaults of a new one (level 80, skills on 1 with S3
// locked, no memory, empty "Eigene Werte" for the potentials) and out of the roster, so the tick goes. Every copy of him in the teams of
// this profile is reset too; otherwise the next save would put the old settings back into the roster.
function resetChar(id, saved) {   // saved: from the list of saved characters, never the copy in a lent team
  const own = !saved && lentCopy(); if (!own) delete S.roster[id];   // im geteilten oder gemessenen Team nur seine Kopie dort
  S.teams.forEach(t => {
    const T = t.team; if (!T || (own ? T !== S.team : lent(t))) return;
    for (const k of Object.keys(T.slots || {})) if (T.slots[k] && T.slots[k].id === id) T.slots[k] = newPlayer(id);
    if (T.libero && T.libero.id === id) T.libero = newPlayer(id);
    (T.bench || []).forEach((pl, i) => { if (pl && pl.id === id) T.bench[i] = newPlayer(id); });
  });
  // opened from the roster page and in no active team: the window shows the untouched draft
  if (S.sel.kind === 'roster' && S.sel.idx === id) S.rdraft = ownMembers().some(m => m.id === id) ? null : newPlayer(id);
  save();
}
function choosePlayer(id) {
  // a libero only plays in the libero spot: picked for a field spot he goes there (and replaces the libero); nobody else
  // fits the libero spot
  const c = ch(id);
  if (c.pos === 'Li' && S.sel.kind === 'slot') S.sel = {kind: 'libero', idx: 0};
  else if (c.pos !== 'Li' && S.sel.kind === 'libero') {
    const free = [1, 2, 3, 4, 5, 6].find(i => !S.team.slots[i]), fb = S.team.bench.findIndex(b => !b);
    if (free) S.sel = {kind: 'slot', idx: free}; else if (fb >= 0) S.sel = {kind: 'bench', idx: fb};
    else { toast('Auf den Libero-Platz passt nur ein Libero.'); return false; }
  }
  const old = getSel();
  // a character from the profile's roster comes with its saved settings, a new one with defaults
  setSel(S.roster[id] ? clone(S.roster[id]) : newPlayer(id, old));
  if (old && old.id !== id && S.sel.kind !== 'roster' && planDrop(S.team, old.id)) toast('Wechselplan angepasst');
  S.picking = false; save(); return true;
}
//~X_UI.24
let ALL_TAGS = null;
const allTags = () => ALL_TAGS || (ALL_TAGS = [...new Set(D.characters.flatMap(c => [...charTags(c)]))]);
// where the typed text sits in a tag: at its start, at the start of a later word, anywhere
const tagAt = (l, f) => { if (l.startsWith(f)) return [0, 0]; let i = l.indexOf(f); while (i > 0) { if (/[\s'"(-]/.test(l[i - 1])) return [1, i]; i = l.indexOf(f, i + 1); } i = l.indexOf(f); return i < 0 ? null : [2, i]; };
const tqWrap = input => `<div class="tq">${input}<div class="tsug" role="listbox" aria-label="Skill-Tags" hidden></div></div>`;
let tqN = 0;
// A search field with skill-tag suggestions: the typed letters in blue, the best tag marked on top. A tap or Enter keeps it as a
// filter chip under the field, the arrow keys move the mark, Escape closes the list, Backspace in the empty field drops the last
// chip. st = {q, tags: Set}, base() = the characters the other filters leave, onChange() redraws the cards.
function bindTagSearch(input, chipsEl, st, base, onChange) {
  const list = input.parentNode.querySelector('.tsug'), lid = 'tsug' + (++tqN);
  list.id = lid; input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', lid); input.setAttribute('aria-expanded', 'false');
  let hits = [], act = 0, keep = '', frag = '', shut = false;
  const compute = () => {
    hits = []; keep = ''; frag = '';
    const raw = st.q.trim().split(/\s+/).filter(Boolean), ws = qWords(st.q); if (!ws.length || ws.length !== raw.length) return;
    // the longest end of the text that is part of a tag: "kuroo power at" looks for "power at"
    for (let k = ws.length; k >= 1 && !hits.length; k--) {
      const f = ws.slice(-k).join(' ');
      const cand = allTags().filter(t => !st.tags.has(t)).map(t => ({t, at: tagAt(t.toLowerCase(), f)})).filter(h => h.at);
      if (!cand.length) continue;
      const pre = raw.slice(0, -k).join(' '), pool = base().filter(c => matchQ(c, pre, st.tags));
      hits = cand.map(h => Object.assign(h, {n: pool.filter(c => hasTags(c, new Set([...st.tags, h.t]))).length})).filter(h => h.n > 0)
        .sort((a, b) => a.at[0] - b.at[0] || b.n - a.n || a.t.localeCompare(b.t)).slice(0, 8);
      if (hits.length) { keep = pre; frag = f; }
    }
    act = Math.min(act, Math.max(0, hits.length - 1));
  };
  const hl = h => { const i = h.at[1], n = frag.length; return `${esc(h.t.slice(0, i))}<mark>${esc(h.t.slice(i, i + n))}</mark>${esc(h.t.slice(i + n))}`; };
  const draw = () => {
    const show = hits.length && !shut && document.activeElement === input;
    list.hidden = !show; input.setAttribute('aria-expanded', String(!!show));
    if (!show) { list.innerHTML = ''; input.removeAttribute('aria-activedescendant'); return; }
    list.innerHTML = `<p class="tsug-h">Skill-Tags</p>` + hits.map((h, i) => `<button type="button" role="option" tabindex="-1" id="${lid}-${i}" class="${i === act ? 'on' : ''}" aria-selected="${i === act}" data-tag="${esc(h.t)}"><span data-noi18n>${hl(h)}</span><small>${h.n === 1 ? '1 Spieler' : h.n + ' Spieler'}</small></button>`).join('');
    input.setAttribute('aria-activedescendant', `${lid}-${act}`);
    list.querySelectorAll('[data-tag]').forEach(b => b.addEventListener('click', () => pick(b.dataset.tag)));
  };
  const chips = () => {
    chipsEl.innerHTML = [...st.tags].map(t => `<button type="button" class="tchip" data-tdel="${esc(t)}" title="Tag entfernen"><span data-noi18n>${esc(t)}</span><b aria-hidden="true">×</b></button>`).join('');
    chipsEl.hidden = !st.tags.size;
    chipsEl.querySelectorAll('[data-tdel]').forEach(b => b.addEventListener('click', () => { st.tags.delete(b.dataset.tdel); chips(); compute(); draw(); onChange(); input.focus(); }));
  };
  const pick = t => { st.tags.add(t); st.q = keep; input.value = keep ? keep + ' ' : ''; st.q = input.value; act = 0; shut = false; chips(); compute(); onChange(); input.focus(); draw(); };
  // a press on the list keeps the focus in the field, so the list does not close before the click
  list.addEventListener('pointerdown', e => e.preventDefault());
  input.addEventListener('input', () => { st.q = input.value; act = 0; shut = false; compute(); draw(); onChange(); });
  input.addEventListener('focus', () => { compute(); draw(); });
  input.addEventListener('blur', () => setTimeout(draw, 0));
  input.addEventListener('keydown', e => {
    const open = !list.hidden;
    if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); }
    else if (open && e.key === 'Enter') { e.preventDefault(); pick(hits[act].t); }
    else if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut = true; draw(); }
    else if (e.key === 'Backspace' && !input.value && st.tags.size) { e.preventDefault(); st.tags.delete([...st.tags].pop()); chips(); compute(); draw(); onChange(); }
  });
  chips(); compute();
}
//~X_UI.25
const favIdx = id => { const i = FAV.indexOf(+id); return i < 0 ? Infinity : i; };
const favCmp = (a, b) => { const x = favIdx(a.id), y = favIdx(b.id); return x === y ? 0 : x - y; };
function toggleFav(id) {
  id = +id; const i = FAV.indexOf(id);
  if (i < 0) FAV.push(id); else FAV.splice(i, 1);
  store.set('favs', FAV);
  const c = ch(id); toast(i < 0 ? `★ ${c.name} ist jetzt Favorit Nr. ${FAV.length}` : `${c.name} ist kein Favorit mehr`);
  return i < 0;
}
const favBtn = (c, cls) => { const on = FAV.includes(c.id); return `<button type="button" class="fav ${cls || ''} ${on ? 'on' : ''}" data-fav="${c.id}" aria-pressed="${on}" aria-label="${on ? 'Aus den Favoriten nehmen' : 'Als Favorit markieren'}" title="${on ? 'Favorit · Klick nimmt ihn raus' : 'Als Favorit markieren: kommt nach oben'}">★</button>`; };
// a card with its star (the star is its own button next to the card, not inside it)
const pcardFav = (c, dup, own) => `<div class="pcw">${pcardHtml(c, dup, own)}${favBtn(c)}</div>`;
const bindFav = (root, redraw) => root.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); toggleFav(b.dataset.fav); redraw(); }));
function pcardHtml(c, dup, own) {
  return `<button type="button" class="pcard r-${c.rarity.toLowerCase()}" data-id="${c.id}" style="--sc:${SCHOOL_COL[c.school] || '#777'};--rc:${ROLE_COL[c.pos]}" ${dup ? `disabled title="${own ? 'Diese Karte ist schon im Team' : 'Eine andere Version dieses Charakters ist schon im Team'}"` : `title="${esc(c.name)}"`} aria-label="${esc(c.name)}, ${c.pos}, ${c.rarity}${dup ? (own ? ', schon im Team' : ', andere Version im Team') : ''}">
    <span class="tp"><i>${c.rarity}</i>${posIcon(c.pos)}</span>
    <span class="art">${HFH.ART.pic(c)}</span>${specStack(c)}
    <span class="nm">${esc(baseName(c.name))}</span>
    <span class="ver">${esc(verOf(c.name) || c.school)}</span>
    <span class="fl">${S.roster[c.id] ? `<i class="sv" title="Gespeichert: Lv ${S.roster[c.id].lv} · R${S.roster[c.id].R}">✓</i>` : ''}${HFH.isGlobal(c.id) ? '' : '<i class="jp">JP</i>'}</span>
    ${dup ? `<span class="inteam">${own ? 'im Team' : 'andere Version im Team'}</span>` : ''}
  </button>`;
}
function bindPicker(root, mode) {
  const grid = root.querySelector('.pgrid'), count = root.querySelector('.pk-count');
  const draw = () => {
    const q = pickQ.trim().toLowerCase();
    // "Passend": liberos for the libero spot, everybody (liberos included) for a field or bench spot
    let pos = pickPos; if (pos === 'auto') pos = 'all';
    const liFirst = pickPos === 'auto' && S.sel.kind === 'libero';
    const sel = getSel(), others = allMembers().filter(p => p !== sel);
    // a libero picked for a field spot goes to the libero spot, so for him the current libero does not count as taken
    const liMove = S.sel.kind === 'slot', othersLi = liMove ? allMembers().filter(p => p !== S.team.libero) : others;
    const taken = new Set(others.map(p => baseName(ch(p.id).name))), ownIds = new Set(others.map(p => p.id));
    const takenLi = new Set(othersLi.map(p => baseName(ch(p.id).name))), ownLi = new Set(othersLi.map(p => p.id));
    const mine = pickOwnOn() ? pickOwnHas() : null, noOwn = pickOwnMark();
    const keep = (c, posOk) => {
      if (!posOk(c)) return false;
      if (mine && !mine(c)) return false;
      if (!pickLow && ['SR', 'R', 'N'].includes(c.rarity)) return false;
      if (pickRar.size && !pickRar.has(c.rarity)) return false;
      if (pickSpec.size && !c.specialty.some(s => pickSpec.has(s))) return false;
      if (pickSchool.size && !pickSchool.has(c.school)) return false;
      if (pickGlobal && !HFH.isGlobal(c.id)) return false;
      return matchQ(c, q, pickTags);
    };
    const posOk = c => pos === 'all' || c.pos === pos;
    const items = vChars().filter(c => keep(c, posOk)).sort((a, b) => (liFirst ? (b.pos === 'Li') - (a.pos === 'Li') : 0) || favCmp(a, b) || ((BORDER[a.id] ?? 9999) - (BORDER[b.id] ?? 9999)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || a.name.localeCompare(b.name));
    count.textContent = items.length === 1 ? '1 Spieler' : items.length + ' Spieler';
    // a search for the libero spot that also fits other players says how many
    let more = '';
    if (q && pickPos === 'auto' && pos === 'Li') {
      const n = vChars().filter(c => keep(c, x => x.pos !== 'Li')).length;
      if (n) more = `<p class="hint pk-more">${n === 1 ? '1 weiterer Spieler passt, er spielt aber nicht als Libero.' : `${n} weitere Spieler passen, sie spielen aber nicht als Libero.`}</p>`;
    }
    grid.innerHTML = more + (items.map(c => { const li = liMove && c.pos === 'Li', dup = (li ? takenLi : taken).has(baseName(c.name)), h = pcardFav(c, dup, (li ? ownLi : ownIds).has(c.id));
      return noOwn && !dup && noOwn(c) ? h.replace('<div class="pcw">', '<div class="pcw noown">').replace(/<\/div>$/, '<span class="pc-no">nicht im Besitz</span></div>') : h; }).join('')
      || `<p class="muted" style="padding:10px">${mine ? 'Dein Account hat hier keine Karte. „Nur meine“ ausschalten zeigt alle.' : 'Keine Treffer.'}</p>`);
    bindFav(grid, draw);
    // in the player bank the cards can also be dragged onto a spot on the court
    if (mode === 'bank') grid.querySelectorAll('.pcard:not(:disabled)').forEach(b => { b.addEventListener('pointerdown', dragDown); b.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); }); });
    grid.querySelectorAll('.pcard').forEach(b => b.addEventListener('click', () => {
      if (Date.now() - dragEnd < dragQuiet) return;
      const id = +b.dataset.id;
      if (!choosePlayer(id)) return;
      if (mode !== 'modal') { S.modal = true; modalView = null; }
      renderAll();
      toast(ch(id).name + ' → ' + selLabel());
    }));
  };
  // the cards before the search, for the numbers in the tag suggestions
  const base = () => { const pos = pickPos === 'auto' ? 'all' : pickPos, mine = pickOwnOn() ? pickOwnHas() : null; return vChars().filter(c => (!mine || mine(c)) && (pos === 'all' || c.pos === pos) && (pickLow || !['SR', 'R', 'N'].includes(c.rarity)) && (!pickRar.size || pickRar.has(c.rarity)) && (!pickSpec.size || c.specialty.some(s => pickSpec.has(s))) && (!pickSchool.size || pickSchool.has(c.school)) && (!pickGlobal || HFH.isGlobal(c.id))); };
  bindTagSearch(root.querySelector('.pk-q'), root.querySelector('.tchips'), pickSt, base, draw);
  root.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.g, v = b.dataset.v;
    if (g === 'pos') pickPos = v;
    else if (g === 'glob') pickGlobal = !pickGlobal;
    else if (g === 'own') pickOwnToggle();
    else if (g === 'low') pickLow = !pickLow;
    else { const set = g === 'rar' ? pickRar : g === 'spec' ? pickSpec : pickSchool; if (set.has(v)) set.delete(v); else set.add(v); }
    root.querySelectorAll('.chip').forEach(x => { const on = chipOn(x.dataset.g, x.dataset.v); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  const back = root.querySelector('.pk-back'); if (back) back.addEventListener('click', () => { S.picking = false; renderModal(); });
  draw();
}

// player editor
function fillDesc(sk, p, slot) {
  const lv = slot === 'S4' ? p.skill.S4 : slot.startsWith('S') ? Math.max(1, +p.skill[slot] || 1) : null;
  return esc(sk.desc.replace(/\\n/g, ' ')).replace(/\{(\d+)\}/g, (_, i) => { const raw = sk.params[+i]; if (raw == null) return '?'; const parts = String(raw).split('/'); if (parts.length === 1) return parts[0]; const v = parts[Math.min(parts.length, lv || parts.length) - 1]; return `<b>${v}</b>`; });
}
const SEC_DE = {Awareness: 'Awareness', Strength: 'Strength', AtkTech: 'Attack Technique', Reflex: 'Reflex', Spirit: 'Spirit', DefTech: 'Defense Technique'};
// in-game style numbers: one decimal for base values, percent truncated to two decimals (18.66 %)
const fmt1 = v => (Math.floor(v * 10 + 1e-6) / 10).toLocaleString(LOC(), {minimumFractionDigits: 1, maximumFractionDigits: 1});
const fmtP = v => (Math.floor(v * 100 + 1e-6) / 100).toLocaleString(LOC(), {maximumFractionDigits: 2}) + (HFH.LANG === 'en' ? '%' : ' %');
//~X_UI.26
function rateHtml(p) {
  const rt = ratingOf(p); if (!rt) return '';
  const s = rt.stats;
  const atk = k => k === 'Quick' || k === 'Power';
  const rows = ['Quick', 'Power', 'Set', 'Serve', 'Receive', 'Block', 'Save'].map(k => `<tr class="${atk(k) && k !== rt.spikeStat ? 'off' : ''}"><th>${STATDE[k]}</th><td>${fmt1(s.base[k])}</td><td class="g">+${fmt(Math.floor(s.green[k] + 1e-6))}</td><td><b>${fmt(Math.floor(s.basic[k] + 1e-6))}</b></td></tr>`).join('');
  const sec = HFH.POT_SEC.map(k => { const b = s.secBase[k] || 0, t = s.sec[k] || 0; return `<tr><th>${SEC_DE[k]}</th><td>${fmtP(b)}</td><td class="g">${t - b > 1e-9 ? '+' + fmtP(t - b) : ''}</td><td><b>${fmtP(t)}</b></td></tr>`; }).join('');
  const part = (l, v) => `<span class="rp"><span>${l}</span> <b>+${fmt(v)}</b></span>`;
  return `<div class="rtbox">
      <div class="rt-n"><small>Rating</small><b>≈ ${fmt(rt.total)}</b></div>
      <div class="rt-p adv-only"><span class="rp"><span>6 Werte (1:1)</span> <b>${fmt(rt.hex)}</b></span>${part('Bonus-%', rt.parts.bonus)}${part('Skills + Resonance', rt.parts.skills + rt.parts.train)}${rt.parts.set4 ? part('4er-Set', rt.parts.set4) : ''}${rt.parts.mem ? part('Memory-Effekt', rt.parts.mem) : ''}</div>
    </div>
    <details class="sinfo-d adv-only" ${statsOpen ? 'open' : ''}><summary>Werte wie im Spiel (Stats Info)</summary>
      <div class="sinfo"><table><thead><tr><th>Grundwert</th><td>Basis</td><td>Bonus</td><td>Gesamt</td></tr></thead><tbody>${rows}</tbody></table>
      <table><thead><tr><th>Bonuswert</th><td>Basis</td><td>Bonus</td><td>Gesamt</td></tr></thead><tbody>${sec}</tbody></table></div>
      <p class="hint">Bonus = Sammlungs-Bonds, Resonance, Memory-Grundwerte, Potentials, Training und Player Gallery, wie in der Stats Info im Spiel. Die Cheer-Sammlung zählt dort nicht mit (im Match schon). Das Training kommt aus den Spieldateien (ab R): mit freiem Skill 3 alle sechs Schritte, sonst die eingetragenen. Die Gallery-Punkte stehen unter Regeln.</p>
    </details>
    <p class="hint">Rating: Die sechs Hexagon-Werte zählen 1:1, der schwächere Angriffswert zählt nicht. Bonuswerte zählen je 1 % mit 30 (Awareness, Reflex), 15 (Strength, Spirit) oder 40 (Attack und Defense Technique), skaliert mit den weißen Grundwerten. Potential-Teile zählen nur über ihre Werte, ein 4er-Set-Effekt gibt etwa 250. Skills, Resonance und der Memory-Effekt sind auf etwa ±25 gemessen.</p>`;
}
// the level by hand or read in the game (coll.scan) where it counts more than the computed one a, like HFH.collLevel; how many of them
const collUp = (id, a) => { const v = +S.coll.lv[id] || 0; return v > (+a || 0) && (+a > 0 || S.coll.scan) ? v : null; };
const collUpN = A => Object.keys(S.coll.lv).filter(id => !A || collUp(id, A[id])).length;
// a computed collection level (from your players) with a choice above it, for the case right after a rank-up (4.63.124). A level read
// in the game counts also where a member is missing today (4.63.180); up to 23.12.2026 "aus" stood here although it was counted.
const collAutoSel = (id, autoL, nm, attr) => {
  const a = +autoL || 0, cur = collUp(id, a);
  if (!a || a >= 5) return `<span class="ai-bdauto" title="${esc(at(a ? 'bondAutoT' : cur ? 'bondReadT' : 'bondMissing'))}">${a || cur ? 'Lv ' + (a || cur) : esc(at('off'))}</span>`;
  return `<select ${attr}="${id}" aria-label="${esc(nm)}: Stufe" title="aus deinen Spielern berechnet: Lv ${a}. Nach einem Rang-Up kann sie eine Stufe zu niedrig sein, dann hier höher stellen."><option value="" ${cur == null ? 'selected' : ''}>Lv ${a} (berechnet)</option>${[1, 2, 3, 4, 5].filter(l => l > a).map(l => `<option value="${l}" ${cur === l ? 'selected' : ''}>Lv ${l}</option>`).join('')}</select>`;
};
const collTeam = () => ({collLv: collOf().def, collLvs: collOf().lv, collAuto: collOf().auto, collScan: !!collOf().scan});
// the bonds of a player with their rule. The level for all bonds has a say only where nothing is computed (23.12.2026: it stood here without effect)
function collBoxHtml(p) {
  const A = collOf().auto, n = A && S.coll.scan ? 0 : collUpN(A), rule = 'Sammlungs-Bonds gehören zum Konto und zählen auch ohne die Partner im Team. Jeder Bond hat eine eigene Stufe (Lv 1 bis 5: +5/7/9/12/15 und +1 bis 5 % vom Grundwert), die für alle seine Mitglieder gilt.';
  const hint = `<p class="hint">${rule} ${A ? 'Sie kommt von selbst aus deinen Spielern: Der niedrigste Rang (Sterne) unter den Mitgliedern zählt, und ohne eins davon ist der Bond aus.' : 'Nicht gesetzte Bonds nutzen die Standard-Stufe.'}</p>`;
  const def = A ? '' : `<label class="field"><span>Standard-Stufe</span><select id="pCdef">${[0, 1, 2, 3, 4, 5].map(l => `<option value="${l}" ${+S.coll.def === l ? 'selected' : ''}>${l ? 'Lv ' + l : 'aus'}</option>`).join('')}</select></label>`;
  return `<h3>Sammlung <span class="muted small">Bonds → Collection</span></h3>${A ? hint : ''}
    <div id="pColl">${collHtml(p)}</div>
    ${def || n ? `<div class="cdef">${def}${n ? `<button class="btn small ghost" id="pCreset" type="button">Eigene Stufen zurücksetzen (${n})</button>` : ''}</div>` : ''}${A ? '' : hint}`;
}
const collReset = () => { S.coll.lv = {}; delete S.coll.scan; toast(collAutoNow() ? 'Sammlungs-Bonds wieder aus deinen Spielern' : 'Sammlungs-Bonds auf Standard'); };
function collHtml(p) {
  const list = HFH.collOf(p.id);
  if (!list.length) return '<p class="muted small">Dieser Spieler bekommt aus Sammlungs-Bonds keine Werte.</p>';
  const base = HFH.baseStats(p.id, p.lv, true, HFH.cfgStar(p)), T = collTeam(), who = collWho(), srv = collSrv(), soon = collSoon();
  return `<div class="coll">${list.map(({b, stat}) => {
    // 23.12.2026: a bond that cannot be active in this version of the game (rule collOut) says so and counts nothing
    const spaet = b.id in soon, on = !spaet && HFH.collOut(b, {cc: S.cc, debJp: srv.jp, D: {glf: srv.glf}, team: T}), L = HFH.collLevel(T, b.id), nm = b.name[HFH.LANG] || b.name.en, v = on ? HFH.collBonus(L, base[stat]) : 0;
    const mates = Object.keys(b.chars).filter(id => +id !== p.id), names = l => esc(l.map(id => ch(+id) ? HFH.shortName(ch(+id).name) : id).join(', '));
    const miss = on && T.collAuto && !L ? mates.filter(id => !who(+id)) : [], out = on ? '' : spaet ? `<span>zählt hier nicht, kommt erst später</span><span data-noi18n>: ${names(Object.keys(b.chars).filter(id => HFH.SP_ORDER.indexOf(+id) > SOONV.at[S.teams[S.cur].fixed]))}</span>` : b.jp ? '<span>nur in Japan</span>' : `<span>noch nicht in Global</span><span data-noi18n>: ${names(Object.keys(b.chars).filter(id => !HFH.isGlobal(+id)))}</span>`;
    return `<div class="crow"><div class="cn"><b data-noi18n>${esc(nm)}</b><small data-noi18n>${names(mates)}</small>${miss.length ? `<small class="c-miss"><span>fehlt dir:</span> <span data-noi18n>${names(miss)}</span></small>` : ''}${out ? `<small class="c-out">${out}</small>` : ''}</div><span class="cs">${STATDE[stat]}</span>
      ${T.collAuto ? collAutoSel(b.id, T.collAuto[b.id], nm, 'data-coll') : `<select data-coll="${b.id}" aria-label="${esc(nm)}: Stufe">${[0, 1, 2, 3, 4, 5].map(l => `<option value="${l}" ${L === l ? 'selected' : ''}>${l ? 'Lv ' + l : 'aus'}</option>`).join('')}</select>`}
      <b class="cv">${v ? '+' + fmt(Math.floor(v + 1e-6)) : '–'}</b></div>`;
  }).join('')}</div>`;
}
// the Stat Buff list of the game: per basic stat a flat and a % value, the bonus stats in %
const BUFF_ROWS = [['Power', 'Power Attack'], ['Quick', 'Quick Attack'], ['Set', 'Set'], ['Serve', 'Serve'], ['Receive', 'Receive'], ['Block', 'Block'], ['Save', 'Save']];
const BUFF_SEC = [['Awareness', 'Awareness'], ['Reflex', 'Reflex'], ['Strength', 'Strength'], ['Spirit', 'Spirit'], ['AtkTech', 'Attack Technique'], ['DefTech', 'Defense Technique']];
function potEditorHtml(p, setSel4) {
  const b = HFH.potBuff(p.pot);
  const inp = (k, l, pct) => `<span class="bbx">+<input type="number" inputmode="decimal" min="0" step="${pct ? '0.1' : '1'}" data-buff="${k}" value="${b[k] ? b[k] : ''}" placeholder="0" aria-label="${l}${pct ? ' %' : ''}">${pct ? '<i>%</i>' : ''}</span>`;
  const rows = BUFF_ROWS.map(([k, l]) => `<tr><th>${l}</th><td>${inp(k + 'Flat', l, false)}</td><td>${inp(k + 'Pct', l, true)}</td></tr>`).join('')
    + BUFF_SEC.map(([k, l]) => `<tr><th>${l}</th><td></td><td>${inp(k, l, true)}</td></tr>`).join('');
  return `<div class="fields wide">${setSel4('set4', '4er-Set')}${setSel4('set2', '2er-Set')}</div>
    <h4>Stat Buff</h4>
    <p class="hint basic">Schreib die Werte aus dem Spiel ab: Player Potential → Stat Buff, mit dem Pfeil › alle Seiten. Was dort nicht steht, bleibt leer.</p>
    <table class="btbl"><thead><tr><th>Wert</th><td>flach</td><td>%</td></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">Die Boni der 2er- und 4er-Sets stehen nicht in dieser Liste. Sie kommen über die Sets oben dazu, wie unter Set Effect im Spiel.</p>`;
}
//~X_UI.27
const POT_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
//~X_UI.28
const POT_STAT_NAME = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Receive: 'Receive', Block: 'Block', Save: 'Save', Awareness: 'Awareness', Reflex: 'Reflex', Strength: 'Strength', Spirit: 'Spirit', AtkTech: 'Attack Technique', DefTech: 'Defense Technique'};
const potKeyName = k => { const m = String(k).match(/^(\w+?)(Flat|Pct)$/); return m ? POT_STAT_NAME[m[1]] + (m[2] === 'Pct' ? ' %' : '') : POT_STAT_NAME[k] || k; };
//~X_UI.29
const potValTxt = (k, v) => /Flat$/.test(k) ? '+' + fmt(Math.round(v)) : '+' + (Math.floor(v * 100 + 1e-6) / 100).toLocaleString(LOC(), {maximumFractionDigits: 2}) + (HFH.LANG === 'en' ? '%' : ' %');
//~X_UI.30
// the six pieces of a player; without pieces yet they come from the preset the list matches (Korai's real ones), else they are worked out from the list (potInfer)
function potSlots(p) {
  const pot = p.pot;
  if (pot && Array.isArray(pot.slots)) return HFH.POT_SLOTS.map((s, i) => pot.slots[i] ? clone(pot.slots[i]) : null);
  if (!pot || (!pot.set4 && !pot.set2)) return HFH.POT_SLOTS.map(() => null);
  const k = potPresetKey(pot);
  if (k !== 'custom' && POT[k].raw) return potSlotsFromPreset(POT[k].raw);
  return clone(potInfer(pot).slots);
}
//~X_UI.31
// pieces for potentials that only exist as list totals: the main stats on II, IV and VI and the levels that explain the totals
// best (a main stat at +12 is 12.5 rolls, so it never looks like whole rolls), the rest as substat rolls spread over the pieces.
// Which roll sits on which piece is a guess; the totals stay the same. ok: the totals fit six pieces.
let potInferMemo = null;
function potInfer(pot) {
  const key = JSON.stringify([pot.set4, pot.set2, pot.buff]);
  if (potInferMemo && potInferMemo.key === key) return potInferMemo.res;
  const buff = HFH.potBuff(pot), s2 = pot.set2 || pot.set4, s4 = pot.set4 || pot.set2;
  let res;
  if (!Object.values(buff).some(v => +v > 0)) res = {slots: potBare([s2, s2, s4, s4, s4, s4]), ok: false, empty: true};
  else {
    let best = null;
    for (const sets of s2 === s4 ? [[s2, s2, s4, s4, s4, s4]] : [[s2, s2, s4, s4, s4, s4], [s4, s2, s2, s4, s4, s4]])
      for (const m2 of HFH.POT_MAIN.II) for (const m4 of HFH.POT_MAIN.IV) for (const m6 of HFH.POT_MAIN.VI) {
        const fit = potFit(buff, [HFH.setStat(sets[0]), m2, 'Serve', m4, 'Receive', m6]);
        if (!best || fit.score < best.score - 1e-9) best = Object.assign(fit, {sets, mains: [null, m2, null, m4, null, m6]});
      }
    const slots = potBare(best.sets, best.mains, best.lv);
    res = {slots, ok: potPlace(slots, best.rolls) && best.clean};
  }
  potInferMemo = {key, res};
  return res;
}
function potFit(buff, mains) {
  const by = {}, lv = [12, 12, 12, 12, 12, 12], rolls = {};
  mains.forEach((st, i) => { const k = potMainKey(HFH.POT_SLOTS[i], st); (by[k] = by[k] || []).push(i); });
  const val = (i, l) => HFH.potMain(mains[i], l, !!HFH.POT_FLATSLOT[HFH.POT_SLOTS[i]]);
  let score = 0, clean = true;
  for (const k of new Set([...Object.keys(buff).filter(x => +buff[x] > 0), ...Object.keys(by)])) {
    const b = +buff[k] || 0, base = HFH.potSubBase(k), idx = (by[k] || []).slice(0, 2);
    if (!base) continue;
    const pen = ls => { const r = (b - idx.reduce((a, i, j) => a + val(i, ls[j]), 0)) / base; return {r, p: (r < -0.02 ? 100 * -r : 0) + 10 * Math.abs(r - Math.round(r)) + 0.01 * ls.reduce((a, l) => a + 12 - l, 0)}; };
    let e = null;
    if (idx.length && !b) e = {ls: idx.map(() => 12), r: 0, p: 50 * idx.length, miss: true};
    else {
      const L = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
      for (const l1 of idx.length ? L : [null]) for (const l2 of idx.length > 1 ? L : [null]) {
        const ls = [l1, l2].slice(0, idx.length), x = pen(ls);
        if (!e || x.p < e.p - 1e-9) e = Object.assign({ls}, x);
      }
    }
    idx.forEach((i, j) => { lv[i] = e.ls[j]; });
    score += e.p;
    const n = Math.max(0, Math.round(e.r));
    if (n) rolls[k] = n;
    if (e.miss || e.r < -0.05 || Math.abs(e.r - Math.round(e.r)) > 0.1) clean = false;
  }
  const tot = Object.values(rolls).reduce((a, n) => a + n, 0), cap = lv.reduce((a, l) => a + potMaxRolls(l), 0);
  if (tot > cap) { score += 5 * (tot - cap); clean = false; }
  return {score, lv, rolls, clean};
}
//~X_UI.32
// what a guide build has: main stats per slot and the substats of every piece
function guideInfo(gp) {
  const sl = potSlotsFromPreset(gp.raw), sub = k => potKeyName(k) + (/Flat$/.test(k) ? ' flach' : '');
  const ms = HFH.POT_SLOTS.map((slot, i) => `${slot} ${potKeyName(potMainKey(slot, potMainOf(slot, sl[i])))}${HFH.POT_FLATSLOT[slot] ? ' +300' : ''}`);
  return `Alle sechs Teile +12. Hauptwerte: ${ms.join(' · ')}. Nebenwerte auf jedem Teil: ${sub(gp.top[0])} 5×, ${gp.top.slice(1).map(sub).join(', ')} je 1×.`;
}
//~X_UI.33
function avgInfo(gp) {
  const sub = k => potKeyName(k) + (/Flat$/.test(k) ? ' flach' : '');
  return `Alle sechs Teile +12, Hauptwerte wie im Guide. Nebenwerte wie auf guten echten Teilen: je Teil 2 bis 3 gute (aus ${gp.top.map(sub).join(', ')}), davon einer mit 2 Extra-Würfen und manchmal einer mit 1, der Rest auf ${gp.bad.map(sub).join(' und ')} (bringt nichts). Zusammen 30 von 45 Würfen auf guten Werten, perfekt wären 48 von 48.`;
}
//~X_UI.34
function potSlotHtml(pc, j) {
  const I = HFH.POTIMG, on = pc && pc.set, sel = j === potSlot;
  return `<button type="button" class="pslot ps${j} ${sel ? 'on' : ''}" data-pslot="${j}" aria-pressed="${sel}" aria-label="Platz ${POT_ROMAN[j]}${on ? `: ${esc(pc.set)} +${pc.lv}` : ''}">
      <img class="ps-o" src="${I.outer}" alt="" draggable="false"><img class="ps-f" src="${I.f[j]}" alt="" draggable="false">
      ${on ? `<img class="ps-bg" src="${I.ssr}" alt="" draggable="false"><img class="ps-ic" src="${I.icon[pc.set] || ''}" alt="" draggable="false"><span class="ps-lv">+${pc.lv}</span>`
        : `<img class="ps-bg" src="${I.empty}" alt="" draggable="false"><img class="ps-n" src="${I.num[j]}" alt="" draggable="false">`}</button>`;
}
function potEdHtml(slots) {
  const j = potSlot, slot = HFH.POT_SLOTS[j], pc = slots[j];
  // the set buttons show the game's set pictures; the name and both effects come up on hover (title) and stand in the header once chosen
  const setTip = s => { const t = HFH.POTSET_TXT[s] || {}; return [s, t.two ? '2: ' + t.two : '', t.four ? '4: ' + t.four : ''].filter(Boolean).join('\n'); };
  const setBtns = HFH.POT_SETS.map(s => `<button type="button" class="pse-set ${pc && pc.set === s ? 'on' : ''}" data-pset="${esc(s)}" aria-pressed="${!!(pc && pc.set === s)}" title="${esc(setTip(s))}" data-noi18n><img src="${HFH.POTIMG.icon[s] || ''}" alt="" draggable="false"><span>${esc(s)}</span></button>`).join('');
  const head = `<div class="pse-h"><span class="pse-no">${slot}</span><b>Platz ${slot}</b>${pc && pc.set ? `<span class="pse-sn" data-noi18n>${esc(pc.set)}</span><button type="button" class="btn small ghost" data-pset="">Teil entfernen</button>` : ''}</div>`;
  const grid = `<div class="pse-k">Set</div><div class="pse-sets" role="group" aria-label="Set wählen">${setBtns}</div>`;
  if (!pc || !pc.set) return head + `<p class="hint basic">Platz ${slot} ist leer. Wähl ein Set, dann Hauptwert, Stufe und Nebenwerte.</p>` + grid;
  const st = potMainOf(slot, pc), mk = potMainKey(slot, st), lv = Math.max(0, Math.min(12, +pc.lv || 0));
  const fixed = slot === 'I' ? 'kommt vom Set' : HFH.POT_FIXED[slot] ? 'fest auf diesem Platz' : '';
  const mainCtl = fixed ? `<span class="pse-fix"><b data-noi18n>${potKeyName(mk)}</b> <small>${fixed}</small></span>`
    : `<select id="psMain" aria-label="Hauptwert">${HFH.POT_MAIN[slot].map(o => `<option value="${o}" ${o === st ? 'selected' : ''}>${potKeyName(potMainKey(slot, o))}</option>`).join('')}</select>`;
  const used = potUsed(pc), cap = potMaxRolls(lv), subs = Object.entries(pc.subs || {});
  const subRow = ([k, n]) => `<div class="pse-sub">
      <select data-psk="${k}" aria-label="Nebenwert">${POT_SUBKEYS.map(o => `<option value="${o}" ${o === k ? 'selected' : ''} ${o !== k && pc.subs[o] != null ? 'disabled' : ''}>${potKeyName(o)}</option>`).join('')}</select>
      <span class="pse-st"><button type="button" data-psd="${k}" aria-label="Ein Wurf weniger">−</button><b>${n}×</b><button type="button" data-psi="${k}" ${used >= cap || n >= 5 ? 'disabled' : ''} aria-label="Ein Wurf mehr">+</button></span>
      <span class="pse-v">${potValTxt(k, HFH.potSubBase(k) * n)}</span></div>`;
  return head + grid + `
    <div class="pse-row"><div class="pse-k">Hauptwert</div><div class="pse-main">${mainCtl}<span class="pse-v">${potValTxt(mk, HFH.potMain(st, lv, !!HFH.POT_FLATSLOT[slot]))}</span></div></div>
    <div class="pse-row"><div class="pse-k">Stufe <b class="pse-lvn" id="psLvN">+${lv}</b></div><input type="range" id="psLv" min="0" max="12" step="1" value="${lv}" aria-label="Stufe"></div>
    <div class="pse-row"><div class="pse-k">Nebenwerte <span class="pse-cnt ${used > cap ? 'bad' : ''}">${used}/${cap} Würfe</span></div>
      ${subs.map(subRow).join('') || '<p class="hint basic">Noch keine Nebenwerte.</p>'}
      ${subs.length < 4 && used < cap ? '<button type="button" class="btn small" id="psAdd">+ Nebenwert</button>' : ''}</div>
    <p class="hint">Ein Teil startet mit 3 oder 4 Nebenwerten und bekommt auf +3, +6, +9 und +12 je einen Wurf dazu: bis 4 Nebenwerte, dann ein Extra-Wurf auf einen davon (höchstens 5 Würfe auf einem).</p>`;
}
function potCircleHtml(p) {
  const slots = potSlots(p), I = HFH.POTIMG, r = potCalc(slots);
  const effs = Object.entries(r.sets).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([s, n]) => {
    const t = HFH.POTSET_TXT[s] || {};
    return `<div class="pset"><img src="${I.icon[s] || ''}" alt="" draggable="false"><div><b data-noi18n>${esc(s)}</b> <small>${n}×</small>
      <div class="pset-e"><span class="pset-t">2er-Set</span> <span data-noi18n>${esc(t.two || '')}</span></div>
      ${n >= 4 ? `<div class="pset-e"><span class="pset-t">4er-Set</span> <span data-noi18n>${esc(t.four || '')}</span></div>` : ''}</div></div>`;
  }).join('');
  const tot = Object.entries(r.buff).sort((a, b) => POT_SUBKEYS.indexOf(a[0]) - POT_SUBKEYS.indexOf(b[0])).map(([k, v]) => `<span class="ptot"><small data-noi18n>${potKeyName(k)}</small><b>${potValTxt(k, v)}</b></span>`).join('');
  // where the pieces come from: stored in the circle, or worked out from the list (then the list counts until a change here)
  const inf = p.pot && !Array.isArray(p.pot.slots) && (p.pot.set4 || p.pot.set2) && potPresetKey(p.pot) === 'custom' ? potInfer(p.pot) : null;
  const note = inf ? (inf.empty ? '<p class="hint warn">In der Liste stehen nur die Sets. Der Kreis zeigt sie auf +12 ohne Nebenwerte. Gerechnet wird mit der Liste, bis du hier etwas änderst.</p>'
      : inf.ok ? '<p class="hint">Die Teile sind aus der Liste abgeleitet: Hauptwerte, Stufen und Würfe ergeben dieselbe Summe, nur welcher Wurf auf welchem Teil liegt, ist geraten. Stell sie so ein, wie sie im Spiel stehen.</p>'
      : '<p class="hint warn">Die Liste passt nicht ganz zu sechs Teilen (zum Beispiel fehlt ein Hauptwert). Der Kreis zeigt die nächste Lösung. Gerechnet wird mit der Liste, bis du hier etwas änderst.</p>')
    : p.pot && p.pot.src === 'list' ? '<p class="hint warn">Die Liste wurde nach dem Kreis geändert. Gerechnet wird mit der Liste. Änderst du hier etwas, gilt wieder der Kreis und die Änderungen aus der Liste fallen weg.</p>'
    : p.pot && !Array.isArray(p.pot.slots) && Object.values(HFH.potBuff(p.pot)).some(v => +v > 0) ? '<p class="hint warn">In der Liste stehen Werte, aber keine Sets. Im Kreis braucht jedes Teil ein Set. Gerechnet wird mit der Liste, bis du hier etwas änderst.</p>' : '';
  return `${note}<div class="pcirc-wrap">
    <div class="pcirc" role="group" aria-label="Potential-Kreis">${slots.map(potSlotHtml).join('')}<img class="pc-ring" src="${I.ring}" alt="" draggable="false"><img class="pc-ball" src="${I.ball}" alt="" draggable="false"><img class="pc-man" src="${I.man}" alt="" draggable="false"></div>
    <div class="pse">${potEdHtml(slots)}</div>
  </div>
  <div class="psets"><h4>Set-Effekte</h4>${effs || '<p class="hint basic">Noch kein Set-Effekt: 2 Teile eines Sets geben den 2er-Effekt, 4 Teile zusätzlich den 4er-Effekt.</p>'}</div>
  ${tot ? `<div class="ptots"><h4>Summe wie „Stat Buff“ im Spiel</h4><div class="ptot-l">${tot}</div></div>` : ''}
  ${statsInfoHtml(p)}`;
}
// the game's Stats Info (Player Stats → Stats Info) for this player: the white value is his own, the green one is what
// potentials (set effects included), memory, resonance, collection and training add. 4.63.158
const SI_GROUPS = [['atk', 'Basic Attack Stats', [['Quick', 'Quick Attack'], ['Power', 'Power Attack'], ['Set', 'Set'], ['Serve', 'Serve']], 0],
  ['atk', 'Bonus Attack Stats', [['Awareness', 'Awareness'], ['Strength', 'Strength'], ['AtkTech', 'Attack Technique']], 1],
  ['def', 'Basic Defense Stats', [['Receive', 'Receive'], ['Block', 'Block'], ['Save', 'Save']], 0],
  ['def', 'Bonus Defense Stats', [['Reflex', 'Reflex'], ['Spirit', 'Spirit'], ['DefTech', 'Defense Technique']], 1]];
function statsInfoHtml(p) {
  let s = null; try { s = HFH.staticStats(p, ratingCtx()); } catch (e) { s = null; }
  if (!s) return '';
  const raw = HFH.baseStats(p.id, s.lv, true), one = v => (Math.round(v * 10) / 10).toLocaleString(LOC(), {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const row = (k, name, sec) => {
    const base = sec ? (s.secBase[k] || 0) : raw[k], add = sec ? (s.sec[k] || 0) - (s.secBase[k] || 0) : s.green[k];
    return `<div class="si-r"><span data-noi18n>${name}</span><b>${one(base)}${sec ? '%' : ''}</b><i>${add > 0.049 ? '+' + one(add) + (sec ? '%' : '') : ''}</i></div>`;
  };
  return `<div class="stinfo"><h4 data-noi18n>Stats Info</h4>
    <div class="si-g">${SI_GROUPS.map(([c, t, rows, sec]) => `<div class="si-b ${c}"><h5 data-noi18n>${t}</h5>${rows.map(([k, n]) => row(k, n, sec)).join('')}</div>`).join('')}</div>
    <p class="hint">Wie „Stats Info“ im Spiel: links der eigene Wert, grün der Zuwachs aus Potentials (mit Set-Effekten), Memory, Resonanz, Sammlung und Training. Effekte der Aufstellung (Bonds, Schule, Coach) und des Matches zählen hier nicht.</p></div>`;
}
// saved in the roster (tick) or not; a saved character can be reset, with a second click to confirm
function kstHtml(p) {
  const lend = lentCopy();
  if (!lend && !S.roster[p.id]) return '<div class="kst" id="pkst" tabindex="-1"><span class="badge gen">noch nicht gespeichert</span></div>';
  if (resetAsk === p.id) return `<div class="kst ask" id="pkst" tabindex="-1" role="group" aria-label="Zurücksetzen">${lend ? `<span class="kq" data-noi18n>${esc(gt('reset'))}</span>` : '<span class="kq">Alle Einstellungen dieses Charakters zurücksetzen? Der Haken verschwindet.</span>'}
    <span class="row" style="gap:6px"><button class="btn small warnb" id="presetok" type="button">Ja, zurücksetzen</button><button class="btn small ghost" id="presetno" type="button">Abbrechen</button></span></div>`;
  return `<div class="kst" id="pkst" tabindex="-1">${lend ? `<span class="hint" data-noi18n>${esc(gt('info'))}</span>` : '<span class="kok"><i class="svl" aria-hidden="true">✓</i>im Kader gespeichert</span>'}<button class="btn small ghost" id="preset" type="button">Zurücksetzen</button></div>`;
}
// ---------------------------------------------------------------- skills like on hfh-builder (05.11.2026)
// One tab per skill (Skill 1–4, Resonance, Bonds). A skill shows its name, its tags as pills in the builder's colors (blue
// Ultimate, green Active or Passive, red the main effect, orange the second one), the cooldown and the text with the values of
// the chosen level in yellow. The level buttons on the right set the skill level like the S1–S4 fields above.
let skvTab = 'S1';
const SKV_KIND = new Set(['Ultimate', 'Active', 'Passive']);
function skvTags(tags) {
  const t = tags || [], eff = t.filter(x => !SKV_KIND.has(x));
  const out = [...t.filter(x => x === 'Ultimate').map(x => [x, 'u']), ...t.filter(x => x === 'Active' || x === 'Passive').map(x => [x, 'k']), ...eff.slice(1).reverse().map(x => [x, 'e2']), ...eff.slice(0, 1).map(x => [x, 'e1'])];
  return out.length ? `<div class="skv-tags" data-noi18n>${out.map(([x, k]) => `<span class="skt ${k}">${esc(x)}</span>`).join('')}</div>` : '';
}
// the text with the values of one level in yellow; the "[Lv.1]:" in front goes, the level buttons show it
function skvText(desc, params, lv) {
  return esc(String(desc || '').replace(/\\n/g, ' ').replace(/^\[Lv\.\{0\}\]:?\s*/i, '')).replace(/\{(\d+)\}(%?)/g, (_, i, pc) => {
    const raw = (params || [])[+i]; if (raw == null) return '?' + pc;
    const parts = String(raw).split('/'); if (parts.length === 1) return parts[0] + pc;
    return `<em class="skv-v">${parts[Math.min(parts.length, lv || parts.length) - 1]}${pc}</em>`;
  });
}
function skvHtml(p, c) {
  const slots = ['S1', 'S2', 'S3', 'S4'].filter(k => c.skills[k]), res = ['R2', 'R4'].filter(k => c.skills[k] && c.skills[k].desc), bonds = [].concat(c.bonds == null ? [] : c.bonds).map(id => D.bondById[id]).filter(Boolean); // one bond is stored as a number (School Festival)
  const tabs = [...slots.map(k => [k, 'Skill ' + k[1]]), ...(res.length ? [['R', 'Resonance']] : []), ...(bonds.length ? [['B', 'Bonds']] : [])];
  if (!tabs.some(([k]) => k === skvTab)) skvTab = tabs[0][0];
  let body = '';
  if (skvTab.startsWith('S')) {
    const sk = c.skills[skvTab], max = HFH.skillMaxOf(c)[skvTab], cur = +p.skill[skvTab] || 0, lv = Math.max(1, cur);
    const lock = skvTab === 'S3' && cur === 0;
    body = `<div class="skv-main"><h4 class="skv-name" data-noi18n>${esc(sk.name || skvTab)}</h4>${skvTags(sk.tags)}
        ${sk.cd ? `<p class="skv-cd"><span>Cooldown:</span> <b>${sk.cd}</b> <span>Net Crossings</span></p>` : ''}
        <p class="skv-d" data-noi18n>${skvText(sk.desc, sk.params, lv)}</p>
        ${lock ? '<p class="skv-note">Gesperrt: Dieser Skill braucht noch Training. Er zählt nicht zur Resonance und wird im Match nicht eingesetzt. Ein Level rechts schaltet ihn frei.</p>' : ''}</div>
      <div class="skv-lv" role="group" aria-label="Skill-Level">${Array.from({length: max}, (_, i) => `<button type="button" data-skvlv="${i + 1}" class="${cur === i + 1 ? 'on' : ''}" aria-pressed="${cur === i + 1}">${i + 1}</button>`).join('')}</div>`;
  } else if (skvTab === 'R') {
    body = `<div class="skv-main">${res.map(k => { const off = p.R < +k[1]; return `<div class="skv-res${off ? ' off' : ''}"><h4 class="skv-name">Resonance ${k[1]}${off ? ` <span class="skv-lock">gesperrt (R${k[1]} nötig)</span>` : ''}</h4><p class="skv-d" data-noi18n>${skvText(c.skills[k].desc, c.skills[k].params, null)}</p></div>`; }).join('')}</div>`;
  } else {
    // every bond with its own stars (05.11.2026): the buttons set them for the account, the text shows that level's values
    body = `<div class="skv-main">${bonds.map(b => `<div class="skv-bond"><div class="skv-pair">${b.chars.map(id => ch(id)).filter(Boolean).map(m => `<span class="skv-ph" title="${esc(m.name)}">${HFH.ART.fig(m.pos)}${HFH.ART.head(m)}</span>`).join('')}</div>
        <div><h4 class="skv-name" data-noi18n>${esc(b.name)}</h4><p class="skv-who" data-noi18n>${b.chars.map(id => ch(id)).filter(Boolean).map(m => esc(m.name)).join(' + ')}</p><p class="skv-d" data-noi18n>${skvText(b.desc, b.params, bondLv(b.id))}</p>
        <div class="skv-bst"><span class="k">Sterne</span>${bstarCtl(b)}</div></div></div>`).join('')}
        <p class="hint basic">Jeder Bond hat seine eigenen Sterne wie im Spiel. Sie gelten in allen Teams, und der Simulator rechnet im Match damit.</p></div>`;
  }
  return `<section class="skv" id="pskv" aria-label="Skills">
    <div class="skv-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-skvt="${k}" class="${k === skvTab ? 'on' : ''}" aria-selected="${k === skvTab}">${esc(l)}</button>`).join('')}</div>
    <div class="skv-body" role="tabpanel">${body}</div>
  </section>`;
}
function bindSkv(root, p, rerender) {
  const box = root.querySelector('#pskv'); if (!box) return;
  const draw = sel => { box.outerHTML = skvHtml(p, ch(p.id)); bindSkv(root, p, rerender); const f = root.querySelector(sel); if (f) f.focus({preventScroll: true}); };
  box.querySelectorAll('[data-skvt]').forEach(b => b.addEventListener('click', () => { skvTab = b.dataset.skvt; draw(`[data-skvt="${skvTab}"]`); }));
  box.querySelector('.skv-tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const t = [...box.querySelectorAll('[data-skvt]')], i = t.findIndex(x => x.dataset.skvt === skvTab), n = t[(i + (e.key === 'ArrowRight' ? 1 : t.length - 1)) % t.length];
    e.preventDefault(); skvTab = n.dataset.skvt; draw(`[data-skvt="${skvTab}"]`);
  });
  // a level sets the skill like the S1–S4 fields (and with it the resonance)
  box.querySelectorAll('[data-skvlv]').forEach(b => b.addEventListener('click', () => { p.skill[skvTab] = +b.dataset.skvlv; p.R = HFH.resFromSkills(ch(p.id), p.skill); rerender(`[data-skvlv="${b.dataset.skvlv}"]`); }));
  // a bond's stars belong to the account: the window stays, the lineup and the result note follow
  bindBstar(box, sel => { renderCourt(); syncStale(); draw(sel); });
}
// ---------------------------------------------------------------- character presets (05.11.2026)
// Any number of named setups per character: level, resonance, skills, memory and potentials (with the pieces of the circle).
// They belong to the profile like the roster, so the test lab's builds never mix with your account's potentials.
let cpNaming = false, cpName = '', cpAsk = -1, cpFor = 0;
const cpLast = {};
const CP_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
const cpStore = () => { const pr = S.profiles[S.prof]; return pr.presets || (pr.presets = {}); };
const cpList = id => cpStore()[id] || [];
const cpSnap = p => { const o = clone(p); delete o.fresh; return o; };
const stableStr = o => o && typeof o === 'object' ? (Array.isArray(o) ? `[${o.map(stableStr).join(',')}]` : `{${Object.keys(o).filter(k => o[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stableStr(o[k])).join(',')}}`) : JSON.stringify(o);
const cpKey = p => stableStr({lv: +p.lv, R: +p.R, skill: p.skill, memory: p.memory || null, pot: p.pot || null});
function cpSum(p) {
  const c = ch(p.id), sk = ['S1', 'S2', 'S3', 'S4'].filter(k => c.skills[k]).map(k => +p.skill[k] || 0).join('/');
  const m = p.memory && D.memById[p.memory.id], pot = p.pot;
  const any = pot && (pot.set4 || pot.set2 || Object.values(pot.buff || {}).some(v => +v) || (pot.slots || []).some(Boolean));
  const sets = !any ? '<span>Keine Potentials</span>' : pot.set4 ? `<span data-noi18n>${pot.set2 && pot.set2 !== pot.set4 ? `4× ${esc(pot.set4)} + 2× ${esc(pot.set2)}` : `6× ${esc(pot.set4)}`}</span>` : '<span>Eigene Werte</span>';
  return `<span data-noi18n>Lv ${p.lv} · R${p.R} · Skills ${sk}${m ? ` · ${esc(m.name.split(':')[0])} Lv ${p.memory.lv}` : ''}</span> · ${sets}`;
}
function cpHtml(p) {
  if (cpFor !== p.id) { cpFor = p.id; cpNaming = false; cpAsk = -1; }
  const L = cpList(p.id), cur = cpKey(p), name = cpName;
  const exists = cpNaming && L.some(x => x.name.toLowerCase() === name.trim().toLowerCase());
  return `<section class="cpre" id="cpre" aria-labelledby="cpreH">
    <div class="cpre-h"><h3 id="cpreH">Presets</h3>${cpNaming ? '' : `<button type="button" class="btn small" id="cpreNew">Als Preset speichern</button>`}</div>
    ${cpNaming ? `<div class="cpre-new"><input id="cpreName" maxlength="40" value="${esc(name)}" placeholder="Name, z. B. Angriff oder Block" aria-label="Name des Presets" autocomplete="off">
      <button type="button" class="btn small primary" id="cpreSave" ${name.trim() ? '' : 'disabled'}>${exists ? 'Überschreiben' : 'Speichern'}</button><button type="button" class="btn small ghost" id="cpreNo">Abbrechen</button></div>` : ''}
    ${L.length ? `<div class="cpre-list">${L.map((x, i) => cpAsk === i
      ? `<div class="cpre-r ask" role="group"><span class="cpre-q">„${esc(x.name)}“ löschen?</span><span class="row" style="gap:6px"><button type="button" class="btn small warnb" data-cpy="${i}">Ja, löschen</button><button type="button" class="btn small ghost" data-cpn="${i}">Abbrechen</button></span></div>`
      : `<div class="cpre-r${cpKey(x.p) === cur ? ' on' : ''}"><button type="button" class="cpre-load" data-cpl="${i}"><b data-noi18n>${esc(x.name)}</b><small>${cpSum(x.p)}</small></button>${cpKey(x.p) === cur ? '<span class="cpre-st"><i aria-hidden="true">✓</i> <span>geladen</span></span>' : ''}<button type="button" class="cpre-x" data-cpd="${i}" aria-label="Preset löschen" title="Preset löschen">${CP_X}</button></div>`).join('')}</div>`
      : (cpNaming ? '' : '<p class="hint basic">Speichere die Einstellungen dieses Charakters (Level, Skills, Memory und Potentials) unter einem Namen und lade sie später mit einem Tipp. Presets gehören zum Profil.</p>')}
  </section>`;
}
function bindCp(root, p) {
  const focus = sel => { const el = $('#pmodal').querySelector(sel); if (el) el.focus({preventScroll: true}); };
  const draw = sel => { const box = root.querySelector('#cpre'); if (!box) return; box.outerHTML = cpHtml(p); bindCp(root, p); if (sel) focus(sel); };
  const nw = root.querySelector('#cpreNew');
  if (nw) nw.addEventListener('click', () => { cpAsk = -1; const L = cpList(p.id), last = cpLast[p.id]; cpNaming = true; cpName = last && L.some(x => x.name === last) ? last : `Preset ${L.length + 1}`; draw('#cpreName'); const n = root.querySelector('#cpreName'); if (n) n.select(); });
  const inp = root.querySelector('#cpreName');
  const doSave = () => {
    const name = inp.value.trim().slice(0, 40); if (!name) return;
    const st = cpStore(), L = st[p.id] || (st[p.id] = []), i = L.findIndex(x => x.name.toLowerCase() === name.toLowerCase()), e = {name, at: Date.now(), p: cpSnap(p)};
    if (i >= 0) L[i] = e; else L.push(e);
    cpNaming = false; cpLast[p.id] = name; save(); draw('#cpreNew');
    toast(i >= 0 ? 'Preset überschrieben' : 'Preset gespeichert', name, true);
  };
  if (inp) {
    inp.addEventListener('input', () => { cpName = inp.value; const L = cpList(p.id), ex = L.some(x => x.name.toLowerCase() === inp.value.trim().toLowerCase()), b = root.querySelector('#cpreSave'); b.disabled = !inp.value.trim(); b.textContent = ex ? 'Überschreiben' : 'Speichern'; });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSave(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cpNaming = false; draw('#cpreNew'); } });
    root.querySelector('#cpreSave').addEventListener('click', doSave);
    root.querySelector('#cpreNo').addEventListener('click', () => { cpNaming = false; draw('#cpreNew'); });
  }
  root.querySelectorAll('[data-cpl]').forEach(b => b.addEventListener('click', () => {
    const x = cpList(p.id)[+b.dataset.cpl]; if (!x) return;
    // in place: the same object stays in the team, in the roster or in the draft
    const np = clone(x.p); np.id = p.id; delete np.fresh; migratePot(np); fixRes(np);
    for (const k of Object.keys(p)) delete p[k];
    Object.assign(p, np); cpLast[p.id] = x.name; cpAsk = -1; cpNaming = false; resetAsk = 0; potOpen = null;
    save(); renderAll(); focus(`[data-cpl="${b.dataset.cpl}"]`);
    toast('Preset geladen', x.name, true);
  }));
  root.querySelectorAll('[data-cpd]').forEach(b => b.addEventListener('click', () => { cpAsk = +b.dataset.cpd; cpNaming = false; draw(`[data-cpn="${cpAsk}"]`); }));
  root.querySelectorAll('[data-cpn]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.cpn; cpAsk = -1; draw(`[data-cpd="${i}"]`); }));
  root.querySelectorAll('[data-cpy]').forEach(b => b.addEventListener('click', () => {
    const L = cpList(p.id), i = +b.dataset.cpy, x = L[i]; if (!x) return;
    L.splice(i, 1); if (!L.length) delete cpStore()[p.id];
    cpAsk = -1; save(); draw('#cpreNew'); toast('Preset gelöscht', x.name, true);
  }));
}
function playerHtml() {
  const p = getSel(), c = ch(p.id);
  const memOpts = D.memories.filter(m => m.pos === c.pos).sort((a, b) => (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || (memRel(a) - memRel(b)) || (a.id - b.id));
  const potSel = potPresetKey(p.pot, p.id), gps = guidePresets(p.id), aps = avgPresets(p.id), gpSel = gps.find(x => x.key === potSel), apSel = aps.find(x => x.key === potSel);
  const pot = p.pot || {};
  // skill levels by rarity (N and R 2/2/2/3, SR and up 3/3/3/5); only SR and up have an S3 that can need training
  const skMax = HFH.skillMaxOf(c), low = HFH.lowCard(c);
  const skSel = slot => `<label class="field"><span>${slot}</span><select data-sk="${slot}">${slot === 'S3' && c.rarity !== 'N' ? `<option value="0" ${+p.skill.S3 === 0 ? 'selected' : ''}>gesperrt</option>` : ''}${Array.from({length: skMax[slot]}, (_, i) => `<option value="${i + 1}" ${+p.skill[slot] === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>`;
  const rule = HFH.resRule(c.rarity), sum = HFH.skillSum(c, p.skill), next = rule.need[p.R];
  const resInfo = low
    ? (c.rarity === 'N' ? 'Bei N gehen S1 bis S3 bis Stufe 2 und S4 bis Stufe 3. Es gibt drei Resonance-Stufen: Sie öffnen sich bei einer Skill-Summe von 5, 7 und 9 und geben je +2 % Grundwerte.'
      : 'Bei R gehen S1 bis S3 bis Stufe 2 und S4 bis Stufe 3. Wie bei N gibt es drei Resonance-Stufen bei einer Skill-Summe von 5, 7 und 9; sie geben je +4 % Grundwerte (Spieldateien). Ein S3, der noch Training braucht, steht auf „gesperrt“ und zählt nicht zur Summe.')
    : `Die Resonance folgt den Skill-Leveln wie im Spiel: Stufe I bis VI öffnen sich bei einer Skill-Summe von 4, 6, 8, 10, 12 und 14. Stufe VI gibt nichts. Ein S3, der noch Training braucht, steht auf „gesperrt“: Er zählt nicht zur Summe, und als aktiver Skill wird er im Match nicht eingesetzt. Passive Effekte eines gesperrten S3 rechnet der Simulator wie Stufe 1. <span>Stufe I, III und V geben bei ${c.rarity} je +${HFH.resPct(c.rarity)} % Grundwerte.</span>`;
  const setSel4 = (key, label) => `<label class="field"><span>${label}</span><select data-set="${key}"><option value="">–</option>${HFH.POT_SETS.map(s => `<option ${pot[key] === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>`;
  const memKit = p.memory && HFH.MEMS[p.memory.id] ? '<span class="badge full">Effekt umgesetzt</span>' : p.memory ? '<span class="badge gen">Effekt vereinfacht</span>' : '';
  return `<div class="stack" style="gap:12px">
    <div class="ehead">${bigCardHtml(c, p)}<div class="row ehead-r" style="justify-content:space-between">
      <div class="eh-l"><div class="eyebrow">${esc(selLabel())}</div><h2>${esc(c.name)} ${favBtn(c, 'inl big')}</h2>
        <div class="row" style="gap:6px;margin-top:4px"><span class="badge ${c.rarity === 'SP' ? 'sp' : c.rarity === 'UR' ? 'ur' : ''}">${c.rarity}</span><span class="badge">${c.pos}</span><span class="badge">${esc(c.school)}</span>${HFH.isGlobal(c.id) ? '<span class="badge">Global</span>' : '<span class="badge jp">JP</span>'}</div>
        <p class="hint basic specline"><span>Specialty:</span>${c.specialty.map(t => `<span class="sitem">${SPEC_ICON[t.toLowerCase()] ? `<span class="si" aria-hidden="true">${SPEC_ICON[t.toLowerCase()]}</span>` : ''}<span>${esc(t)}</span></span>`).join('')}</p>${kstHtml(p)}</div>
      ${S.sel.kind === 'roster'
        ? (allMembers().some(m => m.id === p.id) ? '<span class="badge">steht im aktiven Team</span>' : '')
        : '<div class="row" style="gap:6px"><button class="btn small" id="pswap">Tauschen</button><button class="btn small ghost" id="prem">Entfernen</button></div>'}
    </div></div>
    ${cpHtml(p)}
    <div class="fields">
      <label class="field"><span>Level</span><input id="plv" type="number" min="1" max="80" value="${p.lv}"></label>
      ${HFH.RANK_CAPS.includes(+p.lv) ? (() => { const lo = 2 + HFH.RANK_CAPS.filter(n => +p.lv > n).length, cur = +p.stars === lo ? lo : lo + 1; return `<label class="field" title="Auf Level 20, 40, 60 und 70 kann die Karte noch den alten oder schon den neuen Rang haben. Die Grundwerte hängen daran."><span>Sterne</span><select id="pstars">${[lo, lo + 1].map(n => `<option value="${n}" ${cur === n ? 'selected' : ''}>${n}★</option>`).join('')}</select></label>`; })() : ''}
      ${['S1', 'S2', 'S3', 'S4'].filter(k => c.skills[k]).map(skSel).join('')}
      ${c.rarity !== 'N' && c.skills.S3 && +p.skill.S3 === 0 && HFH.TRAIN[p.id] ? `<label class="field" title="Wie viele der sechs Trainingsschritte im Spiel schon gemacht sind (Training: „Current“ minus 1). Mit freiem Skill 3 zählen immer alle sechs."><span>Training-Schritte</span><select id="ptrain">${[0, 1, 2, 3, 4, 5, 6].map(l => `<option ${(+p.train || 0) === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : ''}
      <div class="field rescol"><span>Resonance</span><div class="resro" id="pR" aria-live="polite"><b>R${p.R}</b><small>${next ? `Skill-Summe ${sum} · R${p.R + 1} ab ${next}` : `Skill-Summe ${sum} · höchste Stufe`}</small></div></div>
    </div>
    <p class="hint">${resInfo}</p>
    <div id="pRate">${rateHtml(p)}</div>
    ${skvHtml(p, c)}
    <hr class="sep">
    <h3>Memory</h3>
    <div class="memsel"><div class="memopen" id="pmem" role="button" tabindex="0" aria-label="Memory wählen">${memCardHtml(p.memory && D.memById[p.memory.id], p.memory ? p.memory.lv : 0)}<span class="memchg" aria-hidden="true">${p.memory ? 'Wechseln' : 'Wählen'}</span></div>
    <div class="fields wide" style="flex:1;min-width:220px">
      <label class="field"><span>Memory-Tier</span><select id="pmlv">${[1, 2, 3, 4, 5].map(l => `<option ${p.memory && p.memory.lv === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field" title="Das Level der Memory im Spiel (Lv. 1 bis 80). Es bestimmt ihre Grundwerte; der Effekt hängt am Tier."><span>Memory-Level</span><input id="pmlevel" type="number" min="1" max="80" value="${p.memory && p.memory.level != null ? +p.memory.level : 80}" ${p.memory ? '' : 'disabled'}></label>
      <div class="row" style="align-self:end">${memKit}</div>
    </div></div>
    ${p.memory && D.memById[p.memory.id] ? `<div class="skill">${esc(D.memById[p.memory.id].desc.replace(/\\n/g, ' ')).replace(/\{(\d+)\}/g, (_, i) => { const raw = D.memById[p.memory.id].params[+i]; const parts = String(raw).split('/'); return '<b>' + (parts[Math.min(parts.length, p.memory.lv) - 1] || parts[0]) + '</b>'; })}</div>` : ''}
    <p class="hint basic" style="margin:10px 0 0">Tipp auf die Memory, um eine andere zu wählen.</p>
    <hr class="sep">
    <div class="potbar"><h3>Potentials</h3>
      <div class="pvsw adv-only"><span class="${potView === 'list' ? 'on' : ''}">Liste</span><button type="button" id="pvtog" class="sw ${potView === 'circle' ? 'on' : ''}" role="switch" aria-checked="${potView === 'circle'}" aria-label="Potentials als Kreis wie im Spiel"><i></i></button><span class="${potView === 'circle' ? 'on' : ''}">Kreis</span></div></div>
    ${pmPicsHtml(p)}
    <div class="fields wide">
      ${potPresetHtml(p, potSel, gps, aps)}
    </div>
    ${gpSel ? `<p class="hint gpinfo">${esc(guideInfo(gpSel))}</p>` : apSel ? `<p class="hint gpinfo">${esc(avgInfo(apSel))}</p>` : gps.length ? `<p class="hint gpinfo">Unter „Perfekt laut Potential-Guide“ steht der beste Aufbau für ${esc(baseName(c.name))} fertig zum Auswählen: Sets, Hauptwerte und perfekte Nebenwerte, alles +12. <span>Unter „Durchschnittlich gute Nebenwerte“ steht derselbe Aufbau mit Nebenwerten wie auf guten echten Teilen.</span></p>` : ''}
    ${potView === 'circle' && S.adv ? potCircleHtml(p) : p.pot ? `<details class="potd${advCls(potSel === 'custom')}" ${(potOpen == null ? potSel === 'custom' : potOpen) ? 'open' : ''}><summary>Stat Buff und Sets eintragen</summary>
      ${p.pot.src === 'circle' && potSel === 'custom' ? '<p class="hint">Zu diesen Werten gibt es Teile im Kreis. Änderst du hier etwas, passen die Teile im Kreis nicht mehr dazu, und gerechnet wird mit der Liste.</p>' : ''}
      ${potEditorHtml(p, setSel4)}
    </details>` : ''}
    <div class="adv-only"><hr class="sep">
    ${collBoxHtml(p)}</div>
  </div>`;
}
// ---------------------------------------------------------------- potential preset dropdown (05.11.2026)
// The guide's builds with the pictures of their sets: "(picture) 4× Setter Dump + (picture) 2× Precise Set".
const potSetIco = st => `<img class="pdd-ico" src="${HFH.POTIMG.icon[st] || ''}" alt="" draggable="false">`;
const potSetsHtml = (s4, s2) => s2 && s2 !== s4
  ? `<span class="pdd-sets" data-noi18n>${potSetIco(s4)}<span>4× ${esc(s4)}</span><i>+</i>${potSetIco(s2)}<span>2× ${esc(s2)}</span></span>`
  : `<span class="pdd-sets" data-noi18n>${potSetIco(s4)}<span>6× ${esc(s4)}</span></span>`;
const potPctD = d => (Math.round(d * 100) / 100).toLocaleString(LOC(), {minimumFractionDigits: 2, maximumFractionDigits: 2}).replace('-', '−') + (HFH.LANG === 'en' ? '%' : ' %');
function potPresetOpts(gps, aps) {
  const best = '<span class="pdd-tag best"><i aria-hidden="true">★</i> <span>bestes laut Guide</span></span>';
  const groups = [];
  if (gps.length) groups.push(['Perfekt laut Potential-Guide (alles +12)', gps.map(x => ({key: x.key, inner: potSetsHtml(x.raw.set4, x.raw.set2) + (x.best ? best : `<span class="pdd-tag">${potPctD(x.d)}</span>`)}))]);
  if (aps.length) groups.push(['Durchschnittlich gute Nebenwerte (alles +12)', aps.map(x => ({key: x.key, inner: potSetsHtml(x.raw.set4, x.raw.set2) + (x.best ? best : `<span class="pdd-tag">${potPctD(x.d)} <span>mit perfekten Nebenwerten</span></span>`)}))]);
  const rest = Object.entries(POT).filter(([, v]) => !v.hidden && (!v.owner || isOwner())).map(([k, v]) => ({key: k, inner: `<span class="pdd-txt">${esc(v.label)}</span>`}));
  rest.push({key: 'custom', inner: '<span class="pdd-txt">Eigene Werte</span>'});
  groups.push(['', rest]);
  return groups;
}
function potPresetHtml(p, potSel, gps, aps) {
  const groups = potPresetOpts(gps, aps), all = groups.flatMap(g => g[1]), cur = all.find(o => o.key === potSel) || all[all.length - 1];
  return `<div class="field pdd-f" style="grid-column:1/-1"><span id="ppotL">Vorlage</span>
    <div class="pdd" id="ppotDD">
      <button type="button" class="pdd-btn" id="ppot" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="ppotL ppot"><span class="pdd-cur">${cur.inner}</span><svg class="pdd-chev" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5"/></svg></button>
      <div class="pdd-list" role="listbox" aria-labelledby="ppotL" hidden>${groups.map(([label, opts]) => `<div class="pdd-g" role="group" ${label ? `aria-label="${esc(label)}"` : ''}>${label ? `<p class="pdd-gl" aria-hidden="true">${esc(label)}</p>` : ''}${opts.map(o => `<div class="pdd-o${o.key === cur.key ? ' on' : ''}" role="option" tabindex="-1" data-pk="${esc(o.key)}" aria-selected="${o.key === cur.key}">${o.inner}${o.key === cur.key ? '<b class="pdd-ok" aria-hidden="true">✓</b>' : ''}</div>`).join('')}</div>`).join('')}</div>
    </div></div>`;
}
// what a preset does to a player (the guide's builds and Korai's pieces bring six pieces for the circle)
function aiPotRescue(p) {
  if (S.prof === 'best' || !aiCircleOwn(p) || (lent(S.teams[S.cur]) && teamMembers(S.team).includes(p))) return;   // 23.12.2026: die Teile im geteilten oder gemessenen Team gehören dir nicht
  const have = new Set(aiPotStore().list.map(q => q.uid));
  if (potTab()) S.teams.forEach((t, i) => { if (i !== S.cur && !alone(t)) teamMembers(t.team).forEach(o => { if (aiCircleOwn(o)) o.pot.slots.forEach((pc, j) => { if (pc && pc.set) have.add(aiPcUid(pc, o.id, j)); }); }); });
  p.pot.slots.forEach((pc, j) => { if (!pc || !pc.set) return; const q = aiCirclePiece(pc, p.id, j); if (!have.has(q.uid)) aiPutStored(aiStored(q)); });
}
function applyPotPreset(p, k) {
  aiPotRescue(p);
  const gp = k.startsWith('g:') ? guidePresets(p.id).find(x => x.key === k) : k.startsWith('ga:') ? avgPresets(p.id).find(x => x.key === k) : null;
  if (gp) { potCommit(p, potSlotsFromPreset(gp.raw)); potSlot = 0; }
  else if (k !== 'custom') { if (POT[k] && POT[k].raw) potCommit(p, potSlotsFromPreset(POT[k].raw)); else p.pot = null; }
  else { if (!p.pot) p.pot = {set4: null, set2: null, buff: {}}; p.pot.own = true; if (potView === 'list' || !S.adv) potOpen = true; }
}
function bindPotPreset(root, p, rerender) {
  const dd = root.querySelector('#ppotDD'); if (!dd) return;
  const btn = dd.querySelector('#ppot'), list = dd.querySelector('.pdd-list'), opts = [...list.querySelectorAll('[role="option"]')];
  const open = () => { list.hidden = false; btn.setAttribute('aria-expanded', 'true'); list.scrollIntoView({block: 'nearest'}); const on = list.querySelector('.pdd-o.on') || opts[0]; if (on) { on.focus({preventScroll: true}); on.scrollIntoView({block: 'nearest'}); } };
  const close = refocus => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (refocus) btn.focus(); };
  const pick = k => { close(); applyPotPreset(p, k); rerender('#ppot'); };
  btn.addEventListener('click', () => list.hidden ? open() : close(true));
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
  list.addEventListener('keydown', e => {
    const i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); opts[e.key === 'Home' ? 0 : opts.length - 1].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i >= 0) pick(opts[i].dataset.pk); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close();
  });
  opts.forEach(o => o.addEventListener('click', () => pick(o.dataset.pk)));
}
//~X_UI.35
function bindPlayer(root) {
  const p = getSel();
  // re-render the editor and the court, keep focus on the changed control
  const edited = () => { resetAsk = 0; if (p && p.fresh) delete p.fresh; };
  const redraw = sel => { save(); renderCourt(); renderModal(); if (sel) { const el = $('#pmodal').querySelector(sel); if (el) el.focus(); } };
  const rerender = sel => { edited(); redraw(sel); };
  $('#plv').addEventListener('change', e => { p.lv = Math.max(1, Math.min(80, +e.target.value || 80)); delete p.stars; edited(); save(); renderAll(); });
  { const st = $('#pstars'); if (st) st.addEventListener('change', e => { p.stars = +e.target.value; rerender('#pstars'); }); }
  root.querySelectorAll('.eh-l [data-fav]').forEach(b => b.addEventListener('click', () => { toggleFav(b.dataset.fav); redraw('.eh-l [data-fav]'); renderSide(); }));
  root.querySelectorAll('[data-sk]').forEach(s => s.addEventListener('change', e => { p.skill[s.dataset.sk] = +e.target.value; p.R = HFH.resFromSkills(ch(p.id), p.skill); rerender(`[data-sk="${s.dataset.sk}"]`); }));
  $('#pmlv').addEventListener('change', e => { if (p.memory) p.memory.lv = +e.target.value; rerender('#pmlv'); });
  { const ml = $('#pmlevel'); if (ml) ml.addEventListener('change', e => { if (p.memory) { const v = Math.max(1, Math.min(80, Math.round(+e.target.value || 80))); if (v >= 80) delete p.memory.level; else p.memory.level = v; delete p.memory.unbroken; } rerender('#pmlevel'); });
    const pt = $('#ptrain'); if (pt) pt.addEventListener('change', e => { const v = +e.target.value || 0; if (v) p.train = v; else delete p.train; rerender('#ptrain'); }); }
  bindPotPreset(root, p, rerender);
  bindPmPics(root);
  bindCp(root, p);
  bindSkv(root, p, rerender);
  root.querySelectorAll('[data-set]').forEach(s => s.addEventListener('change', e => { p.pot[s.dataset.set] = e.target.value || null; delete p.pot.sets; if (p.pot.slots) p.pot.src = 'list'; rerender(`[data-set="${s.dataset.set}"]`); }));
  // potentials: list or circle (stored for every player), and the circle's controls
  const pvt = root.querySelector('#pvtog'); if (pvt) pvt.addEventListener('click', () => { potView = potView === 'circle' ? 'list' : 'circle'; store.set('potView', potView); redraw('#pvtog'); });
  const circ = (fn, sel) => { const own = p.pot && p.pot.own, slots = potSlots(p); fn(slots, slots[potSlot]); potCommit(p, slots); if (own && p.pot) p.pot.own = true; rerender(sel); };
  root.querySelectorAll('[data-pslot]').forEach(b => b.addEventListener('click', () => { potSlot = +b.dataset.pslot; redraw(`[data-pslot="${potSlot}"]`); }));
  root.querySelectorAll('[data-pset]').forEach(b => b.addEventListener('click', () => circ((sl, pc) => {
    const set = b.dataset.pset;
    if (!set) { sl[potSlot] = null; return; }
    sl[potSlot] = Object.assign({lv: 12, subs: {}}, pc || {}, {set});
    const slot = HFH.POT_SLOTS[potSlot]; if (HFH.POT_MAIN[slot] && slot !== 'I' && !sl[potSlot].main) sl[potSlot].main = HFH.POT_MAIN[slot][0];
  }, b.dataset.pset ? `[data-pset="${CSS.escape(b.dataset.pset)}"]` : `[data-pslot="${potSlot}"]`)));
  const psm = root.querySelector('#psMain'); if (psm) psm.addEventListener('change', e => circ((sl, pc) => { pc.main = e.target.value; }, '#psMain'));
  const psl = root.querySelector('#psLv'); if (psl) {
    psl.addEventListener('input', e => { const n = root.querySelector('#psLvN'); if (n) n.textContent = '+' + e.target.value; });
    psl.addEventListener('change', e => circ((sl, pc) => { pc.lv = Math.max(0, Math.min(12, +e.target.value || 0)); }, '#psLv'));
  }
  root.querySelectorAll('[data-psk]').forEach(se => se.addEventListener('change', e => circ((sl, pc) => {
    const old = se.dataset.psk, nk = e.target.value; if (old === nk) return;
    const subs = {}; for (const [k, n] of Object.entries(pc.subs)) subs[k === old ? nk : k] = n; pc.subs = subs;
  }, `[data-psk="${e.target.value}"]`)));
  root.querySelectorAll('[data-psd]').forEach(b => b.addEventListener('click', () => circ((sl, pc) => { const k = b.dataset.psd; pc.subs[k] = (pc.subs[k] || 0) - 1; if (pc.subs[k] <= 0) delete pc.subs[k]; }, `[data-psd="${b.dataset.psd}"]`)));
  root.querySelectorAll('[data-psi]').forEach(b => b.addEventListener('click', () => circ((sl, pc) => { const k = b.dataset.psi; if (potUsed(pc) < potMaxRolls(pc.lv) && (pc.subs[k] || 0) < 5) pc.subs[k] = (pc.subs[k] || 0) + 1; }, `[data-psi="${b.dataset.psi}"]`)));
  const psa = root.querySelector('#psAdd'); if (psa) psa.addEventListener('click', () => circ((sl, pc) => { const k = POT_SUBKEYS.find(o => pc.subs[o] == null); if (k && potUsed(pc) < potMaxRolls(pc.lv)) pc.subs[k] = 1; }, '#psAdd'));
  // Stat Buff values: update in place while typing
  root.querySelectorAll('[data-buff]').forEach(inp => inp.addEventListener('input', () => {
    const k = inp.dataset.buff, v = Math.max(0, +String(inp.value).replace(',', '.') || 0);
    const buff = Object.assign({}, HFH.potBuff(p.pot));
    if (v) buff[k] = v; else delete buff[k];
    p.pot = Object.assign({}, p.pot, {set4: p.pot.set4 || null, set2: p.pot.set2 || null, buff}); delete p.pot.sets; if (p.pot.slots) p.pot.src = 'list';
    const pr = $('#pRate'); if (pr) { pr.innerHTML = rateHtml(p); bindRate(); }
    edited(); save(); renderCourt();
  }));
  root.querySelectorAll('[data-coll]').forEach(s => s.addEventListener('change', e => { if (e.target.value === '') delete S.coll.lv[s.dataset.coll]; else S.coll.lv[s.dataset.coll] = +e.target.value; redraw(`[data-coll="${s.dataset.coll}"]`); }));
  const cdf = root.querySelector('#pCdef'); if (cdf) cdf.addEventListener('change', e => { S.coll.def = +e.target.value; redraw('#pCdef'); });
  const crs = root.querySelector('#pCreset'); if (crs) crs.addEventListener('click', () => { collReset(); redraw(collOf().auto ? '#pColl select' : '#pCdef'); });
  const pd = root.querySelector('.potd'); if (pd) pd.addEventListener('toggle', () => { potOpen = pd.open; });
  const bindRate = () => { const d = root.querySelector('.sinfo-d'); if (d) d.addEventListener('toggle', () => { statsOpen = d.open; }); };
  bindRate();
  const pm = root.querySelector('#pmem');
  if (pm) { pm.addEventListener('click', () => memScreen(true)); pm.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); memScreen(true); } }); }
  const focusIn = sel => { const el = $('#pmodal').querySelector(sel); if (el) el.focus({preventScroll: true}); };
  const rs = $('#preset'); if (rs) rs.addEventListener('click', () => { resetAsk = p.id; renderModal(); focusIn('#presetno'); });
  const rn = $('#presetno'); if (rn) rn.addEventListener('click', () => { resetAsk = 0; renderModal(); focusIn('#preset'); });
  const ry = $('#presetok'); if (ry) ry.addEventListener('click', () => {
    const id = p.id, lend = lentCopy(); resetAsk = 0; resetChar(id); renderAll(); focusIn('#pkst');
    if (lend) toast(HFH.tr(`${HFH.shortName(ch(id).name)} zurückgesetzt`), gt('info'), true); else toast(`${HFH.shortName(ch(id).name)} zurückgesetzt`, 'Standardwerte, nicht mehr im Kader gespeichert');
  });
  if (S.sel.kind === 'roster') return;
  $('#pswap').addEventListener('click', () => { S.picking = true; renderModal(); });
  $('#prem').addEventListener('click', () => { const id = p.id; setSel(null); planDrop(S.team, id); S.picking = true; save(); renderAll(); });
}

// plan
// ------------------------------------------------------------- coach like in the game: a coach card in the lineup and a coach window
const CO_RAR = {1: 'Rare', 2: 'Epic', 3: 'Legendary'};
//~X_UI.36
const coachShort = co => co.name.split(' ').pop();
const coachDesc = (co, lv) => esc(co.desc).replace(/\{(\d+)\}/g, (_, i) => { const parts = String(co.params[+i]).split('/'); return '<b>' + (parts[Math.min(parts.length, +lv || 3) - 1] || parts[0]) + '</b>'; });
const coachRateTxt = c => fmt(+c.rating > 0 ? +c.rating : HFH.coachRatingEst(c));
//~X_UI.37
// ---------------------------------------------------------------- game windows (06.11.2026)
// The lineup's windows like the game's (the user, 06.11.2026, with pictures of the game): Team Cheer, Team-Rating, Aufschlag-
// Voreinstellung, Libero einwechseln, Lineup Specialty and Bonds. One at a time in #pmodal; Escape, the × and a tap outside
// close it, and the focus goes back to the button that opened it.
const GW = {};
//~X_UI.38
const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
function openGW$x(key, from) {
  if (S.modal) closeModal();
  if (planOpen) closePlan(true);
  if (qsOpen) closeQs(true);
  if (coachOpen) closeCoach(true);
  if (gwOpen) closeGW(true);
  if (subsOpen) subsMenu(false, true);
  gwOpen = key; gwFrom = from || null; renderGW(true);
}
//~X_UI.39
// draw the open window (again): its scroll positions stay, focusSel gets the focus
function renderGW$x(first, focusSel) {
  const el = $('#pmodal'), w = GW[gwOpen]; if (!w || gwBusy) return;
  gwBusy = true;
  // a focused field fires its change event on blur; let that happen before the window is rebuilt
  const act = document.activeElement; if (act && el.contains(act) && act.blur && !focusSel) act.blur();
  const keep = first ? [] : [...el.querySelectorAll('[data-gwkeep]')].map(x => [x.dataset.gwkeep, x.scrollTop, x.scrollLeft]);
  el.innerHTML = `<div class="pm-back gw-back"><div class="gw gw-${gwOpen}" role="dialog" aria-modal="true" aria-labelledby="gwT">
    <div class="gw-head"><h2 id="gwT">${w.title()}</h2><button class="gw-x" type="button" aria-label="Schließen">${X_SVG}</button></div>
    <div class="gw-body" data-gwkeep="body">${w.html()}</div></div></div>`;
  for (const [k, t, l] of keep) { const x = el.querySelector(`[data-gwkeep="${k}"]`); if (x) { x.scrollTop = t; x.scrollLeft = l; } }
  el.querySelector('.gw-x').addEventListener('click', () => closeGW());
  el.querySelector('.gw-back').addEventListener('mousedown', e => { if (e.target === e.currentTarget) closeGW(); });
  w.bind(el.querySelector('.gw'));
  const app = $('#app'); if (app) app.inert = true;
  document.body.classList.add('noscroll');
  gwBusy = false;
  const f = (focusSel && el.querySelector(focusSel)) || (first ? el.querySelector(w.focus || '.gw-x') : null);
  if (f) f.focus({preventScroll: !first});
}
// a change in a window: save, draw the court behind it and the window again
const gwRe = sel => { save(); renderCourt(); renderGW(false, sel); };

// ---- Team Cheer (06.11.2026, the user: "wenn man auf cheer drückt soll das fenster kommen"; it replaces the menu page "Cheer")
// Left the Rating Bonus and the Stat Buff of all collected cheers, in the middle the three places with the deployed cheers
// standing on them (the game's figures, HFH.CHEER_STAND), below every cheer as a card (not collected ones grey) and
// "Gesammelt n/27". A tap on a card puts it on the chosen place, a second tap takes it off again. "Bearbeiten" sets which
// cheers you have and their stars, "Werte einzeln" every number.
let cwSel = 0, cwEdit = false, cwDet = false;
const cwStars = n => `<span class="cw-st" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
// collected first (gold before purple, more stars first), then the ones you do not have yet
const cwOrder = list => list.map((c, i) => ({c, i})).sort((a, b) => {
  const rk = c => (c.own ? 0 : 100) + (HFH.cheerInfo(c.id).r === 'gold' ? 0 : 10) - c.stars; return rk(a.c) - rk(b.c) || a.i - b.i; });
GW.cheer = {
  title: () => 'Team Cheer',
  focus: '.cw-plb[aria-pressed="true"]',
  html() {
    const st = S.cheer, slots = st.slots || [null, null, null], t = HFH.cheerTeam(Object.assign({}, st, {on: true})), own = st.list.filter(c => c.own).length;
    const basic = t.deploy.reduce((a, d) => a + d.basic, 0), mor = t.deploy.reduce((a, d) => a + d.morale, 0);
    const side = `<aside class="cw-side">
        <label class="cw-rb"><span>Rating Bonus</span><input id="cwRb" type="number" min="0" step="1" inputmode="numeric" value="${+st.rb > 0 ? +st.rb : ''}" placeholder="0"></label>
        <div class="cw-h">Stat Buff</div>
        <ul class="cw-buff">${HFH.C.STATS.map(s => `<li><span>${s}</span><b>+${fmt(t.buff[s] || 0)}</b></li>`).join('')}</ul>
        <div class="cw-h">Eingesetzt <span data-noi18n>${t.deploy.length}/3</span></div>
        <ul class="cw-buff"><li><span>Grundwerte</span><b>+${fmt(basic)}</b></li><li><span>Moral</span><b>+${fmtH(mor)}</b></li></ul>
        <label class="cw-on"><input type="checkbox" id="cwOn" ${st.on !== false ? 'checked' : ''}><span>Im Match einrechnen</span></label>
      </aside>`;
    const plat = i => {
      const id = slots[i], c = id && st.list.find(x => x.id === id), inf = id && HFH.cheerInfo(id), img = id && HFH.CHEER_STAND && HFH.CHEER_STAND[id], sel = cwSel === i;
      return `<div class="cw-pl${sel ? ' sel' : ''}${id ? '' : ' empty'}" data-cwpl="${i}">
        <button type="button" class="cw-plb" data-cwp="${i}" aria-pressed="${sel}" aria-label="Platz ${i + 1}: ${id ? esc(inf.name) : 'leer'}"><span class="cw-base" aria-hidden="true"></span><span class="cw-fig" aria-hidden="true">${img ? `<img src="${img}" alt="" decoding="async">` : '<i class="cw-sil"></i><i class="cw-plus"></i>'}</span></button>
        <div class="cw-pln">${id ? `<b data-noi18n>${esc(splitName(inf.name)[0])}</b><small>+${fmtH(c.d[0])} · +${fmtH(c.d[1])} Moral</small>` : '<small>leer</small>'}</div>
        ${id ? `<button type="button" class="cw-rm" data-cwrm="${i}" aria-label="${esc(inf.name)} abnehmen"></button>` : ''}
      </div>`;
    };
    const card = ({c, i}) => {
      const inf = HFH.cheerInfo(c.id), at = slots.indexOf(c.id), [nm, sub] = splitName(inf.name), name = `<span class="cw-nm" data-noi18n>${esc(nm)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>`;
      if (cwEdit) return `<div class="cw-card ${inf.r}${c.own ? '' : ' off'} edit">${cheerPic(c.id, 'cw-art')}
          <label class="cw-own"><input type="checkbox" data-cwown="${i}" ${c.own ? 'checked' : ''}><span>gesammelt</span></label>
          <select class="cw-ss" data-cwstar="${i}" aria-label="Sterne von ${esc(inf.name)}">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${c.stars === n ? 'selected' : ''}>${n}★</option>`).join('')}</select>${name}</div>`;
      return `<button type="button" class="cw-card ${inf.r}${c.own ? '' : ' off'}${at >= 0 ? ' dep' : ''}" data-cwc="${i}" aria-pressed="${at >= 0}" aria-label="${esc(inf.name)}, ${c.stars} Sterne${c.own ? '' : ', nicht gesammelt'}${at >= 0 ? `, auf Platz ${at + 1}` : ''}">${cheerPic(c.id, 'cw-art')}${cwStars(c.stars)}${name}${at >= 0 ? `<i class="cw-in" aria-hidden="true">${at + 1}</i>` : ''}</button>`;
    };
    return `<div class="cw-top">${side}<div class="cw-stage" role="group" aria-label="Einsatzplätze">${[0, 1, 2].map(plat).join('')}</div></div>
      <div class="cw-foot">
        <div class="cw-coll"><span>Gesammelt</span><b data-noi18n>${own}/${st.list.length}</b></div>
        ${cwEdit || !own ? '' : '<span class="cw-hint">Auf einen Platz ziehen oder antippen</span>'}
        <span class="cw-sp"></span>
        ${cwEdit ? `${isOwner() ? '<button type="button" class="btn small ghost" id="cwMine">Mein Stand (30.10.)</button>' : ''}<button type="button" class="btn small ghost" id="cwMax">Alle gesammelt, 6★</button><button type="button" class="btn small ghost" id="cwNone">Keine</button>` : '<button type="button" class="btn small ghost" id="cwBest">Beste 3 einsetzen</button>'}
        <button type="button" class="btn small${cwEdit ? '' : ' ghost'}" id="cwEdit" aria-pressed="${cwEdit}">${cwEdit ? 'Fertig' : 'Bearbeiten'}</button>
      </div>
      <div class="cw-strip" data-gwkeep="strip" role="group" aria-label="Cheers">${cwOrder(st.list).map(card).join('')}</div>
      ${cwEdit ? `<details class="cw-det" id="cwDet" ${cwDet ? 'open' : ''}><summary>Werte einzeln</summary><div class="ch-list">${st.list.map(chRow).join('')}</div>
        <p class="hint">Bei anderen Sternen setzt der Simulator die bekannten Werte ein (≈ = geschätzt). Der Stat Buff gilt für alle Spieler.</p></details>` : ''}`;
  },
  bind(box) {
    const st = S.cheer, q = s => box.querySelector(s), each = (s, f) => box.querySelectorAll(s).forEach(f), on = (s, ev, f) => { const x = q(s); if (x) x.addEventListener(ev, f); };
    st.slots = (st.slots || []).concat([null, null, null]).slice(0, 3);
    on('#cwRb', 'change', e => { const v = Math.round(+e.target.value || 0); st.rb = v > 0 ? v : 0; save(); renderCourt(); });
    on('#cwOn', 'change', e => { st.on = e.target.checked; gwRe('#cwOn'); });
    each('[data-cwp], [data-cwc]', b => b.addEventListener('pointerdown', cwDown));
    box.addEventListener('contextmenu', e => { if (cwDrag) e.preventDefault(); });
    each('[data-cwp]', b => b.addEventListener('click', () => { if (Date.now() - dragEnd < dragQuiet) return; cwSel = +b.dataset.cwp; renderGW(false, `[data-cwp="${cwSel}"]`); }));
    each('[data-cwrm]', b => b.addEventListener('click', () => { const i = +b.dataset.cwrm; st.slots[i] = null; cwSel = i; gwRe(`[data-cwp="${i}"]`); }));
    each('[data-cwc]', b => b.addEventListener('click', () => { if (Date.now() - dragEnd >= dragQuiet) cwTap(+b.dataset.cwc); }));
    on('#cwEdit', 'click', () => { cwEdit = !cwEdit; renderGW(false, '#cwEdit'); });
    on('#cwBest', 'click', () => { const ids = st.list.filter(c => c.own).sort((a, b) => b.d[0] - a.d[0] || b.d[1] - a.d[1]).slice(0, 3).map(c => c.id);
      // 23.12.2026 (hub only): the note named 3 cheers also with none, one or two collected
      if (!ids.length) { toast('Noch keine Cheers gesammelt', 'Unter „Bearbeiten“ deine Cheers markieren'); return; }
      st.slots = [0, 1, 2].map(i => ids[i] || null); cwSel = 0; gwRe('#cwBest'); toast(ids.length === 1 ? '1 Cheer eingesetzt' : `${ids.length} Cheers eingesetzt`); });
    on('#cwMine', 'click', () => { const o = st.on; S.cheer = HFH.cheerMine(); S.cheer.on = o; gwRe('#cwMine'); toast('Stand vom 30.10. geladen'); });
    on('#cwMax', 'click', () => { for (const c of st.list) { c.own = true; HFH.cheerSetStars(c, 6); } gwRe('#cwMax'); });
    on('#cwNone', 'click', () => { for (const c of st.list) c.own = false; st.slots = [null, null, null]; gwRe('#cwNone'); });
    const own = (i, v) => { const c = st.list[i]; c.own = v; if (!v) st.slots = st.slots.map(x => x === c.id ? null : x); };
    each('[data-cwown]', b => b.addEventListener('change', e => { own(+b.dataset.cwown, e.target.checked); gwRe(`[data-cwown="${b.dataset.cwown}"]`); }));
    each('[data-cwstar]', b => b.addEventListener('change', e => { HFH.cheerSetStars(st.list[+b.dataset.cwstar], +e.target.value); gwRe(`[data-cwstar="${b.dataset.cwstar}"]`); }));
    on('#cwDet', 'toggle', e => { cwDet = e.target.open; });
    // "Werte einzeln": the rows of the former menu page
    each('[data-chown]', b => b.addEventListener('change', e => { own(+b.dataset.chown, e.target.checked); gwRe(`[data-chown="${b.dataset.chown}"]`); }));
    each('[data-chstar]', b => b.addEventListener('change', e => { HFH.cheerSetStars(st.list[+b.dataset.chstar], +e.target.value); gwRe(`[data-chstar="${b.dataset.chstar}"]`); }));
    each('[data-cha]', b => b.addEventListener('change', e => { st.list[+b.dataset.cha].a[b.dataset.k] = Math.max(0, +e.target.value || 0); gwRe(`[data-cha="${b.dataset.cha}"][data-k="${b.dataset.k}"]`); }));
    each('[data-chd]', b => b.addEventListener('change', e => { st.list[+b.dataset.chd].d[+b.dataset.j] = Math.max(0, +e.target.value || 0); gwRe(`[data-chd="${b.dataset.chd}"][data-j="${b.dataset.j}"]`); }));
  }
};
// a tap on a cheer: on the chosen place (when it is free; else the first free one; all full: it replaces the chosen one),
// or off again when it is deployed
function cwTap(i) {
  const st = S.cheer, c = st.list[i];
  if (!c.own) { toast('Nicht gesammelt', 'Unter „Bearbeiten“ als gesammelt markieren'); return; }
  const at = st.slots.indexOf(c.id);
  if (at >= 0) { st.slots[at] = null; cwSel = at; }
  else {
    const free = st.slots.indexOf(null), to = !st.slots[cwSel] ? cwSel : free >= 0 ? free : cwSel;
    st.slots[to] = c.id;
    const nx = st.slots.indexOf(null); cwSel = nx >= 0 ? nx : to;
  }
  gwRe(`[data-cwc="${i}"]`);
}
//~X_UI.40
function cwDown(e) {
  if (cwDrag || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const el = e.currentTarget, st = S.cheer, from = el.dataset.cwp != null ? +el.dataset.cwp : null, c = from == null ? st.list[+el.dataset.cwc] : null;
  const id = from != null ? st.slots[from] : c && c.own ? c.id : null; if (!id) return;
  cwDrag = {id, from, el, pid: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, far: false, dead: false, over: null, out: false, touch: e.pointerType !== 'mouse'};
  if (cwDrag.touch) cwDrag.timer = setTimeout(() => { if (cwDrag && !cwDrag.on) cwStart(); }, 280);
  window.addEventListener('pointermove', cwMove); window.addEventListener('pointerup', cwUp); window.addEventListener('pointercancel', cwCancel);
}
function cwStart() {
  const d = cwDrag, g = document.createElement('div'); d.on = true;
  g.className = 'dragghost cw-ghost'; g.innerHTML = `${cheerPic(d.id, 'cw-gart')}<small data-noi18n>${esc(splitName(HFH.cheerInfo(d.id).name)[0])}</small>`;
  document.body.appendChild(g); d.ghost = g; d.el.classList.add('drag-src'); document.body.classList.add('dragging');
  const stage = $('.gw-cheer .cw-stage'), body = $('.gw-cheer .gw-body'); if (stage) stage.classList.add('dz');
  // the places are above the collection: near the upper edge the window scrolls up along with the cheer (low screens)
  d.scroll = setInterval(() => {
    const top = body.getBoundingClientRect().top + 60; if (d.y >= top || !body.scrollTop) return;
    body.scrollTop -= Math.ceil(Math.min(60, top - d.y) / 4); cwPos();
  }, 16);
  cwPos();
  if (d.touch && navigator.vibrate) { try { navigator.vibrate(12); } catch (x) {} }
}
function cwPos() {
  const d = cwDrag; d.ghost.style.transform = `translate(${d.x}px, ${d.y}px) translate(-50%, -${d.touch ? 115 : 50}%)`;
  const under = document.elementFromPoint(d.x, d.y), pl = under && under.closest('[data-cwpl]'), t = pl && +pl.dataset.cwpl !== d.from ? pl : null;
  // a deployed cheer outside the places goes off on release; its picture turns red as a warning
  const out = d.from != null && !(under && under.closest('.cw-stage'));
  if (out !== d.out) { d.out = out; d.ghost.classList.toggle('del', out); }
  if (t === d.over) return;
  if (d.over) d.over.classList.remove('dz-ok');
  d.over = t; if (t) t.classList.add('dz-ok');
}
function cwMove(e) {
  const d = cwDrag; if (!d || e.pointerId !== d.pid || d.dead) return;
  d.x = e.clientX; d.y = e.clientY;
  if (!d.far) d.far = Math.hypot(d.x - d.x0, d.y - d.y0) > 8;
  if (!d.on) {
    if (!d.far) return;
    if (d.touch) { cwStop(); return; } // the finger moved before the hold: the window or the collection scrolls
    cwStart();
  }
  e.preventDefault(); cwPos();
}
//~X_UI.41
function cwStop() {
  const d = cwDrag; if (!d) return;
  cwClear(); cwDrag = null;
  window.removeEventListener('pointermove', cwMove); window.removeEventListener('pointerup', cwUp); window.removeEventListener('pointercancel', cwCancel);
  if (d.on && d.far) { dragEnd = Date.now(); dragQuiet = d.touch ? 400 : 60; } // the click after a drop is no tap
}
function cwCancel(e) { if (cwDrag && e.pointerId === cwDrag.pid) cwStop(); }
function cwUp(e) {
  const d = cwDrag; if (!d || e.pointerId !== d.pid) return;
  cwStop(); if (!d.on || d.dead || gwOpen !== 'cheer') return;
  const sl = S.cheer.slots, to = d.over ? +d.over.dataset.cwpl : null;
  if (to != null) {
    const at = sl.indexOf(d.id); if (at >= 0) sl[at] = sl[to];   // already on a place: the two swap
    sl[to] = d.id;
    const nx = sl.indexOf(null); cwSel = nx >= 0 ? nx : to;
    gwRe(`[data-cwp="${to}"]`);
  } else if (d.out) { sl[d.from] = null; cwSel = d.from; gwRe(`[data-cwp="${d.from}"]`); }
}
//~X_UI.42
GW.rating = {
  title: () => 'Team-Rating',
  html() {
    const r = teamRating(), pv = preview(), nb = (pv.bonds || []).length;
    const row = (k, v, sub) => `<div class="tr-row"><span>${k}${sub ? ` <small>${sub}</small>` : ''}</span><b>${v}</b></div>`;
    return `<div class="tr-rows">${row('Startspieler', '≈ ' + fmt(r.sp), `<span data-noi18n>${starterList().length}/7</span>`)}${row('Einsatz-Bonds', fmt(r.bd), nb ? `${nb} aktiv` : '')}${row('Schul-Bond', r.sc ? fmt(r.sc) : '–', pv.school ? `<span data-noi18n>${esc(pv.school)}</span>` : '')}${row('Cheer', fmt(r.cheer), r.cheer ? '' : 'Rating Bonus fehlt')}${row('Coach-Bonus', fmt(r.co))}</div>
      <div class="tr-row tr-sum"><span>Team-Rating</span><b>≈ ${fmt(r.total)}</b></div>
      <p class="tr-tap" aria-hidden="true">Zum Schließen tippen</p>`;
  },
  bind(box) { box.querySelector('.gw-body').addEventListener('click', () => closeGW()); }
};
//~X_UI.43

// ---- Aufschlag-Voreinstellung like the game's Server Pre-Setting (06.11.2026): a player of the bench serves for a weaker
// server of the court. Left the starters, right the bench, each with his Serve; in the middle the pair (both of the same
// position, like in the game). "Auto" pairs the weakest server on the court with the strongest of his position on the bench
// (the user). In the match he comes on for the service and goes back to the bench at the next rotation (engine: pinchServe).
const serveOf = p => { try { const s = HFH.staticStats(p, ratingCtx()); return s ? Math.round(s.basic.Serve) : 0; } catch (e) { return 0; } };
//~X_UI.44
function svAuto(T) {
  const bench = svBench(T);
  for (const a of svCourt(T).slice().sort((x, y) => serveOf(x) - serveOf(y))) {
    const b = bench.filter(q => ch(q.id).pos === ch(a.id).pos && serveOf(q) > serveOf(a)).sort((x, y) => serveOf(y) - serveOf(x))[0];
    if (b) return {out: a.id, in: b.id};
  }
  return null;
}
GW.serve = {
  title: () => 'Aufschlag-Voreinstellung',
  focus: '#svAuto',
  html() {
    const T = S.team, court = svCourt(T), bench = svBench(T), ps = T.serveSub || {};
    const outP = court.find(p => p.id === +ps.out), inP = bench.find(p => p.id === +ps.in), outC = outP && ch(outP.id), inC = inP && ch(inP.id);
    const card = (p, side) => {
      const c = ch(p.id), on = (side === 'out' ? outP : inP) === p, oth = side === 'out' ? inC : outC, dis = !on && oth && c.pos !== oth.pos, v = serveOf(p);
      return `<button type="button" class="sv-card r-${c.rarity.toLowerCase()}${on ? ' on' : ''}${dis ? ' dis' : ''}" data-sv="${side}" data-id="${p.id}" aria-pressed="${on}" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}">
        <span class="art sv-art">${HFH.ART.half(c)}</span>${posIcon(c.pos)}<span class="sv-v"><i aria-hidden="true"></i><span data-noi18n>${fmt(v)}</span></span><span class="vh" data-noi18n>${esc(c.name)}, Serve ${fmt(v)}</span></button>`;
    };
    const slot = (c, side) => `<span class="sv-slot${c ? '' : ' empty'}" aria-hidden="true">${c ? `<span class="art sv-art">${HFH.ART.half(c)}</span>${posIcon(c.pos)}` : `<span class="sv-plus">${PLUS}</span>`}</span>`;
    const ok = serveSubOk(T);
    return `<p class="sv-hint">*Startspieler mit schwachem Aufschlag tauschen beim Aufschlag mit einem starken Aufschläger von der Bank. Beide müssen dieselbe Position spielen.</p>
      <div class="sv-grid">
        <section class="sv-col" aria-labelledby="svH1"><h3 id="svH1">Startspieler</h3><div class="sv-cards">${court.length ? court.map(p => card(p, 'out')).join('') : '<p class="muted small">Noch keine Spieler auf dem Feld.</p>'}</div></section>
        <section class="sv-mid"><div class="sv-pair">${slot(outC, 'out')}<span class="sv-ar" aria-hidden="true">⇄</span>${slot(inC, 'in')}</div>
          <p class="sv-st" aria-live="polite">${ok ? `<b data-noi18n>${esc(HFH.shortName(inC.name))}</b> <span>schlägt für</span> <b data-noi18n>${esc(HFH.shortName(outC.name))}</b> <span>auf und geht bei der nächsten Rotation zurück auf die Bank.</span>` : 'Kein Aufschlagspezialist gesetzt.'}</p>
          <div class="sv-btns"><button type="button" class="sv-btn reset" id="svReset">Zurücksetzen</button><button type="button" class="sv-btn auto" id="svAuto">Auto</button></div></section>
        <section class="sv-col sv-bank" aria-labelledby="svH2"><h3 id="svH2">Bank</h3><div class="sv-cards">${bench.length ? bench.map(p => card(p, 'in')).join('') : '<p class="muted small">Keine Spieler auf der Bank.</p>'}</div></section>
      </div>`;
  },
  bind(box) {
    const T = S.team;
    box.querySelectorAll('[data-sv]').forEach(b => b.addEventListener('click', () => {
      const side = b.dataset.sv, id = +b.dataset.id, oth = side === 'out' ? 'in' : 'out', ps = Object.assign({}, T.serveSub || {});
      const othOk = ps[oth] && (oth === 'out' ? svCourt(T) : svBench(T)).some(p => p.id === +ps[oth]);
      if (!othOk) ps[oth] = null;
      if (ps[oth] && ch(+ps[oth]).pos !== ch(id).pos) { toast('Beide müssen dieselbe Position spielen'); return; }
      ps[side] = +ps[side] === id ? null : id;
      T.serveSub = ps.out || ps.in ? ps : null;
      gwRe(`[data-sv="${side}"][data-id="${id}"]`);
    }));
    box.querySelector('#svReset').addEventListener('click', () => { T.serveSub = null; gwRe('#svReset'); });
    box.querySelector('#svAuto').addEventListener('click', () => {
      const a = svAuto(T); if (!a) { toast('Kein besserer Aufschläger derselben Position auf der Bank'); return; }
      T.serveSub = a; gwRe('#svAuto'); toast('Aufschlagspezialist gesetzt', `${HFH.shortName(ch(a.in).name)} → ${HFH.shortName(ch(a.out).name)}`);
    });
  }
};

// ---- Libero einwechseln like the game's Switch Libero ("Preset Sub Position", 06.11.2026): four options, the libero replaces
// the back-row player of one position. Only one can be on; to take another one, switch the first one off (the user: "da man den
// libero nicht mit mehreren verschiedenen rollen tauschen lassen kann"). All off: the libero does not play ("Aus").
const LI_OPTS = ['WS', 'OP', 'MB', 'S'];
GW.libero = {
  title: () => 'Libero einwechseln',
  focus: '.lw-sw.on, .lw-sw:not([aria-disabled])',
  html() {
    const cur = S.team.liberoFor || 'MB', li = S.team.libero && ch(S.team.libero.id);
    return `<div class="lw-h">Position für den Libero</div>
      <div class="lw-opts">${LI_OPTS.map((k, i) => { const on = cur === k, dis = cur !== 'off' && !on;
        return `<div class="lw-o${on ? ' on' : ''}${dis ? ' dis' : ''}"><span class="lw-t">Option ${i + 1}</span><span class="lw-c">${posIcon(k)}</span><span class="lw-l">Hintere Reihe ${k}</span>
          <button type="button" class="lw-sw${on ? ' on' : ''}" data-lw="${k}" role="switch" aria-checked="${on}" ${dis ? 'aria-disabled="true"' : ''} aria-label="Libero für die hintere Reihe ${k}"></button></div>`; }).join('')}</div>
      <p class="lw-note"><span>Der Libero kann nur Spieler der hinteren Reihe ersetzen.</span>${cur === 'off' ? ' <span>Keine Option an: Der Libero spielt nicht.</span>' : ''}${li ? '' : ' <span>Noch kein Libero aufgestellt.</span>'}</p>`;
  },
  bind(box) {
    box.querySelectorAll('[data-lw]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.lw, cur = S.team.liberoFor || 'MB';
      if (cur === k) S.team.liberoFor = 'off';
      else if (cur !== 'off') { toast('Erst die andere Option ausschalten', 'Der Libero tauscht nur mit einer Position'); return; }
      else S.team.liberoFor = k;
      gwRe(`[data-lw="${k}"]`);
    }));
  }
};
//~X_UI.45
GW.spec = {
  title: () => 'Lineup Specialty',
  focus: '.ls-r.on, #lsAuto',
  html() {
    const T = S.team, pv = preview(), I = specInfo(pv), sc = pv.spec || {}, st = starterList(), auto = !(T.specialty && I.act.includes(T.specialty));
    const steps = k => k === 'receive' ? [5, 6, 7] : [4, 5, 6];
    const row = k => {
      const n = sc[k] || 0, ok = I.act.includes(k), on = I.chosen === k, who = st.filter(p => ch(p.id) && ch(p.id).specialty.some(s => s.toLowerCase() === k));
      return `<button type="button" class="ls-r${on ? ' on' : ''}${ok ? ' ok' : ' no'}" data-ls="${k}" aria-pressed="${on}" ${ok ? '' : 'aria-disabled="true"'} style="--c:${SPEC_COL[k]}">
        <span class="ls-i" aria-hidden="true">${SPEC_ICON[k]}</span>
        <span class="ls-n"><b>${SPEC_DE[k]}</b><span class="ls-steps">${steps(k).map(x => `<i class="${n >= x ? 'on' : ''}">${x}</i>`).join('')}</span></span>
        <span class="ls-who">${who.map(p => `<span class="ls-hd" style="--rc:${ROLE_COL[ch(p.id).pos]}" title="${esc(ch(p.id).name)}">${HFH.ART.head(ch(p.id))}</span>`).join('')}</span>
        <span class="ls-st">${on ? 'Aktiv' : ok ? 'Switch' : `<span data-noi18n>${n}/${steps(k)[0]}</span>`}</span></button>`;
    };
    return `<div class="ls-grid">
      <div class="ls-left">${wheelSvg(I.chosen ? [I.chosen] : [], I.opp === 'always' || I.opp === 'none' ? null : I.opp)}
        <ul class="ls-leg"><li class="a">Aktiv</li><li class="o">Gegner</li></ul>
        <label class="ls-opp"><span>Gegner-Specialty</span><select id="lsOpp">${oppOpts().map(([k, l]) => `<option value="${k}" ${oppPickVal() === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <p class="ls-cnt ${I.counter ? 'yes' : I.theyCounter ? 'bad' : ''}">${I.cntTxt}${CNT_NO(I)}</p>
        <p class="ls-help">Konter: Power schlägt Receive, Receive schlägt Quick, Quick schlägt Block, Block schlägt Power. +15/20/25 % auf alle Aktionen (4/5/6 Tags, Receive 5/6/7).</p>
      </div>
      <div class="ls-right">
        <button type="button" class="ls-auto${auto ? ' on' : ''}" id="lsAuto" aria-pressed="${auto}">Automatisch: kontert, wenn möglich</button>
        ${['power', 'quick', 'block', 'receive'].map(row).join('')}
      </div></div>`;
  },
  bind(box) {
    box.querySelectorAll('[data-ls]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.ls;
      if (!(preview().specialties || []).includes(k)) { toast(`${SPEC_DE[k]}: zu wenige Startspieler mit dem Tag`); return; }
      S.team.specialty = k; gwRe(`[data-ls="${k}"]`);
    }));
    box.querySelector('#lsAuto').addEventListener('click', () => { S.team.specialty = 'auto'; gwRe('#lsAuto'); });
    box.querySelector('#lsOpp').addEventListener('change', e => { setOppPick(e.target.value); gwRe('#lsOpp'); });
  }
};

// ---- Bonds like the game (06.11.2026; a tap on "Bond" under the court): "Spieler-Schulbindung" with every school bonus (4
// starters of one school; active, or how many you have) and "Spieler-Einsatzbindung" with the active bonds, their partners and
// stars.
const SCHOOL_BONUS = [['Karasuno', 'Power und Quick +10 %'], ['Aoba Johsai', 'Power +15 %'], ['Nekoma', 'Receive +15 %'], ['Date Kogyo', 'Block +15 %'], ['Shiratorizawa', 'Awareness und Strength +10 %'], ['Fukurodani', '+20 Team-Moral beim Anpfiff'], ['Inarizaki', 'ATK und DEF Technique +5 %'], ['Johzenji', 'Power und Quick +5 %']];
GW.bond = {
  title: () => 'Bonds',
  html() {
    const pv = preview(), st = starterList(), bonds = pv.bonds || [], T = S.team;
    const cnt = s => st.filter(p => ch(p.id) && ch(p.id).school === s).length;
    const school = ([s, b]) => { const n = cnt(s), on = pv.school === s;
      return `<div class="bd-s${on ? ' on' : ''}" style="--sc:${SCHOOL_COL[s]}"><span class="bd-em" aria-hidden="true"><i></i></span><span class="bd-sn"><b data-noi18n>${esc(s)}</b><small>${b}</small></span><span class="bd-sv">${on ? 'Aktiv' : `<span data-noi18n>${Math.min(n, 4)}/4</span>`}</span></div>`; };
    const bond = a => { const b = D.bondById[a.id] || {id: a.id, name: a.name, chars: []}, mates = (b.chars || []).map(id => ch(id)).filter(Boolean);
      return `<div class="bd-b"><div class="bd-bn"><b>${esc(a.name)}</b><span class="badge adv-only ${a.kind === 'full' ? 'full' : 'gen'}">${a.kind === 'full' ? 'umgesetzt' : 'nur Text'}</span></div>
        <div class="bd-m">${mates.map(c => `<span class="bd-mm" title="${esc(c.name)}"><span class="bd-hd" style="--rc:${ROLE_COL[c.pos]}">${HFH.ART.head(c)}</span><small data-noi18n>${esc(HFH.shortName(c.name))}</small></span>`).join('')}</div>${a.liBehind ? `<small class="bl-off"><span>Gestartet, wirkt aber nicht, solange er hinter dem Libero steht:</span> <span data-noi18n>${esc(HFH.shortName(a.liBehind))}</span></small>` : ''}${bstarCtl(b)}</div>`; };
    return `<section class="bd-sec"><h3>Spieler-Schulbindung</h3><p class="bd-hint">4 Startspieler aus einer Schule: Bonus für alle auf dem Feld.</p><div class="bd-schools">${SCHOOL_BONUS.map(school).join('')}</div></section>
      <section class="bd-sec"><h3>Spieler-Einsatzbindung <span class="cnt" data-noi18n>${bonds.length}</span></h3>
        <div class="bd-list">${bonds.length ? bonds.map(bond).join('') : '<p class="muted small">Keine Bonds aktiv. Bonds zählen, wenn alle Partner auf dem Feld stehen.</p>'}</div>
        ${(pv.liOffBonds || []).length ? `<p class="muted small"><span>Libero auf „Aus“, diese Bonds zählen nicht:</span> <span data-noi18n>${pv.liOffBonds.map(esc).join(', ')}</span></p>` : ''}
        <label class="bstar${advCls(+(T.bondStar || 5) !== 5)}" title="Für Bonds ohne eigene Sterne"><span class="k">Standard-Sterne</span><select id="bdStar">${[1, 2, 3, 4, 5].map(s => `<option ${(+T.bondStar || 5) === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      </section>`;
  },
  bind(box) {
    const s = box.querySelector('#bdStar'); if (s) s.addEventListener('change', e => { S.team.bondStar = +e.target.value; gwRe('#bdStar'); });
    bindBstar(box, sel => gwRe(sel));
  }
};
//~X_UI.46
// the team takes one of the profile's saved coaches; save() writes changes back into that saved coach
function pickCoach(uid) {
  const cur = S.team.coach || {}, inst = uid && S.coaches.find(x => x.uid === uid);
  S.team.coach = inst ? Object.assign(coachData(inst), {uid: inst.uid, target: cur.uid === inst.uid ? cur.target : 'random'}) : {id: null, target: 'random'};
}
//~X_UI.47
function deleteCoach(uid) {
  if (!uid) { S.team.coach = {id: null, target: 'random'}; return; }   // a coach that belongs to this team only (Hub, 23.12.2026): the others without a saved coach keep theirs
  S.coaches = S.coaches.filter(x => x.uid !== uid);
  S.teams.forEach(t => { if (t.team.coach && t.team.coach.uid === uid) t.team.coach = {id: null, target: 'random'}; });
  if (S.team.coach && S.team.coach.uid === uid) S.team.coach = {id: null, target: 'random'};
}
//~X_UI.48
const coachUsedIn = uid => S.teams.filter(t => t.team.coach && t.team.coach.uid === uid).map(t => t.name);
//~X_UI.49
function openCoach$x() { if (S.modal) closeModal(); if (planOpen) closePlan(true); if (qsOpen) closeQs(true); if (gwOpen) closeGW(true); if (subsOpen) subsMenu(false, true); coachOpen = true; coachDelAsk = false; renderCoach(true); }
//~X_UI.50
function coachModalHtml() {
  const T = S.team, c = T.coach || {}, co = coachOf(c);
  // left: the profile's saved coaches (several of the same coach possible), below them buttons to add one
  const item = (inst, on) => { const x = inst && coachOf(inst), cf = inst && c.uid === inst.uid ? c : inst;
    // 17.12.2026 (hub only, keep with the next build): several copies of one coach looked the same in the list (a streamer had
    // nine "Keishin Ukai, Legendary, Lv 15"). Each row now says where its Positional Advantages sit, its rating and which teams use it.
    const pos = x ? HFH.coachPAs(cf).map(p => p.pos) : [], posTxt = HFH.PA_POS.filter(k => pos.includes(k)).map(k => { const n = pos.filter(q => q === k).length; return (n > 1 ? n + '× ' : '') + k; }).join(', ');
    const use = inst ? coachUsedIn(inst.uid) : [];
    return `<button type="button" class="cm-it ${on ? 'on' : ''}" data-cuid="${inst ? inst.uid : ''}" aria-pressed="${on}">${coachAvHtml(x, cf, false, true)}<span><b>${x ? esc(x.name) : 'Kein Coach'}</b>${x ? `<small data-noi18n>${CO_RAR[+cf.lv || 3]} · Lv ${HFH.coachLevel(cf)} · ${pos.length} PA${posTxt ? ` (${posTxt})` : ''}</small><small data-noi18n>Rating ${coachRateTxt(cf)}</small>${use.length ? `<small class="cm-use" data-noi18n>Team: ${esc(use.slice(0, 3).join(', '))}${use.length > 3 ? ' +' + (use.length - 3) : ''}</small>` : ''}` : ''}</span></button>`; };
  const usedN = {}; S.teams.forEach(t => { const u = t.team && t.team.coach && t.team.coach.uid; if (u) usedN[u] = 1; });
  const saved = S.coaches.slice().sort((a, b) => (a.id - b.id) || ((usedN[b.uid] || 0) - (usedN[a.uid] || 0)) || coachSort(a, b));
  const list = `<div class="cm-list" role="group" aria-label="Coach wählen">${item(null, !co)}${saved.map(inst => item(inst, !!(co && c.uid === inst.uid))).join('')}
    <div class="cm-add"><span>Coach hinzufügen</span><div>${vCoaches().map(x => `<button type="button" data-addc="${x.id}" title="${esc(x.name)}" aria-label="${esc(x.name)} hinzufügen">${coachAvHtml(x, {lv: 3}, false, true)}</button>`).join('')}</div></div></div>`;
  if (!co) return `<div class="cm">${list}<div class="cm-det"><p class="muted">${saved.length ? 'Kein Coach eingesetzt. Wähle einen deiner Coaches aus der Liste.' : 'Noch keine Coaches gespeichert. Füge unten links einen Coach hinzu und stell ihn so ein wie im Spiel.'}</p></div></div>`;
  const L = HFH.coachLevel(c), r = +c.lv || 3, est = HFH.coachRatingEst(c);
  return `<div class="cm">${list}
    <div class="cm-det">
      <div class="cm-top">${coachAvHtml(co, c, true)}<div class="cm-name"><b>${esc(co.name)}</b><small>${esc(co.school)} · <span style="color:${CO_RCOL[r]}">${CO_RAR[r]}</span></small></div>
        <div class="cm-rt"><small>Rating</small><b>${coachRateTxt(c)}</b></div></div>
      ${isFixedTab(S.teams[S.cur]) && co.id === 7 ? '<details class="hint basic cm-why"><summary>Warum dieser Coach?</summary>Coach im „Bestes JP-Team“: Kurosu (Legendary, Lv. 15) mit fünf Mythic-PAs auf Höchstwert; am wichtigsten sind die beiden WS-PAs (Power/Quick +11 % bei jeder Netzüberquerung, ATK Technique +11 %). Für dieses Team ist er der beste Coach (Yamiji −2 %, Ukai −9 %): Strength +30 % für alle macht jeden Krit größer, und fast jede Aktion hat über 40 % Technique und bekommt dadurch +50 % ihres Werts.</details>' : ''}
      <div class="row cm-acts"><button class="btn small" id="cmCopy" type="button">Kopie anlegen</button>${coachDelAsk ? `<span class="cm-ask"><span>Coach löschen?${coachUsedIn(c.uid).length > 1 ? ' <small>Er wird auch aus deinen anderen Teams genommen.</small>' : ''}</span><button class="btn small warnb" id="cmDelY" type="button">Ja, löschen</button><button class="btn small ghost" id="cmDelN" type="button">Abbrechen</button></span>` : '<button class="btn small ghost" id="cmDel" type="button">Coach löschen</button>'}${(() => { const used = coachUsedIn(c.uid).filter(n => n !== S.teamName); return used.length ? `<span class="muted small">auch in: <span data-noi18n>${esc(used.join(', '))}</span></span>` : ''; })()}</div>
      <div class="cm-bar" aria-hidden="true"><span>Lv ${L}</span><i style="--p:${(L / 15 * 100).toFixed(1)}%"></i><span>${L >= 15 ? 'MAX' : 'Lv 15'}</span></div>
      <div class="fields wide">
        <label class="field"><span>Seltenheit</span><select id="cmR">${[1, 2, 3].map(l => `<option value="${l}" ${r === l ? 'selected' : ''}>${CO_RAR[l]}</option>`).join('')}</select></label>
        <label class="field"><span>Coach-Level</span><select id="cmL">${Array.from({length: 15}, (_, i) => i + 1).map(l => `<option value="${l}" ${L === l ? 'selected' : ''}>Lv ${l}</option>`).join('')}</select></label>
        <label class="field"><span>Grundwerte (aus dem Spiel)</span><input id="cmB" type="number" min="0" step="1" inputmode="numeric" value="${+c.basic > 0 ? +c.basic : ''}" placeholder="${HFH.COACH.basic(L, r)}"></label>
        <label class="field"><span>Coach-Rating (aus dem Spiel)</span><input id="cmRt" type="number" min="0" step="1" inputmode="numeric" value="${+c.rating > 0 ? +c.rating : ''}" placeholder="${fmt(est)}"></label>
      </div>
      ${co.id === 1 ? ukaiPickHtml('cm') : ''}
      <div class="cm-sec"><h4>Basic Stats <b>${HFH.coachBasic(c)}</b></h4><p class="hint">Auf Set, Serve, Receive, Block, Save und Spike für alle Spieler im Match.</p></div>
      <div class="cm-sec"><h4>Expert Guidance</h4><div class="skill">${coachDesc(co, r)}</div></div>
      ${coachPaHtml(c, true)}
      ${co.id === 1 ? `<p class="hint">${UKAI_HINT}</p>` : ''}
    </div></div>`;
}
let coachBusy = false;
function renderCoach$x(first) {
  const el = $('#pmodal'); if (!coachOpen || coachBusy) return;
  coachBusy = true;
  // a focused input fires its change event on blur; let that happen before the window is rebuilt
  const act = document.activeElement, fid = act && el.contains(act) ? act.id : '';
  if (act && el.contains(act) && act.blur) act.blur();
  const old = el.querySelector('.pm-body'), keep = old ? old.scrollTop : 0;
  el.innerHTML = `<div class="pm-back"><div class="pm-box cm-box" role="dialog" aria-modal="true" aria-labelledby="cmT">
    <div class="pm-head"><h2 id="cmT">Coach<small>wie im Spiel: ein Coach pro Team</small></h2><button class="pm-x" type="button" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>
    <div class="pm-body">${coachModalHtml()}</div>
    <div class="pm-foot"><button class="tb go pm-done" type="button">Fertig</button></div></div></div>`;
  const body = el.querySelector('.pm-body'); body.scrollTop = keep;
  el.querySelector('.pm-x').addEventListener('click', () => closeCoach());
  el.querySelector('.pm-done').addEventListener('click', () => closeCoach());
  el.querySelector('.pm-back').addEventListener('mousedown', e => { if (e.target === e.currentTarget) closeCoach(); });
  const T = S.team, up = () => { save(); if (coachBusy) return; renderCourt(); renderCoach(); };
  body.querySelectorAll('[data-cuid]').forEach(b => b.addEventListener('click', () => { coachDelAsk = false; pickCoach(b.dataset.cuid || null); up(); }));
  body.querySelectorAll('[data-addc]').forEach(b => b.addEventListener('click', () => { save(); const inst = addCoach(+b.dataset.addc); pickCoach(inst.uid); up(); toast('Coach hinzugefügt'); }));
  const cp = body.querySelector('#cmCopy'); if (cp) cp.addEventListener('click', () => { save(); const inst = addCoach(null, T.coach); pickCoach(inst.uid); up(); toast('Kopie angelegt'); });
  // deleting asks inline: browser dialogs (confirm) are blocked in the published page
  const dl = body.querySelector('#cmDel'); if (dl) dl.addEventListener('click', () => { coachDelAsk = true; renderCoach(); const y = $('#cmDelY'); if (y) y.focus(); });
  const dn = body.querySelector('#cmDelN'); if (dn) dn.addEventListener('click', () => { coachDelAsk = false; renderCoach(); const d = $('#cmDel'); if (d) d.focus(); });
  const dy = body.querySelector('#cmDelY'); if (dy) dy.addEventListener('click', () => { coachDelAsk = false; deleteCoach(T.coach.uid); up(); toast('Coach gelöscht'); });
  const on = (id, f) => { const x = body.querySelector('#' + id); if (x) x.addEventListener('change', e => { f(e.target.value); up(); }); };
  on('cmR', v => { T.coach.lv = +v; });
  on('cmL', v => { T.coach.level = +v; });
  on('cmB', v => { const n = Math.round(+v || 0); T.coach.basic = n > 0 ? n : null; });
  on('cmRt', v => { const n = Math.round(+v || 0); T.coach.rating = n > 0 ? n : null; });
  body.querySelectorAll('[data-ukt]').forEach(b => b.addEventListener('click', () => { const v = b.dataset.ukt; ukaiSet(v); up(); const f = $(`#pmodal [data-ukt="${v}"]`); if (f) f.focus(); }));
  bindCoachPa(body, up); bindCopa(body);
  const app = $('#app'); if (app) app.inert = true;
  document.body.classList.add('noscroll');
  coachBusy = false;
  // phone: the coach list scrolls sideways, keep the chosen coach in view
  const list = el.querySelector('.cm-list'), cur = el.querySelector('.cm-it.on');
  if (list && cur && list.scrollWidth > list.clientWidth + 4) { const want = cur.offsetLeft - list.offsetLeft - 8; if (first || want < list.scrollLeft || want + cur.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = Math.max(0, want); }
  if (first) { const f = cur || el.querySelector('.pm-x'); if (f) f.focus({preventScroll: true}); }
  else if (fid) { const f = el.querySelector('#' + fid); if (f) f.focus(); }
}
function bindCoachPa(root, up, obj) {
  const co = () => obj || S.team.coach;
  const paOf = i => { const c = co(); c.pas = Array.isArray(c.pas) ? c.pas : []; while (c.pas.length <= i) c.pas.push({}); return c.pas[i]; };
  root.querySelectorAll('[data-pap]').forEach(el => el.addEventListener('change', e => { paOf(+el.dataset.pap).pos = e.target.value || null; up(); }));
  root.querySelectorAll('[data-pat]').forEach(el => el.addEventListener('change', e => { const pa = paOf(+el.dataset.pat); pa.t = e.target.value || null; pa.v = null; up(); }));
  root.querySelectorAll('[data-pav]').forEach(el => el.addEventListener('change', e => { const [i, j] = el.dataset.pav.split(':').map(Number); const pa = paOf(i), d = HFH.paById(pa.t); if (!d) return; pa.v = HFH.paVals(pa); const x = +e.target.value; pa.v[j] = isFinite(x) ? Math.max(0, Math.min(d.max[j], x)) : d.max[j]; up(); }));
}
const PA_TIER_DE = {b: 'Rare', p: 'Epic', o: 'Legendary', r: 'Mythic'};
// 19.11.2026 (the user: "bei den Coaches einfügen, dass es zeigt, wie viel % man verliert, wenn man den Substat nicht hat"):
// every Positional Advantage of the team's coach switched off once, the same matches again (match pool, COPA_M matches each)
const COPA = {key: null, res: null, run: null}, COPA_M = 100;
const COPA_T = { // German, English, French, Spanish
  title: ['Was jedes Positional Advantage bringt', 'What each Positional Advantage brings', 'Ce que rapporte chaque Positional Advantage', 'Lo que aporta cada Positional Advantage'],
  hint: ['Jedes PA einmal weggelassen, dieselben Matches noch einmal, mit diesem Team und den Regeln der Seite: So viel Prozent seines Gesamt-Scores (Ø der Matches mit allen PAs) verliert das Team ohne dieses eine PA. Die Werte lassen sich nicht zusammenzählen: Viele PAs verstärken sich gegenseitig, ohne alle zusammen wäre der Verlust ein anderer als die Summe.', 'Each PA left out once, the same matches again, with this team and the page’s rules: this is how much of its total score (average of the matches with all PAs) the team loses without this one PA. The values do not add up: many PAs boost each other, without all of them the loss would not be the sum.', 'Chaque PA retiré une fois, les mêmes matchs à nouveau, avec cette équipe et les règles de la page : voici la part de son score total (moyenne des matchs avec tous les PA) que l’équipe perd sans ce seul PA. Les valeurs ne s’additionnent pas : beaucoup de PA se renforcent entre eux, sans tous la perte ne serait pas la somme.', 'Cada PA quitado una vez, los mismos partidos otra vez, con este equipo y las reglas de la página: esto es la parte de su puntuación total (media de los partidos con todos los PA) que pierde el equipo sin ese único PA. Los valores no se suman: muchos PA se refuerzan entre sí, sin todos la pérdida no sería la suma.'],
  start: ['Berechnen', 'Calculate', 'Calculer', 'Calcular'],
  again: ['Neu berechnen', 'Calculate again', 'Recalculer', 'Calcular de nuevo'],
  cancel: ['Abbrechen', 'Cancel', 'Annuler', 'Cancelar'],
  running: ['Rechnet … {0} von {1} Matches', 'Running … {0} of {1} matches', 'En cours … {0} sur {1} matchs', 'En curso … {0} de {1} partidos'],
  done: ['{0} Matches je PA. Ø Score mit allen PAs: {1}', '{0} matches per PA. Average score with all PAs: {1}', '{0} matchs par PA. Score moyen avec tous les PA : {1}', '{0} partidos por PA. Puntuación media con todos los PA: {1}'],
  stale: ['Team oder Coach haben sich seit der Berechnung geändert.', 'The team or the coach changed since the calculation.', 'L’équipe ou le coach a changé depuis le calcul.', 'El equipo o el coach cambió desde el cálculo.'],
  none: ['Keine Positional Advantages zum Testen.', 'No Positional Advantages to test.', 'Aucun Positional Advantage à tester.', 'Ningún Positional Advantage que probar.'],
  wo: ['ohne', 'without', 'sans', 'sin'],
  small: ['kaum messbar', 'barely measurable', 'à peine mesurable', 'apenas medible']
};
const copt = (k, ...a) => { const r = COPA_T[k]; let x = r ? HFH.ptS(r[impL()] || r[1]) : k; a.forEach((v, i) => { x = x.split('{' + i + '}').join(String(v)); }); return x; };
// the PAs that work (unlocked by the level, with type and position), as indexes into coach.pas
const copaIdx = c => { const L = HFH.coachLevel(c), pas = Array.isArray(c.pas) ? c.pas : []; return [0, 1, 2, 3, 4].filter(i => L >= (i + 1) * 3 && pas[i] && pas[i].t && HFH.paById(pas[i].t) && HFH.PA_POS.includes(pas[i].pos)); };
const copaKey = () => JSON.stringify([simTeamOf(S.team), S.cc]);
function copaStart() {
  const T = S.team, c = T.coach; if (!c || COPA.run) return;
  const team = JSON.parse(JSON.stringify(simTeamOf(T))), cc = JSON.parse(JSON.stringify(S.cc)), key = JSON.stringify([simTeamOf(T), S.cc]);
  const idx = copaIdx(c); if (!idx.length) { COPA.key = key; COPA.res = {list: []}; renderCoach(); return; }
  const tasks = [{team, from: 0, to: COPA_M}].concat(idx.map(i => { const t = JSON.parse(JSON.stringify(team)); if (t.coach && Array.isArray(t.coach.pas)) t.coach.pas[i] = null; return {team: t, from: 0, to: COPA_M}; }));
  const run = {key, done: 0, total: tasks.length * COPA_M}; COPA.run = run; COPA.res = null; COPA.key = key; renderCoach();
  spRun(tasks, cc, (d, t) => { if (COPA.run !== run) return; run.done = d; run.total = t; const b = $('#copaBar'), l = $('#copaLab'); if (b) b.style.width = (d / t * 100) + '%'; if (l) l.textContent = copt('running', fmt(d), fmt(t)); }, () => COPA.run !== run).then(res => {
    if (COPA.run !== run) return; COPA.run = null;
    if (!res) { COPA.res = null; renderCoach(); return; }
    const avg = r => r.scores.reduce((a, b) => a + b, 0) / r.scores.length, base = avg(res[0]);
    COPA.res = {base, list: idx.map((i, k) => ({i, p: base ? avg(res[k + 1]) / base - 1 : 0}))}; renderCoach();
  });
}
function copaRowHtml(i) {
  const r = COPA.res && COPA.key === copaKey() && COPA.res.list ? COPA.res.list.find(x => x.i === i) : null; if (!r) return '';
  const v = -r.p, tiny = Math.abs(v) < 0.003;
  return `<span class="pa-loss${v < 0 ? ' pos' : ''}${tiny ? ' tiny' : ''}" title="${esc(copt('hint'))}">${esc(copt('wo'))}: ${v >= 0 ? '−' : '+'}${esc(pct(Math.abs(v)))}${tiny ? ' · ' + esc(copt('small')) : ''}</span>`;
}
function copaHtml() {
  const R = COPA.run, res = COPA.res, stale = (R || res) && COPA.key !== copaKey(); let body = '';
  if (R) body = `<div class="row imp-run"><div class="progress"><i id="copaBar" style="width:${R.done / R.total * 100}%"></i></div><span class="small muted" id="copaLab">${esc(copt('running', fmt(R.done), fmt(R.total)))}</span><button class="btn small ghost" id="copaStop" type="button">${esc(copt('cancel'))}</button></div>`;
  else if (res && !res.list.length) body = `<p class="small muted">${esc(copt('none'))}</p>`;
  else body = (res ? `<p class="small muted">${esc(copt('done', fmt(COPA_M), fmtM(res.base)))}</p>` : '') + (stale ? `<p class="hint warn">${esc(copt('stale'))}</p>` : '')
    + `<div class="row"><button class="btn small" id="copaGo" type="button" ${S.running ? 'disabled' : ''}>${esc(copt(res ? 'again' : 'start'))}</button></div>`;
  return `<div class="cm-sec copa" data-noi18n><h4>${esc(copt('title'))}</h4><p class="hint">${esc(copt('hint'))}</p>${body}</div>`;
}
function bindCopa(root) {
  const g = root.querySelector('#copaGo'); if (g) g.addEventListener('click', copaStart);
  const st = root.querySelector('#copaStop'); if (st) st.addEventListener('click', () => { COPA.run = null; COPA.res = null; renderCoach(); });
}
function coachPaHtml(c, meas) {
  const L = HFH.coachLevel(c), pas = Array.isArray(c.pas) ? c.pas : [], est = HFH.coachRatingEst(c), K = HFH.COACH;
  const opts = sel => ['r', 'o', 'p', 'b'].map(t => `<optgroup label="${PA_TIER_DE[t]}">${HFH.COACH_PA.filter(d => d.t === t).map(d => `<option value="${d.id}" ${sel === d.id ? 'selected' : ''} data-noi18n>${esc(d.txt.replace(/\{\d\}/g, 'X'))}</option>`).join('')}</optgroup>`).join('');
  const rows = [0, 1, 2, 3, 4].map(i => {
    const lv = (i + 1) * 3, pa = pas[i] || {}, d = HFH.paById(pa.t), on = L >= lv;
    const vals = d ? HFH.paVals(pa) : [];
    const share = d ? HFH.paForce(pa) : 0;
    return `<div class="pa-row${on ? '' : ' off'}" data-pa="${i}">
      <div class="pa-h"><b>Lv ${lv}</b>${on ? (d ? `<span class="pa-t pa-t${d.t}">${PA_TIER_DE[d.t]}</span><span class="pa-share">+${fmt(share)}</span>${meas ? copaRowHtml(i) : ''}` : '') : '<span class="muted small">erst ab diesem Level</span>'}</div>
      <div class="fields">
        <label class="field"><span>Position</span><select data-pap="${i}" ${on ? '' : 'disabled'}><option value="">–</option>${HFH.PA_POS.map(x => `<option ${pa.pos === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label class="field pa-wide"><span>Positional Advantage</span><select data-pat="${i}" ${on ? '' : 'disabled'}><option value="">–</option>${opts(pa.t)}</select></label>
      </div>
      ${d ? `<div class="pa-vals">${d.max.map((m, j) => `<label class="field"><span>Wert ${j + 1} (max. ${m})</span><input type="number" step="0.1" min="0" max="${m}" inputmode="decimal" data-pav="${i}:${j}" value="${vals[j]}" ${on ? '' : 'disabled'}></label>`).join('')}</div>` : ''}
      ${d ? `<p class="pa-x" data-noi18n>${esc(HFH.paText(pa))}</p>` : ''}
    </div>`;
  }).join('');
  return `<h4 class="pa-head">Positional Advantages</h4>
    <div class="pa-list">${rows}</div>${meas ? copaHtml() : ''}
    <p class="hint">Coach-Rating: ${fmt(est)}${+c.rating > 0 ? ` (eingetragen: ${fmt(+c.rating)})` : ''}. Coach-Grundwerte auf Lv ${L}: +${HFH.coachBasic(c)} auf Set, Serve, Receive, Block, Save und Spike für alle Spieler.</p>
    <p class="hint">Die Seltenheit bestimmt die Werte der Expert Guidance und die Grundwerte (Legendary 42 + 12 je Level, Epic 36 + 10 bis 11, Rare 29 + 8 bis 9). Das Level schaltet bei Lv 3, 6, 9, 12 und 15 je ein Positional Advantage frei. Es wirkt für die Spieler der gewählten Position. Rating wie im Spiel: 42 × Grundwerte, dazu 2.000 (Legendary), 1.000 (Epic) oder 600 (Rare) und je Positional Advantage Mythic 2.000 bis 4.000, Legendary 1.000 bis 2.000, Epic 700 bis 1.000, Rare 600, nach seinem Wert. Der Teamwert zählt Coach-Rating, Einsatz-Bonds und Cheer Rating Bonus dazu.</p>`;
}
// Coach Ukai: the cooldown bonus lands on a random starter (1 in 6) or always on one chosen starter (= restarting until it lands on him)
const UKAI_HINT = 'Im Spiel landet der Bonus beim Anpfiff zufällig auf einem der 6 Starter, für jeden also mit 1 zu 6. Wer neu startet, bis er auf seinem Wunschspieler liegt (z. B. Korai), wählt hier diesen Spieler. Dann hat ihn dieser Spieler in jeder Simulation.';
// 06.11.2026: chosen with pictures like the subs: "Zufälliger Starter" or one of the 6 starters (the libero never gets it)
function ukaiPickHtml(pre) {
  const T = S.team, c = T.coach || {};
  const court = [1, 2, 3, 4, 5, 6].map(i => T.slots[i]).filter(Boolean);
  const cur = c.target && c.target !== 'random' && court.some(p => p.id === +c.target) ? +c.target : 'random';
  const opt = (v, inner, cls, style) => `<button type="button" class="sbp-o ${cls}${cur === v ? ' on' : ''}" data-ukt="${v}" aria-pressed="${cur === v}" ${style || ''}>${inner}</button>`;
  return `<div class="ukp"><span class="apf-l" id="${pre}UkL">Ukai-Bonus auf</span>
      <div class="ukp-row" role="group" aria-labelledby="${pre}UkL">
        ${opt('random', '<span class="art sbp-art ukp-rnd" aria-hidden="true">1 : 6</span><span class="sbp-nm">Zufälliger Starter</span>', 'none')}
        ${court.map(p => { const x = ch(p.id); return opt(p.id, `<span class="art sbp-art"><span class="sbp-in">${HFH.ART.half(x)}</span></span><span class="sbp-nm" data-noi18n>${esc(HFH.shortName(x.name))}</span>`, 'r-' + x.rarity.toLowerCase(), `style="--rc:${ROLE_COL[x.pos]};--sc:${SCHOOL_COL[x.school] || '#777'}"`); }).join('')}
      </div></div>`;
}
const ukaiSet = v => { const c = S.team.coach; if (c) c.target = v === 'random' ? 'random' : +v; };
// ---------------------------------------------------------------- team cheer
const fmtH = v => (+v).toLocaleString(LOC(), {maximumFractionDigits: 1});
const splitName = n => { const m = n.match(/^(.*?)\s*\((.*)\)$/); return m ? [m[1], m[2]] : [n, '']; };
//~X_UI.51
function chRow(c, i) {
  const inf = HFH.cheerInfo(c.id), [nm, sub] = splitName(inf.name), est = HFH.CHEER_STARS[inf.r].est;
  return `<div class="chr ${inf.r} ${c.own ? '' : 'off'}">
    <label class="chk"><input type="checkbox" data-chown="${i}" ${c.own ? 'checked' : ''} aria-label="${esc(inf.name)} gesammelt"></label>
    ${cheerPic(c.id, 'chr-art')}
    <div class="nm"><b>${esc(nm)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>
    <select data-chstar="${i}" aria-label="Sterne von ${esc(inf.name)}">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${c.stars === n ? 'selected' : ''}>${n}★${est.includes(n) && n !== inf.stars ? ' ≈' : ''}</option>`).join('')}</select>
    <div class="vals">
      ${Object.keys(c.a).map(k => `<label><span>${k}</span><input type="number" min="0" step="1" data-cha="${i}" data-k="${k}" value="${c.a[k]}"></label>`).join('')}
      <label><span>Einsatz</span><input type="number" min="0" step="1" data-chd="${i}" data-j="0" value="${c.d[0]}"></label>
      <label><span>Moral</span><input type="number" min="0" step="0.5" data-chd="${i}" data-j="1" value="${c.d[1]}"></label>
    </div>
  </div>`;
}
//~X_UI.52
const PG_ROLE = {power: 'Power-Angreifer', quick: 'Quick-Angreifer', block: 'Blocker', receive: 'Annahme-Spieler', set: 'Zuspieler', dump: 'Setter Dump', serve: 'Aufschläger'};
const PG_STAT = {Power: 'Power Attack', Quick: 'Quick Attack', Set: 'Set', Serve: 'Serve', Block: 'Block', Receive: 'Receive', Save: 'Save', Awareness: 'Awareness', Strength: 'Strength', Reflex: 'Reflex', Spirit: 'Spirit', AtkTech: 'ATK Technique', DefTech: 'DEF Technique'};
const PG_BONUS = {Power: 'Power Attack +15 %', Quick: 'Quick Attack +15 %', Set: 'Set +15 %', Block: 'Block +15 %', Receive: 'Receive +15 %', Awareness: 'Awareness +7,5 %', Reflex: 'Reflex +7,5 %'};
const PG_TIE = 0.3; // differences below this (in %) count as equal
const pgBasic = k => ['Power', 'Quick', 'Set', 'Serve', 'Block', 'Receive', 'Save'].includes(k);
const pgMain = k => esc(PG_STAT[k] + (pgBasic(k) ? ' %' : ''));
const pgSub = k => { const m = String(k).match(/^(\w+?)(Pct|Flat)$/); return m ? (m[2] === 'Pct' ? esc(PG_STAT[m[1]] + ' %') : `${esc(PG_STAT[m[1]])} <small>flach</small>`) : esc(PG_STAT[k] || k); };
const pgPct = v => (Math.round(Math.abs(v) * 10) / 10).toFixed(1).replace('.', ',');
// the best option plus everything that is practically as good
const pgTies = (best, list) => [best, ...(list || []).filter(([o, d]) => o !== best && d > -PG_TIE).map(([o]) => o)];
// "Warum?": why these sets and stats, from the test (what the build does for him, every tested option with its distance)
const PG_WHYROLE = {power: 'Im Test schlägt er als Hauptangreifer jeden Ball.', quick: 'Im Test schlägt er als Hauptangreifer jeden Ball.', block: 'Im Test blockt er vorne am Netz.',
  li: 'Im Test spielt er Libero und ersetzt den Zuspieler auf Position 5. Korai steht dafür vorne, hinten nähme er fast jeden Ball selbst an.', receive: 'Im Test steht er ohne Libero auf Position 5 und nimmt an. Korai steht dafür vorne, hinten nähme er fast jeden Ball selbst an.',
  set: 'Im Test stellt er jeden Ball von Position 4.', dump: 'Im Test stellt er jeden Ball von Position 4 und nutzt seine Setter Dumps.', serve: 'Im Test schlägt er jeden Aufschlag von Position 1.'};
const PG_ACT = {spike: 'Spikes', serve: 'Aufschläge', set: 'Zuspiele', dump: 'Setter Dumps', receive: 'Annahmen', block: 'Blocks', save: 'Saves'};
const PG_SET4 = {
  'Status EnH.': '4 Teile: Stamina unter 70 gibt +10 % Awareness, jede Stamina-Erholung +10 % Strength (bis 3-mal).',
  'Power Vibe': '4 Teile: +15 % Awareness, kritische Power-Spikes bekommen +10 % Strength.',
  'Power Rise': '4 Teile: Power-Spikes bekommen +10 % ATK Technique, ein Punkt mit Power-Spike gibt 5 Stamina zurück.',
  'Morale Surge': '4 Teile: Jeder Spike gibt +5 Team Morale, im Awakening gibt es +10 % Awareness und +20 % Strength.',
  'Rapid Quick Attack': '4 Teile: Jeder Quick-Spike gibt +5 % Quick Attack (bis 5-mal).',
  'Sharp Sense': '4 Teile: +15 % Awareness, kritische Quick-Spikes bekommen +10 % Strength.',
  'Awareness EnH.': '4 Teile: +22,5 % Awareness, jede kritische Aktion tauscht 10 % Awareness gegen +5 % Quick Attack (bis 3-mal).',
  'Precise Block': '4 Teile: Blocks gegen Power-Spikes bekommen +20 % der Block-Stärke.',
  'Block Movement': '4 Teile: Blocks mit einem weiteren Block-Spieler vorne bekommen +20 % der Block-Stärke.',
  'Forceful Guard': '4 Teile: +15 % Spirit, nach einer kritischen Annahme oder einem kritischen Block bekommt der nächste Skill +20 %.',
  'Assist Receive': '4 Teile: Nach einer PERFECT-Annahme bekommt der nächste Spike +30 % des Angriffswerts des Angreifers.',
  'Supreme Receive': '4 Teile: Annahmen gegen Quick-Spikes bekommen +30 % der Annahme-Stärke.',
  'Precise Serve': '4 Teile: Aufschläge gehen nie ins Aus und bekommen +15 % ATK Technique.',
  'Precise Set': '4 Teile: Zuspiele bekommen +15 % der Zuspiel-Stärke.',
  'Setter Dump': '4 Teile: +10 % Awareness, Setter Dumps bekommen +30 % Strength.'
};
//~X_UI.53
const PG_SET4W = {
  'Status EnH.': w => `Bei ihm im Schnitt ${pgN(w.a)} von 3 Strength-Stapeln, Stamina unter 70 bei ${w.b} % seiner Aktionen.`,
  'Power Vibe': w => `Bei ihm sind ${w.a} % seiner Power-Spikes kritisch und bekommen die +10 % Strength.`,
  'Power Rise': w => `Bei ihm ${pgN(w.a)} Power-Spikes je Match mit +10 % ATK Technique, ${pgN(w.b)}-mal 5 Stamina zurück.`,
  'Morale Surge': w => `Bei ihm fallen ${w.a} % seiner Aktionen ins Awakening.`,
  'Rapid Quick Attack': w => `Bei ihm im Schnitt ${pgN(w.a)} von 5 Stapeln bei seinen Quick-Spikes.`,
  'Sharp Sense': w => `Bei ihm sind ${w.a} % seiner Quick-Spikes kritisch und bekommen die +10 % Strength.`,
  'Awareness EnH.': w => `Bei ihm im Schnitt ${pgN(w.a)} von 3 Quick-Attack-Stapeln bei seinen Aktionen.`,
  'Precise Block': w => `Bei ihm gehen ${w.a} % seiner Blocks gegen Power-Spikes.`,
  'Block Movement': w => `Bei ihm steht bei ${w.a} % seiner Blocks ein weiterer Block-Spieler vorne.`,
  'Forceful Guard': w => `Bei ihm ${pgN(w.a)}-mal je Match eine kritische Annahme oder ein kritischer Block.`,
  'Assist Receive': w => `Bei ihm ${pgN(w.a)} PERFECT-Annahmen je Match.`,
  'Supreme Receive': w => `Bei ihm gehen ${w.a} % seiner Annahmen gegen Quick-Spikes.`,
  'Precise Serve': w => `Bei ihm ${pgN(w.a)} Aufschläge je Match.`,
  'Precise Set': w => `Bei ihm ${pgN(w.a)} Zuspiele je Match.`,
  'Setter Dump': w => `Bei ihm ${pgN(w.a)} Setter Dumps je Match.`
};
const PG_TWOWHY = {Power: '2 Teile: Power Attack +15 % auf den Grundwert.', Quick: '2 Teile: Quick Attack +15 % auf den Grundwert.', Set: '2 Teile: Set +15 % auf den Grundwert.',
  Block: '2 Teile: Block +15 % auf den Grundwert.', Receive: '2 Teile: Receive +15 % auf den Grundwert.', Awareness: '2 Teile: Awareness +7,5 %.', Reflex: '2 Teile: Reflex +7,5 %.'};
const PG_STATWHY = {
  Strength: 'Strength: mehr Krit-Schaden bei Aufschlag, Zuspiel und Spike (+40 % auf +12).', Awareness: 'Awareness: mehr Krit-Chance bei Aufschlag, Zuspiel und Spike (+20 % auf +12).',
  AtkTech: 'ATK Technique: Aufschlag, Zuspiel und Spike werden stärker (+15 % auf +12).', Spirit: 'Spirit: mehr Krit-Schaden bei Annahme, Block und Save (+40 % auf +12).',
  Reflex: 'Reflex: mehr Krit-Chance bei Annahme, Block und Save (+20 % auf +12).', DefTech: 'DEF Technique: Annahme, Block und Save werden stärker (+15 % auf +12).',
  Power: 'Power Attack %: +35 % auf den Grundwert Power Attack (auf +12).', Quick: 'Quick Attack %: +35 % auf den Grundwert Quick Attack (auf +12).',
  Set: 'Set %: +35 % auf den Grundwert Set (auf +12).', Serve: 'Serve %: +35 % auf den Grundwert Serve (auf +12).', Block: 'Block %: +35 % auf den Grundwert Block (auf +12).',
  Receive: 'Receive %: +35 % auf den Grundwert Receive (auf +12).', Save: 'Save %: +35 % auf den Grundwert Save (auf +12).'
};
// one tested option: name and distance to the best ("±0 %" when practically the same)
const pgDelta = d => Math.abs(d) < 0.05 ? '±0 %' : `−${pgN(Math.abs(d))} %`;
// noBest: all options count as equal, so none is marked as the chosen one
const pgCmp = (list, label, noBest) => list && list.length > 1 ? `<p class="pgcmp"><span class="pgk">Im Test:</span> ${list.map(([o, d], i) => `<span class="pgv${i === 0 && !noBest ? ' on' : ''}">${i === 0 ? esc(label(o)) : `${esc(label(o))} (${pgDelta(d)})`}</span>`).join('')}</p>` : '';
// what the two numbers of the 4-set activity are (for min / max per match); '% ' marks a share in percent
const PG_SET4MM = {'Status EnH.': ['Strength-Stapel', '% unter 70 Stamina'], 'Power Vibe': ['% kritische Power-Spikes'], 'Power Rise': ['Power-Spikes', '5 Stamina zurück'],
  'Morale Surge': ['% im Awakening'], 'Rapid Quick Attack': ['Stapel'], 'Sharp Sense': ['% kritische Quick-Spikes'], 'Awareness EnH.': ['Stapel'], 'Precise Block': ['% gegen Power-Spikes'],
  'Block Movement': ['% mit Block-Spieler vorne'], 'Forceful Guard': ['Kritische Annahmen und Blocks'], 'Assist Receive': ['PERFECT-Annahmen'], 'Supreme Receive': ['% gegen Quick-Spikes'],
  'Precise Serve': ['Aufschläge'], 'Precise Set': ['Zuspiele'], 'Setter Dump': ['Setter Dumps']};
// 04.12.2026: "Warum?" from the maths and the skills (HFH.POT_WHY, tools/potguide/whymath.js): his own values in a neutral team,
// the game's formulas, what changes without R2 / R4 and hand notes; under each part the team test as before. German or English
// text from the data (data-noi18n), the old statistics view only when a character has no entry.
const PG_BONUSN = b => ({Power: 'Power Attack +15 %', Quick: 'Quick Attack +15 %', Set: 'Set +15 %', Block: 'Block +15 %', Receive: 'Receive +15 %', Awareness: 'Awareness +7,5 %', Reflex: 'Reflex +7,5 %'})[b] || b;
function pgWhyHtml(c, g) {
  const P = HFH.POT_WHY, W = P && P.chars[c.id]; if (!W) return pgWhyStatHtml(c, g);
  // 04.12.2026: all five languages in the page (de, en, es, fr, pt), CSS shows the one of html[lang] (a language switch does not
  // redraw the cards); before, es/fr/pt showed the English text
  const LG = ['de', 'en', 'es', 'fr', 'pt'];
  const five = (t, tag, cls) => LG.map((l, j) => `<${tag} class="${cls ? cls + ' ' : ''}pgl-${l}" data-noi18n>${t[j] != null ? t[j] : t[1]}</${tag}>`).join('');
  const fmtP = t => esc(t).replace(/^(II|IV|VI):/, '<b>$1</b>');
  const para = (k, cls) => W.filter(p => p[0] === k).map(p => five(p.slice(1).map(fmtP), 'p', cls)).join('');
  const mainLab = x => PG_STAT[x] + (pgBasic(x) ? ' %' : '');
  const intro = LG.map((l, j) => `<div class="pgl-${l}" data-noi18n>${(P.intro[j] || P.intro[1] || '').split('\n').map(t => `<p>${esc(t)}</p>`).join('')}</div>`).join('');
  return `<details class="pgwhy"><summary>Warum?</summary><div class="pgw">
    ${para('note', 'pgnote')}${para('act')}${para('crit')}
    ${para('II')}${pgCmp(g.fII, mainLab)}${para('IV')}${pgCmp(g.fIV, mainLab)}${para('VI')}${pgCmp(g.fVI, mainLab)}
    ${para('s4')}${pgCmp(g.f4, x => x)}${para('two')}${pgCmp(g.f2, PG_BONUSN)}${para('I')}${para('subs')}
    ${para('R', 'pgr')}
    <details class="pgintro"><summary>${five(['So ist gerechnet', 'How it is calculated', 'Así se calcula', 'Comment c’est calculé', 'Como é calculado'], 'span')}</summary>${intro}</details>
  </div></details>`;
}
// 04.12.2026 (the user: show the builds per resonance level directly): the build without R4 (card at R2/R3) and without R2 and R4
// (below R2) from potguide_res.js (HFH.POT_RES, eval.js with RES_OFF). Changed slots are marked with how far they are ahead of the
// guide's choice without these skills. All five languages in the page like the "Why?" (a language switch does not redraw the cards).
const PGR_L = ['de', 'en', 'es', 'fr', 'pt'];
const PGR_T = {
  dt: ['Resonanz', 'Resonance', 'Resonancia', 'Résonance', 'Ressonância'],
  r4: ['ab R4', 'from R4', 'desde R4', 'à partir de R4', 'a partir de R4'],
  r2: ['R2–R3 (ohne R4)', 'R2–R3 (without R4)', 'R2–R3 (sin R4)', 'R2–R3 (sans R4)', 'R2–R3 (sem R4)'],
  r0: ['unter R2 (ohne R2 und R4)', 'below R2 (without R2 and R4)', 'por debajo de R2 (sin R2 ni R4)', 'sous R2 (sans R2 ni R4)', 'abaixo de R2 (sem R2 e R4)'],
  same4: ['Build wie oben', 'build as above', 'build como arriba', 'build comme ci-dessus', 'build como acima'],
  same2: ['wie R2–R3', 'as R2–R3', 'como R2–R3', 'comme R2–R3', 'como R2–R3'],
  subs: ['Nebenwerte', 'Substats', 'Estadísticas secundarias', 'Stats secondaires', 'Atributos secundários'],
  flat: ['flach', 'flat', 'fijo', 'fixe', 'fixo'],
  mine: ['deine Karte', 'your card', 'tu carta', 'ta carte', 'sua carta'],
  none: ['Auch mit niedrigerer Resonanz bleibt der Build gleich (kein Platz bringt 0,3 % mehr).', 'With a lower resonance the build stays the same too (no slot gains 0.3 % or more).', 'Con menos resonancia la build tampoco cambia (ninguna ranura gana un 0,3 % o más).', 'Avec une résonance plus basse, le build reste le même (aucun emplacement ne gagne 0,3 % ou plus).', 'Com ressonância menor o build também continua igual (nenhum slot ganha 0,3 % ou mais).'],
  hint: ['Markiert: anders als ab R4, in Klammern wie viel besser ohne diese Resonanz-Skills (Team-Test, Skills sonst auf Maximum).', 'Marked: different from R4, in brackets how much better without these resonance skills (team test, skills otherwise maxed).', 'Marcado: distinto de R4; entre paréntesis, cuánto mejor sin estas habilidades de resonancia (prueba de equipo, el resto de habilidades al máximo).', 'Marqué : différent de R4 ; entre parenthèses, de combien c’est meilleur sans ces compétences de résonance (test d’équipe, autres compétences au maximum).', 'Marcado: diferente de R4; entre parênteses, quanto é melhor sem essas habilidades de ressonância (teste de time, demais habilidades no máximo).']
};
const pgrPct = (v, j) => '+' + (j === 1 ? v.toFixed(1) : v.toFixed(1).replace('.', ',')) + ' %';
const pgrSub = (k, j) => { const m = String(k).match(/^(\w+?)(Pct|Flat)$/); return esc(m ? PG_STAT[m[1]] + (m[2] === 'Pct' ? ' %' : ' ' + PGR_T.flat[j]) : PG_STAT[k] || k); };
function pgrBuild(b, j) {
  const grp = HFH.POT_GUIDE.groups, two = (grp[b.two] || []).filter(x => x !== b.s4), d = b.d || {};
  const mk = (k, t) => d[k] != null ? `<mark>${t}</mark> <small>(${pgrPct(d[k], j)})</small>` : t;
  const sets = `<b>4×</b> ${mk('s4', esc(b.s4))} <b>+ 2×</b> ${mk('two', esc(two.join(' / ')))}`;
  const main = ['I', 'II', 'IV', 'VI'].map(k => `<span class="pgs"><i>${k}</i>${mk(k, pgMain(b[k]))}</span>`).join(' ');
  const subs = (b.subs || []).filter(([, v]) => v > 0.005).map(([k]) => pgrSub(k, j)).join(' › ');
  return `${sets} · ${main}${subs ? ` · ${PGR_T.subs[j]}: ${subs}` : ''}`;
}
function pgResHtml(c, g) {
  const P = HFH.POT_RES; if (!P || !(c.skills.R2 || c.skills.R4)) return '';
  const b2 = c.skills.R4 ? P.st.r2[c.id] : null, b0 = c.skills.R2 ? P.st.r0[c.id] : null;
  const my = S.roster[c.id] && S.roster[c.id].R != null ? +S.roster[c.id].R : null, lv = my == null ? null : my >= 4 ? 'r4' : my >= 2 ? 'r2' : 'r0';
  const rows = j => {
    if (!b2 && !b0) return `<span class="muted">${PGR_T.none[j]}</span>`;
    const line = (k, txt) => `<li${lv === k ? ' class="on"' : ''}><b>${PGR_T[k][j]}</b>${lv === k ? ` <small>← ${PGR_T.mine[j]} (R${my})</small>` : ''}: ${txt}</li>`;
    const out = [line('r4', PGR_T.same4[j])];
    if (c.skills.R4) out.push(line('r2', b2 ? pgrBuild(b2, j) : PGR_T.same4[j]));
    if (c.skills.R2) out.push(line('r0', b0 ? pgrBuild(b0, j) : PGR_T.same4[j]));
    return `<ul class="pgres">${out.join('')}</ul><small class="muted">${PGR_T.hint[j]}</small>`;
  };
  return `<dt>${PGR_L.map((l, j) => `<span class="pgl-${l}" data-noi18n>${PGR_T.dt[j]}</span>`).join('')}</dt><dd>${PGR_L.map((l, j) => `<div class="pgl-${l}" data-noi18n>${rows(j)}</div>`).join('')}</dd>`;
}
function pgWhyStatHtml(c, g) {
  const w = g.w; if (!w) return '';
  const acts = Object.entries(w.a || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${pgN(v)} ${PG_ACT[k]}`).join(', ');
  const off = ['spike', 'serve', 'set', 'dump'].some(k => (w.a || {})[k]), def = ['receive', 'block', 'save'].some(k => (w.a || {})[k]);
  const roleKey = g.r === 'receive' && c.pos === 'Li' ? 'li' : g.r;
  const nums = [acts ? `<span>Je Match: ${acts}</span>` : '', `<span>${pgN(w.sh)} % des Team-Scores</span>`, off ? `<span>Krit-Quote im Angriff ${w.cO} %</span>` : '', def ? `<span>Krit-Quote in der Abwehr ${w.cD} %</span>` : ''].filter(Boolean).join(' · ');
  // smallest and largest value of one match behind the small arrow (test, 02.11.2026)
  const wm = w.m, mk = 'pg' + c.id, nI = v => Number.isInteger(v) ? String(v) : pgN(v), mmA = x => x ? {min: x[0], max: x[1]} : null;
  const sl = PG_SET4MM[g.s4] || [], pf = (lab, x) => lab && lab[0] === '%' ? [lab.slice(2), mmA(x), v => pgN(v) + ' %'] : [lab || '', mmA(x), nI];
  const mmParts = wm ? [...Object.entries(wm.acts || {}).filter(([k]) => (w.a || {})[k]).sort((a, b) => (w.a[b[0]] || 0) - (w.a[a[0]] || 0)).map(([k, x]) => [PG_ACT[k], mmA(x), nI]),
    ['% des Team-Scores', mmA(wm.share), v => pgN(v) + ' %']] : [];
  const bonusName = b => ({Power: 'Power Attack +15 %', Quick: 'Quick Attack +15 %', Set: 'Set +15 %', Block: 'Block +15 %', Receive: 'Receive +15 %', Awareness: 'Awareness +7,5 %', Reflex: 'Reflex +7,5 %'})[b] || b;
  const slot = (n, k, list) => { const all = (list || []).length > 2 && pgTies(k, list).length === list.length;
    // all options equal: no text about the stat that happens to be listed first (a libero neither serves nor spikes, 21.11.2026)
    // z (tie test, potguide/tie.js): with the same seed no main stat of this slot changes a single match
    if ((g.z || []).includes(n)) return `<p><b>${n}</b> <span>Kein Hauptwert ändert hier etwas: In keinem der ${HFH.POT_GUIDE.tieN} Test-Matches ändert sich der Score.</span> <span>${n === 'II' ? 'Die Werte auf diesem Platz zählen nur bei Aufschlag, Zuspiel und Spike, und die macht er im Test nicht.' : 'Die Werte auf diesem Platz zählen nur bei Annahme, Block und Save, und die macht er im Test nicht.'}</span></p>`;
    return `<p><b>${n}</b> ${all ? '<span>Alle Möglichkeiten liegen unter 0,3 % auseinander.</span>' : `<span>${esc(PG_STATWHY[k] || PG_STAT[k] || k)}</span>`}</p>${pgCmp(list, x => PG_STAT[x] + (pgBasic(x) ? ' %' : ''), all)}`; };
  const subs = g.subs.map(([k, v]) => `<span class="pgv">${pgSubTxt(k)} ${v >= 0.01 ? `+${pgN(v, 2)} %` : '≈ 0 %'}</span>`).join('');
  const sw = PG_SET4W[g.s4] && w.s ? PG_SET4W[g.s4](w.s) : '';
  return `<details class="pgwhy"><summary>Warum?</summary><div class="pgw">
    <p><b>Rolle</b> <span>${PG_WHYROLE[roleKey] || ''}</span></p><p class="pgnum">${nums}${wm ? mmBtn(mk) : ''}</p>${wm ? mmLine(mk, mmParts) : ''}
    <p><b>4er-Set</b> <span>${esc(g.s4)}</span> · <span>${esc(PG_SET4[g.s4] || '')}</span>${sw ? ` <span>${sw}</span>` : ''}${sw && wm && wm.a ? mmBtn(mk + 's') : ''}</p>${sw && wm && wm.a ? mmLine(mk + 's', [pf(sl[0], wm.a), pf(sl[1], wm.b)]) : ''}${pgCmp(g.f4, x => x)}
    <p><b>2er-Set</b> <span>${esc(PG_TWOWHY[g.two] || '')}</span></p>${pgCmp(g.f2, bonusName)}
    ${slot('II', g.II, g.fII)}${slot('IV', g.IV, g.fIV)}${slot('VI', g.VI, g.fVI)}
    <p><b>Nebenwerte</b> <span>Gewinn je Wurf im Test:</span></p><p class="pgcmp">${subs}</p>
  </div></details>`;
}
// substat name as plain text (for the comparison lists)
const pgSubTxt = k => { const m = String(k).match(/^(\w+?)(Pct|Flat)$/); return esc(m ? PG_STAT[m[1]] + (m[2] === 'Pct' ? ' %' : ' flach') : PG_STAT[k] || k); };
// how the saved 4-set compares with the guide (the simulator tested every 4-set of the role)
const pgMine = (mine, g) => {
  if (!mine.set4) return '';
  if (mine.set4 === g.s4) return '<small class="ok">4er-Set wie im Guide</small>';
  const d = (g.f4 || []).find(([o]) => o === mine.set4);
  return d ? (d[1] > -PG_TIE ? '<small class="ok">4er-Set fast gleich gut</small>' : `<small class="warn">4er-Set im Test ${pgPct(d[1])} % schwächer</small>`) : '';
};
function pgCardHtml(c, g) {
  const grp = HFH.POT_GUIDE.groups, two = (grp[g.two] || []).filter(s => s !== g.s4);
  const st4 = HFH.setStat(g.s4), st2 = HFH.setStat(two[0] || g.s4);
  // slot I: any piece if both sets give the same main stat there, otherwise a piece of the set that gives g.I;
  // highlighted when the other set's main stat would cost score (fI: both options tested)
  const altI = (g.fI || []).find(([o]) => o !== g.I), mustI = st4 !== st2 && altI && altI[1] <= -PG_TIE;
  const fromI = st4 === g.I ? `dem 4er-Set (${esc(g.s4)})` : `dem 2er-Set (${esc(two.join(' / '))})`, otherI = st4 === g.I ? esc(two.join(' / ')) : esc(g.s4), otherSt = esc(PG_STAT[st4 === g.I ? st2 : st4]);
  const slotI = st4 === st2 ? `${esc(PG_STAT[g.I])} +300 – egal, aus welchem der Sets`
    : mustI ? `${esc(PG_STAT[g.I])} +300 – nur ein Teil aus ${fromI}. Ein Teil aus ${otherI} gäbe hier ${otherSt}.`
      : `${esc(PG_STAT[g.I])} +300 aus ${fromI}. Ein Teil aus ${otherI} gäbe hier ${otherSt}, das macht aber kaum einen Unterschied.`;
  // main stats: all options practically equal -> "egal"; several close -> "A / B (fast gleich)"
  const main = (slot, k, alt) => { const t = pgTies(k, alt), all = (alt || []).length > 2 && t.length === alt.length;
    return `<span class="pgs"><i>${slot}</i>${all ? 'egal' : t.map(pgMain).join(' / ') + (t.length > 1 ? ' <small>fast gleich</small>' : '')}</span>`; };
  const subs = g.subs.filter(([, v]) => v > 0.005).map(([k]) => `<span>${pgSub(k)}</span>`).join('<span class="pgsep" aria-hidden="true">›</span>');
  const next = (g.f4 || []).find(([o]) => o !== g.s4);
  const why = next ? (next[1] > -PG_TIE ? `${esc(g.s4)} und ${esc(next[0])} liegen fast gleich auf.` : `${esc(g.s4)} liegt ${pgPct(next[1])} % vor ${esc(next[0])}.`) : '';
  const off = ['power', 'quick', 'set', 'dump', 'serve'].includes(g.r), aw = g.subs.find(([k]) => k === 'Awareness');
  const awNote = off && aw && aw[1] <= 0.005 ? '<span>Awareness bringt hier kaum etwas: In diesem Team trifft er schon fast immer kritisch.</span>' : '';
  const mine = S.roster[c.id] && S.roster[c.id].pot && (S.roster[c.id].pot.set4 || S.roster[c.id].pot.set2) ? S.roster[c.id].pot : null;
  return `<article class="pgc r-${c.rarity.toLowerCase()}">
    <header><span class="rh">${HFH.ART.head(c)}</span><span class="pgn"><b>${esc(c.name)}</b><small><span>${c.rarity}</span> · <span>${c.pos}</span> · <span>${PG_ROLE[g.r]}</span></small></span>${S.roster[c.id] ? `<i class="svl" title="Gespeichert: Lv ${S.roster[c.id].lv} · R${S.roster[c.id].R}" aria-label="im Kader gespeichert">✓</i>` : ''}${favBtn(c, 'inl')}</header>
    <dl class="pgb">
      <dt>Sets</dt><dd><b>4×</b> ${esc(g.s4)} <b>+ 2×</b> ${esc(two.join(' / '))} <small>(gleicher 2er-Bonus: ${esc(PG_BONUS[g.two] || g.two)})</small></dd>
      <dt>Platz I</dt><dd class="${mustI ? 'must' : ''}">${slotI}</dd>
      <dt>Hauptwerte</dt><dd class="pgm">${main('II', g.II, g.fII)}${main('IV', g.IV, g.fIV)}${main('VI', g.VI, g.fVI)}</dd>
      <dt>Nebenwerte</dt><dd class="pgsub">${subs || '<span>kaum Einfluss auf den Score</span>'}</dd>
      ${pgResHtml(c, g)}
      ${why || awNote ? `<dt>Simulator</dt><dd>${why ? `<span>${why}</span>` : ''}${why && awNote ? ' ' : ''}${awNote}</dd>` : ''}
      ${mine ? `<dt>Dein Stand</dt><dd>${mine.set4 ? `<b>4×</b> ${esc(mine.set4)} ` : ''}${mine.set2 ? `<b>+ 2×</b> ${esc(mine.set2)}` : ''} ${pgMine(mine, g)}</dd>` : ''}
    </dl>${pgWhyHtml(c, g)}</article>`;
}
// 04.12.2026 (the user): a tap on a character opens a window: resonance level to pick (R4 first), then short and to the point the
// sets, the main stats on II, IV and VI, slot I only when it matters, the substats to focus on and short hints (potguide_tips.js);
// below that the "Why?" with all details as before. All five languages in the window (pgl-*), like the "Why?".
let pgLv = 'r4';
const PGD_T = {
  sets: ['Sets', 'Sets', 'Sets', 'Sets', 'Sets'],
  main: ['Hauptwerte', 'Main stats', 'Estadísticas principales', 'Stats principales', 'Atributos principais'],
  I: ['Platz I', 'Slot I', 'Ranura I', 'Emplacement I', 'Slot I'],
  from4: ['Teil aus dem 4er-Set', 'piece from the 4-set', 'pieza del set de 4', 'pièce du set de 4', 'peça do set de 4'],
  from2: ['Teil aus dem 2er-Set', 'piece from the 2-set', 'pieza del set de 2', 'pièce du set de 2', 'peça do set de 2'],
  subs: ['Nebenwerte', 'Substats', 'Secundarias', 'Stats secondaires', 'Secundários'],
  subsH: ['darauf fokussieren, in dieser Reihenfolge', 'focus on these, in this order', 'céntrate en estas, en este orden', 'concentre-toi sur celles-ci, dans cet ordre', 'foque nestes, nesta ordem'],
  few: ['kaum Einfluss auf den Score', 'hardly any effect on the score', 'apenas influyen en la puntuación', 'presque aucun effet sur le score', 'quase nenhum efeito na pontuação'],
  any: ['egal', 'any', 'cualquiera', 'au choix', 'tanto faz'],
  tips: ['Tipps', 'Tips', 'Consejos', 'Conseils', 'Dicas'],
  why: ['Warum? – alle Details', 'Why? – all details', '¿Por qué? – todos los detalles', 'Pourquoi ? – tous les détails', 'Por quê? – todos os detalhes'],
  mine: ['Deine Karte', 'Your card', 'Tu carta', 'Ta carte', 'Sua carta'],
  chg: ['Markiert: anders als ab R4.', 'Marked: different from R4.', 'Marcado: distinto de R4.', 'Marqué : différent de R4.', 'Marcado: diferente de R4.'],
  aw: ['Awareness kaum nötig: Im Team trifft er schon fast immer kritisch.', 'Awareness is hardly needed: in a team he already crits almost every time.', 'Awareness apenas hace falta: en equipo ya acierta crítico casi siempre.', 'L’Awareness n’est presque pas nécessaire : en équipe, il fait déjà presque toujours un critique.', 'Awareness quase não é necessária: no time ele já acerta crítico quase sempre.']
};
const PG_NOTE = ["Spielt eine Karte in ihrem Bestteam kaum selbst den Ball (etwa weil der Libero hinten für sie steht), rechnet der Guide sie in einer festen Test-Rolle: Angreifer schlagen jeden Ball, Blocker spielen auf Position 3, Zuspieler stellen von Position 4, Aufschläger schlagen von Position 1 auf, Annahme-Spieler stehen auf Position 5 ohne Libero (200 Matches je Variante). Unterschiede unter 0,3 % sind praktisch gleich. Werte, die bei einer Karte nichts bewirken können (z. B. Awareness, wenn ihre Crits durch Skills erzwungen sind), empfiehlt der Guide bei Gleichstand nicht.", "If a card hardly plays the ball itself in its best team (for example because the libero replaces it in the back row), the guide uses a fixed test role: attackers spike every ball, blockers play position 3, setters set from position 4, servers serve from position 1, receivers stand on position 5 without a libero (200 matches per option). Differences below 0.3 % are practically equal. Values that cannot do anything for a card (e.g. Awareness when its crits are forced by skills) are not recommended when it is a tie.", "Si una carta apenas toca el balón en su mejor equipo (por ejemplo porque el líbero la sustituye atrás), la guía usa un rol de prueba fijo: los atacantes rematan cada balón, los bloqueadores juegan en la posición 3, los colocadores colocan desde la 4, los sacadores sacan desde la 1, los receptores están en la 5 sin líbero (200 partidos por opción). Diferencias por debajo del 0,3 % son prácticamente iguales. Valores que no pueden hacer nada por una carta (p. ej. Awareness si sus críticos están forzados por habilidades) no se recomiendan en caso de empate.", "Si une carte touche à peine le ballon dans sa meilleure équipe (par exemple parce que le libéro la remplace à l’arrière), le guide utilise un rôle de test fixe : les attaquants smashent chaque ballon, les contreurs jouent en position 3, les passeurs passent depuis la 4, les serveurs servent depuis la 1, les réceptionneurs sont en 5 sans libéro (200 matchs par option). Les écarts sous 0,3 % sont pratiquement égaux. Les valeurs qui ne peuvent rien apporter à une carte (p. ex. l’Awareness si ses critiques sont forcés par des compétences) ne sont pas recommandées en cas d’égalité.", "Se uma carta quase não toca na bola no seu melhor time (por exemplo porque o líbero a substitui atrás), o guia usa uma função de teste fixa: atacantes cortam toda bola, bloqueadores jogam na posição 3, levantadores levantam da 4, sacadores sacam da 1, receptores ficam na 5 sem líbero (200 partidas por opção). Diferenças abaixo de 0,3 % são praticamente iguais. Valores que não podem fazer nada por uma carta (ex.: Awareness quando os críticos são forçados por habilidades) não são recomendados em caso de empate."];
const PG_EGAL = ["„egal“ heißt: Alle möglichen Hauptwerte auf diesem Platz liegen weniger als 0,3 % auseinander. Bei Annahme-Spielern und Blockern ist das oft so, weil ihre eigenen Aktionen neben den Spikes ihres Teams wenig zählen. Bei ihnen kommt es vor allem auf Set-Effekte an, die den Angreifer stärker machen, etwa Assist Receive.", "“any” means: all possible main stats on this slot are less than 0.3 % apart. That is common for receivers and blockers, because their own actions count little next to their team’s spikes. For them the set effects that make the attacker stronger matter most, such as Assist Receive.", "“da igual” significa: todos los valores principales posibles en esta ranura están a menos de un 0,3 % de diferencia. Pasa a menudo con receptores y bloqueadores, porque sus propias acciones cuentan poco junto a los remates de su equipo. Para ellos importan sobre todo los efectos de set que hacen más fuerte al atacante, como Assist Receive.", "« peu importe » signifie : toutes les valeurs principales possibles sur cet emplacement sont à moins de 0,3 % d’écart. C’est fréquent pour les réceptionneurs et les contreurs, car leurs propres actions comptent peu à côté des smashs de leur équipe. Pour eux, ce sont surtout les effets de set qui renforcent l’attaquant qui comptent, comme Assist Receive.", "“tanto faz” significa: todos os valores principais possíveis neste slot ficam a menos de 0,3 % de diferença. Isso é comum em receptores e bloqueadores, porque as próprias ações contam pouco ao lado das cortadas do time. Para eles importam sobretudo os efeitos de set que deixam o atacante mais forte, como Assist Receive."];
// 18.12.2026: flags of the audit (make.js x) and the best 2+2+2 (t3) in the guide window
const PG_X = {"aw": ["Awareness bringt bei ihm nichts: Seine Angriffs-Crits sind durch Skills erzwungen.", "Awareness does nothing for him: his attack crits are forced by skills.", "Awareness no le aporta nada: sus críticos de ataque están forzados por habilidades.", "L’Awareness ne lui apporte rien : ses critiques en attaque sont forcés par des compétences.", "Awareness não faz nada por ele: os críticos de ataque são forçados por habilidades."], "rf": ["Reflex bringt bei ihm nichts: Seine Abwehr-Crits sind durch Skills erzwungen.", "Reflex does nothing for him: his defence crits are forced by skills.", "Reflex no le aporta nada: sus críticos de defensa están forzados por habilidades.", "Le Reflex ne lui apporte rien : ses critiques en défense sont forcés par des compétences.", "Reflex não faz nada por ele: os críticos de defesa são forçados por habilidades."], "s4": ["Der Sondereffekt des 4er-Sets kam im Test bei ihm nie zum Zug, es wirkt nur der 2er-Bonus des Sets.", "The 4-set’s special effect never triggered for him in the test, only the set’s 2-piece bonus works.", "El efecto especial del set de 4 nunca se activó para él en la prueba; solo funciona el bonus de 2 piezas.", "L’effet spécial du set de 4 ne s’est jamais déclenché pour lui dans le test, seul le bonus 2 pièces agit.", "O efeito especial do set de 4 nunca ativou para ele no teste; só o bônus de 2 peças funciona."], "few": ["In seinem eigenen Bestteam spielt er kaum selbst den Ball, deshalb in fester Test-Rolle gerechnet.", "In his own best team he hardly plays the ball himself, so he was calculated in a fixed test role.", "En su propio mejor equipo apenas toca el balón, por eso se calculó en un rol de prueba fijo.", "Dans sa propre meilleure équipe, il touche à peine le ballon : calculé dans un rôle de test fixe.", "No seu próprio melhor time ele quase não toca na bola, por isso foi calculado numa função de teste fixa."], "t3": ["2+2+2 (drei 2er-Sets: {0}): {1} gegenüber 4+2.", "2+2+2 (three 2-sets: {0}): {1} vs. 4+2.", "2+2+2 (tres sets de 2: {0}): {1} frente a 4+2.", "2+2+2 (trois sets de 2 : {0}) : {1} par rapport à 4+2.", "2+2+2 (três sets de 2: {0}): {1} contra 4+2."]};
const PG_LVLAB = {r4: 'R4+', r2: 'R2–R3', r0: 'R0–R1'};
const pgLevels = c => { const L = ['r4']; if (c.skills.R4) L.push('r2'); if (c.skills.R2) L.push('r0'); return L; };
const pgBuildAt = (c, g, lv) => (lv !== 'r4' && HFH.POT_RES && HFH.POT_RES.st[lv] && HFH.POT_RES.st[lv][c.id]) || g;
// 18.12.2026 (Emder): resonance levels with the same build are one button ("R0–R3"); all the same = no buttons, only
// "Same at every resonance". Same = same sets, main stats and order of the substats that count.
const PG_N = {r0: 0, r2: 2, r4: 4};
const PG_SAME = ['Gleich bei jeder Resonanz: nichts umbauen.', 'Same at every resonance: nothing to rebuild.', 'Igual en cada resonancia: no hay que cambiar nada.', 'Identique à chaque résonance : rien à changer.', 'Igual em cada ressonância: nada a trocar.'];
const pgSig = (g, b) => [b.s4, b.two, b.I, b.II, b.IV, b.VI, (b.subs || g.subs || []).filter(([, v]) => v > 0.005).slice(0, 4).map(([k]) => k).join(',')].join('|');
function pgGroups(c, g) {
  const out = [];
  for (const k of pgLevels(c).slice().reverse()) { const s = pgSig(g, pgBuildAt(c, g, k)), last = out[out.length - 1]; if (last && last.s === s) last.lv.push(k); else out.push({s, lv: [k]}); }
  return out.map((x, i) => { const lo = i ? PG_N[x.lv[0]] : 0, nx = out[i + 1], hi = nx ? PG_N[nx.lv[0]] - 1 : null;
    return {lv: x.lv, top: x.lv[x.lv.length - 1], label: hi == null ? 'R' + lo + '+' : lo === hi ? 'R' + lo : 'R' + lo + '–R' + hi}; }).reverse();   // R4 first
}
function pgShortHtml(c, g, lv, j) {
  const b = pgBuildAt(c, g, lv), d = b === g ? {} : b.d || {}, grp = HFH.POT_GUIDE.groups, two = (grp[b.two] || []).filter(x => x !== b.s4);
  const mk = (k, t) => d[k] != null ? '<mark>' + t + '</mark>' : t;
  const st4 = HFH.setStat(b.s4), st2 = HFH.setStat(two[0] || b.s4);
  // slot I always has the main stat of the set its piece comes from: it only matters when the two sets differ there and the other costs score
  let showI = false;
  if (st4 !== st2) { if (b.s4 === g.s4 && b.two === g.two) { const alt = (g.fI || []).find(([o]) => o !== b.I); showI = !!(alt && alt[1] <= -PG_TIE) || d.I != null; } else showI = true; }
  const mainV = k => { if (b[k] === g[k] && d[k] == null) { const alt = g['f' + k] || [], t = pgTies(g[k], alt).filter(o => o === g[k] || !((g.x || []).includes('aw') && o === 'Awareness') && !((g.x || []).includes('rf') && o === 'Reflex')); if (alt.length > 2 && t.length === alt.length) return PGD_T.any[j]; if (t.length > 1) return t.map(pgMain).join(' / '); } return mk(k, pgMain(b[k])); };
  const subs = (b.subs || g.subs || []).filter(([, v]) => v > 0.005).slice(0, 4).map(([k]) => pgrSub(k, j));
  const T = HFH.POT_TIPS && HFH.POT_TIPS[c.id] || {}, tips = [T.all, T[lv]].filter(Boolean).map(t => t[j]);
  const off = ['power', 'quick', 'set', 'dump', 'serve'].includes(g.r), aw = (g.subs || []).find(([k]) => k === 'Awareness');
  if (lv === 'r4' && off && aw && aw[1] <= 0.005 && !tips.length && !(g.x || []).includes('aw')) tips.push(PGD_T.aw[j]);
  for (const k of g.x || []) if (PG_X[k]) tips.push(PG_X[k][j]);
  if (g.t3) { const d = +g.t3[1]; tips.push(PG_X.t3[j].replace('{0}', g.t3[0].join(' / ')).replace('{1}', (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toLocaleString(['de-DE', 'en-US', 'es-ES', 'fr-FR', 'pt-BR'][j], {maximumFractionDigits: 2}) + ' %')); }
  return `<dl class="pgb pgd-b">
    <dt>${PGD_T.sets[j]}</dt><dd><b>4×</b> ${mk('s4', esc(b.s4))} <b>+ 2×</b> ${mk('two', esc(two.join(' / ')))}</dd>
    ${showI ? `<dt>${PGD_T.I[j]}</dt><dd>${mk('I', pgMain(b.I))} <small>(${st4 === b.I ? PGD_T.from4[j] : PGD_T.from2[j]})</small></dd>` : ''}
    <dt>${PGD_T.main[j]}</dt><dd class="pgm">${['II', 'IV', 'VI'].map(k => `<span class="pgs"><i>${k}</i>${mainV(k)}</span>`).join('')}</dd>
    <dt>${PGD_T.subs[j]}</dt><dd>${subs.length ? `<span class="pgsub">${subs.map(x => `<span>${x}</span>`).join('<span class="pgsep" aria-hidden="true">›</span>')}</span><small>${PGD_T.subsH[j]}</small>` : `<small>${PGD_T.few[j]}</small>`}</dd>
    ${tips.length ? `<dt>${PGD_T.tips[j]}</dt><dd><ul class="pgd-tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></dd>` : ''}
  </dl>${Object.keys(d).length ? `<p class="muted small">${PGD_T.chg[j]}</p>` : ''}`;
}
function pgDlgHtml(c, g) {
  const L = pgLevels(c), G = pgGroups(c, g); if (!L.includes(pgLv)) pgLv = 'r4';
  const my = S.roster[c.id] && S.roster[c.id].R != null ? +S.roster[c.id].R : null, myLv = my == null ? null : my >= 4 ? 'r4' : my >= 2 ? 'r2' : 'r0';
  const five = f => PGR_L.map((l, j) => `<div class="pgl-${l}" data-noi18n>${f(j)}</div>`).join('');
  const chips = G.length > 1 ? `<div class="chips pgd-lv" role="group" aria-label="Resonanz">${G.map(x => { const on = x.lv.includes(pgLv); return `<button type="button" class="chip ${on ? 'on' : ''}" data-pglv="${on ? pgLv : x.top}" aria-pressed="${on}" data-noi18n>${x.label}${x.lv.includes(myLv) ? ' ●' : ''}</button>`; }).join('')}</div>${my != null ? five(j => `<p class="muted small">● ${PGD_T.mine[j]}: R${my}</p>`) : ''}`
    : five(j => `<p class="small pg-same">= ${PG_SAME[j]}</p>`);
  const card = pgCardHtml(c, g).replace('<details class="pgwhy">', '<details class="pgwhy" open>');
  return `<div class="iv-dh"><span class="rh">${HFH.ART.head(c)}</span><h3 id="pgDlgT" data-noi18n>${esc(c.name)}</h3><button type="button" class="iv-x" data-pgx aria-label="${esc(at('ivClose'))}">${AI_X}</button></div>
  <div class="iv-db">${chips}${five(j => pgShortHtml(c, g, pgLv, j))}
    <details class="pgd-why"><summary>${PGR_L.map((l, j) => `<span class="pgl-${l}" data-noi18n>${PGD_T.why[j]}</span>`).join('')}</summary>${card}</details></div>`;
}
function pgShowDlg(root, id, redraw) {
  let dlg = root.querySelector('#pgDlg');
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.className = 'iv-dlg pg-dlg'; dlg.id = 'pgDlg'; dlg.setAttribute('aria-labelledby', 'pgDlgT'); root.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { pgOpen = null; dlg.remove(); redraw(); const b = root.querySelector('.pcard[data-id="' + id + '"]'); if (b) b.focus({preventScroll: true}); });
  }
  const c = ch(id), g = HFH.POT_GUIDE.chars[id];
  const fill = () => {
    const w = dlg.querySelector('.pgd-why'), wasOpen = !!(w && w.open);
    dlg.innerHTML = pgDlgHtml(c, g); if (wasOpen) dlg.querySelector('.pgd-why').open = true;
    dlg.querySelector('[data-pgx]').addEventListener('click', () => dlg.close());
    dlg.querySelectorAll('[data-pglv]').forEach(b => b.addEventListener('click', () => { pgLv = b.dataset.pglv; fill(); const n = dlg.querySelector(`[data-pglv="${pgLv}"]`); if (n) n.focus(); }));
    bindFav(dlg, () => { fill(); redraw(); });
  };
  fill(); if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  // cc-schlank: the "Why?" data (HFH.POT_WHY) loads on demand; the window fills again once it is there
  if (!HFH.POT_WHY && HFH.lazy) HFH.lazy('POT_WHY').then(() => { if (dlg.isConnected && pgOpen === id) fill(); }, () => {});
}
function potGuideHtml() {
  const grp = HFH.POT_GUIDE ? HFH.POT_GUIDE.groups : {};
  const byStat = {}; for (const s of HFH.POT_SETS) (byStat[HFH.setStat(s)] = byStat[HFH.setStat(s)] || []).push(s);
  const chipG = (g, v, label, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-pg="${g}" data-pv="${v}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<div class="picker pguide"><h2>Potential-Guide</h2>
    ${PGR_L.map((l, j) => `<p class="pg-mode pgl-${l}" data-noi18n>${['<b>Club Contest.</b> In Peak ist oft ein anderer Aufbau besser: oben auf „Peak“ umschalten.', '<b>Club Contest.</b> In Peak another build is often better: switch to “Peak” at the top.', '<b>Club Contest.</b> En Peak suele ser mejor otra configuración: cambia a “Peak” arriba.', '<b>Club Contest.</b> En Peak, une autre configuration est souvent meilleure : passe sur « Peak » en haut.', '<b>Club Contest.</b> No Peak outra configuração costuma ser melhor: mude para “Peak” no topo.'][j]} <a href="/#peak/potentials" target="_top">Peak →</a></p>`).join('')}
    <div class="pg-s1"><p>Für jeden Charakter der beste Potential-Aufbau laut Simulator: 4er- und 2er-Set, das Teil für Platz I, die Hauptwerte auf II, IV und VI und die Reihenfolge der Nebenwerte.</p>
      <p><b>Platz I hat immer den Hauptwert des Sets, aus dem das Teil kommt:</b></p>
      <dl>${['Power', 'Quick', 'Set', 'Block', 'Receive'].map(k => `<dt>${esc(PG_STAT[k])}</dt><dd>${esc((byStat[k] || []).join(', '))}</dd>`).join('')}</dl>
      <p class="hint">Den Hauptwert wählst du nur auf II, IV und VI, die übrigen Plätze sind fest.</p></div>
    <div class="pk-top">${tqWrap(`<input class="pk-q" id="pgQ" type="search" placeholder="Suche: Korai, Jazz, Receive …" value="${esc(pgQ)}" aria-label="Charakter suchen" autocomplete="off">`)}</div>
    <div class="tchips" hidden></div>
    <div class="chips">${chipG('only', '1', 'Nur gespeicherte', pgOnly)}${[['all', 'Alle'], ['WS', 'Wing Spiker'], ['MB', 'Middle Blocker'], ['S', 'Setter'], ['OP', 'Opposite Hitter'], ['Li', 'Libero']].map(([k, l]) => chipG('pos', k, l, pgPos === k)).join('')}</div>
    <div class="chips">${chipG('role', 'all', 'Alle Rollen', pgRole === 'all')}${Object.entries(PG_ROLE).map(([k, l]) => chipG('role', k, l, pgRole === k)).join('')}</div>
    <p class="pk-count muted small" id="pgCount"></p>
    <div class="pgrid pg-grid" id="pgList"></div>
    <p class="hint pg-note"><span data-noi18n>${esc(at('pgCalc', (HFH.POT_GUIDE && HFH.POT_GUIDE.date) || '02.11.2026', (HFH.POT_GUIDE && HFH.POT_GUIDE.ver) || '4.41'))}</span> ${PG_NOTE.map((t, j) => `<span class="pgl-${PGR_L[j]}" data-noi18n>${esc(t)}</span>`).join('')}</p>
    <p class="hint pg-note">${PG_EGAL.map((t, j) => `<span class="pgl-${PGR_L[j]}" data-noi18n>${esc(t)}</span>`).join('')}</p>
    ${HFH.POT_GUIDE ? '' : '<p class="hint warn">Keine Guide-Daten geladen.</p>'}</div>`;
}
// the characters the guide's chips leave, before the search
const pgBase = () => { const G = HFH.POT_GUIDE ? HFH.POT_GUIDE.chars : {}; return vChars().filter(c => G[c.id] && (!pgOnly || S.roster[c.id]) && (pgPos === 'all' || c.pos === pgPos) && (pgRole === 'all' || G[c.id].r === pgRole)); };
function bindPotGuide(root) {
  if (!HFH.POT_WHY && HFH.lazy) HFH.lazy('POT_WHY').catch(() => {}); // cc-schlank: fetch the "Why?" data as soon as the guide is opened
  const list = root.querySelector('#pgList'), count = root.querySelector('#pgCount');
  const draw = () => {
    const G = HFH.POT_GUIDE ? HFH.POT_GUIDE.chars : {};
    const items = pgBase().filter(c => matchQ(c, pgQ.trim(), pgTags))
      // the same order as the player selection and the hfh-builder: SP, UR, SSR, SR, R, N, each in the builder's order
      .sort((a, b) => favCmp(a, b) || ((BORDER[a.id] ?? 9999) - (BORDER[b.id] ?? 9999)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || a.name.localeCompare(b.name));
    count.textContent = items.length === 1 ? '1 Charakter' : items.length + ' Charaktere';
    // only the pictures (05.11.2026); since 04.12.2026 a tap opens the character's build in a window (pgShowDlg)
    if (pgOpen && !items.some(c => c.id === pgOpen)) pgOpen = null;
    list.innerHTML = items.map(c => pcardHtml(c, false, false).replace('<button type="button" class="pcard', `<button type="button" aria-haspopup="dialog" class="pcard${pgOpen === c.id ? ' pg-on' : ''}`)).join('') || '<p class="muted" style="padding:10px">Keine Treffer.</p>';
    list.querySelectorAll('.pcard').forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.id; pgOpen = id; pgLv = 'r4'; draw(); pgShowDlg(root, id, draw);
    }));
  };
  // the open build stays under its row when the width changes
  if (window.ResizeObserver) { let w = list.clientWidth; new ResizeObserver(() => { if (pgOpen && Math.abs(list.clientWidth - w) > 20) { w = list.clientWidth; draw(); } }).observe(list); }
  bindTagSearch(root.querySelector('#pgQ'), root.querySelector('.tchips'), pgSt, pgBase, draw);
  root.querySelectorAll('[data-pg]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.pg, v = b.dataset.pv;
    if (g === 'only') pgOnly = !pgOnly; else if (g === 'pos') pgPos = v; else pgRole = v;
    root.querySelectorAll('[data-pg]').forEach(x => { const on = x.dataset.pg === 'only' ? pgOnly : x.dataset.pg === 'pos' ? pgPos === x.dataset.pv : pgRole === x.dataset.pv; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  draw();
}
//~X_UI.54
const rcByPrio = () => RC.mode === 'team' && RC.order === 'prio';
// by the match (no own order yet, or "Nach Spielzeit und Score ordnen")
const rcAuto = () => !(Array.isArray(RC.prio) && RC.prio.length);
// the selected players in priority order: those in RC.prio (or by the match) first, in its order, then the rest of the selection in its order
const rcPrio = () => { const sel = rcSel(), p = (rcAuto() ? (RC.facts ? RC.facts.l.map(f => f.id) : []) : RC.prio.map(Number)).filter(id => sel.includes(id)); return [...new Set(p), ...sel.filter(id => !p.includes(id))]; };
const rcNT = () => +RC.nT === 2 ? 2 : 3, RC_COURT = 6;
const rcGoal = () => RC.mode === 'teams' || RC.goal === 'rating' ? 'rating' : 'score';
const rcKeep = () => new Set((Array.isArray(RC.keep) ? RC.keep : []).map(Number).filter(id => ch(id)));
// everything a result depends on: when it changes, "Berechnen" again
// (23.12.2026: also the open team, and for the played result its lineup and the match settings)
const rcKey = () => [RC.mode === 'teams' ? S.accounts.cur + S.prof : tabId(), RC.mode === 'team' && rcGoal() === 'score' && !rcByPrio() ? rcLineup() + aiHash(JSON.stringify(S.cc)) : '', RC.mode, rcGoal(), rcGoal() === 'rating' ? RC.sets : '', RC.others, RC.mode === 'teams' ? rcNT() : '', rcSel().join(), [...rcKeep()].join(), rcByPrio() ? 'prio:' + rcPrio().join() : ''].join('|');
const rcPct = v => (v < 0 ? '−' : '+') + (Math.round(Math.abs(v) * 10) / 10).toLocaleString(LOC(), {minimumFractionDigits: 1, maximumFractionDigits: 1}) + (HFH.LANG === 'en' ? '%' : ' %');
const rcPieces = () => aiPiecesRC();
const rcOwners = () => [...new Set(rcPieces().filter(p => p.src === 'eq').map(p => p.char))].filter(id => ch(id));
const rcTeamIds = () => [...new Set(teamMembers(S.team).map(p => p.id))].filter(id => ch(id));
// Who plays how long and scores how much: HFH.rcPriority, 30 quick matches with the open team, kept with the lineup it was run for. Six
// parts of five matches (the seeds of one run of 30), so the page still answers in between. st: what he does in the match, in short.
// The potentials are left out on purpose: they shift the shares a little, and every "Anziehen" would shuffle the order again.
const rcLineup = () => { const T = S.team, pl = p => p ? [p.id, p.lv, p.stars, p.skill, p.memory] : 0;
  return aiHash(JSON.stringify([Object.values(T.slots).map(pl), pl(T.libero), T.liberoFor, T.bench.map(pl), T.subs, T.serveSub, T.autoSwitch])); };
const rcFacts = () => RC.facts && RC.facts.k === rcLineup() ? RC.facts.l : null;
let rcPlayBad = null; // the lineup the run did not work for (no full team), so it is not tried again and again
function rcPlay(done) {
  const k = rcLineup(), T = JSON.parse(JSON.stringify(simTeam())), N = 6, V = ['court', 'end', 'share', 'touch'], by = new Map();
  const st = a => {
    const ev = T.subs.filter(s => s.out === a.id || s.in === a.id).sort((x, y) => x.afterRally - y.afterRally).map(s => `${s.out === a.id ? 'geht' : 'kommt'} nach Rallye ${s.afterRally}`);
    return a.libero ? ['vom Libero ersetzt'] : ev.length ? ev : [!a.court ? 'nur Bank' : a.end >= 0.5 ? 'bleibt' : 'zeitweise auf dem Feld'];
  };
  const step = i => {
    let r = null; try { r = HFH.rcPriority(D, T, S.cc, 5, 7000 + i * 5 * 7919); } catch (e) { /* no full team */ }
    if (!r || !r.length) { rcPlayBad = k; done(null); return; }
    for (const x of r) { const a = by.get(x.id) || Object.assign({}, x, {court: 0, end: 0, share: 0, touch: 0}); for (const v of V) a[v] += x[v] / N; a.libero = a.libero && x.libero; by.set(x.id, a); }
    if (i + 1 < N) { setTimeout(() => step(i + 1), 0); return; }
    const l = [...by.values()]; for (const a of l) { for (const v of V) a[v] = Math.round(a[v] * 1e5) / 1e5; a.st = st(a); }
    l.sort((x, y) => ((y.end >= 0.5) - (x.end >= 0.5)) || (y.share - x.share));
    RC.facts = {k, l}; rcSave(); done(l);
  };
  step(0);
}
const rcPlayTxt = f => [f.share >= 0.0005 ? `${pgN(f.share * 100)} % vom Score` : '', ...f.st].filter(Boolean).map(t => `<span>${t}</span>`).join(' · ');
function rcSel() {
  if (!Array.isArray(RC.sel)) { const t = rcTeamIds(); RC.sel = t.length ? t : rcOwners(); }
  return RC.sel.filter(id => ch(id));
}
const rcRating = id => RC.rat[id] != null && RC.rat[id] !== '' ? +RC.rat[id] : (isOwner() && HFH.MY_POTS && HFH.MY_POTS.ratings[id]) || null;
// everybody whose rating in the game is known: entered here, or from the owner's scan
const rcRated = () => [...new Set([...Object.keys(RC.rat).filter(k => RC.rat[k] !== '' && RC.rat[k] != null), ...(isOwner() && HFH.MY_POTS ? Object.keys(HFH.MY_POTS.ratings) : [])].map(Number))].filter(id => ch(id) && rcRating(id) != null);
const rcLv = id => { const r = S.roster && S.roster[id]; return r && +r.lv ? Math.min(80, +r.lv) : 80; };
const RC_SETS = {free: 'Freie Sets (höchstes Rating)', guide: 'Sets laut Potential-Guide', current: 'Sets wie jetzt'};
const rcName = k => { const m = String(k).match(/^(\w+?)(Flat|Pct)$/); return m ? POT_STAT_NAME[m[1]] : POT_STAT_NAME[k] || k; };
const rcSetAbbr = s => s.replace('Rapid Quick Attack', 'Rapid Quick').replace('Enhancement', 'EnH.');
function rcSetsTxt(pick) {
  const n = {}; for (const p of pick) if (p) n[p.set] = (n[p.set] || 0) + 1;
  const l = Object.entries(n).sort((a, b) => b[1] - a[1]);
  const on = l.filter(([, k]) => k >= 2).map(([s, k]) => `${k}× ${s}`), off = l.filter(([, k]) => k < 2).map(([s]) => s);
  return (on.join(' + ') || 'kein Set') + (off.length ? ` <small>(einzeln: ${esc(off.join(', '))})</small>` : '');
}
// which sets a player may use: all, the guide's (its 4-set + a set of its 2-set group) or the ones he wears now
function rcOpts(id) {
  const G = HFH.POT_GUIDE, g = G && G.chars[id];
  const guide = g ? {four: g.s4, sets: [g.s4, ...(G.groups[g.two] || [])]} : {};
  if (RC.sets === 'guide') return guide;
  if (RC.sets === 'current') {
    const n = {}; for (const p of rcPieces()) if (p.char === id) n[p.set] = (n[p.set] || 0) + 1;
    const four = Object.keys(n).find(s => n[s] >= 4), sets = Object.keys(n).filter(s => n[s] >= 2);
    if (four || sets.length) return four ? {four, sets} : {sets};
    return guide;
  }
  return {};
}
// the pieces a player may get: the free ones and his own, with "Mit ausgerüsteten Teilen" also what others wear, but never the pieces of
// locked players (they keep theirs)
function rcPool(all, id) {
  const keep = rcKeep(); return all.filter(p => p.src !== 'eq' || p.char === id || (RC.others && !keep.has(p.char)));
}
// No swap for nothing (06.11.2026, the owner's wish: for Korai the calculator took a piece worth 4 rating more than his own): where
// the new piece on a slot has the same set as the player's own one and is hardly better (rating: under 10, score: under 0.1 %),
// he keeps his own, unless somebody else in the result already got it. The sets stay the same, so only the pieces' values change.
function rcKeepOwn(all, ids, cfg, val, eps) {
  const used = new Set(); if (RC.mode !== 'single') cfg.forEach(x => x && x.pick.forEach(p => { if (p) used.add(p.uid); }));
  ids.forEach((id, i) => { const x = cfg[i]; if (!x) return;
    x.pick = x.pick.map((p, j) => {
      const o = all.find(q => q.char === id && q.slot === HFH.POT_SLOTS[j]);
      if (!p || !o || p.uid === o.uid || o.set !== p.set || used.has(o.uid)) return p;
      const d = val(id, p) - val(id, o); if (d >= eps) return p;
      used.delete(p.uid); used.add(o.uid); x.v -= d; return o;
    });
  });
}
const rcHad = (all, ids) => ids.map(id => all.filter(p => p.char === id).length);
// 23.12.2026: mit dem Rang des Spielers; auf Level 20, 40 und 60 rechnete das Rating sonst immer mit dem niedrigeren
const rcCtx = id => HFH.potCtx(id, rcLv(id), (S.roster[id] || {}).stars || 0);
const rcRatVal = (id, p) => HFH.potPieceVal(rcCtx(id), p);
const rcScoreVal = (id, p) => { const g = HFH.POT_GUIDE && HFH.POT_GUIDE.chars[id]; if (!g) return rcRatVal(id, p); const W = {}; for (const [k, w] of g.subs || []) if (w > 0) W[k] = w; return aiPieceVal(g, W, p); };
function rcCompute() {
  if (RC.mode === 'teams') return rcComputeTeams();
  if (rcGoal() === 'score') return rcComputeScore();
  const all = rcPieces(), ids = rcSel(), keep = rcKeep(); if (!ids.length) { rcRes = null; return; }
  const ctxs = ids.map(rcCtx);
  const preps = ids.map((id, i) => keep.has(id) ? HFH.potPrep(ctxs[i], all.filter(p => p.char === id), {}) : HFH.potPrep(ctxs[i], rcPool(all, id), rcOpts(id)));
  const cfg = RC.mode === 'team' ? HFH.potTeam(preps, rcByPrio() ? {priority: rcPrio().map(id => ids.indexOf(id))} : {tries: 8}).cfg : preps.map(pr => HFH.potBest(pr, null));
  rcKeepOwn(all, ids, cfg, rcRatVal, 10);
  rcRes = {mode: RC.mode, goal: 'rating', sets: RC.sets, others: RC.others, key: rcKey(), ids, lv: ids.map(rcLv), cur: ids.map((id, i) => HFH.potRatingOf(ctxs[i], all.filter(p => p.char === id))), cfg, keep: [...keep], had: rcHad(all, ids), prio: rcByPrio() ? rcPrio() : null, facts: rcByPrio() && rcFacts()};
}
// For the score (06.11.2026, the owner's wish: for Korai the rating took a piece that is worth as much in the rating as his own, but
// costs 1.8 % of the score): the pieces for the match like the Team Coach, from the potential guide's test (aiBuilds: the guide's 4-set
// and 2-set group, each piece worth its rolls times the guide's gain per roll, in % of the score). What he wears now on the same scale
// (aiBuildVal); with less than 0.1 % more he keeps his pieces. Characters without a guide entry go by the rating (scale 'rating').
// "Ganzes Team": who gains most chooses first, no piece twice. The highest score and the average need the same pieces: potentials
// shift the whole spread of the score (tested, 1500 matches per variant), so there is one goal for both.
// 23.12.2026 (hub only): "Bestes Gesamtergebnis" plays the matches. Up to now who gained most on paper chose first, also from the bench, and the
// team got hardly better by it (two test accounts: +0.3 % and +19 %, by priority +15 % and +35 %). Now several orders are shared out and
// played with the open team on the same matches (rcBest), the best one is the result. Without a full team the sum of the gains decides, by
// how long everybody plays.
function rcWays() {
  const all = rcPieces(), ids = rcSel(), keep = rcKeep(); if (!ids.length) return null;
  const G = HFH.POT_GUIDE, team = RC.mode === 'team', pool = new Map(ids.map(id => [id, rcPool(all, id)]));
  const own = id => HFH.POT_SLOTS.map(s => all.find(p => p.char === id && p.slot === s) || null);
  const scale = id => G && G.chars[id] ? 'score' : 'rating';
  const val = (id, pcs) => { const ps = pcs.filter(Boolean); if (!ps.length) return 0; return scale(id) === 'score' ? aiBuildVal(id, ps) : HFH.potRatingOf(rcCtx(id), ps); };
  const one = (id, p) => scale(id) === 'score' ? rcScoreVal(id, p) : rcRatVal(id, p);
  const cur = new Map(ids.map(id => [id, own(id)])), curV = new Map(ids.map(id => [id, val(id, cur.get(id))]));
  // what a player takes when the pieces in `taken` are gone
  const pick = (id, taken) => {
    const c = cur.get(id), free = taken.size ? pool.get(id).filter(p => !taken.has(p.uid)) : pool.get(id), b = aiBuilds(id, free)[0];
    const curFree = c.every(p => !p || !taken.has(p.uid)), ok = b && b.pieces.length === 6 && b.pieces.every(Boolean);
    // without a better full build he keeps what nobody before him took (never a piece twice, 06.11.2026); an empty place gets the best single
    // piece still free (23.12.2026, up to now it stayed empty with pieces lying in the inventory)
    const rest = c.map((p, k) => p && !taken.has(p.uid) ? p : free.filter(q => q.slot === HFH.POT_SLOTS[k]).sort((x, y) => one(id, y) - one(id, x))[0] || null), rv = val(id, rest);
    return ok && (!curFree || b.v - rv >= (scale(id) === 'score' ? 0.1 : 1)) ? {pick: b.pieces, v: b.v, scale: scale(id)} : {pick: rest, v: rv, scale: scale(id)};
  };
  const free = ids.filter(id => !keep.has(id)), stay = id => ({pick: cur.get(id), v: curV.get(id), scale: scale(id)});
  const fill = order => { const cfg = new Map(), taken = new Set(); for (const id of order) { const x = pick(id, taken); if (team) x.pick.forEach(p => { if (p) taken.add(p.uid); }); cfg.set(id, x); } return cfg; };
  const out = cfg => {
    const list = ids.map(id => cfg && cfg.get(id) || stay(id));
    if (cfg) rcKeepOwn(all, ids, list, one, 0.1);
    return {mode: RC.mode, goal: 'score', others: RC.others, key: rcKey(), ids, lv: ids.map(rcLv), cur: ids.map(id => curV.get(id)), cfg: list, keep: [...keep], had: rcHad(all, ids), prio: rcByPrio() ? rcPrio() : null, facts: rcByPrio() && rcFacts()};
  };
  if (!team) return {ways: [out(fill(free))]};
  if (rcByPrio()) { const pr = rcPrio(); return {ways: [out(fill(free.slice().sort((a, b) => pr.indexOf(a) - pr.indexOf(b))))]}; }
  // who gains most on paper, by the match, and the best sum of the gains when everybody counts for as long as he plays (single players are
  // moved to another place in the order while that helps)
  const F = rcFacts() || [], T = S.team, crt = new Set([...Object.values(T.slots || {}), liberoOn(T)].filter(Boolean).map(p => p.id)), inS = new Set((T.subs || []).map(x => +x.in)), mem = new Set(rcTeamIds());
  const wgt = id => { const f = F.find(a => a.id === id); return f ? Math.max(0.05, f.court) : crt.has(id) ? 1 : inS.has(id) ? 0.5 : mem.has(id) ? 0.1 : 0.05; };
  const gain = new Map(free.map(id => [id, pick(id, new Set()).v - curV.get(id)])), W = new Map(free.map(id => [id, wgt(id)]));
  const sum = cfg => { let v = 0; for (const [id, x] of cfg) v += W.get(id) * (x.v - curV.get(id)) * (x.scale === 'score' ? 1 : 0.001); return v; };
  const paper = free.slice().sort((a, b) => gain.get(b) - gain.get(a)), byF = [...F.map(f => f.id).filter(id => free.includes(id)), ...paper.filter(id => !F.some(f => f.id === id))];
  const long = free.slice().sort((a, b) => W.get(b) - W.get(a) || gain.get(b) - gain.get(a));
  let best = long, bc = fill(long), bv = sum(bc); const t0 = performance.now();
  for (let imp = true, k = 0; imp && k < 6; k++) { imp = false;
    for (let i = 0; i < best.length; i++) for (let j = 0; j < best.length; j++) if (i !== j && performance.now() - t0 < 1500) { const o = best.slice(), [x] = o.splice(i, 1); o.splice(j, 0, x); const c = fill(o), v = sum(c); if (v > bv + 1e-6) { best = o; bc = c; bv = v; imp = true; } } }
  const ways = [], seen = new Set();
  for (const c of [bc, fill(byF), fill(long), fill(paper)]) { const k = [...c].map(([id, x]) => id + ':' + x.pick.map(p => p ? p.uid : '').join()).sort().join('|'); if (seen.has(k)) continue; seen.add(k); ways.push(out(c)); }
  return {ways, same: out(null)};
}
function rcComputeScore() { const w = rcWays(); rcRes = w && w.ways[0]; }
// the ways of rcWays played with the open team, the same matches for all: 60 each, the best two and the pieces of now up to 200. done(true) when
// that worked. The result says how many matches it comes from (rcRes.sim).
async function rcBest(done) {
  const w = rcWays(); rcRes = w && w.ways[0]; if (!w || !w.same || validate().length) { done(); return; }
  const cc = JSON.parse(JSON.stringify(S.cc)), mem = new Set(rcTeamIds()), key = rcRes.key;
  const team = R => { const U = clone(S.team); R.ids.forEach((id, i) => { const q = mem.has(id) && impMember(U, id); if (q && R !== w.same) q.pot = clone(aiPotOf(R.cfg[i].pick.filter(Boolean))); }); return simTeamOf(U); };
  const L = [w.same, ...w.ways].map(R => ({R, t: team(R), s: []})), more = async (l, n) => { const r = await spRun(l.map(x => ({team: x.t, from: x.s.length, to: n})), cc, () => {}, () => false); l.forEach((x, i) => { x.s = x.s.concat(r[i].scores); }); };
  try {
    await more(L, 60); const top = L.slice(1).sort((a, b) => aiMean(b.s) - aiMean(a.s)).slice(0, 2); await more([L[0], ...top], 200);
    const b = L[0], x = top.sort((p, q) => aiMean(q.s) - aiMean(p.s))[0], base = aiMean(b.s), d = x.s.map((v, i) => v - b.s[i]), m = aiMean(d), se = Math.sqrt(d.reduce((a, v) => a + (v - m) ** 2, 0) / (d.length - 1) / d.length);
    const win = m > Math.max(0.003 * base, 2 * se) ? x.R : w.same;
    rcRes = Object.assign(win, {key, sim: {n: d.length, base, avg: base + m, pct: base ? m / base : 0, se: base ? 1.96 * se / base : 0, same: win === w.same}});
  } catch (e) { console.error(e); }
  done();
}
// Teams by rating (06.11.2026, the owner's wish): the game mode where only the player rating counts (no buffs), three teams, and
// two wins are enough. Each team is a full lineup: six players on the court (no libero there) and a libero, no bench. From the
// selection (players with a rating in the game) the best 6 x nT court players and nT liberos: each one's rating with his best
// pieces alone ranks them, then the pieces are shared out among the chosen ones (no piece twice, HFH.potTeam), and in each role
// the weakest chosen one is swapped for the best one left out while that raises the total (who lost pieces to the others may
// fall behind). No character in two teams; within a team never two versions of one player (so at most nT versions are chosen).
// The teams are then split so the weakest team is as strong as possible (rcSplit).
function rcComputeTeams() {
  const all = rcPieces(), sel = rcSel(), nT = rcNT();
  const cand = sel.filter(id => rcRating(id) != null), skip = sel.filter(id => rcRating(id) == null);
  const isLi = id => ch(id).pos === 'Li', nCourt = cand.filter(id => !isLi(id)).length, nLi = cand.filter(isLi).length;
  const few = nCourt < RC_COURT * nT || nLi < nT ? {court: nCourt, li: nLi} : null;
  if (!cand.length) { rcRes = {mode: 'teams', goal: 'rating', sets: RC.sets, others: RC.others, key: rcKey(), ids: [], lv: [], cur: [], cfg: [], teams: [], nT, skip, few, keep: []}; return; }
  const keep = rcKeep();
  const ctx = new Map(cand.map(id => [id, rcCtx(id)]));
  const prep = new Map(cand.map(id => [id, keep.has(id) ? HFH.potPrep(ctx.get(id), all.filter(p => p.char === id), {}) : HFH.potPrep(ctx.get(id), rcPool(all, id), rcOpts(id))]));
  const cur = new Map(cand.map(id => [id, HFH.potRatingOf(ctx.get(id), all.filter(p => p.char === id))]));
  const alone = new Map(cand.map(id => [id, HFH.potBest(prep.get(id), null).v]));
  const est = id => rcRating(id) - cur.get(id) + alone.get(id), bn = id => baseName(ch(id).name);
  const ranked = cand.slice().sort((a, b) => est(b) - est(a)), per = {}, chosen = [];
  for (const [li, n] of [[false, RC_COURT * nT], [true, nT]]) {
    let got = 0;
    for (const id of ranked) { if (got >= n) break; if (isLi(id) !== li || (per[bn(id)] || 0) >= nT) continue; per[bn(id)] = (per[bn(id)] || 0) + 1; chosen.push(id); got++; }
  }
  const evalSet = ids => { const r = HFH.potTeam(ids.map(id => prep.get(id)), {tries: 8}), fin = ids.map((id, i) => rcRating(id) - cur.get(id) + r.cfg[i].v); return {ids, cfg: r.cfg, fin, sum: fin.reduce((a, b) => a + b, 0)}; };
  let best = evalSet(chosen);
  for (const li of [false, true]) for (let it = 0; it < 6; it++) {
    const idx = best.ids.map((_, i) => i).filter(i => isLi(best.ids[i]) === li); if (!idx.length) break;
    const wi = idx.reduce((m, i) => best.fin[i] < best.fin[m] ? i : m, idx[0]);
    const o = ranked.find(id => isLi(id) === li && !best.ids.includes(id) && best.ids.filter((x, i) => i !== wi && bn(x) === bn(id)).length < nT);
    if (o == null || est(o) <= best.fin[wi]) break;
    const t = evalSet(best.ids.map((x, i) => i === wi ? o : x));
    if (t.sum > best.sum) best = t; else break;
  }
  rcKeepOwn(all, best.ids, best.cfg, rcRatVal, 10);
  best.fin = best.ids.map((id, i) => rcRating(id) - cur.get(id) + best.cfg[i].v);
  rcRes = {mode: 'teams', goal: 'rating', sets: RC.sets, others: RC.others, key: rcKey(), ids: best.ids, lv: best.ids.map(rcLv), cur: best.ids.map(id => cur.get(id)), cfg: best.cfg,
    teams: rcSplit(best.ids, best.fin, nT), nT, skip, few, keep: [...keep], had: rcHad(all, best.ids)};
}
// the chosen players on nT lineups (six on the court, one libero): the weakest team as strong as possible, then the next one;
// never two versions of one player in a team. A greedy start (from three orders) and swaps of two players of the same role between
// two teams while that helps. Teams by strength, the strongest first; in a team the court players by rating, the libero last.
function rcSplit(ids, vals, nT) {
  const n = ids.length, nm = ids.map(id => baseName(ch(id).name)), li = ids.map(id => ch(id).pos === 'Li');
  const asc = a => a.slice().sort((p, q) => p - q);
  const better = (a, b) => { const x = asc(a), y = asc(b); for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 1e-9) return x[i] > y[i]; return false; };
  const room = (team, i) => team.filter(x => li[x] === li[i]).length < (li[i] ? 1 : RC_COURT);
  const fits = (team, i) => room(team, i) && !team.some(x => nm[x] === nm[i]);
  const build = order => {
    const g = Array.from({length: nT}, () => []), sm = new Array(nT).fill(0);
    for (const i of order) {
      let t = -1; for (let u = 0; u < nT; u++) if (fits(g[u], i) && (t < 0 || sm[u] < sm[t])) t = u;
      if (t < 0) t = g.findIndex(x => room(x, i)); if (t < 0) continue;
      g[t].push(i); sm[t] += vals[i];
    }
    for (let imp = true, guard = 0; imp && guard < 2000; guard++) {
      imp = false;
      for (let a = 0; a < nT && !imp; a++) for (let b = a + 1; b < nT && !imp; b++) for (const x of g[a]) { for (const y of g[b]) {
        if (li[x] !== li[y]) continue;
        const A = g[a].filter(v => v !== x), B = g[b].filter(v => v !== y);
        if (A.some(v => nm[v] === nm[y]) || B.some(v => nm[v] === nm[x])) continue;
        const s2 = sm.slice(); s2[a] += vals[y] - vals[x]; s2[b] += vals[x] - vals[y];
        if (better(s2, sm)) { g[a] = [...A, y]; g[b] = [...B, x]; sm.splice(0, nT, ...s2); imp = true; break; }
      } if (imp) break; }
    }
    return {g, sm};
  };
  const byVal = ids.map((_, i) => i).sort((a, b) => vals[b] - vals[a]);
  let best = null;
  for (const o of [byVal, [...byVal.filter(i => li[i]), ...byVal.filter(i => !li[i])], [...byVal.filter(i => !li[i]), ...byVal.filter(i => li[i])]]) { const r = build(o); if (!best || better(r.sm, best.sm)) best = r; }
  return best.g.map((t, j) => ({t: t.slice().sort((a, b) => (li[a] - li[b]) || vals[b] - vals[a]), s: best.sm[j]})).sort((a, b) => b.s - a.s).map(x => x.t);
}
// Put the calculated pieces on (06.11.2026, the owner's wish), like equipping them in the inventory: what a player wore and does not
// keep goes back into the inventory, every new piece leaves the inventory or the player who wore it (looked up where it is now). A
// set-up player (team or roster) wears them as his circle; one who is not set up keeps them in the inventory list with himself as
// the wearer, like the scan. False when a piece is no longer there (calculate again).
function rcEquip(list) {
  const st = aiPotStore(), now = aiPieces(), byUid = new Map(now.map(p => [p.uid, p]));
  if (list.some(x => x.pieces.some(p => !byUid.has(p.uid)))) return false;
  // potentials per tab (08.11.2026): the list keeps every piece and says who wears it in the game, the circles are the tab's plan. Up to
  // 23.12.2026 the new pieces left the list here like shared ones: the wearer was lost and the next calculation offered them again
  if (potTab()) {
    const to = new Map(list.flatMap(x => x.pieces.map(p => [p.uid, x.id]))), on = new Set(list.map(x => x.id)); aiMoveTab(list);
    for (const q of st.list) if (to.has(q.uid)) q.char = to.get(q.uid); else if (on.has(q.char)) q.char = null;
    for (const x of list) if (invChar(x.id)) aiEditChar(x.id, q => { q.pot = clone(aiPotOf(x.pieces)); delete q.fresh; });
    save(); return true;
  }
  const ids = new Set(list.map(x => x.id)), uids = new Set(list.flatMap(x => x.pieces.map(p => p.uid)));
  const setUp = new Set(list.filter(x => invChar(x.id)).map(x => x.id));
  for (const p of now) if (ids.has(p.char) && !uids.has(p.uid)) {
    if (p.cj != null) aiPutStored(aiStored(p)); else { const q = st.list.find(y => y.uid === p.uid); if (q) q.char = null; }
  }
  for (const x of list) for (const p0 of x.pieces) {
    const p = byUid.get(p0.uid);
    if (setUp.has(x.id)) {
      if (p.cj == null) st.list = st.list.filter(y => y.uid !== p.uid);
      else if (!ids.has(p.char)) aiEditChar(p.char, q => aiCircleDrop(q, p));
    } else if (p.cj == null) { const q = st.list.find(y => y.uid === p.uid); if (q) q.char = x.id; }
    else { if (!ids.has(p.char)) aiEditChar(p.char, q => aiCircleDrop(q, p)); aiPutStored(Object.assign(aiStored(p), {char: x.id})); }
  }
  for (const x of list) if (setUp.has(x.id)) aiEditChar(x.id, q => { q.pot = clone(aiPotOf(x.pieces)); delete q.fresh; });
  save(); return true;
}
// the cards' "Anziehen" and the team's "Alle anziehen"
const rcWears = i => { const l = rcRes.cfg[i].pick.filter(Boolean); return l.length === rcRes.had[i] && l.every(p => p.char === rcRes.ids[i] && p.src === 'eq'); };
const rcOpen = i => !rcWears(i) && !(rcRes.eq && rcRes.eq.has(rcRes.ids[i]));
function rcEquipIdx(is, root) {
  const R = rcRes; if (!R) return;
  const list = is.map(i => ({id: R.ids[i], pieces: R.cfg[i].pick.filter(Boolean)})).filter(x => x.pieces.length);
  if (!list.length) return;
  if (!rcEquip(list)) { toast('Teile haben sich geändert', 'Tipp auf „Berechnen“.'); return; }
  R.eq = R.eq || new Set(); list.forEach(x => R.eq.add(x.id));
  renderCourt();
  const out = root.querySelector('#rcOut'); if (out) { out.innerHTML = rcResultHtml(); bindRcOut(root); }
  const f = out && (out.querySelector('[data-rceq]') || out.querySelector('.rc-eqr .ai-ok')); if (f) { f.tabIndex = f.tabIndex < 0 ? -1 : f.tabIndex; f.focus({preventScroll: true}); }
  toast(list.length > 1 ? 'Alle Potentials angezogen' : 'Potentials angezogen');
}
function rcPieceHtml(p, id, slot) {
  if (!p) return `<tr><th>${slot}</th><td colspan="3" class="muted">kein Teil</td></tr>`;
  const st = HFH.potPieceStats(p), [mk, mv] = st[0];
  const from = p.src === 'eq' ? (p.char === id ? '<span class="rc-own">trägt er schon</span>' : `von <b>${esc(HFH.shortName(ch(p.char).name))}</b>`) : `Inventar${p.src === 'locked' ? ' · gesperrt' : ''}`;
  const subs = st.slice(1).map(([k, v]) => `<span>${esc(rcName(k))} ${potValTxt(k, v)}<i>(${Math.round(v / HFH.potSubBase(k))}×)</i></span>`).join('');
  return `<tr><th>${slot}</th><td><span class="rc-set"><img src="${HFH.POTIMG.icon[p.set] || ''}" alt="">${esc(rcSetAbbr(p.set))}</span><small>+${p.lv}</small></td>
    <td><b>${esc(rcName(mk))} ${potValTxt(mk, mv)}</b><span class="rc-subs">${subs}</span></td><td class="rc-from">${from}</td></tr>`;
}
const rcNum = v => (v < 0 ? '−' : '+') + fmt(Math.abs(v)), rcDir = (v, eps) => v >= eps ? 'up' : v <= -eps ? 'down' : 'eq';
// 23.12.2026 (hub only): who gives pieces away sees what he loses (up to now "±0"), and an empty place is no "new" piece
function rcCardHtml(i) {
  const R = rcRes, id = R.ids[i], c = ch(id), x = R.cfg[i], gain = x.v - R.cur[i], rat = rcRating(id), score = R.goal === 'score';
  const same = x.pick.filter(p => p && p.char === id && p.src === 'eq').length, kept = (R.keep || []).includes(id), still = kept || rcWears(i);
  const none = x.pick.filter(p => !p).length, fresh = 6 - same - none, f = R.facts && R.facts.find(a => a.id === id);
  const how = kept ? 'behält seine Teile' : still && same ? (same === 6 ? 'alle sechs Teile wie jetzt' : 'Teile wie jetzt')
    : [fresh ? `${fresh} von 6 Teilen neu` : '', none ? (none === 1 ? '1 Platz leer' : `${none} Plätze leer`) : ''].filter(Boolean).join('</span> · <span class="muted">');
  const now = rat != null ? `<span class="rc-now num">${fmt(rat)}</span>` : '<span class="muted">?</span>';
  const nu = rat != null ? `<b class="rc-new num">${fmt(rat + gain)}</b>` : `<b class="rc-new num">${rcNum(gain)}</b>`;
  const right = kept ? `<span class="rc-kept">${IV_LOCK}<span>gesperrt</span></span>`
    : score && x.scale === 'score' ? `<b class="rc-new num">${rcDir(gain, 0.05) === 'eq' ? '±0' : rcPct(gain)}</b><small class="${rcDir(gain, 0.05)}">Score</small>`
    : score ? `<b class="rc-new num">${rcDir(gain, 0.5) === 'eq' ? '±0' : rcNum(gain)}</b><small class="${rcDir(gain, 0.5)}">Rating</small>`
    : `${now}<span class="rc-arr" aria-hidden="true">→</span>${nu}<small class="${rcDir(gain, 0.5)}">${rcDir(gain, 0.5) === 'eq' ? '±0' : rcNum(gain)}</small>`;
  return `<article class="pgc rc-card r-${c.rarity.toLowerCase()}">
    <header><span class="rh">${HFH.ART.head(c)}</span><span class="pgn"><b>${esc(c.name)}</b><small><span>${c.rarity}</span> · <span>${c.pos}</span>${R.lv[i] < 80 ? ` · Lv ${R.lv[i]}` : ''}</small></span>
      <span class="rc-r">${right}</span></header>
    ${R.prio ? `<p class="rc-line muted"><b>${R.prio.indexOf(id) + 1}.</b> ${f ? rcPlayTxt(f) : '<span>nicht im Team</span>'}</p>` : ''}
    <p class="rc-line">${rcSetsTxt(x.pick)} · <span class="muted">${how}</span>${score && x.scale !== 'score' ? ' · <span class="muted">nicht im Guide, nach Rating</span>' : ''}</p>
    ${still ? '' : `<div class="rc-eqr">${R.eq && R.eq.has(id) ? '<span class="ai-ok" tabindex="-1"><span aria-hidden="true">✓ </span>Angezogen</span>' : `<button type="button" class="btn small primary" data-rceq="${i}">Anziehen</button>`}</div>`}
    <details class="rc-det" ${rat == null && !score ? 'open' : ''}><summary>Teile ansehen</summary><table class="rc-tab"><tbody>${HFH.POT_SLOTS.map((s, j) => rcPieceHtml(x.pick[j], id, s)).join('')}</tbody></table>
      ${score ? '' : `<label class="field rc-rf"><span>Rating im Spiel jetzt</span><input type="number" inputmode="numeric" min="0" step="1" data-rcr="${id}" value="${rat != null ? rat : ''}" placeholder="eintragen"></label>
      <p class="hint">Potentials jetzt ${fmt(R.cur[i])} Rating, mit diesen Teilen ${fmt(x.v)}.</p>`}</details>
    ${!score && rat != null && R.cur[i] < 1 && !kept ? `<p class="botwarn attn">Im Simulator trägt er gerade keine Potentials. Das Rating im Spiel enthält aber seine Teile, darum ist der Gewinn hier viel zu hoch. Lade die Scan-Datei neu (oder trag seine Teile ein), dann stimmt der Vergleich.</p>` : ''}
  </article>`;
}
// The pieces of the result that lie unlocked in the inventory (06.11.2026, the owner's wish: a sorting-out filter in the game
// deleted a piece the calculator had for Hirugami). For the rating almost every substat counts, also one that is useless in a
// match, and a filter in the game cannot see that: lock them in the game before sorting out. "Hier auch sperren" locks them in
// the inventory here too. Pieces that are gone or changed since the calculation are left out.
function rcLockList() {
  const R = rcRes, now = new Map(aiPieces().map(p => [p.uid, p])), by = new Map();
  R.ids.forEach((id, i) => { for (const p of R.cfg[i].pick) if (p && p.src === 'unlocked' && now.has(p.uid) && !now.get(p.uid).char) {
    const x = by.get(p.uid) || {p, ids: [], lock: !!now.get(p.uid).lock}; if (!x.ids.includes(id)) x.ids.push(id); by.set(p.uid, x);
  } });
  return [...by.values()].sort((a, b) => (a.lock - b.lock) || HFH.POT_SETS.indexOf(a.p.set) - HFH.POT_SETS.indexOf(b.p.set) || HFH.POT_SLOTS.indexOf(a.p.slot) - HFH.POT_SLOTS.indexOf(b.p.slot));
}
function rcLockHtml() {
  const L = rcLockList(); if (!L.length) return '';
  const open = L.filter(x => !x.lock).length, row = ({p, ids, lock}) => {
    const st = HFH.potPieceStats(p), [mk, mv] = st[0];
    const subs = st.slice(1).map(([k, v]) => `<span>${esc(rcName(k))} ${potValTxt(k, v)}<i>(${Math.round(v / HFH.potSubBase(k))}×)</i></span>`).join('');
    return `<li><span class="rc-set"><img src="${HFH.POTIMG.icon[p.set] || ''}" alt="">${esc(rcSetAbbr(p.set))}</span><b>${p.slot}</b><small>+${p.lv}</small><span>${esc(rcName(mk))} ${potValTxt(mk, mv)}</span>
      <span class="rc-subs">${subs}</span><span class="rc-lfor">für <span data-noi18n>${esc(ids.map(id => HFH.shortName(ch(id).name)).join(', '))}</span></span>${lock ? '<span class="rc-lok"><span aria-hidden="true">✓ </span>hier gesperrt</span>' : ''}</li>`;
  };
  return `<details class="rc-lock" ${RC_LOCK_OPEN.v ? 'open' : ''}><summary>${open ? (open === 1 ? '1 Teil davon liegt ungesperrt im Inventar' : `${open} Teile davon liegen ungesperrt im Inventar`) : 'Alle Teile aus dem Inventar sind hier gesperrt'}</summary>
    <p class="hint">Sperr sie im Spiel, bevor du mit Filtern aussortierst.${rcRes.goal === 'rating' ? ' Fürs Rating zählt fast jeder Nebenwert, das sieht kein Filter.' : ''}</p>
    <ul>${L.map(row).join('')}</ul>
    ${open ? '<button type="button" class="btn small" id="rcLockAll">Hier auch sperren</button>' : ''}</details>`;
}
const RC_LOCK_OPEN = {v: false};
// how full a team is: six on the court and the libero, or what is missing
function rcRolesHtml(t) {
  const nc = t.filter(i => ch(rcRes.ids[i]).pos !== 'Li').length, nl = t.length - nc;
  return `<small class="rc-tc ${nc < RC_COURT || !nl ? 'miss' : ''}">${nl ? `${nc} auf dem Feld + Libero` : `${nc} auf dem Feld, kein Libero`}</small>`;
}
function rcTeamsHtml() {
  const R = rcRes, fin = i => rcRating(R.ids[i]) - R.cur[i] + R.cfg[i].v, now = i => rcRating(R.ids[i]);
  const open = R.ids.map((_, i) => i).filter(rcOpen).length;
  const sums = R.teams.map(t => t.reduce((a, i) => a + fin(i), 0));
  const skip = R.skip.length ? `<details class="rc-skip"><summary>Ohne Rating im Spiel nicht dabei (${R.skip.length})</summary><p class="hint basic">Trag das Rating ein und tipp noch einmal auf „Berechnen“.</p>
      ${R.skip.map(id => `<label class="field rc-rf"><span data-noi18n>${esc(ch(id).name)}</span><input type="number" inputmode="numeric" min="0" step="1" data-rcr="${id}" value="" placeholder="eintragen"></label>`).join('')}</details>` : '';
  if (!R.ids.length) return `<p class="hint basic">Keiner aus deiner Auswahl hat ein Rating im Spiel. Tipp auf „Alle mit Rating“ oder trag es bei „Jeder für sich“ ein.</p>${skip}`;
  return `<div class="rc-sum"><span>${R.nT} Teams · volle Aufstellung</span><small>schwächstes Team</small><b class="num rc-new">${fmt(Math.min(...sums))}</b>${open > 1 ? '<button type="button" class="btn small primary rc-eqall" id="rcEqAll">Alle anziehen</button>' : ''}</div>
    <p class="hint">Kein Charakter in zwei Teams, kein Teil doppelt, in einem Team nie zwei Versionen desselben Spielers. Das Rating jedes Teams ist die Summe seiner sieben Spieler.${R.nT === 2 ? ' Team 3 zählt nicht: Stell dort auf, wen du willst.' : ''}</p>
    ${R.few ? `<p class="ai-warn">Für ${R.nT} volle Teams braucht es ${RC_COURT * R.nT} Feldspieler und ${R.nT} Liberos mit Rating, du hast ${R.few.court} und ${R.few.li}.</p>` : ''}
    ${rcLockHtml()}
    ${R.teams.map((t, j) => `<section class="rc-team"><h3><span>Team ${j + 1}</span>${rcRolesHtml(t)}<span class="rc-tr"><span class="num">${fmt(t.reduce((a, i) => a + now(i), 0))}</span><span class="rc-arr" aria-hidden="true">→</span><b class="num rc-new">${fmt(sums[j])}</b></span></h3><div class="pglist">${t.map(rcCardHtml).join('')}</div></section>`).join('')}
    ${skip}`;
}
// the result for the HFH-Bot (06.11.2026): every player of the result with his pieces, as the bot reads it
// ({potbot: 1, players: [{id, pieces: [{slot, set, lv, main, rolls, from}]}]}); "from" = who wears the piece now
function rcBotJson() {
  const R = rcRes; if (!R) return null;
  const goal = R.goal === 'score' ? 'Score' : 'Rating';
  const players = R.ids.map((id, i) => ({id, name: ch(id).name, pieces: (R.cfg[i].pick || []).filter(Boolean).map(p => {
    const q = {slot: p.slot, set: p.set, lv: p.lv, main: p.main, rolls: Object.assign({}, p.rolls)}; if (p.src === 'eq' && p.char && p.char !== id) q.from = p.char; return q; })}))
    .filter(x => x.pieces.length);
  return {potbot: 1, name: goal, players};
}
// only for the team modes: "Jeder für sich" gives the same piece to several players
const rcBotHtml = () => rcRes && rcRes.ids.length && rcRes.mode !== 'single' ? `<div class="row rc-bot"><button type="button" class="btn small ghost" id="rcBot">Für den Bot kopieren</button><span class="hint">Für den HFH-Bot (Speichern &amp; Laden): Er zieht diese Teile im Spiel an.</span></div>` : '';
function rcResultHtml() {
  const R = rcRes; if (!R) return '<p class="hint basic">Wähl Spieler aus und tipp auf „Berechnen“.</p>';
  if (R.mode === 'teams') return rcTeamsHtml() + rcBotHtml();
  const kept = i => (R.keep || []).includes(R.ids[i]), sc = i => R.goal === 'score' && R.cfg[i].scale === 'score';
  const pos = i => R.prio.indexOf(R.ids[i]);
  const order = R.ids.map((_, i) => i).sort((a, b) => R.prio ? pos(a) - pos(b) : (kept(a) - kept(b)) || (sc(b) - sc(a)) || (R.cfg[b].v - R.cur[b]) - (R.cfg[a].v - R.cur[a]));
  const own = 'Jeder bekommt das Beste aus freien Teilen und seinen eigenen. Dasselbe freie Teil kann bei mehreren stehen.';
  let head = '';
  if (R.goal === 'score') {
    const open = R.ids.map((_, i) => i).filter(rcOpen).length;
    const sim = R.sim ? `<p class="rc-simr">${R.sim.same ? '<span>Besser wird dein Team mit diesen Teilen nicht. Jeder behält, was er trägt.</span> ' + HFHGenau.html.avg({n: R.sim.n, pct: NaN}) : `<span>Score deines Teams</span> <b class="num">${rcPct(R.sim.pct * 100)}</b> ${HFHGenau.html.diff({n: R.sim.n, d: R.sim.pct, pct: R.sim.se})}`}</p>` : '';
    head = R.mode === 'team' ? `<div class="rc-sum"><span>Team · ${R.ids.length} Spieler</span>${open > 1 ? '<button type="button" class="btn small primary rc-eqall" id="rcEqAll">Alle anziehen</button>' : ''}</div>${sim}
      <p class="hint">${R.prio ? 'Kein Teil doppelt; wer oben steht, wählt zuerst.' : R.sim ? 'Kein Teil doppelt. Mehrere Verteilungen spielen dieselben Matches mit deinem Team, die beste steht hier.' : 'Kein Teil doppelt; wer am meisten davon hat, wählt zuerst.'}</p>` : `<p class="hint">${R.others ? 'Jeder bekommt seine besten Teile, auch wenn ein anderer sie trägt.' : own}</p>`;
  } else if (R.mode === 'team') {
    const gain = R.ids.reduce((a, _, i) => a + R.cfg[i].v - R.cur[i], 0), known = R.ids.every(id => rcRating(id) != null);
    const sum = R.ids.reduce((a, id) => a + (rcRating(id) || 0), 0);
    const open = R.ids.map((_, i) => i).filter(rcOpen).length;
    head = `<div class="rc-sum"><span>Team · ${R.ids.length} Spieler</span>${known ? `<b class="num">${fmt(sum)}</b><span class="rc-arr">→</span><b class="num rc-new">${fmt(sum + gain)}</b>` : ''}<small class="${rcDir(gain, 0.5)}">${rcNum(gain)}</small>${open > 1 ? '<button type="button" class="btn small primary rc-eqall" id="rcEqAll">Alle anziehen</button>' : ''}</div>
      <p class="hint">${R.prio ? 'Kein Teil doppelt; wer oben steht, wählt zuerst.' : 'Kein Teil ist doppelt vergeben. Zwei gleiche Teile mit denselben Würfen sind zwei Teile und können an zwei Spieler gehen.'}</p>`;
  } else if (!R.others) head = `<p class="hint">${own}</p>`;
  else head = '<p class="hint">Jeder Spieler bekommt seine besten Teile, auch wenn ein anderer Spieler sie schon trägt oder sie gleichzeitig für einen anderen vorgeschlagen werden. „Anziehen“ nimmt sie dem ab, der sie gerade trägt.</p>';
  return head + rcLockHtml() + `<div class="pglist">${order.map(rcCardHtml).join('')}</div>` + rcBotHtml();
}
// Locked players (06.11.2026, the owner's wish: first the most important players, then lock them for the next calculations): they
// keep their pieces and nobody else gets them. "Spieler sperren" opens the selected players; a tap locks or unlocks. The players outside
// the selection are in the bar of "Mit ausgerüsteten Teilen" (rcGearHtml), 23.12.2026.
const RC_KEEP_OPEN = {v: false};
const rcHead = id => `<span class="rh">${HFH.ART.head(ch(id))}</span><span data-noi18n>${esc(HFH.shortName(ch(id).name))}</span>`;
const rcLockBtns = ids => { const keep = rcKeep(); return ids.map(id => `<button type="button" class="rc-kc${keep.has(id) ? ' on' : ''}" data-rck="${id}" aria-pressed="${keep.has(id)}">${keep.has(id) ? IV_LOCK : ''}${rcHead(id)}</button>`).join(''); };
function rcKeepHtml() {
  const sel = rcSel(), keep = new Set([...rcKeep()].filter(id => sel.includes(id)));
  const btn = `<button type="button" class="btn small ghost rc-kbtn" id="rcKeepBtn" aria-expanded="${RC_KEEP_OPEN.v}">${IV_LOCK}<span>Spieler sperren</span></button>`;
  if (!RC_KEEP_OPEN.v) return `<div class="rc-keep">${btn}${keep.size ? `<span class="rc-keeps">${[...keep].map(id => `<span class="rc-pick rc-kp">${IV_LOCK}${rcHead(id)}<button type="button" data-rckx="${id}" aria-label="Entsperren: ${esc(ch(id).name)}">×</button></span>`).join('')}</span>` : ''}</div>`;
  const cand = sel.slice().sort((a, b) => (keep.has(b) - keep.has(a)) || ch(a).name.localeCompare(ch(b).name));
  return `<div class="rc-keep open">${btn}<p class="hint">Gesperrte behalten ihre Teile, keiner sonst bekommt sie.</p>
    <div class="rc-kl">${rcLockBtns(cand)}</div>
    <button type="button" class="btn small" id="rcKeepOk">Fertig</button></div>`;
}
// Which pieces may be handed out (23.12.2026, hub only), two tabs instead of the checkbox (06.11.2026, the user: "Auch ausgerüstete
// potentials sollen dazu agezählt werden wenn man es auswählt in einem extra reiter dafür und man soll filter machen mit den bildern der
// spieler die man im inventar hat mit potentials an die nicht davon betroffen sind"). The pictures: everybody outside the selection who
// wears pieces, a tap leaves him his (RC.keep, the same lock as "Spieler sperren").
const rcOutside = () => { const sel = rcSel(); return rcOwners().filter(id => !sel.includes(id)).sort((a, b) => ch(a).name.localeCompare(ch(b).name)); };
function rcGearHtml() {
  const l = RC.others ? rcOutside() : [], keep = rcKeep(), tab = (v, t) => `<button type="button" class="chip ${!!RC.others === !!v ? 'on' : ''}" data-rcoth="${v}" aria-pressed="${!!RC.others === !!v}">${t}</button>`;
  return `<div class="chips" role="group" aria-label="Teile">${tab(0, 'Nur Inventar')}${tab(1, 'Mit ausgerüsteten Teilen')}</div>
    <p class="hint">${RC.others ? 'Auch Teile, die andere gerade tragen.' : 'Freie Teile, und jeder darf seine eigenen behalten.'}</p>
    ${l.length ? `<div class="rc-gear" role="group" aria-label="Wer behält seine Teile?"><div class="rc-selh"><b>Wer behält seine Teile?</b> <span class="muted small" data-noi18n>${l.filter(id => keep.has(id)).length}/${l.length}</span>
      <span class="rc-qb"><button type="button" class="btn small ghost" data-rckall="1">Alle</button><button type="button" class="btn small ghost" data-rckall="0">Keiner</button></span></div>
      <div class="rc-kl">${rcLockBtns(l)}</div></div>` : ''}
    ${RC.others ? invClearHtml() : ''}`;
}
// "Wer zuerst wählt" (12.11.2026): the best total, or by priority with a list to order: by the match, by ball contacts (both from 30
// matches, rcPlay) or with the arrows
function rcOrderHtml() {
  const prio = rcByPrio(), L = rcPrio(), F = rcFacts() || [], tch = !rcAuto() && RC.by === 'touch';
  const row = (id, i) => { const c = ch(id), f = F.find(a => a.id === id);
    return `<li class="rc-pr"><span class="rc-prn">${i + 1}.</span><span class="rh">${HFH.ART.head(c)}</span><span class="rc-prtx"><span class="rc-prnm" data-noi18n>${esc(HFH.shortName(c.name))}</span>${f ? `<span class="muted small">${tch ? `<span>${pgN(f.touch)} Ballkontakte</span>` : rcPlayTxt(f)}</span>` : F.length ? '<span class="muted small">nicht im Team</span>' : ''}</span>
      <span class="rc-prb"><button type="button" class="btn small ghost" data-rcup="${id}" ${i ? '' : 'disabled'} aria-label="${esc(HFH.shortName(c.name))} nach oben">▲</button><button type="button" class="btn small ghost" data-rcdn="${id}" ${i < L.length - 1 ? '' : 'disabled'} aria-label="${esc(HFH.shortName(c.name))} nach unten">▼</button></span></li>`; };
  const by = (id, on, t) => `<button type="button" class="chip ${on ? 'on' : ''}" id="${id}" aria-pressed="${on}">${t}</button>`;
  return `<div class="rc-order"><b>Wer zuerst wählt</b>
    <div class="chips" role="group" aria-label="Wer zuerst wählt"><button type="button" class="chip ${prio ? '' : 'on'}" data-rcg="order" data-rcv="best" aria-pressed="${!prio}">Bestes Gesamtergebnis</button><button type="button" class="chip ${prio ? 'on' : ''}" data-rcg="order" data-rcv="prio" aria-pressed="${prio}">Nach Vorrang</button></div>
    <p class="hint">${prio ? 'Wer oben steht, bekommt zuerst seine besten Teile. Von selbst stehen die vorn, die bis zum Schluss spielen und am meisten Score holen.' : rcGoal() === 'score' ? 'Probiert mehrere Verteilungen in simulierten Matches deines Teams aus und nimmt die beste.' : 'Verteilt die Teile so, dass alle Ratings zusammen am höchsten sind.'}</p>
    ${prio ? `<div class="chips" role="group" aria-label="Reihenfolge">${by('rcPlayO', rcAuto(), 'Nach Spielzeit und Score ordnen')}${by('rcTouch', tch, 'Nach Ballkontakten ordnen')}</div><ol class="rc-prl">${L.map(row).join('')}</ol>` : ''}
  </div>`;
}
// most ball contacts first; selected players outside the team keep their place after them
function rcTouchOrder(l) {
  const t = new Map(l.map(f => [f.id, f.touch])), sel = rcSel(), inT = sel.filter(id => t.has(id)).sort((a, b) => t.get(b) - t.get(a));
  RC.prio = [...inT, ...rcPrio().filter(id => !t.has(id))]; RC.by = 'touch';
  return {n: inT.length, out: sel.length - inT.length};
}
// Quick choices who gets no pieces (23.12.2026, hub only; 06.11.2026, the user: "man soll aber auch die charactere die gesubbed werden und die
// die wenig punkte machen dort rausnehmen dürfen … auch der character der von dem libero gesubbed wird"). A second tap takes them back in.
const RC_LESS = {out: ['Ohne Ausgewechselte', f => f.subbed && f.end < 0.5], li: ['Ohne den vom Libero ersetzten', f => f.libero], few: ['Ohne Spieler mit wenig Punkten', f => f.share < 0.01]};
const rcLessIds = (k, l) => l.filter(RC_LESS[k][1]).map(f => f.id);
const rcLessBy = new Set(); // the ones tapped
// on: there are such players and none of them is selected
const rcLessOn = (k, l) => { const ids = rcLessIds(k, l), sel = rcSel(); return ids.length > 0 && !ids.some(id => sel.includes(id)); };
function rcLessHtml() {
  const l = rcFacts(); if (!rcTeamIds().length) return '';
  return `<div class="chips rc-less" role="group" aria-label="Spieler weglassen">${Object.keys(RC_LESS).map(k => { const n = l && rcLessIds(k, l).length, on = !!l && rcLessOn(k, l);
    return `<button type="button" class="chip ${on ? 'on' : ''}" data-rcless="${k}" aria-pressed="${on}" ${l && !n ? 'disabled' : ''}><span>${RC_LESS[k][0]}</span>${l ? ` <small data-noi18n>${n}</small>` : ''}</button>`; }).join('')}</div>`;
}
function rcHtml() {
  // "Beste Teams" has no inventory: its players wear worked-out pieces (5 rolls on Strength), not pieces you own (4.63.169)
  if (S.prof === 'best') return `<div class="picker pguide rcalc"><h2>Potential-Rechner</h2>
    <p class="botwarn attn">In „Beste Teams“ gibt es kein Inventar: Die Spieler dort tragen gerechnete Ideal-Teile, die niemand besitzt. Wechsle oben zu „Mein Account“, dann rechnet der Rechner mit deinen eigenen Teilen.</p></div>`;
  const M = HFH.MY_POTS, ids = rcByPrio() ? rcPrio() : rcSel(), owners = rcOwners(), all = rcPieces();
  const nInv = all.filter(p => p.src !== 'eq').length;
  const chip = (g, v, label, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-rcg="${g}" data-rcv="${v}" aria-pressed="${on}">${esc(label)}</button>`;
  const selHtml = ids.map(id => { const c = ch(id); return `<span class="rc-pick"><span class="rh">${HFH.ART.head(c)}</span><span data-noi18n>${esc(HFH.shortName(c.name))}</span><button type="button" data-rcdel="${id}" aria-label="Aus der Auswahl nehmen: ${esc(c.name)}">×</button></span>`; }).join('');
  return `<div class="picker pguide rcalc"><h2>Potential-Rechner</h2><div id="teamGear" data-noi18n></div>
    <div class="pg-s1"><p>Welche sechs deiner Legendary-Potentials ein Spieler tragen sollte. <span>${isOwner() ? `Die Teile kommen aus deinem Potential-Inventar im Team Coach (Scan vom ${esc(M ? M.date : '–')} und deine Änderungen): ` : 'Die Teile kommen aus deinem Potential-Inventar im Team Coach: '}${fmt(all.length)} Teile, ${fmt(nInv)} im Inventar und ${fmt(all.length - nInv)} an ${owners.length} Spielern.</span></p>
      ${rcGoal() === 'rating' ? '<p class="hint">Die Rating-Formel der Potentials ist im Spiel nachgemessen: 18 Tests an 15 Spielern, jeder auf ±2 genau. Das neue Rating ist dein Rating im Spiel minus das, was seine Teile jetzt geben, plus das, was die neuen geben. Skills, Memory und alles andere bleiben wie im Spiel.</p>' : ''}</div>
    ${all.length ? '' : '<div class="rc-empty"><p class="hint basic">Noch keine Teile. Trag deine Legendary-Teile im Team Coach unter „Potentials“ ein, dann rechnet der Potential-Rechner mit ihnen.</p><div class="row"><button class="btn small primary" id="rcToAi" type="button">Zum Team Coach</button></div></div>'}
    <div class="chips" role="group" aria-label="Modus">${chip('mode', 'single', 'Jeder für sich', RC.mode === 'single')}${chip('mode', 'team', 'Ganzes Team, kein Teil doppelt', RC.mode === 'team')}${chip('mode', 'teams', 'Teams nach Rating', RC.mode === 'teams')}</div>
    ${RC.mode === 'teams' ? `<div class="chips" role="group" aria-label="Teams">${chip('nT', '3', '3 Teams', rcNT() === 3)}${chip('nT', '2', '2 Teams (2 Siege reichen)', rcNT() === 2)}</div>
      <p class="hint">Für den Spielmodus, in dem nur das Rating zählt, keine Buffs: Jedes Team ist eine volle Aufstellung, sechs Spieler auf dem Feld und ein Libero, die Bank zählt nicht. Die besten Spieler aus deiner Auswahl kommen in die Teams, mit den Potentials, die ihnen zusammen das höchste Rating geben. Die Teams sind so verteilt, dass das schwächste möglichst stark ist${rcNT() === 2 ? '; mit 2 Teams kommt alle Stärke in die beiden, die gewinnen sollen' : ''}.</p>` : ''}
    ${RC.mode !== 'teams' ? `<div class="chips" role="group" aria-label="Ziel">${chip('goal', 'score', 'Für den Score', rcGoal() === 'score')}${chip('goal', 'rating', 'Fürs Rating', rcGoal() === 'rating')}</div>
      ${rcGoal() === 'score' ? '<p class="hint">Was im Match Punkte bringt, nach dem Potential-Guide wie im Team Coach. Für den höchsten Score und für den Schnitt sind es dieselben Teile.</p>' : ''}` : ''}
    ${rcGoal() === 'rating' ? `<div class="chips" role="group" aria-label="Sets">${Object.entries(RC_SETS).map(([k, l]) => chip('sets', k, l, RC.sets === k)).join('')}</div>
    <p class="hint">${RC.sets === 'free' ? 'Das Rating zählt alle sechs Grundwerte gleich, auch die, die ein Spieler kaum braucht. Darum liegen bei freien Sets oft Power Vibe oder Sharp Sense vorne: Ihr 4er-Set gibt +15 % Awareness (450 Rating) und dazu den festen Wert für den Set-Effekt. Für Matches ist der Potential-Guide besser.' : RC.sets === 'guide' ? 'Jeder Spieler bekommt das 4er-Set aus dem Potential-Guide und ein 2er-Set aus dessen Gruppe, mit den Teilen, die dafür das höchste Rating geben.' : 'Jeder Spieler behält seine Sets von jetzt (4er- und 2er-Set), bekommt aber die besten Teile dafür.'}</p>` : ''}
    ${rcGearHtml()}
    ${RC.mode === 'team' ? rcOrderHtml() : ''}
    <div class="rc-selh"><b>Spieler</b> <span class="muted small">${ids.length} ausgewählt</span>
      <span class="rc-qb"><button type="button" class="btn small ghost" data-rcset="team">Aktuelles Team</button><button type="button" class="btn small ghost" data-rcset="owners">Alle mit Potentials (${owners.length})</button>${RC.mode === 'teams' ? `<button type="button" class="btn small ghost" data-rcset="rated">Alle mit Rating (${rcRated().length})</button>` : ''}<button type="button" class="btn small ghost" data-rcset="none">Leeren</button></span></div>
    ${RC.mode === 'team' ? rcLessHtml() : ''}
    <div class="rc-sel">${selHtml || '<span class="muted small">Noch keiner ausgewählt.</span>'}</div>
    ${rcKeepHtml()}
    <div class="pk-top rc-add"><input class="pk-q" id="rcQ" type="search" placeholder="Spieler hinzufügen: Korai, Bokuto …" value="${esc(rcQ)}" aria-label="Spieler suchen" autocomplete="off"><div class="rc-sug" id="rcSug" role="listbox" aria-label="Treffer"></div></div>
    <button type="button" class="btn primary" id="rcGo" ${ids.length ? '' : 'disabled'}>${rcBusy ? 'Rechnet …' : 'Berechnen'}</button>
    <div id="rcOut" aria-live="polite">${rcRes && rcRes.key === rcKey() ? rcResultHtml() : (rcRes ? '<p class="hint basic">Die Auswahl hat sich geändert. Tipp auf „Berechnen“.</p>' : rcResultHtml())}</div>
  </div>`;
}
function bindRc(root) {
  window.HFHTeamGear?.mount(root.querySelector("#teamGear"));
  if (S.prof === 'best') return;            // only the note to switch profiles (4.63.169)
  const redraw = () => { root.innerHTML = '<button type="button" class="sback" id="sBack">← Aufstellung</button>' + rcHtml(); bindRc(root); const sb = $('#sBack'); if (sb) sb.addEventListener('click', () => setNav('lineup')); };
  const ta = root.querySelector('#rcToAi'); if (ta) ta.addEventListener('click', () => { AI.step = AI_ORDER.indexOf('pots'); store.set('aiStepK', 'pots'); setNav('coach'); });
  root.querySelectorAll('[data-rcg]').forEach(b => b.addEventListener('click', () => { RC[b.dataset.rcg] = b.dataset.rcv; rcSave(); redraw(); const f = root.querySelector(`[data-rcg="${b.dataset.rcg}"][data-rcv="${b.dataset.rcv}"]`); if (f) f.focus(); }));
  // drawn again with the focus where it was (a run of matches ends while something else may be focused); nothing when the page changed
  const again = sel => {
    if (!root.querySelector('.rcalc')) return; const a = document.activeElement, car = a && root.contains(a) ? a.selectionStart : null;
    const was = sel || (a && root.contains(a) ? (a.id ? '#' + a.id : [...a.attributes].filter(x => x.name.startsWith('data-rc')).map(x => `[${x.name}="${x.value}"]`).join('')) : '');
    redraw(); const f = was && root.querySelector(was); if (f) { f.focus({preventScroll: true}); if (car != null && f.setSelectionRange) f.setSelectionRange(car, car); }
  };
  // „Berechnen“ tapped while the matches for the order still run: it calculates right after them
  const goNext = () => { if (!rcGoNext) return; rcGoNext = false; const b = root.querySelector('#rcGo'); if (b) b.click(); };
  const play = (b, go) => { if (rcBusy) return; rcBusy = true; b.disabled = true; b.textContent = 'Rechnet …'; setTimeout(() => rcPlay(l => { rcBusy = false; if (l) go(l); else { again('#' + b.id); toast('Ging nicht', 'Stell zuerst ein Team auf.'); } goNext(); }), 30); };
  root.querySelectorAll('[data-rcoth]').forEach(b => b.addEventListener('click', () => { RC.others = b.dataset.rcoth === '1'; rcSave(); again(); }));
  root.querySelectorAll('[data-rckall]').forEach(b => b.addEventListener('click', () => { const k = rcKeep(), l = rcOutside(); l.forEach(id => b.dataset.rckall === '1' ? k.add(id) : k.delete(id)); RC.keep = [...k]; rcSave(); again(); }));
  bindInvClear(root, moved => { if (moved) rcRes = null; redraw(); });
  const mv = (id, d) => { const L = rcPrio(), i = L.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; RC.prio = L; RC.by = 'own'; rcSave(); redraw();
    const f = root.querySelector(`[data-${d < 0 ? 'rcup' : 'rcdn'}="${id}"]:not([disabled])`) || root.querySelector(`[data-${d < 0 ? 'rcdn' : 'rcup'}="${id}"]`); if (f) f.focus(); };
  root.querySelectorAll('[data-rcup]').forEach(b => b.addEventListener('click', () => mv(+b.dataset.rcup, -1)));
  root.querySelectorAll('[data-rcdn]').forEach(b => b.addEventListener('click', () => mv(+b.dataset.rcdn, 1)));
  const outTxt = n => n === 1 ? '1 ausgewählter Spieler ist nicht im Team, er steht dahinter.' : n ? `${n} ausgewählte Spieler sind nicht im Team, sie stehen dahinter.` : '30 Matches mit deinem Team';
  const tb = root.querySelector('#rcTouch'); if (tb) tb.addEventListener('click', () => play(tb, l => { const r = rcTouchOrder(l); rcSave(); again('#rcTouch'); toast('Nach Ballkontakten geordnet', outTxt(r.out)); }));
  const po = root.querySelector('#rcPlayO'); if (po) po.addEventListener('click', () => play(po, l => { RC.prio = []; RC.by = ''; rcSave(); again('#rcPlayO'); toast('Nach Spielzeit und Score geordnet', outTxt(rcSel().filter(id => !l.some(f => f.id === id)).length)); }));
  root.querySelectorAll('[data-rcless]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.rcless, go = l => {
      const ids = rcLessIds(k, l), sel = rcSel();
      if (rcLessOn(k, l)) { // back in, except who another quick choice that was tapped still leaves out
        rcLessBy.delete(k); const no = [...rcLessBy].filter(x => rcLessOn(x, l)).flatMap(x => rcLessIds(x, l)), add = ids.filter(id => !no.includes(id)); RC.sel = [...sel, ...(add.length ? add : ids)];
      } else { rcLessBy.add(k); RC.sel = sel.filter(id => !ids.includes(id)); }
      rcSave(); again(`[data-rcless="${k}"]`);
    };
    const l = rcFacts(); if (l) go(l); else play(b, go);
  }));
  // "Nach Vorrang" without the numbers of this lineup (just chosen, or the lineup changed): run the matches by itself
  if (rcByPrio() && !rcFacts() && !rcBusy && rcPlayBad !== rcLineup() && rcTeamIds().length) { rcBusy = true; setTimeout(() => rcPlay(() => { rcBusy = false; again(); goNext(); }), 30); }
  root.querySelectorAll('[data-rcset]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.rcset; rcLessBy.clear(); RC.sel = k === 'team' ? rcTeamIds() : k === 'owners' ? rcOwners() : k === 'rated' ? rcRated() : []; rcSave(); redraw(); }));
  root.querySelectorAll('[data-rcdel]').forEach(b => b.addEventListener('click', () => { RC.sel = rcSel().filter(id => id !== +b.dataset.rcdel); rcSave(); redraw(); }));
  const kb = root.querySelector('#rcKeepBtn'); if (kb) kb.addEventListener('click', () => { RC_KEEP_OPEN.v = !RC_KEEP_OPEN.v; redraw(); const f = root.querySelector('#rcKeepBtn'); if (f) f.focus(); });
  const ko = root.querySelector('#rcKeepOk'); if (ko) ko.addEventListener('click', () => { RC_KEEP_OPEN.v = false; redraw(); const f = root.querySelector('#rcKeepBtn'); if (f) f.focus(); });
  root.querySelectorAll('[data-rck]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.rck, k = rcKeep(); if (k.has(id)) k.delete(id); else k.add(id); RC.keep = [...k]; rcSave(); redraw();
    const f = root.querySelector(`[data-rck="${id}"]`); if (f) f.focus();
  }));
  root.querySelectorAll('[data-rckx]').forEach(b => b.addEventListener('click', () => { RC.keep = [...rcKeep()].filter(id => id !== +b.dataset.rckx); rcSave(); redraw(); const f = root.querySelector('#rcKeepBtn'); if (f) f.focus(); }));
  const q = root.querySelector('#rcQ'), sug = root.querySelector('#rcSug');
  const drawSug = () => {
    const t = rcQ.trim(); if (!t) { sug.innerHTML = ''; return; }
    const have = new Set(rcSel()), own = new Set(rcOwners());
    const hits = vChars().filter(c => !have.has(c.id) && matchQ(c, t)).sort((a, b) => (own.has(b.id) - own.has(a.id)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || a.name.localeCompare(b.name)).slice(0, 8);
    sug.innerHTML = hits.map(c => `<button type="button" role="option" data-rcadd="${c.id}"><span class="rh">${HFH.ART.head(c)}</span><span data-noi18n>${esc(c.name)}</span><small>${c.rarity}${own.has(c.id) ? ' · hat Potentials' : ''}</small></button>`).join('') || '<span class="muted small">Keine Treffer.</span>';
    sug.querySelectorAll('[data-rcadd]').forEach(b => b.addEventListener('click', () => { RC.sel = [...rcSel(), +b.dataset.rcadd]; rcQ = ''; rcSave(); redraw(); const n = root.querySelector('#rcQ'); if (n) n.focus(); }));
  };
  q.addEventListener('input', e => { rcQ = e.target.value; drawSug(); });
  drawSug();
  root.querySelector('#rcGo').addEventListener('click', () => {
    const b = root.querySelector('#rcGo'); b.textContent = 'Rechnet …'; b.disabled = true; if (rcBusy) { rcGoNext = true; return; } rcBusy = true;
    const go = done => { try { if (!done) rcCompute(); } finally { rcBusy = rcGoNext = false; } if (!root.querySelector('.rcalc')) return; redraw(); const o = root.querySelector('#rcOut'); if (o) o.scrollIntoView({behavior: 'smooth', block: 'nearest'}); };
    // "Bestes Gesamtergebnis" for the score is played (rcBest); the order by the match is one of the ways it tries
    const best = RC.mode === 'team' && rcGoal() === 'score' && !rcByPrio(), next = best ? () => { rcBest(() => go(true)).catch(() => go()); } : () => go();
    setTimeout(() => (best || rcByPrio()) && !rcFacts() && rcPlayBad !== rcLineup() && rcTeamIds().length ? rcPlay(next) : next(), 30);
  });
  bindRcOut(root);
}
// the rating fields in the results: a new rating in the game only changes the numbers, no new calculation
function bindRcOut(root) {
  const out = root.querySelector('#rcOut'); if (!out) return;
  out.querySelectorAll('[data-rceq]').forEach(b => b.addEventListener('click', () => rcEquipIdx([+b.dataset.rceq], root)));
  const ea = out.querySelector('#rcEqAll'); if (ea) ea.addEventListener('click', () => rcEquipIdx(rcRes.ids.map((_, i) => i).filter(rcOpen), root));
  const rb = out.querySelector('#rcBot'); if (rb) rb.addEventListener('click', () => {
    const o = rcBotJson(); if (!o || !o.players.length) { toast('Nichts zu kopieren'); return; }
    const txt = JSON.stringify(o);
    navigator.clipboard.writeText(txt).then(() => toast('Für den Bot kopiert', `${o.players.length} Spieler · im Bot „n“`), () => {
      // no clipboard (some browsers in a frame): show the text to copy by hand
      const ta = document.createElement('textarea'); ta.className = 'io field'; ta.value = txt; ta.readOnly = true; rb.parentNode.after(ta); ta.select(); toast('Text markiert – mit Strg+C kopieren');
    });
  });
  const ld = out.querySelector('.rc-lock'); if (ld) ld.addEventListener('toggle', () => { RC_LOCK_OPEN.v = ld.open; });
  const la = out.querySelector('#rcLockAll'); if (la) la.addEventListener('click', () => {
    const L = rcLockList().filter(x => !x.lock); L.forEach(x => invLock(x.p.uid));
    RC_LOCK_OPEN.v = true; out.innerHTML = rcResultHtml(); bindRcOut(root);
    const f = out.querySelector('.rc-lock summary'); if (f) f.focus({preventScroll: true});
    toast(L.length === 1 ? '1 Teil gesperrt' : `${L.length} Teile gesperrt`, 'Sperr sie auch im Spiel.');
  });
  out.querySelectorAll('[data-rcr]').forEach(inp => inp.addEventListener('change', e => {
    const id = +inp.dataset.rcr, v = e.target.value.trim(); if (v === '') delete RC.rat[id]; else RC.rat[id] = Math.max(0, Math.round(+v) || 0); rcSave();
    if (rcRes && rcRes.mode === 'teams' && !rcRes.ids.includes(id)) return;
    const open = [...out.querySelectorAll('details[open] [data-rcr]')].map(x => x.dataset.rcr);
    out.innerHTML = rcResultHtml(); out.querySelectorAll('[data-rcr]').forEach(x => { if (open.includes(x.dataset.rcr)) x.closest('details').open = true; });
    const f = out.querySelector(`[data-rcr="${id}"]`); if (f) f.focus();
    bindRcOut(root);
  }));
}
//~X_UI.55
// who stands on the court right before the subs after rally r: the starters, then every earlier sub in time order. A sub
// that cannot happen (its player is not on the court, or the new one already plays) changes nothing, like in the engine,
// which also lets subs that bring back a player still on the court go last within one break.
function subOnBefore(T, r) {
  const on = new Set(Object.values(T.slots).filter(Boolean).map(p => p.id));
  const subs = (T.subs || []).map((x, j) => ({x, j, r: +x.afterRally || 1})).filter(o => o.r < r);
  for (const rr of [...new Set(subs.map(o => o.r))].sort((a, b) => a - b)) {
    const g = subs.filter(o => o.r === rr).sort((a, b) => (on.has(+a.x.in) ? 1 : 0) - (on.has(+b.x.in) ? 1 : 0) || a.j - b.j);
    for (const {x} of g) { const o = +x.out, n = +x.in; if (o && n && on.has(o) && !on.has(n)) { on.delete(o); on.add(n); } }
  }
  return on;
}
function subLists(T, i) {
  const subs = T.subs || [], s = subs[i] || {}, r = +s.afterRally || 1;
  const all = Object.values(T.slots).filter(Boolean).concat(T.bench.filter(Boolean), T.libero ? [T.libero] : []);
  const busy = new Set(); subs.forEach((x, j) => { if (j !== i && (+x.afterRally || 1) === r) { if (x.out) busy.add(+x.out); if (x.in) busy.add(+x.in); } });
  // who can go out: whoever stands on the court at that time; who can come in: whoever does not (the bench, and players
  // taken off before). A player brought in earlier cannot come in again before he went out.
  // 19.11.2026: the libero of that time can go out too, only for a libero from the bench; a bench libero comes in only for him
  let curLi = T.libero ? T.libero.id : null;
  for (const x of subs.map((x, j) => ({x, j, r: +x.afterRally || 1})).filter(o => o.r < r).sort((a, b) => a.r - b.r || a.j - b.j).map(o => o.x)) if (curLi && +x.out === curLi && x.in) curLi = +x.in;
  const on = subOnBefore(T, r); if (curLi) on.add(curLi);
  const isLi = id => ch(id) && ch(id).pos === 'Li', liOut = curLi && +s.out === curLi;
  const outs = all.filter(p => on.has(p.id) && !busy.has(p.id) && p.id !== +s.in);
  const ins = all.filter(p => !on.has(p.id) && !busy.has(p.id) && p.id !== +s.out && (liOut ? isLi(p.id) : !isLi(p.id)));
  return {outs, ins, busy, on, r};
}
// warnings on one sub: a player in two subs of the same break, or a sub that cannot happen at that time
function subDupHtml(T, s, L) {
  const nm = id => esc(HFH.shortName(ch(+id).name)), msg = [];
  for (const id of [s.out, s.in]) if (id && ch(+id) && L.busy.has(+id)) msg.push(`${nm(id)} ist in Rallye ${L.r} schon in einem anderen Wechsel.`);
  if (s.out && ch(+s.out) && !L.busy.has(+s.out) && !L.on.has(+s.out)) msg.push(`${nm(s.out)} steht nach Rallye ${L.r} nicht auf dem Feld, dieser Wechsel passiert nicht.`);
  if (s.in && ch(+s.in) && !L.busy.has(+s.in) && L.on.has(+s.in)) msg.push(`${nm(s.in)} steht nach Rallye ${L.r} schon auf dem Feld, dieser Wechsel passiert nicht.`);
  return msg.length ? `<p class="hint warn sb-dup">${msg.map(t => `<span>${t}</span>`).join(' ')}</p>` : '';
}
function subCardHtml(i, f, id) {
  const c = id && ch(+id), open = !!(subPick && subPick.i === i && subPick.f === f);
  return `<button type="button" class="sbp ${f}${c ? ' r-' + c.rarity.toLowerCase() : ' empty'}${open ? ' on' : ''}" data-sbp="${i}" data-f="${f}" aria-expanded="${open}" ${c ? `style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}"` : ''}>
      <span class="sbp-k">${f === 'out' ? 'Raus' : 'Rein'}</span>
      <span class="art sbp-art">${c ? `<span class="sbp-in">${HFH.ART.half(c)}</span>` : `<span class="sbp-plus">${PLUS}</span>`}</span>
      <i class="sbp-dir" aria-hidden="true">${f === 'out' ? '▼' : '▲'}</i>
      <span class="sbp-nm" data-noi18n>${c ? esc(HFH.shortName(c.name)) : '–'}</span></button>`;
}
function subRowHtml(T, s, i) {
  const L = subLists(T, i), r = L.r;
  const pick = subPick && subPick.i === i ? (subPick.f === 'out' ? L.outs : L.ins) : null;
  return `<div class="sbrow${pick ? ' open' : ''}">
      <div class="sbr-r"><span>Nach Rallye</span><div class="sbr-n"><button type="button" data-sbm="${i}" aria-label="Eine Rallye früher" ${r <= 1 ? 'disabled' : ''}>−</button><input type="number" min="1" max="60" inputmode="numeric" data-sbr="${i}" value="${r}" aria-label="Nach Rallye"><button type="button" data-sbpl="${i}" aria-label="Eine Rallye später" ${r >= 60 ? 'disabled' : ''}>+</button></div></div>
      <div class="sbr-cards">${subCardHtml(i, 'out', s.out)}<span class="sbp-sw" aria-hidden="true">⇄</span>${subCardHtml(i, 'in', s.in)}</div>
      <button type="button" class="btn small ghost sbr-x" data-sbd="${i}" aria-label="Wechsel entfernen">✕</button>
      ${subDupHtml(T, s, L)}
      ${pick ? `<div class="sbp-pick" role="group" aria-label="${subPick.f === 'out' ? 'Wer geht raus?' : 'Wer kommt rein?'}">${pick.map(p => { const c = ch(p.id); return `<button type="button" class="sbp-o r-${c.rarity.toLowerCase()}${+s[subPick.f] === p.id ? ' on' : ''}" data-sbc="${i}" data-f="${subPick.f}" data-id="${p.id}" aria-pressed="${+s[subPick.f] === p.id}" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}"><span class="art sbp-art">${HFH.ART.half(c)}</span><span class="sbp-nm" data-noi18n>${esc(HFH.shortName(c.name))}</span><small>${c.pos}</small></button>`; }).join('') || '<p class="muted small">Keiner frei.</p>'}</div>` : ''}
    </div>`;
}
function subsEditorHtml(T) {
  const subs = T.subs || [];
  return `<div class="sc-h"><h3>Wechsel (${subs.length}/4)</h3><div class="sbe-tools"><button type="button" class="btn small" id="sbeAdd" ${subs.length >= 4 ? 'disabled' : ''}>+ Wechsel</button></div></div>
    <div class="sbe">${subs.map((s, i) => subRowHtml(T, s, i)).join('') || '<p class="muted small">Keine Wechsel geplant.</p>'}</div>
    ${subWarnHtml(T)}
    ${HFH.shirabuNote(T, S.cc)}`;
}
// up(focus): save and draw the page again, then focus that control
function bindSubsEditor(root, T, up) {
  const subs = () => (T.subs = T.subs || []);
  const add = root.querySelector('#sbeAdd'); if (add) add.addEventListener('click', () => { if (subs().length < 4) subs().push({afterRally: 1, out: null, in: null}); const i = subs().length - 1; subPick = {i, f: 'out'}; up(`[data-sbp="${i}"][data-f="out"]`); });
  root.querySelectorAll('[data-sbd]').forEach(b => b.addEventListener('click', () => { subs().splice(+b.dataset.sbd, 1); subPick = null; up('#sbeAdd'); }));
  root.querySelectorAll('[data-sbr]').forEach(inp => inp.addEventListener('change', e => { const i = +inp.dataset.sbr; if (subs()[i]) subs()[i].afterRally = Math.max(1, Math.min(60, Math.round(+e.target.value) || 1)); up(`[data-sbr="${i}"]`); }));
  root.querySelectorAll('[data-sbm], [data-sbpl]').forEach(b => b.addEventListener('click', () => { const dn = b.dataset.sbm != null, i = +(dn ? b.dataset.sbm : b.dataset.sbpl), x = subs()[i]; if (!x) return; x.afterRally = Math.max(1, Math.min(60, (+x.afterRally || 1) + (dn ? -1 : 1))); up(`[data-${dn ? 'sbm' : 'sbpl'}="${i}"]`); }));
  // the chooser opens under its row and comes into view
  const showPick = () => { const pk = document.querySelector('.sbp-pick'); if (pk) pk.scrollIntoView({block: 'nearest', behavior: 'smooth'}); };
  root.querySelectorAll('[data-sbp]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.sbp, f = b.dataset.f; subPick = subPick && subPick.i === i && subPick.f === f ? null : {i, f}; up(subPick ? `[data-sbc="${i}"]` : `[data-sbp="${i}"][data-f="${f}"]`); showPick(); }));
  root.querySelectorAll('[data-sbc]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.sbc, f = b.dataset.f, x = subs()[i]; if (!x) return;
    x[f] = +b.dataset.id;
    // after "raus", choose who comes in
    subPick = f === 'out' && !x.in ? {i, f: 'in'} : null;
    up(subPick ? `[data-sbc="${i}"]` : `[data-sbp="${i}"][data-f="${f}"]`); showPick();
  }));
}
// warnings for the sub plan: who stays behind the libero, two players of the libero's role at the back
function subWarnHtml(T) {
  // the starter the libero stands in for at kick-off; whoever is subbed in for him stays behind the libero (the game, 4.36.3)
  const covered = liberoOn(T) ? [5, 6].map(i => T.slots[i]).find(p => p && ch(p.id) && ch(p.id).pos === (T.liberoFor || 'MB')) : null;
  const behind = covered && S.cc.subBehindLibero !== false ? (T.subs || []).filter(x => +x.out === covered.id && x.in && ch(+x.in) && (ch(+x.in).pos === (T.liberoFor || 'MB') || S.cc.subBehindLiberoOtherRole)) : [];
  const libWarn = behind.length ? `<p class="hint warn">Achtung: ${esc(HFH.shortName(ch(covered.id).name))} wird beim Anpfiff vom Libero vertreten. Wer für ihn reinkommt (${esc(behind.map(x => HFH.shortName(ch(+x.in).name)).join(', '))}), bleibt hinter dem Libero und spielt erst, wenn der Libero auf Position 4 oder 1 muss, also nur nach der Rotation, wenn der erste Punkt verloren ging.</p>` : '';
  // after the subs two players of the libero's role stand at the back (5 and 6): the libero covers only one of them
  const endAt = s => { let id = T.slots[s] && T.slots[s].id; for (const x of (T.subs || []).slice().sort((a, b) => (a.afterRally || 1) - (b.afterRally || 1))) if (id && +x.out === id && x.in) id = +x.in; return id ? ch(id) : null; };
  const back2 = liberoOn(T) && !covered ? [endAt(5), endAt(6)] : [];
  const tieWarn = back2.length && back2.every(c => c && c.pos === (T.liberoFor || 'MB')) ? `<p class="hint warn">Achtung: Nach den Wechseln stehen ${esc(HFH.shortName(back2[0].name))} (Position 5) und ${esc(HFH.shortName(back2[1].name))} (Position 6) hinten, beide ${esc(T.liberoFor || 'MB')}. Der Libero vertritt nur einen davon, ${['5', '6'].includes(String(S.cc.liberoSlotFirst)) ? `im Simulator den auf Position ${S.cc.liberoSlotFirst} (einstellbar unter Regeln → Weitere Annahmen). Im Spiel vertritt er den mit dem kleineren Receive-Wert.` : 'wie im Spiel den mit dem kleineren Receive-Wert (einstellbar unter Regeln → Weitere Annahmen).'}</p>` : '';
  return libWarn + tieWarn;
}
//~X_UI.56
const PLAN_TABS = [['subs', 'Wechsel'], ['attack', 'Angriff']];
function openPlan$x(tab) { if (S.modal) closeModal(); if (qsOpen) closeQs(true); if (coachOpen) closeCoach(true); if (gwOpen) closeGW(true); if (subsOpen) subsMenu(false, true); if (tab) planTab = tab; planOpen = true; subPick = null; apick = null; renderPlanWin(true); }
//~X_UI.57
function planSubsHtml(T) {
  return `<section class="scard">${subsEditorHtml(T)}</section>`;
}
//~X_UI.58
function apCardHtml(key, label, id, empty, lab) {
  const c = id && ch(+id), open = apick === key;
  return `<button type="button" class="sbp ap${c ? ' r-' + c.rarity.toLowerCase() : ' empty'}${open ? ' on' : ''}" id="ap-${key}" data-ap="${key}" aria-expanded="${open}" aria-labelledby="${lab} ap-${key}" ${c ? `style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}"` : ''}>
      ${label ? `<span class="sbp-k" data-noi18n>${label}</span>` : ''}
      <span class="art sbp-art">${c ? `<span class="sbp-in">${HFH.ART.half(c)}</span>` : `<span class="sbp-plus">${PLUS}</span>`}</span>
      <span class="sbp-nm"${c ? ' data-noi18n' : ''}>${c ? esc(HFH.shortName(c.name)) : empty}</span></button>`;
}
function apPickHtml(key, list, val, empty, lab) {
  return `<div class="sbp-pick ap-pick" role="group" aria-labelledby="${lab}">
      <button type="button" class="sbp-o none${val ? '' : ' on'}" data-apc="${key}" data-id="" aria-pressed="${!val}"><span class="art sbp-art"></span><span class="sbp-nm">${empty}</span></button>
      ${list.map(p => { const c = ch(p.id), on = +val === p.id; return `<button type="button" class="sbp-o r-${c.rarity.toLowerCase()}${on ? ' on' : ''}" data-apc="${key}" data-id="${p.id}" aria-pressed="${on}" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}"><span class="art sbp-art">${HFH.ART.half(c)}</span><span class="sbp-nm" data-noi18n>${esc(HFH.shortName(c.name))}</span><small>${c.pos}</small></button>`; }).join('')}
    </div>`;
}
//~X_UI.59
const openNumHtml = () => `<label class="ap-num"><span>Spike Nr.</span><input type="number" id="openNum" min="1" max="${OPEN_MAX}" inputmode="numeric" placeholder="8"></label>`;
const openNumSet = v => { v = Math.round(+v); if (!(v >= 1 && v <= OPEN_MAX)) return false; openExtra = v - 1; apick = 'open' + openExtra; return true; };
function planAttackHtml(T, all) {
  const court = Object.values(T.slots).filter(Boolean), bench = T.bench.filter(Boolean), both = court.concat(bench);
  const outs = court.concat(bench.filter(b => (T.subs || []).some(s => +s.in === b.id)));
  const open = (T.opening || []), prio = (T.priority || []);
  const noSLi = both.filter(p => !['S', 'Li'].includes(ch(p.id).pos)), noLi = both.filter(p => ch(p.id).pos !== 'Li');
  // per group: who can be chosen and the choice "nobody fixed"
  const LIST = {open: [outs, 'frei'], rest: [noSLi, 'wie bei „Wer greift an?“'], lead: [noLi.filter(p => canLeadBlock(T, p.id)), 'Wie im Spiel (Auto)'], fin: [noSLi, 'keiner'], prio: [both, '–']};
  // the stored player, as long as he can still be chosen there (like the old lists, which then showed the "nobody" choice)
  const valOf = k => { const m = /^(open|prio)(\d+)$/.exec(k), v = m ? (m[1] === 'open' ? open : prio)[+m[2]] : {rest: T.attackRest, lead: T.blockLead, fin: T.finisher}[k]; return v && LIST[k.replace(/\d+$/, '')][0].some(p => p.id === +v) ? +v : null; };
  const pick = keys => { if (!keys.includes(apick)) return ''; const g = apick.replace(/\d+$/, ''); return apPickHtml(apick, LIST[g][0], valOf(apick), LIST[g][1], 'apl-' + g); };
  const openKeys = openIdx(T).map(i => 'open' + i), prioKeys = [0, 1, 2, 3].map(i => 'prio' + i);
  const one = (k, label, empty, cls) => `<div class="apf${cls}"><span class="apf-l" id="apl-${k}">${label}</span>${apCardHtml(k, '', valOf(k), empty, 'apl-' + k)}</div>`;
  return `<section class="scard">
    <h3>Erster Punkt</h3>
    <label class="check"><input type="checkbox" id="concede1" ${T.concedeFirst ? 'checked' : ''}> Ersten Punkt abgeben (Aufschlag-Trick)</label>
    <div class="fields wide" id="concedeKf" ${T.concedeFirst ? '' : 'hidden'}><label class="field"><span>Eigene Spikes in Rallye 1</span><select id="concedeK">${[['rand', 'Zufall (0, 1 oder 2)'], [0, '0: der Gegner punktet sofort'], [1, '1'], [2, '2: das Maximum']].map(([v, l]) => `<option value="${v}" ${String([0, 1, 2].includes(T.concedeSpikes) ? T.concedeSpikes : 'rand') === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    </section>
    <section class="scard">
    <h3>Angriff</h3>
    <div class="fields wide">
      <label class="field"><span>Wer greift an?</span><select id="apol"><option value="smart" ${T.attackPolicy !== 'priority' && T.attackPolicy !== 'best' ? 'selected' : ''}>Wie im Spiel (Auto)</option><option value="best" ${T.attackPolicy === 'best' ? 'selected' : ''}>Stärkster Angriff gerade (eigene Wahl)</option><option value="priority" ${T.attackPolicy === 'priority' ? 'selected' : ''}>Feste Reihenfolge</option></select></label>
    </div>
    <div class="apg"><span class="apf-l" id="apl-open">Spikes im Match</span><div class="ap-row">${openKeys.map(k => { const i = +k.slice(4); return apCardHtml(k, `${i + 1}.`, open[i], 'frei', 'apl-open'); }).join('')}</div>${openNumHtml()}</div>
    ${pick(openKeys)}
    <div class="ap-row ap-one">
      ${one('rest', 'Danach greift immer an', 'Auto', all ? '' : advCls(!!T.attackRest))}
      ${one('lead', 'Den Block führt immer an', 'Auto', all ? '' : advCls(!!T.blockLead))}
      ${one('fin', 'Punktmacher', 'keiner', '')}
      <label class="field apf-p"><span>Er macht unseren</span><select id="finP" ${T.finisher ? '' : 'disabled'}>${[1, 2, 3].map(n => `<option value="${n}" ${!FIN_MODES.includes(T.finishPoint) && (+T.finishPoint || 1) === n ? 'selected' : ''}>${n}. Punkt</option>`).join('')}<option value="first" ${T.finishPoint === 'first' ? 'selected' : ''}>Punkt, sobald er auf dem Feld ist (einmal)</option><option value="court" ${T.finishPoint === 'court' ? 'selected' : ''}>Punkt immer, solange er auf dem Feld ist</option></select></label>
    </div>
    ${pick(['rest', 'lead', 'fin'])}
    <p class="hint basic">Punktmacher: fast nur für Tanaka (SSR) gedacht. Sein R4 gibt dem ganzen Team +40 % Power ATK, sobald er mit seinem Ult (oder danach) einen Spike-Punkt macht.</p>
    ${T.attackPolicy === 'priority' ? `<div class="apg"><span class="apf-l" id="apl-prio">Feste Reihenfolge</span><div class="ap-row">${prioKeys.map((k, i) => apCardHtml(k, `${i + 1}.`, prio[i], '–', 'apl-prio')).join('')}</div></div>${pick(prioKeys)}` : ''}
    </section>`;
}
// draw the window again; the panel keeps its scroll position, the given control (or the open tab) gets the focus
function renderPlanWin$x(first, focusSel) {
  const el = $('#pmodal'); if (!planOpen || planBusy) return;
  planBusy = true;
  // a focused input fires its change event on blur; let that happen before the window is rebuilt
  const act = document.activeElement; if (act && el.contains(act) && act.blur && !focusSel) act.blur();
  const old = el.querySelector('.pm-body'), keep = old && !first ? old.scrollTop : 0, T = S.team, n = (T.subs || []).length;
  el.innerHTML = `<div class="pm-back"><div class="pm-box pw-box" role="dialog" aria-modal="true" aria-labelledby="pwT">
    <div class="pm-head"><h2 id="pwT">Wechsel & Angriff</h2><button class="pm-x" type="button" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>
    <div class="pw-tabs" role="tablist" aria-label="Wechsel & Angriff">${PLAN_TABS.map(([k, l]) => `<button type="button" role="tab" id="pwTab-${k}" aria-selected="${planTab === k}" aria-controls="pwPanel" tabindex="${planTab === k ? 0 : -1}" data-pwt="${k}"><span>${l}</span>${k === 'subs' ? `<b data-noi18n>${n}/4</b>` : k === 'attack' && T.concedeFirst ? '<i class="pw-dot" aria-hidden="true"></i>' : ''}</button>`).join('')}</div>
    <div class="pm-body pw-body" id="pwPanel" role="tabpanel" aria-labelledby="pwTab-${planTab}">${planTab === 'attack' ? planAttackHtml(T) : planSubsHtml(T)}</div>
    <div class="pm-foot"><button class="tb go pm-done" type="button">Fertig</button></div></div></div>`;
  const body = el.querySelector('.pm-body'); body.scrollTop = keep;
  el.querySelector('.pm-x').addEventListener('click', () => closePlan());
  el.querySelector('.pm-done').addEventListener('click', () => closePlan());
  el.querySelector('.pm-back').addEventListener('mousedown', e => { if (e.target === e.currentTarget) closePlan(); });
  const tabs = [...el.querySelectorAll('[data-pwt]')], go = k => { planTab = k; store.set('planTab', k); subPick = null; apick = null; planBusy = false; renderPlanWin(false, `#pwTab-${k}`); };
  tabs.forEach(b => b.addEventListener('click', () => go(b.dataset.pwt)));
  el.querySelector('.pw-tabs').addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement); if (i < 0) return;
    const j = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i + tabs.length - 1) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (j >= 0) { e.preventDefault(); go(tabs[j].dataset.pwt); }
  });
  bindPlanWin(body, T);
  const app = $('#app'); if (app) app.inert = true;
  document.body.classList.add('noscroll');
  planBusy = false;
  const f = (focusSel && el.querySelector(focusSel)) || (first ? el.querySelector(`#pwTab-${planTab}`) : null);
  if (f) f.focus({preventScroll: !first});
}
function bindPlanWin(root, T) {
  // a change that shows or hides fields draws the window again; the court follows every change (rating, subs count)
  const re = sel => { save(); renderCourt(); renderPlanWin(false, sel); }, keep = () => { save(); renderCourt(); };
  bindPlanAttack(root, T, re, keep);
  bindSubsEditor(root, T, sel => re(sel));
}
// the attack settings (plan window, tab Angriff, and the Team Coach's step Angriff): re(sel) draws again with the focus on sel,
// keep() saves and updates the court
function bindPlanAttack(root, T, re, keep) {
  const q = sel => root.querySelector(sel);
  const on = (sel, f, redraw) => { const x = q(sel); if (x) x.addEventListener('change', e => { f(e.target); redraw ? re(sel) : keep(); }); };
  on('#apol', t => { T.attackPolicy = t.value; apick = null; }, true);
  { const x = q('#openNum'); if (x) x.addEventListener('change', e => { if (openNumSet(e.target.value)) re(`[data-ap="open${openExtra}"]`); }); }
  on('#finP', t => { T.finishPoint = FIN_MODES.includes(t.value) ? t.value : +t.value || 1; });
  on('#concede1', t => { T.concedeFirst = t.checked; }, true);
  on('#concedeK', t => { const v = t.value; T.concedeSpikes = v === 'rand' ? 'rand' : +v; });
  // the pictures: a card opens its chooser (a second tap closes it), a choice sets the player and closes it
  const showPick = () => { const pk = document.querySelector('.ap-pick'); if (pk) pk.scrollIntoView({block: 'nearest', behavior: 'smooth'}); };
  root.querySelectorAll('[data-ap]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.ap; apick = apick === k ? null : k; re(apick ? `[data-apc="${k}"][aria-pressed="true"]` : `[data-ap="${k}"]`); showPick(); }));
  root.querySelectorAll('[data-apc]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.apc, id = b.dataset.id ? +b.dataset.id : null, m = /^(open|prio)(\d+)$/.exec(k);
    if (m && m[1] === 'open') { T.opening = (T.opening || []).slice(0, OPEN_MAX); T.opening[+m[2]] = id; openExtra = null; }
    else if (m) { T.priority = T.priority || []; T.priority[+m[2]] = id; }
    else if (k === 'rest') T.attackRest = id;
    else if (k === 'lead') T.blockLead = id;
    else if (k === 'fin') T.finisher = id;
    apick = null; re(`[data-ap="${k}"]`);
  }));
}
//~X_UI.60
function qsHtml(T) {
  const st = qsState(T), on = !!T.concedeFirst, fp = st.val.fin && FIN_MODES.includes(T.finishPoint) ? T.finishPoint : [2, 3].includes(+T.finishPoint) && st.val.fin ? +T.finishPoint : 1;
  const one = (k, label) => `<div class="apf"><span class="apf-l" id="apl-${k}">${label}</span>${apCardHtml(k, '', st.val[k], 'Auto', 'apl-' + k)}</div>`;
  const openKeys = openIdx(T).map(i => 'open' + i);
  return `<section class="scard">
      <button type="button" class="qs-sw" id="qsConcede" role="switch" aria-checked="${on}"><span class="sp-tg${on ? ' on' : ''}" aria-hidden="true"></span><span class="qs-swl"><b>Ersten Punkt immer abgeben</b><small>Aufschlag-Trick: Der erste Punkt geht an den Gegner.</small></span></button>
    </section>
    <section class="scard">
      <div class="apg"><span class="apf-l" id="apl-open">Spikes im Match</span><div class="ap-row">${openKeys.map(k => apCardHtml(k, `${+k.slice(4) + 1}.`, st.val[k], 'frei', 'apl-open')).join('')}</div>${openNumHtml()}</div>
      ${openKeys.includes(apick) ? apPickHtml(apick, st.list[apick], st.val[apick], 'frei', 'apl-open') : ''}
      <div class="ap-row ap-one qs-row">${one('fin', fp === 1 ? 'Ersten Punkt macht' : fp === 2 ? '2. Punkt macht' : fp === 3 ? '3. Punkt macht' : fp === 'first' ? 'Punktet, sobald auf dem Feld' : 'Punktet immer auf dem Feld')}${one('lead', 'Block-Anführer immer')}${one('rest', 'Spikt immer')}</div>
      ${st.list[apick] && !openKeys.includes(apick) ? apPickHtml(apick, st.list[apick], st.val[apick], 'Auto', 'apl-' + apick) : ''}
      <p class="hint basic">Auto und frei: Das Spiel wählt selbst. Dieselben Felder stehen unter „Wechsel“ im „Wechsel-Plan“, dort auch die Wechsel.</p>
      <p class="hint basic">Punktmacher: fast nur für Tanaka (SSR) gedacht. Sein R4 gibt dem ganzen Team +40 % Power ATK, sobald er mit seinem Ult (oder danach) einen Spike-Punkt macht.</p>
    </section>`;
}
function openQs$x() { if (S.modal) closeModal(); if (planOpen) closePlan(true); if (coachOpen) closeCoach(true); if (gwOpen) closeGW(true); if (subsOpen) subsMenu(false, true); qsOpen = true; apick = null; openExtra = null; renderQs(true); }
//~X_UI.61
function renderQs$x(first, focusSel) {
  const el = $('#pmodal'); if (!qsOpen || qsBusy) return;
  qsBusy = true;
  const old = el.querySelector('.pm-body'), keep = old && !first ? old.scrollTop : 0, T = S.team;
  el.innerHTML = `<div class="pm-back"><div class="pm-box pw-box qs-box" role="dialog" aria-modal="true" aria-labelledby="qsT">
    <div class="pm-head"><h2 id="qsT">Match-Einstellungen</h2><button class="pm-x" type="button" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg></button></div>
    <div class="pm-body pw-body">${qsHtml(T)}</div>
    <div class="pm-foot"><button class="tb go pm-done" type="button">Fertig</button></div></div></div>`;
  const body = el.querySelector('.pm-body'); body.scrollTop = keep;
  el.querySelector('.pm-x').addEventListener('click', () => closeQs());
  el.querySelector('.pm-done').addEventListener('click', () => closeQs());
  el.querySelector('.pm-back').addEventListener('mousedown', e => { if (e.target === e.currentTarget) closeQs(); });
  const re = sel => { save(); renderCourt(); qsBusy = false; renderQs(false, sel); };
  body.querySelector('#qsConcede').addEventListener('click', () => { T.concedeFirst = !T.concedeFirst; re('#qsConcede'); });
  { const x = body.querySelector('#openNum'); if (x) x.addEventListener('change', e => { if (openNumSet(e.target.value)) re(`[data-ap="open${openExtra}"]`); }); }
  // the pictures like in the plan window: a card opens its chooser (a second tap closes it), a choice sets the player
  body.querySelectorAll('[data-ap]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.ap; apick = apick === k ? null : k; re(apick ? `[data-apc="${k}"][aria-pressed="true"]` : `[data-ap="${k}"]`); const pk = el.querySelector('.ap-pick'); if (pk) pk.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }));
  body.querySelectorAll('[data-apc]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.apc, id = b.dataset.id ? +b.dataset.id : null;
    const m = /^open(\d+)$/.exec(k);
    if (m) { T.opening = (T.opening || []).slice(0, OPEN_MAX); T.opening[+m[1]] = id; openExtra = null; }
    else if (k === 'fin') { T.finisher = id; if (id && !FIN_MODES.includes(T.finishPoint)) T.finishPoint = 1; }
    else if (k === 'lead') T.blockLead = id;
    else if (k === 'rest') T.attackRest = id;
    apick = null; re(`[data-ap="${k}"]`);
  }));
  const app = $('#app'); if (app) app.inert = true;
  document.body.classList.add('noscroll');
  qsBusy = false;
  const f = (focusSel && el.querySelector(focusSel)) || (first ? el.querySelector('#qsConcede') : null);
  if (f) f.focus({preventScroll: !first});
}

// rules
const RULES = [
  ['Block-Chancen', [
    ['blockHit1', 'Block bekommt den Ball: 1. Gegnerangriff im Ballwechsel', 'r', 'Aus 48 Club-Contest-Mitschnitten (792 eigene Blocks): Der Block bekommt den Ball beim 1. Gegnerangriff eines Ballwechsels in 44 % (199 von 453), danach in 34 % (114 von 339). Bis 4.63.313 standen hier 95 %, dadurch wurde aus fast jedem Block ins Leere ein berührter Ball. Punkte und zurückgespielte Bälle je Block bleiben fast gleich, deshalb sind die Anteile darunter höher als vorher.'],
    ['blockHit2', 'Block bekommt den Ball: ab dem 2. Gegnerangriff', 'r'],
    ['blockKill1', 'Davon direkter Punkt beim 1. Gegnerangriff', 'r'],
    ['blockKill', 'Davon direkter Punkt ab dem 2. Gegnerangriff', 'r', 'Bei jedem Gegnerangriff wird geblockt. Die Regler sagen, wie oft der Block den Ball bekommt und wie viele dieser Bälle direkt Punkt sind. Der Rest fällt auf unsere Seite, und wir nehmen an.'],
    ['blockBack', 'Vom Rest geht der Ball zurück zum Gegner (er nimmt an und greift wieder an)', 'r'],
    ['blockBack1', 'Beim 1. Gegnerangriff: vom Rest geht der Ball zurück zum Gegner', 'r', 'Server-Mitschnitte (6 Matches, 118 Blocks): Beim 1. Block eines Ballwechsels ging der Ball in 20 % zurück und der Gegner griff erneut an, ab dem 2. Block nie. Leer: wie der Regler darüber.'],
    ['pSpikeScore.first', 'Unser 1. Angriff im Ballwechsel punktet (Gegner hat höchstens einmal angegriffen)', 'p', 'Server-Mitschnitte (6 Matches): 2 von 57, ein späterer Angriff 14 von 14, nach 2 echten Gegnerangriffen 37 von 40. Bis 4.63.198: 30 %.'],
    ['blockKillCrit', 'Kritischer Block: Faktor auf die Punktchance (1 = kein Einfluss)', 'n'],
    ['blockStreak', 'Block-Serie: Bekommt der Block den 1. Gegnerangriff, bekommt er auch den 2.', 'b'],
    ['freeNoReceive', 'Freien Ball ohne Annahme direkt zuspielen', 'b', 'Aus 7 mitgeschnittenen CC-Matches: Kommt der Ball ohne Angriff vom Gegner zurück, spielt unser Zuspieler ihn direkt, niemand von uns nimmt an.'],
    ['spikeSkillFirst', 'Angreifer: Spieler mit bereitem Spike-Skill vor dem stärksten Angreifer', 'b', 'Aus 7 mitgeschnittenen CC-Matches: Ist keine Spike-Ult bereit, greift ein Spieler mit bereitem Spike-Skill an (zum Beispiel Hirugamis FOLLOW-UP SPIKE), sonst der mit dem höchsten Angriffswert.'],
    ['setSkillFirst', 'Zuspieler: Spieler mit bereitem Zuspiel-Skill vor dem mit dem höchsten Set', 'b', 'Garena-Mitschnitte (7 CC-Matches): Ist keine Zuspiel-Ult bereit, spielt ein Zuspieler mit bereitem Zuspiel-Skill. Nach Oikawas Ult im selben Ballwechsel ging das nächste Zuspiel 25 von 29 Mal an Sugawara, Koganegawa oder einen dritten Zuspieler mit Skill, nur 4 Mal an Oikawa ohne Skill.'],
    ['setterCdOnly', 'Zuspieler-Wahl schaut nur auf die Abklingzeit, nicht auf die Ausdauer', 'b', 'Garena-Mitschnitte: Oikawas späte Zuspiele ohne Skill kamen bei Ausdauer 0 bis 1, obwohl seine Ult abgeklungen war und Sugawara mit bereitem S4 auf dem Feld stand. Das Spiel wählt also nach der Abklingzeit; ob die Ausdauer für den Skill reicht, entscheidet sich erst beim Kontakt.'],
    ['serveNcFirst', 'Unser Aufschlag zählt seine Netzüberquerung vor dem Aufschlag', 'b', 'Garena-Mitschnitte: Die kurzen ATK-Technique-Buffs auf Korai (Memory 212510121, Kuroo R2, Sugawara S4) enden 72 Mal genau im Frame seines Aufschlags. Korais Aufschlag-Technik auf Garena 1,95, mit diesen Buffs 2,15. Aus: die Überquerung zählt erst nach dem Aufschlag, wie bis 4.63.251.'],
    ['pOppFreeBall1', 'Wie oben, aber beim ersten Gegnerball eines Ballwechsels (nach unserem Aufschlag)', 'r', 'Garena-Mitschnitte (129 CC-Ballwechsel): 29 von 129 ersten Gegnerbällen kamen ohne Angriff zurück (22,5 %), von den späteren 9 von 102 (8,8 %). Leer: wie die Zeile darunter.'],
    ['pOppFreeBall', 'Gegner nimmt schlecht an, der Ball kommt ohne Angriff zurück (kein Block)', 'r', 'Dann kommt keine Blockwahl: Die Blocker nutzen keinen Skill, er geht nicht auf Cooldown und gibt auch keine Buffs. Die Annahme dieses freien Balls gelingt immer. In deinem Video vom 01.11.2026 kamen 4 von 18 Gegnerbällen ohne „Choose Blocker“ zurück (ab dem 2. Ballwechsel).'],
    ['blockers.2', 'Dreierblock (Anteil)', 'r'], ['blockers.1', 'Doppelblock (Anteil)', 'r'], ['blockers.0', 'Einzelblock (Anteil)', 'r', 'In deinem Video vom 01.11.2026 standen bei 15 von 16 Blocks drei Namensschilder am Netz, einmal nur zwei: Wer zu weit weg steht, schafft es nicht ans Netz. Steht ein Libero vorne oder fehlt jemand, blocken entsprechend weniger.'],
    ['blockScore', 'Mehrfach-Block im Score', 's', 'Im Spiel zeigt ein Block eine Zahl mit einer Krit-Markierung. „Wie im Spiel“ (getestet am 02.11.2026): Nur der Block des Anführers zählt, mit seinem Block-Wert, seinem Skill, seinem Krit und seiner DEF Technique. Wer mitspringt, ändert die Zahl nicht. Seit 4.55 zählt ein Mehrfach-Block einmal pro Blocker (Regel weiter unten). Von 4.36 bis 4.38 blockten alle Blocker mit dem Skill des Anführers, das traf die Zahlen im Video.', [['lead', 'Wie im Spiel: nur der Block des Anführers'], ['pool', 'Alle Blocker mit dem Skill des Anführers (4.36 bis 4.38)'], ['sum', 'Jeder Blocker mit eigenem Block (bis 4.34)']]],
    ['blockPerBlocker', 'Mehrfach-Block zählt einmal pro Blocker', 'b', 'In den Testvideos vom 03.11.2026 (Kuroo führt jeden Block) brachte jeder Dreierblock das Dreifache von Kuroos eigenem Block, mit schwachen Partnern wie mit starken und auch mit einem Partner ohne Block-Skill (Oikawa). Nur im Modus „Wie im Spiel“. Aus: Der Block zählt einmal (bis 4.54).'],
    ['critPlainBlock', 'Krit-Block ohne Skill: × (1 + 2 × Spirit)', 'b', 'In den Testvideos kamen kritische Blocks ohne Skill auf × (1 + 2 × Spirit), kritische Ults auf × 2 × (1 + Spirit). Aus: wie Skills (bis 4.54).'],
    ['blockFollowTouch', 'Mitspringende Blocker zählen als eigener Ballkontakt (Ausdauer, Morale)', 'b', 'Aus. In deinem Video kostete ein Block alle sechs Balken 1, den Anführer mehr (Kuroo „Stamina −2“, mit Ult „−7“). Wer nur mitspringt, verliert nur dieses eine, wie du vermutet hast.'],
    ['oppBlockTouch', 'Gegnerischer Block bei jedem eigenen Angriff zählt als Ballkontakt (Ausdauer)', 'b', 'In deinem Video verloren nach jedem Spike von uns alle sechs Balken sofort 1 mehr, auch wenn der Spike direkt Punkt war.']]],
  ['Match', [
    ['duration', 'Matchdauer (Sekunden)', 'n', 'Der CC endet nach Zeit. In der JP-Version dauert ein Lauf 5 Minuten. Stell die Dauer so ein, dass die Rallye-Zahl zu deinen Matches passt.'],
    ['pointBonus', 'Score pro eigenem Punkt', 'n'],
    ['earlyFinish', 'Vorzeitiges Ende bei Rückstand (Punkte, 0 = aus)', 'n', 'Spieldatei (stage EarlyFinish 3): Liegt der Gegner so viele Punkte vorne, endet der Club Contest sofort, gezählt wird der Score bis dahin. 0 schaltet es aus.'],
    ['time.touch', 'Zeit pro Ballkontakt (s)', 'n'], ['time.skill', 'Extra pro Skill (s)', 'n'], ['time.ult', 'Extra pro Ultimate (s)', 'n'], ['time.rallyBreak', 'Pause nach Punkt (s)', 'n', 'Zeit zwischen zwei Ballwechseln, die nicht an den Ballkontakten hängt (Pause nach dem Punkt, Aufstellen, Aufschlag). Seit 4.63.318 sind es 10,6 Sekunden: In den Uploads anderer Spieler läuft ein Ballwechsel 1 bis 4 Sekunden langsamer als auf dem PC der alten Mitschnitte (16 Matches, 10,8 Ballwechsel je Match). Der Simulator spielt damit etwa 11,0 statt 11,7 Ballwechsel und zeigt bei den besten Teams 6 bis 8 % weniger Punkte. Läuft dein Spiel schnell (11 bis 12 Ballwechsel je Match), stell 8,85 ein, den Wert bis 4.63.317.'], ['time.breakSpread', 'Schwankung der Pause (± s)', 'n'],
    ['time.start', 'Zeit bis zum ersten Aufschlag (s)', 'n'], ['time.oppBlock', 'Der gegnerische Block gegen unsere Angriffe kostet Zeit wie ein Ballkontakt', 'b'], ['time.lastDig', 'Der missglückte Abwehrversuch des Gegners bei unserem Punkt kostet Zeit wie ein Ballkontakt', 'b'], ['finishLastRally', 'Uhr zählt erst am Ende eines Ballwechsels (der letzte wird zu Ende gespielt)', 'b'],
    ['blockTimeOnce', 'Doppel- und Dreierblock kosten die Zeit nur einmal (ein Sprung)', 'b']]],
  ['Gegner-KI', [
    ['firstSpikeReceived', 'Die KI nimmt immer an', 's', 'Nach deinem Aufschlag nahm der Gegner in beiden CC-Videos (deins vom 01.11. und das deines Freundes vom 02.11.2026) den ersten Spike jedes Ballwechsels an, 18 von 18. Nach seinem eigenen Aufschlag nimmt er die ersten zwei an, der dritte macht den Punkt (der Ballwechsel nach dem abgegebenen ersten Punkt). Bis 4.59 galt das nur für den ersten Spike, bis 4.40 nur für den ersten Spike des Matches.', [['prob', 'nach Wahrscheinlichkeit wie in 6 CC-Matches (1. Spike 30 %, späterer 100 %, nach 2 Gegnerangriffen 92 %)'], ['opp2', 'bis der Gegner zweimal angegriffen hat (bis 4.63.187)'], ['rally', 'den 1. Spike jedes Ballwechsels (bis 4.59)'], ['match', 'nur den 1. Spike des Matches (bis 4.40)'], ['off', 'nie']]],
    ['dumps', 'Setter nutzen bereite Setter-Dump-Skills (außer ein Angreifer hat seine Spike-Ult bereit)', 'b'],
    ['pSpikePoint', 'Punktchance der weiteren Spikes', 'p', 'Gilt für jeden Spike, den die KI nicht ohnehin annimmt. In beiden Videos machte nach deinem Aufschlag der zweite Spike eines Ballwechsels immer den Punkt (13 von 13), einen dritten gab es dort nie. Endet ein Ballwechsel nach dem ersten Spike, dann durch einen Block-Punkt beim 2. Angriff des Gegners. Bis 4.40: 45 % ab dem 2. Spike des Matches.'],

    ['pReceiveBad', 'Chance schlechte Annahme', 'p'], ['pConcedeOnBad', 'Punktverlust nach schlechter Annahme', 'p'], ['pOppCrit', 'Gegner-Spike kritisch', 'p'],
    ['pOppPerfectReceive', 'Gegner nimmt Aufschlag PERFECT an', 'p'], ['pOppQuick', 'Anteil Schnellangriffe des Gegners', 'p'],
    ['oppDrain.p', 'Gegner-Spikes, die unserem Blocker und Annehmer Ausdauer nehmen', 'p', 'Aoba Johsai: Kyotanis Ult „Mad Dog’s Fang“ nimmt unserem Block-Führer und unserem Annehmer je 10 Ausdauer, bei einem kritischen Power-Spike 5 mehr. In deinem Video2 (03.11.2026) kam das etwa 3-mal pro Match, das sind 16 % der Gegner-Spikes. 0 = aus.'],
    ['oppDrain.n', 'Ausdauer-Verlust dabei', 'n'], ['oppDrain.crit', 'Extra bei kritischem Gegner-Spike', 'n']]],
  ['Formel', [
    ['oppSpecialty', 'Specialty des Gegners', 's', 'Steht im Spiel unter „Opponent Specialty“. Konter-Kreis laut Spiel: Receive schlägt Quick, Quick schlägt Block, Block schlägt Power, Power schlägt Receive.'], ['counterPct.0', 'Konter-Bonus bei 4 Tags (Receive 5) in %', 'n'], ['counterPct.1', 'Konter-Bonus bei 5 Tags (Receive 6) in %', 'n'], ['counterPct.2', 'Konter-Bonus bei 6 Tags (Receive 7) in %', 'n'], ['counterAll', 'Konter-Bonus gilt für alle Aktionen (sonst nur Skills)', 'b'],
    ['kAll', 'Server-Formel: Krit = 1,5 + Strength/Spirit, jede Aktion × 2', 'b', 'Aus einem mitgeschnittenen CC-Match (17.11.2026): Der Server rechnet bei Krit × (1,5 + Strength bzw. Spirit), ohne Krit × 1, und zählt danach jede Aktion doppelt. Aus: alte Regel mit dem Krit-Faktor darunter.'],
    ['critMult', 'Krit-Faktor: kritische Aktion × Faktor × (1 + Strength)', 'n', 'Aus deinem Video nachgerechnet: Eine kritische Aktion bringt × 2 × (1 + Strength), bei Annahme, Block und Save Spirit statt Strength. Mit Korais Werten im Buff-Fenster trifft das seine Spikes, seine Annahmen und Oikawas Zuspiele auf wenige Prozent.'],
    ['lateFlat', 'Feste Werte aus Skills kommen erst nach den Prozenten dazu (wie Stats Info im Spiel)', 'b', 'Im Spiel vervielfachen die Prozent-Buffs im Match nur die eigenen Werte (Grundwert, Memory, Potentials, Cheers, Coach). Feste Werte aus Skills wie +1000 aus Korais Jump Serve oder +1600 von Kuroo kommen danach obendrauf. Erschöpfung zählt als −20 % in der Summe der Prozente.'],
    ['critAdd', 'Altes Krit-Modell: × (1 + Grundbonus + Strength)', 'b'], ['critBase', 'Kritischer Grundbonus im alten Modell (0,5 = +50 %)', 'n'],
    ['specialtyPct.4', 'Specialty Stufe 4: Skill-Bonus %', 'n'], ['specialtyPct.5', 'Specialty Stufe 5: Skill-Bonus %', 'n'], ['specialtyPct.6', 'Specialty Stufe 6: Skill-Bonus %', 'n']]],
  ['Ausdauer', [
    ['stamina.max', 'Start-Ausdauer', 'n'], ['stamina.all', 'Jede Aktion beider Teams: Verlust für alle auf dem Feld', 'n'],
    ['stamina.countOpp', 'Aktionen des Gegners zählen mit', 'b'],
    ['stamina.digDrain', 'Der missglückte Abwehrversuch des Gegners kostet Ausdauer wie ein Kontakt', 'b', 'Garena-Mitschnitte: Oikawa verlor pro Ballwechsel 14,7 Mal 1 Ausdauer bei 15,0 Ballkontakten beider Teams, also auch beim Abwehrversuch des Gegners, wenn unser Angriff punktet.'],
    ['stamina.ult', 'Am Ball: echte Ult (Spike, Zuspiel, Block, Annahme …)', 'n'], ['stamina.byType.serve', 'Am Ball: Aufschlag mit Skill', 'n'],
    ['stamina.byType.set', 'Am Ball: Zuspiel mit Skill', 'n'], ['stamina.byType.receive', 'Am Ball: Annahme mit Skill', 'n'], ['stamina.byType.save', 'Am Ball: Save mit Skill', 'n'],
    ['stamina.byType.block', 'Am Ball: Block mit Skill', 'n'], ['stamina.byType.spike', 'Am Ball: Spike mit Skill', 'n'], ['stamina.byType.dump', 'Am Ball: Setter Dump mit Skill', 'n'],
    ['stamina.basic', 'Am Ball: Aktion ohne Skill', 'n'],
    ['stamina.ultMin', 'Echte Ult nur ab dieser Ausdauer', 'n', 'Spieldateien: remainEnergy 5 bei echten Ults. Im Mitschnitt (17.11.2026) setzte Oikawa alle 63 Ults mit mindestens 5 Ausdauer vor dem Abzug, seine 7 späten Zuspiele ohne Skill kamen bei 0 oder 1. Die Kosten fallen bei der Entscheidung an, kurz vor dem Kontakt. Darunter spielt der Spieler die Aktion ohne Skill. 0 = keine Sperre (bis 4.63.196).'],
    ['stamina.skillMin', 'Normaler Skill nur ab dieser Ausdauer', 'n', 'Spieldateien: remainEnergy 1 bei normalen Skills. Darunter spielt der Spieler die Aktion ohne Skill. 0 = keine Sperre (bis 4.63.196).'],
    ['stamina.actorTotal', 'Die Werte „Am Ball“ sind der ganze Verlust des Spielers am Ball (die 1 für jede Aktion ist enthalten)', 'b', 'Wie auf dem Server (Mitschnitt 17.11.2026): Jeder Ballkontakt beider Teams kostet alle auf dem Feld 1, auch den Spieler am Ball. Für eine echte Ult zahlt er 5 dazu, für einen normalen Skill 1, ohne Skill nichts. Am Ball also: echte Ult −6, jede Aktion mit Skill −2, ohne Skill −1. Kosten aus dem Skilltext kommen dazu (Sugawaras Confirmed Signal: „15 additional“). Korais Versatile Attacks zählen nur als Ult und kosten wie Skills. Ohne Haken zahlt der Spieler am Ball die 1 zusätzlich (wie in 4.37). Bis 4.63.196: Ult −7, Aufschlag, Annahme und Save mit Skill −3.'],
    ['stamina.low', 'Schwelle niedrige Ausdauer', 'n', 'Im Spiel heißt das „Fatigue – Low Stamina: Basic stats reduced by 20 %“. Laut Spieldateien ab 20 % der Max-Ausdauer (24 von 120). In deinen Block-Videos (03.11.2026) kam Kuroos rotes Symbol erst bei 24 und darunter, bei 26–28 noch nicht. Der Wert gilt „unter“: 25 = ab 24. Bis 4.63.91: unter 30.'], ['stamina.lowPct', 'Werte-Abzug darunter %', 'n'],
    ['stamina.exh', 'Schwelle „Exhausted“ (sehr niedrige Ausdauer)', 'n', '„Exhausted – Very low Stamina: Basic stats reduced by 50 %“: laut Spieldateien ab 5 % der Max-Ausdauer (6 von 120). Der Wert gilt „unter“: 7 = ab 6. Bei 8 sieht man es nur, wenn der Spieler vorher tiefer war (siehe „bleibt bis Matchende“). 0 = erst bei 0 Ausdauer. Bis 4.63.91: unter 10.'], ['stamina.zeroPct', 'Werte-Abzug bei 0 %', 'n'],
    ['stamina.sticky', 'Erschöpfung bleibt bis Matchende', 'b', 'In deinen Block-Videos (03.11.2026) blieb Kuroos rotes Symbol (Fatigue, später Exhausted) bis zum Matchende, auch nachdem er wieder auf 29–32 Ausdauer geheilt war und über Punkte hinweg. Aus: nur solange die Ausdauer unter der Schwelle ist (bis 4.63.91).']]],
  ['Team-Morale', [
    ['awakening.at', 'Awakening ab Team Morale', 'n'], ['awakening.gainTouch', 'Morale pro Ballkontakt', 'n'], ['awakening.gainSkill', 'Extra pro Skill', 'n'], ['awakening.gainPoint', 'Morale pro Punkt', 'n'], ['awakening.touches', 'Awakening-Dauer (Kontakte)', 'n'], ['awakening.statPct', 'Awakening-Bonus Grundwerte %', 'n']]],
  ['Weitere Annahmen', [
    ['skillsStartReady', 'Skills sind beim Anpfiff bereit', 'b'], ['coachPermanent', 'Coach-Cooldown-Bonus bleibt dauerhaft', 'b'], ['coachBasic', 'Coach-Grundwerte zählen im Match', 'b'], ['cdIsMax', '„Cooldown duration“ ändert den maximalen Cooldown', 'b'],
    ['cdEarlyReady', 'Ein verkürzter oder zurückgesetzter Cooldown zählt als abgelaufen', 'b', 'Effekte für „finishes cooldown“ greifen auch, wenn ein Cooldown durch Verkürzen auf 0 oder Zurücksetzen endet. Aone (After-School): Seine Ult verkürzt die anderen Block-Cooldowns um 4. Endet einer davon so, setzt sein S3 die Ult zurück, so kann er sie fast bei jedem Block nutzen. Im Spiel bestätigt (Testvideo 12.11.2026): Er bekam die Ult bei 8 von 11 Blocks, einmal gleich nach seiner eigenen. Futakuchi (After-School): ULTRA SPIKE setzt EVER-EVOLVING BLOCK zurück, das zählt als abgelaufen. Aus: Nur ein Cooldown, der Netzüberquerung für Netzüberquerung abläuft, zählt (bis 4.52.1).'],
    ['blockTagSkills', 'Korais Annahme und Aufschlag zählen für Aone AS als Block-Skills', 'b', 'Korais Versatile Attacks ist im Spiel ein Skill mit den Tags Serve, Receive und Block. An: Aones Ult schickt Korais Annahme und Aufschlag in den Cooldown, und jedes Ende dieser Cooldowns setzt Aones Ult zurück. Wieder aus seit 4.63.150: Im Testvideo vom 12.11.2026 nahm Korai direkt nach Aones Ult weiter mit Versatile Attacks an (5 von 5).'],
    ['kuS3Spirit', 'Kuroos S3-Spirit zählt für seinen eigenen nächsten Block', 'b', 'Kuroo FF bekommt nach jeder Ballberührung bis zu +100 % Spirit. Für seinen nächsten Block zählt das im Spiel nicht: Der 2. Block eines Ballwechsels passt nur mit der Spirit des 1. (48 Blocks aus vier Testvideos). An: wie bis 4.54.'],
    ['koR4Ult', 'Koganegawas R4 zählt für die auslösende Ult', 'b', 'Koganegawa SpF R4 gibt dem Ult-Nutzer Strength und Spirit (+45 % bei Spielern mit Block-Skill). Im mitgeschnittenen CC-Match (17.11.2026) ist der Buff bei jeder Ult von Kuroo und Korai aktiv. Aus: wie 4.55 bis 4.63.186.'],
    ['oiSetCrit', 'Oikawa (School Festival) S3: der [Leading]-Stapel des Angriffs zählt schon für das Zuspiel davor', 'b', 'Garena-Mitschnitte: Krit-Schaden seines ersten Zuspiels 2,97, also mit den +15 % Strength, die erst der folgende Angriff bringt (242 von 284 Zuspielen mit neuem Stapel). Aus: der Stapel zählt erst ab dem nächsten Zuspiel.'],
    ['oiDebuffPre', 'Oikawa (School Festival) S4: der Debuff steht vor dem Zuspiel', 'b', 'Garena-Mitschnitte: Debuff 55014116 und Tsukishimas (Fireworks Festival) +10 % Technique kommen vor der Berechnung des Zuspiels. Aus: erst danach.'],
    ['oiR2Touch', 'Oikawa (School Festival) R2: Set/Serve +2 % je gewonnenem [Attack Tempo] bei jeder Ballberührung eines Zuspielers', 'b', 'Spieltabelle: Buff 55015231 = 2 % × Zähler 55011171 (bis 10 Stapel, ganzes Match), gesetzt bei der Ballberührung eines Zuspielers, 2 Netzüberquerungen. Garena: bei 84 von 128 Ult-Zuspielen +20 %, früh im Match 4 bis 10 %. Aus: nur die Stapel des letzten Gewinns, wie bis 4.63.251.'],
    ['kjS2Table', 'Kageyama (Jazz) S2: Bonus je Spielfassung wie in der Spieltabelle', 'b', 'Spieltabelle: Buff 59022111-13 (+60/80/100 % Aktionskraft, 2 Netzüberquerungen, auf ihm) zielt in JP auf Serve, in Global auf Receive. An: JP schlägt mit 160/180/200 % auf, Global mit 100 % und Kageyama bekommt +60/80/100 % auf seine Annahme. Aus: überall wie JP und der Skilltext, wie bis 4.63.296.'],
    ['koS1Self', 'Koganegawa (Sports Festival) S1: Bonus fürs nächste Zuspiel nach einem Mehrfachblock nur für sein eigenes Zuspiel', 'b', 'Spieltabelle: 54021161 ist sein eigener Skill (nicht verliehen), Ziel er selbst, Bedingung eigenes Zuspiel. Garena (7 CC-Matches): Set +10 % (54021162) immer nur bei Koganegawa. Aus: das nächste Zuspiel egal von wem, wie bis 4.63.251.'],
    ['dfS1Touch', 'Daichis (School Flag) S1 stärkt bei jedem Ballkontakt zusätzlich zu S3', 'b', 'Daichi SP S1: Mitgeschnittene JP-Matches (19.11.2026): Bei jedem Ballkontakt der eigenen Spieler gibt der Server neben dem S3-Buff einen eigenen S1-Buff, Basiswerte +1/1,5/2 % je [Fly] für 2 Netzüberquerungen (z. B. 9 % neben 12 % aus S3). Aus: nur der S3-Buff (bis 4.63.223).'],
    ['dfHeal6', 'Daichis (School Flag) Ausdauer beim Punkt erst ab 6 [Fly]', 'b', 'Daichi SP S3: Mitgeschnittene JP-Matches (19.11.2026), sein Team gewann jeden Ballwechsel: Mit 6 [Fly] bekamen die Spieler nach jedem Punkt 5 Ausdauer, mit 4 [Fly] nie. Aus: bei jedem Punkt (bis 4.63.223).'],
    ['fuR2Keep', 'Futakuchis R2/R4-Stapel bleiben nach dem Auswechseln', 'b', 'Futakuchi AS R2/R4: Mitgeschnittenes JP-Match (19.11.2026): Er hatte 2 Stapel R2 (Basiswerte) und 2 Stapel R4 (Strength) an seine Mitspieler gegeben und wurde dann ausgewechselt. Die Stapel blieben bis zum Matchende, die Werte der Spieler sanken nicht. Neue Stapel gibt es von der Bank aus keine. Aus: Die Stapel enden, sobald er nicht auf dem Feld steht (bis 4.63.219).'],
    ['fuSlotSwap', 'Futakuchi S1/S2 wie in der Spieltabelle', 'b', 'Futakuchi (1506): In der Spieltabelle (Global und JP gleich) liegt der Sprungaufschlag auf Slot 1 und der Blockkraft-Teil auf Slot 2, die Texte sind andersherum. An: wie die Tabelle, der Aufschlag richtet sich nach der Stufe von S1, der Block-Bonus nach der Stufe von S2 (auf Stufe 3/3 kein Unterschied). Aus: wie die Texte (bis 4.63.284).'],
    ['fuR2Serve', 'Futakuchi R2: Serve-Bonus nur mit seinem Sprungaufschlag-Skill', 'b', 'Futakuchi (1506) R2: Die +10 % Serve sind kein dauerhafter Bonus. Sie kommen mit dem Aufschlag aus seinem Sprungaufschlag-Skill und halten 2 Netzüberquerungen, ohne zu stapeln (Spieltabelle und 4 geprüfte Global-Matches). Aus: dauerhaft (bis 4.63.314).'],
    ['noLossTouch', 'Block „mindestens NORMAL“ bleibt eine Berührung', 'b', 'Aone (SSR) R4 und Tsukishima (Practice) SR R4: Der Skill macht aus einem Block ins Leere einen berührten Ball, den das eigene Team annimmt. Mitgeschnittene Freundschaftsspiele mit Tsukishima (Practice) auf R4 (23.12.2026): 7 von 7 dieser Blocks blieben berührt, keiner ging zurück zum Gegner. Die Spieltabelle nennt für beide Karten dieselben Werte. Aus: Der erzwungene Ball wird wie jede Berührung weitergewürfelt und geht beim 1. Gegnerangriff in 43,5 % zurück zum Gegner (bis 4.63.323).'],
    ['ts41R4Every', 'Tsukishima (Practice) R4 bei jedem DELAYED BLOCK gegen Power', 'b', 'Tsukishima (Practice, 1141) R4: Mitgeschnittene Freundschaftsspiele (23.12.2026): Der Effekt kam bei 7 von 7 Ults gegen einen Power-Angriff, in einem Match zweimal, und bei 0 von 4 gegen einen Quick-Angriff. Der Skilltext nennt 1-mal je Match, die Spieltabelle 1-mal je Satz. In den Mitschnitten kam der Effekt trotzdem zweimal im selben Satz. [Enrage] hielt jedes Mal 8 Netzüberquerungen. Aus: 1-mal je Match und 2 Netzüberquerungen (bis 4.63.323).'],
    ['fuAsS3Tab', 'Futakuchi (After-School) S3 mit 6,5 % wie in der Spieltabelle', 'b', 'Futakuchi (After-School, 5104) S3: Zu Beginn jedes Ballwechsels steigt sein Power Attack um einen Teil des Block-Werts jedes Mitspielers auf dem Feld, der einen Block-Skill hat. Der Skilltext nennt 6 %, die Spieltabelle 6,5 %. In den Mitschnitten waren es in 1.228 von 1.228 Fällen 6,5 %. Aus: 6 % (bis 4.63.325).'],
    ['sfMemSelf', 'Memories Kuroo und Daichi (School Flag) zählen den Träger mit', 'b', 'Die Memories „Kuroo (School Flag)“ und „Daichi (School Flag)“ geben eine Stufe für jeden Spieler auf dem Feld, der von der Schule des Trägers ist. Der Träger zählt selbst mit, solange er auf dem Feld steht, höchstens 6 bzw. 7 Stufen. Beleg: Japan-Mitschnitte, 20 Fälle. Aus: Er zählt nicht mit (bis 4.63.325).'],
    ['jazzHinata', 'Bond Jazz: Team-Bonus nur mit Hinata auf dem Feld', 'b', 'Bond Jazz (1228): Den Bonus auf Quick Attack und Set gibt Hinata (Jazz) zu Beginn jedes Ballwechsels, aber nur, wenn er dann auf dem Feld steht. Gezählt werden die Jazz-Spieler auf dem Feld. Steht er hinter dem Libero, fehlt der Bonus, nur Nishinoya (Jazz) behält seinen zusätzlichen Set. Beleg: 170 Ballwechsel von 9 Teams. Aus: Der Bonus gilt in jedem Ballwechsel (bis 4.63.325).'],
    ['yaS3Keep', 'Yamaguchi (Halloween): weniger als 5 [Effort] bleiben liegen', 'b', 'Yamaguchi (Halloween, 6102) S3: Am Ende eines Ballwechsels verbraucht er bis zu 5 [Effort] für seinen Aufschlag. Hat er weniger als 5, zählen sie, bleiben ihm aber für den nächsten Ballwechsel. In Global steht das so in der Spieltabelle, in Japan zeigen es die Mitschnitte mit ihm auf der Bank (9 von 9 Ballwechseln). Aus: Sie sind danach weg (in Japan bis 4.63.325).'],
    ['exhNoPassive', 'Ohne Ausdauer keine Skills (Karte startet den Ballwechsel bei 0)', 'b', 'Spieltabelle: Jeder Skill braucht eine Mindest-Ausdauer seines Besitzers, auch passive Skills. Startet eine Karte einen Ballwechsel mit 0 Ausdauer, lösen ihre Skills mit Bedarf nicht aus: Skills, Resonanzen, ihre Memory und ihr Anteil an Bonds. Was schon gesetzt ist, bleibt. Coach und Potential-Sets laufen weiter. Näherung je Karte und Platz. Quelle: 48 nachgespielte Club-Contest-Mitschnitte, 0 von 320 Gegenfälle. Teams mit Auswechslungen merken nichts. Aus: Skills wirken auch bei 0 Ausdauer (bis 4.63.315).'],
    ['debuffSrv', 'Debuffs wie im Spielstand des Matches (Japan zählt mehr Buffs als Debuff)', 'b', 'Spieltabelle: Ob ein Buff als Debuff zählt, steht in der Buff-Tabelle. Japan hat diese Marken mit dem Update vom 26.11.2026 von 123 auf 235 erhöht, Global hat noch die 123. In einem JP-Match (und in „Global Zukunft“, sobald eine Karte dieses Updates im Team ist: Sakusa oder Komori Winter Break, Aran oder Sugawara Winter Sports) zählen deshalb auch diese Abzüge eigener Karten als Debuff: Osamu Miya S1 und Hinata (Sakura) R4 (Awareness), Kita (Fireworks Festival) R4 (Awareness), Tendo (Winter Break) S1 (Reflex), S3 (Awareness) und S4 (längere Abklingzeit), Kunimi (Sports Festival) S1 (maximale Ausdauer). Was Debuffs entfernt, nimmt sie weg, der Bonus dazu bleibt. Was nach Debuffs schaut, sieht sie. Global-Matches rechnen wie bisher. Aus: überall die Marken bis 4.63.320.'],
    ['kurDebuff', 'Kurosus −30 % Awareness ist in Japan ein Debuff', 'b', 'Coach Kurosu: Sein Abzug von 30 % Awareness trägt in der Japan-Tabelle seit dem 26.11.2026 die Debuff-Marke, in Global nicht (dort gibt es Kurosu noch nicht). Er wird einmal beim Anpfiff gesetzt. Entfernt ihn etwas, zum Beispiel Komori (Winter Break), ist er für den Rest des Matches weg, die +30 % Strength bleiben. Beleg: Spieltabelle und Screenshots aus Japan vom 22.12.2026. Aus: nie ein Debuff (bis 4.63.320).'],
    ['glKagS3', 'Kageyama (Practice) S3 in Global: Awareness nur für ihn selbst', 'b', 'Kageyama (Practice) S3: Laut Text bekommen alle Mitspieler Awareness. In Global bekommt sie nur Kageyama selbst, die Spike-Kraft geht an alle. Beleg: 69 von 69 Fällen in Global-Mitschnitten und die Global-Spieltabelle. Japan rechnet wie der Text. Aus: überall wie der Text (bis 4.63.322).'],
    ['glIzaS1', 'Izaka S1 auf Stufe 1 in Global: Quick Attack statt Block', 'b', 'Nobuyoshi Izaka (R) S1: Auf Stufe 1 erhöht der Skill in Global den Quick Attack statt des Blocks. Auf Stufe 2 erhöht er den Block wie im Text. Beleg: 3 von 3 Global-Mitschnitten und die Global-Spieltabelle. Japan rechnet wie der Text. Aus: immer Block wie im Text (bis 4.63.322).'],
    ['glAkaS3', 'Akagi S3 in Global: Save statt Receive', 'b', 'Michinari Akagi (SSR) S3: Der dauerhafte Bonus geht in Global auf Save statt auf Receive. Beleg: 13 von 13 Fällen in Global-Mitschnitten und die Global-Spieltabelle. Japan rechnet wie der Text. Aus: Receive wie im Text (bis 4.63.322).'],
    ['glYamS3', 'Yamamoto (Sakura) S3 in Global: sicherer Krit nur bei der Annahme eines Angriffs', 'b', 'Taketora Yamamoto (Sakura) S3: Die sicher kritische Annahme gibt es in Global nur nach einem Angriff (15 von 17 waren kritisch), nicht nach einem Aufschlag (22 von 36). Beleg: Global-Mitschnitte und die Global-Spieltabelle. Japan rechnet wie der Text. Aus: auch bei Aufschlägen (bis 4.63.322).'],
    ['glNoyaMem', 'Memory von Nishinoya (Practice) in Global: Reflex statt Defense Technique', 'b', 'Memory „Defense Boost“ von Yu Nishinoya (Practice): In Global erhöht sie Reflex statt Defense Technique. Beleg: 16 von 16 Fällen in Global-Mitschnitten und die Global-Spieltabelle. Japan rechnet wie der Text. Aus: Defense Technique wie im Text (bis 4.63.322).'],
    ['glWinterBond', 'Bond „Winter Sports“ in Global: der Zusatz gilt nur für Korai und Hirugami', 'b', 'Bond „Winter Sports“: Die zusätzlichen +20 % Basiswerte bekommen in Global nur Korai und Hirugami (Winter Sports), nicht Aran und Sugawara (Winter Sports). Beleg: 2.200 von 2.202 Werten in Global-Mitschnitten und die Global-Spieltabelle. In Japan zählen seit dem 26.11.2026 alle vier. Aus: überall alle vier (bis 4.63.322).'],
    ['collOut', 'Sammlungs-Bonds in Global nur mit Karten, die es dort gibt', 'b', 'Ein Sammlungs-Bond braucht alle seine Spieler im Konto. Gibt es einen davon in Global noch nicht, zählt der Bond in Global-Matches nicht. Bonds, die es nur in Japan gibt, zählen nur dort. Rechnet der Simulator die Stufen aus deinen eigenen Spielern, gelten diese Stufen. Aus: alle zählen überall (bis 4.63.322).'],
    ['shMorCourt', 'Shirabus (Blazing Beach) S3-Moral-Teil nur auf dem Feld', 'b', 'Shirabu BB S3: Die Strength-Boni ab 600 und 1200 gesammelter Team-Moral gibt das Spiel nur, solange er auf dem Feld steht (Beobachtung im Spiel, 09.12.2026). Spieltabelle: Sie kommen beim Ballwechselstart (52053131 -> 52053171/172) oder am Ende des Awakenings (52053151 -> 52053161/162), beide mit ComeOnPlayer, und würden laut Tabelle für den Satz bleiben. Im Spiel gehen sie verloren, sobald er nicht mehr auf dem Feld steht (Beobachtung 09.12.2026); so rechnet der Simulator. Ein Teil ohne Feld-Prüfung (52053181, nur der 600er-Bonus) zeigt sich im Spiel nicht. An: nur auf dem Feld. Aus: auch von der Bank (bis 4.63.285).'],
    ['shBaseCourt', 'Shirabus (Blazing Beach) S3-Grundteil nur auf dem Feld', 'b', 'Shirabu BB S3: Den Grundteil (+Strength für alle) gibt es im Spiel nur, solange er auf dem Feld steht; wird er ausgewechselt, ist er weg (Beobachtung im Spiel, 09.12.2026). Spieltabelle: Der Buff hat die Dauer „Satz“ und wird nur bei einem Awakening-Start mit ihm auf dem Feld entfernt (52053141), bliebe also nach dem Auswechseln. An: nur auf dem Feld (eine Spieler-Aussage). Aus (Standard, wie Tabelle und Test eines Spielers 09.12.2026: „wirkt von der Bank, nur der Grundteil“): bleibt nach dem Auswechseln bei den Mitspielern.'],
    ['shR4Bench', 'Shirabus (Blazing Beach) R4-Bonus bleibt, solange er auf der Bank sitzt', 'b', 'Shirabu BB R4: Der Bonus nach dem Verlassen des Awakenings (+40 % Strength und Spirit) endet laut Spieltabelle beim nächsten Awakening nur, wenn Shirabu dann auf dem Feld steht (52055431 mit ComeOnPlayer). Sitzt er auf der Bank, bleibt der Bonus. An: wie die Tabelle. Aus: endet beim nächsten Awakening, egal wo er ist (bis 4.63.285).'],
    ['shR4From', 'Shirabus (Blazing Beach) R4-Bonus nach dem Awakening ab Resonanzstufe', 'n', 'Shirabu BB R4: Der Bonus nach dem Verlassen des Awakenings (+40 % Strength und Spirit, 52055421) hängt in der Tabelle an seinem S3-Teil 52053121. Bis 11.12.2026 kam er im Spiel auf jeder Resonanzstufe (Screenshot eines Spielers mit Skills 1/1/1/1, 09.12.2026), seit 12.12.2026 erst ab R2 (Garena hat es geändert). Unter R4 bleibt der Bonus den Satz über (das Entfernen beim nächsten Awakening, 52055431, steckt nur in der R4-Stufe). 2 = wie jetzt im Spiel, 1 = wie bis 11.12.2026 (Sim 4.63.286 bis 4.63.295), 4 = nur ab R4 wie die eigene Prüfung der Tabelle (SkillResonanceNumber ab 10).'],
    ['shR2R4', 'Shirabus (Blazing Beach) +100 % Strength ab 600 Moral schon ab R2', 'b', 'Shirabu BB R2/R4: Der Text nennt +100 % Strength für ihn ab 600 gesammelter Moral bei R4. In der Spieltabelle steckt dieser Teil (52055411) aber in der R2-Stufe (5205502), R4 (5205504) hat nur den Bonus nach dem Verlassen des Awakenings. Im Spiel wirkt er deshalb schon bei R2. An: ab R2 wie im Spiel. Aus: erst ab R4 (bis 4.63.285).'],
    ['kgS3Bench', 'Kageyamas S3-Stapel auch von der Bank', 'b', 'Kageyama S3: Spieltabelle (Global und JP gleich): Der Teil, der bei kritischem Aufschlag, Finte oder Spike des Gegners einen Stapel [Competitive Spirit] gibt (11093131), prüft nicht, ob er auf dem Feld steht. Der Text sagt "while on the court". An: wie die Tabelle, Stapel auch auf der Bank (verbraucht werden sie erst, wenn er auf dem Feld steht). Aus: nur auf dem Feld (bis 4.63.283).'],
    ['yaR4Bench', 'Yakus R4-Teambonus bleibt nach dem Auswechseln', 'b', 'Yaku FF R4: Spieltabelle (Global und JP gleich): +30 % DEF-/ATK-Technik ab 10/20 [Analysis] (53035411/21) prüfen nur die Stapel, nicht, ob er auf dem Feld steht. Der Text sagt "while on court". An: wie die Tabelle, wirkt auch nach dem Auswechseln. Aus: nur auf dem Feld (bis 4.63.283).'],
    ['kuR2Bench', 'Hoshiumis R2-Stapel auch von der Bank', 'b', 'Hoshiumi R2: Spieltabelle (Global und JP gleich): Die Teile, die bei Aufschlag oder Block der Mitspieler +10 % Strength/Spirit geben, werden jede Rallye ohne Feld-Prüfung verliehen (26055212). Der Text sagt "while on the court". An: wie die Tabelle, Stapel auch auf der Bank. Aus: nur auf dem Feld (bis 4.63.283).'],
    ['fuS3Bench', 'Futakuchis S3-Spike-Bonus läuft auf der Bank weiter', 'b', 'Futakuchi AS S3: Solange [ULTRA SPIKE] Cooldown hat, bekommen alle Spikes Power dazu. Mitgeschnittene CC-Matches (18.11.2026): Ultra Spike in Rallye 3 und 4, ab Rallye 5 auf der Bank, danach hatte Hirugamis Quick-Spike in allen 9 Spikes der übrigen 18 Rallyes ×1,6 statt ×1,0; dasselbe Team ohne ihn ×1,0. Sein Cooldown steht auf der Bank still. Aus: nur solange er auf dem Feld steht (bis 4.63.206).'],
    ['kiS4Before', 'Kitas S4 wirkt schon vor seiner eigenen Annahme', 'b', 'Kita FF S4 (RALLY THE TROOPS): Mitgeschnittene JP-Challenges (19.11.2026), 4 von 4 Fällen: Beim Auslösen entfernt der Server sofort die Debuff-Stapel, gibt +15 % ATK/DEF Technique, und Kitas S3-[Defense]-Stapel steigen, 6 bis 13 Frames vor seiner S4-Annahme. Die Annahme zählt also schon mit. Aus: erst nach der Annahme (bis 4.63.216).'],
    ['kuS3Pre', 'Kuroos S3-Spirit zählt schon für die Ballberührung, die sie auslöst', 'b', 'Mitgeschnittenes CC-Match (17.11.2026): Kuroo hat bei allen 17 Blocks seine +100 % Spirit, auch beim ersten Block eines Ballwechsels.'],
    ['korRecvMinCd', 'Korais Versatile: Receive kommt frühestens nach so vielen Netzüberquerungen wieder (0 = wie die Tabelle)', 'n', 'Garena-Mitschnitte (6 CC-Matches, 82 Annahmen): Die erste Annahme eines Ballwechsels war 58 von 60 Mal Versatile, eine zweite im selben Ballwechsel nie (22 von 22). Mit Hirugamis S1 (−4) wäre die Abklingzeit laut Tabelle 2.'],
    ['koRandomType', 'Komoris (Winter Break) S2 und S3 entfernen 1 Stapel von einem zufälligen Debuff', 'b', 'Skilltext („1 Debuff stack(s) are randomly removed“) und JP-Spieltabelle (Skills 56052131 und 56053141: RemoveRandomTypeBuff, 1 Stapel; Kitas S4 hat dagegen RemoveAllTypeBuff = 1 Stapel von jedem Debuff). Ein CC-Video mit Sakusa und Komori (alle R1): Sakusas [Self-Discipline] über 10 nach etwa 140 s, am Ende 27. Aus: 1 Stapel von jedem Debuff des Spielers (bis 4.63.306, über 10 schon nach 66 s).'],
    ['sakSdOnce', 'Sakusas (Winter Break) [Self-Discipline] zählt einen Debuff auf zwei Werten einmal', 'b', 'Kitas [Tranquil] (Awareness und Reflex) ist im Spiel ein einziger Debuff (Buff 53041121). Verliert Sakusa davon einen Stapel, gibt sein S3 (Skill 56043111, „wenn ich einen Debuff verliere“) einen Stapel [Self-Discipline]. Aus: zwei Stapel, einer je Wert (bis 4.63.306).'],
    ['m2704Stack', "Memory „Ausdauer“ (212704): Power stapelt je 6 Ausdauer", 'b', "Spieltabelle (212704121-25): je 6 zurückgewonnene Ausdauer 1 Stapel, jeder hält 5 Netzüberquerungen, höchstens 99. Garena-Mitschnitte: bis 22 Stapel. Aus: nur ein Stapel (bis 4.63.308)."],
    ['m2704Tech', "Memory „Ausdauer“ (212704): auch die Angriffstechnik stapelt", 'b', "Spieltabelle (212704131-35): jede Erholung über 10 Ausdauer gibt 1 Stapel, jeder hält 5 Netzüberquerungen. Garena-Mitschnitte: bis 3 Stapel. Aus: nur einmal (bis 4.63.308)."],
    ['hoS3Nc', "Hoshiumis S3: Reflex nach der Annahme nur 1 Netzüberquerung", 'b', "Spieltabelle (26053141-43): 1 Netzüberquerung, Garena-Mitschnitte 9 von 9. Der Skilltext sagt 2. Aus: 2 (bis 4.63.308)."],
    ['hjR2Table', "Hinatas (Jazz) R2: Angriffstechnik bis 8 Stapel, beim Spike höchstens 20 %", 'b', "Spieltabelle: vor dem Spike bis 8 Stapel zu 5 % (59015221, Mitschnitte bis 6). Beim Spike werden daraus höchstens 20 % für 2 Netzüberquerungen (59015231). Aus: höchstens 4 Stapel bis zum Spike (bis 4.63.308)."],
    ['hjS1Nc', "Hinatas (Jazz) S1: Quick-Bonus hält ab dem Spike 2 Netzüberquerungen", 'b', "Spieltabelle (59011131), Garena- und JP-Mitschnitte 27 von 27. Aus: weg direkt nach dem Spike (bis 4.63.308)."],
    ['njS1Max', "Nishinoyas (Jazz) S1: höchstens 3 Stapel [Steadfast]", 'b', "Spieltabelle (59031121): Grenze 3, Mitschnitte bis 3. Aus: keine Grenze (bis 4.63.308)."],
    ['saS1Nc', "Sakusas (SSR) S1: Receive +15 % nur bei der nächsten Annahme", 'b', "Spieltabelle (25101142): Der Bonus kommt mit der Annahme und hält 1 Netzüberquerung, Mitschnitte 15 von 15. Aus: vom Spike bis zur Annahme (bis 4.63.308)."],
    ['oiS2Nc', "Oikawas (Practice) S2: 9 statt 8 Netzüberquerungen", 'b', "Spieltabelle (12312111-13): 9 Netzüberquerungen, JP-Mitschnitte 13 von 13. Der Skilltext sagt 8. Aus: 8 (bis 4.63.308)."],
    ['aoS3Round', 'Aones (Blazing Beach) S3: [Lock Down] jeden Ballwechsel neu, R2 an alle Gegner', 'b', 'Garena-Mitschnitte (06.-09.12.2026, 63 Matches mit Aone auf dem Feld): Der Start-Stapel (Spieltabelle 52033211) kommt zu Beginn jedes Ballwechsels, [Lock Down] endet mit dem Ballwechsel (Buff 52033111, 1 Runde), jeder Gegner startet also jeden Ballwechsel mit 1 Stapel. R2 (52035211, Gegner punktet) gibt allen sechs Gegnern einen Stapel. Im Spiel 1,77 [Resilient Block] je Ballwechsel ohne Gegnerpunkt (Simulator vorher etwa 0,9, jetzt 1,5), mit Gegnerpunkt 6,0. Aus: Start-Stapel einmal je Match, R2 nur für den letzten Angreifer (bis 4.63.307).'],
    ['korS3Pos1', 'Korais S3-Strength/Spirit nur jeden zweiten Ballwechsel, wenn er auf Platz 1 startet', 'b', '303 Garena-CC-Mitschnitte mit Korai (06.-09.12.2026): Startet Korai auf Platz 1 der Aufstellung (erster Aufschläger), nimmt das Spiel den erneuerten Buff an jedem zweiten Ballwechsel-Ende gleich wieder weg (372 von 386 Fällen). Auf jedem anderen Platz bleibt er (946 von 948), mit und ohne R4. Aus: R4 entscheidet (Regel aus 4.63.302).'],
    ['korS3R4', 'Mit Korais R4: S3-Strength/Spirit jeden Ballwechsel', 'b', 'Garena-Mitschnitte (CC, 08./09.12.2026, Korai S3 Lv3 mit R4): Am Ende jedes Ballwechsels läuft der Buff aus und kommt sofort wieder, solange Awareness/Reflex über der Grenze liegen (22 von 22 Ballwechseln). Ohne R4 (Mitschnitte 06./07.12.) bleibt es jeder zweite Ballwechsel. Aus: auch mit R4 nur jeder zweite.'],
    ['korS3R1', 'Korais S3-Strength/Spirit schon in Ballwechsel 1', 'b', 'Garena-Mitschnitte (10 CC-Matches, 06.-09.12.2026): Korai bekommt den Buff mitten in Ballwechsel 1, sobald Awareness/Reflex nach seiner ersten Ballberührung über der Grenze liegen. Aus: erst ab Ballwechsel 2.'],
    ['korS3Round', 'Korais S3-Strength/Spirit nur jeden zweiten Ballwechsel', 'b', 'Mitgeschnittenes CC-Match (17.11.2026): Die Prüfung läuft am Ende eines Ballwechsels und gilt für den nächsten; ist der Buff noch aktiv, läuft er stattdessen aus. Aus: bei jedem Skill geprüft (bis 4.63.186).'],
    ['korS1Won', 'Korais S1-Stapel bleiben nach einem gewonnenen Ballwechsel', 'b', 'Korai WS S1 (+6 % Block, Power und Quick je Stapel): Im Kuroo-Blocks-Video waren die Stapel nach jedem gewonnenen Ballwechsel weg, nach dem verlorenen blieben sie. An: Sie halten nach jeder Berührung 2 Ballwechsel (bis 4.54).'],
    ['aoneMemLead', 'Aone-BB-Memory gibt den Mehrfach-Block-Bonus auch dem Anführer', 'b', 'DEF Technique & Block Boost: Aone BB (+15 % für den Träger, +12 % für die vordere Reihe). Kuroo hat damit rund 50 Mehrfach-Blocks angeführt, der Bonus stand nie im Buff-Fenster und passt nicht zu den Zahlen. An: wie bis 4.54.'],
    ['hwCdCut', 'Hirugamis S1 verkürzt auch Koganegawas High Wall', 'b', 'High Wall (+100 % Block-Stärke für die Block-Ult eines Mitspielers). Server-Mitschnitte (6 Matches, 72 Block-Ults): ab der 7. Netzüberquerung bereit, dann alle 8 (12 − 4), immer bei der ersten Block-Ult eines Mitspielers. Aus: wie 4.55 bis 4.63.197.'],
    ['stackTimers', 'Jeder Stapel läuft einzeln ab (Sugawara After-School R4)', 'b', 'Server-Mitschnitt: Sugawaras +4 % ATK Technique pro Punkt läuft je Stapel nach 8 Netzüberquerungen ab; bei Korais Ult-Spikes war immer genau 1 Stapel aktiv. Aus: alle Stapel teilen eine Uhr, die jeder neue Punkt neu startet (bis 4.63.200, dann fast immer 3 Stapel).'],
    ['blockLeadNear','Keine Block-Ult bereit: Zufall zwischen den zwei höchsten Block-Werten, wenn sie so viel % beieinander liegen', 'n', 'Server-Mitschnitte (6 Matches): Ohne bereite Ult führte Kuroo 19-, Hirugami 13-mal an, bei fast gleichem Block-Wert. Mit 10: normale Blocks pro Match Kuroo 3,8 / Hirugami 3,2 wie auf dem Server (vorher 4,5 / 2,3). 0 = immer der höhere (bis 4.63.199).'],
    ['blockUltRand', 'Zwei bereite Block-Ults: Zufall, wer den Block anführt', 'b', 'Haben mehrere Spieler vorne ihre Block-Ult bereit, führt einer von ihnen zufällig an (Server: Hirugami 11-, Kuroo 9-mal). Aus: der mit dem höheren Block-Wert (bis 4.63.197); dann bekam Kuroo High Wall fast immer.'],
    ['pickSkillFirst', 'Block und Annahme: Spieler mit bereitem Skill vor dem höheren Wert', 'b', 'Wie die Auto-Wahl im Spiel (Spielcode und Club-Contest-Mitschnitte mit Auto): erst eine bereite echte Ult für die Aktion, dann ein anderer bereiter Skill dafür, dann der höchste Block- oder Receive-Wert. Beim Angriff gilt das schon. Aus: Ohne bereite Ult zählt nur der Wert (bis 4.63.311). Für die ganze Reihenfolge des Spiels gehören dazu: kein Zufall bei zwei Block-Ults und 0 beim fast gleichen Block-Wert.'],
    ['ukaiAllUlts', 'Coach Ukai verkürzt jede Ult seines Ziels', 'b', 'Aus dem Nachspiel von 48 Club-Contest-Mitschnitten: Ukais −2 Netzüberquerungen gelten für jede Ult des Spielers, auf dem der Bonus liegt. Bei Korai (Winter Sports) mit R4 zählen auch die drei Versatile-Kontakte als Ult: Mit Ukai auf Korai kam sein Annahme-Skill 24-mal schon nach 2 Netzüberquerungen wieder (9 Matches), mit einem anderen Coach nie (14 Matches). Aus: nur S4 (bis 4.63.312).'],
    ['shS4Now', 'Shirabu (Blazing Beach) S4: Die Buffs zählen schon für das eigene Zuspiel', 'b', 'Aus dem Nachspiel von 15 Club-Contest-Mitschnitten: Spielt Shirabu im Awakening seinen FOCUSED SET, zählen Strength und Awareness aus S3 schon für dieses Zuspiel (43 Zuspiele). Die Dauer bleibt 2 Netzüberquerungen. Aus: erst nach dem Zuspiel (bis 4.63.312).'],
    ['awakenWait', 'Awakening: Eine volle Leiste wartet auf unser Zuspiel oder unseren Aufschlag', 'b', 'Aus dem Nachspiel von 48 Club-Contest-Mitschnitten (passt bei 99 von 113 Starts): Ist die Leiste nach unserer Annahme oder Rettung voll, beginnt das Awakening erst mit unserem Zuspiel. Ist sie nach unserem Punkt voll, beginnt es mit unserem Aufschlag. Dieses Zuspiel oder dieser Aufschlag ist schon verstärkt und verbraucht keinen der 8 Kontakte. Dasselbe gilt, wenn Zuspiel oder Aufschlag die Leiste selbst füllen. Ein Block oder Angriff, der die Leiste füllt, startet das Awakening sofort und ist nicht verstärkt. Ein Aufschlag als letzter der 8 Kontakte ist nicht mehr verstärkt. Aus: Das Awakening beginnt bei jedem Kontakt sofort (bis 4.63.313).'],
    ['awakenTouchOnly', 'Awakening: Ein Block ohne Ballberührung verbraucht keinen der 8 Kontakte', 'b', 'Aus dem Nachspiel von 48 Club-Contest-Mitschnitten: Geht der Block ins Leere, bleibt der Zähler der 8 Kontakte stehen (126 von 126). Ein Block mit Berührung zählt (86 von 90). Weil 6 von 10 Blocks den Ball nicht berühren, hält ein Awakening damit im Mittel gut einen Kontakt länger. Gehört zu den Block-Chancen oben. Aus: Jeder Block zählt (bis 4.63.313).'],
    ['amS4This', 'Atsumus PGS (Winter Break) ist selbst kritisch statt seines nächsten Passes', 'b', 'Atsumu WB S4: „guarantees the next set is Critical“. Aus (Standard): Ein PGS mit genug ATK Technique macht seinen nächsten Pass kritisch. An: der PGS selbst (bis 4.63.123).'],
    ['amR2Skills', 'Atsumus R2 (Winter Break) zählt jeden aktiven Pass-Skill', 'b', 'Atsumu WB R2: Mitgeschnittene JP-Matches (19.11.2026): Auch aktive Pass-Skills ohne Ult, z. B. Osamus (Winter Break) S2 und Nishinoyas (Jazz) S2, gaben einen R2-Stapel (+10 % Set für den PGS) und PGS-Cooldown −1, 7 von 7. Aus: nur Set-Ults (bis 4.63.227).'],
    ['amR2Others', 'Atsumus R2 (Winter Break) zählt nur Set-Ults der anderen', 'b', 'Atsumu WB R2: Jede Set-Ult verkürzt den PGS-Cooldown und gibt dem PGS +10 % Set. Aus (Standard): auch sein eigener PGS zählt. An: nur Set-Ults anderer Spieler.'],
    ['amS3First', 'Atsumus S3-Technique (Winter Break) zählt schon für die S4-Prüfung', 'b', 'Atsumu WB: Mitgeschnittene JP-Challenges (19.11.2026), 7 PGS: Beim PGS gibt der Server die +20 % ATK / +15 % DEF Technique aus S3 sofort, und erst danach prüft S4 „ATK Technique ≥ 40 %“ (21,1 % → 41,1 % und 39,8 % → 59,8 %, beide Male ist der nächste Pass kritisch). Aus: S3 erst nach dem PGS und nach der Prüfung (bis 4.63.218).'],
    ['amR2Once', 'Atsumus R2-Bonus (Winter Break) gilt nur für den nächsten PGS', 'b', 'Aus (Standard): Der +10 %-Set-Bonus je Set-Ult sammelt sich für den Rest des Matches. An: Er gilt nur für den nächsten PGS und beginnt danach wieder bei 0.'],
    ['osS1MemAw', 'Osamus S1 (Winter Break) rechnet auch die Awareness seiner Memory um', 'b', 'Osamu WB S1 senkt zum Anpfiff seine Awareness auf 0 % und gibt je 1 % +2 % Quick-Spike-Stärke. Aus (Standard): Die Awareness aus seiner Memory (z. B. Ushijima UR) zählt dabei nicht. An: Sie zählt mit.'],
    ['hjR4Tab', 'Hinata Jazz R4 senkt Awareness um 60 % je Stapel für 2 Netzüberquerungen', 'b', 'Spieltabelle (Buff 59015421): -60 % je Yearning-Stapel, hält 2 Netzüberquerungen. Zwei Mitschnitte vom 20./21.12.2026 bestätigen die 60 %, die Dauer steht nur in der Tabelle. Aus: -100 % (Skilltext) nur für den eigenen Angriff.'],
    ['memBench', 'Memories wirken auch von der Bank', 'b', 'Aus (Standard): Eine Memory wirkt nur, solange ihr Träger auf dem Feld steht. Auf der Bank löst sie nichts aus und gibt keine Boni, kommt er wieder rein, wirkt sie wieder. An: Memories wirken auch von der Bank (bis 4.59).'],
    ['benchBonds', 'Bonds zählen auch mit Bankspielern', 'b'], ['bondsOnEntry', 'Ein Bond startet auch im Match, sobald alle Mitglieder gemeinsam auf dem Feld stehen', 'b', 'Im Video deines Freundes (02.11.2026) kam „Competitive Power Up – Source: Term-End“ erst, als Kenma TE eingewechselt war und mit Lev TE auf dem Feld stand.'], ['bondsEndOnExit', 'Ein Bond endet, sobald eins seiner Mitglieder das Feld verlässt', 'b', 'In deinem Video vom 03.11.2026 stand beim Anpfiff mit Oikawa, Iwaizumi und Ushijima (alle School Festival) „Strength&Spirit Stat Up – Source: Player Bond – 12 %“ für einen Ballwechsel im Buff-Fenster. Nachdem Ushijima ausgewechselt war, kam es nicht mehr, obwohl Oikawa und Iwaizumi noch spielten. Kommen alle Mitglieder wieder zusammen aufs Feld, wirkt der Bond wieder.'], ['training', 'Training aus den Spieldateien (ab R; mit freiem Skill 3 alle Schritte)', 'b'], ['gallery', 'Player Gallery: Collection Value (0 bis 20000)', 'n', 'Die Zahl aus der Player Gallery im Spiel („Gallery Rewards“). Ihre Belohnungsstufen geben jedem Spieler feste Grundwerte nach Position, bei 10000 zum Beispiel +150 Power und +190 Block. Standard 10000 (alles gesammelt); trag hier deine eigene Zahl ein.'], ['bokutoAlwaysAwake', 'Bokuto (School Festival) startet im Awakening', 'b'],
    ['rotateOnSideOut', 'Die Rotation nach dem verlorenen ersten Punkt kommt erst beim Side-out', 'b', 'Wie im Volleyball (dein Freund, 03.11.2026): Punktet der Gegner, bleibt die Aufstellung, bis das Team den Aufschlag zurückholt. Bei 0:1 steht noch die Startaufstellung auf dem Feld. Aus: Das Team rotiert gleich nach dem verlorenen Punkt (bis 4.50).'],
    ['subBehindLibero', 'Wer für den Spieler hinter dem Libero eingewechselt wird und die Rolle des Liberos hat, bleibt hinter dem Libero', 'b', 'Wie im Spiel (getestet am 02.11.2026): Er kommt erst rein, wenn der Libero gehen muss, also wenn seine Position auf 4 oder 1 rotiert. Im CC rotiert das Team höchstens einmal. Ein Spieler einer anderen Rolle spielt sofort, und der Libero geht raus (dein Video2: Tanaka für Onagawa, Libero für OP, bei 0:1). Aus: Jeder kommt sofort rein (bis 4.36.2).'],
    ['subBehindLiberoOtherRole', 'Auch ein Spieler einer anderen Rolle bleibt hinter dem Libero', 'b', 'So rechnete der Simulator von 4.36.3 bis 4.50. Im Spiel nicht so: In deinem Video2 kam Tanaka (WS) für Onagawa (OP), den der Libero vertrat, und spielte bei 0:1 sofort auf Position 5.'],
    ['liberoSlotFirst', 'Stehen hinten zwei Spieler der Libero-Rolle, vertritt der Libero', 's', 'Wichtig, wenn nach den Wechseln zwei MBs hinten stehen: Den einen vertritt der Libero, der andere spielt. Im Spiel vertritt er den mit dem kleineren Receive-Wert.', [['rec', 'den mit dem kleineren Receive'], ['5', 'den auf Position 5'], ['6', 'den auf Position 6']]],
    ['liberoBench', 'Wer für den Libero rausgeht, zählt als Bankspieler', 'b', 'Bank-Effekte wirken auch hinter dem Libero (z. B. Kunimi SpF R2). Rausgehen für den Libero zählt wie eine Auswechslung, Zurückkommen wie eine Einwechslung (z. B. Tendo WB R4, Yamaguchi Halloween R4, Oikawas Inspired, Bokuto ScF). Wer beim Anpfiff hinter dem Libero steht, startet auf der Bank. Aus: wie bis 4.56.']]]
];
const OFF_RULES = ['blockStreak', 'finishLastRally', 'blockTimeOnce', 'subBehindLiberoOtherRole', 'kuS3Spirit', 'koR4Ult', 'korS1Won', 'aoneMemLead', 'memBench', 'amS4This', 'amR2Others', 'amR2Once', 'osS1MemAw', 'blockTagSkills']; // switches that are off when not set
//~X_UI.62
const getPath = (o, path) => path.split('.').reduce((a, k) => a == null ? a : a[k], o);
const setPath = (o, path, v) => { const ks = path.split('.'); let a = o; for (let i = 0; i < ks.length - 1; i++) a = a[ks[i]] = a[ks[i]] || {}; a[ks[ks.length - 1]] = v; };
function rulesHtml() {
  const DEFCC = pageCC();
  return `<div class="stack spage rules" style="gap:12px">
    <div class="sp-head"><h2>Regeln & Annahmen</h2><p class="hint">Das Spiel legt seine Formeln nicht offen. Die Standardwerte sind mit deinem CC-Video vom 01.11.2026 abgeglichen (SpecTr nach den vier Wechseln, Ukai-Bonus auf Korai, schnell gespielt): Im Video standen bei 0:28 10 Punkte und 139 Mio. auf der Uhr, der Simulator kommt hier auf etwa 140 Mio. bei 10 Punkten. Werte mit % sind Prozent.</p></div>
    ${RULES.map(([g, rows]) => `<details ${g === 'Match' || g === 'Gegner-KI' || g === 'Block-Chancen' ? 'open' : ''}><summary>${g}</summary><div class="fields wide">${rows.map(([path, label, t, hint, opts]) => {
      const v = getPath(S.cc, path);
      if (t === 'b') return `<label class="check" style="grid-column:1/-1"><input type="checkbox" data-rule="${path}" data-t="b" ${v ? 'checked' : v == null && !OFF_RULES.includes(path) ? 'checked' : ''}> ${esc(label)}</label>${hint ? `<p class="hint" style="grid-column:1/-1">${esc(hint)}</p>` : ''}`;
      if (t === 'r') {
        const eff = v != null ? v : path === 'blockKill' ? HFH.blockOld(S.cc).kill : HFH.blockOld(S.cc).hit;
        const shown = Math.round(eff * 1000) / 10;
        return `<label class="field rng" style="grid-column:1/-1"><span>${esc(label)} <b class="num" data-rv="${path}">${pct(shown / 100)}</b></span><input type="range" min="0" max="100" step="0.5" data-rule="${path}" data-t="r" value="${shown}"></label>${hint ? `<p class="hint" style="grid-column:1/-1">${esc(hint)}</p>` : ''}`;
      }
      if (t === 's') { const cur = path === 'blockScore' ? HFH.blockScoreMode(S.cc) : v; return `<label class="field"${opts ? ' style="grid-column:1/-1"' : ''}><span>${esc(label)}</span><select data-rule="${path}" data-t="s">${(opts || SPEC_OPTS).map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>${hint ? `<p class="hint" style="grid-column:1/-1">${esc(hint)}</p>` : ''}`; }
      const vv = v == null ? getPath(DEFCC, path) : v;
      const shown = t === 'p' ? Math.round((vv || 0) * 1000) / 10 : vv == null ? '' : vv;
      return `<label class="field"><span>${esc(label)}${t === 'p' ? ' (%)' : ''}</span><input type="number" step="any" data-rule="${path}" data-t="${t}" value="${esc(shown)}"></label>${hint ? `<p class="hint" style="grid-column:1/-1">${esc(hint)}</p>` : ''}`;
    }).join('')}${g === 'Block-Chancen' ? `<div class="row" style="grid-column:1/-1"><button class="btn small" id="rblockobs" type="button">Werte aus meinem Video</button><button class="btn small ghost" id="rblockbest" type="button">Bestlauf: kaum Block-Punkte</button></div><p class="hint" style="grid-column:1/-1">Aus deinem CC-Video vom 01.11.2026 (10 Ballwechsel): Der Block bekam fast jeden Gegnerangriff. Beim 1. Angriff eines Ballwechsels war keiner davon direkt Punkt, der Ball fiel fast immer auf unsere Seite. Ab dem 2. Angriff war etwa jeder zweite geblockte Ball direkt Punkt. Etwa 1 von 16 geblockten Bällen ging zum Gegner zurück. Etwa 1 von 5 Gegnerbällen kam ohne Angriff zurück (kein Block). Der Knopf setzt 95 %, 95 %, 0 %, 47 %, 6 %, 20 % freie Bälle, 45 % Punktchance für eigene Spikes, 94 % Dreier- und 6 % Doppelblocks und den Mehrfach-Block wie im Spiel.</p>` : ''}${g === 'Match' ? `<div class="row" style="grid-column:1/-1"><button class="btn small" id="rtimeobs" type="button">Zeit aus meinem Video</button></div><p class="hint" style="grid-column:1/-1">Aus deinem CC-Video vom 01.11.2026, schnell gespielt: etwa 27 s pro Punkt, 10 Punkte bis 0:27. Ein Ballkontakt dauert etwa 1 s, Skills und Ults kosten kaum extra. Vom Punkt bis zum nächsten Aufschlag vergehen etwa 9 s, der erste Aufschlag kommt nach etwa 6 s. Im Wechsel-Menü und im Buff-Fenster steht die Uhr. Endet ein Ballwechsel vor 0:00, kommt noch einer, und der wird zu Ende gespielt. Der Knopf setzt 1 s pro Ballkontakt, 0,3 s extra pro Skill, 0,6 s pro Ult, 9 s Pause, 6 s bis zum ersten Aufschlag, das Zu-Ende-Spielen und den Block als einen Sprung.</p>` : ''}</div></details>`).join('')}
    <div class="row"><button class="btn small" id="rreset">Standardwerte</button></div>
  </div>`;
}
function bindRules() {
  $('#side').querySelectorAll('[data-rule]').forEach(inp => inp.addEventListener('change', e => {
    const t = inp.dataset.t; if (t === 's') { if (inp.dataset.rule === 'oppSpecialty') setOppPick(inp.value); else setPath(S.cc, inp.dataset.rule, inp.value); save(); return; }
    let v = t === 'b' ? inp.checked : parseFloat(inp.value);
    if (t !== 'b' && isNaN(v)) return; if (t === 'p' || t === 'r') v = Math.max(0, Math.min(100, v)) / 100;
    setPath(S.cc, inp.dataset.rule, v); save();
  }));
  $('#side').querySelectorAll('input[data-t="r"]').forEach(inp => inp.addEventListener('input', () => { const o = $('#side').querySelector(`[data-rv="${inp.dataset.rule}"]`); if (o) o.textContent = pct(parseFloat(inp.value) / 100); }));
  // a best run like the friend's 265 Mio. (video 02.11.2026): only 1 of 9 blocks at the opponent's 2nd attack ended the rally, so
  // nearly every rally had both of Korai's spikes (simulator: about 242 Mio. instead of 216 Mio.)
  const ob2 = $('#rblockbest'); if (ob2) ob2.addEventListener('click', () => { S.cc.blockKill = 0.11; S.cc.blockKill1 = 0; save(); renderSide(); toast('Block-Punkte wie im Bestlauf deines Freundes: 1 von 9 ab dem 2. Angriff'); });
  const ob = $('#rblockobs'); if (ob) ob.addEventListener('click', () => { const c = HFH.calibCC(); for (const k of ['blockHit1', 'blockHit2', 'blockKill1', 'blockKill', 'blockBack', 'blockBack1', 'blockKillCrit', 'blockStreak', 'pOppFreeBall', 'pSpikePoint', 'firstSpikeReceived', 'blockScore', 'blockFollowTouch', 'oppBlockTouch']) S.cc[k] = c[k]; delete S.cc.blockLeadOnly; S.cc.blockers = c.blockers.slice(); save(); renderSide(); toast('Block-Werte aus deinem Video gesetzt'); });
  const ot = $('#rtimeobs'); if (ot) ot.addEventListener('click', () => { const c = HFH.calibCC(); S.cc.time = Object.assign({}, c.time); S.cc.finishLastRally = true; S.cc.blockTimeOnce = true; save(); renderSide(); toast('Zeit-Werte aus deinem Video gesetzt'); });
  $('#rreset').addEventListener('click', () => { S.cc = pageCC(); S.cc.oppWeek = true; S.oppBack = null; syncWeekOpp(); oppForTab(); const g = (S.profiles.mine || {}).gallery; if (g != null) S.cc.gallery = g; save(); renderSide(); toast('Regeln zurückgesetzt'); });
}
//~X_UI.63
function newsHtml() {
  if (!HFH.CHANGELOG && HFH.lazy) HFH.lazy('CHANGELOG').then(() => { if (HFH.CHANGELOG && S.tab === 'news') renderSide(); }, () => {}); // cc-schlank: the list loads on demand, then the page fills
  const list = HFH.changelog ? HFH.changelog(HFH.LANG) : [];
  return `<div class="stack spage news" style="gap:12px">
    <div class="sp-head"><h2>Was ist neu</h2><p class="hint">Aktuelle Version: <b class="num" data-noi18n>${esc(HFH.VERSION || '–')}</b></p><p class="hint">Größere Schritte sind zusammengefasst, das Neueste steht oben.</p></div>
    ${list.map((e, i) => `<section class="scard news-e"><h3><span data-noi18n>${VER_WORD()} ${esc(e.v)}</span>${i === 0 ? ' <span class="badge full">Neu</span>' : ''}<small data-noi18n>${esc(newsDate(e.date))}</small></h3><ul data-noi18n>${(e.items || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}
  </div>`;
}
// ---------------------------------------------------------------- Tierlist (11.11.2026, the owner's wish)
// The CC tier list in the look of hfh-builder's tier list maker: rows S to F, in each row the best on the left. The data comes
// from tools/tierlist (HFH.TIER in src/tier_data.js): every character on every slot of his position in the eight best teams,
// scored against the best free N/R card on that slot. A tap on a card shows its reason under the row; under each row
// "Warum Rang …?" lists all reasons in order. Texts in German and English (the other languages take English).
const TL = {rar: 'all', pos: 'all', gl: false, sel: null};
const TL_COL = {S: '#ff7f7f', A: '#ff9f7f', B: '#c97f34', C: '#e2bb45', D: '#ffff7f', E: '#dfff7f', F: '#bfff7f'};
const tlL = () => HFH.LANG === 'de' ? 0 : 1;
const tlV = v => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10).toLocaleString(HFH.LOC ? HFH.LOC() : 'de-DE', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %';
function tlShow(x) { const c = ch(x.id); return c && (TL.rar === 'all' || c.rarity === TL.rar) && (TL.pos === 'all' || c.pos === TL.pos) && (!TL.gl || x.g); }
function tlCard(x, rk, tag) {
  const c = ch(x.id), on = TL.sel === x.id;
  return `<${tag || 'button type="button"'} class="tl-c r-${c.rarity.toLowerCase()}" ${tag ? '' : `data-tlc="${x.id}" aria-pressed="${on}"`} title="${esc(c.name)} · ${tlV(x.v)}" data-noi18n>`
    + `<span class="tl-i">${HFH.ART.head(c)}</span>${posIcon(c.pos)}<span class="tl-k">${rk}</span><span class="tl-n">${esc(HFH.shortName(c.name))}</span></${tag || 'button'}>`;
}
function tierHtml() {
  const T = HFH.TIER, l = tlL();
  if (!T) return '<div class="stack spage"><p class="hint">Keine Daten.</p></div>';
  const chip = (k, v, lab) => `<button type="button" data-tlf="${k}" data-tlv="${v}" aria-pressed="${TL[k] === v}">${esc(lab)}</button>`;
  const rows = 'SABCDEF'.split('').map(t => {
    const all = T.list.filter(x => x.t === t), vis = all.filter(tlShow);
    const sel = vis.find(x => x.id === TL.sel);
    const cards = vis.map(x => tlCard(x, all.indexOf(x) + 1)).join('');
    const det = sel ? `<div class="tl-det" data-noi18n>${tlCard(sel, all.indexOf(sel) + 1, 'div')}<div><h3>${esc(ch(sel.id).name)} <small>· ${t} #${all.indexOf(sel) + 1} · ${tlV(sel.v)}${sel.g ? '' : (l ? ' · JP only' : ' · nur JP')}</small></h3><p>${esc(sel.why[l])}</p></div></div>` : '';
    const why = `<details class="tl-why" data-noi18n><summary>${l ? `Why rank ${t}?` : `Warum Rang ${t}?`} · ${vis.length} ${l ? (vis.length === 1 ? 'character' : 'characters') : (vis.length === 1 ? 'Charakter' : 'Charaktere')}</summary><p>${esc(T.ranks[t][l])}</p>`
      + (vis.length ? `<ol>${vis.map(x => `<li><b>${esc(ch(x.id).name)}</b> <span class="num">${tlV(x.v)}</span>${x.g ? '' : (l ? ' (JP only)' : ' (nur JP)')} – ${esc(x.why[l])}</li>`).join('')}</ol>` : '') + '</details>';
    return `<div class="tl-row"><div class="tl-l" style="background:${TL_COL[t]}" data-noi18n>${t}</div><div class="tl-cs">${cards}</div></div>${det}${why}`;
  }).join('');
  return `<div class="stack spage tl" style="gap:12px">
    <div class="sp-head" data-noi18n><h2>${l ? 'CC Tier List' : 'CC-Tierlist'}</h2>
      <p class="hint">${l ? `Every character on every slot of his position in the eight best teams (tab “Beste Teams”, JP and Global, against all four specialties), scored with the simulator against the best free N or R card on that slot. The number is the score he adds on his best slot. In each row the best stands on the left. Tap a card for its reason, or open “Why rank …?” under a row.`
        : `Jeder Charakter auf jedem Platz seiner Position in den acht besten Teams (Reiter „Beste Teams“, JP und Global, gegen alle vier Specialties), mit dem Simulator gerechnet gegen die beste freie N- oder R-Karte auf diesem Platz. Die Zahl ist, wie viel Score er auf seinem besten Platz dazubringt. In jeder Reihe steht links der Beste. Tippe auf eine Karte für die Begründung oder öffne „Warum Rang …?“ unter einer Reihe.`}</p>
      <p class="hint">${l ? 'Stand' : 'Stand'} ${esc(T.date)} · ${l ? 'simulator' : 'Simulator'} ${esc(T.ver)}. ${l ? 'Memories: each player his own (members of the best teams theirs from the team), potentials from the Potential Guide. Small differences (about 1 %) are within the measuring accuracy.' : 'Memories: jeder seine eigene (wer im besten Team steht, die aus dem Team), Potentials nach dem Potential-Guide. Kleine Unterschiede (etwa 1 %) liegen in der Messgenauigkeit.'}</p></div>
    <div class="tl-f" data-noi18n>
      <div class="chips" role="group" aria-label="Rarity">${chip('rar', 'all', l ? 'All rarities' : 'Alle Seltenheiten')}${['SP', 'UR', 'SSR', 'SR', 'R', 'N'].map(r => chip('rar', r, r)).join('')}</div>
      <div class="chips" role="group" aria-label="Position">${chip('pos', 'all', l ? 'All positions' : 'Alle Positionen')}${['WS', 'MB', 'S', 'Li', 'OP'].map(r => chip('pos', r, r)).join('')}</div>
      <div class="chips">${chip('gl', false, l ? 'All characters' : 'Alle Charaktere')}${chip('gl', true, l ? 'Global only' : 'Nur Global')}</div>
    </div>
    <div class="tl-tab">${rows}</div>
  </div>`;
}
function bindTier(side) {
  side.querySelectorAll('[data-tlf]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.tlf, v = b.dataset.tlv; TL[k] = k === 'gl' ? v === 'true' : v; renderSide(); }));
  side.querySelectorAll('[data-tlc]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.tlc; TL.sel = TL.sel === id ? null : id; const y = b.getBoundingClientRect().top; renderSide();
    const nb = $(`#side [data-tlc="${id}"]`); if (nb) { window.scrollBy(0, nb.getBoundingClientRect().top - y); nb.focus(); } }));
}
// ---------------------------------------------------------------- Tierlist v2 (04.12.2026, the owner: "es braucht ein neues System")
// From tools/tier2 (HFH.TIER2 in src/tier2_data.js), one ranking per region. Every SR+ character stands the whole match in
// each of the four best teams of the region (against each opponent specialty) and the team search rebuilds the team around
// him. The number is how close the best team with him comes to the best team (average of the four). A tap on a card shows
// his role, his share of the score, what he adds over an N card on his slot, the four specialties and his best team.
const TL2_SP = {receive: 'Receive', power: 'Power', quick: 'Quick', block: 'Block'};
const TL2_T = {
  de: {title: 'CC-Tierlist', gl: 'Global', jp: 'JP', m: 'Hauptangreifer', s: 'Stammspieler', w: 'Wechselspieler', l: 'Libero', src: 'Woher kommt sein Wert', srcHint: sp => `Gegen ${sp}: So viel schwächer wäre sein Team, wenn nur diese Wirkung seiner Karte fehlt (Skills und Memory; bei der Specialty: er zählt nicht für die Specialty-Stufe). Der Rest seines Werts sind seine Werte, eigene Angriffe, Block und Annahme.`, cut: ['Buffs für Mitspieler', 'Eigene Buffs', 'Stamina-Heilung', 'Moral', 'Schwächung des Gegners', 'Specialty-Stufe des Teams'], of: 'des besten Teams', adds: 'bringt', teamv: 'Team mit ihm', contrib: 'Beitrag', teamc: 'Team', role: 'Rolle', share: 'Anteil am Score', own: 'gegenüber einer N-Karte auf seinem Platz', vs: 'gegen', team: 'Sein bestes Team', show: 'Team', showT: sp => `Team gegen ${sp} als Aufstellung zeigen`, start: 'Start', end: 'Ende', li: 'Libero', why: r => `Warum Rang ${r}?`, n: k => `${k} ${k === 1 ? 'Charakter' : 'Charaktere'}`,
    hint: 'Jeder Charakter ab SR steht das ganze Match in den vier besten Teams seiner Region (Reiter „Beste Teams“, je eins gegen jede Specialty), als Stammspieler und als Hauptangreifer, und die Team-Suche baut das Team um ihn herum neu. Ab Rang D wird zusätzlich gründlicher gesucht und er wird auch als Wechselspieler getestet (kommt im Match rein oder geht raus). Die große Zahl ist sein Beitrag: wie viel schwächer dieses Team mit einer N-Karte auf seinem Platz wäre, in % des besten Teams (je Specialty die Variante, in der er am meisten bringt, dann der Mittelwert der vier). Daneben steht, wie nah das Team mit ihm an das beste Team herankommt. Tippe auf eine Karte für Rolle, Anteil am Score, sein bestes Team, woher sein Wert kommt (Buffs für Mitspieler, eigene Buffs, Stamina, Moral, Gegner) und die Begründung.',
    stand: (d, v) => `Stand ${d} · Simulator ${v}. Memories: jeder seine eigene, Potentials nach dem Potential-Guide. Unterschiede um 1 % liegen in der Messgenauigkeit.`,
    rank: {S: 'Trägt das Team: Mit einer N-Karte statt ihm wäre es 30 % oder mehr schwächer.', A: 'Sehr wichtig: bringt 18 bis 30 %.', B: 'Wichtig: bringt 10 bis 18 %.', C: 'Hilft spürbar: 5 bis 10 %.', D: 'Kleiner Vorteil: 2,5 bis 5 %.', E: 'Kaum mehr als eine N-Karte: 1 bis 2,5 %, nahe an der Messgenauigkeit.', F: 'Unter 1 %: Auf seinem besten Platz bringt er nicht mehr als eine N-Karte.', L: 'Liberos stehen extra: Im CC zählt nur der Score des Teams, und den ändert der Libero kaum. Mit einem N-Libero oder ganz ohne Libero kommt das Team auf fast denselben Score. Deshalb gibt es hier keinen Rang, nur die Liste.'}},
  en: {title: 'CC Tier List', gl: 'Global', jp: 'JP', m: 'Main scorer', s: 'Regular', w: 'Substitute', l: 'Libero', src: 'Where his value comes from', srcHint: sp => `Vs ${sp}: how much weaker his team would be if only this effect of his card were missing (skills and memory; for the specialty: he does not count for the specialty level). The rest of his value is his stats, own attacks, block and receive.`, cut: ['Buffs for team mates', 'Own buffs', 'Stamina heals', 'Morale', 'Weakening the opponent', 'Lineup specialty level'], of: 'of the best team', adds: 'adds', teamv: 'team with him', contrib: 'Contribution', teamc: 'Team', role: 'Role', share: 'share of the score', own: 'over an N card on his slot', vs: 'vs', team: 'His best team', show: 'Team', showT: sp => `Show the team vs ${sp} as a lineup`, start: 'Start', end: 'End', li: 'Libero', why: r => `Why rank ${r}?`, n: k => `${k} ${k === 1 ? 'character' : 'characters'}`,
    hint: 'Every character from SR up plays the whole match in the four best teams of his region (tab “Beste Teams”, one against each specialty), as a regular and as the main scorer, and the team search rebuilds the team around him. From rank D up the search goes deeper and he is also tested as a substitute (comes on or goes off during the match). The big number is his contribution: how much weaker that team would be with an N card on his slot, in % of the best team (per specialty the variant where he adds most, then the average of the four). Next to it: how close the team with him gets to the best team. Tap a card for his role, share of the score, his best team, where his value comes from (team buffs, own buffs, stamina, morale, opponent) and the reason.',
    stand: (d, v) => `As of ${d} · simulator ${v}. Memories: each his own, potentials from the Potential Guide. Differences of about 1 % are within the measuring accuracy.`,
    rank: {S: 'Carries the team: with an N card instead of him it would be 30 % or more weaker.', A: 'Very important: adds 18 to 30 %.', B: 'Important: adds 10 to 18 %.', C: 'Helps noticeably: 5 to 10 %.', D: 'Small edge: 2.5 to 5 %.', E: 'Hardly more than an N card: 1 to 2.5 %, close to the measuring accuracy.', F: 'Below 1 %: on his best slot he adds no more than an N card.', L: 'Liberos stand apart: in CC only the team score counts, and the libero hardly changes it. With an N libero or no libero at all the team reaches almost the same score. So there is no rank here, only the list.'}}
};
const TL2 = {reg: 'gl', rar: 'all', pos: 'all', sel: null};
const tl2L = () => TL2_T[HFH.LANG === 'de' ? 'de' : 'en'];
const tl2P = v => (Math.round(v * 10) / 10).toLocaleString(HFH.LOC ? HFH.LOC() : 'de-DE', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %';
// the reason in words, from the numbers
function tl2Why(x) {
  const de = HFH.LANG === 'de', c = ch(x.id), P = Object.entries(x.per), T = tl2L();
  const cv = p => p[1][2] || 0, hi = P.slice().sort((a, b) => cv(b) - cv(a))[0], lo = P.slice().sort((a, b) => cv(a) - cv(b))[0], out = [];
  if (x.role === 'm') out.push(de ? `Das beste Team um ihn spielt mit ihm als Hauptangreifer; er macht ${tl2P(x.share)} des Scores.` : `The best team around him plays him as the main scorer; he makes ${tl2P(x.share)} of the score.`);
  else if (x.role === 'l') out.push(de ? `Als Libero steht er für ${x.team.lf === 'off' ? 'niemanden' : x.team.lf} auf dem Feld. Mit ihm kommt das Team auf ${tl2P(x.v)} des besten Teams; mit einer N-Karte als Libero wäre es ${tl2P(x.b)} schwächer.` : `As the libero he stands in for ${x.team.lf === 'off' ? 'nobody' : x.team.lf}. With him the team reaches ${tl2P(x.v)} of the best team; with an N card as libero it would be ${tl2P(x.b)} weaker.`);
  else if (x.role === 'w') { const s = [0, 1, 2, 3, 4, 5].find(i => x.team.s[i] === x.id || x.team.e[i] === x.id), inn = s != null && x.team.e[s] === x.id; out.push(de ? `Im besten Team um ihn ist er Wechselspieler: Er ${inn ? 'kommt im Lauf des Matches aufs Feld' : 'beginnt und geht im Lauf des Matches vom Feld'} und macht ${tl2P(x.share)} des Scores.` : `In the best team around him he is a substitute: he ${inn ? 'comes on during the match' : 'starts and goes off during the match'} and makes ${tl2P(x.share)} of the score.`); }
  // 04.12.2026: with the attack plan "smart" the main scorer gets almost every set, the others score next to nothing themselves
  else if (x.share < 5) out.push(de ? `Im besten Team um ihn ist er Stammspieler. Der Angriffsplan gibt fast alle Zuspiele dem Hauptangreifer, deshalb punktet er selbst kaum (${tl2P(x.share)} des Scores); er zählt über Skills, Block und Annahme.` : `In the best team around him he is a regular. The attack plan gives almost every set to the main scorer, so he hardly scores himself (${tl2P(x.share)} of the score); he counts through skills, block and receive.`);
  else out.push(de ? `Im besten Team um ihn ist er Stammspieler und macht ${tl2P(x.share)} des Scores.` : `In the best team around him he is a regular and makes ${tl2P(x.share)} of the score.`);
  if (x.own != null && x.role !== 'l') {
    if (x.own < 2) out.push(de ? `Sein Platz zählt dort kaum: Mit einer N-Karte statt ihm ist das Team höchstens 2 % schwächer. Selbst in dem Team, in dem er am meisten bringt, ist er kaum besser als eine N-Karte.` : `His slot hardly counts there: with an N card instead of him the team is at most 2 % weaker. Even in the team where he adds most he is hardly better than an N card.`);
    else out.push(de ? `Gegen ${TL2_SP[x.best]}, wo er am meisten bringt, wäre das Team mit einer N-Karte statt ihm ${tl2P(x.own)} schwächer.` : `Vs ${TL2_SP[x.best]}, where he adds most, the team would be ${tl2P(x.own)} weaker with an N card instead of him.`);
  }
  // 04.12.2026: where his value comes from (tools/tier2/cut.js), the biggest kind of effect
  if (x.cut) { const i = x.cut.indexOf(Math.max(...x.cut)), v = x.cut[i]; if (v >= 2) out.push(de ? `Am meisten zählt bei ihm: ${T.cut[i]} (ohne sie wäre das Team ${tl2P(v)} schwächer).` : `What counts most with him: ${T.cut[i].toLowerCase()} (without them the team would be ${tl2P(v)} weaker).`); else if (x.role !== 'l') out.push(de ? 'Seine Buffs, Heilungen und Debuffs bringen dem Team kaum etwas; er zählt über seine Werte und eigenen Aktionen.' : 'His buffs, heals and debuffs hardly help the team; he counts through his stats and own actions.'); }
  if (P.length > 1 && cv(hi) - cv(lo) >= 5) out.push(de ? `Am meisten bringt er gegen ${TL2_SP[hi[0]]} (${tl2P(cv(hi))}), am wenigsten gegen ${TL2_SP[lo[0]]} (${tl2P(cv(lo))}).` : `He adds most vs ${TL2_SP[hi[0]]} (${tl2P(cv(hi))}), least vs ${TL2_SP[lo[0]]} (${tl2P(cv(lo))}).`);
  if (P.length < 4) out.push(de ? `Nur gegen ${P.map(p => TL2_SP[p[0]]).join(', ')} gerechnet: In den anderen besten Teams gibt es keinen Platz für ${c.pos}.` : `Only rated vs ${P.map(p => TL2_SP[p[0]]).join(', ')}: the other best teams have no ${c.pos} slot for him.`);
  return out.join(' ');
}
function tl2Show(x) { const c = ch(x.id); return c && (TL2.rar === 'all' || c.rarity === TL2.rar) && (TL2.pos === 'all' || c.pos === TL2.pos); }
function tl2Card(x, rk, tag) {
  const c = ch(x.id), on = TL2.sel === x.id;
  return `<${tag || 'button type="button"'} class="tl-c r-${c.rarity.toLowerCase()}" ${tag ? '' : `data-tl2c="${x.id}" aria-pressed="${on}"`} title="${esc(c.name)} · ${tl2P(x.b)}" data-noi18n>`
    + `<span class="tl-i">${HFH.ART.head(c)}</span>${posIcon(c.pos)}<span class="tl-k">${rk}</span>${x.role === 'm' ? '<span class="tl-m" aria-label="main">★</span>' : ''}<span class="tl-n">${esc(HFH.shortName(c.name))}</span></${tag || 'button'}>`;
}
function tl2Det(x, t, rk) {
  const T = tl2L(), c = ch(x.id), hd = id => { const d = id && ch(id); return d ? `<span class="tl2-h${id === x.id ? ' me' : ''}" title="${esc(d.name)}">${HFH.ART.head(d)}</span>` : ''; };
  const R2 = HFH.PTEAM && HFH.PTEAM[TL2.reg], has = k => !!(R2 && R2.T[x.id] && R2.T[x.id][k]);
  const per = Object.keys(TL2_SP).map(k => { const p = x.per[k]; return `<tr${k === x.best ? ' class="on"' : ''}><td class="tl2-tb">${p && has(k) ? `<button type="button" class="btn small" data-tl2team="${x.id}" data-tl2sp="${k}" title="${esc(T.showT(TL2_SP[k]))}">${T.show}</button>` : ''}</td><th>${T.vs} ${TL2_SP[k]}</th>${p ? `<td class="num">${p[2] == null ? '–' : tl2P(p[2])}</td><td>${T[p[1]]}</td><td class="num">${tl2P(p[0])}</td><td class="num">${tl2P(p[3])}</td>` : '<td colspan="4">–</td>'}</tr>`; }).join('');
  const head = `<tr><th></th><th></th><th class="num">${T.contrib}</th><th>${T.role}</th><th class="num">${T.teamc}</th><th class="num">${T.share}</th></tr>`;
  const sub = x.team.s.some((id, i) => id !== x.team.e[i]);
  const mx = x.cut ? Math.max(5, ...x.cut) : 0;
  const src = x.cut ? `<div class="tl2-src"><b>${T.src}</b><small>${esc(T.srcHint(TL2_SP[x.best]))}</small>${x.cut.map((v, i) => `<div class="tl2-bar"><span>${T.cut[i]}</span><i style="width:${Math.max(0, v) / mx * 100}%"></i><span class="num">${tl2P(v)}</span></div>`).join('')}</div>` : '';
  const team = `<div class="tl2-team"><b>${T.team} (${T.vs} ${TL2_SP[x.best]}: ${T.adds} ${tl2P(x.per[x.best][2] || 0)}, ${T.teamv} ${tl2P(x.per[x.best][0])})</b><div class="tl2-row"><small>${sub ? T.start : ''}</small>${x.team.s.map(hd).join('')}${x.team.li ? `<small>${T.li}</small>${hd(x.team.li)}` : ''}</div>`
    + (sub ? `<div class="tl2-row"><small>${T.end}</small>${x.team.e.map(hd).join('')}</div>` : '') + '</div>';
  return `<div class="tl-det tl2-det" data-noi18n>${tl2Card(x, rk, 'div')}<div><h3>${esc(c.name)} <small>· ${t === 'L' ? 'Li' : t} #${rk} · ${T.adds} ${tl2P(x.b)} · ${T.teamv} ${tl2P(x.v)} ${T.of}</small></h3>
    <p class="tl2-tags"><span class="tl2-tag r-${x.role}">${T[x.role]}</span></p>
    <p>${esc(tl2Why(x))}</p><div class="tl2-perw"><table class="tl2-per"><thead>${head}</thead><tbody>${per}</tbody></table></div>${src}${team}</div></div>`;
}
function tier2Html() {
  const D2 = HFH.TIER2, T = tl2L(), L2 = D2[TL2.reg] || [];
  const chip = (k, v, lab) => `<button type="button" data-tl2f="${k}" data-tl2v="${v}" aria-pressed="${TL2[k] === v}">${esc(lab)}</button>`;
  const rows = 'SABCDEFL'.split('').map(t => {
    const all = L2.filter(x => x.t === t), vis = all.filter(tl2Show), sel = vis.find(x => x.id === TL2.sel);
    if (t === 'L' && !all.length) return '';
    const why = `<details class="tl-why" data-noi18n><summary>${t === 'L' ? T.l : T.why(t)} · ${T.n(vis.length)}</summary><p>${esc(T.rank[t])}</p>`
      + (vis.length ? `<ol>${vis.map(x => `<li><b>${esc(ch(x.id).name)}</b> <span class="num">${tl2P(x.b)}</span> – ${esc(tl2Why(x))}</li>`).join('')}</ol>` : '') + '</details>';
    return `<div class="tl-row"><div class="tl-l" style="background:${TL_COL[t] || '#b8c7d9'}" data-noi18n>${t === 'L' ? 'Li' : t}</div><div class="tl-cs">${vis.map(x => tl2Card(x, all.indexOf(x) + 1)).join('')}</div></div>${sel ? tl2Det(sel, t, all.indexOf(sel) + 1) : ''}${why}`;
  }).join('');
  return `<div class="stack spage tl" style="gap:12px">
    <div class="sp-head" data-noi18n><h2>${T.title}</h2><p class="hint">${esc(T.hint)}</p><p class="hint">${esc(T.stand(D2.date, D2.ver))}</p></div>
    <div class="tl-f" data-noi18n>
      <div class="chips" role="group" aria-label="Region">${chip('reg', 'gl', T.gl)}${chip('reg', 'jp', T.jp)}</div>
      <div class="chips" role="group" aria-label="Rarity">${chip('rar', 'all', HFH.LANG === 'de' ? 'Alle Seltenheiten' : 'All rarities')}${['SP', 'UR', 'SSR', 'SR'].map(r => chip('rar', r, r)).join('')}</div>
      <div class="chips" role="group" aria-label="Position">${chip('pos', 'all', HFH.LANG === 'de' ? 'Alle Positionen' : 'All positions')}${['WS', 'MB', 'S', 'Li', 'OP'].map(r => chip('pos', r, r)).join('')}</div>
    </div>
    <div class="tl-tab">${rows}</div>
  </div>`;
}
// ---------------------------------------------------------------- Tierlist v3 (14.12.2026, the owner: never rate a card by only
// putting him into a best team, "du hast ja schon die besten Teams pro Charakter und nimmst das dann als Beispiel", "auch für die
// Tierlisten"; rank = "Score des eigenen Bestteams"). From tools/tier3 (HFH.TIER2 with m: 3): per region every SR+ character with
// his OWN best team (the team search builds the team around him, he plays the whole match). The big number is that team's score in
// % of the best team (average of the four opponent specialties); next to it what he adds over an N card in his team and what he
// would reach only put on his best slot of the page team (spot, never his value).
const TL3_T = {
  de: {own: 'Eigenes Bestteam', spot: 'Nur eingesetzt', ownN: 'Beitrag', share: 'Anteil', role: 'Rolle', bench: 'Bank', team: 'Sein eigenes Bestteam', vs: 'gegen', start: 'Start', end: 'Ende', li: 'Libero', show: 'Team', showT: sp => `Sein Team gegen ${sp} als Aufstellung zeigen`,
    hint: 'Jede Karte ab SR wird nur mit ihrem eigenen Bestteam bewertet: Die Team-Suche baut um sie herum ein ganzes Team (sie spielt das ganze Match, auf den anderen Plätzen dürfen alle starken Karten, ihre Schulkameraden und Bond-Partner stehen, mit Wechseln, Libero, Bank und Aufschlag-Trick). Die große Zahl ist der Score dieses Teams in % des besten Teams der Seite, als Mittelwert gegen Receive, Power, Quick und Block. Eine Karte wird NIE nur in ein fertiges Bestteam getauscht und das als Wert genommen. Tippe auf eine Karte für ihr Team, die Zahlen je Gegner und die Begründung.',
    stand: (d, v) => `Stand ${d} · Simulator ${v}. Je Wert 1000 Matches auf denselben Seeds wie das beste Team (Abweichung meist unter ±0,5 %). Alle Spieler Lv. 80, Skills max, eigene Memory, Potentials nach dem Potential-Guide.`,
    rank: {S: 'Ein Team um ihn ist Meta: 97 % oder mehr des besten Teams.', A: 'Sehr stark: Sein Team kommt auf 93 bis 97 % des besten Teams.', B: 'Stark: 88 bis 93 %.', C: 'Gut spielbar: 82 bis 88 %.', D: 'Brauchbar: 75 bis 82 %.', E: 'Schwach: 65 bis 75 %.', F: 'Selbst das beste Team um ihn bleibt unter 65 % des besten Teams.', L: 'Liberos stehen extra: Im CC ändert der Libero den Score kaum. Ihr Wert ist hier der Score des besten Teams mit ihnen als Libero.'},
    m: 'Hauptangreifer', s: 'spielt das ganze Match', w: 'Wechselspieler', l: 'Libero'},
  en: {own: 'Own best team', spot: 'Only put in', ownN: 'Adds', share: 'Share', role: 'Role', bench: 'Bench', team: 'His own best team', vs: 'vs', start: 'Start', end: 'End', li: 'Libero', show: 'Team', showT: sp => `Show his team vs ${sp} as a lineup`,
    hint: 'Every card from SR up is rated only by its own best team: the team search builds a whole team around it (it plays the whole match; the other slots may take any strong card, its school mates and bond partners, with subs, libero, bench and serve trick). The big number is that team\'s score in % of the site\'s best team, averaged over Receive, Power, Quick and Block. A card is NEVER just swapped into a finished best team and rated by that. Tap a card for its team, the numbers per opponent and the reason.',
    stand: (d, v) => `As of ${d} · simulator ${v}. 1000 matches per value on the same seeds as the best team (error mostly below ±0.5 %). All players Lv 80, skills max, own memory, potentials from the Potential Guide.`,
    rank: {S: 'A team around him is meta: 97 % or more of the best team.', A: 'Very strong: his team reaches 93 to 97 % of the best team.', B: 'Strong: 88 to 93 %.', C: 'Good: 82 to 88 %.', D: 'Usable: 75 to 82 %.', E: 'Weak: 65 to 75 %.', F: 'Even the best team around him stays below 65 % of the best team.', L: 'Liberos stand apart: in CC the libero hardly changes the score. Their value here is the score of the best team with them as libero.'},
    m: 'main scorer', s: 'plays the whole match', w: 'substitute', l: 'libero'}
};
const tl3L = () => TL3_T[HFH.LANG === 'de' ? 'de' : 'en'];
function tl3Why(x) {
  const de = HFH.LANG === 'de', T = tl3L(), c = ch(x.id), P = Object.entries(x.per), nm = id => { const d = ch(id); return d ? HFH.shortName(d.name) : id; };
  const b = x.per[x.best], out = [];
  out.push(de ? `Bewertet mit seinem eigenen Bestteam: Die Team-Suche hat um ${HFH.shortName(c.name)} herum ein Team gebaut, in dem er das ganze Match spielt. Gemittelt über die ${P.length} Gegner kommt es auf ${tl2P(x.v)} des besten Teams.`
    : `Rated by his own best team: the team search built a team around ${HFH.shortName(c.name)} in which he plays the whole match. Averaged over the ${P.length} opponents it reaches ${tl2P(x.v)} of the best team.`);
  const rl = b[1] === 'm' ? (de ? 'als Hauptangreifer' : 'as the main scorer') : b[1] === 'l' ? (de ? 'als Libero' : 'as the libero') : b[1] === 'w' ? (de ? 'als Wechselspieler' : 'as a substitute') : (de ? `das ganze Match (Hauptangreifer: ${nm(x.team.main)})` : `the whole match (main scorer: ${nm(x.team.main)})`);
  out.push(de ? `Am besten gegen ${TL2_SP[x.best]}: ${tl2P(b[0])} des besten Teams, er spielt ${rl} und macht ${tl2P(b[3])} des Scores.` : `Best vs ${TL2_SP[x.best]}: ${tl2P(b[0])} of the best team; he plays ${rl} and makes ${tl2P(b[3])} of the score.`);
  const sch = c.school && [...new Set([...x.team.s, ...x.team.e])].filter(id => id !== x.id && ch(id) && ch(id).school === c.school).length;
  if (sch >= 2) out.push(de ? `Das Team ist um ihn gebaut: ${sch} weitere Spieler aus ${c.school} stehen mit ihm auf dem Feld (Schulbonus, gemeinsame Bonds).` : `The team is built around him: ${sch} more ${c.school} players stand on court with him (school bonus, shared bonds).`);
  if (x.spot != null && x.v - x.spot >= 1) out.push(de ? `Hätte man ihn nur auf seinen besten Platz im Bestteam der Seite gesetzt, wären es nur ${tl2P(x.spot)} gewesen: Sein eigenes Team holt ${tl2P(x.v - x.spot)} mehr heraus. Deshalb zählt nur das eigene Team.` : `Only put on his best slot of the site's best team he would reach just ${tl2P(x.spot)}: his own team gets ${tl2P(x.v - x.spot)} more. That is why only the own team counts.`);
  if (b[2] != null && b[1] !== 'l') out.push(b[2] < 1 ? (de ? `Sein eigener Anteil daran ist klein: Mit einer N-Karte auf seinem Platz wäre dieses Team weniger als 1 % schwächer, der Score kommt von den Mitspielern.` : `His own part in it is small: with an N card on his slot this team would be less than 1 % weaker; the score comes from the team mates.`)
    : (de ? `Er selbst trägt dazu ${tl2P(b[2])} bei: So viel schwächer wäre dieses Team mit einer N-Karte auf seinem Platz.` : `He himself adds ${tl2P(b[2])}: that much weaker this team would be with an N card on his slot.`));
  // 17.12.2026: a player can be in a team only once; a weak version of a player whose other card carries the best team loses that card
  const who = d => d.name.replace(/\s*\(.*\)\s*$/, ''), twin = (HFH.TIER2[TL2.reg] || []).filter(y => y.id !== x.id && ch(y.id) && who(ch(y.id)) === who(c) && y.v - x.v >= 10).sort((p, q) => q.v - p.v)[0];
  if (twin) out.push(de ? `Wichtig: Jeder Spieler darf nur einmal ins Team. Mit dieser Karte fehlt also seine Karte ${ch(twin.id).name} (${tl2P(twin.v)}), die die Bestteams trägt. Deshalb liegt diese Karte so weit hinten.` : `Note: a player can be in a team only once, so with this card his card ${ch(twin.id).name} (${tl2P(twin.v)}), which carries the best teams, is missing. That is why this card ranks so low.`);
  const lo = P.slice().sort((p, q) => p[1][0] - q[1][0])[0];
  if (P.length > 1 && b[0] - lo[1][0] >= 5) out.push(de ? `Am schwächsten gegen ${TL2_SP[lo[0]]} (${tl2P(lo[1][0])}).` : `Weakest vs ${TL2_SP[lo[0]]} (${tl2P(lo[1][0])}).`);
  if (P.length < 4) out.push(de ? `Nur gegen ${P.map(p => TL2_SP[p[0]]).join(', ')} gerechnet.` : `Only rated vs ${P.map(p => TL2_SP[p[0]]).join(', ')}.`);
  return out.join(' ');
}
function tl3Det(x, t, rk) {
  const T = tl3L(), T2 = tl2L(), c = ch(x.id), de = HFH.LANG === 'de';
  const hd = id => { const d = id && ch(id); return d ? `<span class="tl2-h${id === x.id ? ' me' : ''}" title="${esc(d.name)}">${HFH.ART.head(d)}</span>` : ''; };
  const R2 = HFH.PTEAM && HFH.PTEAM[TL2.reg], has = k => !!(R2 && R2.T[x.id] && R2.T[x.id][k]);
  const rl = r => r === 'm' ? T2.m : r === 'l' ? T2.l : r === 'w' ? T2.w : T2.s;
  const per = Object.keys(TL2_SP).map(k => { const p = x.per[k]; return `<tr${k === x.best ? ' class="on"' : ''}><td class="tl2-tb">${p && has(k) ? `<button type="button" class="btn small" data-tl2team="${x.id}" data-tl2sp="${k}" title="${esc(T.showT(TL2_SP[k]))}">${T.show}</button>` : ''}</td><th>${T.vs} ${TL2_SP[k]}</th>`
    + (p ? `<td class="num"><b>${tl2P(p[0])}</b></td><td class="num">${p[4] != null ? tl2P(p[4]) : '–'}</td><td>${esc(rl(p[1]))}</td><td class="num">${p[2] != null && p[1] !== 'l' ? tl2P(p[2]) : '–'}</td><td class="num">${tl2P(p[3])}</td>` : '<td colspan="5" class="muted">–</td>') + '</tr>'; }).join('');
  const head = `<tr><th></th><th></th><th class="num">${T.own}</th><th class="num">${T.spot}</th><th>${T.role}</th><th class="num">${T.ownN}</th><th class="num">${T.share}</th></tr>`;
  const sub = x.team.s.some((id, i) => id !== x.team.e[i]), bench = (x.team.bench || []).filter(id => !x.team.e.includes(id) && !x.team.s.includes(id));
  const team = `<div class="tl2-team"><b>${T.team} (${T.vs} ${TL2_SP[x.best]}: ${tl2P(x.per[x.best][0])} ${T2.of})</b><div class="tl2-row"><small>${sub ? T.start : ''}</small>${x.team.s.map(hd).join('')}${x.team.li ? `<small>${T.li}</small>${hd(x.team.li)}` : ''}</div>`
    + (sub ? `<div class="tl2-row"><small>${T.end}</small>${x.team.e.map(hd).join('')}</div>` : '') + (bench.length ? `<div class="tl2-row"><small>${T.bench}</small>${bench.map(hd).join('')}</div>` : '') + '</div>';
  return `<div class="tl-det tl2-det" data-noi18n>${tl2Card(x, rk, 'div')}<div><h3>${esc(c.name)} <small>· ${t === 'L' ? 'Li' : t} #${rk} · ${T.own} ${tl2P(x.v)} ${T2.of}</small></h3>
    <p class="tl2-tags"><span class="tl2-tag r-${x.role}">${T2[x.role]}</span></p>
    <p>${esc(tl3Why(x))}</p><div class="tl2-perw"><table class="tl2-per"><thead>${head}</thead><tbody>${per}</tbody></table></div>${team}
    <div class="row">${has(x.best) ? `<button type="button" class="btn small" data-tl2team="${x.id}" data-tl2sp="${x.best}">${de ? 'Aufstellung mit Wechseln zeigen' : 'Show lineup with subs'}</button>` : ''}<a class="btn small" href="/#cc/resonance/${x.id}" target="_top" title="${de ? 'Seine Stärke auf jeder Resonanz-Stufe im eigenen Bestteam' : 'His strength on every resonance step in his own best team'}">${de ? 'Reicht R2 oder braucht er R4?' : 'Is R2 enough or does he need R4?'}</a></div></div></div>`;   // 22.12.2026 (nur Hub): Link zur Resonanz-Seite reso/
}
// 24.12.2026: the list compares every own team with the best teams the page had when it was computed (TL3_BASE: the versions of their tabs).
// When one of them is newer, the page says so, and it names the cards of the region that came out since and are not in the list yet.
const TL3_BASE = {gl: {b_g_r: 22, b_g_q: 22, b_g_p: 26, b_g_b: 25}, jp: {b_jp_r: 20, b_jp_p: 28, b_jp_q: 24, b_jp_b: 28}};
// TL3_NEW: the teams that are newer (v: their versions; for any other version these numbers say nothing), since when, how much stronger, and
// avg: [version, BEST_AVG] of the teams of TL3_BASE. The pages under #me count in per cent of those too (tools/me/lib.cjs, listNew and listAvg).
const TL3_NEW = {gl: {date: '24.12.2026', from: 13, to: 18, v: {b_g_r: 23, b_g_q: 23, b_g_p: 27, b_g_b: 26}, avg: {b_g_r: [22, 304230106], b_g_q: [22, 284186414], b_g_p: [26, 334812789], b_g_b: [25, 297431353]}}};
function tl3Since(reg) {
  const de = HFH.LANG === 'de', B = TL3_BASE[reg] || {}, ks = Object.keys(B).filter(k => FIXED[k]), neu = ks.filter(k => FIXED[k].v !== B[k]), X = TL3_NEW[reg], N = X && neu.every(k => FIXED[k].v === X.v[k]) ? X : null; if (!neu.length) return '';
  const li = l => l.length > 1 ? l.slice(0, -1).join(', ') + (de ? ' und ' : ' and ') + l[l.length - 1] : l[0], nm = id => HFH.shortName(ch(id).name), have = new Set((HFH.TIER2[reg] || []).map(x => x.id));
  const miss = D.characters.filter(c => ['SP', 'UR', 'SSR', 'SR'].includes(c.rarity) && (reg === 'jp' || HFH.isGlobal(c.id)) && !have.has(c.id)).map(c => c.id);
  const inT = k => { const t = FIXED[k].team(); return new Set([...Object.values(t.slots), t.libero, ...(t.bench || [])].filter(Boolean).map(p => p.id)); }, sets = ks.map(inT), all = miss.filter(id => sets.every(x => x.has(id)));
  const R = TL2_T[de ? 'de' : 'en'][reg], n = neu.length === ks.length ? (de ? 'neue Bestteams gegen alle vier Specialties' : 'new best teams against all four specialties') : (de ? `neue Bestteams gegen ${li(neu.map(k => TL2_SP[FIXED[k].opp]))}` : `new best teams against ${li(neu.map(k => TL2_SP[FIXED[k].opp]))}`);
  const gain = N ? (de ? `, sie sind ${N.from} bis ${N.to} % stärker als die davor` : `, ${N.from} to ${N.to} % stronger than the ones before`) : '';
  return `<p class="hint basic tl3-since"><b>${esc(de ? `${N ? `Seit dem ${N.date}` : 'Inzwischen'} gibt es für ${R} ${n}${gain}.` : `N${n.slice(1)} for ${R}${N ? ` since ${N.date}` : ' are out'}${gain}.`)}</b> ${esc(de ? `Die Prozente hier vergleichen noch mit den Bestteams davor. Gegen die neuen wären sie niedriger, die Reihenfolge der Karten bleibt ein guter Anhaltspunkt.` : `The percentages here still compare with the best teams before that. Against the new ones they would be lower; the order of the cards remains a good guide.`)}`
    + (miss.length ? ' ' + esc(de ? `Noch nicht in der Liste: ${li(miss.map(nm))}.` : `Not in the list yet: ${li(miss.map(nm))}.`) : '')
    + (all.length ? ' ' + esc(de ? `${li(all.map(nm))} ${all.length > 1 ? 'stehen' : 'steht'} in allen ${ks.length} Bestteams.` : `${li(all.map(nm))} ${all.length > 1 ? 'are' : 'is'} in all ${ks.length} best teams.`) : '') + '</p>';
}
function tier3Html() {
  const D2 = HFH.TIER2, T = tl3L(), T2 = tl2L(), L2 = D2[TL2.reg] || [];
  const chip = (k, v, lab) => `<button type="button" data-tl2f="${k}" data-tl2v="${v}" aria-pressed="${TL2[k] === v}">${esc(lab)}</button>`;
  const card = (x, rk, tag) => tl2Card(Object.assign({}, x, {b: x.v}), rk, tag);
  const rows = 'SABCDEFL'.split('').map(t => {
    const all = L2.filter(x => x.t === t), vis = all.filter(tl2Show), sel = vis.find(x => x.id === TL2.sel);
    if (t === 'L' && !all.length) return '';
    const why = `<details class="tl-why" data-noi18n><summary>${t === 'L' ? T2.l : T2.why(t)} · ${T2.n(vis.length)}</summary><p>${esc(T.rank[t])}</p>`
      + (vis.length ? `<ol>${vis.map(x => `<li><b>${esc(ch(x.id).name)}</b> <span class="num">${tl2P(x.v)}</span> – ${esc(tl3Why(x))}</li>`).join('')}</ol>` : '') + '</details>';
    return `<div class="tl-row"><div class="tl-l" style="background:${TL_COL[t] || '#b8c7d9'}" data-noi18n>${t === 'L' ? 'Li' : t}</div><div class="tl-cs">${vis.map(x => card(x, all.indexOf(x) + 1)).join('')}</div></div>${sel ? tl3Det(sel, t, all.indexOf(sel) + 1) : ''}${why}`;
  }).join('');
  return `<div class="stack spage tl" style="gap:12px">
    <div class="sp-head" data-noi18n><h2>${T2.title}</h2><p class="hint">${esc(T.hint)}</p><p class="hint">${esc(T.stand(D2.date, D2.ver))}</p>${tl3Since(TL2.reg)}${D2.part ? (() => { const de = HFH.LANG === 'de', a = de ? ' und ' : ' and ', li = l => l.length > 1 ? l.slice(0, -1).join(', ') + a + l[l.length - 1] : l[0], miss = ['SP', 'UR', 'SSR', 'SR'].filter(r => !D2.part.includes(r)).concat([de ? 'Liberos' : 'liberos']);
      return `<p class="hint"><b>${esc(de ? `Bisher nur ${li(D2.part)}. ${li(miss)} werden gerade berechnet und kommen in den nächsten Tagen dazu.` : `So far only ${li(D2.part)}. ${li(miss)} are being calculated and follow in the next days.`)}</b></p>`; })() : ''}</div>
    <div class="tl-f" data-noi18n>
      <div class="chips" role="group" aria-label="Region">${chip('reg', 'gl', T2.gl)}${chip('reg', 'jp', T2.jp)}</div>
      <div class="chips" role="group" aria-label="Rarity">${chip('rar', 'all', HFH.LANG === 'de' ? 'Alle Seltenheiten' : 'All rarities')}${['SP', 'UR', 'SSR', 'SR'].map(r => chip('rar', r, r)).join('')}</div>
      <div class="chips" role="group" aria-label="Position">${chip('pos', 'all', HFH.LANG === 'de' ? 'Alle Positionen' : 'All positions')}${['WS', 'MB', 'S', 'Li', 'OP'].map(r => chip('pos', r, r)).join('')}</div>
    </div>
    <div class="tl-tab">${rows}</div>
  </div>`;
}
function bindTier2(side) {
  side.querySelectorAll('[data-tl2f]').forEach(b => b.addEventListener('click', () => { TL2[b.dataset.tl2f] = b.dataset.tl2v; if (b.dataset.tl2f === 'reg' && !(HFH.TIER2[TL2.reg] || []).some(x => x.id === TL2.sel)) TL2.sel = null; renderSide(); }));
  side.querySelectorAll('[data-tl2team]').forEach(b => b.addEventListener('click', () => lineupDlg(TL2.reg, +b.dataset.tl2team, b.dataset.tl2sp)));
  side.querySelectorAll('[data-tl2c]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.tl2c; TL2.sel = TL2.sel === id ? null : id; const y = b.getBoundingClientRect().top; renderSide();
    const nb = $(`#side [data-tl2c="${id}"]`); if (nb) { window.scrollBy(0, nb.getBoundingClientRect().top - y); nb.focus(); } }));
}
//~X_UI.64
const ptDe = () => HFH.LANG === 'de';
//~X_UI.65
function ptList() {
  const T2 = HFH.TIER2 && HFH.TIER2[PT.reg] || [], R = HFH.PTEAM[PT.reg], seen = new Set(), out = [];
  for (const x of T2) if (R.T[x.id]) { out.push({id: x.id, t: x.t, best: x.best}); seen.add(x.id); }
  for (const id of Object.keys(R.T)) if (!seen.has(+id)) out.push({id: +id, t: '', best: Object.keys(R.T[id])[0]});
  const q = PT.q.trim().toLowerCase();
  return out.filter(x => { const c = ch(x.id); return c && (PT.rar === 'all' || c.rarity === PT.rar) && (PT.pos === 'all' || c.pos === PT.pos) && (!q || c.name.toLowerCase().includes(q)); });
}
function ptDet(x) {
  const de = ptDe(), R = HFH.PTEAM[PT.reg], per = R.T[x.id], c = ch(x.id), sp = per[PT.sp] ? PT.sp : x.best in per ? x.best : Object.keys(per)[0];
  const [v, own, role] = per[sp], t = ptTeam(PT.reg, x.id, sp), main = t.coach && t.coach.target;
  const hd = (q, lab) => { const d = q && ch(q.id); return d ? `<span class="pt-p${q.id === x.id ? ' me' : ''}" title="${esc(d.name)}"><span class="tl2-h">${HFH.ART.head(d)}</span><small>${esc(HFH.shortName(d.name))}${q.id === main ? ' ★' : ''}</small>${lab ? `<em>${esc(lab)}</em>` : ''}</span>` : ''; };
  const subIn = new Map(t.subs.map(s => [s.out, s]));
  const endOf = id => { let s = subIn.get(id), last = id; const seen = new Set(); while (s && !seen.has(s.in)) { seen.add(s.in); last = s.in; s = subIn.get(s.in); } return last; };
  const byId = id => [...Object.values(t.slots), ...t.bench].find(q => q && q.id === id);
  const start = [1, 2, 3, 4, 5, 6].map(s => t.slots[s]), ends = start.map(q => byId(endOf(q.id)));
  const usedB = new Set(t.subs.map(s => s.in)), extra = t.bench.filter(q => !usedB.has(q.id));
  const nm = id => { const d = ch(id); return d ? HFH.shortName(d.name) : id; };
  const subs = t.subs.slice().sort((a, b) => a.afterRally - b.afterRally).map(s => de ? `${nm(s.in)} für ${nm(s.out)} nach Ballwechsel ${s.afterRally}` : `${nm(s.in)} for ${nm(s.out)} after rally ${s.afterRally}`);
  const lf = t.liberoFor === 'off' ? (de ? 'niemanden' : 'nobody') : t.liberoFor;
  const info = [
    main ? `${de ? 'Hauptangreifer' : 'Main scorer'}: ${nm(main)}` : '',
    t.libero ? `${de ? 'Libero für' : 'Libero for'} ${lf}` : '',
    t.blockLead ? `${de ? 'Block-Leader' : 'Block leader'}: ${nm(t.blockLead)}` : '',
    t.concedeFirst ? (de ? 'Aufschlag-Trick (ersten Punkt abgeben): an' : 'Serve trick (give the first point away): on') : '',
    t.finisher ? `${de ? 'Punktmacher' : 'Point maker'}: ${nm(t.finisher)}` : ''].filter(Boolean);
  const tabs = Object.keys(TL2_SP).map(k => per[k] ? `<button type="button" data-ptsp="${k}" aria-pressed="${k === sp}">${de ? 'gegen' : 'vs'} ${TL2_SP[k]}<small>${tl2P(per[k][0])}</small></button>` : '').join('');
  const subRow = ends.some((q, i) => q.id !== start[i].id);
  const T = tl2L();
  return `<div class="pt-det" data-noi18n><h3>${esc(c.name)}${x.t ? ` <small>· Tierlist ${x.t === 'L' ? 'Li' : x.t}</small>` : ''}</h3>
    <div class="chips pt-sps" role="group" aria-label="${de ? 'Gegner' : 'Opponent'}">${tabs}</div>
    <p class="pt-sum">${de ? `Gegen ${TL2_SP[sp]}: Dieses Team kommt auf ${tl2P(v)} des besten Teams. Er ist dort ${T[role]}${own != null && role !== 'l' ? `; mit einer N-Karte statt ihm wäre es ${tl2P(own)} schwächer` : ''}.` : `Vs ${TL2_SP[sp]}: this team reaches ${tl2P(v)} of the best team. He is ${T[role].toLowerCase()} there${own != null && role !== 'l' ? `; with an N card instead of him it would be ${tl2P(own)} weaker` : ''}.`}</p>
    <div class="pt-team"><div class="pt-row"><b>${subRow ? (de ? 'Start' : 'Start') : (de ? 'Feld' : 'Court')}</b>${start.map(q => hd(q)).join('')}</div>
    ${subRow ? `<div class="pt-row"><b>${de ? 'Ende' : 'End'}</b>${ends.map(q => hd(q)).join('')}</div>` : ''}
    <div class="pt-row"><b>Libero</b>${t.libero ? hd(t.libero) : '–'}${extra.length ? `<b class="pt-b2">${de ? 'Bank' : 'Bench'}</b>${extra.map(q => hd(q)).join('')}` : ''}</div></div>
    ${subs.length ? `<p class="small"><b>${de ? 'Wechsel' : 'Substitutions'}:</b> ${esc(subs.join(' · '))}</p>` : ''}
    ${HFH.shirabuNote(t)}
    ${info.length ? `<p class="small">${esc(info.join(' · '))}</p>` : ''}
    <p class="small muted">${de ? 'Alle Spieler Lv. 80 mit allen Skills auf Max, eigener Memory und Potentials nach dem Potential-Guide; Cheers mit 6 Sternen. Im Testlabor zählen die Cheers und Sammlungen des Testlabors; sind sie niedriger, liegt der Score dort etwas tiefer.' : 'All players Lv 80 with every skill max, their own memory and potentials from the Potential Guide; cheers at 6 stars. In the test lab the test lab’s cheers and collections count; if they are lower, the score there is a bit lower.'}</p>
    <div class="row"><button type="button" class="btn small" data-ptshow="${x.id}" data-ptloadsp="${sp}">${de ? 'Als Aufstellung zeigen' : 'Show as lineup'}</button><button type="button" class="btn small" data-ptload="${x.id}" data-ptloadsp="${sp}">${de ? 'Im Testlabor öffnen' : 'Open in the test lab'}</button></div></div>`;
}
// 08.12.2026 (the owner: "links von jeder Speciality mit show team, dann so ein Popup-Fenster mit dem Lineup, Coach, Subs"):
// the best team of a player against one opponent specialty (HFH.PTEAM) as a real lineup: court with the net on top
// (front 4 3 2, back 5 6 1), start and end court when players are subbed, libero, bench, coach, substitutions.
function lineupDlg(reg, id, sp) {
  const de = ptDe(), R = HFH.PTEAM && HFH.PTEAM[reg], per = R && R.T[id], c = ch(id); if (!per || !per[sp] || !c) return;
  const t = ptTeam(reg, id, sp), [v, own, role] = per[sp], main = t.coach && t.coach.target, T = tl2L();
  const L = luTeam(t, main, id, de ? 0 : 1), nm = L.nm;
  const co = typeof coachOf === 'function' ? coachOf(t.coach) : null;
  const sum = de ? `Gegen ${TL2_SP[sp]}: Team ${tl2P(v)} des besten Teams. ${HFH.shortName(c.name)} ist dort ${T[role]}${own != null && role !== 'l' ? `, mit einer N-Karte statt ihm wäre es ${tl2P(own)} schwächer` : ''}.`
    : `Vs ${TL2_SP[sp]}: team ${tl2P(v)} of the best team. ${HFH.shortName(c.name)} is ${T[role].toLowerCase()} there${own != null && role !== 'l' ? `; with an N card instead of him it would be ${tl2P(own)} weaker` : ''}.`;
  const tabs = Object.keys(TL2_SP).map(k => per[k] ? `<button type="button" data-lusp="${k}" aria-pressed="${k === sp}">${de ? 'gegen' : 'vs'} ${TL2_SP[k]}<small>${tl2P(per[k][0])}</small></button>` : '').join('');
  const old = document.getElementById('luDlg'); if (old) old.remove();
  const dlg = document.createElement('dialog'); dlg.className = 'iv-dlg lu-dlg'; dlg.id = 'luDlg'; dlg.setAttribute('data-noi18n', ''); dlg.setAttribute('aria-labelledby', 'luT');
  dlg.innerHTML = `<div class="iv-dh"><h3 id="luT">${esc(c.name)} · ${reg === 'jp' ? 'JP' : 'Global'}</h3><span class="iv-gap" style="flex:1"></span><button type="button" class="iv-x" id="luX" aria-label="${de ? 'Schließen' : 'Close'}">${AI_X}</button></div>
    <div class="iv-db"><div class="chips pt-sps lu-sps" role="group" aria-label="${de ? 'Gegner' : 'Opponent'}">${tabs}</div>
    <p class="lu-sum">${esc(sum)}</p>
    ${L.courts}
    <div class="lu-side">${L.libero}
      <div><b>Coach</b>${co ? `<span class="lu-co">${coachAvHtml(co, t.coach)}<span>${esc(co.name)}${main ? `<small>${de ? 'stärkt' : 'boosts'} ${esc(nm(main))}</small>` : ''}</span></span>` : '–'}</div>
      ${L.bench}</div>
    ${L.subs}
    ${HFH.shirabuNote(t)}
    ${L.info}
    ${HFH.memWhyList ? (m => m ? `<div><b>${de ? 'Memories: warum diese, wann welche' : 'Memories: why these, when which'}</b>${m}</div>` : '')(HFH.memWhyList([...Object.values(t.slots), t.libero, ...t.bench], de ? 'de' : 'en', (q, full) => full ? (ch(q) ? ch(q).name : '') : nm(q), esc)) : ''}
    ${HFH.teamWhyHtml ? HFH.teamWhyHtml(t, {lang: de ? 'de' : 'en', mode: 'cc', nameOf: q => nm(q), esc}) : ''}
    <p class="small muted">${de ? 'Grün umrandet: kommt ins Spiel oder geht raus. Alle Spieler Lv. 80, Skills auf Max, eigene Memory, Potentials nach dem Potential-Guide.' : 'Green outline: comes in or goes out. All players Lv 80, max skills, own memory, potentials from the Potential Guide.'}</p>
    <div class="row"><button type="button" class="btn small" id="luLoad">${de ? 'Im Testlabor öffnen' : 'Open in the test lab'}</button></div></div>`;
  document.body.appendChild(dlg);
  const close = () => { try { dlg.close(); } catch (e) {} dlg.remove(); };
  dlg.querySelector('#luX').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.querySelectorAll('[data-lusp]').forEach(b => b.addEventListener('click', () => lineupDlg(reg, id, b.dataset.lusp)));
  dlg.querySelector('#luLoad').addEventListener('click', () => { close(); PT.reg = reg; ptLoad(id, sp); });
  try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
}
function pteamHtml() {
  const de = ptDe(), L2 = ptList(), D2 = HFH.PTEAM;
  const chip = (k, v, lab) => `<button type="button" data-ptf="${k}" data-ptv="${v}" aria-pressed="${PT[k] === v}">${esc(lab)}</button>`;
  const sel = L2.find(x => x.id === PT.sel);
  const cards = L2.map(x => { const c = ch(x.id), on = PT.sel === x.id; return `<button type="button" class="tl-c r-${c.rarity.toLowerCase()}" data-ptc="${x.id}" aria-pressed="${on}" title="${esc(c.name)}" data-noi18n><span class="tl-i">${HFH.ART.head(c)}</span>${posIcon(c.pos)}${x.t ? `<span class="tl-k">${x.t === 'L' ? 'Li' : x.t}</span>` : ''}<span class="tl-n">${esc(HFH.shortName(c.name))}</span></button>`; }).join('');
  return `<div class="stack spage tl pt" style="gap:12px">
    <div class="sp-head" data-noi18n><h2>${de ? 'Bestes Team je Spieler' : 'Best team per player'}</h2>
      <p class="hint">${de ? 'Tippe auf einen Spieler: Du siehst das beste Team, das die Team-Suche um ihn herum gefunden hat, gegen jede Specialty des Gegners (aus der Tierliste). „Im Testlabor öffnen“ legt das Team im Testlabor als neues Team an.' : 'Tap a player to see the best team the team search found around him, against each opponent specialty (from the tier list). “Open in the test lab” adds the team as a new team in the test lab.'}</p>
      <p class="hint">${de ? `Stand ${D2.date} · Simulator ${D2.ver}.` : `As of ${D2.date} · simulator ${D2.ver}.`}</p></div>
    <div class="tl-f" data-noi18n>
      <div class="chips" role="group" aria-label="Region">${chip('reg', 'gl', 'Global')}${chip('reg', 'jp', 'JP')}</div>
      <div class="chips" role="group" aria-label="Rarity">${chip('rar', 'all', de ? 'Alle Seltenheiten' : 'All rarities')}${['SP', 'UR', 'SSR', 'SR'].map(r => chip('rar', r, r)).join('')}</div>
      <div class="chips" role="group" aria-label="Position">${chip('pos', 'all', de ? 'Alle Positionen' : 'All positions')}${['WS', 'MB', 'S', 'Li', 'OP'].map(r => chip('pos', r, r)).join('')}</div>
      <input type="search" id="ptq" class="pk-q pt-q" placeholder="${de ? 'Name suchen' : 'Search name'}" value="${esc(PT.q)}" aria-label="${de ? 'Name suchen' : 'Search name'}">
    </div>
    ${sel ? ptDet(sel) : ''}
    <div class="tl-cs pt-grid">${cards || `<p class="muted">${de ? 'Kein Spieler passt zum Filter.' : 'No player matches the filter.'}</p>`}</div>
  </div>`;
}
function ptLoad(id, sp) {
  const de = ptDe(), reg = PT.reg, c = ch(id), t = ptTeam(reg, id, sp); if (!t || !c) return;
  if (S.running || AI.run || aiAll || IMP.run) { toast(de ? 'Erst die laufende Berechnung abwarten' : 'Wait for the running calculation first', '', true); return; }
  if (VER.v !== reg) setVer(reg, VER.us);
  if (S.prof !== 'lab') switchProfile('lab');
  if (normalTeams() >= TEAM_MAX) { toast(de ? 'Das Testlabor ist voll' : 'The test lab is full', de ? `Höchstens ${TEAM_MAX} Teams: lösche erst eins.` : `At most ${TEAM_MAX} teams: delete one first.`, true); renderAll(); return; }
  save(); S.teams.push({name: `${HFH.shortName(c.name)} · ${reg === 'jp' ? 'JP' : 'Global'} · ${TL2_SP[sp]}`, team: t, opp: sp}); switchTeam(S.teams.length - 1);
  migrateTeam(S.team); fixMems(S.team); if (S.team.coach) delete S.team.coach.uid; linkCoach(S.team);
  save(); setNav('lineup', true); renderAll(); toast(de ? 'Im Testlabor geöffnet' : 'Opened in the test lab', S.teamName);
}
function bindPteam(side) {
  side.querySelectorAll('[data-ptf]').forEach(b => b.addEventListener('click', () => { PT[b.dataset.ptf] = b.dataset.ptv; if (b.dataset.ptf === 'reg') { PT.sel = null; PT.sp = null; } renderSide(); }));
  const q = side.querySelector('#ptq'); if (q) q.addEventListener('input', () => { PT.q = q.value; const pos = q.selectionStart; renderSide(); const n = $('#ptq'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  side.querySelectorAll('[data-ptc]').forEach(b => b.addEventListener('click', () => { const id = +b.dataset.ptc; PT.sel = PT.sel === id ? null : id; PT.sp = null; renderSide(); const d = $('#side .pt-det'); if (d) d.scrollIntoView({block: 'nearest'}); }));
  side.querySelectorAll('[data-ptsp]').forEach(b => b.addEventListener('click', () => { PT.sp = b.dataset.ptsp; renderSide(); }));
  side.querySelectorAll('[data-ptload]').forEach(b => b.addEventListener('click', () => ptLoad(+b.dataset.ptload, b.dataset.ptloadsp)));
  side.querySelectorAll('[data-ptshow]').forEach(b => b.addEventListener('click', () => lineupDlg(PT.reg, +b.dataset.ptshow, b.dataset.ptloadsp)));
}
//~X_UI.66
// 13.11.2026 (the owner): the bot is no longer inside the page; it lives in its own public repository on GitHub
const BOT_URL = 'https://github.com/EmderBeast/hfh-bot';
function botBoxHtml() {
  return `<section class="scard botbox">
    <h3>HFH-Bot</h3>
    <p class="hint">Ein Programm für Windows und den LDPlayer: Es zieht im Spiel die Potentials und Memories an, die hier auf deinen Spielern liegen, und liest deinen Account aus (Spieler, Potentials, Memories, Bonds, Cheers, Coaches). Es tippt nie auf Kaufen, MAX, Enhance oder Dismantle. Anleitung in der LIESMICH.txt im Download.</p>
    <div class="row"><a class="btn small" id="botDl" href="${BOT_URL}" target="_blank" rel="noopener noreferrer">Bot auf GitHub öffnen</a><span class="muted small" data-noi18n>github.com/EmderBeast/hfh-bot</span></div>
    <p class="hint">Dort oben auf „Download HFH-Bot (ZIP)“ tippen (oder „Code“ → „Download ZIP“) und den Ordner entpacken. Beim ersten Start fragt der Bot nach der Sprache; im Menü des Bots lässt sie sich umstellen.</p>
    <h4>So gehst du vor</h4>
    <h5 class="botsub">1. Einmal einrichten</h5><ol class="hint botsteps"><li>Den Bot über den GitHub-Link oben herunterladen und den Ordner entpacken (z. B. nach „Downloads“).</li><li>LDPlayer: Einstellungen → Andere Einstellungen → ADB-Debugging → „Lokale Verbindung öffnen“, danach den LDPlayer neu starten. Die Auflösung bleibt 16:9 (z. B. 1600 × 900 oder 1920 × 1080).</li><li>Im Bot-Ordner „start.bat“ doppelklicken. Beim ersten Start richtet er sich ein (1 bis 3 Minuten); fehlt Python, fragt er, ob er es installieren soll.</li><li>Im Bot „t“ eingeben: Er zeigt, was er im Spiel sieht. So weißt du, dass die Verbindung steht.</li></ol>
    <h5 class="botsub">2. Deinen Account auf die Seite holen</h5><ol class="hint botsteps"><li>Im Spiel den Startbildschirm öffnen; in „Manage Players“ darf kein Filter an sein.</li><li>Im Bot „k“ eingeben, Enter (alles lesen). Bei der Frage nach der Mindeststufe Enter drücken oder eine Stufe bis 70 eingeben: Der Bot liest dann alle Spieler ab dieser Stufe, egal welche Seltenheit, und hört bei der ersten Karte darunter auf. Wer darunter liegt, steht im Protokoll; erst hochleveln, dann neu scannen. Der ganze Scan dauert etwa eine Stunde; währenddessen nichts im Emulator anklicken.</li><li>Oben „Mein Account“ wählen, dann hier „Scan-Datei laden“ und die neueste Datei aus dem Ordner „scans“ im Bot-Ordner nehmen. Unter dem Knopf steht danach, was übernommen wurde.</li><li>Nur ein Teil neu (z. B. nur die Spieler)? „k“ und dann nur die Nummer eingeben (1 Spieler, 2 Potentials, 3 Memories, 4 Bonds, 5 Cheers, 6 Coaches). Die Datei ändert hier nur diesen Teil.</li></ol>
    <h5 class="botsub">3. Dein Team verbessern</h5><ol class="hint botsteps"><li>Im Team Coach Schritt für Schritt Team, Coach, Wechsel und Angriff festlegen; er arbeitet mit dem, was du wirklich besitzt.</li><li>Potentials: im Potential-Rechner „Ganzes Team, kein Teil doppelt“, Ziel „Fürs Rating“ oder „Für den Score“, „Berechnen“, dann „Alle anziehen“.</li></ol>
    <h5 class="botsub">4. Potentials und Memories ins Spiel übertragen</h5><ol class="hint botsteps"><li>Hier: Speichern → „Export / Import“ → „Kopieren“. Das kopiert das offene Team mit seinen Potentials und Memories.</li><li>Im Bot „n“ eingeben und Enter drücken. Einfügen musst du nichts: Der Bot liest den kopierten Text selbst aus der Zwischenablage, sobald er „Enter drücken“ sagt und du Enter drückst. Dann der Aufstellung einen Namen geben (z. B. „Score“). Mehrere Teams: bei „Noch ein Team dazunehmen?“ „j“, hier das nächste Team öffnen und wieder „Kopieren“. Das machst du für jede Aufstellung nur einmal; danach steht sie im Bot-Menü mit einer Nummer.</li><li>Im Spiel: Player → irgendeinen Spieler antippen → Potential. Die Seite „Player Potential“ muss offen sein.</li><li>Im Bot zuerst „p“ (Probelauf: er schreibt auf, was er tun würde, ändert aber nichts). Passt das, die Nummer der Aufstellung eingeben: Jetzt zieht er die Potentials an, danach die Memories (10 bis 30 Minuten; nichts im Emulator anklicken, abbrechen mit Strg+C).</li><li>Memories: Sollen zwei Spieler dieselbe Memory tragen, nimmt der Bot nur freie Kopien. Hast du sie nur einmal, bekommt sie einer, beim anderen steht im Ergebnis „keine freie Kopie“.</li></ol>
    <h5 class="botsub">5. Den Rest im Spiel von Hand einstellen</h5><ol class="hint botsteps"><li>Aufstellung, Libero, Bank und Coach im Spiel unter „Team“ so setzen wie unter „Aufstellung“ hier; die Wechsel wie im Plan des Team Coach.</li><li>Den Angriffsplan (Spike 1 bis 5, Punktmacher, Block) setzt du im Match selbst um; dafür gibt es im Spiel keine Einstellung.</li></ol>
    <h4>Account importieren</h4>
    <p class="botwarn attn">Achtung: Oben muss „Mein Account“ gewählt sein (nicht „Testlabor“ oder „Beste Teams“). Nur dort zeigen das Inventar, der Team Coach und der Potential-Rechner die geladenen Spieler, Potentials und Memories.</p>
    <p class="hint">Die Datei aus dem Scan des Bots kommt in „Mein Account“: Spieler mit Stufe, Skills, Memory und Potentials, deine übrigen Potentials, Memories, Sammlungs-Bonds, Bond-Sterne, Cheers und Coaches. Was die Datei nicht enthält, bleibt, wie es ist. Deine Teams bleiben.</p>
    <div class="row"><button class="btn small" id="scanPick">Scan-Datei laden</button><input type="file" id="scanFile" accept=".json,application/json" hidden></div>
    ${scanMsg ? `<ul class="scanmsg hint">${scanMsg.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
  </section>`;
}
function bindBotBox(root) {
  // in claude.ai a link inside the page may not open by itself: open it with window.open, the plain link stays as fallback
  const bd = root.querySelector('#botDl'); if (bd) bd.addEventListener('click', e => { try { const w = window.open(BOT_URL, '_blank'); if (w) { w.opener = null; e.preventDefault(); } } catch (err) { /* plain link */ } });
  const sp = root.querySelector('#scanPick'), sf = root.querySelector('#scanFile');
  if (sp && sf) {
    sp.addEventListener('click', () => sf.click());
    sf.addEventListener('change', () => {
      const f = sf.files && sf.files[0]; sf.value = ''; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { let o; try { o = JSON.parse(String(rd.result)); } catch (e) { toast('Import fehlgeschlagen', 'Keine Scan-Datei'); return; } scanImport(o); };
      rd.onerror = () => toast('Import fehlgeschlagen', 'Die Datei ließ sich nicht lesen');
      rd.readAsText(f);
    });
  }
}
//~X_UI.67

// save / load. Order (11.11.2026, the owner's wish): HFH-Bot, Export / Import, then account, teams, presets, owner data, reset
function ioHtml() {
  return `<div class="stack spage" style="gap:12px">
    <div class="sp-head"><h2>Speichern & Laden</h2></div>
    ${botBoxHtml()}
    <section class="scard">
    <h3>Export / Import</h3>
    <textarea class="io field" id="iojson" aria-label="Team als JSON">${esc(JSON.stringify({name: S.teamName, team: S.team, cc: S.cc}))}</textarea>
    <div class="row"><button class="btn small" id="iocopy">Kopieren</button><button class="btn small" id="ioimport">Importieren</button></div>
    </section>
    <div class="profinfo scard"><div><b>${S.prof === 'lab' ? 'Testlabor' : 'Mein Account'}</b> · <span class="num">${Object.keys(S.roster).length}</span> <span>Charaktere gespeichert</span></div>
      <p class="hint">${S.prof === 'lab' ? 'Im Testlabor kannst du frei ausprobieren. Teams, Charaktere, Cheers, Sammlungs-Bonds und Coach-Werte hier sind getrennt von deinem Account.' : 'Stell hier deine Charaktere so ein wie im Spiel. Jeder Charakter bleibt mit Level, Resonance, Skills, Memory und Potentials gespeichert, auch wenn er in keiner Aufstellung steht, und kommt so in jedes Team.'}</p>
      ${S.prof === 'lab' ? (ioAsk === 'lab' ? '<div class="row ioask"><span>Gleiche Charaktere und Presets mit gleichem Namen im Testlabor werden überschrieben.</span><button class="btn small warnb" id="labCopyY">Ja, übernehmen</button><button class="btn small ghost" id="labCopyN">Abbrechen</button></div>' : '<div class="row"><button class="btn small" id="labCopy">Charaktere aus „Mein Account“ übernehmen</button></div>') : ''}
      ${Object.keys(S.roster).length ? `<details class="rosterd" ${rlistOpen ? 'open' : ''}><summary>Gespeicherte Charaktere</summary><div class="rlist">${Object.values(S.roster).map(p => ch(p.id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)).map(c => { const p = S.roster[c.id]; return `<div class="rrow r-${c.rarity.toLowerCase()}${rlistAsk === c.id ? ' asking' : ''}"><span class="rh">${HFH.ART.head(c)}</span><span class="rn"><b>${esc(c.name)}</b><small>Lv ${p.lv} · R${p.R}${p.pot ? ' · Potentials' : ''}${p.memory && D.memById[p.memory.id] ? ' · Memory' : ''}</small></span>${rlistAsk === c.id ? `<span class="row rask" style="gap:6px"><button class="btn small warnb" data-rresok="${c.id}" type="button">Ja, zurücksetzen</button><button class="btn small ghost" data-rresno="${c.id}" type="button">Abbrechen</button></span>` : `<button class="btn small ghost" data-rres="${c.id}" type="button">Zurücksetzen</button>`}</div>`; }).join('')}</div>
        <p class="hint">„Zurücksetzen“ stellt einen Charakter wieder auf die Standardwerte, auch in deinen Teams, und nimmt ihn aus dem Kader.</p></details>` : ''}
    </div>
    <section class="scard">
    <h3>Teams</h3>
    <div class="fields wide"><label class="field" style="grid-column:1/-1"><span>Teamname</span><input id="tname" value="${esc(S.teamName)}" ${isFixedTab(S.teams[S.cur]) ? 'disabled' : ''}></label></div>
    <div class="row"><button class="btn small" id="tsave" ${!isFixedTab(S.teams[S.cur]) && normalTeams() >= TEAM_MAX ? 'disabled' : ''}>${isFixedTab(S.teams[S.cur]) ? `<span data-noi18n>${esc(gt('copy'))}</span>` : 'Als neues Team kopieren'}</button></div>
    ${S.teams.some(t => isFixedTab(t) && !tabHidden(t)) ? '<p class="hint basic fixhint">Die Teams unter „Beste Teams“ sind fest. Was du an ihnen änderst, bleibt dort, dein Account ändert sich nicht. Ein Tipp auf den offenen Reiter lädt das Original wieder. „In meinen Account kopieren“ macht daraus ein eigenes Team.</p>' : ''}
    <p class="hint">Teams stehen als Reiter über dem Feld, jede Änderung bleibt im aktiven Team. Gespeichert wird nur in diesem Browser (höchstens 12 Teams).</p>
    <div class="stack" style="gap:6px">${S.teams.map((t, i) => tabHidden(t) ? '' : `<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:6px"><span>${i === S.cur ? '<b>' + esc(t.name) + '</b> <span class="muted small">(aktiv)</span>' : esc(t.name)}</span><span class="row" style="gap:6px">${ioAsk === 'del:' + i ? `<button class="btn small warnb" data-dely="${i}">Ja, löschen</button><button class="btn small ghost" data-deln="${i}">Abbrechen</button>` : `<button class="btn small" data-load="${i}" ${i === S.cur ? 'disabled' : ''}>Öffnen</button><button class="btn small ghost" data-del="${i}" ${isFixedTab(t) ? 'disabled title="Festes Team"' : ''}>Löschen</button>`}</span></div>`).join('')}</div>
    </section>
    ${isFixedTab(S.teams[S.cur]) ? '' : `<section class="scard">
    <h3>Vorlagen</h3>
    ${String(ioAsk).startsWith('tpl:') ? '<div class="row ioask"><span>Alle Spieler und der Plan des offenen Teams gehen verloren.</span><button class="btn small warnb" id="tplY">Ja, leeren</button><button class="btn small ghost" id="tplN">Abbrechen</button></div>' : `<div class="row">${Object.entries(PRESETS).map(([k, v]) => `<button class="btn small" data-preset="${k}">${esc(v.name)}</button>`).join('')}</div>`}
    </section>`}
    <section class="scard"><h3>Besitzer-Daten</h3>${ownerBoxHtml()}</section>
    <section class="scard danger">
    <h3>Alles zurücksetzen</h3>
    <p class="hint basic">Löscht alle in diesem Browser gespeicherten Teams, Charaktere, Cheers, Coaches und Einstellungen. Die Seite startet danach wie beim ersten Besuch.</p>
    ${ioAsk === 'reset' ? '<div class="row ioask"><button class="btn small warnb" id="ioresetY">Ja, alles zurücksetzen</button><button class="btn small ghost" id="ioresetN">Abbrechen</button></div>' : `<div class="row"><button class="btn small" id="ioreset" style="border-color:var(--bad);color:var(--bad)">Alles zurücksetzen</button></div>`}
    </section>
  </div>`;
}
function bindIO() {
  $('#tname').addEventListener('change', e => { S.teamName = e.target.value || 'Team'; save(); renderAll(); });
  // questions inline, not with confirm(): browser dialogs are blocked in the published page
  const ask = (v, sel) => { ioAsk = v; renderSide(); const f = $('#side').querySelector(sel); if (f) f.focus({preventScroll: true}); };
  const lc = $('#labCopy'); if (lc) lc.addEventListener('click', () => ask('lab', '#labCopyY'));
  const lcn = $('#labCopyN'); if (lcn) lcn.addEventListener('click', () => ask(null, '#labCopy'));
  const lcy = $('#labCopyY'); if (lcy) lcy.addEventListener('click', () => {
    ioAsk = null; Object.assign(S.roster, clone(S.profiles.mine.roster)); S.teams.forEach(t => { if (!alone(t)) applyRoster(t.team, S.roster); });
    // the presets come along; one with the same name is replaced
    const st = cpStore(); for (const [id, L] of Object.entries(S.profiles.mine.presets || {})) { const T = st[id] || (st[id] = []); for (const x of L) { const i = T.findIndex(y => y.name.toLowerCase() === x.name.toLowerCase()); if (i >= 0) T[i] = clone(x); else T.push(clone(x)); } }
    save(); renderAll(); toast('Charaktere übernommen');
  });
  const rd = $('#side').querySelector('.rosterd'); if (rd) rd.addEventListener('toggle', () => { rlistOpen = rd.open; });
  bindOwnerBox($('#side'));
  const sideFocus = sel => { const el = $('#side').querySelector(sel); if (el) el.focus({preventScroll: true}); };
  // re-render the page but keep the scroll position of the list
  const keepList = fn => { const rl = $('#side').querySelector('.rlist'), top = rl ? rl.scrollTop : 0; fn(); const r2 = $('#side').querySelector('.rlist'); if (r2) r2.scrollTop = top; };
  $('#side').querySelectorAll('[data-rres]').forEach(b => b.addEventListener('click', () => { const id = +b.dataset.rres; keepList(() => { rlistAsk = id; renderSide(); }); sideFocus(`[data-rresno="${id}"]`); }));
  $('#side').querySelectorAll('[data-rresno]').forEach(b => b.addEventListener('click', () => { const id = +b.dataset.rresno; keepList(() => { rlistAsk = 0; renderSide(); }); sideFocus(`[data-rres="${id}"]`); }));
  $('#side').querySelectorAll('[data-rresok]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.rresok; keepList(() => { rlistAsk = 0; resetChar(id, true); renderAll(); }); sideFocus('.rosterd summary');
    toast(`${HFH.shortName(ch(id).name)} zurückgesetzt`, 'Standardwerte, nicht mehr im Kader gespeichert');
  }));
  $('#tsave').addEventListener('click', () => { if (searchLock()) return; if (isFixedTab(S.teams[S.cur])) { copyToMine(); return; } if (normalTeams() >= TEAM_MAX) return; save(); S.teams.push({name: (isFixedTab(S.teams[S.cur]) ? HFH.tr(S.teamName) : S.teamName) + ' (2)', team: JSON.parse(JSON.stringify(S.team)), ...(S.teams[S.cur].opp ? {opp: S.teams[S.cur].opp} : {}), ...(S.prof === 'mine' && S.teams[S.cur].solo ? {solo: S.teams[S.cur].solo} : {})}); switchTeam(S.teams.length - 1); toast('Team gespeichert'); });
  $('#side').querySelectorAll('[data-load]').forEach(b => b.addEventListener('click', () => { if (searchLock()) return; const i = +b.dataset.load; switchTeam(i); toast('Geladen: ' + S.teams[i].name); }));
  $('#side').querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => ask('del:' + b.dataset.del, `[data-dely="${b.dataset.del}"]`)));
  $('#side').querySelectorAll('[data-deln]').forEach(b => b.addEventListener('click', () => ask(null, `[data-del="${b.dataset.deln}"]`)));
  $('#side').querySelectorAll('[data-dely]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.dely; if (searchLock()) return; ioAsk = null; if (isFixedTab(S.teams[i])) return;
    const fresh = deleteTeam(i); renderAll(); toast(fresh === 'clear' ? 'Team geleert' : 'Team gelöscht', fresh === 'clear' ? 'Es bleiben immer 4 Teams' : fresh ? 'Ein neues leeres Team ist da' : '');
  }));
  // 23.12.2026: ein Tipp auf „Leeres Team“ hat das offene Team ohne Frage gelöscht und den Reiter umbenannt; jetzt fragt der Knopf, der Name bleibt
  const tpl = k => { const pr = PRESETS[k]; ioAsk = null; S.team = pr.team(); delete S.teams[S.cur].solo; migrateTeam(S.team); applyRoster(S.team, S.roster); linkCoach(S.team); if (k !== 'empty') S.teamName = pr.name; S.sel = {kind: 'slot', idx: 1}; S.picking = false; S.result = null; S.resultKey = null; S.lastAvg = 0; S.runTok = (S.runTok || 0) + 1; save(); renderAll(); toast(k === 'empty' ? 'Team geleert' : 'Vorlage geladen'); };
  $('#side').querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { if (searchLock()) return; if (allMembers().length) ask('tpl:' + b.dataset.preset, '#tplY'); else tpl(b.dataset.preset); }));
  const ty = $('#tplY'); if (ty) ty.addEventListener('click', () => { if (!searchLock()) tpl(String(ioAsk).slice(4)); });
  const tn = $('#tplN'); if (tn) tn.addEventListener('click', () => ask(null, '[data-preset]'));
  $('#iocopy').addEventListener('click', () => { const ta = $('#iojson'); navigator.clipboard.writeText(ta.value).then(() => toast('Kopiert'), () => { ta.select(); toast('Text markiert – mit Strg+C kopieren'); }); });
  const rs0 = $('#ioreset'); if (rs0) rs0.addEventListener('click', () => ask('reset', '#ioresetN'));
  const rsn = $('#ioresetN'); if (rsn) rsn.addEventListener('click', () => ask(null, '#ioreset'));
  const rsy = $('#ioresetY'); if (rsy) rsy.addEventListener('click', () => {
    try { Object.keys(localStorage).filter(k => k.startsWith('hfh-cc-')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    location.reload();
  });
  bindBotBox($('#side'));
  $('#ioimport').addEventListener('click', () => { if (searchLock()) return; try {
    const o = plain(JSON.parse($('#iojson').value)); if (o && o.hfhscan) { scanImport(o); return; }
    const T = o && o.team; if (!T || !T.slots) throw new Error('Kein Team gefunden');
    migrateTeam(T); fixMems(T); if (!hasCards(T)) throw new Error('Kein Team gefunden');
    if (S.prof === 'best') switchProfile('mine');
    // 23.12.2026: nie über ein fertiges Team: der offene Reiter, wenn er leer ist, sonst ein neuer, sonst der erste leere
    const leer = t => !!t && !isFixedTab(t) && !teamMembers(t.team).length;
    let i = leer(S.teams[S.cur]) ? S.cur : normalTeams() < TEAM_MAX ? S.teams.length : S.teams.findIndex(leer);
    if (i < 0) { toast(gt('full', TEAM_MAX), gt('fullS'), true); return; }
    if (teamMembers(T).some(p => S.roster[p.id] && plKey(S.roster[p.id]) !== plKey(p))) T.guest = true;   // eigene Werte, der Kader bleibt, wie er ist
    if (T.coach) delete T.coach.uid; linkCoach(T);
    save(); const old = clone(S.profiles[S.prof]), cc = S.cc, name = String(o.name || 'Import').slice(0, 24) || 'Import';
    try {
      if (o.cc) S.cc = verCC(Object.assign(HFH.defaultCC(), HFH.migrateCC(o.cc)));
      S.teams[i] = Object.assign({}, S.teams[i], {name, team: T, solo: undefined});
      if (i === S.cur) { S.team = T; S.teamName = name; S.result = null; S.resultKey = null; S.lastAvg = 0; renderAll(); save(); } else switchTeam(i);   // erst zeichnen, dann speichern
    } catch (e) { S.cc = cc; S.profiles[S.prof] = old; loadProfile(); save(); renderAll(); throw e; }
    toast('Importiert');
  } catch (e) { toast('Import fehlgeschlagen', 'Der Text ist kein Team aus diesem Simulator. Kopier ihn noch einmal ganz.'); } });
}
//~X_UI.68
function whyAcc() { return {n: 0, scores: [], per: {}, ral: 0, awk: 0, kill: 0, bonds: [], spec: ''}; }
function whyAdd(A, r) {
  A.n++; A.scores.push(r.score); A.ral += r.rallies; A.awk += (r.morale && r.morale.awakenings) || 0; A.kill += (r.blocks && r.blocks.kill) || 0;
  if (A.n === 1) { A.bonds = (r.bonds || []).map(b => b.name || String(b)); A.spec = r.specialty ? String(r.specialty) + (r.specLevel ? ' ' + r.specLevel : '') : '–'; }
  for (const p of r.per) { const a = A.per[p.id] = A.per[p.id] || {pw: 0, ult: 0, spike: 0, block: 0, receive: 0, serve: 0, court: 0}; a.court += p.court || 0;
    a.pw += p.power; a.ult += p.ults || 0; for (const k of ['spike', 'block', 'receive', 'serve']) a[k] += (p.acts && p.acts[k] && p.acts[k].n) || 0; }
}
//~X_UI.69
function whyDraw(c) { const id = WHY.ids.get(c); document.querySelectorAll(`[data-whybox="${id}"]`).forEach(el => { el.innerHTML = whyBody(c); }); }
// play the team of the search and the team with the change, in slices of about 40 ms
function whyRun() {
  if (WHY.busy) return; const c = WHY.queue.shift(); if (!c) return;
  const st = WHY.st.get(c); if (!st || st.done || st.fail) return whyRun();
  WHY.busy = true;
  const step = () => {
    const t0 = performance.now();
    try {
      while (st.i < WHY_N && performance.now() - t0 < 40) {
        const seed = 1000 + st.i * 7919;
        whyAdd(st.A, new HFH.Sim(D, JSON.parse(st.tA), st.cc, seed, {}).run()); whyAdd(st.B, new HFH.Sim(D, JSON.parse(st.tB), st.cc, seed, {}).run()); st.i++;
      }
    } catch (e) { st.fail = true; }
    if (st.fail || st.i >= WHY_N) { st.done = !st.fail; WHY.busy = false; whyDraw(c); return whyRun(); }
    whyDraw(c); setTimeout(step, 0);
  };
  setTimeout(step, 0);
}
function whyToggle$x(id) {
  const r = WHY.reg.get(id); if (!r) return; const c = r.c; let st = WHY.st.get(c);
  if (!st) {
    st = {open: false, i: 0, done: false, fail: false, A: whyAcc(), B: whyAcc()};
    try { const ctx = r.ctx, T0 = clone(ctx.T0), U = clone(ctx.T0); c.mut(U); aiFix(U, T0); st.T0 = T0; st.U = U; st.cc = ctx.cc; st.tA = JSON.stringify(simTeamOf(T0)); st.tB = JSON.stringify(simTeamOf(U)); } catch (e) { st.fail = true; }
    WHY.st.set(c, st);
  }
  st.open = !st.open;
  document.querySelectorAll(`[data-whybtn="${id}"]`).forEach(b => { b.setAttribute('aria-expanded', st.open ? 'true' : 'false');
    const row = b.closest('.imp-row, .ai-sg'); if (!row) return; const old = row.querySelector('[data-whybox]'); if (old) old.remove(); if (st.open) row.insertAdjacentHTML('beforeend', whyBox(c)); });
  if (st.open && !st.done && !st.fail && !WHY.queue.includes(c)) { WHY.queue.push(c); whyRun(); }
}
//~X_UI.70

// ---------------------------------------------------------------- Team Coach (05.11.2026)
// A tab of its own, also in basic mode, step by step with a "Weiter" arrow: the team with its bench, the subs and the
// libero, then everything you own (characters, memories with their tier, potential pieces, coaches, collection bond
// levels). At the end the simulator tries every change that only uses what you own and shows what to change in the CC
// strategy, each with its gain and one click to apply, and the best combination of them.
// What you own is saved per profile: own.chars (character ids), own.mems ({memory id: tier}) and pots.list (the potential
// inventory). Team members and the memories they wear always count as owned. "Mein Account" starts with the scan of
// 03.11.2026; pieces in a player's potential circle (own values, not a preset) show up in the inventory on their own,
// and the Rating-Rechner uses the same pieces.
// The panel is written in the page's language directly (AI_T), like the improvement search (IMP_T).
const AI_T = { // German, English, French, Spanish
  stepOf: ['Schritt {0} von {1}', 'Step {0} of {1}', 'Étape {0} sur {1}', 'Paso {0} de {1}'],
  n0: ['Team', 'Team', 'Équipe', 'Equipo'], n1: ['Wechsel', 'Subs', 'Remplacements', 'Cambios'], n2: ['Spieler', 'Players', 'Joueurs', 'Jugadores'],
  n3: ['Memories', 'Memories', 'Memories', 'Memories'], n4: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales'], n5: ['Coaches', 'Coaches', 'Coachs', 'Entrenadores'],
  n6: ['Bonds', 'Bonds', 'Bonds', 'Bonds'], n7: ['Auswertung', 'Analysis', 'Analyse', 'Análisis'], nA: ['Angriff', 'Attack', 'Attaque', 'Ataque'],
  tA: ['Wer angreift und wer blockt', 'Who attacks and who blocks', 'Qui attaque et qui contre', 'Quién ataca y quién bloquea'],
  t0: ['Dein Team mit Bank', 'Your team and bench', 'Ton équipe et le banc', 'Tu equipo y el banquillo'],
  t1: ['Wechsel und Libero', 'Subs and libero', 'Remplacements et libéro', 'Cambios y líbero'],
  t2: ['Spieler, die du hast', 'Players you own', 'Joueurs que tu as', 'Jugadores que tienes'],
  t3: ['Memories, die du hast', 'Memories you own', 'Memories que tu as', 'Memories que tienes'],
  t4: ['Potentials, die du hast', 'Potentials you own', 'Potentiels que tu as', 'Potenciales que tienes'],
  t5: ['Coaches, die du hast', 'Coaches you own', 'Coachs que tu as', 'Entrenadores que tienes'],
  t6: ['Bonds und ihre Stufen', 'Bonds and their levels', 'Les bonds et leurs niveaux', 'Los bonds y sus niveles'],
  t7: ['Was du an deiner CC-Strategie ändern solltest', 'What to change in your CC strategy', 'Ce qu’il faut changer dans ta stratégie de CC', 'Qué cambiar en tu estrategia de CC'],
  back: ['Zurück', 'Back', 'Retour', 'Atrás'], next: ['Weiter', 'Next', 'Suivant', 'Siguiente'], toEval: ['Zur Auswertung', 'To the analysis', 'Vers l’analyse', 'Al análisis'],
  all: ['Alle', 'All', 'Tous', 'Todos'], yes: ['Ja', 'Yes', 'Oui', 'Sí'], no: ['Nein', 'No', 'Non', 'No'], del: ['Löschen', 'Delete', 'Supprimer', 'Eliminar'],
  delAsk: ['Wirklich löschen?', 'Delete it?', 'Supprimer ?', '¿Eliminar?'], cancel: ['Abbrechen', 'Cancel', 'Annuler', 'Cancelar'],
  // 1 team
  teamIntro: ['Stell dein CC-Team auf: sechs Starter, Libero und Bank. Tipp auf einen Platz, um einen Spieler zu wählen oder einzustellen.',
    'Set up your CC team: six starters, libero and bench. Tap a spot to pick a player or set him up.',
    'Compose ton équipe de CC : six titulaires, libéro et banc. Touche une place pour choisir un joueur ou le régler.',
    'Prepara tu equipo de CC: seis titulares, líbero y banquillo. Toca un puesto para elegir un jugador o ajustarlo.'],
  team: ['Team', 'Team', 'Équipe', 'Equipo'], starters: ['Startaufstellung', 'Starting lineup', 'Titulaires', 'Titulares'], libero: ['Libero', 'Libero', 'Libéro', 'Líbero'],
  bench: ['Bank', 'Bench', 'Banc', 'Banquillo'], empty: ['Leer', 'Empty', 'Vide', 'Vacío'], addBench: ['Bankspieler hinzufügen', 'Add a bench player', 'Ajouter un remplaçant', 'Añadir un suplente'],
  r1: ['hinten rechts, schlägt auf', 'back right, serves', 'arrière droit, sert', 'atrás derecha, saca'], r2: ['vorne rechts', 'front right', 'avant droit', 'delante derecha'],
  r3: ['vorne Mitte', 'front middle', 'avant centre', 'delante centro'], r4: ['vorne links', 'front left', 'avant gauche', 'delante izquierda'],
  r5: ['hinten links', 'back left', 'arrière gauche', 'atrás izquierda'], r6: ['hinten Mitte', 'back middle', 'arrière centre', 'atrás centro'],
  rLi: ['kommt für einen Spieler hinten rein', 'comes in for a back-row player', 'entre pour un joueur arrière', 'entra por un jugador de atrás'],
  teamStat: ['{0} von 6 Startern · Libero {1} · {2} auf der Bank', '{0} of 6 starters · libero {1} · {2} on the bench', '{0} titulaires sur 6 · libéro {1} · {2} sur le banc', '{0} de 6 titulares · líbero {1} · {2} en el banquillo'],
  need6: ['Für die Auswertung braucht dein Team sechs Starter (Schritt 1).', 'The analysis needs six starters in your team (step 1).', 'L’analyse a besoin de six titulaires (étape 1).', 'El análisis necesita seis titulares en tu equipo (paso 1).'],
  // 2 subs
  subsIntro: ['Wer kommt wann rein? Bis zu vier Wechsel, dazu für wen der Libero spielt.', 'Who comes in when? Up to four subs, and whom the libero plays for.', 'Qui entre et quand ? Jusqu’à quatre remplacements, et pour qui joue le libéro.', '¿Quién entra y cuándo? Hasta cuatro cambios y por quién juega el líbero.'],
  liFor: ['Libero ersetzt', 'Libero replaces', 'Le libéro remplace', 'El líbero sustituye a'],
  noLibero: ['Kein Libero im Team. Du kannst ihn in Schritt 1 einsetzen.', 'No libero in the team. You can add one in step 1.', 'Pas de libéro dans l’équipe. Tu peux en ajouter un à l’étape 1.', 'No hay líbero en el equipo. Puedes añadirlo en el paso 1.'],
  liInfo: ['Er kommt nur für einen passenden Spieler auf Position 5 oder 6 rein. „Aus“: Er wird nie eingewechselt.', 'He only comes in for a matching player on position 5 or 6. “Off”: he is never subbed in.', 'Il n’entre que pour un joueur du bon poste en position 5 ou 6. « Désactivé » : il n’entre jamais.', 'Solo entra por un jugador del puesto correcto en la posición 5 o 6. «Desactivado»: nunca entra.'],
  subsT: ['Wechsel ({0} von 4)', 'Subs ({0} of 4)', 'Remplacements ({0} sur 4)', 'Cambios ({0} de 4)'], addSub: ['+ Wechsel', '+ Sub', '+ Remplacement', '+ Cambio'],
  afterRally: ['Nach Rallye', 'After rally', 'Après l’échange', 'Tras el rally'], out: ['Raus', 'Out', 'Sort', 'Sale'], in: ['Rein', 'In', 'Entre', 'Entra'],
  delSub: ['Wechsel entfernen', 'Remove sub', 'Retirer le remplacement', 'Quitar cambio'],
  noSubs: ['Keine Wechsel geplant.', 'No subs planned.', 'Aucun remplacement prévu.', 'No hay cambios previstos.'],
  // 4 characters
  charsIntro: ['Markier alle Charaktere, die du im Spiel hast. Der Team Coach probiert sie in deinem Team aus. Mit dem Regler-Knopf stellst du Level, Skills, Memory und Potentials ein; ohne das rechnet er mit einer neuen Karte (Level 80, Skills auf 1, Skill 3 gesperrt, ohne Memory und Potentials).',
    'Mark every character you own in the game. The Team Coach tries them in your team. The slider button sets level, skills, memory and potentials; without that he counts a new card (level 80, skills on 1, skill 3 locked, no memory and no potentials).',
    'Coche tous les personnages que tu as dans le jeu. Le Team Coach les essaie dans ton équipe. Le bouton à curseurs règle niveau, skills, memory et potentiels ; sinon il compte une nouvelle carte (niveau 80, skills au 1, skill 3 verrouillé, sans memory ni potentiels).',
    'Marca todos los personajes que tienes en el juego. El Team Coach los prueba en tu equipo. El botón de controles ajusta nivel, skills, memory y potenciales; sin eso cuenta una carta nueva (nivel 80, skills en 1, skill 3 bloqueado, sin memory ni potenciales).'],
  charSum: ['<b>{0}</b> markiert, davon <b>{1}</b> eingestellt', '<b>{0}</b> marked, <b>{1}</b> of them set up', '<b>{0}</b> cochés, dont <b>{1}</b> réglés', '<b>{0}</b> marcados, <b>{1}</b> de ellos ajustados'],
  allRoster: ['Alle aus dem Kader markieren', 'Mark everyone from the roster', 'Cocher tout l’effectif', 'Marcar toda la plantilla'],
  clearAll: ['Alle Markierungen entfernen', 'Clear all marks', 'Tout décocher', 'Quitar todas las marcas'],
  onlyMine: ['Nur markierte', 'Marked only', 'Cochés seulement', 'Solo marcados'],
  searchChar: ['Suche: Korai, Jazz, Receive …', 'Search: Korai, Jazz, Receive …', 'Recherche : Korai, Jazz, Receive …', 'Buscar: Korai, Jazz, Receive …'],
  nChars: ['{0} Charaktere', '{0} characters', '{0} personnages', '{0} personajes'], one: ['1 Treffer', '1 result', '1 résultat', '1 resultado'],
  noHits: ['Keine Treffer.', 'No results.', 'Aucun résultat.', 'Sin resultados.'],
  inTeam: ['im Team', 'in team', 'dans l’équipe', 'en el equipo'], setUp: ['{0} einstellen', 'Set up {0}', 'Régler {0}', 'Ajustar {0}'],
  setUpDone: ['{0} ist eingestellt: ändern', '{0} is set up: change', '{0} est réglé : modifier', '{0} está ajustado: cambiar'],
  teamOwn: ['{0} steht im Team und zählt immer als deiner.', '{0} is in the team and always counts as yours.', '{0} est dans l’équipe et compte toujours comme le tien.', '{0} está en el equipo y siempre cuenta como tuyo.'],
  // 5 memories
  memsIntro: ['Markier die Memories, die du hast, und stell ihre Stufe ein (★ wie im Spiel). Memories, die deine Teamspieler tragen, zählen immer.', 'Mark the memories you own and set their tier (★ as in the game). Memories your team players wear always count.', 'Coche les memories que tu as et règle leur rang (★ comme dans le jeu). Les memories que portent tes joueurs comptent toujours.', 'Marca las memories que tienes y ajusta su rango (★ como en el juego). Las memories que llevan tus jugadores siempre cuentan.'],
  memSum: ['<b>{0}</b> markiert', '<b>{0}</b> marked', '<b>{0}</b> cochées', '<b>{0}</b> marcadas'],
  searchMem: ['Suche: Jazz, Korai, Block …', 'Search: Jazz, Korai, Block …', 'Recherche : Jazz, Korai, Block …', 'Buscar: Jazz, Korai, Block …'],
  nMems: ['{0} Memories', '{0} memories', '{0} memories', '{0} memories'], tier: ['Stufe', 'Tier', 'Rang', 'Rango'],
  wornBy: ['an {0}', 'on {0}', 'sur {0}', 'en {0}'],
  memWorn: ['{0} trägt diese Memory im Team. Sie zählt immer als deine.', '{0} wears this memory in the team. It always counts as yours.', '{0} porte cette memory dans l’équipe. Elle compte toujours comme la tienne.', '{0} lleva esta memory en el equipo. Siempre cuenta como tuya.'],
  // 6 potentials
  potsIntro: ['Alle deine Legendary-Potentials an einem Ort: der Scan vom {0}, die Teile aus den Potential-Kreisen deiner Spieler und neue Teile von hier. Was du hier änderst, bleibt gespeichert und gilt auch im Potential-Rechner. Hast du schon alles eingetragen, geh einfach weiter.',
    'All your Legendary potentials in one place: the scan of {0}, the pieces in your players’ potential circles and new pieces from here. What you change here stays saved and also counts in the potential calculator. If everything is in already, just go on.',
    'Tous tes potentiels Légendaires au même endroit : le scan du {0}, les pièces des cercles de potentiels de tes joueurs et les nouvelles pièces d’ici. Ce que tu changes ici reste enregistré et compte aussi dans le calculateur de potentiels. Si tout est déjà saisi, continue simplement.',
    'Todos tus potenciales Legendarios en un sitio: el escaneo del {0}, las piezas de los círculos de potenciales de tus jugadores y las piezas nuevas de aquí. Lo que cambies aquí queda guardado y también cuenta en la calculadora de potenciales. Si ya está todo, sigue sin más.'],
  potsIntroNew: ['Trag hier deine Legendary-Teile ein. Sie bleiben in deinem Browser gespeichert und gelten auch im Potential-Rechner. Teile, die du im Potential-Kreis deiner Spieler einträgst, erscheinen hier von selbst. Hast du schon alles eingetragen, geh einfach weiter.',
    'Enter your Legendary pieces here. They stay saved in your browser and also count in the potential calculator. Pieces you enter in your players’ potential circles show up here on their own. If everything is in already, just go on.',
    'Saisis ici tes pièces Légendaires. Elles restent enregistrées dans ton navigateur et comptent aussi dans le calculateur de potentiels. Les pièces saisies dans les cercles de potentiels de tes joueurs apparaissent ici d’elles-mêmes. Si tout est déjà saisi, continue simplement.',
    'Introduce aquí tus piezas Legendarias. Se quedan guardadas en tu navegador y también cuentan en la calculadora de potenciales. Las piezas que pongas en los círculos de potenciales de tus jugadores aparecen aquí solas. Si ya está todo, sigue sin más.'],
  potsEmpty: ['Noch keine Teile. Füg deine Teile mit „+ Teil hinzufügen“ hinzu.', 'No pieces yet. Add yours with “+ Add a piece”.', 'Pas encore de pièce. Ajoute les tiennes avec « + Ajouter une pièce ».', 'Aún no hay piezas. Añade las tuyas con «+ Añadir una pieza».'],
  ownerQ: ['Bist du der Besitzer dieser Seite?', 'Do you own this page?', 'Cette page est à toi ?', '¿Eres el dueño de esta página?'],
  potSum1: ['<b>1</b> Teil', '<b>1</b> piece', '<b>1</b> pièce', '<b>1</b> pieza'], potSumN: ['<b>{0}</b> Teile', '<b>{0}</b> pieces', '<b>{0}</b> pièces', '<b>{0}</b> piezas'],
  addPiece: ['+ Teil hinzufügen', '+ Add a piece', '+ Ajouter une pièce', '+ Añadir una pieza'], newPiece: ['Neues Teil', 'New piece', 'Nouvelle pièce', 'Pieza nueva'],
  savePiece: ['Teil speichern', 'Save piece', 'Enregistrer la pièce', 'Guardar pieza'], pieceSaved: ['Teil gespeichert', 'Piece saved', 'Pièce enregistrée', 'Pieza guardada'],
  slot: ['Platz', 'Slot', 'Emplacement', 'Ranura'], main: ['Hauptwert', 'Main stat', 'Stat principale', 'Estadística principal'], level: ['Stufe', 'Level', 'Niveau', 'Nivel'],
  subs: ['Nebenwerte', 'Substats', 'Stats secondaires', 'Secundarias'], rolls: ['{0} von {1} Würfen', '{0} of {1} rolls', '{0} tirages sur {1}', '{0} de {1} tiradas'],
  addSubstat: ['+ Nebenwert', '+ Substat', '+ Stat secondaire', '+ Secundaria'], subKey: ['Nebenwert', 'Substat', 'Stat secondaire', 'Secundaria'],
  rollLess: ['Ein Wurf weniger', 'One roll less', 'Un tirage de moins', 'Una tirada menos'], rollMore: ['Ein Wurf mehr', 'One roll more', 'Un tirage de plus', 'Una tirada más'],
  fixedMain: ['fest auf diesem Platz', 'fixed on this slot', 'fixe sur cet emplacement', 'fija en esta ranura'], fromSet: ['kommt vom Set', 'comes from the set', 'vient du set', 'viene del set'],
  pickSet: ['Wähl ein Set.', 'Pick a set.', 'Choisis un set.', 'Elige un set.'],
  // pieces from screenshots (05.11.2026)
  dzTitle: ['Teile aus Screenshots', 'Pieces from screenshots', 'Pièces depuis des captures', 'Piezas desde capturas'],
  dzDrop: ['Screenshots hier ablegen oder einfügen', 'Drop or paste screenshots here', 'Dépose ou colle des captures ici', 'Suelta o pega capturas aquí'],
  dzPick: ['Bilder auswählen', 'Choose pictures', 'Choisir des images', 'Elegir imágenes'],
  dzHint: ['Ein Screenshot pro Teil, mit dem Teil-Fenster aus dem Spiel (Name, +Stufe, Main Stats, Sub Stats). Mehrere auf einmal gehen. Die Bilder bleiben in deinem Browser.', 'One screenshot per piece, with the piece window from the game (name, +level, Main Stats, Sub Stats). Several at once work. The pictures stay in your browser.', 'Une capture par pièce, avec la fenêtre de la pièce dans le jeu (nom, +niveau, Main Stats, Sub Stats). Plusieurs à la fois, c’est possible. Les images restent dans ton navigateur.', 'Una captura por pieza, con la ventana de la pieza del juego (nombre, +nivel, Main Stats, Sub Stats). Puedes subir varias a la vez. Las imágenes se quedan en tu navegador.'],
  dzReading: ['Lese Bild {0} von {1} …', 'Reading picture {0} of {1} …', 'Lecture de l’image {0} sur {1} …', 'Leyendo la imagen {0} de {1} …'],
  dzOk: ['Erkannt', 'Read', 'Reconnue', 'Reconocida'], dzCheck: ['Bitte prüfen', 'Please check', 'À vérifier', 'Revísala'],
  dzNone: ['Kein Teil-Fenster gefunden', 'No piece window found', 'Aucune fenêtre de pièce trouvée', 'No se encontró la ventana de la pieza'],
  dzDup: ['schon im Inventar', 'already in the inventory', 'déjà dans l’inventaire', 'ya en el inventario'],
  dzAdd: ['Hinzufügen', 'Add', 'Ajouter', 'Añadir'], dzEdit: ['Bearbeiten', 'Edit', 'Modifier', 'Editar'], dzDiscard: ['Verwerfen', 'Discard', 'Écarter', 'Descartar'],
  dzAddAll: ['Alle erkannten hinzufügen ({0})', 'Add all read pieces ({0})', 'Ajouter toutes les pièces reconnues ({0})', 'Añadir todas las reconocidas ({0})'],
  dzClear: ['Liste leeren', 'Clear the list', 'Vider la liste', 'Vaciar la lista'],
  dzAdded: ['{0} Teile hinzugefügt', '{0} pieces added', '{0} pièces ajoutées', '{0} piezas añadidas'], dzAdded1: ['1 Teil hinzugefügt', '1 piece added', '1 pièce ajoutée', '1 pieza añadida'],
  dzIssLv: ['Stufe', 'level', 'niveau', 'nivel'], dzIssSet: ['Set', 'set', 'set', 'set'], dzIssSlot: ['Platz', 'slot', 'emplacement', 'ranura'],
  dzIssMain: ['Hauptwert', 'main stat', 'stat principale', 'principal'], dzIssSub: ['Nebenwert', 'substat', 'stat secondaire', 'secundaria'],
  dzIssRolls: ['Würfe passen nicht zur Stufe', 'rolls do not fit the level', 'les tirages ne collent pas au niveau', 'las tiradas no encajan con el nivel'],
  rollRule: ['Ein Teil startet mit 3 oder 4 Nebenwerten und bekommt auf +3, +6, +9 und +12 je einen Wurf dazu, höchstens 5 auf einem.', 'A piece starts with 3 or 4 substats and gets one more roll at +3, +6, +9 and +12, at most 5 on one.', 'Une pièce commence avec 3 ou 4 stats secondaires et gagne un tirage à +3, +6, +9 et +12, 5 au plus sur une.', 'Una pieza empieza con 3 o 4 secundarias y gana una tirada en +3, +6, +9 y +12, como mucho 5 en una.'],
  subMax: ['Bis zu {0} Nebenwerte, wie auf einem Teil ({1} gewählt).', 'Up to {0} substats, as many as a piece has ({1} chosen).', 'Jusqu’à {0} stats secondaires, autant qu’une pièce ({1} choisies).', 'Hasta {0} secundarias, tantas como una pieza ({1} elegidas).'],
  anyMain: ['jeder Hauptwert', 'any main stat', 'toute stat principale', 'cualquier principal'],
  where: ['Ort', 'Where', 'Où', 'Dónde'], whereInv: ['Im Inventar', 'In the inventory', 'Dans l’inventaire', 'En el inventario'], whereEq: ['An Spielern', 'On players', 'Sur des joueurs', 'En jugadores'],
  who: ['Spieler', 'Player', 'Joueur', 'Jugador'], anyone: ['jeder', 'anyone', 'tous', 'todos'],
  sort: ['Sortierung', 'Sort', 'Tri', 'Orden'], sortLv: ['Stufe', 'Level', 'Niveau', 'Nivel'], sortSet: ['Set', 'Set', 'Set', 'Set'], sortNew: ['Neueste zuerst', 'Newest first', 'Plus récentes', 'Más nuevas'],
  resetF: ['Filter zurücksetzen', 'Reset filters', 'Réinitialiser les filtres', 'Quitar filtros'],
  shown: ['{0} von {1} Teilen', '{0} of {1} pieces', '{0} pièces sur {1}', '{0} de {1} piezas'], more: ['{0} weitere zeigen', 'Show {0} more', 'Afficher {0} de plus', 'Mostrar {0} más'],
  inv: ['Inventar', 'Inventory', 'Inventaire', 'Inventario'], locked: ['Inventar · gesperrt', 'Inventory · locked', 'Inventaire · verrouillée', 'Inventario · bloqueada'], onChar: ['an {0}', 'on {0}', 'sur {0}', 'en {0}'],
  delPiece: ['Teil löschen', 'Delete piece', 'Supprimer la pièce', 'Eliminar pieza'], pieceDel: ['Teil gelöscht', 'Piece deleted', 'Pièce supprimée', 'Pieza eliminada'],
  pieceDelOn: ['auch aus dem Kreis von {0} genommen', 'also taken out of {0}’s circle', 'retirée aussi du cercle de {0}', 'quitada también del círculo de {0}'],
  noPieces: ['Keine Teile mit diesen Filtern.', 'No pieces with these filters.', 'Aucune pièce avec ces filtres.', 'Ninguna pieza con estos filtros.'],
  // 7 coaches
  coachTeam: ['Coach im Team', 'Coach in the team', 'Coach de l’équipe', 'Entrenador del equipo'],
  noCoachT: ['Kein Coach', 'No coach', 'Aucun', 'Ninguno'],
  psTitle: ['Potentials aus deinem Inventar', 'Potentials from your inventory', 'Potentiels de ton inventaire', 'Potenciales de tu inventario'],
  psNone: ['{0} hat keine Potentials, und im Inventar fehlen passende Teile für alle 6 Plätze.', '{0} has no potentials, and your inventory lacks fitting pieces for all 6 slots.', '{0} n’a pas de potentiels, et ton inventaire n’a pas de pièces adaptées pour les 6 emplacements.', '{0} no tiene potenciales y en tu inventario faltan piezas adecuadas para los 6 huecos.'],
  psEquip: ['{0} hat keine Potentials. {1} aus deinem Inventar anziehen?', '{0} has no potentials. Equip {1} from your inventory?', '{0} n’a pas de potentiels. Équiper {1} de ton inventaire ?', '{0} no tiene potenciales. ¿Equipar {1} de tu inventario?'],
  psSwap: ['{0}: bessere Teile im Inventar für Platz {1}. Tauschen?', '{0}: better pieces in your inventory for slot {1}. Swap?', '{0} : de meilleures pièces dans ton inventaire pour l’emplacement {1}. Échanger ?', '{0}: piezas mejores en tu inventario para el hueco {1}. ¿Cambiar?'],
  psEquipB: ['Anziehen', 'Equip', 'Équiper', 'Equipar'], psSwapB: ['Tauschen', 'Swap', 'Échanger', 'Cambiar'],
  psAll: ['Alle übernehmen', 'Apply all', 'Tout appliquer', 'Aplicar todo'], psDone: ['Potentials übernommen', 'Potentials applied', 'Potentiels appliqués', 'Potenciales aplicados'],
  coachIntro: ['Deine Coaches mit Seltenheit und Level wie im Spiel. Ein Team hat einen Coach; die Auswertung probiert alle aus.', 'Your coaches with rarity and level as in the game. A team has one coach; the analysis tries all of them.', 'Tes coachs avec rareté et niveau comme dans le jeu. Une équipe a un coach ; l’analyse les essaie tous.', 'Tus entrenadores con rareza y nivel como en el juego. Un equipo tiene un entrenador; el análisis los prueba todos.'],
  rarity: ['Seltenheit', 'Rarity', 'Rareté', 'Rareza'], clevel: ['Coach-Level', 'Coach level', 'Niveau du coach', 'Nivel del entrenador'],
  inTeamC: ['im Team', 'in team', 'dans l’équipe', 'en el equipo'], useC: ['Ins Team', 'Use in team', 'Mettre dans l’équipe', 'Usar en el equipo'],
  paBtn: ['Positional Advantages', 'Positional Advantages', 'Positional Advantages', 'Positional Advantages'],
  addC: ['Coach hinzufügen', 'Add a coach', 'Ajouter un coach', 'Añadir un entrenador'], addCo: ['{0} hinzufügen', 'Add {0}', 'Ajouter {0}', 'Añadir {0}'],
  noCoach: ['Noch keine Coaches. Füg unten die hinzu, die du hast.', 'No coaches yet. Add the ones you own below.', 'Pas encore de coach. Ajoute ci-dessous ceux que tu as.', 'Aún no hay entrenadores. Añade abajo los que tienes.'],
  coachAdded: ['Coach hinzugefügt', 'Coach added', 'Coach ajouté', 'Entrenador añadido'], coachDel: ['Coach gelöscht', 'Coach deleted', 'Coach supprimé', 'Entrenador eliminado'],
  // 8 collection bonds
  bkTeam: ['Team-Bonds', 'Team bonds', 'Bonds d’équipe', 'Bonds de equipo'], bkColl: ['Sammlungs-Bonds', 'Collection bonds', 'Bonds de collection', 'Bonds de colección'],
  tbIntro: ['Team-Bonds wirken, solange alle Partner auf dem Feld stehen. Jeder Bond hat seine eigenen Sterne (1 bis 5) wie im Spiel; tipp auf die Zahl. Die Sterne gelten in allen Teams.', 'Team bonds work while all partners stand on the court. Every bond has its own stars (1 to 5) like in the game; tap the number. The stars count in every team.', 'Les bonds d’équipe agissent tant que tous les partenaires sont sur le terrain. Chaque bond a ses propres étoiles (1 à 5) comme dans le jeu ; touche le chiffre. Les étoiles valent pour toutes les équipes.', 'Los bonds de equipo funcionan mientras todos los compañeros están en la pista. Cada bond tiene sus propias estrellas (1 a 5), como en el juego; toca el número. Las estrellas cuentan en todos los equipos.'],
  tbSum: ['<b>{0}</b> Team-Bonds · {1} mit eigenen Sternen', '<b>{0}</b> team bonds · {1} with their own stars', '<b>{0}</b> bonds d’équipe · {1} avec leurs propres étoiles', '<b>{0}</b> bonds de equipo · {1} con sus propias estrellas'],
  tbNone: ['Keine Team-Bonds mit diesen Filtern.', 'No team bonds with these filters.', 'Aucun bond d’équipe avec ces filtres.', 'Ningún bond de equipo con estos filtros.'],
  tbActive: ['Aktive Bonds', 'Active bonds', 'Bonds actifs', 'Bonds activos'],
  tbActiveInfo: ['Wie unter dem Feld in der Aufstellung: Bonds, deren Partner alle in der Startaufstellung stehen. Tipp auf die Sterne; alle Bonds deiner Spieler stellst du in Schritt {0} ein.', 'Like under the court on the Lineup page: bonds whose partners all stand in the starting lineup. Tap the stars; you set all bonds of your players in step {0}.', 'Comme sous le terrain dans Composition : les bonds dont tous les partenaires sont titulaires. Touche les étoiles ; tous les bonds de tes joueurs se règlent à l’étape {0}.', 'Como debajo de la pista en Alineación: bonds cuyos compañeros están todos en la alineación titular. Toca las estrellas; todos los bonds de tus jugadores se ajustan en el paso {0}.'],
  tbNoActive: ['Keine Bonds aktiv. Bonds zählen, wenn alle Partner in der Startaufstellung stehen.', 'No bonds active. Bonds count when all partners stand in the starting lineup.', 'Aucun bond actif. Les bonds comptent quand tous les partenaires sont titulaires.', 'Ningún bond activo. Los bonds cuentan cuando todos los compañeros están en la alineación titular.'],
  collIntro: ['Sammlungs-Bonds (Bonds → Collection) gehören zum Konto und geben ihren Mitgliedern Werte, auch ohne die Partner im Team.', 'Collection bonds (Bonds → Collection) belong to the account and give their members stats, even without the partners in the team.', 'Les bonds de collection (Bonds → Collection) appartiennent au compte et donnent des stats à leurs membres, même sans les partenaires dans l’équipe.', 'Los bonds de colección (Bonds → Collection) pertenecen a la cuenta y dan estadísticas a sus miembros, incluso sin los compañeros en el equipo.'],
  collSet: ['Stell ihre Stufen so ein wie im Spiel.', 'Set their levels as in the game.', 'Règle leurs niveaux comme dans le jeu.', 'Ajusta sus niveles como en el juego.'],
  collReadInfo: ['Die Stufen sind aus dem Spiel gelesen. Steigt danach der niedrigste Rang (Sterne) unter den Mitgliedern, steigt die Stufe hier mit.', 'The levels were read from the game. When the lowest rank (stars) among the members rises afterwards, the level here rises with it.', 'Les niveaux ont été lus dans le jeu. Si le rang (étoiles) le plus bas parmi les membres monte ensuite, le niveau monte ici aussi.', 'Los niveles se leyeron del juego. Si después sube el rango (estrellas) más bajo entre los miembros, el nivel sube aquí también.'],
  collAutoInfo: ['Die Stufen kommen von selbst aus deinen Spielern, wie die Resonance: Ein Bond zählt, wenn dir alle Mitglieder gehören, und seine Stufe ist der niedrigste Rang (Sterne) unter ihnen: 2 Sterne Lv 1, 3 Lv 2, 4 Lv 3, 5 Lv 4, 6 Lv 5. Die Sterne liest der HFH-Bot beim Spieler-Scan; fehlen sie, schätzt die Seite sie aus dem Level. Wen du nur angehakt hast, der zählt als Level 80.', 'The levels come from your players by themselves, like the resonance: a bond counts when you own all its members, and its level is the lowest rank (stars) among them: 2 stars Lv 1, 3 Lv 2, 4 Lv 3, 5 Lv 4, 6 Lv 5. The HFH-Bot reads the stars in the player scan; without them the page estimates them from the level. Players you only ticked count as level 80.', 'Les niveaux viennent tout seuls de tes joueurs, comme la résonance : un bond compte quand tu possèdes tous ses membres, et son niveau est le rang (étoiles) le plus bas parmi eux : 2 étoiles Lv 1, 3 Lv 2, 4 Lv 3, 5 Lv 4, 6 Lv 5. Le HFH-Bot lit les étoiles lors du scan des joueurs ; sans elles, la page les estime d’après le niveau. Les joueurs seulement cochés comptent comme niveau 80.', 'Los niveles salen solos de tus jugadores, como la resonancia: un bond cuenta cuando tienes a todos sus miembros, y su nivel es el rango (estrellas) más bajo entre ellos: 2 estrellas Lv 1, 3 Lv 2, 4 Lv 3, 5 Lv 4, 6 Lv 5. El HFH-Bot lee las estrellas en el escaneo de jugadores; sin ellas, la página las estima por el nivel. Los jugadores solo marcados cuentan como nivel 80.'],
  bondAutoT: ['aus deinen Spielern berechnet (niedrigste Sterne)', 'computed from your players (lowest stars)', 'calculé d’après tes joueurs (étoiles les plus basses)', 'calculado de tus jugadores (estrellas más bajas)'],
  bondMissing: ['aus (fehlt dir ein Mitglied)', 'off (you lack a member)', 'désactivé (il te manque un membre)', 'desactivado (te falta un miembro)'],
  bondLack: ['fehlt dir', 'you lack this one', 'il te manque', 'te falta'], bondReadT: ['im Spiel gelesen (dir fehlt heute ein Mitglied)', 'read in the game (you lack a member today)', 'lu dans le jeu (il te manque un membre aujourd’hui)', 'leído en el juego (hoy te falta un miembro)'],
  bondReset: ['Eigene Stufen zurücksetzen', 'Reset own levels', 'Réinitialiser les niveaux choisis', 'Restablecer niveles propios'],
  collDef: ['Stufe aller Bonds, die du nicht eigens einstellst', 'Level of every bond you do not set on its own', 'Niveau des bonds que tu ne règles pas un par un', 'Nivel de los bonds que no ajustas uno a uno'],
  off: ['aus', 'off', 'désactivé', 'desactivado'], std: ['wie oben ({0})', 'as above ({0})', 'comme au-dessus ({0})', 'como arriba ({0})'],
  showTeam: ['Mit deinem Team', 'With your team', 'Avec ton équipe', 'Con tu equipo'], showMine: ['Mit deinen Spielern', 'With your players', 'Avec tes joueurs', 'Con tus jugadores'],
  searchBond: ['Suche: Bond oder Spieler', 'Search: bond or player', 'Recherche : bond ou joueur', 'Buscar: bond o jugador'],
  bondSumG: ['<b>{0}</b> Bonds · aus dem Spiel gelesen', '<b>{0}</b> bonds · read from the game', '<b>{0}</b> bonds · lus dans le jeu', '<b>{0}</b> bonds · leídos del juego'],
  bondSum: ['<b>{0}</b> Bonds · {1} eigens eingestellt', '<b>{0}</b> bonds · {1} set on their own', '<b>{0}</b> bonds · {1} réglés un par un', '<b>{0}</b> bonds · {1} ajustados uno a uno'],
  noBonds: ['Keine Bonds mit diesen Filtern.', 'No bonds with these filters.', 'Aucun bond avec ces filtres.', 'Ningún bond con estos filtros.'],
  bondLv: ['{0}: Stufe', '{0}: level', '{0} : niveau', '{0}: nivel'],
  // 9 analysis
  evalIntro: ['Der Simulator probiert alles aus, was du mit deinen Sachen ändern kannst: Aufstellung, Wechsel, Libero, deine Spieler bis zu einem ganz neuen Lineup aus deinem Inventar, Memories für alle, die spielen, Potentials fürs ganze Team und Coaches, dazu Upgrades, die sich im Spiel lohnen. Jede Änderung spielt dieselben Matches mit denselben Zufallszahlen wie dein Team jetzt.',
    'The simulator tries everything you can change with what you own: lineup, subs, libero, your players up to a whole new lineup from your inventory, memories for everybody who plays, potentials for the whole team and coaches, plus upgrades worth doing in the game. Every change plays the same matches with the same random numbers as your team now.',
    'Le simulateur essaie tout ce que tu peux changer avec ce que tu as : composition, remplacements, libéro, tes joueurs jusqu’à une toute nouvelle composition de ton inventaire, memories pour tous ceux qui jouent, potentiels pour toute l’équipe et coachs, plus les améliorations qui valent le coup en jeu. Chaque changement joue les mêmes matchs avec les mêmes nombres aléatoires que ton équipe actuelle.',
    'El simulador prueba todo lo que puedes cambiar con lo que tienes: alineación, cambios, líbero, tus jugadores hasta una alineación nueva con tu inventario, memories para todos los que juegan, potenciales para todo el equipo y entrenadores, además de mejoras que valen la pena en el juego. Cada cambio juega los mismos partidos con los mismos números aleatorios que tu equipo ahora.'],
  sumTeamT: ['Team:', 'Team:', 'Équipe :', 'Equipo:'], sumOwnT: ['Dein Besitz:', 'You own:', 'Tu as :', 'Tienes:'],
  sumTeam: ['{0} von 6 Startern, Libero {1}, {2} auf der Bank, {3} Wechsel', '{0} of 6 starters, libero {1}, {2} on the bench, {3} subs', '{0} titulaires sur 6, libéro {1}, {2} sur le banc, {3} remplacements', '{0} de 6 titulares, líbero {1}, {2} en el banquillo, {3} cambios'],
  sumOwnA: ['{0} Spieler · {1} Memories · {2} Potential-Teile · {3} Coaches · {4} Sammlungs-Bonds', '{0} players · {1} memories · {2} potential pieces · {3} coaches · {4} collection bonds', '{0} joueurs · {1} memories · {2} pièces de potentiel · {3} coachs · {4} bonds de collection', '{0} jugadores · {1} memories · {2} piezas de potencial · {3} entrenadores · {4} bonds de colección'],
  sumOwn: ['{0} Spieler · {1} Memories · {2} Potential-Teile · {3} Coaches · Sammlungs-Bonds Stufe {4} ({5} eigens)', '{0} players · {1} memories · {2} potential pieces · {3} coaches · collection bonds level {4} ({5} on their own)', '{0} joueurs · {1} memories · {2} pièces de potentiel · {3} coachs · bonds de collection niveau {4} ({5} un par un)', '{0} jugadores · {1} memories · {2} piezas de potencial · {3} entrenadores · bonds de colección nivel {4} ({5} uno a uno)'],
  cPlan: ['Aufstellung, Wechsel und Libero', 'Lineup, subs and libero', 'Composition, remplacements et libéro', 'Alineación, cambios y líbero'],
  cChars: ['Deine Spieler', 'Your players', 'Tes joueurs', 'Tus jugadores'], cMem: ['Deine Memories', 'Your memories', 'Tes memories', 'Tus memories'],
  cPot: ['Deine Potentials', 'Your potentials', 'Tes potentiels', 'Tus potenciales'], cCoach: ['Deine Coaches', 'Your coaches', 'Tes coachs', 'Tus entrenadores'],
  start: ['Auswertung starten', 'Start the analysis', 'Lancer l’analyse', 'Iniciar el análisis'], again: ['Neu berechnen', 'Calculate again', 'Recalculer', 'Volver a calcular'],
  time: ['Dauert je nach Gerät 1 bis 3 Minuten.', 'Takes 1 to 3 minutes depending on the device.', 'Prend 1 à 3 minutes selon l’appareil.', 'Tarda de 1 a 3 minutos según el dispositivo.'],
  ph0: ['Dein Team wird gemessen …', 'Measuring your team …', 'Mesure de ton équipe …', 'Midiendo tu equipo …'],
  ph1: ['{0} Änderungen im Kurztest …', '{0} changes in a quick test …', '{0} changements en test rapide …', '{0} cambios en prueba rápida …'],
  ph2: ['Die besten {0} genauer …', 'The best {0} in more detail …', 'Les {0} meilleurs plus en détail …', 'Los {0} mejores con más detalle …'],
  ph3: ['Beste Kombination …', 'Best combination …', 'Meilleure combinaison …', 'Mejor combinación …'],
  running: ['{0} von {1} Matches', '{0} of {1} matches', '{0} matchs sur {1}', '{0} de {1} partidos'],
  cores: [' · parallel auf {0} Kernen', ' · in parallel on {0} cores', ' · en parallèle sur {0} cœurs', ' · en paralelo en {0} núcleos'],
  your: ['Dein Team jetzt', 'Your team now', 'Ton équipe actuelle', 'Tu equipo ahora'], avgN: ['Ø Score in {0} Matches', 'average score in {0} matches', 'score moyen sur {0} matchs', 'puntuación media en {0} partidos'],
  comboT: ['Alles zusammen', 'Everything together', 'Tout ensemble', 'Todo junto'],
  comboD: ['Diese {0} Änderungen zusammen: Ø {1}', 'These {0} changes together: avg {1}', 'Ces {0} changements ensemble : moy. {1}', 'Estos {0} cambios juntos: media {1}'],
  applyAll: ['Alle übernehmen', 'Apply all', 'Tout appliquer', 'Aplicar todo'], single: ['Einzeln', 'One by one', 'Un par un', 'Uno a uno'],
  apply: ['Übernehmen', 'Apply', 'Appliquer', 'Aplicar'], applied: ['Übernommen', 'Applied', 'Appliqué', 'Aplicado'],
  alt: ['Weitere Varianten dieses Vorschlags: {0} (bis +{1})', 'More variants of this suggestion: {0} (up to +{1})', 'Autres variantes de cette suggestion : {0} (jusqu’à +{1})', 'Más variantes de esta sugerencia: {0} (hasta +{1})'],
  applyNote: ['„Übernehmen“ ändert nur das Team hier im Simulator, nichts im Spiel. Im Spiel stellst du es von Hand um, oder der Team Coach im HFH Client macht es für dich.', '“Apply” only changes the team here in the simulator, nothing in your game. In the game you change it by hand, or the Team Coach in the HFH Client does it for you.', '« Appliquer » ne change que l’équipe ici dans le simulateur, rien dans ton jeu. Dans le jeu, tu le fais à la main, ou le Team Coach du HFH Client le fait pour toi.', '“Aplicar” solo cambia el equipo aquí en el simulador, nada en tu juego. En el juego lo cambias a mano, o el Team Coach del HFH Client lo hace por ti.'],
  applyTip: ['Ändert nur den Simulator, nichts im Spiel', 'Only changes the simulator, nothing in your game', 'Ne change que le simulateur, rien dans ton jeu', 'Solo cambia el simulador, nada en tu juego'],
  simNow: ['Team simulieren', 'Simulate the team', 'Simuler l’équipe', 'Simular el equipo'],
  appliedT: ['Übernommen. Simulier neu für die genaue Zahl.', 'Applied. Simulate again for the exact number.', 'Appliqué. Relance la simulation pour le chiffre exact.', 'Aplicado. Vuelve a simular para el número exacto.'],
  none: ['Mit dem, was du hast, bringt keine Änderung mehr als 0,3 %. Dein Team ist schon gut aufgestellt.', 'With what you own, no change gains more than 0.3%. Your team is already set up well.', 'Avec ce que tu as, aucun changement n’apporte plus de 0,3 %. Ton équipe est déjà bien réglée.', 'Con lo que tienes, ningún cambio aporta más del 0,3 %. Tu equipo ya está bien montado.'],
  nothing: ['Mit dieser Auswahl gibt es nichts zu testen.', 'There is nothing to test with this selection.', 'Rien à tester avec cette sélection.', 'No hay nada que probar con esta selección.'],
  noGain: ['Ohne Gewinn über 0,3 %: {0}.', 'Nothing above 0.3%: {0}.', 'Rien au-dessus de 0,3 % : {0}.', 'Nada por encima del 0,3 %: {0}.'],
  tested: ['{0} Änderungen getestet in {2} s. Alles, was hier steht, hat danach noch einmal {1} neue Matches gespielt. Daher kommen die Zahlen, und was dabei nichts gebracht hat, fehlt.', '{0} changes tested in {2} s. Everything shown here then played {1} new matches. That is where the numbers come from, and what gained nothing in them is left out.', '{0} changements testés en {2} s. Tout ce qui est affiché a ensuite joué {1} nouveaux matchs. Les chiffres viennent de là, et ce qui n’y a rien apporté est écarté.', '{0} cambios probados en {2} s. Todo lo que ves aquí jugó después {1} partidos nuevos. De ahí salen los números, y lo que no aportó nada queda fuera.'],
  stale: ['Das Team hat sich seit der Auswertung geändert. Rechne neu, bevor du weitere Vorschläge übernimmst.', 'The team changed since the analysis. Calculate again before you apply more suggestions.', 'L’équipe a changé depuis l’analyse. Recalcule avant d’appliquer d’autres suggestions.', 'El equipo cambió desde el análisis. Vuelve a calcular antes de aplicar más sugerencias.'],
  missing: ['Ein Teil davon hast du nicht mehr. Rechne neu.', 'You no longer have one of these pieces. Calculate again.', 'Tu n’as plus une de ces pièces. Recalcule.', 'Ya no tienes una de estas piezas. Vuelve a calcular.'],
  clash: ['Passt nicht mehr zu einem übernommenen Vorschlag.', 'No longer fits a suggestion you applied.', 'Ne va plus avec une suggestion appliquée.', 'Ya no encaja con una sugerencia aplicada.'],
  pieces: ['Teile ansehen', 'Show the pieces', 'Voir les pièces', 'Ver las piezas'], notMine: ['Hab ich nicht mehr', 'I don’t have it', 'Je ne l’ai plus', 'Ya no la tengo'],
  fromInv: ['aus dem Inventar', 'from the inventory', 'de l’inventaire', 'del inventario'], fromChar: ['von {0}', 'from {0}', 'de {0}', 'de {0}'], hasIt: ['trägt er schon', 'already his', 'déjà à lui', 'ya la lleva'],
  presetWarn: ['Mit Vorlage-Potentials (perfekt +12) statt deiner echten Teile: {0}. Vorschläge aus deinen Teilen zählen bei ihnen nur, wenn sie besser sind als die Vorlage.', 'With preset potentials (perfect +12) instead of your real pieces: {0}. For them, builds from your pieces only show up when they beat the preset.', 'Avec des potentiels de modèle (parfaits +12) au lieu de tes vraies pièces : {0}. Pour eux, les montages avec tes pièces n’apparaissent que s’ils battent le modèle.', 'Con potenciales de plantilla (perfectos +12) en lugar de tus piezas reales: {0}. Para ellos, las combinaciones con tus piezas solo aparecen si superan la plantilla.'],
  kplan: ['Plan', 'Plan', 'Plan', 'Plan'], kchars: ['Spieler', 'Player', 'Joueur', 'Jugador'], kmem: ['Memory', 'Memory', 'Memory', 'Memory'], kpot: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales'], kcoach: ['Coach', 'Coach', 'Coach', 'Entrenador'],
  dPot: ['{0}: Potentials aus deinen Teilen, {1} ({2} von 6 neu)', '{0}: potentials from your pieces, {1} ({2} of 6 new)', '{0} : potentiels avec tes pièces, {1} ({2} sur 6 nouvelles)', '{0}: potenciales con tus piezas, {1} ({2} de 6 nuevas)'],
  dMemT: ['{0}: {1} (Stufe {2}) statt {3}', '{0}: {1} (tier {2}) instead of {3}', '{0} : {1} (rang {2}) au lieu de {3}', '{0}: {1} (rango {2}) en lugar de {3}'],
  dMemT0: ['{0}: {1} (Stufe {2}), bisher keine Memory', '{0}: {1} (tier {2}), no memory so far', '{0} : {1} (rang {2}), aucune memory jusqu’ici', '{0}: {1} (rango {2}), sin memory hasta ahora'],
  dMemUp: ['{0}: {1} auf Stufe {2}, so wie du sie hast', '{0}: {1} on tier {2}, as you own it', '{0} : {1} au rang {2}, comme tu l’as', '{0}: {1} en rango {2}, como la tienes'],
  dCoach: ['Coach {0} ({1}, Lv {2}) statt {3} ({4}, Lv {5})', 'Coach {0} ({1}, Lv {2}) instead of {3} ({4}, Lv {5})', 'Coach {0} ({1}, Niv. {2}) au lieu de {3} ({4}, Niv. {5})', 'Entrenador {0} ({1}, Nv. {2}) en lugar de {3} ({4}, Nv. {5})'],
  dCoachTeam: ['Dein Coach {0} ({1}, Lv {2}) statt {3}, der mit diesem Team kam', 'Your coach {0} ({1}, Lv {2}) instead of {3}, who came with this team', 'Ton coach {0} ({1}, Niv. {2}) au lieu de {3}, fourni avec cette équipe', 'Tu entrenador {0} ({1}, Nv. {2}) en lugar de {3}, que venía con este equipo'],
  dCoachTeamSame: ['Deinen eigenen {0} einsetzen ({1}, Lv {2}): Der {0}, der mit diesem Team kam, hat andere Positional Advantages', 'Use your own {0} ({1}, Lv {2}): the {0} who came with this team has other Positional Advantages', 'Prendre ton propre {0} ({1}, Niv. {2}) : le {0} fourni avec cette équipe a d’autres Positional Advantages', 'Usar tu propio {0} ({1}, Nv. {2}): el {0} que venía con este equipo tiene otras Positional Advantages'],
  dCoachSame: ['Andere Kopie von Coach {0}: {1}, Lv {2}, Rating {3} statt {4}, Lv {5}, Rating {6}', 'Another copy of coach {0}: {1}, Lv {2}, rating {3} instead of {4}, Lv {5}, rating {6}', 'Autre exemplaire du coach {0} : {1}, Niv. {2}, rating {3} au lieu de {4}, Niv. {5}, rating {6}', 'Otra copia del entrenador {0}: {1}, Nv. {2}, rating {3} en lugar de {4}, Nv. {5}, rating {6}'],
  dCoach0: ['Coach {0} ({1}, Lv {2}) einsetzen', 'Use coach {0} ({1}, Lv {2})', 'Prendre le coach {0} ({1}, Niv. {2})', 'Usar al entrenador {0} ({1}, Nv. {2})'],
  dCoachU: ['Coach {0} ({1}, Lv {2}), Bonus immer auf {3} (neu starten, bis er dort liegt)', 'Coach {0} ({1}, Lv {2}), bonus always on {3} (restart until it lands on him)', 'Coach {0} ({1}, Niv. {2}), bonus toujours sur {3} (relancer jusqu’à ce qu’il tombe sur lui)', 'Entrenador {0} ({1}, Nv. {2}), bono siempre en {3} (reiniciar hasta que caiga en él)'],
  dUkai: ['Ukai-Bonus immer auf {0} (neu starten, bis er dort liegt)', 'Ukai bonus always on {0} (restart until it lands on him)', 'Bonus d’Ukai toujours sur {0} (relancer jusqu’à ce qu’il tombe sur lui)', 'Bono de Ukai siempre en {0} (reiniciar hasta que caiga en él)'],
  dUkaiR: ['Ukai-Bonus zufällig lassen', 'Leave the Ukai bonus random', 'Laisser le bonus d’Ukai au hasard', 'Dejar el bono de Ukai al azar'],
  dLfor: ['Libero ersetzt {0} statt {1}', 'Libero replaces {0} instead of {1}', 'Le libéro remplace {0} au lieu de {1}', 'El líbero sustituye a {0} en lugar de {1}'],
  dLforOff: ['Libero nie einwechseln (statt für {0})', 'Never sub the libero in (instead of for {0})', 'Ne jamais faire entrer le libéro (au lieu de pour {0})', 'No meter nunca al líbero (en lugar de por {0})'],
  dDefault: [' (neue Karte: Skills auf 1, S3 gesperrt)', ' (new card: skills on 1, S3 locked)', ' (nouvelle carte : skills au 1, S3 verrouillé)', ' (carta nueva: skills en 1, S3 bloqueado)'],
  // 06.11.2026: team potentials, a better lineup, upgrades for later, the best team for comparison
  dWithPot: [', mit Potentials aus deinen Teilen ({0})', ', with potentials from your pieces ({0})', ', avec des potentiels de tes pièces ({0})', ', con potenciales de tus piezas ({0})'],
  dWithMemX: [', mit der Memory {0} (Stufe {1})', ', with the memory {0} (tier {1})', ', avec la memory {0} (rang {1})', ', con la memory {0} (rango {1})'],
  dWithMem: [', mit seiner Memory {0} (Stufe {1})', ', with his memory {0} (tier {1})', ', avec sa memory {0} (rang {1})', ', con su memory {0} (rango {1})'],
  dPotTeam: ['Potentials für {0} Spieler aus deinen Teilen, im Team getestet, jedes Teil nur einmal ({1})', 'Potentials for {0} players from your pieces, tested in your team, each piece only once ({1})', 'Potentiels pour {0} joueurs avec tes pièces, testés dans ton équipe, chaque pièce une seule fois ({1})', 'Potenciales para {0} jugadores con tus piezas, probados en tu equipo, cada pieza una sola vez ({1})'],
  dLineup: ['Besseres Lineup aus deinem Inventar, {0} Wechsel: {1}', 'Better lineup from your inventory, {0} changes: {1}', 'Meilleure composition avec ton inventaire, {0} changements : {1}', 'Mejor alineación con tu inventario, {0} cambios: {1}'],
  dFor: ['{0} für {1}', '{0} for {1}', '{0} pour {1}', '{0} por {1}'],
  dSkill: ['{0}: {1} auf Stufe {2} (jetzt {3})', '{0}: {1} to level {2} (now {3})', '{0} : {1} au niveau {2} (actuellement {3})', '{0}: {1} a nivel {2} (ahora {3})'],
  dSkillU: ['{0}: S3 freischalten und auf Stufe {1}', '{0}: unlock S3 and raise it to level {1}', '{0} : débloquer S3 et le monter au niveau {1}', '{0}: desbloquear S3 y subirla a nivel {1}'],
  dSkillAll: ['{0}: alle Skills aufs Maximum ({1})', '{0}: every skill to the maximum ({1})', '{0} : tous les skills au maximum ({1})', '{0}: todas las skills al máximo ({1})'],
  dMemLv: ['{0}: Memory {1} auf Stufe 5 (jetzt {2})', '{0}: memory {1} to tier 5 (now {2})', '{0} : memory {1} au rang 5 (actuellement {2})', '{0}: memory {1} a rango 5 (ahora {2})'],
  dLv: ['{0}: Level 80 (jetzt {1})', '{0}: level 80 (now {1})', '{0} : niveau 80 (actuellement {1})', '{0}: nivel 80 (ahora {1})'],
  dPcLv: ['{0}: Potential-Teile auf +12 ({1} darunter; gerechnet mit den Würfen, die ein Level-up im Schnitt gibt)', '{0}: potential pieces to +12 ({1} below; counted with the rolls a level-up gives on average)', '{0} : pièces de potentiel à +12 ({1} en dessous ; calculé avec les jets moyens d’une montée de niveau)', '{0}: piezas de potencial a +12 ({1} por debajo; calculado con las tiradas medias de una subida de nivel)'],
  dMemNew: ['{0}: Memory {1} holen (Stufe 5, hast du noch nicht)', '{0}: get the memory {1} (tier 5, you don’t have it yet)', '{0} : obtenir la memory {1} (rang 5, tu ne l’as pas encore)', '{0}: conseguir la memory {1} (rango 5, aún no la tienes)'],
  cUpg: ['Upgrades fürs Spiel', 'Upgrades for the game', 'Améliorations en jeu', 'Mejoras en el juego'],
  kupg: ['Upgrade', 'Upgrade', 'Amélioration', 'Mejora'], kline: ['Lineup', 'Lineup', 'Composition', 'Alineación'],
  gChars: ['Lineup und Spieler', 'Lineup and players', 'Composition et joueurs', 'Alineación y jugadores'], gPot: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales'],
  gMem: ['Memories', 'Memories', 'Memories', 'Memories'], gPlan: ['Plan', 'Plan', 'Plan', 'Plan'], gCoach: ['Coach', 'Coach', 'Coach', 'Entrenador'],
  upgT: ['Upgrades, die sich lohnen', 'Upgrades worth it', 'Améliorations rentables', 'Mejoras que valen la pena'],
  upgD: ['Für später: Sie kosten im Spiel Material. Hast du eins gemacht, tipp auf „Im Spiel gemacht“.', 'For later: they cost materials in the game. Once you did one, tap “Done in the game”.', 'Pour plus tard : elles coûtent des matériaux en jeu. Une fois faite, touche « Fait en jeu ».', 'Para más adelante: cuestan materiales en el juego. Cuando hagas una, toca «Hecho en el juego».'],
  upgNone: ['Kein Upgrade bringt mehr als 0,3 %.', 'No upgrade gains more than 0.3%.', 'Aucune amélioration n’apporte plus de 0,3 %.', 'Ninguna mejora aporta más del 0,3 %.'],
  upgApply: ['Im Spiel gemacht', 'Done in the game', 'Fait en jeu', 'Hecho en el juego'],
  phP: ['Potentials im Team: {0} …', 'Potentials in your team: {0} …', 'Potentiels dans ton équipe : {0} …', 'Potenciales en tu equipo: {0} …'],
  phD: ['Tiefe Suche: {0} Paare von Änderungen …', 'Deep search: {0} pairs of changes …', 'Recherche approfondie : {0} paires de changements …', 'Búsqueda profunda: {0} pares de cambios …'],
  phL: ['Besseres Lineup, Runde {0} …', 'Better lineup, round {0} …', 'Meilleure composition, tour {0} …', 'Mejor alineación, ronda {0} …'],
  // „Automatisch verbessern“ (23.12.2026)
  autoB: ['Automatisch verbessern', 'Improve automatically', 'Améliorer automatiquement', 'Mejorar automáticamente'],
  autoH: ['Automatisch: übernimmt den besten Vorschlag und sucht mit dem neuen Team weiter, bis nichts mehr hilft (höchstens {0} Runden). Danach siehst du jede Änderung und kannst alles mit einem Klick rückgängig machen.', 'Automatically: applies the best suggestion and keeps searching with the new team until nothing helps any more (at most {0} rounds). Then you see every change and can undo everything with one click.', 'Automatiquement : applique la meilleure suggestion et continue avec la nouvelle équipe jusqu’à ce que plus rien n’aide ({0} tours au maximum). Ensuite, tu vois chaque changement et tu peux tout annuler d’un clic.', 'Automáticamente: aplica la mejor sugerencia y sigue buscando con el equipo nuevo hasta que ya nada ayuda (como mucho {0} rondas). Después ves cada cambio y puedes deshacerlo todo con un clic.'],
  autoRun: ['Automatisch verbessern: Runde {0} von höchstens {1}', 'Improving automatically: round {0} of at most {1}', 'Amélioration automatique : tour {0} sur {1} au maximum', 'Mejora automática: ronda {0} de {1} como mucho'],
  autoCmp: ['Automatisch verbessern: Vergleich von vorher und jetzt …', 'Improving automatically: comparing before and now …', 'Amélioration automatique : comparaison avant et maintenant …', 'Mejora automática: comparando antes y ahora …'],
  autoSoFar: ['Bisher übernommen', 'Applied so far', 'Appliqué jusqu’ici', 'Aplicado hasta ahora'],
  autoT: ['Automatisch verbessert', 'Improved automatically', 'Amélioré automatiquement', 'Mejorado automáticamente'],
  autoFT: ['Ø Score vorher {0}, jetzt {1}', 'Average score before {0}, now {1}', 'Score moyen avant {0}, maintenant {1}', 'Puntuación media antes {0}, ahora {1}'],
  autoSteps: ['{0} Änderungen in {1} Runden, {2} Min.', '{0} changes in {1} rounds, {2} min', '{0} changements en {1} tours, {2} min', '{0} cambios en {1} rondas, {2} min'],
  autoStop: ['Du hast abgebrochen. Was bis dahin geholfen hat, ist übernommen.', 'You stopped it. What helped until then is applied.', 'Tu as arrêté. Ce qui aidait jusque-là est appliqué.', 'Lo has parado. Lo que ayudaba hasta ahí está aplicado.'],
  autoNone: ['Dein Team ist mit dem, was du hast, schon so gut, wie der Coach es bauen kann. Nichts wurde geändert.', 'With what you own, your team is already as good as the coach can build it. Nothing was changed.', 'Avec ce que tu as, ton équipe est déjà aussi bonne que le coach peut la faire. Rien n’a été changé.', 'Con lo que tienes, tu equipo ya es tan bueno como el coach puede hacerlo. No se cambió nada.'],
  autoUndo: ['Rückgängig', 'Undo', 'Annuler', 'Deshacer'],
  autoUndone: ['Dein Team steht wieder wie vorher.', 'Your team is as it was before.', 'Ton équipe est de nouveau comme avant.', 'Tu equipo vuelve a estar como antes.'],
  phN: ['Gegenprobe mit neuen Matches …', 'Cross-check with new matches …', 'Contre-épreuve sur de nouveaux matchs …', 'Comprobación con partidos nuevos …'],
  phRef: ['Vergleich mit dem besten Team …', 'Comparing with the best team …', 'Comparaison avec la meilleure équipe …', 'Comparando con el mejor equipo …'],
  refT: ['Zum Vergleich, das beste Team mit allen Charakteren (Bestes JP-Team, alles gebaut, Sammlungs-Bonds Lv 5) mit deinen Cheers', 'For comparison, the best team with every character (Best JP team, fully built, collection bonds Lv 5) with your cheers', 'Pour comparer, la meilleure équipe avec tous les personnages (Meilleure équipe JP, tout monté, bonds de collection Lv 5) avec tes cheers', 'Para comparar, el mejor equipo con todos los personajes (Mejor equipo JP, todo mejorado, bonds de colección Lv 5) con tus cheers'],
  refUp: ['{0} mehr als dein Team', '{0} more than your team', '{0} de plus que ton équipe', '{0} más que tu equipo'],
  psTested: ['Im Team getestet: Zuerst wählen die Spieler, die bis zum Schluss auf dem Feld stehen, die mit den meisten Punkten vorn, dann die übrigen; jedes Teil nur einmal. Die Zahl ist, was es in deinem Team bringt.', 'Tested in your team: the players who stay on the court to the end choose first, the biggest scorers ahead, then the rest; each piece only once. The number is what it brings in your team.', 'Testé dans ton équipe : les joueurs qui restent sur le terrain jusqu’à la fin choisissent d’abord, les meilleurs marqueurs en tête, puis les autres ; chaque pièce une seule fois. Le chiffre est ce que ça apporte dans ton équipe.', 'Probado en tu equipo: eligen primero los jugadores que siguen en la pista hasta el final, los que más anotan delante, después el resto; cada pieza una sola vez. El número es lo que aporta en tu equipo.'],
  psGuide: ['Nach dem Potential-Guide, noch ohne Simulation: Wem Potentials am meisten bringen (Punkte, oder Werte, die er an andere weitergibt), wählt zuerst; jedes Teil nur einmal. Die Auswertung testet das in deinem Team.', 'From the potential guide, no simulation yet: whoever gains most from potentials (points, or stats he passes on to others) chooses first; each piece only once. The analysis tests it in your team.', 'D’après le guide des potentiels, encore sans simulation : celui à qui les potentiels apportent le plus (points, ou stats qu’il transmet aux autres) choisit d’abord ; chaque pièce une seule fois. L’analyse le teste dans ton équipe.', 'Según la guía de potenciales, aún sin simulación: quien más gana con los potenciales (puntos, o estadísticas que pasa a los demás) elige primero; cada pieza una sola vez. El análisis lo prueba en tu equipo.'],
  psNoGain: ['Mit deinen Teilen bringt kein anderer Build mehr als 0,3 %.', 'With your pieces no other build gains more than 0.3%.', 'Avec tes pièces, aucun autre montage n’apporte plus de 0,3 %.', 'Con tus piezas ningún otro montaje aporta más del 0,3 %.']
};
const aiL = () => { const i = {de: 0, en: 1, fr: 2, es: 3}[HFH.LANG]; return i == null ? 1 : i; };
const at = (k, ...a) => { const r = AI_T[k]; let s = r ? HFH.ptS(r[aiL()] != null ? r[aiL()] : r[1]) : k; a.forEach((v, i) => { s = s.split('{' + i + '}').join(String(v)); }); return s; };
//~X_UI.71
// the text keys of each step: t<k> title, n<k> name
const AI_TK = {team: 0, subs: 1, atk: 'A', chars: 2, mems: 3, pots: 4, coaches: 5, coll: 6, eval: 7};
const aiTk = i => AI_TK[AI_ORDER[i]];
//~X_UI.72
// effort of the Team Coach (08.11.2026): 0 Niedrig, 1 Mittel (recommended, standard), 2 Hoch, 3 Extra hoch, 4 Maximal
const aiDeep = () => { const v = +store.get('aiEffort', 1); return [0, 1, 2, 3, 4].includes(v) ? v : 1; };
const AI_PAIRS_N = [0, 20, 60, 120, Infinity];
//~X_UI.73
const AI_GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>';
const AI_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>';
//~X_UI.74
// "Übernehmen" in the Team Coach moves no pieces when the team is not the inventory's (the test lab with the account's
// inventory, or the fixed "Bestes JP-Team"): its players get copies, the inventory stays as it is
const invNoMove = () => invAway() || alone(S.teams[S.cur]);
//~X_UI.75
// marks on or off. A mark taken off is kept in own.off, so a player who is set up does not count for the collection bonds any more (collWho)
function aiMark(ids, on) {
  const o = aiOwn(), own = new Set(o.chars), off = new Set(o.off);
  for (const id of ids) { (on ? own : off).add(id); (on ? off : own).delete(id); }
  o.chars = [...own]; o.off = [...off];
}
//~X_UI.76
// who wears which memory: in the team the Team Coach works on, and (for the lists of what you own) in the counted team
const aiMemWearers = () => { const m = new Map(); teamMembers(S.team).forEach(p => { if (p.memory && p.memory.id) m.set(p.memory.id, p.id); }); return m; };
const invWearers = () => { const m = new Map(); if (invTeamCounts()) teamMembers(invTeam()).forEach(p => { if (p.memory && p.memory.id) m.set(p.memory.id, p.id); }); return m; };
//~X_UI.77
function labInvSet(on) {
  const lab = S.profiles.lab; if (!lab || !!lab.ownInv === !!on) return;
  if (on && !lab.ownInvInit) labInvCopy();
  lab.ownInv = !!on; save();
}
//~X_UI.78
// the owner enters his password once: his scan goes into the inventory of "Mein Account" (pieces already there stay), the
// characters of the scan count as his, and an empty cheer state gets his cheers
function ownerUnlock(pw) {
  if (ownerHash(String(pw == null ? '' : pw).trim()) !== OWNER_HASH) return null;
  store.set('owner', true);
  const mine = S.profiles.mine;
  let added = 0;
  if (mine.pots && Array.isArray(mine.pots.list)) { const have = new Set(mine.pots.list.map(p => p.uid)); for (const p of aiScanPieces()) if (!have.has(p.uid)) { mine.pots.list.push(p); added++; } }
  else { mine.pots = {list: aiScanPieces()}; added = mine.pots.list.length; }
  if (mine.own && Array.isArray(mine.own.chars)) for (const id of aiScanChars()) if (!mine.own.chars.includes(id)) mine.own.chars.push(id);
  if (HFH.cheerEmpty(mine.cheer)) { mine.cheer = HFH.cheerMine(); if (S.prof === 'mine') S.cheer = mine.cheer; }
  store.set('cheerMine', true);
  save(); return {added};
}
function ownerLock() { store.set('owner', false); save(); }
// the box for it (Save page and the Team Coach's potentials when the inventory is empty)
function ownerBoxHtml() {
  if (isOwner()) return `<p class="hint basic">Auf diesem Gerät sind deine eigenen Daten freigeschaltet: dein Scan vom ${esc(HFH.MY_POTS ? HFH.MY_POTS.date : '–')} mit deinen Ratings im Spiel, deine Cheers vom 30.10. und Korais echte Teile.</p>
    <div class="row"><button class="btn small ghost" id="ownOff" type="button">Besitzer-Modus beenden</button></div>`;
  return `<p class="hint basic">Jeder trägt seine eigenen Potentials, Cheers und Charaktere ein. Sie bleiben in seinem Browser und mischen sich mit niemandem. Die Daten des Seiten-Besitzers lädst du nur mit seinem Passwort.</p>
    <form class="row ownrow" id="ownForm" autocomplete="off"><input type="password" id="ownPw" placeholder="Passwort" aria-label="Passwort" autocomplete="off"><button class="btn small" type="submit">Freischalten</button></form>
    <p class="ownmsg" id="ownMsg" role="status" aria-live="polite"></p>`;
}
function bindOwnerBox(root, after) {
  const f = root.querySelector('#ownForm');
  if (f) f.addEventListener('submit', e => {
    e.preventDefault();
    const r = ownerUnlock(root.querySelector('#ownPw').value);
    if (!r) { const m = root.querySelector('#ownMsg'); if (m) m.textContent = 'Falsches Passwort.'; const i = root.querySelector('#ownPw'); i.value = ''; i.focus(); return; }
    renderAll(); toast('Besitzer-Daten freigeschaltet', `${fmt(r.added)} Teile aus dem Scan übernommen`); if (after) after();
  });
  const off = root.querySelector('#ownOff'); if (off) off.addEventListener('click', () => { ownerLock(); renderAll(); toast('Besitzer-Modus beendet', 'Deine gespeicherten Daten bleiben'); if (after) after(); });
}
//~X_UI.79
// change a character of the profile: his copy in the active team when he is in it (save() carries it into the roster and
// the other teams), else his roster entry
function aiEditChar(id, fn) {
  if (invAway()) {
    // the account's character while the test lab is open: his copy in the account's team and its roster, and from
    // there every team of the account (what save() does for the open profile)
    const pr = invProf(), m = teamMembers(invTeam()).find(p => p.id === id);
    if (m) { fn(m); delete m.fresh; pr.roster[id] = clone(m); }
    else if (pr.roster && pr.roster[id]) fn(pr.roster[id]);
    else return false;
    pr.teams.forEach(t => { if (!alone(t)) applyRoster(t.team, pr.roster); });
    return true;
  }
  const m = teamMembers(invTeam()).find(p => p.id === id);
  if (m) { fn(m); delete m.fresh; return true; }
  if (S.roster[id]) { fn(S.roster[id]); return true; }
  return false;
}
// take a piece out of a player's circle (it moved to another player, or you no longer have it)
function aiCircleDrop(pl, piece) {
  const sl = potSlots(pl), j = piece.cj; if (j == null || !sl[j]) return;
  sl[j] = null; potCommit(pl, sl); if (pl.pot) pl.pot.own = true;
}
const aiStored = p => ({uid: /^c/.test(p.uid) ? aiUid() : p.uid, slot: p.slot, set: p.set, lv: p.lv, main: p.main, rolls: Object.assign({}, p.rolls), char: null, lock: !!p.lock});
//~X_UI.80
// a piece into the stored list; a stored copy with the same uid (the scan's entry of a player who now has his own
// circle, hidden while he has it) goes, so the piece is never there twice
const aiPutStored = q => { const st = aiPotStore(); st.list = st.list.filter(x => x.uid !== q.uid); st.list.unshift(q); return q; };
//~X_UI.81
// a piece out of every circle the inventory reads with potentials per tab: the open team, every tab of the profile, the roster
function aiDropAll(uid) {
  const pr = invProf(), seen = new Set();
  const all = [...teamMembers(invTeam()), ...(alone(S.teams[S.cur]) ? [] : teamMembers(S.team)), ...(pr.teams || []).filter(t => !alone(t)).flatMap(t => teamMembers(t.team)), ...Object.values(invRoster())];
  for (const pl of all) {
    if (seen.has(pl) || !aiCircleOwn(pl)) continue; seen.add(pl);
    pl.pot.slots.forEach((pc, j) => { if (pc && pc.set && aiPcUid(pc, pl.id, j) === uid) aiCircleDrop(pl, {cj: j}); });
  }
}
function aiDeletePiece(uid) {
  const p = aiPieces().find(x => x.uid === uid); if (!p) return null;
  if (p.cj != null) aiEditChar(p.char, pl => aiCircleDrop(pl, p));
  // potentials per tab: the same piece also sits in the circles of the other tabs and of the roster (every tab keeps its own
  // potentials). Left there it came back as a piece nobody wears and could never be deleted (4.63.156)
  if (potTab()) aiDropAll(uid);
  // also a hidden stored copy, so the piece does not come back when the player's circle is gone
  const st = aiPotStore(); st.list = st.list.filter(x => x.uid !== uid);
  save(); return p;
}
// players get these pieces (like equipping them in the game): what they wore and do not keep goes back into the inventory, the new
// pieces leave the inventory or the circle of whoever wore them. Several players at once (a team plan) move every piece once, and
// every piece is looked up where it is now (by its uid), so a plan applied in parts still moves the right ones.
function aiMoveMany(list) {
  if (potTab()) return aiMoveTab(list);
  const st = aiPotStore(), ids = new Set(list.map(x => x.id)), uids = new Set(list.flatMap(x => x.pieces.map(p => p.uid)));
  const now = aiPieces(), byUid = new Map(now.map(p => [p.uid, p]));
  for (const p of now) if (ids.has(p.char) && !uids.has(p.uid)) {
    if (p.cj != null) aiPutStored(aiStored(p)); else { const x = st.list.find(q => q.uid === p.uid); if (x) x.char = null; }
  }
  for (const x of list) for (const p0 of x.pieces) {
    const p = byUid.get(p0.uid); if (!p) continue;
    if (p.cj == null) { if (!potTab()) st.list = st.list.filter(q => q.uid !== p.uid); }
    else if (!ids.has(p.char)) aiEditChar(p.char, pl => aiCircleDrop(pl, p));
  }
}
function aiMovePieces(id, pieces) { aiMoveMany([{id, pieces}]); }
function aiMoveTab(list) {
  const st = aiPotStore(), have = new Set(st.list.map(q => q.uid)), ids = new Set(list.map(x => x.id)), now = aiPieces(), byUid = new Map(now.map(p => [p.uid, p]));
  const keep = p => { if (have.has(p.uid)) return; have.add(p.uid); st.list.push({uid: p.uid, slot: p.slot, set: p.set, lv: p.lv, main: p.main, rolls: Object.assign({}, p.rolls), char: null, lock: !!p.lock}); };
  now.forEach(p => { if (p.char && ids.has(p.char)) keep(p); });
  for (const x of list) for (const p0 of x.pieces) { const p = byUid.get(p0.uid) || p0; keep(p); if (p.cj != null && p.char && !ids.has(p.char)) aiEditChar(p.char, pl => aiCircleDrop(pl, p)); }
}
// the open tab for the HFH-Bot (08.11.2026): every player of the tab with his pieces, each with "from" when another player wears it
// in the game. The bot itself skips every slot that is already right, so a saved loadout per specialty can be run every week. After copying, the inventory counts the tab as equipped.
function aiTabBot() {
  const all = aiPieces(), st = aiPotStore(), byUid = new Map(all.map(p => [p.uid, p])), players = [], moves = [];
  for (const m of teamMembers(invTeam())) {
    if (!aiCircleOwn(m)) continue;
    const mine = all.filter(p => p.char === m.id), want = new Set(mine.map(p => p.uid)), has = new Set(st.list.filter(q => q.char === m.id).map(q => q.uid));
    players.push({id: m.id, name: ch(m.id).name, pieces: mine.map(p => { const q = {slot: p.slot, set: p.set, lv: p.lv, main: p.main, rolls: Object.assign({}, p.rolls)}; if (p.real && p.real !== m.id) q.from = p.real; return q; })});
    moves.push([m.id, want]);
  }
  return {o: {potbot: 1, name: S.teams[S.cur].name, players}, done: () => {
    for (const [id, want] of moves) {
      st.list.forEach(q => { if (q.char === id && !want.has(q.uid)) q.char = null; });
      want.forEach(u => { let q = st.list.find(x => x.uid === u); if (!q) { const p = byUid.get(u); q = {uid: u, slot: p.slot, set: p.set, lv: p.lv, main: p.main, rolls: Object.assign({}, p.rolls), char: null, lock: !!p.lock}; st.list.push(q); } q.char = id; });
    }
    save();
  }};
}
// a character you own but did not set up yet: a new card (no memory, S3 locked) and the pieces he wears in your inventory
// (the scan knows them); the memory check below only matters for a default that brings one
function aiNewOwned(id) {
  const pl = newPlayer(id), mems = aiOwnMems();
  if (pl.memory) { const t = mems.get(pl.memory.id); if (t) pl.memory = {id: pl.memory.id, lv: t}; else pl.memory = null; }
  const on = aiPieces().filter(p => p.char === id);
  if (on.length) pl.pot = aiPotOf(on);
  return pl;
}
//~X_UI.82
// every skill a member really has: S1 to S4 from level 1, R2 and R4 from their Resonance (the libero only when he plays)
// 17.11.2026 (the user: "außerdem soll er sagen, warum jeder Spieler da ist, wie beim Best Team mit dem ?"): the "?" of an own tab
// (also the Team Coach's tabs). Computed in the browser with the match pool: one base run (who makes how much of the score), then
// for every member all his skills off (what the team loses without what he does) and each skill off on its own (his most
// important skills). 40 matches each, the same seeds for all; the result is kept for the same team and rules.
const MYWHY = {key: null, res: null, run: null};
function myWhyMembers(T) {
  const subs = (T.subs || []).filter(s => s.out && s.in), out = [], seen = new Set(), add = (id, r) => { if (id && !seen.has(+id) && ch(+id)) { seen.add(+id); out.push({id: +id, r}); } };
  for (let s = 1; s <= 6; s++) { const p = T.slots && T.slots[s]; if (!p) continue; const o = subs.find(x => +x.out === p.id); add(p.id, {k: 'st', s, out: o ? +o.afterRally || 1 : 0}); }
  if (T.libero) add(T.libero.id, {k: 'li', f: T.liberoFor});
  // 20.11.2026: a sub for a player who came in himself (Futakuchi in JP · Power) has the spot of the starter at the start of that chain
  const spotOf = id => { for (let i = 0; i < 6; i++) { const k = Object.keys(T.slots || {}).find(q => T.slots[q] && T.slots[q].id === +id); if (k) return +k; const up = subs.find(x => +x.in === +id); if (!up) return 0; id = up.out; } return 0; };
  for (const x of subs) add(x.in, {k: 'in', s: spotOf(x.out), r: +x.afterRally || 1});
  for (const p of T.bench || []) if (p) add(p.id, {k: 'b'});
  return out;
}
function myWhyOpen$x() {
  const de = HFH.LANG === 'de', T = S.team, team = simTeamOf(T), cc = JSON.parse(JSON.stringify(S.cc)), key = JSON.stringify([team, cc]);
  const el = document.createElement('div'); el.className = 'why-bg'; el.setAttribute('data-noi18n', '');
  const close = () => { if (MYWHY.run && MYWHY.run.el === el) MYWHY.run.stop = true; el.remove(); document.removeEventListener('keydown', k1); };
  const k1 = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el) close(); }); document.addEventListener('keydown', k1);
  const shell = inner => { el.innerHTML = `<div class="why-box" role="dialog" aria-modal="true" aria-labelledby="mwT"><button type="button" class="why-x" aria-label="${de ? 'Schließen' : 'Close'}">×</button><h3 id="mwT">${esc(S.teamName || '')}</h3>${inner}</div>`; el.querySelector('.why-x').addEventListener('click', close); };
  document.body.appendChild(el);
  if (MYWHY.key === key && MYWHY.res) { shell(myWhyHtml(MYWHY.res, T)); return; }
  const mem = myWhyMembers(T), M = 40, skills = skvList(team).filter(x => mem.some(m => m.id === x.id));
  const allOff = id => { const t = JSON.parse(JSON.stringify(team)); for (const c of [...Object.values(t.slots || {}), t.libero, ...(t.bench || [])]) if (c && c.id === id) c.off = ['S1', 'S2', 'S3', 'S4', 'R2', 'R4']; return t; };
  const tasks = [{team, from: 0, to: M, per: true}, ...mem.map(m => ({team: allOff(m.id), from: 0, to: M})), ...skills.map(x => ({team: skvTeam(team, x.id, x.k), from: 0, to: M}))];
  const run = {stop: false, el}; MYWHY.run = run;
  shell(`<p class="why-sub">${de ? 'Wird berechnet: jeder Spieler ohne seine Fähigkeiten und jede Fähigkeit einzeln, je 40 Matches.' : 'Computing: every player without his skills and every skill on its own, 40 matches each.'}</p><div class="sim-bar"><i id="mwBar" style="width:0%"></i></div><p class="why-sub" id="mwLab"></p>`);
  spRun(tasks, cc, (d, t) => { const b = el.querySelector('#mwBar'), l = el.querySelector('#mwLab'); if (b) b.style.width = (d / t * 100) + '%'; if (l) l.textContent = `${fmt(d)} / ${fmt(t)} ${de ? 'Matches' : 'matches'}`; }, () => run.stop).then(res => {
    if (MYWHY.run === run) MYWHY.run = null; if (!res || run.stop) return;
    const avg = r => r.scores.reduce((a, b) => a + b, 0) / r.scores.length, base = avg(res[0]), per = res[0].per || {};
    const tot = mem.reduce((a, m) => a + (per[m.id] || 0), 0) || 1;
    const rows = mem.map((m, i) => ({id: m.id, r: m.r, share: (per[m.id] || 0) / tot * 100, off: (avg(res[1 + i]) / base - 1) * 100, pm: HFHGenau.diff(res[1 + i].scores, res[0].scores).pm / base,
      sk: skills.map((x, j) => [x, (avg(res[1 + mem.length + j]) / base - 1) * 100]).filter(([x]) => x.id === m.id).sort((a, b) => a[1] - b[1])}));
    MYWHY.key = key; MYWHY.res = {base, rows, n: M, pm: relPm(res[0].scores), opp: S.cc.oppSpecialty}; shell(myWhyHtml(MYWHY.res, T));
  });
}
// 4.63.255 (01.12.2026, the user: "So ein Fenster auch für CC"): "Warum passen diese Spieler zusammen?" like the window of the same
// name in the Peak tab. Texts and layout in src/fit.js (HFH.fitHtml); here the button next to the "?" of the open tab and the
// measurement in the match pool: the team with all skills, every member without his skills, then every two of the members who
// bring at least 1 % alone without their skills (at most 10 of them), 40 matches each with the same seeds. The texts show at once,
// the numbers follow; the result is kept for the same team and rules.
const FIT = {key: null, res: null, run: null};
//~X_UI.83
function fitOpen$x(from) {
  const de = HFH.LANG === 'de', Tm = S.team, team = simTeamOf(Tm), cc = JSON.parse(JSON.stringify(S.cc)), key = JSON.stringify([team, cc]), N = 40;
  const el = document.createElement('div'); el.className = 'why-bg cf-bg'; el.setAttribute('data-noi18n', '');
  const run = {stop: false, el};
  const close = () => { if (FIT.run === run) { run.stop = true; FIT.run = null; } el.remove(); document.removeEventListener('keydown', k1); if (from && from.isConnected) from.focus(); };
  const k1 = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el) close(); }); document.addEventListener('keydown', k1);
  const face = id => { const c = ch(id); return c ? `<span class="why-pc r-${c.rarity.toLowerCase()} cf-face" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}" title="${esc(c.name)}"><span class="art why-pc-art">${HFH.ART.half(c)}</span></span>` : ''; };
  // the tab's measured key; another memory than the measured one, or a changed team, gets no verdict (an own change of the tab)
  const tb0 = S.prof === 'best' && S.teams[S.cur] || null, fk = tb0 && isFixedTab(tb0) && !SOONV && HFH.sameTeam(tb0.team, tb0.fixed) ? tb0.fixed : null;
  const sm = SOONV && tb0 && SOONV.fit[tb0.fixed] && HFH.sameTeam(tb0.team, tb0.fixed) ? SOONV.fit[tb0.fixed] : null;
  const memBx = id => memFitHtml(fk, [...Object.values(Tm.slots || {}), Tm.libero, ...(Tm.bench || [])].find(q => q && +q.id === +id));
  const show = M => { const sc = el.querySelector('.why-box') ? el.querySelector('.why-box').scrollTop : 0;
    el.innerHTML = `<div class="why-box cf-box" role="dialog" aria-modal="true" aria-labelledby="cfT"><button type="button" class="why-x" aria-label="${de ? 'Schließen' : 'Close'}">×</button>${HFH.fitHtml(Tm, M, {face, mem: memBx, memFoot: fk && HFH.MEM_CMP ? memFoot(de) : ''})}</div>`;
    el.querySelector('.why-x').addEventListener('click', close); el.querySelector('.why-box').scrollTop = sc; };
  document.body.appendChild(el);
  const L = HFH.FIT_T[de ? 'de' : 'en'];
  if (sm) { show(sm); el.querySelector('.why-x').focus(); return; }
  if (FIT.key === key && FIT.res) { show(FIT.res); el.querySelector('.why-x').focus(); return; }
  if (validate().length) { show({run: `<p class="cf-f">${esc(L.noRun)}</p>`}); el.querySelector('.why-x').focus(); return; }
  const bar = (d, t) => `<p class="cf-f" id="cfLab">${esc(t ? L.run(fmt(d), fmt(t)) : L.wait)}</p><div class="sim-bar"><i id="cfBar" style="width:${t ? d / t * 100 : 0}%"></i></div>`;
  show({run: bar(0, 0)}); el.querySelector('.why-x').focus();
  if (FIT.run) FIT.run.stop = true; FIT.run = run;
  const mem = HFH.fitMembers(Tm), off = ids => { const t = JSON.parse(JSON.stringify(team)); for (const c of [...Object.values(t.slots || {}), t.libero, ...(t.bench || [])]) if (c && ids.includes(c.id)) c.off = ['S1', 'S2', 'S3', 'S4', 'R2', 'R4']; return t; };
  const avg = r => r.scores.reduce((a, b) => a + b, 0) / r.scores.length;
  // the matches of both steps count in one bar: the pairs of step 2 are estimated with the 10 members it can have at most
  const nP = Math.min(10, mem.length), est = (1 + mem.length + nP * (nP - 1) / 2) * N;
  const tick = base => (d, t) => { const b = el.querySelector('#cfBar'), l = el.querySelector('#cfLab'), tot = Math.max(est, base + t); if (b) b.style.width = ((base + d) / tot * 100) + '%'; if (l) l.textContent = L.run(fmt(base + d), fmt(tot)); };
  const stopped = () => run.stop;
  spRun([{team, from: 0, to: N}, ...mem.map(id => ({team: off([id]), from: 0, to: N}))], cc, tick(0), stopped).then(r1 => {
    if (!r1 || run.stop) return null;
    const W = avg(r1[0]), solo = {}; mem.forEach((id, i) => { solo[id] = avg(r1[1 + i]); });
    const big = mem.filter(id => W && 1 - solo[id] / W >= 0.01).sort((a, b) => solo[a] - solo[b]).slice(0, 10), pr = [];
    for (let a = 0; a < big.length; a++) for (let b = a + 1; b < big.length; b++) pr.push([big[a], big[b]]);
    return spRun(pr.map(p => ({team: off(p), from: 0, to: N})), cc, tick((1 + mem.length) * N), stopped).then(r2 => r2 && !run.stop ? {n: N, W, solo, pair: pr.map((p, i) => [p[0], p[1], avg(r2[i])])} : null);
  }).then(res => {
    if (FIT.run === run) FIT.run = null;
    if (!res) { if (el.isConnected && !run.stop) show({run: `<p class="cf-f">${esc(L.stop)}</p>`}); return; }
    FIT.key = key; FIT.res = res; if (el.isConnected) show(res);
  });
}
// 05.12.2026 (the user: "die ? und why do these players fit together machen für alle teams"): the same window for the teams of
// "Bald in Global" (src/soon.js), which are not loaded on the page: the measurement was done ahead (tools/teamsearch/soonfit.js,
// src/soon_fit.js) with the simulator team T and the opponent specialty of the week; the texts come from src/fit.js as above.
HFH.openFit = function (T, M, cc, from) {
  const de = HFH.LANG === 'de', el = document.createElement('div'); el.className = 'why-bg cf-bg'; el.setAttribute('data-noi18n', '');
  const close = () => { el.remove(); document.removeEventListener('keydown', k1); if (from && from.isConnected) from.focus(); };
  const k1 = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el) close(); }); document.addEventListener('keydown', k1);
  const face = id => { const c = ch(id); return c ? `<span class="why-pc r-${c.rarity.toLowerCase()} cf-face" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}" title="${esc(c.name)}"><span class="art why-pc-art">${HFH.ART.half(c)}</span></span>` : ''; };
  el.innerHTML = `<div class="why-box cf-box" role="dialog" aria-modal="true" aria-labelledby="cfT"><button type="button" class="why-x" aria-label="${de ? 'Schließen' : 'Close'}">×</button>${HFH.fitHtml(T, M, {face, simTeam: T, cc})}</div>`;
  el.querySelector('.why-x').addEventListener('click', close); document.body.appendChild(el); el.querySelector('.why-x').focus();
};
function myWhyHtml(R, T) {
  const de = HFH.LANG === 'de', num = v => v.toLocaleString(HFH.LOC(), {maximumFractionDigits: 1}), mio = v => num(v / 1e6) + (de ? ' Mio.' : ' M');
  const sp = HFH.teamSpec(T, R.opp), fin = +T.finisher || 0;
  const roleTxt = r => r.k === 'st' ? (de ? `Pos ${r.s}, ${r.out ? `geht nach Rallye ${r.out} raus` : 'ganzes Match'}` : `Pos ${r.s}, ${r.out ? `out after rally ${r.out}` : 'whole match'}`)
    : r.k === 'li' && r.f === 'off' ? (de ? 'Libero (aus, zählt nur für die Aufstellung)' : 'Libero (off, only counts for the lineup)')
    : r.k === 'li' ? (de ? `Libero (für ${r.f || 'MB'})` : `Libero (for ${r.f || 'MB'})`) : r.k === 'in' ? (de ? `kommt nach Rallye ${r.r} auf Pos ${r.s}` : `comes in on pos ${r.s} after rally ${r.r}`) : (de ? 'nur Bank' : 'bench only');
  const card = id => { const c = ch(id); return `<span class="why-pc r-${c.rarity.toLowerCase()} me" style="--rc:${ROLE_COL[c.pos]};--sc:${SCHOOL_COL[c.school] || '#777'}" title="${esc(c.name)}"><span class="art why-pc-art">${HFH.ART.half(c)}</span><span class="why-pc-nm"${HFH.scRarCol ? ` style="background:${HFH.scRarCol(c.rarity)};color:${HFH.scRarTxt(c.rarity)}"` : ''}>${esc(HFH.shortName(c.name))}</span></span>`; };
  const notes = x => {
    const c = ch(x.id), o = [], tags = (c.specialty || []).map(t => t.toLowerCase()), m = teamMembers(T).find(p => p.id === x.id), mm = m && m.memory && D.memById[m.memory.id];
    if (x.share >= 30) o.push(de ? `Hauptangreifer: macht ${num(x.share)} % der Punkte.` : `Main attacker: scores ${num(x.share)} % of the points.`);
    else if (x.share >= 5) o.push(de ? `Macht ${num(x.share)} % der Punkte.` : `Scores ${num(x.share)} % of the points.`);
    if ((x.r.k === 'st' || x.r.k === 'li') && sp.k && tags.includes(sp.k)) o.push(de ? `Bringt beim Anpfiff den ${SPEC_DE[sp.k]}-Tag (Lineup Specialty ${SPEC_DE[sp.k]} ${sp.lv}).` : `Brings the ${SPEC_DE[sp.k]} tag at kick-off (lineup specialty ${SPEC_DE[sp.k]} ${sp.lv}).`);
    if (x.id === fin) o.push(de ? 'Macht den ersten Punkt.' : 'Scores the first point.');
    if (x.r.k === 'b' && x.off <= -0.3) o.push(de ? 'Wirkt von der Bank.' : 'Works from the bench.');
    if (x.r.k === 'st' && x.r.out && x.share < 5 && x.off > -0.3 && !(sp.k && tags.includes(sp.k))) o.push(de ? 'Steht nur kurz; kaum Einfluss.' : 'Plays only briefly; little effect.');
    if (x.off > -0.3 && x.share < 5 && x.r.k !== 'st') o.push(de ? 'Bringt kaum etwas (unter 0,3 %).' : 'Adds hardly anything (below 0.3 %).');
    if (mm) o.push(`Memory: ${mm.name} (${mm.rarity})`);
    return o;
  };
  const sk = x => x.sk.filter(s => s[1] <= -0.3).slice(0, 3).map(([s, v]) => `<li><b>${esc(s.k)}${s.name ? ' · ' + esc(s.name) : ''}</b>${s.ult ? ' <span class="why-ult">Ult</span>' : ''} <span class="why-cost">${de ? 'ohne' : 'without'} −${num(Math.abs(v))} %</span></li>`).join('');
  const rows = R.rows.map(x => `<tr><td class="who"><div class="why-whorow">${card(x.id)}<div class="why-whotx">${notes(x).map(t => `<small>${esc(t)}</small>`).join('')}${sk(x) ? `<ul class="mw-sk">${sk(x)}</ul>` : ''}</div></div></td><td>${esc(roleTxt(x.r))}</td><td class="num">${num(x.share)} %</td><td class="num"><span class="why-cost">${x.off <= 0 ? '−' : '+'}${num(Math.abs(x.off))} %</span><br>${pmHtml({pct: x.off / 100, pm: x.pm})}</td></tr>`).join('');
  return `<p class="why-sub">${de ? 'Ø Score' : 'Avg. score'} ${mio(R.base)} (${HFHGenau.html.avg({n: R.n, pct: R.pm})}) · ${HFH.specVs(sp.k, sp.lv, R.opp)}</p>
    <div class="why-tbl"><table><thead><tr><th>${de ? 'Spieler' : 'Player'}</th><th>${de ? 'Rolle' : 'Role'}</th><th class="num">${de ? 'Anteil' : 'Share'}</th><th class="num">${de ? 'ohne seine Fähigkeiten' : 'without his skills'}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="why-foot">${de ? 'Je 40 Matches mit denselben Würfen wie das ganze Team. „Anteil“ ist sein Teil der Punkte. „Ohne seine Fähigkeiten“: so viel Score fehlt, wenn alle seine Skills und Resonanzen aus sind (seine Werte bleiben). Darunter seine wichtigsten Fähigkeiten einzeln. Gelb heißt: zu knapp, das kann Zufall sein.' : '40 matches each with the same dice as the whole team. "Share" is his part of the points. "Without his skills": how much score is missing with all his skills and resonances off (his stats stay). Below, his most important skills on their own. Yellow means: too close, it may be luck.'}</p>`;
}
//~X_UI.84
// two changes that cannot go together: the same thing changed twice, or a player taken out whom the other one changes
const aiClash = (a, b) => a.keys.some(k => b.keys.includes(k)) || a.drops.some(d => b.needs.includes(d) || b.drops.includes(d)) || b.drops.some(d => a.needs.includes(d));
// the pieces a player wears in a team, as inventory uids (a circle piece without a uid of its own is c<id>.<slot>), and taking
// pieces away from everybody else in a team who wears them: a piece goes to one player only, whoever loses one plays without it
const aiWornUids = pl => pl && pl.pot && Array.isArray(pl.pot.slots) ? pl.pot.slots.map((pc, j) => pc && pc.set ? aiPcUid(pc, pl.id, j) : null).filter(Boolean) : [];
function aiPotDrop(U, id, uids) {
  const set = new Set(uids);
  teamMembers(U).forEach(q => {
    if (q.id === id || !q.pot || !Array.isArray(q.pot.slots)) return;
    const hit = (pc, j) => !!(pc && pc.set && set.has(aiPcUid(pc, q.id, j)));
    if (!q.pot.slots.some(hit)) return;
    const own = q.pot.own; potCommit(q, q.pot.slots.map((pc, j) => hit(pc, j) ? null : pc)); if (q.pot && own) q.pot.own = true;
  });
}
// a player of a team gets these pieces as his potentials; whoever else in that team wore one of them loses it
function aiPotSet(U, id, pieces) { const q = impMember(U, id); if (!q) return; q.pot = clone(aiPotOf(pieces)); delete q.fresh; aiPotDrop(U, id, pieces.map(p => p.uid)); }
const aiSetsTxt = pot => !pot || !pot.set4 ? '' : pot.set2 && pot.set2 !== pot.set4 ? `4× ${pot.set4} + 2× ${pot.set2}` : `6× ${pot.set4}`;
// potentials for several players at once (the team plan of aiPotTeam, or a part of it): [{id, pieces, …}]
function aiPotJoint(acc) {
  return {cat: 'pot', joint: true, acc, grp: acc.map(x => ({id: x.id, pieces: x.pieces})), pieces: acc.flatMap(x => x.pieces),
    txt: () => at('dPotTeam', acc.length, acc.map(x => impName(x.id)).join(', ')),
    keys: [...acc.map(x => 'pot:' + x.id), ...acc.flatMap(x => x.pieces.map(p => 'pc:' + p.uid))], needs: acc.map(x => x.id), drops: [],
    mut: U => acc.forEach(x => aiPotSet(U, x.id, x.pieces)), pre: () => aiMoveMany(acc)};
}
// a character you own for a player of the same position who plays (court, libero, sub plan); never a second copy of somebody in
// the team, but another version of the player he replaces is fine (06.11.2026). Who is not set up yet comes as a new card (skills on
// 1, S3 locked) with his own memory when you have it and nobody else in the team wears it; who has no potentials yet gets the best
// guide build from your pieces that nobody else in the team wears (the pieces of the player he replaces are free).
function aiCharCands(T) {
  const out = [], members = teamMembers(T), playing = impPlaying(T), all = aiPieces(), mems = aiOwnMems();
  const wornBy = (mid, but) => members.filter(p => p.id !== but && p.memory && p.memory.id === mid).length;
  const subOf = id => (T.subs || []).find(s => +s.in === id && s.out), bn = id => baseName(ch(id).name);
  for (const sid of aiOwnChars()) {
    const c = ch(sid); if (!c || !inVer(sid) || members.some(p => p.id === sid)) continue;
    const cfg = !!S.roster[sid];
    let base = null;
    for (const old of members) {
      if (!playing.includes(old.id)) continue;
      const oc = ch(old.id); if (!oc) continue;
      // another position only for a starter on the court, never the libero, and only when both share the school or a tag
      const cross = oc.pos !== c.pos;
      if (cross && (oc.pos === 'Li' || c.pos === 'Li' || impFind(T, old.id)[0] !== 'slot' || !(oc.school === c.school || oc.specialty.some(s => c.specialty.includes(s))))) continue;
      if (members.some(p => p.id !== old.id && ch(p.id) && bn(p.id) === baseName(c.name))) continue;
      if (!base) base = cfg ? clone(S.roster[sid]) : aiNewOwned(sid);
      const np0 = clone(base);
      let pieces = null, mem = null;
      // What the others in this lineup wear is taken. In a tested lineup (step L) somebody new may already have the best free pieces, or those of
      // the one who comes next: up to 23.12.2026 the next one got the same ones, and one of the two played without (potUnique).
      const used = new Set(members.filter(p => p.id !== old.id).flatMap(p => (p.pot && p.pot.slots || []).map(x => x && x.uid).filter(Boolean)));
      const has = np0.pot && Array.isArray(np0.pot.slots) ? np0.pot.slots.filter(Boolean) : [];
      if (!np0.pot || !(np0.pot.set4 || np0.pot.set2 || has.length) || has.some(x => x.uid && used.has(x.uid))) {
        const others = new Set(members.map(p => p.id).filter(id => id !== old.id));
        const b = aiBuilds(sid, all.filter(p => !used.has(p.uid) && (!p.char || p.char === sid || !others.has(p.char))))[0];
        if (b && b.pieces.length === 6 && b.pieces.every(Boolean)) pieces = b.pieces;
      }
      if (!cfg && !np0.memory) { const mid = [ownMemId(sid), ownMemOf(sid)].find(m => m && mems.has(m) && wornBy(m, old.id) < memCopies(m)); if (mid) mem = {id: mid, lv: mems.get(mid)}; }
      // across positions he also tries the two best memories of his position you own (rarity first)
      const memVars = [mem];
      if (cross) {
        const have = (mem || np0.memory || {}).id, RK = {SP: 5, UR: 4, SSR: 3, SR: 2, R: 1};
        [...mems].map(([id, lv]) => ({m: D.memById[id], lv})).filter(x => x.m && x.m.pos === c.pos && x.m.id !== have && memGlobal(x.m) && wornBy(x.m.id, old.id) < memCopies(x.m.id))
          .sort((a, b) => (RK[b.m.rarity] || 0) - (RK[a.m.rarity] || 0) || b.lv - a.lv || b.m.id - a.m.id).slice(0, 2).forEach(x => memVars.push({id: x.m.id, lv: x.lv}));
      }
      for (const mem of memVars) {
      const mk = () => { const np = clone(np0); if (pieces) np.pot = clone(aiPotOf(pieces)); if (mem) np.memory = clone(mem); if (pieces || mem) delete np.fresh; return np; };
      const w = impFind(T, old.id), sub = subOf(old.id), sets = pieces ? aiSetsTxt(aiPotOf(pieces)) : '';
      out.push({cat: 'chars', sid, old: old.id, pid: sid, pieces: pieces || undefined, grp: pieces ? [{id: sid, pieces}] : undefined,
        keys: ['char:' + sid, ...(pieces || []).map(p => 'pc:' + p.uid), ...(mem ? ['memid:' + mem.id] : [])], needs: [], drops: [old.id],
        pre: pieces ? () => aiMoveMany([{id: sid, pieces}]) : undefined, mut: U => impReplace(U, old.id, mk()),
        txt: () => (w[0] === 'libero' ? it('dLibero', impName(sid), impName(old.id)) : w[0] === 'slot' ? it('dSlot', impName(sid), impName(old.id), w[1])
          : sub ? it('dSubIn', impName(sid), impName(old.id), sub.afterRally || 1) : it('dBench', impName(sid), impName(old.id)))
          + (pieces ? at('dWithPot', sets) : '') + (mem && D.memById[mem.id] ? at(mem.id === ownMemId(sid) ? 'dWithMem' : 'dWithMemX', memNm(D.memById[mem.id]), mem.lv) : '') + (cfg ? '' : at('dDefault'))});
      }
    }
  }
  return out;
}
function aiCands(T, share) {
  const out = [], cats = AI.cats, add = (o) => out.push(Object.assign({keys: [], needs: [], drops: []}, o));
  const playing = impPlaying(T), byShare = playing.slice().sort((a, b) => share(b) - share(a));
  if (cats.plan) {
    const ks = ['1', '2', '3', '4', '5', '6'];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const a = ks[i], b = ks[j]; if (!T.slots[a] && !T.slots[b]) continue;
      add({cat: 'plan', txt: () => it('dSwap', a, b, T.slots[a] ? impName(T.slots[a].id) : '–', T.slots[b] ? impName(T.slots[b].id) : '–'), keys: ['slot:' + a, 'slot:' + b],
        mut: U => { const x = U.slots[a]; U.slots[a] = U.slots[b]; U.slots[b] = x; }});
    }
    (T.subs || []).forEach((s, i) => {
      if (!s.out || !s.in) return; const r = +s.afterRally || 1;
      const before = (T.subs || []).filter(x => x !== s && x.in && +x.in === +s.out).map(x => +x.afterRally || 1);
      const after = (T.subs || []).filter(x => x !== s && x.out && +x.out === +s.in).map(x => +x.afterRally || 1);
      for (const r2 of [r - 1, r + 1]) {
        if (r2 < 1 || r2 > 6 || before.some(b => b >= r2) || after.some(a => a <= r2)) continue;
        add({cat: 'plan', txt: () => it('dSub', impName(+s.in), impName(+s.out), r2, r), keys: ['sub:' + i], mut: U => { if (U.subs[i]) U.subs[i].afterRally = r2; }});
      }
    });
    for (const id of playing) if (ch(id).pos === 'MB' && +T.blockLead !== id && canLeadBlock(T, id)) add({cat: 'plan', txt: () => it('dLead', impName(id)), keys: ['blead'], needs: [id], mut: U => { U.blockLead = id; }});
    if (T.blockLead) add({cat: 'plan', txt: () => it('dLeadAuto'), keys: ['blead'], mut: U => { U.blockLead = null; }});
    add({cat: 'plan', txt: () => it(T.concedeFirst ? 'dConcedeOff' : 'dConcedeOn'), keys: ['concede'], mut: U => { U.concedeFirst = !U.concedeFirst; }});
    // the substitution settings (08.11.2026): Aufschlag-Voreinstellung off or any pair of the same position, Auto-Wechsel on/off
    const svCur = serveSubOk(T) ? T.serveSub : null, nmS = id => impName(+id);
    if (svCur) add({cat: 'plan', txt: () => it('dServeOff', nmS(svCur.in), nmS(svCur.out)), keys: ['serve'], mut: U => { U.serveSub = null; }});
    for (const a of svCourt(T)) for (const b of svBench(T)) {
      if (!ch(a.id) || !ch(b.id) || ch(a.id).pos !== ch(b.id).pos || (svCur && +svCur.out === a.id && +svCur.in === b.id)) continue;
      add({cat: 'plan', txt: () => it('dServe', nmS(b.id), nmS(a.id)), keys: ['serve'], needs: [b.id], mut: U => { U.serveSub = {out: a.id, in: b.id}; }});
    }
    add({cat: 'plan', txt: () => it(T.autoSwitch ? 'dAutoOff' : 'dAutoOn'), keys: ['autosw'], mut: U => { U.autoSwitch = !U.autoSwitch; }});
    if (T.libero) {
      const cur = T.liberoFor || 'MB', lab = v => (LI_FOR.find(x => x[0] === v) || [v, v])[1];
      for (const [v] of LI_FOR) if (v !== cur) add({cat: 'plan', txt: () => v === 'off' ? at('dLforOff', lab(cur)) : cur === 'off' ? at('dLfor', v, at('off')) : at('dLfor', v, cur), keys: ['lfor'], mut: U => { U.liberoFor = v; }});
    }
  }
  if (cats.chars) aiCharCands(T).forEach(add);
  if (cats.mem) {
    // every player of the match tries every memory you own for his position that nobody else in the team wears: the scorers and
    // also the players who pass their stats on (up to 06.11.2026 only the biggest scorers)
    const owned = aiOwnMems(), wear = aiMemWearers();
    for (const id of byShare) {
      const pl = impMember(T, id), c = ch(id); if (!pl || !c) continue;
      const cur = pl.memory && pl.memory.id ? D.memById[pl.memory.id] : null;
      if (cur && owned.has(cur.id) && owned.get(cur.id) > (+pl.memory.lv || 1)) {
        const t = owned.get(cur.id);
        add({cat: 'mem', txt: () => at('dMemUp', impName(id), memNm(cur), t), keys: ['mem:' + id], needs: [id], mut: U => { const q = impMember(U, id); if (q && q.memory) { q.memory = {id: q.memory.id, lv: t}; delete q.fresh; } }});
      }
      for (const [mid, t] of owned) {
        const m = D.memById[mid]; if (!m || m.pos !== c.pos || (cur && cur.id === mid) || !memGlobal(m)) continue;
        if (teamMembers(T).filter(q => q.id !== id && q.memory && q.memory.id === mid).length >= memCopies(mid)) continue;
        add({cat: 'mem', txt: () => cur ? at('dMemT', impName(id), memNm(m), t, memNm(cur)) : at('dMemT0', impName(id), memNm(m), t), keys: ['mem:' + id, 'memid:' + mid], needs: [id],
          mut: U => { const q = impMember(U, id); if (q) { q.memory = {id: mid, lv: t}; delete q.fresh; } }});
      }
    }
  }
  if (cats.upg) {
    // upgrades for later (06.11.2026): what the game's materials would do for the players of the match. Every skill to its
    // maximum (one by one and all of them), the worn memory to tier 5, level 80, the pieces he wears to +12 (only the main stat:
    // the rolls of a level-up are luck), and for the three biggest scorers the SP and UR memories of their position you do not have.
    const ownM = aiOwnMems();
    for (const id of byShare) {
      const pl = impMember(T, id), c = ch(id); if (!pl || !c) continue;
      const mx = HFH.skillMaxOf(c), sk = pl.skill || {}, ks = ['S1', 'S2', 'S3', 'S4'].filter(k => c.skills[k] && (+sk[k] || 0) < mx[k]);
      const skUp = list => U => { const q = impMember(U, id); if (!q) return; const s2 = Object.assign({}, q.skill); list.forEach(k => { s2[k] = mx[k]; }); q.skill = s2; q.R = HFH.resFromSkills(c, s2); delete q.fresh; };
      for (const k of ks) add({cat: 'upg', txt: () => k === 'S3' && !(+sk.S3) ? at('dSkillU', impName(id), mx.S3) : at('dSkill', impName(id), k, mx[k], +sk[k] || 0), keys: ['upg:sk:' + id + ':' + k], needs: [id], mut: skUp([k])});
      if (ks.length > 1) add({cat: 'upg', txt: () => at('dSkillAll', impName(id), ks.join(', ')), keys: ['upg:sk:' + id], needs: [id], mut: skUp(ks)});
      const mem = pl.memory && pl.memory.id ? D.memById[pl.memory.id] : null;
      if (mem && (+pl.memory.lv || 5) < 5) add({cat: 'upg', txt: () => at('dMemLv', impName(id), memNm(mem), +pl.memory.lv || 1), keys: ['upg:ml:' + id], needs: [id], mut: U => { const q = impMember(U, id); if (q && q.memory) { q.memory = {id: q.memory.id, lv: 5}; delete q.fresh; } }});
      if ((+pl.lv || 80) < 80) add({cat: 'upg', txt: () => at('dLv', impName(id), +pl.lv), keys: ['upg:lv:' + id], needs: [id], mut: U => { const q = impMember(U, id); if (q) { q.lv = 80; delete q.fresh; } }});
      const low = pl.pot && Array.isArray(pl.pot.slots) ? pl.pot.slots.filter(pc => pc && pc.set && (+pc.lv || 0) < 12).length : 0;
      // the test counts the rolls a level-up gives on average (HFH.potExpect); "Im Spiel gemacht" only raises the level, the
      // real rolls come from the game (pictures or by hand)
      const pcUp = exp => U => { const q = impMember(U, id); if (q && q.pot && Array.isArray(q.pot.slots)) { const own = q.pot.own; potCommit(q, q.pot.slots.map(pc => pc && pc.set ? (exp && HFH.potExpect ? HFH.potExpect(pc, 12).piece : Object.assign({}, pc, {lv: 12})) : null)); if (q.pot && own) q.pot.own = true; delete q.fresh; } };
      if (low) add({cat: 'upg', txt: () => at('dPcLv', impName(id), low), keys: ['upg:pc:' + id], needs: [id], mut: pcUp(true), mutApply: pcUp(false)});
    }
    for (const id of byShare.slice(0, 3)) {
      const pl = impMember(T, id), c = ch(id); if (!pl || !c) continue;
      for (const m of D.memories) {
        if (m.pos !== c.pos || (m.rarity !== 'SP' && m.rarity !== 'UR') || !memGlobal(m) || ownM.has(m.id) || (pl.memory && pl.memory.id === m.id)) continue;
        add({cat: 'upg', txt: () => at('dMemNew', impName(id), memNm(m)), keys: ['upg:mem:' + id + ':' + m.id], needs: [id], mut: U => { const q = impMember(U, id); if (q) { q.memory = {id: m.id, lv: 5}; delete q.fresh; } }});
      }
    }
  }
  if (cats.coach) {
    const cur = T.coach && T.coach.id ? T.coach : null, curCo = coachOf(cur || {});
    const starters = Object.values(T.slots).filter(Boolean).map(p => p.id), topSt = starters.slice().sort((a, b) => share(b) - share(a)).slice(0, 3);
    const seen = new Set(cur ? [JSON.stringify(coachData(cur))] : []);
    for (const inst of S.coaches.slice().sort(coachSort)) {
      const co = coachOf(inst), sig = JSON.stringify(coachData(inst)); if (!co || (cur && cur.uid === inst.uid) || seen.has(sig)) continue;
      seen.add(sig);
      const r = CO_RAR[+inst.lv || 3], L = HFH.coachLevel(inst), use = target => U => { U.coach = Object.assign(coachData(inst), {uid: inst.uid, target}); };
      // another copy of the same coach says which copy, with rarity, level and rating of both (report 06.11.2026: "Yamiji instead of Yamiji")
      const cr = cur ? CO_RAR[+cur.lv || 3] : '', cL = cur ? HFH.coachLevel(cur) : 0, rt = x => fmt(Math.round(HFH.coachRating(x) || 0));
      // the team's coach may not be one of yours at all: the fixed "Bestes JP-Team" brings its own Yamiji (report 06.11.2026)
      const curMine = !!(cur && cur.uid && S.coaches.some(x => x.uid === cur.uid));
      add({cat: 'coach', keys: ['coach'], mut: use('random'), txt: () => !curCo ? at('dCoach0', co.name, r, L)
        : !curMine ? (curCo.id === co.id ? at('dCoachTeamSame', co.name, r, L) : at('dCoachTeam', co.name, r, L, curCo.name))
        : curCo.id === co.id ? at('dCoachSame', co.name, r, L, rt(inst), cr, cL, rt(cur)) : at('dCoach', co.name, r, L, curCo.name, cr, cL)});
      if (co.id === 1) for (const id of topSt.slice(0, 2)) add({cat: 'coach', keys: ['coach'], needs: [id], mut: use(id), txt: () => at('dCoachU', co.name, r, L, impName(id))});
    }
    if (curCo && curCo.id === 1) {
      for (const id of topSt) if (+cur.target !== id) add({cat: 'coach', keys: ['coach'], needs: [id], mut: U => { U.coach.target = id; }, txt: () => at('dUkai', impName(id))});
      if (cur.target != null && cur.target !== 'random') add({cat: 'coach', keys: ['coach'], mut: U => { U.coach.target = 'random'; }, txt: () => at('dUkaiR')});
    }
  }
  return out;
}

// Potentials in your own team (06.11.2026, the owner's wish; UI_TODO "Potentials im Team Coach im eigenen Team testen"): one player of
// the match after the other in the Rating-Rechner's order (HFH.rcPriority): first who is on the court at the end of the match, by his
// share of the score, then the others; players without points (those whose stats help the others) by the guide's value of their build. Each tries the two best guide builds from the pieces nobody before him took, in the team as it is by then and with the same
// matches; a build stays when it brings at least 0.3 %, otherwise he keeps what he wears. A piece goes to one player only: what a
// player before him took is gone for him. Returns the plan ({acc, none, scores, avg}) or null when stopped.
async function aiPotTeam(T0, cc, share, stays, baseS, n, R, stopped) {
  const all = aiPieces(), playing = impPlaying(T0).filter(id => impMember(T0, id));
  const team = new Set(teamMembers(T0).map(p => p.id)), play = new Set(playing);
  // the pieces that may move: free ones, the ones of the players of the match, the ones of characters outside the team
  const pool0 = all.filter(p => !p.char || play.has(p.char) || !team.has(p.char));
  const gv = new Map(playing.map(id => { const b = aiBuilds(id, pool0)[0]; return [id, b ? b.v : -1e9]; }));
  const order = playing.slice().sort((a, b) => (stays(b) - stays(a)) || (share(b) - share(a)) || (gv.get(b) - gv.get(a)));
  const b0 = aiMean(baseS.slice(0, n));
  let U = clone(T0), uS = baseS.slice(0, n), uAvg = b0;
  const taken = new Set(), acc = [], none = [];
  for (const id of order) {
    if (R.stop) return null;
    R.who = impName(id); aiProgress();
    const cur = impMember(U, id), curU = new Set(aiWornUids(cur)), hasPot = !!(cur && cur.pot && (cur.pot.set4 || cur.pot.set2));
    const builds = aiBuilds(id, pool0.filter(p => !taken.has(p.uid))).filter(b => b.pieces.length === 6 && b.pieces.every(Boolean) && !b.pieces.every(p => curU.has(p.uid)));
    if (builds.length) {
      const vars = builds.map(b => { const V = clone(U); aiPotSet(V, id, b.pieces); aiFix(V, T0); return {b, V}; });
      const off = R.done, r = await spRun(vars.map(x => ({team: simTeamOf(x.V), from: 0, to: n})), cc, d => { R.done = off + d; aiProgress(); }, stopped);
      if (!r) return null;
      let k = -1, kAvg = uAvg;
      r.forEach((x, i) => { const a = aiMean(x.scores); if (a > kAvg) { kAvg = a; k = i; } });
      if (k >= 0 && kAvg >= uAvg + 0.003 * b0) {
        const b = vars[k].b;
        acc.push({id, pieces: b.pieces, s4: b.s4, s2: b.s2, kind: hasPot ? 'swap' : 'equip', changed: b.pieces.filter(p => !curU.has(p.uid)), gain: kAvg - uAvg, pct: (kAvg - uAvg) / b0});
        U = vars[k].V; uS = r[k].scores; uAvg = kAvg; b.pieces.forEach(p => taken.add(p.uid));
        continue;
      }
    } else if (!hasPot && !curU.size) none.push({id, kind: 'none'});
    // he keeps what he wears; nobody after him takes it
    curU.forEach(u => taken.add(u));
  }
  return {acc, none, scores: uS, avg: uAvg};
}
//~X_UI.85
function aiStart$x() {
  if (AI.run || S.running) return;
  if (validate().length) { toast(at('need6')); return; }
  skvStop();
  const T0 = clone(S.team), cc = JSON.parse(JSON.stringify(S.cc)), base = simTeamOf(T0), cats = Object.assign({}, AI.cats);
  aiAwake(); const R = AI.run = {stop: false, done: 0, total: 40, phase: 0, n: 0, who: '', key: curKey(), nw: 0, t0: Date.now()};
  AI.res = null; AI.open = new Set(); aiEvalDraw('#aiStop');
  const stopped = () => R.stop;
  const tick = off => d => { R.done = off + d; aiProgress(); };
  const quit = () => { AI.run = null; aiEvalDraw('#aiGo'); };
  const teamOf = muts => { try { const U = clone(T0); muts.forEach(m => m(U)); aiFix(U, T0); return {U, t: simTeamOf(U)}; } catch (e) { return null; } };
  const n2 = 100, nP = n2;
  (async () => {
    R.nw = await spStart(); if (R.nw) R.nw = spUse(); aiProgress();
    const r0 = await spRun([{team: base, from: 0, to: 40, per: true}], cc, tick(0), stopped); if (!r0) return quit();
    // every player's share of the score, and whether he is on the court at the end of the match (like the Rating-Rechner's order)
    const per = {}, ends = {}; for (const [k, v] of Object.entries(r0[0].per || {})) { if (k[0] === 'e') ends[k.slice(1)] = v; else per[k] = v; }
    const tot = Object.values(per).reduce((a, b) => a + b, 0) || 1, share = id => (per[id] || 0) / tot, stays = id => (ends[id] || 0) / 40 >= 0.5;
    let baseS = r0[0].scores.slice();
    // P
    let pplan = null;
    const nPl = impPlaying(T0).length;
    if (cats.pot && aiPieces().length) {
      R.phase = 'P'; R.total = R.done + (nP - baseS.length) + nPl * 2 * nP + 2400 + 15 * n2; aiProgress();
      const rb = await spRun([{team: base, from: baseS.length, to: nP}], cc, tick(R.done), stopped); if (!rb) return quit();
      baseS = baseS.concat(rb[0].scores);
      pplan = await aiPotTeam(T0, cc, share, stays, baseS, nP, R, stopped); if (!pplan) return quit();
      pplan.cand = pplan.acc.length ? aiPotJoint(pplan.acc) : null;
    }
    // 1
    const cands = aiCands(T0, share);
    let jp = -1; if (pplan && pplan.cand) { jp = cands.length; cands.push(pplan.cand); }
    const teams = cands.map((c, i) => { if (i === jp) return null; const x = teamOf([c.mut]); return x ? x.t : null; });
    const C = cands.length, K = Math.min(14, C);
    const done0 = () => ({key: R.key, keyNow: R.key, T0, cc, base: aiMean(baseS), n: baseS.length, nw: R.nw, secs: (Date.now() - R.t0) / 1000, applied: new Set(), pplan, cats: [...new Set(cands.map(c => c.cat))]});
    if (!C) { AI.res = Object.assign(done0(), {list: [], tested: 0, nothing: true, cats: []}); AI.run = null; aiEvalDraw('#aiGo'); return; }
    const deep = aiDeep(), f = Math.max(1, Math.min(4, R.nw)), n1 = deep >= 2 ? 30 : Math.max(10, Math.min(30, Math.round(2400 * f / C)));
    R.phase = 1; R.n = C;
    const off1 = R.done, ids1 = teams.map((t, i) => t ? i : -1).filter(i => i >= 0);
    const t1 = ids1.map(i => ({team: teams[i], from: 0, to: n1}));
    if (n1 > baseS.length) t1.push({team: base, from: baseS.length, to: n1});
    const nL = deep ? 3 : 1, estL = cats.chars ? 3 * nL * (60 * 16 + 3 * n2) : 0;
    R.total = off1 + t1.reduce((a, t) => a + t.to - t.from, 0) + (K + 9) * (n2 - n1) + estL + 7 * n2 + n2;
    const r1 = await spRun(t1, cc, tick(off1), stopped); if (!r1) return quit();
    if (n1 > baseS.length) baseS = baseS.concat(r1[r1.length - 1].scores);
    const sc = new Array(C).fill(null); ids1.forEach((ci, k) => { sc[ci] = r1[k].scores; });
    if (jp >= 0) sc[jp] = pplan.scores.slice(0, n1);
    const b1 = aiMean(baseS.slice(0, n1));
    const d1 = sc.map((s, i) => ({i, d: s ? aiMean(s) - b1 : -Infinity})).sort((a, b) => b.d - a.d);
    // 2: the changes you can make now, and apart from them the best upgrades
    const sigB = baseS.slice(0, n1).join(), seen = new Set();
    const now = d1.filter(x => cands[x.i].cat !== 'upg' && isFinite(x.d)).filter(x => { const k = sc[x.i].join(); if (k === sigB) return true; if (seen.has(k)) return false; seen.add(k); return true; });
    const pick = now.slice(0, Math.max(1, K - 4)).map(x => x.i);
    for (const cat of ['plan', 'chars', 'mem', 'pot', 'coach']) { const b = now.find(x => cands[x.i].cat === cat); if (b && !pick.includes(b.i) && pick.length < K) pick.push(b.i); }
    for (const x of now) { if (pick.length >= K) break; if (!pick.includes(x.i)) pick.push(x.i); }
    if (jp >= 0 && !pick.includes(jp)) pick.push(jp);
    // the best upgrades, and the best memory you do not have yet for each scorer it was tried for
    const ups = d1.filter(x => cands[x.i].cat === 'upg' && isFinite(x.d) && x.d > 0), upPick = ups.slice(0, 8).map(x => x.i);
    for (const x of ups) { const k = cands[x.i].keys[0] || ''; if (k.startsWith('upg:mem:') && !upPick.some(i => (cands[i].keys[0] || '').startsWith(k.split(':').slice(0, 3).join(':') + ':'))) upPick.push(x.i); }
    pick.push(...upPick);
    R.phase = 2; R.n = pick.length;
    const run2 = pick.filter(i => i !== jp), off2 = R.done, t2 = run2.map(i => ({team: teams[i], from: n1, to: n2}));
    if (baseS.length < n2) t2.push({team: base, from: baseS.length, to: n2});
    R.total = off2 + t2.reduce((a, t) => a + t.to - t.from, 0) + estL + 7 * n2 + n2;
    const r2 = await spRun(t2, cc, tick(off2), stopped); if (!r2) return quit();
    if (baseS.length < n2) baseS = baseS.concat(r2[r2.length - 1].scores);
    const full = new Map(); run2.forEach((ci, k) => full.set(ci, sc[ci].concat(r2[k].scores)));
    if (jp >= 0) full.set(jp, pplan.scores.slice(0, n2));
    const bS = baseS.slice(0, n2), bAvg = aiMean(bS);
    const item = (c, s) => { const a = aiMean(s); return {c, s, avg: a, gain: a - bAvg, pct: bAvg ? (a - bAvg) / bAvg : 0}; };
    const list = pick.map(ci => item(cands[ci], full.get(ci))).sort((a, b) => b.gain - a.gain);
    // D: pairs of changes (always the best 20 singles, also those near zero; Tiefe Suche: the best 120 or all): two changes that only help together. Every pair that does not clash, 30 matches each in
    // batches; the 20 best that beat both of their single changes by 0.2 % go up to 100 matches and into the list.
    if (deep) {
      const pool = now.filter(x => x.i !== jp).slice(0, AI_PAIRS_N[deep]).map(x => x.i);
      const pairs = []; for (let a = 0; a < pool.length; a++) for (let b = a + 1; b < pool.length; b++) if (!aiClash(cands[pool[a]], cands[pool[b]])) pairs.push([pool[a], pool[b]]);
      R.phase = 'D'; R.n = pairs.length; const offD = R.done; R.total = offD + pairs.length * 30 + 20 * (n2 - 30) + estL + (deep >= 3 ? 30 : 7) * n2 + n2; aiProgress();
      const b30 = aiMean(baseS.slice(0, 30)), sm = i => aiMean(sc[i].slice(0, 30)), res = [];
      for (let k = 0; k < pairs.length; k += 400) {
        if (R.stop) return quit();
        const chunk = pairs.slice(k, k + 400), tms = chunk.map(([a, b]) => { const x = teamOf([cands[a].mut, cands[b].mut]); return x ? x.t : null; });
        const okK = tms.map((t, j) => t ? j : -1).filter(j => j >= 0); if (!okK.length) continue;
        const rr = await spRun(okK.map(j => ({team: tms[j], from: 0, to: 30})), cc, tick(R.done), stopped); if (!rr) return quit();
        okK.forEach((j, q) => { const [a, b] = chunk[j], m = aiMean(rr[q].scores); if (m > Math.max(b30, sm(a), sm(b)) + 0.002 * b30) res.push({a, b, m, s: rr[q].scores}); });
      }
      const topP = res.sort((x, y) => y.m - x.m).slice(0, 20);
      if (topP.length) {
        const rv = await spRun(topP.map(x => ({team: teamOf([cands[x.a].mut, cands[x.b].mut]).t, from: 30, to: n2})), cc, tick(R.done), stopped); if (!rv) return quit();
        topP.forEach((x, q) => {
          const A = cands[x.a], B = cands[x.b], s = x.s.concat(rv[q].scores), pcs = [...(A.pieces || []), ...(B.pieces || [])], grp = [...(A.grp || (A.pieces ? [{id: A.pid, pieces: A.pieces}] : [])), ...(B.grp || (B.pieces ? [{id: B.pid, pieces: B.pieces}] : []))];
          const pc = {cat: A.cat === 'chars' || B.cat === 'chars' ? 'chars' : A.cat, pair: [A, B], keys: [...new Set([...A.keys, ...B.keys])], needs: [...new Set([...(A.needs || []), ...(B.needs || [])])], drops: [...new Set([...(A.drops || []), ...(B.drops || [])])],
            pieces: pcs.length ? pcs : undefined, grp: grp.length ? grp : undefined, txt: () => `${A.txt()} + ${B.txt()}`, mut: U => { A.mut(U); B.mut(U); }, pre: () => { if (A.pre) A.pre(); if (B.pre) B.pre(); }};
          const it2 = item(pc, s), sA = full.get(x.a), sB = full.get(x.b), best1 = Math.max(sA ? aiMean(sA) : -Infinity, sB ? aiMean(sB) : -Infinity);
          if (it2.pct >= 0.003 && it2.avg > best1 + 0.002 * bAvg) list.push(it2);
        });
        list.sort((a, b) => b.gain - a.gain);
      }
    }
    // L: a better lineup from your inventory (06.11.2026, the owner's wish), swap after swap: every swap is tried on top (16 matches, the same
    // seeds), the best three go up to 100 matches, a new best only by at least 0.3 %. From "Mittel" on three lineups at once (06.11.2026, the
    // owner: "wäre es eine verbesserung wenn man unnötige charactere … am ende nicht mit berechnet? aber dafür dann paar mehr teams parallel?";
    // lost with the sources of 11.11.2026, here again since 23.12.2026): the search only ever followed the one best team and missed swaps that
    // pay off together with a second one (Konoha for Atsumu). So that this takes little longer than one lineup did, a swap that was more than
    // 2 % behind its lineup before is not tried again, unless it brings the tag that counters the opponent or completes a bond (all partners
    // there); a swap that was not possible before is always tried. "Extra hoch" and "Maximal" leave nothing out. A pair from step D counts as
    // its two swaps.
    const swaps = c => c.pair || [c], stepKey = l => l.map(x => x.old + '>' + x.sid).sort().join(), nSt = deep >= 3 ? 6 : 4, nTop = deep >= 3 ? 6 : 3;
    let beam = cats.chars ? list.filter(x => x.c.cat === 'chars' && x.pct >= 0.003 && swaps(x.c).every(y => y.sid && y.old)).slice(0, nL).map(x => ({steps: swaps(x.c), s: x.s, a: x.avg})) : [];
    if (beam.length) {
      const starts = beam, near = new Set(), tried = new Set(), swap = c => c.old + '>' + c.sid, mark = (c, ok) => { tried.add(swap(c)); if (ok) near.add(swap(c)); };
      for (const x of d1) if (cands[x.i].cat === 'chars' && isFinite(x.d)) mark(cands[x.i], x.d >= -0.02 * b1);
      const ctr = Object.keys(HFH.COUNTERS).find(k => HFH.COUNTERS[k] === cc.oppSpecialty), tag = id => (ch(id).specialty || []).some(t => String(t).toLowerCase() === ctr);
      const bonded = (c, ids) => (ch(c.sid).bonds || []).some(k => D.bondById[k] && bondPossible(D.bondById[k], i => i === c.sid || (i !== c.old && ids.has(i))));
      const worth = (c, ids) => deep >= 3 || near.has(swap(c)) || !tried.has(swap(c)) || (tag(c.sid) && !tag(c.old)) || bonded(c, ids);
      for (let round = 2; round <= nSt; round++) {
        if (R.stop) return quit();
        R.phase = 'L'; R.n = round; aiProgress();
        const tests = [];
        for (const L of beam) {
          const TL = L.steps.length < nSt && teamOf(L.steps.map(x => x.mut)); if (!TL) continue;
          // nobody who left comes back, and nobody who came goes again (that is the same as one swap fewer)
          const gone = new Set(L.steps.map(x => x.old)), came = new Set(L.steps.map(x => x.sid)), ids = new Set(teamMembers(TL.U).map(p => p.id));
          for (const c of aiCharCands(TL.U)) {
            if (gone.has(c.sid) || came.has(c.old) || !worth(c, ids)) continue;
            try { const V = clone(TL.U); c.mut(V); aiFix(V, T0); tests.push({L, c, t: simTeamOf(V)}); } catch (e) { /* not possible */ }
          }
        }
        if (!tests.length) break;
        const nq = 16; R.total = Math.max(R.total, R.done + tests.length * nq + 2 * nTop * (n2 - nq) + 8 * n2); aiProgress();
        const rq = await spRun(tests.map(x => ({team: x.t, from: 0, to: nq})), cc, tick(R.done), stopped); if (!rq) return quit();
        tests.forEach((x, k) => { x.s = rq[k].scores; x.a = aiMean(x.s); x.lq = aiMean(x.L.s.slice(0, nq)); mark(x.c, x.a >= x.lq * 0.98); });
        const seen = new Set(beam.map(L => stepKey(L.steps))), top = [], left = [nTop, nTop];
        for (const x of tests.filter(x => x.a > x.lq).sort((a, b) => b.a - a.a)) { const k = stepKey([...x.L.steps, x.c]), g = x.L === beam[0] ? 0 : 1; if (seen.has(k) || !left[g]) continue; seen.add(k); left[g]--; top.push(x); }
        if (!top.length) break;
        const rv = await spRun(top.map(x => ({team: x.t, from: nq, to: n2})), cc, tick(R.done), stopped); if (!rv) return quit();
        const fresh = top.map((x, k) => { const l = x.s.concat(rv[k].scores); return {steps: [...x.L.steps, x.c], s: l, a: aiMean(l)}; });
        const pool = [...beam, ...fresh].sort((a, b) => b.a - a.a), lead = pool[0].a >= beam[0].a + 0.003 * bAvg ? pool[0] : beam[0];
        beam = [lead, ...pool.filter(L => L !== lead)].slice(0, nL);
        if (!beam.some(L => fresh.includes(L))) break;
      }
      const steps = beam[0].steps, lS = beam[0].s;
      if (!starts.includes(beam[0])) {
        const pcs = steps.flatMap(s => s.pieces || []), lc = {cat: 'chars', lineup: steps, pieces: pcs.length ? pcs : undefined, grp: steps.filter(s => s.pieces).map(s => ({id: s.sid, pieces: s.pieces})),
          keys: [...new Set(steps.flatMap(s => s.keys))], needs: [], drops: [...new Set(steps.flatMap(s => s.drops))].filter(d => !steps.some(s => s.sid === d)),
          txt: () => at('dLineup', steps.length, steps.map(x => at('dFor', impName(x.sid), impName(x.old))).join(', ')),
          mut: U => steps.forEach(s => s.mut(U)), pre: () => steps.forEach(s => { if (s.pre) s.pre(); })};
        list.push(item(lc, lS)); list.sort((a, b) => b.gain - a.gain);
      }
    }
    // 3
    const good = list.filter(x => x.pct >= 0.003 && x.c.cat !== 'upg');
    const combo = good.length ? [good[0]] : [];
    let cAvg = good.length ? good[0].avg : bAvg;
    const most = Math.min(Math.max(0, good.length - 1), deep >= 3 ? 30 : 12); let used3 = 0;
    R.phase = 3; R.n = most; const off3 = R.done; R.total = off3 + most * n2 + (list.filter(x => x.pct >= 0.003).length + 2) * n2 + n2;
    for (const x of good.slice(1)) {
      if (R.stop) return quit();
      if (used3 >= most) break;
      let c = x.c;
      if (combo.some(y => aiClash(y.c, c))) {
        // the team potentials next to a lineup change: the part of the plan for the players who stay, with pieces nobody took
        const gone = new Set(combo.flatMap(y => y.c.drops)), used = new Set(combo.flatMap(y => y.c.keys.filter(k => k.startsWith('pc:'))));
        const part = c.joint ? c.acc.filter(a => !gone.has(a.id) && !a.pieces.some(p => used.has('pc:' + p.uid)) && !combo.some(y => y.c.keys.includes('pot:' + a.id))) : [];
        c = part.length ? aiPotJoint(part) : null;
        if (!c || combo.some(y => aiClash(y.c, c))) continue;
      }
      const tm = teamOf([...combo.map(y => y.c.mut), c.mut]);
      if (!tm) continue;
      used3++;
      const r = await spRun([{team: tm.t, from: 0, to: n2}], cc, tick(R.done), stopped); if (!r) return quit();
      const a = aiMean(r[0].scores);
      if (a > cAvg + 0.002 * bAvg) { combo.push({c, avg: a, gain: a - bAvg, pct: (a - bAvg) / bAvg}); cAvg = a; }
    }
    // N: the cross-check (23.12.2026): everything the page shows plays once more against your team as it is, in matches the search has not
    // seen. Whoever comes out on top of hundreds of changes also had luck in his matches; up to now the page showed those numbers, on
    // average too high. What does not hold (below 0.3 %) leaves the list, the combination only stays when it beats the best single one.
    const nF = 100, F0 = 5000, chk = list.filter(x => x.pct >= 0.003), fr = [{team: base, from: F0, to: F0 + nF}];
    let cChk = null, frBase = null;
    if (chk.length) {
      if (R.stop) return quit();
      const cT = combo.length > 1 ? teamOf(combo.map(y => y.c.mut)) : null; if (cT) fr.push({team: cT.t, from: F0, to: F0 + nF});
      const at0 = fr.length; for (const x of chk) { const tm = teamOf([x.c.mut]); fr.push({team: tm ? tm.t : base, from: F0, to: F0 + nF}); }
      R.phase = 'N'; R.n = chk.length; R.total = R.done + fr.length * nF + n2; aiProgress();
      const rf = await spRun(fr, cc, tick(R.done), stopped); if (!rf) return quit();
      frBase = rf[0].scores; const fb = aiMean(frBase);
      const again = (x, s) => { const g = HFHGenau.diff(s, frBase); return Object.assign(x, {s, avg: aiMean(s), gain: g.d, pct: fb ? g.d / fb : 0, pm: fb ? g.pm / fb : null, n: nF}); };
      chk.forEach((x, k) => again(x, rf[at0 + k].scores));
      list.sort((a, b) => b.gain - a.gain);
      if (cT) { cChk = again({}, rf[1].scores); const top = chk.filter(x => x.c.cat !== 'upg').sort((a, b) => b.gain - a.gain)[0]; if (cChk.pct < 0.003 || (top && cChk.gain <= top.gain)) cChk = null; }
      list.splice(0, list.length, ...list.filter(x => chk.includes(x) || x.pct < 0.003));
    }
    // R
    let ref = null;
    if (FIXED.jp4 && !isFixedTab(S.teams[S.cur])) {
      R.phase = 'R'; aiProgress();
      try {
        const J = FIXED.jp4.team(); migrateTeam(J); fixMems(J);
        const rr = await spRun([{team: Object.assign(simTeamOf(J), {collLv: 5, collLvs: {}}), from: 0, to: n2}], Object.assign({}, cc, {region: 'jp'}), tick(R.done), stopped); if (!rr) return quit();
        ref = aiMean(rr[0].scores);
      } catch (e) { ref = null; }
    }
    const shown = frBase || bS;
    AI.res = Object.assign(done0(), {list, base: aiMean(shown), n: shown.length, basePm: relPm(shown), tested: C, ref, combo: cChk ? Object.assign({items: combo}, cChk) : null});
    AI.run = null; aiEvalDraw('#aiGo'); aiShowRes();
  })().catch(e => { console.error(e); AI.run = null; aiEvalDraw('#aiGo'); toast('Team Coach: ' + (e && e.message || e)); });
}
function aiShowRes() {
  const r = AI.res; if (!r || aiAll) return;
  const b = S.tab === 'coach' && AI.step === AI_N - 1 ? document.querySelector('#ai .ai-base') : null;
  if (b) { b.tabIndex = -1; b.style.scrollMarginTop = '12px'; b.focus({preventScroll: true}); b.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); return; }
  const de = HFH.LANG === 'de', x = r.combo || aiGood(r)[0];
  toast(de ? 'Team Coach: Auswertung fertig' : 'Team Coach: analysis done', x ? (de ? 'Bester Vorschlag: ' : 'Best suggestion: ') + '+' + (x.pct * 100).toLocaleString(HFH.LOC(), {maximumFractionDigits: 1}) + ' %' : (de ? 'Kein besserer Vorschlag gefunden.' : 'No better suggestion found.'), true);
}
// apply suggestions: first what happens to the inventory (pieces change hands), then the team
function aiApply(items) {
  const res = AI.res; if (!res) return;
  const move = !invNoMove();
  for (const x of items) { if (res.applied.has(x.c)) continue; if (x.c.pre && move) x.c.pre(); (x.c.mutApply || x.c.mut)(S.team); res.applied.add(x.c); }
  aiFix(S.team, res.T0); save();
  res.keyNow = curKey();
  renderAll(); toast(at('appliedT'));
}

// ---------------------------------------------------------------- Team Coach: the steps
function aiHtml() {
  const st = AI.step, body = {team: aiTeamHtml, subs: aiSubsHtml, atk: aiAtkHtml, chars: aiCharsHtml, mems: aiMemsHtml, pots: aiPotsHtml, coaches: aiCoachesHtml, coll: aiCollHtml, eval: aiEvalHtml}[AI_ORDER[st]]();
  // Hub 22.12.2026: ohne sechs Starter nicht durch die Schritte klicken (Schritt 1 sagt, was fehlt)
  const noTeam = [1, 2, 3, 4, 5, 6].some(i => !S.team.slots[i]);
  return `<div class="ai" id="ai" data-step="${st}">
    <header class="ai-h"><p class="ai-eb"><span>Team Coach</span><span>${esc(at('stepOf', st + 1, AI_N))}</span></p>
      <h2 id="aiT" tabindex="-1">${esc(at('t' + aiTk(st)))}</h2>
      <ol class="ai-steps">${Array.from({length: AI_N}, (_, i) => `<li class="${i < st ? 'done' : ''}${i === st ? ' on' : ''}"><button type="button" data-aistep="${i}" ${noTeam && i ? 'disabled' : ''} ${i === st ? 'aria-current="step"' : ''} title="${esc(at('n' + aiTk(i)))}" aria-label="${esc(at('stepOf', i + 1, AI_N) + ': ' + at('n' + aiTk(i)))}">${i + 1}</button><span class="ai-sl" aria-hidden="true">${esc(at('n' + aiTk(i)))}</span></li>`).join('')}</ol>
    </header>
    ${labInvHtml()}
    <div class="ai-b">${body}</div>
    <footer class="ai-f">${st ? `<button type="button" class="btn ai-prev" id="aiPrev"><span aria-hidden="true">←</span> ${esc(at('back'))}</button>` : '<span></span>'}
      ${st < AI_N - 1 ? `<button type="button" class="btn primary ai-next" id="aiNext" ${noTeam && !st ? 'disabled' : ''}>${esc(st === AI_N - 2 ? at('toEval') : at('next'))} <span aria-hidden="true">→</span></button>` : ''}</footer>
  </div>`;
}
function aiGo(i) {
  AI.step = Math.max(0, Math.min(AI_N - 1, i)); store.set('aiStepK', AI_ORDER[AI.step]); AI.pdel = null; AI.cdel = null; subPick = null; apick = null;
  renderSide();
  const side = $('#side');
  if (PHONE()) window.scrollTo(0, 0);
  else if (window.innerWidth <= 1180) { if (side && side.getBoundingClientRect().top < 0) side.scrollIntoView({block: 'start'}); }
  else if (side) side.scrollTop = 0;
  const h = $('#aiT'); if (h) h.focus({preventScroll: true});
}
function bindAi(root) {
  root.querySelectorAll('[data-aistep]').forEach(b => b.addEventListener('click', () => aiGo(+b.dataset.aistep)));
  const p = root.querySelector('#aiPrev'); if (p) p.addEventListener('click', () => aiGo(AI.step - 1));
  const n = root.querySelector('#aiNext'); if (n) n.addEventListener('click', () => aiGo(AI.step + 1));
  bindLabInv(root, sel => aiRedraw(sel));
  ({team: bindAiTeam, subs: bindAiSubs, atk: bindAiAtk, chars: bindAiChars, mems: bindAiMems, pots: bindAiPots, coaches: bindAiCoaches, coll: bindAiColl, eval: bindAiEval})[AI_ORDER[AI.step]](root);
}
//~X_UI.86
// after a change that the court shows too (team, plan, coach, bonds)
function aiUp(focusSel) { save(); renderCourt(); renderResults(); aiRedraw(focusSel); }
const aiChip = (g, v, l, on) => `<button type="button" class="chip ${on ? 'on' : ''}" data-aig="${g}" data-aiv="${esc(v)}" aria-pressed="${on}">${esc(l)}</button>`;
const aiCount = (n, k) => n === 1 ? at('one') : at(k, fmt(n));

// 1 team: six starters, libero, bench; a tap opens the player window of that spot
function aiTeamHtml() {
  const T = S.team, nSt = [1, 2, 3, 4, 5, 6].filter(i => T.slots[i]).length, nB = T.bench.filter(Boolean).length;
  const row = (kind, idx, p, no, role) => {
    const c = p && ch(p.id), m = c && p.memory && D.memById[p.memory.id];
    return `<button type="button" class="ai-tr${c ? ' r-' + c.rarity.toLowerCase() : ' empty'}" data-aik="${kind}" data-aii="${idx}" ${c ? `style="--rc:${ROLE_COL[c.pos]}"` : ''}>
      <span class="ai-no">${esc(no)}</span>
      ${c ? `<span class="rh">${HFH.ART.head(c)}</span><span class="ai-tn"><b data-noi18n>${esc(HFH.shortName(c.name))}</b><small data-noi18n>${c.pos} · Lv ${p.lv} · R${p.R}${m ? ' · ' + esc(splitMem(m.name)[0]) : ''}</small></span>`
        : `<span class="ai-plus" aria-hidden="true">${PLUS}</span><span class="ai-tn"><b>${esc(at('empty'))}</b><small>${esc(role)}</small></span>`}
      <span class="ai-chev" aria-hidden="true">›</span></button>`;
  };
  const free = T.bench.findIndex(b => !b);
  return `<p class="ai-p">${esc(at('teamIntro'))}</p>
    ${S.teams.length > 1 ? `<label class="field ai-tsel"><span>${esc(at('team'))}</span><select id="aiTeam">${S.teams.map((t, i) => tabHidden(t) ? '' : `<option value="${i}" ${i === S.cur ? 'selected' : ''} data-noi18n>${esc(t.name)}</option>`).join('')}</select></label>` : ''}
    <p class="ai-sum">${esc(at('teamStat', nSt, T.libero ? '✓' : '–', nB))}</p>
    ${nSt < 6 && S.prof === 'mine' ? `<div class="qt-box"><p>${esc(qt('noTeam'))}</p><button type="button" class="btn primary" id="aiQuick">${esc(qt('go'))}</button></div>` : ''}
    <div class="ai-ts">
      <div class="ai-tsc"><p class="ai-tsh">${esc(at('starters'))}</p>
      ${[1, 2, 3, 4, 5, 6].map(i => row('slot', i, T.slots[i], String(i), at('r' + i))).join('')}</div>
      <div class="ai-tsc"><p class="ai-tsh">${esc(at('libero'))}</p>
      ${row('libero', 0, T.libero, 'L', at('rLi'))}
      <p class="ai-tsh">${esc(at('bench'))}</p>
      ${T.bench.map((p, i) => p ? row('bench', i, p, 'B' + (i + 1), '') : '').join('')}
      ${free >= 0 ? row('bench', free, null, '+', at('addBench')) : ''}</div>
    </div>
    ${nSt < 6 && S.prof !== 'mine' ? `<p class="ai-warn">${esc(at('need6'))}</p>` : ''}
    ${aiActiveBondsHtml()}`;
}
// the team step's bonds: the same rows and stars as under the court on the Lineup page (05.11.2026)
function aiActiveBondsHtml() {
  const bonds = preview().bonds || [];
  return `<section class="ai-tb"><p class="ai-tsh">${esc(at('tbActive'))} <span class="cnt">${bonds.length}</span></p>
    ${bonds.length ? `<div class="blist">${bonds.map(bondRowHtml).join('')}</div><p class="ai-p muted">${esc(at('tbActiveInfo', AI_ORDER.indexOf('coll') + 1))}</p>` : `<p class="ai-p muted">${esc(at('tbNoActive'))}</p>`}</section>`;
}
function bindAiTeam(root) {
  const q = root.querySelector('#aiQuick'); if (q) q.addEventListener('click', () => qtDlg({start: true}));
  root.querySelectorAll('[data-aik]').forEach(b => b.addEventListener('click', () => openModal(b.dataset.aik, +b.dataset.aii)));
  bindBstar(root, sel => aiUp(sel));
  const ts = root.querySelector('#aiTeam'); if (ts) ts.addEventListener('change', e => { switchTeam(+e.target.value); const f = $('#aiTeam'); if (f) f.focus(); });
}

// 2 subs and libero (like "Plan & Wechsel")
function aiSubsHtml() {
  const T = S.team, li = T.libero && ch(T.libero.id);
  return `<p class="ai-p">${esc(at('subsIntro'))}</p>
    <section class="scard"><h3>${esc(at('libero'))}</h3>
      ${li ? `<div class="ai-li"><span class="rh">${HFH.ART.head(li)}</span><b data-noi18n>${esc(HFH.shortName(li.name))}</b><label class="field"><span>${esc(at('liFor'))}</span><select id="aiLfor">${liForOpts(T)}</select></label></div>
        <p class="ai-p muted">${esc(at('liInfo'))}</p>` : `<p class="ai-p muted">${esc(at('noLibero'))}</p>`}
    </section>
    <section class="scard">${subsEditorHtml(T)}</section>`;
}
function bindAiSubs(root) {
  const T = S.team;
  const lf = root.querySelector('#aiLfor'); if (lf) lf.addEventListener('change', e => { T.liberoFor = e.target.value; aiUp('#aiLfor'); });
  bindSubsEditor(root, T, sel => aiUp(sel));
}

// 3 attack (06.11.2026): who hits the first spikes, who keeps attacking, who leads the block, who makes the point. The same
// settings as the plan window's tab Angriff, here with every field also in the basic mode.
function aiAtkHtml() {
  return planAttackHtml(S.team, true);
}
function bindAiAtk(root) {
  bindPlanAttack(root, S.team, sel => aiUp(sel), () => { save(); renderCourt(); renderResults(); });
}

// 4 characters you own
function aiCharSum() { const own = aiOwnChars(); return at('charSum', fmt(own.size), fmt([...own].filter(id => S.roster[id]).length)); }
function aiCharsHtml() {
  const own = aiOwnChars(), more = Object.keys(invRoster()).some(id => !own.has(+id) && ch(+id) && inVer(+id));
  return `<p class="ai-p">${esc(at('charsIntro'))}</p>
    <p class="ai-sum" id="aiCsum">${aiCharSum()}</p>
    <div class="ai-qb">${more ? `<button type="button" class="btn small" id="aiCroster">${esc(at('allRoster'))}</button>` : ''}<button type="button" class="btn small ghost" id="aiCnone">${esc(at('clearAll'))}</button></div>
    <div class="pk-top">${tqWrap(`<input class="pk-q" id="aiCq" type="search" placeholder="${esc(at('searchChar'))}" value="${esc(AI.cq)}" aria-label="${esc(at('searchChar'))}" autocomplete="off">`)}</div>
    <div class="tchips" hidden></div>
    <div class="chips">${aiChip('conly', '1', at('onlyMine'), AI.conly)}${[['all', at('all')], ['WS', 'WS'], ['MB', 'MB'], ['S', 'S'], ['OP', 'OP'], ['Li', 'Li']].map(([v, l]) => aiChip('cpos', v, l, AI.cpos === v)).join('')}</div>
    <div class="chips">${['SP', 'UR', 'SSR', 'SR', 'R', 'N'].map(v => aiChip('crar', v, v, AI.crar.has(v))).join('')}</div>
    <p class="ai-count" id="aiCcount" aria-live="polite"></p>
    <div class="pgrid ai-cgrid" id="aiCgrid"></div>`;
}
function aiCardHtml(c, own, team) {
  const card = pcardHtml(c, false, false).replace('<button type="button" class="pcard', `<button type="button" aria-pressed="${own}" class="pcard`);
  const cfg = !!S.roster[c.id], tip = esc(at(cfg ? 'setUpDone' : 'setUp', c.name));
  return `<div class="ai-cw${own ? ' own' : ''}${team ? ' team' : ''}${cfg ? ' cfg' : ''}" data-aic="${c.id}">${card}<span class="ai-ck" aria-hidden="true">✓</span>${team ? `<span class="ai-tm">${esc(at('inTeam'))}</span>` : ''}${own ? `<button type="button" class="ai-cfg" data-aicfg="${c.id}" title="${tip}" aria-label="${tip}">${AI_GEAR}</button>` : ''}</div>`;
}
const aiCbase = () => { const own = aiOwnChars(); return vChars().filter(c => inVer(c.id) && (!AI.conly || own.has(c.id)) && (AI.cpos === 'all' || c.pos === AI.cpos) && (!AI.crar.size || AI.crar.has(c.rarity))); };
function bindAiChars(root) {
  const grid = root.querySelector('#aiCgrid'), count = root.querySelector('#aiCcount'), sum = root.querySelector('#aiCsum');
  const draw = () => {
    const own = aiOwnChars(), team = invTeamIds(), q = AI.cq.trim();
    const items = aiCbase().filter(c => matchQ(c, q, AI.ctags))
      .sort((a, b) => favCmp(a, b) || ((BORDER[a.id] ?? 9999) - (BORDER[b.id] ?? 9999)) || (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || a.name.localeCompare(b.name));
    count.textContent = aiCount(items.length, 'nChars');
    grid.innerHTML = items.map(c => aiCardHtml(c, own.has(c.id), team.has(c.id))).join('') || `<p class="ai-p muted">${esc(at('noHits'))}</p>`;
    grid.querySelectorAll('.ai-cw > .pcard').forEach(b => b.addEventListener('click', () => {
      const id = +b.closest('.ai-cw').dataset.aic;
      if (team.has(id)) { toast(at('teamOwn', HFH.shortName(ch(id).name))); return; }
      aiMark([id], !aiOwn().chars.includes(id));
      save(); draw(); sum.innerHTML = aiCharSum();
      const f = grid.querySelector(`[data-aic="${id}"] > .pcard`); if (f) f.focus({preventScroll: true});
    }));
    grid.querySelectorAll('[data-aicfg]').forEach(b => b.addEventListener('click', () => openRoster(+b.dataset.aicfg, items.filter(c => own.has(c.id)).map(c => c.id))));
  };
  bindTagSearch(root.querySelector('#aiCq'), root.querySelector('.tchips'), {get q() { return AI.cq; }, set q(v) { AI.cq = v; }, tags: AI.ctags}, aiCbase, draw);
  root.querySelectorAll('[data-aig]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.aig, v = b.dataset.aiv;
    if (g === 'conly') AI.conly = !AI.conly; else if (g === 'cpos') AI.cpos = v; else if (AI.crar.has(v)) AI.crar.delete(v); else AI.crar.add(v);
    root.querySelectorAll('[data-aig]').forEach(x => { const on = x.dataset.aig === 'conly' ? AI.conly : x.dataset.aig === 'cpos' ? AI.cpos === x.dataset.aiv : AI.crar.has(x.dataset.aiv); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  const ro = root.querySelector('#aiCroster'); if (ro) ro.addEventListener('click', () => { aiMark(Object.keys(invRoster()).map(Number).filter(id => ch(id) && inVer(id)), true); save(); aiRedraw('#aiCnone'); });
  root.querySelector('#aiCnone').addEventListener('click', () => { aiMark([...aiOwn().chars, ...Object.keys(invRoster()).map(Number)].filter(id => inVer(id)), false); save(); aiRedraw('#aiCnone'); });
  draw();
}

// 5 memories you own, with their tier
function aiMemSum() { return at('memSum', fmt(aiOwnMems().size)); }
function aiMemsHtml() {
  return `<p class="ai-p">${esc(at('memsIntro'))}</p>
    <p class="ai-sum" id="aiMsum">${aiMemSum()}</p>
    <div class="pk-top"><input class="pk-q" id="aiMq" type="search" placeholder="${esc(at('searchMem'))}" value="${esc(AI.mq)}" aria-label="${esc(at('searchMem'))}" autocomplete="off"></div>
    <div class="chips">${aiChip('monly', '1', at('onlyMine'), AI.monly)}${[['all', at('all')], ['WS', 'WS'], ['MB', 'MB'], ['S', 'S'], ['OP', 'OP'], ['Li', 'Li']].map(([v, l]) => aiChip('mpos', v, l, AI.mpos === v)).join('')}</div>
    <div class="chips">${['SP', 'UR', 'SSR', 'SR', 'R'].map(v => aiChip('mrar', v, v, AI.mrar.has(v))).join('')}</div>
    <p class="ai-count" id="aiMcount" aria-live="polite"></p>
    <div class="ai-mgrid" id="aiMgrid"></div>`;
}
function aiMemCardHtml(m, tier, wearer) {
  return `<div class="ai-mw${tier ? ' own' : ''}" data-aim="${m.id}">${memPickHtml(m, !!tier)}
    ${tier ? `<div class="ai-stars" role="group" aria-label="${esc(at('tier'))}">${[1, 2, 3, 4, 5].map(t => `<button type="button" data-aimt="${t}" class="${t <= tier ? 'on' : ''}" aria-pressed="${t === tier}" aria-label="${esc(at('tier'))} ${t}">★</button>`).join('')}</div>` : ''}
    ${wearer ? `<span class="ai-wear" data-noi18n>${esc(at('wornBy', impName(wearer)))}</span>` : ''}</div>`;
}
function bindAiMems(root) {
  const grid = root.querySelector('#aiMgrid'), count = root.querySelector('#aiMcount'), sum = root.querySelector('#aiMsum');
  const words = q => q.toLowerCase().split(/\s+/).filter(Boolean);
  const draw = () => {
    const own = aiOwnMems(), wear = invWearers(), w = words(AI.mq);
    const items = D.memories.filter(m => memGlobal(m) && (!AI.monly || own.has(m.id)) && (AI.mpos === 'all' || m.pos === AI.mpos) && (!AI.mrar.size || AI.mrar.has(m.rarity)) && w.every(x => (m.name + ' ' + m.pos + ' ' + m.rarity).toLowerCase().includes(x)))
      .sort((a, b) => (RAR_ORDER[a.rarity] - RAR_ORDER[b.rarity]) || (memRel(a) - memRel(b)) || (a.id - b.id));
    count.textContent = aiCount(items.length, 'nMems');
    grid.innerHTML = items.map(m => aiMemCardHtml(m, own.get(m.id) || 0, wear.get(m.id))).join('') || `<p class="ai-p muted">${esc(at('noHits'))}</p>`;
    grid.querySelectorAll('.ai-mw > .mpc').forEach(b => b.addEventListener('click', () => {
      const id = +b.dataset.mem, wr = invWearers().get(id);
      if (wr) { toast(at('memWorn', impName(wr))); return; }
      const o = aiOwn(); if (o.mems[id]) delete o.mems[id]; else o.mems[id] = 5;
      save(); draw(); sum.innerHTML = aiMemSum();
      const f = grid.querySelector(`[data-aim="${id}"] > .mpc`); if (f) f.focus({preventScroll: true});
    }));
    grid.querySelectorAll('[data-aimt]').forEach(b => b.addEventListener('click', () => {
      const id = +b.closest('.ai-mw').dataset.aim, t = +b.dataset.aimt;
      aiOwn().mems[id] = t;
      // a player of the inventory's team who wears it gets the same tier
      teamMembers(invTeam()).filter(p => p.memory && p.memory.id === id).forEach(p => aiEditChar(p.id, q => { if (q.memory) q.memory.lv = t; }));
      save(); renderCourt(); draw();
      const f = grid.querySelector(`[data-aim="${id}"] [data-aimt="${t}"]`); if (f) f.focus({preventScroll: true});
    }));
  };
  root.querySelector('#aiMq').addEventListener('input', e => { AI.mq = e.target.value; draw(); });
  root.querySelectorAll('[data-aig]').forEach(b => b.addEventListener('click', () => {
    const g = b.dataset.aig, v = b.dataset.aiv;
    if (g === 'monly') AI.monly = !AI.monly; else if (g === 'mpos') AI.mpos = v; else if (AI.mrar.has(v)) AI.mrar.delete(v); else AI.mrar.add(v);
    root.querySelectorAll('[data-aig]').forEach(x => { const on = x.dataset.aig === 'monly' ? AI.monly : x.dataset.aig === 'mpos' ? AI.mpos === x.dataset.aiv : AI.mrar.has(x.dataset.aiv); x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
    draw();
  }));
  draw();
}

// 6 potentials: the inventory, filters like in the game, a form for new pieces
const AI_MAINS = ['Power', 'Quick', 'Set', 'Serve', 'Receive', 'Block', 'Save', 'Awareness', 'Strength', 'Reflex', 'Spirit', 'AtkTech', 'DefTech'];
const aiPieceMain = p => p.slot === 'I' ? HFH.setStat(p.set) : (HFH.POT_FIXED[p.slot] || p.main);
function aiPotList() {
  const all = aiPieces(), SO = HFH.POT_SLOTS, SE = HFH.POT_SETS;
  const list = all.filter(p => (AI.pslot === 'all' || p.slot === AI.pslot) && (!AI.psets.size || AI.psets.has(p.set)) && (!AI.pmain || aiPieceMain(p) === AI.pmain)
    && (!AI.psubs.length || AI.psubs.filter(k => (p.rolls || {})[k]).length >= Math.min(AI.psubN, AI.psubs.length)));
  if (AI.psort === 'lv') list.sort((a, b) => (b.lv - a.lv) || (SO.indexOf(a.slot) - SO.indexOf(b.slot)) || (SE.indexOf(a.set) - SE.indexOf(b.set)));
  else if (AI.psort === 'set') list.sort((a, b) => (SE.indexOf(a.set) - SE.indexOf(b.set)) || (SO.indexOf(a.slot) - SO.indexOf(b.slot)) || (b.lv - a.lv));
  return {all, list};
}
// no place and no lock on the cards (06.11.2026, the owner's wish): the scan's wearers and locks are outdated; the inventory
// page still has them
function aiPieceHtml(p) {
  const st = HFH.potPieceStats(p), mk = st[0][0], mv = st[0][1], ask = AI.pdel === p.uid;
  const subs = Object.entries(p.rolls || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span>${esc(potKeyName(k))} <b>${n}×</b></span>`).join('');
  return `<div class="ai-pc${ask ? ' ask' : ''}" data-aip="${esc(p.uid)}">
    <span class="ai-pi"><img src="${HFH.POTIMG.icon[p.set] || ''}" alt=""><b>${p.slot}</b></span>
    <div class="ai-pm"><p class="ai-pt"><b data-noi18n>${esc(p.set)}</b> <span class="ai-plv">+${p.lv}</span></p>
      <p class="ai-pmain" data-noi18n>${esc(potKeyName(mk))} <b>${potValTxt(mk, mv)}</b></p>
      <p class="ai-psubs" data-noi18n>${subs || '–'}</p></div>
    ${ask ? `<span class="ai-ask"><span>${esc(at('delAsk'))}</span><button type="button" class="btn small warnb" data-aipy="${esc(p.uid)}">${esc(at('yes'))}</button><button type="button" class="btn small ghost" data-aipn="${esc(p.uid)}">${esc(at('no'))}</button></span>`
      : `<button type="button" class="ai-px" data-aipd="${esc(p.uid)}" aria-label="${esc(at('delPiece'))}" title="${esc(at('delPiece'))}">${AI_X}</button>`}
  </div>`;
}
function aiPieceFormHtml(d) {
  const slot = d.slot, lv = Math.max(0, Math.min(12, +d.lv || 0)), subs = Object.entries(d.subs || {}), used = potUsed(d), cap = potMaxRolls(lv);
  const st = d.set ? potMainOf(slot, d) : null, mk = st && potMainKey(slot, st);
  const fixed = slot === 'I' ? at('fromSet') : HFH.POT_FIXED[slot] ? at('fixedMain') : '';
  const mainCtl = fixed ? `<span class="pse-fix"><b data-noi18n>${st ? esc(potKeyName(mk)) : '–'}</b> <small>${esc(fixed)}</small></span>`
    : `<select id="aiFmain" aria-label="${esc(at('main'))}">${HFH.POT_MAIN[slot].map(o => `<option value="${o}" ${o === (d.main || HFH.POT_MAIN[slot][0]) ? 'selected' : ''} data-noi18n>${esc(potKeyName(potMainKey(slot, o)))}</option>`).join('')}</select>`;
  const subRow = ([k, n]) => `<div class="pse-sub">
      <select data-aifk="${k}" aria-label="${esc(at('subKey'))}">${POT_SUBKEYS.map(o => `<option value="${o}" ${o === k ? 'selected' : ''} ${o !== k && d.subs[o] != null ? 'disabled' : ''} data-noi18n>${esc(potKeyName(o))}</option>`).join('')}</select>
      <span class="pse-st"><button type="button" data-aifd="${k}" aria-label="${esc(at('rollLess'))}">−</button><b>${n}×</b><button type="button" data-aifi="${k}" ${used >= cap || n >= 5 ? 'disabled' : ''} aria-label="${esc(at('rollMore'))}">+</button></span>
      <span class="pse-v">${potValTxt(k, HFH.potSubBase(k) * n)}</span></div>`;
  const title = at(d.uid ? 'ivEditT' : 'newPiece');
  return `<section class="scard ai-pform pse" aria-label="${esc(title)}">
    <div class="sc-h"><h3>${esc(title)}</h3><button type="button" class="btn small ghost" id="aiFx">${esc(at('cancel'))}</button></div>
    <div class="pse-row"><div class="pse-k">${esc(at('slot'))}</div><div class="chips">${HFH.POT_SLOTS.map(s => `<button type="button" class="chip ${s === slot ? 'on' : ''}" data-aifs="${s}" aria-pressed="${s === slot}">${s}</button>`).join('')}</div></div>
    <div class="pse-row"><div class="pse-k">Set ${d.set ? `<b class="ai-fsn" data-noi18n>${esc(d.set)}</b>` : ''}</div>
      <div class="pse-sets" role="group" aria-label="Set">${HFH.POT_SETS.map(s => `<button type="button" class="pse-set ${d.set === s ? 'on' : ''}" data-aifset="${esc(s)}" aria-pressed="${d.set === s}" title="${esc(s)}" data-noi18n><img src="${HFH.POTIMG.icon[s] || ''}" alt="" draggable="false"><span>${esc(s)}</span></button>`).join('')}</div></div>
    ${d.set ? `<div class="pse-row"><div class="pse-k">${esc(at('main'))}</div><div class="pse-main">${mainCtl}<span class="pse-v">${potValTxt(mk, HFH.potMain(st, lv, !!HFH.POT_FLATSLOT[slot]))}</span></div></div>` : `<p class="ai-p muted">${esc(at('pickSet'))}</p>`}
    <div class="pse-row"><div class="pse-k">${esc(at('level'))} <b class="pse-lvn" id="aiFlvN">+${lv}</b></div><input type="range" id="aiFlv" min="0" max="12" step="1" value="${lv}" aria-label="${esc(at('level'))}"></div>
    <div class="pse-row"><div class="pse-k">${esc(at('subs'))} <span class="pse-cnt ${used > cap ? 'bad' : ''}">${esc(at('rolls', used, cap))}</span></div>
      ${subs.map(subRow).join('')}
      ${subs.length < 4 && used < cap ? `<button type="button" class="btn small" id="aiFadd">${esc(at('addSubstat'))}</button>` : ''}</div>
    <p class="ai-p muted">${esc(at('rollRule'))}</p>
    <div class="ai-qb"><button type="button" class="btn primary" id="aiFsave" ${d.set ? '' : 'disabled'}>${esc(at('savePiece'))}</button></div>
  </section>`;
}
//~X_UI.87
let aiDzBusy = false;
const aiDzSame = (a, b) => a.slot === b.slot && a.set === b.set && +a.lv === +b.lv && a.main === b.main && JSON.stringify(Object.entries(a.rolls || {}).sort()) === JSON.stringify(Object.entries(b.rolls || {}).sort());
const AI_DZ_ISS = {level: 'dzIssLv', set: 'dzIssSet', setUnsure: 'dzIssSet', slot: 'dzIssSlot', main: 'dzIssMain', slotMain: 'dzIssMain', setMain: 'dzIssMain', sub: 'dzIssSub', subValue: 'dzIssSub', rolls: 'dzIssRolls'};
function aiDzPiece(r) {
  const p = r && r.piece; if (!p || !p.set || !p.slot || p.lv == null || !p.main) return null;
  return {slot: p.slot, set: p.set, lv: p.lv, main: potMainOf(p.slot, {set: p.set, main: p.main}), rolls: Object.assign({}, p.rolls)};
}
function aiDzItemHtml(it) {
  const name = `<p class="ai-dzf" data-noi18n>${esc(it.name)}</p>`;
  if (it.state === 'wait') return `<div class="ai-pc ai-dzi wait"><span class="ai-pi"></span><div class="ai-pm"><p class="ai-pt">…</p>${name}</div><span></span></div>`;
  const r = it.res || {}, p = aiDzPiece(r);
  const x = `<button type="button" class="ai-px" data-dzx="${it.id}" aria-label="${esc(at('dzDiscard'))}" title="${esc(at('dzDiscard'))}">${AI_X}</button>`;
  if (!p) return `<div class="ai-pc ai-dzi bad"><span class="ai-pi"></span><div class="ai-pm"><p class="ai-pt"><span class="ai-dzs bad">${esc(at(r.issues && r.issues.includes('noPanel') ? 'dzNone' : 'dzCheck'))}</span></p>${name}
    ${r.panel ? `<div class="ai-dzb"><button type="button" class="btn small" data-dzed="${it.id}">${esc(at('dzEdit'))}</button></div>` : ''}</div>${x}</div>`;
  const st = HFH.potPieceStats(p), mk = st[0][0], mv = st[0][1], dup = aiPieces().some(q => aiDzSame(q, p));
  const iss = [...new Set((r.issues || []).map(k => AI_DZ_ISS[k]).filter(Boolean))].map(k => at(k));
  const subs = Object.entries(p.rolls).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span>${esc(potKeyName(k))} <b>${n}×</b></span>`).join('');
  return `<div class="ai-pc ai-dzi ${r.ok ? 'ok' : 'chk'}">
    <span class="ai-pi"><img src="${HFH.POTIMG.icon[p.set] || ''}" alt=""><b>${p.slot}</b></span>
    <div class="ai-pm"><p class="ai-pt"><b data-noi18n>${esc(p.set)}</b> <span class="ai-plv">+${p.lv}</span><span class="ai-dzs ${r.ok ? 'ok' : 'chk'}">${esc(r.ok ? at('dzOk') : at('dzCheck') + (iss.length ? ': ' + iss.join(', ') : ''))}</span>${dup ? `<span class="ai-dzs dup">${esc(at('dzDup'))}</span>` : ''}</p>
      <p class="ai-pmain" data-noi18n>${esc(potKeyName(mk))} <b>${potValTxt(mk, mv)}</b></p>
      <p class="ai-psubs" data-noi18n>${subs || '–'}</p>${name}
      <div class="ai-dzb">${r.ok ? `<button type="button" class="btn small primary" data-dzadd="${it.id}">${esc(at('dzAdd'))}</button>` : ''}<button type="button" class="btn small" data-dzed="${it.id}">${esc(at('dzEdit'))}</button></div></div>
    ${x}</div>`;
}
const aiDzReady = () => AI.pdz.filter(x => x.state === 'done' && x.res && x.res.ok && aiDzPiece(x.res) && !aiPieces().some(q => aiDzSame(q, aiDzPiece(x.res))));
function aiDropHtml() {
  const wait = AI.pdz.filter(x => x.state === 'wait').length, ready = aiDzReady();
  return `<section class="scard ai-dz" aria-label="${esc(at('dzTitle'))}">
    <div class="sc-h"><h3>${esc(at('dzTitle'))}</h3>${AI.pdz.length && !wait ? `<button type="button" class="btn small ghost" id="aiDzClr">${esc(at('dzClear'))}</button>` : ''}</div>
    <label class="ai-dzz" id="aiDzZ" tabindex="0"><input type="file" id="aiDzIn" accept="image/*" multiple tabindex="-1"><b>${esc(at('dzDrop'))}</b><span class="btn small">${esc(at('dzPick'))}</span><small>${esc(at('dzHint'))}</small></label>
    <p class="ai-count" id="aiDzSt" aria-live="polite">${wait ? esc(at('dzReading', AI.pdz.length - wait + 1, AI.pdz.length)) : ''}</p>
    ${AI.pdz.length ? `<div class="ai-plist ai-dzl">${AI.pdz.map(aiDzItemHtml).join('')}</div>` : ''}
    ${ready.length > 1 && !wait ? `<div class="ai-qb"><button type="button" class="btn primary" id="aiDzAll">${esc(at('dzAddAll', ready.length))}</button></div>` : ''}
  </section>`;
}
async function aiDzRead(files) {
  files = [...files].filter(f => f && (/^image\//.test(f.type || '') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name || '')));
  if (!files.length) return;
  for (const f of files) AI.pdz.push({id: aiUid(), name: f.name || 'Bild', state: 'wait', file: f});
  aiRedraw();
  if (aiDzBusy) return; aiDzBusy = true;
  try {
    let it;
    while ((it = AI.pdz.find(x => x.state === 'wait'))) {
      await new Promise(r => setTimeout(r, 0));
      try { it.res = HFH.POTREAD ? await HFH.POTREAD.readFile(it.file) : {ok: false, issues: ['noPanel']}; } catch (e) { it.res = {ok: false, issues: ['noPanel']}; }
      it.state = 'done'; delete it.file;
      if (document.querySelector('#aiDzZ')) aiRedraw();
    }
  } finally { aiDzBusy = false; }
}
function aiDzAdd(ids) {
  const st = aiPotStore(); let n = 0;
  for (const it of AI.pdz) {
    if (it.state !== 'done' || (ids && !ids.includes(it.id))) continue;
    const p = aiDzPiece(it.res); if (!p || !it.res.ok) continue;
    if (!ids && aiPieces().some(q => aiDzSame(q, p))) continue;
    st.list.unshift(Object.assign({uid: aiUid(), char: null, lock: false}, p)); it.added = true; n++;
  }
  AI.pdz = AI.pdz.filter(x => !x.added);
  if (n) { save(); toast(n === 1 ? at('dzAdded1') : at('dzAdded', n)); AI.psort = AI.psort || 'lv'; }
  aiRedraw('#aiDzZ');
}
function aiDzEdit(id) {
  const it = AI.pdz.find(x => x.id === id); if (!it) return;
  const p = (it.res && it.res.piece) || {};
  AI.pdraft = {slot: p.slot || 'I', set: p.set || null, lv: p.lv != null ? p.lv : 12, main: p.main, subs: Object.assign({}, p.rolls || {})};
  AI.pdz = AI.pdz.filter(x => x.id !== id);
  aiRedraw(p.set ? '#aiFsave' : '[data-aifs="I"]');
}
function bindAiDrop(root) {
  const z = root.querySelector('#aiDzZ'), inp = root.querySelector('#aiDzIn'); if (!z || !inp) return;
  inp.addEventListener('change', () => { const f = [...inp.files]; inp.value = ''; aiDzRead(f); });
  ['dragenter', 'dragover'].forEach(ev => z.addEventListener(ev, e => { e.preventDefault(); z.classList.add('on'); }));
  ['dragleave', 'dragend'].forEach(ev => z.addEventListener(ev, () => z.classList.remove('on')));
  z.addEventListener('drop', e => { e.preventDefault(); z.classList.remove('on'); if (e.dataTransfer && e.dataTransfer.files) aiDzRead(e.dataTransfer.files); });
  z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
  root.querySelectorAll('[data-dzadd]').forEach(b => b.addEventListener('click', () => aiDzAdd([b.dataset.dzadd])));
  root.querySelectorAll('[data-dzed]').forEach(b => b.addEventListener('click', () => aiDzEdit(b.dataset.dzed)));
  root.querySelectorAll('[data-dzx]').forEach(b => b.addEventListener('click', () => { AI.pdz = AI.pdz.filter(x => x.id !== b.dataset.dzx); aiRedraw('#aiDzZ'); }));
  const all = root.querySelector('#aiDzAll'); if (all) all.addEventListener('click', () => aiDzAdd(null));
  const clr = root.querySelector('#aiDzClr'); if (clr) clr.addEventListener('click', () => { AI.pdz = []; aiRedraw('#aiDzZ'); });
}
// a picture pasted anywhere while the drop field is shown
document.addEventListener('paste', e => {
  if (!document.querySelector('#aiDzZ') || !e.clipboardData || pmPicsOn()) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const f = [...(e.clipboardData.files || [])].filter(x => /^image\//.test(x.type));
  if (f.length) { e.preventDefault(); aiDzRead(f); }
});
function aiPotsHtml() {
  const all = aiPieces();
  const sel = (id, val, opts) => `<select id="${id}">${opts.map(([v, l, raw]) => `<option value="${esc(v)}" ${String(val) === String(v) ? 'selected' : ''} ${raw ? 'data-noi18n' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const filtered = AI.pslot !== 'all' || AI.psets.size || AI.pmain || AI.psubs.length;
  return `<p class="ai-p">${esc(isOwner() ? at('potsIntro', HFH.MY_POTS ? HFH.MY_POTS.date : '–') : at('potsIntroNew'))}</p>
    <p class="ai-sum">${all.length === 1 ? at('potSum1') : at('potSumN', fmt(all.length))}</p>
    ${all.length ? '' : `<p class="ai-none">${esc(at('potsEmpty'))}</p>`}
    ${AI.pdraft ? aiPieceFormHtml(AI.pdraft) : `<div class="ai-qb"><button type="button" class="btn primary" id="aiPadd">${esc(at('addPiece'))}</button><button type="button" class="btn" data-ivgo="pot">${esc(at('ivOpen'))}</button></div>`}
    ${aiDropHtml()}
    <div class="ai-pf">
      <div class="chips" role="group" aria-label="${esc(at('slot'))}">${[['all', at('all')], ...HFH.POT_SLOTS.map(s => [s, s])].map(([v, l]) => aiChip('pslot', v, l, AI.pslot === v)).join('')}</div>
      <div class="pse-sets ai-psets" role="group" aria-label="Sets">${HFH.POT_SETS.map(s => `<button type="button" class="pse-set ${AI.psets.has(s) ? 'on' : ''}" data-aips="${esc(s)}" aria-pressed="${AI.psets.has(s)}" title="${esc(s)}" data-noi18n><img src="${HFH.POTIMG.icon[s] || ''}" alt="" draggable="false"><span>${esc(s)}</span></button>`).join('')}</div>
      ${AI.psets.size ? `<p class="ai-psn" data-noi18n>${esc(HFH.POT_SETS.filter(s => AI.psets.has(s)).join(' · '))}</p>` : ''}
      <div class="ai-pff">
        <label class="field"><span>${esc(at('main'))}</span>${sel('aiPmain', AI.pmain, [['', at('anyMain')], ...AI_MAINS.map(k => [k, POT_STAT_NAME[k], 1])])}</label>
        <label class="field"><span>${esc(at('sort'))}</span>${sel('aiPsort', AI.psort, [['lv', at('sortLv')], ['set', at('sortSet')], ['new', at('sortNew')]])}</label>
      </div>
      <div class="ai-psubf"><span class="apf-l">${esc(at('subs'))}</span>
        <div class="iv-fcs">${AI.psubs.map(k => `<span class="iv-fc"><span data-noi18n>${esc(potKeyName(k))}</span><button type="button" data-aipsx="${k}" aria-label="${esc(at('ivRemove', potKeyName(k)))}">${AI_X}</button></span>`).join('')}<button type="button" class="iv-pick" id="aiPsubs" aria-haspopup="dialog">${esc(at('ivPick'))}</button></div>
        ${AI.psubs.length > 1 ? `<p class="iv-fnote">${esc(at('ivSubHead', Math.min(AI.psubN, AI.psubs.length)))}</p>` : ''}</div>
      ${filtered ? `<div class="ai-qb"><button type="button" class="btn small ghost" id="aiPreset">${esc(at('resetF'))}</button></div>` : ''}
    </div>
    ${AI.psubDlg ? aiSubDlgHtml() : ''}
    <p class="ai-count" id="aiPcount" aria-live="polite"></p>
    <div class="ai-plist" id="aiPlist"></div>
    ${isOwner() ? '' : `<details class="ai-ownd"><summary>${esc(at('ownerQ'))}</summary><div class="ai-ownb">${ownerBoxHtml()}</div></details>`}`;
}
const AI_SUBMAX = 4;
function aiSubDlgHtml() {
  const n = AI.psubs.length, nmax = Math.max(1, n), full = n >= AI_SUBMAX;
  return `<dialog class="iv-dlg iv-dfilter ai-subdlg" id="aiSubDlg" aria-labelledby="aiSubT">
    <div class="iv-dh"><h3 id="aiSubT">${esc(at('subs'))}</h3><button type="button" class="iv-x" id="aiSubX" aria-label="${esc(at('ivClose'))}">${AI_X}</button></div>
    <div class="iv-db">
      <div class="iv-step"><span>${esc(at('ivAtLeast'))}</span><button type="button" id="aiSubNm" aria-label="${esc(at('ivLess'))}" ${AI.psubN <= 1 ? 'disabled' : ''}>−</button><b aria-live="polite">${Math.min(AI.psubN, nmax)}</b><button type="button" id="aiSubNp" aria-label="${esc(at('ivMoreN'))}" ${AI.psubN >= nmax ? 'disabled' : ''}>+</button><span>${esc(at('ivOfThem'))}</span></div>
      <p class="iv-fnote">${esc(at('subMax', AI_SUBMAX, n))}</p>
      <div class="iv-opts two">${IV_SUBS.map(k => { const on = AI.psubs.includes(k), off = full && !on; return `<button type="button" class="iv-opt${on ? ' on' : ''}" data-aipsu="${k}" aria-pressed="${on}" ${off ? 'aria-disabled="true"' : ''}><span data-noi18n>${esc(potKeyName(k))}</span><i class="iv-rad"></i></button>`; }).join('')}</div>
    </div>
    <div class="iv-df"><button type="button" class="btn" id="aiSubClr" ${n ? '' : 'disabled'}>${esc(at('clearAll'))}</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" id="aiSubOk">${esc(at('ivOk'))}</button></div>
  </dialog>`;
}
function bindAiSubDlg(root, done) {
  const dlg = root.querySelector('#aiSubDlg'); if (!dlg) return;
  if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  // the window draws itself again on every tap; the list below follows when it is closed
  const draw = focusSel => { const db = dlg.querySelector('.iv-db'), top = db ? db.scrollTop : 0; dlg.innerHTML = aiSubDlgHtml().replace(/^[\s\S]*?<dialog[^>]*>/, '').replace(/<\/dialog>\s*$/, ''); const nd = dlg.querySelector('.iv-db'); if (nd) nd.scrollTop = top; bind(); const f = focusSel && dlg.querySelector(focusSel); if (f) f.focus(); };
  const fixN = () => { AI.psubN = Math.max(1, Math.min(AI.psubN, Math.max(1, AI.psubs.length))); };
  const bind = () => {
    dlg.querySelectorAll('[data-aipsu]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.aipsu, i = AI.psubs.indexOf(k);
      if (i >= 0) AI.psubs.splice(i, 1); else if (AI.psubs.length < AI_SUBMAX) AI.psubs.push(k); else return;
      fixN(); draw(`[data-aipsu="${k}"]`);
    }));
    const nm = dlg.querySelector('#aiSubNm'); if (nm) nm.addEventListener('click', () => { AI.psubN = Math.max(1, AI.psubN - 1); draw('#aiSubNm'); });
    const np = dlg.querySelector('#aiSubNp'); if (np) np.addEventListener('click', () => { AI.psubN = Math.min(Math.max(1, AI.psubs.length), AI.psubN + 1); draw('#aiSubNp'); });
    const clr = dlg.querySelector('#aiSubClr'); if (clr) clr.addEventListener('click', () => { AI.psubs = []; AI.psubN = 1; draw('#aiSubOk'); });
    const close = () => { AI.psubDlg = false; done(); };
    dlg.querySelector('#aiSubOk').addEventListener('click', close);
    dlg.querySelector('#aiSubX').addEventListener('click', close);
  };
  dlg.addEventListener('cancel', e => { e.preventDefault(); AI.psubDlg = false; done(); });
  dlg.addEventListener('mousedown', e => { if (e.target === dlg) { AI.psubDlg = false; done(); } });
  bind();
}
function bindAiPots(root) {
  const listEl = root.querySelector('#aiPlist'), count = root.querySelector('#aiPcount');
  bindAiDrop(root);
  const draw = () => {
    const {all, list} = aiPotList(), shown = list.slice(0, AI.plim);
    count.textContent = at('shown', fmt(list.length), fmt(all.length));
    listEl.innerHTML = (shown.map(aiPieceHtml).join('') || `<p class="ai-p muted">${esc(at('noPieces'))}</p>`)
      + (list.length > shown.length ? `<button type="button" class="btn ai-more" id="aiPmore">${esc(at('more', fmt(Math.min(40, list.length - shown.length))))}</button>` : '');
    listEl.querySelectorAll('[data-aipd]').forEach(b => b.addEventListener('click', () => { AI.pdel = b.dataset.aipd; draw(); const f = listEl.querySelector(`[data-aipn="${CSS.escape(AI.pdel)}"]`); if (f) f.focus({preventScroll: true}); }));
    listEl.querySelectorAll('[data-aipn]').forEach(b => b.addEventListener('click', () => { const u = AI.pdel; AI.pdel = null; draw(); const f = listEl.querySelector(`[data-aipd="${CSS.escape(u)}"]`); if (f) f.focus({preventScroll: true}); }));
    listEl.querySelectorAll('[data-aipy]').forEach(b => b.addEventListener('click', () => {
      const p = aiDeletePiece(b.dataset.aipy); AI.pdel = null;
      if (p) toast(at('pieceDel'), p.cj != null ? at('pieceDelOn', impName(p.char)) : undefined);
      renderCourt(); aiRedraw('#aiPcount');
    }));
    const mo = listEl.querySelector('#aiPmore'); if (mo) mo.addEventListener('click', () => { const n = AI.plim; AI.plim += 40; draw(); const f = listEl.querySelectorAll('.ai-pc')[n]; const b = f && f.querySelector('button'); if (b) b.focus({preventScroll: true}); });
  };
  const refilter = sel => { AI.plim = 40; AI.pdel = null; aiRedraw(sel); };
  root.querySelectorAll('[data-aig="pslot"]').forEach(b => b.addEventListener('click', () => { AI.pslot = b.dataset.aiv; refilter(`[data-aig="pslot"][data-aiv="${b.dataset.aiv}"]`); }));
  root.querySelectorAll('[data-aips]').forEach(b => b.addEventListener('click', () => { const s = b.dataset.aips; if (AI.psets.has(s)) AI.psets.delete(s); else AI.psets.add(s); refilter(`[data-aips="${CSS.escape(s)}"]`); }));
  [['#aiPmain', 'pmain'], ['#aiPsort', 'psort']].forEach(([id, k]) => { const s = root.querySelector(id); if (s) s.addEventListener('change', e => { AI[k] = e.target.value; refilter(id); }); });
  const rs = root.querySelector('#aiPreset'); if (rs) rs.addEventListener('click', () => { AI.pslot = 'all'; AI.psets = new Set(); AI.pmain = ''; AI.psubs = []; AI.psubN = 1; refilter('#aiPcount'); });
  const ps = root.querySelector('#aiPsubs'); if (ps) ps.addEventListener('click', () => { AI.psubDlg = true; aiRedraw(); });
  root.querySelectorAll('[data-aipsx]').forEach(b => b.addEventListener('click', () => { const i = AI.psubs.indexOf(b.dataset.aipsx); if (i >= 0) AI.psubs.splice(i, 1); AI.psubN = Math.max(1, Math.min(AI.psubN, Math.max(1, AI.psubs.length))); refilter(AI.psubs.length ? '.ai-psubf [data-aipsx]' : '#aiPsubs'); }));
  bindAiSubDlg(root, () => refilter('#aiPsubs'));
  // the form for a new piece
  const pa = root.querySelector('#aiPadd'); if (pa) pa.addEventListener('click', () => { AI.pdraft = {slot: 'I', set: null, lv: 12, subs: {}}; aiRedraw('[data-aifs="I"]'); });
  const ob = root.querySelector('.ai-ownb'); if (ob) bindOwnerBox(ob, () => { const h = $('#aiT'); if (h) h.focus({preventScroll: true}); });
  root.querySelectorAll('[data-ivgo]').forEach(b => b.addEventListener('click', () => { INV.tab = 'pot'; store.set('invTab', 'pot'); setNav('inv', true); const h = $('#ivT'); if (h) h.focus({preventScroll: true}); }));
  const d = AI.pdraft;
  if (d) bindAiForm(root, d, sel => aiRedraw(sel), () => {
    const p = {uid: aiUid(), slot: d.slot, set: d.set, lv: Math.max(0, Math.min(12, +d.lv || 0)), main: potMainOf(d.slot, d), rolls: Object.assign({}, d.subs), char: null, lock: false};
    aiPotStore().list.unshift(p); save(); toast(at('pieceSaved'), `${p.slot} · ${p.set} +${p.lv}`);
    AI.pdraft = {slot: d.slot, set: d.set, lv: 12, main: d.main, subs: {}}; AI.psort = AI.psort || 'lv';
    aiRedraw('#aiFsave');
  }, () => { AI.pdraft = null; aiRedraw('#aiPadd'); });
  draw();
}
// the form for one piece (Team Coach and inventory): d is the draft, re(sel) draws it again and focuses sel,
// onSave(d) when "Teil speichern" is pressed with a set chosen, onCancel() for "Abbrechen"
function bindAiForm(root, d, re, onSave, onCancel) {
  root.querySelector('#aiFx').addEventListener('click', onCancel);
  root.querySelectorAll('[data-aifs]').forEach(b => b.addEventListener('click', () => {
    d.slot = b.dataset.aifs;
    if (HFH.POT_MAIN[d.slot] && d.slot !== 'I') { if (!HFH.POT_MAIN[d.slot].includes(d.main)) d.main = HFH.POT_MAIN[d.slot][0]; } else delete d.main;
    re(`[data-aifs="${d.slot}"]`);
  }));
  root.querySelectorAll('[data-aifset]').forEach(b => b.addEventListener('click', () => { d.set = b.dataset.aifset; if (HFH.POT_MAIN[d.slot] && d.slot !== 'I' && !d.main) d.main = HFH.POT_MAIN[d.slot][0]; re(`[data-aifset="${CSS.escape(d.set)}"]`); }));
  const fm = root.querySelector('#aiFmain'); if (fm) fm.addEventListener('change', e => { d.main = e.target.value; re('#aiFmain'); });
  const fl = root.querySelector('#aiFlv');
  fl.addEventListener('input', e => { const n = root.querySelector('#aiFlvN'); if (n) n.textContent = '+' + e.target.value; });
  fl.addEventListener('change', e => { d.lv = Math.max(0, Math.min(12, +e.target.value || 0)); re('#aiFlv'); });
  root.querySelectorAll('[data-aifk]').forEach(s => s.addEventListener('change', e => { const o = s.dataset.aifk, nk = e.target.value; if (o === nk) return; const x = {}; for (const [k, n] of Object.entries(d.subs)) x[k === o ? nk : k] = n; d.subs = x; re(`[data-aifk="${nk}"]`); }));
  root.querySelectorAll('[data-aifd]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.aifd; d.subs[k] = (d.subs[k] || 0) - 1; if (d.subs[k] <= 0) delete d.subs[k]; re(d.subs[k] ? `[data-aifd="${k}"]` : '#aiFadd'); }));
  root.querySelectorAll('[data-aifi]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.aifi; if (potUsed(d) < potMaxRolls(d.lv) && (d.subs[k] || 0) < 5) d.subs[k] = (d.subs[k] || 0) + 1; re(`[data-aifi="${k}"]`); }));
  const fa = root.querySelector('#aiFadd'); if (fa) fa.addEventListener('click', () => { const k = POT_SUBKEYS.find(o => d.subs[o] == null && o !== (d.set ? potMainKey(d.slot, potMainOf(d.slot, d)) : '')); if (k && potUsed(d) < potMaxRolls(d.lv) && Object.keys(d.subs).length < 4) d.subs[k] = 1; re(`[data-aifk="${k}"]`); });
  root.querySelector('#aiFsave').addEventListener('click', () => { if (d.set) onSave(d); });
}

// ---------------------------------------------------------------- inventory (05.11.2026)
// Players, memories and potentials you own in one place, like the game's inventories. The three tabs write the same
// data as the Team Coach (aiOwn().chars, aiOwn().mems and aiPotStore()), so a change here counts for the Team Coach right
// away, and the other way round. The potentials look like the game's Potential Inventory (looked at in the game on
// 05.11.2026): the players with the potential wheel of the chosen one, slot tabs I to VI, tiles with +level and lock,
// sorting, the filter window (set, main stats on positions II, IV and VI, substats with "contains at least N of them",
// locked or not) with saved filters, and the piece window next to the piece the chosen player wears on that slot.
// the test lab's switch "Eigenes Inventar" on the inventory page and in the Team Coach (only while the test lab is open)
Object.assign(AI_T, {
  labT: ['Testlabor', 'Test lab', 'Labo d’essai', 'Laboratorio'],
  labOwn: ['Eigenes Inventar', 'Own inventory', 'Inventaire propre', 'Inventario propio'],
  labOff: ['Inventar und Team Coach nutzen deinen Account. Teams im Testlabor zählen nicht dazu, auch nicht „Bestes JP-Team“. Was du hier änderst, gilt für deinen Account.',
    'Inventory and Team Coach use your account. Teams in the test lab do not count, not even “Best JP team”. What you change here applies to your account.',
    'L’inventaire et le Team Coach utilisent ton compte. Les équipes du labo d’essai ne comptent pas, même pas « Meilleure équipe JP ». Ce que tu changes ici s’applique à ton compte.',
    'El inventario y el Team Coach usan tu cuenta. Los equipos del laboratorio no cuentan, tampoco «Mejor equipo JP». Lo que cambies aquí se aplica a tu cuenta.'],
  labOn: ['Das Testlabor hat ein eigenes Inventar: Wähle hier aus, was im Testlabor zählt. Teams im Testlabor zählen nicht von selbst dazu, dein Account bleibt unverändert.',
    'The test lab has its own inventory: pick here what counts in the test lab. Teams in the test lab do not count by themselves, your account stays as it is.',
    'Le labo d’essai a son propre inventaire : choisis ici ce qui compte dans le labo. Ses équipes ne comptent pas d’elles-mêmes, ton compte ne change pas.',
    'El laboratorio tiene su propio inventario: elige aquí lo que cuenta en él. Sus equipos no cuentan por sí solos y tu cuenta no cambia.'],
  labCopy: ['Vom Account übernehmen', 'Copy from account', 'Copier depuis le compte', 'Copiar de la cuenta'],
  labCopyQ: ['Das eigene Inventar des Testlabors wird durch das deines Accounts ersetzt.', 'The test lab’s own inventory is replaced by your account’s.', 'L’inventaire propre du labo est remplacé par celui de ton compte.', 'El inventario propio del laboratorio se sustituye por el de tu cuenta.'],
  labCopyY: ['Ja, übernehmen', 'Yes, copy', 'Oui, copier', 'Sí, copiar'],
  labCopied: ['Inventar vom Account übernommen', 'Inventory copied from the account', 'Inventaire copié depuis le compte', 'Inventario copiado de la cuenta'],
  labOnT: ['Eigenes Inventar fürs Testlabor', 'Own inventory for the test lab', 'Inventaire propre pour le labo', 'Inventario propio para el laboratorio'],
  labOnS: ['Start: eine Kopie deines Account-Inventars', 'Start: a copy of your account’s inventory', 'Départ : une copie de l’inventaire de ton compte', 'Inicio: una copia del inventario de tu cuenta'],
  labOffT: ['Testlabor nutzt dein Account-Inventar', 'The test lab uses your account’s inventory', 'Le labo utilise l’inventaire de ton compte', 'El laboratorio usa el inventario de tu cuenta']
});
let labAsk = false; // the page (S.tab) where "Vom Account übernehmen" asks right now
function labInvHtml() {
  if (S.prof !== 'lab') return '';
  const on = labOwnInv();
  return `<div class="labinv${on ? ' on' : ''}">
    <span class="li-ic" aria-hidden="true">${PF_ICON.lab}</span>
    <p class="li-t"><b>${esc(at('labT'))}</b> <span>${esc(at(on ? 'labOn' : 'labOff'))}</span></p>
    <div class="li-r"><span class="li-sw"><span id="labInvL">${esc(at('labOwn'))}</span><button type="button" class="sw${on ? ' on' : ''}" id="labInvSw" role="switch" aria-checked="${on}" aria-labelledby="labInvL"><i></i></button></span>
    ${on && labAsk !== S.tab ? `<button type="button" class="btn small ghost" id="labInvCopy">${esc(at('labCopy'))}</button>` : ''}</div>
    ${on && labAsk === S.tab ? `<div class="li-ask" role="group" aria-label="${esc(at('labCopy'))}"><span>${esc(at('labCopyQ'))}</span><button type="button" class="btn small warnb" id="labInvY">${esc(at('labCopyY'))}</button><button type="button" class="btn small ghost" id="labInvN">${esc(at('cancel'))}</button></div>` : ''}
  </div>`;
}
// redraw(sel): the page draws itself again and focuses sel; the Team Coach's last analysis was for the other inventory
function bindLabInv(root, redraw) {
  const sw = root.querySelector('#labInvSw'); if (!sw) return;
  sw.addEventListener('click', () => {
    const on = !labOwnInv(), first = on && !S.profiles.lab.ownInvInit;
    labAsk = false; labInvSet(on); AI.res = null; redraw('#labInvSw');
    toast(at(on ? 'labOnT' : 'labOffT'), first ? at('labOnS') : '');
  });
  const c = root.querySelector('#labInvCopy'); if (c) c.addEventListener('click', () => { labAsk = S.tab; redraw('#labInvY'); });
  const y = root.querySelector('#labInvY'); if (y) y.addEventListener('click', () => { labAsk = false; labInvCopy(); AI.res = null; save(); redraw('#labInvCopy'); toast(at('labCopied')); });
  const n = root.querySelector('#labInvN'); if (n) n.addEventListener('click', () => { labAsk = false; redraw('#labInvCopy'); });
}
// Screenshots of the game's piece window can be dropped anywhere on the page, pasted or picked (src/potread.js):
// pieces read cleanly are saved right away, the rest waits in a list to check.
Object.assign(AI_T, {
  ivIntro: ['Alles, was du hier einträgst, gilt auch für den Team Coach, und umgekehrt.', 'Everything you enter here also counts for the Team Coach, and the other way round.', 'Tout ce que tu saisis ici compte aussi pour le Team Coach, et inversement.', 'Todo lo que introduces aquí cuenta también para el Team Coach, y al revés.'],
  ivPrev: ['Vorheriger Spieler', 'Previous player', 'Joueur précédent', 'Jugador anterior'], ivNext: ['Nächster Spieler', 'Next player', 'Joueur suivant', 'Jugador siguiente'],
  ivTChars: ['Spieler', 'Players', 'Joueurs', 'Jugadores'], ivTMems: ['Memories', 'Memories', 'Memories', 'Memories'], ivTPots: ['Potentials', 'Potentials', 'Potentiels', 'Potenciales'],
  ivFind: ['Spieler suchen', 'Find a player', 'Chercher un joueur', 'Buscar jugador'],
  ivNoPl: ['Noch keine Spieler. Stell ein Team auf oder markier im Tab „Spieler“, wen du hast.', 'No players yet. Set up a team or mark in the “Players” tab whom you own.', 'Pas encore de joueurs. Compose une équipe ou coche dans l’onglet « Joueurs » ceux que tu as.', 'Aún no hay jugadores. Arma un equipo o marca en la pestaña «Jugadores» los que tienes.'],
  ivWheel: ['Potential-Kreis von {0}', 'Potential circle of {0}', 'Cercle de potentiels de {0}', 'Círculo de potenciales de {0}'],
  ivSlotN: ['Platz {0}', 'Slot {0}', 'Emplacement {0}', 'Ranura {0}'],
  ivTplNote: ['{0} rechnet mit einer Vorlage aus dem Spielerfenster, nicht mit Teilen aus dem Inventar (blass im Kreis).', '{0} uses a template from the player window, not pieces from the inventory (pale in the circle).', '{0} utilise un modèle de la fenêtre du joueur, pas des pièces de l’inventaire (pâles dans le cercle).', '{0} usa una plantilla de la ventana del jugador, no piezas del inventario (pálidas en el círculo).'],
  ivNoPot: ['{0} trägt noch keine Teile. Tipp auf ein Teil und rüste es aus.', '{0} wears no pieces yet. Tap a piece and equip it.', '{0} ne porte encore aucune pièce. Touche une pièce et équipe-la.', '{0} aún no lleva piezas. Toca una pieza y equípala.'],
  ivTotals: ['Summe wie „Stat Buff“ im Spiel', 'Totals like “Stat Buff” in the game', 'Totaux comme « Stat Buff » dans le jeu', 'Totales como «Stat Buff» en el juego'],
  ivOwned: ['Besitz', 'Owned', 'Possédées', 'En posesión'],
  ivAddPics: ['Bilder hinzufügen', 'Add pictures', 'Ajouter des images', 'Añadir imágenes'],
  ivSortLvD: ['Stufe: hoch → niedrig', 'Level: high → low', 'Niveau : haut → bas', 'Nivel: alto → bajo'], ivSortLvA: ['Stufe: niedrig → hoch', 'Level: low → high', 'Niveau : bas → haut', 'Nivel: bajo → alto'],
  ivFilter: ['Filter', 'Filter', 'Filtre', 'Filtro'], ivFilterN: ['Filter ({0})', 'Filter ({0})', 'Filtre ({0})', 'Filtro ({0})'],
  ivDrop: ['Bilder hier loslassen', 'Drop the pictures here', 'Dépose les images ici', 'Suelta las imágenes aquí'],
  ivDropSub: ['Jeder Screenshot eines Teil-Fensters wird gelesen und als Potential gespeichert.', 'Every screenshot of a piece window is read and saved as a potential.', 'Chaque capture d’une fenêtre de pièce est lue et enregistrée comme potentiel.', 'Cada captura de una ventana de pieza se lee y se guarda como potencial.'],
  ivDropHint: ['Screenshots des Teil-Fensters aus dem Spiel einfach auf die Seite ziehen oder mit Strg+V einfügen. Sauber gelesene Teile werden sofort gespeichert.', 'Just drag screenshots of the game’s piece window onto the page or paste them with Ctrl+V. Pieces read cleanly are saved right away.', 'Fais glisser des captures de la fenêtre de pièce du jeu sur la page ou colle-les avec Ctrl+V. Les pièces bien lues sont enregistrées tout de suite.', 'Arrastra capturas de la ventana de pieza del juego a la página o pégalas con Ctrl+V. Las piezas bien leídas se guardan al momento.'],
  ivEmpty: ['Noch keine Teile. Zieh Screenshots der Teil-Fenster aus dem Spiel hierher oder trag ein Teil von Hand ein.', 'No pieces yet. Drag screenshots of the game’s piece windows here or enter a piece by hand.', 'Pas encore de pièces. Fais glisser ici des captures des fenêtres de pièce du jeu ou saisis une pièce à la main.', 'Aún no hay piezas. Arrastra aquí capturas de las ventanas de pieza del juego o introduce una pieza a mano.'],
  ivEq: ['Ausgerüstet', 'Equipped', 'Équipée', 'Equipada'], ivWears: ['{0} trägt jetzt', '{0} wears now', '{0} porte maintenant', '{0} lleva ahora'],
  ivWearsTpl: ['{0} trägt jetzt (Vorlage)', '{0} wears now (template)', '{0} porte maintenant (modèle)', '{0} lleva ahora (plantilla)'],
  ivOnP: ['An {0}', 'On {0}', 'Sur {0}', 'En {0}'], ivInInv: ['Im Inventar', 'In the inventory', 'Dans l’inventaire', 'En el inventario'],
  ivSetEff: ['Set-Effekt', 'Set effect', 'Effet de set', 'Efecto de set'], iv2p: ['2 Teile', '2 pieces', '2 pièces', '2 piezas'], iv4p: ['4 Teile', '4 pieces', '4 pièces', '4 piezas'],
  ivWith: ['{0} hätte damit {1}× {2}.', 'With it {0} would have {1}× {2}.', 'Avec elle, {0} aurait {1}× {2}.', 'Con ella {0} tendría {1}× {2}.'],
  ivHas: ['{0} hat {1}× {2}.', '{0} has {1}× {2}.', '{0} a {1}× {2}.', '{0} tiene {1}× {2}.'],
  ivEquip: ['An {0} ausrüsten', 'Equip on {0}', 'Équiper sur {0}', 'Equipar en {0}'],
  ivEquipNo: ['Wähl in der Spielerliste einen Spieler, um das Teil auszurüsten.', 'Pick a player in the player list to equip the piece.', 'Choisis un joueur dans la liste pour équiper la pièce.', 'Elige un jugador en la lista para equipar la pieza.'],
  ivUnequip: ['Ablegen', 'Unequip', 'Retirer', 'Quitar'], ivLock: ['Sperren', 'Lock', 'Verrouiller', 'Bloquear'], ivUnlock: ['Entsperren', 'Unlock', 'Déverrouiller', 'Desbloquear'],
  ivLockedTag: ['Gesperrt', 'Locked', 'Verrouillée', 'Bloqueada'], ivDel: ['Löschen', 'Delete', 'Supprimer', 'Eliminar'],
  ivNoDel: ['Gesperrte Teile lassen sich nicht löschen.', 'Locked pieces cannot be deleted.', 'Les pièces verrouillées ne peuvent pas être supprimées.', 'Las piezas bloqueadas no se pueden eliminar.'],
  ivClose: ['Schließen', 'Close', 'Fermer', 'Cerrar'],
  ivTplAsk: ['{0} rechnet zurzeit mit einer Vorlage. Sollen die anderen Plätze aus der Vorlage bleiben?', '{0} currently uses a template. Should the other slots keep the template’s pieces?', '{0} utilise pour l’instant un modèle. Les autres emplacements gardent-ils les pièces du modèle ?', '{0} usa ahora una plantilla. ¿Mantienen las otras ranuras las piezas de la plantilla?'],
  ivKeep: ['Ja, Rest behalten', 'Yes, keep the rest', 'Oui, garder le reste', 'Sí, mantener el resto'], ivOnly: ['Nein, nur echte Teile', 'No, real pieces only', 'Non, seulement les vraies pièces', 'No, solo piezas reales'],
  ivDoneEq: ['{0} an {1} ausgerüstet', '{0} equipped on {1}', '{0} équipée sur {1}', '{0} equipada en {1}'],
  ivBack1: ['{0} ist zurück im Inventar', '{0} is back in the inventory', '{0} est de retour dans l’inventaire', '{0} vuelve al inventario'],
  ivFrom: ['von {0} genommen', 'taken from {0}', 'prise à {0}', 'quitada a {0}'],
  ivDoneOff: ['{0} abgelegt', '{0} unequipped', '{0} retirée', '{0} quitada'],
  ivDoneLock: ['Teil gesperrt', 'Piece locked', 'Pièce verrouillée', 'Pieza bloqueada'], ivDoneUnlock: ['Teil entsperrt', 'Piece unlocked', 'Pièce déverrouillée', 'Pieza desbloqueada'],
  ivEditT: ['Teil bearbeiten', 'Edit piece', 'Modifier la pièce', 'Editar pieza'],
  ivMoved: ['Anderer Platz: Das Teil liegt jetzt im Inventar.', 'Other slot: the piece is in the inventory now.', 'Autre emplacement : la pièce est maintenant dans l’inventaire.', 'Otra ranura: la pieza está ahora en el inventario.'],
  ivFSet: ['Set', 'Set', 'Set', 'Set'], ivFMain: ['Hauptwerte', 'Main stats', 'Stats principales', 'Estadísticas principales'],
  ivFStatus: ['Status', 'Status', 'Statut', 'Estado'], ivFWho: ['Träger', 'Wearer', 'Porteur', 'Portador'],
  ivPick: ['+ Auswählen', '+ Select', '+ Choisir', '+ Elegir'], ivRemove: ['{0} entfernen', 'Remove {0}', 'Retirer {0}', 'Quitar {0}'],
  ivAtLeast: ['Enthält mindestens', 'Contains at least', 'Contient au moins', 'Contiene al menos'], ivOfThem: ['davon', 'of them', 'd’entre elles', 'de ellas'],
  ivLess: ['Eins weniger', 'One less', 'Un de moins', 'Uno menos'], ivMoreN: ['Eins mehr', 'One more', 'Un de plus', 'Uno más'],
  ivSubHead: ['Enthält mindestens {0} der folgenden', 'Contains at least {0} of the following', 'Contient au moins {0} des suivantes', 'Contiene al menos {0} de las siguientes'],
  ivStLocked: ['Gesperrt', 'Locked', 'Verrouillées', 'Bloqueadas'], ivStFree: ['Nicht gesperrt', 'Unlocked', 'Non verrouillées', 'Sin bloquear'],
  ivReset: ['Zurücksetzen', 'Reset', 'Réinitialiser', 'Restablecer'], ivPresets: ['Gespeicherte Filter', 'Saved filters', 'Filtres enregistrés', 'Filtros guardados'],
  ivSaveF: ['Speichern', 'Save', 'Enregistrer', 'Guardar'], ivOk: ['OK', 'OK', 'OK', 'Aceptar'], ivBack: ['Zurück', 'Back', 'Retour', 'Volver'],
  ivPos: ['Position {0}', 'Position {0}', 'Position {0}', 'Posición {0}'], ivSel: ['Ausgewählt: {0}', 'Selected: {0}', 'Sélection : {0}', 'Seleccionados: {0}'],
  ivFixed: ['Die Plätze I, III und V haben feste Hauptwerte (I vom Set, III Serve, V Receive).', 'Slots I, III and V have fixed main stats (I from the set, III Serve, V Receive).', 'Les emplacements I, III et V ont des stats principales fixes (I selon le set, III Serve, V Receive).', 'Las ranuras I, III y V tienen estadísticas principales fijas (I según el set, III Serve, V Receive).'],
  ivPName: ['Name des Filters', 'Filter name', 'Nom du filtre', 'Nombre del filtro'],
  ivPNone: ['Noch keine gespeicherten Filter. Stell einen Filter ein und tipp auf „Speichern“.', 'No saved filters yet. Set up a filter and tap “Save”.', 'Pas encore de filtre enregistré. Règle un filtre et appuie sur « Enregistrer ».', 'Aún no hay filtros guardados. Configura un filtro y pulsa «Guardar».'],
  ivApply: ['Anwenden', 'Apply', 'Appliquer', 'Aplicar'],
  ivPSaved: ['Filter „{0}“ gespeichert', 'Filter “{0}” saved', 'Filtre « {0} » enregistré', 'Filtro «{0}» guardado'], ivPDel: ['Filter „{0}“ gelöscht', 'Filter “{0}” deleted', 'Filtre « {0} » supprimé', 'Filtro «{0}» eliminado'],
  ivPDef: ['Filter {0}', 'Filter {0}', 'Filtre {0}', 'Filtro {0}'], ivNoF: ['kein Filter', 'no filter', 'aucun filtre', 'ningún filtro'],
  ivImp: ['Aus Screenshots', 'From screenshots', 'Depuis des captures', 'Desde capturas'], ivSaved: ['Gespeichert', 'Saved', 'Enregistrée', 'Guardada'],
  ivShow: ['Ansehen', 'View', 'Voir', 'Ver'], ivAnyway: ['Trotzdem speichern', 'Save anyway', 'Enregistrer quand même', 'Guardar igualmente'],
  ivCheckIt: ['Prüfen und speichern', 'Check and save', 'Vérifier et enregistrer', 'Revisar y guardar'], ivByHand: ['Selbst eintragen', 'Enter by hand', 'Saisir à la main', 'Introducir a mano'],
  ivToCheck: ['{0} zum Prüfen', '{0} to check', '{0} à vérifier', '{0} por revisar'],
  ivNoImg: ['Das sind keine Bilder.', 'Those are not pictures.', 'Ce ne sont pas des images.', 'Eso no son imágenes.'],
  ivNewB: ['Neu', 'New', 'Nouv.', 'Nueva'],
  ivOpen: ['Im Potential-Inventar öffnen', 'Open in the Potential Inventory', 'Ouvrir dans l’inventaire de potentiels', 'Abrir en el inventario de potenciales'],
  // everything off at once (invClearHtml)
  clrAll: ['Alle Potentials des Teams ablegen', 'Unequip the whole team’s potentials', 'Retirer tous les potentiels de l’équipe', 'Quitar todos los potenciales del equipo'],
  clrAsk: ['{0} von {1} ablegen?', 'Unequip {0} from {1}?', 'Retirer {0} à {1} ?', '¿Quitar {0} a {1}?'],
  clrDone: ['Abgelegt: {0}', 'Unequipped: {0}', 'Retiré : {0}', 'Quitado: {0}'], clrUndo: ['Rückgängig', 'Undo', 'Annuler', 'Deshacer'],
  clrP1: ['1 Teil', '1 piece', '1 pièce', '1 pieza'], clrPn: ['{0} Teile', '{0} pieces', '{0} pièces', '{0} piezas'],
  clrC1: ['1 Spieler', '1 player', '1 joueur', '1 jugador'], clrCn: ['{0} Spielern', '{0} players', '{0} joueurs', '{0} jugadores']
});
const IV_SETS = ['Assist Receive', 'Supreme Receive', 'Forceful Guard', 'Precise Serve', 'Precise Set', 'Power Vibe', 'Power Rise', 'Rapid Quick Attack', 'Sharp Sense', 'Precise Block', 'Block Movement', 'Morale Surge', 'Awareness EnH.', 'Setter Dump', 'Status EnH.'];
const IV_SET_NAME = {'Status EnH.': 'Status Enhancement', 'Awareness EnH.': 'Awareness Enhancement'};
const ivSetName = s => IV_SET_NAME[s] || s;
// the game's one-line descriptions of the sets (filter window, short list)
const IV_SET_DESC = {'Assist Receive': 'Enhanced Spike', 'Supreme Receive': 'Enhanced Receive', 'Forceful Guard': 'Defensive Critical enhances power', 'Precise Serve': 'Enhanced Serve',
  'Precise Set': 'Enhanced Set', 'Power Vibe': 'Enhanced Power Spike', 'Power Rise': 'Enhanced Power Spike', 'Rapid Quick Attack': 'Increases Quick Attack stat', 'Sharp Sense': 'Enhanced Quick Spike',
  'Precise Block': 'Increases Block stat', 'Block Movement': 'Enhanced Block', 'Morale Surge': 'Enhance offense during [Team Morale Awakening]', 'Awareness EnH.': 'Enhance awareness upon deployment',
  'Setter Dump': 'Enhance Setter Dump', 'Status EnH.': 'Stamina enhances offense'};
// main stats per position and substats in the game's order
const IV_MAINS = {II: ['Quick', 'Power', 'Set', 'Serve', 'Awareness', 'Strength'], IV: ['Block', 'Receive', 'Save', 'Reflex', 'Spirit'], VI: ['Quick', 'Power', 'Set', 'Block', 'Receive', 'Serve', 'Save', 'AtkTech', 'DefTech']};
const IV_SUBS = ['QuickFlat', 'QuickPct', 'PowerFlat', 'PowerPct', 'SetFlat', 'SetPct', 'BlockFlat', 'BlockPct', 'ReceiveFlat', 'ReceivePct', 'ServeFlat', 'ServePct', 'SaveFlat', 'SavePct', 'Awareness', 'Strength', 'AtkTech', 'Reflex', 'Spirit', 'DefTech'];
const IV_LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
const IV_UNLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 7.7-1.5"/></svg>';
const IV_PIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 3.5 3 3-2.5L20 17"/></svg>';
const IV_FILT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const IV_SORT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M5 16l3 3 3-3M16 19V5M13 8l3-3 3 3"/></svg>';
//~X_UI.88
const IV_SORTS = () => [['lvD', at('ivSortLvD')], ['lvA', at('ivSortLvA')], ['set', at('sortSet')], ['new', at('sortNew')]];
//~X_UI.89
// the potential pictures once as CSS classes, so a page of tiles does not repeat the image data
let ivCssEl = null;
function invCss() {
  const I = HFH.POTIMG; if (ivCssEl || !I) return;
  const u = s => `url("${s}")`, r = [`.ivx-outer{background-image:${u(I.outer)}}`, `.ivx-ssr{background-image:${u(I.ssr)}}`, `.ivx-empty{background-image:${u(I.empty)}}`,
    `.ivx-ring{background-image:${u(I.ring)}}`, `.ivx-ball{background-image:${u(I.ball)}}`, `.ivx-man{background-image:${u(I.man)}}`];
  I.f.forEach((s, j) => r.push(`.ivx-f${j}{background-image:${u(s)}}`));
  I.num.forEach((s, j) => r.push(`.ivx-n${j}{background-image:${u(s)}}`));
  HFH.POT_SETS.forEach((s, i) => { if (I.icon[s]) r.push(`.ivs${i}{background-image:${u(I.icon[s])}}`); });
  ivCssEl = document.createElement('style'); ivCssEl.textContent = r.join('\n'); document.head.appendChild(ivCssEl);
}
const ivIc = s => 'ivs' + HFH.POT_SETS.indexOf(s);
const invChar = id => teamMembers(invTeam()).find(m => m.id === id) || invRoster()[id] || null;
const ivPc = p => ({set: p.set, lv: p.lv, main: p.main, subs: p.rolls || {}});
const ivLabel = p => `${ivSetName(p.set)} ${p.slot} +${p.lv}`;
// the players: the team first (positions, libero, bench), then everyone you own or who wears pieces, the most pieces first
function invChars(all) {
  const cnt = new Map(); all.forEach(p => { if (p.char) cnt.set(p.char, (cnt.get(p.char) || 0) + 1); });
  const team = teamMembers(invTeam()).map(p => p.id).filter(id => ch(id)), seen = new Set(team);
  const rest = [...new Set([...aiOwnChars(), ...cnt.keys(), ...Object.keys(invRoster()).map(Number)])].filter(id => !seen.has(id) && ch(id) && inVer(id));
  rest.sort((a, b) => ((cnt.get(b) || 0) - (cnt.get(a) || 0)) || (RAR_ORDER[ch(a).rarity] - RAR_ORDER[ch(b).rarity]) || ch(a).name.localeCompare(ch(b).name));
  return {ids: [...team, ...rest], cnt, team: new Set(team)};
}
const invCur = ids => INV.char != null && ids.includes(+INV.char) ? +INV.char : ids.length ? ids[0] : null;
// filters like in the game; main stats count per position: "II Quick Attack %" keeps every piece of the other positions
function invMatch(p, f) {
  if (f.sets.length && !f.sets.includes(p.set)) return false;
  const ms = f.mains.filter(k => k.split(':')[0] === p.slot);
  if (ms.length && !ms.includes(p.slot + ':' + aiPieceMain(p))) return false;
  if (f.subs.length) { const r = p.rolls || {}; if (f.subs.filter(k => r[k]).length < Math.min(f.subN, f.subs.length)) return false; }
  if (f.lock === 'locked' ? !p.lock : f.lock === 'free' ? !!p.lock : false) return false;
  if (f.where === 'inv' ? !!p.char : f.where === 'eq' ? !p.char : false) return false;
  return !f.who || p.char === +f.who;
}
const invFN = f => f.sets.length + f.mains.length + f.subs.length + (f.lock !== 'all') + (f.where !== 'all') + (f.who ? 1 : 0);
function invSorted(list) {
  const SO = HFH.POT_SLOTS, so = (a, b) => SO.indexOf(a.slot) - SO.indexOf(b.slot), se = (a, b) => IV_SETS.indexOf(a.set) - IV_SETS.indexOf(b.set);
  if (INV.sort === 'lvD') list.sort((a, b) => (b.lv - a.lv) || so(a, b) || se(a, b));
  else if (INV.sort === 'lvA') list.sort((a, b) => (a.lv - b.lv) || so(a, b) || se(a, b));
  else if (INV.sort === 'set') list.sort((a, b) => se(a, b) || so(a, b) || (b.lv - a.lv));
  return list; // 'new': the stored order, new pieces come first
}
function invFSum(f) {
  const out = [];
  if (f.sets.length) out.push(f.sets.map(ivSetName).join(', '));
  if (f.mains.length) out.push(f.mains.map(k => { const [s, st] = k.split(':'); return s + ' ' + potKeyName(potMainKey(s, st)); }).join(', '));
  if (f.subs.length) out.push('≥ ' + Math.min(f.subN, f.subs.length) + ': ' + f.subs.map(potKeyName).join(', '));
  if (f.lock !== 'all') out.push(at(f.lock === 'locked' ? 'ivStLocked' : 'ivStFree'));
  if (f.where !== 'all') out.push(at(f.where === 'inv' ? 'whereInv' : 'whereEq'));
  if (f.who) out.push(impName(+f.who));
  return out.join(' · ') || at('ivNoF');
}
const invPresets = () => { const v = store.get('invPresets', []); return Array.isArray(v) ? v.filter(x => x && typeof x.name === 'string' && x.f) : []; };

// ------- equip, unequip, lock, edit: the same pieces the Team Coach uses
// Equip like in the game: what the player wore on that slot goes back into the inventory, the piece leaves the
// inventory or the player who wore it. A player who is not set up keeps his pieces in the inventory list (like the
// scan); a set-up player gets them as his circle. mode 'keep': a player who uses a template keeps its other slots.
function invEquip(uid, id, mode) {
  const all = aiPieces(), piece = all.find(p => p.uid === uid); if (!piece || id == null) return null;
  const st = aiPotStore(), from = piece.char && piece.char !== id ? piece.char : null;
  const mine = all.filter(p => p.char === id && p.uid !== uid), out = mine.find(p => p.slot === piece.slot) || null, pl = invChar(id);
  if (!pl) {
    if (out) { const x = st.list.find(q => q.uid === out.uid); if (x) x.char = null; }
    if (piece.cj != null) { aiEditChar(piece.char, q => aiCircleDrop(q, piece)); aiPutStored(Object.assign(aiStored(piece), {char: id})); }
    else { const x = st.list.find(q => q.uid === piece.uid); if (x) x.char = id; }
  } else {
    const pieces = [...mine.filter(p => p.slot !== piece.slot), piece];
    const tpl = mode === 'keep' && !mine.length && !aiCircleOwn(pl) ? potSlots(pl) : null;
    aiMovePieces(id, pieces);
    let pot;
    if (tpl) {
      tpl[HFH.POT_SLOTS.indexOf(piece.slot)] = aiToCircle(piece);
      const r = potCalc(tpl); pot = {set4: r.set4, set2: r.set2, sets: r.sets, buff: r.buff, slots: tpl.map(x => x && x.set ? x : null), src: 'circle', own: true};
    } else pot = aiPotOf(pieces);
    aiEditChar(id, q => { q.pot = pot; delete q.fresh; });
  }
  save();
  return {out, from};
}
function invUnequip(uid) {
  const p = aiPieces().find(x => x.uid === uid); if (!p || !p.char) return null;
  if (p.cj != null) { aiEditChar(p.char, q => aiCircleDrop(q, p)); aiPutStored(aiStored(p)); }
  else { const x = aiPotStore().list.find(q => q.uid === uid); if (x) x.char = null; }
  save(); return p;
}
// "Alle Potentials ablegen" (23.12.2026, hub only; 06.11.2026, the user: "mach auch einen knopf wo man alle potentials entfernen kann",
// "ich meinte nur ablegen", "und nur das aktuelle team"), here and in the Potential-Rechner: every piece of the open team's players (court,
// libero, bench) goes back into the inventory, everybody else keeps his. Nothing is deleted. The question and "Rückgängig" stand in the page:
// browser dialogs are blocked in the published page and a toast is gone after two seconds. Going back works until the pieces change again.
const IV_CLR = {ask: false, undo: null};
function invTeamGear() {
  const ids = new Set(invNoMove() ? [] : teamMembers(invTeam()).map(p => p.id)), who = p => ids.has(p.char) ? p.char : ids.has(p.real) ? p.real : null;
  const l = aiPieces().filter(who); return {ids, l, n: l.length, m: new Set(l.map(who)).size};
}
// the pieces of the open team (or the roster) as they are now
const invPotOf = id => ((teamMembers(invTeam()).find(p => p.id === id) || S.roster[id] || {}).pot) || null;
function invUnequipTeam() {
  const g = invTeamGear(), st = aiPotStore(), circ = [...new Set(g.l.filter(p => p.cj != null).map(p => p.char))];
  const u = {n: g.n, prof: S.prof, moved: [], put: [], pots: circ.map(id => ({id, was: clone(invPotOf(id))}))};
  for (const p of g.l) {
    const q = st.list.find(x => x.uid === p.uid), keep = q && q.char && !g.ids.has(q.char) ? q.char : null; // per tab: planned here, worn in the game by somebody outside the team
    if (p.cj != null) { const n = Object.assign(aiStored(p), {char: keep}); u.put.push({uid: n.uid, was: clone(st.list.find(x => x.uid === n.uid) || null), now: clone(n)}); aiEditChar(p.char, pl => aiCircleDrop(pl, p)); aiPutStored(n); }
    else if (q) { u.moved.push({uid: q.uid, was: q.char || null, now: keep}); q.char = keep; }
  }
  save(); for (const x of u.pots) x.now = clone(invPotOf(x.id)); IV_CLR.undo = u;
}
// only as long as the pieces it moved are where it put them; what was changed on other pieces and players meanwhile stays
const invUndoCan = u => { const L = new Map(aiPotStore().list.map(q => [q.uid, q])); return !!u && u.prof === S.prof && u.moved.every(x => L.has(x.uid) && (L.get(x.uid).char || null) === x.now) && u.put.every(x => aiSame(L.get(x.uid), x.now)) && u.pots.every(x => aiSame(invPotOf(x.id), x.now)); };
function invUnequipUndo() {
  const u = IV_CLR.undo; IV_CLR.undo = null; if (!invUndoCan(u)) return;
  const L = aiPotStore().list; for (const x of u.moved) L.find(q => q.uid === x.uid).char = x.was; for (const x of u.put) aiPutBack(L, x.uid, x.was);
  for (const x of u.pots) aiEditChar(x.id, q => { q.pot = x.was; });
  save();
}
function invClearHtml() {
  const btn = (k, t, cls) => `<button type="button" class="btn small${cls || ''}" data-ivclr="${k}">${esc(at(t))}</button>`, w = (n, one, many) => n === 1 ? at(one) : at(many, fmt(n));
  if (invUndoCan(IV_CLR.undo)) return `<div class="iv-clr" data-noi18n><span role="status">${esc(at('clrDone', w(IV_CLR.undo.n, 'clrP1', 'clrPn')))}</span>${btn('undo', 'clrUndo')}</div>`;
  const g = invTeamGear(); if (!g.n) { IV_CLR.ask = false; return ''; }
  return `<div class="iv-clr" data-noi18n>${IV_CLR.ask ? `<span role="status">${esc(at('clrAsk', w(g.n, 'clrP1', 'clrPn'), w(g.m, 'clrC1', 'clrCn')))}</span>${btn('yes', 'ivUnequip', ' primary')}${btn('no', 'cancel', ' ghost')}` : btn('ask', 'clrAll', ' ghost')}</div>`;
}
// redraw(moved): draws the page again, moved = pieces changed their place
function bindInvClear(root, redraw) {
  root.querySelectorAll('[data-ivclr]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.ivclr, moved = k === 'yes' || k === 'undo'; IV_CLR.ask = k === 'ask';
    if (k === 'yes') invUnequipTeam(); else if (k === 'undo') invUnequipUndo();
    if (moved) renderCourt();
    redraw(moved); const f = document.querySelector(`[data-ivclr="${{ask: 'yes', yes: 'undo'}[k] || 'ask'}"]`); if (f) f.focus({preventScroll: true});
  }));
}
// lock or unlock; returns the piece's uid (a circle piece without one gets one)
function invLock(uid) {
  const p = aiPieces().find(x => x.uid === uid); if (!p) return uid;
  let nu = uid;
  if (p.cj != null) aiEditChar(p.char, q => { const pc = q.pot && q.pot.slots && q.pot.slots[p.cj]; if (pc) { if (!pc.uid) pc.uid = nu = aiUid(); pc.lock = !p.lock; } });
  else { const x = aiPotStore().list.find(q => q.uid === uid); if (x) x.lock = !x.lock; }
  save(); return nu;
}
// save the form: a new piece into the inventory, or new values for a piece (a worn piece moved to another slot goes
// back into the inventory). Returns the uid.
function invSaveForm(d) {
  const np = {slot: d.slot, set: d.set, lv: Math.max(0, Math.min(12, +d.lv || 0)), main: potMainOf(d.slot, d), rolls: Object.assign({}, d.subs)};
  const old = d.uid ? aiPieces().find(x => x.uid === d.uid) : null;
  let uid;
  if (!old) { const p = Object.assign({uid: aiUid(), char: null, lock: false}, np); aiPotStore().list.unshift(p); INV.fresh.add(p.uid); uid = p.uid; }
  else if (old.cj != null) {
    if (np.slot !== old.slot) { aiEditChar(old.char, q => aiCircleDrop(q, old)); uid = aiPutStored(Object.assign(aiStored(old), np, {char: null})).uid; toast(at('ivMoved')); }
    else aiEditChar(old.char, q => { const sl = potSlots(q), pc = aiToCircle(Object.assign({}, old, np)); uid = pc.uid; sl[old.cj] = pc; potCommit(q, sl); if (q.pot) q.pot.own = true; });
  } else {
    const x = aiPotStore().list.find(q => q.uid === old.uid);
    if (x) { if (x.char && np.slot !== x.slot) { x.char = null; toast(at('ivMoved')); } Object.assign(x, np); }
    uid = old.uid;
  }
  save(); return uid;
}

// ------- the page
function invHtml() {
  invCss();
  const tabs = [['chars', at('ivTChars')], ['mems', at('ivTMems')], ['pot', at('ivTPots')]];
  const body = INV.tab === 'chars' ? `<div class="ai iv-ai">${aiCharsHtml()}</div>` : INV.tab === 'mems' ? `<div class="ai iv-ai">${aiMemsHtml()}</div>` : invPotHtml();
  return `<div class="iv" data-ivt="${INV.tab}">
    <div class="iv-h"><h2 id="ivT" tabindex="-1">${esc(at('inv'))}</h2><p class="hint basic">${esc(at('ivIntro'))}</p>${labInvHtml()}</div>
    <div class="iv-tabs" role="tablist" aria-label="${esc(at('inv'))}">${tabs.map(([k, l]) => `<button type="button" role="tab" id="ivTab-${k}" aria-selected="${INV.tab === k}" aria-controls="ivPanel" tabindex="${INV.tab === k ? 0 : -1}" data-ivtab="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="iv-panel" id="ivPanel" role="tabpanel" aria-labelledby="ivTab-${INV.tab}">${body}</div>
  </div>`;
}
function invPotHtml() {
  const all = aiPieces(), {ids, cnt, team} = invChars(all), cur = invCur(ids);
  const list = invSorted(all.filter(p => (INV.slot === 'all' || p.slot === INV.slot) && invMatch(p, INV.f)));
  const shown = list.slice(0, INV.lim), nF = invFN(INV.f), filtered = nF || INV.slot !== 'all', sortL = (IV_SORTS().find(([v]) => v === INV.sort) || ['', ''])[1];
  const q = INV.q.trim().toLowerCase();
  const pl = ids.map(id => {
    const c = ch(id), n = cnt.get(id) || 0, on = id === cur, hide = q && !(c.name + ' ' + HFH.shortName(c.name)).toLowerCase().includes(q);
    return `<button type="button" class="iv-pi${on ? ' on' : ''}" data-ivc="${id}" data-ivn="${esc((c.name + ' ' + HFH.shortName(c.name)).toLowerCase())}" aria-pressed="${on}" style="--rc:${ROLE_COL[c.pos]}" ${hide ? 'hidden' : ''}>
      <span class="rh">${HFH.ART.head(c)}</span><span class="iv-pn"><b data-noi18n>${esc(HFH.shortName(c.name))}</b><small><span data-noi18n>${c.rarity} · ${c.pos}</span>${team.has(id) ? ` · ${esc(at('inTeam'))}` : ''}</small></span><span class="iv-pc${n === 6 ? ' full' : ''}">${n}/6</span></button>`;
  }).join('');
  const tiles = shown.map(p => invTileHtml(p, INV.slot === 'all')).join('');
  return `<div class="iv-pot">
    <section class="iv-pl" aria-label="${esc(at('ivTChars'))}">
      ${ids.length > 6 ? `<input class="pk-q iv-q" id="ivQ" type="search" placeholder="${esc(at('ivFind'))}" value="${esc(INV.q)}" aria-label="${esc(at('ivFind'))}" autocomplete="off">` : ''}
      <div class="iv-pll${pl ? '' : ' empty'}">${pl || `<p class="ai-p muted">${esc(at('ivNoPl'))}</p>`}</div>
      ${invClearHtml()}
    </section>
    <div class="iv-rc">
    ${invWheelHtml(cur, all, ids.length > 1)}
    <section class="iv-inv" aria-label="${esc(at('ivTPots'))}">
      <div class="iv-stabs" role="group" aria-label="${esc(at('slot'))}">${[['all', at('all')], ...HFH.POT_SLOTS.map(s => [s, s])].map(([v, l]) => `<button type="button" class="iv-st${INV.slot === v ? ' on' : ''}" data-ivs="${v}" aria-pressed="${INV.slot === v}">${esc(l)}</button>`).join('')}</div>
      ${invTrayHtml()}
      <p class="iv-cnt" aria-live="polite">${filtered ? esc(at('shown', fmt(list.length), fmt(all.length))) : ''}</p>
      ${all.length ? (tiles ? `<div class="iv-grid">${tiles}</div>` : `<p class="ai-p muted">${esc(at('noPieces'))}</p>`) : `<p class="iv-empty">${esc(at('ivEmpty'))}</p>`}
      ${list.length > shown.length ? `<button type="button" class="btn iv-more" id="ivMore">${esc(at('more', fmt(Math.min(60, list.length - shown.length))))}</button>` : ''}
      <p class="hint basic iv-dh">${esc(at('ivDropHint'))}</p>
      <div class="iv-bar">
        <button type="button" class="iv-b" id="ivPics">${IV_PIC}<span>${esc(at('ivAddPics'))}</span></button>
        <button type="button" class="iv-b alt" id="ivAdd"><span>${esc(at('addPiece'))}</span></button>
        <span class="iv-own"><small>${esc(at('ivOwned'))}</small><b>${fmt(all.length)}</b></span>
        <div class="iv-sortw"><button type="button" class="iv-b alt iv-sb" id="ivSortB" aria-haspopup="true" aria-expanded="false" aria-controls="ivSortM" aria-label="${esc(at('sort') + ': ' + sortL)}" title="${esc(at('sort') + ': ' + sortL)}">${IV_SORT}</button>
          <div class="iv-smenu" id="ivSortM" role="menu" aria-label="${esc(at('sort'))}" hidden>${IV_SORTS().map(([v, l]) => `<button type="button" role="menuitemradio" aria-checked="${INV.sort === v}" data-ivso="${v}" tabindex="-1">${esc(l)}</button>`).join('')}</div></div>
        <button type="button" class="iv-b${nF ? ' on' : ''}" id="ivFbtn">${IV_FILT}<span>${esc(nF ? at('ivFilterN', nF) : at('ivFilter'))}</span></button>
      </div>
      <input type="file" id="ivFile" accept="image/*" multiple hidden>
    </section>
    </div>
    ${INV.dlg ? invDlgHtml(all, cur) : ''}
  </div>`;
}
function invTileHtml(p, showSlot) {
  const c = p.char && ch(p.char), sel = INV.sel === p.uid, fresh = INV.fresh.has(p.uid);
  const lab = `${ivLabel(p)}${p.lock ? ', ' + at('ivLockedTag') : ''}${c ? ', ' + at('ivOnP', HFH.shortName(c.name)) : ''}`;
  return `<button type="button" class="iv-t${sel ? ' sel' : ''}${c ? ' eq' : ''}" data-ivp="${esc(p.uid)}" aria-label="${esc(lab)}" title="${esc(lab)}">
    <i class="iv-ball ivx-ssr"></i><i class="iv-fig ${ivIc(p.set)}"></i><i class="iv-ring ivx-f0"></i>
    <span class="iv-lv">+${p.lv}</span>${p.lock ? `<span class="iv-lk">${IV_LOCK}</span>` : ''}${fresh ? `<span class="iv-nw">${esc(at('ivNewB'))}</span>` : ''}
    ${showSlot ? `<span class="iv-sl">${p.slot}</span>` : ''}${c ? `<span class="iv-who" style="--rc:${ROLE_COL[c.pos]}">${HFH.ART.head(c)}</span>` : ''}</button>`;
}
function invWheelHtml(cur, all, nav) {
  if (cur == null) return `<section class="iv-wh empty"><p class="ai-p muted">${esc(at('ivNoPl'))}</p></section>`;
  const c = ch(cur), pl = invChar(cur), mine = all.filter(p => p.char === cur);
  const tpl = pl && !mine.length && !aiCircleOwn(pl) && potSlots(pl).some(x => x && x.set) ? potSlots(pl) : null; // 23.12.2026: an empty circle is no template
  const cells = HFH.POT_SLOTS.map((s, j) => { const p = mine.find(x => x.slot === s); return p ? {pc: p, piece: true} : tpl && tpl[j] && tpl[j].set ? {pc: tpl[j], tpl: true} : null; });
  const r = potCalc(cells.map(x => x ? (x.piece ? ivPc(x.pc) : x.pc) : null)), name = HFH.shortName(c.name);
  const effs = Object.entries(r.sets).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]);
  const tot = Object.entries(r.buff).sort((a, b) => POT_SUBKEYS.indexOf(a[0]) - POT_SUBKEYS.indexOf(b[0])).map(([k, v]) => `<span class="ptot"><small data-noi18n>${esc(potKeyName(k))}</small><b>${potValTxt(k, v)}</b></span>`).join('');
  const btn = (x, j) => {
    const s = HFH.POT_SLOTS[j], has = !!(x && x.pc.set), on = INV.slot === s;
    return `<button type="button" class="pslot ps${j}${on ? ' on' : ''}${x && x.tpl ? ' tpl' : ''}" data-ivw="${s}" aria-pressed="${on}" aria-label="${esc(at('ivSlotN', s))}${has ? `: ${esc(ivSetName(x.pc.set))} +${x.pc.lv}` : ''}">
      <i class="ps-o ivx-outer"></i><i class="ps-f ivx-f${j}"></i>${has ? `<i class="ps-bg ivx-ssr"></i><i class="ps-ic ${ivIc(x.pc.set)}"></i><span class="ps-lv">+${x.pc.lv}</span>` : `<i class="ps-bg ivx-empty"></i><i class="ps-n ivx-n${j}"></i>`}</button>`;
  };
  return `<section class="iv-wh" aria-label="${esc(at('ivWheel', name))}">
    <div class="iv-whh">${nav ? `<button type="button" class="iv-arr" data-ivcn="-1" aria-label="${esc(at('ivPrev'))}" title="${esc(at('ivPrev'))}">${NAV_L}</button>` : ''}<span class="rh" style="--rc:${ROLE_COL[c.pos]}">${HFH.ART.head(c)}</span><div><b data-noi18n>${esc(name)}</b><small data-noi18n>${esc(c.name)}</small></div>${nav ? `<button type="button" class="iv-arr" data-ivcn="1" aria-label="${esc(at('ivNext'))}" title="${esc(at('ivNext'))}">${NAV_R}</button>` : ''}</div>
    <div class="pcirc iv-circ" role="group" aria-label="${esc(at('ivWheel', name))}">${cells.map(btn).join('')}<i class="pc-ring ivx-ring"></i><i class="pc-ball ivx-ball"></i><i class="pc-man ivx-man"></i></div>
    ${tpl ? `<p class="iv-note">${esc(at('ivTplNote', name))}</p>` : !mine.length ? `<p class="iv-note">${esc(at('ivNoPot', name))}</p>` : ''}
    ${effs.length ? `<div class="iv-effs">${effs.map(([s, n]) => `<span class="iv-eff"><i class="${ivIc(s)}"></i><b data-noi18n>${esc(ivSetName(s))}</b><span>${n}×</span></span>`).join('')}</div>` : ''}
    ${tot ? `<details class="iv-tot"><summary>${esc(at('ivTotals'))}</summary><div class="ptot-l">${tot}</div></details>` : ''}
  </section>`;
}
function invTrayHtml() {
  if (!INV.tray.length) return '';
  const wait = INV.tray.filter(x => x.state === 'wait').length, n = INV.tray.length;
  const item = it => {
    const name = `<small class="iv-trf" data-noi18n>${esc(it.name)}</small>`;
    if (it.state === 'wait') return `<li class="iv-tri"><span class="iv-trs">…</span>${name}</li>`;
    const p = it.res ? aiDzPiece(it.res) : null, desc = p ? `<b class="iv-trp" data-noi18n>${esc(ivLabel(p))}</b>` : '';
    const iss = [...new Set(((it.res && it.res.issues) || []).map(k => AI_DZ_ISS[k]).filter(Boolean))].map(k => at(k));
    const x = `<button type="button" class="btn small ghost" data-ivtrx="${it.id}">${esc(at('dzDiscard'))}</button>`;
    if (it.state === 'saved') return `<li class="iv-tri"><span class="iv-trs ok">${esc(at('ivSaved'))}</span>${desc}${name}<span class="iv-trb"><button type="button" class="btn small" data-ivtro="${esc(it.uid)}">${esc(at('ivShow'))}</button></span></li>`;
    if (it.state === 'dup') return `<li class="iv-tri"><span class="iv-trs">${esc(at('dzDup'))}</span>${desc}${name}<span class="iv-trb"><button type="button" class="btn small" data-ivtra="${it.id}">${esc(at('ivAnyway'))}</button>${x}</span></li>`;
    if (it.state === 'check') return `<li class="iv-tri"><span class="iv-trs chk">${esc(at('dzCheck') + (iss.length ? ': ' + iss.join(', ') : ''))}</span>${desc}${name}<span class="iv-trb"><button type="button" class="btn small primary" data-ivtrc="${it.id}">${esc(at('ivCheckIt'))}</button>${x}</span></li>`;
    return `<li class="iv-tri"><span class="iv-trs bad">${esc(at('dzNone'))}</span>${name}<span class="iv-trb"><button type="button" class="btn small" data-ivtrc="${it.id}">${esc(at('ivByHand'))}</button>${x}</span></li>`;
  };
  return `<section class="iv-tray" aria-label="${esc(at('ivImp'))}">
    <div class="iv-trh"><b>${esc(at('ivImp'))}</b><span aria-live="polite">${wait ? esc(at('dzReading', n - wait + 1, n)) : ''}</span>${!wait ? `<button type="button" class="btn small ghost" id="ivTrClr">${esc(at('dzClear'))}</button>` : ''}</div>
    <ul class="iv-trl">${INV.tray.map(item).join('')}</ul>
  </section>`;
}

// ------- windows (native dialog: modal, Esc, focus stay inside)
function invDlgHtml(all, cur) {
  const d = INV.dlg;
  if (d.kind === 'piece') return invPieceDlg(all, cur);
  if (d.kind === 'filter') return invFilterDlg(all);
  if (d.kind === 'form' && INV.form) return `<dialog class="iv-dlg iv-dform" id="ivDlg" aria-label="${esc(at(INV.form.uid ? 'ivEditT' : 'newPiece'))}"><div class="iv-db">${aiPieceFormHtml(INV.form)}</div></dialog>`;
  return '';
}
function invCardHtml(p, o) {
  const st = HFH.potPieceStats(p), mk = st[0][0], mv = st[0][1], t = HFH.POTSET_TXT[p.set] || {};
  return `<article class="iv-card${o.worn ? ' worn' : ''}">
    <p class="iv-ch">${o.worn ? `<span class="iv-eqb">${esc(at('ivEq'))}</span>` : ''}<span>${esc(o.head)}</span>${p.lock ? `<span class="iv-lkb">${IV_LOCK}${esc(at('ivLockedTag'))}</span>` : ''}</p>
    <div class="iv-ct"><span class="iv-ci"><i class="iv-ball ivx-ssr"></i><i class="iv-fig ${ivIc(p.set)}"></i><i class="iv-ring ivx-f0"></i></span><div><b data-noi18n>${esc(ivSetName(p.set))} ${p.slot}</b><span class="iv-clv">+${p.lv}</span></div></div>
    <h4>${esc(at('main'))}</h4><p class="iv-row" data-noi18n><span>${esc(potKeyName(mk))}</span><b>${potValTxt(mk, mv)}</b><small></small></p>
    <h4>${esc(at('subs'))}</h4>${st.slice(1).map(([k, v]) => `<p class="iv-row" data-noi18n><span>${esc(potKeyName(k))}</span><b>${potValTxt(k, v)}</b><small>${(p.rolls || {})[k]}×</small></p>`).join('') || '<p class="iv-row"><span>–</span></p>'}
    <h4>${esc(at('ivSetEff'))}</h4>
    <p class="iv-se${o.n >= 2 ? ' on' : ''}"><span class="iv-sp">${esc(at('iv2p'))}</span><span data-noi18n>${esc(t.two || '–')}</span></p>
    <p class="iv-se${o.n >= 4 ? ' on' : ''}"><span class="iv-sp">${esc(at('iv4p'))}</span><span data-noi18n>${esc(t.four || '–')}</span></p>
    ${o.note ? `<p class="iv-cn">${esc(o.note)}</p>` : ''}
  </article>`;
}
function invPieceDlg(all, cur) {
  const p = all.find(x => x.uid === INV.sel); if (!p) return '';
  const mine = cur != null ? all.filter(x => x.char === cur) : [], cn = cur != null ? impName(cur) : '';
  const worn = cur != null && p.char !== cur ? mine.find(x => x.slot === p.slot) || null : null;
  const pl = cur != null ? invChar(cur) : null, needTpl = !!(pl && !mine.length && !aiCircleOwn(pl) && potSlots(pl).some(x => x && x.set));
  // a player with a template: its piece on that slot stands in for the worn one, and the set count includes the template
  const tplS = needTpl ? potSlots(pl) : null, tj = HFH.POT_SLOTS.indexOf(p.slot), tpc = tplS && tplS[tj] && tplS[tj].set ? tplS[tj] : null;
  const tplWorn = !worn && tpc && p.char !== cur ? {uid: '', slot: p.slot, set: tpc.set, lv: Math.max(0, Math.min(12, Math.round(+tpc.lv || 0))), main: potMainOf(p.slot, tpc), rolls: Object.assign({}, tpc.subs || {})} : null;
  const nNow = s => tplS ? tplS.filter(x => x && x.set === s).length : mine.filter(x => x.set === s).length;
  const nWith = cur == null ? 0 : p.char === cur ? nNow(p.set) : (tplS ? tplS.filter((x, j) => x && x.set === p.set && j !== tj).length : mine.filter(x => x.slot !== p.slot && x.set === p.set).length) + 1;
  const note = cur == null ? '' : p.char === cur ? at('ivHas', cn, nWith, ivSetName(p.set)) : at('ivWith', cn, nWith, ivSetName(p.set));
  let foot;
  if (INV.del) foot = `<span class="iv-ask">${esc(at('delAsk'))}</span><button type="button" class="btn warnb" id="ivDelY">${esc(at('yes'))}</button><button type="button" class="btn ghost" id="ivDelN">${esc(at('no'))}</button>`;
  else if (INV.tpl) foot = `<span class="iv-ask">${esc(at('ivTplAsk', cn))}</span><button type="button" class="btn iv-eqbtn" id="ivKeep">${esc(at('ivKeep'))}</button><button type="button" class="btn" id="ivOnly">${esc(at('ivOnly'))}</button><button type="button" class="btn ghost" id="ivTplN">${esc(at('cancel'))}</button>`;
  else foot = `<button type="button" class="btn" id="ivLock" aria-pressed="${!!p.lock}">${p.lock ? IV_UNLOCK : IV_LOCK}<span>${esc(at(p.lock ? 'ivUnlock' : 'ivLock'))}</span></button>
      <button type="button" class="btn" id="ivEdit">${esc(at('dzEdit'))}</button>
      <button type="button" class="btn" id="ivDel" ${p.lock ? `aria-disabled="true" title="${esc(at('ivNoDel'))}"` : ''}>${esc(at('ivDel'))}</button>
      <span class="iv-gap"></span>
      ${p.char ? `<button type="button" class="btn" id="ivOff">${esc(at('ivUnequip'))}</button>` : ''}
      ${cur != null && p.char !== cur ? `<button type="button" class="btn iv-eqbtn" id="ivOn" data-tpl="${needTpl ? 1 : 0}">${esc(at('ivEquip', cn))}</button>` : cur == null ? `<span class="iv-ask">${esc(at('ivEquipNo'))}</span>` : ''}`;
  return `<dialog class="iv-dlg iv-dpiece" id="ivDlg" aria-labelledby="ivDlgT">
    <div class="iv-dh"><h3 id="ivDlgT" data-noi18n>${esc(ivLabel(p))}</h3><button type="button" class="iv-x" data-ivclose aria-label="${esc(at('ivClose'))}">${AI_X}</button></div>
    <div class="iv-db"><div class="iv-cards${worn || tplWorn ? ' two' : ''}">
      ${worn ? invCardHtml(worn, {head: at('ivWears', cn), n: nNow(worn.set), worn: true}) : tplWorn ? invCardHtml(tplWorn, {head: at('ivWearsTpl', cn), n: nNow(tplWorn.set), worn: true}) : ''}
      ${invCardHtml(p, {head: p.char ? at('ivOnP', impName(p.char)) : at('ivInInv'), n: nWith, note})}
    </div></div>
    <div class="iv-df">${foot}</div>
  </dialog>`;
}
function invFilterDlg(all) {
  const f = INV.fd, v = INV.dlg.view || 'main', X = AI_X;
  const chip = (txt, attr) => `<span class="iv-fc"><span data-noi18n>${esc(txt)}</span><button type="button" ${attr} aria-label="${esc(at('ivRemove', txt))}">${X}</button></span>`;
  const seg = (attr, cur2, opts) => `<div class="iv-seg" role="group">${opts.map(([k, l]) => `<button type="button" ${attr}="${k}" aria-pressed="${cur2 === k}">${esc(l)}</button>`).join('')}</div>`;
  let title = at('ivFilter'), body = '', foot = '';
  if (v === 'main') {
    const owners = [...new Set(all.filter(p => p.char).map(p => p.char))].filter(id => ch(id)).sort((a, b) => ch(a).name.localeCompare(ch(b).name));
    const nmax = Math.max(1, f.subs.length);
    body = `<section class="iv-fsec"><h4>${esc(at('ivFSet'))}</h4><div class="iv-fcs">${f.sets.map(s => chip(ivSetName(s), `data-ivfx="sets:${esc(s)}"`)).join('')}<button type="button" class="iv-pick" data-ivfv="sets">${esc(at('ivPick'))}</button></div></section>
      <section class="iv-fsec"><h4>${esc(at('ivFMain'))}</h4><div class="iv-fcs">${f.mains.map(k => { const [s, st] = k.split(':'); return chip(s + ' · ' + potKeyName(potMainKey(s, st)), `data-ivfx="mains:${k}"`); }).join('')}<button type="button" class="iv-pick" data-ivfv="mains">${esc(at('ivPick'))}</button></div></section>
      <section class="iv-fsec"><h4>${esc(at('subs'))}</h4>
        <div class="iv-step"><span>${esc(at('ivAtLeast'))}</span><button type="button" id="ivNm" aria-label="${esc(at('ivLess'))}" ${f.subN <= 1 ? 'disabled' : ''}>−</button><b aria-live="polite">${Math.min(f.subN, nmax)}</b><button type="button" id="ivNp" aria-label="${esc(at('ivMoreN'))}" ${f.subN >= nmax ? 'disabled' : ''}>+</button><span>${esc(at('ivOfThem'))}</span></div>
        <div class="iv-fcs">${f.subs.map(k => chip(potKeyName(k), `data-ivfx="subs:${k}"`)).join('')}<button type="button" class="iv-pick" data-ivfv="subs">${esc(at('ivPick'))}</button></div></section>
      <section class="iv-fsec"><h4>${esc(at('ivFStatus'))}</h4>${seg('data-ivfl', f.lock, [['all', at('all')], ['locked', at('ivStLocked')], ['free', at('ivStFree')]])}</section>
      <section class="iv-fsec"><h4>${esc(at('where'))}</h4>${seg('data-ivfw', f.where, [['all', at('all')], ['inv', at('whereInv')], ['eq', at('whereEq')]])}
        ${owners.length ? `<label class="field iv-who-f"><span>${esc(at('ivFWho'))}</span><select id="ivFwho"><option value="">${esc(at('anyone'))}</option>${owners.map(id => `<option value="${id}" ${String(f.who) === String(id) ? 'selected' : ''} data-noi18n>${esc(HFH.shortName(ch(id).name))}</option>`).join('')}</select></label>` : ''}</section>`;
    foot = `<button type="button" class="btn iv-rs" id="ivFreset" aria-label="${esc(at('ivReset'))}" title="${esc(at('ivReset'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg></button>
      <button type="button" class="btn" data-ivfv="presets">${esc(at('ivPresets'))}</button><button type="button" class="btn" data-ivfv="save" ${invFN(f) ? '' : 'disabled'}>${esc(at('ivSaveF'))}</button>
      <span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" id="ivFok">${esc(at('ivOk'))}</button>`;
  } else if (v === 'sets') {
    title = at('ivFSet');
    const n = {}; all.forEach(p => { n[p.set] = (n[p.set] || 0) + 1; });
    body = `<div class="iv-sets">${IV_SETS.map(s => { const on = f.sets.includes(s), t = HFH.POTSET_TXT[s] || {}; return `<button type="button" class="iv-set${on ? ' on' : ''}" data-ivfs="${esc(s)}" aria-pressed="${on}" title="${esc(`${ivSetName(s)}\n2: ${t.two || ''}\n4: ${t.four || ''}`)}" data-noi18n>
      <i class="${ivIc(s)}"></i><span class="iv-sn"><b>${esc(ivSetName(s))}</b><small>${esc(IV_SET_DESC[s] || '')}</small></span><span class="iv-sc">${fmt(n[s] || 0)}</span></button>`; }).join('')}</div>`;
    foot = `<span class="iv-ask">${esc(at('ivSel', f.sets.length))}</span><button type="button" class="btn" data-ivfclr="sets">${esc(at('ivReset'))}</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" data-ivfv="main">${esc(at('ivOk'))}</button>`;
  } else if (v === 'mains') {
    title = at('ivFMain');
    const pos = INV.dlg.pos || 'II';
    body = `<div class="iv-ptabs" role="group">${['II', 'IV', 'VI'].map(s => { const k = f.mains.filter(x => x.startsWith(s + ':')).length; return `<button type="button" class="iv-st${pos === s ? ' on' : ''}" data-ivfp="${s}" aria-pressed="${pos === s}">${esc(at('ivPos', s))}${k ? ` <small>(${k})</small>` : ''}</button>`; }).join('')}</div>
      <div class="iv-opts">${IV_MAINS[pos].map(st => { const k = pos + ':' + st, on = f.mains.includes(k); return `<button type="button" class="iv-opt${on ? ' on' : ''}" data-ivfm="${k}" aria-pressed="${on}"><span data-noi18n>${esc(potKeyName(potMainKey(pos, st)))}</span><i class="iv-rad"></i></button>`; }).join('')}</div>
      <p class="iv-fnote">${esc(at('ivFixed'))}</p>`;
    foot = `<button type="button" class="btn" data-ivfclr="mains">${esc(at('clearAll'))}</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" data-ivfv="main">${esc(at('ivOk'))}</button>`;
  } else if (v === 'subs') {
    title = at('subs');
    body = `<p class="iv-subh">${esc(at('ivSubHead', Math.min(f.subN, Math.max(1, f.subs.length))))}</p>
      <p class="iv-fnote">${esc(at('subMax', AI_SUBMAX, f.subs.length))}</p>
      <div class="iv-opts two">${IV_SUBS.map(k => { const on = f.subs.includes(k), off = !on && f.subs.length >= AI_SUBMAX; return `<button type="button" class="iv-opt${on ? ' on' : ''}" data-ivfu="${k}" aria-pressed="${on}" ${off ? 'aria-disabled="true"' : ''}><span data-noi18n>${esc(potKeyName(k))}</span><i class="iv-rad"></i></button>`; }).join('')}</div>`;
    foot = `<button type="button" class="btn" data-ivfclr="subs">${esc(at('clearAll'))}</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" data-ivfv="main">${esc(at('ivOk'))}</button>`;
  } else if (v === 'presets') {
    title = at('ivPresets');
    const ps = invPresets();
    body = ps.length ? `<div class="iv-pre">${ps.map((x, i) => `<div class="iv-prow"><div class="iv-prn"><b data-noi18n>${esc(x.name)}</b><small data-noi18n>${esc(invFSum(x.f))}</small></div>
      <button type="button" class="btn small iv-eqbtn" data-ivpa="${i}">${esc(at('ivApply'))}</button><button type="button" class="btn small ghost" data-ivpd="${i}">${esc(at('ivDel'))}</button></div>`).join('')}</div>` : `<p class="ai-p muted">${esc(at('ivPNone'))}</p>`;
    foot = `<button type="button" class="btn" data-ivfv="main">${esc(at('ivBack'))}</button>`;
  } else {
    title = at('ivSaveF');
    body = `<label class="field"><span>${esc(at('ivPName'))}</span><input type="text" id="ivPn" maxlength="28" autocomplete="off" value="${esc(INV.dlg.pname || at('ivPDef', invPresets().length + 1))}"></label>
      <p class="ai-p muted" data-noi18n>${esc(invFSum(f))}</p>`;
    foot = `<button type="button" class="btn" data-ivfv="main">${esc(at('ivBack'))}</button><span class="iv-gap"></span><button type="button" class="btn iv-eqbtn" id="ivPsave">${esc(at('ivSaveF'))}</button>`;
  }
  return `<dialog class="iv-dlg iv-dfilter" id="ivDlg" aria-labelledby="ivDlgT">
    <div class="iv-dh">${v !== 'main' ? `<button type="button" class="iv-x" data-ivfv="main" aria-label="${esc(at('ivBack'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>` : ''}<h3 id="ivDlgT">${esc(title)}</h3><button type="button" class="iv-x" data-ivclose aria-label="${esc(at('ivClose'))}">${X}</button></div>
    <div class="iv-db">${body}</div>
    <div class="iv-df">${foot}</div>
  </dialog>`;
}

// ------- drawing again and binding
// draw the page again; the window, its scroll position and the control that was used keep their place
const IV_SCR = ['.iv-pot', '.iv-pll', '.iv-rc', '.iv-wh', '.iv-inv', '.iv-trl'];
function invRedraw(focusSel, toTabs) {
  const side = $('#side'), top = side ? side.scrollTop : 0, y = window.scrollY;
  const keep = IV_SCR.map(s => { const e = document.querySelector(s); return e ? [s, e.scrollTop, e.scrollLeft] : null; }).filter(Boolean);
  const db = document.querySelector('#ivDlg .iv-db'), dtop = db ? db.scrollTop : 0, dk = INV.dlg ? INV.dlg.kind + (INV.dlg.view || '') : '';
  renderSide();
  if (side) side.scrollTop = top;
  keep.forEach(([s, t, l]) => { const e = document.querySelector(s); if (e) { e.scrollTop = t; e.scrollLeft = l; } });
  if (window.scrollY !== y) window.scrollTo(0, y);
  if (toTabs) invToTabs();
  const nd = document.querySelector('#ivDlg .iv-db'); if (nd && INV.dlg && INV.dlg.kind + (INV.dlg.view || '') === dk) nd.scrollTop = dtop;
  if (focusSel) { const el = document.querySelector(focusSel); if (el) el.focus({preventScroll: true}); }
}
// the pieces start right below the slot tabs again, when they were scrolled further (new slot, sorting or filter)
function invToTabs() {
  const st = document.querySelector('.iv-stabs'), nx = st && st.nextElementSibling; if (!nx) return;
  const sc = ['.iv-inv', '.iv-rc', '.iv-pot'].map(s => document.querySelector(s)).find(e => e && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1);
  if (sc) { const off = sc.scrollTop + nx.getBoundingClientRect().top - sc.getBoundingClientRect().top - st.offsetHeight - 10; if (sc.scrollTop > off) sc.scrollTop = Math.max(0, off); return; }
  const hb = document.querySelector('.hbar'), hh = hb && getComputedStyle(hb).position === 'sticky' ? hb.offsetHeight : 0;
  const off = window.scrollY + st.getBoundingClientRect().top - hh - 8; if (window.scrollY > off) window.scrollTo(0, Math.max(0, off));
}
function invTab(k) { INV.tab = k; store.set('invTab', k); INV.dlg = null; invRedraw(`#ivTab-${k}`); }
function invOpen(kind, ret, extra) { INV.dlg = Object.assign({kind}, extra || {}); INV.ret = ret || null; INV.del = false; INV.tpl = false; invRedraw(); }
function invClose(ret, toTabs) { const r = ret || INV.ret; INV.dlg = null; INV.del = false; INV.tpl = false; INV.form = null; INV.fd = null; invRedraw(r, toTabs); }
function bindInv(root) {
  $('#app').dataset.ivt = INV.tab; // the potentials fill the window on a computer (ui.css)
  bindLabInv(root, sel => invRedraw(sel));
  const tl = root.querySelector('.iv-tabs'), tbs = [...tl.querySelectorAll('[data-ivtab]')];
  tbs.forEach(b => b.addEventListener('click', () => invTab(b.dataset.ivtab)));
  tl.addEventListener('keydown', e => {
    const i = tbs.indexOf(document.activeElement); if (i < 0) return;
    const j = e.key === 'ArrowRight' ? (i + 1) % tbs.length : e.key === 'ArrowLeft' ? (i + tbs.length - 1) % tbs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tbs.length - 1 : -1;
    if (j >= 0) { e.preventDefault(); invTab(tbs[j].dataset.ivtab); }
  });
  if (INV.tab === 'chars') return bindAiChars(root);
  if (INV.tab === 'mems') return bindAiMems(root);
  bindInvPot(root);
}
function bindInvPot(root) {
  bindInvClear(root, () => invRedraw());
  const q = root.querySelector('#ivQ');
  if (q) q.addEventListener('input', e => { INV.q = e.target.value; const w = INV.q.trim().toLowerCase(); root.querySelectorAll('.iv-pi').forEach(b => { b.hidden = !!w && !b.dataset.ivn.includes(w); }); });
  root.querySelectorAll('[data-ivc]').forEach(b => b.addEventListener('click', () => { INV.char = +b.dataset.ivc; store.set('invChar', INV.char); invRedraw(`[data-ivc="${INV.char}"]`); }));
  // the arrows beside the wheel (06.11.2026): the next or the previous player of the list as it is shown (the search hides some),
  // at the end it starts again; the list scrolls to him
  root.querySelectorAll('[data-ivcn]').forEach(b => b.addEventListener('click', () => {
    const vis = [...root.querySelectorAll('.iv-pi')].filter(x => !x.hidden).map(x => +x.dataset.ivc), on0 = root.querySelector('.iv-pi.on');
    if (!vis.length) return;
    const d = +b.dataset.ivcn, k = on0 ? vis.indexOf(+on0.dataset.ivc) : -1, i = k < 0 ? (d > 0 ? -1 : 0) : k;
    INV.char = vis[(i + d + vis.length) % vis.length]; store.set('invChar', INV.char); invRedraw(`[data-ivcn="${d}"]`);
    const l = document.querySelector('.iv-pll'), on = l && l.querySelector('.iv-pi.on');
    if (on) { const a = l.getBoundingClientRect(), r = on.getBoundingClientRect();
      if (r.left < a.left || r.right > a.right) l.scrollLeft += r.left < a.left ? r.left - a.left - 4 : r.right - a.right + 4;
      if (r.top < a.top || r.bottom > a.bottom) l.scrollTop += r.top < a.top ? r.top - a.top - 4 : r.bottom - a.bottom + 4; }
  }));
  const slot = (s, sel) => { INV.slot = s; INV.lim = 60; invRedraw(sel, true); };
  root.querySelectorAll('[data-ivw]').forEach(b => b.addEventListener('click', () => slot(INV.slot === b.dataset.ivw ? 'all' : b.dataset.ivw, `[data-ivw="${b.dataset.ivw}"]`)));
  root.querySelectorAll('[data-ivs]').forEach(b => b.addEventListener('click', () => slot(b.dataset.ivs, `[data-ivs="${b.dataset.ivs}"]`)));
  root.querySelectorAll('[data-ivp]').forEach(b => b.addEventListener('click', () => { INV.sel = b.dataset.ivp; invOpen('piece', `[data-ivp="${CSS.escape(INV.sel)}"]`); }));
  const mo = root.querySelector('#ivMore'); if (mo) mo.addEventListener('click', () => { const n = INV.lim; INV.lim += 60; invRedraw(); const t = root.ownerDocument.querySelectorAll('.iv-grid .iv-t')[n]; if (t) t.focus({preventScroll: true}); });
  const fi = root.querySelector('#ivFile');
  root.querySelector('#ivPics').addEventListener('click', () => fi.click());
  fi.addEventListener('change', () => { const f = [...fi.files]; fi.value = ''; invRead(f); });
  root.querySelector('#ivAdd').addEventListener('click', () => { INV.form = {slot: INV.slot !== 'all' ? INV.slot : 'I', set: null, lv: 12, subs: {}}; invOpen('form', '#ivAdd'); });
  // the sort menu: opens above its button; arrows move, Enter or a click picks, Esc or a click elsewhere closes
  const sb = root.querySelector('#ivSortB'), sm = root.querySelector('#ivSortM'), its = [...sm.querySelectorAll('[data-ivso]')];
  const smClose = focus => { if (sm.hidden) return; sm.hidden = true; sb.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', smOut, true); if (focus) sb.focus(); };
  const smOut = e => { if (!sm.contains(e.target) && e.target !== sb && !sb.contains(e.target)) smClose(false); };
  sb.addEventListener('click', () => { if (!sm.hidden) return smClose(true); sm.hidden = false; sb.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', smOut, true); (its.find(x => x.getAttribute('aria-checked') === 'true') || its[0]).focus(); });
  sm.addEventListener('keydown', e => {
    const i = its.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); its[(i + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length].focus(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); its[e.key === 'Home' ? 0 : its.length - 1].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); smClose(true); }
    else if (e.key === 'Tab') smClose(false);
  });
  its.forEach(x => x.addEventListener('click', () => { document.removeEventListener('pointerdown', smOut, true); INV.sort = x.dataset.ivso; store.set('invSort', INV.sort); INV.lim = 60; invRedraw('#ivSortB', true); }));
  root.querySelector('#ivFbtn').addEventListener('click', () => { INV.fd = clone(INV.f); invOpen('filter', '#ivFbtn', {view: 'main', pos: 'II'}); });
  // the list of read screenshots
  root.querySelectorAll('[data-ivtrx]').forEach(b => b.addEventListener('click', () => { INV.tray = INV.tray.filter(x => x.id !== b.dataset.ivtrx); invRedraw('#ivPics'); }));
  root.querySelectorAll('[data-ivtro]').forEach(b => b.addEventListener('click', () => { INV.sel = b.dataset.ivtro; invOpen('piece', `[data-ivtro="${CSS.escape(INV.sel)}"]`); }));
  root.querySelectorAll('[data-ivtra]').forEach(b => b.addEventListener('click', () => {
    const it = INV.tray.find(x => x.id === b.dataset.ivtra), p = it && aiDzPiece(it.res); if (!p) return;
    const np = Object.assign({uid: aiUid(), char: null, lock: false}, p); aiPotStore().list.unshift(np); INV.fresh.add(np.uid); it.state = 'saved'; it.uid = np.uid;
    save(); toast(at('pieceSaved'), ivLabel(np)); invRedraw(`[data-ivtro="${CSS.escape(np.uid)}"]`);
  }));
  root.querySelectorAll('[data-ivtrc]').forEach(b => b.addEventListener('click', () => {
    const it = INV.tray.find(x => x.id === b.dataset.ivtrc); if (!it) return;
    const p = (it.res && it.res.piece) || {};
    INV.form = {slot: p.slot || 'I', set: p.set || null, lv: p.lv != null ? p.lv : 12, main: p.main, subs: Object.assign({}, p.rolls || {}), tray: it.id};
    invOpen('form', '#ivPics');
  }));
  const tc = root.querySelector('#ivTrClr'); if (tc) tc.addEventListener('click', () => { INV.tray = INV.tray.filter(x => x.state === 'wait'); invRedraw('#ivPics'); });
  const dlg = root.querySelector('#ivDlg'); if (dlg) bindInvDlg(dlg); else INV.dlg = null;
}
function bindInvDlg(dlg) {
  if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
  // Esc: one step back (a question, a filter page), then close
  dlg.addEventListener('cancel', e => {
    e.preventDefault();
    if (INV.del || INV.tpl) { INV.del = false; INV.tpl = false; invRedraw('#ivDlg .iv-df .btn'); }
    else if (INV.dlg && INV.dlg.kind === 'filter' && INV.dlg.view !== 'main') { INV.dlg.view = 'main'; invRedraw('#ivDlg .iv-pick'); }
    else if (INV.dlg && INV.dlg.kind === 'form' && INV.form && INV.form.uid) { INV.form = null; INV.dlg = {kind: 'piece'}; invRedraw('#ivEdit'); }
    else invClose();
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) invClose(); });
  dlg.querySelectorAll('[data-ivclose]').forEach(b => b.addEventListener('click', () => invClose()));
  const k = INV.dlg.kind;
  if (k === 'piece') bindInvPiece(dlg);
  else if (k === 'filter') bindInvFilter(dlg);
  else if (k === 'form') bindAiForm(dlg, INV.form, sel => invRedraw(sel), d => {
    const uid = invSaveForm(d);
    if (d.tray) { const it = INV.tray.find(x => x.id === d.tray); if (it) { it.state = 'saved'; it.uid = uid; } }
    if (!d.uid) INV.fresh.add(uid);
    toast(at('pieceSaved'), `${d.slot} · ${ivSetName(d.set)} +${Math.max(0, Math.min(12, +d.lv || 0))}`);
    renderCourt();
    if (d.uid) { INV.sel = uid; INV.form = null; INV.dlg = {kind: 'piece'}; INV.ret = `[data-ivp="${CSS.escape(uid)}"]`; invRedraw('#ivEdit'); }
    else invClose(`[data-ivp="${CSS.escape(uid)}"]`);
  }, () => { if (INV.form && INV.form.uid) { INV.form = null; INV.dlg = {kind: 'piece'}; invRedraw('#ivEdit'); } else invClose(); });
}
function bindInvPiece(dlg) {
  const uid = INV.sel, all = aiPieces(), p = all.find(x => x.uid === uid); if (!p) return;
  const {ids} = invChars(all), cur = invCur(ids);
  const after = () => { renderCourt(); };
  const eq = mode => {
    const r = invEquip(uid, cur, mode); if (!r) return;
    toast(at('ivDoneEq', ivLabel(p), impName(cur)), r.out ? at('ivBack1', ivLabel(r.out)) : r.from ? at('ivFrom', impName(r.from)) : '');
    after(); const np = aiPieces().find(x => x.char === cur && x.slot === p.slot); invClose(np ? `[data-ivp="${CSS.escape(np.uid)}"]` : null);
  };
  const on = dlg.querySelector('#ivOn'); if (on) on.addEventListener('click', () => { if (on.dataset.tpl === '1') { INV.tpl = true; invRedraw('#ivKeep'); } else eq('only'); });
  const ke = dlg.querySelector('#ivKeep'); if (ke) ke.addEventListener('click', () => eq('keep'));
  const ol = dlg.querySelector('#ivOnly'); if (ol) ol.addEventListener('click', () => eq('only'));
  const tn = dlg.querySelector('#ivTplN'); if (tn) tn.addEventListener('click', () => { INV.tpl = false; invRedraw('#ivOn'); });
  const off = dlg.querySelector('#ivOff'); if (off) off.addEventListener('click', () => {
    const w = invUnequip(uid); if (!w) return;
    toast(at('ivDoneOff', ivLabel(p)), at('ivBack1', ivLabel(p))); after();
    const np = aiPieces().find(x => !x.char && x.set === p.set && x.slot === p.slot && x.lv === p.lv); invClose(np ? `[data-ivp="${CSS.escape(np.uid)}"]` : '#ivFbtn');
  });
  const lk = dlg.querySelector('#ivLock'); if (lk) lk.addEventListener('click', () => { const was = !!p.lock; INV.sel = invLock(uid); toast(at(was ? 'ivDoneUnlock' : 'ivDoneLock')); INV.ret = `[data-ivp="${CSS.escape(INV.sel)}"]`; invRedraw('#ivLock'); });
  const ed = dlg.querySelector('#ivEdit'); if (ed) ed.addEventListener('click', () => { INV.form = {uid, slot: p.slot, set: p.set, lv: p.lv, main: p.slot !== 'I' && HFH.POT_MAIN[p.slot] ? p.main : undefined, subs: Object.assign({}, p.rolls || {})}; INV.dlg = {kind: 'form'}; invRedraw('#aiFsave'); });
  const de = dlg.querySelector('#ivDel'); if (de) de.addEventListener('click', () => { if (p.lock) { toast(at('ivNoDel')); return; } INV.del = true; invRedraw('#ivDelN'); });
  const dy = dlg.querySelector('#ivDelY'); if (dy) dy.addEventListener('click', () => {
    const r = aiDeletePiece(uid); INV.sel = null; INV.fresh.delete(uid);
    if (r) toast(at('pieceDel'), r.cj != null ? at('pieceDelOn', impName(r.char)) : undefined);
    after(); invClose('#ivFbtn');
  });
  const dn = dlg.querySelector('#ivDelN'); if (dn) dn.addEventListener('click', () => { INV.del = false; invRedraw('#ivDel'); });
}
function bindInvFilter(dlg) {
  const f = INV.fd, re = sel => invRedraw(sel), tog = (arr, v) => { const i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); };
  const fixN = () => { f.subN = Math.max(1, Math.min(f.subN, Math.max(1, f.subs.length))); };
  dlg.querySelectorAll('[data-ivfv]').forEach(b => b.addEventListener('click', () => {
    const from = INV.dlg.view; INV.dlg.view = b.dataset.ivfv;
    re(INV.dlg.view === 'main' ? (from && from !== 'main' ? `[data-ivfv="${from}"]` : '#ivFok') : INV.dlg.view === 'save' ? '#ivPn' : '#ivDlg .iv-db button');
  }));
  dlg.querySelectorAll('[data-ivfx]').forEach(b => b.addEventListener('click', () => { const [g, ...r] = b.dataset.ivfx.split(':'), v = r.join(':'); f[g] = f[g].filter(x => x !== v); fixN(); re(`[data-ivfv="${g}"]`); }));
  dlg.querySelectorAll('[data-ivfs]').forEach(b => b.addEventListener('click', () => { tog(f.sets, b.dataset.ivfs); re(`[data-ivfs="${CSS.escape(b.dataset.ivfs)}"]`); }));
  dlg.querySelectorAll('[data-ivfm]').forEach(b => b.addEventListener('click', () => { tog(f.mains, b.dataset.ivfm); re(`[data-ivfm="${b.dataset.ivfm}"]`); }));
  dlg.querySelectorAll('[data-ivfu]').forEach(b => b.addEventListener('click', () => { if (!f.subs.includes(b.dataset.ivfu) && f.subs.length >= AI_SUBMAX) return; tog(f.subs, b.dataset.ivfu); fixN(); re(`[data-ivfu="${b.dataset.ivfu}"]`); }));
  dlg.querySelectorAll('[data-ivfp]').forEach(b => b.addEventListener('click', () => { INV.dlg.pos = b.dataset.ivfp; re(`[data-ivfp="${b.dataset.ivfp}"]`); }));
  dlg.querySelectorAll('[data-ivfclr]').forEach(b => b.addEventListener('click', () => { f[b.dataset.ivfclr] = []; fixN(); re(`[data-ivfclr="${b.dataset.ivfclr}"]`); }));
  dlg.querySelectorAll('[data-ivfl]').forEach(b => b.addEventListener('click', () => { f.lock = b.dataset.ivfl; re(`[data-ivfl="${f.lock}"]`); }));
  dlg.querySelectorAll('[data-ivfw]').forEach(b => b.addEventListener('click', () => { f.where = b.dataset.ivfw; re(`[data-ivfw="${f.where}"]`); }));
  const who = dlg.querySelector('#ivFwho'); if (who) who.addEventListener('change', e => { f.who = e.target.value; re('#ivFwho'); });
  const nm = dlg.querySelector('#ivNm'); if (nm) nm.addEventListener('click', () => { f.subN = Math.max(1, f.subN - 1); re('#ivNm'); });
  const np = dlg.querySelector('#ivNp'); if (np) np.addEventListener('click', () => { f.subN = Math.min(Math.max(1, f.subs.length), f.subN + 1); re('#ivNp'); });
  const rs = dlg.querySelector('#ivFreset'); if (rs) rs.addEventListener('click', () => { INV.fd = ivNoF(); re('#ivFreset'); });
  const ok = dlg.querySelector('#ivFok'); if (ok) ok.addEventListener('click', () => { INV.f = INV.fd; INV.lim = 60; invClose('#ivFbtn', true); });
  dlg.querySelectorAll('[data-ivpa]').forEach(b => b.addEventListener('click', () => { const x = invPresets()[+b.dataset.ivpa]; if (!x) return; INV.f = Object.assign(ivNoF(), clone(x.f)); INV.lim = 60; toast(x.name); invClose('#ivFbtn', true); }));
  dlg.querySelectorAll('[data-ivpd]').forEach(b => b.addEventListener('click', () => { const ps = invPresets(), x = ps.splice(+b.dataset.ivpd, 1)[0]; store.set('invPresets', ps); if (x) toast(at('ivPDel', x.name)); re('#ivDlg .iv-df .btn'); }));
  const pn = dlg.querySelector('#ivPn');
  if (pn) {
    pn.addEventListener('input', e => { INV.dlg.pname = e.target.value; });
    const go = () => { const name = pn.value.trim() || at('ivPDef', invPresets().length + 1), ps = invPresets().filter(x => x.name !== name); ps.push({name, f: clone(f)}); store.set('invPresets', ps); toast(at('ivPSaved', name)); INV.dlg.view = 'main'; INV.dlg.pname = ''; re('#ivFok'); };
    pn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    dlg.querySelector('#ivPsave').addEventListener('click', go);
  }
}

// ------- screenshots: dropped anywhere on the potential page, pasted or picked
const ivPotOn = () => S.tab === 'inv' && INV.tab === 'pot' && !!document.querySelector('.iv-pot') && !pmPicsOn();
const ivHasFiles = e => !!(e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files'));
let ivDropEl = null;
const ivDropShow = (on, sub) => {
  if (on && !ivDropEl) { ivDropEl = document.createElement('div'); ivDropEl.className = 'iv-drop'; ivDropEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(ivDropEl); }
  if (!ivDropEl || ivDropEl.classList.contains('on') === on) return;
  if (on) ivDropEl.innerHTML = `<div>${IV_PIC}<b>${esc(at('ivDrop'))}</b><span>${esc(sub || at('ivDropSub'))}</span></div>`;
  ivDropEl.classList.toggle('on', on);
};
window.addEventListener('dragenter', e => { if (!ivPotOn() || !ivHasFiles(e)) return; e.preventDefault(); INV.drop++; ivDropShow(true); });
window.addEventListener('dragover', e => { if (!ivPotOn() || !ivHasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; ivDropShow(true); });
window.addEventListener('dragleave', e => { if (!ivPotOn() || !ivHasFiles(e)) return; INV.drop = Math.max(0, INV.drop - 1); if (!INV.drop || !e.relatedTarget) { INV.drop = 0; ivDropShow(false); } });
window.addEventListener('drop', e => { if (!ivPotOn() || !ivHasFiles(e)) return; e.preventDefault(); INV.drop = 0; ivDropShow(false); invRead(e.dataTransfer.files); });
document.addEventListener('paste', e => {
  if (!ivPotOn() || !e.clipboardData) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const f = [...(e.clipboardData.files || [])].filter(x => /^image\//.test(x.type));
  if (f.length) { e.preventDefault(); invRead(f); }
});
let ivBusy = false;
async function invRead(files) {
  files = [...(files || [])].filter(f => f && (/^image\//.test(f.type || '') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name || '')));
  if (!files.length) { toast(at('ivNoImg')); return; }
  for (const f of files) INV.tray.push({id: aiUid(), name: f.name || 'Bild', state: 'wait', file: f});
  if (ivPotOn()) invRedraw();
  if (ivBusy) return; ivBusy = true;
  let saved = 0, check = 0;
  try {
    let it;
    while ((it = INV.tray.find(x => x.state === 'wait'))) {
      await new Promise(r => setTimeout(r, 0));
      try { it.res = HFH.POTREAD ? await HFH.POTREAD.readFile(it.file) : {ok: false, issues: ['noPanel']}; } catch (e) { it.res = {ok: false, issues: ['noPanel']}; }
      delete it.file;
      const p = aiDzPiece(it.res);
      if (p && it.res.ok && !aiPieces().some(q => aiDzSame(q, p))) {
        const np = Object.assign({uid: aiUid(), char: null, lock: false}, p);
        aiPotStore().list.unshift(np); INV.fresh.add(np.uid); it.state = 'saved'; it.uid = np.uid; saved++; save();
      } else { it.state = !p ? 'none' : it.res.ok ? 'dup' : 'check'; check++; }
      if (ivPotOn()) invRedraw();
    }
  } finally { ivBusy = false; }
  if (saved || check) toast(saved ? (saved === 1 ? at('dzAdded1') : at('dzAdded', saved)) : at('ivToCheck', check), saved && check ? at('ivToCheck', check) : '');
}

// the potential guide's note: when and with which rules it was calculated (from potguide.js)
Object.assign(AI_T, {
  pgCalc: ['Berechnet am {0} mit den Regeln {1}: jede Karte in ihrem eigenen Bestteam (wie in der Tierliste), je 50 Matches gegen Receive, Power, Quick und Block, alle Teile auf +12.', 'Calculated on {0} with the rules {1}: every card in its own best team (as in the tier list), 50 matches each against Receive, Power, Quick and Block, all pieces at +12.', 'Calculé le {0} avec les règles {1} : chaque carte dans sa propre meilleure équipe (comme dans la tier list), 50 matchs contre Receive, Power, Quick et Block, toutes les pièces à +12.', 'Calculado el {0} con las reglas {1}: cada carta en su propio mejor equipo (como en la tier list), 50 partidos contra Receive, Power, Quick y Block, todas las piezas a +12.']
});

// ------- potentials from screenshots right in the player window (06.11.2026): pasted (Ctrl+V), dropped on the window or picked.
// Every piece that is read cleanly goes straight to its slot on this player, like equipping it in the game: the piece that was
// there goes back into the inventory, the same piece in the inventory or on another player moves here. A player who used a
// template or the list starts his own circle with these pieces (the other slots stay empty until their pieces come). Pictures
// that are not clear wait in the inventory (Potentials) to be checked.
Object.assign(AI_T, {
  pmPics: ['Bilder einfügen', 'Add pictures', 'Ajouter des images', 'Añadir imágenes'],
  pmPicsHint: ['Screenshots der Teil-Fenster aus dem Spiel mit Strg+V einfügen, aufs Fenster ziehen oder auswählen: jedes Teil kommt gleich auf seinen Platz.', 'Paste screenshots of the game’s piece windows with Ctrl+V, drag them onto this window or pick them: every piece goes straight to its slot.', 'Colle des captures des fenêtres de pièce du jeu avec Ctrl+V, fais-les glisser sur cette fenêtre ou choisis-les : chaque pièce va directement à son emplacement.', 'Pega capturas de las ventanas de pieza del juego con Ctrl+V, arrástralas a esta ventana o elígelas: cada pieza va directamente a su ranura.'],
  pmReading: ['Lese Bild {0} von {1} …', 'Reading picture {0} of {1} …', 'Lecture de l’image {0} sur {1} …', 'Leyendo imagen {0} de {1} …'],
  pmOn1: ['1 Teil an {0} ausgerüstet', '1 piece equipped on {0}', '1 pièce équipée sur {0}', '1 pieza equipada en {0}'],
  pmOnN: ['{1} Teile an {0} ausgerüstet', '{1} pieces equipped on {0}', '{1} pièces équipées sur {0}', '{1} piezas equipadas en {0}'],
  pmSlots: ['Plätze {0}', 'Slots {0}', 'Emplacements {0}', 'Ranuras {0}'],
  pmBack1: ['das alte Teil ist zurück im Inventar', 'the old piece is back in the inventory', 'l’ancienne pièce est de retour dans l’inventaire', 'la pieza anterior vuelve al inventario'],
  pmBackN: ['{0} alte Teile sind zurück im Inventar', '{0} old pieces are back in the inventory', '{0} anciennes pièces sont de retour dans l’inventaire', '{0} piezas anteriores vuelven al inventario'],
  pmFresh: ['Die anderen Plätze bleiben leer, bis du ihre Teile einfügst.', 'The other slots stay empty until you add their pieces.', 'Les autres emplacements restent vides jusqu’à ce que tu ajoutes leurs pièces.', 'Las demás ranuras quedan vacías hasta que añadas sus piezas.'],
  pmCheck: ['{0} unklar: im Inventar unter Potentials zum Prüfen', '{0} unclear: in the inventory under Potentials to check', '{0} pas clair(s) : dans l’inventaire sous Potentiels, à vérifier', '{0} poco claro(s): en el inventario, en Potenciales, para revisar'],
  pmNone: ['Kein Teil erkannt', 'No piece found', 'Aucune pièce reconnue', 'Ninguna pieza reconocida'],
  pmDropSub: ['Jedes Teil aus den Screenshots kommt gleich an {0}.', 'Every piece from the screenshots goes straight onto {0}.', 'Chaque pièce des captures va directement sur {0}.', 'Cada pieza de las capturas va directamente a {0}.']
});
const pmPicsOn = () => !!(S.modal && modalView === 'edit' && document.querySelector('#pmPics'));
function pmPicsHtml(p) {
  return `<div class="pmpics" id="pmPics"><button type="button" class="iv-b" id="pmPicsBtn">${IV_PIC}<span>${esc(at('pmPics'))}</span></button><input type="file" id="pmPicsIn" accept="image/*" multiple hidden>
    <p class="hint basic">${esc(at('pmPicsHint'))}</p><p class="pmpics-st" id="pmPicsSt" aria-live="polite"></p></div>`;
}
function bindPmPics(root) {
  const b = root.querySelector('#pmPicsBtn'), inp = root.querySelector('#pmPicsIn'); if (!b || !inp) return;
  b.addEventListener('click', () => inp.click());
  inp.addEventListener('change', () => { const f = [...inp.files]; inp.value = ''; pmReadPics(f); });
}
// pictures dragged anywhere onto the open player window (like the inventory's drop)
let pmDrop = 0;
const pmDropSub = () => { const p = getSel(), c = p && ch(p.id); return at('pmDropSub', c ? HFH.shortName(c.name) : ''); };
window.addEventListener('dragenter', e => { if (!pmPicsOn() || !ivHasFiles(e)) return; e.preventDefault(); pmDrop++; ivDropShow(true, pmDropSub()); });
window.addEventListener('dragover', e => { if (!pmPicsOn() || !ivHasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; ivDropShow(true, pmDropSub()); });
window.addEventListener('dragleave', e => { if (!pmPicsOn() || !ivHasFiles(e)) return; pmDrop = Math.max(0, pmDrop - 1); if (!pmDrop || !e.relatedTarget) { pmDrop = 0; ivDropShow(false); } });
window.addEventListener('drop', e => { if (!pmPicsOn() || !ivHasFiles(e)) return; e.preventDefault(); pmDrop = 0; ivDropShow(false); pmReadPics(e.dataTransfer.files); });
document.addEventListener('paste', e => {
  if (!pmPicsOn() || !e.clipboardData) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  const f = [...(e.clipboardData.files || [])].filter(x => /^image\//.test(x.type));
  if (f.length) { e.preventDefault(); pmReadPics(f); }
});
// pictures that come while others are read wait in the queue and join them
const pmQ = []; let pmBusy = false;
async function pmReadPics(files) {
  const p = pmPicsOn() ? getSel() : null; if (!p) return;
  files = [...(files || [])].filter(f => f && (/^image\//.test(f.type || '') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name || '')));
  if (!files.length) { toast(at('ivNoImg')); return; }
  pmQ.push(...files);
  if (pmBusy) return; pmBusy = true;
  const st = t => { const e = document.querySelector('#pmPicsSt'); if (e) e.textContent = t; };
  const got = [], check = [];
  try {
    let f, i = 0;
    while ((f = pmQ.shift())) {
      st(at('pmReading', ++i, i + pmQ.length));
      await new Promise(r => setTimeout(r, 0));
      let res; try { res = HFH.POTREAD ? await HFH.POTREAD.readFile(f) : {ok: false, issues: ['noPanel']}; } catch (e) { res = {ok: false, issues: ['noPanel']}; }
      const pc = aiDzPiece(res);
      if (pc && res.ok) got.push(pc); else check.push({id: aiUid(), name: f.name || 'Bild', state: pc ? 'check' : 'none', res});
    }
  } finally { pmBusy = false; st(''); }
  // the window may have been closed or switched to another player meanwhile: then nothing is equipped
  const still = pmPicsOn() && getSel() === p;
  let r = null;
  if (still && got.length) r = pmEquip(p, got);
  else for (const pc of got) if (!aiPieces().some(q => aiDzSame(q, pc))) aiPutStored({uid: aiUid(), slot: pc.slot, set: pc.set, lv: pc.lv, main: pc.main, rolls: Object.assign({}, pc.rolls), char: null, lock: false});
  for (const it of check) INV.tray.push(it);
  if (got.length || check.length) save();
  const name = HFH.shortName(ch(p.id).name), subs = [];
  if (r && r.slots.length) subs.push(at('pmSlots', r.slots.join(', ')));
  if (r && r.back) subs.push(r.back === 1 ? at('pmBack1') : at('pmBackN', r.back));
  if (r && r.from.length) subs.push(at('ivFrom', r.from.map(impName).join(', ')));
  if (r && r.fresh) subs.push(at('pmFresh'));
  if (check.length) subs.push(at('pmCheck', check.length));
  if (r && r.n) toast(r.n === 1 ? at('pmOn1', name) : at('pmOnN', name, r.n), subs.join(' · '));
  else if (got.length) toast(got.length === 1 ? at('dzAdded1') : at('dzAdded', got.length), subs.join(' · '));
  else toast(at('pmNone'), subs.join(' · '));
  if (still) {
    if (r && r.slots.length) potSlot = HFH.POT_SLOTS.indexOf(r.slots[0]);
    renderCourt(); renderModal(); const b = document.querySelector('#pmPicsBtn'); if (b) b.focus();
  }
}
// like equipping in the game (and like "Ausrüsten" in the inventory): the new pieces leave the inventory or the player who
// wore them, what he wore on those slots goes back into the inventory. A player with his own circle keeps his other pieces,
// one without it starts from the pieces the inventory says he wears (a template's pieces are not his).
function pmEquip(p, pieces) {
  // the fixed "Bestes JP-Team" and the test lab with the account's inventory: only this player's circle changes. The same for a player of a team from the
  // Hub (solo), but the pictures are of your pieces: new ones also go into the inventory (mine)
  const hub = !invAway() && lent(S.teams[S.cur]), move = hub ? S.sel.kind === 'roster' : !invNoMove(), mine = hub && !move, all = aiPieces(), own = aiCircleOwn(p) ? potSlots(p) : null;
  const tpl = !own && !!(p.pot && (p.pot.set4 || p.pot.set2 || (p.pot.slots || []).some(Boolean)));
  const base = HFH.POT_SLOTS.map((s, j) => own ? (own[j] && own[j].set ? aiCirclePiece(own[j], p.id, j) : null)
    : (move && all.find(q => q.char === p.id && q.cj == null && q.slot === s)) || null);
  const fin = base.slice(), placed = new Set(), put = [], seen = [];
  for (const pc of pieces) {
    const j = HFH.POT_SLOTS.indexOf(pc.slot);
    if (j < 0 || seen.some(q => aiDzSame(q, pc))) continue;
    seen.push(pc);
    // the same piece already known (in the inventory or on a player): that one, so it is never there twice
    const same = (move || mine) && all.find(q => aiDzSame(q, pc));
    const np = same || {uid: aiUid(), slot: pc.slot, set: pc.set, lv: pc.lv, main: pc.main, rolls: Object.assign({}, pc.rolls), char: null, lock: false};
    // two different pictures for one slot: the later one goes on, the earlier one into the inventory (unless it is there)
    if (placed.has(j) && !all.some(q => aiDzSame(q, fin[j]))) put.push(fin[j]);
    fin[j] = np; placed.add(j);
  }
  const back = (move ? fin.filter((q, j) => placed.has(j) && base[j] && (!q || q.uid !== base[j].uid)).length : 0) + put.length;
  const from = [...new Set(fin.filter((q, j) => placed.has(j) && q && q.char && q.char !== p.id).map(q => q.char))];
  if (move) aiMovePieces(p.id, fin.filter(Boolean));
  else if (mine) put.push(...fin.filter((q, j) => placed.has(j) && !all.some(x => x.uid === q.uid)));
  for (const q of put) aiPutStored(aiStored(q));
  p.pot = aiPotOf(fin.filter(Boolean)); delete p.fresh; resetAsk = 0;
  return {n: placed.size, slots: HFH.POT_SLOTS.filter((s, j) => placed.has(j)), back, from: move ? from : [], fresh: tpl && fin.some(q => !q)};
}

// 7 coaches you own
const aiCoachObj = uid => S.team.coach && S.team.coach.uid === uid ? S.team.coach : S.coaches.find(x => x.uid === uid);
function aiCoachesHtml() {
  const cur = S.team.coach && S.team.coach.id ? S.team.coach.uid : null;
  const row = inst => {
    const obj = aiCoachObj(inst.uid), co = coachOf(obj); if (!co) return '';
    const r = +obj.lv || 3, L = HFH.coachLevel(obj), on = cur === inst.uid, open = AI.copen === inst.uid, ask = AI.cdel === inst.uid;
    return `<div class="ai-co${on ? ' on' : ''}" data-aico="${inst.uid}">
      <div class="ai-coh">${coachAvHtml(co, obj, false, true)}<div class="ai-con"><b data-noi18n>${esc(co.name)}</b><small data-noi18n>${esc(co.school)} · ${CO_RAR[r]} · Lv ${L} · ${HFH.coachPAs(obj).length} PA</small></div>${on ? `<span class="ai-badge">${esc(at('inTeamC'))}</span>` : ''}</div>
      <div class="fields ai-cof">
        <label class="field"><span>${esc(at('rarity'))}</span><select data-aicr="${inst.uid}">${[1, 2, 3].map(l => `<option value="${l}" ${r === l ? 'selected' : ''} data-noi18n>${CO_RAR[l]}</option>`).join('')}</select></label>
        <label class="field"><span>${esc(at('clevel'))}</span><select data-aicl="${inst.uid}">${Array.from({length: 15}, (_, i) => i + 1).map(l => `<option value="${l}" ${L === l ? 'selected' : ''}>Lv ${l}</option>`).join('')}</select></label></div>
      <div class="ai-coa">${on ? '' : `<button type="button" class="btn small" data-aicuse="${inst.uid}">${esc(at('useC'))}</button>`}
        <button type="button" class="btn small ghost" data-aicpa="${inst.uid}" aria-expanded="${open}">${esc(at('paBtn'))} <span aria-hidden="true">${open ? '▴' : '▾'}</span></button>
        ${ask ? `<span class="ai-ask"><span>${esc(at('delAsk'))}</span><button type="button" class="btn small warnb" data-aicdy="${inst.uid}">${esc(at('yes'))}</button><button type="button" class="btn small ghost" data-aicdn="${inst.uid}">${esc(at('no'))}</button></span>`
          : `<button type="button" class="btn small ghost" data-aicdel="${inst.uid}">${esc(at('del'))}</button>`}</div>
      ${on && co.id === 1 ? ukaiPickHtml('ai') : ''}
      ${open ? `<div class="ai-copa">${coachPaHtml(obj)}</div>` : ''}
    </div>`;
  };
  return `<p class="ai-p">${esc(at('coachIntro'))}</p>
    ${aiCoachPickHtml()}
    <div class="ai-colist">${S.coaches.slice().sort((a, b) => ((b.uid === cur) - (a.uid === cur)) || coachSort(a, b)).map(row).join('') || `<p class="ai-p muted">${esc(at('noCoach'))}</p>`}</div>
    <div class="ai-coadd"><p>${esc(at('addC'))}</p><div>${vCoaches().map(x => `<button type="button" data-aicadd="${x.id}" title="${esc(x.name)}" aria-label="${esc(at('addCo', x.name))}">${coachAvHtml(x, {lv: 3}, false, true)}<span data-noi18n>${esc(coachShort(x))}</span></button>`).join('')}</div></div>`;
}
// change the team's coach with one tap (06.11.2026): your saved coach of that kind (the best one when you have several), or a
// new one when you have none of that kind yet
function aiCoachPickHtml() {
  const cur = S.team.coach && S.team.coach.id ? +S.team.coach.id : 0;
  const b = (id, inner, nm) => `<button type="button" class="ai-cpk${cur === id ? ' on' : ''}" data-aicpk="${id}" aria-pressed="${cur === id}">${inner}<span data-noi18n>${esc(nm)}</span></button>`;
  return `<div class="ai-cpick"><span class="apf-l" id="aiCpkL">${esc(at('coachTeam'))}</span>
      <div class="ai-cpks" role="group" aria-labelledby="aiCpkL">${b(0, '<span class="ai-cpk0" aria-hidden="true">–</span>', at('noCoachT'))}${vCoaches(cur).map(co => b(co.id, coachAvHtml(co, (S.coaches.filter(x => x.id === co.id).sort(coachSort)[0]) || {lv: 3}, false, true), co.name.split(' ').slice(-1)[0])).join('')}</div></div>`;
}
function bindAiCoaches(root) {
  root.querySelectorAll('[data-aicpk]').forEach(b => b.addEventListener('click', () => {
    const id = +b.dataset.aicpk; save();
    if (!id) pickCoach(null);
    else if (!(S.team.coach && +S.team.coach.id === id)) { const inst = S.coaches.filter(x => x.id === id).sort(coachSort)[0] || addCoach(id); pickCoach(inst.uid); }
    aiUp(`[data-aicpk="${id}"]`);
  }));
  const set = (attr, k) => root.querySelectorAll(`[data-${attr}]`).forEach(s => s.addEventListener('change', e => { const uid = s.dataset[attr], o = aiCoachObj(uid); if (!o) return; o[k] = +e.target.value; aiUp(`[data-${attr}="${uid}"]`); }));
  set('aicr', 'lv'); set('aicl', 'level');
  root.querySelectorAll('[data-aicuse]').forEach(b => b.addEventListener('click', () => { save(); pickCoach(b.dataset.aicuse); aiUp(`[data-aicpa="${b.dataset.aicuse}"]`); }));
  root.querySelectorAll('[data-aicpa]').forEach(b => b.addEventListener('click', () => { const u = b.dataset.aicpa; AI.copen = AI.copen === u ? null : u; aiRedraw(`[data-aicpa="${u}"]`); }));
  root.querySelectorAll('[data-aicdel]').forEach(b => b.addEventListener('click', () => { AI.cdel = b.dataset.aicdel; aiRedraw(`[data-aicdn="${AI.cdel}"]`); }));
  root.querySelectorAll('[data-aicdn]').forEach(b => b.addEventListener('click', () => { const u = AI.cdel; AI.cdel = null; aiRedraw(`[data-aicdel="${u}"]`); }));
  root.querySelectorAll('[data-aicdy]').forEach(b => b.addEventListener('click', () => { save(); deleteCoach(b.dataset.aicdy); AI.cdel = null; if (AI.copen === b.dataset.aicdy) AI.copen = null; toast(at('coachDel')); aiUp('[data-aicadd]'); }));
  root.querySelectorAll('[data-ukt]').forEach(b => b.addEventListener('click', () => { const v = b.dataset.ukt; ukaiSet(v); aiUp(`#side [data-ukt="${v}"]`); }));
  root.querySelectorAll('[data-aicadd]').forEach(b => b.addEventListener('click', () => { save(); const inst = addCoach(+b.dataset.aicadd); if (!S.team.coach || !S.team.coach.id) pickCoach(inst.uid); toast(at('coachAdded')); aiUp(`[data-aicr="${inst.uid}"]`); }));
  const box = AI.copen && root.querySelector(`[data-aico="${AI.copen}"] .ai-copa`);
  if (box) { const uid = AI.copen; bindCoachPa(box, () => { const f = document.activeElement && document.activeElement.closest('.ai-copa') ? document.activeElement : null; const sel = f ? ['pap', 'pat', 'pav'].map(a => f.dataset[a] != null ? `[data-${a}="${f.dataset[a]}"]` : '').find(Boolean) : ''; aiUp(sel ? `[data-aico="${uid}"] ${sel}` : null); }, aiCoachObj(uid)); }
}

// 8 bonds: the team bonds with their stars and the collection bonds with their levels
const aiBondName = b => (b.name && (b.name[HFH.LANG] || b.name.en)) || String(b.id);
function aiCollHtml() {
  // "your team" is the Team Coach's team like in the inventory: in the test lab without its own inventory the account's team,
  // never a lab team or the fixed "Bestes JP-Team" (report 06.11.2026: the JP team's bonds showed up under "Mit deinem Team")
  const B = (HFH.DATA && HFH.DATA.collections) || [], team = new Set(teamMembers(invTeam()).map(p => p.id)), own = aiOwnChars();
  const inTeam = b => Object.keys(b.chars).some(id => team.has(+id)), mine = b => Object.keys(b.chars).some(id => own.has(+id));
  const q = AI.bq.trim().toLowerCase();
  // both kinds of bonds (05.11.2026): team bonds with their stars and collection bonds with their levels; search and filter are shared
  const kind = AI.bkind === 'coll' ? 'coll' : 'team';
  const tabs = `<div class="chips ai-bk">${[['team', at('bkTeam')], ['coll', at('bkColl')]].map(([v, l]) => aiChip('bkind', v, l, kind === v)).join('')}</div>`;
  const tools = `<div class="pk-top"><input class="pk-q" id="aiBq" type="search" placeholder="${esc(at('searchBond'))}" value="${esc(AI.bq)}" aria-label="${esc(at('searchBond'))}" autocomplete="off"></div>
    <div class="chips">${[['team', at('showTeam')], ['mine', at('showMine')], ['all', at('all')]].map(([v, l]) => aiChip('bshow', v, l, AI.bshow === v)).join('')}</div>`;
  if (kind === 'team') {
    // a team bond counts with your team when all partners are in it (bench included), with your players when you own them all;
    // "Alle" lists the bonds that exist in Global (the Team Coach only knows Global characters)
    const tIn = b => bondPossible(b, id => team.has(id)), tMine = b => bondPossible(b, id => team.has(id) || own.has(id)), tGlob = b => bondPossible(b, id => inVer(id));
    const tl = D.bonds.filter(b => (AI.bshow === 'all' ? tGlob(b) || tIn(b) : AI.bshow === 'team' ? tIn(b) : tMine(b)) && (!q || b.name.toLowerCase().includes(q) || b.chars.some(id => ch(id) && ch(id).name.toLowerCase().includes(q))))
      .sort((a, b) => (tIn(b) - tIn(a)) || a.name.localeCompare(b.name));
    const trow = b => `<div class="ai-bd${tIn(b) ? ' team' : ''}"><div class="ai-bdn"><b data-noi18n>${esc(b.name)}</b><span class="ai-bdm">${b.chars.map(id => { const c = ch(id); return c ? `<span class="${team.has(id) ? 'tm' : ''}"><span class="rh">${HFH.ART.head(c)}</span><span data-noi18n>${esc(HFH.shortName(c.name))}</span></span>` : ''; }).join('')}</span></div>${bstarCtl(b)}</div>`;
    const nSet = Object.keys(S.bstar || {}).filter(id => D.bondById[id]).length;
    return `${tabs}<p class="ai-p">${esc(at('tbIntro'))}</p>${tools}
      <p class="ai-sum">${at('tbSum', fmt(tl.length), fmt(nSet))}</p>
      <div class="ai-blist">${tl.map(trow).join('') || `<p class="ai-p muted">${esc(at('tbNone'))}</p>`}</div>`;
  }
  const list = B.filter(b => (AI.bshow === 'all' || (AI.bshow === 'team' ? inTeam(b) : mine(b))) && (!q || aiBondName(b).toLowerCase().includes(q) || Object.keys(b.chars).some(id => ch(+id) && ch(+id).name.toLowerCase().includes(q))))
    .sort((a, b) => (inTeam(b) - inTeam(a)) || aiBondName(a).localeCompare(aiBondName(b)));
  const lvTxt = l => l ? 'Lv ' + l : at('off');
  const who = collWho(), AUTO = collAutoNow(), own1 = collUpN(AUTO), read = AUTO && S.coll.scan;
  const row = b => {
    const cur = S.coll.lv[b.id], nm = aiBondName(b), out = AUTO && !AUTO[b.id] && !collUp(b.id, 0);
    // off because a member is missing: the list shows which one
    const mem = Object.entries(b.chars).map(([id, stat]) => { const c = ch(+id), miss = out && !who(+id); return c ? `<span class="${miss ? 'miss' : team.has(+id) ? 'tm' : ''}"><span class="rh">${HFH.ART.head(c)}</span><span data-noi18n>${esc(HFH.shortName(c.name))} · ${esc(STATDE[stat] || stat)}${miss ? `<span class="vh"> (${esc(at('bondLack'))})</span>` : ''}</span></span>` : ''; }).join('');
    return `<div class="ai-bd${inTeam(b) ? ' team' : ''}"><div class="ai-bdn"><b data-noi18n>${esc(nm)}</b><span class="ai-bdm">${mem}</span></div>
      ${AUTO ? (out ? `<span class="ai-bdauto">${esc(at('bondMissing'))}</span>` : collAutoSel(b.id, AUTO[b.id], nm, 'data-aib')) : `<select data-aib="${b.id}" aria-label="${esc(at('bondLv', nm))}"><option value="" ${cur == null ? 'selected' : ''}>${esc(at('std', lvTxt(+S.coll.def)))}</option>${[0, 1, 2, 3, 4, 5].map(l => `<option value="${l}" ${cur != null && +cur === l ? 'selected' : ''}>${esc(lvTxt(l))}</option>`).join('')}</select>`}</div>`;
  };
  // the level for all bonds only where nothing is computed (23.12.2026: next to the computed levels it did nothing)
  return `${tabs}<p class="ai-p">${esc(at('collIntro'))}${AUTO ? '' : ' ' + esc(at('collSet'))}</p>
    ${AUTO ? `<p class="ai-p">${esc(at(read ? 'collReadInfo' : 'collAutoInfo'))}</p>` : `<label class="field ai-cdef"><span>${esc(at('collDef'))}</span><select id="aiCdef">${[0, 1, 2, 3, 4, 5].map(l => `<option value="${l}" ${+S.coll.def === l ? 'selected' : ''}>${esc(lvTxt(l))}</option>`).join('')}</select></label>`}
    ${tools}
    <div class="ai-qb"><p class="ai-sum">${read ? at('bondSumG', fmt(list.length)) : at('bondSum', fmt(list.length), fmt(own1))}</p>${own1 && !read ? `<button type="button" class="btn small ghost" id="aiBreset">${esc(at('bondReset'))}</button>` : ''}</div>
    <div class="ai-blist">${list.map(row).join('') || `<p class="ai-p muted">${esc(at('noBonds'))}</p>`}</div>`;
}
function bindAiColl(root) {
  const cd = root.querySelector('#aiCdef'); if (cd) cd.addEventListener('change', e => { S.coll.def = +e.target.value; aiUp('#aiCdef'); });
  root.querySelectorAll('[data-aig="bkind"]').forEach(b => b.addEventListener('click', () => { AI.bkind = b.dataset.aiv; aiRedraw(`[data-aig="bkind"][data-aiv="${AI.bkind}"]`); }));
  bindBstar(root, sel => aiUp(sel));
  const br = root.querySelector('#aiBreset'); if (br) br.addEventListener('click', () => { collReset(); aiUp('#aiBq'); });
  root.querySelectorAll('[data-aib]').forEach(s => s.addEventListener('change', e => { const id = s.dataset.aib; if (e.target.value === '') delete S.coll.lv[id]; else S.coll.lv[id] = +e.target.value; aiUp(`[data-aib="${id}"]`); }));
  root.querySelectorAll('[data-aig="bshow"]').forEach(b => b.addEventListener('click', () => { AI.bshow = b.dataset.aiv; aiRedraw(`[data-aig="bshow"][data-aiv="${AI.bshow}"]`); }));
  const q = root.querySelector('#aiBq');
  q.addEventListener('input', e => { AI.bq = e.target.value; const pos = e.target.selectionStart; aiRedraw('#aiBq'); const n = $('#aiBq'); if (n && pos != null) n.setSelectionRange(pos, pos); });
}

// 9 the analysis
const AI_CATS = [['plan', 'cPlan'], ['chars', 'cChars'], ['mem', 'cMem'], ['pot', 'cPot'], ['coach', 'cCoach'], ['upg', 'cUpg']];
const AI_CATK = {plan: 'plan', chars: 'roster', mem: 'mem', pot: 'pot', coach: 'coach', upg: 'skill'};
// the order of the groups in the list of single suggestions
const AI_GRP = [['chars', 'gChars'], ['pot', 'gPot'], ['mem', 'gMem'], ['plan', 'gPlan'], ['coach', 'gCoach']];
// The end of the Team Coach (06.11.2026): potentials from your inventory for every player of the match who matters. Without an analysis
// from the guide (aiPotPlan): the players by what the guide's best build is worth for the team (scorers, and the players whose stats
// pass on to the others), each takes the guide's build filled with your best pieces that nobody before him took (aiBuilds), against
// what he wears on the same scale (aiBuildVal: the guide's distance of his 4-set and 2-set plus the value of each piece); a swap from
// 0.3 (a third of a percent of the score in the guide's test) on. After an analysis the plan tested in your team (aiPotTeam).
function aiBuildVal(id, pieces) {
  const G = HFH.POT_GUIDE, g = G && G.chars[id]; if (!g || !pieces.length) return null;
  const W = {}; for (const [k, w] of g.subs || []) if (w > 0) W[k] = w;
  const n = {}; pieces.forEach(p => { n[p.set] = (n[p.set] || 0) + 1; });
  const s4 = Object.keys(n).find(x => n[x] >= 4), s2 = Object.keys(n).find(x => x !== s4 && n[x] >= 2) || (s4 && n[s4] >= 6 ? s4 : null);
  const four = [[g.s4, 0], ...(g.f4 || [])], twos = g.f2 && g.f2.length ? g.f2 : [[g.two, 0]];
  const low = l => Math.min(0, ...l.map(x => +x[1] || 0)) - 1;
  const e4 = s4 && four.find(([x]) => x === s4), grp = s2 && Object.keys(G.groups).find(k => G.groups[k].includes(s2)), e2 = grp && twos.find(([k]) => k === grp);
  let v = (e4 ? +e4[1] : low(four)) + (e2 ? +e2[1] : low(twos));
  for (const p of pieces) v += aiPieceVal(g, W, p);
  return v;
}
function aiPotPlan(T) {
  const all = aiPieces(); if (!all.length) return [];
  const playing = impPlaying(T).filter(id => impMember(T, id)), team = new Set(teamMembers(T).map(p => p.id)), play = new Set(playing);
  const pool0 = all.filter(p => !p.char || play.has(p.char) || !team.has(p.char));
  const v0 = new Map(playing.map(id => { const b = aiBuilds(id, pool0)[0]; return [id, b ? b.v : -1e9]; }));
  const order = playing.slice().sort((a, b) => v0.get(b) - v0.get(a));
  const taken = new Set(), out = [];
  for (const id of order) {
    const q = impMember(T, id), hasPot = !!(q && q.pot && (q.pot.set4 || q.pot.set2)), cur = all.filter(p => p.char === id && !taken.has(p.uid));
    const best = aiBuilds(id, pool0.filter(p => !taken.has(p.uid)))[0];
    if (!best || best.pieces.length < 6 || best.pieces.some(x => !x)) { if (!hasPot && !cur.length) out.push({id, kind: 'none'}); cur.forEach(p => taken.add(p.uid)); continue; }
    const changed = best.pieces.filter(p => p.char !== id);
    // nothing new for him, or potentials hardly matter for him (under 0.3 % in the guide's test)
    if (!changed.length || best.v < 0.3) { cur.forEach(p => taken.add(p.uid)); continue; }
    if (cur.length) { const cv = aiBuildVal(id, cur); if (cv == null ? cur.length >= 6 : best.v - cv < 0.3) { cur.forEach(p => taken.add(p.uid)); continue; } }
    out.push({id, kind: hasPot || cur.length ? 'swap' : 'equip', pieces: best.pieces, changed, s4: best.s4, s2: best.s2});
    best.pieces.forEach(p => taken.add(p.uid));
  }
  return out;
}
const aiSameBuff = (a, b) => { const ks = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]); for (const k of ks) if (Math.abs((+(a || {})[k] || 0) - (+(b || {})[k] || 0)) > 0.011) return false; return true; };
// what the section shows: the tested plan while the analysis fits the team, else the guide's plan
function aiPotView() {
  const res = AI.res;
  if (res && res.pplan && res.keyNow === curKey()) {
    const have = new Set(aiPieces().map(p => p.uid));
    const rows = res.pplan.acc.map(x => { const q = impMember(S.team, x.id), done = !!(q && q.pot && aiSameBuff(q.pot.buff, aiPotOf(x.pieces).buff));
      return Object.assign({}, x, {done, miss: !done && x.pieces.some(p => !have.has(p.uid))}); });
    return {tested: true, rows: [...rows, ...res.pplan.none]};
  }
  return {tested: false, rows: aiPotPlan(S.team)};
}
function aiPotSugHtml() {
  const V = aiPotView(), sg = V.rows;
  if (!sg.length && !V.tested) return '';
  const sets = x => !x.s4 ? '' : x.s2 && x.s2 !== x.s4 ? `4× ${x.s4} + 2× ${x.s2}` : `6× ${x.s4}`;
  const row = (x, i) => { const c = ch(x.id), nm = HFH.shortName(c.name);
    const txt = x.kind === 'none' ? at('psNone', nm) : x.kind === 'equip' ? at('psEquip', nm, sets(x) || '6') : at('psSwap', nm, HFH.POT_SLOTS.filter(s => x.changed.some(p => p.slot === s)).join(', '));
    const btn = x.kind === 'none' ? '' : x.done ? `<span class="ai-ok">✓ ${esc(at('applied'))}</span>` : `<button type="button" class="btn small primary" data-aipsg="${i}" ${x.miss ? 'disabled' : ''}>${esc(at(x.kind === 'equip' ? 'psEquipB' : 'psSwapB'))}</button>`;
    return `<div class="ai-ps${x.done ? ' done' : ''}"><span class="rh">${HFH.ART.head(c)}</span><p><span data-noi18n>${esc(txt)}</span>${x.pct != null ? ` <span class="imp-gain sm">+${esc(pct(x.pct))}</span>` : ''}${x.miss ? `<small class="ai-warn sm">${esc(at('missing'))}</small>` : ''}</p>${btn}</div>`; };
  const n = sg.filter(x => x.kind !== 'none' && !x.done && !x.miss).length;
  return `<section class="scard ai-psug"><h3>${esc(at('psTitle'))}</h3><p class="ai-p muted">${esc(at(V.tested ? 'psTested' : 'psGuide'))}</p>
      ${sg.length ? sg.map(row).join('') : `<p class="ai-none">${esc(at('psNoGain'))}</p>`}
      ${n > 1 ? `<div class="ai-qb"><button type="button" class="btn small" id="aiPsAll">${esc(at('psAll'))}</button></div>` : ''}</section>`;
}
// like "Übernehmen" of the evaluation: the pieces change hands in the inventory (not for the lab with the account's inventory or
// the fixed team, there the player gets copies), then the players wear them; a tested plan stays valid for the rest of its rows
function aiPotTake(xs) {
  const res = AI.res, fresh = !!(res && res.keyNow === curKey());
  if (!invNoMove()) aiMoveMany(xs);
  for (const x of xs) aiPotSet(S.team, x.id, x.pieces);
  migrateTeam(S.team); fixMems(S.team); save();
  if (fresh) {
    res.keyNow = curKey();
    // the analysis knows what changed: suggestions that need these players' potentials or pieces no longer fit, and the team
    // potentials of the list count as applied once every row is
    if (res.pplan) {
      for (const x of xs) res.applied.add({keys: ['pot:' + x.id, ...x.pieces.map(p => 'pc:' + p.uid)], needs: [x.id], drops: []});
      const V = aiPotView(); if (res.pplan.cand && V.rows.filter(x => x.kind !== 'none').every(x => x.done)) res.applied.add(res.pplan.cand);
    }
  }
  renderAll(); toast(at('psDone'));
}
function aiEvalHtml() {
  const T = S.team, own = aiOwnChars(), mems = aiOwnMems(), pieces = aiPieces(), CT = collTeam();
  const nSt = [1, 2, 3, 4, 5, 6].filter(i => T.slots[i]).length, nB = T.bench.filter(Boolean).length, nSubs = (T.subs || []).filter(s => s.in && s.out).length;
  const preset = impPlaying(T).map(id => impMember(T, id)).filter(p => p && p.pot && (p.pot.set4 || p.pot.set2) && potPresetKey(p.pot, p.id) !== 'custom');
  return `<p class="ai-p">${esc(at('evalIntro'))}</p>
    <div class="ai-in"><p><b>${esc(at('sumTeamT'))}</b> <span data-noi18n>${esc(S.teamName)}</span> · ${esc(at('sumTeam', nSt, T.libero ? '✓' : '–', nB, nSubs))}</p>
      <p><b>${esc(at('sumOwnT'))}</b> ${esc(CT.collAuto ? at('sumOwnA', fmt(own.size), fmt(mems.size), fmt(pieces.length), S.coaches.length, fmt((HFH.DATA.collections || []).filter(b => HFH.collLevel(CT, b.id)).length)) : at('sumOwn', fmt(own.size), fmt(mems.size), fmt(pieces.length), S.coaches.length, S.coll.def, Object.keys(S.coll.lv).length))}</p></div>
    ${AI.cats.pot && preset.length ? `<p class="ai-warn" data-noi18n>${esc(at('presetWarn', preset.map(p => impName(p.id)).join(', ')))}</p>` : ''}
    <div class="ai-cats">${AI_CATS.map(([k, l]) => `<label class="check"><input type="checkbox" data-aicat="${k}" ${AI.cats[k] ? 'checked' : ''} ${AI.run ? 'disabled' : ''}> ${esc(at(l))}</label>`).join('')}</div>
    <div id="aiEval" aria-live="polite">${aiEvalBody()}</div>
    <div id="aiPsug">${AI.run ? '' : aiPotSugHtml()}</div>`;
}
function aiPhase(R) { return R.phase === 'D' ? at('phD', fmt(R.n)) : R.phase === 0 ? at('ph0') : R.phase === 'P' ? at('phP', R.who) : R.phase === 1 ? at('ph1', fmt(R.n)) : R.phase === 2 ? at('ph2', fmt(R.n)) : R.phase === 'L' ? at('phL', R.n) : R.phase === 'R' ? at('phRef') : R.phase === 'N' ? at('phN') : at('ph3'); }
// ---- Team Coach "Alle 4 Specialties" (08.11.2026): every tab named after a lineup specialty gets a team with exactly that
// lineup specialty, optimized against the opponent it counters; a free team without that rule is calculated next to it
const AI_ALL = [['receive', /^(receive|annahme)$/i, 'Receive', 'quick'], ['power', /^power( ?attack)?$/i, 'Power Attack', 'receive'],
  ['quick', /^quick( ?attack)?$/i, 'Quick Attack', 'block'], ['block', /^block$/i, 'Block', 'power']];
const SPEC_NEED = k => k === 'receive' ? 5 : 4;
//~X_UI.90
// what changed between two teams on the court and the libero ("Pos 3: A → B"), for the steps of "Alle 4 Specialties"
function aiDiffTxt(A, B) {
  const nm = p => p ? impName(p.id) : '–', out = [];
  for (const s of ['1', '2', '3', '4', '5', '6']) { const a = A.slots[s], b = B.slots[s]; if ((a && a.id) !== (b && b.id)) out.push(`Pos ${s}: ${nm(a)} → ${nm(b)}`); }
  if ((A.libero && A.libero.id) !== (B.libero && B.libero.id)) out.push(`Libero: ${nm(A.libero)} → ${nm(B.libero)}`);
  return out.join(', ');
}
const aiStep = (kind, txt, pct) => { if (aiAll && aiAll.steps) aiAll.steps.push({kind, txt, pct: pct == null ? null : pct}); };
const aiWait = () => new Promise(res => { const t = setInterval(() => { if (!AI.run) { clearInterval(t); res(); } }, 300); });
const aiMio = x => x == null ? '–' : (x / 1e6).toLocaleString(HFH.LOC(), {minimumFractionDigits: 1, maximumFractionDigits: 1}) + (HFH.LANG === 'de' ? ' Mio.' : ' M');
const specName = k => ({receive: 'Receive', power: 'Power', quick: 'Quick', block: 'Block'})[k] || k;
// lineup tags of the 7 starters (the libero counts too, like the engine)
function specCount(T) {
  const cnt = {power: 0, block: 0, quick: 0, receive: 0};
  for (const p of [...Object.values(T.slots || {}), T.libero]) { const c = p && ch(p.id); if (c) for (const s of c.specialty) { const k = s.toLowerCase(); if (cnt[k] != null) cnt[k]++; } }
  return cnt;
}
const hasSpec = (T, k) => specCount(T)[k] >= SPEC_NEED(k);
const aiAvg = async (T, cc, n) => { const r = await spRun([{team: simTeamOf(T), from: 0, to: n}], cc, () => {}, () => aiAll && aiAll.stop); return r ? aiMean(r[0].scores) : null; };
// bring the team to the lineup specialty k: swap starters for owned players with the tag, the best swap first (16 matches each)
async function aiForceSpec(k, cc) {
  for (let step = 0; step < 6 && !hasSpec(S.team, k); step++) {
    if (aiAll.stop) return false;
    aiAll.phase = 'tags';  aiEvalDraw();
    const own = aiChars(), inTeam = new Set(teamMembers(S.team).map(p => baseName(ch(p.id).name)));
    const tagged = [...own.values()].filter(p => { const c = ch(p.id); return c && c.pos !== 'Li' && c.specialty.some(s => s.toLowerCase() === k) && !inTeam.has(baseName(c.name)); });
    const cands = [];
    for (const s of Object.keys(S.team.slots)) {
      const old = S.team.slots[s]; if (!old || ch(old.id).specialty.some(x => x.toLowerCase() === k)) continue;
      for (const p of tagged) { const U = clone(S.team); U.slots[s] = clone(p); delete U.slots[s].fresh;
        (U.subs || []).forEach(x => { if (x.out === old.id) x.out = p.id; }); if (U.blockLead === old.id) U.blockLead = null; if (U.finisher === old.id) U.finisher = null;
        U.opening = (U.opening || []).map(x => x === old.id ? p.id : x); if (U.coach && U.coach.target === old.id) U.coach.target = p.id;
        try { aiFix(U); cands.push(U); } catch (e) { /* skip */ } }
    }
    // the libero can bring a receive tag too
    if (k === 'receive') for (const p of own.values()) { const c = ch(p.id); if (c && c.pos === 'Li' && c.specialty.some(s => s.toLowerCase() === 'receive') && (!S.team.libero || S.team.libero.id !== p.id) && !inTeam.has(baseName(c.name))) { const U = clone(S.team); U.libero = clone(p); delete U.libero.fresh; aiFix(U); cands.push(U); } }
    if (!cands.length) return false;
    const r = await spRun(cands.map(U => ({team: simTeamOf(U), from: 0, to: 16})), cc, () => {}, () => aiAll.stop); if (!r) return false;
    // prefer swaps that reach more tags, then the score
    let best = -1, bv = -Infinity; cands.forEach((U, i) => { const v = specCount(U)[k] * 1e12 + aiMean(r[i].scores); if (v > bv) { bv = v; best = i; } });
    aiStep('tag', `${aiDiffTxt(S.team, cands[best])} · ${HFH.LANG === 'de' ? 'bringt den Tag' : 'brings the tag'} ${specName(k)} (${specCount(cands[best])[k]})`);
    S.team = cands[best]; S.teams[S.cur].team = S.team; save(); renderAll();
  }
  return hasSpec(S.team, k);
}
// school bonus: 4 starters (libero included) of one school, it lasts the whole match even if they are subbed out
function schoolCount(T) { const c = {}; for (const p of [...Object.values(T.slots || {}), T.libero]) { const x = p && ch(p.id); if (x && x.school) c[x.school] = (c[x.school] || 0) + 1; } return c; }
const hasSchool = (T, sc) => (schoolCount(T)[sc] || 0) >= 4;
// bring the team to 4 players of school sc without losing the lineup specialty k (16 matches per swap)
async function aiForceSchool(sc, k, cc) {
  for (let step = 0; step < 4 && !hasSchool(S.team, sc); step++) {
    if (aiAll.stop) return false;
    const own = aiChars(), inTeam = new Set(teamMembers(S.team).map(p => baseName(ch(p.id).name)));
    const pool = [...own.values()].filter(p => { const c = ch(p.id); return c && c.school === sc && !inTeam.has(baseName(c.name)); });
    const cands = [];
    for (const s of Object.keys(S.team.slots)) {
      const old = S.team.slots[s]; if (!old || ch(old.id).school === sc || old.id === S.team.coach?.target) continue;
      for (const p of pool) { if (ch(p.id).pos === 'Li') continue; const U = clone(S.team); U.slots[s] = clone(p); delete U.slots[s].fresh;
        (U.subs || []).forEach(x => { if (x.out === old.id) x.out = p.id; }); if (U.blockLead === old.id) U.blockLead = null; if (U.finisher === old.id) U.finisher = null;
        U.opening = (U.opening || []).map(x => x === old.id ? p.id : x);
        if (k && !hasSpec(U, k)) continue; try { aiFix(U); cands.push(U); } catch (e) { /* skip */ } }
    }
    for (const p of pool) if (ch(p.id).pos === 'Li' && (!S.team.libero || ch(S.team.libero.id).school !== sc)) { const U = clone(S.team); U.libero = clone(p); delete U.libero.fresh; aiFix(U); if (!k || hasSpec(U, k)) cands.push(U); }
    if (!cands.length) return false;
    const r = await spRun(cands.map(U => ({team: simTeamOf(U), from: 0, to: 16})), cc, () => {}, () => aiAll.stop); if (!r) return false;
    let best = -1, bv = -Infinity; cands.forEach((U, i) => { const v = (schoolCount(U)[sc] || 0) * 1e12 + aiMean(r[i].scores); if (v > bv) { bv = v; best = i; } });
    aiStep('school', `${aiDiffTxt(S.team, cands[best])} · ${HFH.LANG === 'de' ? 'für den Schulbonus' : 'for the school bonus'} ${sc} (${schoolCount(cands[best])[sc] || 0}/4)`);
    S.team = cands[best]; S.teams[S.cur].team = S.team; save(); renderAll();
  }
  return hasSchool(S.team, sc);
}
// schools you could field: at least 4 owned players (libero included), the engine's exception Kamomedai left out
function aiSchools() { const c = {}; for (const p of aiChars().values()) { const x = ch(p.id); if (x && x.school && x.school !== 'Kamomedai') c[x.school] = (c[x.school] || 0) + 1; } return Object.keys(c).filter(k => c[k] >= 4); }
//~X_UI.91
const QT_SEC = 18, QT_MIN = 1200, QT_MAX = 5500;   // how long it searches, and how many matches that is at least and at most
// starts = matches / div, how many teams are improved side by side and for how many rounds, cards per place, matches of the first and the second look, how many get the second
const QT_PAR = {div: 36, beam: 2, narrow: 1, per: 5, n1: 8, n2: 40, top: 10};
// N and R cards count as yours, the same switch as on "For you"
const qtPrefs = () => { try { return JSON.parse(localStorage.getItem('hfhme:prefs')) || {}; } catch (e) { return {}; } };
const qtNr = v => { if (v != null) try { localStorage.setItem('hfhme:prefs', JSON.stringify(Object.assign(qtPrefs(), {nr: v}))); } catch (e) { /* private window */ } return qtPrefs().nr !== false; };
function qtOwn() {
  const s = new Set(aiOwnChars()), off = new Set((aiOwn().off || []).map(Number));
  if (qtNr()) for (const c of vChars()) if ((c.rarity === 'N' || c.rarity === 'R') && !off.has(c.id)) s.add(c.id);
  return [...s].filter(id => ch(id) && inVer(id));
}
// so many different players, liberos not counted: six make a team
const qtCount = ids => new Set(ids.map(ch).filter(c => c.pos !== 'Li').map(c => baseName(c.name))).size;
// everything the search needs to know about your cards: mk(id) = the card as it plays, val = what it is probably worth, pos = the best first
function qtCtx(ids) {
  const R = HFH.PTEAM[VER.v === 'jp' ? 'jp' : 'gl'], opp = ['receive', 'power', 'quick', 'block'].includes(S.cc.oppSpecialty) ? S.cc.oppSpecialty : 'power', roster = invRoster(), made = new Map(), bare = new Set(), home = homeTeam();
  const part = id => { const x = R.T[id] && R.T[id][opp]; return x ? Math.max(0, +x[1] || 0) : 0; }, nm = id => baseName(ch(id).name);
  const mk = id => {
    if (!made.has(id)) { const r = roster[id]; if (!r || cardBare(r)) { bare.add(id); made.set(id, impFull(id)); } else { const p = clone(r); delete p.fresh; fixRes(p); made.set(id, p); } }
    return clone(made.get(id)); };
  // its part in its own best team and its rarity, less when your card is not built yet
  const val = new Map(ids.map(id => { const p = mk(id); return [id, (part(id) + (QT_RAR[ch(id).rarity] || 0)) * (bare.has(id) ? 1 : Math.min(1, ratingOf(p).total / (ratingOf(impFull(id)).total || 1)))]; }));
  const pos = {S: [], WS: [], MB: [], OP: [], Li: []}, best = (a, b) => val.get(b) - val.get(a); ids.forEach(id => pos[ch(id).pos].push(id)); Object.values(pos).forEach(l => l.sort(best));
  return {R, opp, own: new Set(ids), val, pos, mk, nm, part, bare, home, all: ids.filter(id => ch(id).pos !== 'Li').sort(best), coach: home && home.coach && home.coach.id ? home.coach : null};
}
// repairs a new team; null when it breaks a rule (an empty place, the same player twice)
function qtOk(X, T) {
  if (X.coach) T.coach = Object.assign(clone(X.coach), {target: +T.attackRest || 'random'});
  try { aiFix(T); } catch (e) { return null; }
  const n = teamMembers(T).map(p => X.nm(p.id)); return QT_KS.some(s => !T.slots[s]) || new Set(n).size < n.length ? null : T;
}
const qtKey = T => [QT_KS.map(s => T.slots[s].id), T.libero ? T.libero.id + T.liberoFor : 0, (T.subs || []).map(s => s.out + '>' + s.in + '@' + s.afterRally).sort(), T.attackRest || 0, (T.opening || []).join(), !!T.concedeFirst].join('|');
// a measured team with your cards: yours stay, the others are replaced, the most important first. off = what is probably lost by that
function qtFill(X, t) {
  const id = i => i == null ? null : X.R.P[i].id, T = emptyTeam(), subs = t.subs || [], bench = t.bench.map(id).filter(Boolean), need = [...QT_KS.map(s => [s, id(t.slots[s])]), ['L', id(t.libero)]].filter(x => x[1]);
  const map = new Map(), used = new Set(), names = new Set(), take = (a, b) => { map.set(a, b); if (b) { used.add(b); names.add(X.nm(b)); } }, free = l => l.find(i => !used.has(i) && !names.has(X.nm(i)));
  let off = 0;
  for (const i of [...need.map(x => x[1]), ...bench]) if (X.own.has(i) && !names.has(X.nm(i))) take(i, i);
  for (const [s, i] of need.filter(x => !map.has(x[1])).sort((a, b) => X.part(b[1]) - X.part(a[1]))) { const c = free(X.pos[ch(i).pos]) || (s !== 'L' && free(X.all)) || null; take(i, c); off += 0.5 + X.part(i) - (c ? X.part(c) : 0); }
  for (const [s, i] of need) { const c = map.get(i); if (s === 'L') T.libero = c ? X.mk(c) : null; else T.slots[s] = c ? X.mk(c) : null; }
  if (QT_KS.some(s => !T.slots[s])) return null;
  T.subs = [];
  for (const s of subs) {   // who comes in: yours, else your best one of that position if he is worth more than the one who leaves
    const out = map.get(+s.out); if (!out) continue;
    if (!map.get(+s.in)) { const c = free(X.pos[ch(+s.in).pos]); off += X.part(+s.in); if (!c || X.val.get(c) <= X.val.get(out)) continue; take(+s.in, c); off -= X.part(c); }
    T.subs.push({afterRally: s.afterRally, out, in: map.get(+s.in)}); }
  const on = new Set([...QT_KS.map(s => T.slots[s].id), (T.libero || {}).id]), sit = [...new Set([...T.subs.map(s => s.in), ...bench.map(b => map.get(b))])].filter(i => i && !on.has(i)).slice(0, 6);
  sit.forEach((i, k) => { T.bench[k] = X.mk(i); on.add(i); });
  const ref = v => { const c = map.get(+v); return c && on.has(c) ? c : null; };
  Object.assign(T, {liberoFor: T.libero ? t.liberoFor : 'off', opening: (t.opening || []).map(ref), attackRest: ref(t.attackRest), blockLead: ref(t.blockLead), finisher: ref(t.finisher), finishPoint: t.finishPoint, concedeFirst: t.concedeFirst, concedeSpikes: t.concedeSpikes});
  return qtOk(X, T) && {T, off};
}
// six starters by rarity, as somebody without a plan would do it: what the result is compared with, and one of the starts
function qtSimple(X) {
  const T = emptyTeam(), used = new Set(), names = new Set(), rar = ['SP', 'UR', 'SSR', 'SR', 'R', 'N'], by = l => l.slice().sort((a, b) => rar.indexOf(ch(a).rarity) - rar.indexOf(ch(b).rarity));
  const pick = l => { const c = by(l).find(i => !used.has(i) && !names.has(X.nm(i))); if (c) { used.add(c); names.add(X.nm(c)); return X.mk(c); } return null; };
  ['S', 'WS', 'MB', 'OP', 'WS', 'MB'].forEach((p, i) => { T.slots[i + 1] = pick(X.pos[p]) || pick(X.all); });
  if (QT_KS.some(s => !T.slots[s])) return null;
  T.libero = pick(X.pos.Li); T.liberoFor = T.libero ? 'MB' : 'off'; return qtOk(X, T);
}
// the attackers who are on the court at some time, the best first
const qtHit = (X, T) => [...new Set([...QT_KS.map(s => T.slots[s].id), ...(T.subs || []).map(s => +s.in)])].filter(i => ['WS', 'OP', 'MB'].includes(ch(i).pos)).sort((a, b) => X.val.get(b) - X.val.get(a));
const qtMain = (T, id) => { T.attackRest = id; T.opening = []; };
// n starts: the teams with the least loss, first those built around a card you have, each also with its next two attackers in front
function qtStarts(X, n) {
  const seen = new Set(), out = [], put = T => { const k = T && qtKey(T); if (T && !seen.has(k)) { seen.add(k); out.push({T, s: [], a: 0}); } }, L = [];
  for (const id of Object.keys(X.R.T)) for (const [sp, x] of Object.entries(X.R.T[id])) { const f = qtFill(X, x[3]); if (f) L.push({T: f.T, h: x[0] - f.off + (sp === X.opp ? 1 : 0), my: X.own.has(+id)}); }
  L.sort((a, b) => b.h - a.h); const my = L.filter(x => x.my).slice(0, Math.ceil(n * 0.2)), rest = L.filter(x => !my.includes(x));
  for (const x of my.concat(rest)) { if (out.length >= n) break; put(x.T); qtHit(X, x.T).slice(0, 3).forEach(id => { if (+x.T.attackRest !== id) { const U = clone(x.T); qtMain(U, id); put(qtOk(X, U)); } }); }
  return out.slice(0, n);
}
// every change of one round: [what it touches, how]. Two changes that touch different things can be made together
function qtMoves(X, T, per) {
  const out = [], add = (k, f) => out.push({k, f}), mem = teamMembers(T), inT = new Set(mem.map(p => p.id)), names = new Set(mem.map(p => X.nm(p.id))), subs = T.subs || [], hit = qtHit(X, T);
  const rest = (pos, old) => X.pos[pos].filter(i => !inT.has(i) && (!names.has(X.nm(i)) || (old && X.nm(i) === X.nm(old))));
  for (const old of impPlaying(T)) for (const i of rest(ch(old).pos, old).slice(0, per)) add(['c' + old, 'n' + X.nm(i)], U => impReplace(U, old, X.mk(i)));
  QT_KS.forEach((a, i) => QT_KS.slice(i + 1).forEach(b => add(['s' + a, 's' + b], U => { [U.slots[a], U.slots[b]] = [U.slots[b], U.slots[a]]; })));
  if (T.libero) for (const v of ['MB', 'WS', 'OP', 'S']) if (v !== T.liberoFor) add(['li'], U => { U.liberoFor = v; });
  add(['tr'], U => { U.concedeFirst = !U.concedeFirst; });
  hit.slice(0, 4).forEach(id => { if (+T.attackRest !== id) add(['at', 'c' + id], U => qtMain(U, id)); }); if (T.attackRest) add(['at'], U => qtMain(U, null));
  if (subs.length < 4) for (const s of QT_KS) { const o = T.slots[s].id; if (subs.some(x => +x.out === o)) continue;
    for (const i of rest(ch(o).pos, 0).slice(0, 3)) for (const r of [1, 2]) add(['c' + o, 'n' + X.nm(i)], U => { const f = U.bench.findIndex(x => !x); if (f < 0) throw QT_STOP; U.bench[f] = X.mk(i); U.subs = (U.subs || []).concat({afterRally: r, out: o, in: i}); }); }
  for (const s of subs) { const it = x => +x.out === +s.out && +x.in === +s.in;
    add(['c' + s.in, 'c' + s.out], U => { U.subs = U.subs.filter(x => !it(x)); U.bench = U.bench.map(p => p && p.id === +s.in ? null : p); });
    for (const r of [s.afterRally - 1, s.afterRally + 1]) if (r >= 1 && r <= 4) add(['c' + s.out], U => { U.subs = U.subs.map(x => it(x) ? Object.assign({}, x, {afterRally: r}) : x); }); }
  return out;
}
const qtWith = (X, T, moves) => { const U = clone(T); try { moves.forEach(m => m.f(U)); } catch (e) { return null; } return qtOk(X, U); };
// the search. Q: {X, cc, stop, n (matches so far), max, onBest(candidate), onTick()}. Throws QT_STOP when it is stopped, QT_NONE when no team can be made.
// "Keep searching" is the next pass: other starts (seen = what was tried), other matches, and the best team so far goes on from there (from)
async function qtSearch(Q) {
  const X = Q.X, P = Q.par || QT_PAR, off = 300 * Q.pass, neu = T => ({T, s: [], a: 0});
  const play = async (L, to) => {
    const at = Q.n, r = await spRun(L.map(c => ({team: simTeamOf(c.T), from: off + c.s.length, to: off + to})), Q.cc, d => { Q.n = at + d; Q.onTick(); }, () => Q.stop); if (!r) throw QT_STOP;
    L.forEach((c, i) => { c.s = c.s.concat(r[i].scores); c.a = aiMean(c.s); }); return L.sort((a, b) => b.a - a.a); };
  const best = c => { if (!Q.best || c.a > Q.best.a) { Q.best = c; Q.onBest(c); } return c; }, fresh = n => qtStarts(X, n).filter(c => { const k = qtKey(c.T); return !Q.seen.has(k) && Q.seen.add(k); });
  // the first few teams also show how fast this device is
  const t0 = performance.now(), own = (Q.from ? [Q.from] : [X.home && QT_KS.every(s => X.home.slots[s]) ? clone(X.home) : null, qtSimple(X)]).filter(Boolean).map(neu), probe = own.concat(Q.max ? [] : fresh(10));
  if (!probe.length) throw QT_NONE;
  own.forEach(c => Q.seen.add(qtKey(c.T))); await play(probe, 4);
  if (!Q.max) Q.max = Q.fix || Math.max(QT_MIN, Math.min(QT_MAX, Math.round(Q.n / (performance.now() - t0) * 1000 * QT_SEC)));
  const n = Math.round(Q.max / P.div), more = fresh(n * (Q.pass + 1));
  let L = probe.concat(more.length ? await play(more, 4) : []).sort((a, b) => b.a - a.a);
  for (const [to, part] of [[12, 3], [32, 10]]) L = await play(L.slice(0, Math.max(3, Math.ceil(n / part))), to);
  let B = (await play(L.slice(0, Q.max > 3000 ? P.beam : 1), P.n2)).slice(); best(B[0]);
  for (let round = 1; B.some(c => !c.end) && Q.n < Q.max; round++) {
    for (const [i, c] of B.entries()) { if (c.end || Q.n >= Q.max) continue; const d = await qtRound(X, c, play, P); if (d) best(B[i] = d); else c.end = true; }
    B.sort((a, b) => b.a - a.a); if (round >= P.narrow) B.length = 1;
  }
  return Q.best;
}
// one round: all changes in a few matches, the promising ones in more, then the best one together with others that fit it
async function qtRound(X, c, play, P) {
  const neu = T => T && {T, s: [], a: 0}, base = aiMean(c.s.slice(0, P.n1)), M = qtMoves(X, c.T, P.per).map(m => Object.assign(neu(qtWith(X, c.T, [m])) || {}, {m: [m]})).filter(m => m.T); if (!M.length) return null;
  let top = (await play(M, P.n1)).filter(m => m.a > base).slice(0, P.top); if (!top.length) return null;
  top = (await play(top, P.n2)).filter(m => m.a > c.a * 1.003); if (!top.length) return null;
  let b = top[0];
  for (let k = 0; k < 3; k++) {
    const fit = top.filter(m => !b.m.includes(m.m[0]) && !m.m[0].k.some(x => b.m.some(y => y.k.includes(x)))).slice(0, 5).map(m => Object.assign(neu(qtWith(X, c.T, b.m.concat(m.m))) || {}, {m: b.m.concat(m.m)})).filter(m => m.T);
    if (!fit.length || (await play(fit, P.n2))[0].a <= b.a * 1.003) break; b = fit[0]; }
  return b;
}
const QT_T = { // German, English, French, Spanish
  title: ['Bestes Team aus deinen Karten', 'Best team from your cards', 'Meilleure équipe avec tes cartes', 'Mejor equipo con tus cartas'],
  intro: ['Die Seite stellt aus deinen {0} Karten das stärkste Team zusammen, das sie in Sekunden findet. Gegner: {1}.', 'The page puts together the strongest team it can find in seconds from your {0} cards. Opponent: {1}.', 'La page compose, avec tes {0} cartes, l’équipe la plus forte qu’elle trouve en quelques secondes. Adversaire : {1}.', 'La página forma con tus {0} cartas el equipo más fuerte que encuentra en segundos. Rival: {1}.'],
  week: ['{0} ({1}), der Boss dieser Woche', '{0} ({1}), this week’s boss', '{0} ({1}), le boss de la semaine', '{0} ({1}), el jefe de esta semana'],
  nr: ['N- und R-Karten zählen als vorhanden', 'Count N and R cards as owned', 'Compter les cartes N et R comme possédées', 'Contar las cartas N y R como propias'],
  bare: ['Karten, an denen du noch nichts eingestellt hast, zählen als voll ausgebaut (Level 80, eigene Memory, Potentials nach dem Guide), wie bei allen Teams im Hub.', 'Cards you have not set up yet count as fully built (level 80, own memory, potentials from the guide), like in every team of the Hub.', 'Les cartes que tu n’as pas encore réglées comptent comme entièrement développées (niveau 80, leur memory, potentiels du guide), comme dans toutes les équipes du Hub.', 'Las cartas que aún no has ajustado cuentan como totalmente desarrolladas (nivel 80, su memory, potentials de la guía), como en todos los equipos del Hub.'],
  go: ['Team suchen', 'Find my team', 'Chercher mon équipe', 'Buscar mi equipo'],
  dur: ['Dauert etwa 20 Sekunden.', 'Takes about 20 seconds.', 'Prend environ 20 secondes.', 'Tarda unos 20 segundos.'],
  prep: ['Stellt die ersten Teams auf …', 'Putting together the first teams …', 'Compose les premières équipes …', 'Formando los primeros equipos …'],
  run: ['Sucht … {0} Matches gespielt', 'Searching … {0} matches played', 'Recherche … {0} matchs joués', 'Buscando … {0} partidos jugados'],
  proof: ['Prüft das Ergebnis mit neuen Matches …', 'Checking the result with new matches …', 'Vérifie le résultat avec de nouveaux matchs …', 'Comprobando el resultado con partidos nuevos …'],
  sofar: ['Bisher bestes Team', 'Best team so far', 'Meilleure équipe pour l’instant', 'Mejor equipo hasta ahora'],
  pts: ['{0} Punkte', '{0} points', '{0} points', '{0} puntos'],
  avg: ['Ø aus {0} Matches gegen {1}', 'average of {0} matches against {1}', 'moyenne de {0} matchs contre {1}', 'media de {0} partidos contra {1}'],
  full: ['voll ausgebaut', 'fully built', 'entièrement développée', 'totalmente desarrollado'],
  part: ['Karten ohne eigene Werte voll ausgebaut', 'cards without values of yours fully built', 'cartes sans tes valeurs entièrement développées', 'cartas sin tus valores totalmente desarrolladas'],
  vsN: ['{0}-mal so viele wie ein Team aus deinen seltensten Karten, eine je Platz ({1}).', '{0} times as many as a team of your rarest cards, one for each place ({1}).', '{0} fois plus qu’une équipe de tes cartes les plus rares, une par poste ({1}).', '{0} veces más que un equipo con tus cartas más raras, una por puesto ({1}).'],
  vsT: ['{0} gegenüber deinem Team „{1}“ ({2}).', '{0} compared with your team “{1}” ({2}).', '{0} par rapport à ton équipe « {1} » ({2}).', '{0} respecto a tu equipo «{1}» ({2}).'],
  same: ['Dein Team „{0}“ ist schon das beste, das die Seite aus deinen Karten gefunden hat.', 'Your team “{0}” is already the best one the page found from your cards.', 'Ton équipe « {0} » est déjà la meilleure que la page ait trouvée avec tes cartes.', 'Tu equipo «{0}» ya es el mejor que la página ha encontrado con tus cartas.'],
  first: ['Zuerst ausbauen: {0}. Von da kommen die meisten Punkte.', 'Build first: {0}. Most of the points come from there.', 'À développer d’abord : {0}. La plupart des points viennent de là.', 'Desarrolla primero: {0}. De ahí viene la mayoría de los puntos.'],
  nothing: ['Nichts Besseres gefunden. Das Team bleibt.', 'Nothing better found. The team stays.', 'Rien de mieux trouvé. L’équipe reste.', 'No se encontró nada mejor. El equipo se queda.'],
  take: ['Dieses Team nehmen', 'Take this team', 'Prendre cette équipe', 'Usar este equipo'],
  more: ['Weiter suchen', 'Keep searching', 'Chercher encore', 'Seguir buscando'],
  cancel: ['Abbrechen', 'Cancel', 'Annuler', 'Cancelar'], close: ['Schließen', 'Close', 'Fermer', 'Cerrar'],
  few: ['Die Seite weiß noch nicht genug: Für ein Team braucht sie Karten von mindestens sechs verschiedenen Spielern, Liberos nicht mitgezählt. Bisher kennt sie {0}.', 'The page does not know enough yet: a team needs cards of at least six different players, not counting liberos. So far it knows {0}.', 'La page n’en sait pas encore assez : une équipe demande des cartes d’au moins six joueurs différents, sans compter les libéros. Pour l’instant, elle en connaît {0}.', 'La página aún no sabe lo suficiente: un equipo necesita cartas de al menos seis jugadores distintos, sin contar líberos. Por ahora conoce {0}.'],
  none: ['Aus diesen Karten lässt sich kein Team aufstellen.', 'No team can be made from these cards.', 'Impossible de composer une équipe avec ces cartes.', 'Con estas cartas no se puede formar un equipo.'],
  last: ['Letztes Ergebnis zeigen ({0})', 'Show the last result ({0})', 'Afficher le dernier résultat ({0})', 'Mostrar el último resultado ({0})'],
  room: ['Schließ das Fenster, lösch ein Team und öffne es dann wieder. Das Ergebnis ist noch da.', 'Close this window, delete a team and open it again. The result will still be here.', 'Ferme cette fenêtre, supprime une équipe et rouvre-la. Le résultat sera toujours là.', 'Cierra esta ventana, borra un equipo y vuelve a abrirla. El resultado seguirá aquí.'],
  mark: ['Meine Karten eintragen', 'Add my cards', 'Ajouter mes cartes', 'Añadir mis cartas'],
  long: ['Gründliche Suche (ab {0} Minuten)', 'Thorough search (from {0} minutes)', 'Recherche approfondie (dès {0} minutes)', 'Búsqueda a fondo (desde {0} minutos)'],
  tab: ['Startteam', 'Start team', 'Équipe de départ', 'Equipo inicial'],
  took: ['Team übernommen', 'Team added', 'Équipe ajoutée', 'Equipo añadido'],
  quick: ['In Sekunden: ein Team', 'In seconds: one team', 'En quelques secondes : une équipe', 'En segundos: un equipo'],
  quiet: ['Stellt zuerst ein Team aus deinen Karten zusammen, etwa 20 Sekunden …', 'First puts together a team from your cards, about 20 seconds …', 'Compose d’abord une équipe avec tes cartes, environ 20 secondes …', 'Primero forma un equipo con tus cartas, unos 20 segundos …'],
  noTeam: ['Noch kein Team? Die Seite stellt dir in Sekunden das beste aus deinen Karten zusammen.', 'No team yet? The page puts together the best one from your cards in seconds.', 'Pas encore d’équipe ? La page compose en quelques secondes la meilleure avec tes cartes.', '¿Aún no tienes equipo? La página forma en segundos el mejor con tus cartas.'],
  broke: ['Die Suche ist mit einem Fehler abgebrochen', 'The search stopped with an error', 'La recherche s’est arrêtée sur une erreur', 'La búsqueda se detuvo por un error'],
  net: ['Netz', 'Net', 'Filet', 'Red'], whole: ['Ganzes Match', 'Whole match', 'Match entier', 'Todo el partido'], start: ['Start', 'Start', 'Départ', 'Inicio'], end: ['Nach den Wechseln', 'After the subs', 'Après les remplacements', 'Tras los cambios'],
  bench: ['Bank', 'Bench', 'Banc', 'Banquillo'], subs: ['Wechsel', 'Substitutions', 'Remplacements', 'Cambios'], sub: ['{0} für {1} nach Ballwechsel {2}', '{0} for {1} after rally {2}', '{0} pour {1} après l’échange {2}', '{0} por {1} tras el rally {2}'],
  main: ['Hauptangreifer', 'Main scorer', 'Attaquant principal', 'Atacante principal'], lfor: ['Libero für', 'Libero for', 'Libéro pour', 'Líbero por'], nobody: ['niemanden', 'nobody', 'personne', 'nadie'],
  lead: ['Block-Leader', 'Block leader', 'Leader du bloc', 'Líder del bloqueo'], trick: ['Aufschlag-Trick: an', 'Serve trick: on', 'Astuce de service : activée', 'Truco de saque: activado'], fin: ['Punktmacher', 'Point maker', 'Marqueur', 'Anotador']
};
const qtIn = (l, k, ...a) => { const r = QT_T[k]; let s = r ? HFH.ptS(r[l] || r[1]) : k; a.forEach((v, i) => { s = s.split('{' + i + '}').join(String(v)); }); return s; }, qt = (k, ...a) => qtIn(impL(), k, ...a);
// a team as small courts (start, after the substitutions) with everything that has to be set. main = the main scorer, me = the card it is about, l = language.
// For the best team of a card (lineupDlg) and the quick search (qtDlg)
function luTeam(t, main, me, l = impL()) {
  const tx = (k, ...a) => qtIn(l, k, ...a), subs = t.subs || [], subIn = new Map(subs.map(s => [+s.out, s])), nm = q => { const d = ch(q); return d ? HFH.shortName(d.name) : q; };
  const endOf = q => { let s = subIn.get(q), last = q; const seen = new Set(); while (s && !seen.has(s.in)) { seen.add(s.in); last = +s.in; s = subIn.get(+s.in); } return last; };
  const byId = q => [...Object.values(t.slots), ...t.bench].find(p => p && p.id === q), start = {}, end = {};
  for (const s of [1, 2, 3, 4, 5, 6]) { start[s] = t.slots[s]; end[s] = t.slots[s] && byId(endOf(t.slots[s].id)); }
  const subRow = [1, 2, 3, 4, 5, 6].some(s => start[s] && end[s] && start[s].id !== end[s].id);
  const pl = (q, cls) => { const d = q && ch(q.id); if (!d) return '<span class="lu-p empty"></span>';
    return `<span class="lu-p${q.id === me ? ' me' : ''}${cls ? ' ' + cls : ''}" title="${esc(d.name)}"><span class="lu-h">${HFH.ART.head(d)}</span><span class="lu-n">${esc(HFH.shortName(d.name))}${q.id === main ? ' ★' : ''}</span><small>${esc(d.pos)} · ${esc(d.rarity)}</small></span>`; };
  const court = (L, lab, other) => { const cell = s => `<div class="lu-c"><i>${s}</i>${pl(L[s], other && L[s] && other[s] && other[s].id !== L[s].id ? 'chg' : '')}</div>`;
    return `<div class="lu-court"><b class="lu-lab">${lab}</b><div class="lu-net">${tx('net')}</div><div class="lu-g">${[4, 3, 2, 5, 6, 1].map(cell).join('')}</div></div>`; };
  const usedB = new Set(subs.map(s => +s.in)), extra = t.bench.filter(q => q && !usedB.has(q.id));
  const list = subs.slice().sort((a, b) => a.afterRally - b.afterRally).map(s => tx('sub', nm(s.in), nm(s.out), s.afterRally));
  const info = [main ? `${tx('main')} ★: ${nm(main)}` : '', t.libero ? `${tx('lfor')} ${t.liberoFor === 'off' ? tx('nobody') : t.liberoFor}` : '',
    t.blockLead ? `${tx('lead')}: ${nm(t.blockLead)}` : '', t.specialty && t.specialty !== 'auto' ? `Specialty: ${t.specialty}` : '',
    t.concedeFirst ? tx('trick') : '', t.finisher ? `${tx('fin')}: ${nm(t.finisher)}` : ''].filter(Boolean);
  return {nm, courts: `<div class="lu-courts">${court(start, subRow ? tx('start') : tx('whole'), subRow ? end : null)}${subRow ? court(end, tx('end'), start) : ''}</div>`,
    libero: `<div><b>Libero</b>${t.libero ? pl(t.libero) : '–'}</div>`, bench: extra.length ? `<div><b>${tx('bench')}</b><span class="lu-bench">${extra.map(q => pl(q)).join('')}</span></div>` : '',
    subs: list.length ? `<p class="small"><b>${tx('subs')}:</b> ${esc(list.join(' · '))}</p>` : '', info: info.length ? `<p class="small">${esc(info.join(' · '))}</p>` : ''};
}
// the result once more on matches no round has seen, next to the team you play now, or without one the six rarest cards. per = who makes the points
async function qtProof(Q) {
  const X = Q.X, N = 100, home = X.home && QT_KS.every(s => X.home.slots[s]) ? clone(X.home) : null, base = home || qtSimple(X), L = [Q.best.T, base];
  const r = await spRun(L.map((T, i) => ({team: simTeamOf(T), from: 9000, to: 9000 + N, per: !i})), Q.cc, () => {}, () => Q.stop); if (!r) throw QT_STOP;
  const [a, b] = r.map(x => aiMean(x.scores)), sum = Object.entries(r[0].per).filter(([k]) => k[0] !== 'e'), tot = sum.reduce((x, y) => x + y[1], 0) || 1;
  return {T: Q.best.T, a, b, n: N, home: home && (homeTab(S.teams, S.cur) || {}).name, same: !!home && a <= b * 1.003, top: sum.map(([id, v]) => [+id, v / tot]).filter(x => x[1] >= 0.1).sort((x, y) => y[1] - x[1]).slice(0, 3)};
}
const qtNew = (X, o) => Object.assign({X, cc: clone(S.cc), stop: false, n: 0, max: 0, pass: 0, seen: new Set(), from: null, best: null, onBest() {}, onTick() {}}, o);
// for the thorough search of somebody who has no team yet: the same without a window, and the cards play as they are in the inventory
async function qtQuiet(o) {
  const ids = qtOwn(), Q = qtNew(null, o); if (qtCount(ids) < 6) return null;
  Q.X = qtCtx(ids); try { SPOOL.fast = true; await qtSearch(Q); } catch (e) { if (e !== QT_STOP && e !== QT_NONE) throw e; return null; } finally { SPOOL.fast = false; }
  const T = clone(Q.best.T), own = p => p && (invRoster()[p.id] ? clone(invRoster()[p.id]) : aiNewOwned(p.id)); QT_KS.forEach(s => { T.slots[s] = own(T.slots[s]); }); T.libero = own(T.libero); T.bench = T.bench.map(own); aiFix(T); return T;
}
// … and into the first empty tab (aiAllRun)
async function qtInto() {
  const i = S.teams.findIndex(t => !alone(t) && !teamMembers(t.team).length); if (i < 0 && normalTeams() >= TEAM_MAX) return false;
  aiAll = {stop: false, i: 0, n: 0, round: 0, log: [], steps: [], phase: 'first'}; aiEvalDraw('#aiAll');
  let T = null; try { T = await qtQuiet(); } finally { aiAll = null; } if (!T) return false;
  if (i < 0) { save(); S.teams.push({name: freeTeamName(S.teams), team: T}); switchTeam(S.teams.length - 1); return true; }
  if (i !== S.cur) switchTeam(i); S.team = T; S.teams[S.cur].team = T; save(); renderAll(); return true;
}
//~X_UI.92
// Does everybody in the team play exactly as set up in your roster? Then it is a team of yours like any other. If not (gear the search assumed, a memory
// it moved because two players had the same one) it stands for itself (tab.solo), and nothing you have set up changes
const qtMine = T => { const R = invRoster(), w = p => JSON.stringify([p.lv, ['S1', 'S2', 'S3', 'S4'].map(k => +(p.skill || {})[k] || 0), p.memory && p.memory.id ? [p.memory.id, p.memory.lv, p.memory.level || 0] : 0, p.pot || 0]);
  return teamMembers(T).every(p => { const r = R[p.id] && clone(R[p.id]); if (!r || cardBare(r)) return false; fixRes(r); return w(p) === w(r); }); };
// the window: what it does, then the search with the best team so far, then the result. o.start: goes off right away
function qtDlg(o = {}) {
  if (AI.run || aiAll) return;
  const reg = VER.v, spec = S.cc.oppSpecialty, wk = ccWeekBoss(), sn = HFH.tr(SPEC_DE[spec] || spec), vs = reg === 'jp' ? `${sn} (JP)` : sn, opp = reg !== 'jp' && wk.spec === spec ? qt('week', wk.school, sn) : vs, dlg = document.createElement('dialog');
  const old = $('#qtDlg'), from = document.activeElement; if (old) old.close();
  dlg.className = 'iv-dlg lu-dlg qt-dlg'; dlg.id = 'qtDlg'; dlg.setAttribute('data-noi18n', ''); dlg.setAttribute('aria-labelledby', 'qtT');
  let Q = null, ids = [], found = null, note = '', since = 0; const key = () => [reg, spec, ...ids.slice().sort((a, b) => a - b)].join();
  // gone for good: also when the phone's Back key closed it, and then the search stops too. The next window can still show what this one found
  const gone = () => { if (Q) Q.stop = true; if (found) QT.last = {key: key(), Q, found}; dlg.remove(); if (from && from.isConnected && from.getClientRects().length) from.focus({preventScroll: true}); }, close = () => { if (dlg.open) dlg.close(); };
  const pts = v => qt('pts', fmtM(v)), btn = (id, k, cls, off) => `<button type="button" class="btn ${cls}" id="${id}" ${off ? 'disabled' : ''}>${esc(qt(k))}</button>`;
  const lng = () => `<button type="button" class="btn ghost" id="qtLong">${esc(qt('long', BT_MIN[0][0]))}</button>`, bareN = T => teamMembers(T).filter(p => Q.X.bare.has(p.id)).length, hasBare = T => bareN(T) > 0;
  const nrBox = () => `<label class="qt-nr"><input type="checkbox" id="qtNr" ${qtNr() ? 'checked' : ''}> ${esc(qt('nr'))}</label>`;
  const page = (body, foot, focus = '#qtT') => {
    since = performance.now(); dlg.innerHTML = `<div class="iv-dh"><h3 id="qtT" tabindex="-1">${esc(qt('title'))}</h3><button type="button" class="iv-x" id="qtX" aria-label="${esc(qt('close'))}">${AI_X}</button></div><div class="iv-db"><p class="qt-note" id="qtNote" role="status">${esc(note)}</p>${body}</div><div class="iv-df">${foot}</div>`;
    const on = (id, f, e = 'click') => { const b = dlg.querySelector(id); if (b) b.addEventListener(e, f); };
    on('#qtX', close); on('#qtNo', close); on('#qtGo', () => search()); on('#qtMore', () => search(true)); on('#qtTake', take); on('#qtLast', () => { ({Q, found} = QT.last); result(); }); on('#qtLong', () => { close(); bestDlg({long: true}); });
    on('#qtNr', e => { qtNr(e.target.checked); const again = !!found; found = null; note = ''; if (first() && again) search(); else { const b = dlg.querySelector('#qtNr'); if (b) b.focus(); } }, 'change');
    if (dlg.open) dlg.querySelector(focus).focus({preventScroll: true}); };
  const team = T => { const L = luTeam(T, +T.attackRest || null); return `${L.courts}<div class="lu-side">${L.libero}${L.bench}</div>${L.subs}${L.info}`; };
  const empty = (k, ...a) => page(`<p>${esc(qt(k, ...a))}</p>${nrBox()}`, `<a class="btn primary" id="qtMark" href="/#scan/account" target="_top">${esc(qt('mark'))}</a>${btn('qtNo', 'close', 'ghost')}`);
  const first = () => {
    ids = qtOwn(); const n = qtCount(ids), l = QT.last && QT.last.key === key() ? QT.last.found : null;
    if (n < 6) empty('few', n);
    else page(`<p>${esc(qt('intro', fmt(ids.length), opp))}</p>${nrBox()}<p class="small muted">${esc(qt('bare'))}</p>`, `${btn('qtGo', 'go', 'primary')}<span class="small muted">${esc(qt('dur'))}</span>${l ? `<button type="button" class="btn" id="qtLast">${esc(qt('last', pts(l.a)))}</button>` : ''}${lng()}`);
    return n >= 6; };
  const result = () => { const r = found, x = r.b ? r.a / r.b : 0, top = r.top.filter(([id]) => Q.X.bare.has(id)), dec = v => v.toLocaleString(HFH.LOC(), {maximumFractionDigits: 1}), nr = !qtNr() || teamMembers(r.T).some(p => ['N', 'R'].includes(ch(p.id).rarity));
    page(`<p class="qt-res" tabindex="-1"><b>${esc(pts(r.a))}</b> <span class="small muted">${esc(qt('avg', r.n, vs) + (hasBare(r.T) ? ', ' + qt(bareN(r.T) === teamMembers(r.T).length ? 'full' : 'part') : ''))}</span></p>
      <p>${esc(r.same ? qt('same', r.home) : r.home ? qt('vsT', `${x >= 1 ? '+' : '−'}${pct(Math.abs(x - 1))}`, r.home, fmtM(r.b)) : qt('vsN', dec(x), fmtM(r.b)))}${top.length ? ' ' + esc(qt('first', top.map(([id, v]) => `${HFH.shortName(ch(id).name)} (${pct(Math.round(v * 100) / 100)})`).join(', '))) : ''}</p>
      ${team(r.T)}${nr ? nrBox() : ''}${hasBare(r.T) ? `<p class="small muted">${esc(qt('bare'))}</p>` : ''}`, `${r.same ? btn('qtNo', 'close', 'primary') : btn('qtTake', 'take', 'primary')}${btn('qtMore', 'more', '')}${lng()}`, '.qt-res'); };
  // on = the next pass of the same search: the team found before stays in view until a better one has proved itself
  const search = async on => {
    const was = on ? found : null, me = Q = qtNew(on ? Q.X : qtCtx(ids), Object.assign({onTick() { const b = dlg.querySelector('#qtBar'); if (!b) return; b.style.width = Math.min(97, me.max ? me.n / me.max * 100 : 3) + '%'; dlg.querySelector('#qtLab').textContent = qt('run', fmt(me.n)); },
      onBest(c) { const el = dlg.querySelector('#qtBest'); if (!el || was) return; el.innerHTML = show(c.a, c.T); dlg.querySelector('#qtSay').textContent = `${qt('sofar')}: ${pts(c.a)}`; dlg.querySelector('#qtTake').disabled = false; }}, on ? {pass: Q.pass + 1, seen: Q.seen, max: Q.max, from: found.T} : {}));
    const show = (a, T) => `<p class="qt-res"><span class="small muted">${esc(qt('sofar'))}</span> <b>${esc(pts(a))}</b></p>${team(T)}`; note = ''; found = was;
    page(`<div class="ai-run"><div class="progress"><i id="qtBar" style="width:3%"></i></div><p class="small muted" id="qtLab">${esc(qt('prep'))}</p></div><p class="vh" role="status" id="qtSay"></p><div id="qtBest">${was ? show(was.a, was.T) : ''}</div>`, `${btn('qtTake', 'take', 'primary', !was)}${btn('qtNo', 'cancel', 'ghost')}`);
    try {
      SPOOL.fast = true; await qtSearch(me); const l = dlg.querySelector('#qtLab'); if (l) l.textContent = qt('proof'); const r = await qtProof(me);
      if (was && was.a >= r.a) note = qt('nothing'); else found = r;
      result();
    } catch (e) { if (e === QT_NONE) empty('none'); else if (e !== QT_STOP) { console.error(e); close(); toast(qt('broke'), String(e && e.message || e), true); } } finally { SPOOL.fast = false; } };
  // into a tab of its own on "Mein Account". Another window has saved in the meantime (foreign)? Then its question comes first, and the team waits for the answer
  const take = () => {
    const T = clone((found || Q.best).T), name = `${qt('tab')} · ${sn}`;
    if (!HFH.hubFree({name, team: T})) { note = `${gt('full', TEAM_MAX)}. ${qt('room')}`; const p = dlg.querySelector('#qtNote'); p.textContent = note; p.scrollIntoView({block: 'nearest'}); return; }
    QT.wait = true; close(); const put = () => { if (!settled()) return setTimeout(put, 200); QT.wait = false;
      if (HFH.hubTab(() => Object.assign({name, team: T, opp: spec, kept: 1}, qtMine(T) ? {} : {solo: 1}), reg)) { QT.last = null; toast(qt('took'), name, true); runSim(); } }; put(); };
  // The buttons change under the pointer: the second half of a double click, or Enter held down, was never meant for the new ones
  dlg.addEventListener('click', e => { if (performance.now() - since < 350 || (e.detail > 1 && !e.target.closest('label'))) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  dlg.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }, true);
  dlg.addEventListener('close', gone); dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  document.body.appendChild(dlg); try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); }
  try { sessionStorage.removeItem('hfh:quick'); } catch (e) { /* private window */ }   // the note of cc/scantake.js did its job: the window is there
  if (first() && o.start) search();
}
// up to n rounds of the Team Coach; keep(U) decides which suggestions may be taken
async function aiRounds(n, keep) {
  for (let round = 1; round <= n && !aiAll.stop; round++) {
    aiAll.round = round; AI.res = null; aiEvalDraw('#aiStop');
    aiStart(); await aiWait();
    const res = AI.res; if (!res || aiAll.stop) break;
    const ok = items => { const U = clone(S.team); try { items.forEach(x => (x.c.mutApply || x.c.mut)(U)); aiFix(U); } catch (e) { return false; } return keep(U); };
    let items = res.combo && ok(res.combo.items) ? res.combo.items : null;
    if (!items) { const g = aiGood(res).find(x => ok([x])); items = g ? [g] : []; }
    if (!items.length) break;
    items.forEach(x => aiStep(x.c.lineup ? 'kline' : 'k' + x.c.cat, x.c.txt(), x.pct));
    aiApply(items);
  }
}
// 17.11.2026 (the user: "Best teams from my inventory verbessern … die Specialties oder wie gut es berechnet werden soll, wie beim Team Coach
// mit dem Effort"): a settings window before the run: which specialties (one tab each), the effort (the Team Coach's, shared) and
// potentials/memories per tab; the time estimate follows the choice
const BT_MIN = [[4, 6], [12, 15], [60, 75], [240, 300], [360, 1440]];   // minutes per specialty and effort (the Team Coach's "All 4" times / 4)
function bestDlg$x(o) {
  // 24.12.2026 (hub only): a team in seconds comes first; these settings are for whoever wants more, and for whoever used them the last time
  if (!(o && o.long) && ((o && o.start) || !(store.get('btLong', false) && homeTeam() && !validate().length))) return qtDlg({start: !!(o && o.start)});
  if (AI.run || S.running || aiAll) return;
  const de = HFH.LANG === 'de', saved = store.get('btSel', null), sel = new Set(Array.isArray(saved) && saved.length ? saved : AI_ALL.map(a => a[0]));
  const EF = de ? ['Niedrig', 'Mittel (empfohlen)', 'Hoch', 'Extra hoch', 'Maximal ⚠'] : ['Low', 'Medium (recommended)', 'High', 'Extra high', 'Maximum ⚠'];
  const fm = m => m < 90 ? `${Math.round(m)} ${de ? 'Min.' : 'min'}` : m < 60 * 36 ? `${+(m / 60).toFixed(m < 600 ? 1 : 0)} ${de ? 'Std.' : 'h'}` : `${+(m / 1440).toFixed(1)} ${de ? 'Tage' : 'days'}`;
  const el = document.createElement('div'); el.className = 'why-bg bt-bg'; el.setAttribute('data-noi18n', '');
  const draw = () => {
    const ef = aiDeep(), n = sel.size, r = BT_MIN[ef];
    el.innerHTML = `<div class="why-box bt-box" role="dialog" aria-modal="true" aria-labelledby="btT"><button type="button" class="why-x" aria-label="${de ? 'Schließen' : 'Close'}">×</button>
      <h3 id="btT">${de ? 'Beste Teams aus meinem Inventar' : 'Best teams from my inventory'}</h3>
      <p class="why-sub">${de ? 'Der Team Coach baut mit deinen Charakteren, Potentials und Memories für jede gewählte Specialty ein eigenes Team (je ein Tab) gegen den Gegner, den sie kontert.' : 'The Team Coach builds one team for each chosen specialty (one tab each) from your characters, potentials and memories, against the opponent it counters.'}</p>
      <h4 class="bt-h">${de ? 'Specialties' : 'Specialties'}</h4>
      <div class="bt-specs">${AI_ALL.map(([k, , name, opp]) => `<label class="bt-sp${sel.has(k) ? ' on' : ''}"><input type="checkbox" data-btk="${k}" ${sel.has(k) ? 'checked' : ''}>${HFH.specVs(k, '', opp, {mini: true})}<span><b>${esc(name)}</b><small>${de ? 'gegen' : 'vs'} ${esc(SPEC_DE[opp] || opp)}</small></span></label>`).join('')}</div>
      <h4 class="bt-h">${de ? 'Aufwand' : 'Effort'}</h4>
      <div class="bt-ef">${EF.map((t, i) => `<label class="bt-e${ef === i ? ' on' : ''}"><input type="radio" name="btEf" value="${i}" ${ef === i ? 'checked' : ''}><b>${t}</b><small>${n ? (BT_MIN[i][0] === BT_MIN[i][1] ? '' : 'ca. ') + fm(BT_MIN[i][0] * n) + '–' + fm(BT_MIN[i][1] * n) : '–'}</small></label>`).join('')}</div>
      <label class="bt-pt"><input type="checkbox" id="btPot" ${potTab() ? 'checked' : ''}> ${de ? 'Potentials und Memories je Tab (ein Teil darf in verschiedenen Tabs bei verschiedenen Spielern sein, im selben Team nur einmal)' : 'Potentials and memories per tab (a piece may be worn by different players in different tabs, only once in the same team)'}</label>
      ${ef >= 3 ? `<p class="ai-warn">${de ? 'Der Tab muss die ganze Zeit offen bleiben.' : 'The tab must stay open the whole time.'}</p>` : ''}
      <div class="bt-go"><button type="button" class="btn ghost bt-quick" id="btQuick">${esc(qt('quick'))}</button><span class="bt-sum">${n ? `${n} ${de ? (n === 1 ? 'Team' : 'Teams') : (n === 1 ? 'team' : 'teams')} · ${de ? 'ca.' : 'about'} ${fm(r[0] * n)}–${fm(r[1] * n)}` : (de ? 'Mindestens eine Specialty wählen' : 'Choose at least one specialty')}</span>
        <button type="button" class="btn ghost" id="btNo">${de ? 'Abbrechen' : 'Cancel'}</button><button type="button" class="btn primary" id="btGo" ${n ? '' : 'disabled'}>${de ? 'Berechnen' : 'Compute'}</button></div></div>`;
    el.querySelectorAll('[data-btk]').forEach(c => c.addEventListener('change', () => { c.checked ? sel.add(c.dataset.btk) : sel.delete(c.dataset.btk); draw(); }));
    el.querySelectorAll('input[name="btEf"]').forEach(c => c.addEventListener('change', () => { store.set('aiEffort', +c.value); draw(); }));
    el.querySelector('#btPot').addEventListener('change', e => { S.potShared = !e.target.checked; store.set('potShared', S.potShared); save(); });
    el.querySelector('.why-x').addEventListener('click', close); el.querySelector('#btNo').addEventListener('click', close); el.querySelector('#btQuick').addEventListener('click', () => { close(); store.set('btLong', false); qtDlg(); });
    el.querySelector('#btGo').addEventListener('click', () => { const ks = AI_ALL.map(a => a[0]).filter(k => sel.has(k)); store.set('btSel', ks); store.set('btLong', true); close(); AI.step = AI_N - 1; store.set('aiStepK', AI_ORDER[AI.step]); setNav('coach'); aiStartAll(ks); setTimeout(() => { const r = $('#aiStop'); if (r) r.scrollIntoView({block: 'center'}); }, 500); });
  };
  const close = () => { el.remove(); document.removeEventListener('keydown', esc1); const b = [...document.querySelectorAll('[data-ttbest]')].find(x => x.getClientRects().length); if (b) b.focus({preventScroll: true}); };
  const esc1 = e => { if (e.key === 'Escape') close(); };
  el.addEventListener('click', e => { if (e.target === el) close(); });
  document.addEventListener('keydown', esc1);
  draw(); document.body.appendChild(el); const g = el.querySelector('#btGo'); if (g) g.focus();
}
// „Automatisch verbessern“ (23.12.2026): the analysis, its best suggestion applied, the analysis again with the new team, until nothing helps
// any more. One run finds about half of what several find (test account: +92 % after one, +194 % after five), because every change makes
// others possible. At the end the team before and the team now play the same 200 matches that no round has seen. "Rückgängig" brings back
// exactly what the run changed itself: this team, the players, pieces and coaches it touched. It is offered as long as all of these still are
// as the run left them, so nothing the user did afterwards (other tabs, new players, an import) gets lost.
const AI_AUTO_N = 6;
//~X_UI.93
// everything a run can change outside the team, by its own number
const aiAutoState = () => ({roster: S.roster, piece: Object.fromEntries(aiPotStore().list.map(q => [q.uid, q])), coach: Object.fromEntries((S.coaches || []).map(c => [c.uid, c]))});
const aiAutoDiff = (was, now) => Object.keys(was).flatMap(g => [...new Set([...Object.keys(was[g]), ...Object.keys(now[g])])].filter(k => !aiSame(was[g][k], now[g][k])).map(k => ({g, k, was: clone(was[g][k] || null), now: clone(now[g][k] || null)})));
const aiAutoCan = () => { const u = aiAutoRes && aiAutoRes.at === tabId() && aiAutoRes.undo; if (!u || !aiSame(u.now, S.team)) return false; const st = aiAutoState(); return u.list.every(x => aiSame(x.now, st[x.g][x.k])); };
const aiStepsHtml = st => `<ol>${st.map(s => `<li><span class="imp-cat k-${AI_CATK[s.kind.slice(1)] || 'plan'}">${esc(at(s.kind))}</span> ${esc(s.txt)}</li>`).join('')}</ol>`;
async function aiAutoRun() {
  if (AI.run || S.running || aiAll) return;
  if (S.prof === 'best') return; if (validate().length) { toast(at('need6')); return; }
  save(); const cc = JSON.parse(JSON.stringify(S.cc)), T0 = clone(S.team), old = clone(aiAutoState()), t0 = Date.now();
  aiAutoRes = null; aiAll = {stop: false, i: 1, n: 1, round: 0, log: [], steps: [], phase: 'auto', name: S.teamName};
  let out = null;
  try {
    await aiRounds(AI_AUTO_N, () => true);
    const st = aiAll.steps, stopped = aiAll.stop, rounds = aiAll.round;
    if (st.length) {
      aiAll.cmp = true; aiEvalDraw();
      const r = await spRun([T0, S.team].map(T => ({team: simTeamOf(T), from: 9000, to: 9200})), cc, () => {}, () => false);
      const a = aiMean(r[0].scores), g = HFHGenau.diff(r[1].scores, r[0].scores);
      out = {steps: st, stopped, rounds, before: a, now: aiMean(r[1].scores), n: 200, d: g.d, pct: a ? g.d / a : 0, pm: a ? g.pm / a : null, secs: (Date.now() - t0) / 1000};
    } else out = {steps: [], stopped, rounds};
  } catch (e) { console.error(e); toast('Die Suche ist mit einem Fehler abgebrochen', String(e && e.message || e), true); if (aiAll.steps.length) out = {steps: aiAll.steps, stopped: true, rounds: aiAll.round, secs: (Date.now() - t0) / 1000}; }
  aiAll = null; save();
  if (out) { if (out.steps.length) out.undo = {was: T0, now: clone(S.team), list: aiAutoDiff(old, aiAutoState())}; aiAutoRes = Object.assign(out, {at: tabId()}); }
  renderAll(); aiEvalDraw('#aiAuto');
  const h = $('#aiAutoT'); if (h) h.scrollIntoView({block: 'center'}); else if (out && out.steps.length) toast(at('autoT'), `+${pct(out.pct)}`, true);
}
function aiAutoUndo() {
  if (!aiAutoCan()) { aiEvalDraw('#aiAuto'); return; }
  const u = aiAutoRes.undo, put = {
    roster: (k, v) => { if (v) S.roster[k] = v; else delete S.roster[k]; },
    piece: (k, v) => aiPutBack(aiPotStore().list, k, v),
    coach: (k, v) => aiPutBack(S.coaches, k, v)};
  for (const x of u.list) put[x.g](x.k, clone(x.was));
  S.team = clone(u.was); S.teams[S.cur] = Object.assign({}, S.teams[S.cur], {team: S.team}); AI.res = null; aiAutoRes = {undone: true, at: tabId()}; save(); renderAll(); aiEvalDraw('#aiAuto');
}
const aiPutBack = (l, uid, v) => { const i = l.findIndex(x => x.uid === uid); if (v) { if (i < 0) l.push(v); else l[i] = v; } else if (i >= 0) l.splice(i, 1); };
function aiAutoHtml() {
  const x = aiAutoRes; if (!x || aiAll || x.at !== tabId()) return '';   // nur an dem Reiter, den der Lauf verbessert hat
  if (x.undone) return `<p class="ai-note" role="status" data-noi18n>${esc(at('autoUndone'))}</p>`;
  if (!x.steps.length) return `<div class="ai-combo" data-noi18n><div class="ai-ch"><b id="aiAutoT">${esc(at('autoT'))}</b></div><p class="ai-p">${esc(at(x.stopped ? 'autoStop' : 'autoNone'))}</p></div>`;
  return `<div class="ai-combo ai-autores" data-noi18n><div class="ai-ch"><b id="aiAutoT">${esc(at('autoT'))}</b>${x.n ? `<span class="imp-gain">${x.pct >= 0 ? '+' : '−'}${esc(pct(Math.abs(x.pct)))}<small>${pmHtml(x)}</small></span>` : ''}</div>
    ${x.n ? `<p class="ai-p">${esc(at('autoFT', fmtM(x.before), fmtM(x.now)))} · ${HFHGenau.html.diff({n: x.n, d: x.pct, pct: x.pm})}</p>` : ''}${x.stopped ? `<p class="ai-p">${esc(at('autoStop'))}</p>` : ''}
    <details class="ai-why" open><summary>${esc(at('autoSteps', x.steps.length, x.rounds, Math.max(1, Math.round(x.secs / 60))))}</summary>${aiStepsHtml(x.steps)}</details>
    ${aiAutoCan() ? `<div class="ai-qb"><button type="button" class="btn small ghost" id="aiAutoUndo">${esc(at('autoUndo'))}</button></div>` : ''}</div>`;
}
// 23.12.2026: Bricht die Suche mit einem Fehler ab, muss aiAll trotzdem weg, sonst bleiben alle Reiter und Knöpfe bis zum Neuladen gesperrt
async function aiStartAll(only) {
  if (AI.run || S.running || aiAll) return;
  try { await aiAllRun(only); } catch (e) { console.error(e); toast('Die Suche ist mit einem Fehler abgebrochen', String(e && e.message || e), true); } finally { if (aiAll) { aiAll = null; oppForTab(); save(); renderAll(); } }
}
async function aiAllRun(only) {
  const de = HFH.LANG === 'de';
  if (S.prof === 'best') { toast(de ? 'In „Beste Teams“ geht das nicht' : 'Not in “Best teams”', de ? 'Wechsle zu deinem Account oder ins Testlabor.' : 'Switch to your account or the test lab.', true); return; }
  // a team from the Hub or a link is not yours: the search starts from your own team
  if (lent(S.teams[S.cur])) { const j = S.teams.findIndex(t => t.team === homeTeam()); if (j >= 0) switchTeam(j); }
  if (validate().length || alone(S.teams[S.cur])) { const j = S.teams.findIndex((t, n) => !alone(t) && n !== S.cur && (() => { const keep = S.team; S.team = t.team; const ok = !validate().length; S.team = keep; return ok; })()); if (j >= 0) switchTeam(j); else if (!await qtInto()) { toast(at('need6')); return; } }
  const src = clone(S.team);
  const list = AI_ALL.filter(a => !Array.isArray(only) || only.includes(a[0]));
  aiAll = {stop: false, i: 0, n: list.length, round: 0, log: [], phase: ''}; AI.allLog = null;
  for (const [k, re, name, opp] of list) {
    if (aiAll.stop) break;
    aiAll.i++; aiAll.round = 0; aiAll.name = name;
    let i = S.teams.findIndex(t => !alone(t) && re.test(String(t.name || '').trim()));
    if (i < 0) {
      if (normalTeams() >= TEAM_MAX) { aiAll.log.push({name, k, opp, skip: true}); continue; }
      save(); S.teams.push({name, team: clone(src)}); i = S.teams.length - 1;
    }
    aiAll.opp = opp; switchTeam(i, true); oppForTab();
    const cc = JSON.parse(JSON.stringify(S.cc));
    const start = validate().length ? clone(src) : clone(S.team);
    // 1) free: the best team against this opponent without the specialty rule
    aiAll.steps = []; aiAll.phase = 'free'; S.team = clone(start); S.teams[S.cur].team = S.team; aiFix(S.team); save(); renderAll();
    await aiRounds(2, () => true); if (aiAll.stop) break;
    const free = clone(S.team), stF = aiAll.steps;
    aiAll.steps = [];
    // 2) with the specialty: tags first, then only changes that keep it
    aiAll.phase = 'spec'; S.team = clone(start); S.teams[S.cur].team = S.team; aiFix(S.team); save(); renderAll();
    const got = await aiForceSpec(k, cc); if (aiAll.stop) break;
    let spec = null, school = null;
    if (got) {
      S.team.specialty = k; const base0 = clone(S.team);
      // school bonus on top of the specialty: every school you could field, the best start on 40 matches
      aiAll.phase = 'school'; aiEvalDraw();
      const stTag = aiAll.steps, vars = [{T: base0, sc: null, st: []}];
      for (const sc of aiSchools()) { if (aiAll.stop) break; S.team = clone(base0); S.teams[S.cur].team = S.team; aiAll.steps = []; if (await aiForceSchool(sc, k, cc)) vars.push({T: clone(S.team), sc, st: aiAll.steps}); }
      if (aiAll.stop) break;
      const rs = await spRun(vars.map(v => ({team: simTeamOf(v.T), from: 0, to: 40})), cc, () => {}, () => aiAll.stop); if (!rs) break;
      let bi = 0; vars.forEach((v, i) => { if (aiMean(rs[i].scores) > aiMean(rs[bi].scores)) bi = i; });
      school = vars[bi].sc; S.team = clone(vars[bi].T); S.team.specialty = k; S.teams[S.cur].team = S.team; save(); renderAll();
      aiAll.steps = stTag.concat(vars[bi].st);
      aiAll.phase = 'spec';
      await aiRounds(3, U => hasSpec(U, k) && (!school || hasSchool(U, school))); S.team.specialty = k; spec = clone(S.team);
    }
    if (aiAll.stop) break;
    // 3) both on the same 200 matches; the better one goes into the tab
    aiAll.phase = 'cmp'; aiEvalDraw();
    const sF = await aiAvg(free, cc, 200), sS = spec ? await aiAvg(spec, cc, 200) : null; if (aiAll.stop) break;
    const useSpec = spec && sS != null && sS >= sF;
    S.team = clone(useSpec ? spec : free); if (useSpec) { S.team.specialty = k; S.team.specLock = true; } else { delete S.team.specLock; S.team.specialty = 'auto'; }
    S.teams[S.cur].team = S.team; S.teams[S.cur].opp = opp; aiFix(S.team); save(); renderAll();
    aiAll.log.push({name: S.teams[S.cur].name, k, opp, sF, sS, useSpec, noTags: !got, after: specCount(S.team), school: useSpec ? school : null, stF, stS: got ? aiAll.steps : null, start: await aiAvg(clone(start), cc, 40)});
  }
  AI.allLog = aiAll.log; store.set('aiAllLog', AI.allLog); const stopped = aiAll.stop; aiAll = null; oppForTab(); save(); renderAll(); aiEvalDraw('#aiAll');
  toast(de ? (stopped ? 'Abgebrochen' : 'Alle Specialties fertig') : (stopped ? 'Stopped' : 'All specialties done'), AI.allLog.filter(x => !x.skip).map(x => `${x.name}: ${aiMio(x.useSpec ? x.sS : x.sF)}`).join(' · '), true);
}
function aiAllHtml() {
  const de = HFH.LANG === 'de';
  if (aiAll && aiAll.phase === 'auto') { const st = aiAll.steps || [];
    return `<div class="ai-auto-run" data-noi18n><p class="ai-all-run">${esc(aiAll.cmp ? at('autoCmp') : at('autoRun', aiAll.round || 1, AI_AUTO_N))}</p>${st.length ? `<details class="ai-why" open><summary>${esc(at('autoSoFar'))} (${st.length})</summary>${aiStepsHtml(st)}</details>` : ''}</div>`; }
  if (aiAll && aiAll.phase === 'first') return `<p class="ai-all-run" data-noi18n>${esc(qt('quiet'))}</p>`;
  if (aiAll) { const ph = {free: de ? 'ohne Specialty-Pflicht' : 'without the specialty rule', spec: de ? 'mit der Specialty' : 'with the specialty', tags: de ? 'Tags für die Specialty holen' : 'getting the specialty tags', school: de ? 'Schulbonus probieren' : 'trying school bonuses', cmp: de ? 'Vergleich' : 'comparing'}[aiAll.phase] || '';
    return `<p class="ai-all-run" data-noi18n>${de ? 'Alle Specialties' : 'All specialties'}: ${esc(aiAll.name || '')} (${aiAll.i}/${aiAll.n || 4}) · ${ph}${aiAll.round && (aiAll.phase === 'free' || aiAll.phase === 'spec') ? `, ${de ? 'Runde' : 'round'} ${aiAll.round}` : ''}</p>`; }
  const log = AI.allLog;
  const btn = `<div class="ai-all"><button type="button" class="btn ghost" id="aiAll" ${S.running || AI.run || S.prof === 'best' ? 'disabled' : ''} data-noi18n>${de ? 'Alle 4 Specialties' : 'All 4 specialties'}</button>
    <label class="ai-pt" data-noi18n><input type="checkbox" id="aiPotTab" ${potTab() ? 'checked' : ''}> ${de ? 'Potentials und Memories je Tab (ein Teil darf in verschiedenen Tabs bei verschiedenen Spielern sein, im selben Team nur einmal)' : 'Potentials and memories per tab (a piece may be worn by different players in different tabs, only once in the same team)'}</label>
    ${potTab() && !invNoMove() ? `<button type="button" class="btn small ghost" id="aiTabBot" data-noi18n>${de ? 'Tab für den Bot kopieren' : 'Copy tab for the bot'}</button><span class="hint" data-noi18n>${de ? 'Im Bot „n“ und den Namen des Tabs geben (einmal je Tab). Jede Woche dann die Nummer der Specialty wählen: Der Bot baut nur um, was anders ist.' : 'In the bot "n" and give it the tab\'s name (once per tab). Every week pick the specialty\'s number: the bot only changes what is different.'}</span>` : ''}
    <span class="ai-time" data-noi18n>${de ? 'Baut in den Tabs Receive, Power Attack, Quick Attack und Block je ein Team mit genau dieser Lineup Specialty und verbessert es gegen den Gegner, den sie kontert (Receive gegen Quick, Power gegen Receive, Quick gegen Block, Block gegen Power). Er probiert dabei auch einen Schulbonus (4 Starter einer Schule, er hält das ganze Match). Daneben rechnet er ein Team ohne diese Pflicht; ist das besser, nimmt er es und sagt es dir. Dauert etwa 30–40 Minuten.' : 'Builds a team with exactly that lineup specialty in the tabs Receive, Power Attack, Quick Attack and Block and improves it against the opponent it counters (Receive vs Quick, Power vs Receive, Quick vs Block, Block vs Power). He also tries a school bonus (4 starters of one school, it lasts the whole match). Next to it he calculates a team without that rule; if that one is better, he takes it and tells you. Takes about 30–40 minutes.'}</span></div>`;
  const pct = (a, b) => `${a >= b ? '+' : '−'}${Math.abs((a / b - 1) * 100).toLocaleString(HFH.LOC(), {maximumFractionDigits: 1})} %`;
  const row = x => {
    if (x.skip) return `<li><b>${esc(x.name)}</b>: ${de ? 'übersprungen, kein Platz für einen neuen Tab' : 'skipped, no room for a new tab'}</li>`;
    const vs = `${HFH.specVs(x.useSpec ? x.k : null, x.useSpec && x.after ? x.after[x.k] : '', x.opp, {mini: true})} ${de ? 'gegen' : 'vs'} ${specName(x.opp)}`;
    if (x.noTags) return `<li><b>${esc(x.name)}</b> · ${vs}: ${de ? `Mit deinem Inventar kommt keine Lineup Specialty ${specName(x.k)} zustande (zu wenige Spieler mit dem Tag). Im Tab steht das beste Team ohne sie` : `Your inventory cannot make a lineup specialty ${specName(x.k)} (not enough players with the tag). The tab has the best team without it`}: ${aiMio(x.sF)}</li>`;
    if (x.useSpec) return `<li><b>${esc(x.name)}</b> · ${vs}: ${de ? 'Lineup Specialty' : 'lineup specialty'} ${specName(x.k)} ${x.after[x.k]}${x.school ? ` + ${de ? 'Schulbonus' : 'school bonus'} ${esc(x.school)}` : ''} · ${aiMio(x.sS)} <span class="ai-ok">(${pct(x.sS, x.sF)} ${de ? 'gegenüber ohne' : 'vs without'})</span></li>`;
    return `<li><b>${esc(x.name)}</b> · ${vs}: <span class="ai-bad">${de ? `${specName(x.k)} lohnt sich hier nicht` : `${specName(x.k)} does not pay here`}</span>: ${de ? 'mit' : 'with'} ${aiMio(x.sS)}, ${de ? 'ohne' : 'without'} ${aiMio(x.sF)} (${pct(x.sS, x.sF)}). ${de ? 'Im Tab steht das Team ohne sie.' : 'The tab has the team without it.'}</li>`;
  };
  const kname = k => k === 'tag' ? (de ? 'Specialty-Tag' : 'Specialty tag') : k === 'school' ? (de ? 'Schulbonus' : 'School bonus') : at(k);
  const steps = (st, title) => !st ? '' : `<details class="ai-why"><summary>${title} (${st.length})</summary>${st.length ? `<ol>${st.map(s => `<li><span class="imp-cat k-${s.kind === 'tag' || s.kind === 'school' ? 'roster' : AI_CATK[s.kind.slice(1)] || 'plan'}">${esc(kname(s.kind))}</span> ${esc(s.txt)}${s.pct != null ? ` <span class="ai-ok">+${(s.pct * 100).toLocaleString(HFH.LOC(), {maximumFractionDigits: 1})} %</span>` : ''}</li>`).join('')}</ol>` : `<p class="ai-gainl">${de ? 'Keine Änderung brachte mindestens 0,3 %; das Start-Team blieb.' : 'No change brought at least 0.3 %; the start team stayed.'}</p>`}</details>`;
  const whyRow = x => {
    if (x.skip) return row(x);
    const used = x.useSpec ? x.stS : x.stF, other = x.useSpec ? x.stF : x.stS, fin = x.useSpec ? x.sS : x.sF;
    const gain = x.start && fin ? `<p class="ai-gainl">${de ? 'Start-Team' : 'Start team'} ${aiMio(x.start)} → ${aiMio(fin)} (${pct(fin, x.start)}, ${de ? 'Start nur 40 Matches' : 'start only 40 matches'})</p>` : '';
    return row(x).replace(/<\/li>$/, '') + gain + steps(used, de ? 'Was er im Tab geändert hat und warum' : 'What he changed in the tab and why')
      + steps(other, x.useSpec ? (de ? 'Zum Vergleich: das Team ohne Specialty-Pflicht' : 'For comparison: the team without the specialty rule') : (de ? 'Zum Vergleich: das Team mit der Specialty' : 'For comparison: the team with the specialty')) + '</li>';
  };
  const tbl = log && log.length ? `<ul class="ai-all-log" data-noi18n>${log.map(whyRow).join('')}</ul>` : '';
  return btn + tbl;
}
function aiEvalBody() {
  const R = AI.run, res = AI.res;
  if (R) return `${aiAll ? aiAllHtml() : ''}<div class="ai-run"><p class="ai-ph" id="aiPh">${esc(aiPhase(R))}</p><div class="progress"><i id="aiBar" style="width:${Math.min(100, R.done / Math.max(1, R.total) * 100)}%"></i></div>
    <div class="ai-rl"><span class="ai-lab" id="aiLab">${esc(at('running', fmt(R.done), fmt(R.total)) + (R.nw ? at('cores', R.nw) : ''))}</span><button type="button" class="btn small ghost" id="aiStop">${esc(at('cancel'))}</button></div></div>`;
  const bad = validate().length > 0;
  return `<div class="ai-gob"><button type="button" class="btn primary ai-start" id="aiGo" ${S.running || bad || !Object.values(AI.cats).some(Boolean) ? 'disabled' : ''}>${esc(res ? at('again') : at('start'))}</button><button type="button" class="btn ai-start ai-autob" id="aiAuto" ${S.running || bad || S.prof === 'best' || !Object.values(AI.cats).some(Boolean) ? 'disabled' : ''}>${esc(at('autoB'))}</button><span class="ai-time">${esc(at('time'))} ${S.prof === 'best' ? '' : esc(at('autoH', AI_AUTO_N))}</span></div>
    <div class="ai-deep" data-noi18n><label class="ai-dsw" for="aiDeepLv">${HFH.LANG === 'de' ? 'Aufwand' : 'Effort'}</label>
      <select id="aiDeepLv">${(HFH.LANG === 'de' ? ['Niedrig · ca. 1 Min.', 'Mittel (empfohlen) · ca. 2–3 Min.', 'Hoch · ca. 15 Min.', 'Extra hoch · ca. 45–60 Min.', 'Maximal ⚠ 1–5 Std.'] : ['Low · about 1 min', 'Medium (recommended) · about 2–3 min', 'High · about 15 min', 'Extra high · about 45–60 min', 'Maximum ⚠ 1–5 h']).map((t, i) => `<option value="${i}" ${aiDeep() === i ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <span class="ai-time">${(HFH.LANG === 'de' ? ['Nur einzelne Änderungen, wie früher. Laufzeit: ein Lauf ca. 1 Min., „Alle 4 Specialties“ ca. 15–25 Min.', 'Dazu die besten 20 Änderungen paarweise (etwa 190 Paare), so findet er zwei, die nur zusammen helfen. Laufzeit: ein Lauf ca. 2–3 Min., „Alle 4 Specialties“ ca. 45–60 Min.', 'Paare aus den besten 60 Änderungen (etwa 1.800 Paare), jede Änderung mit 30 Matches. Laufzeit: ein Lauf ca. 15 Min., „Alle 4 Specialties“ ca. 4–5 Std.', 'Paare aus den besten 120 (etwa 7.100 Paare), bis zu 6 Täusche im Lineup, Kombination aus den besten 30. Laufzeit: ein Lauf ca. 45–60 Min., „Alle 4 Specialties“ ca. 15–20 Std.', 'Paare aus allen Änderungen (bei 100 bis 300 Änderungen 5.000 bis 45.000 Paare). Laufzeit: ein Lauf ca. 1–5 Std., „Alle 4 Specialties“ 1–4 Tage. Der Tab muss so lange offen bleiben.'] : ['Single changes only, as before. Run time: one run about 1 min, “All 4 specialties” about 15–25 min.', 'Plus the best 20 changes in pairs (about 190 pairs), so it finds two that only help together. Run time: one run about 2–3 min, “All 4 specialties” about 45–60 min.', 'Pairs from the best 60 changes (about 1,800 pairs), every change with 30 matches. Run time: one run about 15 min, “All 4 specialties” about 4–5 h.', 'Pairs from the best 120 (about 7,100 pairs), up to 6 swaps in the lineup, combination from the best 30. Run time: one run about 45–60 min, “All 4 specialties” about 15–20 h.', 'Pairs from all changes (with 100 to 300 changes 5,000 to 45,000 pairs). Run time: one run about 1–5 h, “All 4 specialties” 1–4 days. The tab has to stay open.'])[aiDeep()]} ${HFH.LANG === 'de' ? 'Geschätzt auf einem PC mit 4 Kernen; mehr Spieler im Inventar und ein langsamerer Rechner dauern länger.' : 'Estimated on a PC with 4 cores; more players in the inventory and a slower computer take longer.'}</span></div>
    <label class="ai-full" data-noi18n><input type="checkbox" id="aiFull" ${spFull() ? 'checked' : ''}> <span><b>${HFH.LANG === 'de' ? 'Volle Geschwindigkeit' : 'Full speed'}</b> ${HFH.LANG === 'de' ? '(nutzt alle Kerne; der PC kann dabei ruckeln). Aus = schont den PC, damit Spiel oder Stream nebenher flüssig bleiben, dauert dafür länger.' : '(uses all cores; your PC may stutter meanwhile). Off = goes easy on the PC so a game or a stream keeps running smoothly, but takes longer.'}</span></label>
    ${bad ? `<p class="ai-warn">${esc(at('need6'))}</p>` : ''}${aiAutoHtml()}${aiAllHtml()}${res ? aiResHtml(res) : ''}`;
}
function aiProgress() {
  const R = AI.run; if (!R) return;
  const bar = $('#aiBar'), lab = $('#aiLab'), ph = $('#aiPh');
  if (bar) bar.style.width = Math.min(100, R.done / Math.max(1, R.total) * 100) + '%';
  if (lab) lab.textContent = at('running', fmt(R.done), fmt(R.total)) + (R.nw ? at('cores', R.nw) : '');
  if (ph) ph.textContent = aiPhase(R);
}
//~X_UI.94
const aiGood = res => res.list.filter(x => x.pct >= 0.003 && x.c.cat !== 'upg');
const aiUpgs = res => res.list.filter(x => x.pct >= 0.003 && x.c.cat === 'upg');
function aiResHtml(res) {
  const stale = res.keyNow !== curKey(), have = new Set(aiPieces().map(p => p.uid)), applied = [...res.applied];
  const miss = x => !!(x.c.pieces && x.c.pieces.some(p => !have.has(p.uid)));
  const clash = x => applied.some(a => a !== x.c && aiClash(a, x.c));
  const ok = x => !stale && !res.applied.has(x.c) && !clash(x) && !miss(x);
  const good = aiGood(res), upg = aiUpgs(res);
  const from = (p, id) => p.char === id ? at('hasIt') : p.char ? at('fromChar', impName(p.char)) : at('fromInv');
  const pieceRow = (p, id) => {
    const st = HFH.potPieceStats(p), [mk, mv] = st[0], gone = !have.has(p.uid);
    return `<div class="ai-sgr${gone ? ' gone' : ''}"><span class="ai-pi sm"><img src="${HFH.POTIMG.icon[p.set] || ''}" alt=""><b>${p.slot}</b></span>
      <span class="ai-sgm" data-noi18n><b>${esc(rcSetAbbr(p.set))} +${p.lv}</b> · ${esc(potKeyName(mk))} ${potValTxt(mk, mv)}<small>${Object.entries(p.rolls || {}).map(([k, n]) => `${esc(potKeyName(k))} ${n}×`).join(' · ')}</small></span>
      <span class="ai-sgf" data-noi18n>${esc(from(p, id))}</span>
      ${gone ? '' : `<button type="button" class="btn small ghost" data-aigone="${esc(p.uid)}">${esc(at('notMine'))}</button>`}</div>`;
  };
  // the pieces, per player when several get some (team potentials, a lineup with newcomers)
  const piecesHtml = (x, key) => { const grp = x.c.grp && x.c.grp.length ? x.c.grp : [{id: x.c.pid, pieces: x.c.pieces}];
    return `<details class="ai-sgp" data-aiopen="${key}" ${AI.open.has(key) ? 'open' : ''}><summary>${esc(at('pieces'))}</summary><div class="ai-sgt">${grp.map(g => `${grp.length > 1 ? `<p class="ai-sgw" data-noi18n>${esc(impName(g.id))}</p>` : ''}${g.pieces.map(p => pieceRow(p, g.id)).join('')}`).join('')}</div></details>`; };
  const row = (x, i, u) => {
    const done = res.applied.has(x.c), m = miss(x), cl = !done && clash(x);
    return `<div class="ai-sg${done ? ' done' : ''}">
      <span class="imp-cat k-${AI_CATK[x.c.cat]}">${esc(x.c.lineup ? at('kline') : at('k' + x.c.cat))}</span>
      <span class="ai-sgd" data-noi18n>${esc(x.c.txt())} ${whyBtn(x.c, res)}</span>
      <span class="imp-gain">+${esc(fmtM(x.gain))}<small>+${esc(pct(x.pct))} ${pmHtml(x)}</small></span>
      ${done ? `<span class="ai-ok">✓ ${esc(at('applied'))}</span>` : `<button type="button" class="btn small" ${u ? `data-aiupg="${i}"` : `data-aiapply="${i}"`} ${ok(x) ? '' : 'disabled'} title="${esc(at('applyTip'))}">${esc(at(u ? 'upgApply' : 'apply'))}</button>`}
      ${m ? `<p class="ai-warn sm">${esc(at('missing'))}</p>` : cl ? `<p class="ai-note">${esc(at('clash'))}</p>` : ''}
      ${x.c.pieces ? piecesHtml(x, (u ? 'u' : 's') + i) : ''}${whyBox(x.c)}
    </div>`;
  };
  const C = res.combo, comboOk = C && !stale && C.items.some(x => !res.applied.has(x.c)) && C.items.every(x => res.applied.has(x.c) || (!clash(x) && !miss(x)));
  const noGain = res.cats.filter(k => k !== 'upg' && !good.some(x => x.c.cat === k));
  const groups = AI_GRP.map(([k, l]) => [l, good.map((x, i) => [x, i]).filter(([x]) => x.c.cat === k)]).filter(([, xs]) => xs.length);
  // 17.12.2026 (hub only, keep with the next build; stream of 16.12.: five nearly equal rows for the Ukai bonus): suggestions that
  // change the same thing (same category and first key: the coach, one player's memory, one spot …) are one suggestion. The best
  // one (or the one you applied) is shown, the others open under it.
  const gk = x => x.c.pair || x.c.lineup || !x.c.keys || !x.c.keys.length ? null : x.c.cat + '|' + x.c.keys[0];
  const fold = xs => { const out = [], by = new Map();
    for (const e of xs) { const k = gk(e[0]); let g = k && by.get(k);
      if (!g) { g = {k, main: e, alt: []}; if (k) by.set(k, g); out.push(g); }
      else if (res.applied.has(e[0].c) && !res.applied.has(g.main[0].c)) { g.alt.unshift(g.main); g.main = e; } else g.alt.push(e); }
    return out; };
  const grpHtml = g => row(g.main[0], g.main[1], false) + (g.alt.length ? `<details class="ai-alt" data-aiopen="alt:${esc(g.k)}" ${AI.open.has('alt:' + g.k) ? 'open' : ''}><summary>${esc(at('alt', g.alt.length, fmtM(Math.max(...g.alt.map(e => e[0].gain)))))}</summary><div class="ai-sgl">${g.alt.map(([x, i]) => row(x, i, false)).join('')}</div></details>` : '');
  const up = res.ref && res.base ? (res.ref - res.base) / res.base : 0;
  return `<div class="ai-base"><span>${esc(at('your'))}</span><b>${esc(fmtM(res.base))}</b><small>${HFHGenau.html.avg({n: res.n, pct: res.basePm})}</small>${res.applied.size ? `<button type="button" class="btn small primary" id="aiSim">${esc(at('simNow'))}</button>` : ''}</div>
    ${stale ? `<p class="ai-warn">${esc(at('stale'))}</p>` : ''}
    ${C || good.length || upg.length ? `<p class="ai-p ai-apn">ℹ️ ${esc(at('applyNote'))}</p>` : ''}
    ${C ? `<div class="ai-combo"><div class="ai-ch"><b>${esc(at('comboT'))}</b><span class="imp-gain">+${esc(fmtM(C.gain))}<small>+${esc(pct(C.pct))} ${pmHtml(C)}</small></span></div>
      <p class="ai-p">${esc(at('comboD', C.items.length, fmtM(C.avg)))} · ${HFHGenau.html.diff({n: C.n, d: C.pct, pct: C.pm})}</p>
      <ol>${C.items.map(x => `<li class="${res.applied.has(x.c) ? 'done' : ''}" data-noi18n>${esc(x.c.txt())}</li>`).join('')}</ol>
      <div class="ai-qb"><button type="button" class="btn primary" id="aiComboGo" ${comboOk ? '' : 'disabled'}>${esc(at('applyAll'))}</button></div></div>` : ''}
    ${res.nothing ? `<p class="ai-none">${esc(at('nothing'))}</p>` : good.length ? `${C ? `<p class="ai-tsh">${esc(at('single'))}</p>` : ''}${groups.map(([l, xs]) => `<h4 class="ai-gh">${esc(at(l))}</h4><div class="ai-sgl">${fold(xs).map(grpHtml).join('')}</div>`).join('')}` : `<p class="ai-none">${esc(at('none'))}</p>`}
    ${!res.nothing && noGain.length && good.length ? `<p class="ai-p muted">${esc(at('noGain', noGain.map(k => at('k' + k)).join(', ')))}</p>` : ''}
    ${res.cats.includes('upg') ? `<section class="ai-upg"><h4 class="ai-gh">${esc(at('upgT'))}</h4><p class="ai-p muted">${esc(at('upgD'))}</p>
      ${upg.length ? `<div class="ai-sgl">${upg.map((x, i) => row(x, i, true)).join('')}</div>` : `<p class="ai-p">${esc(at('upgNone'))}</p>`}</section>` : ''}
    ${res.ref ? `<p class="ai-ref">${esc(at('refT'))}: <b>${esc(fmtM(res.ref))}</b>${up > 0 ? ` <small>(${esc(at('refUp', pct(up)))})</small>` : ''}</p>` : ''}
    ${res.tested ? `<p class="ai-p muted">${esc(at('tested', fmt(res.tested), res.n, (Math.round(res.secs * 10) / 10).toLocaleString(LOC())) + (res.nw ? at('cores', res.nw) : ''))}</p>` : ''}`;
}
function bindAiEval(root) {
  root.querySelectorAll('[data-aipsg]').forEach(b => b.addEventListener('click', () => { const x = aiPotView().rows[+b.dataset.aipsg]; if (x && x.kind !== 'none' && !x.done && !x.miss) aiPotTake([x]); }));
  const pa = root.querySelector('#aiPsAll'); if (pa) pa.addEventListener('click', () => aiPotTake(aiPotView().rows.filter(x => x.kind !== 'none' && !x.done && !x.miss)));
  root.querySelectorAll('[data-aicat]').forEach(b => b.addEventListener('change', e => { AI.cats[b.dataset.aicat] = e.target.checked; store.set('aiCats', AI.cats); aiRedraw(`[data-aicat="${b.dataset.aicat}"]`); }));
  const go = root.querySelector('#aiGo'); if (go) go.addEventListener('click', aiStart);
  const ga = root.querySelector('#aiAll'); if (ga) ga.addEventListener('click', aiStartAll);
  const au = root.querySelector('#aiAuto'); if (au) au.addEventListener('click', aiAutoRun);
  const un = root.querySelector('#aiAutoUndo'); if (un) un.addEventListener('click', aiAutoUndo);
  const fu = root.querySelector('#aiFull'); if (fu) fu.addEventListener('change', () => { store.set('spFull', fu.checked); });
  const dl = root.querySelector('#aiDeepLv'); if (dl) dl.addEventListener('change', () => { store.set('aiEffort', +dl.value); aiRedraw('#aiDeepLv'); });
  const tb = root.querySelector('#aiTabBot'); if (tb) tb.addEventListener('click', () => {
    const de = HFH.LANG === 'de', r = aiTabBot();
    if (!r.o.players.length) { toast(de ? 'Keine Potentials in diesem Tab' : 'No potentials in this tab', de ? 'Erst im Team Coach oder Potential-Rechner Teile anziehen.' : 'Equip pieces in the Team Coach or the potential calculator first.'); return; }
    const txt = JSON.stringify(r.o), ok = () => { r.done(); toast(de ? 'Für den Bot kopiert' : 'Copied for the bot', `${r.o.players.length} ${de ? 'Spieler · im Bot „n“. Bricht er ab: neu scannen.' : 'players · in the bot "n". If it stops: scan again.'}`, true); };
    navigator.clipboard.writeText(txt).then(ok, () => { const ta = document.createElement('textarea'); ta.className = 'io field'; ta.value = txt; ta.readOnly = true; tb.after(ta); ta.select(); ok(); });
  });
  const pt = root.querySelector('#aiPotTab'); if (pt) pt.addEventListener('change', () => {
    S.potShared = !pt.checked; store.set('potShared', S.potShared); save(); renderAll();
    const de = HFH.LANG === 'de';
    toast(pt.checked ? (de ? 'Potentials und Memories je Tab' : 'Potentials and memories per tab') : (de ? 'Potentials und Memories für alle Tabs gleich' : 'Potentials and memories shared by all tabs'),
      pt.checked ? (de ? 'Jeder Tab behält seine eigenen, der Team Coach nutzt in jedem Tab dein ganzes Inventar' : 'Every tab keeps its own; the Team Coach uses your whole inventory in every tab') : (de ? 'Wie im Spiel: Die anderen Tabs bekommen die des offenen Tabs' : 'Like in the game: the other tabs get those of the open tab'));
  });
  const st = root.querySelector('#aiStop'); if (st) st.addEventListener('click', () => { if (AI.run) AI.run.stop = true; if (aiAll) aiAll.stop = true; });
  const res = AI.res; if (!res) return;
  const good = aiGood(res), upg = aiUpgs(res);
  root.querySelectorAll('[data-aiapply]').forEach(b => b.addEventListener('click', () => { const x = good[+b.dataset.aiapply]; if (!x) return; aiApply([x]); const f = $('#aiT'); if (f) f.focus({preventScroll: true}); }));
  root.querySelectorAll('[data-aiupg]').forEach(b => b.addEventListener('click', () => { const x = upg[+b.dataset.aiupg]; if (!x) return; aiApply([x]); const f = $('#aiT'); if (f) f.focus({preventScroll: true}); }));
  const all = root.querySelector('#aiComboGo'); if (all && res.combo) all.addEventListener('click', () => { aiApply(res.combo.items); const f = $('#aiT'); if (f) f.focus({preventScroll: true}); });
  root.querySelectorAll('[data-aiopen]').forEach(d => d.addEventListener('toggle', () => { if (d.open) AI.open.add(d.dataset.aiopen); else AI.open.delete(d.dataset.aiopen); }));
  const sim = root.querySelector('#aiSim'); if (sim) sim.addEventListener('click', () => { setNav('lineup'); runSim(); });
  root.querySelectorAll('[data-aigone]').forEach(b => b.addEventListener('click', () => {
    const p = aiDeletePiece(b.dataset.aigone);
    if (p) toast(at('pieceDel'), p.cj != null ? at('pieceDelOn', impName(p.char)) : undefined);
    renderCourt(); aiRedraw(null);
  }));
}
//~X_UI.0
({openWhy: openWhy$x, myWhyOpen: myWhyOpen$x, fitOpen: fitOpen$x, whyToggle: whyToggle$x, bestDlg: bestDlg$x, openCoach: openCoach$x, renderCoach: renderCoach$x, openModal: openModal$x, renderModal: renderModal$x, openGW: openGW$x, renderGW: renderGW$x, openPlan: openPlan$x, renderPlanWin: renderPlanWin$x, openQs: openQs$x, renderQs: renderQs$x, aiStart: aiStart$x, invHtml, bindInv, aiHtml, bindAi, potGuideHtml, bindPotGuide, rcHtml, bindRc, tierHtml, bindTier, tier2Html, tier3Html, bindTier2, pteamHtml, bindPteam, rulesHtml, bindRules, ioHtml, bindIO, newsHtml, BEST_WHY});
