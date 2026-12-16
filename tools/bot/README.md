# Discord-Bot ↔ Hub-Konto

`functions/api/bot/[[path]].js` gibt dem HFH-Discord-Bot das Spielkonto der Leute, die ihren HFH Client mit dem Hub verbunden
und `/link` gesagt haben (oder den Schalter auf `/client/accounts/` an haben). Hub-Konto = `"d" + Discord-ID`.

- Nur der Bot: Header `Authorization: Bot <Discord-Bot-Token>` (der Dienst fragt Discord, ob der Token zur App `DISCORD_CLIENT_ID`
  gehört; nur der sha256 wird 10 Min. gemerkt) oder `Bearer <HFH_BOT_KEY>` (optional, Secret in Cloudflare Pages).
- Zustimmung in D1-Tabelle `bot_links` (linked, compare). Ohne `linked` gibt es nur „hat Client-Daten ja/nein“.
- Die Spieler-ID (game_uid) geht nie an den Bot.
- Seite für Spieler: `/client/` (Client + Bot erklärt).

Test: wie `tools/acct/README.md` (mock-discord.cjs kennt den Test-Bot `test-bot-token-…`), dann `node tools/bot/e2e.cjs http://127.0.0.1:8788`.
