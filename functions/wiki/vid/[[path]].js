// Videos mit Range-Anfragen ausliefern: Cloudflare Pages antwortet sonst immer mit der ganzen Datei (200),
// dann lässt sich im Video nicht spulen (vor allem iPhone/Safari und große Dateien).
export async function onRequest({ request, env }) {
  const res = await env.ASSETS.fetch(request.url, { method: request.method === "HEAD" ? "HEAD" : "GET" });
  if (!res.ok) return res;
  const h = new Headers(res.headers);
  h.set("Accept-Ranges", "bytes");
  h.delete("Content-Encoding");
  const range = request.headers.get("Range");
  if (request.method === "HEAD") return new Response(null, { status: 200, headers: h });
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m) { h.set("Content-Length", String(size)); return new Response(buf, { status: 200, headers: h }); }
  let a, b;
  if (m[1] === "") { a = Math.max(0, size - Number(m[2])); b = size - 1; }
  else { a = Number(m[1]); b = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (a > b || a >= size) { h.set("Content-Range", `bytes */${size}`); return new Response(null, { status: 416, headers: h }); }
  h.set("Content-Range", `bytes ${a}-${b}/${size}`);
  h.set("Content-Length", String(b - a + 1));
  return new Response(buf.slice(a, b + 1), { status: 206, headers: h });
}
