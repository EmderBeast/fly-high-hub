// Alarm für den Hub (23.12.2026, Emders Wunsch): schaut von außen nach, ob alles antwortet, und meldet einen Ausfall als GitHub-Issue.
// Ohne Discord und ohne eigenen Server, denn die könnten gerade selbst ausgefallen sein. Läuft in .github/workflows/status.yml, Erklärung: README.md.
//   node tools/status/check.mjs               prüfen und melden
//   node tools/status/check.mjs --nur-sehen   prüfen und zeigen, auf GitHub nichts lesen und nichts ändern
//   PROBE=true                                vorher ein Probealarm: ein Issue anlegen und gleich wieder schließen
// Regeln: ein Issue je Ausfall. Gemeldet wird erst nach mehreren Blicken mit Pause dazwischen, geschlossen nach zweien. Ein Blick, bei dem etwas unklar bleibt,
// zählt für diesen Teil nicht mit: weder dafür noch dagegen.
// War etwas zwischen zwei Läufen wieder da und ist jetzt erneut weg, steht das im Verlauf des Hubs: das alte Issue endet, ein neues entsteht.
// Das Gedächtnis sind die Issues selbst: eine unsichtbare Zeile im Text sagt, wozu sie gehören. Es zählen nur Issues, die GitHub Actions angelegt hat.
// Ende-Code 0 = geprüft (auch wenn etwas ausgefallen ist, dafür gibt es das Issue), 1 = Prüfen oder Melden ging nicht.
// Das Protokoll ist öffentlich: hier stehen nur eigene Wörter, nie die Meldung eines Fehlers und nie die Adresse des Downloads.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const MIN = 60e3, HOUR = 36e5, UA = "fly-high-hub-status", BOT = "github-actions[bot]";
const LOOKS = 3, SURE = 2;        // so oft muss etwas fehlen, bis es gemeldet wird; so oft da sein, bis es als behoben gilt
const BOT_WAIT = 12, LIMIT = 20;  // in Pausen (30 Sekunden). Der Bot muss über 6 Minuten fehlen: War die Datenbank weg, kommt sein nächstes Zeichen erst nach bis zu 5.
                                  // Nach 10 Minuten ist Schluss, auch wenn dann noch etwas offen ist: das sieht der nächste Lauf
const OWN_MIN = 6 * MIN;          // ein Neustart ist kein Ausfall: der Bot muss zweimal nichts erreicht haben (er meldet alle 5 Minuten)
const NEW_MAX = 5;                // höchstens so viele neue Issues je Lauf
const SHIP = "Cloudflare Pages", SHIP_APP = "cloudflare-workers-and-pages";   // so heißt das Ergebnis einer Veröffentlichung am Commit
const SHIP_MAX = 20, SHIP_WAIT = 6;   // länger als 20 Minuten dauert keine, normal sind 30 bis 90 Sekunden. Auf eine, die gerade läuft, wartet der Alarm sechs Pausen
const SHIP_NOT = /\[(ci[ -]skip|skip[ -]ci|cf-pages-skip)\]/i, SHIP_OFF = ["cancelled", "skipped", "neutral"];   // steht das irgendwo in der Nachricht, veröffentlicht Cloudflare nichts und schreibt auch nichts

// Wie die Hauptseiten zu erkennen sind. Fehlt eine, liefert Cloudflare eine andere Seite: darum der Titel und nicht nur „200“
export const PAGES = { start: ["/", "Fly High Hub", "Startseite"], cc: ["/cc/", "HFH CC-Simulator", "CC-Seite"], peak: ["/peak/", "Peak Challenge", "Peak-Seite"], wiki: ["/wiki/", "HFH Wiki", "Wiki"] };
const DATA = "/discord/tabs.json";   // eine Datendatei, die jede Seite des Hubs lädt. Darin stehen auch die Namen der Erklärvideos

// id: [Titel, Satz beim Ende]
export const TEXT = {
  hub: ["Hub antwortet nicht", "Der Hub antwortet wieder."], cc: ["CC-Seite antwortet nicht", "Die CC-Seite antwortet wieder."], peak: ["Peak-Seite antwortet nicht", "Die Peak-Seite antwortet wieder."],
  wiki: ["Wiki antwortet nicht", "Das Wiki antwortet wieder."], data: ["Datendateien laden nicht", "Die Datendateien laden wieder."], video: ["Videos laden nicht", "Die Videos laden wieder."],
  api: ["Dienste des Hubs antworten nicht", "Die Dienste des Hubs antworten wieder."], login: ["Anmeldung antwortet nicht", "Die Anmeldung antwortet wieder."], client: ["Download des Clients antwortet nicht", "Der Download des Clients antwortet wieder."],
  ship: ["Letzte Änderung ist nicht online", "Die letzte Änderung ist jetzt online."],
  db: ["Datenbank antwortet nicht", "Die Datenbank antwortet wieder."], chat: ["Web-Chat antwortet nicht", "Der Web-Chat antwortet wieder."], bot: ["Discord-Bot antwortet nicht", "Der Discord-Bot antwortet wieder."],
  ...Object.fromEntries([1, 2].map(n => ["own_" + n, [`Etwas, das nur Emder sieht (Nr. ${n}), antwortet nicht`, `Was nur Emder sieht (Nr. ${n}), antwortet wieder.`]])),   // was es ist, sagt der Hub hier nicht: /status/, angemeldet
  full: ["Datenbank ist fast voll", "Die Datenbank hat wieder Platz."], near: ["Datenbank ist fast am Tageslimit", "Das Tageslimit der Datenbank hat neu begonnen."], sim: ["Simulator-Version ist nicht überall gleich", "Die Simulator-Version ist wieder überall gleich."], err: ["Dienste melden viele Fehler", "Die Dienste melden kaum noch Fehler."],
  probe: ["Probealarm", "Probe beendet."]
};
const IDS = Object.keys(TEXT).filter(id => id !== "probe");

// ---------- ein Blick auf den Hub ----------
/** Holt eine Adresse. → {no: kurzer Grund} oder {text, size, type}. Liest höchstens `limit` Zeichen: CC und Peak sind mehrere MB groß. */
async function ask(s, url, limit = 0, method = limit ? "GET" : "HEAD", more = {}) {
  try {
    const r = await fetch(url, { method, signal: AbortSignal.timeout(s.wait), headers: { "user-agent": UA, "cache-control": "no-cache", ...more } });
    if (r.status !== 200 && !(more.range && r.status === 206)) { if (r.body) r.body.cancel().catch(() => null); return { no: "Antwort " + r.status, status: r.status }; }
    let text = "";
    if (r.body) {
      const rd = r.body.getReader(), dec = new TextDecoder();
      while (text.length < limit) { const { done, value } = await rd.read(); if (done) break; text += dec.decode(value, { stream: true }); }
      rd.cancel().catch(() => null);
    }
    return { text, size: Number(r.headers.get("content-length")) || 0, type: r.headers.get("content-type") || "" };
  } catch (e) { return { no: e && e.name === "TimeoutError" ? `keine Antwort nach ${Math.round(s.wait / 1000)} Sekunden` : "keine Verbindung" }; }
}
const readJson = a => { try { return a.no ? null : JSON.parse(a.text); } catch (e) { return null; } };
export const downloadLink = html => { const tag = (/<a\b[^>]*\bid="dl"[^>]*>/.exec(html || "") || [""])[0], m = /\bhref="(https?:\/\/[^"\s]+)"/.exec(tag); return m ? m[1].replace(/&amp;/g, "&") : ""; };

const OFF = { state: "ok", why: "", off: true };   // mit Absicht abgeschaltet, oder niemand meldet es mehr: kein Ausfall, und ein gemeldeter ist damit vorbei
/** Alles einmal ansehen. → {id: {state: "ok"|"down"|"unknown", why, since}}. log: nur bei Teilen mit eigenem Verlauf */
async function look(s, now) {
  const out = Object.fromEntries(IDS.map(id => [id, { state: "unknown", why: "" }])), set = (id, no, since) => { out[id] = { state: no ? "down" : "ok", why: no || "", since }; };
  const page = async ([path, title]) => { const a = await ask(s, s.hub + path, 65536); return a.no || (!/html/.test(a.type) || !new RegExp("<title>[^<]*" + title).test(a.text) ? "unerwarteter Inhalt" : ""); };
  const names = Object.keys(PAGES), seen = {};
  await Promise.all([
    (async () => { out.ship = await s.shipped(now); })(),
    ...names.map(async n => { seen[n] = await page(PAGES[n]); }),
    (async () => {
      const a = await ask(s, s.hub + DATA, 2e6), j = readJson(a); seen.data = a.no || (j && j.tabs ? "" : "unerwarteter Inhalt"); if (seen.data) return;
      const one = Object.values(j.tabs).find(t => t && /^[\w.-]+$/.test(t.vid || "")); if (!one) return;
      const v = await ask(s, `${s.hub}/wiki/vid/${one.vid}-f.mp4`); set("video", v.no || (/^video\//.test(v.type) && (!v.size || v.size > 1e5) ? "" : "unerwarteter Inhalt"));
    })(),
    (async () => {
      const a = await ask(s, s.hub + "/client/download/", 1e6); if (a.no) return set("client", "Download-Seite: " + a.no);
      const url = downloadLink(a.text); if (!url) return set("client", "Download-Seite: kein Link gefunden");
      let f = await ask(s, url); if ([400, 403, 405, 501].includes(f.status)) f = await ask(s, url, 1, "GET", { range: "bytes=0-0" });   // manche Server lehnen HEAD ab
      set("client", f.no ? "Datei: " + f.no : "");
    })(),
    (async () => { const a = await ask(s, s.hub + "/api/acct/me", 1e5), j = readJson(a); if (j && j.on === false && j.off === true) out.login = OFF; else set("login", a.no || (j && j.on === true ? "" : "unerwarteter Inhalt")); })(),
    (async () => {
      const a = await ask(s, s.hub + "/api/status", 1e6), j = readJson(a); if (a.no || !j || !Array.isArray(j.parts) || !j.parts.length) return set("api", a.no || "unerwarteter Inhalt");
      const list = x => (Array.isArray(x) ? x : []).filter(o => o && typeof o === "object"), own = list(j.own).map((p, i) => ({ ...p, id: "own_" + (i + 1) }));
      set("api", ""); for (const p of [...list(j.parts), ...own]) judge(p, out, now);
      out.log = [...list(j.log), ...own.flatMap(p => list(p.log).map(o => ({ ...o, part: p.id, state: "down" })))];
    })()
  ]);

  // Eine Ursache, eine Meldung: was nur die Folge von etwas anderem ist, bleibt unklar
  const gone = [...names, "data"].filter(n => seen[n]), all = seen.start || gone.length >= 3, blind = (...ids) => { for (const id of ids) out[id] = { state: "unknown", why: "" }; };
  if (all) { blind(...IDS); const NAME = n => (PAGES[n] || [0, 0, "Datendateien"])[2]; set("hub", gone.map(n => `${NAME(n)}: ${seen[n]}`).join(", ")); return out; }
  set("hub", ""); for (const n of ["cc", "peak", "wiki", "data"]) set(n, seen[n]);
  if (out.api.state === "down") blind("login", "db", "chat", "bot", "own_1", "own_2", "full", "near", "sim", "err");
  if (out.db.state === "down") blind("login");
  return out;
}

/** Was /api/status über einen Teil sagt. Übernommen werden nur bekannte Codes und Zahlen, nie Text: der stünde sonst öffentlich im Issue. */
function judge(p, out, now) {
  const past = t => Number.isFinite(t) && t > now - 400 * 24 * HOUR ? Math.min(t, now) : null;   // die Uhren gehen nicht ganz gleich, und Unsinn darf den Alarm nicht aufhalten
  const from = past(p.since), since = from ?? past(p.at) ?? now, set = (id, why, at = since) => { out[id] = { state: why ? "down" : "ok", why, since: why ? at : undefined }; };
  if (p.id === "db") {
    // Das Tageslimit (chat-api/quota.js) beginnt um 0 Uhr UTC neu. Der Hub schickt die Zeit mit
    const until = Number.isFinite(p.until) && p.until > now && p.until <= now + 25 * HOUR ? clock(p.until) : "", again = until ? ` erst ab ${until} Uhr wieder` : " heute nicht mehr";
    const GONE = { readonly: "Lesen geht, Speichern nicht", limit: `Das Tageslimit ist erreicht, Anmelden, Speichern und Community gehen${again}`, limit_w: `Das Tageslimit fürs Speichern ist erreicht, Speichern geht${again}` };
    if (p.state === "down") set("db", GONE[p.code] || "Anmelden, Speichern und Community gehen nicht"); else if (p.state !== "unknown") set("db", "");
    // Schwankt der Wert um die Grenze, soll nicht jedes Mal ein Issue auf- und zugehen: beendet ist es erst mit etwas Abstand
    if (p.code === "full" || p.pct >= 80) set("full", Number.isFinite(p.pct) ? `zu ${Math.round(p.pct)} Prozent belegt` : "mindestens 80 Prozent belegt"); else if (Number.isFinite(p.pct) && p.pct < 78) set("full", "");
    if (p.code === "near") set("near", `mindestens 70 Prozent sind verbraucht. Ist es erreicht, gehen Anmelden, Speichern und Community bis ${until ? until + " Uhr" : "zum nächsten Tag"} nicht. Was am meisten braucht, steht auf der Statusseite, wenn du angemeldet bist`); else if (p.state === "ok" || p.state === "warn") set("near", "");
  }
  if (p.id === "chat") { if (p.code === "off") out.chat = OFF; else if (p.code === "ok" || p.code === "no_key") set("chat", p.code === "ok" ? "" : "nimmt keine Fragen an"); }   // ohne Datenbank ist es eine Folge
  if (p.id === "bot" && (p.code === "ok" || p.code === "silent")) set("bot", p.code === "ok" ? "" : "kein Lebenszeichen seit mindestens 12 Minuten");
  if (p.id === "own_1" || p.id === "own_2") {
    if (p.state === "none") out[p.id] = OFF; else if (p.state === "ok") set(p.id, ""); else if (p.state === "down" && from !== null && now - from >= OWN_MIN) set(p.id, "Näheres steht auf der Statusseite, wenn du angemeldet bist");
  }
  if (p.id === "sim" && p.state !== "unknown") set("sim", p.code === "differs" ? "Kern, CC-Seite, Peak-Seite und Bot haben nicht dieselbe Version" : "");
  if (p.id === "err") { if (p.code === "many") set("err", Number.isFinite(p.n) ? `${Math.round(p.n)} in den letzten 24 Stunden` : "mehr als sonst in den letzten 24 Stunden"); else if (Number.isFinite(p.n) && p.n < 10) set("err", ""); }
}

/** Wann der gemeldete Ausfall x laut Verlauf (dem eigenen des Teils oder dem des Hubs) endete, spätestens `until`. 0 = steht dort nicht. Danach kann es weitere gegeben haben, darum
 *  das früheste Ende. Nur Fehlerzahl und Füllstand schwanken um ihre Grenze: das zählt als ein Ausfall, dort ist es das letzte. */
const SWAYS = ["err", "full"];
function ended(x, log, until) {
  const hint = ["full", "near"].includes(x.id), part = hint ? "db" : x.id, state = hint || ["sim", "err"].includes(x.id) ? "warn" : "down";   // zwei verschiedene Hinweise zur Datenbank: hier zählt auch der Code
  const ends = (log || []).filter(o => o && o.part === part && o.state === state && (!hint || o.code === x.id) && Number.isFinite(o.to) && o.to > x.since && o.to <= until).map(o => o.to);
  return !ends.length ? 0 : SWAYS.includes(x.id) ? Math.max(...ends) : Math.min(...ends);
}
/** Ist das, was jetzt fehlt, schon ein neuer Ausfall? → Ende des gemeldeten. 0 = derselbe, oder niemand weiß es (kein Verlauf).
 *  Beim Bot ist der Beginn sein letztes Zeichen: ein späteres beweist, dass er dazwischen da war, auch wenn im Verlauf nichts steht. */
function over(x, look) {
  const p = look[x.id]; if (!p || p.state !== "down") return 0;
  const end = ended(x, p.log || look.log, p.since) || (x.id === "bot" && p.since > x.since ? p.since : 0);
  return SWAYS.includes(x.id) && p.since - end < 24 * HOUR ? 0 : end;   // was schwankt, muss einen Tag lang gut gewesen sein
}

// ---------- GitHub ----------
const MARK = /<!-- hub-status:(\w+) seit=(\d+)( ende=\d+)? -->/;
const day = t => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", year: "numeric" }).format(t);
const clock = t => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" }).format(t);
const when = t => `${day(t)}, ${clock(t)} Uhr`;
export function duration(ms) {
  const m = Math.max(1, Math.round(ms / MIN)), h = Math.floor(m / 60), n = (x, one, many) => `${x} ${x === 1 ? one : many}`;
  if (m < 60) return n(m, "Minute", "Minuten");
  return h < 48 ? n(h, "Stunde", "Stunden") + (m % 60 ? " " + n(m % 60, "Minute", "Minuten") : "") : n(Math.round(h / 24), "Tag", "Tage");
}

function github(s, sleep) {
  const call = async (method, path, body) => {
    const r = await fetch(`${s.api}/repos/${s.repo}${path}`, { method, signal: AbortSignal.timeout(20e3), headers: { authorization: "Bearer " + s.token, accept: "application/vnd.github+json", "content-type": "application/json", "user-agent": UA }, body: body && JSON.stringify(body) }).catch(() => null);
    if (!r || !r.ok) throw Object.assign(new Error(`GitHub ${method} ${path.split("?")[0]}: ${r ? "Antwort " + r.status : "keine Verbindung"}`), { own: true, again: !r || r.status >= 500 || r.status === 429 });
    return r.json();
  };
  const often = async (...a) => { for (let i = 1; ; i++) try { return await call(...a); } catch (e) { if (!e.again || i >= 3) throw e; await sleep(s.pause / 3); } };   // nur für das, was man gefahrlos wiederholen kann

  /** Eigene Issues, deren Ausfall noch nicht beendet ist. Auch von Hand geschlossene: für die kommt kein zweites. */
  async function mine() {
    const all = new Map();
    // In der Liste stehen auch alle Pull Requests. Bei den geschlossenen fragt er darum nur nach denen, die GitHub Actions angelegt hat
    for (const [q, pages] of [["state=open", 10], [`state=closed&creator=${encodeURIComponent(BOT)}&sort=updated&direction=desc`, 2]]) for (let page = 1; page <= pages; page++) {
      const list = await often("GET", `/issues?${q}&per_page=100&page=${page}`);
      for (const x of list) {
        const m = !x.pull_request && x.user && x.user.login === BOT && MARK.exec(x.body || "");   // den Text kann jeder nachmachen, den Absender nicht
        if (m && !m[3] && TEXT[m[1]]) all.set(x.number, { n: x.number, id: m[1], since: Number(m[2]), open: x.state === "open", body: x.body });
      }
      if (list.length < 100) break;
    }
    return [...all.values()];
  }
  /** Genau ein Issue: Kommt keine Antwort, sieht der nächste Versuch erst nach, ob es doch angelegt wurde. */
  async function create(id, x, now) {
    const title = "Status: " + TEXT[id][0], since = Math.floor(x.since || now), body = (id === "probe" ? ["Das ist eine Probe. Es ist nichts ausgefallen, und dieses Issue schließt sich gleich von selbst."] : [
      `**${TEXT[id][0]}.** Grund: ${x.why}.`, "",
      ...(x.since ? [`- Seit: ${when(since)}`] : []), `- Bemerkt: ${when(now)}, mehrmals geprüft`, `- Aktueller Stand: ${s.hub}/status/`, "",
      "Sobald wieder alles in Ordnung ist, kommt hier ein Kommentar mit der Dauer, und das Issue schließt sich von selbst. Schließt du es vorher, gibt es für diesen Ausfall kein neues."
    ]).concat("", "@" + s.who, "", `<!-- hub-status:${id} seit=${since} -->`).join("\n");
    for (let i = 1; ; i++) try {
      const made = await call("POST", "/issues", { title, body, assignees: [s.who] });
      return { n: made.number, id, since, open: true, body, mail: (made.assignees || []).some(a => String(a.login).toLowerCase() === s.who.toLowerCase()) };
    } catch (e) {
      if (!e.again || i >= 3) throw e;
      await sleep(s.pause / 3); const there = (await mine()).find(y => y.id === id && y.open); if (there) return { ...there, mail: true };
    }
  }
  /** Erst schließen und das Ende festhalten, dann der Kommentar: so kommt er auch nach einem Abbruch nie zweimal. */
  async function finish(x, now, end = now, what = TEXT[x.id][1]) {
    const ende = Math.max(x.since, Math.floor(end)), took = duration(ende - x.since), body = x.body.replace(MARK, `<!-- hub-status:${x.id} seit=${x.since} ende=${ende} -->`);
    if (!x.open) return often("PATCH", `/issues/${x.n}`, { body });   // von Hand geschlossen: nur merken, dass es vorbei ist
    await often("PATCH", `/issues/${x.n}`, { state: "closed", state_reason: "completed", body: x.id === "probe" ? body : body.replace("\n\n@", `\n\nBeendet: ${when(ende)}, Dauer: etwa ${took}.\n\n@`) });
    await call("POST", `/issues/${x.n}/comments`, { body: x.id === "probe" ? TEXT.probe[1] : `${what} Dauer: etwa ${took} (${when(x.since)} bis ${day(x.since) === day(ende) ? clock(ende) + " Uhr" : when(ende)}).` }).catch(() => null);   // die Dauer steht auch im Issue selbst
    return took;
  }
  /** Ist die letzte Änderung am Hub online? Cloudflare veröffentlicht alles, was auf den Hauptzweig kommt, und schreibt das Ergebnis an den Commit. Scheitert es, merkt es sonst
   *  niemand: Der Hub antwortet weiter, nur mit dem alten Stand. Der Blick geht vom Neuesten zurück bis zu dem, das online ist. Ist schon ein Ausfall gemeldet (seit `from`), dann
   *  bis vor dessen Beginn: Vorbei ist er erst, wenn etwas gelang, das nicht älter ist. Gezählt wird ab dem Hochladen, denn Veröffentlichungen überschneiden sich. */
  async function shipped(now, from) {
    const all = []; let busy = false;
    for (const { after: sha, timestamp } of await often("GET", "/activity?ref=refs/heads/main&per_page=30")) {
      const pushed = Date.parse(timestamp), { check_runs } = await often("GET", `/commits/${sha}/check-runs?check_name=${encodeURIComponent(SHIP)}&filter=all`), each = new Map();
      // Jede Veröffentlichung (external_id) hinterlässt ein „läuft“, das so stehen bleibt, und das Ergebnis als neuen Eintrag. Eine Wiederholung von Hand ist noch eine am selben Commit.
      // Gelang eine davon, ist er online, sonst zählt die letzte. Was älter ist als das Hochladen, stammt von früher: Jemand hat den Hauptzweig zurückgesetzt
      for (const r of check_runs.sort((a, b) => a.id - b.id)) if (r.app && r.app.slug === SHIP_APP && Date.parse(r.started_at) > pushed - MIN) each.set(r.external_id, r);
      const runs = [...each.values()].filter(r => !SHIP_OFF.includes(r.conclusion)), x = runs.find(r => r.conclusion === "success") || runs.at(-1);
      // Ganz vorn ist es Absicht. Sonst ist es nur ein Zitat, ein Revert oder der Rest eines zusammengefassten Commits: Cloudflare lässt auch den aus (so bei #378 und #524), und dann fehlt die Änderung
      const hit = each.size ? null : SHIP_NOT.exec((await often("GET", "/git/commits/" + sha)).message.trim()), mark = hit && hit[0]; if (!x && (each.size || hit && !hit.index)) continue;
      const done = !!x && x.status === "completed", good = done && x.conclusion === "success";
      if (!done && now - Date.parse(x ? x.started_at : timestamp) < SHIP_MAX * MIN) { busy = busy || !all.length; continue; }   // wird eine ältere wiederholt, ändert das am Neuesten nichts
      all.push({ pushed, end: done ? Date.parse(x.completed_at) : 0, good, done, mark, sha: sha.slice(0, 8) }); if (good && !(pushed >= from)) break;
    }
    const k = all.findIndex(x => x.good), live = all[k], behind = k < 0 ? all : all.slice(0, k), since = behind.length ? behind.at(-1).pushed : Infinity;
    const tried = behind.filter(x => !x.mark), n = tried.length;   // Ausgelassenes kam nie an die Reihe: Es hält nichts auf
    // Wann der gemeldete Ausfall endete: als etwas gelang und bis dahin nichts Neueres gescheitert war. Sonst fehlt weiter die letzte Änderung, und es ist derselbe Ausfall
    const log = all.filter((x, i) => x.good && x.pushed >= from && !all.slice(0, i).some(y => !y.good && y.pushed < x.end)).map(x => ({ part: "ship", state: "down", to: x.end }));
    if (busy && (!n || tried[0].done)) return { state: "unknown", why: "", log, wait: true };   // geht die durch, die gerade läuft, bringt sie alles mit. Hängt eine davor, kommt sie nicht dran
    if (!behind.length) return { state: live && !(live.pushed < from) ? "ok" : "unknown", why: "", log };
    const [{ mark, sha }] = behind, [x] = tried, hung = !!x && !x.done, also = mark ? ["Außerdem hat Cloudflare", "Außerdem ist Cloudflare"] : ["Cloudflare hat", "Cloudflare ist"];
    return { state: "down", since, log, why: [mark && `Cloudflare hat die letzte Änderung ausgelassen, denn in ihrer Nachricht steht „${mark}“ (Commit ${sha})`,
      x && (hung ? `${also[1]} mit der Veröffentlichung nach ${SHIP_MAX} Minuten noch nicht fertig (Commit ${x.sha})` : `${also[0]} ${n === 1 ? "die Veröffentlichung abgebrochen (" : `die letzten ${n} Veröffentlichungen abgebrochen (zuletzt `}Commit ${x.sha}, von dort führt ein Link zum Protokoll)`),
      `Besucher sehen noch ${live ? "den Stand vom " + when(live.pushed) : "einen älteren Stand"}`, "Die nächste Änderung, die durchgeht, bringt alles mit", hung ? "Woran es hängt, steht in Cloudflare beim Projekt" : !mark && "Sofort geht es von Hand: in Cloudflare „Retry deployment“"].filter(Boolean).join(". ") };
  }
  return { mine, create, finish, shipped };
}

// ---------- Ablauf ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reason = e => { const [at] = /check\.mjs:\d+/.exec((e && e.stack) || "") || []; return e && e.own ? e.message : ((e && e.name) || "Fehler") + (at ? " in " + at : ""); };   // Fremde Texte zeigt er nicht, sie könnten etwas verraten
export async function run(env = process.env, { log = console.log, now = Date.now, rest = sleep, only = false } = {}) {
  const s = { hub: (env.HUB || "https://fly-high-hub.pages.dev").replace(/\/+$/, ""), api: env.GITHUB_API_URL || "https://api.github.com", repo: env.GITHUB_REPOSITORY || "", token: env.GITHUB_TOKEN || "",
    who: env.STATUS_WHO || "EmderBeast", pause: Number(env.STATUS_PAUSE) || 30e3, wait: Number(env.STATUS_WAIT) || 15e3 };
  const lines = [], say = t => { log(t); lines.push(t); };
  try {
    if (!only && !(s.repo && s.token)) { say("GITHUB_REPOSITORY oder GITHUB_TOKEN fehlt. Nur ansehen: --nur-sehen"); return 1; }
    const gh = only ? null : github(s, rest); let known = only ? [] : await gh.mine(), code = 0;

    if (env.PROBE === "true" && !only) {
      const x = await gh.create("probe", {}, now()); let again = false;   // findet der nächste Lauf es nicht wieder, entstünde bei jedem Lauf ein neues: genau das prüft die Probe mit
      for (let i = 0; i < 3 && !again; i++) { await rest(Math.min(s.pause, 5e3)); again = (await gh.mine()).some(y => y.n === x.n); }
      await gh.finish(x, now()); if (!x.mail || !again) code = 1;
      say(`Probealarm: Issue #${x.n} angelegt, ${again ? "wiedergefunden" : "NICHT wiedergefunden"} und geschlossen, ${x.mail ? "zugewiesen an " + s.who : "Zuweisung an " + s.who + " hat NICHT geklappt"}.`);
    }

    // Läuft gerade eine Veröffentlichung, ist gleich klar, ob die letzte Änderung online ist. Darauf wartet er vorweg: Die Blicke danach sollen für alles andere bleiben, wie sie sind
    // Sagt GitHub es nicht, ist es „unklar“, und alles andere wird trotzdem geprüft. Liegt es nicht nur gerade am Netz, wird der Lauf am Ende rot, sonst fiele nie auf, dass diese Warnung fehlt
    let fault = null;
    s.shipped = async t => { if (!gh) return OFF; try { const x = await gh.shipped(t, (known.find(y => y.id === "ship") || {}).since); fault = null; return x; } catch (e) { if (!e.again) fault = e; return { state: "unknown", why: "" }; } };
    for (let i = 0; i < SHIP_WAIT && (await s.shipped(now())).wait; i++) { log(`Gerade wird eine Änderung veröffentlicht. Neuer Blick in ${Math.round(s.pause / 1000)} Sekunden.`); await rest(s.pause); }

    // Hinsehen, bis alles entschieden ist: Neues dreimal (den Bot über 6 Minuten), Beendetes zweimal, schon Gemeldetes und Gesundes genügt einmal
    const seen = [], at = (id, state) => seen.filter(x => x[id].state === state), latest = id => seen.findLast(x => x[id].state !== "unknown") || seen[0];
    const just = (id, state) => at(id, state).length > 0 && !at(id, state === "ok" ? "down" : "ok").length;   // gesehen, und nie das Gegenteil
    const has = id => known.some(x => x.id === id && !over(x, latest(id))), back = id => just(id, "ok") && at(id, "ok").length >= SURE;
    const gone = id => { const d = at(id, "down"); return just(id, "down") && d.length >= LOOKS && (id !== "bot" || d[d.length - 1].t - d[0].t >= BOT_WAIT * s.pause); };
    for (;;) {
      seen.push({ t: now(), ...await look(s, now()) });
      const open = IDS.filter(id => has(id) ? just(id, "ok") && !back(id) : just(id, "down") && !gone(id));
      if (!open.length || now() - seen[0].t >= LIMIT * s.pause) break;
      log(`Blick ${seen.length}: ${open.map(id => TEXT[id][0] + (has(id) ? " (gemeldet, jetzt wieder in Ordnung)" : "")).join(", ")}. Neuer Blick in ${Math.round(s.pause / 1000)} Sekunden.`); await rest(s.pause);
    }
    const names = ids => [...new Set(ids.map(id => TEXT[id][0].replace(/,? (antworte[nt]|laden|ist|melden) .*/, "")))].join(", ");
    const down = IDS.filter(id => has(id) ? just(id, "down") : gone(id)), fresh = down.filter(id => !has(id)), shaky = IDS.filter(id => !down.includes(id) && at(id, "down").length), unsure = IDS.filter(id => !at(id, "down").length && !at(id, "ok").length);
    say(down.length ? "Ausgefallen: " + down.map(id => `${TEXT[id][0]} (${latest(id)[id].why})`).join("; ") + "." : shaky.length ? "Kein Ausfall, der sicher ist." : "Alles, was sich prüfen ließ, ist in Ordnung.");
    if (shaky.length) say("Fehlte nur zeitweise, darum unverändert: " + names(shaky) + ".");
    if (unsure.length) say("Unklar, darum unverändert: " + names(unsure) + ".");
    if (only) return 0;

    const close = async (x, end, more = "") => { const what = x.id !== "probe" && latest(x.id)[x.id].off ? "Das ist jetzt abgeschaltet und wird nicht mehr geprüft." : TEXT[x.id][1], took = await gh.finish(x, now(), end, what);
      say((x.open ? `Issue #${x.n} geschlossen: ${what}${x.id === "probe" ? "" : " Dauer: etwa " + took + "."}` : `Issue #${x.n} war schon von Hand geschlossen: ${what}`) + more); };
    for (const x of known) if (fresh.includes(x.id)) await close(x, over(x, latest(x.id)), " Was jetzt fehlt, ist ein neuer Ausfall.");
    let made = 0;
    for (const id of fresh) {
      if (++made > NEW_MAX) { say("Weitere Ausfälle meldet der nächste Lauf."); break; }
      const x = await gh.create(id, latest(id)[id], now()); known.push(x); say(`Issue #${x.n} angelegt: ${TEXT[id][0]}${x.mail ? "" : " (ohne Zuweisung, nur mit Nennung)"}.`);
    }
    const { log: past } = seen.findLast(x => x.log) || {};
    for (const x of known) if (x.id === "probe" || back(x.id)) await close(x, ended(x, (x.id !== "probe" && latest(x.id)[x.id].log) || past, now()) || now());   // wann es wirklich vorbei war, weiß der Verlauf des Hubs genauer
    if (fault) { say(`Ob die letzte Änderung online ist, ließ sich nicht nachsehen: ${reason(fault)}.`); code = 1; }
    return code;
  } catch (e) {
    say((e && e.own ? "" : "Abbruch: ") + reason(e)); return 1;
  } finally {
    if (env.GITHUB_STEP_SUMMARY) try { appendFileSync(env.GITHUB_STEP_SUMMARY, lines.map(l => "- " + l).join("\n") + "\n"); } catch (e) { /* nur die Übersicht */ }
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await run(process.env, { only: process.argv.includes("--nur-sehen") });
