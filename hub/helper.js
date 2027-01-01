/* Hub-Helfer (31.12.2026): eine Figur aus dem Spiel (alle Spieler mit Chibi in den Spieldateien samt ihren SP-Outfits, dazu
   alle Mädchen; im Spiel haben nur Yachi und Kiyoko einen Chibi, die der anderen neun sind aus deren Skelett und Teilen gebaut), unten rechts. Sie fragt, wobei man Hilfe braucht, und führt
   Schritt für Schritt auf der Seite dorthin (Adresse öffnen, Stelle umranden, kurz erklären). Ohne KI-Aufrufe; freie Fragen
   gehen an den vorhandenen Chat "Frag den Bot" (chat/chat.js). Figur, An/Aus und die eigenen Einstellungen
   (Name, Größe, Seite, Art zu reden, wie lebhaft, Vorlesen) liegen in "hfh:helper".
   Vorlesen ist ab Werk aus und spielt nur nach einem Klick: fertige englische Sätze in
   hub/helper/voice/<v1|v2|v3>/<Satz>.mp3 (Chatterbox Turbo, KI-Stimmen nach CC0-Stimmspenden von
   huggingface.co/kyutai/tts-voices: 3973, Haku, 4b70), auch wenn die Seite eine andere Sprache zeigt.
   Wer einen englischen Satz ändert, muss seine Datei neu erzeugen.
   Bewegung: die Chibis spielen Bildstreifen aus dem Spiel (ANIM, MORE), die übrigen werden per CSS bewegt. In einer Führung
   läuft die Figur neben die umrandete Stelle und zeigt darauf, sonst hüpft sie ab und zu bleibt aber in ihrer Ecke. Ein Tipp auf die Figur öffnet ihre Sprechblase mit Fragen, Führungen und einem Feld zum freien Fragen.
   Bei "Bewegung reduzieren" steht alles still.
   Die Apps laufen in Rahmen gleicher Herkunft: gesucht wird im sichtbaren Rahmen, gezeichnet wird in der Hülle.
   Prüfung: node tools/hub/helper-test.cjs */
(function () {
  "use strict";
  const KEY = "hfh:helper";
  // Auswahl nach Schulen: [Schule, "id:Anzeigename:voller Name (für die Suche), …"]. Neue Figur: Bild hub/helper/<id>.webp
  // (ganze Figur, 320 px hoch) + <id>-head.webp (120 px), hier eintragen; Mädchen zusätzlich in GIRLS.
  const SCHOOLS = [
    ["Karasuno", "daichi:Daichi:Daichi Sawamura,sugawara:Sugawara:Koshi Sugawara,asahi:Asahi:Asahi Azumane,nishinoya:Nishinoya:Yu Nishinoya,tanaka:Tanaka:Ryunosuke Tanaka,ennoshita:Ennoshita:Chikara Ennoshita,kinoshita:Kinoshita:Hisashi Kinoshita,narita:Narita:Kazuhito Narita,kageyama:Kageyama:Tobio Kageyama,hinata:Hinata:Shoyo Hinata,tsukishima:Tsukishima:Kei Tsukishima,yamaguchi:Yamaguchi:Tadashi Yamaguchi,kiyoko:Kiyoko Shimizu:,yachi:Hitoka Yachi:,saeko:Saeko Tanaka:,yui:Yui Michimiya:"],
    ["Nekoma", "kuroo:Kuroo:Tetsuro Kuroo,kai:Kai:Nobuyuki Kai,yaku:Yaku:Morisuke Yaku,yamamoto:Yamamoto:Taketora Yamamoto,kenma:Kenma:Kenma Kozume,fukunaga:Fukunaga:Shohei Fukunaga,inuoka:Inuoka:So Inuoka,teshiro:Teshiro:Tamahiko Teshiro,lev:Lev:Lev Haiba,shibayama:Shibayama:Yuki Shibayama,alisa:Alisa Haiba:,akane:Akane Yamamoto:"],
    ["Aoba Johsai", "oikawa:Oikawa:Toru Oikawa,matsukawa:Matsukawa:Issei Matsukawa,hanamaki:Hanamaki:Takahiro Hanamaki,iwaizumi:Iwaizumi:Hajime Iwaizumi,yahaba:Yahaba:Shigeru Yahaba,watari:Watari:Shinji Watari,kindaichi:Kindaichi:Yutaro Kindaichi,kunimi:Kunimi:Akira Kunimi,kyotani:Kyotani:Kentaro Kyotani"],
    ["Date Kogyo", "kamasaki:Kamasaki:Yasushi Kamasaki,moniwa:Moniwa:Kaname Moniwa,sasaya:Sasaya:Takehito Sasaya,futakuchi:Futakuchi:Kenji Futakuchi,aone:Aone:Takanobu Aone,fukiage:Fukiage:Jingo Fukiage,obara:Obara:Yutaka Obara,sakunami:Sakunami:Kosuke Sakunami,koganegawa:Koganegawa:Kanji Koganegawa,mai:Mai Nametsu:"],
    ["Shiratorizawa", "ushijima:Ushijima:Wakatoshi Ushijima,semi:Semi:Eita Semi,ohira:Ohira:Reon Ohira,tendo:Tendo:Satori Tendo,goshiki:Goshiki:Tsutomu Goshiki,shirabu:Shirabu:Kenjiro Shirabu,kawanishi:Kawanishi:Taichi Kawanishi,yamagata:Yamagata:Hayato Yamagata"],
    ["Fukurodani", "washio:Washio:Tatsuki Washio,sarukui:Sarukui:Yamato Sarukui,bokuto:Bokuto:Kotaro Bokuto,akaashi:Akaashi:Keiji Akaashi,konoha:Konoha:Akinori Konoha,komi:Komi:Haruki Komi,onaga:Onaga:Wataru Onaga,yuki:Yuki Shirofuku:,kaori:Kaori Suzumeda:"],
    ["Inarizaki", "kita:Kita:Shinsuke Kita,omimi:Omimi:Ren Omimi,aran:Aran:Aran Ojiro,ginjima:Ginjima:Hitoshi Ginjima,atsumu:Atsumu:Atsumu Miya,suna:Suna:Rintaro Suna,osamu:Osamu:Osamu Miya,kosaku:Kosaku:Yuto Kosaku,riseki:Riseki:Heisuke Riseki,akagi:Akagi:Michinari Akagi"],
    ["Kamomedai", "hoshiumi:Hoshiumi:Korai Hoshiumi,hirugami:Hirugami:Sachiro Hirugami"],
    ["Itachiyama", "sakusa:Sakusa:Kiyoomi Sakusa,komori:Komori:Motoya Komori"],
    ["Johzenji", "terushima:Terushima:Yuji Terushima,bobata:Bobata:Kazuma Bobata,futamata:Futamata:Takeharu Futamata,higashiyama:Higashiyama:Katsumichi Higashiyama,izaka:Izaka:Nobuyoshi Izaka,numajiri:Numajiri:Rintaro Numajiri,tsuchiyu:Tsuchiyu:Arata Tsuchiyu,hana:Hana Misaki:"],
    ["Tokonami", "komaki:Komaki:Hikaru Komaki,chaya:Chaya:Kazuma Chaya,ikejiri:Ikejiri:Hayato Ikejiri,tamagawa:Tamagawa:Hiroki Tamagawa,haga:Haga:Yoshiharu Haga,shibuya:Shibuya:Rikuto Shibuya,sakurai:Sakurai:Taiga Sakurai"],
    ["Yukigaoka", "suzuki:Suzuki:Saiya Suzuki,kawashima:Kawashima:Yuki Kawashima,mori:Mori:Tatsuya Mori,sekimukai:Sekimukai:Koji Sekimukai,izumi:Izumi:Yukitaka Izumi"],
    ["Kitagawa Daiichi", "hashikami:Hashikami:Kaito Hashikami,oritsume:Oritsume:Raimu Oritsume,tashiro:Tashiro:Kosuke Tashiro,toobetsu:Toobetsu:Keigo Toobetsu"],
    ["Niiyama", "kanoka:Kanoka Amani:"],
    ["Wakutani Minami", "nakashima:Nakashima:Takeru Nakashima"],
    ["Kakugawa", "hyakuzawa:Hyakuzawa:Yudai Hyakuzawa"]
  ];
  // Mädchen: in der Auswahl eine eigene Gruppe ganz oben (oben stehen ihre Schulen nur für die Suche)
  const GIRLS = "kiyoko,yachi,saeko,yui,alisa,akane,yuki,kaori,hana,mai,kanoka".split(",");
  // SP-Outfits aus den Spieldateien, Name wie die Karte: Bilder hub/helper/<id>-<kurz>*.webp. "kurz=Breite je Bild"
  const OUTFIT = { sakura: "Sakura", after: "After-School", beach: "Blazing Beach", fireworks: "Fireworks Festival", sports: "Sports Festival",
    festival: "School Festival", cleanup: "Cleanup", winterbreak: "Winter Break", winter: "Winter Sports", termend: "Term-End", jazz: "Jazz", flag: "School Flag" };
  const SKINS = { shirabu: "beach=194", kita: "fireworks=188", akaashi: "beach=200", futakuchi: "after=150", osamu: "winterbreak=188", atsumu: "winterbreak=188", kunimi: "sports=188", kenma: "termend=196 sakura=198", kuroo: "fireworks=210 flag=212", hanamaki: "beach=184", koganegawa: "sports=202", lev: "termend=188", sugawara: "after=194", suna: "fireworks=204", oikawa: "festival=192", bokuto: "beach=206", ushijima: "festival=190 beach=188", aone: "beach=202 after=200", hinata: "jazz=200 sakura=200", yamamoto: "sakura=178", tendo: "winterbreak=208", tanaka: "sakura=196", nishinoya: "after=204 jazz=204", hoshiumi: "winter=216", iwaizumi: "festival=218", yaku: "fireworks=190", ginjima: "cleanup=196", kageyama: "jazz=192", tsukishima: "fireworks=204", daichi: "flag=206", terushima: "fireworks=204", hirugami: "winter=200" };
  const CHARS = {}, FULL = {}, SCHOOL = {};
  for (const [, list] of SCHOOLS) for (const e of list.split(",")) { const [id, name, full] = e.split(":"); CHARS[id] = name; FULL[id] = full || name; }
  for (const [school, list] of SCHOOLS) for (const e of list.split(",")) SCHOOL[e.split(":")[0]] = school;
  // Bildstreifen hub/helper/<id>-<name>.webp: alle Bilder nebeneinander, 240 px hoch, w px je Bild. [Bilder, Sekunden]
  const A = [24, 2], W = [12, 1], J = [17, 1.4];
  const ANIM = { hinata: { w: 196, idle: A, walk: W, jump: J }, kageyama: { w: 194, idle: A, walk: W, jump: J }, kenma: { w: 198, idle: A, walk: W, jump: J },
    ushijima: { w: 190, idle: A, walk: W, jump: J }, yachi: { w: 196, idle: [20, 1.67], walk: W }, kiyoko: { w: 132, idle: A, walk: W } };
  // alle übrigen Figuren: [w, idle Bilder, Sekunden, walk Bilder, Sekunden, jump Bilder, Sekunden]; 0 = gibt es nicht
  const MORE = { daichi:[206,16,2,10,1,14,1.4], sugawara:[194,16,2,10,1,14,1.4], asahi:[188,16,2,10,1,14,1.4], nishinoya:[202,16,2,10,1,14,1.4], tanaka:[196,16,2,10,1,14,1.4], ennoshita:[180,16,2,10,1,14,1.4], kinoshita:[196,16,2,10,1,14,1.4], narita:[194,16,2,10,1,14,1.4], tsukishima:[204,16,2,10,1,14,1.4], yamaguchi:[172,16,2,10,1,14,1.4], kuroo:[212,16,2,10,1,14,1.4], kai:[190,16,2,10,1,14,1.4], yaku:[198,16,2,10,1,14,1.4], yamamoto:[178,16,2,10,1,14,1.4], fukunaga:[194,16,2,10,1,14,1.4], inuoka:[208,16,2,10,1,14,1.4], teshiro:[192,16,2,10,1,14,1.4], lev:[188,16,2,10,1,14,1.4], shibayama:[192,16,2,10,1,14,1.4], oikawa:[208,16,2,10,1,14,1.4], matsukawa:[196,16,2,10,1,14,1.4], hanamaki:[188,16,2,10,1,14,1.4], iwaizumi:[206,16,2,10,1,14,1.4], yahaba:[184,16,2,10,1,14,1.4], watari:[190,16,2,10,1,14,1.4], kindaichi:[168,16,2,10,1,14,1.4], kunimi:[188,16,2,10,1,14,1.4], kyotani:[190,16,2,10,1,14,1.4], kamasaki:[194,16,2,10,1,14,1.4], moniwa:[212,16,2,10,1,14,1.4], sasaya:[208,16,2,10,1,14,1.4], futakuchi:[192,16,2,10,1,14,1.4], aone:[202,16,2,10,1,14,1.4], fukiage:[194,16,2,10,1,14,1.4], obara:[192,16,2,10,1,14,1.4], sakunami:[184,16,2,10,1,14,1.4], koganegawa:[204,16,2,10,1,14,1.4], semi:[194,16,2,10,1,14,1.4], ohira:[196,16,2,10,1,14,1.4], tendo:[208,16,2,10,1,14,1.4], goshiki:[188,16,2,10,1,14,1.4], shirabu:[194,16,2,10,1,14,1.4], kawanishi:[190,16,2,10,1,14,1.4], yamagata:[198,16,2,10,1,14,1.4], washio:[220,16,2,10,1,14,1.4], sarukui:[196,16,2,10,1,14,1.4], bokuto:[206,16,2,10,1,14,1.4], akaashi:[200,16,2,10,1,14,1.4], konoha:[192,16,2,10,1,14,1.4], komi:[208,16,2,10,1,14,1.4], onaga:[200,16,2,10,1,14,1.4], kita:[188,16,2,10,1,14,1.4], omimi:[190,16,2,10,1,14,1.4], aran:[196,16,2,10,1,14,1.4], ginjima:[194,16,2,10,1,14,1.4], atsumu:[188,16,2,10,1,14,1.4], suna:[204,16,2,10,1,14,1.4], osamu:[188,16,2,10,1,14,1.4], kosaku:[196,16,2,10,1,14,1.4], riseki:[182,16,2,10,1,14,1.4], akagi:[196,16,2,10,1,14,1.4], hoshiumi:[214,16,2,10,1,14,1.4], hirugami:[198,16,2,10,1,14,1.4], sakusa:[194,16,2,10,1,14,1.4], komori:[176,16,2,10,1,14,1.4], terushima:[204,16,2,10,1,14,1.4], bobata:[178,16,2,10,1,14,1.4], futamata:[184,16,2,10,1,14,1.4], higashiyama:[202,16,2,10,1,14,1.4], izaka:[196,16,2,10,1,14,1.4], numajiri:[198,16,2,10,1,14,1.4], tsuchiyu:[196,16,2,10,1,14,1.4], komaki:[198,16,2,10,1,14,1.4], chaya:[204,16,2,10,1,14,1.4], ikejiri:[196,16,2,10,1,14,1.4], tamagawa:[188,16,2,10,1,14,1.4], haga:[192,16,2,10,1,14,1.4], shibuya:[196,16,2,10,1,14,1.4], sakurai:[206,16,2,10,1,14,1.4], suzuki:[196,16,2,10,1,14,1.4], kawashima:[194,16,2,10,1,14,1.4], mori:[184,16,2,10,1,14,1.4], sekimukai:[198,16,2,10,1,14,1.4], izumi:[208,16,2,10,1,14,1.4], hashikami:[194,16,2,10,1,14,1.4], oritsume:[204,16,2,10,1,14,1.4], tashiro:[200,16,2,10,1,14,1.4], toobetsu:[202,16,2,10,1,14,1.4], nakashima:[192,16,2,10,1,14,1.4], hyakuzawa:[190,16,2,10,1,14,1.4] };
  // die Mädchen ohne Chibi im Spiel (aus Kiyokos und Yachis Skelett und Teilen gebaut): wie oben, ohne Sprung
  Object.assign(MORE, { yuki:[126,16,2,10,1,0,0], kanoka:[126,16,2,10,1,0,0], kaori:[164,16,2,10,1,0,0], hana:[126,16,2,10,1,0,0], mai:[126,16,2,10,1,0,0], saeko:[126,16,2,10,1,0,0], yui:[124,16,2,10,1,0,0], akane:[178,16,2,10,1,0,0], alisa:[168,16,2,10,1,0,0] });
  for (const id in MORE) { const [w, ...n] = MORE[id]; const a = ANIM[id] = { w }; ["idle", "walk", "jump"].forEach((k, i) => { if (n[2 * i]) a[k] = [n[2 * i], n[2 * i + 1]]; }); }
  const skinsOf = (id) => (SKINS[id] ? SKINS[id].split(" ").map((s) => { const [k, w] = s.split("="); return { key: k, id: id + "-" + k, w: +w }; }) : []);
  for (const id in SKINS) for (const s of skinsOf(id)) ANIM[s.id] = { w: s.w, idle: [16, 2], walk: [10, 1], jump: [14, 1.4] };
  const base = (c) => String(c).split("-")[0];
  const known = (c) => !!CHARS[base(c)] && (c === base(c) || skinsOf(base(c)).some((s) => s.id === c));
  const LANGS = ["de", "en", "es", "fr", "pt"];
  const t5 = (de, en, es, fr, pt) => ({ de, en, es, fr, pt });

  const UI = {
    open: t5("Hilfe-Figur öffnen", "Open the helper", "Abrir el ayudante", "Ouvrir l'assistant", "Abrir o ajudante"),
    hi: t5("Brauchst du Hilfe?", "Need a hand?", "¿Necesitas ayuda?", "Besoin d'aide ?", "Precisa de ajuda?"),
    ask: t5("Womit kann ich dir helfen?", "What can I help you with?", "¿Con qué te ayudo?", "Je peux t'aider pour quoi ?", "Com o que posso ajudar?"),
    what: t5("Was möchtest du machen?", "What do you want to do?", "¿Qué quieres hacer?", "Qu'est-ce que tu veux faire ?", "O que você quer fazer?"),
    back: t5("Zurück", "Back", "Atrás", "Retour", "Voltar"),
    next: t5("Weiter", "Next", "Siguiente", "Suivant", "Próximo"),
    done: t5("Fertig", "Done", "Listo", "Terminé", "Pronto"),
    end: t5("Abbrechen", "Stop", "Salir", "Arrêter", "Parar"),
    step: t5("Schritt", "Step", "Paso", "Étape", "Passo"),
    of: t5("von", "of", "de", "sur", "de"),
    change: t5("Figur wechseln", "Change character", "Cambiar personaje", "Changer de personnage", "Trocar personagem"),
    pick: t5("Wer soll dir helfen?", "Who should help you?", "¿Quién te ayuda?", "Qui doit t'aider ?", "Quem vai te ajudar?"),
    search: t5("Name oder Schule suchen", "Search name or school", "Buscar nombre o escuela", "Chercher un nom ou une école", "Buscar nome ou escola"),
    none: t5("Niemanden gefunden.", "No one found.", "No se encontró a nadie.", "Personne trouvé.", "Ninguém encontrado."),
    outfit: t5("Outfit", "Outfit", "Atuendo", "Tenue", "Visual"),
    girls: t5("Mädchen", "Girls", "Chicas", "Filles", "Garotas"),
    normal: t5("Normal", "Normal", "Normal", "Normal", "Normal"),
    hide: t5("Ausblenden", "Hide", "Ocultar", "Masquer", "Ocultar"),
    hidden: t5("Alles klar. Du holst mich unter ⚙️ Anpassen zurück.", "Okay. You can bring me back under ⚙️ Customize.", "Vale. Puedes volver a activarme en ⚙️ Personalizar.", "D'accord. Tu peux me réactiver dans ⚙️ Personnaliser.", "Certo. Você me traz de volta em ⚙️ Personalizar."),
    close: t5("Einklappen", "Collapse", "Plegar", "Réduire", "Recolher"),
    talked: t5("💬 Unser Gespräch", "💬 Our conversation", "💬 Nuestra conversación", "💬 Notre conversation", "💬 Nossa conversa"),
    ai: t5("Freie Antworten kommen von einer KI und können Fehler haben.", "Free answers come from an AI and can be wrong.", "Las respuestas libres vienen de una IA y pueden tener errores.", "Les réponses libres viennent d'une IA et peuvent se tromper.", "As respostas livres vêm de uma IA e podem ter erros."),
    covered: t5("Auf der Seite ist noch ein Fenster offen. Schließ es zuerst, dann zeige ich dir die Stelle.", "A window is still open on the page. Close it first, then I will show you the spot.", "Hay una ventana abierta en la página. Ciérrala y te muestro el sitio.", "Une fenêtre est encore ouverte sur la page. Ferme-la, puis je te montre l'endroit.", "Há uma janela aberta na página. Feche-a e eu mostro o lugar."),
    lost: t5("Ich finde die Stelle gerade nicht. Sie sollte auf dieser Seite sein.", "I can't find the spot right now. It should be on this page.", "Ahora no encuentro el sitio. Debería estar en esta página.", "Je ne trouve pas l'endroit. Il devrait être sur cette page.", "Não achei o lugar agora. Deve estar nesta página."),
    end1: t5("Das war's. Noch etwas?", "That's it. Anything else?", "¡Eso es todo! ¿Algo más?", "C'est tout. Autre chose ?", "É isso. Mais alguma coisa?"),
    row: t5("Hilfe-Figur", "Helper character", "Ayudante", "Assistant", "Ajudante"),
    on: t5("An", "On", "Sí", "Oui", "Sim"),
    off: t5("Aus", "Off", "No", "Non", "Não"),
    dl: t5("Zur Download-Seite (Windows)", "Open the download page (Windows)", "Ir a la descarga (Windows)", "Page de téléchargement (Windows)", "Página de download (Windows)"),
    custom: t5("Anpassen", "Customize", "Personalizar", "Personnaliser", "Personalizar"),
    name: t5("Eigener Name", "Own name", "Nombre propio", "Nom perso", "Nome próprio"),
    size: t5("Größe", "Size", "Tamaño", "Taille", "Tamanho"),
    small: t5("Klein", "Small", "Pequeño", "Petit", "Pequeno"),
    mid: t5("Mittel", "Medium", "Mediano", "Moyen", "Médio"),
    big: t5("Groß", "Large", "Grande", "Grand", "Grande"),
    side: t5("Seite", "Side", "Lado", "Côté", "Lado"),
    left: t5("Links", "Left", "Izquierda", "Gauche", "Esquerda"),
    right: t5("Rechts", "Right", "Derecha", "Droite", "Direita"),
    talk: t5("Art zu reden", "Way of talking", "Forma de hablar", "Façon de parler", "Jeito de falar"),
    normalTalk: t5("Normal", "Normal", "Normal", "Normal", "Normal"),
    casual: t5("Locker", "Casual", "Informal", "Détendu", "Descontraído"),
    short: t5("Kurz", "Short", "Breve", "Court", "Curto"),
    cheer: t5("Motivierend", "Motivating", "Motivador", "Motivant", "Motivador"),
    lively: t5("Wie lebhaft", "How lively", "Qué tan activo", "Vivacité", "Quão animado"),
    calm: t5("Ruhig", "Quiet", "Tranquilo", "Calme", "Calmo"),
    some: t5("Ab und zu", "Now and then", "A veces", "De temps en temps", "Às vezes"),
    often: t5("Oft", "Often", "A menudo", "Souvent", "Sempre"),
    bau: t5("✨ Eigene Figur bauen", "✨ Build your own", "✨ Crea la tuya", "✨ Crée la tienne", "✨ Crie a sua"),
    mine: t5("Eigene Figur", "My character", "Mi personaje", "Mon personnage", "Meu personagem"),
    voice: t5("Tipps vorlesen (KI-Stimme, Englisch)", "Read tips aloud (AI voice)", "Leer consejos (voz IA, inglés)", "Lire les conseils (voix IA, anglais)", "Ler dicas (voz de IA, inglês)"),
    mute: t5("Ton aus", "Mute", "Silenciar", "Couper le son", "Silenciar"),
    unmute: t5("Ton an", "Unmute", "Activar sonido", "Remettre le son", "Ativar som"),
    readOn: t5("Antworten vorlesen", "Read answers aloud", "Leer respuestas", "Lire les réponses", "Ler respostas"),
    volume: t5("Lautstärke", "Volume", "Volumen", "Volume", "Volume"),
    speed: t5("Tempo", "Speed", "Velocidad", "Vitesse", "Velocidade"),
    v1: t5("Stimme 1", "Voice 1", "Voz 1", "Voix 1", "Voz 1"),
    v2: t5("Stimme 2", "Voice 2", "Voz 2", "Voix 2", "Voz 2"),
    v3: t5("Stimme 3", "Voice 3", "Voz 3", "Voix 3", "Voz 3"),
    test: t5("▶ Probe hören", "▶ Play a sample", "▶ Escuchar muestra", "▶ Écouter un essai", "▶ Ouvir amostra")
  };
  // Art zu reden: nur Begrüßung, Fragen und Abschluss klingen anders, die Erklärungen in den Führungen bleiben gleich
  const TALK = {
    casual: {
      hi: t5("Hey, kann ich helfen?", "Hey, need a hand?", "Ey, ¿te echo una mano?", "Salut, un coup de main ?", "E aí, quer uma força?"),
      ask: t5("Was liegt an?", "What's up?", "¿Qué pasa?", "Quoi de neuf ?", "O que manda?"),
      what: t5("Worauf hast du Bock?", "What are you up for?", "¿Qué te apetece?", "Tu veux faire quoi ?", "O que tá a fim de fazer?"),
      end1: t5("Passt! Sonst noch was?", "All good! Anything else?", "¡Listo! ¿Algo más?", "Nickel ! Autre chose ?", "Fechou! Mais alguma coisa?")
    },
    short: {
      hi: t5("Hilfe nötig?", "Need help?", "¿Ayuda?", "De l'aide ?", "Ajuda?"),
      ask: t5("Welches Thema?", "Topic?", "¿Tema?", "Sujet ?", "Assunto?"),
      what: t5("Und was?", "Which one?", "¿Cuál?", "Lequel ?", "Qual?"),
      end1: t5("Fertig. Mehr?", "Done. More?", "Listo. ¿Más?", "Fini. Encore ?", "Pronto. Mais?")
    },
    cheer: {
      hi: t5("Du schaffst das! Soll ich helfen?", "You've got this! Want a hand?", "¡Tú puedes! ¿Te ayudo?", "Tu vas y arriver ! Je t'aide ?", "Você consegue! Quer ajuda?"),
      ask: t5("Los geht's! Womit fangen wir an?", "Let's go! Where do we start?", "¡Vamos! ¿Por dónde empezamos?", "C'est parti ! On commence par quoi ?", "Vamos lá! Por onde começamos?"),
      what: t5("Gute Wahl! Was genau?", "Great pick! What exactly?", "¡Buena elección! ¿Qué exactamente?", "Bon choix ! Quoi exactement ?", "Boa escolha! O quê exatamente?"),
      end1: t5("Stark gemacht! Weiter geht's?", "Nice work! Keep going?", "¡Muy bien! ¿Seguimos?", "Bien joué ! On continue ?", "Mandou bem! Bora continuar?")
    }
  };
  // eigene Einstellungen in Anzeige-Reihenfolge, DEF = Standard
  const PREFS = {
    size: [["s", "small"], ["m", "mid"], ["l", "big"]],
    side: [["l", "left"], ["r", "right"]],
    talk: [["normal", "normalTalk"], ["casual", "casual"], ["short", "short"], ["cheer", "cheer"]],
    lively: [["calm", "calm"], ["some", "some"], ["often", "often"]],
    voice: [["off", "off"], ["v1", "v1"], ["v2", "v2"], ["v3", "v3"]]
  };
  const DEF = { size: "m", side: "r", talk: "normal", lively: "some", voice: "off" };
  const SLIDERS = { volume: 70, speed: 50 };   // 0 bis 100; Tempo 50 = normal
  const BEFORE = { low: 35, mid: 70, high: 100, slow: 25, normal: 50, fast: 70 };   // die früheren drei Knöpfe, gleich laut und gleich schnell

  // Schritt: [Adresse, Stelle im Rahmen (CSS, mehrere mit Komma = erste sichtbare), Text, Adresse, die die Hülle daraus macht (nur wenn anders)].
  // Spielbegriffe bleiben englisch.
  const TOURS = {
    ccTeam: [
      ["cc/lineup", "#sbPick", t5("Hier baust du dein Team: auf ein Feld tippen, dann über „Spielerauswahl“ den Spieler wählen.", "Build your team here: tap a slot, then pick the player with “Player selection”.", "Arma tu equipo aquí: toca una posición y elige al jugador con “Player selection”.", "Compose ton équipe ici : touche un poste, puis choisis le joueur avec « Player selection ».", "Monte seu time aqui: toque numa posição e escolha o jogador em “Seleção de jogadores”.")],
      ["cc/lineup", "#sbSim", t5("Dann „Simulieren“ tippen. Du siehst, wie viele Punkte dein Team im Schnitt macht.", "Then tap “Simulate”. You see how many points your team scores on average.", "Luego toca “Simulate”. Verás los puntos medios de tu equipo.", "Puis touche « Simulate ». Tu vois le score moyen de ton équipe.", "Depois toque em “Simular”. Você vê a pontuação média do time.")],
      ["cc/ai-coach", "#aiQuick, #aiNext", t5("Der Team Coach sucht ein besseres Team für dich. Tippe hier und folge seinen Schritten.", "The Team Coach looks for a better team for you. Tap here and follow its steps.", "El Team Coach busca un equipo mejor. Toca aquí y sigue sus pasos.", "Le Team Coach cherche une meilleure équipe. Touche ici et suis ses étapes.", "O Team Coach procura um time melhor. Toque aqui e siga os passos.")]
    ],
    ccBest: [
      ["cc/lineup", ".pf-best", t5("Unter „Best teams“ liegen fertige, durchgerechnete Teams zum Übernehmen.", "“Best teams” has ready-made, simulated teams you can take over.", "En “Best teams” hay equipos ya simulados que puedes usar.", "« Best teams » contient des équipes déjà simulées à reprendre.", "Em “Best teams” há times prontos e simulados para usar.")],
      ["cc/best-team", "#ptq", t5("Du willst ein Team um eine bestimmte Karte? Such den Spieler hier und tippe ihn an.", "Want a team around one card? Search the player here and tap them.", "¿Un equipo alrededor de una carta? Busca al jugador aquí y tócalo.", "Une équipe autour d'une carte ? Cherche le joueur ici et touche-le.", "Quer um time em volta de uma carta? Procure o jogador aqui e toque.")]
    ],
    ccCards: [
      ["scan/team", "#drop", t5("Am schnellsten: Screenshot deiner Aufstellung hier hineinziehen oder einfügen.", "Fastest way: drop or paste a screenshot of your lineup here.", "Lo más rápido: suelta o pega aquí una captura de tu alineación.", "Le plus rapide : dépose ou colle ici une capture de ton équipe.", "Mais rápido: solte ou cole aqui uma captura da sua escalação.")],
      ["cc/inventory", "#ivTab-chars", t5("Oder trag von Hand ein, was du hast: Spieler, Memories und Potentials in diesen drei Reitern.", "Or enter what you own by hand: players, memories and potentials in these three tabs.", "O anota a mano lo que tienes: jugadores, Memories y Potentials en estas pestañas.", "Ou saisis à la main : joueurs, Memories et Potentials dans ces trois onglets.", "Ou marque à mão: jogadores, Memories e Potentials nestas três abas.")]
    ],
    ccWeek: [
      ["wiki/club-contest", "#tab-clubcontest .wk-cols", t5("Hier stehen der Gegner dieser Woche, der nächste und die Reihenfolge aller Schulen.", "Here are this week's opponent, the next one and the order of all schools.", "Aquí está el rival de esta semana, el siguiente y el orden de las escuelas.", "Voici l'adversaire de la semaine, le suivant et l'ordre des écoles.", "Aqui está o adversário da semana, o próximo e a ordem das escolas.")]
    ],
    peakTeam: [
      ["peak/lineup", "#sbPick", t5("Stell hier dein Peak-Team auf: Feld antippen, dann „Spielerauswahl“.", "Set up your Peak team here: tap a slot, then “Player selection”.", "Arma tu equipo de Peak: toca una posición y “Player selection”.", "Compose ton équipe Peak : touche un poste puis « Player selection ».", "Monte seu time de Peak: toque numa posição e “Seleção de jogadores”.")],
      ["peak/lineup", "#simBtn", t5("„Simulieren“ zeigt deine Siegchance gegen den gewählten Gegner.", "“Simulate” shows your win chance against the chosen opponent.", "“Simulate” muestra tu probabilidad de ganar.", "« Simulate » montre tes chances de victoire.", "“Simular” mostra sua chance de vitória.")],
      ["peak/ai-coach", "#pcNext", t5("Der Team Coach fragt dich nach Angriff oder Abwehr und sucht dann ein besseres Team.", "The Team Coach asks for attack or defense, then looks for a better team.", "El Team Coach pregunta ataque o defensa y busca un equipo mejor.", "Le Team Coach demande attaque ou défense, puis cherche une meilleure équipe.", "O Team Coach pergunta ataque ou defesa e procura um time melhor.")]
    ],
    peakBest: [
      ["peak/meta", "#view .btn.small", t5("Hier siehst du die stärksten Abwehr- und Angriffsteams. Mit diesem Knopf übernimmst du eins als Gegner oder als dein Team.", "These are the strongest defense and attack teams. This button takes one over as opponent or as your team.", "Estos son los equipos más fuertes. Con este botón usas uno como rival o como tu equipo.", "Voici les équipes les plus fortes. Ce bouton en reprend une comme adversaire ou comme ton équipe.", "Estes são os times mais fortes. Este botão usa um como adversário ou como seu time.")]
    ],
    peakCards: [
      ["peak/inventory", "#ivTab-chars", t5("Markiere hier, welche Spieler, Memories und Potentials du hast. Dann rechnet Peak nur mit deinen Sachen.", "Mark the players, memories and potentials you own. Peak then works with your stuff only.", "Marca lo que tienes. Así Peak calcula solo con tus cosas.", "Coche ce que tu possèdes. Peak calcule alors seulement avec ça.", "Marque o que você tem. Assim o Peak calcula só com isso.")]
    ],
    diaHave: [
      ["wiki/diamond-calculator", "#cur", t5("Trag hier ein, wie viele Diamanten du jetzt hast.", "Enter how many diamonds you have right now.", "Pon aquí cuántos diamantes tienes.", "Indique combien de diamants tu as.", "Coloque quantos diamantes você tem.")],
      ["wiki/diamond-calculator", "#goalPanel", t5("Und hier dein Ziel: Der Rechner sagt dir, wann du genug hast.", "And your goal here: the calculator tells you when you will have enough.", "Y aquí tu meta: la calculadora dice cuándo tendrás suficientes.", "Et ton objectif ici : le calculateur dit quand tu en auras assez.", "E aqui sua meta: a calculadora diz quando você terá o bastante.")]
    ],
    diaSave: [
      ["me/save", "#pg-save .btn.pri, #pg-save", t5("„Worauf sparen?“ sagt dir, welche Karte sich als Nächstes lohnt. Dafür zuerst deine Karten eintragen.", "“What to save for?” tells you which card is worth it next. Add your cards first.", "“¿Para qué ahorrar?” dice qué carta conviene. Primero añade tus cartas.", "« Pour quoi économiser ? » indique la prochaine carte utile. Ajoute d'abord tes cartes.", "“Para o que guardar?” diz qual carta vale a pena. Primeiro adicione suas cartas.")]
    ],
    diaBanner: [
      ["wiki/banners", ".ev-predsw", t5("Hier siehst du laufende und kommende Banner. Dieser Schalter zeigt auch die Vorhersagen.", "Running and upcoming banners are here. This switch also shows predictions.", "Aquí están los banners actuales y próximos. Este botón muestra también previsiones.", "Les bannières en cours et à venir sont ici. Ce bouton montre aussi les prévisions.", "Aqui estão os banners atuais e futuros. Este botão mostra as previsões.")]
    ],
    charInfo: [
      ["wiki/players", "#tab-players .fsearch", t5("Such den Spieler hier. Ein Tipp auf die Karte zeigt Skills, Werte und Video.", "Search the player here. Tap the card for skills, stats and video.", "Busca al jugador. Toca la carta para ver skills, stats y video.", "Cherche le joueur ici. Touche la carte pour les skills, stats et vidéo.", "Procure o jogador. Toque na carta para ver skills, stats e vídeo.")]
    ],
    charBuild: [
      ["pot/perfect", "#q", t5("Such die Karte: Hier stehen die perfekten Potentials und die beste Memory für CC und Peak.", "Search the card: you get the perfect potentials and best memory for CC and Peak.", "Busca la carta: verás los potenciales perfectos y la mejor Memory.", "Cherche la carte : potentiels parfaits et meilleure Memory.", "Procure a carta: potenciais perfeitos e a melhor Memory."), "cc/potentials"]
    ],
    charTeam: [
      ["wiki/team-builder", "#tab-teambuilder h3.b2-h", t5("Aus der Spielerbank ziehst du Karten aufs Feld. Unten siehst du, welche Bonds aktiv sind.", "Drag cards from the player bank onto the court. Active bonds show below.", "Arrastra cartas a la cancha. Abajo ves los Bonds activos.", "Fais glisser des cartes sur le terrain. Les Bonds actifs s'affichent en bas.", "Arraste cartas para a quadra. Os Bonds ativos aparecem embaixo.")]
    ],
    codes: [
      ["wiki/codes", "#tab-codes .btn.small", t5("Code kopieren und im Spiel unter den Einstellungen beim Geschenkcode einfügen.", "Copy a code and paste it in the game's gift code box in the settings.", "Copia un código y pégalo en el canje de códigos del juego.", "Copie un code et colle-le dans la case code cadeau du jeu.", "Copie um código e cole no campo de códigos do jogo.")]
    ],
    events: [
      ["wiki/events", "#tab-events h2.wk-h2", t5("Alle Events mit Datum, als Zeitleiste oder Liste, für Global und Japan.", "Every event with its date, as timeline or list, for Global and Japan.", "Todos los eventos con fecha, para Global y Japón.", "Tous les événements avec leur date, Global et Japon.", "Todos os eventos com data, Global e Japão.")]
    ],
    exercising: [
      ["wiki/exercising-questions", "#q", t5("Tipp ein Stück der Frage ein. Die grün markierte Antwort ist die bessere.", "Type part of the question. The highlighted answer is the better one.", "Escribe parte de la pregunta. La respuesta marcada es la mejor.", "Tape un bout de la question. La réponse en surbrillance est la meilleure.", "Digite parte da pergunta. A resposta marcada é a melhor.")]
    ],
    app: [
      ["scan/app", "#appDl", t5("Die Android-App holt dein Konto aus dem Spiel in den Hub. Hier lädst du sie.", "The Android app brings your account from the game into the Hub. Download it here.", "La app de Android trae tu cuenta al Hub. Descárgala aquí.", "L'app Android amène ton compte dans le Hub. Télécharge-la ici.", "O app Android traz sua conta para o Hub. Baixe aqui.")]
    ]
  };

  // Fragen: [Knopftext, Tour | Unterfragen | {href}]
  const TOPICS = [
    [t5("🏐 Club Contest", "🏐 Club Contest", "🏐 Club Contest", "🏐 Club Contest", "🏐 Club Contest"), [
      [t5("Mein Team besser machen", "Improve my team", "Mejorar mi equipo", "Améliorer mon équipe", "Melhorar meu time"), "ccTeam"],
      [t5("Die besten Teams sehen", "See the best teams", "Ver los mejores equipos", "Voir les meilleures équipes", "Ver os melhores times"), "ccBest"],
      [t5("Meine Karten eintragen", "Enter my cards", "Anotar mis cartas", "Saisir mes cartes", "Marcar minhas cartas"), "ccCards"],
      [t5("Gegner dieser Woche", "This week's opponent", "Rival de esta semana", "Adversaire de la semaine", "Adversário da semana"), "ccWeek"]]],
    [t5("🏔️ Peak Challenge", "🏔️ Peak Challenge", "🏔️ Peak Challenge", "🏔️ Peak Challenge", "🏔️ Peak Challenge"), [
      [t5("Mein Team besser machen", "Improve my team", "Mejorar mi equipo", "Améliorer mon équipe", "Melhorar meu time"), "peakTeam"],
      [t5("Die besten Teams sehen", "See the best teams", "Ver los mejores equipos", "Voir les meilleures équipes", "Ver os melhores times"), "peakBest"],
      [t5("Meine Karten eintragen", "Enter my cards", "Anotar mis cartas", "Saisir mes cartes", "Marcar minhas cartas"), "peakCards"]]],
    [t5("💎 Diamanten & Ziehen", "💎 Diamonds & pulls", "💎 Diamantes y tiradas", "💎 Diamants et tirages", "💎 Diamantes e giros"), [
      [t5("Wann habe ich genug?", "When do I have enough?", "¿Cuándo tendré suficientes?", "Quand en aurai-je assez ?", "Quando terei o bastante?"), "diaHave"],
      [t5("Welche Karte lohnt sich?", "Which card is worth it?", "¿Qué carta conviene?", "Quelle carte vaut le coup ?", "Qual carta vale a pena?"), "diaSave"],
      [t5("Welche Banner kommen?", "Which banners are coming?", "¿Qué banners vienen?", "Quelles bannières arrivent ?", "Quais banners vêm?"), "diaBanner"]]],
    [t5("🃏 Charaktere", "🃏 Characters", "🃏 Personajes", "🃏 Personnages", "🃏 Personagens"), [
      [t5("Was kann eine Karte?", "What does a card do?", "¿Qué hace una carta?", "Que fait une carte ?", "O que uma carta faz?"), "charInfo"],
      [t5("Wie baue ich sie?", "How do I build it?", "¿Cómo la armo?", "Comment la monter ?", "Como montar?"), "charBuild"],
      [t5("Ein Team ausprobieren", "Try out a team", "Probar un equipo", "Essayer une équipe", "Testar um time"), "charTeam"]]],
    [t5("📅 Events & Codes", "📅 Events & codes", "📅 Eventos y códigos", "📅 Événements et codes", "📅 Eventos e códigos"), [
      [t5("Geschenkcodes holen", "Get gift codes", "Códigos de regalo", "Codes cadeaux", "Códigos de presente"), "codes"],
      [t5("Was läuft gerade?", "What is running now?", "¿Qué hay ahora?", "Qu'y a-t-il en ce moment ?", "O que está rolando?"), "events"],
      [t5("Exercising-Antworten", "Exercising answers", "Respuestas de Exercising", "Réponses Exercising", "Respostas do Exercising"), "exercising"]]],
    [t5("📱 App & HFH Client", "📱 App & HFH Client", "📱 App y HFH Client", "📱 App et HFH Client", "📱 App e HFH Client"), [
      [t5("Konto in den Hub holen (Android)", "Bring my account over (Android)", "Traer mi cuenta (Android)", "Importer mon compte (Android)", "Trazer minha conta (Android)"), "app"],
      [t5("HFH Client für den PC", "HFH Client for PC", "HFH Client para PC", "HFH Client pour PC", "HFH Client para PC"), { href: "client/download/" }]]]
  ];

  const lang = () => {
    let l = "";
    try { l = window.hfhHubLang ? window.hfhHubLang() : navigator.language; } catch (e) {}
    l = String(l || "").slice(0, 2).toLowerCase();
    return LANGS.includes(l) ? l : "en";
  };
  const tx = (o) => o[lang()] || o.en;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  const st = load();
  if (!known(st.c)) st.c = "hinata";
  // Extrafiguren, die erst ein eigenes Skript nach der Anmeldung nachreicht (hub/helper-own.js): in st.x gewählt, st.c bleibt der Rückfall
  const EXTRA = {};
  const cur = () => (EXTRA[st.x] ? st.x : st.c);
  // Ist eine Extrafigur gewählt, aber noch nicht geladen, steht nie kurz die normale Figur da: ihr gemerktes Standbild oder nichts
  const OWN = "hfh3in1:ownStand";
  let settled = false;
  const waiting = () => !settled && !!st.x && st.x !== "bau" && !EXTRA[st.x];
  const kept = () => { try { return localStorage.getItem(OWN) || ""; } catch (e) { return ""; } };
  function keep(url) { try { if (url) localStorage.setItem(OWN, url); else localStorage.removeItem(OWN); } catch (e) {} }
  let keptFor = "";
  function remember() {
    const id = cur(); if (id === "bau" || !EXTRA[id]) return;
    const url = EXTRA[id].url("stand"); if (url === keptFor) return;
    keptFor = url;
    if (url.startsWith("data:")) return keep(url);
    fetch(url, { credentials: "same-origin" }).then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (!b) return;
      const f = new FileReader(); f.onload = () => { if (keptFor === url) keep(f.result); }; f.readAsDataURL(b);
    }).catch(() => {});
  }
  function forget() { keptFor = ""; keep(""); }
  const nameOf = (c) => (EXTRA[c] ? EXTRA[c].name : CHARS[base(c)]);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const pref = (k) => (PREFS[k].some(([v]) => v === st[k]) ? st[k] : DEF[k]);
  const level = (k) => { const n = typeof st[k] === "number" ? st[k] : BEFORE[st[k]]; return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : SLIDERS[k]; };
  const loud = () => level("volume") / 100;
  const rate = () => { const n = level("speed"); return n < 50 ? 0.7 + n * 0.006 : 1 + (n - 50) * 0.01; };   // 0,7- bis 1,5-fach
  const say1 = (k) => tx((TALK[pref("talk")] || UI)[k]);   // Satz in der gewählten Art zu reden
  const myName = () => String(st.name || "").trim().slice(0, 20) || nameOf(cur());
  const onLeft = () => pref("side") === "l";
  const img = (id, head) => (EXTRA[id] ? EXTRA[id].url(head ? "head" : "stand") : "hub/helper/" + id + (head ? "-head" : "") + ".webp");

  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "hub/helper.css"; css.onload = () => { if (st.at) place(); }; document.head.appendChild(css);   // erst mit den Maßen stimmt ihr Platz
  const make = (tag, id, html) => { const e = document.createElement(tag); e.id = id; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
  const vor = document.getElementById("hlpvor"); if (vor) vor.remove();   // Standbild aus index.html
  const fig = make("button", "hlp", '<span class="m"><span class="f"><img alt="" width="74" height="110"><i class="spr"></i></span></span>');
  fig.type = "button"; fig.setAttribute("aria-controls", "hlpbox"); fig.setAttribute("aria-expanded", "false");
  const box = make("section", "hlpbox"); box.setAttribute("role", "dialog"); box.hidden = true;
  const ring = make("div", "hlpring"); ring.hidden = true; ring.setAttribute("aria-hidden", "true");
  const hint = make("div", "hlphint"); hint.hidden = true; hint.setAttribute("role", "status");

  let view = { v: "top" };   // {v:"top"} | {v:"sub", i} | {v:"pick"} | {v:"tour", id, i} | {v:"end"}
  let hintTimer = 0;
  function say(text, ms) {
    clearTimeout(hintTimer); hint.textContent = text; hint.hidden = false; placeHint();
    hintTimer = setTimeout(() => { hint.hidden = true; }, ms);
    if (EXTRA[cur()]) gest("talk"); else hop();
  }

  // ---------- Bewegung ----------
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const moveEl = fig.querySelector(".m"), flipEl = fig.querySelector(".f"), still = fig.querySelector("img"), spr = fig.querySelector(".spr");
  const loaded = {};
  let over = 0, pos = { x: 0, y: 0 }, mode = "idle", player = null, walkTimer = 0, actTimer = 0;
  function strip(id, name) {
    const url = EXTRA[id] ? EXTRA[id].url(name) : "hub/helper/" + id + "-" + name + ".webp";
    if (!loaded[url]) { const i = new Image(); loaded[url] = { i, ok: false }; i.onload = () => { loaded[url].ok = true; if (cur() === id) play(mode); }; i.src = url; }
    return loaded[url].ok ? url : "";
  }
  // Vorlesen: immer nur ein Satz, nur aus einem Klick heraus aufgerufen
  let sound = null;
  function hush() { if (sound) { sound.pause(); sound = null; } }
  function speak(id) {
    hush();
    if (pref("voice") === "off" || st.mute) return;
    sound = new Audio("hub/helper/voice/" + pref("voice") + "/" + id + ".mp3");
    sound.volume = loud(); sound.defaultPlaybackRate = sound.playbackRate = rate();
    sound.play().catch(() => {});
  }
  const clip = (k) => (pref("talk") === "normal" ? k : pref("talk") + "-" + k);
  // der Satz, der gerade oben im Fenster steht
  const speakView = () => { if (view.v === "tour") speak(view.id + "-" + view.i); else if (view.v === "sub") speak(clip("what")); else if (view.v === "end") speak(clip("end1")); else if (view.v === "top") speak(clip("ask")); else hush(); };
  // Größe und Seite: die Maße stehen in helper.css
  function dress() {
    const d = document.body.classList;
    d.toggle("hlp-s", pref("size") === "s"); d.toggle("hlp-l", pref("size") === "l"); d.toggle("hlp-left", onLeft());
  }
  // "idle" | "walk" | "jump", bei Extrafiguren auch "talk", "wave", "cheer", "angry", "point". Was eine Figur nicht hat, spielt sie nicht
  const ONCE = ["jump", "talk", "wave", "cheer", "angry"];
  function gest(name) { const a = ANIM[cur()]; if (a && a[name] && !calm.matches && !fig.hidden && mode !== "walk") play(name); }
  function play(name) {
    mode = name;
    if (player) { player.cancel(); player = null; }
    if (waiting()) { moveEl.className = "m"; spr.hidden = true; still.hidden = false; return; }
    const id = cur(), a = ANIM[id], clip = a && a[name];
    // alle Streifen der gewählten Figur gleich holen; beim Datensparen keine
    const moving = a && !calm.matches && !st.off && !(navigator.connection || {}).saveData;
    if (moving) for (const k in a) if (k !== "w") strip(id, k);
    const url = moving && clip ? strip(id, name) : "";
    moveEl.className = "m" + (url ? "" : " m-" + name);
    spr.hidden = !url; still.hidden = !!url;
    if (!url) return;
    const h = fig.clientHeight || 110, w = a.w * h / 240;
    // Bilder sind breiter als der Knopf (Arme beim Springen): so weit vom Fensterrand wegrücken, dass nichts abgeschnitten wird
    over = Math.max(0, (w - (fig.clientWidth || 74)) / 2);
    document.body.style.setProperty("--hlp-over", Math.ceil(over) + "px");
    Object.assign(spr.style, { width: w + "px", height: h + "px", backgroundImage: `url("${url}")`, backgroundSize: (w * clip[0]) + "px " + h + "px" });
    player = spr.animate([{ backgroundPositionX: "0px" }, { backgroundPositionX: (-w * clip[0]) + "px" }],
      { duration: clip[1] * 1000, iterations: ONCE.includes(name) ? 1 : Infinity, easing: `steps(${clip[0]})` });
    if (ONCE.includes(name)) player.onfinish = () => play("idle");
  }
  let hopTimer = 0;
  function hop() {
    if (calm.matches || fig.hidden || mode === "walk") return;
    play("jump");
    clearTimeout(hopTimer);
    if (!player) hopTimer = setTimeout(() => { if (mode === "jump") play("idle"); }, 900);
  }
  const face = (left) => { flipEl.style.transform = left ? "scaleX(-1)" : ""; };
  // x/y = Versatz zum Stammplatz unten rechts
  function walkTo(x, y, then) {
    clearTimeout(walkTimer);
    const d = Math.hypot(x - pos.x, y - pos.y);
    const sec = calm.matches || d < 2 ? 0 : Math.min(1.6, Math.max(0.35, d / 280));
    if (sec) { face(x < pos.x); play("walk"); }
    fig.style.transition = sec ? `transform ${sec}s linear` : "none";
    fig.style.transform = x || y ? `translate(${x}px, ${y}px)` : "";
    pos = { x, y };
    walkTimer = setTimeout(() => { play("idle"); if (then) then(); }, sec * 1000);
  }
  let spot = null;
  function home() {
    if (!spot && !pos.x && !pos.y) return;
    spot = null; delete fig.dataset.point;
    walkTo(0, 0, () => face(false));
  }
  // neben die umrandete Stelle stellen: links, rechts, darunter oder darüber, ohne sie oder das Fenster zu verdecken
  function goTo(x1, y1, x2, y2) {
    const w = fig.offsetWidth, h = fig.offsetHeight, br = box.getBoundingClientRect();
    const hx = fig.offsetLeft, hy = fig.offsetTop, gap = 30;
    const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
    const by = clamp(y2 - h, 56, innerHeight - h - 4), bx = clamp((x1 + x2) / 2 - w / 2, 4, innerWidth - w - 4);
    const free = [["r", x1 - w - gap, by], ["l", x2 + gap, by], ["u", bx, y2 + gap], ["d", bx, y1 - h - gap]].find(([, x, y]) =>
      x >= 4 + over && x + w <= innerWidth - 4 - over && y >= 52 && y + h <= innerHeight - 4 &&
      (box.hidden || x + w < br.left || x > br.right || y + h < br.top || y > br.bottom));
    if (!free) { home(); return; }
    const [point, x, y] = free;
    const nx = Math.round(x - hx), ny = Math.round(y - hy);
    if (spot && Math.abs(nx - pos.x) < 10 && Math.abs(ny - pos.y) < 10 && spot === point) return;
    spot = point; delete fig.dataset.point;
    walkTo(nx, ny, () => { face(point === "l"); fig.dataset.point = point; if (EXTRA[cur()]) gest("point"); else hop(); });
  }
  // ab und zu von selbst etwas tun
  function idleAct() {
    clearTimeout(actTimer);
    actTimer = setTimeout(() => {
      idleAct();
      if (document.hidden || calm.matches || pref("lively") === "calm" || fig.hidden || !box.hidden || mode !== "idle" || pos.x || pos.y) return;
      hop();   // sie bleibt in ihrer Ecke und läuft nur in einer Führung los
    }, pref("lively") === "often" ? 3500 + Math.random() * 4000 : 7000 + Math.random() * 9000);
  }

  const isOpen = () => !box.hidden;
  function setOpen(on) {
    box.hidden = !on; fig.setAttribute("aria-expanded", on ? "true" : "false");
    hint.hidden = true;
    if (!on) { hush(); park(); if (reader) reader.stop(); }
    if (on) { home(); render(); if (EXTRA[cur()]) gest("wave"); else hop(); } else { stopRing(); if (view.v !== "pick") view = { v: "top" }; }
    placeBox();
  }
  // ---------- Selbst hingestellt ----------
  // st.at = Platz in Prozent des freien Raums (0/0 links oben, 100/100 rechts unten); ohne at steht sie in ihrer Ecke
  const where = () => {
    const a = st.at; if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return null;
    const w = fig.offsetWidth || 74, h = fig.offsetHeight || 110, H = innerHeight - (parseFloat(getComputedStyle(fig).getPropertyValue("--bot")) || 0);
    const part = (v, space) => Math.min(100, Math.max(0, v)) / 100 * Math.max(0, space);
    return { l: part(a.x, innerWidth - w), t: part(a.y, H - h), w, h, H };
  };
  const put = (el, o) => Object.assign(el.style, { left: "", right: "", top: "", bottom: "" }, o);
  const px = (n) => Math.round(n) + "px";
  function place() {
    const p = where();
    put(fig, p ? { left: px(p.l), top: px(p.t), right: "auto", bottom: "auto" } : {});
    put(muteFig, p ? { left: px(Math.min(Math.max(4, p.l + p.w - 28), innerWidth - 36)), top: px(p.t > 40 ? p.t - 34 : p.t + p.h + 2), right: "auto", bottom: "auto" } : {});
    placeBox(); placeHint();
  }
  // am PC geht das Fenster neben ihr auf; in einer Führung und am Handy bleibt es, wo es sonst ist
  function placeBox() {
    const p = view.v === "tour" || innerWidth <= 700 || box.hidden ? null : where();
    if (!p) {
      if (box.dataset.at) { delete box.dataset.at; put(box, { maxHeight: "" }); box.classList.remove("at-l", "at-r", "at-top"); }
      return;
    }
    box.dataset.at = 1;
    const bw = box.offsetWidth || 340, before = p.l - bw - 10, after = p.l + p.w + 10;
    const left = (p.l + p.w / 2 > innerWidth / 2 && before >= 8) || after + bw > innerWidth - 8;
    const low = p.t + p.h / 2 > p.H / 2, top = Math.max(56, p.t);
    box.classList.toggle("at-l", left); box.classList.toggle("at-r", !left); box.classList.toggle("at-top", !low);
    put(box, { left: px(Math.min(Math.max(8, left ? before : after), innerWidth - bw - 8)), right: "auto",
      top: low ? "auto" : px(top), bottom: low ? px(Math.max(8, innerHeight - p.t - p.h)) : "auto",
      maxHeight: px(Math.max(220, Math.min(520, low ? p.t + p.h - 56 : innerHeight - top - 12))) });
  }
  function placeHint() {
    const p = where(); if (!p) { put(hint, { maxWidth: "" }); return; }
    const left = p.l + p.w / 2 > innerWidth / 2, space = left ? p.l : innerWidth - p.l - p.w;
    put(hint, { left: left ? "auto" : px(p.l + p.w + 6), right: left ? px(innerWidth - p.l + 6) : "auto", top: "auto", bottom: px(innerHeight - p.t - p.h + 20), maxWidth: px(Math.min(260, Math.max(120, space - 16))) });
  }
  // Festhalten und verschieben, mit Maus oder Finger. Erst ab 6 Punkten Weg: darunter bleibt es ein Klick
  let grab = null, dragged = false;
  fig.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.button || (view.v === "tour" && !box.hidden)) return;
    const r = fig.getBoundingClientRect();
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top };
    try { fig.setPointerCapture(e.pointerId); } catch (err) {}
  });
  fig.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    if (!dragged) {
      if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 6) return;
      dragged = true; hint.hidden = true; fig.classList.add("drag");
      clearTimeout(walkTimer); spot = null; delete fig.dataset.point; pos = { x: 0, y: 0 };
      fig.style.transition = "none"; fig.style.transform = ""; face(false); play("idle");
    }
    const H = innerHeight - (parseFloat(getComputedStyle(fig).getPropertyValue("--bot")) || 0);
    const pct = (v, space) => Math.round(Math.min(1, Math.max(0, v / Math.max(1, space))) * 1000) / 10;
    st.at = { x: pct(e.clientX - grab.dx, innerWidth - fig.offsetWidth), y: pct(e.clientY - grab.dy, H - fig.offsetHeight) };
    place();
  });
  const drop = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    grab = null;
    if (dragged) { fig.classList.remove("drag"); save(); }
  };
  fig.addEventListener("pointerup", drop); fig.addEventListener("pointercancel", drop); fig.addEventListener("lostpointercapture", drop);
  fig.addEventListener("dragstart", (e) => e.preventDefault());   // sonst zieht die Maus nur eine Kopie des Bildes
  fig.addEventListener("contextmenu", (e) => { if (grab) e.preventDefault(); });

  // ---------- Chat-Antworten vorlesen (hub/tts/) und Stumm ----------
  let reader = null, readerWanted = false;
  function needReader() {
    if (readerWanted) return; readerWanted = true;
    const s = document.createElement("script"); s.src = "hub/tts/tts.js";
    s.onload = () => {
      reader = window.HFHRead({
        st, save, tx, t5, esc, btn, voice: () => pref("voice"), loud, rate,
        paint() { sound_(); if (isOpen() && view.v === "custom") repaint(); },
        talking(on) { if (on === talking) return; talking = on; if (EXTRA[cur()]) gest("talk"); else if (on) hop(); }
      });
      if (isOpen() && view.v === "custom") repaint();
    };
    s.onerror = () => { readerWanted = false; };
    document.head.appendChild(s);
  }
  let talking = false;
  // Wer gerade seinen Namen tippt, tippt danach an derselben Stelle weiter
  const repaint = () => {
    const b = box.querySelector(".body"), y = b ? b.scrollTop : 0, a = document.activeElement, at = a && box.contains(a) && a.classList.contains("name") ? [a.selectionStart, a.selectionEnd] : null;
    render(); box.querySelector(".body").scrollTop = y;
    const n = at && box.querySelector(".name"); if (n) { n.focus({ preventScroll: true }); n.setSelectionRange(...at); }
  };
  // Ein Knopf an der Figur und einer im Chat: ein Tipp stoppt sofort jeden Ton, die Wahl bleibt gespeichert
  const muteFig = make("button", "hlpmute"), muteChat = document.createElement("button");
  muteFig.type = muteChat.type = "button"; muteChat.className = "snd";
  function sound_() {
    const on = pref("voice") !== "off" || !!st.read, label = tx(UI[st.mute ? "unmute" : "mute"]), icon = st.mute ? "🔇" : "🔊";
    muteFig.hidden = !on || !!st.off; muteFig.textContent = icon; muteFig.title = label; muteFig.setAttribute("aria-label", label);
    const title = st.read ? label : tx(UI.readOn);
    muteChat.textContent = st.read ? icon : "🔈"; muteChat.title = title; muteChat.setAttribute("aria-label", title);
    place();
  }
  function mute() { st.mute = st.mute ? 0 : 1; save(); if (st.mute) { hush(); if (reader) reader.stop(); } sound_(); }
  muteFig.addEventListener("click", mute);
  muteChat.addEventListener("click", () => {
    if (st.read) return mute();
    const x = document.querySelector("#hfhchat.open .x"); if (x) x.click();   // Einschalten: unter ⚙️ Anpassen
    needReader(); view = { v: "custom" }; setOpen(true);
    const row = box.querySelector(".read"); if (row) row.scrollIntoView({ block: "nearest" });
  });
  if (st.read) needReader();

  function setOff(off) {
    st.off = off ? 1 : 0; save();
    if (off) setOpen(false);
    fig.hidden = !!off;
    play("idle"); sound_(); if (off && reader) reader.stop();
  }

  // Freies Fragen: das Eingabefeld und die Antworten von chat/chat.js stehen in der Sprechblase (dasselbe Element, umgehängt).
  // Über "Frag den Bot" in der Leiste geht weiter das eigene Fenster auf.
  const chat = document.getElementById("hfhchat");
  if (chat) {
    chat.querySelector("header").insertBefore(muteChat, chat.querySelector("header .clr"));
    chat.addEventListener("hfh:answer", (e) => { if (reader) reader.answer(e.detail); });
    // Abschicken und „Leeren“ sind Klicks: dabei darf der Ton freigeschaltet und der alte Satz beendet werden
    chat.querySelector("form").addEventListener("submit", () => { if (reader && st.read) { reader.stop(); reader.unlock(); } });
    chat.querySelector(".clr").addEventListener("click", () => { if (reader) reader.stop(); });
  }
  const talked = () => { if (chat && chat.querySelector(".msg.user")) return true; try { return JSON.parse(sessionStorage.getItem("hfhchat:log")).length > 0; } catch (e) { return false; } };
  function park() {
    if (!chat || !box.contains(chat)) return;
    chat.classList.remove("hlp-in"); document.body.appendChild(chat);
  }
  function seat() {
    const slot = box.querySelector(".ask"); if (!slot || !chat) return;
    chat.classList.add("hlp-in"); slot.appendChild(chat);
    chat.dispatchEvent(new Event("hfh:draw"));
  }
  const btn = (act, label, cls, extra) => `<button type="button" data-act="${act}"${extra || ""} class="${cls || ""}">${label}</button>`;
  function render() {
    park();
    let h = `<header><img alt="" src="${img(cur(), true)}" width="34" height="34"><b>${esc(myName())}</b>${btn("close", "✕", "x", ` aria-label="${esc(tx(UI.close))}" title="${esc(tx(UI.close))}"`)}</header><div class="body">`;
    let foot = btn("pickchar", esc(tx(UI.change)), "link") + btn("custom", "⚙️ " + esc(tx(UI.custom)), "link") + btn("off", esc(tx(UI.hide)), "link");
    if (view.v === "pick") {
      const person = (id) => btn("char", `<img alt="" src="${img(id, true)}" width="56" height="56" loading="lazy"><span>${esc(CHARS[id])}</span>${SKINS[id] ? `<em>+${skinsOf(id).length}</em>` : ""}`, id === base(cur()) ? "on" : "", ` data-id="${id}" title="${esc(FULL[id])}" data-q="${esc((FULL[id] + " " + SCHOOL[id]).toLowerCase())}" aria-pressed="${id === base(cur())}"`);
      const group = (title, ids, cls) => `<section${cls}><h4>${esc(title)}</h4><div class="chars">${ids.map(person).join("")}</div></section>`;
      const sections = () => group(tx(UI.girls), GIRLS, ' class="girls"')
        + SCHOOLS.map(([school, list]) => [school, list.split(",").map((e) => e.split(":")[0]).filter((id) => !GIRLS.includes(id))])
          .filter((s) => s[1].length).map(([school, ids]) => group(school, ids, "")).join("");
      // Outfits der gewählten Figur (SP-Karten), falls das Spiel welche hat
      const me = base(cur());
      const outfits = SKINS[me] ? `<div class="outfits"><h4>${esc(tx(UI.outfit))}: ${esc(CHARS[me])}</h4><div class="chars">${[{ id: me }, ...skinsOf(me)].map((s) => btn("skin",
        `<img alt="" src="${img(s.id, true)}" width="56" height="56" loading="lazy"><span>${esc(s.key ? OUTFIT[s.key] : tx(UI.normal))}</span>`, s.id === cur() ? "on" : "", ` data-id="${s.id}" aria-pressed="${s.id === cur()}"`)).join("")}</div></div>` : "";
      h += `<p>${esc(tx(UI.pick))}</p><input type="search" class="find" placeholder="${esc(tx(UI.search))}" aria-label="${esc(tx(UI.search))}" autocomplete="off">`
        + btn("bau", esc(tx(UI.bau)), "bau") + (mine() ? mine().pick() : "") + outfits + sections()
        + `<p class="none" hidden>${esc(tx(UI.none))}</p>`;
      foot = btn("top", "← " + esc(tx(UI.back)), "link");
    } else if (view.v === "custom") {
      h += `<label class="own"><span>${esc(tx(UI.name))}</span><input type="text" class="name" maxlength="20" autocomplete="off" placeholder="${esc(nameOf(cur()))}" value="${esc(st.name || "")}"></label>`
        + Object.keys(PREFS).map((k) => { const title = esc(tx(UI[k])); return `<div class="hlp-opt"><h4>${title}</h4><div class="hlp-seg" role="radiogroup" aria-label="${title}">${PREFS[k].map(([v, label]) =>
          btn("pref", esc(tx(UI[label])), "", ` role="radio" data-k="${k}" data-v="${v}" aria-checked="${pref(k) === v}"`)).join("")}</div></div>`; }).join("");
      h += Object.keys(SLIDERS).map((k) => { const title = esc(tx(UI[k])); return `<div class="hlp-opt"><h4>${title}</h4><div class="hlp-range"><input type="range" min="0" max="100" step="1" data-r="${k}" value="${level(k)}" aria-label="${title}"><input type="number" min="0" max="100" step="1" inputmode="numeric" data-r="${k}" value="${level(k)}" aria-label="${title} (0–100)"></div></div>`; }).join("");
      h += btn("test", esc(tx(UI.test)), "test", pref("voice") !== "off" ? "" : " hidden") + btn("bau", esc(tx(UI.bau)), "bau") + (reader ? reader.custom() : "") + (mine() ? mine().custom() : "");
      foot = btn("top", "← " + esc(tx(UI.back)), "link");
    } else if (view.v === "talk") {
      foot = btn("top", "← " + esc(tx(UI.back)), "link") + foot;
    } else if (view.v === "tour") {
      const steps = TOURS[view.id], s = steps[view.i], last = view.i === steps.length - 1;
      h += `<small>${esc(tx(UI.step))} ${view.i + 1} ${esc(tx(UI.of))} ${steps.length}</small><p>${esc(tx(s[2]))}</p><p class="lost" hidden></p>`;
      foot = btn("end", esc(tx(UI.end)), "link") + (view.i ? btn("prev", esc(tx(UI.back)), "sec") : "") + btn("next", esc(tx(last ? UI.done : UI.next)), "main");
    } else if (view.v === "sub") {
      h += `<p>${esc(say1("what"))}</p><div class="list">${TOPICS[view.i][1].map((q, j) => q[1].href
        ? `<a href="${q[1].href}">${esc(tx(q[0]))} →</a>` : btn("go", esc(tx(q[0])), "", ` data-id="${q[1]}"`)).join("")}</div>`;
      foot = btn("top", "← " + esc(tx(UI.back)), "link") + foot;
    } else {
      h += `<p>${esc(say1(view.v === "end" ? "end1" : "ask"))}</p><div class="list two">${TOPICS.map((q, i) => btn("sub", esc(tx(q[0])), "", ` data-i="${i}"`)).join("")}</div>`
        + (talked() ? `<div class="list">${btn("talk", esc(tx(UI.talked)), "chat")}</div>` : "");
    }
    // unter den Fragen und im Gespräch: selbst etwas fragen
    if (chat && (view.v === "top" || view.v === "end" || view.v === "talk")) h += `<div class="ask"></div><p class="ai">${esc(tx(UI.ai))}</p>`;
    box.innerHTML = h + `</div><footer>${foot}</footer>`;
    seat();
    box.classList.toggle("talk", view.v === "talk");
    box.lang = lang(); box.setAttribute("aria-label", myName());
    box.classList.toggle("tour", view.v === "tour");
    box.classList.toggle("pick", view.v === "pick");
    placeBox();
  }
  function paintFig() {
    const wait = waiting(), old = wait ? kept() : "";
    if (!wait) still.src = img(cur()); else if (old) still.src = old;
    fig.style.visibility = wait && !old ? "hidden" : "";
    remember();
    play("idle");
    fig.setAttribute("aria-label", tx(UI.open)); fig.title = tx(UI.open);
  }

  // ---------- Führung ----------
  let target = null, lostAt = 0, raf = 0, shownFor = null;
  const curStep = () => view.v === "tour" ? TOURS[view.id][view.i] : null;
  function frameFor(route) {
    const f = document.querySelector("main#main iframe.on");
    return f && f.id === "panel-" + route.split("/")[0] ? f : null;
  }
  function visible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function find(s) {
    const f = frameFor(s[0]);
    let d = null; try { d = f && f.contentDocument; } catch (e) {}
    if (!d) return null;
    // Unterseite muss offen sein, sonst träfe z. B. ".btn.small" noch die vorige Seite
    if (!location.hash.startsWith("#" + s[0]) && !(s[3] && location.hash.startsWith("#" + s[3]))) return null;
    for (const sel of s[1].split(",")) {
      for (const el of d.querySelectorAll(sel.trim())) if (visible(el)) return { el, frame: f };
    }
    return null;
  }
  function startStep() {
    const s = curStep(); if (!s) return;
    target = null; shownFor = s; lostAt = Date.now() + 9000; ring.hidden = true;
    if (location.hash !== "#" + s[0]) location.hash = s[0];
    cancelAnimationFrame(raf); raf = requestAnimationFrame(follow);
  }
  function note(k) {
    const l = box.querySelector(".lost"); if (!l || (l.dataset.k || "") === k) return;
    l.dataset.k = k; l.textContent = k ? tx(UI[k]) : ""; l.hidden = !k;
    if (k) gest("angry");
  }
  function stopRing() { cancelAnimationFrame(raf); raf = 0; target = null; shownFor = null; ring.hidden = true; box.classList.remove("up", "left"); if (view.v !== "tour" || box.hidden) home(); }
  let nextLook = 0, foundAt = 0, scrolled = false;
  function follow(now) {
    const s = curStep();
    if (!s || s !== shownFor || box.hidden) return;
    raf = requestAnimationFrame(follow);
    if (!target || !visible(target.el) || target.frame !== frameFor(s[0])) {
      ring.hidden = true;
      if (now < nextLook) return;
      nextLook = now + 200;
      target = find(s); foundAt = now; scrolled = false;
      if (!target && Date.now() > lostAt) { note("lost"); home(); }
      return;
    }
    // kurz warten, bis die Seite fertig gezeichnet ist, dann einmal in die Mitte holen
    if (!scrolled && now - foundAt > 350) { scrolled = true; try { target.el.scrollIntoView({ block: target.el.offsetHeight > target.frame.clientHeight * 0.6 ? "start" : "center", inline: "center" }); } catch (e) {} }
    const fr = target.frame.getBoundingClientRect(), r = target.el.getBoundingClientRect();
    const x1 = Math.max(fr.left + r.left - 5, fr.left + 2), y1 = Math.max(fr.top + r.top - 5, fr.top + 2);
    const x2 = Math.min(fr.left + r.right + 5, fr.right - 2), y2 = Math.min(fr.top + r.bottom + 5, fr.bottom - 2);
    if (!scrolled || x2 - x1 < 8 || y2 - y1 < 8) { ring.hidden = true; return; }
    // liegt ein Fenster der Seite darüber (z. B. Spielerauswahl), wird nichts umrandet
    const d = target.frame.contentDocument, cx = (x1 + x2) / 2 - fr.left, cy = (y1 + y2) / 2 - fr.top, top = d.elementFromPoint(cx, cy);
    if (top && !target.el.contains(top) && !top.contains(target.el)) {
      ring.hidden = true; note("covered"); home();
      box.classList.toggle("left", innerWidth > 700); box.classList.toggle("up", innerWidth <= 700);
      return;
    }
    note("");
    ring.hidden = false;
    Object.assign(ring.style, { left: x1 + "px", top: y1 + "px", width: (x2 - x1) + "px", height: (y2 - y1) + "px" });
    dodge(x1, y1, x2, y2);
    goTo(x1, y1, x2, y2);
  }
  // Fenster darf die umrandete Stelle nicht verdecken: am PC nach links, am Handy nach oben
  function dodge(x1, y1, x2, y2) {
    const phone = innerWidth <= 700;
    const w = box.offsetWidth, h = box.offsetHeight, cs = getComputedStyle(document.documentElement);
    const bot = (parseFloat(cs.getPropertyValue("--bot")) || 0) + 8;
    if (phone) {
      const low = y2 > innerHeight - bot - h - 6 && y1 < innerHeight - bot;
      const high = y1 < h + 70;
      box.classList.toggle("up", low && !high);
    } else {
      const near = onLeft() ? x1 < w + 110 : x2 > innerWidth - w - 24;
      box.classList.toggle("left", near && y2 > innerHeight - h - bot - 120);   // "left" = auf die andere Seite
    }
  }

  // ---------- Bedienung ----------
  // Tipp auf die Figur: ihre Sprechblase auf oder zu
  fig.addEventListener("click", (e) => { if (dragged && e.detail) { dragged = false; return; } setOpen(!isOpen()); if (isOpen()) speakView(); });
  // Nach dem Abschicken (chat.js ist zuerst dran) wird aus den Fragen das Gespräch
  if (chat) {
    chat.querySelector("form").addEventListener("submit", () => {
      if (!box.contains(chat) || view.v === "talk" || !talked()) return;
      view = { v: "talk" }; render(); chat.querySelector("textarea").focus({ preventScroll: true });
      const log = chat.querySelector(".log"); log.scrollTop = log.scrollHeight; gest("talk");
    });
    // „Leeren“ führt zu den Fragen zurück; „Frag den Bot“ in der Leiste holt sich sein Fenster zurück
    chat.querySelector(".clr").addEventListener("click", () => { if (box.contains(chat) && !talked()) { view = { v: "top" }; render(); } });
    document.querySelector(".chatbtn")?.addEventListener("click", () => { if (isOpen()) setOpen(false); });
  }
  // Handy-Tastatur: die Blase bleibt über ihr
  const vv = window.visualViewport;
  function lift() {
    const up = vv && innerWidth <= 700 && chat && box.contains(chat) && box.contains(document.activeElement) ? innerHeight - vv.height - vv.offsetTop : 0;
    box.style.bottom = up > 80 ? up + 6 + "px" : ""; box.style.maxHeight = up > 80 ? vv.height - 16 + "px" : "";
  }
  if (vv) { vv.addEventListener("resize", lift); box.addEventListener("focusin", lift); box.addEventListener("focusout", () => setTimeout(lift, 100)); }
  // Suche in der Auswahl: jedes Wort muss im Namen oder in der Schule vorkommen
  box.addEventListener("input", (e) => {
    if (e.target.classList.contains("name")) { st.name = e.target.value; save(); box.querySelector("header b").textContent = myName(); box.setAttribute("aria-label", myName()); return; }
    if (!e.target.classList.contains("find")) return;
    const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
    let any = false;
    for (const sec of box.querySelectorAll("section")) {
      let n = 0;
      for (const b of sec.querySelectorAll("[data-q]")) { const ok = words.every((w) => b.dataset.q.includes(w)); b.hidden = !ok; if (ok) n++; }
      sec.hidden = !n; any = any || !!n;
    }
    box.querySelector(".none").hidden = any;
  });
  // Regler und Zahl gehören zusammen. Beim Tippen wird mitgeschoben, beim Loslassen gespeichert, begrenzt und kurz vorgesprochen
  function slide(e, done) {
    const f = e.target, k = f.dataset && f.dataset.r; if (!k) return;
    const typed = f.value.trim() === "" ? NaN : Number(f.value);
    if (Number.isFinite(typed)) st[k] = Math.min(100, Math.max(0, Math.round(typed)));
    else if (!done) return;
    for (const x of box.querySelectorAll(`[data-r="${k}"]`)) if (x !== f || done) x.value = level(k);
    if (reader) reader.tune();
    if (done) { save(); speak(clip("hi")); }
  }
  box.addEventListener("input", (e) => slide(e, false));
  box.addEventListener("change", (e) => slide(e, true));

  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) { const a = e.target.closest("a[href]"); if (a) setOpen(false); return; }
    const act = b.dataset.act;
    if (act === "close") { view = { v: "top" }; setOpen(false); fig.focus(); return; }
    if (act === "off") { setOff(true); say(tx(UI.hidden), 6000); return; }
    if (act === "pref") {   // bleibt in der Ansicht, ohne neu zu zeichnen (Fokus bleibt)
      st[b.dataset.k] = b.dataset.v; if (b.dataset.k === "side") delete st.at; save();   // Seite wählen stellt sie wieder in die Ecke dress(); play("idle"); room(); idleAct(); chatter();
      b.parentNode.querySelectorAll("[data-v]").forEach((x) => x.setAttribute("aria-checked", x === b ? "true" : "false"));
      box.querySelector(".test").hidden = pref("voice") === "off"; sound_(); if (st.mute && b.dataset.k === "voice") mute();
      if (["voice", "talk"].includes(b.dataset.k)) speak(clip("hi"));
      return;
    }
    if (act === "test") { speak(clip("hi")); return; }
    if (act === "bau") { builder((bau) => { setOpen(false); bau.open({ name: st.name, done(look, name) { st.name = name; st.x = "bau"; save(); wear(look); } }); }); return; }
    if (act === "read") { reader.choose(b.dataset.do); sound_(); repaint(); return; }
    if (act === "custom") { view = { v: "custom" }; needReader(); }
    else if (act === "pickchar") view = { v: "pick" };
    else if (act === "char") { st.c = b.dataset.id; st.x = ""; save(); paintFig(); view = { v: SKINS[st.c] ? "pick" : "top" }; }   // mit Outfits: Auswahl bleibt offen
    else if (act === "skin") { st.c = b.dataset.id; st.x = ""; save(); paintFig(); view = { v: "top" }; }
    else if (act === "extra") { st.x = b.dataset.id; save(); paintFig(); view = { v: view.v }; }
    else if (act === "talk") view = { v: "talk" };
    else if (act === "sub") view = { v: "sub", i: +b.dataset.i };
    else if (act === "top" || act === "end") view = { v: "top" };
    else if (act === "go") view = { v: "tour", id: b.dataset.id, i: 0 };
    else if (act === "prev") view = { v: "tour", id: view.id, i: view.i - 1 };
    else if (act === "next") view = view.i + 1 < TOURS[view.id].length ? { v: "tour", id: view.id, i: view.i + 1 } : { v: "end" };
    stopRing(); render(); speakView();
    if (view.v === "end") gest("cheer");
    if (view.v === "tour") startStep();
    const f = box.querySelector("footer .main, .body button, .body a"); if (f) f.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen() && box.contains(document.activeElement)) { setOpen(false); fig.focus(); } });

  // Zeile unter ⚙️ Anpassen -> Aussehen (hub/shell.js zeichnet das Fenster bei jeder Änderung neu)
  const prefs = document.getElementById("prefs");
  function prefRow() {
    if (!prefs || prefs.querySelector(".hlp-row")) return;
    const after = prefs.querySelector(".pmenu") || prefs.querySelector(".prow"); if (!after) return;
    const row = document.createElement("div"); row.className = "prow hlp-row";
    row.innerHTML = `<span>${esc(tx(UI.row))}</span><div class="seg" role="radiogroup">${[0, 1].map((off) =>
      `<button type="button" role="radio" data-hlp="${off}" aria-checked="${!!st.off === !!off}">${esc(tx(off ? UI.off : UI.on))}</button>`).join("")}</div>`;
    after.after(row);
  }
  if (prefs) {
    prefRow();
    new MutationObserver(prefRow).observe(prefs, { childList: true, subtree: true });
    prefs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-hlp]"); if (!b) return;
      setOff(b.dataset.hlp === "1");
      b.parentNode.querySelectorAll("[data-hlp]").forEach((x) => x.setAttribute("aria-checked", x === b ? "true" : "false"));
    });
  }

  // Der „nach oben“-Knopf des Wikis und die Leiste unter „Meine Karten“ (#accBar) säßen sonst unter der Figur: sie machen rechts Platz
  function room() {
    const f = document.querySelector("main#main iframe.on");
    let d = null; try { d = f && f.contentDocument; } catch (e) {}
    if (!d || !d.head) return;
    let s = d.getElementById("hlp-room");
    if (!s) { s = d.createElement("style"); s.id = "hlp-room"; d.head.appendChild(s); }
    const css = st.off || onLeft() ? "" : ".totop{right:92px!important}#accBar{padding-right:88px!important}@media (max-width:700px){.totop{right:60px!important}#accBar{padding-right:58px!important}}";
    if (s.textContent !== css) s.textContent = css;
  }

  // Sprache und Abgleich vom Konto (anderes Gerät) mitbekommen
  let seenLang = lang();
  const sync = () => { private_(); dressUp(); room(); const l = lang(); if (l !== seenLang) { seenLang = l; paintFig(); if (isOpen()) render(); } };
  setInterval(sync, 1000);
  addEventListener("hashchange", () => setTimeout(room, 100));
  addEventListener("storage", (e) => { if (e.key === KEY) { Object.assign(st, load()); if (!known(st.c)) st.c = "hinata"; fig.hidden = !!st.off; dress(); paintFig(); chatter(); dressUp(); } });

  // Nur für das Konto des Inhabers (sagt der Server in /api/acct/me): sein Skript bringt die Extrafiguren mit. Die Sperre selbst sitzt im Server
  let own = null, owner = false;
  const mine = () => (owner && own) || null;
  function private_() {
    const a = window.HFHAccount, is = !!(a && a.user && a.user.owner);
    if (is === owner) return;
    owner = is;
    if (!is) forget();
    if (own) return void (is ? own.load() : own.clear());
    if (!is) return;
    const s = document.createElement("script"); s.src = "hub/helper-own.js";
    s.onload = () => { own = window.HFHOwn({
      st, save, btn, esc, cur: () => cur(), tx, t5,
      // looks = {id: {name, url(datei), anim, …}}: die Liste ersetzen und neu zeichnen
      set(looks) {
        for (const id in EXTRA) if (id !== "bau") { delete EXTRA[id]; delete ANIM[id]; }
        for (const id in looks) { EXTRA[id] = looks[id]; ANIM[id] = looks[id].anim; }
        for (const u in loaded) if (u.startsWith("/api/")) delete loaded[u];
        settled = true;
        paintFig(); if (isOpen()) render();
      }
    }); };
    document.head.appendChild(s);
  }
  // Eigene Figur aus Teilen (hub/helper-bau.js, gewählt mit st.x = "bau"): erst laden, wenn gebraucht
  let bau = null, bauJob = null, worn = "";
  function builder(then) {
    if (bau) return then(bau);
    if (!bauJob) bauJob = new Promise((ok, no) => {
      const s = document.createElement("script"); s.src = "hub/helper-bau.js";
      s.onload = () => ok(bau = window.HFHBau({ st, save, esc, tx, t5 }));
      s.onerror = () => { bauJob = null; s.remove(); no(); };
      document.head.appendChild(s);
    });
    bauJob.then(then, () => {});
  }
  function wear(look) {
    worn = JSON.stringify(st.bau || {});
    EXTRA.bau = { name: tx(UI.mine), url: look.url }; ANIM.bau = look.anim;
    paintFig(); if (isOpen()) render();
  }
  // beim Start und wenn das Konto eine andere Wahl bringt
  function dressUp() {
    if (st.x !== "bau" || JSON.stringify(st.bau || {}) === worn) return;
    worn = JSON.stringify(st.bau || {});
    builder((b) => b.build(st.bau).then(wear, () => { worn = ""; }));
  }
  // „Oft“: meldet sich auch zwischendurch mit seiner Frage
  let chatterTimer = 0;
  function chatter() {
    clearInterval(chatterTimer);
    if (pref("lively") === "often") chatterTimer = setInterval(() => { if (!document.hidden && !fig.hidden && !isOpen()) say(say1("hi"), 6000); }, 180000);
  }
  fig.hidden = !!st.off;
  dress();
  sound_();
  paintFig();
  chatter();
  room();
  idleAct();
  private_();
  // Konto bekannt: sofort nachsehen; ist es nicht der Inhaber, verschwindet das gemerkte Bild. Spätestens nach 8 s gilt die normale Figur
  const settle = () => { if (!settled) { settled = true; paintFig(); } };
  const acct = window.HFHAccount;
  if (acct && acct.ready) acct.ready.then(() => { private_(); if (!owner) { forget(); settle(); } });
  setTimeout(settle, 8000);
  dressUp();
  calm.addEventListener("change", () => { walkTo(0, 0); play("idle"); });
  addEventListener("resize", () => { spot = null; delete fig.dataset.point; walkTo(0, 0); place(); });
  const inFrame = (sel) => { try { return document.querySelector("main#main iframe.on").contentDocument.querySelector(sel); } catch (e) { return null; } };
  // „schon begrüßt“ gilt nur für dieses Gerät (hfh3in1: gleicht hub/account.js nicht ab), Figur und An/Aus gehen mit dem Konto
  const SEEN = "hfh3in1:helperSeen";
  let seen = true; try { seen = !!localStorage.getItem(SEEN); } catch (e) {}
  if (!st.off && !seen && pref("lively") !== "calm" && !inFrame("#accBar")) {
    try { localStorage.setItem(SEEN, "1"); } catch (e) {}
    setTimeout(() => { if (!isOpen() && !st.off) say(say1("hi"), 8000); }, 2500);
  }
  hint.addEventListener("click", () => { if (!st.off) { setOpen(true); speakView(); } });
  // Auch im großen Chatfenster führt ein Knopf zu den Führungen; er kommt von hier, damit die Startseite leicht bleibt
  const guides = document.createElement("button"), head = document.querySelector("#hfhchat header");
  if (head) {
    guides.type = "button"; guides.className = "guides";
    const label = () => { guides.textContent = tx(t5("💡 Zeig mir", "💡 Show me", "💡 Guíame", "💡 Montre-moi", "💡 Me mostre")); };
    label(); setInterval(label, 1000);
    head.insertBefore(guides, head.querySelector(".clr"));
    guides.addEventListener("click", () => { head.querySelector(".x").click(); setOpen(true); speakView(); });
  }
  if (window.hfhAuf) { window.hfhAuf = 0; setOpen(true); speakView(); }   // Tipp auf das Standbild
  window.HFHHelper = { open: () => { setOff(false); setOpen(true); }, setOff, chars: CHARS, anim: ANIM, tours: TOURS };
})();
