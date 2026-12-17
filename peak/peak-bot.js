/* Peak Challenge – menu page "HFH-Bot" (12.11.2026), like the box "HFH-Bot" in the CC-Simulator's menu "Speichern".
 * The bot (Windows + LDPlayer, tools/potbot of the CC-Simulator) equips in the game the potentials and memories of a team that
 * comes as the CC-Simulator's export text {name, team: {slots, libero, bench}} from the clipboard (bot menu "n"), and scans the
 * account into a scan file (bot menu "k"), which the Peak page reads in "Inventar" → "Scan-Datei laden".
 * The bot only equips real pieces: a player's pot.slots with pieces from the inventory (uid) or own pieces (pot.own). The meta
 * teams carry the potential guide's templates (no slots): for them the bot equips the memory only (tools/potbot/plan.py).
 * HFH.peakBot(api) returns {html, bind}; api: {esc, toast, go, pchip, team(side), name(side), lang()}. The zip is HFH.BOT
 * (peak-bot-data.js). In claude.ai the download goes through the page's "downloads" capability; elsewhere a plain link. */
(function (root) {
'use strict';
const HFH = root.HFH; if (!HFH) return;

// the few classes the CC-Simulator's CSS has no rule for (the check list of what the bot equips)
if (typeof document !== 'undefined' && !document.getElementById('peak-bot-css')) {
  const st = document.createElement('style'); st.id = 'peak-bot-css';
  st.textContent = `.pk-botchk { display: grid; gap: 8px; padding: 10px 0; border-top: 1px solid var(--line); }
.pk-bothd { display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: baseline; justify-content: space-between; }
.pk-botrows { display: flex; flex-wrap: wrap; gap: 8px; }
.pk-botrow { display: inline-grid; justify-items: center; gap: 2px; }
.pk-botrow small { font-size: 11px; color: var(--ink-3); white-space: nowrap; }
.pk-botrow.ok small { color: var(--good); font-weight: 700; }
.pk-botrow.tm .pk-face { filter: saturate(.5) brightness(.85); }
.botbox h5.botsub { margin: 12px 0 2px; }
.botbox ol.botsteps { padding-left: 22px; margin: 4px 0; } .botbox ol.botsteps li { margin: 3px 0; }`;
  document.head.appendChild(st);
}
HFH.peakBot = function (api) {
const {esc} = api;
const B = () => HFH.BOT || null;
const zipNow = () => { const b = B(); return b && (api.lang() === 'de' || !b.en ? b : b.en); };

// what the bot does with each player of a team (the same rules as tools/potbot/plan.py, from_team_export)
function check(T) {
  const out = [];
  if (!T) return out;
  const members = [...Object.keys(T.slots || {}).sort().map(k => T.slots[k]), T.libero, ...(T.bench || [])].filter(p => p && p.id);
  const seen = new Set();
  for (const m of members) {
    if (seen.has(m.id)) continue; seen.add(m.id);
    const pot = m.pot || {}, slots = Array.isArray(pot.slots) ? pot.slots : null;
    const hasSet = slots && slots.some(x => x && x.set);
    const real = hasSet && pot.src !== 'list' && (pot.own || slots.some(x => x && x.uid));
    out.push({id: m.id, mem: !!(m.memory && m.memory.id), pots: !!real, tmpl: !real && !!(Object.keys(pot).length)});
  }
  return out;
}
function checkHtml(side) {
  const T = api.team(side); if (!T) return '';
  const rows = check(T);
  const n = rows.filter(r => r.pots).length;
  return `<div class="pk-botchk"><div class="pk-bothd"><b>${esc((api.nameTr || (n => n))(api.name(side)) || (side === 'mine' ? 'Dein Team' : 'Gegner-Seite'))}</b>
      <span class="muted small">${n} von ${rows.length} Spielern mit echten Teilen</span></div>
    <div class="pk-botrows">${rows.map(r => `<span class="pk-botrow ${r.pots ? 'ok' : 'tm'}">${api.pchip(r.id)}<small>${r.pots ? 'Potentials + Memory' : r.mem ? 'nur Memory' : 'nichts'}</small></span>`).join('')}</div>
    <div class="row"><button type="button" class="btn small" data-botcopy="${side}">Für den Bot kopieren</button></div></div>`;
}

function html() {
  const b = B(), z = zipNow();
  return `<div class="pk-page"><section class="panel scard botbox">
    <h2>HFH-Bot</h2>
    <p class="hint basic">Ein Programm für Windows und den LDPlayer: Es zieht im Spiel die Potentials und Memories an, die hier auf deinen Spielern liegen, und liest deinen Account aus (Spieler, Potentials, Memories, Bonds, Cheers, Coaches). Es tippt nie auf Kaufen, MAX, Enhance oder Dismantle. Es ist derselbe Bot wie im CC-Simulator; Anleitung in der LIESMICH.txt im Download.</p>
    ${b ? `<div class="row"><button class="btn primary" id="botDl" type="button">Bot herunterladen</button><span class="muted small" data-noi18n>${esc(b.file)} · ${esc(b.ver)} · ${Math.round(z.size / 1024)} KB</span></div>
    <p class="hint basic">Der Bot startet in der Sprache dieser Seite (Deutsch, sonst Englisch); im Menü des Bots lässt sie sich umstellen.</p>` : '<p class="warn">Der Bot fehlt in dieser Version der Seite.</p>'}
  </section>
  <div class="pk-two">
  <section class="panel scard botbox"><h2>So gehst du vor</h2>
    <h5 class="botsub">1. Einmal einrichten</h5><ol class="hint basic botsteps"><li>Den Bot oben herunterladen und den Ordner entpacken (z. B. nach „Downloads“).</li><li>LDPlayer: Einstellungen → Andere Einstellungen → ADB-Debugging → „Lokale Verbindung öffnen“, danach den LDPlayer neu starten. Die Auflösung bleibt 16:9 (z. B. 1600 × 900 oder 1920 × 1080).</li><li>Im Bot-Ordner „start.bat“ doppelklicken. Beim ersten Start richtet er sich ein (1 bis 3 Minuten); fehlt Python, fragt er, ob er es installieren soll.</li><li>Im Bot „t“ eingeben: Er zeigt, was er im Spiel sieht. So weißt du, dass die Verbindung steht.</li></ol>
    <h5 class="botsub">2. Deinen Account auf die Seite holen</h5><ol class="hint basic botsteps"><li>Im Spiel den Startbildschirm öffnen; in „Manage Players“ darf kein Filter an sein.</li><li>Im Bot „k“ eingeben, Enter (alles lesen). Bei der Frage nach der Mindeststufe Enter drücken oder eine Stufe bis 70 eingeben. Der ganze Scan dauert etwa eine Stunde; währenddessen nichts im Emulator anklicken.</li><li>Hier im Menü „Inventar“ auf „Scan-Datei laden“ und die neueste Datei aus dem Bot-Ordner wählen. Dann spielen dein Team, „Verbessern“ und der Team Coach mit deinen echten Spielern und Teilen.</li></ol>
    <div class="row"><button type="button" class="btn small" data-botgo="inv">Zum Inventar</button></div>
    <h5 class="botsub">3. Dein Peak-Team bauen</h5><ol class="hint basic botsteps"><li>Unter „Aufstellung“ dein Angriffsteam aufstellen; „Verbessern“ und der Team Coach helfen dabei.</li><li>Dein Verteidigungs-Team kannst du auf der Gegner-Seite unter „Aufstellung“ bauen (Tab „Gegner · Verteidigung“). So testest du es auch gleich gegen Meta-Angriffe.</li></ol>
    <h5 class="botsub">4. Potentials und Memories ins Spiel übertragen</h5><ol class="hint basic botsteps"><li>Rechts beim Team auf „Für den Bot kopieren“ drücken.</li><li>Im Bot „n“ eingeben und Enter drücken. Einfügen musst du nichts: Der Bot liest den kopierten Text selbst aus der Zwischenablage. Dann der Aufstellung einen Namen geben (z. B. „Peak Angriff“).</li><li>Im Spiel: Player → irgendeinen Spieler antippen → Potential. Die Seite „Player Potential“ muss offen sein. Im Bot zuerst „p“ (Probelauf), dann die Nummer der Aufstellung: Er zieht die Potentials an, danach die Memories (10 bis 30 Minuten; nichts im Emulator anklicken, abbrechen mit Strg+C).</li></ol>
    <h5 class="botsub">5. Den Rest im Spiel von Hand einstellen</h5><ol class="hint basic botsteps"><li>Peak Challenge → Aufstellung: Startspieler, Libero, Bank und Coach wie hier unter „Aufstellung“. Die Verteidigungs-Aufstellung („Defense Lineup“) setzt du dort getrennt.</li><li>Die Wechsel machst du im Match selbst; deine Verteidigung spielt ohne Wechsel.</li></ol>
  </section>
  <section class="panel scard botbox"><h2>Was der Bot anzieht</h2>
    <p class="hint basic">Der Bot zieht nur echte Teile an: Teile aus deinem Inventar (Scan-Datei oder „Dein Team übernehmen“) oder aus einem Team, das du per „Export / Import“ aus dem CC-Simulator geholt hast. Die Meta-Teams tragen Vorlagen aus dem Potential-Guide; bei ihnen zieht er nur die Memories an.</p>
    ${checkHtml('mine')}${checkHtml('opp')}
    <p class="botwarn attn">Spieler, die du nicht besitzt, findet der Bot im Spiel nicht und überspringt sie.</p>
  </section></div></div>`;
}

// the team as the CC-Simulator's export text, which the bot reads from the clipboard
function exportText(side) {
  const T = api.team(side); if (!T) return '';
  const t = JSON.parse(JSON.stringify(T)); delete t.cheer;
  return JSON.stringify({name: api.name(side) || 'Peak', team: t});
}
async function copy(side, btn) {
  const txt = exportText(side); if (!txt) return;
  const ok = () => api.toast('Für den Bot kopiert', 'Im Bot „n“ eingeben und Enter drücken');
  try { await navigator.clipboard.writeText(txt); ok(); }
  catch (e) {
    // no clipboard access (some viewers): show the text selected, to copy with Ctrl+C
    const ta = document.createElement('textarea'); ta.className = 'io field'; ta.value = txt; ta.readOnly = true; ta.setAttribute('aria-label', 'Team als Text');
    btn.closest('.row').after(ta); ta.select(); api.toast('Text ist markiert', 'Mit Strg+C kopieren, dann im Bot „n“');
  }
}
async function download() {
  const b = B(); if (!b) return;
  const z = zipNow(), bin = atob(z.zip), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const blob = new Blob([u8], {type: 'application/zip'});
  const plain = () => { const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = b.file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); };
  const cl = root.claude;
  if (!cl || typeof cl.use !== 'function') { plain(); return; }
  let dl = null; try { dl = await cl.use('downloads'); } catch (e) { dl = null; }
  if (!dl) { plain(); return; }
  try { await dl.save({filename: b.file, data: blob}); api.toast('Bot gespeichert', b.file); }
  catch (e) {
    const c = e && e.code;
    if (c === 'declined') return;
    if (c === 'rate_limited') { api.toast('Einen Moment', 'Es ist schon ein Fenster zum Speichern offen.'); return; }
    api.toast('Download hier nicht möglich', 'Öffne die Seite in einem Browser-Tab.');
  }
}
function bind(el) {
  const d = el.querySelector('#botDl'); if (d) d.addEventListener('click', download);
  el.querySelectorAll('[data-botcopy]').forEach(b => b.addEventListener('click', () => copy(b.dataset.botcopy, b)));
  el.querySelectorAll('[data-botgo]').forEach(b => b.addEventListener('click', () => api.go(b.dataset.botgo)));
}
return {html, bind, check};
};

// ---------------------------------------------------------------- texts in English, French, Spanish and Portuguese
// (put in front of the page's tables, like peak-inv-i18n.js)
if (!HFH.peakTr || !HFH.peakI18n) return;
const LI = {en: 0, fr: 1, es: 2, pt: 3};
const T = {
  'HFH-Bot': ['HFH-Bot', 'HFH-Bot', 'HFH-Bot', 'HFH-Bot'],
  'Ein Programm für Windows und den LDPlayer: Es zieht im Spiel die Potentials und Memories an, die hier auf deinen Spielern liegen, und liest deinen Account aus (Spieler, Potentials, Memories, Bonds, Cheers, Coaches). Es tippt nie auf Kaufen, MAX, Enhance oder Dismantle. Es ist derselbe Bot wie im CC-Simulator; Anleitung in der LIESMICH.txt im Download.': [
    'A program for Windows and the LDPlayer: it equips in the game the potentials and memories your players have here, and reads your account (players, potentials, memories, bonds, cheers, coaches). It never taps Buy, MAX, Enhance or Dismantle. It is the same bot as in the CC-Simulator; instructions in README.txt in the download.',
    'Un programme pour Windows et LDPlayer : il équipe dans le jeu les potentiels et memories que tes joueurs ont ici, et lit ton compte (joueurs, potentiels, memories, bonds, cheers, coachs). Il ne touche jamais Acheter, MAX, Enhance ou Dismantle. C’est le même bot que dans le simulateur CC ; mode d’emploi dans README.txt du téléchargement.',
    'Un programa para Windows y LDPlayer: equipa en el juego los potenciales y memories que tus jugadores tienen aquí, y lee tu cuenta (jugadores, potenciales, memories, bonds, cheers, coaches). Nunca pulsa Comprar, MAX, Enhance ni Dismantle. Es el mismo bot que en el simulador CC; instrucciones en README.txt de la descarga.',
    'Um programa para Windows e LDPlayer: ele equipa no jogo os potenciais e memories que seus jogadores têm aqui, e lê sua conta (jogadores, potenciais, memories, bonds, cheers, coaches). Nunca toca em Comprar, MAX, Enhance ou Dismantle. É o mesmo bot do simulador CC; instruções no README.txt do download.'],
  'Bot herunterladen': ['Download bot', 'Télécharger le bot', 'Descargar bot', 'Baixar bot'],
  'Der Bot startet in der Sprache dieser Seite (Deutsch, sonst Englisch); im Menü des Bots lässt sie sich umstellen.': ['The bot starts in this page’s language (German, otherwise English); you can switch it in the bot’s menu.', 'Le bot démarre dans la langue de cette page (allemand, sinon anglais) ; tu peux la changer dans le menu du bot.', 'El bot arranca en el idioma de esta página (alemán, si no inglés); se puede cambiar en el menú del bot.', 'O bot inicia no idioma desta página (alemão, senão inglês); dá para mudar no menu do bot.'],
  'Der Bot fehlt in dieser Version der Seite.': ['The bot is missing in this version of the page.', 'Le bot manque dans cette version de la page.', 'Falta el bot en esta versión de la página.', 'O bot falta nesta versão da página.'],
  'So gehst du vor': ['How to use it', 'Comment faire', 'Cómo hacerlo', 'Como fazer'],
  '1. Einmal einrichten': ['1. Set up once', '1. Installer une fois', '1. Configurar una vez', '1. Configurar uma vez'],
  'Den Bot oben herunterladen und den Ordner entpacken (z. B. nach „Downloads“).': ['Download the bot above and unzip the folder (e.g. to “Downloads”).', 'Télécharge le bot ci-dessus et décompresse le dossier (p. ex. dans « Téléchargements »).', 'Descarga el bot arriba y descomprime la carpeta (p. ej. en «Descargas»).', 'Baixe o bot acima e descompacte a pasta (por ex. em “Downloads”).'],
  'LDPlayer: Einstellungen → Andere Einstellungen → ADB-Debugging → „Lokale Verbindung öffnen“, danach den LDPlayer neu starten. Die Auflösung bleibt 16:9 (z. B. 1600 × 900 oder 1920 × 1080).': ['LDPlayer: Settings → Other settings → ADB debugging → “Open local connection”, then restart the LDPlayer. Keep the resolution at 16:9 (e.g. 1600 × 900 or 1920 × 1080).', 'LDPlayer : Paramètres → Autres paramètres → Débogage ADB → « Ouvrir la connexion locale », puis redémarre LDPlayer. Garde la résolution en 16:9 (p. ex. 1600 × 900 ou 1920 × 1080).', 'LDPlayer: Ajustes → Otros ajustes → Depuración ADB → «Abrir conexión local», luego reinicia LDPlayer. La resolución sigue en 16:9 (p. ej. 1600 × 900 o 1920 × 1080).', 'LDPlayer: Configurações → Outras configurações → Depuração ADB → “Abrir conexão local”, depois reinicie o LDPlayer. A resolução fica em 16:9 (por ex. 1600 × 900 ou 1920 × 1080).'],
  'Im Bot-Ordner „start.bat“ doppelklicken. Beim ersten Start richtet er sich ein (1 bis 3 Minuten); fehlt Python, fragt er, ob er es installieren soll.': ['Double-click “start.bat” in the bot folder. On the first start it sets itself up (1 to 3 minutes); if Python is missing, it asks whether to install it.', 'Double-clique sur « start.bat » dans le dossier du bot. Au premier lancement il s’installe (1 à 3 minutes) ; s’il manque Python, il demande s’il doit l’installer.', 'Haz doble clic en «start.bat» en la carpeta del bot. La primera vez se configura (1 a 3 minutos); si falta Python, pregunta si debe instalarlo.', 'Clique duas vezes em “start.bat” na pasta do bot. Na primeira vez ele se configura (1 a 3 minutos); se faltar Python, pergunta se deve instalá-lo.'],
  'Im Bot „t“ eingeben: Er zeigt, was er im Spiel sieht. So weißt du, dass die Verbindung steht.': ['Type “t” in the bot: it shows what it sees in the game. That way you know the connection works.', 'Tape « t » dans le bot : il montre ce qu’il voit dans le jeu. Ainsi tu sais que la connexion fonctionne.', 'Escribe «t» en el bot: muestra lo que ve en el juego. Así sabes que la conexión funciona.', 'Digite “t” no bot: ele mostra o que vê no jogo. Assim você sabe que a conexão funciona.'],
  '2. Deinen Account auf die Seite holen': ['2. Bring your account to the page', '2. Amener ton compte sur la page', '2. Traer tu cuenta a la página', '2. Trazer sua conta para a página'],
  'Im Spiel den Startbildschirm öffnen; in „Manage Players“ darf kein Filter an sein.': ['Open the start screen in the game; no filter may be on in “Manage Players”.', 'Ouvre l’écran d’accueil du jeu ; aucun filtre ne doit être actif dans « Manage Players ».', 'Abre la pantalla de inicio del juego; en «Manage Players» no puede haber filtros activos.', 'Abra a tela inicial do jogo; em “Manage Players” não pode haver filtro ativo.'],
  'Im Bot „k“ eingeben, Enter (alles lesen). Bei der Frage nach der Mindeststufe Enter drücken oder eine Stufe bis 70 eingeben. Der ganze Scan dauert etwa eine Stunde; währenddessen nichts im Emulator anklicken.': ['Type “k” in the bot, Enter (read everything). At the question for the minimum level press Enter or type a level up to 70. The whole scan takes about an hour; do not click anything in the emulator meanwhile.', 'Tape « k » dans le bot, Entrée (tout lire). À la question du niveau minimum, appuie sur Entrée ou tape un niveau jusqu’à 70. Le scan complet dure environ une heure ; ne clique rien dans l’émulateur pendant ce temps.', 'Escribe «k» en el bot, Enter (leer todo). Ante la pregunta del nivel mínimo pulsa Enter o escribe un nivel hasta 70. El escaneo completo dura una hora aprox.; no hagas clic en el emulador mientras tanto.', 'Digite “k” no bot, Enter (ler tudo). Na pergunta do nível mínimo aperte Enter ou digite um nível até 70. O scan completo leva cerca de uma hora; não clique em nada no emulador enquanto isso.'],
  'Hier im Menü „Inventar“ auf „Scan-Datei laden“ und die neueste Datei aus dem Bot-Ordner wählen. Dann spielen dein Team, „Verbessern“ und der Team Coach mit deinen echten Spielern und Teilen.': ['Here in the menu “Inventory” press “Load scan file” and pick the newest file from the bot folder. Then your team, “Improve” and the Team Coach play with your real players and pieces.', 'Ici, dans le menu « Inventaire », clique « Charger le fichier de scan » et choisis le fichier le plus récent du dossier du bot. Ton équipe, « Améliorer » et le Team Coach jouent alors avec tes vrais joueurs et pièces.', 'Aquí, en el menú «Inventario», pulsa «Cargar archivo de escaneo» y elige el archivo más reciente de la carpeta del bot. Así tu equipo, «Mejorar» y el Team Coach juegan con tus jugadores y piezas reales.', 'Aqui no menu “Inventário”, clique em “Carregar arquivo de scan” e escolha o arquivo mais novo da pasta do bot. Então seu time, “Melhorar” e o Team Coach jogam com seus jogadores e peças reais.'],
  'Zum Inventar': ['To the inventory', 'Vers l’inventaire', 'Al inventario', 'Para o inventário'],
  '3. Dein Peak-Team bauen': ['3. Build your Peak team', '3. Construire ton équipe Peak', '3. Armar tu equipo Peak', '3. Montar seu time Peak'],
  'Unter „Aufstellung“ dein Angriffsteam aufstellen; „Verbessern“ und der Team Coach helfen dabei.': ['Set up your attack team under “Lineup”; “Improve” and the Team Coach help with it.', 'Compose ton équipe d’attaque dans « Composition » ; « Améliorer » et le Team Coach t’aident.', 'Arma tu equipo de ataque en «Alineación»; «Mejorar» y el Team Coach te ayudan.', 'Monte seu time de ataque em “Escalação”; “Melhorar” e o Team Coach ajudam.'],
  'Dein Verteidigungs-Team kannst du auf der Gegner-Seite unter „Aufstellung“ bauen (Tab „Gegner · Verteidigung“). So testest du es auch gleich gegen Meta-Angriffe.': ['You can build your defense team on the opponent side under “Lineup” (tab “Opponent · Defense”). That way you also test it against meta attacks right away.', 'Tu peux construire ton équipe de défense côté adversaire dans « Composition » (onglet « Adversaire · Défense »). Tu la testes ainsi directement contre les attaques méta.', 'Puedes armar tu equipo de defensa en el lado rival en «Alineación» (pestaña «Rival · Defensa»). Así lo pruebas enseguida contra ataques meta.', 'Você pode montar seu time de defesa no lado do adversário em “Escalação” (aba “Adversário · Defesa”). Assim já testa contra ataques meta.'],
  '4. Potentials und Memories ins Spiel übertragen': ['4. Transfer potentials and memories into the game', '4. Transférer potentiels et memories dans le jeu', '4. Pasar potenciales y memories al juego', '4. Passar potenciais e memories para o jogo'],
  'Rechts beim Team auf „Für den Bot kopieren“ drücken.': ['Press “Copy for the bot” at the team on the right.', 'Clique « Copier pour le bot » à côté de l’équipe à droite.', 'Pulsa «Copiar para el bot» junto al equipo a la derecha.', 'Clique em “Copiar para o bot” junto ao time à direita.'],
  'Im Bot „n“ eingeben und Enter drücken. Einfügen musst du nichts: Der Bot liest den kopierten Text selbst aus der Zwischenablage. Dann der Aufstellung einen Namen geben (z. B. „Peak Angriff“).': ['Type “n” in the bot and press Enter. You do not need to paste anything: the bot reads the copied text from the clipboard itself. Then name the loadout (e.g. “Peak attack”).', 'Tape « n » dans le bot et appuie sur Entrée. Rien à coller : le bot lit lui-même le texte copié dans le presse-papiers. Puis donne un nom à la composition (p. ex. « Peak attaque »).', 'Escribe «n» en el bot y pulsa Enter. No hace falta pegar nada: el bot lee el texto copiado del portapapeles. Luego ponle un nombre a la alineación (p. ej. «Peak ataque»).', 'Digite “n” no bot e aperte Enter. Não precisa colar nada: o bot lê o texto copiado da área de transferência. Depois dê um nome à escalação (por ex. “Peak ataque”).'],
  'Im Spiel: Player → irgendeinen Spieler antippen → Potential. Die Seite „Player Potential“ muss offen sein. Im Bot zuerst „p“ (Probelauf), dann die Nummer der Aufstellung: Er zieht die Potentials an, danach die Memories (10 bis 30 Minuten; nichts im Emulator anklicken, abbrechen mit Strg+C).': ['In the game: Player → tap any player → Potential. The page “Player Potential” must be open. In the bot first “p” (dry run), then the loadout’s number: it equips the potentials, then the memories (10 to 30 minutes; do not click anything in the emulator, stop with Ctrl+C).', 'Dans le jeu : Player → touche un joueur → Potential. La page « Player Potential » doit être ouverte. Dans le bot d’abord « p » (essai), puis le numéro de la composition : il équipe les potentiels, puis les memories (10 à 30 minutes ; ne clique rien dans l’émulateur, arrêt avec Ctrl+C).', 'En el juego: Player → toca cualquier jugador → Potential. La página «Player Potential» debe estar abierta. En el bot primero «p» (prueba), luego el número de la alineación: equipa los potenciales y después las memories (10 a 30 minutos; no hagas clic en el emulador, detener con Ctrl+C).', 'No jogo: Player → toque em qualquer jogador → Potential. A página “Player Potential” precisa estar aberta. No bot primeiro “p” (teste), depois o número da escalação: ele equipa os potenciais e depois as memories (10 a 30 minutos; não clique no emulador, parar com Ctrl+C).'],
  '5. Den Rest im Spiel von Hand einstellen': ['5. Set the rest by hand in the game', '5. Régler le reste à la main dans le jeu', '5. Ajustar el resto a mano en el juego', '5. Ajustar o resto à mão no jogo'],
  'Peak Challenge → Aufstellung: Startspieler, Libero, Bank und Coach wie hier unter „Aufstellung“. Die Verteidigungs-Aufstellung („Defense Lineup“) setzt du dort getrennt.': ['Peak Challenge → lineup: starters, libero, bench and coach as here under “Lineup”. You set the defense lineup (“Defense Lineup”) there separately.', 'Peak Challenge → composition : titulaires, libéro, banc et coach comme ici dans « Composition ». La composition de défense (« Defense Lineup ») se règle là-bas séparément.', 'Peak Challenge → alineación: titulares, líbero, banquillo y coach como aquí en «Alineación». La alineación de defensa («Defense Lineup») se pone allí por separado.', 'Peak Challenge → escalação: titulares, líbero, banco e coach como aqui em “Escalação”. A escalação de defesa (“Defense Lineup”) se define lá separadamente.'],
  'Die Wechsel machst du im Match selbst; deine Verteidigung spielt ohne Wechsel.': ['You make the substitutions yourself in the match; your defense plays without substitutions.', 'Tu fais les remplacements toi-même pendant le match ; ta défense joue sans remplacement.', 'Los cambios los haces tú en el partido; tu defensa juega sin cambios.', 'As substituições você faz na partida; sua defesa joga sem substituições.'],
  'Was der Bot anzieht': ['What the bot equips', 'Ce que le bot équipe', 'Lo que equipa el bot', 'O que o bot equipa'],
  'Der Bot zieht nur echte Teile an: Teile aus deinem Inventar (Scan-Datei oder „Dein Team übernehmen“) oder aus einem Team, das du per „Export / Import“ aus dem CC-Simulator geholt hast. Die Meta-Teams tragen Vorlagen aus dem Potential-Guide; bei ihnen zieht er nur die Memories an.': ['The bot only equips real pieces: pieces from your inventory (scan file or “Take your team”) or from a team you brought over from the CC-Simulator with “Export / Import”. The meta teams carry templates from the potential guide; for them it equips only the memories.', 'Le bot équipe uniquement de vraies pièces : celles de ton inventaire (fichier de scan ou « Reprendre ton équipe ») ou d’une équipe venue du simulateur CC par « Export / Import ». Les équipes méta portent des modèles du guide des potentiels ; pour elles, il équipe seulement les memories.', 'El bot solo equipa piezas reales: las de tu inventario (archivo de escaneo o «Tomar tu equipo») o de un equipo traído del simulador CC con «Export / Import». Los equipos meta llevan plantillas de la guía de potenciales; con ellos solo equipa las memories.', 'O bot só equipa peças reais: as do seu inventário (arquivo de scan ou “Pegar seu time”) ou de um time trazido do simulador CC com “Export / Import”. Os times meta usam modelos do guia de potenciais; para eles, só equipa as memories.'],
  'Spieler, die du nicht besitzt, findet der Bot im Spiel nicht und überspringt sie.': ['Players you do not own cannot be found in the game; the bot skips them.', 'Les joueurs que tu ne possèdes pas sont introuvables dans le jeu ; le bot les saute.', 'Los jugadores que no tienes no aparecen en el juego; el bot los salta.', 'Jogadores que você não tem não aparecem no jogo; o bot os pula.'],
  'Für den Bot kopieren': ['Copy for the bot', 'Copier pour le bot', 'Copiar para el bot', 'Copiar para o bot'],
  'Potentials + Memory': ['Potentials + memory', 'Potentiels + memory', 'Potenciales + memory', 'Potenciais + memory'],
  'nur Memory': ['memory only', 'memory seulement', 'solo memory', 'só memory'],
  'nichts': ['nothing', 'rien', 'nada', 'nada'],
  'Dein Team': ['Your team', 'Ton équipe', 'Tu equipo', 'Seu time'],
  'Gegner-Seite': ['Opponent side', 'Côté adversaire', 'Lado rival', 'Lado do adversário'],
  'Für den Bot kopiert': ['Copied for the bot', 'Copié pour le bot', 'Copiado para el bot', 'Copiado para o bot'],
  'Im Bot „n“ eingeben und Enter drücken': ['Type “n” in the bot and press Enter', 'Tape « n » dans le bot et appuie sur Entrée', 'Escribe «n» en el bot y pulsa Enter', 'Digite “n” no bot e aperte Enter'],
  'Text ist markiert': ['Text is selected', 'Le texte est sélectionné', 'El texto está seleccionado', 'O texto está selecionado'],
  'Mit Strg+C kopieren, dann im Bot „n“': ['Copy with Ctrl+C, then “n” in the bot', 'Copie avec Ctrl+C, puis « n » dans le bot', 'Copia con Ctrl+C, luego «n» en el bot', 'Copie com Ctrl+C, depois “n” no bot'],
  'Team als Text': ['Team as text', 'Équipe en texte', 'Equipo como texto', 'Time como texto'],
  'Bot gespeichert': ['Bot saved', 'Bot enregistré', 'Bot guardado', 'Bot salvo'],
  'Einen Moment': ['One moment', 'Un instant', 'Un momento', 'Um momento'],
  'Es ist schon ein Fenster zum Speichern offen.': ['A save window is already open.', 'Une fenêtre d’enregistrement est déjà ouverte.', 'Ya hay una ventana de guardado abierta.', 'Já há uma janela de salvar aberta.'],
  'Download hier nicht möglich': ['Download not possible here', 'Téléchargement impossible ici', 'Descarga no posible aquí', 'Download não é possível aqui'],
  'Öffne die Seite in einem Browser-Tab.': ['Open the page in a browser tab.', 'Ouvre la page dans un onglet du navigateur.', 'Abre la página en una pestaña del navegador.', 'Abra a página numa aba do navegador.']
};
const P = [
  [/^(\d+) von (\d+) Spielern mit echten Teilen$/, ['$1 of $2 players with real pieces', '$1 joueurs sur $2 avec de vraies pièces', '$1 de $2 jugadores con piezas reales', '$1 de $2 jogadores com peças reais']]
];
function mine(t, lang) {
  const i = LI[lang]; if (i == null || !t) return null;
  const k = t.trim(); if (!k) return null;
  const lead = t.slice(0, t.indexOf(k)), tail = t.slice(t.indexOf(k) + k.length);
  if (T[k]) return lead + T[k][i] + tail;
  for (const [re, out] of P) { if (re.test(k)) return lead + k.replace(re, out[i]) + tail; }
  return null;
}
const oldTr = HFH.peakTr, oldI18n = HFH.peakI18n;
HFH.peakTr = (t, lang) => { const r = mine(t, lang); return r != null ? r : oldTr(t, lang); };
HFH.peakI18n = function (rootEl, lang) {
  if (rootEl && lang && lang !== 'de') {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement && n.parentElement.closest('[data-noi18n], script, style, pre, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const n of nodes) { const v = mine(n.nodeValue, lang); if (v != null && v !== n.nodeValue) n.nodeValue = v; }
    for (const el of rootEl.querySelectorAll('[aria-label], [title], [placeholder]')) {
      if (el.closest('[data-noi18n]')) continue;
      for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute(a); if (v) { const w = mine(v, lang); if (w != null && w !== v) el.setAttribute(a, w); } }
    }
  }
  return oldI18n.call(this, rootEl, lang);
};
})(typeof window !== 'undefined' ? window : globalThis);
