# Comment le mod est fait

## Les scripts (`pack/Arsenal_BP/scripts`)

`main.js` est le point d'entrée : armes, tir, grenades, lunettes, commandes. Les autres fichiers sont rangés par sujet.

| Sujet | Fichiers |
|---|---|
| Missiles et trajectoires | `trajet.js`, `depart.js`, `hyper.js`, `lourds.js`, `trainee.js`, `cratere.js` |
| Radar, défense, avions | `radar.js`, `defenses.js`, `canon.js`, `filets.js`, `hostile.js` |
| Artillerie | `artillerie.js`, `pieces.js` |
| Construction des bases | `forts.js`, `plans.js`, `soudure.js`, `blindage.js` |
| Vie de la base | `courant.js`, `eau.js`, `air.js`, `feu.js`, `reseaux.js`, `reacteur.js`, `fusion.js`, `cyber.js`, `defcon.js` |
| Écrans et caméras | `mur.js`, `postes.js`, `cameras.js`, `corps.js` |
| Pays, territoires, diplomatie | `pays.js`, `territoire.js`, `frontieres.js`, `diplomatie.js`, `assaut_pays.js`, `conseil.js`, `niveau.js` |
| Industrie et économie | `industrie.js`, `mini_usines.js`, `machines_taille.js`, `banque.js`, `ventes.js`, `objectifs.js`, `semaine.js` |
| Véhicules | `vehicules.js`, `conduite.js` |
| Menus | `ecrans.js`, `ecrans_pays.js`, `*_menu.js`, et `ui/server_form.json` fabriqué par `fabrication/menus66.py` |
| Outil de chantier | `chantier.js` |
| Batailles | `bataille.js`, `equipes.js`, `operateur.js`, `pupitre.js`, `scenarios.js`, `partie.js` |
| Campagne et prise de base | `campagne.js`, `missions.js`, `chefs.js`, `troupes.js`, `prise.js`, `infiltration.js`, `fil.js`, `calme.js` |

Règles à connaître :

- `machines_taille.js` est généré par `fabrication/neuf72.py`.
- Un objet qui a un attachable et une entité ne doivent jamais porter le même identifiant : le jeu mélangerait leurs modèles.
- `plans.js` est généré par `fabrication/gen_plans.py`. Ne le modifiez pas à la main.
- Dans une animation d'entité, une variable Molang ne doit jamais être relue d'une image à l'autre : le modèle resterait figé.
- Un code qui change une propriété d'un objet posé doit appeler `reveil(e)`, sinon l'affichage peut avoir une seconde de retard.

## Le simulateur (`simulateur`)

`faux-minecraft/` imite les modules `@minecraft/server` et `@minecraft/server-ui`. Les vrais scripts du mod tournent dedans, avec de faux joueurs.

```bash
node simulateur/lancer.mjs                          # liste les essais
node simulateur/lancer.mjs foA                      # armes, chargeurs, munitions
node simulateur/lancer.mjs prise51 prise 4 1 900    # une prise de base entière
node simulateur/tout.mjs                            # les essais lancés à chaque envoi
```

Au premier lancement, il télécharge trois listes depuis `Mojang/bedrock-samples`.

Attention, il ne vérifie ni l’affichage, ni le son, ni la fluidité réelle. Un essai réussi ne remplace pas une partie dans le jeu.

## La fabrication (`fabrication`)

Les programmes partent de `base_out/`, une version figée du pack, puis appliquent les couches suivantes dans l'ordre. `neuf34.py` lance l'ensemble et `neuf34_fin.py` termine le travail.

```bash
outils/construire.sh      # Linux ou WSL, une quinzaine de minutes
```

Il faut Python 3 avec `numpy`, `scipy` et `pillow`, ainsi que `gcc` et `ffmpeg`. Le script crée un lien `/opt/arsenal` vers le dépôt.

Les enregistrements bruts (925 Mo) ne sont pas dans le dépôt. Les sons finis y sont, donc le pack se refabrique, mais les programmes de mixage (`audio.py`, `sons38.py`, `sons39.py`, `sons_hyper.py`) ne peuvent pas être relancés tels quels.

## Publier une version

1. Changez le numéro de version dans les deux `manifest.json` : en-tête, modules et dépendances.
2. Ajoutez les nouveautés dans `CHANGELOG.md`.
3. Sur GitHub, ouvrez **Releases**, puis **Draft a new release**, créez l'étiquette (par exemple `v54`) et publiez. GitHub contrôle le pack, crée le `.mcaddon` et le joint à la version en une minute environ.

La version Java a sa propre page, avec une partie pour les développeurs : [java/README.md](../java/README.md).

## Les deux langues

Chaque texte est écrit en français et en anglais à l'endroit où il sert : `EN ? "english" : "français"`. `EN` vient de `langue.js` et vaut pour tout le monde. Les tables de textes calculées au chargement sont déclarées avec `bilingue()`, qui les remet dans la bonne langue sans recharger le monde. Les noms des objets sont dans `texts/*.lang`, et les écrans peints ont une seconde texture qui finit par `_en`.

## Les mises à jour

L'identifiant des deux packs ne doit jamais changer : c'est lui qui permet à Minecraft de remplacer l'ancienne version. À chaque version, il faut augmenter le numéro dans les deux manifestes et `VERSION` dans `langue.js`.
