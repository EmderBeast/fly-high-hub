// Fly High Hub – Konten (13.12.2026): Login per Discord und Daten auf allen Geräten gleich.
// Server: functions/api/acct/[[path]].js. Ohne Login läuft alles wie bisher nur im Browser (localStorage).
// Diese Datei holt hub/login.js, sobald sie gebraucht wird: War das Gerät noch nie angemeldet, erst beim Tippen auf den Konto-Knopf (24.12.2026).
//
// So funktioniert der Abgleich (seit 23.12.2026, der Dienst dazu steht dort unter „Abgleich“):
// - Alle Hub-Daten im localStorage (Schlüssel hfh…, peak.…, pk-pts-…) laufen mit, außer Übergaben/Gerätezuständen (EXCL).
// - "hfh:acct:2" merkt sich je Browser das Konto, bis zu welchem Stand (rev) alles aus dem Konto hier ist, und je Schlüssel einen Prüfwert vom
//   letzten gemeinsamen Stand. Was nicht mehr dazu passt, ist hier geändert und wird hochgeladen. "hfh:acct" ist dasselbe für frühere Fassungen.
// - Jede Sendung nennt den Stand, den sie kennt. Hat ein anderes Gerät inzwischen etwas davon geändert, schreibt der Dienst nichts und schickt das
//   Neuere zurück; hier wird zusammengeführt und noch einmal geschickt. Kein Gerät überschreibt also etwas, das es nicht kennt.
// - Zusammengeführt wird Baustein für Baustein (Team, Karte, Häkchen …). Haben zwei Geräte denselben Baustein geändert, gilt die spätere Änderung.
//   Die andere Fassung liegt dann unter „Sicherungen“ (Name beginnt mit ⇄), und ein Hinweis sagt es. Einstellungen gehen still.
// - Bleibt die Antwort auf eine Sendung aus, gilt sie nicht als angekommen: Sie bleibt notiert, bis der Dienst sagt, ob er sie hat.
// - Eine offene App hält ihren Stand im Speicher und schreibt ihn bei der nächsten Änderung ganz zurück. Kam inzwischen etwas von einem anderen
//   Gerät oder Tab, wird das gleich danach wieder eingearbeitet (mend). Was jede App kennt, merkt sich hub/login.js.
// - Erster Login auf einem Gerät: Konto und Gerät werden zusammengeführt. Nur auf einer Seite → übernehmen, Listen werden vereinigt, Einstellungen
//   (Sprache, Anpassen …) nimmt das Konto. Echte Konflikte (z. B. dasselbe CC-Team): Nutzer wählt Konto oder Gerät; der Stand des Geräts wird vorher
//   immer als Sicherung im Konto abgelegt (bei Wahl "Gerät" zusätzlich der Konto-Stand), nichts geht verloren.
//   Gehören die Daten hier noch einem anderen Konto, wird immer gefragt, und nichts davon kommt ungefragt ins neue.
// - Die Hülle (hub/shell.js) wartet beim Start kurz auf den ersten Abgleich (nur wenn das Gerät angemeldet war),
//   damit die Apps gleich mit den Konto-Daten öffnen. Kommen später Daten von einem anderen Gerät, lädt die Hülle
//   die Apps neu (Event "hfh:acct-applied").
(function () {
  "use strict";
  if (window.HFHAccount && !window.createAndroidSync) return;   // hub/android-sync.js kam nicht an: hub/login.js holt gleich beide noch einmal
  const API = "/api/acct/", META = "hfh:acct", STATE = "hfh:acct:2", LOST = "hfh:acct:lost", PARK = "hfh:acct:park", IDS = "hfh:acct:ids", MAIN_SITE = "https://fly-high-hub.pages.dev/";
  const MAX_VALUE = 1000000, CHUNK_ITEMS = 200, KEEPALIVE = 60000;
  let chunk = 4000000;   // Zeichen je Sendung, wird kleiner, wenn der Dienst sie zu groß findet (er zählt Bytes)
  const EXCL = [/^hfh:acct/, /^hfh:scan:handoff$/, /^hfh:konto:cap/, /^hfh3in1:/, /^hfhchat:/];
  const tracked = k => /^(hfh|peak\.|pk-pts-)/.test(k) && !EXCL.some(r => r.test(k));
  // Einstellungen, Ansichten und Übergaben zwischen den Apps: Hier gilt still die spätere Änderung, beim ersten Login das Konto
  const QUIET = /^(hfh:((lang|ui|pro|mode|dia:view)$|vid|evPred|banPred|guide-off:|konto:|com:|share:|scan:|own:|tests:|peak:|potbot:)|hfhcc[:.]|hfh(hub|wiki|pot|reso):|hfhtools:(lang|navzu|adv|map|pref|q|res|f[A-Z]\w*)$|hfh-tools-gacha|hfh-cc-mm|hfh-cc-play|hfh-peak-play|hfh-teamshot-opts|pk-pts-|peak\.(lang|adv|tab|compact|runs|inv(Sort|Tab|Char)|example|pool|best|rules|ai\w+)$|hfh-cc-sim-v1:(adv|ai\w+|bestCoach|bestPot|btSel|cc|cheerMine|clean\w+|cur|gameVer\w*|impCats|inv(Tab|Char|Sort)|newsSeen|owner|planTab|potShared|potView|prof|rcalc|runs\w*|settings|soon\w*|spFull|tut\w+)$)/;
  // Aussehen dieses Geräts, gehört zu niemandem persönlich
  const LOOK = /^(hfh:(lang|ui|pro)|hfhtools:lang|hfhcc:lang|peak\.lang)$/;
  // Der CC-Simulator legt seine Teams mehrfach ab. Gültig sind die Profile, der Rest ist eine Kopie davon.
  const PROFILES = "hfh-cc-sim-v1:profiles", ACCOUNTS = "hfh-cc-sim-v1:accounts", PAIR = [PROFILES, ACCOUNTS], COPY = /^hfh-cc-sim-v1:(team|teamName|teams|cheer|coll|coachCfg)$/;

  // ---------- Zwei Stände zusammenführen ----------
  // Dafür steht im Zustand je Baustein ein Prüfwert vom letzten gemeinsamen Stand (der alte Text selbst wäre zu groß zum Aufheben). So ist klar, wer
  // etwas geändert, ergänzt oder gelöscht hat. Eine Art hat d(Wert) → Prüfwerte und m(b, x, y, c) → Ergebnis: b = Prüfwerte des gemeinsamen Stands
  // (null = gab es nicht, undefined = unbekannt), x = der spätere Stand, y = der andere. Haben beide dasselbe geändert, gilt x und c.hit() zählt es.
  const P = s => { try { return JSON.parse(s); } catch (e) { return undefined; } }, J = JSON.stringify;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  // Gleicher Inhalt ergibt gleichen Text, egal in welcher Reihenfolge. uid zählt nicht: die vergibt jedes Gerät beim Einlesen zufällig neu.
  const canon = v => Array.isArray(v) ? "[" + v.map(canon).join() + "]" : isObj(v) ? "{" + Object.keys(v).filter(k => k !== "uid").sort().map(k => J(k) + ":" + canon(v[k])).join() + "}" : J(v);
  const tiny = v => { const s = canon(v) || ""; let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  const digests = new WeakMap();   // jedes Objekt nur einmal rechnen, es wird auf jeder Ebene gebraucht
  const digest = (kind, v) => {
    const m = v && typeof v === "object" ? digests.get(v) : null; if (m && m[0] === kind) return m[1];
    const d = !kind.ok || kind.ok(v) ? kind.d(v) : tiny(v); if (v && typeof v === "object") digests.set(v, [kind, d]); return d;
  }, like = (a, b) => a === b || canon(a) === canon(b);
  function mix(kind, b, x, y, c) {
    if (b !== null && b !== undefined) { if (like(digest(kind, y), b)) return x; if (like(digest(kind, x), b)) return y; }   // nur eine Seite hat etwas geändert
    const fits = !kind.ok || kind.ok(x) && kind.ok(y);
    return (fits ? kind : one).m(fits && kind.ok && b && typeof b !== "object" ? undefined : b, x, y, c);
  }
  const one = { d: tiny, m: (b, x, y, c) => { if (!like(x, y)) c.hit(); return x; } };   // unteilbar
  const quiet = { d: tiny, m: (b, x) => x };
  const raw = { d: v => v, m: (b, x) => x }, loose = { d: () => "", m: (b, x) => x };   // loose: abgeleitet, zählt nie als Änderung
  const high = { d: tiny, m: (b, x, y) => typeof x === "number" && typeof y === "number" ? Math.max(x, y) : x };
  // Objekt, Feld für Feld
  const rec = (parts, rest = one) => {
    const of = k => has(parts, k) ? parts[k] : rest;
    return { ok: isObj, d: v => { const o = {}; for (const k of Object.keys(v)) o[k] = digest(of(k), v[k]); return o; },
      m(b, x, y, c) {
        const o = {};
        for (const k of new Set(Object.keys(x).concat(Object.keys(y)))) {
          const bk = b ? has(b, k) ? b[k] : null : b, v = has(x, k) ? x[k] : y[k];
          if (has(x, k) && has(y, k)) o[k] = mix(of(k), bk, x[k], y[k], c);
          else if (!b || bk === null || !like(digest(of(k), v), bk)) o[k] = v;   // nur auf einer Seite: Neues und Geändertes bleibt, sonst hat die andere es gelöscht
        }
        return o;
      } };
  };
  // Menge einfacher Werte (Meine Karten, Favoriten)
  const set = { ok: Array.isArray, d: v => v, m(b, x, y) {
    const inX = new Set(x), inY = new Set(y), was = new Set(b || []), rising = a => a.every((v, i) => !i || a[i - 1] <= v);
    const out = x.filter(v => inY.has(v) || !was.has(v)).concat(y.filter(v => !inX.has(v) && !was.has(v)));
    return rising(x) && rising(y) ? out.sort((p, q) => p < q ? -1 : p > q ? 1 : 0) : out;
  } };
  // Liste: kind.keys sagt, welche Elemente dieselben sind. Die Reihenfolge kommt von x, was nur y hat, folgt dahinter.
  function weave(kind, b, x, y, c, blind = b === undefined) {
    const kx = kind.keys(b, x), ky = kind.keys(b, y); kind.twins?.(kx, ky, x, y); const inY = new Map(ky.map((k, i) => [k, y[i]])), inX = new Set(kx), out = [], extra = [];
    const was = kind.was(b), gone = (k, e) => { const w = was(k); return w !== null && kind.same(e, w); };   // unverändert und drüben nicht mehr da
    x.forEach((e, i) => {
      if (!inY.has(kx[i])) { if (!gone(kx[i], e)) out.push(e); return; }
      const f = inY.get(kx[i]), r = kind.both(was(kx[i]), e, f, c, blind); out.push(r[0]); c.at.set(e, r[0]); c.at.set(f, r[r.length - 1]); if (r[1]) extra.push([f, r[1]]);
    });
    y.forEach((e, i) => { if (!inX.has(ky[i]) && !gone(ky[i], e)) extra.push([e, e]); });
    for (const [from, e] of extra) { const n = kind.free ? kind.free(e, out) : e; out.push(n); c.at.set(from, n); }
    return out;
  }
  // Elemente mit eigener Kennung (Angepinntes, Potentials)
  const byId = (id, kind = one) => {
    const keys = (b, L) => { const n = {}; return L.map(e => { const k = String(e && id(e)); n[k] = (n[k] || 0) + 1; return n[k] > 1 ? k + "\n" + n[k] : k; }); };
    const self = { ok: Array.isArray, same: (e, w) => like(digest(kind, e), w), keys, d: L => { const k = keys(null, L); return L.map((e, i) => [k[i], digest(kind, e)]); }, m: (b, x, y, c) => weave(self, b, x, y, c),
      was: b => { const w = new Map(Array.isArray(b) ? b : []); return k => w.has(k) ? w.get(k) : null; }, both: (was, x, y, c, blind) => [mix(kind, blind ? undefined : was, x, y, c)] };
    return self;
  };
  // Höchstens n: Was nicht mehr hineinpasst, kommt mit der anderen Fassung in die Sicherung
  const atMost = (n, kind) => Object.assign({}, kind, { m(b, x, y, c) { const o = kind.m(b, x, y, c); if (o.length > n) c.hit(); return o.slice(0, n); } });
  // Elemente mit Namen (Teams). Wieder erkannt wird ein Team am Inhalt, dann am Namen: umbenannt hier und geändert dort trifft dasselbe Team.
  // core(e) = der Inhalt, auf den es ankommt, null = leer. Neue Teams mit gleichem Namen, aber anderem Inhalt bleiben beide.
  const hollow = v => v === null || v === undefined || v === "" || v === false || typeof v === "object" && Object.values(v).every(hollow);
  const nameOf = e => isObj(e) ? String(e.name === undefined ? "" : e.name) : J(e), named = (e, name) => isObj(e) && nameOf(e) !== name ? Object.assign({}, e, { name }) : e;
  const plainCore = e => { if (!isObj(e)) return null; const o = Object.assign({}, e); delete o.name; return hollow(o) ? null : o; };
  const NUMBERED = /^(Team|Test|Equipo|Équipe|Equipe|Time) (\d+)$/, byName = (core = plainCore) => {
    const sum = e => { const v = core(e); return v === null ? "" : tiny(v); }, both = e => [nameOf(e), sum(e)], stem = n => n.replace(NUMBERED, "$1").replace(/ \(\d+\)$/, "");
    const filled = (L, M) => L.filter(e => sum(e) || !NUMBERED.test(nameOf(e)) || M.some(z => nameOf(z) === nameOf(e)));   // ohne die leeren Reiter vom ersten Öffnen, die M nicht hat
    return { ok: Array.isArray, same: (e, w) => sum(e) === w[1] && stem(nameOf(e)) === stem(w[0]),   // eine neue Nummer (free) ist keine Änderung
      d: L => L.map(both), m(b, x, y, c) { if (!Array.isArray(b)) { y = filled(y, x); if (y.length) x = filled(x, y); } return weave(this, b, x, y, c); }, was: b => k => k[0] === "=" ? b[+k.slice(1)] : null,
      keys(b, L) {
        const E = L.map(both), used = new Set(), keys = [], n = {};
        const find = same => E.forEach((e, i) => { if (keys[i] || !Array.isArray(b)) return; const j = b.findIndex((z, j) => !used.has(j) && same(z, e)); if (j >= 0) { used.add(j); keys[i] = "=" + j; } });
        find((z, e) => z[0] === e[0] && z[1] === e[1]); find((z, e) => z[1] && z[1] === e[1]); find((z, e) => z[0] === e[0]);
        return E.map((e, i) => keys[i] || "+" + e[0] + "\n" + (n[e[0]] = (n[e[0]] || 0) + 1));
      },
      twins(kx, ky, x, y) {   // auf beiden neu, gleicher Inhalt, nur die Nummer ist eine andere: Das ist dasselbe Team, einmal kam es schon hier an
        const X = x.map(both), Y = y.map(both), free = X.map((e, i) => kx[i][0] === "+" && !!e[1] && Y[ky.indexOf(kx[i])]?.[1] !== e[1]);
        Y.forEach((e, j) => {
          const i = X.findIndex((z, i) => free[i] && z[1] === e[1] && stem(z[0]) === stem(e[0])), k = kx.indexOf(ky[j]); if (ky[j][0] !== "+" || i < 0 || k >= 0 && X[k][1] === e[1]) return;
          const o = ky.indexOf(kx[i]); if (o >= 0) ky[o] += "\n"; ky[j] = kx[i]; free[i] = false;
        });
      },
      both(was, x, y, c, blind) {
        const hx = sum(x), hy = sum(y), name = was && nameOf(x) === was[0] ? nameOf(y) : nameOf(x);
        if (hx === hy || !hy && !(was && was[1] === hx) || was && was[1] === hy) return [named(x, name)];
        if (!hx || was && was[1] === hx) return [named(y, name)];
        if (!blind && !(was && was[1])) return [x, y];   // auf beiden Geräten neu gebaut
        c.hit(); return [named(x, name)];
      },
      free(e, out) {   // Name schon vergeben: „Team 5“ oder „Name (2)“
        const taken = new Set(out.map(nameOf)); if (!isObj(e) || !e.name || !taken.has(nameOf(e))) return e;
        const m = NUMBERED.exec(e.name); let i = m ? +m[2] + 1 : 2; const next = () => m ? m[1] + " " + i : `${e.name} (${i})`; while (taken.has(next())) i++;
        return named(e, next());
      } };
  };
  // Liste mit offenem Reiter (cur): offen bleibt das Team, das auf diesem Gerät offen ist
  const tabs = (key, list, parts, rest) => { const all = rec(Object.assign({ [key]: list, cur: quiet }, parts), rest); return { ok: isObj, d: all.d, m(b, x, y, c) {
    const o = all.m(b, x, y, c), mine = c.mine ? x : y, L = o[key], e = Array.isArray(mine[key]) ? mine[key][mine.cur] : undefined;
    if (has(o, "cur") && Array.isArray(L)) { let i = L.indexOf(c.at.has(e) ? c.at.get(e) : e); if (i < 0) i = L.findIndex(z => nameOf(z) === nameOf(e)); o.cur = i >= 0 ? i : Math.max(0, Math.min(+o.cur || 0, L.length - 1)); }
    return o;
  } }; };
  // Potentials: Kennungen zweier Geräte, die ihr Konto getrennt eingelesen haben, passen nicht zusammen. Dann nie mischen, sonst wäre alles doppelt da.
  const pieces = (k => Object.assign({}, k, { m: (b, x, y, c) => { const ids = new Set(x.map(e => e && e.uid)); return (!x.length || !y.length || y.some(e => e && ids.has(e.uid)) ? k : one).m(b, x, y, c); } }))(byId(e => e.uid));

  // Ein CC-Team ist seine Aufstellung: Spieler mit Memory und Potentials, Coach, Taktik. Stufe und Skills kommen beim Laden aus dem Kader (roster).
  // Was jedes Gerät selbst vergibt, zählt nicht: die Nummer des Reiters (tid), von welchem man kam (home), Zeit und Coach einer Übernahme aus dem Spiel.
  const ccCore = e => {
    const t = e && e.team; if (!isObj(t)) return null;
    const who = p => p && { id: p.id, pot: p.pot, memory: p.memory }, slots = Object.keys(t.slots || {}).map(k => [k, who(t.slots[k])]), bench = (t.bench || []).map(who), co = t.coach || {};
    if (!slots.some(s => s[1]) && !t.libero && !bench.some(Boolean) && !co.id) return null;
    return Object.assign({}, e, { name: 0, tid: 0, home: 0, game: isObj(e.game) ? [e.game.n, e.game.orig] : 0, team: Object.assign({}, t, { slots, bench, libero: who(t.libero), coach: { id: co.id, target: co.target } }) });
  };
  // Was ein eingelesener Mitschnitt ganz ersetzt. own.game = wann zuletzt eingelesen wurde.
  const IMPORT = ["roster", "pots", "own", "coaches", "cheer", "coll", "bstar", "gallery", "coachCfg"], game = v => isObj(v.own) && +v.own.game || 0;
  const parts = tabs("teams", byName(ccCore), { roster: rec({}), coaches: byId(e => e.uid), pots: rec({ list: pieces }), own: rec({ chars: set, mems: rec({}), seit: rec({}, high) }), cheer: rec({ list: byId(e => e.id) }), coll: rec({ lv: rec({}) }), bstar: rec({}), coachCfg: quiet, presets: rec({}, byName()) });
  const profile = { ok: isObj, d: parts.d, m(b, x, y, c) {
    const was = b && isObj(b.own) && has(b.own, "game") ? b.own.game : tiny(0), read = v => tiny(game(v)) !== was, sum = v => { const o = {}; for (const f of IMPORT) if (f !== "own" && has(v, f)) o[f] = v[f]; return o; };
    // Hat eine Seite das Spielkonto neu eingelesen, gilt dieser Teil ganz von ihr (von beiden: der spätere Mitschnitt), sonst Feld für Feld
    const whole = game(x) !== game(y) || b && read(x), w = b && read(x) !== read(y) ? read(x) ? x : y : game(x) >= game(y) ? x : y, l = w === x ? y : x;
    if (whole && (b ? !read(l) && !like(digest(parts, sum(l)), sum(b)) || game(x) === game(y) && !like(sum(x), sum(y)) : !game(l) && !hollow(l.roster))) c.hit();
    const cut = v => { if (!whole) return v; const o = Object.assign({}, v); for (const f of IMPORT) delete o[f]; return o; }, o = parts.m(b, cut(x), cut(y), c);
    if (whole) for (const f of IMPORT) if (has(w, f)) o[f] = w[f];
    // Ein Team verliert beim Laden seinen Coach, wenn der nicht in der Liste steht: denselben unter anderer Kennung nehmen, sonst wieder aufnehmen
    if (Array.isArray(o.teams) && Array.isArray(o.coaches)) o.teams = o.teams.map(t => {
      const co = t && t.team && t.team.coach; if (!co || !co.uid || o.coaches.some(z => z.uid === co.uid)) return t;
      const z = (x.coaches || []).concat(y.coaches || []).find(q => q.uid === co.uid), twin = z && (o.coaches.find(q => like(q, z)) || o.coaches.find(q => q.id === z.id));
      if (z && !twin) o.coaches = o.coaches.concat([z]);
      const n = twin ? Object.assign({}, t, { team: Object.assign({}, t.team, { coach: Object.assign({}, co, { uid: twin.uid }) }) }) : t; c.at.set(t, n); return n;
    });
    return o;
  } };
  // profiles.mine gehört zu dem Spielkonto, das gerade offen ist (accounts.cur), die anderen warten in accounts.data. Zusammengeführt wird je Spielkonto.
  const konten = byId(e => e.id, rec({}, quiet)), ccText = { [PROFILES]: rec({ mine: profile, lab: profile, best: loose }), [ACCOUNTS]: rec({ cur: raw, list: konten, data: rec({}, profile) }) };
  const ccBook = rec({ accs: rec({}, profile), list: konten, cur: raw, lab: profile, best: loose });
  const solo = { cur: "a1", list: [{ id: "a1", name: "" }], data: {} };
  const book = (p, a, ids) => { a = isObj(a) && Array.isArray(a.list) && a.list.length ? a : ids || solo; const o = Object.assign({}, p, { accs: Object.assign({}, a.data, { [a.cur]: p.mine }), list: a.list, cur: a.cur }); delete o.mine; return o; };
  // Die Nummern eines Spielkontos: die des Spielers (game.key) und die der Handys, auf denen er spielt (phones, cc/konten.js). Bis zur App 2.6.4 kannte sie nur die des
  // Handys, darum steht dasselbe Spielkonto auf einem Gerät vielleicht noch darunter. Kennen beide Seiten die des Spielers, entscheidet nur sie
  const PHONE = /^\w+:android-/, numbers = e => { const k = e && isObj(e.game) && e.game.key; return k ? [k].concat(Array.isArray(e.phones) ? e.phones : []) : []; };
  const sameGame = (e, f) => { const a = numbers(e), b = numbers(f), p = L => L.filter(k => !PHONE.test(k)); return p(a).length && p(b).length ? p(a).some(k => p(b).includes(k)) : a.some(k => b.includes(k)); };
  const united = (e, x, y) => {   // danach trägt es die des Spielers, und die der Handys sind alle dabei
    const all = numbers(e), L = [...new Set(all.concat(numbers(x), numbers(y)))]; if (!all.length || L.length === all.length && !PHONE.test(all[0])) return e;
    const key = PHONE.test(all[0]) && L.find(k => !PHONE.test(k)) || all[0], phones = L.filter(k => k !== key && PHONE.test(k)); return Object.assign({}, e, { game: Object.assign({}, e.game, { key }) }, phones.length ? { phones } : {});
  };
  const ccPair = { m(b, x, y, c) {
    let X = book(x[PROFILES], x[ACCOUNTS]), Y = book(y[PROFILES], y[ACCOUNTS]);
    const B = !b || b[PROFILES] === undefined || b[ACCOUNTS] === undefined ? undefined : isObj(b[PROFILES]) ? book(b[PROFILES], b[ACCOUNTS], { cur: "a1", list: [], data: {} }) : null;
    // Kennungen vergibt jedes Gerät selbst (cc/konten.js). Im Konto (A) behält jeder Account seine, dort kennen ihn auch die anderen Geräte. Hier (H) richtet
    // sich danach: Dasselbe Spielkonto (sameGame) heißt wie dort. Trägt dort ein anderer Account dieselbe Kennung, bekommt der von hier eine neue.
    const H = c.mine ? X : Y, A = c.mine ? Y : X, entry = (o, id) => o.list.find(e => e.id === id) || {}, known = (o, id) => numbers(entry(o, id)).length, sum = (o, id) => digest(profile, o.accs[id]);
    const to = c.ids = {}, used = id => Object.values(to).includes(id), old = id => !!B && has(B.accs, id), now = id => to[id] || id;
    // Wer sein Spielkonto nicht kennt: Neu auf beiden Seiten ist es nur derselbe Account, wenn Name und Inhalt gleich sind. Fehlt der gemeinsame Stand, kann
    // er inzwischen hier umbenannt und dort geändert sein: Dann genügt der Name, ein gemeinsames Team oder dass einer leer ist.
    const built = (o, id) => (sum(o, id).teams || []).map(z => z[1]).filter(Boolean), twins = id => {
      if (nameOf(entry(H, id)) === nameOf(entry(A, id))) return B === undefined || like(sum(H, id), sum(A, id));
      const h = built(H, id), a = built(A, id); return B === undefined && (!h.length || !a.length || h.some(t => a.includes(t)));
    };
    // Spielen auf einem Handy zwei, sagt seine Nummer allein nicht, wer gemeint ist. Dann ist es nur derselbe Account, wenn er es beim letzten Abgleich schon war
    const real = e => numbers(e).filter(k => !PHONE.test(k)), alone = k => new Set(H.list.concat(A.list).filter(e => numbers(e).includes(k)).flatMap(real)).size < 2;
    const same = (o, i, p, j) => { const e = entry(o, i), f = entry(p, j); return sameGame(e, f) && (i === j && old(i) || real(e).some(k => real(f).includes(k)) || numbers(e).some(k => numbers(f).includes(k) && alone(k))); };
    for (const { id } of H.list) { const twin = known(H, id) && !same(H, id, A, id) && A.list.find(e => same(H, id, A, e.id) && !same(H, e.id, A, e.id) && !used(e.id)); if (twin) to[id] = twin.id; }
    for (const { id } of H.list) {
      if (to[id]) continue;
      if (!used(id) && (!H.accs[id] || !A.accs[id] || (known(H, id) && known(A, id) ? same(H, id, A, id) : id === "a1" || old(id) || twins(id)))) continue;
      let n = id; while (H.accs[n] || A.accs[n] || used(n)) n += "x"; to[id] = n;
    }
    const keyed = (accs, f) => { const o = {}; for (const id in accs) o[f(id)] = accs[id]; return o; }, h = Object.assign({}, H, { accs: keyed(H.accs, now), cur: now(H.cur), list: H.list.map(e => to[e.id] ? Object.assign({}, e, { id: to[e.id] }) : e) });
    if (c.mine) X = h; else Y = h;
    const o = mix(ccBook, B, X, Y, c), ids = new Set(o.list.map(e => e.id)), accs = {}, list = o.list.map(e => united(e, X.list.find(z => z.id === e.id), Y.list.find(z => z.id === e.id)));
    for (const id of Object.keys(o.accs)) if (!ids.has(id)) list.push(X.list.concat(Y.list).find(e => e.id === id) || { id, name: "" });
    for (const e of list) { const v = o.accs[e.id] || X.accs[e.id] || Y.accs[e.id]; if (v) accs[e.id] = v; }
    const mine = c.mine ? X : Y, cur = accs[mine.cur] ? mine.cur : accs[o.cur] ? o.cur : list.map(e => e.id).find(id => accs[id]), data = Object.assign({}, accs); delete data[cur];
    const p = Object.assign({ mine: accs[cur] }, o); delete p.accs; delete p.list; delete p.cur; p.mine = accs[cur];
    return { [PROFILES]: p, [ACCOUNTS]: x[ACCOUNTS] || y[ACCOUNTS] || list.length > 1 ? Object.assign({}, x[ACCOUNTS] || y[ACCOUNTS], { cur, list: list.filter(e => accs[e.id]), data }) : null };
  } };

  // Felder, die nur zusammen stimmen, kommen alle von einer Seite. "=" ist ihr gemeinsamer Prüfwert. Haben beide etwas daran geändert, gilt der neuere
  // Login aus dem Spiel (kontoT), sonst entscheidet who. "ev.reg" = das Feld reg in ev. more(o, w): was von der Seite w, deren Felder gelten, sonst noch kommt.
  // Was fehlt oder ab Werk gilt (der Server "gl"), steht nicht im Prüfwert: Trägt eine neue Fassung ein Feld nach, hat niemand etwas geändert.
  const at = (v, f) => { const [k, n] = f.split("."), e = n ? isObj(v[k]) ? v[k][n] : null : v[k]; return e === undefined ? null : e; }, login = v => +v.kontoT || 0;
  const unit = (kind, fields, who, more = () => {}) => {
    const sum = v => tiny(fields.map(f => [f, at(v, f)]).filter(e => e[1] !== null && e[1] !== "gl"));
    return { ok: isObj, sum, d: v => Object.assign(kind.d(v), { "=": sum(v) }), m(b, x, y, c) {
      const o = kind.m(b, x, y, c), sx = sum(x), sy = sum(y); if (sx === sy) return o;
      const w = b && b["="] === sy ? x : b && b["="] === sx || login(x) < login(y) ? y : login(x) > login(y) ? x : who(b, x, y, c, o);
      for (const f of fields) { const [k, n] = f.split("."); if (n) { if (isObj(o[k])) o[k] = Object.assign({}, o[k], { [n]: at(w, f) || "gl" }); } else if (has(w, k)) o[k] = w[k]; else delete o[k]; }
      more(o, w); return o;
    } };
  };
  const quietly = fields => Object.fromEntries(fields.map(f => [f, quiet]));
  // Diamanten-Rechner (wiki/lib/rechner.js, sein Stand: wiki/lib/diastate.js). Er rechnet seinen Stand von selbst auf heute hoch: Dann gibt es rolled, und
  // cur ist eine Zahl, Eingetipptes ist ein Text. Das hat niemand geändert: Es weicht Eingetipptem, sonst gilt der spätere Tag.
  // Zum Stand gehört auch der Server (ev.reg, seit dem 24.12.2026 für alles) und ob jemand etwas eingetragen hat (own, seit v = 3).
  // Bis zum 23.12.2026 speicherte schon das Öffnen: 1000 Diamanten, Ziel 5000 und die Einnahmen aus GIVEN. Gibt es noch keinen gemeinsamen Stand, gilt
  // genau das als nicht angefasst und weicht dem, was die andere Seite hat.
  const STAND = ["cur", "startDate", "todayDone", "tix", "rolled", "kontoT", "ev.reg"];
  const GIVEN = { daily: { "Daily Mission": 60, "Training Program": 85, "Peak Daily Rankings": 30, "Peak Daily Challenge": 15, "Daily Comfort Pack": 10, "Quiz": 10 },
    weekly: { "Specialty Trial": 520, "Casual Games": 150, "Weekend Bonus": 120, "Weekly Mission": 100, "Instagram": 88, "Triple Clash": 60, "Club Bonus": 50, "Garden Order Goals": 50 },
    biweekly: { "Match Streak 2v2": 960, "Match Streak 3v3": 720, "Character Event": 775, "Check-in Bonus": 50 }, monthly: { "Peak Season Rank": 350, "Maintenance": 300, "Triple Clash Rank Up": 280, "Triple Clash Final Rank": 100 } };
  const given = e => e.on === true && +e.day === 1 && has(GIVEN, e.freq) && GIVEN[e.freq][e.name] === e.amount;
  const rate = e => [e.amount, e.freq, e.on, /once|biweekly/.test(e.freq) ? e.date : e.freq === "daily" ? 0 : e.day];   // das Datum steht auch da, wo es nicht zählt
  const income = byName(e => isObj(e) ? rate(e) : null), early = byName(e => isObj(e) ? given(e) ? e.name : rate(e) : null), untouched = Object.values(GIVEN).flatMap(o => Object.keys(o)).map(n => [n, tiny(n)]);
  const START = { mode: tiny("goal"), goal: tiny(5000), pull: tiny(""), ev: { on: tiny(true), reg: tiny("gl"), rank: tiny(""), off: {} } };
  const lines = Object.assign({}, income, { m: (b, x, y, c) => b ? weave(income, b, x, y, c) : weave(early, untouched, x, y, c, true) });   // sources = die Einnahmen auf Global, jp = die in Japan
  const calc = rec(Object.assign(quietly(STAND.concat("target", "tLabel", "mode", "careful")), { v: high, ev: rec({ off: rec({}, quiet) }, quiet),
    cp: { d: tiny, m: (b, x, y, c) => !y || !y.id ? x : !x || !x.id ? y : one.m(b, x, y, c) },   // Charakter-Planer ohne Charakter
    sources: lines, jp: lines }));
  // Ab v = 2 hat der Rechner Beträge und Zeilen von früher umgestellt und die Prognosen eingeschaltet (lift). Ist nur eine Seite so weit, gilt ihre Wahl dabei.
  const stock = unit({ d: calc.d, m(b, x, y, c) {
    const o = calc.m(b || START, x, y, c), neu = v => +v.v >= 2, w = neu(x) ? x : y; if (!b && neu(x) !== neu(y) && isObj(o.ev) && isObj(w.ev) && has(w.ev, "pred")) o.ev = Object.assign({}, o.ev, { pred: w.ev.pred }); return o;
  } }, STAND, (b, x, y, c, o) => {
    const idle = v => +v.v >= 3 ? !v.own && !v.kontoT : !b && v.cur === 1000 && !v.rolled && !v.kontoT && !Object.values(v.tix || {}).some(t => t && t[0] > 0);   // niemand hat etwas eingetragen
    const auto = v => b !== null && typeof v.cur === "number" && !!v.rolled, day = () => x.startDate >= y.startDate ? x : y;
    if (idle(x) || idle(y)) return !idle(x) ? x : !idle(y) ? y : Object.assign({}, day(), { ev: o.ev });   // ohne Diamanten zählt die Wahl des Servers für sich
    if (auto(x) !== auto(y)) return auto(x) ? y : x;
    if (auto(x)) return day(); c.hit(); return x;
  }, (o, w) => {   // von früher (vor v = 3): Ob jemand diesen Stand eingetragen hat, sieht der Rechner beim Öffnen selbst nach (heal). Dazu braucht er die Zeilen, mit denen er damals gerechnet hat (alt)
    if (w.own) o.own = w.own; else delete o.own; delete o.alt; if (!(+w.v >= 3)) { if (o.v > 2) o.v = 2; o.alt = w.alt || w.sources; }
  });
  // Ein Zug kostet nicht auf jedem Server gleich viel: Haben die Seiten verschiedene, kommt der eingetragene Preis von der, deren Server gilt.
  // Die Tickets stehen erst seit dem 24.12.2026 hier. Kennt eine Seite sie noch nicht, sind sie keine Änderung und bleiben, außer sie hat den neueren Login. Hat
  // sie niemand eingetragen und sind es 0 (blank), kommen sie beim Öffnen aus dem Pull-Planer: Vielleicht kennt nur die andere Seite welche
  const diamonds = Object.assign({}, stock, { m(b, x, y, c) {
    const L = !x.tix === !y.tix ? null : x.tix ? x : y, blank = L && !L.own && !login(L) && !Object.values(L.tix).some(t => t && t[0] > 0), tix = L && !blank && !(b && b["="] === stock.sum(L)), bare = v => { if (!tix || v !== L) return v; const o = Object.assign({}, v); delete o.tix; return o; };
    const o = stock.m(b, bare(x), bare(y), c), reg = v => at(v, "ev.reg") || "gl", w = reg(o) === reg(x) ? x : y; if (reg(x) !== reg(y) && has(w, "pull")) o.pull = w.pull;
    if (blank) delete o.tix; else if (tix && login(o) <= login(L)) o.tix = L.tix; return o;
  } });
  // Pull-Planer (wiki/lib/pullplan.js): je Banner die Züge und die gewählte Karte. Pity, Gutscheine und (bis zum 23.12.2026) Tickets sind ein Satz.
  const PLAN = ["kontoT", "pity", "pityU", "pityM", "vc", "vb", "tix", "tixU", "tixM", "tixT"];
  const plans = unit(rec(Object.assign(quietly(PLAN.concat("undo")), { want: rec({}), sel: rec({}), old: rec({}, quiet), v: high })), PLAN, (b, x, y, c) => {
    const none = v => !b && PLAN.every(f => !v[f]); if (none(x) || none(y)) return none(x) ? y : x; c.hit(); return x;
  });
  // tixT = bis zu diesem Login kennt die frühere Fassung die Tickets. Bringt eine Seite ihren alten Satz in einen neuen Plan, steht es sonst nirgends (migrate dort).
  const planner = Object.assign({}, plans, { m(b, x, y, c) { const o = plans.m(b, x, y, c); if (o.v === 2 && !has(o, "tixT") && (has(o, "tix") || has(o, "tixU"))) o.tixT = +o.kontoT || 0; return o; } });
  // Peak: Beim ersten Öffnen steht von selbst ein Meta-Team da (ändert man etwas daran, ändert sich der Name). Gab es noch keinen gemeinsamen Stand, weicht es dem eigenen.
  const lineup = { d: tiny, m: (b, x, y, c) => { const own = v => !isObj(v) || !/^Meta-(Angriff|Verteidigung) \(.* & Co\.\)$/.test(v.n); return b !== null || own(x) && own(y) ? one.m(b, x, y, c) : own(y) ? y : x; } };

  // „Meine Karten“ (wiki/lib/besitz.js): zu jeder Karte 1 = habe ich (chars) oder 0 = habe ich nicht (off). Sagen beide etwas anderes, gilt die spätere Wahl.
  // Die Liste gehört zu einem Account des CC-Simulators (acc). Haben die Seiten verschiedene, wird nichts gemischt: Hier bleibt die von diesem Gerät, und die
  // andere wartet in rest, bis der Simulator sie in ihren Account einträgt. b von vor dem 25.12.2026 = {chars: […]}, da stand noch nicht dabei, wessen Karten es sind
  const OWN = "hfh:own", owned = v => isObj(v) && Array.isArray(v.chars), says = v => { const o = {}; for (const [f, n] of [["off", 0], ["chars", 1]]) for (const id of isObj(v) && Array.isArray(v[f]) ? v[f] : []) o[id] = n; return o; };
  const lists = (v, acc) => { const o = {}; for (const id in v.rest || {}) o[id] = says(v.rest[id]); if (owned(v)) o[v.acc || acc] = says(v); return o; }, all = rec({}, rec({}, raw));
  // seit = wann jemand die Karte angetippt hat (zeiten() in wiki/lib/besitz.js): von der Seite, deren Wahl gilt. In rest steht es immer dabei, denn dort gibt es kein t
  const since = (v, q, acc, id, n) => { const s = (v.acc || acc) === q ? v : (v.rest || {})[q]; return s && says(s)[id] === n ? +(isObj(s.seit) ? s.seit[id] : s.t) || 0 : 0; };
  const mine = { ok: isObj, d: v => { const s = [v.seit].concat(Object.keys(v.rest || {}).sort().map(q => v.rest[q].seit)); return [v.acc || "", lists(v, "")].concat(s.some(isObj) ? tiny(s) : []); }, m(b, x, y, c) {
    if (!owned(x) || !owned(y)) return owned(x) ? x : y;
    const [me, you] = c.mine ? [x, y] : [y, x]; if (!b && +y.t > +x.t) [x, y] = [y, x];   // beim ersten Login weiß nur die Liste selbst, welche die spätere ist
    const acc = me.acc || you.acc || "", was = !b ? b : Array.isArray(b) ? Object.assign({}, b[1], has(b[1], "") ? { [acc]: b[1][""] } : {}) : acc === (you.acc || acc) ? { [acc]: says(b) } : {};
    const o = all.m(was, lists(x, acc), lists(y, acc), c), to = has(o, acc) ? acc : you.acc || acc, rest = {}, n = Object.assign({}, you, me, { t: Math.max(+x.t || 0, +y.t || 0), acc: to, accT: to === me.acc ? me.accT : you.accT });
    const put = (z, l, q) => { const seit = {}; for (const id in l) { const t = Math.max(since(x, q, acc, id, l[id]), since(y, q, acc, id, l[id])); if (t) seit[id] = t; } z.chars = []; const off = []; for (const id in l) (l[id] ? z.chars : off).push(+id); if (off.length || has(z, "off")) z.off = off; if (z === n ? isObj(x.seit) || isObj(y.seit) : Object.keys(seit).length) z.seit = seit; else delete z.seit; return z; };
    for (const id in o) if (id !== to) rest[id] = put({}, o[id], id); put(n, o[to], to); if (!to) delete n.acc; if (Object.keys(rest).length) n.rest = rest; else delete n.rest; return n;
  } };
  // Heißt ein Account hier ab jetzt anders (ids aus ccPair), heißt er auch in „Meine Karten“ so
  const cardsAs = (t, ids) => { const v = value(t), id = q => has(ids, q) ? ids[q] : q, rest = {}; if (!ids || !owned(v) || !v.acc) return t; for (const q in v.rest) rest[id(q)] = v.rest[q]; return J(Object.assign({}, v, { acc: id(v.acc) }, v.rest ? { rest } : {})); };

  // Welcher Schlüssel ist von welcher Art? Alles Unbekannte ist unteilbar, das ist immer sicher.
  const KIND = [
    [/^hfh:own$/, mine], [/^hfhtools:codes-done$/, rec({}, quiet)], [/^hfhtools:teams$/, tabs("list", byName())], [/^hfhtools:(own|acc)$/, rec({})],
    [/^hfh:pins$/, atMost(60, byId(e => e.id, quiet))],   // Angepinntes (15.12.2026), PIN_MAX in hub/shell.js
    [/^hfh-pullplan-v1$/, planner], [/^hfh-tools-diamanten-v1$/, diamonds], [/^hfh-packs-v1$/, rec({ sel: rec({}, quiet), own: rec({}, quiet) }, quiet)], [/^hfhme:prefs$/, rec({ cop: rec({}, quiet) }, quiet)], [/^peak\.(lab\.)?(mine|opp)$/, lineup],
    [/^hfh-cc-sim-v1:(saved|compare|invPresets)$/, byName()], [/^hfh-cc-sim-v1:favs$/, set],
    [/^peak\.inv$/, rec({ own: set, mems: rec({}), roster: rec({}), pots: pieces, scan: quiet })]
  ];
  const still = k => QUIET.test(k) || COPY.test(k) && ls.get(PROFILES) !== null;
  const kindOf = k => ccText[k] || (still(k) ? quiet : (KIND.find(z => z[0].test(k)) || [0, one])[1]);
  const parsed = new Map();   // die letzten großen Texte, sie kommen beim Zusammenführen mehrmals dran. Nichts davon wird verändert.
  const value = t => {
    if (t === null) return null; if (parsed.has(t)) return parsed.get(t);
    let v = P(t); if (v === undefined) v = t; if (t.length > 2000) { parsed.set(t, v); if (parsed.size > 8) parsed.delete(parsed.keys().next().value); } return v;
  };
  // Prüfwerte eines Schlüssels: [ganzer Text, Stand im Konto, Bausteine]. Unteilbares hat keine Bausteine.
  function mark(k, t) { const kind = kindOf(k); return kind.ok ? [hashOf(k, t), 0, digest(kind, value(t))] : [hashOf(k, t), 0]; }
  // here/acct: {Schlüssel: Text}, base: {Schlüssel: Prüfwerte|null|undefined}, newer: die Änderung hier ist die spätere.
  // → out {Schlüssel: Text}, other: dasselbe mit Vorrang für die andere Seite, wenn beide denselben Baustein geändert haben (für die Sicherung),
  // ids {alt: neu}: Spielkonten von hier, die eine neue Kennung bekommen haben
  function fuse(base, here, acct, newer) {
    const keys = Object.keys(here), pair = has(here, PROFILES), kind = pair ? null : kindOf(keys[0]), H = {}, A = {}; for (const k of keys) { H[k] = value(here[k]); A[k] = value(acct[k]); }
    const good = v => isObj(v[PROFILES]) && isObj(v[PROFILES].mine), run = first => {
      let hits = 0, out; const c = { mine: first, at: new Map(), hit: () => { hits++; } }, x = first ? H : A, y = first ? A : H;
      if (pair) out = good(x) && good(y) ? ccPair.m(base, x, y, c) : (c.hit(), good(x) ? x : y);
      else out = { [keys[0]]: mix(kind, base ? base[keys[0]] : undefined, x[keys[0]], y[keys[0]], c) };
      const text = {}; for (const k of keys) { const v = out[k], same = o => o !== null && (v === o || like(digest(kindOf(k), v), digest(kindOf(k), o))); text[k] = v === null || v === undefined ? null : same(A[k]) ? acct[k] : same(H[k]) ? here[k] : J(v); }
      return { text, hits, ids: c.ids };
    };
    const a = run(newer); return { out: a.text, other: a.hits ? run(!newer).text : null, ids: a.ids && Object.keys(a.ids).length ? a.ids : null };
  }

  // ---------- Hilfen ----------
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    keys: () => { try { return Object.keys(localStorage); } catch (e) { return []; } }
  };
  function hash(s) {
    if (s === null || s === undefined) return "";
    let h1 = 0x811c9dc5, h2 = 0x01000193 ^ s.length;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) + (h2 >>> 13); }
    return (h1 >>> 0).toString(36) + "." + (h2 >>> 0).toString(36) + "." + s.length.toString(36);
  }
  const memo = new Map();   // Prüfwerte großer Texte nur rechnen, wenn sie sich geändert haben (es wird alle paar Sekunden nachgesehen)
  function hashOf(k, s) { const m = memo.get(k); if (m && m[0] === s) return m[1]; const h = hash(s); memo.set(k, [s, h]); return h; }
  // Zustand des Abgleichs: uid Konto, made = wann es angelegt wurde, rev bis zu diesem Stand ist alles hier, h {Schlüssel: Prüfwerte vom letzten
  // gemeinsamen Stand, siehe mark}, c {Schlüssel: hier geändert am}, dev dieser Browser, n laufende Nummer der Sendungen, out Sendungen ohne Antwort,
  // miss {Schlüssel: Neueres liegt im Konto, passte hier aber nicht in den Speicher}, done {Schlüssel: dieser Stand ist wieder eingearbeitet, eine
  // frühere Fassung hatte ihn ungesehen überschrieben}, t letzter Abgleich, old = Zustand einer früheren Fassung, einmal alles nachsehen.
  // line = für welche Anmeldung er gilt (hub/login.js). Ein Tab, der von der neuesten noch nichts gehört hat, schreibt vielleicht seinen alten darüber
  const lite = window.HFHAccount || {}, line = lite.line || (() => 0), valid = m => m.line >= line();
  // Woraus ein Stand entstanden ist, steht unter WAY (hub/login.js). Den Eintrag schreibt jedes Fenster ganz: Speichern zwei im selben Augenblick, überschreibt
  // eins, was das andere dort eben eingetragen hat, und auf einem ausgelasteten Computer merkt das sekundenlang keins. Dann wusste ein Fenster nicht mehr, ob
  // das andere sein Team gelöscht oder nie gekannt hat, und schrieb es weg (31.12.2026). Darum führt jedes Fenster dazu ein eigenes Blatt (MINE), das kein
  // anderes überschreibt: [line, geschrieben am, [Prüfsumme, die davor …], …] für seine letzten 20 Stände. hub/login.js ruft leaf vor jedem Schreiben mit
  // seinem neuen Stand c: Das Blatt steht also vor dem Stand selbst im Speicher. peers liest die Blätter der anderen Fenster. Der Code steht hier und nicht
  // in hub/login.js, weil das jeder Besucher lädt (tools/hub/leicht-wiki-test.cjs)
  const WAY = "hfh:acct:way", MINE = WAY + ":" + Math.random().toString(36).slice(2, 10), trail = []; let got = {}, gots = 0, trailLine = 0, linked = null, reading = false;
  const peek = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, leafOf = k => { let L = null; try { L = JSON.parse(peek(k)); } catch (e) {} return Array.isArray(L) ? L : null; };
  const leaves = () => { try { return Object.keys(localStorage).filter(k => !k.indexOf(WAY + ":") && k !== MINE); } catch (e) { return []; } };
  function peers() {
    if (!linked || reading) return; reading = true;   // reading: line() schreibt manchmal selbst (note in hub/login.js), und das käme wieder hierher
    try {
      const at = line(); if (at !== trailLine) { trailLine = at; trail.length = 0; }   // jemand anders hat sich angemeldet: Was davor war, sagt nichts mehr
      for (const k of leaves()) {
        const t = peek(k); if (t === got[k]) continue; const L = leafOf(k); if (!L || L[0] > at) continue;   // > at: Dass sich jemand anders angemeldet hat, sagt erst WAY
        if (++gots > 99) { got = {}; gots = 0; } got[k] = t; if (L[0] === at) for (const e of L.slice(2)) if (Array.isArray(e)) linked(e[0], e.slice(1));
      }
    } finally { reading = false; }
  }
  lite.leaf = (from, link, c) => {
    linked = link; peers(); if (!c || reading) return;
    const i = trail.indexOf(c); if (i >= 0) trail.splice(i, 1); trail.push(c); if (trail.length > 20) trail.shift();
    try { localStorage.setItem(MINE, JSON.stringify([trailLine, Date.now()].concat(trail.map(c => [c].concat(from.get(c) || []))))); } catch (e) {}
  };
  // Blätter von Fenstern, die es längst nicht mehr gibt: über eine Stunde alt, oder mehr als die 16 jüngsten
  leaves().map(k => [(leafOf(k) || [])[1] || 0, k]).sort((a, b) => b[0] - a[0]).forEach((x, i) => { if (i > 15 || !(x[0] > Date.now() - 36e5)) try { localStorage.removeItem(x[1]); } catch (e) {} });
  const fill = m => { const d = { line: 0, uid: "", made: 0, rev: 0, h: {}, c: {}, dev: "", n: 0, out: [], miss: {}, done: {}, t: 0 }; for (const k in d) if (m[k] === undefined || m[k] === null) m[k] = d[k]; if (!m.dev) m.dev = Math.random().toString(36).slice(2, 12).padEnd(8, "0"); return m; };
  function readMeta() {
    const s = P(ls.get(STATE) || "null"), o = P(ls.get(META) || "null"), old = isObj(o) ? o : {};
    const ahead = has(old, "line") && isObj(s) ? old.line - (s.line || 0) : 0; if (isObj(s) && (!isObj(o) || ahead < 0 || !ahead && (s.uid || "") === (o.uid || ""))) return fill(s);
    const h = {}; for (const k in old.h || {}) h[k] = [old.h[k]];   // META ist von einer früheren Fassung (ohne line), oder STATE passte nicht mehr in den Speicher
    return fill({ line: has(old, "line") ? old.line : line(), uid: old.uid, rev: old.rev, h, t: old.t, old: !!old.uid, dev: s && s.dev, n: s && s.n });
  }
  // Mehrere Tabs teilen sich den Zustand: vor jedem Schritt neu lesen, danach sofort schreiben. Geht Schreiben nicht (Speicher voll), gilt der hier.
  let seen;
  function load() { const t = ls.get(STATE); if (t !== seen) { const m = readMeta(); if (!valid(m) && valid(meta)) return saveMeta(); seen = t; meta = m; } }
  const neu = () => dispatchEvent(new Event("hfh:acct"));   // an- oder abgemeldet, frisch abgeglichen: die Übersicht „Ich“ zeichnet sich neu (hub/shell.js)
  function saveMeta() {
    fill(meta); if (!valid(meta)) return;
    // Bis eben stand von ihm gar nichts da: Der Speicher war zu voll, oder jemand hat die Browserdaten gelöscht. Was hier fehlt, gilt dann nicht als gelöscht, es kommt wieder aus dem Konto
    if (ls.get(META) === null && ls.get(STATE) === null) for (const k in meta.h) if (num(meta.h[k]) && ls.get(k) === null) { delete meta.h[k]; meta.rev = 0; }
    const h = {}, t = J(meta); for (const k in meta.h) h[k] = meta.h[k][0]; const short = J({ line: meta.line, uid: meta.uid, rev: meta.rev, h, t: meta.t });
    if (!ls.set(META, short)) { ls.set(STATE, seen = null); ls.set(META, short); }   // kein Platz: Der alte lange weicht dem kurzen, sonst wüsste nach dem nächsten Öffnen niemand mehr, wem die Daten hier gehören
    const undo = announce(STATE, t); if (ls.set(STATE, t)) seen = t; else undo(); neu();
  }
  // Immer in derselben Reihenfolge: Chrome sortiert seinen Speicher um, sobald irgendein Schlüssel dazukommt, auch ein fremder. firstSync() hielt das für eine Änderung und sicherte doppelt
  function everything() { const o = {}; ls.keys().filter(tracked).sort().forEach(k => { const v = ls.get(k); if (v !== null) o[k] = v; }); return o; }
  const lang = () => (window.hfhHubLang && window.hfhHubLang() === "de") ? "de" : "en";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function api(path, body, opt) {
    const o = Object.assign({ credentials: "same-origin", cache: "no-store" }, opt || {});
    if (body !== undefined) { o.method = o.method || "POST"; o.headers = { "content-type": "application/json" }; o.body = typeof body === "string" ? body : JSON.stringify(body); }
    const r = await fetch(API + path, o);
    const ct = r.headers.get("content-type") || "";
    const data = ct.includes("application/json") ? await r.json().catch(() => null) : null;
    if (!r.ok || !data) { const e = new Error((data && data.error) || ("http_" + r.status)); e.status = r.status; e.noApi = !data; e.data = data; throw e; }
    return data;
  }

  const TX = {
    de: {
      btn: "Login", title: "Dein Konto", login: "Mit Discord anmelden", why: "Melde dich an, dann sind deine Karten, Teams und Einstellungen auf jedem Gerät gleich: am PC, am Handy und im Browser deiner Wahl.",
      what: "Was mitläuft: Meine Karten und Team-Scanner, CC-Simulator (Teams, Profile, Konten, Inventar), Peak (Inventar, Teams), Team Builder, Diamanten-, Gacha- und Pull-Planer, Codes-Häkchen, Anpassen, Sprache und Profi-Ansicht.",
      privacy: "Gespeichert werden deine Discord-ID, dein Anzeigename, dein Avatar und deine Hub-Daten, dazu alles, was du im HFH Client, im Chat, in der Community oder mit dem Bot einträgst und hochlädst. Kein Passwort, keine E-Mail. Du kannst jederzeit alles herunterladen oder löschen. <a href=\"/legal/#privacy\" target=\"_blank\" rel=\"noopener\">Datenschutz</a>",
      without: "Ohne Login bleibt alles wie bisher nur in diesem Browser.", whyS: "Freiwillig: dann sind deine Karten und Teams auf jedem Gerät da.",
      off: "Konten sind auf dieser Seite noch nicht eingeschaltet.", other: "Login gibt es auf der Hauptadresse:",
      cut: "Dein Konto ist gerade nicht erreichbar.", cutOffline: "Du bist gerade offline.", cutKeep: "Was du hier änderst, bleibt in diesem Browser und wird abgeglichen, sobald es wieder geht.",
      cutLogin: "Zum Anmelden brauchst du eine Verbindung.", retry: "Noch einmal versuchen", state: "Status der Dienste", limit: h => `Für heute hat der Hub sein Tageslimit erreicht. Ab ${h} Uhr geht es wieder.`, much: h => `Das geht nur ein paar Mal am Tag. Ab ${h} Uhr geht es wieder.`,
      hi: n => `Angemeldet als <b>${n}</b>`, synced: t => `Zuletzt abgeglichen: ${t}`, never: "Noch nicht abgeglichen", items: (n, kb) => `${n} gespeicherte Einträge (${kb} KB)`,
      syncNow: "Jetzt abgleichen", syncing: "Gleiche ab …", ok: "Alles abgeglichen.", fail: "Abgleich fehlgeschlagen. Versuche es später noch einmal.", stay: "Abmelden hat nicht geklappt, du bist noch angemeldet. Prüf deine Verbindung und versuch es noch einmal.",
      export: "Meine Daten herunterladen", exporting: (n, all) => all ? `Deine Datei wird zusammengestellt: ${n} von ${all} Teilen …` : "Deine Datei wird zusammengestellt …",
      exported: "Fertig, die Datei ist gespeichert. Darin steht alles, was zu deinem Konto gespeichert ist, auch deine privaten Nachrichten. Gib sie nicht weiter.", exportFail: "Das hat nicht geklappt, es wurde keine Datei gespeichert.", later: "Versuche es später noch einmal.",
      exportApp: "In der App lässt sich keine Datei speichern. Öffne fly-high-hub.pages.dev im Browser, melde dich dort an und lade deine Daten dort herunter.", import: "Aus Datei laden", importOk: n => `${n} Einträge aus der Datei übernommen.`, importBad: "Diese Datei ist kein Fly-High-Hub-Export.",
      backups: "Sicherungen", bkFail: "Deine Sicherungen lassen sich gerade nicht laden.", noBackups: "Noch keine Sicherungen. Beim ersten Login auf einem Gerät legt der Hub automatisch eine an.", restore: "Zurückholen", restoreAsk: "Wirklich zurückholen? Der jetzige Stand wird vorher gesichert.", restored: "Sicherung zurückgeholt.",
      logout: "Abmelden", logoutD: "Deine Daten bleiben in diesem Browser und im Konto.", del: "Konto löschen", delAsk: "Wirklich löschen? Dein Konto und alles, was dazu gespeichert ist, wird sofort und endgültig gelöscht: Hub-Daten, Sicherungen, Mitschnitte aus dem Client, Nachrichten und deine Beiträge samt den Antworten darunter. Private Chats verschwinden auch bei der anderen Person. In diesem Browser bleibt alles erhalten.", delYes: "Ja, endgültig löschen", cancel: "Abbrechen",
      deleting: "Dein Konto wird gelöscht …", deleted: "Konto gelöscht.", delFail: "Das Löschen hat nicht geklappt. Es ist noch alles da, und du bist weiter angemeldet.",
      delUnsure: "Der Hub hat nicht geantwortet. Lade die Seite neu und sieh nach: Bist du dann noch angemeldet, ist noch alles da.", delOut: "Du bist nicht mehr angemeldet, deshalb wurde nichts gelöscht. Melde dich neu an und versuche es noch einmal.",
      delMaybe: "Eine Bestätigung kam nicht an, aber du bist nicht mehr angemeldet. Dein Konto ist also wahrscheinlich gelöscht. Wenn du sichergehen willst, melde dich noch einmal an und lösche es erneut.",
      welcome: n => `Angemeldet als ${n}. Deine Karten, Teams und Einstellungen laufen jetzt auf allen Geräten mit.`, close: "Fertig", newData: "Neue Daten von einem anderen Gerät sind da.", reload: "Neu laden",
      confT: "Welcher Stand soll gelten?", confD: n => `Dieses Gerät und dein Konto haben hier unterschiedliche Stände (${n} ${n === 1 ? "Eintrag" : "Einträge"}):`, keepAcc: "Konto-Stand nehmen", keepDev: "Stand dieses Geräts nehmen",
      confNote: "Der andere Stand wird als Sicherung im Konto gespeichert und lässt sich unter „Sicherungen“ zurückholen.",
      clash: n => `Auf zwei Geräten geändert: ${n}. Es gilt die neuere Fassung, die andere liegt unter „Sicherungen“.`, show: "Ansehen", bkSync: "Andere Fassung",
      bkReset: "Vor dem Zurücksetzen", reset: "Zurückgesetzt, auch in deinem Konto und auf deinen anderen Geräten. Der Stand davor liegt unter „Sicherungen“.",
      big: n => `${n}: größer als 1 MB, bleibt nur in diesem Browser.`, only: n => `Nur in diesem Browser gespeichert: ${n}.`,
      room: "Der Speicher dieses Browsers ist voll. Neues aus deinem Konto passt hier nicht mehr hinein, im Konto ist es weiter da.",
      otherT: "Hier liegen noch Daten eines anderen Kontos", otherD: "Zuletzt war in diesem Browser ein anderes Konto angemeldet. Womit möchtest du weitermachen?",
      otherAcc: "Mit den Daten meines Kontos", otherDev: "Daten aus diesem Browser übernehmen",
      otherNote: "Die Daten des anderen Kontos bleiben dort gespeichert. Was davon noch nicht hochgeladen war, wartet hier auf die nächste Anmeldung mit diesem Konto.",
      bkDev: "Dieses Gerät vor dem ersten Login", bkAcc: "Konto-Stand vor dem Zusammenführen", bkRestore: "Vor dem Zurückholen", bkImport: "Vor dem Laden aus Datei",
      err: { cancel: "Login abgebrochen.", state: "Login abgelaufen, bitte noch einmal versuchen.", token: "Discord hat den Login nicht bestätigt. Bitte noch einmal versuchen.", busy: "Zu viele Anmeldungen hintereinander. Bitte in 10 Minuten noch einmal versuchen.", user: "Discord-Profil konnte nicht gelesen werden.", off: "Konten sind auf dieser Seite noch nicht eingeschaltet.", db: "Die Anmeldung geht gerade nicht. Bitte versuche es in ein paar Minuten noch einmal." },
      full: "Dein Konto ist voll (10 MB). Einige Daten bleiben nur in diesem Browser.",
      nextH: "Nächster Schritt: dein Spielkonto in den Hub holen", nextD: "Nutze am PC den HFH Client oder auf Android „Konto lesen“ und aktiviere die automatische Sicherung. Danach rechnen Simulator und Team Coach mit deinem echten Konto. Eine Datei herunterladen oder laden musst du dafür nicht.",
      nextB: "HFH Client herunterladen", nextApp: "Android-App", gameH: n => n === 1 ? "1 Spielkonto im Hub" : `${n} Spielkonten im Hub`, gameB: "Im Simulator öffnen", gameAll: "Alle Mitschnitte"
    },
    en: {
      btn: "Log in", title: "Your account", login: "Log in with Discord", why: "Log in and your cards, teams and settings are the same on every device: PC, phone and any browser.",
      what: "What syncs: My cards and Team scanner, CC simulator (teams, profiles, accounts, inventory), Peak (inventory, teams), Team Builder, diamond, gacha and pull planners, code check marks, Customize, language and Pro view.",
      privacy: "We store your Discord ID, display name, avatar and your Hub data, plus everything you enter or upload in the HFH Client, in the chat, in the community or with the bot. No password, no email. You can download or delete everything at any time. <a href=\"/legal/#privacy\" target=\"_blank\" rel=\"noopener\">Privacy</a>",
      without: "Without logging in everything stays in this browser only, like before.", whyS: "Optional: your cards and teams are then there on every device.",
      off: "Accounts are not switched on for this site yet.", other: "Login is available on the main address:",
      cut: "Your account can't be reached right now.", cutOffline: "You are offline right now.", cutKeep: "What you change here stays in this browser and syncs as soon as it works again.",
      cutLogin: "You need a connection to log in.", retry: "Try again", state: "Service status", limit: h => `The Hub has reached its daily limit. It works again from ${h}.`, much: h => `This only works a few times a day. You can do it again from ${h}.`,
      hi: n => `Logged in as <b>${n}</b>`, synced: t => `Last synced: ${t}`, never: "Not synced yet", items: (n, kb) => `${n} saved entries (${kb} KB)`,
      syncNow: "Sync now", syncing: "Syncing …", ok: "Everything is synced.", fail: "Sync failed. Please try again later.", stay: "Logging out didn't work, you are still signed in. Check your connection and try again.",
      export: "Download my data", exporting: (n, all) => all ? `Putting your file together: part ${n} of ${all} …` : "Putting your file together …",
      exported: "Done, the file is saved. It contains everything stored with your account, including your private messages. Don't pass it on.", exportFail: "That didn't work, no file was saved.", later: "Please try again later.",
      exportApp: "The app can't save a file. Open fly-high-hub.pages.dev in your browser, log in there and download your data there.", import: "Load from file", importOk: n => `${n} entries loaded from the file.`, importBad: "This file is not a Fly High Hub export.",
      backups: "Backups", bkFail: "Your backups can't be loaded right now.", noBackups: "No backups yet. The Hub makes one automatically the first time you log in on a device.", restore: "Restore", restoreAsk: "Restore this backup? The current state is backed up first.", restored: "Backup restored.",
      logout: "Log out", logoutD: "Your data stays in this browser and in your account.", del: "Delete account", delAsk: "Really delete? Your account and everything stored with it is deleted right away and for good: Hub data, backups, captures from the client, messages and your posts with the replies below them. Private chats also disappear for the other person. Everything in this browser stays.", delYes: "Yes, delete for good", cancel: "Cancel",
      deleting: "Deleting your account …", deleted: "Account deleted.", delFail: "Deleting didn't work. Everything is still there and you are still logged in.",
      delUnsure: "The Hub didn't answer. Reload the page and have a look: if you are still logged in, everything is still there.", delOut: "You are no longer logged in, so nothing was deleted. Log in again and try once more.",
      delMaybe: "No confirmation came back, but you are no longer logged in, so your account is probably deleted. To be sure, log in again and delete it once more.",
      welcome: n => `Logged in as ${n}. Your cards, teams and settings now sync across all your devices.`, close: "Done", newData: "New data from another device has arrived.", reload: "Reload",
      confT: "Which version should be kept?", confD: n => `This device and your account have different versions here (${n} ${n === 1 ? "entry" : "entries"}):`, keepAcc: "Keep account version", keepDev: "Keep this device's version",
      confNote: "The other version is saved as a backup in your account and can be restored under “Backups”.",
      clash: n => `Changed on two devices: ${n}. The newer version is used, the other one is under “Backups”.`, show: "View", bkSync: "Other version",
      bkReset: "Before resetting", reset: "Reset, also in your account and on your other devices. The state before it is under “Backups”.",
      big: n => `${n}: larger than 1 MB, stays in this browser only.`, only: n => `Saved in this browser only: ${n}.`,
      room: "This browser's storage is full. New data from your account no longer fits in here, it is still in your account.",
      otherT: "There is still data from another account here", otherD: "Another account was logged in last in this browser. What would you like to continue with?",
      otherAcc: "My account's data", otherDev: "Use the data from this browser",
      otherNote: "The other account's data stays saved there. Anything that was not uploaded yet waits here for the next login with that account.",
      bkDev: "This device before first login", bkAcc: "Account before merging", bkRestore: "Before restoring", bkImport: "Before loading from file",
      err: { cancel: "Login cancelled.", state: "Login expired, please try again.", token: "Discord did not confirm the login. Please try again.", busy: "Too many logins in a row. Please try again in 10 minutes.", user: "Could not read your Discord profile.", off: "Accounts are not switched on for this site yet.", db: "Logging in is not possible right now. Please try again in a few minutes." },
      full: "Your account is full (10 MB). Some data stays in this browser only.",
      nextH: "Next step: bring your game account into the Hub", nextD: "Use the HFH Client on PC or Read account on Android and enable automatic saving. After that the simulator and the Team Coach work with your real account. You do not need to download or load a file for this.",
      nextB: "Download the HFH Client", nextApp: "Android app", gameH: n => n === 1 ? "1 game account in the Hub" : `${n} game accounts in the Hub`, gameB: "Open in the simulator", gameAll: "All captures"
    }
  };
  const T = () => TX[lang()];
  // Am Tageslimit der Datenbank (chat-api/quota.js) steht statt text da, ab wann es wieder geht: ab Mitternacht UTC, als Uhrzeit von hier
  const limit = (own) => T()[own ? "much" : "limit"](new Date(Math.ceil(Date.now() / 864e5) * 864e5).toLocaleTimeString(lang(), { hour: "numeric", minute: "2-digit" }));
  const why = (e, text) => e.data && e.data.limit === "db" ? limit() : e.status === 429 ? limit(true) : text;   // 429: was dieses Konto am Tag darf
  const away = e => why(e, navigator.onLine === false ? T().cutOffline : T().cut);   // warum das Konto gerade nicht da ist
  const failed = e => e.message === "account_full" ? T().full : e.message === "room" ? T().room : !e.status || e.status >= 500 ? away(e) + " " + T().cutKeep : T().fail;   // und was das für den Abgleich heißt
  // Verständliche Namen für die Konfliktliste
  const NAMES = [
    [/^hfh-cc-sim-v1:(profiles|accounts|team|teamName|saved)/, "CC-Simulator: Teams und Profile", "CC simulator: teams and profiles"],
    [/^hfh-cc-sim-v1:/, "CC-Simulator", "CC simulator"], [/^hfhcc\./, "CC-Simulator", "CC simulator"], [/^hfh-cc-play/, "CC-Simulator: Spielen", "CC simulator: play"],
    [/^peak\.inv/, "Peak: Inventar", "Peak: inventory"], [/^peak\.|^hfh-peak|^pk-pts-/, "Peak", "Peak"],
    [/^hfh:own/, "Meine Karten", "My cards"], [/^hfhtools:teams/, "Team Builder", "Team Builder"], [/^hfh-pullplan/, "Pull-Planer", "Pull planner"],
    [/^hfh-tools-diamanten/, "Diamanten-Rechner", "Diamond calculator"], [/^hfh-tools-gacha/, "Gacha-Rechner", "Gacha calculator"], [/^hfhtools:/, "Wiki", "Wiki"],
    [/^hfh:pins/, "Angepinntes", "Pins"], [/^hfh-packs/, "Packs und Pässe", "Packs and passes"]
  ];
  const keyName = k => { const n = NAMES.find(x => x[0].test(k)); return n ? n[lang() === "de" ? 1 : 2] : k; };

  // ---------- Zustand ----------
  let meta = readMeta(), user = null, on = null, busy = Promise.resolve(), lastErr = null, status = "", cut = null;   // Fehler: lastErr = der letzte Abgleich ging nicht, cut = beim Start kam keine Antwort
  const isMain = () => !/\.workers\.dev$/.test(location.hostname);
  function emit(keys, auto) { if (keys.length || auto && strange()) dispatchEvent(new CustomEvent("hfh:acct-applied", { detail: { keys, auto } })); }
  const queue = fn => (busy = busy.then(fn, fn));
  // Erst wenn die erste Anmeldung auf diesem Gerät ganz durch ist, kennt es den Stand des Kontos. Vorher lädt es nichts hoch, sonst
  // würde es ihn überschreiben (23.12.2026). Klappt dabei etwas nicht, holt sync() sie nach. Wurde das Konto inzwischen gelöscht und
  // neu angelegt, zählt der alte Stand nicht mehr.
  const joined = () => { load(); return !!user && valid(meta) && meta.uid === user.id && (meta.made ? meta.made === user.created : !(meta.t && user.created > meta.t)); };
  const known = () => joined() || (cut || on === null) && !!meta.uid;   // auch ohne Netz geöffnet oder noch ohne Antwort: das Gerät gehört trotzdem zu seinem Konto
  const num = m => m ? m[0] : "", age = (now, t) => Math.max(0, now - (t || 0)), unitOf = k => PAIR.includes(k) ? PAIR : k, pairFirst = keys => [...new Set(keys.map(unitOf))].sort((p, q) => (q === PAIR) - (p === PAIR)), keysOf = u => u === PAIR ? PAIR : [u], tooBig = v => (v || "").length > MAX_VALUE;
  const touched = {}, stuck = {}, told = {}, clash = []; let looked = new Map(), lookedAt = 0, only = [], room = true;   // room: Neueres (miss) passt vielleicht hinein

  // ---------- Offene Apps ----------
  // hub/login.js merkt sich je App, was sie zuletzt gelesen oder geschrieben hat (knows), und legt in lost ab, worüber eine geschrieben hat, ohne es zu
  // kennen: knew = was sie kannte, put = was dort stand. Das kommt hier wieder dazu. Die App zeigt es erst, wenn sie neu lädt (stale).
  const apps = lite.apps || {}, lost = lite.lost || [];
  const stale = () => Object.values(apps).filter(lite.alive || (() => false)).flatMap(a => [...a.knows].filter(([k, v]) => !still(k) && v !== ls.get(k)).map(z => z[0]));
  function mend() {
    if (lost.length) { load(); peers(); }
    for (let z; z = lost.shift();) {
      if (z.gone) { if (z.line === line()) keep(z.gone, "reset"); continue; }   // im CC-Simulator alles zurückgesetzt
      if (z.keys[0] === STATE) { rejoin(P(z.knew[STATE] || "null"), P(z.put[STATE] || "null")); continue; }
      const { keys, me, raw, last } = z, main = keys[0], pair = main === PROFILES, same = (a, b) => keys.every(k => a[k] === b[k]); if (still(main) || (z.done = same(z.own, z.put))) continue;
      if ((has(z, "line") ? z.line : me.line) !== line()) {   // geschrieben, bevor sich jemand anders angemeldet hat: Davon kommt nichts ins neue Konto
        const out = {}; for (const k of keys) { const v = ls.get(k); out[k] = v === z.own[k] ? z.put[k] : v; } z.done = write(out, []); continue;
      }
      const mine = pair && me ? names(me) : {}, ids = raw && pair ? names({ ids: {}, log: z.log }) : mine, to = o => renamed(o, ids, raw), held = raw ? ids : pair && last ? names({ ids: {}, log: last.log }) : {}, was = o => renamed(o, held, true), gone = o => o[main] === null;
      const base = was => { const o = {}; for (const k of keys) o[k] = was[k] === null ? null : digest(kindOf(k), value(was[k])); return o; }, join = (was, a, b, first) => {
        if (gone(a) || gone(b)) { const [x, y] = gone(a) ? [a, b] : [b, a]; return same(y, was) ? x : y; }   // geändert schlägt gelöscht
        const f = fuse(base(was), a, b, first); if (f.other) keep(f.other); if (f.ids) { if (raw) note(f.ids); else rename(me, f.ids); } return f.out;
      };
      const cur = {}; for (const k of keys) cur[k] = ls.get(k); const now = raw ? to(cur) : cur, later = keys.some(k => cur[k] !== z.own[k] && cur[k] !== z.put[k]);
      // Was dem anderen fehlt, hat er gelöscht oder noch nicht gekannt. Woraus sein Stand entstanden ist, weiß hub/login.js (WAY). Gemeinsam ist der jüngste
      // von unseren, der darin vorkommt. Weiß es niemand (frühere Fassung, Seite ohne Hülle), sagt es der Inhalt: aware = o enthält, was sich von was zu is geändert hat
      const aware = (o, was, is) => gone(o) || gone(is) ? same(o, is) : same(fuse(base(was), o, is, true).out, o), from = way(z.put), at = way(cur);
      const knows = (w, z, o, ago) => w.has(seal(z.own)) || !z.past.some(x => w.has(seal(x))) && (ago > 1000 || aware(o, was(z.knew), was(z.own)));
      const add = (z, put) => {
        const i = z.past.findIndex(o => from.has(seal(o))); let knew = was(z.past[Math.max(i, 0)]); if (i < 0) for (const o of z.past.slice(1)) { const w = was(o); if (aware(put, w, knew)) break; knew = w; }
        return join(knew, was(z.own), put, true);
      };
      // Hat danach noch jemand geschrieben, ohne unseren Stand zu kennen, fällt es ihm selbst auf, und er holt ihn nach. Sonst kommt nur dazu, was er nicht kennt
      if (raw && at.has(seal(z.own)) && at.has(seal(z.put))) continue;
      if (raw && later && !knows(at, z, now, 0)) {
        // Unseren Stand holt der andere selbst nach: Er hört, dass er ihn überschrieben hat. Was WIR überschrieben haben (put), steht aber nur noch hier.
        // Warteten wir damit auf ihn, wartete jeder auf den anderen (1.1.2027: So ging ein Team verloren, wenn das überschriebene Fenster gleich danach
        // seine App neu lud und weiterspeicherte). Dazu kommt, was put seit dem jüngsten Stand geändert hat, den beide kennen. Unser eigener bleibt draußen
        const i = at.has(seal(z.put)) ? -1 : z.past.findIndex(o => from.has(seal(o)) && at.has(seal(o))); if (i < 0) continue;
        if (z.done = write(join(was(z.past[i]), to(z.put), now, false), [z.put])) continue;
      } else {
        let put = raw ? to(z.put) : z.put; if (last && !same(put, last.own) && !knows(from, last, put, Date.now() - last.t)) put = add(last, put);
        let out = raw ? add(z, put) : join(to(z.knew), to(z.own), put, true); if (later) out = join(to(z.own), out, now, false);
        if (z.done = write(out, [z.knew, z.put, z.own].concat(last ? last.own : []))) continue;
      }
      const knew = to(z.knew); for (const k of keys) { meta.miss[k] = 1; if (knew[k] === null) delete meta.h[k]; else meta.h[k] = mark(k, knew[k]); } saveMeta();   // passt nicht hinein: noch einmal aus dem Konto holen
    }
  }
  // Auch den Zustand selbst können zwei Tabs im selben Augenblick speichern. was = der gemeinsame davor, put = der andere, den wir überschrieben haben
  function rejoin(was, put) {
    if (!valid(meta) && isObj(put) && valid(put)) { meta = put; return saveMeta(); }   // unserer galt schon nicht mehr
    if (![was, put].every(isObj) || put.uid !== meta.uid || put.made !== meta.made) return; fill(was); fill(put);
    for (const f of ["h", "c", "miss", "done"]) for (const k of new Set(Object.keys(put[f]).concat(Object.keys(was[f])))) {
      const [a, b, c] = [was, put, meta].map(m => J(has(m[f], k) ? m[f][k] : null)); if (a === b || b === c || a !== c && !(f === "h" && put.h[k] && (!meta.h[k] || put.h[k][1] > meta.h[k][1]))) continue;
      if (has(put[f], k)) meta[f][k] = put[f][k]; else delete meta[f][k];
    }
    const nr = L => L.map(e => e.n); meta.out = meta.out.filter(e => !nr(was.out).includes(e.n) || nr(put.out).includes(e.n)).concat(put.out.filter(e => !nr(was.out).concat(nr(meta.out)).includes(e.n))).sort((p, q) => p.n - q.n);
    for (const f of ["rev", "n", "t"]) meta[f] = Math.max(meta[f], put[f]); if (!put.old) delete meta.old; saveMeta();
  }
  // Alle Einträge oder keiner. Zuerst, was kürzer wird: Das macht Platz für den Rest
  function write(out, also) {   // also: Stände, die außer dem jetzigen noch darin stecken
    const was = {}, more = k => (out[k] || "").length - (was[k] || "").length, keys = Object.keys(out).filter(k => (was[k] = ls.get(k)) !== out[k]).sort((p, q) => more(p) - more(q));
    const done = keys.every(k => { const undo = announce(k, out[k], also), ok = ls.set(k, out[k]); if (!ok) undo(); return ok; }); if (!done) for (const k of keys.reverse()) { announce(k, was[k]); ls.set(k, was[k]); } else if (PAIR.some(k => keys.includes(k))) stamp(also); return done;
  }
  // Bekommt ein Spielkonto hier eine neue Kennung (ccPair), schreibt eine App, die ihren Stand davor gelesen hat, noch unter der alten. Unter IDS steht darum
  // für alle Tabs, was sich wann geändert hat: [[laufende Nummer, {alt: neu}], …]. me.ids = von der Kennung, die diese App kennt, zu der jetzigen.
  const past = t => { const a = P(t || "null"); return Array.isArray(a) ? a : []; }, latest = L => L.length ? L[L.length - 1][0] : 0;
  function note(to) { const L = past(ls.get(IDS)).slice(-19); L.push([Math.max(latest(L) + 1, Date.now()), to]); if (!ls.set(IDS, J(L)) && apps.cc) rename(apps.cc, to); }
  function rename(me, to) { for (const id of new Set(Object.keys(me.ids).concat(Object.keys(to)))) { const now = has(me.ids, id) ? me.ids[id] : id; me.ids[id] = has(to, now) ? to[now] : now; } }
  function names(me) { const t = ls.get(IDS), n = latest(past(me.log)); if (t !== me.log) for (const [i, to] of past(t)) if (i > n) rename(me, to); me.log = t; return me.ids; }
  function renamed(o, ids, raw) {   // raw: vielleicht heißt es dort schon so
    const a = value(o[ACCOUNTS] === undefined ? null : o[ACCOUNTS]), id = q => has(ids, q) ? ids[q] : q; if (!Object.keys(ids).length || !isObj(a) || !Array.isArray(a.list)) return o;
    if (raw && a.list.some(e => e && Object.keys(ids).some(q => ids[q] === e.id && !has(ids, e.id)))) return o;
    const data = {}; for (const q in a.data) data[id(q)] = a.data[q];
    return Object.assign({}, o, { [ACCOUNTS]: J(Object.assign({}, a, { cur: id(a.cur), list: a.list.map(e => e && has(ids, e.id) ? Object.assign({}, e, { id: ids[e.id] }) : e), data })) });
  }
  // Jeder Tab hat meist seinen eigenen Prozess. Was ein anderer in einem Zug schreibt, kommt hier einzeln an. Ob beide Einträge des Simulators zusammengehören,
  // zeigt ihre gemeinsame Prüfsumme (hub/login.js, stamp). Passt sie nach einer halben Sekunde immer noch nicht, hat sie jemand geschrieben, der sie nicht kennt. Auf den Rest eines
  // Kontowechsels wartet er länger: Bis dahin weiß er nicht, wem gehört, was hier steht.
  const whole = lite.whole || (() => true), stamp = lite.stamp || (() => {}), announce = lite.announce || (() => () => {}), pending = lite.pending || (() => false), seal = lite.sum || (() => ""), way = lite.way || (() => new Set()), fresh = lite.fresh || (() => {}), strange = lite.strange || (() => false), sleep = ms => new Promise(r => setTimeout(r, ms));
  async function settled() { for (let i = 0; load(), !valid(meta) ? i < 36 : i < 10 && (!whole() || pending()); i++) await sleep(50); if (!whole()) stamp([], null); }
  // Ein Tab nach dem anderen: Arbeiten zwei dieselbe Antwort zugleich ein, schreibt am Ende jeder eine Hälfte. Die Sperre gilt nur für das, was gleich nach
  // turn() in einem Zug läuft, und kurz danach, bis es die anderen gehört haben. Hält der Browser den Tab dabei an, wartet niemand länger als zwei Sekunden
  const turn = () => Promise.race([sleep(2000), new Promise(go => { const f = async () => { await settled(); go(); await sleep(30); }; if (navigator.locks) navigator.locks.request("hfh:acct", f).catch(go); else f(); })]);

  // ---------- Sicherung der anderen Fassung ----------
  // Haben zwei Geräte dasselbe geändert, wartet die andere Fassung hier, bis sie als Sicherung im Konto liegt
  let spare = []; const handled = new Set();   // spare: nur wenn der Speicher voll ist. handled: abgelegt oder vom Dienst abgelehnt (dann bleibt sie hier bis zum nächsten Öffnen)
  const lostList = () => { const a = P(ls.get(LOST) || "null"); return Array.isArray(a) ? a : []; }, waiting = () => lostList().concat(spare).filter(e => e && e.uid === meta.uid && !handled.has(e.id));
  // Setzt jemand den CC-Simulator zurück, ist danach auch im Konto alles weg. Vorher liegt dort eine Sicherung (safe). War der Hub dabei nicht offen (der Simulator
  // hat eine eigene Adresse), sagt es ihm der Simulator (RESET), oder es fehlt einfach alles. Dann kommt die Sicherung aus dem Konto, bevor etwas hochgeht (bare)
  const RESET = "hfh:acct:reset"; let safe = false;
  const bare = items => { const r = ls.get(RESET); if (r !== null && !spare.some(e => e.id === r)) return true; if (ls.get(PROFILES) !== null) safe = false; return !safe && items.some(i => i.k === PROFILES && i.v === null); };
  function keep(texts, why) {   // why: „reset“ = nicht die andere Fassung, sondern alles vor dem Zurücksetzen
    if (!meta.uid) return; if (why) { ls.set(RESET, null); safe = true; } const data = {}; for (const k in texts) if (texts[k] !== null && (!why || tracked(k))) data[k] = texts[k];
    if (data[PROFILES]) {   // vollständig zurückholbar, aber ohne „Beste Teams“ (groß, der Simulator legt sie selbst neu an)
      const v = P(data[PROFILES]); if (isObj(v)) { delete v.best; data[PROFILES] = J(v); } if (!data[ACCOUNTS]) data[ACCOUNTS] = J(solo);
    }
    if (why && !data[PROFILES]) return; const e = { uid: meta.uid, id: Math.random().toString(36).slice(2), data, why }; if (ls.set(LOST, J(lostList().concat([e])))) return;
    spare.push(e); if (why) ls.set(RESET, e.id);   // geht dieser Tab zu, bevor sie im Konto liegt, holt sie der nächste von dort
  }
  async function deliver() {
    for (let e; joined() && (e = waiting()[0]);) {
      const names = [...new Set(Object.keys(e.data).map(keyName))].join(", ");
      let ok = true; try { await api("backups", { label: `${e.why ? T().bkReset : "⇄ " + T().bkSync + ": " + names} · ${new Date().toLocaleString(lang())}`, data: e.data, uid: e.uid }); } catch (f) { if (f.status !== 413 && f.status !== 400) throw f; ok = false; }
      handled.add(e.id); if (e.why && ls.get(RESET) === e.id) ls.set(RESET, null); if (!ok) continue; const L = lostList().filter(z => z.id !== e.id); ls.set(LOST, L.length ? J(L) : null); spare = spare.filter(z => z.id !== e.id);
      if (e.why) safe = told.reset = 1; else if (!clash.includes(names)) clash.push(names);
    }
  }

  // ---------- Senden ----------
  // Was ist hier anders als beim letzten gemeinsamen Stand? Merkt sich auch, wann es sich geändert hat, denn es gilt die spätere Änderung.
  const tab = Math.floor(Math.random() * 1000), underway = e => !e.x && Math.abs(Date.now() - e.at) < 20000;
  function changes() {
    const out = [], now = Date.now(), keys = new Set(ls.keys().filter(tracked)), flying = meta.out.filter(underway), air = []; only = [];
    if (ls.get(STATE) !== null || ls.get(META) !== null) for (const k in meta.h) keys.add(k);   // hier gelöscht
    for (const k of keys) {
      const v = ls.get(k), h = v === null ? "" : hashOf(k, v);
      if (h === num(meta.h[k])) delete meta.c[k];
      else {
        if (touched[k]) meta.c[k] = touched[k]; else if (looked.has(k) && looked.get(k) !== h) meta.c[k] = lookedAt; else if (!meta.c[k]) meta.c[k] = meta.t || now;
        if (meta.miss[k] && looked.has(k) && looked.get(k) !== h) room = true;   // hier geändert: jetzt lässt sich zusammenführen
        if (meta.miss[k] || v !== null && (tooBig(v) || stuck[k] === h)) only.push(k);
        else (flying.some(e => has(e.b, k) && num(e.b[k]) === h) ? air : out).push({ k, v });
      }
      delete touched[k]; looked.set(k, h);
    }
    lookedAt = now; if (out.some(i => PAIR.includes(i.k))) out.push(...air.filter(i => PAIR.includes(i.k)));   // schon unterwegs, wird aber vielleicht abgelehnt: Allein käme das andere nur halb an
    // Ist beim Simulator ein anderes Spielkonto offen, gehören Profile und Konten zusammen: beide oder keins
    if (PAIR.some(k => only.includes(k)) && out.some(i => PAIR.includes(i.k))) {
      const a = P(ls.get(ACCOUNTS) || "null"), b = meta.h[ACCOUNTS]; if ((a && a.cur || "a1") !== (b && b[2] && b[2].cur || "a1")) return out.filter(i => !PAIR.includes(i.k) || !only.push(i.k));
    }
    return out;
  }
  function part(list) {   // eine Sendung; Profile und Konten des Simulators kommen in dieselbe
    const out = []; let size = 0;
    for (const it of list.filter(i => PAIR.includes(i.k)).concat(list.filter(i => !PAIR.includes(i.k)))) { const n = it.v ? it.v.length : 0; if (out.length === CHUNK_ITEMS || size && size + n > chunk) break; out.push(it); size += n; }
    return out;
  }
  const bytes = s => { let n = s.length; for (let i = 0; i < s.length && n < KEEPALIVE; i++) { const c = s.charCodeAt(i); if (c > 127) n += c > 2047 ? 2 : 1; } return n; };
  // Eine Sendung steht in meta.out, bis klar ist, ob sie ankam. quick = die Seite wird verlassen (keepalive geht nur bis 64 KB)
  // Ihre Nummer kommt von der Uhrzeit und vom Tab: Zwei Tabs, die zugleich senden, zählten sonst vielleicht beide auf dieselbe
  function send(items, quick) {
    const at = Date.now(), n = meta.n = Math.max(meta.n + 1, at * 1000 + tab), b = {}, list = items.map(({ k, v }) => { b[k] = v === null ? null : mark(k, v); return { k, v, age: age(at, meta.c[k] || at) }; });
    const done = {}; for (const k in meta.done) if (has(b, k) || num(meta.h[k]) === hash(ls.get(k))) done[k] = meta.done[k];
    meta.out.push({ n, at, b, d: done }); while (meta.out.length > 3 && (meta.out.length > 12 || J(meta.out).length > 2e5)) meta.out.shift(); saveMeta();   // sehr langsames Netz: Fehlt hier die, die ankam, käme Gelöschtes zurück
    // with: Von Profilen und Konten hat sich nur eins geändert, das andere muss im Konto noch so sein, wie wir es kennen. Zwischen zwei leeren Spielkonten zu
    // wechseln ändert nur die Konten, und ein Team landete sonst in dem, das ein anderes Gerät gerade geöffnet hat
    const twin = PAIR.some(k => has(b, k)) ? PAIR.filter(k => !has(b, k)) : [], body = J({ items: list, since: meta.rev, dev: meta.dev, n, uid: meta.uid, done, with: twin }), fast = quick && bytes(body) < KEEPALIVE;
    return api("sync", body, fast ? { keepalive: true } : undefined).catch(e => { if (fast && !e.status) return api("sync", body); throw e; }).then(r => ({ r, n }), e => {
      load(); const i = meta.out.findIndex(z => z.n === n);
      if (i >= 0) { if (e.status >= 400 && e.status < 500) meta.out.splice(i, 1); else meta.out[i].x = 1; saveMeta(); }   // abgelehnt ist klar, alles andere nicht
      throw e;
    });
  }
  // Abgelehnt, weil etwas zu groß ist. Konto voll: Was am meisten gewachsen ist, bleibt vorerst nur hier, der Rest geht hoch
  function squeeze(e, items) {
    const hashes = {}; for (const { k, v } of items) hashes[k] = v === null ? "" : hashOf(k, v);
    if (e.message === "value_too_big" && e.data && has(hashes, e.data.k)) { stuck[e.data.k] = hashes[e.data.k]; return true; }
    if (e.message === "too_big" && items.length > 1) { chunk = Math.max(1, items.reduce((s, i) => s + (i.v ? i.v.length : 0), 0) / 2); return true; }
    if (e.message !== "account_full") return false;
    const grown = items.map(({ k, v }) => ({ k, by: (v ? v.length : 0) - (parseInt(num(meta.h[k]).split(".")[2] || "0", 36) || 0) })).filter(g => g.by > 0).sort((p, q) => q.by - p.by); let over = e.data && e.data.over || Infinity;
    for (const g of grown) if (over > 0) { stuck[g.k] = hashes[g.k]; over -= g.by; }
    told.full = told.full || 1; return grown.length > 0;
  }

  // ---------- Einarbeiten ----------
  // Antwort des Dienstes. Läuft in einem Zug durch, dazwischen kann keine App etwas ändern. n = Nummer der eigenen Sendung (0 = nur gefragt), asked = diese
  // Schlüssel auch ohne Neueres ansehen (true = alle). → need: diese Schlüssel fehlen noch zum Zusammenführen, es ist noch nichts eingearbeitet
  function take(r, n, news, asked) {
    if (r.since > meta.rev) return {};   // der Zustand wurde inzwischen zurückgesetzt
    const got = r.ok ? n : r.got || 0, sent = meta.out, now = Date.now(), land = (k, m, rev) => { if (m) { meta.h[k] = m.slice(); meta.h[k][1] = rev; } else delete meta.h[k]; };
    changes(); meta.n = Math.max(meta.n, got);
    for (const e of sent) if (e.n === got) { for (const k in e.b) { land(k, e.b[k], r.ok ? r.rev : r.at); if (!e.b[k]) for (const s in stuck) delete stuck[s]; } for (const k in e.d) if (meta.done[k] === e.d[k]) delete meta.done[k]; }
    meta.out = sent.filter(e => e.n > got && e.n !== n);
    if (r.rev < r.since) { for (const k in meta.h) meta.h[k] = ["?", 0]; meta.rev = 0; meta.out = []; return { again: true }; }   // das Konto steht auf einem früheren Stand als wir: alles neu vergleichen
    const at = {}, own = {}, plans = [], need = [];
    const late = it => { const was = meta.h[it.k]; return !!was && it.rev < was[1]; };   // die Antwort war lange unterwegs, ein anderer Tab hier ist schon weiter
    for (const it of r.items) if (tracked(it.k) && (it.rev > meta.rev || (meta.miss[it.k] || asked === true || asked.includes(it.k)) && !late(it))) {
      const h = it.v === null ? "" : hash(it.v), e = sent.find(z => has(z.b, it.k) && num(z.b[it.k]) === h); if (e) own[it.k] = e.b[it.k];
      at[it.k] = Object.assign({ h }, it);
    }
    // Haben wir selbst geschickt: ab jetzt der gemeinsame Stand. Profile und Konten des Simulators nur zusammen: Öffnen zwei Geräte dasselbe andere
    // Spielkonto, stimmen nur die Konten überein, und die Teams des vorigen Spielkontos gälten als gemeinsamer Stand des neuen
    for (const k in own) if (keysOf(unitOf(k)).every(q => !at[q] || has(own, q))) land(k, own[k], at[k].rev);
    let renames = null; const text = k => k === OWN && renames ? cardsAs(ls.get(k), renames) : ls.get(k);
    for (const u of pairFirst(Object.keys(at))) {
      const keys = keysOf(u), main = keys[0], H = {}, A = {}, B = {}, p = { keys, done: {} }, partner = []; let mine = 0, theirs = 0, blind = false;
      for (const k of keys) {
        const it = at[k], v = H[k] = text(k), was = meta.h[k], same = (v === null ? "" : hashOf(k, v)) === num(was); B[k] = was ? was[2] : null;
        A[k] = it ? it.v : same ? v : null; if (!it && !same && was && asked !== true && !asked.includes(k)) partner.push(k);
        if (!same) mine = Math.max(mine, meta.c[k] || 1);
        if (it && it.h !== num(was) && it.v !== v) theirs = Math.max(theirs, it.t || 1);
        if (it && it.v !== v && v !== null && was && it.rev > was[1] && r.old && (r.old[k] || []).includes(was[1])) { blind = true; p.done[k] = was[1]; }   // unseren Stand hat eine frühere Fassung ungesehen überschrieben
      }
      plans.push(p);
      if (!theirs) p.out = H;   // hier ist alles, was im Konto ist
      else if (!mine && !blind) p.out = A;
      else if (partner.length) need.push(...partner);   // zuerst: Sonst sähe es aus, als wäre das, was noch fehlt, im Konto gelöscht
      else if (A[main] === null) p.out = H; else if (H[main] === null) p.out = A;   // geändert schlägt gelöscht
      else {
        const am = mine ? age(now, mine) : Infinity, there = age(r.now, theirs), f = fuse(blind ? {} : B, H, A, am < there);
        p.out = f.out; p.other = f.other; p.ids = f.ids; p.when = now - Math.min(am, there); if (f.ids) { renames = f.ids; if (!at[OWN]) plans.push({ keys: [OWN], out: { [OWN]: text(OWN) }, done: {} }); }
      }
    }
    if (need.length) return { need };
    for (const { keys, out, other, ids, when, done } of plans) {
      const wrote = keys.filter(k => ls.get(k) !== out[k]); if (!write(out)) { for (const k of keys) if (at[k]) meta.miss[k] = 1; told.room = told.room || 1; room = false; continue; }   // Speicher voll: das Neuere bleibt im Konto, bis es hineinpasst
      if (ids) note(ids);
      for (const k of wrote) { news.add(k); looked.set(k, out[k] === null ? "" : hashOf(k, out[k])); if (when) meta.c[k] = when; }
      for (const k of keys) if (at[k]) { delete meta.miss[k]; land(k, at[k].v === null ? null : mark(k, at[k].v), at[k].rev); }
      Object.assign(meta.done, done);
      if (other) keep(other);
    }
    if (Object.keys(at).length) for (const k in stuck) delete stuck[k];
    meta.rev = Math.max(meta.rev, r.rev); return {};
  }

  // Abgleichen: look = erst nachsehen, was im Konto neu ist. Dann hochladen, bis hier nichts mehr offen ist.
  const ask = (since, also) => api(`sync?since=${since}&dev=${meta.dev}&uid=${user.id}${also && also.length ? "&also=" + encodeURIComponent(J(also)) : ""}`, undefined, { method: "GET" });
  async function step(look, news) {
    let also = [], no = 0; look = look || !!meta.old || meta.out.some(e => !underway(e));   // ohne Antwort geblieben: nachfragen, ob die Sendung ankam
    for (let i = 0; i < 90 && no < 6; i++) {
      do { await turn(); if (!joined()) return; if (!waiting().length) break; await deliver(); } while (true);   // die andere Fassung liegt sicher, bevor sie im Konto ersetzt wird
      meta.made = user.created || 0; let t;
      if (look || also.length) {
        const more = also.concat(look && room ? Object.keys(meta.miss) : []).slice(0, 60); saveMeta();
        const r = await ask(meta.rev, more); await turn(); if (!joined()) return;
        t = take(r, 0, news, more);
        if (meta.old && !t.need && !t.again) {   // Umstieg von einer früheren Fassung: einmal auch nachsehen, was sie verpasst hat
          saveMeta(); const all = await ask(0); await turn(); if (!joined()) return; t = take(all, 0, news, true);
          if (!t.need && !t.again) { const there = new Set(all.items.map(z => z.k)); for (const k in meta.h) if (!there.has(k)) delete meta.h[k]; meta.old = false; }
        }
      } else {
        const items = part(changes().filter(i => !pending(i.k)));
        if (bare(items)) { const all = await ask(0), o = {}; await turn(); if (!joined()) return; for (const i of all.items) if (i.k.startsWith("hfh-cc-")) o[i.k] = i.v; keep(o, "reset"); continue; }
        if (!items.length) break;
        let s; try { s = await send(items); } catch (e) { if (!joined() || !squeeze(e, items)) throw e; continue; }
        await turn(); if (!joined()) return; t = take(s.r, s.n, news, []); if (!s.r.ok) no++;
      }
      saveMeta(); look = !!t.again; also = t.need || [];
    }
    meta.t = Date.now(); saveMeta();
  }
  let pause = 0, gap = 0;   // klappt es nicht, wartet der nächste Versuch immer länger (5 Sekunden bis 5 Minuten)
  const again = () => { pause = gap = 0; room = true; for (const k in stuck) delete stuck[k]; };
  function trouble(e) {
    lastErr = e; if (!saving) status = ""; gap = Math.min(300000, gap ? gap * 2 : 5000); pause = Date.now() + gap;
    if (e.status === 401) { user = null; paintBtn(); }
    if (e.message === "other_account") setTimeout(boot, 0);   // in einem anderen Tab hat sich jemand anders angemeldet
  }
  async function run(look, auto) {
    if (!joined()) return;
    const news = new Set();
    try { await step(look, news); lastErr = null; pause = gap = 0; } catch (e) { trouble(e); }
    tell([...news], auto);
  }
  function tell(keys, auto) {
    const back = auto && !keys.length ? stale() : [], big = only.filter(k => !told[k] && tooBig(ls.get(k))), t = T();
    emit(keys.concat(back), auto);
    if (clash.length) toast(t.clash(clash.splice(0).join(", ")), t.show, () => open());
    else if (told.reset) { told.reset = 0; toast(t.reset, t.show, () => open()); }
    else if (told.room === 1) { told.room = 2; toast(t.room); } else if (told.full === 1) { told.full = 2; toast(t.full); }
    else if (big.length) { big.forEach(k => { told[k] = 1; }); toast(t.big([...new Set(big.map(keyName))].join(", "))); }
    else if (!auto && keys.some(k => !still(k))) toast(t.newData, t.reload, () => window.HFHShell && window.HFHShell.reloadFrames());
    if (panel.classList.contains("on")) renderPanel();
  }
  function sync(auto) {
    if (user && !joined()) return firstSync();
    return queue(() => run(true, auto));
  }
  // Die Seite wird verlassen: letzte Änderungen schnell noch hochladen. Das Handy friert sie danach vielleicht ein, die Antwort kommt dann später.
  function leave() {
    if (!joined()) return;
    const items = part(changes().filter(i => !pending(i.k, true) && (!PAIR.includes(i.k) || whole()))); if (!items.length) return;   // das schickt der Tab, der es eben gespeichert hat
    if (waiting().length || bare(items)) return void queue(() => run(false, true));
    send(items, true).then(async ({ r, n }) => {
      await turn(); if (!joined()) return;
      const news = new Set(), t = take(r, n, news, []); saveMeta(); tell([...news], true);
      if (!r.ok || t.need || t.again) queue(() => run(!!(t.need || t.again), true));
    }, () => {});
  }

  // ---------- Erster Login auf diesem Gerät (oder anderes Konto als zuletzt) ----------
  // Braucht er einen zweiten Versuch: nicht noch einmal fragen und sichern. Das gilt nur für dieses Konto (boot).
  let asked = { id: "", answer: "", saved: {} };
  async function backup(label, data, uid) { await api("backups", { label: label + " · " + new Date().toLocaleString(lang()), data, uid }); }
  async function secure(q, label, data) { const h = hash(J(data)); if (q.saved[label] !== h) await backup(label, data, q.id); q.saved[label] = h; }
  // Was cc/kontotake.js aus dem Spielkonto liest, gehört zusammen und ist mehr als eine Einstellung: Es gilt, was zuletzt eingelesen wurde
  const GAME = /^hfh:konto:(last|active|res|pots)$/, gameRead = o => { const v = P(o["hfh:konto:last"] || "null"); return isObj(v) && +v.t || 0; };
  // Was ändert sich hier (set), worüber entscheidet der Nutzer (open)? other: Die Daten hier gehören noch einem anderen Konto
  function compare(local, remote, other) {
    const set = {}, open = [], ids = {}, fresh = !other && gameRead(local) > gameRead(remote); let differs = false;
    for (const u of pairFirst(Object.keys(remote).concat(Object.keys(local)))) {
      const keys = keysOf(u).filter(k => has(remote, k) || has(local, k)), main = keys[0], pick = o => { const v = {}; for (const k of keys) v[k] = has(o, k) ? o[k] : null; return v; }, here = keys.some(k => has(local, k));
      if (keys.every(k => remote[k] === local[k])) continue;
      if (here && keys.some(k => has(remote, k))) differs = true;
      if (still(main)) { if (has(remote, main) && !(here && fresh && GAME.test(main))) set[main] = remote[main]; continue; }
      if (!here) { Object.assign(set, pick(remote)); continue; }
      if (other) { open.push(...keys); continue; }
      if (!has(remote, main)) continue;   // nur hier: geht danach hoch (über 1 MB bleibt es hier)
      if (!has(local, main)) { Object.assign(set, pick(remote)); continue; }
      const base = {}; for (const k of keys) base[k] = null;
      const f = fuse(base, pick(local), pick(remote), false); if (f.other) open.push(...keys); else { Object.assign(set, f.out); if (f.ids) { Object.assign(ids, f.ids); if (local[OWN]) { set[OWN] = cardsAs(local[OWN], f.ids); local = Object.assign({}, local, { [OWN]: set[OWN] }); } } }
    }
    return { set, open, ids, differs };
  }
  // Noch nicht hochgeladene Daten des vorigen Kontos warten hier auf dessen nächste Anmeldung
  function park(local, news) {
    if (!valid(meta)) return; const all = P(ls.get(PARK) || "null") || {}, z = { made: meta.made, h: {}, v: {}, c: {} }, moved = k => (has(local, k) ? hashOf(k, local[k]) : "") !== num(meta.h[k]);
    for (const k of new Set(Object.keys(local).concat(Object.keys(meta.h)))) if (!LOOK.test(k) && keysOf(unitOf(k)).some(moved)) { z.v[k] = has(local, k) ? local[k] : null; z.h[k] = meta.h[k] || null; z.c[k] = meta.c[k] || meta.t; }
    if (!Object.keys(z.v).length) return;
    all[meta.uid] = z; const t = J(all); if (ls.set(PARK, t)) return;
    // Kein Platz: Zuerst weicht, was auch im anderen Konto liegt, dann das Verpackte selbst. Reicht es immer noch nicht, steht danach alles wieder da.
    const mine = Object.keys(local).filter(k => !LOOK.test(k)), gone = [];
    for (const keys of [mine.filter(k => !has(z.v, k)), mine.filter(k => has(z.v, k))]) { for (const k of keys) { ls.set(k, null); gone.push(k); } if (ls.set(PARK, t)) { for (const k of gone) news.add(k); return; } }
    for (const k of gone) if (!ls.set(k, local[k])) { delete meta.h[k]; meta.rev = 0; }   // dann holt es die nächste Anmeldung wieder aus dem Konto
    saveMeta(); throw new Error("room");
  }
  let first = null; const who = u => u ? u.id + " " + (u.created || 0) : "";   // first: die gerade läuft. Solange sie wartet (auf eine Antwort, auf das Netz), stellt sich für dasselbe Konto keine zweite an
  function firstSync() {
    if (first && first.who === who(user)) return first.run; const z = first = { who: who(user) };
    return z.run = queue(async () => {
      if (!user || joined()) return;
      const me = user, q = asked, r = await ask(0), remote = {}, news = new Set(), others = () => !valid(meta) ? "?" : meta.uid !== me.id && meta.uid, late = () => { load(); return who(user) !== who(me) || joined(); };
      r.items.forEach(it => { if (it.v !== null && tracked(it.k)) remote[it.k] = it.v; });
      let local, plan, dev, other;
      for (;;) {
        if (late()) return run(true, true); other = others(); local = everything(); plan = compare(local, remote, other);
        // Erst fragen (in der Sprache, die das Gerät gerade zeigt), dann alles auf einmal einspielen. Liegen hier inzwischen die Daten von jemand anderem, war danach nicht gefragt
        const sum = hash(J(local)); if (q.of !== other && q.sum !== sum) q.answer = "";
        if (plan.open.length && !q.answer) { Object.assign(q, { of: other, sum }); q.answer = await askConflict(plan.open, other); }
        dev = plan.open.length > 0 && q.answer === "dev"; if (late()) return run(true, true);
        // Sicherung des Geräte-Stands, sobald das Konto schon Daten hatte, die hier anders waren. Daten eines anderen Kontos kommen nur auf Wunsch hinein.
        if (plan.differs && (!other || dev)) await secure(q, T().bkDev, local);
        if (dev) { const old = {}; plan.open.forEach(k => { if (has(remote, k)) old[k] = remote[k]; }); if (Object.keys(old).length) await secure(q, T().bkAcc, old); }
        await turn(); if (late()) return run(true, true);   // das hat inzwischen ein anderer Tab erledigt
        if (J(everything()) === J(local) && others() === other) break;   // sonst hat sich hier inzwischen etwas geändert: noch einmal vergleichen
      }
      const to = Object.assign({}, plan.set), miss = {}, h = {}, swap = other && !dev;
      if (!dev) plan.open.forEach(k => { to[k] = has(remote, k) ? remote[k] : null; });
      if (swap) { for (const k in local) if (!LOOK.test(k)) to[k] = null; Object.assign(to, remote); park(local, news); }   // hier steht danach genau, was im neuen Konto liegt
      if (other) fresh();
      const units = [...new Set(Object.keys(to).map(unitOf))].map(u => keysOf(u).filter(k => has(to, k) && ls.get(k) !== to[k])), gone = keys => keys.every(k => to[k] === null);
      for (const keys of units.filter(gone).concat(units.filter(u => !gone(u)))) {
        const out = {}; for (const k of keys) out[k] = to[k]; const fits = write(out);
        for (const k of keys) if (fits || swap) news.add(k); if (fits) continue; told.room = told.room || 1;
        for (const k of keys) { miss[k] = 1; if (swap) ls.set(k, null); }   // sonst hielte es den Wert des alten Kontos für eine Änderung am neuen
      }
      if (!swap && !keysOf(PAIR).some(k => miss[k]) && Object.keys(plan.ids).length) note(plan.ids);
      for (const { k, v, rev } of r.items) if (has(remote, k) && !miss[k]) { h[k] = mark(k, v); h[k][1] = rev; }
      meta = fill({ line: line(), uid: me.id, made: me.created || 0, rev: r.rev, h, miss, dev: meta.dev, n: Math.max(meta.n, r.got || 0) }); looked = new Map(); asked = { id: me.id, answer: "", saved: {} }; ls.set(RESET, null);
      saveMeta();   // ab hier gehört das Gerät zu diesem Konto, auch wenn danach etwas schiefgeht. Das ist auch für die anderen Tabs das Zeichen (hub/login.js)
      const all = P(ls.get(PARK) || "null") || {}, z = all[me.id];
      if (z) {   // hier wartet noch etwas von diesem Konto. Erst weg damit: Das macht genau den Platz frei, den es gleich braucht
        delete all[me.id]; ls.set(PARK, Object.keys(all).length ? J(all) : null);
        if (!z.made || z.made === meta.made) {
          const keys = Object.keys(z.v).filter(k => ls.set(k, z.v[k])); for (const k of keys) { news.add(k); meta.c[k] = z.c[k]; looked.set(k, z.v[k] === null ? "" : hashOf(k, z.v[k])); if (has(remote, k) && z.h[k]) meta.h[k] = z.h[k]; else delete meta.h[k]; }
          take(Object.assign({}, r, { got: 0 }), 0, news, keys);
        }
      }
      saveMeta(); if (other) { emit([...news], true); news.clear(); }   // die offenen Apps haben ihren Stand noch aus dem vorigen Konto und dürfen nichts mehr schreiben, bis sie neu geladen haben
      try { await step(false, news); } finally { emit([...news], true); }
      if (clash.length || told.room === 1 || told.full === 1) tell([], true); else toast(T().welcome(user.name));
    }).then(() => { lastErr = null; pause = gap = 0; }, e => {
      if (!lastErr) toast(failed(e));
      trouble(e); if (panel.classList.contains("on")) renderPanel();
    }).finally(() => { if (first === z) first = null; });
  }

  // ---------- Oberfläche ----------
  let btn = document.getElementById("acctBtn");   // den hat hub/login.js schon hingestellt
  if (!btn) { btn = document.createElement("button"); btn.type = "button"; btn.id = "acctBtn"; btn.className = "ibtn acctbtn"; btn.hidden = true; btn.setAttribute("aria-label", T().login); }
  const panel = document.createElement("div"); panel.id = "acct";
  const toastEl = document.getElementById("acctToast") || document.createElement("div"); toastEl.id = "acctToast"; toastEl.setAttribute("role", "status");
  function mount() {
    const top = document.getElementById("top");
    // 17.12.2026: ganz rechts (übliche Stelle für die Anmeldung) und weg vom Knopf „Join Discord“ (Server-Einladung), mit dem sie verwechselt wurde
    if (top && !btn.isConnected) top.appendChild(btn);
    if (!panel.isConnected) document.body.appendChild(panel);
    if (!toastEl.isConnected) document.body.appendChild(toastEl);
  }
  const avatarUrl = u => u && u.avatar ? `https://cdn.discordapp.com/avatars/${u.avatar}.png?size=64` : "";
  function paintBtn() {
    mount(); neu();
    const t = T();
    if (on === null || on === false && isMain() && !cut) { btn.hidden = true; return; }
    btn.hidden = false; btn.classList.toggle("login", !user);
    if (user) {
      const a = avatarUrl(user);
      btn.innerHTML = (a ? `<img src="${a}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc((user.name || "?")[0].toUpperCase())}</span>`) + `<span class="lg">${esc(user.name)}</span>`;
      btn.title = t.title; btn.setAttribute("aria-label", t.title + ": " + user.name);
    } else {
      const name = cut && meta.uid ? t.title : t.login;
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/></svg><span class="lg">${name}</span>`;
      btn.title = name; btn.setAttribute("aria-label", name);
    }
  }
  btn.onclick = () => open();
  let toastT = 0;
  function toast(msg, action, fn) {
    mount();
    toastEl.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button type="button" class="ibtn">${esc(action)}</button>` : "") + `<button type="button" class="ibtn x" aria-label="${T().close}">✕</button>`;
    toastEl.classList.add("on");
    if (action) toastEl.querySelector(".ibtn:not(.x)").addEventListener("click", () => { toastEl.classList.remove("on"); fn && fn(); });
    toastEl.querySelector(".x").addEventListener("click", () => toastEl.classList.remove("on"));
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), action ? 20000 : msg.length > 80 ? 10000 : 5000);
  }

  let delAsk = false, restoreAsk = null, backups = null, info = "", games = null, saving = false;   // saving: Die Datei zum Herunterladen entsteht gerade, status sagt, wie weit sie ist
  let dropping = false, unsure = "";   // dropping: Das Konto wird gerade gelöscht. unsure: Bei diesem Konto kam auf das Löschen keine Antwort
  function open(msg) { mount(); info = msg || ""; if (!saving) status = ""; delAsk = false; restoreAsk = null; backups = null; renderPanel(); panel.classList.add("on"); const c = panel.querySelector(".pclose"); if (c) c.focus(); more(); }
  function more() { if (user) { loadBackups(); loadGames(); } }
  // Spielkonten aus dem HFH Client (GET /api/client/konten): 0 = „Nächster Schritt“ zeigen (17.12.2026, nach der Anmeldung wusste ein neuer Nutzer nicht weiter
  // und hielt „Export“ für den nächsten Schritt). null = unbekannt (ohne Functions, Fehler): dann ebenfalls den nächsten Schritt zeigen.
  async function loadGames() {
    try { const r = await fetch("/api/client/konten", { credentials: "same-origin" }); if (!r.ok) return; const caps = (await r.json()).caps || []; games = new Set(caps.map(c => c.region + ":" + c.game_uid)).size; } catch (e) { return; }
    if (panel.classList.contains("on") && user) renderPanel();
  }
  function close() { if (panel.querySelector("[data-c]")) return; panel.classList.remove("on"); }   // Konfliktfrage nur per Knopf beantworten
  async function loadBackups() { try { backups = (await api("backups?uid=" + user.id)).backups; } catch (e) { if (someoneElse(e)) return; backups = e; } if (panel.classList.contains("on")) renderPanel(); }
  // In einem anderen Tab hat sich jemand anders angemeldet: Das Fenster zeigt ab jetzt dieses Konto, und nichts von dem, was gerade gewählt war, passiert
  function someoneElse(e) {
    if (e.message !== "other_account") return false;
    delAsk = false; restoreAsk = backups = games = null; status = "";
    setTimeout(boot, 0); return true;
  }
  function renderPanel() {
    if (panel.querySelector("[data-c]")) return;   // die Frage (askConflict) bleibt, bis sie beantwortet ist: Auf die Antwort wartet der Abgleich
    const t = T(), loc = lang();
    let h = `<div class="pbox" role="dialog" aria-modal="true" aria-labelledby="acctT"><div class="phead"><h2 id="acctT">👤 ${t.title}</h2><button type="button" class="ibtn pclose" aria-label="${t.close}">✕</button></div>`;
    if (info) h += `<p class="pwarn">${esc(info)}</p>`;
    if (!user) {
      const mine = cut && !!meta.uid, off = navigator.onLine === false;
      h += android?.html() || "";
      if (!mine) h += `<p class="lead">${t.why}</p>`;
      if (cut) h += `<p class="pwarn" role="status">${mine ? failed(cut) : off ? t.cutOffline + " " + t.cutLogin : why(cut, t.err.db)}</p><div class="pbtns"><button type="button" class="ibtn" data-a="retry">⟳ ${t.retry}</button>${off ? "" : `<a class="ibtn" href="/status/">${t.state}</a>`}</div>`;
      else if (on === null) h += `<p class="pnote">…</p>`;
      else if (on) h += `<p><a class="dbtn" href="${API}login?back=${encodeURIComponent(backHash())}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.5 1a15.4 15.4 0 0 0-5.4 0l-.5-1a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.7 16.7a16.7 16.7 0 0 0 5 2.5l1.1-1.7a10.8 10.8 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.6 16.6 0 0 0 5-2.5c.4-4.3-.7-8-3-11.4zM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>${t.login}</a></p>`;
      else if (!isMain()) h += `<p class="pwarn">${t.other} <a href="${MAIN_SITE}#account">fly-high-hub.pages.dev</a></p>`;
      else h += `<p class="pwarn">${t.off}</p>`;
      h += `<p class="pnote">${t.what}</p><p class="pnote">${t.privacy}</p>${mine ? "" : `<p class="pnote">${t.without}</p>`}`;
    } else {
      const a = avatarUrl(user), kept = Object.values(everything()).filter(v => !tooBig(v)), n = kept.length, kb = Math.round(kept.reduce((s, v) => s + v.length, 0) / 1024);
      h += `<div class="who">${a ? `<img src="${a}" alt="" referrerpolicy="no-referrer">` : `<span class="ini">${esc((user.name || "?")[0].toUpperCase())}</span>`}<div><div>${t.hi(esc(user.name))}</div><small>${meta.t ? t.synced(new Date(meta.t).toLocaleString(loc)) : t.never} · ${t.items(n, kb)}</small></div></div>`;
      if (user.owner === true) h += '<p><a class="ibtn" href="/admin" target="_top">Admin-Dashboard ↗</a></p>';
      if (only.length) h += `<p class="pwarn">${esc(t.only([...new Set(only.map(keyName))].join(", ")))}</p>`;
      if (status || lastErr) h += `<p class="pnote st">${esc(status || failed(lastErr))}</p>`;
      h += android?.html() || "";
      if (games || !android?.html()) h += games ? `<div class="pnext has"><b>🎮 ${t.gameH(games)}</b><span class="pbtns"><a class="ibtn" href="#cc/inventory" data-a="go">${t.gameB}</a><a class="ibtn" href="/client/accounts/">${t.gameAll}</a></span></div>`
        : `<div class="pnext"><b>➡️ ${t.nextH}</b><span>${t.nextD}</span><span class="pbtns"><a class="ibtn hot" href="/client/download/">🖥️ ${t.nextB}</a><a class="ibtn" href="#scan/app" data-a="go">📱 ${t.nextApp}</a></span></div>`;
      h += `<div class="pbtns"><button type="button" class="ibtn" data-a="sync">⟳ ${t.syncNow}</button><button type="button" class="ibtn" data-a="export"${saving ? " disabled" : ""}>⬇ ${t.export}</button><label class="ibtn">⬆ ${t.import}<input type="file" accept="application/json,.json" hidden data-a="import"></label></div>`;
      h += `<p class="pnote">${t.what}</p>`;
      h += `<h3>${t.backups}</h3>`;
      if (backups === null) h += `<p class="pnote">…</p>`;
      else if (backups instanceof Error) h += `<p class="pnote">${why(backups, t.bkFail)}</p>`;
      else if (!backups.length) h += `<p class="pnote">${t.noBackups}</p>`;
      else h += `<ul class="bk">${backups.map(b => `<li><span>${esc(b.label || "#" + b.id)}<small>${new Date(b.t).toLocaleString(loc)} · ${Math.max(1, Math.round(b.size / 1024))} KB</small></span>${restoreAsk === b.id ? `<span class="ask">${t.restoreAsk}</span><button type="button" class="ibtn hot" data-a="restore2" data-id="${b.id}">${t.restore}</button><button type="button" class="ibtn" data-a="nores">${t.cancel}</button>` : `<button type="button" class="ibtn" data-a="restore" data-id="${b.id}">${t.restore}</button>`}</li>`).join("")}</ul>`;
      h += `<p class="pnote">${t.privacy}</p>`;
      h += `<div class="pfoot"><span><button type="button" class="ibtn" data-a="logout">${t.logout}</button><small>${t.logoutD}</small></span>`;
      h += dropping ? "" : delAsk ? `<span class="del"><span>${t.delAsk}</span><button type="button" class="ibtn hot" data-a="del2">${t.delYes}</button><button type="button" class="ibtn" data-a="nodel">${t.cancel}</button></span>` : `<button type="button" class="ibtn danger" data-a="del">${t.del}</button>`;
      h += `</div>`;
    }
    h += `</div>`;
    panel.innerHTML = h;
    panel.querySelector(".pclose").addEventListener("click", close);
    panel.querySelectorAll("[data-a]").forEach(b => b.addEventListener(b.tagName === "INPUT" ? "change" : "click", () => action(b.dataset.a, b)));
  }
  panel.addEventListener("click", e => { if (e.target === panel) close(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("on")) close(); });
  function backHash() { const h = location.hash; return /^#[\w\/\-.]{0,120}$/.test(h) && !/^#account/.test(h) ? h : ""; }

  async function action(a, el) {
    const t = T();
    if (a.startsWith("android-")) return android?.action(a);
    if (a === "go") { close(); return; }   // Link im Fenster (Simulator, App-Seite): Fenster zu, die Hülle wechselt die Seite
    if (a === "retry") { el.disabled = true; await restart(); renderPanel(); }
    else if (a === "sync") { status = t.syncing; renderPanel(); again(); await sync(false); status = lastErr ? "" : t.ok; renderPanel(); loadBackups(); }
    else if (a === "logout") {
      if (joined()) await Promise.race([queue(() => run(false, true)), new Promise(r => setTimeout(r, 4000))]);   // was noch fehlt, geht vorher hoch
      try { await api("logout", {}); } catch (e) { status = t.stay; renderPanel(); return; }
      android?.reset();
      user = null; status = ""; games = null; paintBtn(); renderPanel();
    }
    else if (a === "del") { delAsk = true; renderPanel(); }
    else if (a === "nodel") { delAsk = false; renderPanel(); }
    else if (a === "del2") {
      if (dropping) return; dropping = true; delAsk = false; status = ""; info = t.deleting; renderPanel();
      // Der Reihe nach mit dem Abgleich, sonst lädt dieser Browser währenddessen noch etwas hoch. Kommt keine klare Antwort, wird nachgesehen:
      // Beim Löschen verschwindet die Anmeldung im selben Zug wie alles andere, also heißt angemeldet, dass noch alles da ist. Abgemeldet heißt nach
      // einem Versuch ohne Antwort nur: wahrscheinlich gelöscht, denn abmelden kann man sich auch in einem anderen Tab.
      const uid = user.id; let e = null;
      const now = await queue(() => api("delete", { confirm: "DELETE", uid })).then(() => "deleted", x => { e = x;
        if (x.status === 429 || x.message === "other_account") return "delFail";   // angemeldet, also ist noch alles da
        if (x.status === 401) return unsure === uid ? "delMaybe" : "delOut";
        if (x.data && x.data.limit || x.message === "off") return unsure === uid ? "delUnsure" : "delFail";   // diesmal ist nichts passiert
        return api("me", undefined, { method: "GET" }).then(r => r.user ? "delFail" : r.on ? "delMaybe" : "delUnsure", () => "delUnsure"); });
      dropping = false; unsure = now === "delUnsure" ? uid : ""; if (e && someoneElse(e)) { info = ""; return; }
      const gone = now === "deleted" || now === "delMaybe";
      if (gone) { android?.reset(true); meta = { line: line() }; saveMeta(); }
      if (gone || now === "delOut") { user = null; status = ""; games = null; }
      info = T()[now] + (now === "delFail" ? " " + why(e, T().later) : ""); paintBtn(); renderPanel();
    }
    else if (a === "export") {
      if (/FlyHighHubApp\//.test(navigator.userAgent)) { status = T().exportApp; return renderPanel(); }   // ihr Fenster nimmt keine Downloads an, der Browser schon
      if (saving) return; saving = true;
      const say = (n, all) => { status = T().exporting(n, all); const p = panel.querySelector(".st"); if (p) p.textContent = status; };   // nur die Zeile, das Fenster bleibt bedienbar
      say(); renderPanel();
      const e = await saveAll(user.id, say).then(() => null, x => x); saving = false; if (e && someoneElse(e)) return;
      status = e ? T().exportFail + " " + why(e, T().later) : T().exported;
      if (panel.classList.contains("on")) renderPanel(); else toast(status);
    }
    else if (a === "restore") { restoreAsk = +el.dataset.id; renderPanel(); }
    else if (a === "nores") { restoreAsk = null; renderPanel(); }
    else if (a === "restore2") {
      restoreAsk = null;
      try {
        const b = await api(`backup?id=${+el.dataset.id}&uid=${user.id}`);
        await applyData(b.data, t.bkRestore);
        info = T().restored;
      } catch (e) { if (someoneElse(e)) return; info = why(e, t.fail); }
      renderPanel(); loadBackups();
    }
    else if (a === "import") {
      const f = el.files && el.files[0]; if (!f) return;
      let d = null; try { d = JSON.parse(await f.text()); } catch (e) { d = null; }
      if (!d || d.format !== "fly-high-hub-account" || !d.data || typeof d.data !== "object") { info = t.importBad; renderPanel(); return; }
      const data = {}; for (const k in d.data) if (tracked(k) && typeof d.data[k] === "string") data[k] = d.data[k];
      try { await applyData(data, t.bkImport); info = T().importOk(Object.keys(data).length); } catch (e) { if (someoneElse(e)) return; info = why(e, t.fail); }
      renderPanel();
    }
  }
  // Alles zum Konto in eine Datei (23.12.2026). Zusammen können das über 100 MB sein, zu viel für eine Antwort: Der Server gibt es
  // stückweise heraus (functions/api/acct, exportAll), hier kommt es zusammen. Fehlt am Ende etwas, gibt es keine Datei, denn eine halbe
  // sähe aus wie eine ganze.
  async function saveAll(uid, say) {
    const get = async (q, as) => {   // drei Versuche, das Netz am Handy wackelt
      for (let n = 1; ; n++) try {
        const r = await fetch(API + "export?uid=" + uid + "&" + q, { credentials: "same-origin", cache: "no-store" });
        if (r.ok) return await r[as]();
        const data = await r.json().catch(() => null); throw Object.assign(new Error(data && data.error || "http_" + r.status), { status: r.status, data });
      } catch (e) { if (n > 2 || e.status < 500 || e.data && e.data.limit) throw e; await new Promise(ok => setTimeout(ok, n * 1000)); }
    };
    const { pages, files, ...all } = await get("list=1", "json"), total = pages.length + files.reduce((sum, f) => sum + f.parts, 0); let n = 0;
    for (const [t, a, b] of pages) {
      const { rows } = await get(`t=${t}&a=${a}&b=${b}`, "json"); say(++n, total);
      if (t === "data") for (const r of rows) all.data[r.k] = r.v; else for (const r of rows) all.tables[t].push(r);
    }
    const out = [JSON.stringify(all, null, 1).slice(0, -2), ',\n "files": ['];
    for (const [i, { name, type, parts }] of files.entries()) {
      const got = []; let data;
      try { for (let j = 0; j < parts; j++) { got.push(await get(`f=${encodeURIComponent(name)}&n=${j}`, "text")); say(++n, total); } } catch (e) { if (e.status !== 404) throw e; got.length = 0; }
      const text = got.join("");
      if (!text) data = "";   // inzwischen gelöscht oder vom Client ersetzt
      else if (type === "application/json") data = P(text) === undefined ? JSON.stringify(text) : text;
      else {   // Bilder und Gepacktes kommen als Hex-Text und stehen als data:-Adresse in der Datei
        const bytes = Uint8Array.from({ length: text.length / 2 }, (_, k) => parseInt(text.substr(k * 2, 2), 16));
        data = JSON.stringify(await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(new Blob([bytes], { type })); }));
      }
      out.push((i ? "," : "") + "\n  " + JSON.stringify({ name, type, ...(data ? {} : { gone: true }) }).slice(0, -1), data ? ',"data":' : "", data, "}");
    }
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([...out, "\n ]\n}"], { type: "application/json" }));
    a.href = url; a.download = `fly-high-hub-account-${all.exported.slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  // Datenstand einspielen (Sicherung zurückholen / Datei laden): jetzigen Stand vorher sichern (nur mit Konto), dann abgleichen
  async function applyData(data, label) {
    if (user) await backup(label, everything(), user.id);
    const keys = Object.keys(data).filter(k => tracked(k) && ls.get(k) !== data[k] && ls.set(k, data[k])); for (const k of keys) touched[k] = Date.now();
    if (user) { again(); await sync(true); }
    emit(keys, true);
  }

  // Konflikt-Fenster beim ersten Login: Antwort "acc" oder "dev". other: Die Daten hier gehören einem anderen Konto
  function askConflict(keys, other) {
    return new Promise(res => {
      mount();
      const t = T(), names = [...new Set(keys.map(keyName))];
      panel.innerHTML = `<div class="pbox" role="dialog" aria-modal="true" aria-labelledby="acctC"><div class="phead"><h2 id="acctC">👤 ${other ? t.otherT : t.confT}</h2></div>
        <p>${other ? t.otherD : t.confD(keys.length)}</p><ul class="cf">${names.map(n => `<li>${esc(n)}</li>`).join("")}</ul><p class="pnote">${other ? t.otherNote : t.confNote}</p>
        <div class="pbtns"><button type="button" class="ibtn pdone" data-c="acc">${other ? t.otherAcc : t.keepAcc}</button><button type="button" class="ibtn" data-c="dev">${other ? t.otherDev : t.keepDev}</button></div></div>`;
      panel.classList.add("on");
      panel.querySelectorAll("[data-c]").forEach(b => b.addEventListener("click", () => { panel.classList.remove("on"); panel.innerHTML = ""; res(b.dataset.c); }));
    });
  }

  // ---------- Start ----------
  const tile = lite.tile || (() => ""); let me = lite.me;   // hub/login.js hat gerade eben schon gefragt
  async function boot() {
    try {
      const r = me || await api("me", undefined, { method: "GET" }); me = null;
      on = !!r.on; user = r.user || null; cut = null;
    } catch (e) { on = false; user = null; cut = !e.status || e.status >= 500 ? e : null; }
    if (user && asked.id !== user.id) asked = { id: user.id, answer: "", saved: {} };
    if (user) lite.follow?.();   // gerade erst angemeldet: ab jetzt zählt auch hier, was die Apps kennen
    seen = undefined; paintBtn(); if (panel.classList.contains("on")) { renderPanel(); more(); }
    if (!user) return;
    await sync(true); if (user && panel.classList.contains("on")) loadBackups();   // beim ersten Mal legt er selbst eine an
  }
  // Kam beim Start keine Antwort (cut), wird er wiederholt. Klappt es dann, erfährt es auch die Android-App: Vielleicht wartet dort etwas aufs Konto.
  let starting;
  const restart = () => starting || (starting = boot().then(() => { if (!cut) android?.again?.(); }).finally(() => { starting = null; }));
  const startedLoggedIn = !!meta.uid;
  const booted = starting = boot().finally(() => { starting = null; });
  const android = window.createAndroidSync?.({
    user: () => user, ready: booted, open, de: () => lang() === "de",
    render: () => { if (panel.classList.contains("on")) renderPanel(); },
    saved: (active, sourceTime) => {
      try { localStorage.setItem("hfh:konto:active", JSON.stringify({...active, sourceTime})); } catch {}
      toast(lang() === "de" ? "Android-Mitschnitt im Hub gespeichert" : "Android capture saved to the Hub");
      loadGames();
      window.dispatchEvent(new CustomEvent("android-saved", {detail:{active, sourceTime}}));
    }
  });
  // Die Hülle wartet nur, wenn das Gerät schon angemeldet war (höchstens 2,5 s); sonst sofort weiter
  const ready = startedLoggedIn ? Promise.race([booted, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();

  // Login-Rückmeldung (#account?login=…) und #account öffnen das Fenster
  function checkHash(h) {
    const m = /^#account(?:\?login=(\w+))?/.exec(h || location.hash); if (!m) return false;
    booted.then(() => open(m[1] === "limit" ? limit() : m[1] && T().err[m[1]]));
    return true;
  }

  // Änderungen laufend hochladen (Apps im Rahmen schreiben in denselben localStorage)
  const visible = () => document.visibilityState === "visible", may = () => visible() && joined() && Date.now() >= pause;
  let pushT = 0;
  const soon = ms => { clearTimeout(pushT); pushT = setTimeout(() => { if (may()) queue(() => run(false, false)); }, ms); };
  // In einem anderen Tab hat sich jemand anders angemeldet: Was die Apps hier zeigen, gehört noch dem vorigen Konto. Das merkt sonst erst die nächste Anfrage
  const foreign = () => { load(); return strange() || !!user && !!meta.uid && meta.uid !== user.id; };
  addEventListener("storage", e => {
    peers(); if (e.key && !e.key.indexOf(WAY + ":")) return;   // die Blätter der anderen Fenster lesen, bevor hub/login.js die Meldung über ihren Stand hört
    if (e.key === STATE && foreign()) emit(stale(), true);
    if (e.key === META && !user) return void booted.then(() => user || restart());   // in einem anderen Tab hat sich jemand angemeldet
    if (!e.key || !tracked(e.key)) return;
    touched[e.key] = Date.now(); soon(1500);
  });
  lite.mend = mend; mend();
  setInterval(() => {
    if (may()) { if (waiting().length || changes().length) queue(() => run(false, false)); } else if (visible() && user && !valid(meta) && Date.now() >= pause) sync(true);   // ein Wechsel, der mittendrin abgebrochen ist
  }, 5000);
  setInterval(() => { if (!visible()) return; if (!user) return void (cut && restart()); if (!joined() || Date.now() >= pause) sync(false); }, 90000);
  document.addEventListener("visibilitychange", () => {
    if (!visible()) return leave();
    again(); if (foreign()) emit(stale(), true); settled().then(() => { if (known() || foreign()) emit(stale(), true); });   // die Apps zeigen noch einen früheren Stand
    if (user) setTimeout(() => sync(true), 50); else if (cut) restart();   // erst, wenn auch der vorige Tab alles gespeichert hat: Das tut er in diesem Augenblick
  });
  addEventListener("pagehide", () => { if (visible()) leave(); });   // ein Tab im Hintergrund weiß vielleicht noch nicht, was der vordere eben gespeichert hat
  addEventListener("online", () => { again(); if (user) sync(false); else if (cut) restart(); });
  let lastLang = null;
  setInterval(() => { const l = lang(); if (l !== lastLang) { lastLang = l; if (on !== null) paintBtn(); if (panel.classList.contains("on")) renderPanel(); } }, 1000);

  // Für die Übersicht „Ich“ (hub/shell.js): wer angemeldet ist, sonst was die Anmeldung bringt. "" = hier gibt es keine Konten (Vorschau)
  function card() {
    const t = T(), a = user && avatarUrl(user); if (!on && !cut) return "";
    if (!user) return tile(cut && meta.uid ? t.title : t.login, cut ? away(cut) : t.whyS);
    return tile(esc(user.name), meta.t ? t.synced(new Date(meta.t).toLocaleString(lang())) : t.never, a && `<img src="${a}" alt="" referrerpolicy="no-referrer">`);
  }
  window.HFHAccount = { android, ready, open, close, card, checkHash, sync: () => { again(); return sync(false); }, get user() { return user; }, get on() { return on; }, _tracked: tracked, _hash: hash, _still: still, _mine: (b, x, y) => mine.m(b, x, y, { mine: true, at: new Map(), hit() {} }),
    _fuse: (was, here, acct, newer) => fuse(Object.fromEntries(Object.keys(here).map(k => [k, was ? was[k] ? mark(k, was[k])[2] : null : undefined])), here, acct, newer) };
})();
