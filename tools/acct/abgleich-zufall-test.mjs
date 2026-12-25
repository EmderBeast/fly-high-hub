// Konto-Abgleich: 120 Zufallsläufe mit der nachgebauten Welt aus abgleich-geraete-test.mjs (24.12.2026). Eigener Test, damit sie neben den Szenen laufen
// können. Ist einer rot, zeigt „abgleich-geraete-test.mjs <Hub-Ordner> lauf <Startwert> <Art>“ seinen Ablauf.
//   node tools/acct/abgleich-zufall-test.mjs [Hub-Ordner] [Anzahl je Art] [erster Startwert] [alt|konten|prozesse]
import { fileURLToPath } from "node:url";
const [hub = fileURLToPath(new URL("../..", import.meta.url)), ...mehr] = process.argv.slice(2);
process.argv.splice(2, Infinity, hub, "zufall", ...mehr); await import("./abgleich-geraete-test.mjs");
