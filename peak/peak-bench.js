/* Peak Challenge – texts of the bench of the meta teams (12.11.2026). German → English, English → French, Spanish, Portuguese. */
if (window.HFH && HFH.peakAdd) HFH.peakAdd({
  'Bank': 'Bench', 'Bank zeigen': 'Show bench', 'nur per Auto-Wechsel': 'only by auto-sub', 'kommt nicht zum Einsatz': 'does not play'
}, [
  [/^kommt nach Ballwechsel (\d+) für (.+)$/, (m, a, b) => `comes in after rally ${a} for ${b}`],
  [/^kommt für (.+)$/, (m, a) => `comes in for ${a}`]
], {
  'Bench': ['Banc', 'Banquillo', 'Banco'], 'Show bench': ['Voir le banc', 'Ver banquillo', 'Ver banco'],
  'only by auto-sub': ['seulement par remplacement auto', 'solo por cambio automático', 'só por substituição automática'],
  'does not play': ['ne joue pas', 'no juega', 'não joga']
}, [
  [/^comes in after rally (\d+) for (.+)$/, 'entre après l’échange $1 pour $2', 'entra tras el rally $1 por $2', 'entra após o rally $1 no lugar de $2'],
  [/^comes in for (.+)$/, 'entre pour $1', 'entra por $1', 'entra no lugar de $1']
]);
