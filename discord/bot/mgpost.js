// Match Guess im Discord-Server "Fly High Hub" (13.12.2026): holt /discord/mg.json von der live Hub-Seite
// (gebaut von tools/discord/mg.cjs aus wiki/lib/matchguess.js) und postet neue Einträge in #match-guess:
// "mg-open-<Tag>" = Paarung + Prognose, "mg-res-<Tag>" = Ergebnis. NA-Server (mg-na-…) seit 17.12. in eigenen Kanal #match-guess-na. Stand in st.mg (autopost-stand.json).
// Erster Lauf: alles vor heute gilt als erledigt (steht schon im Rückblick). Kein Doppelpost, wenn der Titel
// schon unter den letzten 50 Nachrichten steht. Keine Pings.
import { HUB_URL, chName } from "./hub-server.js";

export async function mgPost(guild, st, save, log = console.log) {
  const r = await fetch(HUB_URL + "/discord/mg.json", { headers: { "cache-control": "no-cache" } });
  if (!r.ok) { log(`[mg] mg.json: HTTP ${r.status}`); return; }
  const posts = (await r.json()).posts || [];
  const today = new Date().toISOString().slice(0, 10);
  if (!Array.isArray(st.mg)) { st.mg = posts.filter((p) => p.date < today).map((p) => p.key); save(st); }
  const fresh = posts.filter((p) => !st.mg.includes(p.key));
  if (!fresh.length) return;
  const find = (n) => guild.channels.cache.find((c) => c.name === n && c.isTextBased());
  const gl = find(chName("matchguess")), na = find(chName("matchguessna")) || gl;
  if (!gl) { log("[mg] Kanal #match-guess fehlt"); return; }
  const seen = new Set();
  for (const ch of new Set([gl, na])) {
    const old = await ch.messages.fetch({ limit: 50 }).catch(() => null);
    [...(old ? old.values() : [])].forEach((m) => { const t = m.embeds?.[0]?.title; if (t) seen.add(ch.id + "|" + t); });
  }
  for (const p of fresh) {
    const ch = p.key.startsWith("mg-na-") ? na : gl;
    if (!seen.has(ch.id + "|" + p.embeds[0].title)) { await ch.send({ embeds: p.embeds, allowedMentions: { parse: [] } }); log(`[mg] gepostet: ${p.key} -> #${ch.name}`); }
    st.mg.push(p.key); save(st);
    await new Promise((res) => setTimeout(res, 1200));
  }
}
