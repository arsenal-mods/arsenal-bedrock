<p align="center"><img src="docs/images/banniere.jpg" alt="Arsenal, armes, missiles et bases souterraines pour Minecraft Bedrock" width="100%"></p>

<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

# Arsenal

Arsenal est un addon pour Minecraft Bedrock consacré avant tout à la guerre moderne : la guerre de missiles et la défense de base. Il apporte aussi des armes à feu, de l'artillerie et des bases souterraines de douze étages. On peut s'affronter à deux ou trois bases, faire un TNT Wars, attaquer une base ennemie ou jouer la campagne solo (douze missions).

## Bêta

Arsenal n'est pour l'instant qu'une bêta. Il reste des bugs, donc faites une copie de votre monde avant de l'installer. Des mises à jour vont suivre. La [version Java](java/README.md) existe aussi, elle est également en bêta, et une version Rust arrivera bientôt.

Un problème ? N'hésitez pas à le [signaler](../../issues/new/choose).

## En gros

Côté armes, il y a des chargeurs, du recul, un sniper avec un zoom de x4 à x24, des grenades, du C4 et des lance-roquettes.

Pour frapper de loin, les missiles de croisière, balistiques et hypersoniques ont chacun leur trajectoire. S'y ajoutent les camions lanceurs, l'artillerie, les avions et les drones. En face : radar, batteries antiaériennes, lasers, filets anti-drones et leurres.

La base a sa salle de contrôle, son réacteur, son courant, son eau et sa ventilation. Tout peut tomber en panne, brûler, être inondé ou piraté, et tout se répare.

![Camions lance-missiles](docs/images/camions.jpg)
![Salle de contrôle](docs/images/salle-de-controle.jpg)
![Forteresses de TNT Wars](docs/images/tnt-wars.jpg)
![Cœur du réacteur](docs/images/reacteur.jpg)
![Train blindé](docs/images/train.jpg)
![Intérieur d'une base ennemie](docs/images/infiltration.jpg)

Ces images sont des rendus faits à partir des modèles du mod, pas des captures du jeu.

## Installer sur Bedrock

1. Téléchargez `Arsenal_vXX.mcaddon` dans les [versions publiées](../../releases).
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

Les deux versions ne jouent pas ensemble : un joueur Bedrock ou console ne peut pas rejoindre un monde Java.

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
- La version Java reste pour l'instant sur la v53, en français.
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
python3 outils/empaqueter.py      # crée dist/Arsenal_vXX.mcaddon
```

Le détail est dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Signaler un bug

Ouvrez un [signalement](../../issues/new/choose) en indiquant la version du mod, votre plateforme et ce que vous faisiez juste avant. Une capture ou une vidéo aide beaucoup.

## Crédits

Une partie des sons vient d'enregistrements libres, listés dans [CREDITS.md](CREDITS.md).

Arsenal n'est pas un produit officiel Minecraft. Il n'est ni approuvé par Mojang ou Microsoft, ni associé à eux.

## Licence

Tous droits réservés : vous pouvez jouer avec le mod, mais pas le copier ni le republier. Le détail est dans [LICENSE](LICENSE).
