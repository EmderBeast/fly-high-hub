/* Alle Events einer Fassung samt Prognosen, in TABELLENZEIT (Global UTC, Japan japanische Zeit), 23.12.2026 aus wiki/lib/wiki.js
   herausgezogen. Läuft im Browser und in Node: dieselbe Liste für die Seite Events, den Diamanten- und Pull-Rechner (wiki/lib/evpred.js
   mit tools/dia/evpred.cjs) und den HFH Client. wiki.js rechnet für die Anzeige danach in die Zeitzone des Besuchers um.
     HFHEvList.make({ ev: HFH_EVENTS, old: HFH_EVENTS_OLD oder null, rel: HFH_REL, chars: [{id, name}], txt })  ->  { list(reg, withPred), LAG }
   Ein Event wie in events.js, dazu Banner aus dem Release-Plan (k "banner", newC = neue Spieler) und App-Updates (k "update").
   Prognosen (nur Global): pred true, dazu jpS (Start in Japan, japanische Zeit), rhy (Abstand in Tagen), yearly oder anniv + jpAlso.
   Prüfung: tools/dia/evpred-test.cjs */
(function (root) {
  "use strict";
  const DAY = 864e5, dn = (s) => Math.round(Date.parse(String(s).slice(0, 10) + "T00:00:00Z") / DAY), iso = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  const addDays = (s, n) => iso(dn(s) + n), days = (a, b) => dn(b) - dn(a);
  const order = (x, y) => x.s < y.s ? -1 : x.s > y.s ? 1 : x.k < y.k ? -1 : x.k > y.k ? 1 : 0;
  // Abstand Japan -> Global in Tagen: Median der letzten sechs Karten, die es in beiden Fassungen gab
  function lagOf(rel) {
    const sh = ((rel && rel.chars) || []).filter((c) => c.gl && c.jp).sort((x, y) => x.jp < y.jp ? -1 : 1).slice(-6).map((c) => days(c.jp, c.gl)).sort((x, y) => x - y);
    return sh.length ? sh[Math.floor(sh.length / 2)] : 180;
  }
  const EVLAUNCH = { gl: "2025-07-31", jp: "2024-03-28" };
  /* App-Updates (Frage Emder 10.12.): Versionen aus der App-Store-Versionsgeschichte (Stand Dezember 2026), Datum = Store-Datum.
     Große Updates kommen zu den (halben) Jubiläen, dazwischen gelegentlich eins; der Rest kommt als Wartung ohne neue App-Version. */
  const EVUPD = {
    gl: [["2025-12-17", "1.1.4", { de: "Halbjahres-Jubiläum: Login-Bonus, Winter-Schatzsuche, UR Kageyama, SP Hinata (Sakura), Spezialitäten-Regeln, 3-fache Geschwindigkeit im 2D-Schnellmatch", en: "Half anniversary: login bonus, Winter Treasure Hunt, UR Kageyama, SP Hinata (Sakura), lineup specialty rules, 3x speed in 2D quick match" }],
      ["2026-02-11", "1.1.5", { de: "Banner für neue Spieler, neues App-Symbol, Fehlerbehebungen", en: "New-player banner, new app icon, bug fixes" }],
      ["2026-07-22", "1.1.9", { de: "1. Jubiläum: Check-in, Gym putzen (SP Ginjima gratis), UR-Wunsch, SP Hoshiumi und Hirugami, Minispiel Mitternachts-Schatzsuche, Auto-Zerlegen", en: "1st anniversary: check-in, Clean Up the Gym (free SP Ginjima), UR wish, SP Hoshiumi and Hirugami, Midnight Treasure Hunt mini game, auto dismantle" }]],
    jp: [["2024-07-29", "1.2.1", null], ["2024-10-30", "1.3.0", null], ["2025-03-27", "1.4.0", { de: "1. Jubiläum", en: "1st anniversary" }], ["2025-09-25", "1.5.0", { de: "1,5-jähriges Jubiläum", en: "1.5 anniversary" }],
      ["2025-11-27", "1.5.1", null], ["2026-03-19", "1.6.0", { de: "2. Jubiläum: Dankesfest, neues Event Fangen", en: "2nd anniversary: thanksgiving festival, new tag event" }], ["2026-05-21", "1.6.1", { de: "Neue Spieler, Verbesserungen", en: "New players, improvements" }]],
    // Prognose: nächstes großes Update zum nächsten (halben) Jubiläum
    pred: { gl: ["2027-01-20", { de: "Erwartet zum 1,5-jährigen Jubiläum (Global hatte große Updates zum Halbjahres- und 1. Jubiläum, Japan zu jedem halben Jubiläum)", en: "Expected for the 1.5 anniversary (Global had big updates at the half and 1st anniversary, Japan at every half anniversary)" }],
      jp: ["2027-03-18", { de: "Erwartet zum 3. Jubiläum (Japan: 1.4.0, 1.5.0 und 1.6.0 kamen jeweils zum Jubiläum)", en: "Expected for the 3rd anniversary (Japan: 1.4.0, 1.5.0 and 1.6.0 each came at an anniversary)" }] }
  };
  const evNorm = (x) => String(x || "").toUpperCase().replace(/（/g, "(").replace(/）/g, ")").replace(/^SP\s+/, "").replace(/\s+/g, " ").trim();
  function make(d) {
    const EVD = d.ev, EVOLD = d.old, REL = d.rel || null, CHARS = d.chars || [], LAG = lagOf(REL), txt = d.txt || ((n) => (n && (n.en || n.de || n.ja)) || "");
    let EVNAME = null;
    const evCharByName = (n) => { if (!n) return null; if (!EVNAME) { EVNAME = {}; CHARS.forEach((c) => { EVNAME[evNorm(c.name)] = c.id; }); if (REL) REL.chars.forEach((c) => { if (c.n) ["en", "ja"].forEach((k) => { if (c.n[k]) EVNAME[evNorm(c.n[k])] = EVNAME[evNorm(c.n[k])] || c.id; }); }); }
      for (const k of ["en", "ja"]) { const id = EVNAME[evNorm(n[k])]; if (id) return id; } return null; };
    function evList(reg, withPred) {
      if (!EVD || !EVD[reg]) return [];
      const sch = (EVD.sch || {})[reg] || {}, fix = (e) => e.k === "guess" && e.pairs && typeof e.pairs[0][0] === "number" ? Object.assign({}, e, { pairs: e.pairs.map(([x, y]) => [sch[x], sch[y]]) }) : Object.assign({}, e);
      // Nur was nach dem Start der jeweiligen Fassung lief: Global ab 31.07.2025, Japan ab 28.03.2024. Ältere Einträge sind Altlasten in den Tabellen.
      const L0 = EVLAUNCH[reg], inGame = (e) => !L0 || (e.e || e.s) >= L0, clamp = (e) => { if (L0 && e.s < L0) e.s = L0 + "T00:00"; return e; };
      const ls = EVD[reg].concat(EVOLD ? EVOLD[reg] : []).filter((e) => e.k !== "expire" && inGame(e)).filter(((seen) => (e) => { const j = JSON.stringify(e); if (seen.has(j)) return false; seen.add(j); return true; })(new Set())).map(fix).map(clamp);
      // Japan-only Texte: Banner-Namen aus Global (gleiche ID), Memory-Namen über den japanischen Spielernamen
      const glB = {}, glJ = {}; if (REL) REL.gl.forEach((b) => { glB[b.id] = b.name; if (b.name && b.name.ja) glJ[b.name.ja] = b.name; });
      const hasL = (n) => n && (n.de || n.en);
      ls.forEach((e) => { if ((e.k === "luck" || e.k === "sp") && !e.char) { const id = evCharByName(e.n); if (id) e.char = id; } });
      // Memory → Spieler über den japanischen Namen samt Variante (englische Memory-Namen sind teils anders geschrieben, z. B. YUUJI)
      const jn = (x) => String(x || "").replace(/\(/g, "（").replace(/\)/g, "）").replace(/\s+/g, "");
      if (REL) ls.forEach((e) => { if (e.k !== "mem" || e.char || !e.n || !e.n.ja) return; const t = jn(e.n.ja), c = REL.chars.filter((x) => x.n && x.n.ja && t.includes(jn(x.n.ja))).sort((x, y) => jn(y.n.ja).length - jn(x.n.ja).length)[0]; if (c) e.char = c.id; });
      ls.forEach((e) => { if (e.k === "mem" && !hasL(e.n) && e.n && e.n.ja) { const c = REL && REL.chars.find((x) => x.n && x.n.ja && e.n.ja.includes(x.n.ja)); if (c) e.n = Object.assign({}, c.n); } });
      EVUPD[reg].forEach(([d, v, note]) => ls.push({ k: "update", n: { de: "App-Update " + v, en: "App update " + v }, s: d, e: d, note }));
      { const [d, note] = EVUPD.pred[reg]; if (!ls.some((e) => e.k === "update" && e.s >= d.slice(0, 7))) ls.push({ k: "update", n: { de: "Nächstes App-Update", en: "Next app update" }, s: d, e: d, note, pred: true, upd: true }); }
      if (REL) REL[reg].forEach((b) => { const x = { k: "banner", n: hasL(b.name) ? b.name : Object.assign({}, b.name, glJ[b.name && b.name.ja] || glB[b.id] || {}), s: b.s, e: b.e || b.s, chars: b.c, kind: b.kind }; if (inGame(x)) ls.push(clamp(x)); });
      // Prognose (Wunsch Emder 10.12.): Global folgt Japan mit Abstand LAG Tage (Median der letzten Spieler, wie im Release-Plan).
      // Japan-Events, die verschoben nach dem letzten bekannten Global-Termin liegen, kommen als Prognose dazu (e.pred).
      if (withPred && reg === "gl") {
        /* Welche Methode je Event-Art (Rückblick Global 03/2026–01/2027, Abweichung in Tagen):
           Global-Rhythmus: Themensaison 0, Practice Time 7, Infinite 20 (JP 49), Tactics 16 (JP 28), Meisterschaft 44 (JP 49), Schatzsuche 75 (JP 95),
           dazu die festen Takte von Match Streak / Chain Pack / Vorbesteller-Paket. JP + Abstand: BBQ 14 (28), Match Guess 28 (30), Memory Game 23 (36),
           Geschenke tauschen 5 (22) und alles mit Spielern. Feste/Jubiläen: eigener Kalender der Fassung (siehe unten). */
        const RHY = new Set(["bp", "streak", "chain", "pre", "common", "infinite", "rogue", "freedom", "treasure"]);
        const REC = new Set(["streak", "chain", "pre", "common", "canteen", "periodic"]), sh = (x, t, d) => x && x < "2040" ? addDays(x.slice(0, 10), LAG + (d || 0)) + "T" + t : x;
        // letzter Termin laut Spieltabellen (ohne Banner-Plan und App-Updates)
        const last = ls.reduce((m, e) => !["banner", "update"].includes(e.k) && e.s < "2040" && e.s > m ? e.s : m, "");
        // Fix 22.12.: Grenze je Event-Art statt ein gemeinsames "last". Vorher hat ein weit voraus angekündigtes Banner (oder das erwartete
        // App-Update) alle Prognosen davor verschluckt (SP-Events Februar bis Mai fehlten).
        const lastK = {}; ls.forEach((e) => { if (!e.pred && e.s < "2040" && !(e.s <= (lastK[e.k] || ""))) lastK[e.k] = e.s; });
        // Spieler-Events, Banner, Match Streak und Chain Pack zählen ab dem letzten Termin ihrer eigenen Art, der Rest ab dem Tabellen-Ende.
        const made = String(EVD.made || "").slice(0, 10), OWN = new Set(["sp", "mem", "luck", "banner", "streak", "chain"]);
        const after = (k) => { if (!OWN.has(k)) return last; const a = lastK[k] || "", b = made ? made + "T99" : ""; return a > b ? a : b; };
        const glSp = new Set(ls.filter((e) => e.k === "sp" && e.char).map((e) => e.char));
        // Spieler, die Global schon hatte: deren Reruns/Lucky Gacha/Memorys in Japan nicht als Global-Prognose zeigen (Frage Emder 10.12.)
        const glHas = new Set(); ls.forEach((e) => { (e.chars || []).forEach((id) => glHas.add(id)); });
        const isNew = (id) => id && !glHas.has(id), named = (n) => n && (n.en || n.de);
        const jpAll = evList("jp");
        // Belohnungen einer Prognose kommen nie aus Japan: Dort gibt es mehr (SP-Event 150 statt 75 Stern-Diamanten, Fest-Check-in mit 400, den es in Global
        // noch nie gab), der Diamanten-Rechner zeigte darum zu viel (Fix 31.12.). SP-Events bekommen die Gratis-Teile des letzten echten Global-SP-Events.
        const GRATIS = new Set(["signFree", "signFest", "stars", "stages", "rank", "chain"]), lastSp = ls.filter((e) => e.k === "sp" && !e.pred && e.s < "2040" && (e.sec || []).some((x) => GRATIS.has(x.t))).sort((a, b) => a.s < b.s ? -1 : 1).pop();
        const glSpSec = (sec) => !lastSp ? sec : (sec || []).filter((x) => !GRATIS.has(x.t)).concat(lastSp.sec.filter((x) => GRATIS.has(x.t)));
        const ohneDia = (sec) => sec && sec.map((x) => GRATIS.has(x.t) ? Object.assign({}, x, { rows: (x.rows || []).map(([l, it]) => [l, (it || []).filter(([id]) => id !== 108)]) }) : x);
        jpAll.forEach((j) => { if (REC.has(j.k)) return;
          if (j.k === "banner" && !(j.chars || []).some(isNew)) return;
          if ((j.k === "luck" || j.k === "mem") && !isNew(j.char)) return;
          if (j.k === "sp" && (!j.char || glSp.has(j.char))) return; // Character Event fehlt noch, auch wenn das Banner schon angekündigt ist
          if (RHY.has(j.k)) return; // kommen aus dem Global-Rhythmus (unten)
          if (j.k === "fest") return; // Feste hängen an Jahreszeit/Jubiläum der Fassung (Halloween, Neujahr …), nicht an den Abstand
          if (!j.char && !(j.chars || []).length && !named(j.n)) return; // Global-Takt: Start 06:00 UTC, Ende 05:59 UTC am Folgetag des japanischen Endtags
        const s2 = sh(j.s, "06:00"); if (s2 <= after(j.k)) return; const x = Object.assign({}, j, { n: named(j.n) || j.k === "banner" ? j.n : null, s: s2, e: j.e === j.s ? s2 : sh(j.e, "05:59", 1), pred: true, jpS: j.s }); delete x.newC; if (x.k === "sp") x.sec = glSpSec(x.sec); if (x.draw) x.draw = addDays(x.draw, LAG) + x.draw.slice(10); /* 20:00 in beiden Tabellen (28 von 28 Global-Terminen) */ ls.push(x); });
        const horizon = jpAll.reduce((m, e) => e.s < "2040" && e.s > m ? e.s : m, "").slice(0, 10), hz = horizon ? addDays(horizon, LAG) : addDays(last.slice(0, 10), 180);
        // Global-Rhythmus: je Event (Art + Name) typischer Abstand (Median der letzten 5) ab dem letzten Termin weiterführen
        const byK = {}; ls.forEach((e) => { if (!RHY.has(e.k) || e.pred || e.e >= "2040") return; const key = e.k + "|" + ((e.n && e.n.en) || "") + "|" + (e.sub || ""); (byK[key] = byK[key] || []).push(e); });
        Object.values(byK).forEach((g) => {
          g.sort((x, y) => x.s < y.s ? -1 : 1); const ds = [...new Set(g.map((e) => e.s.slice(0, 10)))]; if (ds.length < 3) return;
          const gaps = ds.slice(1).map((d, i) => days(ds[i], d)).slice(-5).sort((x, y) => x - y), gap = gaps[Math.floor(gaps.length / 2)]; if (gap < 7) return;
          const t0 = g[g.length - 1], dur = days(t0.s, t0.e); let d = ds[ds.length - 1];
          for (let i = 0; i < 60; i++) { d = addDays(d, gap); if (d > hz) break; const s2 = d + "T06:00"; if (s2 <= after(t0.k)) continue;
            const x = Object.assign({}, t0, { s: s2, e: addDays(d, dur) + "T05:59", pred: true, rhy: gap }); delete x.newC; ls.push(x); }
        });
        // Feste nach Kalender (Prüfung 12.12.: Global folgt Japan bei Events NICHT mit festem Abstand, nur bei Spielern; Halloween/Neujahr
        // liegen in beiden Fassungen am selben Kalendertag): jedes Global-Fest (außer Jubiläum) ein Jahr später wieder, gleicher Wochentag.
        const fests = {}; ls.forEach((e) => { if (e.k !== "fest" || e.pred || /anniv/i.test((e.n && e.n.en) || "")) return; const key = (e.n && e.n.en) || ""; if (!fests[key] || e.s > fests[key].s) fests[key] = e; });
        Object.values(fests).forEach((f) => { const f0 = f.s.slice(0, 10), dur = days(f0, f.e); for (let y = 1; y <= 2; y++) { const d = addDays(f0, 364 * y); if (d > hz) break;
          if (ls.some((e) => e.k === "fest" && ((e.n && e.n.en) || "") === ((f.n && f.n.en) || "") && Math.abs(days(e.s, d)) <= 30)) continue;
          const x = Object.assign({}, f, { s: d + "T06:00", e: addDays(d, dur) + "T05:59", pred: true, yearly: true }); ls.push(x); } });
        // Jubiläen (Wunsch Emder 10.12.): Global 1. Jubiläum = Anniversary-Fest um Start + 1 Jahr; danach alle 26 Wochen (halbes/ganzes Jubiläum).
        // Inhalt: was Japan zum gleichen Jubiläum hatte (Fest-Event um JP-Start + n Jahre).
        const fy = (reg2, base, n) => { const tg = addDays(base, Math.round(n * 365)); return (reg2 === "gl" ? ls : jpAll).filter((e) => e.k === "fest" && !e.pred && Math.abs(days(e.s, tg)) <= 21)[0]; };
        const a1 = fy("gl", EVLAUNCH.gl, 1);
        if (a1) for (let n = 1.5; n <= 3; n += 0.5) {
          const d = addDays(a1.s.slice(0, 10), Math.round((n - 1) * 2) * 182), s2 = d + "T06:00"; if (d > addDays(hz, 60) || ls.some((e) => !e.pred && e.k === "fest" && /anniv/i.test((e.n && e.n.en) || "") && Math.abs(days(e.s, d)) <= 35)) continue;
          const jf = fy("jp", EVLAUNCH.jp, n), jd = jf ? jf.s.slice(0, 10) : "";
          const also = jd ? [...new Set(jpAll.filter((e) => e !== jf && Math.abs(days(e.s, jd)) <= 3 && !REC.has(e.k)).map((e) => txt(e.n) || "").filter((x) => x && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(x)))] : [];
          ls.push(Object.assign({}, jf || {}, { k: "fest", n: { de: (String(n).replace(".", ",")) + "-jähriges Jubiläum", en: n + " Anniversary", ja: "" }, s: s2, e: addDays(d, 28) + "T05:59", pred: true, anniv: n, jpS: jf ? jf.s : "", jpAlso: also, newC: undefined }, jf && jf.sec ? { sec: ohneDia(jf.sec) } : {}));
        }
      }
      ls.sort(order);
      // erstes Banner eines Spielers in dieser Fassung = neuer Spieler (sonst Rerun)
      const seen = new Set(); ls.forEach((e) => { if (e.k !== "banner") return; e.newC = (e.chars || []).filter((id) => !seen.has(id)); e.chars.forEach((id) => seen.add(id)); });
      return ls;
    }
    return { list: evList, LAG };
  }
  const api = { make, lagOf, LAUNCH: EVLAUNCH, UPD: EVUPD, addDays, days };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.HFHEvList = api;
})(typeof window !== "undefined" ? window : globalThis);
