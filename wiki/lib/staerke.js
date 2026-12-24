/* Fly High Hub – „Wie gut ist er?“ auf den Spielerseiten des Wikis (24.12.2026).
   Bis dahin stand auf der Seite eines Spielers alles über seine Skills und Werte, aber nicht, ob er stark ist, ob R2 reicht und wem er hilft.

   Daten: lib/staerke-daten.js (kleiner Auszug, gebaut von tools/me/build.cjs mit dem Kern von „Zwei Karten vergleichen“). Hier wird nichts gerechnet
   und nichts geschätzt: Was nicht gemessen ist, heißt auch so. Club Contest und Peak stehen immer getrennt, Global und Japan auch, und jede Karte
   zählt mit ihrem eigenen Bestteam.

   mit(W)   einmal vom Wiki: { L: Sprache, esc, head: id -> Bild, name: id -> Name, rar: id -> Seltenheit, date: Date -> Text, banner: (id, Region) -> laufender oder nächster Banner | null, again: neu zeichnen }
   box(id)  der Kasten neben dem Inhaltsverzeichnis        zeilen(id)  zwei Zeilen für die Tabelle unter dem Bild */
window.HFHStaerke = (() => {
  "use strict";
  let W = null, reg = "", offen = false, fest = "";   // reg = vom Leser umgeschaltet, gilt bis zum Neuladen; fest = Sprache im Test
  const X = () => window.HFH_STAERKE || null, JOB = ["main", "set", "lib", "help"];
  const lies = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };

  const TXT = {
    de: { h: "Wie gut ist er?", gl: "Global", jp: "Japan", of: "vom stärksten Team", main: (p) => `Hauptangreifer: Er macht ${p} der Punkte seines Teams.`, main0: "Hauptangreifer.", set: "Zuspieler.", lib: "Libero.", help: "Unterstützer.",
      drop: (a, b) => `Ohne ihn fällt sein Team von ${a} auf ${b}.`, dropT: "Gemessen mit einer N-Karte auf seinem Platz", idle: "Mit einer N-Karte auf seinem Platz ist sein Team fast genauso stark.",
      top: (n, m) => n === m ? `Spielt in allen ${m} Bestteams.` : `Spielt in ${n} von ${m} Bestteams.`, topT: "Ein Bestteam je Boss-Typ: Receive, Power, Quick, Block", rank: (n, m) => n === m ? `Stärker als alle ${m} anderen auf seiner Position.` : `Stärker als ${n} von ${m} anderen auf seiner Position.`,
      need: (R, n) => R < 2 ? "Eine Kopie reicht (R1)." : R === 2 ? "R2 reicht (3 Kopien)." : `Braucht R${R} (${n} Kopien).`, flat: "Eine Kopie reicht. Mehr Kopien bringen fast nichts.", bars: "So stark ist sein Team je Resonanz-Stufe (R)", barsP: "So viele Punkte Siegquote fehlen bis R6", you: "du",
      atk: "Angriff gewinnt", def: "Abwehr hält", inPk: (n, m, z) => `Steht in ${n} von ${m} gemessenen Teams. Hier ${z ? "die besten" : "das beste"} mit ihm.`, noPk: (m) => `Steht in keinem der ${m} gemessenen Peak-Teams.`, only: { a: "In der Abwehr steht er in keinem.", d: "Im Angriff steht er in keinem." }, brief: "Er startet nur und geht nach 1–2 Ballwechseln raus.",
      low: "R- und N-Karten werden für Club Contest nicht gemessen.", neu: "Neu in Global und dort noch nicht gemessen.", kein: "Noch nicht gemessen.", soon: (d, e) => `Noch nicht in Global, ${!d ? "Termin noch offen" : (e ? "geschätzt" : "geplant") + " ab " + d}. Bis dahin die Werte aus Japan.`, neuJp: (n, m) => `Neu in Global und dort noch nicht gemessen${n ? `, spielt aber schon in ${n === m ? `allen ${m}` : `${n} von ${m}`} Bestteams` : ""}. Bis dahin die Werte aus Japan.`,
      hab: "Habe ich", hast: "Hast du", hastR: (R, n) => `Hast du auf R${R} (${n === 1 ? "1 Kopie" : n + " Kopien"}).`, noch: (n, R) => `${n === 1 ? "Noch 1 Kopie" : `Noch ${n} Kopien`} bis R${R}`, sprung: (R, a) => `Der große Sprung kommt mit R${R}: ${a}.`, satt: "Mehr Kopien bringen fast nichts.", pkt: (n) => `+${n} Punkte Siegquote`, weg: "Aus „Meine Karten“ entfernen",
      ban: { on: (d) => `Sein Banner läuft bis ${d}.`, next: (d) => `Nächster Banner ab ${d}.` }, pot: "Beste Potentials", reso: "Was jede Stufe bringt", team: "Sein bestes Team", start: "Start", libero: "Libero", later: "Kommt rein oder hilft von der Bank",
      note: (d) => `Jeder in seinem eigenen besten Team, alles voll ausgebaut. Club Contest gerechnet am ${d}.`, neuer: ([d, a, b]) => `Seit ${d} gibt es Bestteams mit ${a} bis ${b}\u00a0% mehr Punkten. Die Prozente hier rechnen noch mit denen davor.`, row: ["Club Contest", "Peak"], rowA: "Angriff", rowD: "Abwehr" },
    en: { h: "How good is he?", gl: "Global", jp: "Japan", of: "of the strongest team", main: (p) => `Main attacker: he scores ${p} of his team’s points.`, main0: "Main attacker.", set: "Setter.", lib: "Libero.", help: "Support.",
      drop: (a, b) => `Without him his team drops from ${a} to ${b}.`, dropT: "Measured with an N card in his spot", idle: "With an N card in his spot his team is almost as strong.",
      top: (n, m) => n === m ? `Plays in all ${m} best teams.` : `Plays in ${n} of the ${m} best teams.`, topT: "One best team per boss type: Receive, Power, Quick, Block", rank: (n, m) => n === m ? `Stronger than all ${m} others in his position.` : `Stronger than ${n} of ${m} others in his position.`,
      need: (R, n) => R < 2 ? "One copy is enough (R1)." : R === 2 ? "R2 is enough (3 copies)." : `Needs R${R} (${n} copies).`, flat: "One copy is enough. More copies add almost nothing.", bars: "How strong his team is per resonance step (R)", barsP: "Points of win rate missing until R6", you: "you",
      atk: "Attack wins", def: "Defense holds", inPk: (n, m, z) => `In ${n} of ${m} measured teams. Shown: the best ${z ? "ones" : "one"} with him.`, noPk: (m) => `In none of the ${m} measured Peak teams.`, only: { a: "He is in none on defense.", d: "He is in none on attack." }, brief: "He only starts and leaves after 1–2 rallies.",
      low: "R and N cards are not measured for Club Contest.", neu: "New in Global and not measured there yet.", kein: "Not measured yet.", soon: (d, e) => `Not in Global yet, ${!d ? "no date so far" : (e ? "estimated" : "planned") + " for " + d}. Until then these are the values from Japan.`, neuJp: (n, m) => `New in Global and not measured there yet${n ? `, but already in ${n === m ? `all ${m}` : `${n} of the ${m}`} best teams` : ""}. Until then these are the values from Japan.`,
      hab: "I have him", hast: "You have him", hastR: (R, n) => `You have him at R${R} (${n === 1 ? "1 copy" : n + " copies"}).`, noch: (n, R) => `${n} more ${n === 1 ? "copy" : "copies"} to R${R}`, sprung: (R, a) => `The big jump comes with R${R}: ${a}.`, satt: "More copies add almost nothing.", pkt: (n) => `+${n} points of win rate`, weg: "Remove from “My cards”",
      ban: { on: (d) => `His banner runs until ${d}.`, next: (d) => `Next banner from ${d}.` }, pot: "Best potentials", reso: "What every step gives", team: "His best team", start: "Start", libero: "Libero", later: "Comes in or helps from the bench",
      note: (d) => `Everyone in his own best team, everything maxed. Club Contest computed on ${d}.`, neuer: ([d, a, b]) => `Since ${d} there are best teams with ${a} to ${b}% more points. The percentages here still use the ones before.`, row: ["Club Contest", "Peak"], rowA: "attack", rowD: "defense" },
    es: { h: "¿Qué tan bueno es?", gl: "Global", jp: "Japón", of: "del equipo más fuerte", main: (p) => `Atacante principal: hace el ${p} de los puntos de su equipo.`, main0: "Atacante principal.", set: "Colocador.", lib: "Líbero.", help: "Apoyo.",
      drop: (a, b) => `Sin él, su equipo baja del ${a} al ${b}.`, dropT: "Medido con una carta N en su lugar", idle: "Con una carta N en su lugar, su equipo es casi igual de fuerte.",
      top: (n, m) => n === m ? `Juega en los ${m} mejores equipos.` : `Juega en ${n} de los ${m} mejores equipos.`, topT: "Un mejor equipo por tipo de jefe: Receive, Power, Quick, Block", rank: (n, m) => n === m ? `Más fuerte que los otros ${m} de su posición.` : `Más fuerte que ${n} de los otros ${m} de su posición.`,
      need: (R, n) => R < 2 ? "Con una copia basta (R1)." : R === 2 ? "Con R2 basta (3 copias)." : `Necesita R${R} (${n} copias).`, flat: "Con una copia basta. Más copias casi no aportan nada.", bars: "Fuerza de su equipo por nivel de resonancia (R)", barsP: "Puntos de victorias que faltan hasta R6", you: "tú",
      atk: "El ataque gana", def: "La defensa aguanta", inPk: (n, m, z) => `Está en ${n} de ${m} equipos medidos. Aquí ${z ? "los mejores" : "el mejor"} con él.`, noPk: (m) => `No está en ninguno de los ${m} equipos medidos de Peak.`, only: { a: "En defensa no está en ninguno.", d: "En ataque no está en ninguno." }, brief: "Solo empieza y sale tras 1–2 jugadas.",
      low: "Las cartas R y N no se miden para Club Contest.", neu: "Nuevo en Global y aún sin medir allí.", kein: "Aún sin medir.", soon: (d, e) => `Aún no está en Global, ${!d ? "sin fecha por ahora" : (e ? "estimado" : "previsto") + " para el " + d}. Hasta entonces, los valores de Japón.`, neuJp: (n, m) => `Nuevo en Global y aún sin medir allí${n ? `, pero ya juega en ${n === m ? `los ${m}` : `${n} de los ${m}`} mejores equipos` : ""}. Hasta entonces, los valores de Japón.`,
      hab: "Lo tengo", hast: "Lo tienes", hastR: (R, n) => `Lo tienes en R${R} (${n === 1 ? "1 copia" : n + " copias"}).`, noch: (n, R) => `${n === 1 ? "Falta 1 copia" : `Faltan ${n} copias`} para R${R}`, sprung: (R, a) => `El gran salto llega con R${R}: ${a}.`, satt: "Más copias casi no aportan nada.", pkt: (n) => `+${n} puntos de victorias`, weg: "Quitar de “Mis cartas”",
      ban: { on: (d) => `Su banner dura hasta el ${d}.`, next: (d) => `Próximo banner desde el ${d}.` }, pot: "Mejores potenciales", reso: "Qué da cada nivel", team: "Su mejor equipo", start: "Inicio", libero: "Líbero", later: "Entra después o ayuda desde el banquillo",
      note: (d) => `Cada uno en su propio mejor equipo, todo al máximo. Club Contest calculado el ${d}.`, neuer: ([d, a, b]) => `Desde el ${d} hay equipos con un ${a} a ${b}\u00a0% más de puntos. Estos porcentajes aún usan los anteriores.`, row: ["Club Contest", "Peak"], rowA: "ataque", rowD: "defensa" },
    fr: { h: "Quel est son niveau ?", gl: "Global", jp: "Japon", of: "de l’équipe la plus forte", main: (p) => `Attaquant principal : il marque ${p} des points de son équipe.`, main0: "Attaquant principal.", set: "Passeur.", lib: "Libéro.", help: "Soutien.",
      drop: (a, b) => `Sans lui, son équipe passe de ${a} à ${b}.`, dropT: "Mesuré avec une carte N à sa place", idle: "Avec une carte N à sa place, son équipe est presque aussi forte.",
      top: (n, m) => n === m ? `Joue dans les ${m} meilleures équipes.` : `Joue dans ${n} des ${m} meilleures équipes.`, topT: "Une meilleure équipe par type de boss : Receive, Power, Quick, Block", rank: (n, m) => n === m ? `Plus fort que les ${m} autres à son poste.` : `Plus fort que ${n} des ${m} autres à son poste.`,
      need: (R, n) => R < 2 ? "Une copie suffit (R1)." : R === 2 ? "R2 suffit (3 copies)." : `Il faut R${R} (${n} copies).`, flat: "Une copie suffit. Plus de copies n’apportent presque rien.", bars: "Force de son équipe par palier de résonance (R)", barsP: "Points de victoires manquants jusqu’à R6", you: "toi",
      atk: "L’attaque gagne", def: "La défense tient", inPk: (n, m, z) => `Dans ${n} des ${m} équipes mesurées. Ici ${z ? "les meilleures" : "la meilleure"} avec lui.`, noPk: (m) => `Dans aucune des ${m} équipes Peak mesurées.`, only: { a: "En défense, il n’est dans aucune.", d: "En attaque, il n’est dans aucune." }, brief: "Il commence seulement et sort après 1–2 échanges.",
      low: "Les cartes R et N ne sont pas mesurées pour le Club Contest.", neu: "Nouveau sur Global et pas encore mesuré là-bas.", kein: "Pas encore mesuré.", soon: (d, e) => `Pas encore sur Global, ${!d ? "date encore inconnue" : (e ? "estimé" : "prévu") + " le " + d}. D’ici là, les valeurs du Japon.`, neuJp: (n, m) => `Nouveau sur Global et pas encore mesuré là-bas${n ? `, mais déjà dans ${n === m ? `les ${m}` : `${n} des ${m}`} meilleures équipes` : ""}. D’ici là, les valeurs du Japon.`,
      hab: "Je l’ai", hast: "Tu l’as", hastR: (R, n) => `Tu l’as en R${R} (${n === 1 ? "1 copie" : n + " copies"}).`, noch: (n, R) => `Encore ${n === 1 ? "1 copie" : n + " copies"} pour R${R}`, sprung: (R, a) => `Le grand saut vient avec R${R} : ${a}.`, satt: "Plus de copies n’apportent presque rien.", pkt: (n) => `+${n} points de victoires`, weg: "Retirer de « Mes cartes »",
      ban: { on: (d) => `Sa bannière dure jusqu’au ${d}.`, next: (d) => `Prochaine bannière dès le ${d}.` }, pot: "Meilleurs potentiels", reso: "Ce qu’apporte chaque palier", team: "Sa meilleure équipe", start: "Départ", libero: "Libéro", later: "Entre plus tard ou aide depuis le banc",
      note: (d) => `Chacun dans sa propre meilleure équipe, tout au maximum. Club Contest calculé le ${d}.`, neuer: ([d, a, b]) => `Depuis le ${d}, des équipes font ${a} à ${b}\u00a0% de points en plus. Ces pourcentages utilisent encore celles d’avant.`, row: ["Club Contest", "Peak"], rowA: "attaque", rowD: "défense" },
    pt: { h: "Ele é bom?", gl: "Global", jp: "Japão", of: "do time mais forte", main: (p) => `Atacante principal: faz ${p} dos pontos do time.`, main0: "Atacante principal.", set: "Levantador.", lib: "Líbero.", help: "Apoio.",
      drop: (a, b) => `Sem ele, o time cai de ${a} para ${b}.`, dropT: "Medido com uma carta N no lugar dele", idle: "Com uma carta N no lugar dele, o time é quase tão forte.",
      top: (n, m) => n === m ? `Joga nos ${m} melhores times.` : `Joga em ${n} dos ${m} melhores times.`, topT: "Um melhor time por tipo de chefe: Receive, Power, Quick, Block", rank: (n, m) => n === m ? `Mais forte que os outros ${m} da posição.` : `Mais forte que ${n} dos outros ${m} da posição.`,
      need: (R, n) => R < 2 ? "Uma cópia basta (R1)." : R === 2 ? "R2 basta (3 cópias)." : `Precisa de R${R} (${n} cópias).`, flat: "Uma cópia basta. Mais cópias quase não ajudam.", bars: "Força do time dele por nível de ressonância (R)", barsP: "Pontos de vitórias que faltam até R6", you: "você",
      atk: "O ataque vence", def: "A defesa segura", inPk: (n, m, z) => `Está em ${n} de ${m} times medidos. Aqui ${z ? "os melhores" : "o melhor"} com ele.`, noPk: (m) => `Não está em nenhum dos ${m} times de Peak medidos.`, only: { a: "Na defesa ele não está em nenhum.", d: "No ataque ele não está em nenhum." }, brief: "Ele só começa e sai após 1–2 ralis.",
      low: "Cartas R e N não são medidas para o Club Contest.", neu: "Novo no Global e ainda não medido lá.", kein: "Ainda não medido.", soon: (d, e) => `Ainda não está no Global, ${!d ? "sem data por enquanto" : (e ? "estimado" : "previsto") + " para " + d}. Até lá, os valores do Japão.`, neuJp: (n, m) => `Novo no Global e ainda não medido lá${n ? `, mas já joga em ${n === m ? `todos os ${m}` : `${n} dos ${m}`} melhores times` : ""}. Até lá, os valores do Japão.`,
      hab: "Eu tenho", hast: "Você tem", hastR: (R, n) => `Você tem em R${R} (${n === 1 ? "1 cópia" : n + " cópias"}).`, noch: (n, R) => `${n === 1 ? "Falta 1 cópia" : `Faltam ${n} cópias`} para R${R}`, sprung: (R, a) => `O grande salto vem com R${R}: ${a}.`, satt: "Mais cópias quase não ajudam.", pkt: (n) => `+${n} pontos de vitórias`, weg: "Remover de “Minhas cartas”",
      ban: { on: (d) => `O banner dele vai até ${d}.`, next: (d) => `Próximo banner a partir de ${d}.` }, pot: "Melhores potenciais", reso: "O que cada nível traz", team: "O melhor time dele", start: "Início", libero: "Líbero", later: "Entra depois ou ajuda do banco",
      note: (d) => `Cada um no próprio melhor time, tudo no máximo. Club Contest calculado em ${d}.`, neuer: ([d, a, b]) => `Desde ${d} há times com ${a} a ${b}\u00a0% mais pontos. Estas porcentagens ainda usam os anteriores.`, row: ["Club Contest", "Peak"], rowA: "ataque", rowD: "defesa" }
  };
  const lang = () => fest || W.L(), t = () => TXT[lang()] || TXT.en;
  // „100 %“ auf Deutsch, Spanisch, Französisch, Portugiesisch, „100%“ auf Englisch; das Leerzeichen bricht nie um. Über 100 % ist nur Messrauschen
  const pc = (v) => Math.round(Math.min(100, v)) + (lang() === "en" ? "%" : "\u00a0%");
  const tag = (d) => { const m = /^(\d+)\.(\d+)\.(\d{4})$/.exec(d || ""); return m ? W.date(new Date(+m[3], m[2] - 1, +m[1])) : d || ""; };
  const kopien = (R) => 2 * R - 1, stufe = (n) => Math.min(6, Math.floor((n + 1) / 2));   // R2 = 3 Kopien, R4 = 7. Die erste Karte ist R1, zwei weitere sind eine Stufe
  const beiR = (a, R) => a[Math.min(a.length, R) - 1];

  // ---------------------------------------------------------------- Was über die Karte bekannt ist
  const ccOf = (id, g) => { const r = X().c[g][id]; return r ? { tier: r[0], v: r[1], job: JOB[r[2]], share: r[3], add: r[4], n: r[5], of: r[6], need: r[7], steps: r[8], s: r[9], li: r[10], later: r[11] } : null; };
  const pkOf = (id, g) => { const r = X().p[g][id]; return r ? { def: r[0], atk: r[1], nDef: r[2], nAtk: r[3], need: r[4], steps: r[5], brief: r[6] } : null; };
  // Der Server von „Für dich“. Dieselbe Regel wie server() in me/sparen.js: Der letzte Login gilt, bis danach jemand den anderen wählt
  const pref = () => { const p = lies("hfhme:prefs") || {}, k = lies("hfh:konto:res") || {}, wo = /^(gl|na|jp):/.exec(k.acc); return (wo && +k.t > (+p.regT || (p.reg === "jp" ? Infinity : 0)) ? wo[1] : p.reg) === "jp" ? "jp" : "gl"; };
  // Welche Region steht da? Wer noch nicht in Global ist, zeigt die Werte aus Japan, mit einem Satz dazu
  function lage(id, g) {
    const soll = g || reg || pref(), s = X().soon[id], da = (g) => !!(X().c[g][id] || X().p[g][id]), kommt = s && s[0] > new Date().toISOString().slice(0, 10);
    // Ein geplanter Termin, der vorbei ist, heißt: Er ist da. Eine verstrichene Schätzung heißt nur, dass wir den Termin nicht kennen
    if (soll === "gl" && !X().c.gl[id] && (s || X().c.jp[id])) return { g: "jp", soll, warum: kommt || (s && s[1]) ? t().soon(kommt ? W.date(new Date(s[0] + "T06:00Z")) : "", s[1]) : t().neuJp(X().top.gl[id] || 0, X().top.of.gl) };
    return { g: soll, soll, warum: "", beide: !s && (da("jp") || (soll === "jp" && da("gl"))) };
  }
  // Eigene Karten wie auf „Für dich“: „Meine Karten“ und „Mein Account“ im CC-Simulator. n = Kopien, wenn sie bekannt sind (Skill-Summe 4 = eine Kopie)
  function besitz(id) {
    const m = (lies("hfh-cc-sim-v1:profiles") || {}).mine || {}, k = Object.keys(m.roster || {}).find((q) => +((m.roster[q] || {}).id || q) === id), q = k && m.roster[k], mine = ((lies("hfh:own") || {}).chars || []).map(Number).includes(id);
    const cc = !!k || ((m.own && m.own.chars) || []).map(Number).includes(id), sk = q && (q.skill || q.skills);
    let sum = sk ? [1, 2, 3, 4].reduce((a, i) => a + (+sk["S" + i] || 0), 0) : 0; if (sum === 14 && !q.memory && !q.pot && (+q.lv || 80) === 80) sum = 0;   // so steht eine Karte da, deren Stufen niemand eingetragen hat
    // Auf „Welche SP soll ich nehmen?“ angegebene Kopien gelten, solange das Konto nichts Neues meldet (wie stand() in me/pick.js)
    const cop = ((lies("hfhme:prefs") || {}).cop || {})[id]; if (cop && +cop[1] === sum) sum = +cop[0] || 0;
    return { da: mine || cc, fest: cc, n: (mine || cc) && sum >= 4 ? sum - 3 : 0 };
  }

  // ---------------------------------------------------------------- Bausteine
  const stufeTag = (x) => `<span class="st-t t-${W.esc(x)}">${x === "L" ? "Li" : W.esc(x)}</span>`;
  // Sechs Balken wie auf der Resonanz-Seite, die Stufe, ab der es reicht, ist golden
  function balken(titel, cells, need, R) {
    return `<p class="st-c">${W.esc(titel)}</p><div class="st-r" role="img" aria-label="${W.esc(cells.map((c, i) => `R${i + 1} ${c[1]}`).join(", "))}">${cells.map(([h, x], i) => `<span class="${i + 1 === need ? "en" : ""}${i + 1 === R ? " du" : ""}"><i><b style="height:${Math.max(3, Math.min(100, Math.round(h)))}%"></b></i><small>R${i + 1}</small><em>${x}</em>${i + 1 === R ? `<u>${W.esc(t().you)}</u>` : ""}</span>`).join("")}</div>`;
  }
  const alleR = [1, 2, 3, 4, 5, 6];
  const link = (h, x) => `<a class="wl" href="/#${h}" target="_top">${W.esc(x)} ›</a>`;
  const satz = (x, tip) => `<p${tip ? ` title="${W.esc(tip)}"` : ""}>${W.esc(x)}</p>`;

  function ccTeil(id, g, R) {
    const T = t(), f = ccOf(id, g), top = (X().top[g] || {})[id] || 0, o = X().top.of[g];
    const wo = top ? satz(T.top(top, o), T.topT) : "";
    if (!f) return wo + `<p class="st-x">${W.esc(["R", "N"].includes(W.rar(id)) ? T.low : g === "gl" && X().c.jp[id] ? T.neu : T.kein)}</p>`;
    const rolle = f.job === "main" ? (f.share ? T.main(pc(f.share)) : T.main0) : T[f.job] + " " + (f.add >= 1 ? T.drop(pc(f.v), pc(f.v - f.add)) : T.idle);
    return `<p class="st-n">${stufeTag(f.tier)}<b>${pc(f.v)}</b><small>${W.esc(T.of)}</small></p>${satz(rolle, f.job === "main" || f.add < 1 ? "" : T.dropT)}${wo || (f.of > 1 && f.job === "main" ? satz(T.rank(f.n, f.of)) : "")}`
      + (f.need ? balken(T.bars, alleR.map((r) => [beiR(f.steps, r), pc(beiR(f.steps, r))]), f.need, R) : "") + (f.need == null ? "" : `<p class="st-k">${W.esc(f.need ? T.need(f.need, kopien(f.need)) : T.flat)}</p>`);
  }
  function peakTeil(id, g, R) {
    const T = t(), f = pkOf(id, g), [d, a] = X().teams[g];
    if (!f) return `<p class="st-x">${W.esc(T.noPk(d + a))}</p>`;
    const zahl = (v, x) => v == null ? "" : `<span><b>${pc(v)}</b><small>${W.esc(x)}</small></span>`;
    return `<p class="st-n">${zahl(f.atk, T.atk)}${zahl(f.def, T.def)}</p>${satz(T.inPk(f.nDef + f.nAtk, d + a, f.def != null && f.atk != null) + (f.atk == null ? " " + T.only.d : f.def == null ? " " + T.only.a : ""))}${f.brief ? satz(T.brief) : ""}`
      + (f.need ? balken(T.barsP, alleR.map((r) => { const l = beiR(f.steps, r); return [100 - 2 * l, r === 6 || l < .5 ? "max" : "−" + Math.round(l)]; }), f.need, R) : "") + (f.need == null ? "" : `<p class="st-k">${W.esc(f.need ? T.need(f.need, kopien(f.need)) : T.flat)}</p>`);
  }

  // „Noch 2 Kopien bis R2: Club Contest 39 % → 46 %. Der große Sprung kommt mit R4: 93 %.“ Nur Schritte, die man merkt (CC ab 2 %, Peak ab 2 Punkten)
  function weiter(id, g, n) {
    const T = t(), f = ccOf(id, g), p = pkOf(id, g), R0 = stufe(n), c = f && f.need ? f.steps : null, k = p && p.need ? p.steps : null; if (!c && !k) return f && f.need === 0 ? T.satt : "";
    const plus = (R) => [c ? beiR(c, R) - beiR(c, R0) : 0, k ? beiR(k, R0) - beiR(k, R) : 0], gut = (R) => { const [a, b] = plus(R); return [a >= 2 ? `Club Contest ${pc(beiR(c, R0))} → ${pc(beiR(c, R))}` : "", b >= 2 ? `Peak ${T.pkt(Math.round(b))}` : ""].filter(Boolean).join(", "); };
    const R = alleR.find((r) => r > R0 && gut(r)); if (!R) return T.satt;
    const gross = c && alleR.filter((r) => r > R).find((r) => beiR(c, r) - beiR(c, r - 1) >= Math.max(10, 2 * plus(R)[0]));
    return `${T.noch(kopien(R) - n, R)}: ${gut(R)}.` + (gross ? " " + T.sprung(gross, pc(beiR(c, gross))) : "");
  }
  function eigen(id, g, B, wo) {   // wo = Region, in der der Leser spielt: Wer noch nicht in Global ist, zeigt Werte aus Japan, aber nicht dessen Banner
    const T = t(), b = W.banner(id, wo), ban = b ? `<p>${W.esc(b.on ? T.ban.on(W.date(b.e)) : T.ban.next(W.date(b.s)))}</p>` : "";
    if (["N", "R"].includes(W.rar(id))) return "";   // zählen im Hub überall als vorhanden
    const da = B.da ? `<${B.fest ? "span" : `button type="button" data-st="hab" title="${W.esc(T.weg)}"`} class="h-btn s st-hab on">✓ ${W.esc(T.hast)}</${B.fest ? "span" : "button"}>` : `<button type="button" class="h-btn s st-hab" data-st="hab">＋ ${W.esc(T.hab)}</button>`;
    const x = B.n ? T.hastR(stufe(B.n), B.n) + " " + weiter(id, g, B.n) : "";
    return `<div class="st-own">${B.n ? `<p><b>✓</b> ${W.esc(x)}</p>` : da}${ban}</div>`;
  }
  function team(id, g) {
    const f = ccOf(id, g), T = t(); if (!f) return "";
    const kopf = (i) => `<a href="#player-${i}" title="${W.esc(W.name(i))}"${i === id ? ' class="er"' : ""}><img class="head r-${W.rar(i)}" src="${W.head(i)}" alt="${W.esc(W.name(i))}" loading="lazy"></a>`, reihe = (x, l) => l.length ? `<div><small>${W.esc(x)}</small><div class="wk-mini">${l.map(kopf).join("")}</div></div>` : "";
    return `<details class="st-team"${offen ? " open" : ""}><summary>${W.esc(T.team)} (Club Contest)</summary><div class="st-tr">${reihe(T.start, f.s)}${reihe(T.libero, f.li ? [f.li] : [])}${reihe(T.later, f.later)}</div></details>`;
  }

  // ---------------------------------------------------------------- Für das Wiki
  function box(id, wo) {
    if (!W || !X() || !W.rar(id)) return "";
    const T = t(), l = lage(id, wo), g = l.g, B = besitz(id), R = B.n ? stufe(B.n) : 0, neu = X().neu[g];
    const um = l.beide ? `<span class="h-seg">${["gl", "jp"].map((r) => `<button type="button" data-st="${r}" aria-pressed="${g === r}">${T[r]}</button>`).join("")}</span>` : g === "jp" ? `<span class="st-jp">🇯🇵 ${T.jp}</span>` : "";
    const cc = ccTeil(id, g, R), pk = peakTeil(id, g, R);
    return `<section class="wk-st" aria-label="${W.esc(T.h)}"><div class="st-h"><h2>${W.esc(T.h)}</h2>${um}</div>${l.warum ? `<p class="st-w">${W.esc(l.warum)}</p>` : ""}
      <div class="st-2"><div><h3><span aria-hidden="true">🏐</span> Club Contest</h3>${cc}<p class="st-l">${link("pot/perfect/" + id, T.pot)}${ccOf(id, g) && ccOf(id, g).need != null ? link("cc/resonance/" + id, T.reso) : ""}</p></div>
      <div><h3><span aria-hidden="true">⛰️</span> Peak</h3>${pk}<p class="st-l">${link("pot/perfect-peak/" + id, T.pot)}${pkOf(id, g) && pkOf(id, g).need != null ? link("peak/resonance/" + id, T.reso) : ""}</p></div></div>
      ${eigen(id, g, B, l.soll)}${team(id, g)}${ccOf(id, g) ? `<p class="hint2">${W.esc(T.note(tag(X().cc)))}${neu ? " " + W.esc(T.neuer([tag(neu[0]), neu[1], neu[2]])) : ""}</p>` : ""}</section>`;
  }
  // Zwei Zeilen ganz oben in der Tabelle unter dem Bild: am Handy steht so gleich auf dem ersten Bildschirm, wie gut er ist
  function zeilen(id, wo) {
    if (!W || !X() || !W.rar(id)) return [];
    const T = t(), { g } = lage(id, wo), f = ccOf(id, g), p = pkOf(id, g), jp = g === "jp" ? "🇯🇵 " : "";
    return [f ? [jp + T.row[0], `<span class="st-z">${stufeTag(f.tier)} ${pc(f.v)}</span>`] : null, p ? [jp + T.row[1], `<span class="st-z">${[p.atk == null ? "" : `<span>${W.esc(T.rowA)} ${pc(p.atk)}</span>`, p.def == null ? "" : `<span>${W.esc(T.rowD)} ${pc(p.def)}</span>`].join("")}</span>`] : null].filter(Boolean);
  }

  function hab(id) {
    let a = lies("hfh:own"); if (!a || typeof a !== "object") a = {};
    const S = new Set((a.chars || []).map(Number)); if (S.has(id)) S.delete(id); else S.add(id);
    try { localStorage.setItem("hfh:own", JSON.stringify(Object.assign({}, a, { v: 1, t: Date.now(), chars: [...S].sort((x, y) => x - y) }))); } catch (e) {}
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".wk-st [data-st]"); if (!b || !W) return;
    const id = +(/^#player-(\d+)$/.exec(location.hash) || [])[1]; if (!id) return;
    if (b.dataset.st === "hab") hab(id); else reg = b.dataset.st;
    const s = b.dataset.st; W.again(); const n = document.querySelector(`.wk-st [data-st="${s}"]`); if (n) n.focus({ preventScroll: true });
  });
  document.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches(".wk-st .st-team")) offen = e.target.open; }, true);
  // Nur, wenn gerade eine Spielerseite offen ist: Der alte Artikel bleibt unsichtbar stehen, und neu gezeichnet wird immer die offene Seite. Sonst
  // bricht ein laufendes Video ab, weil in einem anderen Tab eine Karte dazukam
  addEventListener("storage", (e) => { if (W && ["hfh:own", "hfh-cc-sim-v1:profiles", "hfhme:prefs", "hfh:konto:res"].includes(e.key) && /^#player-\d+$/.test(location.hash) && document.querySelector(".wk-st")) W.again(); });

  return { mit: (w) => { W = w; }, box, zeilen, TXT, sprache: (l) => { fest = l; } };   // TXT und sprache nur für tools/me/staerke-test.cjs
})();
