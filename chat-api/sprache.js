// Die Sprache einer Frage, wenn schon ihre Schrift sie verrät. Das Wissen ist deutsch geschrieben, und ohne den Namen der Sprache antwortete das Modell im Discord-Bot auf
// japanische, koreanische, chinesische und türkische Fragen zum Teil auf Deutsch (25.12.2026: 8 von 16 Proben). Alle anderen Sprachen erkennt es selbst: dann "".
const SCRIPTS = [[/[\u3040-\u30ff\uff66-\uff9f]/, "Japanese"], [/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/, "Korean"], [/[\u3400-\u9fff]/, "Chinese"], [/[ğĞşŞıİ]/, "Turkish"]];
export const languageOf = (text) => (SCRIPTS.find(([re]) => re.test(String(text || ""))) || [])[1] || "";
