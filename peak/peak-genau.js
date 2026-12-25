/* „Ehrliche Zahlen“ für Peak (24.12.2026): aus wie vielen Matches eine Zahl kommt und wie sicher sie ist, in den fünf Sprachen der Seite. Gerechnet und
 * formatiert wird mit hub/genau.js (HFHGenau), hier stehen nur die Sätze und die Grenzen, die es nur in Peak gibt:
 *
 *   Rangliste   Der Wert eines Teams ist sein Schnitt über alle Gegner. Alle Paarungen spielen dieselben Startwerte, deshalb helfen über tausend Matches weniger,
 *               als man denkt: gemessen ±1,6 bis ±4,1 Punkte je Team und ±1,2 bis ±4,9 zwischen zwei Teams (tools/peak/rang-genau.cjs). Hier gilt der größte Wert.
 *   Paarung     96 Matches, höchstens ±10 Punkte. Vorher stand dort „Zufall etwa ±5 Punkte“, und „Stark gegen“ nannte Paarungen, die auch Zufall sein können.
 *   Tierliste   200 Matches je Wert, gemessen ±2,7 bis ±7,5 Punkte (tools/peak/rang-genau.cjs tier). Vorher stand dort „etwa ±2“.
 *
 * Läuft auch in Node (tools/peak/genau-test.cjs). */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {}, G = root.HFHGenau || (typeof require === 'function' ? require('../hub/genau.js') : null);
const RANK_PM = 4, RANK_NEAR = 5, TIER_PM = 8, TIER_N = 200;
const LANGS = ['de', 'en', 'fr', 'es', 'pt'], LOC = {de: 'de-DE', en: 'en-US', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR'};
const TX = {
  each: ['Jeder Wert:', 'Each value:', 'Chaque valeur :', 'Cada valor:', 'Cada valor:'],
  order: ['Liegen zwei Teams weniger als {x} Punkte auseinander, kann ihre Reihenfolge Zufall sein.', 'If two teams are less than {x} points apart, their order may be luck.',
    'Si deux équipes sont séparées de moins de {x} points, leur ordre peut être dû au hasard.', 'Si dos equipos están a menos de {x} puntos, su orden puede ser azar.', 'Se dois times estão a menos de {x} pontos, a ordem deles pode ser sorte.'],
  near: ['≈ Platz 1', '≈ rank 1', '≈ 1re place', '≈ puesto 1', '≈ 1º lugar'],
  nearWhy: ['Der Abstand zu Platz 1 ist kleiner als {x} Punkte. So viel kann Zufall sein, dieses Team kann also genauso gut sein.', 'The gap to rank 1 is less than {x} points. That much may be luck, so this team can be just as good.',
    'L’écart avec la 1re place est de moins de {x} points. Cela peut être dû au hasard, cette équipe peut donc être tout aussi bonne.', 'La diferencia con el puesto 1 es de menos de {x} puntos. Eso puede ser azar, así que este equipo puede ser igual de bueno.', 'A diferença para o 1º lugar é de menos de {x} pontos. Isso pode ser sorte, então este time pode ser tão bom quanto.'],
  good: ['Stark gegen', 'Best against', 'Forte contre', 'Fuerte contra', 'Forte contra'],
  bad: ['Probleme gegen', 'Struggles against', 'En difficulté contre', 'Le cuesta contra', 'Dificuldade contra'],
  noGood: ['Gegen keines sicher vorne. Am besten:', 'Not surely ahead of anyone. Best:', 'Devant personne à coup sûr. Au mieux :', 'Seguro por delante de nadie. Lo mejor:', 'Com certeza à frente de ninguém. O melhor:'],
  noBad: ['Kein sicherer Konter unter den Top {n}. Am knappsten:', 'No sure counter in the top {n}. Closest:', 'Aucun contre certain dans le top {n}. Le plus serré :', 'Ningún contra seguro en el top {n}. Lo más justo:', 'Nenhum counter certo no top {n}. O mais apertado:'],
  meCounter: ['dein {a} kontert ihr {b}', 'your {a} counters their {b}', 'ton {a} contre leur {b}', 'tu {a} contrarresta su {b}', 'seu {a} anula o {b} deles'],
  theyCounter: ['ihr {a} kontert dein {b}', 'their {a} counters your {b}', 'leur {a} contre ton {b}', 'su {a} contrarresta tu {b}', 'o {a} deles anula seu {b}'],
  theyCounter0: ['ihr {a} kontert dich (du hast keine Specialty)', 'their {a} counters you (no specialty)', 'leur {a} te contre (pas de spécialité)', 'su {a} te contrarresta (sin especialidad)', 'o {a} deles anula você (sem especialidade)'],
  pairAtk: ['Siegquote gegen die {n} stärksten Verteidigungen in {pool}: je {m} Matches pro Paarung, auf höchstens ±{x} Punkte genau.', 'Win rate against the {n} strongest defenses in {pool}: {m} matches per pairing, accurate to ±{x} points or better.',
    'Taux de victoire contre les {n} défenses les plus fortes ({pool}) : {m} matchs par affiche, précis à ±{x} points ou mieux.', 'Tasa de victorias contra las {n} defensas más fuertes ({pool}): {m} partidos por cruce, con ±{x} puntos de margen como mucho.', 'Taxa de vitória contra as {n} defesas mais fortes ({pool}): {m} partidas por confronto, com margem de no máximo ±{x} pontos.'],
  pairDef: ['Gehalten gegen die {n} stärksten Angriffe in {pool}: je {m} Matches pro Paarung, auf höchstens ±{x} Punkte genau.', 'Held against the {n} strongest attacks in {pool}: {m} matches per pairing, accurate to ±{x} points or better.',
    'Attaques tenues contre les {n} attaques les plus fortes ({pool}) : {m} matchs par affiche, précis à ±{x} points ou mieux.', 'Ataques resistidos contra los {n} ataques más fuertes ({pool}): {m} partidos por cruce, con ±{x} puntos de margen como mucho.', 'Ataques segurados contra os {n} ataques mais fortes ({pool}): {m} partidas por confronto, com margem de no máximo ±{x} pontos.'],
  cell: ['Jede Zahl: {m} Matches, auf höchstens ±{x} Punkte genau.', 'Each number: {m} matches, accurate to ±{x} points or better.', 'Chaque nombre : {m} matchs, précis à ±{x} points ou mieux.', 'Cada número: {m} partidos, con ±{x} puntos de margen como mucho.', 'Cada número: {m} partidas, com margem de no máximo ±{x} pontos.'],
  spiker: ['Choose Spiker: immer {name}. Auf Auto sind es nur {x}.', 'Choose Spiker: always {name}. On Auto it is only {x}.', 'Choose Spiker : toujours {name}. En Auto, seulement {x}.', 'Choose Spiker: siempre {name}. En Auto, solo {x}.', 'Choose Spiker: sempre {name}. No Auto, só {x}.'],
  spikerSame: ['Choose Spiker: am besten immer {name}. Auf Auto sind es {x}, der Unterschied kann Zufall sein.', 'Choose Spiker: best always {name}. On Auto it is {x}, the difference may be luck.', 'Choose Spiker : au mieux toujours {name}. En Auto, {x}, l’écart peut être dû au hasard.', 'Choose Spiker: mejor siempre {name}. En Auto, {x}, la diferencia puede ser azar.', 'Choose Spiker: melhor sempre {name}. No Auto, {x}, a diferença pode ser sorte.'],
  spikerOnly: ['Choose Spiker: immer {name}.', 'Choose Spiker: always {name}.', 'Choose Spiker : toujours {name}.', 'Choose Spiker: siempre {name}.', 'Choose Spiker: sempre {name}.'],
  glNew: ['Neu in Global möglich. Der Wert stammt noch aus Matches mit den Japan-Werten.', 'Newly possible in Global. The value still comes from matches with the Japanese values.',
    'Désormais possible sur Global. La valeur vient encore de matchs avec les valeurs du Japon.', 'Ahora posible en Global. El valor aún sale de partidos con los valores de Japón.', 'Agora possível no Global. O valor ainda vem de partidas com os valores do Japão.'],
  glNewBank: ['Neu in Global möglich. Der Wert stammt noch aus Matches mit den Japan-Werten. Auf der Bank saß dort auch {x}, in Global noch nicht erschienen.',
    'Newly possible in Global. The value still comes from matches with the Japanese values. {x} was on the bench there too, not out in Global yet.',
    'Désormais possible sur Global. La valeur vient encore de matchs avec les valeurs du Japon. {x} y était aussi sur le banc, pas encore sorti sur Global.',
    'Ahora posible en Global. El valor aún sale de partidos con los valores de Japón. Allí también estaba en el banquillo {x}, que aún no ha salido en Global.',
    'Agora possível no Global. O valor ainda vem de partidas com os valores do Japão. Lá também estava no banco {x}, ainda não lançado no Global.'],
  tier: ['Jeder Wert kommt aus {n} Matches und ist auf etwa ±{x} Punkte genau: Liegen zwei Karten weniger als {x} Punkte auseinander, kann ihre Reihenfolge Zufall sein.',
    'Each value comes from {n} matches and is accurate to about ±{x} points: if two cards are less than {x} points apart, their order may be luck.',
    'Chaque valeur vient de {n} matchs et est précise à environ ±{x} points : si deux cartes sont séparées de moins de {x} points, leur ordre peut être dû au hasard.',
    'Cada valor sale de {n} partidos y tiene unos ±{x} puntos de margen: si dos cartas están a menos de {x} puntos, su orden puede ser azar.',
    'Cada valor vem de {n} partidas e tem margem de cerca de ±{x} pontos: se duas cartas estão a menos de {x} pontos, a ordem delas pode ser sorte.'],
  tierLow: ['Weniger als {x} Punkte können Zufall sein.', 'Less than {x} points may be luck.', 'Moins de {x} points peuvent être dus au hasard.', 'Menos de {x} puntos pueden ser azar.', 'Menos de {x} pontos podem ser sorte.'],
  tierWhy: ['Das liegt im Rahmen der Messgenauigkeit (etwa ±{x} Punkte): Ob er dort wirklich mehr bringt als eine freie N- oder R-Karte, ist nicht sicher.', 'That is within the measuring accuracy (about ±{x} points): it is not certain that he really adds more there than a free N or R card.',
    'C’est dans la marge de mesure (environ ±{x} points) : il n’est pas certain qu’il apporte vraiment plus qu’une carte N ou R gratuite.', 'Está dentro del margen de la medición (unos ±{x} puntos): no es seguro que aporte de verdad más que una carta N o R gratuita.', 'Isso está dentro da margem de medição (cerca de ±{x} pontos): não é certo que ele renda mesmo mais do que uma carta N ou R grátis.'],
  tierOld: ['Gemessen in den Meta-Teams vom {a}. Die Meta-Rangliste ist seitdem neu gerechnet ({b}), diese Liste noch nicht.', 'Measured in the meta teams of {a}. The meta ranking has been recomputed since ({b}), this list has not yet.',
    'Mesuré dans les équipes méta du {a}. Le classement méta a été recalculé depuis ({b}), cette liste pas encore.', 'Medido en los equipos meta del {a}. El ranking meta se ha recalculado desde entonces ({b}), esta lista aún no.', 'Medido nos times meta de {a}. O ranking meta foi recalculado depois disso ({b}), esta lista ainda não.']
};
const lang = () => { const l = String(HFH.LANG || (root.document && root.document.documentElement.lang) || 'en').slice(0, 2); return LANGS.includes(l) ? l : 'en'; };
const t = (k, v) => TX[k][LANGS.indexOf(lang())].replace(/\{(\w+)\}/g, (m, q) => v && v[q] != null ? v[q] : m);
const num = v => Number(v).toLocaleString(LOC[lang()], {maximumFractionDigits: 0});
const pct = w => num(Math.round(w * 100)) + (lang() === 'en' ? '%' : ' %');
const esc = s => String(s).replace(/[&<>"]/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[m]));

// eine Zeile über der Rangliste: aus wie vielen Matches jeder Wert kommt und ab wann die Reihenfolge zählt (opps Gegner, je seeds Matches)
const rank = (opps, seeds) => `<p class="hint basic pk-gen" data-noi18n>${esc(t('each'))} ${G.html.rate({n: opps * seeds, pm: RANK_PM})}. <span class="pk-gen2">${esc(t('order', {x: RANK_NEAR}))}</span></p>`;
// neben der Siegquote eines Teams, das vom ersten Platz nicht sicher zu unterscheiden ist (w1, w zwischen 0 und 1); Antippen erklärt es (hub/genau.js)
const near = (w1, w) => (w1 - w) * 100 < RANK_NEAR ? ` <button type="button" class="hz eq" data-noi18n data-hz="${esc(t('nearWhy', {x: RANK_NEAR}))}" aria-expanded="false">${esc(t('near'))}</button>` : '';
// Genauigkeit einer Paarung aus n Matches: höchstens so viele Punkte (bei 50 %)
const pair = n => num(Math.round(G.rate(n / 2, n).pm));
// 1 = sicher über der Hälfte, -1 = sicher darunter, 0 = kann Zufall sein (v = Siegquote zwischen 0 und 1 aus n Matches; Wilson wie in HFHGenau.rate)
const clear = (v, n) => { const r = G.rate(v * n, n), z2 = 1.96 * 1.96, mid = 100 * (v + z2 / (2 * n)) / (1 + z2 / n); return mid - r.pm > 50 ? 1 : mid + r.pm < 50 ? -1 : 0; };
// „Choose Spiker“: das Team spielt mit einer festen Wahl (Wert w), daneben sein Wert auf Auto
const spiker = (name, w, auto) => auto == null ? t('spikerOnly', {name}) : t((w - auto) * 100 < RANK_NEAR ? 'spikerSame' : 'spiker', {name, x: pct(auto)});
const tier = k => t(k, {n: TIER_N, x: TIER_PM});

HFH.peakGenau = {t, tier, rank, near, pair, clear, spiker, pct, RANK_PM, RANK_NEAR, TIER_PM, TIER_N, TX, LANGS};
if (typeof module !== 'undefined' && module.exports) module.exports = HFH.peakGenau;
})(typeof window !== 'undefined' ? window : globalThis);
