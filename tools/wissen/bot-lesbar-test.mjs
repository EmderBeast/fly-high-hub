// Kann der Discord-Bot die Texte noch lesen, aus denen er Zahlen holt?   node tools/wissen/bot-lesbar-test.mjs
// Der Bot liest drei Stellen in discord/wissen.json nicht als Text, sondern Zeile für Zeile (src/peaktipp.js, src/wissen.js, src/hub.js). Ändert sich ihre Form,
// fehlen ihm still der Peak-Tipp oder die Teams. Am 23.12.2026 war das nach einem neuen Aufbau der Peak-Tierliste einige Stunden so.
// Soll sich die Form ändern: erst den Bot umstellen, dann den Text und diesen Test.
import assert from "node:assert/strict";
import fs from "node:fs";

const { files, hub } = JSON.parse(fs.readFileSync(new URL("../../discord/wissen.json", import.meta.url), "utf8"));
// 1) Peak-Tierliste: Name (Seltenheit Position) · Region · A Rang (Wert) · V Rang (Wert)
const peak = files["12-peak.md"], LINE = /^- (.+?)(?: \((?:N|R|SR|SSR|SP|UR) (?:OP|S|WS|Li|MB)\))? · ([^·]+?) · A (.+?) · V (.+?)\s*$/, RANK = /^(\S+)\s*\((-?[\d.,]+)\)/;
const names = new Set(hub.chunks.filter((c) => c.kind === "player").map((c) => c.title)), rows = (peak.match(/^- .+ · A \S.* · V \S.*$/gm) || []), read = rows.map((l) => l.match(LINE));
assert.ok(rows.length > 90, `12-peak.md: nur ${rows.length} Zeilen der Peak-Tierliste gefunden`);
const odd = rows.filter((l, i) => !read[i] || !names.has(read[i][1]) || !(RANK.test(read[i][3]) || RANK.test(read[i][4])));
assert.ok(odd.length <= 0.05 * rows.length, `12-peak.md: ${odd.length} von ${rows.length} Zeilen kann der Bot nicht lesen, z. B. „${odd[0]}“`);
assert.ok(read.filter((m) => m && /^(?:Global|nur Global)/.test(m[2])).length > 40, "12-peak.md: Der Bot erkennt nicht mehr, welche Karten in Global spielbar sind");
// 2) die acht besten Teams: je Specialty ein Abschnitt, die Spieler darunter in der Form aus „Spalten: …“
const teams = files["10-beste-teams.md"], parts = teams.split(/\n(?=## )/).filter((x) => /^## (?:Global|JP) gegen \w+ – /.test(x));
assert.equal(parts.length, 8, `10-beste-teams.md: ${parts.length} statt 8 Abschnitte „## Global gegen …“`);
assert.ok(teams.includes('Spalten: Spieler · Einsatz · Anteil am Score · Memory · "ohne ihn"'), "10-beste-teams.md: Die Zeile „Spalten: …“ ist anders");
// Sind die Punkte vor den letzten neuen Regeln gemessen, steht die Zahl von heute dabei: der Bot nannte sonst die alte (01.01.2027)
if (/Vor den neuen Regeln/.test(teams)) for (const p of parts) assert.match(p.split("\n")[0], / – [\d,]+ Mio\. \(heute \d+\), eigene Specialty /, "10-beste-teams.md: Punktzahl von heute fehlt");
// (Anteil und Memory fehlen, wenn es keine gibt)
for (const p of parts) {
  const l = p.match(/^- .+$/gm) || [], no = l.filter((x) => !/^- .+?: [^·]+(?: · -?[\d.,]+ % vom Score)?(?: · Memory: .+)? · ohne ihn -?[\d.,]+ %(?: \(Ersatz .+\))?$/.test(x));
  assert.ok(l.length >= 12 && !no.length, `10-beste-teams.md, „${p.split("\n")[0]}“: ${l.length} Spieler, nicht lesbar: „${no[0] || ""}“`);
}
// 3) die Seltenheit am Anfang jeder Karte
const rar = hub.chunks.filter((c) => c.kind === "player" && !/^[^–\n]*– (SP|UR|SSR|SR|R|N) /.test(c.text)).map((c) => c.title);
assert.deepEqual(rar, [], "Karten ohne lesbare Seltenheit am Textanfang");
console.log(`Für den Bot lesbar: ${rows.length} Zeilen der Peak-Tierliste, ${parts.length} Teams, ${names.size} Karten`);
