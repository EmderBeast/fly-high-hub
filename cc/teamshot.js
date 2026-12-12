// "Team herunterladen" im CC-Simulator (12.12.2026): die Aufstellung als PNG wie ein Screenshot, darunter die Wechsel
// (wer geht raus, wer kommt rein, nach welcher Rallye), der Libero-Wechsel, Auto-Wechsel und der Coach.
// Eigenständiges Zusatzskript wie ../peak/teamwhy.js: liest das aktive Team aus localStorage (hfh-cc-sim-v1:team),
// das Spielfeld wird direkt aus der Seite (#court .bstage) abfotografiert. Bild per html-to-image (MIT, ./html-to-image.js).
(function () {
  'use strict';
  const LS = 'hfh-cc-sim-v1';
  const get = (k, d) => { try { const v = localStorage.getItem(LS + ':' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const HFH = () => window.HFH || {};
  const T9 = {
    de: {btn: 'Team herunterladen', wait: 'Bild wird erstellt …', ok: 'Bild gespeichert ✓', bad: 'Bild konnte nicht erstellt werden.', subs: 'Wechsel', none: 'Keine Wechsel geplant', after: n => `nach Rallye ${n}`, pos: s => `Pos ${s}`, li: 'Libero-Wechsel', liFor: x => `Libero für ${x}`, liOff: 'Libero spielt nicht', noLi: 'Kein Libero', auto: 'Auto-Wechsel', on: 'an', off: 'aus', coach: 'Coach', serve: 'Aufschlag-Voreinstellung'},
    en: {btn: 'Download team', wait: 'Making image …', ok: 'Image saved ✓', bad: 'Could not make the image.', subs: 'Subs', none: 'No subs planned', after: n => `after rally ${n}`, pos: s => `pos ${s}`, li: 'Libero switch', liFor: x => `Libero for ${x}`, liOff: 'Libero does not play', noLi: 'No libero', auto: 'Auto switch', on: 'on', off: 'off', coach: 'Coach', serve: 'Server pre-setting'},
    fr: {btn: "Télécharger l'équipe", wait: "Création de l'image …", ok: 'Image enregistrée ✓', bad: "Impossible de créer l'image.", subs: 'Remplacements', none: 'Aucun remplacement prévu', after: n => `après l'échange ${n}`, pos: s => `pos ${s}`, li: 'Changement du libéro', liFor: x => `Libéro pour ${x}`, liOff: 'Le libéro ne joue pas', noLi: 'Pas de libéro', auto: 'Changement auto', on: 'oui', off: 'non', coach: 'Coach', serve: 'Pré-réglage du service'},
    es: {btn: 'Descargar equipo', wait: 'Creando imagen …', ok: 'Imagen guardada ✓', bad: 'No se pudo crear la imagen.', subs: 'Cambios', none: 'Sin cambios planeados', after: n => `tras el punto ${n}`, pos: s => `pos ${s}`, li: 'Cambio del líbero', liFor: x => `Líbero por ${x}`, liOff: 'El líbero no juega', noLi: 'Sin líbero', auto: 'Cambio automático', on: 'sí', off: 'no', coach: 'Entrenador', serve: 'Saque preconfigurado'}
  };
  const L = () => T9[HFH().LANG] || T9[(document.documentElement.lang || 'de').slice(0, 2)] || T9.en;

  const chr = id => { const D = HFH().DATA; return D && D.charById ? D.charById[+id] : null; };
  const nm = id => { const c = chr(id); if (!c) return String(id || ''); try { return HFH().shortName ? HFH().shortName(c.name) : c.name; } catch (e) { return c.name; } };
  const head = id => { try { return HFH().imgUrl ? HFH().imgUrl('head', +id) : ''; } catch (e) { return ''; } };
  const coachImg = id => { try { return HFH().imgUrl ? HFH().imgUrl('coach', +id) : ''; } catch (e) { return ''; } };
  const coachName = id => { const D = HFH().DATA, c = D && (D.coaches || []).find(x => +x.id === +id); return c ? c.name : ''; };

  // html-to-image erst beim ersten Klick laden
  let libP = null;
  const lib = () => libP || (libP = window.htmlToImage ? Promise.resolve(window.htmlToImage) : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'html-to-image.js';
    s.onload = () => res(window.htmlToImage); s.onerror = () => { libP = null; rej(new Error('html-to-image')); };
    document.head.appendChild(s);
  }));

  async function saveBlob(blob, filename) {
    let DLc = null; try { DLc = await (window.claude && window.claude.use ? window.claude.use('downloads') : null); } catch (e) { DLc = null; }
    if (!DLc && blob && !window.claude) { const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); return true; }
    if (!DLc || !blob) return false;
    try { await DLc.save({filename, data: new Uint8Array(await blob.arrayBuffer())}); return true; } catch (e) { return e && e.code === 'declined' ? null : false; }
  }
  const fileName = n => { const d = new Date(), z = x => String(x).padStart(2, '0'); return 'HFH_CC_Team_' + (String(n || 'Team').normalize('NFKD').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'Team') + '_' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + '.png'; };

  // Kopf mit Rahmen in Seltenheitsfarbe
  const RC = {SP: '#c06bff', UR: '#ff6a3d', SSR: '#e3a21a', SR: '#9fadbd', R: '#3c78c8', N: '#7d838c'};
  const face = (id, sz) => { const c = chr(id), u = head(id); return `<span style="display:inline-block;width:${sz}px;height:${sz}px;border-radius:50%;overflow:hidden;flex:none;background:#1b2a3a;border:3px solid ${RC[c && c.rarity] || '#7d838c'};box-sizing:border-box">${u ? `<img src="${u}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">` : ''}</span>`; };
  const who = (id, sub) => `<span style="display:inline-flex;align-items:center;gap:10px;min-width:0">${face(id, 54)}<span style="display:flex;flex-direction:column;min-width:0"><b style="font-size:20px;color:#fff;white-space:nowrap">${esc(nm(id))}</b>${sub ? `<small style="font-size:14px;color:#9fb3c8">${esc(sub)}</small>` : ''}</span></span>`;

  // die Wechsel-Leiste unter dem Spielfeld
  function infoHtml(T) {
    const l = L(), slotOf = id => { for (let s = 1; s <= 6; s++) { const p = T.slots && T.slots[s]; if (p && +p.id === +id) return s; } return 0; };
    const subs = (T.subs || []).filter(x => x && x.out && x.in).slice().sort((a, b) => (+a.afterRally || 1) - (+b.afterRally || 1));
    const card = 'background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px 16px';
    const h = t => `<div style="font:800 15px sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7fd8e6;margin-bottom:10px">${esc(t)}</div>`;
    const rows = subs.length ? subs.map(x => { const ps = slotOf(x.out);
      return `<div style="display:flex;align-items:center;gap:14px;padding:6px 0"><span style="flex:none;width:150px;font:700 17px sans-serif;color:#ffd166">${esc(l.after(+x.afterRally || 1))}${ps ? `<br><small style="font-weight:600;color:#9fb3c8">${esc(l.pos(ps))}</small>` : ''}</span>${who(x.out)}<span style="font:800 26px sans-serif;color:#7fd8e6;flex:none">→</span>${who(x.in)}</div>`; }).join('')
      : `<div style="color:#9fb3c8;font-size:18px">${esc(l.none)}</div>`;
    const liId = T.libero && T.libero.id, lf = T.liberoFor || 'MB';
    const liBox = `<div style="${card}">${h(l.li)}${liId ? `<div style="display:flex;align-items:center;gap:12px">${who(liId, lf === 'off' ? l.liOff : l.liFor(lf))}</div>` : `<div style="color:#9fb3c8;font-size:18px">${esc(l.noLi)}</div>`}
      <div style="margin-top:10px;font-size:16px;color:#cfe3ee">${esc(l.auto)}: <b style="color:${T.autoSwitch ? '#7ee787' : '#9fb3c8'}">${esc(T.autoSwitch ? l.on : l.off)}</b></div>
      ${T.serveSub && T.serveSub.out && T.serveSub.in ? `<div style="margin-top:6px;font-size:16px;color:#cfe3ee">${esc(l.serve)}: <b style="color:#fff">${esc(nm(T.serveSub.out))} → ${esc(nm(T.serveSub.in))}</b></div>` : ''}</div>`;
    const co = T.coach && T.coach.id ? T.coach.id : 0, cu = co ? coachImg(co) : '';
    const coBox = co ? `<div style="${card}">${h(l.coach)}<div style="display:flex;align-items:center;gap:12px"><span style="display:inline-block;width:64px;height:64px;border-radius:12px;overflow:hidden;background:#1b2a3a;flex:none">${cu ? `<img src="${cu}" style="width:100%;height:100%;object-fit:cover;display:block" alt="">` : ''}</span><b style="font-size:20px;color:#fff">${esc(coachName(co))}</b></div></div>` : '';
    return `<div style="display:grid;grid-template-columns:1.7fr 1fr;gap:14px;margin-top:14px;font-family:sans-serif">
      <div style="${card}">${h(l.subs + ' (' + subs.length + '/4)')}${rows}</div>
      <div style="display:flex;flex-direction:column;gap:14px">${liBox}${coBox}</div></div>`;
  }

  // das aktive Team: direkt von der Seite (HFH.ccState), sonst aus dem Speicher (Profil, Tab)
  function cur() {
    try { const x = HFH().ccState && HFH().ccState(); if (x && x.team) return {team: x.team, name: x.teamName || 'Team'}; } catch (e) {}
    const pr = get('profiles', null), pk = get('prof', 'mine'), p = pr && pr[pk], t = p && p.teams && p.teams[p.cur];
    if (t && t.team) return {team: t.team, name: t.name || 'Team'};
    return {team: get('team', null), name: get('teamName', 'Team')};
  }
  async function shoot(btn) {
    const l = L(), stage = document.querySelector('#court .bstage'), st = cur(), T = st.team;
    if (!stage || !T) return;
    const msg = document.getElementById('tshotMsg');
    const say = t => { if (msg) { msg.textContent = t; msg.hidden = !t; clearTimeout(say.t); if (t && t !== l.wait) say.t = setTimeout(() => { msg.hidden = true; }, 3500); } };
    say(l.wait); btn.disabled = true;
    const W = 1280;
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:-30000px;top:0;width:${W}px;padding:16px;box-sizing:border-box;background:#0d1622;color:#fff;font-family:sans-serif`;
    try {
      const H = await lib();
      const skip = n => !(n.classList && (n.classList.contains('bs-rot') || n.classList.contains('tshot-b') || n.id === 'tshotMsg'));
      // Spielfeld direkt aus der Seite: gleiche Breite am PC und Handy (pixelRatio passend)
      const sw = stage.getBoundingClientRect().width || 1, pr = (W - 32) * 2 / sw;
      const opt = {pixelRatio: pr, filter: skip, cacheBust: false, style: {margin: '0', borderRadius: '14px', transform: 'none'}};
      await H.toPng(stage, Object.assign({}, opt, {pixelRatio: 1}));   // erster Lauf lädt die Bilder (Safari braucht das)
      const sel = [...stage.querySelectorAll('.sel')]; sel.forEach(x => x.classList.remove('sel'));
      let court; try { court = await H.toPng(stage, opt); } finally { sel.forEach(x => x.classList.add('sel')); }
      const n = st.name;
      box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin:0 4px 12px"><b style="font-size:28px">${esc(n)}</b><span style="font-size:15px;font-weight:600;color:#7fd8e6">fly-high-hub.pages.dev · CC-Simulator</span></div>
        <img src="${court}" style="display:block;width:100%;border-radius:14px" alt="">${infoHtml(T)}`;
      document.body.appendChild(box);
      await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? (im.decode ? im.decode().catch(() => 0) : 0) : new Promise(r => { im.onload = im.onerror = r; })));
      const o2 = {pixelRatio: 2, cacheBust: false, width: W, height: box.offsetHeight, backgroundColor: '#0d1622', style: {left: '0', top: '0', position: 'static'}};
      await H.toBlob(box, o2);
      const blob = await H.toBlob(box, o2);
      const ok = await saveBlob(blob, fileName(n));
      say(ok ? l.ok : ok === null ? '' : l.bad);
    } catch (e) { console.warn('teamshot', e); say(l.bad); }
    finally { box.remove(); btn.disabled = false; }
  }

  // Knopf oben im Spielfeld, links neben der Bank; nach jedem Neuzeichnen von #court wieder einsetzen
  function css() {
    if (document.getElementById('tshot-css')) return;
    const s = document.createElement('style'); s.id = 'tshot-css';
    s.textContent = `.tshot-b{position:absolute;z-index:6;top:1.2cqw;right:10.5cqw;display:inline-flex;align-items:center;gap:.5em;padding:.45em .95em;border:0;border-radius:99px;background:rgba(13,22,34,.78);color:#fff;font:700 max(11px,1.05cqw) sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.35)}
@media (max-width:700px){.tshot-b{top:auto;bottom:1.4cqw;right:11cqw;padding:.5em .7em;font-size:13px}.tshot-b span+span{display:none}#tshotMsg{top:auto;bottom:calc(1.4cqw + 3em);right:11cqw}}
.tshot-b:hover{background:rgba(54,179,198,.92);color:#04161a}.tshot-b:disabled{opacity:.6;cursor:progress}
#tshotMsg{position:absolute;z-index:6;top:calc(1.2cqw + 2.6em);right:10.5cqw;padding:.3em .8em;border-radius:8px;background:rgba(13,22,34,.85);color:#fff;font:600 max(11px,.95cqw) sans-serif}`;
    document.head.appendChild(s);
  }
  function mount() {
    const stage = document.querySelector('#court .bstage'); if (!stage || stage.querySelector('.tshot-b')) return;
    css();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tshot-b'; b.setAttribute('data-noi18n', '');
    b.innerHTML = `<span aria-hidden="true">📷</span><span>${esc(L().btn)}</span>`; b.title = L().btn; b.setAttribute('aria-label', L().btn);
    b.addEventListener('click', e => { e.stopPropagation(); shoot(b); });
    const m = document.createElement('span'); m.id = 'tshotMsg'; m.hidden = true; m.setAttribute('data-noi18n', ''); m.setAttribute('aria-live', 'polite');
    stage.appendChild(b); stage.appendChild(m);
  }
  function start() {
    const court = document.getElementById('court'); if (!court) return;
    mount(); new MutationObserver(mount).observe(court, {childList: true, subtree: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.HFH_TEAMSHOT = {shoot: () => { const b = document.querySelector('.tshot-b'); if (b) shoot(b); }};
})();
