/* Diamanten- und Gacha-Rechner (#diamanten, #gacha) mit ihren Texten. Standen früher im HTML der Seite.
   Brauchen S, LOCALE aus wiki/index.html und lib/banner.js. Leser: tools/video/gen/*.cjs (preset, PULL_COST, MODELS). */
/* Sprachen für Diamanten- und Gacha-Rechner: Texte über _t(), Spielnamen über _n(), Datum/Zahlen je nach Sprache */
const HFH_TR = {"<span class=\"hint\">jeden Tag</span>":{"en":"<span class=\"hint\">every day</span>","es":"<span class=\"hint\">cada día</span>","fr":"<span class=\"hint\">chaque jour</span>","pt":"<span class=\"hint\">todo dia</span>"},"\" text-anchor=\"end\" style=\"fill:#b9a6ff\">Ziel ":{"en":"\" text-anchor=\"end\" style=\"fill:#b9a6ff\">Goal ","es":"\" text-anchor=\"end\" style=\"fill:#b9a6ff\">Meta ","fr":"\" text-anchor=\"end\" style=\"fill:#b9a6ff\">Objectif ","pt":"\" text-anchor=\"end\" style=\"fill:#b9a6ff\">Meta "}," Z\" fill=\"rgba(70,224,220,.12)\"/>":{"en":" Z\" fill=\"rgba(70,224,220,.12)\"/>","es":" Z\" fill=\"rgba(70,224,220,.12)\"/>","fr":" Z\" fill=\"rgba(70,224,220,.12)\"/>","pt":" Z\" fill=\"rgba(70,224,220,.12)\"/>"}," · reicht für <b>":{"en":" · enough for <b>","es":" · alcanza para <b>","fr":" · suffit pour <b>","pt":" · dá para <b>"},"</b> Züge":{"en":"</b> pulls","es":"</b> tiradas","fr":"</b> tirages","pt":"</b> giros"},"<div class=\"result bad\">Ziel nicht erreichbar</div><div class=\"hint\">Mit diesen Einnahmen kommst du in 10 Jahren nicht auf ":{"en":"<div class=\"result bad\">Goal not reachable</div><div class=\"hint\">With this income you won't reach ","es":"<div class=\"result bad\">Meta inalcanzable</div><div class=\"hint\">Con estos ingresos no llegarás en 10 años a ","fr":"<div class=\"result bad\">Objectif inatteignable</div><div class=\"hint\">Avec ces revenus, tu n'atteindras pas en 10 ans ","pt":"<div class=\"result bad\">Meta inalcançável</div><div class=\"hint\">Com essa renda você não chega em 10 anos a "}," Diamanten. Prüf, ob deine Einnahmen aktiv sind.</div>":{"en":" diamonds within 10 years. Check whether your income sources are active.</div>","es":" diamantes. Revisa si tus ingresos están activos.</div>","fr":" diamants. Vérifie que tes revenus sont actifs.</div>","pt":" diamantes. Confira se suas fontes de renda estão ativas.</div>"},"<div class=\"result\">Schon geschafft! 🎉</div><div class=\"hint\">Du hast ":{"en":"<div class=\"result\">Already done! 🎉</div><div class=\"hint\">You have ","es":"<div class=\"result\">¡Ya lo tienes! 🎉</div><div class=\"hint\">Tienes ","fr":"<div class=\"result\">Déjà atteint ! 🎉</div><div class=\"hint\">Tu as ","pt":"<div class=\"result\">Já conseguiu! 🎉</div><div class=\"hint\">Você tem "}," von ":{"en":" of ","es":" de ","fr":" sur ","pt":" de "}," Diamanten":{"en":" diamonds","es":" diamantes","fr":" diamants","pt":" diamantes"},"<div class=\"hint\">Du hast <b>":{"en":"<div class=\"hint\">You'll have <b>","es":"<div class=\"hint\">Tendrás <b>","fr":"<div class=\"hint\">Tu auras <b>","pt":"<div class=\"hint\">Você terá <b>"},"</b> <span class=\"gem\"></span>Diamanten am</div>":{"en":"</b> <span class=\"gem\"></span>diamonds on</div>","es":"</b> <span class=\"gem\"></span>diamantes el</div>","fr":"</b> <span class=\"gem\"></span>diamants le</div>","pt":"</b> <span class=\"gem\"></span>diamantes em</div>"},"in ":{"en":"in ","es":"en ","fr":"dans ","pt":"em "}," Tag":{"en":" day","es":" día","fr":" jour","pt":" dia"}," · dann genau ":{"en":" · then exactly ","es":" · entonces exactamente ","fr":" · soit exactement ","pt":" · então exatamente "},"Wann reicht es für wie viele Züge?":{"en":"When will I have enough for how many pulls?","es":"¿Cuándo me alcanza para cuántas tiradas?","fr":"Quand aurai-je assez pour combien de tirages ?","pt":"Quando vou ter o suficiente para quantos giros?"},"</b> Zug":{"en":"</b> pull","es":"</b> tirada","fr":"</b> tirage","pt":"</b> giro"},"<div class=\"result bad\">Datum liegt vor deinem Stand</div><div class=\"hint\">Wähl ein Datum ab dem ":{"en":"<div class=\"result bad\">Date is before your saved count</div><div class=\"hint\">Pick a date from ","es":"<div class=\"result bad\">La fecha es anterior a tu saldo</div><div class=\"hint\">Elige una fecha a partir del ","fr":"<div class=\"result bad\">La date est antérieure à ton solde</div><div class=\"hint\">Choisis une date à partir du ","pt":"<div class=\"result bad\">A data é anterior ao seu saldo</div><div class=\"hint\">Escolha uma data a partir de "},"<div class=\"hint\">Letzter Tag für <b>":{"en":"<div class=\"hint\">Last day for <b>","es":"<div class=\"hint\">Último día para <b>","fr":"<div class=\"hint\">Dernier jour pour <b>","pt":"<div class=\"hint\">Último dia para <b>"},"<div class=\"hint\">Am ":{"en":"<div class=\"hint\">On ","es":"<div class=\"hint\">El ","fr":"<div class=\"hint\">Le ","pt":"<div class=\"hint\">Em "}," hast du</div>":{"en":" you'll have</div>","es":" tendrás</div>","fr":" tu auras</div>","pt":" você terá</div>"},"<div class=\"hint\">das sind ":{"en":"<div class=\"hint\">that's ","es":"<div class=\"hint\">son ","fr":"<div class=\"hint\">soit ","pt":"<div class=\"hint\">são "}," gegenüber jetzt":{"en":" compared to now","es":" respecto a ahora","fr":" par rapport à maintenant","pt":" em relação a agora"},"<tr><td class=\"hint\">Weniger als eine Woche – siehe Ergebnis oben.</td></tr>":{"en":"<tr><td class=\"hint\">Less than a week – see result above.</td></tr>","es":"<tr><td class=\"hint\">Menos de una semana – mira el resultado arriba.</td></tr>","fr":"<tr><td class=\"hint\">Moins d'une semaine – vois le résultat ci-dessus.</td></tr>","pt":"<tr><td class=\"hint\">Menos de uma semana – veja o resultado acima.</td></tr>"},"&lt;":{"en":"&lt;","es":"&lt;","fr":"&lt;","pt":"&lt;"},"&gt;":{"en":"&gt;","es":"&gt;","fr":"&gt;","pt":"&gt;"},"Automatisch hochgerechnet: am ":{"en":"Automatically projected: on ","es":"Calculado automáticamente: el ","fr":"Estimé automatiquement : le ","pt":"Projetado automaticamente: em "}," hattest du ":{"en":" you had ","es":" tenías ","fr":" tu avais ","pt":" você tinha "}," Diamanten, mit deinen Einnahmen sind es heute ca. ":{"en":" diamonds; with your income that's about ","es":" diamantes; con tus ingresos hoy son unos ","fr":" diamants ; avec tes revenus, ça fait environ ","pt":" diamantes; com sua renda, hoje são cerca de "},". Wenn das nicht stimmt, trag deinen echten Stand ein.<button id=\"rollOk\" title=\"Hinweis ausblenden\">OK</button>":{"en":" today. If that's not right, enter your actual count.<button id=\"rollOk\" title=\"Hide hint\">OK</button>","es":". Si no es correcto, introduce tu saldo real.<button id=\"rollOk\" title=\"Ocultar aviso\">OK</button>","fr":" aujourd'hui. Si ce n'est pas juste, saisis ton vrai solde.<button id=\"rollOk\" title=\"Masquer l'info\">OK</button>","pt":". Se não estiver certo, informe seu saldo real.<button id=\"rollOk\" title=\"Ocultar aviso\">OK</button>"},"<span class=\"badge run\">läuft</span>":{"en":"<span class=\"badge run\">live</span>","es":"<span class=\"badge run\">activo</span>","fr":"<span class=\"badge run\">en cours</span>","pt":"<span class=\"badge run\">ativo</span>"},"<span class=\"badge next\">kommt</span>":{"en":"<span class=\"badge next\">upcoming</span>","es":"<span class=\"badge next\">próximo</span>","fr":"<span class=\"badge next\">à venir</span>","pt":"<span class=\"badge next\">em breve</span>"},"<span class=\"badge old\">vorbei</span>":{"en":"<span class=\"badge old\">over</span>","es":"<span class=\"badge old\">terminado</span>","fr":"<span class=\"badge old\">terminé</span>","pt":"<span class=\"badge old\">encerrado</span>"},"Spieldaten vom ":{"en":"Game data from ","es":"Datos del juego del ","fr":"Données du jeu du ","pt":"Dados do jogo de "}," · Banner bekannt bis ":{"en":" · banners known until ","es":" · banners conocidos hasta el ","fr":" · bannières connues jusqu'au ","pt":" · banners conhecidos até "},"<b>Für heute ist noch kein Banner bekannt.</b> Deine Spieldateien sind vom ":{"en":"<b>No banner known for today yet.</b> Your game files are from ","es":"<b>Aún no se conoce ningún banner para hoy.</b> Tus archivos del juego son del ","fr":"<b>Aucune bannière connue pour aujourd'hui.</b> Tes fichiers du jeu datent du ","pt":"<b>Ainda não há banner conhecido para hoje.</b> Seus arquivos do jogo são de "}," und reichen nur bis ":{"en":" and only go up to ","es":" y solo llegan hasta el ","fr":" et ne vont que jusqu'au ","pt":" e só vão até "},". Hol neue Dateien vom LDPlayer – beim nächsten wöchentlichen Update übernimmt die Seite die neuen Banner und Charaktere automatisch. Bis dahin siehst du unten die letzten bekannten Banner.":{"en":". Grab new files from LDPlayer – with the next weekly update the page picks up the new banners and characters automatically. Until then you'll see the last known banners below.","es":". Saca archivos nuevos de LDPlayer: con la próxima actualización semanal la página añade automáticamente los nuevos banners y personajes. Mientras tanto, abajo verás los últimos banners conocidos.","fr":". Récupère de nouveaux fichiers depuis LDPlayer – à la prochaine mise à jour hebdomadaire, la page reprend automatiquement les nouvelles bannières et les nouveaux personnages. D'ici là, tu vois ci-dessous les dernières bannières connues.","pt":". Pegue arquivos novos do LDPlayer – na próxima atualização semanal a página adiciona os novos banners e personagens automaticamente. Até lá, você vê abaixo os últimos banners conhecidos."},"\">Bis dahin sparen</button>":{"en":"\">Save until then</button>","es":"\">Ahorrar hasta entonces</button>","fr":"\">Économiser jusque-là</button>","pt":"\">Economizar até lá</button>"},"<span class=\"badge run\">läuft jetzt</span>":{"en":"<span class=\"badge run\">live now</span>","es":"<span class=\"badge run\">activo ahora</span>","fr":"<span class=\"badge run\">en cours</span>","pt":"<span class=\"badge run\">ativo agora</span>"},"<span class=\"hint\">noch nicht bekannt</span>":{"en":"<span class=\"hint\">not known yet</span>","es":"<span class=\"hint\">aún desconocido</span>","fr":"<span class=\"hint\">pas encore connu</span>","pt":"<span class=\"hint\">ainda não conhecido</span>"},"90 % sicher":{"en":"90% sure","es":"90 % seguro","fr":"90 % sûr","pt":"90 % garantido"},"Kommt bald (Datum aus Spieldateien)":{"en":"Coming soon (date from game files)","es":"Próximamente (fecha de los archivos del juego)","fr":"Bientôt (date issue des fichiers du jeu)","pt":"Em breve (data dos arquivos do jogo)"},"Kommt noch – Datum unbekannt":{"en":"Still coming – date unknown","es":"Aún por llegar – fecha desconocida","fr":"À venir – date inconnue","pt":"Ainda vai sair – data desconhecida"},"Schon erschienen (alt → neu)":{"en":"Already released (old → new)","es":"Ya publicados (antiguo → nuevo)","fr":"Déjà sortis (ancien → récent)","pt":"Já lançados (antigo → novo)"},"seit ":{"en":"since ","es":"desde el ","fr":"depuis le ","pt":"desde "}," steckt schon in den Spieldateien, hat aber <b>noch kein Banner</b>. Das Datum wird bekannt, sobald es in neuen Spieldateien auftaucht.</p>":{"en":" is already in the game files but has <b>no banner yet</b>. The date will be known as soon as it shows up in new game files.</p>","es":" ya está en los archivos del juego, pero <b>aún no tiene banner</b>. La fecha se sabrá en cuanto aparezca en archivos del juego nuevos.</p>","fr":" est déjà dans les fichiers du jeu, mais n'a <b>pas encore de bannière</b>. La date sera connue dès qu'elle apparaîtra dans de nouveaux fichiers du jeu.</p>","pt":" já está nos arquivos do jogo, mas <b>ainda não tem banner</b>. A data será conhecida assim que aparecer em novos arquivos do jogo.</p>"}," kommt am <b>":{"en":" is coming on <b>","es":" llega el <b>","fr":" arrive le <b>","pt":" chega em <b>"}," ist seit ":{"en":" has been out since ","es":" está disponible desde el ","fr":" est disponible depuis le ","pt":" está disponível desde "}," erschienen.":{"en":".","es":".","fr":".","pt":"."}," Gerade ist kein weiteres Banner (Rerun) bekannt.":{"en":" No further banner (rerun) is known right now.","es":" Ahora mismo no se conoce otro banner (Rerun).","fr":" Aucune autre bannière (Rerun) n'est connue pour l'instant.","pt":" No momento não há outro banner (Rerun) conhecido."},"<div class=\"tablewrap\"><table class=\"bp\"><thead><tr><th>Banner</th><th>Zeitraum</th><th>Status</th></tr></thead><tbody>":{"en":"<div class=\"tablewrap\"><table class=\"bp\"><thead><tr><th>Banner</th><th>Period</th><th>Status</th></tr></thead><tbody>","es":"<div class=\"tablewrap\"><table class=\"bp\"><thead><tr><th>Banner</th><th>Periodo</th><th>Estado</th></tr></thead><tbody>","fr":"<div class=\"tablewrap\"><table class=\"bp\"><thead><tr><th>Bannière</th><th>Période</th><th>Statut</th></tr></thead><tbody>","pt":"<div class=\"tablewrap\"><table class=\"bp\"><thead><tr><th>Banner</th><th>Período</th><th>Status</th></tr></thead><tbody>"},"<b>schon jetzt</b>":{"en":"<b>right now</b>","es":"<b>ya ahora</b>","fr":"<b>dès maintenant</b>","pt":"<b>já agora</b>"},"ab <b>":{"en":"from <b>","es":"a partir del <b>","fr":"à partir du <b>","pt":"a partir de <b>"},"<div class=\"hint\">Du brauchst (":{"en":"<div class=\"hint\">You need (","es":"<div class=\"hint\">Necesitas (","fr":"<div class=\"hint\">Il te faut (","pt":"<div class=\"hint\">Você precisa de ("},"<div class=\"hint\">Das Datum liegt vor deinem Stand.</div>":{"en":"<div class=\"hint\">The date is before your saved count.</div>","es":"<div class=\"hint\">La fecha es anterior a tu saldo.</div>","fr":"<div class=\"hint\">La date est antérieure à ton solde.</div>","pt":"<div class=\"hint\">A data é anterior ao seu saldo.</div>"},"<div class=\"hint\" style=\"margin-top:6px\">Am ":{"en":"<div class=\"hint\" style=\"margin-top:6px\">On ","es":"<div class=\"hint\" style=\"margin-top:6px\">El ","fr":"<div class=\"hint\" style=\"margin-top:6px\">Le ","pt":"<div class=\"hint\" style=\"margin-top:6px\">Em "}," (letzter Tag von „":{"en":" (last day of „","es":" (último día de „","fr":" (dernier jour de „","pt":" (último dia de „"}," hast du <b>":{"en":" you'll have <b>","es":" tendrás <b>","fr":" tu auras <b>","pt":" você terá <b>"},"✓ Reicht – ":{"en":"✓ Enough – ","es":"✓ Alcanza – ","fr":"✓ Ça suffit – ","pt":"✓ Dá – "}," übrig":{"en":" left","es":" de sobra","fr":" en trop","pt":" de sobra"},"✗ Es fehlen ":{"en":"✗ Short by ","es":"✗ Faltan ","fr":"✗ Il manque ","pt":"✗ Faltam "},"<div class=\"hint\" style=\"margin-top:6px\">Kein Datum bekannt – trag bei „Bis wann“ ein, bis wann du sparen willst.</div>":{"en":"<div class=\"hint\" style=\"margin-top:6px\">No date known – enter under „Until when“ how long you want to save.</div>","es":"<div class=\"hint\" style=\"margin-top:6px\">Fecha desconocida – indica en „Hasta cuándo“ hasta cuándo quieres ahorrar.</div>","fr":"<div class=\"hint\" style=\"margin-top:6px\">Date inconnue – indique dans „Jusqu'à quand“ jusqu'à quand tu veux économiser.</div>","pt":"<div class=\"hint\" style=\"margin-top:6px\">Data desconhecida – informe em „Até quando“ até quando você quer economizar.</div>"},"<div class=\"hint\">Genug Diamanten hast du ":{"en":"<div class=\"hint\">You'll have enough diamonds ","es":"<div class=\"hint\">Tendrás suficientes diamantes ","fr":"<div class=\"hint\">Tu auras assez de diamants ","pt":"<div class=\"hint\">Você terá diamantes suficientes "}," – noch nicht global":{"en":" – not global yet","es":" – aún no global","fr":" – pas encore en global","pt":" – ainda não global"}," – kommt ":{"en":" – coming ","es":" – llega ","fr":" – arrive le ","pt":" – chega em "},"SP-Auswahl (Rerun)":{"en":"SP Select (Rerun)","es":"Selección SP (Rerun)","fr":"Sélection SP (Rerun)","pt":"Seleção SP (Rerun)"},"<b style=\"color:var(--warn)\">Noch nicht auf dem globalen Server.</b> Die Karte steckt in den Spieldateien, hat aber noch kein Datum. Der Rechner nimmt die gleichen Regeln an wie bei den anderen ":{"en":"<b style=\"color:var(--warn)\">Not on the global server yet.</b> The card is in the game files but has no date yet. The calculator assumes the same rules as for other ","es":"<b style=\"color:var(--warn)\">Aún no está en el servidor global.</b> La carta está en los archivos del juego, pero aún no tiene fecha. La calculadora usa las mismas reglas que para las demás cartas ","fr":"<b style=\"color:var(--warn)\">Pas encore sur le serveur global.</b> La carte est dans les fichiers du jeu, mais n'a pas encore de date. Le calculateur applique les mêmes règles que pour les autres cartes ","pt":"<b style=\"color:var(--warn)\">Ainda não está no servidor global.</b> A carta está nos arquivos do jogo, mas ainda não tem data. A calculadora usa as mesmas regras das outras cartas "},"-Karten.":{"en":" cards.","es":".","fr":".","pt":"."},"Global erhältlich <b>seit Spielstart</b>.":{"en":"Available globally <b>since launch</b>.","es":"Disponible en global <b>desde el lanzamiento</b>.","fr":"Disponible en global <b>depuis la sortie du jeu</b>.","pt":"Disponível no global <b>desde o lançamento</b>."},"Kommt global am <b>":{"en":"Coming to global on <b>","es":"Llega a global el <b>","fr":"Arrive en global le <b>","pt":"Chega ao global em <b>"},"Global erhältlich seit <b>":{"en":"Available globally since <b>","es":"Disponible en global desde el <b>","fr":"Disponible en global depuis le <b>","pt":"Disponível no global desde <b>"},"<b style=\"color:var(--good)\">läuft gerade</b>":{"en":"<b style=\"color:var(--good)\">live now</b>","es":"<b style=\"color:var(--good)\">activo ahora</b>","fr":"<b style=\"color:var(--good)\">en cours</b>","pt":"<b style=\"color:var(--good)\">ativo agora</b>"},"<b style=\"color:var(--accent)\">kommt</b>":{"en":"<b style=\"color:var(--accent)\">upcoming</b>","es":"<b style=\"color:var(--accent)\">próximo</b>","fr":"<b style=\"color:var(--accent)\">à venir</b>","pt":"<b style=\"color:var(--accent)\">em breve</b>"},"<span class=\"hint\">vorbei</span>":{"en":"<span class=\"hint\">over</span>","es":"<span class=\"hint\">terminado</span>","fr":"<span class=\"hint\">terminé</span>","pt":"<span class=\"hint\">encerrado</span>"},"<p class=\"hint\">Gezogen wird im <b>SSR-Wunsch-Banner</b> (Standard-Tickets): Du setzt die Karte als Wunsch, jedes SSR ist zu 50 % deine Wunschkarte.</p>":{"en":"<p class=\"hint\">You pull in the <b>SSR Wish Banner</b> (standard tickets): set the card as your wish, and every SSR has a 50% chance to be your wish card.</p>","es":"<p class=\"hint\">Se tira en el <b>banner de deseo SSR</b> (tickets estándar): eliges la carta como deseo y cada SSR tiene un 50 % de ser tu carta deseada.</p>","fr":"<p class=\"hint\">On tire dans la <b>bannière Souhait SSR</b> (tickets standard) : tu choisis la carte comme souhait, et chaque SSR a 50 % de chances d'être ta carte souhaitée.</p>","pt":"<p class=\"hint\">Os giros são no <b>banner de desejo SSR</b> (tickets padrão): você define a carta como desejo, e cada SSR tem 50 % de chance de ser a sua carta desejada.</p>"},"<p class=\"hint\">Gerade kein Banner mit dieser Karte. Reruns kamen bisher etwa 3–5 Monate nach dem ersten Banner – das Datum steht aber nicht in den Dateien.</p>":{"en":"<p class=\"hint\">No banner with this card right now. So far, reruns came about 3–5 months after the first banner – but the date isn't in the files.</p>","es":"<p class=\"hint\">Ahora mismo no hay ningún banner con esta carta. Hasta ahora, los reruns llegaron unos 3–5 meses después del primer banner, pero la fecha no está en los archivos.</p>","fr":"<p class=\"hint\">Aucune bannière avec cette carte pour l'instant. Jusqu'ici, les reruns sont arrivés environ 3 à 5 mois après la première bannière – mais la date n'est pas dans les fichiers.</p>","pt":"<p class=\"hint\">No momento não há banner com esta carta. Até agora, os reruns vieram cerca de 3–5 meses após o primeiro banner – mas a data não está nos arquivos.</p>"},"<div class=\"tablewrap\"><table><thead><tr><th>Banner (global)</th><th>Art</th><th></th></tr></thead><tbody>":{"en":"<div class=\"tablewrap\"><table><thead><tr><th>Banner (global)</th><th>Type</th><th></th></tr></thead><tbody>","es":"<div class=\"tablewrap\"><table><thead><tr><th>Banner (global)</th><th>Tipo</th><th></th></tr></thead><tbody>","fr":"<div class=\"tablewrap\"><table><thead><tr><th>Bannière (global)</th><th>Type</th><th></th></tr></thead><tbody>","pt":"<div class=\"tablewrap\"><table><thead><tr><th>Banner (global)</th><th>Tipo</th><th></th></tr></thead><tbody>"},"\" stroke=\"#34343f\"/><text x=\"":{"en":"\" stroke=\"#34343f\"/><text x=\"","es":"\" stroke=\"#34343f\"/><text x=\"","fr":"\" stroke=\"#34343f\"/><text x=\"","pt":"\" stroke=\"#34343f\"/><text x=\""},"\" text-anchor=\"middle\">ausgegebene Diamanten</text>":{"en":"\" text-anchor=\"middle\">diamonds spent</text>","es":"\" text-anchor=\"middle\">diamantes gastados</text>","fr":"\" text-anchor=\"middle\">diamants dépensés</text>","pt":"\" text-anchor=\"middle\">diamantes gastos</text>"},"\" fill=\"rgba(106,61,240,.14)\"/><text x=\"":{"en":"\" fill=\"rgba(106,61,240,.14)\"/><text x=\"","es":"\" fill=\"rgba(106,61,240,.14)\"/><text x=\"","fr":"\" fill=\"rgba(106,61,240,.14)\"/><text x=\"","pt":"\" fill=\"rgba(106,61,240,.14)\"/><text x=\""},"\" style=\"fill:#b9a6ff\">mit Tickets/Diamanten, die du schon hast</text>":{"en":"\" style=\"fill:#b9a6ff\">with tickets/diamonds you already have</text>","es":"\" style=\"fill:#b9a6ff\">con tickets/diamantes que ya tienes</text>","fr":"\" style=\"fill:#b9a6ff\">avec les tickets/diamants que tu as déjà</text>","pt":"\" style=\"fill:#b9a6ff\">com tickets/diamantes que você já tem</text>"}," Z\" fill=\"rgba(70,224,220,.10)\"/><path d=\"":{"en":" Z\" fill=\"rgba(70,224,220,.10)\"/><path d=\"","es":" Z\" fill=\"rgba(70,224,220,.10)\"/><path d=\"","fr":" Z\" fill=\"rgba(70,224,220,.10)\"/><path d=\"","pt":" Z\" fill=\"rgba(70,224,220,.10)\"/><path d=\""}," Kopien)":{"en":" copies)","es":" copias)","fr":" copies)","pt":" cópias)"},"<div class=\"hint\">Im Schnitt brauchst du für ":{"en":"<div class=\"hint\">On average you need for ","es":"<div class=\"hint\">De media necesitas para ","fr":"<div class=\"hint\">En moyenne, il te faut pour ","pt":"<div class=\"hint\">Em média, você precisa para "}," Züge":{"en":" pulls","es":" tiradas","fr":" tirages","pt":" giros"}," · davon ":{"en":" · of which ","es":" · de ellas ","fr":" · dont ","pt":" · sendo "}," mit Tickets":{"en":" with tickets","es":" con tickets","fr":" avec des tickets","pt":" com tickets"}," · 1 Zug = ":{"en":" · 1 pull = ","es":" · 1 tirada = ","fr":" · 1 tirage = ","pt":" · 1 giro = "}," Diamanten</div>":{"en":" diamonds</div>","es":" diamantes</div>","fr":" diamants</div>","pt":" diamantes</div>"},"Glück (50 %)":{"en":"Lucky (50%)","es":"Con suerte (50 %)","fr":"Chanceux (50 %)","pt":"Com sorte (50 %)"},"Pech (90 %)":{"en":"Unlucky (90%)","es":"Sin suerte (90 %)","fr":"Malchanceux (90 %)","pt":"Com azar (90 %)"},"mit ":{"en":"with ","es":"con ","fr":"avec ","pt":"com "}," Dia. + ":{"en":" dia. + ","es":" diam. + ","fr":" diam. + ","pt":" diam. + "}," Tickets":{"en":" tickets","es":" tickets","fr":" tickets","pt":" tickets"},"für 90 % Sicherheit":{"en":"for 90% certainty","es":"para un 90 % de seguridad","fr":"pour 90 % de certitude","pt":"para 90 % de certeza"},"</b>: hast du schon":{"en":"</b>: you already have it","es":"</b>: ya la tienes","fr":"</b>: tu l'as déjà","pt":"</b>: você já tem"},"Mit deinen Einnahmen aus dem <a href=\"#diamanten\" style=\"color:var(--accent)\">Diamanten-Rechner</a> hast du genug ":{"en":"With your income from the <a href=\"#diamanten\" style=\"color:var(--accent)\">Diamond Calculator</a> you'll have enough ","es":"Con tus ingresos de la <a href=\"#diamanten\" style=\"color:var(--accent)\">Calculadora de Diamantes</a> tendrás suficiente ","fr":"Avec tes revenus du <a href=\"#diamanten\" style=\"color:var(--accent)\">Calculateur de Diamants</a>, tu auras assez ","pt":"Com sua renda da <a href=\"#diamanten\" style=\"color:var(--accent)\">Calculadora de Diamantes</a>, você terá o suficiente "}," ist eine <b>":{"en":" is a <b>","es":" es una <b>carta ","fr":" est une <b>carte ","pt":" é uma <b>carta "},"-Karte</b> und kommt über ein eigenes ":{"en":" card</b> and comes through its own ","es":"</b> y sale en su propio banner ","fr":"</b> et arrive via sa propre bannière ","pt":"</b> e vem por um banner próprio "},"-Banner (1 Zug = 1 Ticket = ":{"en":" banner (1 pull = 1 ticket = ","es":" (1 tirada = 1 ticket = ","fr":" (1 tirage = 1 ticket = ","pt":" (1 giro = 1 ticket = "}," Diamanten, 10er-Zug = ":{"en":" diamonds, 10-pull = ","es":" diamantes, tirada x10 = ","fr":" diamants, tirage x10 = ","pt":" diamantes, giro x10 = "},"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance pro Zug: <b>0,1 %</b></li><li>Ab Zug 91 steigt die Chance mit jedem Zug um <b>0,32 %</b></li><li>Spätestens bei Zug <b>140</b> ist die Karte sicher</li><li>Nach einem Treffer beginnt die Zählung neu. Das Spiel selbst nennt eine Gesamtchance von 0,992 % (≈ 101 Züge im Schnitt).</li></ul>":{"en":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance per pull: <b>0.1%</b></li><li>From pull 91 on, the chance rises by <b>0.32%</b> with each pull</li><li>By pull <b>140</b> at the latest, the card is guaranteed</li><li>After a hit, the count starts over. The game itself states an overall chance of 0.992% (≈ 101 pulls on average).</li></ul>","es":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Probabilidad por tirada: <b>0,1 %</b></li><li>A partir de la tirada 91, la probabilidad sube <b>0,32 %</b> con cada tirada</li><li>Como muy tarde en la tirada <b>140</b>, la carta está garantizada</li><li>Tras conseguirla, el conteo vuelve a empezar. El propio juego indica una probabilidad total de 0,992 % (≈ 101 tiradas de media).</li></ul>","fr":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance par tirage : <b>0,1 %</b></li><li>À partir du tirage 91, la chance augmente de <b>0,32 %</b> à chaque tirage</li><li>Au plus tard au tirage <b>140</b>, la carte est garantie</li><li>Après une réussite, le compteur repart à zéro. Le jeu lui-même indique une chance globale de 0,992 % (≈ 101 tirages en moyenne).</li></ul>","pt":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance por giro: <b>0,1 %</b></li><li>A partir do giro 91, a chance aumenta <b>0,32 %</b> a cada giro</li><li>No máximo no giro <b>140</b> a carta é garantida</li><li>Depois de conseguir, a contagem recomeça. O próprio jogo informa uma chance total de 0,992 % (≈ 101 giros em média).</li></ul>"}," ist eine <b>SSR-Karte</b>. Am günstigsten ziehst du sie im <b>SSR-Wunsch-Banner</b> mit Standard-Tickets (":{"en":" is an <b>SSR card</b>. The cheapest way to get it is the <b>SSR Wish Banner</b> with standard tickets (","es":" es una <b>carta SSR</b>. Lo más barato es tirarla en el <b>banner de deseo SSR</b> con tickets estándar (","fr":" est une <b>carte SSR</b>. Le moins cher est de la tirer dans la <b>bannière Souhait SSR</b> avec des tickets standard (","pt":" é uma <b>carta SSR</b>. O jeito mais barato de tirá-la é no <b>banner de desejo SSR</b> com tickets padrão ("}," Diamanten pro Zug).</p>":{"en":" diamonds per pull).</p>","es":" diamantes por tirada).</p>","fr":" diamants par tirage).</p>","pt":" diamantes por giro).</p>"},"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>SSR-Chance pro Zug: <b>1 %</b>, ab Zug 61 je Zug <b>+0,5 %</b>, spätestens bei Zug <b>80</b> ein SSR</li><li>Jedes SSR ist zu <b>50 %</b> deine Wunschkarte</li><li>Nach 2 verlorenen 50/50 ist das nächste SSR sicher deine Wunschkarte</li><li>Das Spiel nennt eine SSR-Gesamtchance von 1,895 %.</li></ul>":{"en":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>SSR chance per pull: <b>1%</b>, from pull 61 <b>+0.5%</b> per pull, an SSR by pull <b>80</b> at the latest</li><li>Every SSR has a <b>50%</b> chance to be your wish card</li><li>After losing 2 50/50s, the next SSR is guaranteed to be your wish card</li><li>The game states an overall SSR chance of 1.895%.</li></ul>","es":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Probabilidad SSR por tirada: <b>1 %</b>, desde la tirada 61 <b>+0,5 %</b> por tirada, un SSR como muy tarde en la tirada <b>80</b></li><li>Cada SSR tiene un <b>50 %</b> de ser tu carta deseada</li><li>Tras perder 2 veces el 50/50, el siguiente SSR es seguro tu carta deseada</li><li>El juego indica una probabilidad total de SSR de 1,895 %.</li></ul>","fr":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance SSR par tirage : <b>1 %</b>, à partir du tirage 61 <b>+0,5 %</b> par tirage, un SSR au plus tard au tirage <b>80</b></li><li>Chaque SSR a <b>50 %</b> de chances d'être ta carte souhaitée</li><li>Après 2 50/50 perdus, le SSR suivant est forcément ta carte souhaitée</li><li>Le jeu indique une chance SSR globale de 1,895 %.</li></ul>","pt":"<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance de SSR por giro: <b>1 %</b>, a partir do giro 61 <b>+0,5 %</b> por giro, um SSR no máximo no giro <b>80</b></li><li>Cada SSR tem <b>50 %</b> de chance de ser a sua carta desejada</li><li>Depois de perder 2 50/50, o próximo SSR é com certeza a sua carta desejada</li><li>O jogo informa uma chance total de SSR de 1,895 %.</li></ul>"},"<p class=\"note\">Werte aus den Spieldateien (cardlotteryconfig, cumulativeruleconfig, currencyexchange), globaler Client, Stand 12.11.2026. Ob die Pity in das nächste Banner mitgenommen wird, steht nicht in den Dateien – trag sie bei Bedarf selbst ein.</p>":{"en":"<p class=\"note\">Values from the game files (cardlotteryconfig, cumulativeruleconfig, currencyexchange), global client, as of Nov 12, 2026. Whether pity carries over to the next banner isn't in the files – enter it yourself if needed.</p>","es":"<p class=\"note\">Valores de los archivos del juego (cardlotteryconfig, cumulativeruleconfig, currencyexchange), cliente global, a fecha de 12/11/2026. Si el pity se mantiene en el siguiente banner no aparece en los archivos: introdúcelo tú si hace falta.</p>","fr":"<p class=\"note\">Valeurs issues des fichiers du jeu (cardlotteryconfig, cumulativeruleconfig, currencyexchange), client global, au 12/11/2026. Les fichiers ne disent pas si le pity est conservé pour la bannière suivante – saisis-le toi-même si besoin.</p>","pt":"<p class=\"note\">Valores dos arquivos do jogo (cardlotteryconfig, cumulativeruleconfig, currencyexchange), cliente global, em 12/11/2026. Se o pity é levado para o próximo banner não consta nos arquivos – informe você mesmo se necessário.</p>"}," Beim letzten SSR die 50/50 verloren":{"en":" Lost the 50/50 on the last SSR","es":" Perdiste el 50/50 en el último SSR","fr":" 50/50 perdu au dernier SSR","pt":" Perdeu o 50/50 no último SSR"},"Durchschnitt":{"en":"Average","es":"Promedio","fr":"Moyenne","pt":"Média"},"Garantie":{"en":"Guarantee","es":"Garantía","fr":"Garantie","pt":"Garantia"},"Meilensteine":{"en":"Milestones","es":"Hitos","fr":"Paliers","pt":"Marcos"},"täglich":{"en":"daily","es":"diario","fr":"quotidien","pt":"diário"},"wöchentlich":{"en":"weekly","es":"semanal","fr":"hebdomadaire","pt":"semanal"},"monatlich":{"en":"monthly","es":"mensual","fr":"mensuel","pt":"mensal"},"einmalig":{"en":"once","es":"una vez","fr":"unique","pt":"única vez"},"heute":{"en":"today","es":"hoy","fr":"aujourd'hui","pt":"hoje"},"UR-Banner":{"en":"UR Banner","es":"Banner UR","fr":"Bannière UR","pt":"Banner UR"},"SSR-Pickup":{"en":"SSR Pickup","es":"Pickup SSR","fr":"Pickup SSR","pt":"Pickup SSR"},"SP-Banner":{"en":"SP Banner","es":"Banner SP","fr":"Bannière SP","pt":"Banner SP"},"UR-Auswahl":{"en":"UR Select","es":"Selección UR","fr":"Sélection UR","pt":"Seleção UR"},"SP-Auswahl":{"en":"SP Select","es":"Selección SP","fr":"Sélection SP","pt":"Seleção SP"},"Banner":{"en":"Banner","es":"Banner","fr":"Bannière","pt":"Banner"},"Entfernen":{"en":"Remove","es":"Eliminar","fr":"Supprimer","pt":"Remover"},"Schließen":{"en":"Close","es":"Cerrar","fr":"Fermer","pt":"Fechar"},"Hinweis ausblenden":{"en":"Hide hint","es":"Ocultar aviso","fr":"Masquer l'info","pt":"Ocultar aviso"},"Trag ein, wie viele Diamanten du hast und was du regelmäßig bekommst. Der Rechner zeigt dir, wann du dein Ziel erreichst – oder wie viele Diamanten du an einem bestimmten Tag hast.":{"en":"Enter how many diamonds you have and what you get regularly. The calculator shows when you'll reach your goal – or how many diamonds you'll have on a specific day.","es":"Introduce cuántos diamantes tienes y lo que recibes regularmente. La calculadora te muestra cuándo alcanzarás tu meta, o cuántos diamantes tendrás en un día concreto.","fr":"Indique combien de diamants tu as et ce que tu reçois régulièrement. Le calculateur te montre quand tu atteindras ton objectif – ou combien de diamants tu auras à une date précise.","pt":"Informe quantos diamantes você tem e o que recebe regularmente. A calculadora mostra quando você vai atingir sua meta – ou quantos diamantes terá em um dia específico."},"Dein Stand":{"en":"Your count","es":"Tu saldo","fr":"Ton solde","pt":"Seu saldo"},"Diamanten jetzt":{"en":"Diamonds now","es":"Diamantes ahora","fr":"Diamants actuels","pt":"Diamantes agora"},"Stand vom":{"en":"Count as of","es":"Saldo a fecha de","fr":"Solde au","pt":"Saldo em"},"Heutige Belohnungen schon abgeholt":{"en":"Today's rewards already claimed","es":"Recompensas de hoy ya recogidas","fr":"Récompenses du jour déjà récupérées","pt":"Recompensas de hoje já coletadas"},"Wann habe ich X?":{"en":"When will I have X?","es":"¿Cuándo tendré X?","fr":"Quand aurai-je X ?","pt":"Quando vou ter X?"},"Wie viele am Tag X?":{"en":"How many on day X?","es":"¿Cuántos el día X?","fr":"Combien le jour X ?","pt":"Quantos no dia X?"},"Ziel (Diamanten)":{"en":"Goal (diamonds)","es":"Meta (diamantes)","fr":"Objectif (diamants)","pt":"Meta (diamantes)"},"Kosten pro Zug (optional)":{"en":"Cost per pull (optional)","es":"Coste por tirada (opcional)","fr":"Coût par tirage (facultatif)","pt":"Custo por giro (opcional)"},"Datum":{"en":"Date","es":"Fecha","fr":"Date","pt":"Data"},"Wähl den Charakter, den du willst. Der Rechner zeigt dir, wie viele Züge und Diamanten du im Schnitt, mit Pech und im schlimmsten Fall brauchst – und wann du das mit deinen Einnahmen zusammen hast.":{"en":"Pick the character you want. The calculator shows how many pulls and diamonds you need on average, when unlucky and in the worst case – and when you'll have that together with your income.","es":"Elige el personaje que quieres. La calculadora te muestra cuántas tiradas y diamantes necesitas de media, con mala suerte y en el peor caso, y cuándo los tendrás reunidos con tus ingresos.","fr":"Choisis le personnage que tu veux. Le calculateur te montre combien de tirages et de diamants il te faut en moyenne, avec de la malchance et dans le pire des cas – et quand tu les auras réunis avec tes revenus.","pt":"Escolha o personagem que você quer. A calculadora mostra quantos giros e diamantes você precisa em média, com azar e no pior caso – e quando você vai juntar isso com sua renda."},"Charakter":{"en":"Character","es":"Personaje","fr":"Personnage","pt":"Personagem"},"Suchen":{"en":"Search","es":"Buscar","fr":"Rechercher","pt":"Buscar"},"z. B. Nishinoya, Jazz, Kuroo …":{"en":"e.g. Nishinoya, Jazz, Kuroo …","es":"p. ej. Nishinoya, Jazz, Kuroo …","fr":"p. ex. Nishinoya, Jazz, Kuroo …","pt":"ex.: Nishinoya, Jazz, Kuroo …"},"Karte":{"en":"Card","es":"Carta","fr":"Carte","pt":"Carta"},"Dein Stand im Banner":{"en":"Your banner progress","es":"Tu progreso en el banner","fr":"Ta progression dans la bannière","pt":"Seu progresso no banner"},"Gewünschte Kopien":{"en":"Desired copies","es":"Copias deseadas","fr":"Copies souhaitées","pt":"Cópias desejadas"},"Pity (Züge seit letztem Treffer)":{"en":"Pity (pulls since last hit)","es":"Pity (tiradas desde el último acierto)","fr":"Pity (tirages depuis la dernière réussite)","pt":"Pity (giros desde o último acerto)"},"Tickets für dieses Banner":{"en":"Tickets for this banner","es":"Tickets para este banner","fr":"Tickets pour cette bannière","pt":"Tickets para este banner"},"Letzte 50/50 verloren (nächstes SSR ist sicher dein Wunsch… siehe unten)":{"en":"Lost the last 50/50 (next SSR is guaranteed your wish… see below)","es":"Perdí el último 50/50 (el siguiente SSR será seguro mi deseo… ver abajo)","fr":"Dernier 50/50 perdu (le prochain SSR est forcément ton souhait… voir ci-dessous)","pt":"Perdi o último 50/50 (o próximo SSR é com certeza o meu desejo… veja abaixo)"},"z. B. 300":{"en":"e.g. 300","es":"p. ej. 300","fr":"ex. 300","pt":"ex.: 300"},"Ergebnis":{"en":"Result","es":"Resultado","fr":"Résultat","pt":"Resultado"},"Ø pro Tag":{"en":"Ø per day","es":"Ø por día","fr":"Ø par jour","pt":"Ø por dia"},"Ø pro Woche":{"en":"Ø per week","es":"Ø por semana","fr":"Ø par semaine","pt":"Ø por semana"},"Ø pro 30 Tage":{"en":"Ø per 30 days","es":"Ø por 30 días","fr":"Ø par 30 jours","pt":"Ø por 30 dias"},"Charakter-Planer":{"en":"Character planner","es":"Planificador de personajes","fr":"Planificateur de personnages","pt":"Planejador de personagens"},"Charakter (nach Release sortiert)":{"en":"Character (sorted by release)","es":"Personaje (ordenado por lanzamiento)","fr":"Personnage (trié par sortie)","pt":"Personagem (ordenado por lançamento)"},"Sparen für":{"en":"Save for","es":"Ahorrar para","fr":"Économiser pour","pt":"Economizar para"},"Tickets schon da":{"en":"Tickets you have","es":"Tickets que ya tienes","fr":"Tickets déjà là","pt":"Tickets que você já tem"},"Bis wann":{"en":"Until when","es":"Hasta cuándo","fr":"Jusqu'à quand","pt":"Até quando"},"Kosten nach den Banner-Regeln aus deinen Spieldateien: 1 Zug = 150 Diamanten, 0,1 % pro Zug, ab Zug 91 steigend, spätestens Zug 140 sicher. Charaktere ohne Datum stecken schon in den Spieldateien, haben aber noch kein Banner – trag dann selbst ein, bis wann du sparen willst.":{"en":"Costs follow the banner rules from your game files: 1 pull = 150 diamonds, 0.1% per pull, rising from pull 91, guaranteed by pull 140 at the latest. Characters without a date are already in the game files but have no banner yet – then enter yourself until when you want to save.","es":"Costes según las reglas de banner de tus archivos del juego: 1 tirada = 150 diamantes, 0,1 % por tirada, sube desde la tirada 91, seguro como muy tarde en la tirada 140. Los personajes sin fecha ya están en los archivos del juego pero aún no tienen banner: indica tú hasta cuándo quieres ahorrar.","fr":"Coûts selon les règles de bannière de tes fichiers du jeu : 1 tirage = 150 diamants, 0,1 % par tirage, en hausse dès le tirage 91, garanti au plus tard au tirage 140. Les personnages sans date sont déjà dans les fichiers du jeu mais n'ont pas encore de bannière : indique toi-même jusqu'à quand tu veux économiser.","pt":"Custos conforme as regras de banner dos seus arquivos do jogo: 1 giro = 150 diamantes, 0,1 % por giro, subindo a partir do giro 91, garantido no máximo no giro 140. Personagens sem data já estão nos arquivos do jogo, mas ainda não têm banner – informe você mesmo até quando quer economizar."},"Banner-Plan":{"en":"Banner schedule","es":"Calendario de banners","fr":"Planning des bannières","pt":"Agenda de banners"},"Vergangene Banner zeigen":{"en":"Show past banners","es":"Mostrar banners pasados","fr":"Afficher les bannières passées","pt":"Mostrar banners anteriores"},"Zeitraum":{"en":"Period","es":"Periodo","fr":"Période","pt":"Período"},"Status":{"en":"Status","es":"Estado","fr":"Statut","pt":"Status"},"Alle Charaktere aus den Bannern (":{"en":"All characters from the banners (","es":"Todos los personajes de los banners (","fr":"Tous les personnages des bannières (","pt":"Todos os personagens dos banners ("},"Erstes Banner":{"en":"First banner","es":"Primer banner","fr":"Première bannière","pt":"Primeiro banner"},"Banner bisher":{"en":"Banners so far","es":"Banners hasta ahora","fr":"Bannières jusqu'ici","pt":"Banners até agora"},"Nächstes Banner":{"en":"Next banner","es":"Próximo banner","fr":"Prochaine bannière","pt":"Próximo banner"},"Die Banner kommen direkt aus deinen Spieldateien (cardlotteryconfig). Mit „Bis dahin sparen“ rechnet der Rechner bis zum letzten Tag des Banners.":{"en":"The banners come straight from your game files (cardlotteryconfig). With “Save until then” the calculator counts up to the banner's last day.","es":"Los banners vienen directamente de tus archivos del juego (cardlotteryconfig). Con «Ahorrar hasta entonces» la calculadora cuenta hasta el último día del banner.","fr":"Les bannières viennent directement de tes fichiers du jeu (cardlotteryconfig). Avec « Économiser jusque-là », le calcul va jusqu'au dernier jour de la bannière.","pt":"Os banners vêm direto dos seus arquivos do jogo (cardlotteryconfig). Com “Economizar até lá” a calculadora conta até o último dia do banner."},"Einnahmen":{"en":"Income","es":"Ingresos","fr":"Revenus","pt":"Renda"},"Quelle":{"en":"Source","es":"Fuente","fr":"Source","pt":"Fonte"},"Diamanten":{"en":"Diamonds","es":"Diamantes","fr":"Diamants","pt":"Diamantes"},"Wie oft":{"en":"How often","es":"Frecuencia","fr":"Fréquence","pt":"Frequência"},"Wann":{"en":"When","es":"Cuándo","fr":"Quand","pt":"Quando"},"Aktiv":{"en":"Active","es":"Activo","fr":"Actif","pt":"Ativo"},"+ Einnahme hinzufügen":{"en":"+ Add income","es":"+ Añadir ingreso","fr":"+ Ajouter un revenu","pt":"+ Adicionar renda"},"Die Startwerte sind nur Beispiele – ersetz sie durch das, was du im Spiel wirklich bekommst. Ausgaben trägst du als negative Zahl ein (z. B. −300 wöchentlich für einen festen Zug).":{"en":"The starting values are only examples – replace them with what you really get in the game. Enter spending as a negative number (e.g. −300 weekly for a fixed pull).","es":"Los valores iniciales son solo ejemplos: cámbialos por lo que de verdad recibes en el juego. Los gastos se ponen como número negativo (p. ej. −300 semanal para una tirada fija).","fr":"Les valeurs de départ ne sont que des exemples : remplace-les par ce que tu reçois vraiment dans le jeu. Les dépenses s'entrent en nombre négatif (ex. −300 par semaine pour un tirage fixe).","pt":"Os valores iniciais são só exemplos – troque pelo que você realmente ganha no jogo. Gastos entram como número negativo (ex.: −300 semanal para um giro fixo)."},"Verlauf":{"en":"Progress","es":"Evolución","fr":"Évolution","pt":"Evolução"},"Was es kostet":{"en":"What it costs","es":"Lo que cuesta","fr":"Ce que ça coûte","pt":"Quanto custa"},"Chance nach Diamanten":{"en":"Chance by diamonds","es":"Probabilidad según diamantes","fr":"Chance selon les diamants","pt":"Chance por diamantes"},"Die Kurve zeigt, wie wahrscheinlich es ist, dass du die gewünschte Zahl an Kopien hast, nachdem du so viele Diamanten ausgegeben hast. Tickets und Pity sind schon eingerechnet.":{"en":"The curve shows how likely you are to have the number of copies you want after spending that many diamonds. Tickets and pity are already included.","es":"La curva muestra la probabilidad de tener las copias que quieres tras gastar esa cantidad de diamantes. Los tickets y el pity ya están incluidos.","fr":"La courbe montre la probabilité d'avoir le nombre de copies voulu après avoir dépensé autant de diamants. Les tickets et le pity sont déjà comptés.","pt":"A curva mostra a chance de você ter o número de cópias desejado depois de gastar essa quantidade de diamantes. Tickets e pity já estão incluídos."},"Wie das Banner funktioniert":{"en":"How the banner works","es":"Cómo funciona el banner","fr":"Comment fonctionne la bannière","pt":"Como o banner funciona"},"Tägliche Aufgaben":{"en":"Daily missions","es":"Misiones diarias","fr":"Missions quotidiennes","pt":"Missões diárias"},"Wöchentliche Aufgaben":{"en":"Weekly missions","es":"Misiones semanales","fr":"Missions hebdomadaires","pt":"Missões semanais"},"Neue Einnahme":{"en":"New income","es":"Nuevo ingreso","fr":"Nouveau revenu","pt":"Nova renda"},"jetzt schon":{"en":"already now","es":"ya ahora","fr":"dès maintenant","pt":"já agora"},"Stand pro Woche":{"en":"Count per week","es":"Saldo por semana","fr":"Solde par semaine","pt":"Saldo por semana"},"noch kein Datum":{"en":"no date yet","es":"aún sin fecha","fr":"pas encore de date","pt":"ainda sem data"},"in den nächsten 10 Jahren nicht":{"en":"not within the next 10 years","es":"no en los próximos 10 años","fr":"pas dans les 10 prochaines années","pt":"não nos próximos 10 anos"},"Chance jetzt":{"en":"Chance now","es":"Probabilidad ahora","fr":"Chance maintenant","pt":"Chance agora"},"im Schnitt":{"en":"on average","es":"de media","fr":"en moyenne","pt":"em média"},"für die Garantie":{"en":"for the guarantee","es":"para la garantía","fr":"pour la garantie","pt":"para a garantia"},"nicht in Sicht":{"en":"not in sight","es":"no a la vista","fr":"pas en vue","pt":"fora de vista"},"Diamanten werden aus dem Diamanten-Rechner übernommen.":{"en":"Diamonds are taken from the diamond calculator.","es":"Los diamantes se toman de la calculadora de diamantes.","fr":"Les diamants sont repris du calcul des diamants.","pt":"Os diamantes vêm da calculadora de diamantes."},"aus Diamanten-Rechner":{"en":"from diamond calculator","es":"de la calculadora","fr":"du calcul des diamants","pt":"da calculadora"}};
const HFH_NAMES = {"Agiler Volleyball-Virtuose": {"en": "Agile Volleyball Virtuoso", "es": "Ágil gurú del voleibol", "fr": "Virtuose de volley-ball agile", "pt": "Virtuoso Ágil do Vôlei"}, "Ass-Libero der Oberschule": {"en": "High School Ace Libero", "es": "Líbero estrella de preparatoria", "fr": "As libéro du lycée", "pt": "Líbero Ace do Ensino Médio"}, "Ass-Zuspieler der Oberschule": {"en": "High School Ace Setter", "es": "Colocador estrella de preparatoria", "fr": "Passeur As du lycée", "pt": "Levantador Ace do Ensino Médio"}, "Aufräumen": {"en": "Clean Up", "es": "Limpiar", "fr": "Nettoyer", "pt": "Limpar"}, "Entspannter Urlaub": {"en": "Leisurely Vacation", "es": "Vacaciones relajadas", "fr": "Vacances tranquilles", "pt": "Férias Relaxantes"}, "Feuerwerksfestival": {"en": "Fireworks Festival", "es": "Festival de fuegos artificiales", "fr": "Festival de feu d'artifice", "pt": "Festival de Fogos"}, "Feuerwerksnacht": {"en": "Fireworks Night", "es": "Noche de fuegos artificiales", "fr": "Nuit de feux d'artifice", "pt": "Noite dos Fogos"}, "Feurig heißer Sommerkampf": {"en": "Blazing Hot Summer Battle", "es": "Batalla de verano ardiente", "fr": "Bataille de l'été brûlant", "pt": "Batalha Escaldante de Verão"}, "Feuriger Strand": {"en": "Blazing Beach", "es": "Playa calurosa", "fr": "Plage torride", "pt": "Praia Escaldante"}, "Hauptsache Spaß! Schulfest": {"en": "Enjoy the Fun! School Festival", "es": "Festival escolar ¡Disfruta de la diversión!", "fr": "On profite et on s'amuse ! Festival scolaire", "pt": "Divirta-se! Festival Escolar"}, "Jazz": {"en": "Jazz", "es": "Jazz", "fr": "Jazz", "pt": "Jazz"}, "Jazz-Bigband": {"en": "Jazz Big Band", "es": "Jazz Big Band", "fr": "Jazz Big Band", "pt": "A Grande Banda"}, "KAMOMEDAI-Festung": {"en": "KAMOMEDAI Fortress", "es": "La fortaleza de Kamomedai", "fr": "Forteresse de Kamomedai", "pt": "Fortaleza de KAMOMEDAI"}, "Kirschblütenzeit!": {"en": "It's Sakura Time", "es": "¡Tiempo de cerezos!", "fr": "Temps des fleurs de cerisier !", "pt": "Flores de Cerejeira!"}, "König des Spielfelds": {"en": "King of the Court", "es": "Rey de la Cancha", "fr": "Roi du terrain", "pt": "Rei da Quadra"}, "NEKOMAs Koordinator": {"en": "NEKOMA's Control Tower", "es": "Torre de Control de NEKOMA", "fr": "Tour de contrôle de NEKOMA", "pt": "Torre de Comando do NEKOMA"}, "Nach der Schule": {"en": "After-School", "es": "Después de hora", "fr": "Après l'école", "pt": "Depois da Aula"}, "Nächster Kleiner Titan": {"en": "Next Little Giant", "es": "El próximo Pequeño Gigante", "fr": "Prochain petit géant", "pt": "Próximo Pequeno Gigante"}, "Sakura": {"en": "Sakura", "es": "Cerezo", "fr": "Sakura", "pt": "Sakura"}, "Schulfahne": {"en": "School Flag", "es": "Bandera escolar", "fr": "Drapeau de l'école", "pt": "Bandeira Escolar"}, "Schulfest": {"en": "School Festival", "es": "Festival escolar", "fr": "Festival scolaire", "pt": "Festival Escolar"}, "Schuljahresende": {"en": "Term-End", "es": "Final de período", "fr": "Fin de trimestre", "pt": "Final de Período"}, "Schuljahresende, Entschlossen, zu bestehen!": {"en": "End of the Term, Resolved to Pass!", "es": "Final de período, decidido a aprobar", "fr": "Fin de trimestre, déterminé à réussir !", "pt": "Exames Finais, Estudar para Passar!"}, "Siegreicher Koordinator": {"en": "Victorious Control Tower", "es": "Torre de Control Victoriosa", "fr": "Tour de contrôle victorieuse", "pt": "Torre de Comando Vitoriosa"}, "Sportfestival": {"en": "Sports Festival", "es": "Festival de deportes", "fr": "Festival sportif", "pt": "Festival Esportivo"}, "Sportfestival, glänzend vor Schweiß!": {"en": "Sports Festival, Shining with Sweat!", "es": "Festival de deportes, brillo de sudor", "fr": "Festival sportif, brillant de sueur !", "pt": "Festival Esportivo, Suando Muito!"}, "Turnhalle aufräumen": {"en": "Gym Cleanup", "es": "Limpieza del gimnasio", "fr": "Nettoyage du gymnase", "pt": "Limpeza do Ginásio"}, "Unangefochtenes Ass": {"en": "Undisputed Ace", "es": "Estrella Indiscutible", "fr": "As incontesté", "pt": "Ace Incontestável"}, "Versammelt euch! Wintersport": {"en": "Assemble! Winter Sports", "es": "¡Vamos! Comienzan los deportes de iniverno", "fr": "Rassemblement ! Sports d'hiver", "pt": "Reúnam-se! Esportes de Inverno"}, "Winterferien": {"en": "Winter Break", "es": "Vacaciones de invierno", "fr": "Vacances d'hiver", "pt": "Férias de Inverno"}, "Winterferien, Iss dich satt!": {"en": "Winter Break, Eat Your Fill!", "es": "Vacaciones de invierno, ¡a comer!", "fr": "Vacances d'hiver, Remplissez-vous l'estomac !", "pt": "Férias de Inverno. É hora de comer!"}, "Wintersport": {"en": "Winter Sports", "es": "Deportes de invierno", "fr": "Sports d'hiver", "pt": "Esportes de Inverno"}, "Wunder-Ass": {"en": "Miracle Ace", "es": "Estrella Milagrosa", "fr": "As Miracle", "pt": "Ace Milagroso"}, "Überragende Auswahlrekrutierung": {"en": "Supreme Select Recruit", "es": "Reclutamiento supremo selecto", "fr": "Recrutement suprême sélectif", "pt": "Recrutamento Supremo"}};
Object.assign(HFH_TR, {"Tutorial": {"en": "Tutorial", "es": "Tutorial", "fr": "Tutoriel", "pt": "Tutorial"}, "▶ Tutorial starten": {"en": "▶ Start tutorial", "es": "▶ Iniciar tutorial", "fr": "▶ Lancer le tutoriel", "pt": "▶ Iniciar tutorial"}, "Spielwerte laden": {"en": "Load game values", "es": "Cargar valores del juego", "fr": "Charger les valeurs du jeu", "pt": "Carregar valores do jogo"}, "Nochmal klicken: ersetzt deine Liste": {"en": "Click again: replaces your list", "es": "Pulsa otra vez: reemplaza tu lista", "fr": "Clique encore : remplace ta liste", "pt": "Clique de novo: substitui sua lista"}, "alle 2 Wochen": {"en": "every 2 weeks", "es": "cada 2 semanas", "fr": "toutes les 2 semaines", "pt": "a cada 2 semanas"}, "bei jedem anders": {"en": "differs per player", "es": "distinto para cada jugador", "fr": "différent selon le joueur", "pt": "muda de jogador para jogador"}, "Zurück": {"en": "Back", "es": "Atrás", "fr": "Retour", "pt": "Voltar"}, "Weiter": {"en": "Next", "es": "Siguiente", "fr": "Suivant", "pt": "Avançar"}, "Fertig": {"en": "Done", "es": "Listo", "fr": "Terminé", "pt": "Concluir"}, "Schritt": {"en": "Step", "es": "Paso", "fr": "Étape", "pt": "Passo"}, "So funktioniert der Diamanten-Rechner": {"en": "How the diamond calculator works", "es": "Cómo funciona la calculadora de diamantes", "fr": "Comment marche le calculateur de diamants", "pt": "Como funciona a calculadora de diamantes"}, "Der Rechner zählt Tag für Tag zusammen, was du bekommst, und zeigt, wann du genug für dein Ziel hast. In ein paar Schritten stellst du ihn auf deinen Account ein. Vieles ist bei jedem Spieler anders – genau das fragen wir hier ab.": {"en": "The calculator adds up day by day what you earn and shows when you have enough for your goal. A few steps set it up for your account. Many things differ from player to player – that is exactly what we ask here.", "es": "La calculadora suma día a día lo que ganas y muestra cuándo tendrás suficiente para tu meta. En unos pasos la ajustas a tu cuenta. Muchas cosas cambian de un jugador a otro: eso es lo que preguntamos aquí.", "fr": "Le calculateur additionne jour après jour ce que tu gagnes et montre quand tu auras assez pour ton objectif. Quelques étapes suffisent pour l'adapter à ton compte. Beaucoup de choses diffèrent d'un joueur à l'autre : c'est ce qu'on demande ici.", "pt": "A calculadora soma dia a dia o que você ganha e mostra quando terá o bastante para a sua meta. Em poucos passos você ajusta para a sua conta. Muita coisa muda de jogador para jogador – é isso que perguntamos aqui."}, "Wie viele Diamanten hast du gerade?": {"en": "How many diamonds do you have right now?", "es": "¿Cuántos diamantes tienes ahora?", "fr": "Combien de diamants as-tu en ce moment ?", "pt": "Quantos diamantes você tem agora?"}, "Einnahmen aus dem Spiel": {"en": "Income from the game", "es": "Ingresos del juego", "fr": "Revenus du jeu", "pt": "Ganhos do jogo"}, "Wir laden eine Liste mit den üblichen Diamanten-Quellen (täglich, wöchentlich, alle 2 Wochen, monatlich). Das sind Richtwerte eines aktiven Spielers – in den nächsten Schritten passt du an, was bei dir anders ist.": {"en": "We load a list of the usual diamond sources (daily, weekly, every 2 weeks, monthly). These are typical values for an active player – in the next steps you adjust what is different for you.", "es": "Cargamos una lista con las fuentes habituales de diamantes (diarias, semanales, cada 2 semanas, mensuales). Son valores típicos de un jugador activo; en los siguientes pasos ajustas lo que sea distinto para ti.", "fr": "On charge une liste des sources habituelles de diamants (quotidiennes, hebdomadaires, toutes les 2 semaines, mensuelles). Ce sont des valeurs typiques d'un joueur actif ; aux étapes suivantes tu ajustes ce qui diffère chez toi.", "pt": "Carregamos uma lista com as fontes usuais de diamantes (diárias, semanais, a cada 2 semanas, mensais). São valores típicos de um jogador ativo – nos próximos passos você ajusta o que for diferente para você."}, "Liste mit Spielwerten laden (ersetzt meine jetzige Liste)": {"en": "Load the list of game values (replaces my current list)", "es": "Cargar la lista de valores del juego (reemplaza mi lista actual)", "fr": "Charger la liste des valeurs du jeu (remplace ma liste actuelle)", "pt": "Carregar a lista de valores do jogo (substitui minha lista atual)"}, "Monatspässe (Echtgeld)": {"en": "Monthly passes (real money)", "es": "Pases mensuales (dinero real)", "fr": "Pass mensuels (argent réel)", "pt": "Passes mensais (dinheiro real)"}, "Hier unterscheiden sich Spieler am stärksten. Wenn du einen Pass gekauft hast, hak ihn an und trag ein, wie viele Diamanten er dir pro Tag gibt – das steht im Shop unter „Monatspass“. Ohne Pass lässt du beides aus.": {"en": "This is where players differ the most. If you bought a pass, tick it and enter how many diamonds it gives you per day – the shop shows it under “Monthly Pass”. Without a pass, leave both off.", "es": "Aquí es donde más se diferencian los jugadores. Si compraste un pase, márcalo e indica cuántos diamantes te da al día; aparece en la tienda en «Pase mensual». Sin pase, deja ambos sin marcar.", "fr": "C'est là que les joueurs diffèrent le plus. Si tu as acheté un pass, coche-le et indique combien de diamants il te donne par jour – c'est affiché en boutique sous « Pass mensuel ». Sans pass, laisse les deux décochés.", "pt": "É aqui que os jogadores mais diferem. Se você comprou um passe, marque e informe quantos diamantes ele dá por dia – aparece na loja em “Passe Mensal”. Sem passe, deixe os dois desmarcados."}, "Monatspass": {"en": "Monthly Pass", "es": "Pase mensual", "fr": "Pass mensuel", "pt": "Passe Mensal"}, "Premium-Monatspass": {"en": "Premium Monthly Pass", "es": "Pase mensual premium", "fr": "Pass mensuel premium", "pt": "Passe Mensal Premium"}, "Diamanten pro Tag": {"en": "Diamonds per day", "es": "Diamantes al día", "fr": "Diamants par jour", "pt": "Diamantes por dia"}, "Ränge und Platzierungen": {"en": "Ranks and placements", "es": "Rangos y clasificaciones", "fr": "Rangs et classements", "pt": "Ranks e colocações"}, "Diese Belohnungen hängen davon ab, wie weit oben du stehst. Die Vorgaben gelten für einen guten Rang – trag ein, was du wirklich bekommst (0 = bekomme ich nicht).": {"en": "These rewards depend on how high you place. The defaults assume a good rank – enter what you really get (0 = I don't get it).", "es": "Estas recompensas dependen de tu posición. Los valores suponen un buen rango; indica lo que recibes de verdad (0 = no lo recibo).", "fr": "Ces récompenses dépendent de ton classement. Les valeurs supposent un bon rang – indique ce que tu reçois vraiment (0 = je ne le reçois pas).", "pt": "Essas recompensas dependem da sua colocação. Os valores supõem um bom rank – informe o que você realmente recebe (0 = não recebo)."}, "Club, Events und Extras": {"en": "Club, events and extras", "es": "Club, eventos y extras", "fr": "Club, événements et extras", "pt": "Clube, eventos e extras"}, "Nicht jeder macht alles mit. Schalte aus, was du nicht abholst.": {"en": "Not everyone does everything. Switch off what you don't collect.", "es": "No todos hacen todo. Desactiva lo que no recoges.", "fr": "Tout le monde ne fait pas tout. Désactive ce que tu ne récupères pas.", "pt": "Nem todo mundo faz tudo. Desative o que você não coleta."}, "Fertig eingerichtet": {"en": "All set", "es": "Todo listo", "fr": "Tout est prêt", "pt": "Tudo pronto"}, "Du bekommst jetzt im Schnitt": {"en": "You now earn on average", "es": "Ahora ganas de media", "fr": "Tu gagnes maintenant en moyenne", "pt": "Agora você ganha em média"}, "Diamanten pro Tag.": {"en": "diamonds per day.", "es": "diamantes al día.", "fr": "diamants par jour.", "pt": "diamantes por dia."}, "Unter „Einnahmen“ kannst du jede Zeile später ändern. Im Charakter-Planer wählst du, für wen du sparst.": {"en": "Under “Income” you can change every row later. In the character planner you choose who you are saving for.", "es": "En «Ingresos» puedes cambiar cada fila después. En el planificador eliges para quién ahorras.", "fr": "Dans « Revenus » tu peux modifier chaque ligne plus tard. Dans le planificateur tu choisis pour qui tu économises.", "pt": "Em “Ganhos” você pode mudar cada linha depois. No planejador você escolhe para quem está guardando."}, "Diese Liste war noch nicht geladen – Schritt 2 anhaken, um diese Werte zu setzen.": {"en": "This list is not loaded yet – tick step 2 to set these values.", "es": "Esta lista aún no está cargada; marca el paso 2 para fijar estos valores.", "fr": "Cette liste n'est pas encore chargée – coche l'étape 2 pour définir ces valeurs.", "pt": "Esta lista ainda não foi carregada – marque o passo 2 para definir estes valores."}, "Richtwerte von": {"en": "Typical values from", "es": "Valores típicos de", "fr": "Valeurs typiques de", "pt": "Valores típicos de"}});
const HFH_REV = {}; for (const [k, v] of Object.entries(HFH_TR)) for (const l in v) if (v[l] && !(v[l] in HFH_TR)) HFH_REV[v[l]] = k;
function _t(s){ const k = s in HFH_TR ? s : (HFH_REV[s] || s); if (S.lang === "de") return k; const e = HFH_TR[k]; return (e && e[S.lang]) || k; }
function _n(s){
  if (S.lang === "de" || typeof s !== "string") return s;
  const e = HFH_NAMES[s]; if (e && e[S.lang]) return e[S.lang];
  const m = /^(.*) \(([^()]+)\)$/.exec(s);
  if (m) { const v = HFH_NAMES[m[2]]; if (v && v[S.lang]) return m[1] + " (" + v[S.lang] + ")"; }
  if (s.includes(", ")) return s.split(", ").map(_n).join(", ");
  return s;
}
function LDateTimeFormat(o){ return { format: (d) => new Intl.DateTimeFormat(LOCALE[S.lang] || "de-DE", o).format(d) }; }
function LNumberFormat(o){ return { format: (n) => new Intl.NumberFormat(LOCALE[S.lang] || "de-DE", o).format(n) }; }
const _DAYS = {
  de: (n, one) => "in " + n + (one ? " Tag" : " Tagen"), en: (n, one) => "in " + n + (one ? " day" : " days"),
  es: (n, one) => "en " + n + (one ? " día" : " días"), fr: (n, one) => "dans " + n + (one ? " jour" : " jours"),
  pt: (n, one) => "em " + n + (one ? " dia" : " dias")
};
const _DAYS_SHORT = { de: (n) => "in " + n + " T.", en: (n) => "in " + n + " d", es: (n) => "en " + n + " d", fr: (n) => "dans " + n + " j", pt: (n) => "em " + n + " d" };
const _PULL = { de: ["Zug", "Züge"], en: ["pull", "pulls"], es: ["tirada", "tiradas"], fr: ["tirage", "tirages"], pt: ["giro", "giros"] };
function _inDays(n){ return (_DAYS[S.lang] || _DAYS.de)(LNumberFormat().format(n), n === 1); }
function _inDaysShort(n){ return (_DAYS_SHORT[S.lang] || _DAYS_SHORT.de)(n); }
function _pulls(k){ const p = _PULL[S.lang] || _PULL.de; return k === 1 ? p[0] : p[1]; }
window.HFH_HEADS = {"1101":"img/head/1101.webp","1102":"img/head/1102.webp","1103":"img/head/1103.webp","1104":"img/head/1104.webp","1105":"img/head/1105.webp","1106":"img/head/1106.webp","1107":"img/head/1107.webp","1108":"img/head/1108.webp","1109":"img/head/1109.webp","1110":"img/head/1110.webp","1111":"img/head/1111.webp","1112":"img/head/1112.webp","1131":"img/head/1131.webp","1133":"img/head/1133.webp","1134":"img/head/1134.webp","1135":"img/head/1135.webp","1136":"img/head/1136.webp","1139":"img/head/1139.webp","1140":"img/head/1140.webp","1141":"img/head/1141.webp","1142":"img/head/1142.webp","1201":"img/head/1201.webp","1202":"img/head/1202.webp","1203":"img/head/1203.webp","1204":"img/head/1204.webp","1206":"img/head/1206.webp","1207":"img/head/1207.webp","1212":"img/head/1212.webp","1213":"img/head/1213.webp","1216":"img/head/1216.webp","1231":"img/head/1231.webp","1234":"img/head/1234.webp","1246":"img/head/1246.webp","1301":"img/head/1301.webp","1302":"img/head/1302.webp","1303":"img/head/1303.webp","1304":"img/head/1304.webp","1305":"img/head/1305.webp","1306":"img/head/1306.webp","1307":"img/head/1307.webp","1309":"img/head/1309.webp","1311":"img/head/1311.webp","1312":"img/head/1312.webp","1331":"img/head/1331.webp","1333":"img/head/1333.webp","1335":"img/head/1335.webp","1341":"img/head/1341.webp","1401":"img/head/1401.webp","1403":"img/head/1403.webp","1404":"img/head/1404.webp","1405":"img/head/1405.webp","1409":"img/head/1409.webp","1410":"img/head/1410.webp","1412":"img/head/1412.webp","1501":"img/head/1501.webp","1502":"img/head/1502.webp","1503":"img/head/1503.webp","1506":"img/head/1506.webp","1507":"img/head/1507.webp","1508":"img/head/1508.webp","1511":"img/head/1511.webp","1512":"img/head/1512.webp","1513":"img/head/1513.webp","1527":"img/head/1527.webp","1533":"img/head/1533.webp","1536":"img/head/1536.webp","1537":"img/head/1537.webp","1557":"img/head/1557.webp","1601":"img/head/1601.webp","1603":"img/head/1603.webp","1604":"img/head/1604.webp","1605":"img/head/1605.webp","1608":"img/head/1608.webp","1610":"img/head/1610.webp","1612":"img/head/1612.webp","1614":"img/head/1614.webp","1702":"img/head/1702.webp","1703":"img/head/1703.webp","1704":"img/head/1704.webp","1705":"img/head/1705.webp","1707":"img/head/1707.webp","1711":"img/head/1711.webp","1712":"img/head/1712.webp","2001":"img/head/2001.webp","2021":"img/head/2021.webp","2201":"img/head/2201.webp","2202":"img/head/2202.webp","2203":"img/head/2203.webp","2204":"img/head/2204.webp","2205":"img/head/2205.webp","2207":"img/head/2207.webp","2211":"img/head/2211.webp","2301":"img/head/2301.webp","2510":"img/head/2510.webp","2513":"img/head/2513.webp","2605":"img/head/2605.webp","2606":"img/head/2606.webp","2701":"img/head/2701.webp","2702":"img/head/2702.webp","2704":"img/head/2704.webp","2705":"img/head/2705.webp","2707":"img/head/2707.webp","2710":"img/head/2710.webp","2711":"img/head/2711.webp","2713":"img/head/2713.webp","2714":"img/head/2714.webp","2715":"img/head/2715.webp","3101":"img/head/3101.webp","3102":"img/head/3102.webp","3103":"img/head/3103.webp","3104":"img/head/3104.webp","3105":"img/head/3105.webp","3106":"img/head/3106.webp","3201":"img/head/3201.webp","3202":"img/head/3202.webp","3203":"img/head/3203.webp","3205":"img/head/3205.webp","3206":"img/head/3206.webp","3210":"img/head/3210.webp","3212":"img/head/3212.webp","5001":"img/head/5001.webp","5003":"img/head/5003.webp","5004":"img/head/5004.webp","5005":"img/head/5005.webp","5101":"img/head/5101.webp","5102":"img/head/5102.webp","5103":"img/head/5103.webp","5104":"img/head/5104.webp","5201":"img/head/5201.webp","5202":"img/head/5202.webp","5203":"img/head/5203.webp","5204":"img/head/5204.webp","5205":"img/head/5205.webp","5206":"img/head/5206.webp","5301":"img/head/5301.webp","5302":"img/head/5302.webp","5303":"img/head/5303.webp","5304":"img/head/5304.webp","5305":"img/head/5305.webp","5306":"img/head/5306.webp","5401":"img/head/5401.webp","5402":"img/head/5402.webp","5501":"img/head/5501.webp","5502":"img/head/5502.webp","5503":"img/head/5503.webp","5504":"img/head/5504.webp","5505":"img/head/5505.webp","5506":"img/head/5506.webp","5507":"img/head/5507.webp","5601":"img/head/5601.webp","5602":"img/head/5602.webp","5603":"img/head/5603.webp","5701":"img/head/5701.webp","5702":"img/head/5702.webp","5801":"img/head/5801.webp","5802":"img/head/5802.webp","5901":"img/head/5901.webp","5902":"img/head/5902.webp","5903":"img/head/5903.webp","6001":"img/head/6001.webp","6002":"img/head/6002.webp","6101":"img/head/6101.webp","6102":"img/head/6102.webp"};
(function(){
  const KEY = 'hfh-tools-diamanten-v1';
  const WD = {map:(f)=>[0,1,2,3,4,5,6].map((j)=>f(LDateTimeFormat({weekday:'short'}).format(new Date(2024,0,7+j)),j))};
  const nf = LNumberFormat();
  const df = LDateTimeFormat({weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});
  const dfShort = LDateTimeFormat({day:'2-digit',month:'2-digit'});

  function iso(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function parse(s){ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); }
  function addDays(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
  const today = iso(new Date());

  // Übliche Diamanten-Quellen (Richtwerte eines aktiven Spielers, vom HFH Calculator & Planner von senzaemon_giyuu).
  // v:true = hängt stark vom Spieler ab (Rang, Club, Pässe, Teilnahme)
  const nextDow = (dow) => { const d = new Date(); d.setDate(d.getDate() + ((dow - d.getDay() + 7) % 7)); return iso(d); };
  function preset(){
    const D = (n,a,v)=>({name:n,amount:a,freq:'daily',day:1,date:today,on:true,v:!!v});
    const W = (n,a,v)=>({name:n,amount:a,freq:'weekly',day:1,date:today,on:true,v:!!v});
    const B = (n,a,v)=>({name:n,amount:a,freq:'biweekly',day:1,date:nextDow(3),on:true,v:!!v});
    const M = (n,a,v)=>({name:n,amount:a,freq:'monthly',day:1,date:today,on:true,v:!!v});
    return [D('Daily Mission',60), D('Training Program',85), D('Peak Daily Rankings',30,1), D('Peak Daily Challenge',15), D('Daily Comfort Pack',10), D('Quiz',10),
      W('Specialty Trial',520,1), W('Casual Games',150,1), W('Weekend Bonus',120), W('Weekly Mission',100), W('Instagram',88,1), W('Triple Clash',60,1), W('Club Bonus',50,1), W('Garden Order Goals',50),
      B('Match Streak 2v2',960,1), B('Match Streak 3v3',720,1), B('Character Event',775,1), B('Check-in Bonus',50),
      M('Peak Season Rank',350,1), M('Maintenance',300), M('Triple Clash Rank Up',280,1), M('Triple Clash Final Rank',100,1)];
  }
  const defaults = {
    cur: 1000, startDate: today, todayDone: true, mode: 'goal', goal: 5000, pull: '', target: iso(addDays(new Date(),30)),
    sources: preset()
  };

  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch(e){ S = null; }
  if(!S || !Array.isArray(S.sources)) S = JSON.parse(JSON.stringify(defaults));
  // Pauschalen, die die Events (lib/diaev.js) bis zum letzten bekannten Event ersetzen (18.12.2026)
  const EVSRC = {'Match Streak 2v2':'streak2','Match Streak 3v3':'streak3','Character Event':'sp'};
  S.sources.forEach(s=>{ if(s && s.ev===undefined && EVSRC[s.name]) s.ev = EVSRC[s.name]; });
  const EVX = ()=> window.HFHDiaEv || null;
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

  const $ = id => document.getElementById(id);
  // Eingaben begrenzen: leer oder Unsinn = 0, nichts unter 0 (nur Einnahmen dürfen negativ sein), höchstens 1 Mrd. – sonst sprengen die Zahlen die Kästen
  const LIM = 1e9, num = (v, neg) => { v = Number(v); return v !== v ? 0 : Math.min(LIM, Math.max(neg ? -LIM : 0, v)); };
  // Konto aus dem Spiel (App "Fly High Hub" / PC-Mitschnitt, 13.12.2026): Diamanten-Stand vom Login übernehmen.
  // cc/kontotake.js legt {t: Login-Zeit, res: {diamonds, spTickets, pity, ...}} in "hfh:konto:res"; neuer als der letzte Stand = übernehmen.
  // Startdatum = Tag des Logins (die Simulation rechnet von dort weiter), heutige Belohnungen gelten als noch nicht abgeholt.
  function kontoRes(){
    let k = null; try { k = JSON.parse(localStorage.getItem('hfh:konto:res')); } catch(e){}
    if(!k || !k.res || typeof k.res.diamonds !== 'number' || !(+k.t > (+S.kontoT || 0))) return false;
    S.cur = num(k.res.diamonds); S.startDate = iso(new Date(+k.t)); S.todayDone = false; S.kontoT = +k.t; delete S.rolled;
    save(); return true;
  }
  kontoRes();
  addEventListener('storage', e => { if(e.key === 'hfh:konto:res' && kontoRes() && window.HFHDiaRe) window.HFHDiaRe(); });

  // ---------- Simulation ----------
  function incomeOn(date){
    let sum = 0;
    const dow = date.getDay(), dom = date.getDate();
    const lastDom = new Date(date.getFullYear(), date.getMonth()+1, 0).getDate();
    const ds = iso(date), ev = EVX();
    if(ev) sum += ev.dia(ds);
    for(const s of S.sources){
      if(!s.on) continue;
      if(ev && s.ev && ev.covers(s.ev, ds)) continue;
      const a = num(s.amount, 1);
      if(s.freq==='daily') sum += a;
      else if(s.freq==='weekly' && dow===Number(s.day)) sum += a;
      else if(s.freq==='monthly' && dom===Math.min(Number(s.day)||1,lastDom)) sum += a;
      else if(s.freq==='once' && ds===s.date) sum += a;
      else if(s.freq==='biweekly' && s.date){ const df2 = Math.round((date - parse(s.date))/864e5); if(((df2%14)+14)%14===0) sum += a; }
    }
    return sum;
  }
  // series[i] = Stand am Ende von Tag start+i
  function simulate(days){
    const start = parse(S.startDate||today);
    let bal = num(S.cur);
    const out = [];
    for(let i=0;i<=days;i++){
      const d = addDays(start,i);
      if(!(i===0 && S.todayDone)) bal += incomeOn(d);
      out.push({d, bal});
    }
    return out;
  }
  function recurringPerDay(){
    let p = 0;
    for(const s of S.sources){
      if(!s.on) continue; const a = num(s.amount, 1);
      if(s.freq==='daily') p += a; else if(s.freq==='weekly') p += a/7; else if(s.freq==='monthly') p += a*12/365; else if(s.freq==='biweekly') p += a/14;
    }
    return p;
  }

  // ---------- Render sources ----------
  function renderSources(){
    const tb = $('srcBody'); tb.innerHTML = '';
    S.sources.forEach((s,i)=>{
      const tr = document.createElement('tr');
      let when = '';
      if(s.freq==='weekly') when = '<select data-k="day">'+WD.map((w,j)=>'<option value="'+j+'"'+(Number(s.day)===j?' selected':'')+'>'+w+'</option>').join('')+'</select>';
      else if(s.freq==='monthly') when = '<select data-k="day">'+Array.from({length:31},(_,j)=>'<option value="'+(j+1)+'"'+(Number(s.day)===j+1?' selected':'')+'>'+(j+1)+'.</option>').join('')+'</select>';
      else if(s.freq==='once' || s.freq==='biweekly') when = '<input type="date" data-k="date" value="'+(s.date||today)+'">';
      else when = _t('<span class="hint">jeden Tag</span>');
      tr.innerHTML =
        '<td><span class="srcn"><input data-k="name" value="'+String(s.name).replace(/"/g,'&quot;')+'">'+(s.v?'<i class="vbadge" title="'+_t('bei jedem anders')+'">≠</i>':'')+'</span>'+(s.ev&&EVX()&&EVX().srcHint(s.ev)?'<div class="hint">🎪 '+esc(EVX().srcHint(s.ev))+'</div>':'')+'</td>'+
        '<td><input data-k="amount" type="number" step="1" class="num" value="'+s.amount+'"></td>'+
        '<td><select data-k="freq">'+[['daily',_t('täglich')],['weekly',_t('wöchentlich')],['biweekly',_t('alle 2 Wochen')],['monthly',_t('monatlich')],['once',_t('einmalig')]].map(([v,t])=>'<option value="'+v+'"'+(s.freq===v?' selected':'')+'>'+t+'</option>').join('')+'</select></td>'+
        '<td>'+when+'</td>'+
        '<td><input type="checkbox" data-k="on"'+(s.on?' checked':'')+'></td>'+
        '<td><button class="x" title="'+_t('Entfernen')+'">×</button></td>';
      // Name jedes Feldes: Spalte und Zeile, etwa „Diamanten: Daily Mission“
      const nenne = ()=>tr.querySelectorAll('[data-k],.x').forEach(el=>el.setAttribute('aria-label', (el.dataset.k ? _t({name:'Quelle',amount:'Diamanten',freq:'Wie oft',day:'Wann',date:'Wann',on:'Aktiv'}[el.dataset.k]) : _t('Entfernen'))+(el.dataset.k==='name' ? '' : ': '+s.name)));
      nenne();
      tr.querySelectorAll('[data-k]').forEach(el=>{
        el.addEventListener(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='date'?'change':'input',()=>{
          const k = el.dataset.k;
          s[k] = el.type==='checkbox' ? el.checked : k==='amount' && el.value!=='' ? num(el.value, 1) : el.value;
          if(k==='freq'){ if(s.freq==='weekly') s.day=1; if(s.freq==='monthly') s.day=1; if((s.freq==='biweekly'||s.freq==='once') && !s.date) s.date=today; renderSources(); }
          if(k==='name') nenne();
          update();
        });
      });
      tr.querySelector('.x').onclick = ()=>{ S.sources.splice(i,1); renderSources(); update(); };
      tb.appendChild(tr);
    });
  }
  $('add').onclick = ()=>{ S.sources.push({name:_t('Neue Einnahme'),amount:0,freq:'daily',day:1,date:today,on:true}); renderSources(); update(); };

  // ---------- Inputs ----------
  function bindInputs(){
    $('cur').value = S.cur; $('startDate').value = S.startDate; $('todayDone').checked = !!S.todayDone;
    $('goal').value = S.goal; $('pull').value = S.pull; $('pull2').value = S.pull; $('target').value = S.target;
    [['cur','cur'],['startDate','startDate'],['goal','goal'],['target','target']].forEach(([id,k])=>{
      $(id).addEventListener('input',()=>{ S[k]=$(id).value; update(); });
    });
    ['pull','pull2'].forEach(id=>$(id).addEventListener('input',()=>{ S.pull=$(id).value; $(id==='pull'?'pull2':'pull').value=S.pull; update(); }));
    // nach der Eingabe steht im Feld der Wert, mit dem gerechnet wird (z. B. -500 -> 0, 1e21 -> 1 Mrd.)
    ['cur','goal','pull','pull2'].forEach(id=>$(id).addEventListener('change',()=>{ const el=$(id); if(el.value!=='' && Number(el.value)!==num(el.value)){ el.value=num(el.value); el.dispatchEvent(new Event('input')); } }));
    $('todayDone').addEventListener('change',()=>{ S.todayDone=$('todayDone').checked; update(); });
    document.querySelectorAll('#mode button').forEach(b=>b.onclick=()=>{ S.mode=b.dataset.m; update(); });
  }

  // ---------- Chart ----------
  function drawChart(series, goal, markDate){
    const W = 1000, H = 280, pl = 56, pr = 16, pt = 16, pb = 30;
    const n = series.length-1;
    const vals = series.map(p=>p.bal);
    let min = Math.min(0, ...vals), max = Math.max(...vals, goal||0);
    if(max===min) max = min+1;
    max *= 1.06;
    const x = i => pl + (n? i/n : 0)*(W-pl-pr);
    const y = v => pt + (1-(v-min)/(max-min))*(H-pt-pb);
    let svg = '<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="Verlauf der Diamanten">';
    // grid
    for(let k=0;k<=4;k++){
      const v = min + (max-min)*k/4, yy = y(v);
      svg += '<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'" stroke="#34343f"/>';
      svg += '<text x="'+(pl-8)+'" y="'+(yy+4)+'" text-anchor="end">'+nf.format(Math.round(v))+'</text>';
    }
    const ticks = Math.min(6,n);
    for(let k=0;k<=ticks;k++){
      const i = Math.round(n*k/(ticks||1));
      svg += '<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+dfShort.format(series[i].d)+'</text>';
    }
    if(goal){
      svg += '<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y(goal)+'" y2="'+y(goal)+'" stroke="#6a3df0" stroke-dasharray="6 5"/>';
      svg += '<text x="'+(W-pr)+'" y="'+(y(goal)-6)+_t('" text-anchor="end" style="fill:#b9a6ff">Ziel ')+nf.format(goal)+'</text>';
    }
    // area + line (step)
    let d = 'M'+x(0)+' '+y(series[0].bal);
    for(let i=1;i<=n;i++) d += ' H'+x(i)+' V'+y(series[i].bal);
    svg += '<path d="'+d+' V'+y(min)+' H'+x(0)+_t(' Z" fill="rgba(70,224,220,.12)"/>');
    svg += '<path d="'+d+'" fill="none" stroke="#46e0dc" stroke-width="2.5" stroke-linejoin="round"/>';
    if(markDate!=null){
      const i = markDate;
      svg += '<circle cx="'+x(i)+'" cy="'+y(series[i].bal)+'" r="6" fill="#6a3df0" stroke="#121214" stroke-width="2"/>';
    }
    svg += '</svg>';
    $('chart').innerHTML = svg;
  }

  // ---------- Update ----------
  function daysBetween(a,b){ return Math.round((parse(b)-parse(a))/86400000); }
  // Tickets aus Events bis zu diesem Tag (Diamanten stehen schon im Stand)
  function evTixHint(isoD){
    const ev = EVX(); if(!ev || !window.HFHDia) return '';
    const k = window.HFHDia.ticketsOn(isoD); if(!k.sp && !k.ur) return '';
    return '<div class="hint">🎪 '+ev.t().resTix(nf.format(k.sp), k.ur?nf.format(k.ur):0, nf.format((k.sp+k.ur)*150))+'</div>';
  }
  function pullsTxt(bal){
    const p = num(S.pull); if(p<=0) return '';
    const k = Math.floor(Math.max(0,bal)/p); return _t(' · reicht für <b>')+nf.format(k)+'</b> '+_pulls(k);
  }

  // Solange der Rechner nicht zu sehen ist, wird nicht gerechnet (spart beim Start der Seite viel Zeit); nachgeholt wird beim Öffnen der Unterseite.
  let lazyUpd = false, lazyRe = false;
  const diaHidden = ()=>{ const el = document.getElementById('tab-diamanten'); return !!el && el.hidden; };
  addEventListener('hashchange', ()=>{ if(diaHidden()) return; if(lazyRe) window.HFHDiaRe(); else if(lazyUpd) update(); });
  function update(){
    save();
    if(diaHidden()){ lazyUpd = true; if(window.HFHGacha) window.HFHGacha.refresh(); return; }
    lazyUpd = false;
    if(EVX()){ try{ EVX().render(); }catch(e){ console.warn('diaev', e); } }
    if(window.HFHcp) window.HFHcp();
    if(window.HFHGacha) window.HFHGacha.refresh();
    document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('on', b.dataset.m===S.mode));
    $('goalBox').hidden = S.mode!=='goal'; $('dateBox').hidden = S.mode!=='date';

    const perDay = recurringPerDay();
    $('sDay').textContent = nf.format(Math.round(perDay));
    $('sWeek').textContent = nf.format(Math.round(perDay*7));
    $('sMonth').textContent = nf.format(Math.round(perDay*30));

    const out = $('out'), cur = num(S.cur);
    const MAX = 3650;

    if(S.mode==='goal'){
      const goal = num(S.goal);
      const series = simulate(MAX);
      const hit = series.findIndex(p=>p.bal>=goal);
      if(hit===-1){
        out.innerHTML = _t('<div class="result bad">Ziel nicht erreichbar</div><div class="hint">Mit diesen Einnahmen kommst du in 10 Jahren nicht auf ')+nf.format(goal)+_t(' Diamanten. Prüf, ob deine Einnahmen aktiv sind.</div>');
        drawChart(series.slice(0,91), goal, null);
        $('msCard').hidden = true; return;
      }
      const date = series[hit].d;
      const startD = parse(S.startDate||today);
      const fromToday = daysBetween(today, iso(date));
      out.innerHTML = hit===0 && cur>=goal
        ? _t('<div class="result">Schon geschafft! 🎉</div><div class="hint">Du hast ')+nf.format(cur)+_t(' von ')+nf.format(goal)+_t(' Diamanten')+pullsTxt(cur)+'.</div>'
        : _t('<div class="hint">Du hast <b>')+nf.format(goal)+_t('</b> <span class="gem"></span>Diamanten am</div>')+
          '<div class="result">'+df.format(date)+'</div>'+
          '<div class="hint">'+(fromToday>0?_inDays(fromToday):fromToday===0?_t('heute'):'')+_t(' · dann genau ')+nf.format(series[hit].bal)+_t(' Diamanten')+pullsTxt(series[hit].bal)+'</div>';
      out.innerHTML += evTixHint(iso(date));
      const span = Math.max(hit+Math.ceil(hit*0.15), 14);
      drawChart(series.slice(0,Math.min(span,MAX)+1), goal, hit);

      // milestones
      $('msCard').hidden = false;
      const rows = [];
      const p = num(S.pull);
      if(p>0){
        $('msTitle').textContent = _t('Wann reicht es für wie viele Züge?');
        const maxPulls = Math.floor(goal/p);
        const steps = [1,5,10,20,30,50,80,100,150,200].filter(k=>k<=Math.max(maxPulls,1));
        for(const k of steps){
          const need = k*p, idx = series.findIndex(q=>q.bal>=need);
          if(idx>-1) rows.push(['<b>'+k+'</b> '+_pulls(k)+' ('+nf.format(need)+')', df.format(series[idx].d), idx===0?_t('jetzt schon'):_inDaysShort(daysBetween(today,iso(series[idx].d)))]);
        }
      } else {
        $('msTitle').textContent = _t('Meilensteine');
        for(const f of [.25,.5,.75,1]){
          const need = Math.round(goal*f), idx = series.findIndex(q=>q.bal>=need);
          if(idx>-1) rows.push([Math.round(f*100)+' % – <b>'+nf.format(need)+'</b>', df.format(series[idx].d), idx===0?_t('jetzt schon'):_inDaysShort(daysBetween(today,iso(series[idx].d)))]);
        }
      }
      $('msBody').innerHTML = rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('');
    } else {
      const n = daysBetween(S.startDate||today, S.target||today);
      if(!(n>=0)){
        out.innerHTML = _t('<div class="result bad">Datum liegt vor deinem Stand</div><div class="hint">Wähl ein Datum ab dem ')+df.format(parse(S.startDate||today))+'.</div>';
        $('chart').innerHTML=''; $('msCard').hidden = true; return;
      }
      const series = simulate(Math.min(n,MAX));
      const end = series[series.length-1];
      out.innerHTML = (S.tLabel && S.tLabel.d===S.target ? _t('<div class="hint">Letzter Tag für <b>')+esc(S.tLabel.text)+'</b></div>' : '')+_t('<div class="hint">Am ')+df.format(end.d)+_t(' hast du</div>')+
        '<div class="result"><span class="gem"></span><span class="d">'+nf.format(end.bal)+'</span></div>'+
        _t('<div class="hint">das sind ')+(end.bal-cur>=0?'+':'')+nf.format(end.bal-cur)+_t(' gegenüber jetzt')+pullsTxt(end.bal)+'</div>'+evTixHint(iso(end.d));
      drawChart(series.length>1?series:simulate(1), null, series.length-1);
      // weekly milestones
      $('msCard').hidden = false; $('msTitle').textContent = _t('Stand pro Woche');
      const rows = [];
      for(let i=7;i<series.length;i+=7) rows.push(series[i]);
      if(series.length>1 && (series.length-1)%7!==0) rows.push(end);
      $('msBody').innerHTML = rows.slice(0,60).map(p=>'<tr><td>'+df.format(p.d)+'</td><td><span class="gem"></span>'+nf.format(p.bal)+'</td><td>'+pullsTxt(p.bal).replace(' · ','')+'</td></tr>').join('') || _t('<tr><td class="hint">Weniger als eine Woche – siehe Ergebnis oben.</td></tr>');
    }
  }

  window.HFHDia = {
    state: ()=>S,
    update: ()=>{ renderSources(); update(); },
    // SP-/UR-Tickets aus Events vom Stand bis einschließlich isoD (für Pull-Planer und Charakter-Planer)
    ticketsOn(isoD){ const ev = EVX(); return ev ? ev.tickets(S.startDate||today, isoD, !!S.todayDone) : {sp:0, ur:0}; },
    // Stand am Ende des Tages iso (für den Pull-Planer)
    balanceOn(isoD){ const n = Math.max(0, daysBetween(S.startDate||today, isoD)); return simulate(n)[n].bal; },
    // erstes Datum, an dem der Stand >= amount ist (null, wenn nicht in 10 Jahren)
    dateFor(amount){ const ser = simulate(3650); const i = ser.findIndex(p=>p.bal>=amount); return i<0?null:ser[i].d; }
  };
  // ---------- Datum aktuell halten ----------
  function esc(s){ return String(_n(_t(String(s)))).replace(/[&<>"]/g, c=>({'&':'&amp;','<':_t('&lt;'),'>':_t('&gt;'),'"':'&quot;'}[c])); }
  const dfDay = LDateTimeFormat({day:'2-digit',month:'2-digit',year:'numeric'});
  function fmtD(s){ return s ? dfDay.format(parse(String(s).slice(0,10))) : '–'; }
  (function rollForward(){
    const sd = S.startDate || today;
    const n = daysBetween(sd, today);
    if(n > 0){
      const ser = simulate(n-1); // Stand am Ende von gestern
      S.rolled = {from: sd, old: num(S.cur)};
      S.cur = ser[ser.length-1].bal; S.startDate = today; S.todayDone = false;
    }
    if(!S.target || S.target < today) S.target = iso(addDays(new Date(),30));
  })();
  function showRoll(){
    const el = $('rollNote');
    if(!S.rolled){ el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = _t('Automatisch hochgerechnet: am ')+fmtD(S.rolled.from)+_t(' hattest du ')+nf.format(S.rolled.old)+_t(' Diamanten, mit deinen Einnahmen sind es heute ca. ')+nf.format(num(S.cur))+_t('. Wenn das nicht stimmt, trag deinen echten Stand ein.<button id="rollOk" title="Hinweis ausblenden">OK</button>');
    $('rollOk').onclick = ()=>{ S.rolled = null; save(); showRoll(); };
  }

  // ---------- Banner-Plan ----------
  let BP = {src:'', until:'', b:[]};
  if(window.HFH_BANNER) BP = window.HFH_BANNER;
  const BANNERS = BP.b.map(a=>({start:a[0], end:a[1], kind:a[2], name:a[3], feat:a[4]}));
  function nowIso(){ const n=new Date(); return iso(n)+'T'+String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'); }
  function bStatus(b){ const t=nowIso(); if(t < b.start) return 'kommt'; if(!b.end || t <= b.end) return 'läuft'; return 'vorbei'; }
  function lastDay(b){ return b.end ? iso(addDays(parse(b.end.slice(0,10)),-1)) : b.start.slice(0,10); }
  function rareBadge(r){ return '<span class="badge '+(r==='SP'?'sp':r==='UR'?'ur':'')+'">'+esc(r)+'</span>'; }
  function stBadge(s){ return s==='läuft'?_t('<span class="badge run">läuft</span>'):s==='kommt'?_t('<span class="badge next">kommt</span>'):_t('<span class="badge old">vorbei</span>'); }
  function renderBanners(){
    const showOld = $('bpOld').checked;
    const open = BANNERS.filter(b=>bStatus(b)!=='vorbei');
    let rows = showOld ? BANNERS.slice().reverse() : open;
    if(!rows.length) rows = BANNERS.slice(-4).reverse();
    $('bpMeta').textContent = _t('Spieldaten vom ')+fmtD(BP.src)+_t(' · Banner bekannt bis ')+fmtD(BP.until);
    const w = $('bpWarn');
    if(!open.length){
      w.hidden = false;
      w.innerHTML = _t('<b>Für heute ist noch kein Banner bekannt.</b> Deine Spieldateien sind vom ')+fmtD(BP.src)+_t(' und reichen nur bis ')+fmtD(BP.until)+_t('. Hol neue Dateien vom LDPlayer – beim nächsten wöchentlichen Update übernimmt die Seite die neuen Banner und Charaktere automatisch. Bis dahin siehst du unten die letzten bekannten Banner.');
    } else w.hidden = true;
    $('bpBody').innerHTML = rows.map(b=>{
      const s = bStatus(b), ld = lastDay(b);
      const who = b.feat.map(c=>esc(c[0])+rareBadge(c[1])).join('<br>');
      return '<tr class="'+(s==='vorbei'?'old':s==='läuft'?'run':'')+'"><td>'+fmtD(b.start)+' – '+fmtD(ld)+'</td><td>'+who+'</td><td>'+esc(b.name)+'<div class="hint">'+esc(b.kind)+'</div></td><td>'+stBadge(s)+'</td><td>'+(s==='vorbei'?'':'<button class="btn" data-d="'+ld+'" data-t="'+esc(b.feat.map(c=>c[0]).join(', '))+_t('">Bis dahin sparen</button>'))+'</td></tr>';
    }).join('');
    $('bpBody').querySelectorAll('button[data-d]').forEach(btn=>btn.onclick=()=>{
      S.mode='date'; S.target=btn.dataset.d; S.tLabel={d:btn.dataset.d, text:btn.dataset.t}; $('target').value=S.target; update();
      document.getElementById('out').scrollIntoView({behavior:'smooth', block:'center'});
    });
    const ch = new Map();
    for(const b of BANNERS){ if(b.feat.length>1) continue; for(const c of b.feat){
      const e = ch.get(c[0]) || {name:c[0], rare:c[1], first:b.start, n:0, next:null};
      const s = bStatus(b);
      if(s!=='kommt') e.n++; else if(!e.next) e.next=b.start;
      if(s==='läuft') e.now=true;
      ch.set(c[0], e);
    }}
    const list = [...ch.values()].sort((a,b)=>b.first.localeCompare(a.first));
    $('chCount').textContent = list.length;
    $('chBody').innerHTML = list.map(c=>'<tr><td>'+esc(c.name)+rareBadge(c.rare)+'</td><td>'+fmtD(c.first)+'</td><td class="num">'+c.n+'</td><td>'+(c.now?_t('<span class="badge run">läuft jetzt</span>'):c.next?fmtD(c.next):_t('<span class="hint">noch nicht bekannt</span>'))+'</td></tr>').join('');
  }
  $('bpOld').addEventListener('change', renderBanners);

  // ---------- Charakter-Planer ----------
  const PULL = 150;
  const PULLDIST = (function(){ // Züge bis zum Treffer im SP/UR-Banner (Pity 0)
    const p=[0]; let surv=1;
    for(let n=1;n<=140;n++){ const h = n>=140 ? 1 : Math.min(1, .001 + (n>90 ? .0032*(n-90) : 0)); p.push(surv*h); surv*=1-h; }
    let mean=0, acc=0, p90=140, p50=140; p.forEach((v,i)=>{ mean+=v*i; });
    for(let i=0;i<p.length;i++){ acc+=p[i]; if(acc>=.5 && p50===140) p50=i; if(acc>=.9){ p90=i; break; } }
    return {mean:Math.round(mean), p50, p90, cap:140};
  })();
  const GOALS = [['mean',_t('Durchschnitt'),PULLDIST.mean],['p90',_t('90 % sicher'),PULLDIST.p90],['cap',_t('Garantie'),PULLDIST.cap]];
  const CHARS = (BP.c||[]).map(([id,name,rare])=>{
    const bs = BANNERS.filter(b=>b.feat.some(c=>c[0]===name));
    const single = bs.filter(b=>b.feat.length===1);
    const rel = (single[0]||bs[0]||{}).start || null;
    return {id, name, rare, banners:bs, rel: rel ? rel.slice(0,10) : null};
  });
  const relOf = c => c.rel;
  const released = CHARS.filter(c=>c.rel && c.rel<=today).sort((a,b)=>a.rel.localeCompare(b.rel)||a.id-b.id);
  const coming   = CHARS.filter(c=>c.rel && c.rel>today).sort((a,b)=>a.rel.localeCompare(b.rel)||a.id-b.id);
  const unknown  = CHARS.filter(c=>!c.rel).sort((a,b)=>a.id-b.id);
  if(!S.cp) S.cp = {id:null, goal:'p90', tix:0, date:''};
  function nextBanner(c){ return c.banners.filter(b=>bStatus(b)!=='vorbei').sort((a,b)=>a.start.localeCompare(b.start))[0] || null; }
  function fillCp(){
    const sel=$('cpSel'); sel.innerHTML='';
    const grp=(label,list,fmt)=>{ if(!list.length) return; const og=document.createElement('optgroup'); og.label=label;
      list.forEach(c=>{ const o=document.createElement('option'); o.value=c.id; o.textContent=_n(c.name)+' ['+c.rare+'] – '+fmt(c); og.appendChild(o); }); sel.appendChild(og); };
    grp(_t('Kommt bald (Datum aus Spieldateien)'), coming, c=>fmtD(c.rel));
    grp(_t('Kommt noch – Datum unbekannt'), unknown, ()=>_t('noch kein Datum'));
    grp(_t('Schon erschienen (alt → neu)'), released, c=>_t('seit ')+fmtD(c.rel));
    const def = (coming[0]||unknown[0]||released[released.length-1]||{}).id;
    if(!CHARS.some(c=>c.id===S.cp.id)) S.cp.id = def;
    sel.value = S.cp.id;
    $('cpGoal').innerHTML = GOALS.map(g=>'<option value="'+g[0]+'">'+_t(g[1])+' · '+nf.format(g[2]*PULL)+'</option>').join('');
    $('cpGoal').value = S.cp.goal; $('cpTix').value = S.cp.tix||0;
  }
  function autoDate(c){ const nb = nextBanner(c); return nb ? lastDay(nb) : ''; }
  function renderPlanner(){
    const c = CHARS.find(x=>x.id===Number(S.cp.id)); if(!c){ $('cpOut').innerHTML=''; return; }
    if(S.cp.auto!==false || !S.cp.date) { const a = autoDate(c); if(a || S.cp.auto!==false) S.cp.date = a; }
    $('cpDate').value = S.cp.date || '';
    const nb = nextBanner(c);
    // Info
    let info;
    if(!c.rel) info = '<p style="margin:0 0 8px"><b>'+esc(c.name)+'</b>'+rareBadge(c.rare)+_t(' steckt schon in den Spieldateien, hat aber <b>noch kein Banner</b>. Das Datum wird bekannt, sobald es in neuen Spieldateien auftaucht.</p>');
    else if(c.rel>today) info = '<p style="margin:0 0 8px"><b>'+esc(c.name)+'</b>'+rareBadge(c.rare)+_t(' kommt am <b>')+fmtD(c.rel)+'</b>.</p>';
    else info = '<p style="margin:0 0 8px"><b>'+esc(c.name)+'</b>'+rareBadge(c.rare)+_t(' ist seit ')+fmtD(c.rel)+_t(' erschienen.')+(nb?'':_t(' Gerade ist kein weiteres Banner (Rerun) bekannt.'))+'</p>';
    if(c.banners.length) info += _t('<div class="tablewrap"><table class="bp"><thead><tr><th>Banner</th><th>Zeitraum</th><th>Status</th></tr></thead><tbody>')+
      c.banners.map(b=>'<tr class="'+(bStatus(b)==='vorbei'?'old':bStatus(b)==='läuft'?'run':'')+'"><td>'+esc(b.name)+'<div class="hint">'+esc(b.kind)+'</div></td><td>'+fmtD(b.start)+' – '+fmtD(lastDay(b))+'</td><td>'+stBadge(bStatus(b))+'</td></tr>').join('')+'</tbody></table></div>';
    $('cpInfo').innerHTML = info;
    // Ergebnis
    const g = GOALS.find(x=>x[0]===S.cp.goal)||GOALS[1];
    const need = Math.max(0, g[2] - num(S.cp.tix)) * PULL;
    const ser = simulate(3650); const hit = ser.findIndex(p=>p.bal>=need);
    const enough = hit<0 ? _t('in den nächsten 10 Jahren nicht') : hit===0 ? _t('<b>schon jetzt</b>') : _t('ab <b>')+df.format(ser[hit].d)+'</b>';
    const out = $('cpOut'); out.classList.remove('good','badt');
    let html = _t('<div class="hint">Du brauchst (')+esc(g[1])+')</div><div class="result"><span class="gem"></span>'+nf.format(need)+'</div>';
    const d = S.cp.date;
    if(d){
      const n = daysBetween(S.startDate||today, d);
      if(n<0) html += _t('<div class="hint">Das Datum liegt vor deinem Stand.</div>');
      else {
        const evT = (c.rare==='SP'||c.rare==='UR') && window.HFHDia.ticketsOn ? window.HFHDia.ticketsOn(d)[c.rare==='UR'?'ur':'sp'] : 0;
        const needD = evT ? Math.max(0, g[2] - num(S.cp.tix) - evT) * PULL : need;
        const bal = simulate(n)[n].bal, diff = bal-needD;
        out.classList.add(diff>=0?'good':'badt');
        html += _t('<div class="hint" style="margin-top:6px">Am ')+df.format(parse(d))+(nb&&d===lastDay(nb)?_t(' (letzter Tag von „')+esc(nb.name)+'“)':'')+_t(' hast du <b>')+nf.format(bal)+'</b></div>'+
          '<div class="result" style="font-size:24px">'+(diff>=0?_t('✓ Reicht – ')+nf.format(diff)+_t(' übrig'):_t('✗ Es fehlen ')+nf.format(-diff))+'</div>'+
          (evT && EVX() ? '<div class="hint">🎪 '+esc(EVX().t().cpTix(nf.format(evT), c.rare))+'</div>' : '');
      }
    } else html += _t('<div class="hint" style="margin-top:6px">Kein Datum bekannt – trag bei „Bis wann“ ein, bis wann du sparen willst.</div>');
    html += _t('<div class="hint">Genug Diamanten hast du ')+enough+'.</div>';
    out.innerHTML = html;
  }
  window.HFHcp = renderPlanner;
  fillCp();
  $('cpSel').addEventListener('change', ()=>{ S.cp.id=Number($('cpSel').value); S.cp.auto=true; S.cp.date=''; update(); });
  $('cpGoal').addEventListener('change', ()=>{ S.cp.goal=$('cpGoal').value; update(); });
  $('cpTix').addEventListener('input', ()=>{ S.cp.tix=num($('cpTix').value); update(); });
  $('cpTix').addEventListener('change', ()=>{ if($('cpTix').value!=='') $('cpTix').value = S.cp.tix; });
  $('cpDate').addEventListener('input', ()=>{ S.cp.date=$('cpDate').value; S.cp.auto=false; update(); });

  bindInputs(); renderSources(); update(); showRoll(); renderBanners();

  // ---------- Spielwerte laden + Tutorial ----------
  const src = (n) => S.sources.find((s) => s.name === n);
  let presetArm = 0;
  function tutLabels(){ $('tutBtn').textContent = _t('▶ Tutorial starten'); $('loadPreset').textContent = presetArm ? _t('Nochmal klicken: ersetzt deine Liste') : _t('Spielwerte laden'); $('presetSrc').textContent = _t('Richtwerte von') + ' HFH Calculator & Planner (senzaemon_giyuu)'; }
  $('loadPreset').onclick = ()=>{ if(!presetArm){ presetArm = 1; tutLabels(); setTimeout(()=>{ presetArm = 0; tutLabels(); }, 4000); return; } presetArm = 0; S.sources = preset(); renderSources(); update(); tutLabels(); };
  const RANKS = ['Peak Daily Rankings','Peak Season Rank','Triple Clash Final Rank','Triple Clash Rank Up','Match Streak 2v2','Match Streak 3v3','Specialty Trial'];
  const EXTRAS = ['Club Bonus','Instagram','Character Event','Casual Games','Triple Clash','Garden Order Goals'];
  const PASSES = [['Monthly Pass','Monatspass'],['Premium Monthly Pass','Premium-Monatspass']];
  const tut = document.createElement('div'); tut.className = 'hbm dtut'; tut.hidden = true; document.body.appendChild(tut);
  let tStep = 0, tLoad = false;
  const esc2 = (s)=>String(s).replace(/[&<>"]/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function tutDraw(){
    const N = 6; let h = '', b = '';
    if(tStep===0){ h = _t('So funktioniert der Diamanten-Rechner'); b = '<p>'+_t('Der Rechner zählt Tag für Tag zusammen, was du bekommst, und zeigt, wann du genug für dein Ziel hast. In ein paar Schritten stellst du ihn auf deinen Account ein. Vieles ist bei jedem Spieler anders – genau das fragen wir hier ab.')+'</p><label class="field"><span>'+_t('Wie viele Diamanten hast du gerade?')+'</span><input type="number" min="0" data-t="cur" value="'+(Number(S.cur)||0)+'"></label>'; }
    else if(tStep===1){ h = _t('Einnahmen aus dem Spiel'); b = '<p>'+_t('Wir laden eine Liste mit den üblichen Diamanten-Quellen (täglich, wöchentlich, alle 2 Wochen, monatlich). Das sind Richtwerte eines aktiven Spielers – in den nächsten Schritten passt du an, was bei dir anders ist.')+'</p><label class="check"><input type="checkbox" data-t="load"'+(tLoad?' checked':'')+'> '+_t('Liste mit Spielwerten laden (ersetzt meine jetzige Liste)')+'</label>'; }
    else if(tStep===2){ h = _t('Monatspässe (Echtgeld)'); b = '<p>'+_t('Hier unterscheiden sich Spieler am stärksten. Wenn du einen Pass gekauft hast, hak ihn an und trag ein, wie viele Diamanten er dir pro Tag gibt – das steht im Shop unter „Monatspass“. Ohne Pass lässt du beides aus.')+'</p>' +
      PASSES.map(([n,l])=>{ const s = src(n); return '<div class="trow"><label class="check"><input type="checkbox" data-pass="'+n+'"'+(s&&s.on?' checked':'')+'> '+_t(l)+'</label><label class="field"><span>'+_t('Diamanten pro Tag')+'</span><input type="number" min="0" data-passv="'+n+'" value="'+(s?Number(s.amount)||0:0)+'"></label></div>'; }).join(''); }
    else if(tStep===3){ h = _t('Ränge und Platzierungen'); const have = RANKS.filter(src); b = '<p>'+_t('Diese Belohnungen hängen davon ab, wie weit oben du stehst. Die Vorgaben gelten für einen guten Rang – trag ein, was du wirklich bekommst (0 = bekomme ich nicht).')+'</p>' +
      (have.length ? '<div class="tgrid">'+have.map((n)=>'<label class="field"><span>'+esc2(n)+'</span><input type="number" min="0" data-amt="'+n+'" value="'+(Number(src(n).amount)||0)+'"></label>').join('')+'</div>' : '<p class="hint">'+_t('Diese Liste war noch nicht geladen – Schritt 2 anhaken, um diese Werte zu setzen.')+'</p>'); }
    else if(tStep===4){ h = _t('Club, Events und Extras'); const have = EXTRAS.filter(src); b = '<p>'+_t('Nicht jeder macht alles mit. Schalte aus, was du nicht abholst.')+'</p>' +
      (have.length ? '<div class="tgrid">'+have.map((n)=>'<label class="check"><input type="checkbox" data-on="'+n+'"'+(src(n).on?' checked':'')+'> '+esc2(n)+' <span class="hint">('+nf.format(Number(src(n).amount)||0)+')</span></label>').join('')+'</div>' : '<p class="hint">'+_t('Diese Liste war noch nicht geladen – Schritt 2 anhaken, um diese Werte zu setzen.')+'</p>'); }
    else { h = _t('Fertig eingerichtet'); b = '<p>'+_t('Du bekommst jetzt im Schnitt')+' <b class="tbig">'+nf.format(Math.round(recurringPerDay()))+'</b> '+_t('Diamanten pro Tag.')+'</p><p>'+_t('Unter „Einnahmen“ kannst du jede Zeile später ändern. Im Charakter-Planer wählst du, für wen du sparst.')+'</p>'; }
    tut.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-label="'+esc2(h)+'"><button type="button" class="x" data-tx aria-label="'+_t('Schließen')+'">×</button><div class="tstep">'+_t('Schritt')+' '+(tStep+1)+' / '+N+'</div><h2>'+h+'</h2><div class="tbody">'+b+'</div>' +
      '<div class="tdots">'+Array.from({length:N},(_,i)=>'<i class="'+(i===tStep?'on':'')+'"></i>').join('')+'</div><div class="tnav">'+(tStep>0?'<button type="button" class="btn" data-tb>'+_t('Zurück')+'</button>':'<span></span>')+'<button type="button" class="btn" data-tn>'+(tStep===N-1?_t('Fertig'):_t('Weiter'))+'</button></div></div>';
  }
  function tutApply(){ renderSources(); update(); const c = $('cur'); if(c) c.value = S.cur; }
  function tutClose(){ tut.hidden = true; try{ localStorage.setItem(KEY+'-tut','1'); }catch(e){} tutApply(); }
  tut.addEventListener('click',(e)=>{
    if(e.target===tut || e.target.closest('[data-tx]')){ tutClose(); return; }
    if(e.target.closest('[data-tb]')){ tStep--; tutDraw(); return; }
    if(e.target.closest('[data-tn]')){
      if(tStep===1 && tLoad){ const keep = PASSES.map(([n])=>src(n)).filter(Boolean); S.sources = preset().concat(keep); tLoad = false; tutApply(); }
      if(tStep===5){ tutClose(); return; }
      tStep++; tutDraw(); }
  });
  tut.addEventListener('input',(e)=>{ const t = e.target;
    if(t.dataset.t==='cur'){ S.cur = Math.max(0, Number(t.value)||0); }
    else if(t.dataset.t==='load'){ tLoad = t.checked; return; }
    else if(t.dataset.pass || t.dataset.passv){ const n = t.dataset.pass || t.dataset.passv; let s = src(n);
      if(!s){ s = {name:n, amount:0, freq:'daily', day:1, date:today, on:false, v:true}; S.sources.unshift(s); }
      if(t.dataset.pass) s.on = t.checked; else { s.amount = Math.max(0, Number(t.value)||0); if(s.amount>0 && !s.on){ s.on = true; const cb = tut.querySelector('[data-pass="'+n+'"]'); if(cb) cb.checked = true; } } }
    else if(t.dataset.amt){ const s = src(t.dataset.amt); if(s){ s.amount = Math.max(0, Number(t.value)||0); s.on = s.amount>0; } }
    else if(t.dataset.on){ const s = src(t.dataset.on); if(s) s.on = t.checked; }
    save();
  });
  addEventListener('keydown',(e)=>{ if(e.key==='Escape' && !tut.hidden) tutClose(); });
  function tutOpen(){ tStep = 0; tLoad = !S.sources.some((s)=>s.name==='Daily Mission'); tutDraw(); tut.hidden = false; }
  $('tutBtn').onclick = tutOpen;
  tutLabels();
  // beim ersten Besuch des Rechners einmal von selbst zeigen
  function tutAuto(){ if(location.hash!=='#diamanten'){ if(!tut.hidden){ tut.hidden = true; tutApply(); } return; } /* andere Unterseite: Tutorial nicht darüber stehen lassen */ let seen = '1'; try{ seen = localStorage.getItem(KEY+'-tut'); }catch(e){} if(!seen && tut.hidden) tutOpen(); }
  addEventListener('hashchange', tutAuto); setTimeout(tutAuto, 300);

  window.HFHDiaRe = ()=>{ if(diaHidden()){ lazyRe = true; return; } lazyRe = false; renderSources(); fillCp(); update(); showRoll(); renderBanners(); tutLabels(); if(!tut.hidden) tutDraw(); };
  $('cur').addEventListener('input', ()=>{ if(S.rolled){ S.rolled=null; save(); showRoll(); } });
  $('startDate').addEventListener('input', ()=>{ if(S.rolled){ S.rolled=null; save(); showRoll(); } });
})();
(function(){
  // Karten: [id, name, seltenheit, global_ab ("Start" | "JJJJ-MM-TT" | null), banner [[start, ende, typ], ...]]
  // Quelle: kartenpool.json (playerlist + lotterypoolconfig) und cardlotteryconfig, globaler Client, Stand 12.11.2026
  const CARDS = [[1101,"DAICHI SAWAMURA","SSR","Start",[]],[1103,"ASAHI AZUMANE","SSR","Start",[]],[1104,"YU NISHINOYA","SSR","Start",[["2025-07-24","2025-08-14",11]]],[1105,"RYUNOSUKE TANAKA","SSR","Start",[]],[1109,"TOBIO KAGEYAMA","UR","2025-12-17",[["2025-12-17","2025-12-31",9],["2026-03-25","2026-04-08",9]]],[1110,"SHOYO HINATA","SSR","Start",[]],[1111,"KEI TSUKISHIMA","SSR","Start",[["2025-07-24","2025-08-14",11]]],[1139,"TOBIO KAGEYAMA (Practice)","SSR","Start",[["2025-07-24","2025-08-14",11]]],[1201,"TORU OIKAWA","UR","2025-08-28",[["2025-08-28","2025-09-11",9],["2025-11-26","2025-12-10",9]]],[1204,"HAJIME IWAIZUMI","SSR","Start",[]],[1216,"KENTARO KYOTANI","SSR","Start",[]],[1231,"TORU OIKAWA (Practice)","SSR","Start",[]],[1301,"TETSURO KUROO","UR","2025-08-14",[["2025-08-14","2025-08-28",9],["2025-11-12","2025-11-26",9]]],[1303,"MORISUKE YAKU","SSR","2025-09-04",[["2025-09-04","2025-09-18",11]]],[1305,"KENMA KOZUME","SSR","2025-08-14",[["2025-08-14","2025-08-28",11]]],[1311,"LEV HAIBA","SSR","Start",[]],[1331,"TETSURO KUROO (Practice)","SSR","Start",[]],[1503,"TAKEHITO SASAYA","SSR","Start",[]],[1506,"KENJI FUTAKUCHI","SSR","Start",[]],[1507,"TAKANOBU AONE","SSR","Start",[]],[1527,"KANJI KOGANEGAWA","SSR","Start",[]],[1601,"WAKATOSHI USHIJIMA","UR","2026-07-22",[["2025-07-24","2025-08-14",9],["2025-10-29","2025-11-12",9]]],[1603,"EITA SEMI","SSR","2025-09-18",[["2025-09-18","2025-10-01",11]]],[1604,"REON OHIRA","SSR","2025-09-04",[["2025-09-04","2025-09-18",11]]],[1605,"SATORI TENDO","SSR","2025-08-14",[["2025-08-14","2025-08-28",11]]],[1608,"TSUTOMU GOSHIKI","SSR","2025-08-14",[["2025-08-14","2025-08-28",11]]],[1610,"KENJIRO SHIRABU","SSR","2025-09-04",[["2025-09-04","2025-09-18",11]]],[1614,"HAYATO YAMAGATA","SSR","2025-09-18",[["2025-09-18","2025-10-01",11]]],[1702,"TATSUKI WASHIO","SSR","2025-10-01",[["2025-10-01","2025-10-15",11]]],[1704,"KOTARO BOKUTO","UR","2025-09-11",[["2025-09-11","2025-09-24",9],["2025-12-10","2025-12-24",9]]],[1705,"KEIJI AKAASHI","SSR","2025-09-18",[["2025-09-18","2025-10-01",11]]],[1707,"AKINORI KONOHA","SSR","2025-10-01",[["2025-10-01","2025-10-15",11]]],[1711,"HARUKI KOMI","SSR","2025-10-01",[["2025-10-01","2025-10-15",11]]],[2201,"YUJI TERUSHIMA","SSR","2025-10-15",[["2025-10-15","2025-10-29",11]]],[2510,"KIYOOMI SAKUSA","UR","2026-07-22",[["2025-11-19","2025-12-03",9],["2026-02-25","2026-03-11",9]]],[2513,"MOTOYA KOMORI","UR","2026-07-22",[["2025-12-03","2025-12-17",9],["2026-03-11","2026-03-25",9]]],[2605,"KORAI HOSHIUMI","UR","2025-10-22",[["2025-10-22","2025-11-05",9],["2026-01-28","2026-02-11",9]]],[2606,"SACHIRO HIRUGAMI","UR","2025-11-05",[["2025-11-05","2025-11-19",9],["2026-02-11","2026-02-25",9]]],[2701,"SHINSUKE KITA","SSR","2025-10-15",[["2025-10-15","2025-10-29",11]]],[2704,"ARAN OJIRO","SSR","2025-10-29",[["2025-10-29","2025-11-12",11]]],[2705,"HITOSHI GINJIMA","SSR","2025-10-29",[["2025-10-29","2025-11-12",11]]],[2707,"ATSUMU MIYA","UR","2025-09-24",[["2025-09-24","2025-10-08",9],["2025-12-31","2026-01-14",9]]],[2710,"RINTARO SUNA","SSR","2025-10-15",[["2025-10-15","2025-10-29",11]]],[2711,"OSAMU MIYA","UR","2025-10-08",[["2025-10-08","2025-10-22",9],["2026-01-14","2026-01-28",9]]],[2715,"MICHINARI AKAGI","SSR","2025-10-29",[["2025-10-29","2025-11-12",11]]],[5001,"SHOYO HINATA (Sakura)","SP","2025-12-24",[["2025-12-24","2026-01-07",13],["2026-04-08","2026-04-22",13]]],[5003,"KENMA KOZUME (Sakura)","SP","2026-01-07",[["2026-01-07","2026-01-21",13],["2026-05-06","2026-05-20",13]]],[5004,"RYUNOSUKE TANAKA (Sakura)","SP","2026-09-02",[["2026-09-02","2026-09-16",13]]],[5005,"TAKETORA YAMAMOTO (Sakura)","SP","2026-09-16",[["2026-09-16","2026-09-30",13]]],[5101,"YU NISHINOYA (After-School)","SP","2026-01-21",[["2026-01-21","2026-02-04",13],["2026-05-20","2026-06-03",13]]],[5102,"KOSHI SUGAWARA (After-School)","SP","2026-02-04",[["2026-02-04","2026-02-18",13],["2026-06-03","2026-06-17",13]]],[5103,"TAKANOBU AONE (After-School)","SP",null,[]],[5104,"KENJI FUTAKUCHI (After-School)","SP",null,[]],[5201,"KOTARO BOKUTO (Blazing Beach)","SP","2026-02-18",[["2026-02-18","2026-03-04",13],["2026-06-17","2026-07-01",13]]],[5202,"KEIJI AKAASHI (Blazing Beach)","SP","2026-03-04",[["2026-03-04","2026-03-18",13],["2026-07-01","2026-07-15",13]]],[5203,"TAKANOBU AONE (Blazing Beach)","SP","2026-03-11",[["2026-03-11","2026-03-25",13],["2026-08-26","2026-09-09",13]]],[5204,"WAKATOSHI USHIJIMA (Blazing Beach)","SP",null,[]],[5205,"KENJIRO SHIRABU (Blazing Beach)","SP",null,[]],[5206,"TAKAHIRO HANAMAKI (Blazing Beach)","SP",null,[]],[5301,"KEI TSUKISHIMA (Fireworks Festival)","SP","2026-03-18",[["2026-03-18","2026-04-01",13],["2026-09-09","2026-09-23",13]]],[5302,"TETSURO KUROO (Fireworks Festival)","SP","2026-04-01",[["2026-04-01","2026-04-15",13],["2026-09-23","2026-10-07",13]]],[5303,"MORISUKE YAKU (Fireworks Festival)","SP",null,[]],[5304,"SHINSUKE KITA (Fireworks Festival)","SP",null,[]],[5305,"RINTARO SUNA (Fireworks Festival)","SP",null,[]],[5306,"YUJI TERUSHIMA (Fireworks Festival)","SP",null,[]],[5401,"AKIRA KUNIMI (Sports Festival)","SP","2026-04-15",[["2026-04-15","2026-04-29",13],["2026-10-07","2026-10-21",13]]],[5402,"KANJI KOGANEGAWA (Sports Festival)","SP","2026-04-22",[["2026-04-22","2026-05-06",13],["2026-10-21","2026-11-04",13]]],[5501,"TORU OIKAWA (School Festival)","SP","2026-04-29",[["2026-04-29","2026-05-27",13],["2026-06-17","2026-07-01",16]]],[5502,"HAJIME IWAIZUMI (School Festival)","SP","2026-05-13",[["2026-05-13","2026-05-27",13],["2026-06-17","2026-07-01",16]]],[5503,"WAKATOSHI USHIJIMA (School Festival)","SP","2026-05-27",[["2026-05-27","2026-06-10",13],["2026-06-17","2026-07-01",16]]],[5504,"HITOSHI GINJIMA (Cleanup)","SP","2026-07-22",[["2026-07-22","2026-08-05",13]]],[5601,"SATORI TENDO (Winter Break)","SP","2026-06-10",[["2026-06-10","2026-06-24",13]]],[5602,"ATSUMU MIYA (Winter Break)","SP","2026-06-24",[["2026-06-24","2026-07-08",13]]],[5603,"OSAMU MIYA (Winter Break)","SP","2026-07-08",[["2026-07-08","2026-07-22",13]]],[5701,"KORAI HOSHIUMI (Winter Sports)","SP","2026-07-22",[["2026-07-22","2026-08-05",13]]],[5702,"SACHIRO HIRUGAMI (Winter Sports)","SP","2026-08-05",[["2026-08-05","2026-08-19",13]]],[5801,"KENMA KOZUME (Term-End)","SP","2026-08-19",[["2026-08-19","2026-09-02",13]]],[5802,"LEV HAIBA (Term-End)","SP","2026-08-26",[["2026-08-26","2026-09-09",13]]],[5901,"SHOYO HINATA (Jazz)","SP","2026-10-14",[["2026-10-14","2026-10-28",13]]],[5902,"TOBIO KAGEYAMA (Jazz)","SP","2026-09-30",[["2026-09-30","2026-10-14",13]]],[5903,"YU NISHINOYA (Jazz)","SP","2026-10-28",[["2026-10-28","2026-11-11",13]]],[6001,"TETSURO KUROO (School Flag)","SP",null,[]],[6002,"DAICHI SAWAMURA (School Flag)","SP",null,[]]];

  (function(){ const add = {"Kopien schon im Besitz": {"en": "Copies already owned", "es": "Copias que ya tienes", "fr": "Copies déjà possédées", "pt": "Cópias que você já tem"}, "Überragendes Rekrutierungsticket": {"en": "Supreme Recruit Ticket", "es": "Ticket de reclutamiento supremo", "fr": "Ticket de recrutement suprême", "pt": "Ticket de recrutamento supremo"}, "Ultra-Rekrutierungsticket": {"en": "Ultra Recruit Ticket", "es": "Ticket de reclutamiento ultra", "fr": "Ticket de recrutement ultra", "pt": "Ticket de recrutamento ultra"}, "Rekrutierungsticket": {"en": "Recruit Ticket", "es": "Ticket de reclutamiento", "fr": "Ticket de recrutement", "pt": "Ticket de recrutamento"}, "Gesunde Kaffeemilch": {"en": "Healthy Coffee Milk", "es": "Café con leche saludable", "fr": "Café au lait sain", "pt": "Café com Leite Saudável"}, "Gesunde Bananenmilch": {"en": "Healthy Banana Milk", "es": "Leche saludable de banana", "fr": "Lait à la banane naturel", "pt": "Leite com Banana Saudável"}, "Gesunde Milch": {"en": "Healthy Milk", "es": "Leche saludable", "fr": "Lait naturel", "pt": "Leite Saudável"}, "Kaffeemilch-Gutscheine": {"en": "Coffee Milk Vouchers", "es": "Cupones de café con leche", "fr": "Bons de café au lait", "pt": "Vales de café com leite"}, "Bananenmilch-Gutscheine": {"en": "Banana Milk Vouchers", "es": "Cupones de leche de banana", "fr": "Bons de lait à la banane", "pt": "Vales de leite com banana"}, "Milch-Gutscheine": {"en": "Milk Vouchers", "es": "Cupones de leche", "fr": "Bons de lait", "pt": "Vales de leite"}, "Jede Milch zählt als eine Kopie (20 Gutscheine = 1 Milch), die erste Kopie musst du aber ziehen. Tickets zählen je 150 Diamanten, gelten aber nur für ihr eigenes Banner.": {"en": "Each milk counts as one copy (20 vouchers = 1 milk), but you have to pull the first copy. Tickets count as 150 diamonds each but only work for their own banner.", "es": "Cada leche cuenta como una copia (20 cupones = 1 leche), pero la primera copia tienes que tirarla. Los tickets cuentan 150 diamantes cada uno, pero solo valen para su propio banner.", "fr": "Chaque lait compte comme une copie (20 bons = 1 lait), mais la première copie doit être tirée. Les tickets valent 150 diamants chacun, mais ne servent que pour leur propre bannière.", "pt": "Cada leite conta como uma cópia (20 vales = 1 leite), mas a primeira cópia você precisa tirar. Os tickets valem 150 diamantes cada, mas só servem para o próprio banner."}, "Keine Karte gefunden": {"en": "No card found", "es": "No se encontró ninguna carta", "fr": "Aucune carte trouvée", "pt": "Nenhuma carta encontrada"}, " Kopien über Milch": {"en": " copies via milk", "es": " copias con leche", "fr": " copies via le lait", "pt": " cópias com leite"}, "<div class=\"result\">Nichts zu ziehen 🎉</div><div class=\"hint\">Deine Kopien und deine Milch reichen schon.</div>": {"en": "<div class=\"result\">Nothing to pull 🎉</div><div class=\"hint\">Your copies and milk are already enough.</div>", "es": "<div class=\"result\">Nada que tirar 🎉</div><div class=\"hint\">Tus copias y tu leche ya alcanzan.</div>", "fr": "<div class=\"result\">Rien à tirer 🎉</div><div class=\"hint\">Tes copies et ton lait suffisent déjà.</div>", "pt": "<div class=\"result\">Nada para tirar 🎉</div><div class=\"hint\">Suas cópias e seu leite já bastam.</div>"}, "<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>SSR-Chance pro Zug: <b>1 %</b>, ab Zug 61 je Zug <b>+3,7 %</b>, spätestens bei Zug <b>80</b> ein SSR</li><li>Jedes SSR ist zu <b>50 %</b> deine Wunschkarte</li><li>Nach 2 verlorenen 50/50 ist das nächste SSR sicher deine Wunschkarte</li></ul>": {"en": "<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>SSR chance per pull: <b>1%</b>, from pull 61 <b>+3.7%</b> per pull, an SSR by pull <b>80</b> at the latest</li><li>Every SSR has a <b>50%</b> chance to be your wish card</li><li>After losing 2 50/50s, the next SSR is guaranteed to be your wish card</li></ul>", "es": "<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Probabilidad SSR por tirada: <b>1 %</b>, desde la tirada 61 <b>+3,7 %</b> por tirada, un SSR como muy tarde en la tirada <b>80</b></li><li>Cada SSR tiene un <b>50 %</b> de ser tu carta deseada</li><li>Tras perder 2 veces el 50/50, el siguiente SSR es seguro tu carta deseada</li></ul>", "fr": "<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance SSR par tirage : <b>1 %</b>, à partir du tirage 61 <b>+3,7 %</b> par tirage, un SSR au plus tard au tirage <b>80</b></li><li>Chaque SSR a <b>50 %</b> de chances d'être ta carte souhaitée</li><li>Après 2 50/50 perdus, le SSR suivant est forcément ta carte souhaitée</li></ul>", "pt": "<ul class=\"hint\" style=\"margin:6px 0 0;padding-left:18px\"><li>Chance de SSR por giro: <b>1 %</b>, a partir do giro 61 <b>+3,7 %</b> por giro, um SSR no máximo no giro <b>80</b></li><li>Cada SSR tem <b>50 %</b> de chance de ser a sua carta desejada</li><li>Depois de perder 2 50/50, o próximo SSR é com certeza a sua carta desejada</li></ul>"}}; for(const [k,v] of Object.entries(add)){ HFH_TR[k]=v; for(const l in v) if(!(v[l] in HFH_TR)) HFH_REV[v[l]]=k; } })();
  const PULL_COST = 150;   // currencyexchange: 1 Ticket (111 / 240 / 318) = 150 Diamanten
  // Spielwerte aus cardlotteryconfig + cumulativeruleconfig (Anzeige-Raten, so wie das Spiel sie zeigt)
  const MODELS = {
    // SP- und UR-Banner (Typ 13 / 9, Regel 26/90): 0,1 %, ab Zug 91 je Zug +0,32 %, sicher bei Zug 140
    feat: { base: 0.001, start: 90, add: 0.0032, cap: 140 },
    // SSR-Wunsch-Banner (Typ 14, ID 92): 1 %, ab Zug 61 je Zug +3,7 %, sicher bei Zug 80; 50 % Wunschkarte, nach 2 verlorenen 50/50 sicher
    ssr:  { base: 0.01,  start: 60, add: 0.037,  cap: 80 }
  };
  const KEY = 'hfh-tools-gacha-v1';
  const nf = LNumberFormat();
  const pf = LNumberFormat({maximumFractionDigits:1});
  const df = LDateTimeFormat({weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});
  const dfd = s => LDateTimeFormat({day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(s+'T12:00:00'));
  const $ = id => document.getElementById(id);
  const TODAY = (()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');})();

  let G;
  try { G = JSON.parse(localStorage.getItem(KEY)) || null; } catch(e){ G = null; }
  if(!G) G = { card: 5903, copies: 1, pity: 0, tickets: 0, lost: false, dia: null };
  // Tickets, Milch und Gutscheine getrennt je Banner-Art (Tickets lassen sich nicht zurück in Diamanten tauschen)
  const ITEMS = {
    sp:  { ticket: 'Überragendes Rekrutierungsticket', milk: 'Gesunde Kaffeemilch',  vouch: 'Kaffeemilch-Gutscheine' },
    ur:  { ticket: 'Ultra-Rekrutierungsticket',        milk: 'Gesunde Bananenmilch', vouch: 'Bananenmilch-Gutscheine' },
    ssr: { ticket: 'Rekrutierungsticket',              milk: 'Gesunde Milch',        vouch: 'Milch-Gutscheine' }
  };
  const kindOf = c => c[2]==='SP' ? 'sp' : c[2]==='UR' ? 'ur' : 'ssr';
  for(const k of ['tk','milk','vouch']) if(!G[k] || typeof G[k]!=='object') G[k] = {sp:0, ur:0, ssr:0};
  if(G.owned==null) G.owned = 0;
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(G)); }catch(e){} }

  // ---------- Wahrscheinlichkeiten ----------
  function hazard(m, n){ if(n>=m.cap) return 1; return Math.min(1, m.base + (n>m.start ? m.add*(n-m.start) : 0)); }
  // Verteilung der Züge bis zum nächsten Treffer, wenn schon p0 Züge ohne Treffer gemacht wurden; arr[k] = P(genau k Züge)
  function pmf(m, p0){
    p0 = Math.max(0, Math.min(m.cap-1, p0|0));
    const out = [0]; let surv = 1;
    for(let n=p0+1; n<=m.cap; n++){ const h = hazard(m,n); out.push(surv*h); surv *= 1-h; }
    return out;
  }
  function conv(a,b){
    const r = new Float64Array(a.length+b.length-1);
    for(let i=0;i<a.length;i++){ if(!a[i]) continue; for(let j=0;j<b.length;j++) r[i+j]+=a[i]*b[j]; }
    return Array.from(r);
  }
  function mix(parts){ // [[gewicht, verteilung], ...]
    const len = Math.max(...parts.map(p=>p[1].length)); const r = new Array(len).fill(0);
    for(const [w,d] of parts) d.forEach((v,i)=>r[i]+=w*v);
    return r;
  }
  function distribution(card, copies){
    const isFeat = card[2]==='SP' || card[2]==='UR';
    const m = isFeat ? MODELS.feat : MODELS.ssr;
    if(copies<=0) return { d:[1], isFeat, m, copies:0 };
    const A = pmf(m, G.pity), B = pmf(m, 0);
    let d;
    if(isFeat){
      d = A; for(let i=1;i<copies;i++) d = conv(d,B);
    } else {
      const B2 = conv(B,B), B3 = conv(B2,B);
      // erste Kopie: SSR-Treffer bis zur Wunschkarte (50 %, nach 2 Fehlschlägen sicher)
      const first = G.lost
        ? mix([[0.5, A],[0.5, conv(A,B)]])
        : mix([[0.5, A],[0.25, conv(A,B)],[0.25, conv(A,B2)]]);
      const next = mix([[0.5,B],[0.25,B2],[0.25,B3]]);
      d = first; for(let i=1;i<copies;i++) d = conv(d,next);
    }
    return { d, isFeat, m, copies };
  }
  function quantile(cdf, q){ for(let i=0;i<cdf.length;i++) if(cdf[i]>=q-1e-12) return i; return cdf.length-1; }

  // ---------- Karten-Auswahl ----------
  const ORDER = {SP:0, UR:1, SSR:2};
  const sorted = CARDS.slice().sort((a,b)=>ORDER[a[2]]-ORDER[b[2]] || b[0]-a[0]);
  function globalSince(c){
    const dates = c[4].map(b=>b[0]); if(c[3] && c[3]!=='Start') dates.push(c[3]);
    if(c[3]==='Start') return 'Start';
    return dates.length ? dates.sort()[0] : null;
  }

  // ---------- Dropdown mit Bildern ----------
  // Bilder: window.HFH_HEADS = {id: dataURI}; ohne Bild gibt es ein Kürzel in der Farbe der Seltenheit
  const HEADS = window.HFH_HEADS || {};
  function ava(c){
    const src = HEADS[c[0]];
    if(src) return '<img class="gp-ava '+c[2]+'" src="'+src+'" alt="" loading="lazy">';
    const base = c[1].replace(/\s*\(.*\)$/,'').split(/\s+/);
    const ini = ((base[0]||'')[0]||'') + ((base[1]||'')[0]||'');
    return '<span class="gp-ava '+c[2]+'" aria-hidden="true">'+ini+'</span>';
  }
  function cardLine(c){
    const m = /^(.*?)\s*\((.*)\)$/.exec(c[1]);
    const nm = m ? m[1] : c[1], va = m ? m[2] : '';
    return ava(c)+'<span class="gp-name">'+_n(nm)+(va?'<small>'+_n(va)+'</small>':'')+'</span><span class="gp-tag '+c[2]+'">'+c[2]+'</span>';
  }
  function renderPicker(){
    const sel = $('gCard'), list = $('gPickList'), btn = $('gPickBtn');
    const cur = CARDS.find(x=>x[0]===Number(sel.value));
    btn.innerHTML = cur ? cardLine(cur) : '<span class="gp-empty">–</span>';
    let h = '';
    for(const og of sel.querySelectorAll('optgroup')){
      h += '<div class="gp-grp">'+og.label+'</div>';
      for(const o of og.querySelectorAll('option')){
        const c = CARDS.find(x=>x[0]===Number(o.value)); if(!c) continue;
        const extra = o.textContent.slice(c[1].length).replace(/^\s*–\s*/,'');
        h += '<button type="button" class="gp-opt" role="option" data-id="'+c[0]+'" aria-selected="'+(c[0]===Number(sel.value))+'">'+cardLine(c).replace('</span><span class="gp-tag', (extra?'<small>'+extra+'</small>':'')+'</span><span class="gp-tag')+'</button>';
      }
    }
    list.innerHTML = h || '<div class="gp-empty">'+_t('Keine Karte gefunden')+'</div>';
  }
  function openPicker(on){
    $('gPickList').hidden = !on; $('gPickBtn').setAttribute('aria-expanded', on);
    if(on){ const s = $('gPickList').querySelector('[aria-selected="true"]'); if(s) s.scrollIntoView({block:'nearest'}); }
  }
  function bindPicker(){
    $('gPickBtn').addEventListener('click', ()=>openPicker($('gPickList').hidden));
    $('gPickList').addEventListener('click', e=>{
      const b = e.target.closest('.gp-opt'); if(!b) return;
      const sel = $('gCard'); sel.value = b.dataset.id; sel.dispatchEvent(new Event('change'));
      openPicker(false); $('gPickBtn').focus();
    });
    document.addEventListener('click', e=>{ if(!e.target.closest('#gPick')) openPicker(false); });
    document.addEventListener('keydown', e=>{ if(e.key==='Escape') openPicker(false); });
    $('gSearch').addEventListener('focus', ()=>{});
    $('gSearch').addEventListener('input', ()=>{ renderPicker(); if($('gSearch').value) openPicker(true); });
  }
  function fillSelect(){
    const q = ($('gSearch').value||'').trim().toLowerCase();
    const sel = $('gCard'); sel.innerHTML = '';
    for(const r of ['SP','UR','SSR']){
      const list = sorted.filter(c=>c[2]===r && (!q || c[1].toLowerCase().includes(q)));
      if(!list.length) continue;
      const og = document.createElement('optgroup'); og.label = r;
      for(const c of list){
        const o = document.createElement('option'); o.value = c[0];
        const gs = globalSince(c);
        o.textContent = c[1] + (gs===null ? _t(' – noch nicht global') : (gs!=='Start' && gs>TODAY ? _t(' – kommt ')+dfd(gs) : ''));
        og.appendChild(o);
      }
      sel.appendChild(og);
    }
    if(sel.querySelector('option[value="'+G.card+'"]')) sel.value = G.card;
    else if(sel.options.length){ G.card = Number(sel.options[0].value); }
    renderPicker();
  }

  const TYPE = {9:_t('UR-Banner'), 11:_t('SSR-Pickup'), 13:_t('SP-Banner'), 15:_t('UR-Auswahl'), 16:_t('SP-Auswahl (Rerun)')};
  function renderInfo(c){
    const gs = globalSince(c);
    let avail;
    if(gs===null) avail = _t('<b style="color:var(--warn)">Noch nicht auf dem globalen Server.</b> Die Karte steckt in den Spieldateien, hat aber noch kein Datum. Der Rechner nimmt die gleichen Regeln an wie bei den anderen ')+c[2]+_t('-Karten.');
    else if(gs==='Start') avail = _t('Global erhältlich <b>seit Spielstart</b>.');
    else if(gs>TODAY) avail = _t('Kommt global am <b>')+dfd(gs)+'</b>.';
    else avail = _t('Global erhältlich seit <b>')+dfd(gs)+'</b>.';
    const bans = c[4].map(b=>{
      const live = b[0]<=TODAY && TODAY<b[1], fut = b[0]>TODAY;
      return '<tr><td>'+dfd(b[0])+' – '+dfd(b[1])+'</td><td>'+(TYPE[b[2]]||_t('Banner'))+'</td><td style="text-align:right">'+(live?_t('<b style="color:var(--good)">läuft gerade</b>'):fut?_t('<b style="color:var(--accent)">kommt</b>'):_t('<span class="hint">vorbei</span>'))+'</td></tr>';
    }).join('');
    let how = '';
    if(c[2]==='SSR') how = _t('<p class="hint">Gezogen wird im <b>SSR-Wunsch-Banner</b> (Standard-Tickets): Du setzt die Karte als Wunsch, jedes SSR ist zu 50 % deine Wunschkarte.</p>');
    else if(!c[4].some(b=>b[0]>TODAY || (b[0]<=TODAY && TODAY<b[1]))) how = _t('<p class="hint">Gerade kein Banner mit dieser Karte. Reruns kamen bisher etwa 3–5 Monate nach dem ersten Banner – das Datum steht aber nicht in den Dateien.</p>');
    $('gInfo').innerHTML = '<p style="margin:0 0 8px">'+avail+'</p>'+
      (bans ? _t('<div class="tablewrap"><table><thead><tr><th>Banner (global)</th><th>Art</th><th></th></tr></thead><tbody>')+bans+'</tbody></table></div>' : '')+how;
    $('gLostWrap').hidden = c[2]!=='SSR';
  }

  // ---------- Diagramm ----------
  function drawChart(cdf, freePulls){
    const W=1000,H=270,pl=56,pr=16,pt=14,pb=48;
    const maxN = cdf.length-1, minN = Math.min(freePulls, maxN);
    const xs = n => pl + (n/maxN)*(W-pl-pr), ys = v => pt + (1-v)*(H-pt-pb);
    let svg = '<svg viewBox="0 0 '+W+' '+H+'" width="100%" role="img" aria-label="Chance nach Diamanten">';
    for(const v of [0,.25,.5,.75,1]){ svg += '<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+ys(v)+'" y2="'+ys(v)+_t('" stroke="#34343f"/><text x="')+(pl-8)+'" y="'+(ys(v)+4)+'" text-anchor="end">'+(v*100)+' %</text>'; }
    for(let k=0;k<=6;k++){ const n=Math.round(maxN*k/6); const dia=Math.max(0,n-(G.tickets|0))*PULL_COST; svg += '<text x="'+xs(n)+'" y="'+(H-pb+18)+'" text-anchor="'+(k===0?'start':k===6?'end':'middle')+'">'+nf.format(dia)+'</text>'; }
    svg += '<text x="'+((W+pl)/2)+'" y="'+(H-4)+_t('" text-anchor="middle">ausgegebene Diamanten</text>');
    if(freePulls>0) svg += '<rect x="'+pl+'" y="'+pt+'" width="'+(xs(minN)-pl)+'" height="'+(H-pt-pb)+_t('" fill="rgba(106,61,240,.14)"/><text x="')+(pl+6)+'" y="'+(pt+14)+_t('" style="fill:#b9a6ff">mit Tickets/Diamanten, die du schon hast</text>');
    let d='M'+xs(0)+' '+ys(cdf[0]);
    for(let n=1;n<=maxN;n++) d+=' L'+xs(n)+' '+ys(cdf[n]);
    svg += '<path d="'+d+' L'+xs(maxN)+' '+ys(0)+' L'+xs(0)+' '+ys(0)+_t(' Z" fill="rgba(70,224,220,.10)"/><path d="')+d+'" fill="none" stroke="#46e0dc" stroke-width="2.5"/>';
    svg += '</svg>';
    $('gChart').innerHTML = svg;
  }

  // ---------- Ausgabe ----------
  function update(){
    save();
    { const el = document.getElementById('tab-gacha'); if(el && el.hidden) return; } // unsichtbar: nicht rechnen; beim Öffnen von #gacha ruft HFHGacha.refresh() update() erneut auf
    const c = CARDS.find(x=>x[0]===Number(G.card)); if(!c) return;
    renderPicker();
    renderInfo(c);
    const kind = kindOf(c), it = ITEMS[kind];
    $('gTkLbl').textContent = _t(it.ticket);
    $('gMilkLbl').textContent = _t(it.milk);
    $('gVouchLbl').textContent = _t(it.vouch);
    $('gTickets').value = G.tk[kind]||0; $('gMilk').value = G.milk[kind]||0; $('gVouch').value = G.vouch[kind]||0;
    const want = Math.max(1, Math.min(20, G.copies|0 || 1));
    const ownedCopies = Math.max(0, G.owned|0);
    const milks = Math.max(0, G.milk[kind]|0) + Math.floor(Math.max(0, G.vouch[kind]|0)/20);
    // Milch ersetzt Kopien, aber die Karte selbst (erste Kopie) muss gezogen werden
    const pullCopies = Math.max(ownedCopies>0 ? 0 : 1, want - ownedCopies - milks);
    const milkUsed = Math.max(0, Math.min(milks, want - ownedCopies - pullCopies));
    const {d, isFeat, m} = distribution(c, pullCopies);
    const copies = want;
    const cdf = []; let acc=0, mean=0; d.forEach((p,i)=>{acc+=p; cdf.push(acc); mean+=p*i;});
    const med = quantile(cdf,.5), p90 = quantile(cdf,.9), worst = cdf.length-1;
    const tickets = Math.min(1e9, Math.max(0, Math.floor(Number(G.tk[kind])||0)));
    const DS = window.HFHDia && window.HFHDia.state();
    const cap = v => { v = Number(v); return v !== v ? 0 : Math.min(1e9, Math.max(0, v)); };   // leer/negativ = 0, höchstens 1 Mrd.
    const owned = cap(G.dia===null || G.dia==='' ? (DS?DS.cur:0) : G.dia);
    const freePulls = tickets + Math.floor(owned/PULL_COST);
    const diaFor = n => Math.max(0, n - tickets) * PULL_COST;
    const chanceNow = freePulls>=cdf.length ? 1 : (freePulls>0 ? cdf[freePulls] : 0);
    const kop = copies===1 ? '' : ' ('+copies+_t(' Kopien)');

    if(pullCopies===0){
      $('gOut').innerHTML = _t('<div class="result">Nichts zu ziehen 🎉</div><div class="hint">Deine Kopien und deine Milch reichen schon.</div>');
      $('gStats').innerHTML = ''; $('gWhen').innerHTML = ''; $('gChart').innerHTML = '';
      $('gDiaNote').textContent = '';
      return;
    }
    $('gOut').innerHTML = _t('<div class="hint">Im Schnitt brauchst du für ')+c[1]+kop+'</div>'+
      '<div class="result"><span class="gem"></span>'+nf.format(Math.round(diaFor(mean)/10)*10)+'</div>'+
      '<div class="hint">≈ '+nf.format(Math.round(mean))+_t(' Züge')+(tickets?_t(' · davon ')+nf.format(tickets)+_t(' mit Tickets'):'')+(milkUsed?' · '+nf.format(milkUsed)+_t(' Kopien über Milch'):'')+_t(' · 1 Zug = ')+PULL_COST+_t(' Diamanten</div>');
    const tile = (k,v,dd)=>'<div class="stat"><span>'+k+'</span><b>'+v+'</b><span style="text-transform:none;letter-spacing:0;font-weight:400">'+dd+'</span></div>';
    $('gStats').innerHTML =
      tile(_t('Glück (50 %)'), nf.format(diaFor(med)), nf.format(med)+_t(' Züge')) +
      tile(_t('Pech (90 %)'), nf.format(diaFor(p90)), nf.format(p90)+_t(' Züge')) +
      tile(_t('Garantie'), nf.format(diaFor(worst)), nf.format(worst)+_t(' Züge')) +
      tile(_t('Chance jetzt'), pf.format(chanceNow*100)+' %', _t('mit ')+nf.format(owned)+_t(' Dia. + ')+nf.format(tickets)+_t(' Tickets'));

    // wann reicht es? (mit Einnahmen aus dem Diamanten-Rechner)
    let when = '';
    if(window.HFHDia){
      const items = [[_t('im Schnitt'), diaFor(mean)], [_t('für 90 % Sicherheit'), diaFor(p90)], [_t('für die Garantie'), diaFor(worst)]].map(([t,need])=>{
        if(owned>=need) return '<b>'+t+_t('</b>: hast du schon');
        const dt = window.HFHDia.dateFor(need - owned + (DS?cap(DS.cur):0));
        return '<b>'+t+'</b>: '+(dt? df.format(dt) : _t('nicht in Sicht'));
      });
      when = _t('Mit deinen Einnahmen aus dem <a href="#diamanten" style="color:var(--accent)">Diamanten-Rechner</a> hast du genug ')+items.join(' · ')+'.';
    }
    $('gWhen').innerHTML = when;
    $('gDiaNote').textContent = (G.dia===null||G.dia==='') ? _t('Diamanten werden aus dem Diamanten-Rechner übernommen.') : '';

    drawChart(cdf, freePulls);

    const r = isFeat
      ? '<p>'+c[1]+_t(' ist eine <b>')+c[2]+_t('-Karte</b> und kommt über ein eigenes ')+c[2]+_t('-Banner (1 Zug = 1 Ticket = ')+PULL_COST+_t(' Diamanten, 10er-Zug = ')+nf.format(PULL_COST*10)+').</p>'+
        _t('<ul class="hint" style="margin:6px 0 0;padding-left:18px"><li>Chance pro Zug: <b>0,1 %</b></li><li>Ab Zug 91 steigt die Chance mit jedem Zug um <b>0,32 %</b></li><li>Spätestens bei Zug <b>140</b> ist die Karte sicher</li><li>Nach einem Treffer beginnt die Zählung neu. Das Spiel selbst nennt eine Gesamtchance von 0,992 % (≈ 101 Züge im Schnitt).</li></ul>')
      : '<p>'+c[1]+_t(' ist eine <b>SSR-Karte</b>. Am günstigsten ziehst du sie im <b>SSR-Wunsch-Banner</b> mit Standard-Tickets (')+PULL_COST+_t(' Diamanten pro Zug).</p>')+
        _t('<ul class="hint" style="margin:6px 0 0;padding-left:18px"><li>SSR-Chance pro Zug: <b>1 %</b>, ab Zug 61 je Zug <b>+3,7 %</b>, spätestens bei Zug <b>80</b> ein SSR</li><li>Jedes SSR ist zu <b>50 %</b> deine Wunschkarte</li><li>Nach 2 verlorenen 50/50 ist das nächste SSR sicher deine Wunschkarte</li></ul>');
    $('gRules').innerHTML = r + _t('<p class="note">Werte aus den Spieldateien (cardlotteryconfig, cumulativeruleconfig, currencyexchange), globaler Client, Stand 12.11.2026. Ob die Pity in das nächste Banner mitgenommen wird, steht nicht in den Dateien – trag sie bei Bedarf selbst ein.</p>');
  }

  function bind(){
    $('gCopies').value = G.copies; $('gPity').value = G.pity; $('gOwned').value = G.owned; $('gLost').checked = !!G.lost;
    $('gDia').value = G.dia===null ? '' : G.dia;
    $('gDia').placeholder = _t('aus Diamanten-Rechner');
    $('gLost').parentElement.lastChild.textContent = _t(' Beim letzten SSR die 50/50 verloren');
    $('gSearch').addEventListener('input', ()=>{ fillSelect(); update(); });
    $('gCard').addEventListener('change', ()=>{ G.card = Number($('gCard').value); G.pity = 0; $('gPity').value = 0; update(); });
    [['gCopies','copies'],['gPity','pity'],['gOwned','owned']].forEach(([id,k])=>$(id).addEventListener('input',()=>{ G[k]=Number($(id).value)||0; update(); }));
    [['gTickets','tk'],['gMilk','milk'],['gVouch','vouch']].forEach(([id,k])=>$(id).addEventListener('input',()=>{ const c = CARDS.find(x=>x[0]===Number(G.card)); if(!c) return; G[k][kindOf(c)] = Math.max(0, Number($(id).value)||0); update(); }));
    $('gDia').addEventListener('input',()=>{ G.dia = $('gDia').value==='' ? null : Number($('gDia').value); update(); });
    $('gLost').addEventListener('change',()=>{ G.lost=$('gLost').checked; update(); });
  }

  window.HFHGacha = { refresh: ()=>{ if($('gCard')) update(); } };
  window.HFHGachaRe = ()=>{ fillSelect(); update(); $('gDia').placeholder = _t('aus Diamanten-Rechner'); $('gLost').parentElement.lastChild.textContent = _t(' Beim letzten SSR die 50/50 verloren'); };
  fillSelect(); bind(); bindPicker(); update();
})();
/* Feste Texte der Rechner beim Sprachwechsel, Gacha-Aktualisierung beim Wechsel */
(function(){
  const STAT = [];
  for (const id of ["tab-diamanten", "tab-gacha"]) {
    const root = document.getElementById(id);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let nd;
    while ((nd = w.nextNode())) { const k = nd.nodeValue.trim(); if (k && HFH_TR[k]) STAT.push([nd, nd.nodeValue, k]); }
    root.querySelectorAll("[placeholder],[title],[aria-label]").forEach((el) => {
      for (const at of ["placeholder", "title", "aria-label"]) { const v = el.getAttribute(at); if (v && HFH_TR[v]) STAT.push([el, at, v]); }
    });
  }
  function applyStatic(){ for (const [nd, a, k] of STAT) { if (nd.nodeType === 3) nd.nodeValue = a.replace(k, _t(k)); else nd.setAttribute(a, _t(k)); } }
  function relang(){ applyStatic(); if (window.HFHDiaRe) HFHDiaRe(); if (window.HFHGachaRe) HFHGachaRe(); }
  relang(); document.addEventListener("click",(e)=>{ if(e.target.closest("[data-lang]")) relang(); });
  function g(){ if(location.hash==="#gacha"&&window.HFHGacha) window.HFHGacha.refresh(); }
  addEventListener("hashchange",g); g();
})();
