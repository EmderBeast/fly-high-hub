// Match Guess im Discord-Server "Fly High Hub" (13.12.2026): holt /discord/mg.json von der live Hub-Seite
// (gebaut von tools/discord/mg.cjs aus wiki/lib/matchguess.js) und postet neue Einträge in #match-guess:
// "mg-open-<Tag>" = Paarung + Prognose, "mg-res-<Tag>" = Ergebnis. Stand in st.mg (autopost-stand.json).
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
  const ch = guild.channels.cache.find((c) => c.name === chName("matchguess") && c.isTextBased());
  if (!ch) { log("[mg] Kanal #match-guess fehlt"); return; }
  const old = await ch.messages.fetch({ limit: 50 }).catch(() => null);
  const seen = new Set([...(old ? old.values() : [])].map((m) => m.embeds?.[0]?.title).filter(Boolean));
  for (const p of fresh) {
    if (!seen.has(p.embeds[0].title)) { await ch.send({ embeds: p.embeds, allowedMentions: { parse: [] } }); log(`[mg] gepostet: ${p.key}`); }
    st.mg.push(p.key); save(st);
    await new Promise((res) => setTimeout(res, 1200));
  }
}
