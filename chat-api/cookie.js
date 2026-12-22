// Cookies lesen, gemeinsam für alle Dienste unter functions/api. Ein Cookie mit kaputter %-Kodierung (z. B. von einem Browser-Zusatz) wird
// roh übernommen, statt dass jede Anfrage dieses Besuchers mit Fehler 500 endet.
const dec = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
export function cookies(req) {
  const out = {};
  (req.headers.get("cookie") || "").split(/;\s*/).forEach((p) => { const i = p.indexOf("="); if (i > 0) out[p.slice(0, i)] = dec(p.slice(i + 1)); });
  return out;
}
export const cookie = (req, name) => cookies(req)[name] || "";
