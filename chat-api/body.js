// Den Inhalt einer Anfrage lesen, mit fester Obergrenze in Bytes (23.12.2026). Gemeinsam für alle Dienste:
//   let b; try { b = await readJson(req, 4000); } catch (e) { return badBody(e); }     immer ein Objekt, leerer Inhalt = {}
//   let buf; try { buf = await readBytes(req, MAX); } catch (e) { return badBody(e); } Dateien
//   readJson(req, 96_000, 288_000)     höchstens 96.000 Zeichen und 288.000 Bytes (ein japanisches Zeichen sind drei Bytes)
// Meldet eine Anfrage ihre Länge (content-length), kommt auch nicht mehr an, und zu lange werden gar nicht erst gelesen. Fehlt die Angabe,
// wird Stück für Stück gelesen und an der Grenze aufgehört: alle Anfragen einer Instanz teilen sich 128 MB Speicher.
// Test: tools/client/eingaben-test.mjs
const tooBig = () => new Error("too_big");
async function read(req, max, whole, none) {
  const size = req.headers.get("content-length");
  if (size != null) { if (!(+size <= max)) throw tooBig(); return whole(); }
  if (!req.body) return none;
  const parts = [], r = req.body.getReader(); let n = 0;
  for (let x; !(x = await r.read()).done;) {
    n += x.value.length; if (n > max) { r.cancel().catch(() => null); throw tooBig(); }
    parts.push(x.value);
  }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all;
}
export async function readBytes(req, max) {
  const b = new Uint8Array(await read(req, max, () => req.arrayBuffer(), 0)); if (b.length > max) throw tooBig(); return b;
}
export async function readText(req, max, bytes = max) {
  const t = await read(req, bytes, () => req.text(), ""), s = typeof t === "string" ? t : new TextDecoder().decode(t); if (s.length > max) throw tooBig(); return s;
}
/** Es gibt gültiges JSON, an dem der Code dahinter scheitert und mit 500 antwortet: ein Feld „toString“ (String(x) wirft dann einen Fehler)
 *  fällt weg, und was tiefer als DEPTH ineinander steckt, wird abgelehnt (JSON.stringify hört dort mit einem Fehler auf). */
const DEPTH = 40;
function tidy(b) {
  for (let level = [b], d = 0; level.length; d++) {
    if (d > DEPTH) throw new Error("bad_json");
    const next = [];
    for (const x of level) {
      if (Object.hasOwn(x, "toString")) delete x.toString;
      for (const y of Array.isArray(x) ? x : Object.values(x)) if (y && typeof y === "object") next.push(y);
    }
    level = next;
  }
  return b;
}
export async function readJson(req, max, bytes = max) {
  const t = await readText(req, max, bytes); let b; try { b = JSON.parse(t || "{}"); } catch (e) { b = null; }
  if (!b || typeof b !== "object" || Array.isArray(b)) throw new Error("bad_json");
  return tidy(b);
}
/** Antwort dazu: 413 zu groß, sonst 400. */
export const badBody = e => { const big = e.message === "too_big"; return new Response(JSON.stringify({ error: big ? "too_big" : "bad_json" }), { status: big ? 413 : 400, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } }); };
