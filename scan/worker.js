// Team-Scanner: Erkennung im Hintergrund (Web Worker), damit die Seite nicht hängt.
// Nachrichten: {type:'init', meta, tmpl, atlas:{game:{w,h,data}, cc:{...}}} einmal, dann {type:'scan', id, img:{w,h,data}, allow?}
importScripts('engine.js?v=1');
let R = null, T = null;
self.onmessage = e => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      T = m.tmpl;
      R = {game: HFHScan.makeRefs(m.atlas.game, m.meta, 'game'), cc: HFHScan.makeRefs(m.atlas.cc, m.meta, 'cc')};
      self.postMessage({type: 'ready'});
    } else if (m.type === 'scan') {
      const res = HFHScan.scan(m.img, R, T, {allow: m.allow ? new Set(m.allow) : null, onProg: f => self.postMessage({type: 'prog', id: m.id, f})});
      self.postMessage({type: 'done', id: m.id, res});
    }
  } catch (err) { self.postMessage({type: 'error', id: m.id, msg: String(err && err.message || err)}); }
};
