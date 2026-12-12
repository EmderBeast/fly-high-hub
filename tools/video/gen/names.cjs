// Kurzformen der Kartenversionen wie im Hub (Oikawa ScF, Kuroo Flag, Koganegawa SpF ...), gemeinsam für alle Generatoren
const ABBR = { "School Festival": "ScF", "School Flag": "Flag", "Sports Festival": "SpF", "Winter Break": "WB", "Winter Sports": "WS", "Term-End": "TE", "Fireworks Festival": "FF", "Blazing Beach": "BB", "After-School": "AS", "Halloween": "Hw", "Jazz": "Jazz", "Sakura": "Sakura", "Practice": "Practice", "Cleanup": "Cleanup" };
module.exports = { abbr: (set) => ABBR[set] || set.split(/[ -]/).map((x) => x[0]).join("").toUpperCase() };
