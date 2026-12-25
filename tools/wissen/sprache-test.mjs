// Prüft, welche Sprache der Web-Chat dem Modell nennt (chat-api/sprache.js): node tools/wissen/sprache-test.mjs
import assert from "node:assert/strict";
import { languageOf } from "../../chat-api/sprache.js";
for (const [q, want] of [
  ["カゲヤマ(ジャズ)とヒナタ(ジャズ)、どっちを引くべき?", "Japanese"], ["影山飛雄はどう育てる?", "Japanese"], ["코라이 레조넌스 몇까지?", "Korean"], ["影山和日向应该抽哪个?", "Chinese"], ["Korai için en iyi takım hangisi?", "Turkish"],
  // ein Name in fremder Schrift ändert die Sprache der Frage nicht
  ["Wie gut ist 影山 in meinem Team gegen Annahme?", ""], ["is ヒナタ the same card as Shoyo Hinata Sakura?", ""],
  // Hier erkennt das Modell die Sprache selbst
  ["who is the best setter", ""], ["Wer ist der beste Zuspieler für Global?", ""], ["quem é o melhor levantador?", ""], ["¿quién es el mejor?", ""], ["кто лучший?", ""], ["", ""], [undefined, ""],
]) assert.equal(languageOf(q), want, `„${q}“`);
console.log("Sprache ok");
