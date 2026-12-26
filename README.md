<p align="center"><img src="docs/images/banniere.jpg" alt="Arsenal, armes, missiles et bases souterraines pour Minecraft Bedrock" width="100%"></p>

<p align="center"><b>Français</b> · <a href="README.en.md">English</a></p>

# Arsenal

Un addon pour **Minecraft Bedrock** : armes à feu réalistes, missiles et artillerie, bases souterraines de douze étages, batailles entre joueurs et campagne solo.

> **Version de test.** Le mod évolue vite et contient encore des bugs. Fais une copie de ton monde avant de l'installer.

## Ce qu'on y fait

- **Se battre à l'arme à feu.** Armes modulaires, chargeurs, recul, sniper avec zoom de x4 à x24, grenades, C4, lance-roquettes.
- **Frapper de loin.** Missiles de croisière, balistiques et hypersoniques, chacun avec sa trajectoire, camions lanceurs, artillerie, avions, drones et nuées.
- **Se défendre.** Radar, batteries antiaériennes, lasers, filets anti-drones et leurres.
- **Tenir une base.** Douze étages sous terre : salle de contrôle, réacteur, courant, eau, ventilation. Tout peut tomber en panne, brûler, être inondé ou piraté, et tout se répare.
- **Jouer une partie.** Bataille à deux ou trois bases, TNT Wars, prise d'une base ennemie, campagne solo de douze missions.

| | |
|---|---|
| ![Camions lance-missiles](docs/images/camions.jpg) | ![Salle de contrôle](docs/images/salle-de-controle.jpg) |
| Camions lanceurs et batteries | Salle de contrôle |
| ![Forteresses de TNT Wars](docs/images/tnt-wars.jpg) | ![Réacteur](docs/images/reacteur.jpg) |
| Forteresses de TNT Wars | Cœur du réacteur, deux couleurs d'équipe |
| ![Train blindé](docs/images/train.jpg) | ![Intérieur d'une base](docs/images/infiltration.jpg) |
| Train blindé | Intérieur d'une base ennemie |

*Images calculées à partir des modèles et des textures du mod, pas des captures du jeu.*

## Installer

1. Télécharge `Arsenal_vXX.mcaddon` dans les [versions publiées](../../releases).
2. Ouvre le fichier : Minecraft importe les deux packs.
3. Dans les réglages du monde, active **Arsenal** dans les packs de comportements **et** dans les packs de ressources.
4. En jeu, tape `/arsenal:kit` pour recevoir les armes, ou `/arsenal:menu` pour l'aide et le catalogue.

Il faut **Minecraft Bedrock 1.26.30 ou plus récent**.

**Sur console**, on ne peut pas ouvrir un fichier `.mcaddon`. Le monde doit être hébergé sur un PC, et les joueurs sur console le rejoignent : les packs leur sont envoyés à la connexion.

## Commandes utiles

| Commande | Effet |
|---|---|
| `/arsenal:menu` | Aide, options, cibles, catalogue en créatif |
| `/arsenal:kit` | Donne toutes les armes et leurs munitions |
| `/arsenal:operateur` | Console d'opérateur : préparer et gérer une partie |
| `/arsenal:munition` | Change la munition de l'arme en main |
| `/arsenal:recul` | Force du recul, de 0 à 200 % |
| `/arsenal:destruction` | Autorise ou non la casse des blocs |
| `/arsenal:quitter` | Sort de force d'une caméra, du radar ou d'une tourelle |

## À savoir avant de jouer

- Le mod modifie l'entité du joueur. Un autre addon qui le fait aussi peut entrer en conflit avec lui.
- Une bonne partie des textes en jeu n'existe qu'en français.
- La casse des blocs est réelle : `/arsenal:destruction` la coupe.

## Modifier le mod

```
pack/         le mod, tel qu'il est installé dans le jeu
fabrication/  les programmes Python et C qui créent modèles, textures et animations
simulateur/   un faux serveur Bedrock pour essayer le mod sans Minecraft
outils/       contrôle du pack et création du .mcaddon
docs/         explications techniques et images
```

Pour changer le comportement, modifie `pack/Arsenal_BP/scripts`, puis :

```bash
python3 outils/verifier.py        # contrôle le pack
node simulateur/tout.mjs          # joue les essais (Node 20 ou plus récent)
python3 outils/empaqueter.py      # crée dist/Arsenal_vXX.mcaddon
```

Le détail est dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Signaler un bug

Ouvre un [signalement](../../issues/new/choose) avec la version du mod, ta plateforme et ce que tu faisais juste avant. Une capture ou une vidéo aide beaucoup.

## Crédits

Les sons viennent en partie d'enregistrements libres, tous cités dans [CREDITS.md](CREDITS.md). Le code, les modèles et les textures ont été créés avec l'aide d'une IA (Claude, d'Anthropic).

Arsenal n'est pas un produit officiel Minecraft. Il n'est ni approuvé par Mojang ou Microsoft, ni associé à eux.
