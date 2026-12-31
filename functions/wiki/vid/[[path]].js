// Videos ausliefern (/wiki/vid/*). Seit 22.12.2026 liegen sie im Cloudflare-Speicher R2 (Bindung VIDEOS), nicht mehr im Repo.
// Die Adressen sind gleich geblieben. Reihenfolge: erst R2, sonst die Datei aus dem veröffentlichten Stand (neue Videos liegen
// kurz im Repo, bis tools/video/r2.cjs sie nach R2 kopiert, geprüft und aus dem Repo genommen hat).
//   ?sync=1  kopiert die Datei aus dem veröffentlichten Stand nach R2, wenn sie dort fehlt oder sich geändert hat, und antwortet
//            nur mit Kopfzeilen. Kann nichts löschen und nur eigene, schon öffentliche Dateien kopieren, braucht darum keinen Schlüssel.
// Kopfzeile X-Vid: r2 | repo. Vorschaubilder (.jpg) bleiben im Repo.
const TYPE = { mp4: "video/mp4", ts: "video/mp2t", m3u8: "application/vnd.apple.mpegurl" };
const CACHE = "public, max-age=604800, stale-while-revalidate=2592000";   // wie /wiki/vid/* in _headers (gilt nicht für Functions)
const none = (status, h) => new Response(null, { status, headers: h });

// "bytes=a-b" → { a, b } in den Grenzen der Datei, null = kein (brauchbarer) Range-Kopf, false = außerhalb der Datei
export function range(head, size) {
  const m = head && /^bytes=(\d*)-(\d*)$/.exec(head.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  const a = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const b = m[1] === "" || m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  return a > b || a >= size ? false : { a, b };
}
const headers = (type, size, etag, from) => {
  const h = new Headers({ "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes", "Cache-Control": CACHE, "X-Vid": from });
  if (etag) h.set("ETag", etag);
  return h;
};

import {videoAllowed} from "../../../chat-api/video-access.js";
import {active} from "../../../chat-api/access.js";
import {freeFile} from "../../../chat-api/video-free.js";
export async function onRequest({request,env}) {
  const url=new URL(request.url);
  if(!active(env,request) || /\.(?:jpg|jpeg|webp|png)$/i.test(url.pathname) || freeFile(url.pathname))return serve({request,env});
  if(!(url.searchParams.get("sync")==="1" && env.VIDEOS && /\.(mp4|ts|m3u8)$/i.test(url.pathname)) && !await videoAllowed(request,env))
    return none(403,{"Cache-Control":"private, no-store"});
  const res=await serve({request,env});
  const h=new Headers(res.headers);
  h.set("Cache-Control","private, no-store");h.set("Vary","Cookie, Range");
  return new Response(res.body,{status:res.status,headers:h});
}
async function serve({ request, env }) {
  const url = new URL(request.url);
  let key; try { key = decodeURIComponent(url.pathname).replace(/^\/wiki\/vid\//, ""); } catch (e) { return none(404, { "Cache-Control": "no-store" }); }   // z. B. "%zz"
  const type = TYPE[key.split(".").pop().toLowerCase()];
  if (request.method !== "GET" && request.method !== "HEAD") return none(405, { Allow: "GET, HEAD" });
  if (!type) return env.ASSETS.fetch(request);   // Vorschaubilder
  const asset = (method) => env.ASSETS.fetch(new Request(url.origin + url.pathname, { method }));
  const isFile = (r) => r.ok && !/text\/html/i.test(r.headers.get("content-type") || "");
  const R2 = env.VIDEOS;

  if (R2 && url.searchParams.get("sync") === "1") {
    const [obj, a] = await Promise.all([R2.head(key), asset("HEAD")]), tag = isFile(a) ? a.headers.get("etag") || "" : null;
    if (tag === null || (obj && tag && obj.customMetadata && obj.customMetadata.src === tag)) {
      return obj ? none(200, headers(type, obj.size, obj.httpEtag, "r2")) : none(404, { "Cache-Control": "no-store" });
    }
    const f = await asset("GET"); if (!isFile(f)) return none(404, { "Cache-Control": "no-store" });
    const put = await R2.put(key, await f.arrayBuffer(), { httpMetadata: { contentType: type }, customMetadata: { src: tag } });
    return none(200, headers(type, put.size, put.httpEtag, "r2"));
  }

  const want = request.headers.get("Range");
  const obj = R2 ? await R2.head(key).catch(() => null) : null;
  if (obj) {
    const h = headers(type, obj.size, obj.httpEtag, "r2");
    if ((request.headers.get("If-None-Match") || "").includes(obj.httpEtag)) { h.delete("Content-Length"); return none(304, h); }
    if (request.method === "HEAD") return none(200, h);
    const r = range(want, obj.size);
    if (r === false) { h.set("Content-Range", `bytes */${obj.size}`); h.delete("Content-Length"); return none(416, h); }
    const got = await R2.get(key, r ? { range: { offset: r.a, length: r.b - r.a + 1 } } : undefined).catch(() => null);
    if (got) {
      if (r) { h.set("Content-Range", `bytes ${r.a}-${r.b}/${obj.size}`); h.set("Content-Length", String(r.b - r.a + 1)); }
      return new Response(got.body, { status: r ? 206 : 200, headers: h });   // wird durchgereicht, nicht erst ganz geladen
    }
  }

  // Aus dem veröffentlichten Stand. Pages antwortet dort immer mit der ganzen Datei, deshalb hier zuschneiden (sonst kein Spulen).
  const res = await asset(request.method); if (!isFile(res)) return none(404, { "Cache-Control": "no-store" });
  if (request.method === "HEAD") {   // eigene Kopfzeilen wie bei GET: die Regeln für Seiten aus _headers (z. B. kein fremder Rahmen) gelten für Videos nicht
    const n = res.headers.get("content-length"), h = headers(type, n, res.headers.get("etag"), "repo"); if (!n) h.delete("Content-Length");
    return none(200, h);
  }
  const buf = await res.arrayBuffer(), size = buf.byteLength, r = range(want, size), h = headers(type, size, res.headers.get("etag"), "repo");
  if (r === false) { h.set("Content-Range", `bytes */${size}`); h.delete("Content-Length"); return none(416, h); }
  if (!r) return new Response(buf, { status: 200, headers: h });
  h.set("Content-Range", `bytes ${r.a}-${r.b}/${size}`); h.set("Content-Length", String(r.b - r.a + 1));
  return new Response(buf.slice(r.a, r.b + 1), { status: 206, headers: h });
}
