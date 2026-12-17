/* Round portraits like the game (17.12.2026, Emder: "die Hintergründe der Charaktere … genauso wie im Spiel").
   The pictures in /img/game/ are the game's own: portrait/bg1..6 = the round background of each rarity (UI_System_Public_04/03/05/02/06/44),
   ring = ui_team_head, lv = ui_team_bg02, power = ui_team_strength, pos-* = B-bzgn_juese_*, head/<card id>.webp = the game's head picture.
   The places and sizes come from the game's team menu (prefab NewTeamView, node PlayerField7, 102 units = one portrait); see hub/portrait.css.
   The CC and the Peak simulator call HFH_GP.bench() for a bench place; without this file they draw their old circle. */
(function () {
  "use strict";
  var B = "/img/game/";
  var RARE = { N: 1, R: 2, SR: 3, SSR: 4, UR: 5, SP: 6 };
  var POS = { WS: "WS", MB: "MB", OP: "OP", S: "S", Li: "L", L: "L" };
  // cards with a head picture from the game; the others (JP-only cards not in the Global files) keep the hub's own picture
  var HEADS = {}; "1101 1102 1103 1104 1105 1106 1107 1108 1109 1110 1111 1112 1131 1133 1134 1135 1136 1139 1140 1141 1142 1201 1202 1203 1204 1206 1207 1212 1213 1216 1231 1234 1246 1301 1302 1303 1304 1305 1306 1307 1309 1311 1312 1331 1333 1335 1341 1401 1403 1404 1405 1409 1410 1412 1501 1502 1503 1506 1507 1508 1511 1512 1513 1527 1533 1536 1537 1557 1601 1603 1604 1605 1608 1610 1612 1614 1702 1703 1704 1705 1707 1711 1712 2001 2021 2201 2202 2203 2204 2205 2207 2211 2301 2510 2513 2605 2606 2701 2702 2704 2705 2707 2710 2711 2713 2714 2715 3101 3102 3103 3104 3105 3106 3201 3202 3203 3205 3206 3210 3212 5001 5003 5004 5005 5101 5102 5103 5104 5201 5202 5203 5204 5205 5206 5301 5302 5303 5304 5305 5306 5401 5402 5501 5502 5503 5504 5505 5506 5507 5601 5602 5603 5604 5605 5701 5702 5703 5704 5801 5802 5901 5902 5903 6001 6002 6101 6102".split(" ").forEach(function (i) { HEADS[i] = 1; });
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); };
  if (typeof document !== "undefined") document.documentElement.classList.add("gp-on");   // hub/portrait.css: the empty bench place
  window.HFH_GP = {
    base: B,
    rare: function (r) { return RARE[r] || 3; },
    head: function (id) { return HEADS[id] ? B + "head/" + id + ".webp" : ""; },
    pos: function (p) { return POS[p] ? B + "portrait/pos-" + POS[p] + ".png" : ""; },
    /* The inside of a bench place. o: {c: card (id, rarity, pos), lv, power: text or "", alt: the hub's own head picture (html) for cards without a game head} */
    bench: function (o) {
      var c = o.c, h = this.head(c.id), p = this.pos(c.pos);
      return '<i class="gp-bg" data-r="' + this.rare(c.rarity) + '"></i>'
        + (h ? '<img class="gp-hd" src="' + h + '" alt="" draggable="false" decoding="async">' : '<span class="gp-alt">' + (o.alt || "") + "</span>")
        + '<i class="gp-ring"></i>'
        + (p ? '<img class="gp-pos" src="' + p + '" alt="" draggable="false">' : "")
        + (o.lv ? '<b class="gp-lv" aria-hidden="true">' + esc(o.lv) + "</b>" : "")
        + (o.power ? '<span class="gp-pw" aria-hidden="true"><i></i>' + esc(o.power) + "</span>" : "");
    }
  };
})();
