// Gemeinsame Gestaltungswerte: hub/tokens.json -> hub/theme.css (Block), Client (Python), App (Java, XML).
//   node tools/design/build.cjs            schreiben
//   node tools/design/build.cjs --check    nur prüfen (im Smoke-Workflow), Ausgang 1 bei Abweichung
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "../.."), OUT = path.join(__dirname, "out");
const T = JSON.parse(fs.readFileSync(path.join(ROOT, "hub/tokens.json"), "utf8"));
const NOTE = "erzeugt aus hub/tokens.json mit tools/design/build.cjs, nicht von Hand ändern";
const keys = o => Object.keys(o).filter(k => k !== "_");
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => `rgba(${rgb(h).join(",")},${String(a).replace(/^0/, "")})`;
// „Hell“ in den Seiten: Der Browser kehrt sie als Ganzes um (theme.css, filter: invert(1) hue-rotate(180deg)). um(x) rechnet genau das, und weil zweimal umkehren
// wieder den Anfang ergibt, ist um(x) auch die Farbe, die ein Stylesheet nennen muss, damit x zu sehen ist
const um = h => { const [r, g, b] = rgb(h).map(x => 255 - x);
  return "#" + [[-.574, 1.43, .144], [.426, .43, .144], [.426, 1.43, -.856]].map(m => Math.max(0, Math.min(255, Math.round(m[0] * r + m[1] * g + m[2] * b))).toString(16).padStart(2, "0")).join(""); };

function css() {
  const c = T.color, L = [];
  L.push(":root {");
  L.push("  " + keys(c).map(k => `--h-${k}:${c[k].v};`).join(" "));
  L.push(`  --h-sel-soft:${rgba(c.sel.v, .16)}; --h-main-soft:${rgba(c.main.v, .16)}; --h-good-soft:${rgba(c.good.v, .14)}; --h-warn-soft:${rgba(c.warn.v, .14)}; --h-bad-soft:${rgba(c.bad.v, .14)};`);
  L.push("  " + keys(T.rarity).filter(k => !/^sp-/.test(k)).map(k => `--h-r-${k}:${T.rarity[k]};`).join(" ") + ` --h-r-sp-g:linear-gradient(135deg,${T.rarity["sp-from"]},${T.rarity["sp-mid"]} 55%,${T.rarity["sp-to"]});`);
  L.push("  " + keys(T.font).map(k => `--h-f-${k}:${T.font[k].v};`).join(" "));
  L.push("  " + keys(T.size).map(k => `--h-t-${k}:${T.size[k].px}px;`).join(" "));
  L.push("  " + keys(T.space).map(k => `--h-s${k}:${T.space[k]}px;`).join(" "));
  L.push("  " + keys(T.radius).map(k => `--h-rad-${k}:${T.radius[k].v}px;`).join(" ") + " " + keys(T.control).map(k => `--h-c-${k}:${T.control[k].v}px;`).join(" "));
  L.push("  " + keys(T.shadow).map(k => `--h-sh-${k}:${T.shadow[k]};`).join(" "));
  L.push("  " + keys(T.motion).map(k => `--h-m-${k}:${T.motion[k]};`).join(" "));
  L.push("}");
  // Die Hülle zeichnet "Hell" mit eigenen Farben (die Apps im Rahmen werden als Ganzes umgekehrt, siehe unten)
  L.push('html[data-hub-app="shell"][data-hub-theme="light"] {');
  L.push("  " + keys(c).filter(k => c[k].light).map(k => `--h-${k}:${c[k].light};`).join(" ") + ` --h-sel-soft:${rgba(c.sel.light, .12)};`);
  L.push("}");
  // Die Seiten im Rahmen: dieselben hellen Farben wie die Hülle, schon einmal umgekehrt. --h-echt kehrt ein Stück wieder zurück, damit es seine echten Farben behält
  const innen = 'html[data-hub-theme="light"]:not([data-hub-app="shell"])';
  L.push(innen + " {");
  L.push("  " + keys(c).filter(k => c[k].light).map(k => `--h-${k}:${um(c[k].light)};`).join(" ") + ` --h-sel-soft:${rgba(um(c.sel.light), .12)}; --h-echt:invert(1) hue-rotate(180deg);`);
  L.push("}");
  // andere Auswahlfarbe (Anpassen), im Hellen dunkler, damit sie auf Weiß lesbar bleibt
  keys(T.accent).forEach(k => { const a = T.accent[k];
    L.push(`html[data-hub-acc="${k}"] { --h-sel:${a.v}; --h-sel-soft:${rgba(a.v, .17)}; }`);
    L.push(`html[data-hub-app="shell"][data-hub-theme="light"][data-hub-acc="${k}"] { --h-sel:${a.light}; --h-sel-soft:${rgba(a.light, .14)}; }`);
    L.push(`${innen}[data-hub-acc="${k}"] { --h-sel:${um(a.light)}; --h-sel-soft:${rgba(um(a.light), .14)}; }`); });
  return L.join("\n");
}
function py() {
  const c = T.color, up = s => s.toUpperCase().replace(/-/g, "_"), L = [];
  L.push(`# Fly High Hub – gemeinsame Gestaltungswerte (${NOTE}).`, "# Rollen und Beispiele: /design/ im Hub und tools/design/LIESMICH.md.", "");
  keys(c).forEach(k => L.push(`${up(k).padEnd(9)} = "${c[k].v}"   # ${c[k].de}`));
  L.push("", "# Seltenheit wie im Spiel");
  keys(T.rarity).forEach(k => L.push(`R_${up(k).padEnd(7)} = "${T.rarity[k]}"`));
  L.push("RARITY = {" + ["N", "R", "SR", "SSR", "UR", "SP"].map(r => `"${r}": R_${r}`).join(", ") + "}");
  L.push("", "# Schrift (px). Überschriften: Libre Franklin 800 kursiv, Seitentitel zusätzlich in Großbuchstaben");
  L.push('FONT = "Libre Franklin"', 'FONT_FALLBACK = "Segoe UI"');
  keys(T.size).forEach(k => L.push(`T_${up(k).padEnd(3)} = ${T.size[k].px}   # ${T.size[k].de}`));
  L.push("", "# Abstände, Radien, Höhen (px)");
  keys(T.space).forEach(k => L.push(`S${k} = ${T.space[k]}`));
  keys(T.radius).forEach(k => L.push(`RAD_${up(k)} = ${T.radius[k].v}   # ${T.radius[k].de}`));
  keys(T.control).forEach(k => L.push(`H_${up(k)} = ${T.control[k].v}   # ${T.control[k].de}`));
  L.push("", "", "def rgba(hexfarbe, a):", '    """#rrggbb + Deckkraft 0..1 -> rgba(...) für Qt-Stylesheets"""', '    h = hexfarbe.lstrip("#")', '    return "rgba(%d,%d,%d,%d)" % (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), round(a * 255))', "");
  return L.join("\n");
}
function java() {
  const c = T.color, up = s => s.toUpperCase().replace(/-/g, "_"), hx = h => "0xff" + h.slice(1), L = [];
  L.push(`// Fly High Hub – gemeinsame Gestaltungswerte (${NOTE}).`, "// Das Paket oben an die App anpassen. Rollen und Beispiele: /design/ im Hub.", "public final class HfhTokens {", "  private HfhTokens() {}");
  keys(c).forEach(k => L.push(`  public static final int ${up(k)} = ${hx(c[k].v)};   // ${c[k].de}`));
  keys(T.rarity).forEach(k => L.push(`  public static final int R_${up(k)} = ${hx(T.rarity[k])};`));
  L.push("  // Schrift in sp");
  keys(T.size).forEach(k => L.push(`  public static final int T_${up(k)} = ${T.size[k].sp};`));
  L.push("  // Abstände, Radien, Höhen in dp");
  keys(T.space).forEach(k => L.push(`  public static final int S${k} = ${T.space[k]};`));
  keys(T.radius).forEach(k => L.push(`  public static final int RAD_${up(k)} = ${T.radius[k].v};`));
  keys(T.control).forEach(k => L.push(`  public static final int H_${up(k)} = ${T.control[k].v};`));
  L.push("}", "");
  return L.join("\n");
}
function xml() {
  const c = T.color, id = s => s.replace(/-/g, "_"), L = [];
  L.push('<?xml version="1.0" encoding="utf-8"?>', `<!-- Fly High Hub: gemeinsame Farben (${NOTE}) -->`, "<resources>");
  keys(c).forEach(k => L.push(`  <color name="h_${id(k)}">${c[k].v}</color>`));
  keys(T.rarity).forEach(k => L.push(`  <color name="h_r_${id(k)}">${T.rarity[k]}</color>`));
  L.push("</resources>", "");
  return L.join("\n");
}
const A = "/* tokens:start – " + NOTE + " */", Z = "/* tokens:end */";
function themed() {
  const f = path.join(ROOT, "hub/theme.css"), s = fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
  const i = s.indexOf("/* tokens:start"), j = s.indexOf(Z);
  if (i < 0 || j < i) throw new Error("hub/theme.css: Marken tokens:start / tokens:end fehlen");
  return s.slice(0, i) + A + "\n" + css() + "\n" + s.slice(j);
}
const files = () => [["hub/theme.css", themed()], ["tools/design/out/hfh_tokens.py", py()], ["tools/design/out/HfhTokens.java", java()], ["tools/design/out/hfh_colors.xml", xml()]];
module.exports = { T, files, css, um };
if (require.main === module) {
  const check = process.argv.includes("--check"); let bad = 0;
  fs.mkdirSync(OUT, { recursive: true });
  for (const [f, want] of files()) {
    const p = path.join(ROOT, f), is = fs.existsSync(p) ? fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n") : null;
    if (is === want) { console.log("ok      " + f); continue; }
    if (check) { bad++; console.log("VERALTET " + f + " -> node tools/design/build.cjs"); } else { fs.writeFileSync(p, want); console.log("neu     " + f); }
  }
  process.exit(bad ? 1 : 0);
}
