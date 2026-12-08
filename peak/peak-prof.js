/* Peak Challenge – texts of the profiles "Mein Team", "Testlabor" and "Top Teams" (12.11.2026) in EN, FR, ES and PT.
 * Like peak-inv-i18n.js: HFH.peakTr and HFH.peakI18n look here first, then do what they did before. */
(function (root) {
'use strict';
const HFH = root.HFH; if (!HFH || !HFH.peakTr || !HFH.peakI18n) return;
const LI = {en: 0, fr: 1, es: 2, pt: 3};
const T = {
  "Aufstellung": ["Lineup", "Composition", "Alineación", "Escalação"],
  "Mein Team": ["My team", "Mon équipe", "Mi equipo", "Meu time"],
  "deine Aufstellung": ["your lineup", "ta composition", "tu alineación", "sua escalação"],
  "Testlabor": ["Test lab", "Labo de test", "Laboratorio", "Laboratório"],
  "frei ausprobieren": ["try things freely", "essayer librement", "probar libremente", "testar livremente"],
  "Top Teams": ["Best teams", "Meilleures équipes", "Mejores equipos", "Melhores times"],
  "JP und Global": ["JP and Global", "JP et Global", "JP y Global", "JP e Global"],
  "Ins Testlabor kopieren": ["Copy to test lab", "Copier au labo", "Copiar al laboratorio", "Copiar para o laboratório"],
  "Ins Testlabor kopiert": ["Copied to test lab", "Copié au labo", "Copiado al laboratorio", "Copiado para o laboratório"],
  "Warum dieses Team?": ["Why this team?", "Pourquoi cette équipe ?", "¿Por qué este equipo?", "Por que este time?"],
  "Kein Meta-Team mit dieser Specialty": ["No meta team with this specialty", "Aucune équipe méta avec cette spécialité", "Ningún equipo meta con esta especialidad", "Nenhum time meta com essa especialidade"],
  "Teams hier betreffen dein Team nicht": ["Teams here do not affect your team", "Les équipes ici n’affectent pas ton équipe", "Los equipos aquí no afectan a tu equipo", "Os times aqui não afetam seu time"],
  "Die besten Meta-Teams je Server und Specialty": ["The best meta teams per server and specialty", "Les meilleures équipes méta par serveur et spécialité", "Los mejores equipos meta por servidor y especialidad", "Os melhores times meta por servidor e especialidade"],
  "Testlabor: Alle Charaktere stehen zur Auswahl, das Inventar zählt hier nicht. Was du hier änderst, betrifft „Mein Team“ nicht.": ["Test lab: every character can be picked, the inventory does not count here. What you change here does not affect “My team”.", "Labo de test : tous les personnages sont disponibles, l’inventaire ne compte pas ici. Ce que tu changes ici n’affecte pas « Mon équipe ».", "Laboratorio: puedes elegir todos los personajes, el inventario no cuenta aquí. Lo que cambies aquí no afecta a «Mi equipo».", "Laboratório: todos os personagens podem ser escolhidos, o inventário não conta aqui. O que você muda aqui não afeta “Meu time”."],
  "Jeder Reiter zeigt das Angriffsteam mit dieser Lineup Specialty, das gegen alle Meta-Verteidigungen am häufigsten gewinnt. Feste Teams: Änderungen werden nicht gespeichert, zum Weiterbauen ins Testlabor kopieren.": ["Each tab shows the attack team with this lineup specialty that wins most often against all meta defenses. Fixed teams: changes are not saved; copy to the test lab to keep building.", "Chaque onglet montre l’équipe d’attaque avec cette spécialité qui gagne le plus souvent contre toutes les défenses méta. Équipes fixes : les changements ne sont pas enregistrés ; copie au labo pour continuer.", "Cada pestaña muestra el equipo de ataque con esta especialidad que más gana contra todas las defensas meta. Equipos fijos: los cambios no se guardan; cópialo al laboratorio para seguir.", "Cada aba mostra o time de ataque com essa especialidade que mais vence contra todas as defesas meta. Times fixos: mudanças não são salvas; copie para o laboratório para continuar."],
  "Jeder Reiter zeigt die Verteidigung mit dieser Lineup Specialty, die die meisten Meta-Angriffe hält. Feste Teams: Änderungen werden nicht gespeichert, zum Weiterbauen ins Testlabor kopieren.": ["Each tab shows the defense with this lineup specialty that holds the most meta attacks. Fixed teams: changes are not saved; copy to the test lab to keep building.", "Chaque onglet montre la défense avec cette spécialité qui tient le plus d’attaques méta. Équipes fixes : les changements ne sont pas enregistrés ; copie au labo pour continuer.", "Cada pestaña muestra la defensa con esta especialidad que aguanta más ataques meta. Equipos fijos: los cambios no se guardan; cópialo al laboratorio para seguir.", "Cada aba mostra a defesa com essa especialidade que segura mais ataques meta. Times fixos: mudanças não são salvas; copie para o laboratório para continuar."],
  "Siegquote gegen alle Meta-Verteidigungen:": ["Win rate against all meta defenses:", "Taux de victoire contre toutes les défenses méta :", "Porcentaje de victorias contra todas las defensas meta:", "Taxa de vitória contra todas as defesas meta:"],
  "Gehaltene Meta-Angriffe:": ["Meta attacks held:", "Attaques méta tenues :", "Ataques meta aguantados:", "Ataques meta segurados:"],
  "Gegner": ["Opponents", "Adversaires", "Rivales", "Adversários"],
  "Teams mit dieser Specialty": ["Teams with this specialty", "Équipes avec cette spécialité", "Equipos con esta especialidad", "Times com essa especialidade"]
};
const TOP = /^Top (Angriff|Verteidigung) · (JP|Global) · (.+)$/, TOPW = [['attack', 'attaque', 'ataque', 'ataque'], ['defense', 'défense', 'defensa', 'defesa']];
function mine(t, lang) {
  const i = LI[lang]; if (i == null || !t) return null;
  const k = t.trim(); if (!k) return null;
  const lead = t.slice(0, t.indexOf(k)), tail = t.slice(t.indexOf(k) + k.length);
  if (T[k]) return lead + T[k][i] + tail;
  const m = k.match(TOP); if (m) return lead + 'Top ' + TOPW[m[1] === 'Angriff' ? 0 : 1][i] + ' · ' + m[2] + ' · ' + m[3] + tail;
  return null;
}
const oldTr = HFH.peakTr, oldI18n = HFH.peakI18n;
HFH.peakTr = (t, lang) => { const r = mine(t, lang); return r != null ? r : oldTr(t, lang); };
HFH.peakI18n = function (rootEl, lang) {
  if (rootEl && lang && lang !== 'de') {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement && n.parentElement.closest('[data-noi18n], script, style, pre, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) { const v = mine(n.nodeValue, lang); if (v != null && v !== n.nodeValue) n.nodeValue = v; }
    for (const el of rootEl.querySelectorAll('[aria-label], [title]')) {
      if (el.closest('[data-noi18n]')) continue;
      for (const a of ['aria-label', 'title']) { const v = el.getAttribute(a); if (v) { const w = mine(v, lang); if (w != null && w !== v) el.setAttribute(a, w); } }
    }
  }
  return oldI18n.call(this, rootEl, lang);
};
})(typeof window !== 'undefined' ? window : globalThis);
