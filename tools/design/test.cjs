// Prüft die gemeinsamen Gestaltungswerte: node tools/design/test.cjs
const fs = require("fs"), path = require("path");
const { T, files, um } = require("./build.cjs"), ROOT = path.resolve(__dirname, "../..");
let bad = 0; const t = (n, ok, more) => { if (!ok) bad++; console.log((ok ? "ok     " : "FEHLER ") + n + (ok || !more ? "" : ": " + more)); };
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

for (const [f, want] of files()) t(f + " passt zu hub/tokens.json", fs.existsSync(path.join(ROOT, f)) && read(f) === want, "node tools/design/build.cjs laufen lassen");

const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
const con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const c = T.color, flat = ["bg", "bar", "card", "card-hi"];
for (const mode of ["v", "light"]) {
  const v = k => c[k][mode] || c[k].v, low = [];
  for (const f of ["on", "text", "dim", "faint", "good", "warn", "bad", "cc", "peak"].concat("sel")) for (const b of flat) { const x = con(v(f), v(b)); if (x < 4.5) low.push(`${f} auf ${b} ${x.toFixed(2)}`); }
  t(`Schrift gut lesbar (${mode === "v" ? "dunkel" : "hell"})`, !low.length, low.join(", "));
}
// Hell in den Seiten ist umgekehrtes Dunkel (theme.css). Was der Browser daraus macht, muss die helle Farbe der Hülle sein, bei sattem Rot und Blau so nah, wie die Rechnung es zulässt
const seite = k => um(um(c[k].light)), ab = k => Math.max(...[1, 3, 5].map(i => Math.abs(parseInt(seite(k).slice(i, i + 2), 16) - parseInt(c[k].light.slice(i, i + 2), 16))));
const weit = Object.keys(c).filter(k => c[k].light && ab(k) > (/^(bad|peak)$/.test(k) ? 30 : 3)).map(k => `${k} ${c[k].light} wird ${seite(k)}`)
  .concat(["on", "text", "dim", "faint", "good", "warn", "bad", "cc", "peak", "sel"].flatMap(f => flat.filter(b => con(seite(f), seite(b)) < 4.5).map(b => `${f} auf ${b} ${con(seite(f), seite(b)).toFixed(2)}`)));
t("Hell in den Seiten sieht aus wie Hell in der Hülle", !weit.length, weit.join(", "));
const pairs = [["on-main", "main"], ["on-main", "main-hi"], ["on-main", "main-lo"], ["on-sel", "sel"], ["on-go", "go"], ["on-go", "go-lo"]].map(([a, b]) => [a, b, con(c[a].v, c[b].v)]).filter(x => x[2] < 4.5);
t("Schrift auf den Knopffarben gut lesbar", !pairs.length, JSON.stringify(pairs));

const acc = Object.keys(T.accent).filter(k => k !== "_").flatMap(k => { const a = T.accent[k]; return [[k + " dunkel", con(a.v, c["card-hi"].v)], [k + " Knopf", con(c["on-sel"].v, a.v)], [k + " hell", con(a.light, c.bg.light)], [k + " hell Knopf", con(c["on-sel"].light, a.light)]]; }).filter(x => x[1] < 4.5);
t("andere Auswahlfarben gut lesbar", !acc.length, JSON.stringify(acc));

const css = read("hub/theme.css"), known = new Set([...css.matchAll(/(--h-[a-z0-9-]+)\s*:/g)].map(m => m[1]));
const list = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isFile() && /\.(css|js|html)$/.test(e.name) ? [d + "/" + e.name] : []);
const unknown = [];
for (const f of ["hub", "design", "me", "com", "pot", "reso", "scan", "chat", "search", "wiki", "wiki/lib", "cc", "peak"].filter(d => fs.existsSync(path.join(ROOT, d))).flatMap(list).concat("index.html"))
  for (const m of read(f).matchAll(/var\((--h-[a-z0-9-]+)/g)) if (!m[1].endsWith("-") && !known.has(m[1])) unknown.push(f + " " + m[1]);
t("keine unbekannten --h-Namen", !unknown.length, [...new Set(unknown)].slice(0, 8).join(", "));
process.exit(bad ? 1 : 0);
