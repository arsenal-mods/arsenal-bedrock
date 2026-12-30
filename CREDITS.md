# Crédits

## Sons

Libres (CC0 1.0), sauf mention CC BY 4.0. Les sons CC BY ont été modifiés.

- Tirs et manipulations : The Free Firearm Sound Library, Ben Jaszczak et al. - CC0 1.0 - https://github.com/buddingmonkey/FreeFirearmsSFXLibrary
- Explosions : unfa - CC0 1.0 - https://freesound.org/people/unfa/sounds/352143/
- Départ de roquette : qubodup - CC0 1.0 (via le projet Capture the Flag pour Luanti)
- Lance-grenades : LeMudCrab - CC0 1.0 - https://freesound.org/people/LeMudCrab/sounds/163458/
- Impacts sur cible : mateusboga - CC0 1.0 - https://freesound.org/people/mateusboga/sounds/426065/
- Roquettes : qubodup (182794), morganpurkis (391847), northern87 (88532) - CC0 1.0 - freesound.org ; CGEffex (100772) - CC BY 4.0 - https://freesound.org/people/CGEffex/sounds/100772/ (modifié)
- Grosses explosions : unfa (189779), j1987 (140727) - CC0 1.0 - freesound.org
- Impacts de piano ralentis : felixblume (169462) - CC0 1.0 - freesound.org
- Presse hydraulique : chainsaw_dinner_party (403075) - CC0 1.0 - freesound.org ; tonnerre : chromakei (398287) - CC0 1.0
- Porte de coffre : DoctorBoomstick, Cataclysm DDA CC-Sounds - CC BY 4.0 - https://creativecommons.org/licenses/by/4.0/ (modifié)

Le son du missile Zircon et ceux de l'artillerie sont fabriqués par calcul. Pour le Zircon, le timbre a été réglé en mesurant le son d'une vidéo ; aucun extrait de cette vidéo n'est repris.

## Conduite des véhicules

Le calcul du mouvement (`pack/Arsenal_BP/scripts/conduite.js`) est adapté de [Yasuflatland Ride](https://github.com/yasuflatland-lf/yasuflatland-ride-minecraft), sous licence MIT :

```
MIT License

Copyright (c) 2026 Yasuyuki Takeo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Reste du mod

Le mixage, les modèles, les textures et le reste du code sont originaux.

## Version Java

Le `.jar` de la version Java contient deux bibliothèques libres, sans modification :

- Fabric API 0.116.19+1.21.1 - Apache License 2.0 - https://github.com/FabricMC/fabric
- Rhino 1.7.15, le moteur JavaScript de Mozilla - Mozilla Public License 2.0 - code source : https://github.com/mozilla/rhino/tree/Rhino1_7_15_Release

Leur licence est jointe dans chacune d'elles. Les scripts sont convertis avec esbuild et Babel (licence MIT), qui ne sont pas dans le `.jar`.

## Minecraft

Minecraft est une marque de Mojang et de Microsoft. Les deux fichiers de l'entité du joueur (`player.json` et `player.entity.json`) partent de ceux du jeu, comme dans tout addon qui la modifie. Aucun autre fichier du jeu n'est copié dans ce dépôt. Le simulateur télécharge trois listes (blocs, objets, sons) depuis le dépôt public [Mojang/bedrock-samples](https://github.com/Mojang/bedrock-samples).
