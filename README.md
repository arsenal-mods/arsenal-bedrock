<p align="center"><img src="docs/images/banniere-bedrock.jpg" alt="Arsenal Bedrock : une base tire une salve de missiles au coucher du soleil" width="100%"></p>

<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

# Arsenal Bedrock

Arsenal est un addon pour Minecraft Bedrock consacré à la guerre de missiles et à la défense de base. On creuse une base de douze étages, on l'équipe, et on essaie de faire sauter le réacteur de celle d'en face. Il y a aussi des armes à feu, de l'artillerie, des drones et une campagne solo.

| | Arsenal Bedrock (cette page) | [Arsenal Java](java/README.md) |
|---|---|---|
| Minecraft | Bedrock 1.26.30 ou plus récent | Java 1.21.1 avec Fabric |
| Fichier à prendre | `Arsenal_Bedrock_vXX.mcaddon` | `Arsenal_Java_vXX.jar` |
| Langues | français et anglais | français et anglais |

Les deux se téléchargent dans les [versions publiées](../../releases). Elles ne jouent pas ensemble : un joueur Bedrock ou console ne peut pas rejoindre un monde Java.

## Bêta

Arsenal n'est pour l'instant qu'une bêta. Il reste des bugs, donc faites une copie de votre monde avant de l'installer. Des mises à jour vont suivre, et une version Rust arrivera bientôt.

Un problème ? N'hésitez pas à le [signaler](../../issues/new/choose).

## Une base de douze étages

![La base vue en coupe, avec le rôle de chaque étage](docs/images/base-en-coupe.jpg)

Elle se pose avec un seul objet et se creuse sous vos pieds. Chaque étage fait marcher quelque chose. Si le troisième tombe, les écrans radar s'éteignent. Si le septième tombe, le courant part, un équipement après l'autre.

Les câbles, les gaines d'air et les tuyaux se coupent vraiment. Le feu passe d'une pièce à l'autre, l'eau monte, les ordinateurs se font pirater. Tout se répare, à l'outil ou par l'équipage.

![La salle de contrôle, avec la maquette de la base en hologramme](docs/images/salle-de-controle.jpg)

En salle de contrôle, les écrans montrent l'état réel de la base : le radar, les caméras, l'énergie, le niveau d'alerte. On peut tout laisser en automatique ou prendre un poste.

![Le réacteur et ses cuves de refroidissement](docs/images/reacteur.jpg)

Le réacteur est tout en bas. C'est lui que l'adversaire cherche à atteindre.

## Missiles et artillerie

![Un camion lance-missiles, tube levé, au moment du tir](docs/images/camion.jpg)

Le mod compte une vingtaine de missiles, de croisière, balistiques et hypersoniques. Certains creusent, d'autres coupent le courant ou aveuglent les défenses avant la vraie salve. Ils partent d'un silo, d'une rampe ou d'un camion.

![Artillerie au coucher du soleil](docs/images/artillerie.jpg)

S'y ajoutent dix-sept pièces d'artillerie, des avions, des nuées de drones et un drone FPV que l'on pilote soi-même. En face, on trouve le radar, les batteries antiaériennes, les Gatling, les lasers, les filets anti-drones et les leurres.

## Armes

![Un fusil d'assaut qui tire](docs/images/arme.jpg)

Du pistolet au minigun, chaque arme a son chargeur, son recul et sa portée. Le fusil de précision zoome de x4 à x24. Il y a aussi des lance-roquettes, du C4, des mines et des grenades, et un établi pour ajouter viseurs et silencieux.

## Façons de jouer

- Bataille entre bases, à deux, trois ou quatre équipes. L'ordinateur peut tenir les places vides.
- Prise de la base : on affaiblit une base de loin, on y entre, et on pose les charges au fond.
- Campagne solo de douze missions, contre des commandants qui ont chacun leur façon de se battre.
- TNT Wars, entre des forteresses qui flottent dans le ciel.
- La console d'opérateur propose des parties toutes prêtes et permet de changer les règles en cours de jeu.

![Une forteresse de TNT Wars](docs/images/java-tnt-wars.jpg)

Les images de cette page ont été prises dans la version Java, qui utilise les mêmes modèles et les mêmes textures. Sur Bedrock, la lumière et les effets sont un peu différents. Pour la vue en coupe, le terrain a été enlevé devant la base.

## Installer sur Bedrock

1. Téléchargez `Arsenal_Bedrock_vXX.mcaddon` dans les [versions publiées](../../releases).
2. Ouvrez le fichier : Minecraft importe les deux packs.
3. Dans les réglages du monde, activez Arsenal dans les packs de comportements et aussi dans les packs de ressources.
4. En jeu, tapez `/arsenal:kit` pour recevoir les armes, ou `/arsenal:menu` pour l'aide et le catalogue.

Il faut Minecraft Bedrock 1.26.30 ou plus récent.

### Choisir la langue

Tout est dans le même fichier, en français et en anglais. La première fois que vous ouvrez un monde avec Arsenal, le jeu vous demande laquelle utiliser. Le choix vaut pour tous les joueurs du monde et se change ensuite avec `/arsenal:langue`, en dehors d'une partie. Seuls les noms des objets suivent la langue réglée dans le Minecraft de chacun.

### Passer à une nouvelle version

Fermez le monde, puis ouvrez le nouveau fichier `.mcaddon`. Minecraft remplace l'ancienne version par la nouvelle, et vos mondes la reprennent à leur prochaine ouverture avec leurs bases, leurs batteries et la campagne. Un message dans le chat confirme la mise à jour. Si vous ouvrez deux fois la même version, ou une version plus ancienne, Minecraft la refuse ou l'ignore.

Si l'ancienne version reste affichée, supprimez-la dans Paramètres > Stockage. Gardez toujours une copie du monde avant une mise à jour : Arsenal est en bêta.

Sur un serveur dédié, il faut aussi mettre le nouveau numéro dans `world_behavior_packs.json` et `world_resource_packs.json`.

Sur console, on ne peut pas ouvrir un fichier `.mcaddon`. Le monde doit être hébergé sur un PC, et les joueurs sur console le rejoignent : les packs leur sont envoyés à la connexion.

## Installer sur Java (bêta)

La version Java demande Minecraft Java 1.21.1 et Fabric. Les étapes et ce qui n'a pas encore été vérifié sont dans [java/README.md](java/README.md).

## Commandes utiles

| Commande | Effet |
|---|---|
| `/arsenal:menu` | Aide, options, cibles, catalogue en créatif |
| `/arsenal:langue` | Français ou anglais, pour tout le monde |
| `/arsenal:kit` | Donne toutes les armes et leurs munitions |
| `/arsenal:operateur` | Console d'opérateur : préparer et gérer une partie |
| `/arsenal:munition` | Change la munition de l'arme en main |
| `/arsenal:recul` | Force du recul, de 0 à 200 % |
| `/arsenal:destruction` | Autorise ou non la casse des blocs |
| `/arsenal:quitter` | Sort de force d'une caméra, du radar ou d'une tourelle |

## À savoir avant de jouer

- Le mod modifie l'entité du joueur. Un autre addon qui le fait aussi peut entrer en conflit avec lui.
- Les commandes gardent leur nom français dans les deux langues.
- La casse des blocs est réelle : `/arsenal:destruction` la coupe.

## Modifier le mod

```
pack/         le mod, tel qu'il est installé dans le jeu
fabrication/  les programmes Python et C qui créent modèles, textures et animations
simulateur/   un faux serveur Bedrock pour essayer le mod sans Minecraft
outils/       contrôle du pack et création du .mcaddon
docs/         explications techniques et images
java/         la version Java, en bêta
```

Pour changer le comportement, modifiez `pack/Arsenal_BP/scripts`, puis lancez :

```bash
python3 outils/verifier.py        # contrôle le pack
node simulateur/tout.mjs          # joue les essais (Node 20 ou plus récent)
python3 outils/empaqueter.py      # crée dist/Arsenal_Bedrock_vXX.mcaddon
```

Le détail est dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Signaler un bug

Ouvrez un [signalement](../../issues/new/choose) en indiquant la version du mod, votre plateforme et ce que vous faisiez juste avant. Une capture ou une vidéo aide beaucoup.

## Crédits

Une partie des sons vient d'enregistrements libres, listés dans [CREDITS.md](CREDITS.md).

Arsenal n'est pas un produit officiel Minecraft. Il n'est ni approuvé par Mojang ou Microsoft, ni associé à eux.

## Licence

Tous droits réservés : vous pouvez jouer avec le mod, mais pas le copier ni le republier. Le détail est dans [LICENSE](LICENSE).
