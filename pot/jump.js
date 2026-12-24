/* Zu einer Karte springen und dort bleiben (24.12.2026), für „Potentials“ (pot/app.js) und „Resonance“ (reso/app.js): HFHJump(() => Element).
   Nach dem Sprung lädt noch die Schrift, der Text der Karten darüber bricht neu um und schiebt die Karte aus dem Bild (am Handy bis 870 px).
   Darum in den ersten Sekunden bei jeder neuen Höhe der Seite noch einmal springen, bis jemand selbst scrollt, tippt oder eine Taste drückt. */
window.HFHJump = (() => {
  const HAND = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  let stop = null;
  return find => {
    if (stop) stop();
    const go = () => { const el = find(); if (el) el.scrollIntoView({ block: 'start' }); }, ro = window.ResizeObserver ? new ResizeObserver(go) : null;
    const end = () => { clearTimeout(t); if (ro) ro.disconnect(); HAND.forEach(e => removeEventListener(e, end, true)); if (stop === end) stop = null; }, t = setTimeout(end, 6000);
    stop = end; HAND.forEach(e => addEventListener(e, end, { capture: true, passive: true }));
    setTimeout(() => { if (stop === end) go(); }, 50); if (ro) ro.observe(document.body);
  };
})();
