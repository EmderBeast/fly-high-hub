/* Peak Challenge – points calculator and Auto-Wechsel texts (12.11.2026).
 * Points per win as in the game code (ChallengePanelLogic.CalcWinScore, table arenaparm):
 *   pow = 10 ^ ((opponent points - my points) / 400)
 *   win = max( (int)((1 - 1 / (1 + pow)) * k1), k3 )
 * k1 by MY points: 0–1874 → 100, 1875–3254 → 80, 3255–4224 → 60, from 4225 → 40; k3 = 10 (the least a win brings).
 * HFH.peakPoints.html(w) gives a panel; w is the simulated win rate (0..1) or nothing (rules tab).
 * The inputs are kept in localStorage; changing them updates every panel on the page in place. */
(function (root) {
  'use strict';
  const HFH = root.HFH = root.HFH || {};
  const K1 = my => my >= 4225 ? 40 : my >= 3255 ? 60 : my >= 1875 ? 80 : 100, K3 = 10;
  const winPts = (my, opp) => Math.max(Math.floor((1 - 1 / (1 + Math.pow(10, (opp - my) / 400))) * K1(my)), K3);
  const get = (k, d) => { try { const v = localStorage.getItem('pk-pts-' + k); return v == null ? d : Math.max(0, Math.min(9999, +v || 0)); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem('pk-pts-' + k, String(v)); } catch (e) { /* storage off */ } };
  const OFFS = [-400, -200, 0, 200, 400];
  const one = v => (Math.round(v * 10) / 10).toFixed(1);

  function values(my, opp, w) {
    const win = winPts(my, opp), o = {win: '+' + win, k: String(K1(my))};
    if (w != null) { o.exp = '+' + one(w * win); o.day = '+' + one(5 * w * win); }
    OFFS.forEach((d, i) => { const op = Math.max(0, opp + d); o['o' + i] = String(op); o['r' + i] = '+' + winPts(my, op); });
    return o;
  }
  function html(w) {
    const my = get('my', 1000), opp = get('opp', 1000), hasW = typeof w === 'number' && isFinite(w), v = values(my, opp, hasW ? w : null);
    const pv = k => `<span data-pv="${k}">${v[k]}</span>`;
    return `<div class="panel pk-pts" data-pts${hasW ? ` data-w="${w}"` : ''}><h2>Punkte-Rechner</h2>
    <div class="row"><label class="field"><span>Deine Punkte</span><input type="number" class="pk-ptsin" data-ptsk="my" min="0" max="9999" step="10" value="${my}"></label>
      <label class="field"><span>Punkte des Gegners</span><input type="number" class="pk-ptsin" data-ptsk="opp" min="0" max="9999" step="10" value="${opp}"></label></div>
    <div class="tiles">
      <div class="tile hero"><div class="k">Sieg bringt</div><div class="v" data-noi18n>${pv('win')}</div><div class="d">Punkte pro Sieg</div></div>
      ${hasW ? `<div class="tile"><div class="k">Pro Versuch</div><div class="v" data-noi18n>${pv('exp')}</div><div class="d">Siegquote × Punkte</div></div>
      <div class="tile"><div class="k">5 Gratis-Versuche</div><div class="v" data-noi18n>${pv('day')}</div><div class="d">Punkte pro Tag (erwartet)</div></div>` : ''}
    </div>
    <div class="tablewrap"><table class="contrib"><thead><tr><th class="l">Punkte des Gegners</th><th>Sieg bringt</th></tr></thead><tbody>
      ${OFFS.map((d, i) => `<tr><td class="l" data-noi18n>${pv('o' + i)}</td><td class="num" data-noi18n>${pv('r' + i)}</td></tr>`).join('')}</tbody></table></div>
    <p class="hint basic">Formel aus dem Spielcode (<code>CalcWinScore</code>, Tabelle <code>arenaparm</code>): Elo mit dem Faktor 100, 80, 60 oder 40, je nachdem wie viele Punkte du hast, mindestens 10 Punkte pro Sieg.</p>
    <p class="hint basic">Nachgeprüft an 30 Garena-Kampfprotokollen (Punkte um 4700–5000): Die Formel trifft alle 16 Siege genau. Eine verlorene Verteidigung kostet 4 Punkte (alle 8 Fälle), eine gehaltene Verteidigung und eine verlorene Herausforderung ändern nichts.</p></div>`;
  }
  function update() {
    const my = get('my', 1000), opp = get('opp', 1000);
    document.querySelectorAll('[data-pts]').forEach(p => {
      const w = p.dataset.w != null ? +p.dataset.w : null, v = values(my, opp, w);
      p.querySelectorAll('[data-pv]').forEach(s => { if (v[s.dataset.pv] != null) s.textContent = v[s.dataset.pv]; });
      p.querySelectorAll('.pk-ptsin').forEach(i => { if (i !== document.activeElement) i.value = get(i.dataset.ptsk, 1000); });
    });
  }
  document.addEventListener('input', e => {
    const t = e.target; if (!t || !t.classList || !t.classList.contains('pk-ptsin')) return;
    if (t.value === '') return;
    set(t.dataset.ptsk, Math.max(0, Math.min(9999, Math.round(+t.value || 0)))); update();
  });
  HFH.peakPoints = {html, winPts, k1: K1};

  // a little CSS: the number fields and the Auto-Wechsel switch in the substitution window
  if (typeof document !== 'undefined' && !document.getElementById('pk-pts-css')) {
    const st = document.createElement('style'); st.id = 'pk-pts-css';
    st.textContent = '.pk-pts .pk-ptsin{width:120px}.pk-pts .tiles{margin:10px 0}.pk-pts .tablewrap{max-width:360px}'
      + '.pk-auto{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0 6px;padding:10px 12px;border:1px solid var(--line,#4a3f66);border-radius:10px}'
      + '.pk-autol{font-weight:700}'
      + '.pk-auto .sw{position:relative;display:inline-block;width:46px;height:26px;min-width:46px;flex:none;border-radius:99px;border:1px solid #9a93ad;background:#d9d5e3;padding:0;margin:0;cursor:pointer;box-shadow:none;transition:background .2s,border-color .2s}'
      + '.pk-auto .sw i{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:transform .2s}'
      + '.pk-auto .sw.on{background:#2fb36b;border-color:#2fb36b}.pk-auto .sw.on i{transform:translateX(20px)}'
      + '.pk-auto .sw:focus-visible{outline:2px solid #6b4fd8;outline-offset:2px}';
    document.head.appendChild(st);
  }

  // texts: German → English, English → [French, Spanish, Portuguese]
  if (!HFH.peakAdd) return;
  HFH.peakAdd({
    'Punkte-Rechner': 'Points calculator', 'Deine Punkte': 'Your points', 'Punkte des Gegners': 'Opponent’s points', 'Sieg bringt': 'A win gives',
    'Pro Versuch': 'Per attempt', 'Siegquote × Punkte': 'win rate × points', '5 Gratis-Versuche': '5 free attempts',
    'Punkte pro Tag (erwartet)': 'points per day (expected)', 'Punkte pro Sieg': 'points per win',
    '): Elo mit dem Faktor 100, 80, 60 oder 40, je nachdem wie viele Punkte du hast, mindestens 10 Punkte pro Sieg.': '): Elo with the factor 100, 80, 60 or 40, depending on how many points you have, at least 10 points per win.',
    'Formel aus dem Spielcode (': 'Formula from the game code (', ', Tabelle': ', table',
    'Nachgeprüft an 30 Garena-Kampfprotokollen (Punkte um 4700–5000): Die Formel trifft alle 16 Siege genau. Eine verlorene Verteidigung kostet 4 Punkte (alle 8 Fälle), eine gehaltene Verteidigung und eine verlorene Herausforderung ändern nichts.': 'Checked against 30 Garena fight records (scores around 4700–5000): the formula gives all 16 wins exactly. A lost defense costs 4 points (all 8 cases); a defense that holds and a lost challenge change nothing.',
    'Auto-Wechsel': 'Auto Switch', 'An': 'On', 'Auto-Wechsel: an': 'Auto Switch: on', 'Auto-Wechsel: aus': 'Auto Switch: off',
    'Die Verteidigung hat keinen Wechsel-Plan, wie im Spiel. Du kannst nur den Auto-Wechsel einschalten.': 'The defense has no substitution plan, as in the game. You can only switch on Auto Switch.',
    'Fällt ein Spieler auf dem Feld nach einem Ballwechsel unter 30 % seiner Ausdauer, kommt der Bankspieler mit derselben Position und der meisten Ausdauer für ihn. Jeder Auto-Wechsel zählt als einer der 4 Wechsel.':
      'When a player on the court drops below 30 % of his stamina after a rally, the bench player of the same position with the most stamina comes on for him. Every Auto Switch counts as one of the 4 substitutions.',
    'ein Satz bis 5 Punkte. Dein Team darf wechseln, der Gegner nur per Auto-Wechsel.': 'one set to 5 points. Your team may substitute, the opponent only through Auto Switch.',
    'Tipp auf eine Karte oder die Bank tauscht den Spieler. Der Gegner spielt ohne Wechsel. Unter „Auto-Wechsel“ kannst du einstellen, dass er müde Spieler auswechselt.':
      'Tap a card or the bench to swap the player. The opponent plays without substitutions. Under “Auto Switch” you can make him replace tired players.',
    'Tipp auf eine Karte oder die Bank tauscht den Spieler. Der Gegner wechselt nur per Auto-Wechsel: müde Spieler gehen gegen Bankspieler der gleichen Position raus.':
      'Tap a card or the bench to swap the player. The opponent only substitutes through Auto Switch: tired players go out for bench players of the same position.',
    'Der Gegner spielt mit seiner gespeicherten Verteidigungs-Aufstellung, ohne geplante Wechsel. Hat er den Auto-Wechsel an, gehen müde Spieler (unter 30 % Ausdauer) gegen Bankspieler der gleichen Position raus. Du spielst mit deiner Aufstellung und darfst wechseln.':
      'The opponent plays his saved defense lineup without planned substitutions. If he has Auto Switch on, tired players (below 30 % stamina) go out for bench players of the same position. You play your lineup and may substitute.'
  }, [], {
    'Points calculator': ['Calculateur de points', 'Calculadora de puntos', 'Calculadora de pontos'], 'Your points': ['Tes points', 'Tus puntos', 'Seus pontos'],
    'Opponent’s points': ['Points de l’adversaire', 'Puntos del rival', 'Pontos do adversário'], 'A win gives': ['Une victoire rapporte', 'Una victoria da', 'Uma vitória dá'],
    'points per win': ['points par victoire', 'puntos por victoria', 'pontos por vitória'], 'Per attempt': ['Par essai', 'Por intento', 'Por tentativa'], 'win rate × points': ['taux de victoire × points', 'tasa de victorias × puntos', 'taxa de vitória × pontos'],
    '5 free attempts': ['5 essais gratuits', '5 intentos gratis', '5 tentativas grátis'], 'points per day (expected)': ['points par jour (attendus)', 'puntos al día (esperados)', 'pontos por dia (esperados)'],
    '): Elo with the factor 100, 80, 60 or 40, depending on how many points you have, at least 10 points per win.': [
      '): Elo avec le facteur 100, 80, 60 ou 40 selon tes points, au moins 10 points par victoire.',
      '): Elo con el factor 100, 80, 60 o 40 según tus puntos, como mínimo 10 puntos por victoria.',
      '): Elo com o fator 100, 80, 60 ou 40 conforme seus pontos, no mínimo 10 pontos por vitória.'],
    'Formula from the game code (': ['Formule tirée du code du jeu (', 'Fórmula del código del juego (', 'Fórmula do código do jogo ('], ', table': [', table', ', tabla', ', tabela'],
    'Checked against 30 Garena fight records (scores around 4700–5000): the formula gives all 16 wins exactly. A lost defense costs 4 points (all 8 cases); a defense that holds and a lost challenge change nothing.': [
      'Vérifié sur 30 historiques de combat Garena (scores autour de 4700–5000) : la formule donne exactement les 16 victoires. Une défense perdue coûte 4 points (les 8 cas) ; une défense tenue et un défi perdu ne changent rien.',
      'Comprobado con 30 registros de combate de Garena (puntuaciones de 4700–5000): la fórmula acierta exactamente las 16 victorias. Una defensa perdida cuesta 4 puntos (los 8 casos); una defensa que aguanta y un desafío perdido no cambian nada.',
      'Verificado em 30 registros de luta da Garena (pontos por volta de 4700–5000): a fórmula acerta exatamente as 16 vitórias. Uma defesa perdida custa 4 pontos (os 8 casos); uma defesa mantida e um desafio perdido não mudam nada.'],
    'Auto Switch': ['Auto Switch', 'Auto Switch', 'Auto Switch'], 'On': ['Activé', 'Activado', 'Ligado'],
    'Auto Switch: on': ['Auto Switch : activé', 'Auto Switch: activado', 'Auto Switch: ligado'], 'Auto Switch: off': ['Auto Switch : désactivé', 'Auto Switch: desactivado', 'Auto Switch: desligado'],
    'The defense has no substitution plan, as in the game. You can only switch on Auto Switch.': [
      'La défense n’a pas de plan de remplacements, comme dans le jeu. Tu peux seulement activer l’Auto Switch.',
      'La defensa no tiene plan de cambios, como en el juego. Solo puedes activar el Auto Switch.',
      'A defesa não tem plano de substituições, como no jogo. Você só pode ligar o Auto Switch.'],
    'When a player on the court drops below 30 % of his stamina after a rally, the bench player of the same position with the most stamina comes on for him. Every Auto Switch counts as one of the 4 substitutions.': [
      'Quand un joueur sur le terrain passe sous 30 % de son endurance après un échange, le joueur du banc au même poste avec le plus d’endurance entre à sa place. Chaque Auto Switch compte comme l’un des 4 remplacements.',
      'Cuando un jugador en la pista baja del 30 % de su resistencia tras un rally, entra por él el jugador del banquillo de la misma posición con más resistencia. Cada Auto Switch cuenta como uno de los 4 cambios.',
      'Quando um jogador em quadra cai abaixo de 30 % da stamina após um rally, entra no lugar dele o jogador do banco da mesma posição com mais stamina. Cada Auto Switch conta como uma das 4 substituições.'],
    'one set to 5 points. Your team may substitute, the opponent only through Auto Switch.': [
      'un set en 5 points. Ton équipe peut remplacer, l’adversaire seulement par l’Auto Switch.',
      'un set a 5 puntos. Tu equipo puede hacer cambios, el rival solo con el Auto Switch.',
      'um set até 5 pontos. Seu time pode substituir, o adversário só pelo Auto Switch.'],
    'Tap a card or the bench to swap the player. The opponent plays without substitutions. Under “Auto Switch” you can make him replace tired players.': [
      'Touche une carte ou le banc pour changer le joueur. L’adversaire joue sans remplacement. Sous « Auto Switch », tu peux lui faire remplacer les joueurs fatigués.',
      'Toca una carta o el banquillo para cambiar al jugador. El rival juega sin cambios. En «Auto Switch» puedes hacer que cambie a los jugadores cansados.',
      'Toque numa carta ou no banco para trocar o jogador. O adversário joga sem substituições. Em “Auto Switch” você pode fazer ele trocar jogadores cansados.'],
    'Tap a card or the bench to swap the player. The opponent only substitutes through Auto Switch: tired players go out for bench players of the same position.': [
      'Touche une carte ou le banc pour changer le joueur. L’adversaire ne remplace que par l’Auto Switch : les joueurs fatigués sortent pour des joueurs du banc au même poste.',
      'Toca una carta o el banquillo para cambiar al jugador. El rival solo cambia con el Auto Switch: los jugadores cansados salen por jugadores del banquillo de la misma posición.',
      'Toque numa carta ou no banco para trocar o jogador. O adversário só substitui pelo Auto Switch: jogadores cansados saem para jogadores do banco da mesma posição.'],
    'The opponent plays his saved defense lineup without planned substitutions. If he has Auto Switch on, tired players (below 30 % stamina) go out for bench players of the same position. You play your lineup and may substitute.': [
      'L’adversaire joue sa composition de défense enregistrée, sans remplacements prévus. S’il a activé l’Auto Switch, les joueurs fatigués (sous 30 % d’endurance) sortent pour des joueurs du banc au même poste. Tu joues ta composition et peux remplacer.',
      'El rival juega su alineación defensiva guardada, sin cambios planeados. Si tiene el Auto Switch activado, los jugadores cansados (por debajo del 30 % de resistencia) salen por jugadores del banquillo de la misma posición. Tú juegas tu alineación y puedes hacer cambios.',
      'O adversário joga a escalação de defesa salva, sem substituições planejadas. Se ele tiver o Auto Switch ligado, jogadores cansados (abaixo de 30 % de stamina) saem para jogadores do banco da mesma posição. Você joga sua escalação e pode substituir.']
  }, []);
})(typeof window !== 'undefined' ? window : globalThis);
