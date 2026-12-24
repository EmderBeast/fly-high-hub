/* Welche Karten hast du? Überall dieselbe Antwort (24.12.2026): Startseite, Spielerseiten, „Für dich“, „Welche SP soll ich nehmen?“, „Meine Karten“ und der CC-Simulator.
   Bis dahin zählte jede Seite für sich und jede etwas anders: Die Startseite kannte keine abgewählten Karten, der Simulator kannte „Meine Karten“ gar nicht, und solange in
   ihm das geteilte Konto von jemand anderem offen war, zählten auf allen Seiten dessen Karten als deine.
   Zwei Angaben werden immer zusammen gelesen, und keine wird in die andere kopiert:
   - „Meine Karten“ (hfh:own) = was jemand irgendwo im Hub oder im Inventar des Simulators angetippt hat:
     {v, t, chars: [habe ich], off: [habe ich nicht], acc: Account im Simulator, zu dem die Liste gehört}. Was hier steht, geht vor, darum zählt immer die letzte Wahl
   - das Profil im CC-Simulator: was dort markiert ist (own.chars, zum Beispiel aus dem Spiel), und wer eingestellt ist (roster), ohne abgewählt zu sein (own.off)
   Prüfung: tools/me/besitz-test.cjs, mit dem Simulator zusammen tools/cc/eine-liste-test.cjs */
window.HFHBesitz = (() => {
  "use strict";
  const OWN = "hfh:own", PROFILE = "hfh-cc-sim-v1:profiles", ACCOUNTS = "hfh-cc-sim-v1:accounts";
  let nurHier = "", selbst = "";   // nurHier: speichert der Browser nichts, gilt die Wahl wenigstens, bis die Seite zugeht. selbst: was diese Seite zuletzt geschrieben hat
  const roh = (k) => { if (nurHier && k === OWN) return nurHier; try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const lies = (k) => { try { const v = JSON.parse(roh(k) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const menge = (l) => new Set((Array.isArray(l) ? l : []).map(Number).filter(Boolean)), zahlen = (s) => [...s].sort((a, b) => a - b);

  // ---------- Die Regeln, für alle Seiten und den Simulator
  // Wer in einem Profil zählt: wer markiert ist, und wer eingestellt ist, ohne abgewählt zu sein. Kommt das Konto ganz aus dem Spiel (gameRar = alle sechs Seltenheiten), nur wer darin steht
  const imProfil = (pr) => { const o = (pr && pr.own) || {}, weg = menge(o.off), s = menge(o.chars); if (!(o.game && Array.isArray(o.gameRar) && o.gameRar.length >= 6)) for (const id in (pr && pr.roster) || {}) if (+id && !weg.has(+id)) s.add(+id); return s; };
  // … und mit der Liste zusammen. o = null: Sie gehört nicht zu diesem Profil
  const zaehlt = (pr, o) => { const s = imProfil(pr); if (o) { menge(o.off).forEach((id) => s.delete(id)); menge(o.chars).forEach((id) => s.add(id)); } return s; };
  // Die Accounts im CC-Simulator: deine, und welcher davon gerade gilt. com = geteiltes Konto von jemand anderem, prev = der Account, von dem aus jemand es geöffnet hat
  const konten = (a) => { const l = (a && Array.isArray(a.list) ? a.list : []).filter(Boolean), c = l.find((x) => x.id === a.cur), eigene = l.filter((x) => !x.com);
    return { eigene, fremd: !!(c && c.com), offen: c && !c.com ? c : eigene.find((x) => c && x.id === c.com.prev) || eigene[0] }; };
  // Zu welchem Account gehört die Liste? Steht es nicht darin (von vor dem 24.12.2026) oder gibt es ihn nicht mehr: zu dem, der ihre Karten schon hat, zuerst gefragt ist der offene.
  // null = unklar. Dann fragt „Meine Karten“, und der Simulator lässt sie so lange liegen, denn zwei Spielkonten dürfen sich nicht mischen. undefined = es gibt noch keinen Account
  function heimat(a, pr, o) {
    const { eigene, offen } = konten(a); if (!o || !Array.isArray(o.chars) || !eigene.length) return offen;
    const da = eigene.find((x) => x.id === o.acc); if (da || (!o.acc && eigene.length < 2)) return da || offen;
    const l = zahlen(menge(o.chars)), passt = (x) => { const k = imProfil(pr(x)); return l.filter((id) => k.has(id)).length >= l.length * 0.9; };
    if (passt(offen)) return offen; const andere = eigene.filter((x) => x !== offen && passt(x)); return andere.length === 1 ? andere[0] : null;
  }

  // ---------- Für die Seiten: alles, wie es gespeichert ist
  let alt = [], jetzt = null;
  function stand() {
    const r = [PROFILE, ACCOUNTS, OWN].map(roh); if (jetzt && r.every((x, i) => x === alt[i])) return jetzt;
    alt = r; const o = lies(OWN), a = lies(ACCOUNTS), p = lies(PROFILE), k = konten(a), pr = (x) => (x ? (x.id === a.cur ? p.mine : (a.data || {})[x.id]) : k.fremd ? null : p.mine) || {}, h = heimat(a, pr, o);
    return (jetzt = { o, k, h, pr: h === null ? {} : pr(h || k.offen) });   // unklar: nur die Liste, sonst ständen hier zwei Spielkonten gemischt
  }
  // „Mein Account“ im Simulator, zu dem die Liste gehört: Level, Memorys, Aufstellungen
  const konto = () => stand().pr;
  // Skill-Summe einer Karte dort: 4 = eine Kopie, 14 = voll, 0 = unbekannt. Unbekannt ist sie auch, wenn an der Karte niemand etwas eingestellt hat (Level 80, alle Skills voll, keine Memory,
  // keine Potentials, so auch cardBare in ui.js). Kommt das Konto aus dem Spiel (own.game), stimmt sie immer
  function stufen(id) {
    const { pr } = stand(), R = pr.roster || {}, k = Object.keys(R).find((x) => +((R[x] || {}).id || x) === id), q = k && R[k]; if (!q) return 0;
    const s = q.skill || q.skills || {}, p = q.pot || {}, n = [1, 2, 3, 4].reduce((a, i) => a + (+s["S" + i] || 0), 0);
    return n === 14 && !(pr.own || {}).game && !(q.memory && q.memory.id) && (+q.lv || 80) === 80 && !(p.set4 || p.set2 || Object.values(p.buff || {}).some((v) => +v) || (p.slots || []).some(Boolean)) ? 0 : n;
  }
  // alle = was zählt, off = ausdrücklich abgewählt (zählt auch dann nicht, wenn N und R sonst als vorhanden gelten)
  function liste() { const { o, pr } = stand(), alle = zaehlt(pr, o), off = new Set([...menge(o.off), ...menge((pr.own || {}).off)]); alle.forEach((id) => off.delete(id)); return { alle, off }; }
  function gib(chars, off, acc) {
    const o = lies(OWN), n = JSON.stringify(Object.assign({}, Array.isArray(o) ? {} : o, { v: 1, t: Date.now(), chars: zahlen(chars), off: zahlen(off).filter((id) => !chars.has(id)), acc }));
    selbst = n; try { localStorage.setItem(OWN, n); nurHier = ""; } catch (e) { nurHier = n; }
  }
  // Eine neue Liste gehört zu dem Account, der im Simulator gilt. Der erste heißt dort auf jedem Gerät a1
  const schreib = (chars, off) => { const { o, h } = stand(); gib(chars, off, h ? h.id : h === null ? o.acc : o.acc || "a1"); };
  // An- oder abwählen. Abgewählt heißt „habe ich nicht“ und gilt auch im Simulator. Nur wer eine Karte abwählt, die er eben erst angetippt hat, meinte „doch nicht“: Dann ist wieder alles wie davor
  // (neu = war sie abgewählt?), außer der Simulator kennt sie von selbst. spur = was seit merke() angetippt wurde
  let neu = new Map(), spur = null;
  function setze(ids, an) {
    const { o, pr } = stand(), L = liste(), sim = imProfil(pr), chars = menge(o.chars), off = menge(o.off);
    for (const id of new Set(ids)) {
      if (!an && !L.alle.has(id)) continue; if (spur) spur.add(id);
      if (an) { if (!L.alle.has(id)) neu.set(id, L.off.has(id)); chars.add(id); off.delete(id); continue; }
      const v = neu.get(id); neu.delete(id); chars.delete(id); if (v !== false || sim.has(id)) off.add(id);
    }
    schreib(chars, off); return liste();
  }
  // Für „Rückgängig“: Was seit merke() hier angetippt wurde, steht wieder da wie davor. Wen jemand inzwischen im Simulator eingestellt hat, der bleibt
  const merke = () => { const o = lies(OWN); spur = new Set(); return { chars: menge(o.chars), off: menge(o.off), alle: liste().alle, neu: new Map(neu), spur }; };
  function zurueck(m) {
    if (m.roh) { const o = JSON.parse(m.roh); gib(menge(o.chars), menge(o.off), o.acc); return liste(); }
    const o = lies(OWN), chars = menge(o.chars), off = menge(o.off); for (const [s, vor] of [[chars, m.chars], [off, m.off]]) m.spur.forEach((id) => (vor.has(id) ? s.add(id) : s.delete(id)));
    neu = new Map(m.neu); spur = null; schreib(chars, off); return liste();
  }
  addEventListener("storage", (e) => { if (!e.key || e.key === OWN) neu.clear(); });   // eine andere Seite oder der Simulator hat etwas geändert
  // Gibt es im Simulator mehrere Accounts: { name } = dessen Karten zählen hier (leer = „Mein Account“). { frage: [{ id, name }, …] } = unklar, wem die Liste gehört. Sonst null
  function wessen() { const { k, h } = stand(); return h === null ? { frage: k.eigene.map((x) => ({ id: x.id, name: x.name || "" })) } : k.eigene.length < 2 ? null : { name: h.name || "" }; }
  // Die Antwort auf diese Frage. Ohne id: Die Liste gehört zu keinem davon, ab jetzt zählen die Karten des offenen. Rückgabe für zurueck()
  function gehoert(id) {
    const { o, k } = stand(), vor = { roh: roh(OWN) }; if (id) { gib(menge(o.chars), menge(o.off), id); return vor; }
    const a = lies(ACCOUNTS); von(k.offen, a.cur === k.offen.id ? lies(PROFILE).mine : (a.data || {})[k.offen.id]); return vor;
  }

  // ---------- Für den Simulator (ui.js), der die Accounts a und ihre Profile pr(Account) selbst im Speicher hat und erst später sichert
  let zuletzt = [];
  // Die Liste, wenn sie zum offenen Account gehört. Gemerkt, solange sie gleich bleibt: Sonst wechselte eine ohne Angabe den Besitzer, während jemand dort arbeitet
  function fuer(a, pr) {
    const r = roh(OWN), n = a.cur + "|" + a.list.length; if (zuletzt[0] === r && zuletzt[1] === n) return zuletzt[2];
    const o = lies(OWN), h = Array.isArray(o.chars) && heimat(a, pr, o); zuletzt = [r, n, h && h.id === a.cur ? { chars: zahlen(menge(o.chars)), off: zahlen(menge(o.off)) } : null]; return zuletzt[2];
  }
  // Wem gehört die Liste? undefined = es gibt noch keine
  const wem = (a, pr) => { const o = lies(OWN); return Array.isArray(o.chars) ? heimat(a, pr, o) : undefined; };
  // Was jemand im Inventar an- oder abwählt
  const sage = (an, aus) => { const o = lies(OWN), chars = menge(o.chars), off = menge(o.off); an.forEach((id) => { chars.add(id); off.delete(id); }); aus.forEach((id) => { chars.delete(id); off.add(id); }); gib(chars, off, o.acc); };
  // Die Liste in ein Profil schreiben: nur, wenn sie danach zu einem anderen gehört oder jemand sein Konto teilt
  const backe = (pr, o) => { const v = pr.own || {}, chars = menge(v.chars), off = menge(v.off); menge(o.off).forEach((id) => { chars.delete(id); off.add(id); }); menge(o.chars).forEach((id) => { chars.add(id); off.delete(id); }); pr.own = Object.assign({}, v, { chars: zahlen(chars), off: zahlen(off) }); };
  const von = (x, p) => { const o = (p && p.own) || {}; gib(menge(o.chars), menge(o.off), x.id); };
  // Ein anderer eigener Account ist offen, h = wem die Liste bis eben gehörte: Dorthin kommt sie zurück, und die Karten des offenen nehmen ihren Platz ein. true = in h steht etwas Neues
  function wechsel(a, pr, h) {
    const o = lies(OWN), c = a.list.find((x) => x && x.id === a.cur); if (!h || !c || c.com || h.id === c.id || !Array.isArray(o.chars)) return false;
    const p = pr(h); if (p) backe(p, o); von(c, pr(c)); return !!p;
  }
  // Den Account, dem sie gehörte, gibt es nicht mehr: Sie zeigt die Karten von dem, der jetzt gilt
  const nimm = (a, pr) => { const x = konten(a).offen; if (x) von(x, pr(x)); };
  const stempel = (id) => { const o = lies(OWN); if (Array.isArray(o.chars) && o.acc !== id) gib(menge(o.chars), menge(o.off), id); };

  // Global oder Japan: Der letzte Login weiß, wo jemand spielt, und gilt, bis danach jemand auf „Für dich“ den anderen Server wählt (regT = wann, dieselbe Regel wie server() in
  // me/sparen.js). Ohne beides gilt die Einstellung im CC-Simulator. Bis zum 24.12.2026 stand kein Tag dabei: „jp“ hat dann jemand gewählt, „gl“ war nur die Vorgabe
  function region() {
    const p = lies("hfhme:prefs"), k = lies("hfh:konto:res"), wo = /^(gl|na|jp):/.exec(k.acc), t = +p.regT || (p.reg === "jp" ? Infinity : 0);
    return (wo && +k.t > t ? wo[1] === "jp" : t ? p.reg === "jp" : roh("hfh-cc-sim-v1:gameVer") === '"jp"') ? "jp" : "gl";
  }
  return { liste, setze, merke, zurueck, konto, stufen, wessen, gehoert, region, zaehlt, fuer, wem, sage, backe, wechsel, nimm, stempel, gib, setz: (r) => zurueck({ roh: r }), roh: () => roh(OWN), selbst: () => selbst };
})();
