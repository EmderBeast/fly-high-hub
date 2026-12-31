// Test für /legal/: Beide Sprachen sagen dasselbe, und die Fristen, Knöpfe und Cookies auf der Seite sind die aus dem Code.
// Schlägt er an, stimmt entweder die Seite nicht mehr oder die Frist im Code hat sich geändert: dann beides angleichen (und UPD setzen).
// Aufruf: node --no-warnings tools/acct/export-legal-test.mjs
import { readFileSync, readdirSync } from "node:fs";
const ROOT = new URL("../../", import.meta.url), lies = f => readFileSync(new URL(f.replaceAll("[", "%5B").replaceAll("]", "%5D"), ROOT), "utf8");
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };

const seite = lies("legal/index.html"), mitte = seite.indexOf('<div lang="en"'), de = seite.slice(seite.indexOf('<div lang="de"'), mitte), en = seite.slice(mitte, seite.indexOf("<script", mitte));

// ---------- beide Sprachen: gleich viele Absätze mit denselben Zahlen, Links und Hervorhebungen ----------
const form = x => [...x.matchAll(/<(h[1-3]|p|li|th|td)[ >].*?<\/\1>/gs)].map(m => m[1] + " " + (m[0].match(/\d+|<(a|b|code)[ >]/g) || []).sort().join(" "));
{ const d = form(de), e = form(en), i = d.findIndex((x, i) => x !== e[i]);
  ok(d.length > 60 && d.length === e.length && i < 0, `beide Sprachen haben ${d.length} Absätze mit denselben Zahlen und Links` + (i < 0 ? "" : `, außer Nummer ${i + 1}: ${d[i]} | ${e[i]}`)); }

// ---------- Zahlen und Voreinstellungen: [Datei, wie es im Code steht, deutscher Satz, englischer Satz], $1 = Zahl aus dem Code ----------
for (const [f, code, ...saetze] of [
  ["functions/api/client/chat.js", /\bDAYS = \{ open: (\d+), own: (\d+) \}/, "„main“ und „help“ löschen wir nach $1 Tagen, „friends“ und private Nachrichten nach $2 Tagen.", "We delete “main” and “help” after $1 days, “friends” and private messages after $2 days."],
  ["functions/api/client/duel.js", /\bKEEP = (\d+) \* 864e5/, "Nach $1 Tagen löschen wir das, sobald wieder jemand zu einem 1v1 einlädt.", "After $1 days we delete this as soon as someone sends the next 1v1 invitation."],
  ["functions/api/client/help.js", /\bKEEP_DAYS = (\d+)/, "Was älter als $1 Tage ist, löschen wir, sobald der nächste Bericht ankommt.", "We delete what is older than $1 days as soon as the next report arrives."],
  ["functions/api/client/feedback.js", /\bFILE_DAYS = (\d+)/, "Nach $1 Tagen löschen wir es, sobald der nächste Bericht ankommt.", "After $1 days we delete it as soon as the next report arrives."],
  ["functions/api/client/[[path]].js", /\bCAPS_KEEP = (10)\b/, "je Spieler-ID die letzten zehn", "the last ten per player ID"],
  ["functions/api/acct/[[path]].js", /\bSESSION_DAYS = (\d+)/, "$1 Tage lang (Browser)", "for $1 days (browser)"],
  ["chat-api/token.js", /\bYEAR = (\d+) \* 864e5/, "$1 Tage lang (Client und App)", "$1 days (client and app)"],
  ["functions/api/acct/[[path]].js", /setCookie\(STATE_COOKIE, state[^,]*, (600),/, "höchstens 10 Minuten lang ein zweites", "a second one (<code>hfh_os</code>) for at most 10 minutes"],
  ["com/lib.js", /id="comS" (checked)/, "ist „Mein ganzes Konto mitschicken“ zuerst angehakt", "“Include my whole account” is ticked at first"]
]) {
  const m = code.exec(lies(f)), soll = m && saetze.map(s => s.replace(/\$(\d)/g, (_, i) => m[i]));
  ok(m && de.includes(soll[0]) && en.includes(soll[1]), m ? `${f}: „${soll[0]}“` : `${f}: ${code.source} steht nicht mehr da`);
}

// ---------- Knöpfe heißen auf der Seite wie im Hub, und jedes Cookie der Dienste ist genannt ----------
for (const [f, d, e] of [["hub/account.js", "Meine Daten herunterladen", "Download my data"], ["hub/account.js", "Konto löschen", "Delete account"], ["hub/account.js", "Alle Mitschnitte", "All captures"],
  ["hub/android-sync.js", "Automatisch sichern", "Save automatically"], ["com/lib.js", "Mein ganzes Konto mitschicken", "Include my whole account"], ["hub/wrong.js", "Stimmt nicht?", "Wrong?"]]) {
  const js = lies(f); ok(de.includes(`„${d}“`) && en.includes(`“${e}”`) && js.includes(d) && js.includes(e), `${f}: „${d}“ und “${e}”`);
}
const dienste = ["functions/", "chat-api/"].flatMap(o => readdirSync(new URL(o, ROOT), { recursive: true }).filter(f => f.endsWith(".js")).map(f => lies(o + f))).join("\n");
const cookies = [...new Set([...dienste.matchAll(/"(hfh_[a-z]+)"/g)].map(m => m[1]))];
ok(cookies.length > 1 && cookies.every(c => de.includes(`<code>${c}</code>`) && en.includes(`<code>${c}</code>`)), "Cookies: " + cookies.join(", "));

console.log(fails ? `\n${fails} Fehler` : "\nalles ok"); process.exit(fails ? 1 : 0);
