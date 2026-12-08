# GoofyTrack

Jeu de course pour Windows et macOS, né de [PolyTrack](https://www.kodub.com) 0.6.3. Tout tient dans ce dossier : le jeu (`GoofyTrack.exe`, ou `GoofyTrack.app` sur Mac), tous ses fichiers et son lanceur, qui l'installe et le met à jour.

> GoofyTrack part des fichiers de PolyTrack 0.6.3, distribués ici avec l'accord de Kodub ([`sources/game/`](sources/game/)). Ils sont dans le dossier : la première installation ne télécharge que le moteur de l'application (Electron, depuis GitHub). Pas besoin d'installer PolyTrack.

**Version actuelle : 2.31** 
Le détail de chaque version est dans les [patch notes](sources/PATCHNOTES.md).

![Menu principal](sources/docs/menu.jpg)

## Ce que ça change

**Voiture**
- Nouvelles Carrosseries de F1, et la **Laguna GT de Dash** (mythique, avec son motif blanc et ses jantes Laguna GT Monaco GP) : une vraie voiture de route, posée sur les mêmes roues et la même hitbox que les F1, qui prend tous les motifs, ailerons et jantes
- Nouvelles personnalisations : 16 livrées redessinées pour la nouvelle carrosserie

![Garage](sources/docs/garage.jpg)

**Interface « Apex »**
- Interfaces améliorées ; depuis la 2.30, le style « Pit Wall TV » de la maquette Figma sur tous les écrans (polices Barlow, angles nets), un accueil en liste avec une colonne tournoi / amis / musique (`apex-home.js`) et un HUD de course façon télé
- **Marché** (2.30) : les joueurs se vendent leurs pièces de coffre en Goofy Coins, 5 % de frais ; onglet Marché de la Boutique (`apex-economy.js`, `server/market.js`)
- Les couleurs, rayons et ombres sont des variables en tête de `apex-theme.css`.

**Graphismes**
- Ombres plus douces et un peu plus marquées.
- Ciel plus profond avec un halo autour du soleil, nuages plus lumineux.
- Pièces de piste ombrées en lissé : virages, pentes, loopings, barrières et piliers n'ont plus de facettes visibles. Seul l'ombrage change, calculé une fois au chargement ; la géométrie, qui sert aussi aux collisions, reste identique.
- Ambiances au choix depuis l'écran d'accueil (jour, heure dorée, crépuscule, couvert) : seules les couleurs du ciel et de la lumière changent, sans coût en performance.
- Montagnes redessinées : relief plus fin, chaîne lointaine, roche, neige, forêts de sapins ou rochers selon l'environnement (`apex-scenery.js`).
- Ces changements ne touchent ni les voitures ni la physique. Les réglages sont en tête de `apex-gfx.js` et `apex-scenery.js`.

**Aides au pilotage** (solo et multijoueur)
- Mini-carte : le tracé de la piste, votre voiture en flèche et, dans une room, les autres joueurs en points. La touche M (réglable dans Paramètres > Contrôles) l'affiche ou la masque.
- Les touches portent le nom de celles de votre clavier : en AZERTY, on accélère avec Z et on tourne avec Q et D.
- Le bouton **Paramètres** de la barre en haut à gauche ouvre les réglages pendant une partie, en solo comme dans une room : touches, graphismes, son, sans quitter la piste.
- Écart en direct : pendant le tour, votre avance ou votre retard sur votre meilleur tour de la session, mesuré en continu le long de la piste et pas seulement aux points de contrôle.

**Multijoueur**
- Liste des rooms : l'écran Multijoueur affiche les rooms ouvertes (hôte, piste, mode, joueurs) ; un clic sur « Rejoindre » suffit, sans code. Le code d'invitation reste possible en dessous, et l'hôte peut garder sa room hors de la liste.
- Tableau des 5 meilleurs temps de la room, affiché pendant la course.
- Fantôme du meilleur tour vu dans la room, rejoué à côté de vous.
- **Mode spectateur** : « Regarder » sur le tableau de la room (ou dans la liste des rooms, à côté de « Rejoindre ») gare votre voiture, la cache aux autres et met la caméra sur un autre pilote. ← → (ou Q D) change de pilote, C change de vue (poursuite, large, embarquée, TV), F passe en caméra libre. Un spectateur ne prend pas de place sur la grille d'une course, ne bloque pas son départ ni son arrivée et n'a pas de collisions. « Reprendre le volant » le remet en piste ([`apex-spectate.js`](sources/apex-spectate.js)).
- **Caméra libre** (spectateur et replays) : Z Q S D ou les flèches pour avancer, E et A pour monter et descendre, Maj pour aller vite, la molette règle la vitesse, cliquer-glisser pour regarder. Dans le visionneur de replays, F (ou le bouton en haut) l'active et F ou Échap en sort.
- Les rooms passent par le serveur GoofyTrack (voir plus bas) : un code d'invitation reste valable tant que l'hôte est dans la room, et seuls les joueurs qui ont exactement le même build du mod peuvent la rejoindre.

**Environnement Riviera**
- Un quatrième environnement, à côté d'Été, Hiver et Désert, à choisir dans l'éditeur (Réglages de la piste > Environnement) : la côte méditerranéenne de Monaco GP pour n'importe quelle piste.

**Circuits**
- Une catégorie « Circuits », en tête des pistes officielles, avec Killer Loop et **Monaco GP** : le vrai tracé du Grand Prix de Monaco, à l'échelle (3,3 km, 35 m de dénivelé), au milieu de la principauté en low poly.
- **Montbéliard** : la boucle des boulevards autour de la vieille ville (1,8 km), sur le vrai plan du centre : chaque bâtiment est à sa place, avec le château des ducs de Wurtemberg sur son rocher, le temple Saint-Martin, les halles, la gare, l'Allan et le canal.
- **Spa-Francorchamps** : le circuit du Grand Prix de Belgique à l'échelle (7 km), avec son vrai relief : la descente vers l'Eau Rouge, le Raidillon, la montée de Kemmel jusqu'aux Combes, 100 m plus haut que Stavelot. Forêts des Ardennes, stands et tribunes à leur place.
- **Strasbourg** : le tour des quais de la Grande Île (4 km), l'Ill tout autour, la cathédrale et sa flèche de 142 m au milieu, les Ponts Couverts et leurs tours, la place de la République.
- **Dijon** : le tour des boulevards de la vieille ville (4,4 km) : place Darcy et la porte Guillaume, la République, le boulevard Carnot ; au centre, le palais des Ducs et la tour Philippe le Bon, Saint-Bénigne et son toit de tuiles vernissées.
- **Forest Speedway** : un circuit de Grand Prix imaginaire dans une vallée boisée au pied des montagnes (3,1 km, un peu plus d'une minute au tour), dans l'esprit de Trial Mountain : un tracé en 8 qui repasse sur un pont au-dessus de sa propre route, des esses serrés, une montée en lacets à flanc de montagne entre des parois de roche, un tunnel sous le sommet, puis la descente vers le pont. Une ligne droite avec une grille de départ peinte (16 cases, où le mode Course place les voitures) et une voie des stands, fermée par un mur invisible sauf pendant les tournois endurance. Une route de 18 m de large pour doubler, des barrières en retrait : de l'herbe qui freine un peu et des bacs à graviers qui freinent beaucoup. Le sol est solide jusqu'à la forêt : une voiture qui passe par-dessus une barrière retombe sur l'herbe. Stands (garages aux couleurs des équipes, muret des stands), tour de contrôle, tribunes, sapins, rochers et un lac. Sur Forest Speedway et Monaco GP, la voiture apparaît posée sur la route au départ au lieu d'y retomber.
- **Goofy Coaster** : un grand huit de 3,7 km dessiné dans le vide, pour s'amuser : grande descente, looping, sauts, virage relevé à 72°, tire-bouchon, vagues et dos de chameau.
- Ces pistes ont leur propre classement en ligne, partagé entre tous les joueurs du mod et tenu par le serveur GoofyTrack : records, position, fantômes et replays comme sur les pistes officielles.

**Profil et compte GoofyTrack**
- Badge de profil en haut à gauche du menu principal : votre voiture (redessinée à chaque changement de livrée), votre drapeau, votre pseudo et l'état du compte. Un clic ouvre la carte du profil : pistes bouclées, meilleure place en ligne sur les circuits du mod, tournois joués et gagnés, pistes perso, garage. C'est là qu'on change de pseudo, de drapeau et de badges (« Modifier le profil », sans quitter l'accueil : le jeu expose ses profils à `apex-account.js` par `window.GoofyGame`) et de profil (« Changer de profil », import compris). Badges : jusqu'à deux à côté du pseudo, « creator » (`CREATOR_IDS`), « vip » (`VIP_IDS`, des numéros de joueurs ou des noms de connexion, `2,3,befasel,teknah` par défaut) et les badges comptés (distance, temps, vitesse). Depuis la 2.26, le podium d'un circuit du mod n'est plus un badge : il débloque les cadres bronze, argent et or. Le serveur sait qui possède quoi (`server/accounts.js`) ; il retire au démarrage les records listés dans `PURGED_RECORDS` (`nom:ms`, les anciens records de « Julio » par défaut, `server/records.js`).
- Garage : il ne s'occupe que de la voiture. Le bouton « Livrées » garde trois designs par profil : choisir une livrée la met sur la voiture, « Enregistrer » y garde les modifications, les deux autres sont garées à côté (`apex-livery.js`). Chaque motif, jante, échappement, aileron et carrosserie a un nom et une rareté (Commun gris, Rare vert, Très rare bleu, Épique violet, Légendaire jaune, Mythique rouge, Icône bleu-vert) qui fait le cadre de sa tuile, les plus rares en bas de la liste (`apex-rarity.js`). Les Icônes (de vrais designs de F1, comme la McLaren MP4/7A 1992) gardent leurs couleurs et ne se choisissent qu'une fois débloquées : le serveur dit qui les possède (`UNLOCKS`, `server/accounts.js`) ; les motifs 16 et suivants (Monaco GP Edition, les éditions des circuits, Goofy Signature…) sont ceux du mod (`build_patterns.js`, ajoutés à la liste du jeu par `patch_bundle.js`, dans un ordre à ne jamais changer).
- Depuis cette carte, avec un pseudo et un mot de passe, vos profils, records et fantômes, pistes perso et réglages vous suivent sur chaque PC où vous vous connectez.
- Chaque compte a un numéro de joueur (#0001, #0002…). Onglet **Amis** : ajoutez vos amis par leur numéro, voyez qui est en ligne, et rejoignez en un clic la room où se trouve un ami, qu'il l'héberge ou qu'il l'ait rejointe.
- Sur la page d'une map, le nom du créateur ouvre sa fiche de joueur quand un compte porte ce nom : stats, meilleure place, circuits créés, ajout en ami.
- La sauvegarde est fusionnée à la connexion (le meilleur temps de chaque piste est gardé), puis synchronisée toute seule. Elle est chiffrée avec votre mot de passe : le serveur ne peut pas la lire, et un mot de passe oublié ne se réinitialise pas. Détails dans les [patch notes V2.13](sources/PATCHNOTES.md) et dans [Comptes](#comptes).

**Collisions entre voitures**
- Dans une room « Course », les voitures sont solides les unes pour les autres, en permanence : essais libres, qualifications, tour de formation et course. On se pousse, on se bloque, un choc à l'arrière propulse la voiture de devant, un choc de côté fait tourner.
- « Collisions activées » s'affiche sous le classement de la room. Pas de collisions dans les rooms Casual et Compétitif.
- Détails et limites dans les patch notes [V2.4](sources/PATCHNOTES.md#v24--collisions-entre-voitures) et dans les [limites connues](#limites-connues).

**Mode course**

Sur l'écran « Héberger », un troisième mode **Course** s'ajoute à Casual et Competitive, avec ses options : nombre de tours (1 à 20), qualifications et tour de formation. L'hôte peut encore les changer dans la room, entre deux courses. Une course enchaîne :

1. **Entraînement** : chacun roule librement, le tableau affiche les 5 meilleurs temps.
2. **Qualifications** (optionnel) : tours chronométrés libres depuis le départ, le meilleur de chacun compte. L'hôte passe à la suite quand il veut.
3. **Tour de formation** (optionnel) : un tour non chronométré depuis la grille. La course part quand tout le monde l'a bouclé (ou quand l'hôte la lance).
4. **Course** : grille dans l'ordre des qualifications (ou des temps de la room), où chaque voiture part réellement de son emplacement, cinq feux rouges, puis N tours. Le tableau donne le classement en direct (tour en cours, écarts) et un bandeau affiche votre tour et votre dernier temps au tour.
5. **Résultats** : classement final, puis retour à l'entraînement.

Les courses en plusieurs tours demandent un **circuit** : une piste dont la ligne d'arrivée est posée juste derrière le départ (à moins de 50 m), avec ses checkpoints sur le tour. Sur une piste qui ne boucle pas, la course se fait en un seul tour. Le mod ajoute une catégorie **Circuits** en tête des pistes officielles, avec le circuit « Killer Loop », un rectangle en route large ([`tracks/killer_loop.track`](sources/tracks/killer_loop.track), généré par [`tracks/make_loop_track.js`](sources/tracks/make_loop_track.js)). Les pistes du mod sont déclarées dans [`tracks/index.js`](sources/tracks/index.js) ; le classement en ligne du jeu ne les connaît pas, leurs records vont donc au [serveur GoofyTrack](#classements-des-circuits-du-mod).

![Départ d'une course](sources/docs/race.jpg)

**Tournois**

L'onglet **Tournois** de la sélection des pistes (à la place de l'ancien onglet Communauté) et le format des rooms Course proposent trois formes de tournoi. Gagner un tournoi compte +1 dans « Tournois gagnés » sur la carte de joueur.

- **Tournoi chrono** (onglet Tournois) : un joueur choisit une piste (officielle ou du mod) et une durée de 10 minutes à 3 jours, il devient l'hôte et peut le terminer plus tôt. Chaque tour bouclé sur la piste pendant ce temps est envoyé au serveur GoofyTrack, en solo comme en room (pas les tours d'une course, partis de la grille). Le meilleur temps à la fin gagne. Le jeu du vainqueur compte la victoire dès qu'il voit le résultat ([`apex-tournament.js`](sources/apex-tournament.js), [`server/tournaments.js`](sources/server/tournaments.js)).
- **Tournoi course** (Héberger > Course > format « Tournoi course ») : nombre de tours, tour de formation (l'hôte peut lancer la course avant que tout le monde l'ait bouclé), qualifications en **2 tentatives chronométrées** par pilote, sinon grille tirée au sort. Le premier arrivé gagne le tournoi.
- **Tournoi endurance** (format « Endurance ») : une course de 15 à 20 minutes. Avant le départ, chacun choisit sa stratégie : **grand réservoir** (110 L, moteur bridé), **petit réservoir** (55 L, moteur à fond) ou **freins et pneus** (80 L, freins qui ne faiblissent pas, pneus qui s'usent beaucoup moins). L'accélérateur consomme l'essence, la distance, les freinages et les virages usent les pneus (la voiture tourne et freine moins bien). La voie des stands est ouverte : s'y arrêter remplit le réservoir, y rester 4 secondes change les pneus, limiteur à 80 km/h. Réservoir vide : la voiture se traîne jusqu'aux stands. Quand le temps est écoulé, chaque voiture termine en repassant la ligne ; le plus de tours gagne ([`apex-endurance.js`](sources/apex-endurance.js)).
- Les tournois course et endurance demandent un circuit avec une vraie grille de départ et des stands : pour l'instant seul **Forest Speedway** (`TOURNAMENT_CIRCUITS` dans [`apex-room.js`](sources/apex-room.js)). Pour en ajouter un : une grille peinte (`PAINTED_GRIDS`), la position de sa voie des stands, et une seconde pièce de route sans le mur des stands (`openRoad` dans [`tools/circuits.js`](sources/tools/circuits.js), sa somme de contrôle dans `tracks/<circuit>/checksums.json`).

## Patch notes

Le détail de chaque version est dans [PATCHNOTES.md](sources/PATCHNOTES.md), et dans le jeu avec le bouton **Patch notes** du menu principal.

## Installation

Il faut une connexion internet pour la première installation (Electron, environ 130 Mo). Pas besoin de PolyTrack, ni d'installer Node.js : les scripts du jeu tournent avec [Node.js](https://nodejs.org), et si le PC n'en a pas (version 18 ou plus récente), le lanceur télécharge sa propre copie de Node.js depuis nodejs.org (environ 30 Mo, vérifiée avec les sommes SHA-256 de la release) dans `sources/runtime/`. Rien n'est installé sur le système.

1. Téléchargez le code de la dernière release (ou `git clone https://github.com/galmichedany7-jpg/goofytrackv1.git GoofyTrack`).
2. Ouvrez **`GoofyTrack Launcher.exe`** et cliquez sur **Installer** : le jeu se télécharge et se construit tout seul.
3. Cliquez sur **Jouer** (ou lancez `GoofyTrack.exe`).

En ligne de commande : `node sources/build.js`.

### Le lanceur

`GoofyTrack Launcher.exe` affiche la version installée et la dernière release publiée sur GitHub (le dépôt est public : ni compte ni token), et propose selon le cas :

- **Installer** : la première fois, télécharge le jeu dans le dossier GoofyTrack et le construit ;
- **Mettre à jour** : quand une nouvelle release est publiée, la télécharge et reconstruit le jeu ;
- **Reconstruire** : reconstruit le jeu à partir du code de `sources/` (après une modification) ;
- **Jouer** : lance `GoofyTrack.exe`.

Il ne fait que lancer `sources/update.js` et `sources/build.js` avec Node.js, et affiche leur journal. Son code est [`sources/launcher/Launcher.cs`](sources/launcher/Launcher.cs) ; après l'avoir modifié, recompilez-le avec `node sources/launcher/build_launcher.js` (le compilateur C# fourni avec Windows suffit) et commitez l'exe.

### Sur Mac

Il faut internet pour la première installation. Pas besoin de PolyTrack ni de Node.js : si le Mac n'en a pas, le lanceur télécharge sa propre copie de Node.js dans `sources/runtime/`.

1. Téléchargez le code de la dernière release et décompressez-le.
2. Double-cliquez sur **`GoofyTrack Launcher.command`** : il s'ouvre dans le Terminal et affiche le même menu que le lanceur Windows (Installer, Mettre à jour, Reconstruire, Jouer), à choisir en tapant son numéro.
   - **Rien ne s'ouvre, ou macOS dit que vous n'avez pas l'autorisation / qu'il ne peut pas vérifier le fichier** (fréquent avec un ZIP fait sur Windows, et depuis macOS 15 le clic droit > Ouvrir ne suffit plus) : ouvrez l'app **Terminal**, tapez `bash ` (avec l'espace), glissez `GoofyTrack Launcher.command` dans la fenêtre, puis appuyez sur Entrée. Le menu s'ouvre de la même façon.
   - Pour que le double-clic remarche ensuite, une fois dans le Terminal : `chmod +x ` puis glissez le fichier, Entrée. Si macOS bloque encore le double-clic, allez dans **Réglages Système > Confidentialité et sécurité** et cliquez **Ouvrir quand même** en bas de la page.
   - Le plus simple reste de cloner le dépôt avec git (`git clone https://github.com/galmichedany7-jpg/goofytrackv1.git GoofyTrack`) : le lanceur y garde ses droits.
3. **Installer** télécharge le moteur de l'application (Electron) et construit le jeu.
4. **Jouer** ouvre `GoofyTrack.app`, qui est dans le dossier GoofyTrack. Vous pouvez aussi l'ouvrir vous-même ou la mettre dans le Dock.

L'application (Electron) devient `GoofyTrack.app`, avec le nom et l'icône de GoofyTrack. Modifier une app casse sa signature, que macOS vérifie à l'ouverture : à la fin de chaque build, `GoofyTrack.app` est donc signée à nouveau, pour votre Mac seulement (`codesign --sign -`), et la marque « téléchargé depuis Internet » est retirée. Il ne faut ni compte développeur Apple, ni rien installer d'autre.

Le menu est [`sources/launcher/menu.js`](sources/launcher/menu.js), que `GoofyTrack Launcher.command` lance avec Node.js. En ligne de commande : `node sources/build.js`.

### Le dossier GoofyTrack

Dans l'explorateur (ou le Finder), on ne voit que deux choses :

| | |
|---|---|
| `GoofyTrack.exe` (Mac : `GoofyTrack.app`) | Le jeu |
| `GoofyTrack Launcher.exe` (Mac : `GoofyTrack Launcher.command`) | Installe, met à jour et reconstruit le jeu |

Le reste est masqué (attribut « caché » de Windows, ou de macOS avec `chflags hidden`, comme `.git`), y compris le lanceur de l'autre système, par [`sources/layout.js`](sources/layout.js) à chaque build : `sources/`, qui contient tout le code du mod, ses pistes, son serveur et ses outils (pour l'ouvrir, tapez `sources` au bout du chemin dans la barre d'adresse de l'explorateur, ou cochez **Affichage > Afficher > Éléments masqués**), les fichiers du jeu, qui doivent rester à côté de `GoofyTrack.exe` (`*.dll`, `*.pak`, `locales/`, `resources/`…), et quelques fichiers qui doivent être en haut du dépôt (`README.md`, `LICENSE`, `.gitignore`, `render.yaml`). Restent aussi, masqués, `build.js` et `config.js` : ils relaient vers `sources/` pour l'updater de la 2.17 et des versions précédentes, qui lit la version dans `./config.js` puis lance `./build.js` (le build les tient à jour, puis retire les fichiers de l'ancienne organisation).

Les fichiers du jeu sont dans [`sources/game/`](sources/game/) : ceux de PolyTrack 0.6.3 (code, sons, modèles, pistes, images), avec les textes affichés renommés en GoofyTrack et le moteur physique appelé `goofytrack_physics`. Les préfixes des codes de piste (`PolyTrack1`, `PolyTrack2`) restent, pour que les pistes exportées se chargent toujours. [`build.js`](sources/build.js) les copie dans `resources/app`, puis y applique le mod.

La première fois, seul le moteur de l'application est téléchargé dans le dossier GoofyTrack (fichiers ignorés par git), par [`goofytrack_core.js`](sources/goofytrack_core.js) :  [Electron](https://www.electronjs.org) 39.1.1, le moteur libre (licence MIT) de l'application, depuis sa release officielle sur GitHub, vérifiée avec ses sommes SHA-256. `electron.exe` devient `GoofyTrack.exe`, avec l'icône et le nom de GoofyTrack. Les installations jusqu'à la 2.28 partaient d'une archive `resources/app.asar.original` : le build la supprime.

Le dossier de l'application ([`sources/electron/`](sources/electron/main.js)) est le nôtre : fenêtre, plein écran (F11, Alt+Entrée), liens vers kodub.com ouverts dans le navigateur. L'application s'appelle « GoofyTrack » et garde ses sauvegardes (temps, pistes, réglages) dans son propre dossier, `%APPDATA%\GoofyTrack` (Mac : `~/Library/Application Support/GoofyTrack`). Au premier lancement, celles de `%APPDATA%\PolyTrack` (installations jusqu'à la 2.28) y sont copiées ; le dossier de PolyTrack n'est pas modifié.

L'archive d'origine du jeu est gardée sous le nom `resources/app.asar.original` et décompressée dans `resources/app`, que le jeu charge à la place. Relancer le build reconstruit tout à partir de l'archive d'origine : c'est aussi ce qu'il faut faire après avoir modifié le code (jeu fermé).

Pour désinstaller, supprimez le dossier.

### Mises à jour automatiques

Le jeu aussi : au lancement, `GoofyTrack.exe` demande à GitHub la dernière release et, si elle est plus récente que la version installée, une fenêtre propose de quitter le jeu et d'ouvrir GoofyTrack Launcher pour continuer à enregistrer sa progression et jouer en multijoueur (ou de jouer quand même). Sans internet, rien ne s'affiche ([`apex-update.js`](sources/apex-update.js)).

Le lanceur vérifie à chaque ouverture si une nouvelle release est publiée. En ligne de commande :

```bash
node sources/update.js [--check] [--status] [--play] [--force]
```

- Dossier cloné avec git : `git pull` (les derniers commits) avec vos identifiants git, refusé s'il y a des modifications locales.
- Dossier téléchargé en ZIP : le code de la dernière release est copié par-dessus le dossier. Le dépôt est public : aucun token n'est demandé.
- Sans connexion, le jeu se lance quand même (`--play`).
- Venant d'une version où le mod était installé dans le dossier de PolyTrack : la mise à jour installe le jeu dans le dossier GoofyTrack la première fois, sans rien reprendre au dossier de PolyTrack.

Pour les releases : le tag doit être `V` + `MOD_VERSION` de `sources/config.js` (`V2.7` pour `2.7`), c'est lui qui est comparé à la version installée. Lancez le build après avoir changé `MOD_VERSION` et avant de commiter : il recopie la version dans le relais `config.js` du haut du dossier, que l'updater de la 2.17 et des versions précédentes lit pour savoir s'il doit reconstruire le jeu.

## Compatibilité en ligne

- **Classements** : tous les classements, pistes officielles comprises, sont tenus par le serveur GoofyTrack. Le jeu n'envoie plus rien aux serveurs de PolyTrack, et les records faits avant la 2.29 sur les pistes officielles restent sur le classement de PolyTrack. Les temps faits pendant une course (qualifications, formation, course) ne sont ni enregistrés ni envoyés.
- **Rooms** : le mod n'utilise pas les serveurs de PolyTrack pour le multijoueur. Les joueurs sans le mod (ou avec un autre build) ne peuvent donc pas rejoindre une room GoofyTrack, et un joueur GoofyTrack ne peut pas rejoindre une room du jeu d'origine.
- **Jeu modifié** : le jeu d'origine refuse le multijoueur s'il détecte une physique ou des fichiers modifiés. Le mod lève ce blocage pour ses propres rooms : vous pouvez changer le jeu comme vous voulez, du moment que tous les joueurs installent le même build.

## Serveur multijoueur

La partie elle-même se joue en pair-à-pair (WebRTC entre l'hôte et chaque joueur). Un serveur ne sert qu'à distribuer les codes d'invitation et à mettre en relation l'hôte et les joueurs qui le rejoignent. Le mod utilise le sien, dans [`server/`](sources/server/server.js) : un petit programme Node qui parle le même protocole que celui de PolyTrack.

- **Codes** : six caractères (sans 0/O ni 1/I), valables tant que l'hôte reste connecté. Minuscules, espaces et tirets sont acceptés à la saisie.
- **Liste des rooms** ([`apex-lobby.js`](sources/apex-lobby.js)) : le jeu qui héberge envoie toutes les 3 s, sur sa connexion au serveur, ce que la liste montre de la room (`roomInfo` : hôte, piste, mode, joueurs, phase de course, visible ou non). `GET /rooms?mod=<build>` rend les rooms visibles de ce build ; l'écran Multijoueur l'interroge toutes les 4 s et rejoint une room en remplissant son code à la place du joueur.
- **Build** : à chaque `node sources/build.js`, une empreinte des fichiers du mod est calculée (affichée par le build, et dans l'infobulle de la première ligne en bas du menu). Le serveur refuse un joueur dont l'empreinte diffère de celle de l'hôte, avec un message clair dans le jeu. Après une modification, tout le monde doit donc refaire `node sources/build.js` avec les mêmes fichiers.
- **Adresse** : `SERVER_URL` dans [`config.js`](sources/config.js). La variable d'environnement `GOOFY_SERVER` la remplace le temps d'un build (par exemple `http://localhost:8787/` pour un test local).

### Mettre le serveur en ligne (Render, gratuit)

1. Poussez ce dépôt sur GitHub.
2. Sur [render.com](https://render.com), créez un compte, puis **New > Blueprint** et choisissez le dépôt : le fichier [`render.yaml`](render.yaml) décrit le service (dossier `sources/server/`, offre gratuite).
3. Une fois le service déployé, copiez son adresse (`https://<nom>.onrender.com/`, avec la barre oblique finale) dans `SERVER_URL` de `sources/config.js`, puis relancez `node sources/build.js` chez chaque joueur.

Sur l'offre gratuite, le serveur s'endort après 15 minutes sans connexion et met jusqu'à une minute à se réveiller. Le jeu l'appelle dès son lancement pour qu'il soit prêt quand vous ouvrez le multijoueur. Une room déjà ouverte n'est pas concernée : la connexion de l'hôte le garde éveillé.

### Classements des circuits du mod

Le serveur tient aussi les classements, ceux des pistes du mod comme ceux des pistes officielles ([`server/records.js`](sources/server/records.js)) : un record par joueur et par piste, son meilleur temps, avec le replay. Le jeu les interroge avec les mêmes requêtes que le classement de PolyTrack ; un record ne compte que s'il vient du même joueur que les précédents (signature tirée de son jeton PolyTrack).

Sur l'offre gratuite de Render, le disque est effacé à chaque redémarrage. Pour garder les records, le serveur les écrit dans un **Gist secret** de votre compte GitHub :

1. Sur GitHub, **Settings > Developer settings > Personal access tokens > Tokens (classic) > Generate new token**, en ne cochant que **gist**, sans date d'expiration (ou en pensant à le renouveler).
2. Sur Render, dans le service, **Environment** : ajoutez la variable `GITHUB_TOKEN` avec ce jeton, puis redéployez.

Au démarrage, le serveur retrouve son Gist (« GoofyTrack records », fichier `goofytrack-records.json`) ou le crée. Les records arrivent quelques secondes après le réveil du serveur et sont enregistrés au plus 5 secondes après chaque nouveau temps. Sans `GITHUB_TOKEN`, ils vont dans `server/records.json` (pratique en local). Le serveur ne rejoue pas les tours : comme entre amis, on fait confiance aux temps envoyés.

### Comptes

Le serveur garde aussi la sauvegarde de chaque compte ([`server/accounts.js`](sources/server/accounts.js), côté jeu [`apex-account.js`](sources/apex-account.js)), avec le même `GITHUB_TOKEN`, dans un second Gist secret (« GoofyTrack accounts », un fichier par compte). Sans `GITHUB_TOKEN`, ils vont dans `server/accounts.json`. **Sur Render, sans `GITHUB_TOKEN`, les comptes sont effacés à chaque mise en veille** (la page `/health` dit où ils sont gardés).

- **Mot de passe** : il ne quitte jamais le PC. Le jeu en tire deux clés (PBKDF2, 310 000 tours) : l'une chiffre la sauvegarde (AES-GCM, après compression), l'autre sert à se connecter et le serveur n'en garde qu'une empreinte (scrypt). Le serveur ne stocke donc qu'un bloc illisible, et ne peut pas réinitialiser un mot de passe.
- **Sauvegarde** : une liste d'entrées (profil, record, piste perso, réglage), chacune avec l'heure de sa dernière modification. Une suppression reste dans la liste, pour être reportée sur les autres PC. Deux sauvegardes se fusionnent entrée par entrée : le meilleur temps pour un record, la plus récente pour le reste.
- **Synchronisation** : au lancement, le jeu attend la sauvegarde du compte (8 secondes au plus) avant de lire la sienne. Ensuite, elle est envoyée 4 secondes après chaque changement. Chaque envoi porte le numéro de la version de départ : si un autre PC a envoyé entre-temps, le serveur répond 409 avec la version plus récente, que le jeu fusionne avant de renvoyer.
- **Renommer un compte** : `RENAMED_ACCOUNTS` (`ffff:Dash` par défaut) renomme un compte au démarrage du serveur. Le compte garde son premier nom pour dériver ses clés (le jeu le demande avant de se connecter, `POST /account/keyname`) : même mot de passe, même sauvegarde, même code de secours, et l'ancien nom se connecte encore.
- **Amis** : chaque compte reçoit un numéro public dans l'ordre de création (#0001, #0002…). `RESERVED_IDS` garde des numéros pour certains pseudos (`julio:7777,shyn:1` par défaut : le #7777 reste à Julio et le #0001 à Shyn même si un autre compte est créé avant ; un compte de ce pseudo qui a un autre numéro prend le sien au démarrage du serveur, ses amis suivent), `CREATOR_IDS` (`7777,1` par défaut) donne la coche « créateur ». Le jeu envoie sa présence toutes les 30 s (profil affiché, au menu ou en jeu). Un joueur est en ligne pendant 75 s après la dernière. Le jeu qui héberge une room ajoute la session du compte à l'adresse du serveur multijoueur (`&account=`) : le serveur sait ainsi à qui est la room. Un joueur qui a rejoint une room en donne le code avec sa présence ; il ne compte que tant que la room est ouverte. Le code n'est montré qu'aux amis du joueur. La présence et les rooms restent en mémoire, sans être enregistrées.
- **Fiches de joueur** : avec sa présence, le jeu envoie les stats de la carte de profil (pistes bouclées, circuits du mod, pistes perso) et l'identifiant public du joueur sur les classements. `/account/player?name=` les rend à n'importe qui, avec sa meilleure place sur les classements du serveur. Le nom du créateur d'une map est relié au compte de même nom (les noms de compte sont uniques). L'auteur des circuits du mod est donné dans [`tracks/index.js`](sources/tracks/index.js).
- **Limites** : 10 connexions ratées par pseudo toutes les 15 minutes, 5 créations de compte par adresse et par heure, 10 sessions (PC) par compte, 500 comptes, 8 Mo par sauvegarde, 100 amis et 50 demandes en attente par compte.

### Connexion entre joueurs

Le serveur fournit des serveurs STUN publics (Google, Cloudflare), qui suffisent sur la plupart des connexions domestiques. Si un joueur n'arrive pas à rejoindre (« la connexion a échoué »), son réseau bloque probablement le pair-à-pair direct (certains réseaux 4G, d'entreprise ou d'école) : il faut alors ajouter un serveur TURN. Créez-en un gratuitement (par exemple chez [Metered](https://www.metered.ca/stun-turn) ou Cloudflare Calls), puis renseignez-le sur Render dans la variable d'environnement `ICE_SERVERS`, au format `[{"urls":"turn:...","username":"...","credential":"..."}]`.

### Tester en local

```bash
cd sources/server && npm install && node server.js
```

Dans un autre terminal, construisez une copie du jeu pointée sur ce serveur (`GOOFYTRACK_DIR="C:\chemin\vers\copie" GOOFY_SERVER=http://localhost:8787/ node sources/build.js`, le premier build y télécharge le jeu), servez-la avec `node sources/serve.js "C:\chemin\vers\copie"`, et ouvrez-la deux fois : `http://localhost:8765` et `http://127.0.0.1:8765` (deux adresses différentes donnent deux profils de joueur différents).

## Limites connues

- Collisions : chaque joueur voit les autres avec un léger retard (le temps du réseau), compensé en prolongeant leur trajectoire. Un contact n'est donc pas exactement le même sur les deux écrans, et une voiture qui change brutalement de direction peut être touchée à quelques dizaines de centimètres de l'endroit où elle est dessinée. Les voitures sont testées comme des rectangles vues de dessus : on ne monte pas sur une autre voiture, et deux voitures à plus de 90 cm de hauteur d'écart se croisent sans se toucher.
- Les collisions s'appuient sur l'emplacement des données de la voiture dans la mémoire du moteur physique de la version 0.6.3 ; elles sont vérifiées à chaque utilisation et, si elles ne correspondent pas, les voitures se traversent simplement. Dans la console du jeu, `ApexCollide.debug().physics` indique chaque seconde le nombre de contacts traités et de recherches échouées (`failedScans`).
- Tours multiples : la physique du jeu termine une course dès l'arrivée franchie avec tous les checkpoints. Pendant une course en plusieurs tours, elle reçoit donc la piste avec un checkpoint de plus, hors d'atteinte au-dessus du circuit, et c'est le mod qui compte les tours. Conséquence : à partir du 2e tour, le compteur de checkpoints du jeu reste plein, et « revenir au dernier checkpoint » ramène au dernier checkpoint du tour (et non à celui que vous venez de passer).
- Recommencer pendant une course renvoie sur la grille et remet votre compteur de tours à zéro ; le chrono de course, lui, continue.
- Les temps de course sont mesurés sur l'horloge de chaque joueur depuis l'extinction des feux, à quelques centièmes près selon la latence.
- Le fantôme est reconstruit à partir des positions reçues pendant que vous êtes dans la room (20 par seconde). Un record établi avant votre arrivée n'a pas de fantôme.
- L'aileron avant dépasse la boîte de collision d'origine et peut traverser un mur lors d'un choc frontal.
- La version macOS n'a été vérifiée que par simulation sous Windows (copie de l'app, `Info.plist`, signature) : le premier lancement sur un vrai Mac reste à confirmer.
- Le mod cible exactement la version 0.6.3 : les modifications du code s'appuient sur le code minifié de cette version et le script s'arrête si elles ne s'appliquent pas.

## Organisation du code

Tout est dans `sources/`, sauf `GoofyTrack Launcher.exe` et les fichiers masqués du haut du dossier (voir [Le dossier GoofyTrack](#le-dossier-goofytrack)).

| Fichier | Rôle |
|---|---|
| `build.js` | Construction du jeu |
| `game/` | Les fichiers de base du jeu (issus de PolyTrack 0.6.3), que le build copie puis modifie |
| `goofytrack_core.js`, `electron/` | Première installation : téléchargement d'Electron (GitHub) ; notre application de bureau |
| `setup.js`, `tools/rebrand_exe.ps1` | `GoofyTrack.exe` (ou `GoofyTrack.app`) avec son icône et son nom ; sur Mac, nouvelle signature de l'app après chaque build |
| `update.js` | Mises à jour automatiques |
| `launcher/` | Les lanceurs : `GoofyTrack Launcher.exe` (son code `Launcher.cs` et sa compilation `build_launcher.js`) et, pour Mac, le menu `menu.js` que lance `GoofyTrack Launcher.command` |
| `layout.js` | Le dossier GoofyTrack : fichiers masqués, relais pour les anciens updaters, rangement après la mise à jour depuis la 2.17 |
| `config.js`, `asar.js` | Emplacement du jeu, lecture de l'archive |
| `build_car.js`, `meshlib.js` | Génération procédurale du modèle 3D de la voiture |
| `models/laguna.bin`, `tools/make_laguna.js` | Carrosserie Laguna Coupé : le modèle 3D de la Renault Laguna Coupé 2008 (OBJ) réduit à sa carrosserie, classée par matière (peinture, noir, chrome, vitres, phares, feux), que `build_car.js` cale sur les roues du jeu |
| `build_patterns.js` | Génération des 16 livrées |
| `patch_bundle.js` | Points d'accroche ajoutés au code du jeu |
| `apex-room.js` | Tableau de room, fantôme, mode course et tournois course et endurance |
| `apex-tournament.js` | Onglet Tournois : tournois chrono (liste, création, classement, bandeau en piste, envoi des temps, victoires comptées) |
| `apex-endurance.js` | Tournoi endurance : choix de la stratégie, essence, pneus, arrêts aux stands (page du jeu et moteur physique) |
| `apex-show.js` | Présentation du circuit avant les feux et podium à la fin d'une course |
| `apex-update.js` | Au lancement du jeu, la fenêtre « Mise à jour disponible » quand une release plus récente est publiée (le bouton qui ouvre le lanceur passe par `electron/main.js`) |
| `PATCHNOTES.md`, `apex-notes.js` | Notes de version, et le bouton « Patch notes » du menu principal qui les affiche (sans les paragraphes « Mise à jour » ni les sections « Outils ») |
| `apex-gfx.js` | Rendu : ombres, ciel, ambiances, ombrage lissé des pièces de piste |
| `apex-hud.js` | Mini-carte et écart en direct ; noms des touches selon le clavier (AZERTY) |
| `apex-records.js` | Classements des pistes du mod : signature des records envoyés au serveur GoofyTrack |
| `apex-account.js` | Badge et carte de profil du menu principal ; compte GoofyTrack : sauvegarde chiffrée, fusion et synchronisation avec le serveur ; amis, présence et « Rejoindre » |
| `apex-scenery.js` | Décor : montagnes, forêts, rochers, côte de l'environnement Riviera ; affiche la ville des circuits qui en ont une |
| `apex-monaco.js` | Décor de Monaco GP généré à partir du tracé : ville, port et yachts, Casino, Fairmont et tunnel, stands et tribunes, Rocher, collines |
| `apex-town.js` | Décors des circuits construits sur des cartes réelles (Spa-Francorchamps, Montbéliard, Strasbourg, Dijon) et de Forest Speedway : bâtiments, rues, cours d'eau, forêts, relief, monuments |
| `apex-collide.js` | Collisions entre voitures en course (page du jeu et moteur physique) |
| `apex-sand.js` | Bacs à graviers et herbe : le moteur physique ralentit une voiture qui roule dedans (Forest Speedway) |
| `tools/make_monaco.js`, `tools/monaco_gps.json`, `tools/monaco_track.js`, `tracks/monaco/` | Circuit Monaco GP : tracé GPS réel, générateur de la route, fichier de piste, fichiers produits |
| `tools/circuits.js`, `tools/town_osm.js`, `tools/heights.js`, `tools/make_circuit.js`, `tools/circuit_track.js` | Circuits sur cartes réelles : description de chaque circuit, extrait OpenStreetMap réduit, altitudes, générateur de la route, fichier de piste |
| `tools/forest_design.js`, `tools/forest_line.json`, `tools/forest_osm.json` | Forest Speedway : le tracé dessiné à la main (lignes droites et virages) et ses hauteurs, le pont, la voie des stands, les bacs à graviers et l'herbe, la grille et les abords, construit ensuite par `tools/make_circuit.js` (qui fait aussi le sol solide tout autour) ; `node tools/forest_design.js --svg plan.svg` dessine le plan |
| `tools/make_stunt.js`, `tracks/coaster/` | Goofy Coaster : la piste décrite mouvement par mouvement, et les fichiers produits |
| `tools/*_osm.json`, `tools/spa_gps.json`, `tools/spa_heights.json`, `tracks/<circuit>/` | Leurs données (plans réduits, relevé et altitudes de Spa) et les fichiers produits |
| `apex-theme.css` | Thème de l'interface |
| `images/` | Icône du jeu (`goofytrack_icon.svg`, sa version `.ico` pour Windows et `.icns` pour Mac, faite à partir du `.ico` par `tools/make_icns.js`), icônes de l'environnement Riviera |
| `goofytrack-logo.svg` | Logo du menu principal |
| `audio/` | Musiques du jeu, de Teknah (menus : « Vroum Vroum » et « GALACTIV » à tour de rôle ; « WAITING » au choix des pistes, « SPACING OUT » au garage, « EMPTY » à la Boutique, « RÉSULTATS » aux résultats) ; le lecteur « En cours » du menu : `apex-music.js` |
| `tracks/` | Pistes du mod (catégorie Circuits) : liste, codes, miniatures, générateur du circuit de test |
| `server/`, `render.yaml` (en haut du dépôt) | Serveur multijoueur (codes d'invitation, mise en relation, classements des pistes du mod, comptes, tournois chrono) et son déploiement sur Render |
| `serve.js` | Développement : sert le jeu modé en http pour le tester dans un navigateur (`node sources/serve.js`, ou `node sources/serve.js "C:\chemin\vers\copie"`) |

## Licence

Le code du mod est sous licence MIT (voir [`LICENSE`](LICENSE)). Les fichiers de [`sources/game/`](sources/game/) viennent de PolyTrack, qui appartient à Kodub, et sont distribués avec son accord ; ils ne sont pas sous licence MIT.

Les musiques du dossier [`audio/`](sources/audio) (« Vroum Vroum », « GALACTIV », « WAITING », « SPACING OUT », « EMPTY », « RÉSULTATS ») et la pochette [`images/goofytrack_ost_cover.png`](sources/images/goofytrack_ost_cover.png) sont de Teknah / GoofyTrack.

Le tracé du Circuit de Monaco ([`tools/monaco_gps.json`](sources/tools/monaco_gps.json)) vient de [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), sous licence MIT, Copyright (c) 2019-2025 Tomislav Bacinger.
