// Interne Dateien (Werkzeuge, Bot-Wissen) nicht öffentlich ausliefern.
// Cloudflare Pages beachtet .assetsignore nicht; Functions gehen vor statischen Dateien.
export const onRequest = () => new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
