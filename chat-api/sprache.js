// Die Sprache einer Frage, wenn schon ihre Schrift sie verrät. Das Wissen ist deutsch geschrieben, und ohne den Namen der Sprache antwortete das Modell im Discord-Bot auf
// japanische, koreanische, chinesische und türkische Fragen zum Teil auf Deutsch (25.12.2026: 8 von 16 Proben). Alle anderen Sprachen erkennt es selbst: dann "".
// Ein einzelner japanischer Name in einer deutschen Frage macht sie nicht japanisch: Mindestens ein Viertel der Buchstaben muss aus der Schrift sein
const KANA = /[\u3040-\u30ff\uff66-\uff9f]/g, HANGUL = /[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/g, HAN = /[\u3400-\u9fff]/g;
export function languageOf(text) {
  const t = String(text || ""), n = (re) => (t.match(re) || []).length, letters = n(/\p{L}/gu), east = n(KANA) + n(HANGUL) + n(HAN);
  if (east && east * 4 >= letters) return n(HANGUL) > n(KANA) + n(HAN) ? "Korean" : n(KANA) ? "Japanese" : "Chinese";
  return /[ğĞşŞıİ]/.test(t) ? "Turkish" : "";
}
