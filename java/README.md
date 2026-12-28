<p align="center"><img src="../docs/images/accueil-java.webp" alt="Arsenal Java : un camion lance un missile au coucher du soleil" width="100%"></p>

<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

# Arsenal Java

**Creusez une base de douze étages, armez-la, et faites sauter celle d'en face.**

Arsenal est un mod de guerre moderne : on creuse une base de douze étages, on l'équipe de missiles et de défenses, et on essaie de faire sauter le réacteur de celle d'en face. Autour de ça, il y a des armes à feu, de l'artillerie, des drones et une campagne solo.

Cette page concerne la version pour Minecraft Java. Elle recopie [Arsenal Bedrock](../README.md) 56.5, l'addon d'origine.

> Faites une copie de votre monde avant d'installer le mod. Des mises à jour vont suivre, et chaque [bug signalé](../../../issues/new/choose) aide.

| | |
|---|---|
| Version | version 56.5, contenu d'Arsenal Bedrock 56.5 |
| Minecraft | Java Edition 1.21.1 uniquement |
| Chargeur | Fabric 0.16 ou plus récent |
| Fichier | [`Arsenal_Java_v56.5.jar`](../../../releases), environ 59 Mo |
| Langue | français et anglais, dans le même fichier |

[Installation](#installation) · [Premiers pas](#premiers-pas) · [Les armes](#les-armes) · [Missiles et artillerie](#missiles-et-artillerie) · [La défense](#la-défense) · [La base](#la-base) · [Les modes de jeu](#les-modes-de-jeu) · [Commandes](#commandes) · [Ce qui a été essayé](#ce-qui-a-été-essayé) · [En cas de problème](#en-cas-de-problème) · [Pour les développeurs](#pour-les-développeurs)

![Le sol s'ouvre et les douze étages se montent](../docs/images/construction.webp)

![Le réacteur s'allume dans le noir](../docs/images/reacteur-allumage.webp)

![Une frappe orbitale traverse toute la base](../docs/images/frappe-orbitale.webp)

Les animations viennent du jeu, accélérées ou raccourcies.

## Installation

1. Installez [Fabric](https://fabricmc.net/use/installer/) en choisissant Minecraft 1.21.1.
2. Téléchargez `Arsenal_Java_v56.5.jar` dans les [versions publiées](../../../releases).
3. Déposez-le dans le dossier `mods` de Minecraft. Sous Windows : touche Windows + R, puis `%appdata%\.minecraft\mods`. S'il n'existe pas, créez-le.
4. Dans le lanceur, choisissez le profil Fabric et jouez.

Fabric API et le reste sont déjà dans le fichier. Sur un serveur, le mod doit être installé côté serveur et chez chaque joueur.

La première fois que vous ouvrez un monde avec Arsenal, le jeu demande la langue à utiliser, français ou anglais. Elle vaut pour tous les joueurs de ce monde et se change ensuite avec `/arsenal:langue`, en dehors d'une partie. Les noms des objets suivent la langue du Minecraft de chacun.

### Passer à une nouvelle version

Fermez Minecraft, remplacez l'ancien `.jar` par le nouveau dans le dossier `mods`, puis rouvrez votre monde. Les bases, les batteries et la campagne sont reprises, et un message dans le chat confirme la mise à jour. Si vous oubliez d'enlever l'ancien fichier, Fabric prend le plus récent des deux.

La première ouverture d'un monde est un peu plus longue que d'habitude (quelques secondes) : le mod charge ses scripts à ce moment-là.

## Premiers pas

Le plus simple est de commencer dans un monde créatif, avec `/arsenal:kit` pour les armes, `/arsenal:kit_equipement` pour les grenades et les protections, et `/arsenal:kit_missiles` pour tout ce qui vole.

| Geste | Effet |
|---|---|
| Clic droit | tirer, lancer, poser, ouvrir le menu d'une machine |
| Clic gauche | recharger l'arme |
| S'accroupir | regarder dans la lunette, verrouiller avec le lance-missiles |
| Molette, dans la lunette | changer le zoom |
| Clic gauche, tablette radar en main | ouvrir la console radar |
| Maj ou reculer | quitter une caméra, une tourelle ou le radar |

Pour une première partie, prenez la console d'opérateur (`/arsenal:operateur`), puis « Première partie guidée ». Elle montre quatre gestes et enchaîne sur une vraie bataille contre l'ordinateur.

Le Manuel de l'Arsenal, dans le catalogue, explique chaque système en une page. Si un objet ne semble rien faire, un clic droit dans le vide affiche à quoi il sert.

En survie, tout se fabrique. L'établi d'armurier demande du fer, des planches et une table de craft. On y transforme ensuite des pièces d'arme en fusils, en munitions et en missiles. La base de douze étages est volontairement très chère.

## Les armes

![Un fusil d'assaut qui tire](../docs/images/arme.jpg)

- Armes à feu : pistolet, pistolet-mitrailleur, fusil d'assaut, fusil à pompe, mitrailleuse, minigun, fusil semi-automatique 7,62, fusil de précision et fusil antimatériel 12,7.
- Armes lourdes : lance-roquettes, lance-missiles à verrouillage, lance-grenades, lance-flammes, mortier portable, fusil anti-drone.
- Explosifs : C4 et détonateur, mines, grenades à fragmentation, aveuglantes, fumigènes, incendiaires, lacrymogènes et toxiques.
- Équipement : deux gilets, masque à gaz, lunettes thermiques, jumelles, trousse de soin.

Chaque arme a son chargeur, son recul et sa portée. Le fusil de précision zoome de x4 à x24 et corrige seul la chute de la balle jusqu'à 340 blocs. L'antimatériel traverse trois murs. À l'établi, on ajoute des modules comme un viseur ou un silencieux.

![Une roquette touche un mur](../docs/images/java-roquette.jpg)

## Missiles et artillerie

![Une salve quitte la base](../docs/images/salve.jpg)

Le mod compte une vingtaine de missiles, et ils ne servent pas à la même chose. Quelques exemples :

| Missile | Ce qu'il fait |
|---|---|
| Anti-bunker | le plus gros trou, à l'étage choisi |
| IEM | coupe le réacteur et le bouclier pendant 30 secondes |
| À fragmentation | aveugle les défenses sorties, à tirer juste avant la vraie salve |
| SCALP | furtif, vole au ras du sol, ouvre deux étages |
| Iskander | zigzague et largue ses propres leurres |
| BrahMos | trois fois la vitesse du son au ras du sol, repéré très tard |
| Zircon | hypersonique, tiré seulement depuis son camion à deux tubes |
| Noisetier | se divise en 36 projectiles, sur tout un quartier |
| Sarmat | dix ogives et quatre leurres, depuis un silo |

Seul contre une base en bon état, un missile passe rarement. Il faut d'abord aveugler l'adversaire, puis tirer en salve.

![Artillerie au coucher du soleil](../docs/images/artillerie.jpg)

L'artillerie compte dix-sept pièces, de la Grosse Bertha au HIMARS, en passant par le CAESAR, le PzH 2000 et le Grad. Un tir de réglage améliore la précision des suivants. Attention : au troisième coup, un radar ennemi peut retrouver la pièce.

On peut aussi envoyer des avions, des nuées de drones ou un drone FPV que l'on pilote soi-même. Le FPV vole en radio jusqu'à 420 blocs. En s'accroupissant au décollage, il passe en fibre optique : 130 blocs seulement, mais impossible à brouiller.

## La défense

![La défense tire sur un missile, de nuit](../docs/images/defense-de-nuit.webp)

![Batterie de missiles, DCA, Gatling, lance-roquettes multiple et radar](../docs/images/java-defenses.jpg)

Une bonne défense a plusieurs couches. Le radar donne l'alerte, la DCA s'occupe des avions et des missiles, la Gatling tire de près sur ce qui est passé, et le filet anti-drones arrête les nuées. Un missile hypersonique traverse souvent l'une d'elles, d'où l'intérêt d'en avoir plusieurs.

Vous pouvez laisser faire l'automatique ou prendre la console radar : on verrouille un écho, on ordonne le tir, on écarte les leurres (ils tremblent à l'écran). Dans une bataille, un joueur au radar change vraiment le résultat.

Un radar qui se trouve au sol ne voit pas ce qui vole très bas. Posez-le en hauteur.

## La base

![La base vue en coupe, avec le rôle de chaque étage](../docs/images/base-en-coupe.jpg)

La base se déploie avec un objet, le module, et se creuse toute seule sous vos pieds. La plus grande a douze étages, chacun avec un rôle.

Quand un étage tombe en panne, on perd ce qu'il fait marcher. Sans le 3, plus d'écrans radar ; sans le 7, la base coupe ses équipements un par un. Les câbles, les gaines d'air et les tuyaux courent au plafond et se cassent vraiment. On répare avec l'outil, ou on laisse l'équipage souder.

Le feu se propage d'une pièce à l'autre, une conduite crevée inonde l'étage, et un gaz devant les prises d'air finit par entrer si les filtres sont percés. Les ordinateurs peuvent être piratés. Et si le cœur du réacteur cède, les cuves tentent de le noyer. Si elles sont vides, il vous reste une minute.

![La salle de contrôle, avec la maquette de la base en hologramme](../docs/images/salle-de-controle.jpg)

Pour la vue en coupe, le terrain a été enlevé devant la base. Le reste est pris tel quel dans le jeu.

## Les factions

`/arsenal:faction` crée une faction et invite des joueurs. Ses membres partagent leurs bases : commandes, tirs, réparations et portes. Seul le joueur qui a posé une base peut la replier, et elle reste à la faction s'il s'en va.

Les pays, les territoires et les guerres d'Arsenal Bedrock 58 ne sont pas encore dans la version Java.

## Les modes de jeu

- **Bataille entre bases**, à deux, trois ou quatre équipes. Le dernier réacteur debout gagne. L'ordinateur peut tenir les places vides.
- **Prise de la base** : vous attaquez une base qui se défend. Il faut l'affaiblir de loin, entrer, couper deux verrous et poser les charges au fond.
- **Campagne solo** : douze missions contre quatre commandants, puis leur maréchal. Chacun a sa façon de jouer. Le Renard, par exemple, tire surtout des leurres.
- **TNT Wars** : deux ou trois forteresses dans le ciel, trois canons et trois générateurs à protéger dans chacune.
- La **console d'opérateur** propose des scénarios prêts à jouer (siège, domination, vol de noyaux, tout hypersonique...) et permet de changer les règles en pleine partie.

![Une forteresse de TNT Wars](../docs/images/java-tnt-wars.jpg)

## Commandes

| Commande | Effet |
|---|---|
| `/arsenal:menu` | aide, options, cibles, et catalogue en créatif |
| `/arsenal:faction` | créer ou rejoindre une faction, inviter, gérer les membres |
| `/arsenal:langue` | français ou anglais, pour tout le monde |
| `/arsenal:quitter` | sort de force d'une caméra, du radar ou d'une tourelle |
| `/arsenal:munition` | change la munition de l'arme en main |
| `/arsenal:kit` | toutes les armes et leurs munitions |
| `/arsenal:kit_equipement` | grenades, C4, protections, jumelles, établi |
| `/arsenal:kit_missiles` | radar, batteries, DCA, avions et tous les missiles |
| `/arsenal:operateur` | console d'opérateur |
| `/arsenal:recul` | force du recul, de 0 à 200 % |
| `/arsenal:destruction` | autorise ou non la casse des blocs |
| `/arsenal:nucleaire` | autorise ou interdit le missile nucléaire |

Les trois premières sont ouvertes à tout le monde. Les autres demandent d'être opérateur, ou d'être le propriétaire du monde en solo.

## Ce qui a été essayé

Le mod a été essayé dans Minecraft 1.21.1 : armes, explosifs, drone FPV, menus, construction des bases, longue bataille contre l'ordinateur. Les objets et les blocs ont tous été affichés un par un.

Pas encore vérifié :

- le jeu à plusieurs et les serveurs dédiés ;
- la fluidité sur un PC avec carte graphique ;
- la campagne, la prise de base et TNT Wars du début à la fin (les trois se lancent) ;
- l'équilibre des sons, qui peuvent être plus forts ou plus faibles que sur Bedrock.

Ce qui change par rapport à Bedrock :

- la barre de repères, en bas de l'écran, est simplifiée ;
- il n'y a pas de Vibrant Visuals ;
- les joueurs Bedrock et console ne peuvent pas rejoindre un monde Java.

Le mod est d'abord développé sur Bedrock. Les nouveautés arriveront donc ici avec un peu de retard.

## En cas de problème

**Le jeu ne démarre pas.** Vérifiez que le profil est bien en 1.21.1 et que vous n'avez qu'un seul fichier Arsenal dans `mods`.

**Une vue reste bloquée.** Tapez `/arsenal:quitter`.

**Les explosions abîment trop le monde.** `/arsenal:destruction` coupe la casse des blocs.

**Ça rame.** Commencez par baisser la distance d'affichage. Si le problème reste, signalez-le en donnant votre processeur et votre carte graphique : c'est exactement ce qui manque pour l'instant.

**Un bug ou un plantage.** Ouvrez un [signalement](../../../issues/new/choose), dites ce que vous faisiez juste avant et joignez `latest.log`, qui se trouve dans `.minecraft\logs`.

## Pour les développeurs

Le mod n'est pas une réécriture. Il embarque le pack Bedrock et le fait tourner dans Minecraft Java :

- `convertir/prepare.py` transforme le pack en ressources Java, et `convertir/scripts.mjs` convertit ses scripts pour [Rhino](https://github.com/mozilla/rhino), un moteur JavaScript écrit en Java ;
- `convertir/bedrock/` remplace les modules `@minecraft/server` et `@minecraft/server-ui`. Tous les appels passent par un objet `H`, dont le code est dans `Pont.java` ;
- `Evenements.java` transmet les événements du jeu aux scripts, et `Vanilla.java` fait la correspondance entre les noms de blocs des deux éditions ;
- `client/` contient le rendu des modèles Bedrock, un compilateur Molang, les particules, les menus et la caméra.

Pour fabriquer le `.jar`, il faut Java 21, Node 20 ou plus récent, et Python 3 avec Pillow :

```bash
cd java
npm ci --prefix convertir
python3 convertir/prepare.py ../pack
./gradlew build
```

Le fichier sort dans `build/libs`. Cette version suit le pack 56.5 (`pack_version` dans `gradle.properties`), et `prepare.py` refuse un pack plus récent. Pour repartir du bon, prenez le commit noté dans `pack_commit` :

```bash
mkdir -p build/pack && git -C .. archive "$(sed -n 's/^pack_commit=//p' gradle.properties)" pack | tar -x -C build/pack
python3 convertir/prepare.py build/pack/pack
```

## Crédits et licence

Les sons et les bibliothèques utilisés sont dans [CREDITS.md](../CREDITS.md). Tous droits réservés pour le reste : vous pouvez jouer avec le mod, mais pas le copier ni le republier ([LICENSE](../LICENSE)).

Arsenal n'est pas un produit officiel Minecraft. Il n'est ni approuvé par Mojang ou Microsoft, ni associé à eux.
