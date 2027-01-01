// Konto-Abgleich: Zufallsläufe mit zwei Fenstern auf einem langsamen Computer, in der nachgebauten Welt aus abgleich-geraete-test.mjs (1.1.2027).
// Eigener Test, damit sie neben den Szenen und den anderen Zufallsläufen laufen können. Ist einer rot, zeigt
// „abgleich-geraete-test.mjs <Hub-Ordner> lauf <Startwert> haengt“ (oder hart) seinen Ablauf.
//   node tools/acct/abgleich-zweifenster-test.mjs [Hub-Ordner]
import { fileURLToPath } from "node:url";
const [hub = fileURLToPath(new URL("../..", import.meta.url))] = process.argv.slice(2);
process.argv.splice(2, Infinity, hub, "fenster"); await import("./abgleich-geraete-test.mjs");
