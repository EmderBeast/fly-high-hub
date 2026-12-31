// Which videos play without Sim Access (Emder, 31.12.2026): guides and news are free, team videos and card videos are not.
// The kinds come from EVVID in wiki/lib/wiki.js (cat guide and news) plus the short tours of the tabs (tab-...).
// New guide or news video: add the start of its id here. tools/client/video-free-test.mjs fails if one is missing or a team video is free.
const FREE = ["tab-", "hub-tour-", "client-", "help-", "beginner-", "f2p-", "gacha-", "lineup-", "skilltext-", "files-", "mg-guide-", "peak-guide-", "cc-guide-",
  "matchguess-", "global-6m-", "global-roadmap-", "sp-worth-", "sp-long-", "jp-only-"];
export const freeVideo = (id) => /^[a-z0-9][\w.\-]*$/.test(id || "") && !id.includes("..") && FREE.some((p) => id.startsWith(p));
// Path below /wiki/vid/: <id>.mp4, <id>-f.mp4, <id>/f.m3u8, dc/<id>/1.mp4. Anything unusual stays closed.
export function freeFile(pathname) {
  let key; try { key = decodeURIComponent(pathname); } catch (e) { return false; }
  const m = /^\/wiki\/vid\/(?:dc\/)?([\w.\-]+?)(?:\.(?:mp4|ts|m3u8)|\/[\w\-]+\.(?:mp4|ts|m3u8))$/i.exec(key);
  return !!m && freeVideo(m[1]);
}
