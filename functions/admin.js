import {sessionUid, isAdmin} from "../chat-api/token.js";

const groups = [
  ["Konten und Zugriff", [
    ["/access-admin", "Zugänge & Top-Mods", "Punktegrenze, persönliche Ausnahmen und Reihenfolge der Mods verwalten."],
    ["/client/mod/", "Nutzer & Moderation", "Hub-Konten, Client-Aktivität, Profilbilder, Meldungen und Club Wars prüfen."],
    ["/stats/", "Besucherstatistik", "Anonyme Besuche und Seitenaufrufe auswerten."]
  ]],
  ["Hilfe und Spielbelege", [
    ["/client/review/", "Help the Sim", "Zurückgestellte Belege ansehen. Eine Entscheidung ist freiwillig."],
    ["/caps/", "Match-Mitschnitte", "Eingereichte Spielaufnahmen prüfen."],
    ["/client/help/", "Client-Probleme", "Fehlerberichte aus „What's wrong?“ untersuchen."],
    ["/client/feedback/", "Feedback", "Vorschläge und Meldungen aus dem Client bearbeiten."]
  ]],
  ["Seiten mit Admin-Funktionen", [
    ["/status/#more", "Systemstatus", "Interne Details zu den Hub-Diensten einsehen."],
    ["/client/meta/#admBox", "Server zuordnen", "Unbekannte Spielserver zuordnen, sobald neue Daten vorliegen."],
    ["/com/", "Community", "Beiträge und Kommentare moderieren."]
  ]]
];

export function dashboard(counts) {
  const num = n => Number(n || 0).toLocaleString("de-DE");
  const cards = groups.map(([title, links]) => `<section><h2>${title}</h2><div class="grid">${links.map(([href,name,desc]) =>
    `<a href="${href}"><strong>${name}</strong><span>${desc}</span></a>`).join("")}</div></section>`).join("");
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin-Dashboard · Fly High Hub</title><style>
*{box-sizing:border-box}body{margin:0;background:#0e0e16;color:#f7f7ff;font:16px/1.5 system-ui}main{max-width:1120px;padding:24px;margin:auto}
header,.bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{border-bottom:1px solid #313144;padding-bottom:16px}a{color:#ffb044;text-decoration:none}a:focus-visible{outline:3px solid #ffb044;outline-offset:3px}
h1{font-size:clamp(30px,5vw,44px);margin:24px 0 16px;letter-spacing:-.04em}h2{font-size:20px;margin:26px 0 10px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:12px}
.grid a,.bar{border-radius:14px;border:1px solid #35354a;background:#1a1b28;padding:18px;color:inherit}
.grid a:hover,.bar:hover{border-color:#ffb044;background:#242433}strong{display:block;font-size:17px;margin-bottom:6px}
strong:after{content:"↗";float:right;color:#ffb044}span{color:#bfc1d6;font-size:14px}.bar{background:#152729;border-color:#275054}
.bar b{color:#80e7ce}header b{font-style:italic}small{color:#ffb044}@media(max-width:550px){main{padding:16px}.grid a{padding:14px}}
</style></head><body><main><header><b>Fly High Hub</b><a href="/">← Zum Hub</a></header><h1>Admin-Dashboard</h1>
<a class="bar" href="/client/review/"><b>Help the Sim</b>
${counts ? `<span>${num(counts.waiting)} noch ungeprüft · ${num(counts.unclear)} zurückgestellt</span>` : "<span>Prüfstand gerade nicht verfügbar</span>"}
<span>Keine manuelle Prüfung nötig →</span></a>${cards}</main></body></html>`;
}

export async function onRequest({request, env}) {
  const headers = {"cache-control":"private, no-store", "vary":"Cookie", "referrer-policy":"no-referrer",
    "x-robots-tag":"noindex, nofollow", "content-security-policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"};
  if (request.method !== "GET") return new Response(null,{status:405,headers});
  const db = env.ACCOUNTS_DB;
  const uid = db && env.ACCT_OFF !== "1" && await sessionUid(request,db);
  if (!uid || !await isAdmin(uid,{})) return new Response("Nur für den angemeldeten Inhaber.",{status:403,headers});
  let counts = null;
  try {
    counts = await db.prepare("SELECT COUNT(*) - COUNT(by) AS waiting, COUNT(by) AS unclear FROM st_proofs WHERE st = 'p'").first();
  } catch { /* The other tools stay available when the proof table is unavailable. */ }
  return new Response(dashboard(counts),{headers:{...headers,"content-type":"text/html; charset=utf-8"}});
}
