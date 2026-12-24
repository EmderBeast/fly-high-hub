// Global-Teams der Peak-Meta mit etwas, das es in Global noch gar nicht gibt (24.12.2026). Die Seite zählt eine Karte zu Global, sobald sie in den Global-Dateien steht, und schaut nicht auf die
// Memorys: Die von Hanamaki (Blazing Beach) kommt erst mit seinem Banner. Bot und Web-Chat nannten solche Teams als spielbar, bevor es so weit war.
"use strict";
module.exports = ({ release, made }) => {
  const rel = new Map(release.map((r) => [r.id, r])), open = (r) => r && r.jp && !(r.gl && r.gl <= made);
  return (team) => {
    const all = [...Object.values(team.slots || {}), team.libero, ...(team.bench || [])].filter((p) => p && p.id), ids = new Set(all.map((p) => +p.id)), cards = [...ids].map((id) => rel.get(id)).filter(open);
    // Die Nummer einer SP-Memory endet mit der Nummer ihrer Karte: Sie kommt mit deren Banner. Steht die Karte selbst im Team, reicht deren Hinweis
    const mems = [...new Map(all.filter((p) => p.memory && p.memory.id && !ids.has(p.memory.id % 10000)).map((p) => [p.memory.id, rel.get(p.memory.id % 10000)]))].filter(([, r]) => open(r)).map(([mem, r]) => ({ ...r, mem }));
    // never = noch nie auf einem Global-Banner, last = das Neueste mit einem Global-Tag nach dem Stand der Daten. Der Bau kennt das heutige Datum nicht, deshalb immer mit Tag
    const need = [...cards, ...mems], never = need.filter((r) => !r.gl), last = need.filter((r) => r.gl).sort((a, b) => (a.gl < b.gl ? 1 : -1))[0] || null;
    return need.length ? { never, last } : null;
  };
};
