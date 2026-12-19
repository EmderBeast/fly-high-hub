/* Peak Challenge: Spieler auf dem Spielfeld ziehen wie im CC-Simulator (19.12.2026, Emder: "überall wo man Teams baut").
   Ziehen auf einen besetzten Platz (Feld, Libero, Bank) tauscht die beiden Spieler, auf einen leeren Platz verschiebt.
   Maus: sofort ziehen. Touch: kurz halten, dann ziehen (die Seite scrollt sonst normal). Libero-Platz nur Liberos,
   Positionen 1-6 keine Liberos. Loslassen außerhalb = nichts passiert. Nutzt HFH.peakDrag (S, memberAt, ch, short,
   markChanged, render, toast) aus peak/index.html. */
(function () {
  const A = window.HFH && HFH.peakDrag; if (!A) return;
  const { S, memberAt, ch, short, markChanged, render, toast } = A;
  let drag = null, quietUntil = 0;
  const fits = (kind, p) => !p || kind === 'bench' || (kind === 'libero' ? ch(p.id).pos === 'Li' : ch(p.id).pos !== 'Li');
  const ok = (d, kind, idx) => !(kind === d.kind && idx === d.idx) && fits(kind, d.p) && fits(d.kind, memberAt(S[S.side], kind, idx));
  const placeName = (kind, idx) => kind === 'slot' ? `Position ${idx}` : kind === 'libero' ? 'Libero' : 'Bank';

  function swap(side, a, b) {
    const T = S[side], pa = memberAt(T, a.kind, a.idx), pb = memberAt(T, b.kind, b.idx);
    const bench = (T.bench || []).filter(Boolean);
    const put = (kind, idx, p) => { if (kind === 'slot') T.slots[idx] = p || null; else if (kind === 'libero') T.libero = p || null; else bench[idx] = p || null; };
    put(b.kind, b.idx, pa); put(a.kind, a.idx, pb);
    T.bench = bench.filter(Boolean);
    // Pläne, die nicht mehr passen, fallen weg (wie im CC-Simulator)
    const court = new Set(Object.values(T.slots).filter(Boolean).map(p => p.id));
    const starters = new Set([...court, ...(T.libero ? [T.libero.id] : [])]);
    const onBench = new Set(T.bench.map(p => p.id));
    let subs = (T.subs || []).slice(), changed = true;
    while (changed) {
      const n = subs.length;
      subs = subs.filter(s => (!s.in || onBench.has(+s.in) || (court.has(+s.in) && subs.some(o => o !== s && +o.out === +s.in))) && (!s.out || court.has(+s.out) || (onBench.has(+s.out) && subs.some(o => o !== s && +o.in === +s.out))));
      changed = subs.length !== n;
    }
    T.subs = subs;
    if (T.serveSub && !(court.has(+T.serveSub.out) && onBench.has(+T.serveSub.in))) T.serveSub = null;
    const comes = new Set(subs.map(s => +s.in).filter(Boolean));
    if (T.opening) T.opening = T.opening.map(id => id && (court.has(+id) || comes.has(+id)) ? id : null);
    for (const k of ['attackRest', 'blockLead']) if (T[k] && !court.has(+T[k]) && !comes.has(+T[k])) T[k] = null;
    if (T.finisher && !court.has(+T.finisher) && !comes.has(+T.finisher)) T.finisher = null;
    if (T.coach && T.coach.target && T.coach.target !== 'random' && !starters.has(+T.coach.target)) T.coach.target = 'random';
    markChanged(side); render();
    const x = short(pa.id);
    toast(pb ? `Getauscht: ${x} ⇄ ${short(pb.id)}` : `${x} → ${placeName(b.kind, b.idx)}`);
  }

  function down(e) {
    const el = e.target.closest && e.target.closest('#court [data-kind]:not(.empty)');
    if (!el || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const kind = el.dataset.kind, idx = +el.dataset.idx, p = memberAt(S[S.side], kind, idx); if (!p) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    drag = { kind, idx, p, el, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, over: null, ghost: null, timer: null, touch: e.pointerType !== 'mouse' };
    if (drag.touch) drag.timer = setTimeout(() => { if (drag && !drag.on) start(); }, 280);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
  }
  function start() {
    const c = ch(drag.p.id); drag.on = true;
    const g = document.createElement('div'); g.className = `dragghost r-${c.rarity.toLowerCase()}`;
    g.innerHTML = `${HFH.ART && HFH.ART.head ? HFH.ART.head(c) : ''}<small></small>`; g.querySelector('small').textContent = short(c.id);
    if (window.HFH_GP) { g.classList.add('gp'); try { g.innerHTML = `${HFH_GP.bench({ c, alt: HFH.ART.head(c) })}<small></small>`; g.querySelector('small').textContent = short(c.id); } catch (x) {} }
    document.body.appendChild(g); drag.ghost = g; drag.el.classList.add('drag-src'); document.body.classList.add('dragging');
    pos(); if (drag.touch && navigator.vibrate) { try { navigator.vibrate(12); } catch (x) {} }
  }
  function pos() {
    drag.ghost.style.transform = `translate(${drag.x}px, ${drag.y}px) translate(-50%, -${drag.touch ? 120 : 50}%)`;
    const u = document.elementFromPoint(drag.x, drag.y), t = u && u.closest('#court [data-kind]');
    if (t === drag.over) return;
    if (drag.over) drag.over.classList.remove('dz-ok', 'dz-no');
    drag.over = t && t !== drag.el ? t : null;
    if (drag.over) drag.over.classList.add(ok(drag, drag.over.dataset.kind, +drag.over.dataset.idx) ? 'dz-ok' : 'dz-no');
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX; drag.y = e.clientY;
    const far = Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 8;
    if (!drag.on) { if (!drag.touch && far) start(); else if (drag.touch && far) { stop(); return; } else return; }
    e.preventDefault(); pos();
  }
  function stop() {
    if (!drag) return;
    clearTimeout(drag.timer); if (drag.ghost) drag.ghost.remove(); if (drag.over) drag.over.classList.remove('dz-ok', 'dz-no');
    drag.el.classList.remove('drag-src'); document.body.classList.remove('dragging');
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel);
    if (drag.on) quietUntil = Date.now() + (drag.touch ? 400 : 60);
    drag = null;
  }
  function cancel(e) { if (drag && e.pointerId === drag.id) stop(); }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag, t = d.on && d.over; stop(); if (!t) return;
    const kind = t.dataset.kind, idx = +t.dataset.idx;
    if (!ok(d, kind, idx)) { toast(kind === 'libero' ? 'Auf den Libero-Platz passt nur ein Libero.' : 'Ein Libero kann nur auf dem Libero-Platz spielen.'); return; }
    swap(S.side, { kind: d.kind, idx: d.idx }, { kind, idx });
  }
  document.addEventListener('pointerdown', down);
  // der Klick direkt nach dem Loslassen öffnet nicht die Spielerauswahl
  document.addEventListener('click', e => { if (Date.now() < quietUntil && e.target.closest && e.target.closest('#court')) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('touchmove', e => { if (drag && drag.on) e.preventDefault(); }, { passive: false });
  document.addEventListener('dragstart', e => { if (drag || (e.target.closest && e.target.closest('#court'))) e.preventDefault(); });
  HFH.peakDragSwap = swap;
})();
