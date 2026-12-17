/* Peak Challenge – bar at the bottom on phones (08.12.2026): Meta, Aufstellung, Verbessern and Tierliste with one tap instead of the
 * ☰ menu. The buttons only click the matching button of the side menu (#snav), so the page and the hub's addresses (#peak/meta …)
 * work as before; the labels are the menu's own (already translated). */
(function () {
  'use strict';
  const PICK = [0, 1, 3, 5];   // order of #snav: Meta, Aufstellung, Inventar, Verbessern, Team Coach, Tierliste, ...
  const ICON = [
    '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M12 4v16"/>',
    '<path d="M12 19V5M5 12l7-7 7 7"/>',
    '<path d="M4 6h16M4 12h11M4 18h6"/>'
  ];
  const nav = document.createElement('nav'); nav.className = 'pk-bnav'; nav.setAttribute('aria-label', 'Schnellwahl');
  document.body.appendChild(nav);
  const menu = () => [...document.querySelectorAll('#snav > button, #snav button')].filter(b => !b.id);
  const sync = () => {
    const m = menu(); if (!m.length) return;
    if (!nav.children.length) nav.innerHTML = PICK.map((k, i) => `<button type="button" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[i]}</svg><span></span></button>`).join('');
    nav.querySelectorAll('button').forEach(b => { const s = m[+b.dataset.k]; if (!s) return; b.querySelector('span').textContent = s.textContent.trim(); b.setAttribute('aria-current', s.getAttribute('aria-current') ? 'page' : 'false'); });
  };
  nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const s = menu()[+b.dataset.k]; if (s) s.click(); setTimeout(sync, 50); });
  const sn = document.getElementById('snav');
  if (sn) new MutationObserver(sync).observe(sn, {subtree: true, childList: true, attributes: true, attributeFilter: ['aria-current'], characterData: true});
  sync();
})();
