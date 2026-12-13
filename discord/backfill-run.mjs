// Rückblick einmalig posten (13.12.2026). Gehört in den Bot-Ordner als tools/backfill.js:
//   node tools/backfill.js           -> holt https://fly-high-hub.pages.dev/discord/backfill.json und postet in den Server "Fly High Hub"
//   node tools/backfill.js --dry     -> zeigt nur, was gepostet würde
// Ohne Doppelposts: ein Eintrag wird übersprungen, wenn im Kanal schon eine Nachricht mit demselben Embed-Titel steht
// (oder bei Hub-News eine Nachricht, deren Text die News enthält). Älteste zuerst. Nur REST, der Bot auf dem VPS läuft weiter.
import "dotenv/config";
import { REST, Routes } from "discord.js";
const dry = process.argv.includes("--dry");
const rest = new REST({ version: "10" }).setToken((process.env.DISCORD_TOKEN || "").trim());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const data = await (await fetch("https://fly-high-hub.pages.dev/discord/backfill.json", { headers: { "cache-control": "no-cache" } })).json();
const guilds = await rest.get(Routes.userGuilds());
const g = guilds.find((x) => x.id === (process.env.HUB_GUILD_ID || "").trim()) || guilds.find((x) => x.name === "Fly High Hub");
if (!g) { console.error("Server Fly High Hub nicht gefunden"); process.exit(2); }
const chans = await rest.get(Routes.guildChannels(g.id));
let posted = 0, skipped = 0;
for (const [name, items] of Object.entries(data.channels)) {
  const ch = chans.find((c) => c.name === name && (c.type === 0 || c.type === 5));
  if (!ch) { console.log(`#${name} fehlt, übersprungen`); continue; }
  // vorhandene Nachrichten (bis 500) lesen
  const have = []; let before;
  for (let i = 0; i < 5; i++) {
    const q = new URLSearchParams({ limit: "100" }); if (before) q.set("before", before);
    const page = await rest.get(Routes.channelMessages(ch.id), { query: q });
    have.push(...page); if (page.length < 100) break; before = page[page.length - 1].id;
  }
  const titles = new Set(have.flatMap((m) => (m.embeds || []).map((e) => e.title)));
  const texts = have.flatMap((m) => (m.embeds || []).map((e) => e.description || "")).join("\n");
  let n = 0;
  for (const it of items) {
    if (titles.has(it.embeds[0].title) || (it.match && texts.includes(it.match))) { skipped++; continue; }
    if (dry) { console.log(`[dry] #${name}: ${it.embeds[0].title}`); n++; continue; }
    await rest.post(Routes.channelMessages(ch.id), { body: { embeds: it.embeds, allowed_mentions: { parse: [] } } });
    n++; posted++; await sleep(1200);
  }
  console.log(`#${name}: ${n} ${dry ? "würden gepostet" : "gepostet"}`);
}
console.log(`FERTIG: ${posted} gepostet, ${skipped} schon vorhanden.`);
