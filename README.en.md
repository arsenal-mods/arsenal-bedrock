<p align="center"><img src="docs/images/banniere-bedrock-en.jpg" alt="Arsenal Bedrock: a base fires a missile salvo at sunset" width="100%"></p>

<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

# Arsenal Bedrock

Arsenal is a Minecraft Bedrock add-on about missile warfare and base defence. You dig a twelve-floor base, equip it, and try to blow up the reactor of the one across the map. There are also firearms, artillery, drones and a solo campaign.

| | Arsenal Bedrock (this page) | [Arsenal Java](java/README.en.md) |
|---|---|---|
| Minecraft | Bedrock 1.26.30 or later | Java 1.21.1 with Fabric |
| File to get | `Arsenal_Bedrock_vXX.mcaddon` | `Arsenal_Java_vXX.jar` |
| Languages | English and French | English and French |

Both are on the [releases](../../releases) page. They don't play together: Bedrock and console players cannot join a Java world.

## Beta

Arsenal is only a beta for now. There are bugs left, so back up your world before installing it. Updates are on the way, and a Rust version is coming soon.

Found a problem? Please don't hesitate to [report it](../../issues/new/choose).

## A twelve-floor base

![Cutaway of the base, with the job of each floor](docs/images/base-en-coupe-en.jpg)

You place it with a single item and it digs itself under your feet. Every floor keeps something running. Lose the third and the radar screens go dark. Lose the seventh and the power goes, one system after another.

Cables, air ducts and pipes can really be cut. Fire moves from room to room, water rises, computers get hacked. All of it can be repaired, with the tool or by the crew.

![The control room, with a hologram of the base](docs/images/salle-de-controle.jpg)

The control room screens show the real state of the base: radar, cameras, power, alert level. You can leave everything on automatic or take a station yourself.

![The reactor and its cooling tanks](docs/images/reacteur.jpg)

The reactor is at the very bottom. That is what the other side is after.

## Missiles and artillery

![A launcher truck with its tube raised, firing](docs/images/camion.jpg)

There are about twenty missiles: cruise, ballistic and hypersonic. Some dig, some cut the power, some blind the defences before the real salvo. They leave from a silo, a launcher or a truck.

![Artillery at sunset](docs/images/artillerie.jpg)

You also get seventeen artillery pieces, planes, drone swarms and an FPV drone you fly yourself. On the other side: radar, anti-air batteries, Gatling turrets, lasers, anti-drone nets and decoys.

## Weapons

![An assault rifle firing](docs/images/arme.jpg)

From the pistol to the minigun, each gun has its own magazine, recoil and range. The sniper rifle zooms from x4 to x24. There are also rocket launchers, C4, mines and grenades, and a bench to add scopes and silencers.

## Ways to play

- Battles between bases, with two, three or four teams. The computer can fill the empty seats.
- Base raid: weaken a base from afar, get in, and plant the charges at the bottom.
- A twelve-mission solo campaign against commanders who each fight their own way.
- TNT Wars, between fortresses floating in the sky.
- The operator console has ready-made matches and lets you change the rules while playing.

![A TNT Wars fortress](docs/images/java-tnt-wars.jpg)

The pictures on this page were taken in the Java version, which uses the same models and textures. Lighting and effects look a little different on Bedrock. For the cutaway, the ground in front of the base was removed.

## Install on Bedrock

1. Download `Arsenal_Bedrock_vXX.mcaddon` from the [releases](../../releases).
2. Open the file. Minecraft imports both packs.
3. In the world settings, turn on Arsenal under behavior packs and also under resource packs.
4. In game, type `/arsenal:kit` to get the weapons, or `/arsenal:menu` for help.

You need Minecraft Bedrock 1.26.30 or later.

### Choosing the language

English and French are in the same file. The first time you open a world with Arsenal, the game asks which one to use. The choice applies to everyone in that world, and you can change it later with `/arsenal:langue`, outside a match. Item names follow each player's own Minecraft language.

### Updating

Close the world, then open the new `.mcaddon` file. Minecraft replaces the old version, and your worlds pick up the new one the next time you open them, with their bases, batteries and campaign. A chat message confirms the update. Opening the same version twice, or an older one, changes nothing: Minecraft refuses or ignores it.

If the old version is still listed, delete it under Settings > Storage. Always back up your world before updating: Arsenal is a beta.

On a dedicated server, also put the new version number in `world_behavior_packs.json` and `world_resource_packs.json`.

Consoles cannot open a `.mcaddon` file. Host the world on a PC and let console players join it: they receive the packs when they connect.

## Install on Java (beta)

The Java version needs Minecraft Java 1.21.1 and Fabric. See [java/README.en.md](java/README.en.md). Bedrock and console players cannot join a Java world.

## Before you play

- The mod changes the player entity, so it can conflict with other add-ons that do the same.
- Command names are French in both languages: `/arsenal:langue` is the language, `/arsenal:quitter` gets you out of a stuck camera.
- Explosions really break blocks. `/arsenal:destruction` turns this off.

## Credits

Some sounds come from free recordings, all listed in [CREDITS.md](CREDITS.md).

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

## License

All rights reserved: you can play the mod, but not copy or republish it. See [LICENSE](LICENSE).
