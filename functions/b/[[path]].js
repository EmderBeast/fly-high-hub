// Build-Link je Karte: /b/cc/<id> und /b/peak/<id> (20.12.2026). Discord zeigt darunter das Bild des Builds (Potentials + beste Memory),
// Menschen landen auf der Karte in „CC Potentials“ / „Peak Potentials“. Aufbau in tools/pot/mem/link.js.
import { buildPage, parseBuild } from "../../tools/pot/mem/link.js";
export async function onRequest({ request, env, params }) {
  const url = new URL(request.url), parts = [].concat(params.path || []).filter(Boolean), b = parseBuild(parts);
  const r = b ? await buildPage(request, env, b[0], b[1]) : null;
  if (r) return r;
  const mode = b ? b[0] : parts[0] === "peak" ? "peak" : "cc";
  return Response.redirect(`${url.origin}/#${mode}/potentials${b ? "/" + b[1] : ""}`, 302);
}
