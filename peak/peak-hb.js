/* Peak Challenge – a team shown as a small picture, like a team built on hfh-builder.pages.dev (14.11.2026, wish of the user).
 * HFH.hbTeam({ids: [slot 1..6], li, coach, bench: [ids], subIn: {outId: inId}}) gives the HTML of the builder's court: the hall, the
 * six hexagon cards (top 1 6 5, bottom 2 3 4) with picture, name plate, position and specialties, the libero card on the left
 * with the dashed frame, the bench as circles on the right, the specialty counters top left and whistle + coach at the bottom.
 * Sizes are the builder's own, measured from its page and kept in % of the court, so the picture scales as one piece.
 * Not from the builder: a yellow swap mark on a starter who goes out and on the bench player who comes in for him.
 * Needs HFH.DATA.charById, HFH.ART.half (court pictures) and HFH.imgUrl('head' | 'coach'); all pictures of the frame are in here. */
(function (root) {
'use strict';
const HFH = root.HFH = root.HFH || {};
const P = {"bg":"/cc/img/x/a07cb0168094.webp","frame":"/cc/img/x/c410ad4f7f1a.webp","frameLi":"/cc/img/x/3377249d0a86.webp","card":{"SP":"/cc/img/x/fae574e91245.webp","UR":"/cc/img/x/46538c345ece.webp","SSR":"/cc/img/x/3da140b0dd9d.webp","SR":"/cc/img/x/2dfe6da2f2a3.webp","R":"/cc/img/x/56027724a558.webp","N":"/cc/img/x/1462403e38fe.webp"},"circle":{"SP":"/cc/img/x/54c699f35ab6.webp","UR":"/cc/img/x/d9e6a55dfa75.webp","SSR":"/cc/img/x/81407eeba693.webp","SR":"/cc/img/x/bba71cb70b97.webp","R":"/cc/img/x/3bf5a55e0d79.webp","N":"/cc/img/x/1cef5c39055d.webp"},"pos":{"MB":"/cc/img/x/102e32b6c48b.webp","S":"data:image/webp;base64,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","WS":"/cc/img/x/ee27915bfdd3.webp","OP":"/cc/img/x/45c48537dc74.webp","Li":"/cc/img/x/31950e90e90a.webp"},"spec":{"Power":"/cc/img/x/c2d3188031d2.webp","Block":"/cc/img/x/dd8c880148bf.webp","Quick":"/cc/img/x/b7b520eff60e.webp","Receive":"/cc/img/x/b9ac91b65dee.webp","Serve":"/cc/img/x/9cb2020a45c2.webp","Set":"/cc/img/x/ea82be9cf875.webp"},"whistle":"/cc/img/x/99ecb426451b.webp","supBg":"/cc/img/x/e58430d87856.webp","empty":"data:image/webp;base64,UklGRiADAABXRUJQVlA4WAoAAAAQAAAAUwAAUwAAQUxQSKMCAAABBkq0th2SpK/tzqq2bZsr27bt3tk2lrZte2x7pm2UGRnxLyL+0P/N/v0jYgIQaA4AsU16zbzwyx/vTQFYjz87tHpE64JZpCTNIqVQ5ui3/bEA8D4FmcImPbWwc1lVyi/+53WcYZPLBJI+n1tUgZiZnxhaeHZjv9Q/bDMNe1BA+owQFV38ixEW/WfPsBQ9YUjDoPWJ8uQYTOx8EfZHsx3sWaSeiu0UoY97dDeo0heEkn/GBlLpC6Fm9Hm5AKq/EaroD/Vz+dVNKBvVOr1+CQLgrVy8UlqTP/Gqva7pR5rWpqOF8FiOJizH+/nI8x8MxN33NEIzALT20OG+zZKGzW2GhwuaiX2V3PRI4wI9XUQ0H3CxkJNhsudRwaQFpEmmRQUjmVOcfhWcmD86dE9mBXHdbMeYSTtEQCSZmfS4CKEDN0ZcO8J8bpA2l/BOsPtj3jJx/Dwv2zmJH6PJZIYwaEUaQ8sOcnT0e4OhG+8Ewz/+xxE+sGSwlMLSG4bMj38xlPnnNxz9coehlIt7GMLWYQyljS/HUFybAk/4eRVb4BY7xudZCqxmJ2lplgJd2HnXOYvW7DzLAiq/IY2ZkwREenDTnQCU/4OXR2SP9OCltwPwNSeapJM50bIGF/nQDWToz4cmt1sTbZZUnaQd+V2Bi4iH+c9ZmJOLPK7+UsC0K2BBsp+8y6COJj+/VI58HflcsXb+oIZa7chrFilFbUB4TKkAWhGArMjiBzIBrUbjXDb3bnpeMA2twE2KUBAotkuBP0+UJD9dAePN0G0mfz2g7oVwnalAoQD6XwzPv73Id29oMPlrmxW4OYtCPu6ECDru6lJSsMzm7x+9M3y7O7pCiRgVAPTe8sifvXN7N4ghlYu0n77zW62dHn1+dM3gBtSiQm78/wIAVlA4IFYAAACwBACdASpUAFQAPlEokkcjoqGhIOgAcAoJaQAAB3ZVfMJTT3RQOZe41ADXtDngAP76gBpDt7KjIkiSFInnNTO14AKNlO5m7v4cjvZbjbvRxO8YXAAAAA==","ring":"/cc/img/x/a7e2099a6afe.webp","rotate":"/cc/img/x/9869decabb3a.webp"};
const CSS = `
.hb{position:relative;display:block;width:100%;aspect-ratio:16/8.5;container-type:inline-size;overflow:hidden;border-radius:10px;background:#274a66 center/100% 100% no-repeat;font-family:"Arial Narrow",Arial,sans-serif;line-height:1;user-select:none;-webkit-user-select:none}
.hb *{box-sizing:border-box}
.hb img{position:absolute;display:block;max-width:none;pointer-events:none}
.hb-c{position:absolute;width:14%;height:39.47%}
.hb-c .fr{left:0;top:.6%;width:100%;height:96.8%}
.hb-c .bg{left:1%;top:2.5%;width:100%;height:95%}
.hb-c .pl{left:5%;top:75.6%;width:90%;height:17.4%;z-index:1}
.hb-c .nm{position:absolute;left:4%;width:92%;top:77%;height:13%;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#1a1818;font-weight:700;font-size:max(1.15cqw,4px);line-height:1.12;white-space:nowrap;overflow:hidden;letter-spacing:-.01em}
.hb-c .nm span{display:block}
.hb-c .bd{position:absolute;left:6.25%;top:5.5%;width:86.5%;height:86.5%;overflow:hidden;z-index:0;clip-path:polygon(50% 0%,100% 11.2%,99.5% 89%,50% 99.5%,1% 89.5%,1% 11.2%)}
.hb-c .bd .hp{position:absolute;background-repeat:no-repeat}
.hb-c .bd .pic{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}
.hb .fig{display:none}
.hb-c .po{right:7%;top:15%;width:20%;z-index:1}
.hb-c .sp{position:absolute;left:8%;bottom:25%;width:16%;z-index:1;display:flex;flex-direction:column}
.hb-c .sp img{position:static;width:100%}
.hb-c .no{position:absolute;left:50%;top:98%;width:15%;aspect-ratio:1;transform:translateX(-50%);z-index:2;border-radius:50%;background:#2b2f3a;border:max(.12cqw,1px) solid #e9edf4;color:#fff;font:700 1.5cqw/1 Arial,sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 2px rgba(0,0,0,.5)}
.hb-c .sw,.hb-b .sw{position:absolute;z-index:3;display:flex;align-items:center;justify-content:center;border-radius:99px;background:#ffd23e;color:#2a2100;font:700 max(1.2cqw,7px)/1 Arial,sans-serif;box-shadow:0 1px 2px rgba(0,0,0,.55)}
.hb-c .sw{left:9%;top:11%;width:19%;aspect-ratio:1}
.hb-c .sw svg,.hb-b .sw svg{width:72%;height:72%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.hb-c.e .fr{opacity:.9}
.hb-b{position:absolute;left:91.5%;width:7%;height:14.25%}
.hb-b .ci{left:5%;top:8.4%;width:90%}
.hb-b .hw{position:absolute;left:7.5%;top:7.5%;width:85%;height:85%;border-radius:50%;overflow:hidden;z-index:1}
.hb-b .hw img{left:-2.5%;top:0;width:105%}
.hb-b .po{right:15%;bottom:10%;width:30%;z-index:2}
.hb-b .sw{left:-2%;bottom:4%;height:34%;padding:0 5%;gap:3%;min-width:44%}
.hb-b .sw svg{width:auto;height:70%;aspect-ratio:1}
.hb-b .eb{left:10%;top:14%;width:80%;opacity:.75}
.hb-b .er{left:0;top:1.2%;width:100%;opacity:.8}
.hb-s{position:absolute;left:2%;top:5%;width:12%;z-index:3}
.hb-s span{position:relative;display:flex;align-items:center;height:0;padding-bottom:35%;margin-bottom:6.5%}
.hb-s span img{left:16%;top:0;width:35%}
.hb-s span b{position:absolute;left:61%;top:50%;transform:translateY(-50%);color:#fff;font:400 max(2cqw,8px)/1 Arial,sans-serif;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.hb .rt{left:5%;bottom:15%;width:5%;border-radius:50%}
.hb .sb{left:43.05%;top:87.1%;width:16.8%;height:11.4%;z-index:1}
.hb .wh{left:43.4%;top:86.9%;width:5.7%;z-index:2}
.hb-co{position:absolute;left:49.9%;top:87.3%;width:5.5%;aspect-ratio:1;z-index:2;border-radius:50%;overflow:hidden;background:linear-gradient(#ffe27a,#f5a623);box-shadow:0 0 0 max(.18cqw,1px) #fff,0 1px 3px rgba(0,0,0,.5)}
.hb-co img{left:0;top:0;width:100%;height:100%;object-fit:cover}
.hb-co .fig,.hb-co svg{display:none}
.pk-tb.hb-wrap{display:block}
`;
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[m]));
const SW = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4h7M7 2l2 2-2 2M10 8H3M5 6 3 8l2 2"/></svg>';
const XY = {0: [16.75, 41.91], 2: [34.25, 41.91], 3: [51.75, 41.91], 4: [69.25, 41.91], 1: [25.55, 2.45], 6: [43, 2.45], 5: [60.45, 2.45]};
const SPECS = ['Power', 'Block', 'Quick', 'Receive'];
let styled = false;
function style() {
  if (styled || !root.document) return; styled = true;
  const s = root.document.createElement('style'); s.id = 'peak-hb-css'; s.textContent = CSS + `.hb{background-image:url(${P.bg})}`;
  root.document.head.appendChild(s);
}
const chr = id => HFH.DATA && HFH.DATA.charById && HFH.DATA.charById[id];
const rar = c => P.card[c.rarity] ? c.rarity : 'N';
function card(slot, id, out) {
  const [x, y] = XY[slot], c = id && chr(id), pos = `left:${x}%;top:${y}%`, li = slot === 0;
  if (!c) return `<span class="hb-c e" style="${pos}"><img loading="lazy" class="fr" src="${li ? P.frameLi : P.frame}" alt="">${li ? '' : `<i class="no">${slot}</i>`}</span>`;
  const m = /^(.*?)\s*(\([^()]*\))?\s*$/.exec(c.name) || [0, c.name, ''];
  let art = ''; try { art = HFH.ART && HFH.ART.half ? HFH.ART.half(c) : ''; } catch (e) { art = ''; }
  const sp = (c.specialty || []).filter(k => P.spec[k]).map(k => `<img loading="lazy" src="${P.spec[k]}" alt="">`).join('');
  return `<span class="hb-c" style="${pos}" title="${esc(c.name)}"><img loading="lazy" class="fr" src="${li ? P.frameLi : P.frame}" alt="">${li ? '' : `<i class="no">${slot}</i>`}<img loading="lazy" class="bg" src="${P.card[rar(c)]}" alt="">${HFH.PH && HFH.PH.plate ? `<img loading="lazy" class="pl" src="${HFH.PH.plate}" alt="">` : ''}<span class="nm" data-noi18n><span>${esc(m[1])}</span>${m[2] ? `<span>${esc(m[2])}</span>` : ''}</span><span class="bd">${art}</span><img loading="lazy" class="po" src="${P.pos[c.pos] || P.pos.WS}" alt="${esc(c.pos)}"><span class="sp">${sp}</span>${out ? `<i class="sw" title="wird ausgewechselt">${SW}</i>` : ''}</span>`;
}
function benchCell(i, id, forSlot) {
  const c = id && chr(id), top = `top:${(i * 14.25).toFixed(2)}%`;
  if (!c) return `<span class="hb-b" style="${top}"><img loading="lazy" class="eb" src="${P.empty}" alt=""><img loading="lazy" class="er" src="${P.ring}" alt=""></span>`;
  const u = HFH.imgUrl ? HFH.imgUrl('head', c.id) : '';
  return `<span class="hb-b" style="${top}" title="${esc(c.name)}"><img loading="lazy" class="ci" src="${P.circle[rar(c)]}" alt=""><span class="hw">${u ? `<img loading="lazy" src="${u}" alt="">` : ''}</span><img loading="lazy" class="po" src="${P.pos[c.pos] || P.pos.WS}" alt="${esc(c.pos)}">${forSlot ? `<i class="sw" data-noi18n title="kommt für Platz ${forSlot}">${SW}${forSlot}</i>` : ''}</span>`;
}
// o: {ids: [id of slot 1..6], li, coach: {id, name} | null, bench: [ids], subIn: {outId: inId}}
HFH.hbTeam = function (o) {
  style();
  const ids = (o.ids || []).map(Number), subIn = o.subIn || {}, slotOf = {}; ids.forEach((id, i) => { slotOf[id] = i + 1; });
  const inFor = {}; for (const k in subIn) if (slotOf[+k]) inFor[+subIn[k]] = slotOf[+k];
  const on = ids.map(chr).filter(Boolean), lib = o.li && chr(o.li);
  const cnt = SPECS.map(k => { const pool = k === 'Receive' && lib ? on.concat(lib) : on; return `<span><img loading="lazy" src="${P.spec[k]}" alt="${k}"><b data-noi18n>${pool.filter(c => (c.specialty || []).includes(k)).length}/${k === 'Receive' ? 7 : 6}</b></span>`; }).join('');
  const bench = (o.bench || []).map(Number).filter(chr).slice(0, 6); while (bench.length < 6) bench.push(0);
  let co = ''; if (o.coach && o.coach.id) { const u = HFH.imgUrl ? HFH.imgUrl('coach', o.coach.id) : ''; co = `<span class="hb-co" title="Coach ${esc(o.coach.name || '')}">${u ? `<img loading="lazy" src="${u}" alt="">` : ''}</span>`; }
  const names = on.map(c => c.name).join(', ');
  return `<span class="pk-tb hb-wrap"><span class="hb" role="img" aria-label="Team wie im HFH-Builder: ${esc(names)}"><span class="hb-s">${cnt}</span><img loading="lazy" class="rt" src="${P.rotate}" alt="">${card(0, o.li, false)}${[2, 3, 4, 1, 6, 5].map(s => card(s, ids[s - 1], !!subIn[ids[s - 1]])).join('')}${bench.map((id, i) => benchCell(i, id, inFor[id])).join('')}<img loading="lazy" class="sb" src="${P.supBg}" alt=""><img loading="lazy" class="wh" src="${P.whistle}" alt="">${co}</span></span>`;
};
})(typeof window !== 'undefined' ? window : globalThis);
