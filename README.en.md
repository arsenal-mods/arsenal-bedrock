<p align="center"><img src="docs/images/banniere.jpg" alt="Arsenal, weapons, missiles and underground bases for Minecraft Bedrock" width="100%"></p>

<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

# Arsenal

Arsenal is a Minecraft Bedrock add-on that is mainly about modern warfare: missile warfare and base defence. It also adds firearms, artillery and twelve-floor underground bases. You can fight with two or three bases, play TNT Wars, raid an enemy base or go through the solo campaign (twelve missions).

The Bedrock version is fully playable in English. The Java version is still in French.

## Beta

Arsenal is only a beta for now. There are bugs left, so back up your world before installing it. Updates are on the way. There is also a [Java version](java/README.en.md), in beta too, and a Rust version is coming soon.

Found a problem? Please don't hesitate to [report it](../../issues/new/choose).

## The short version

The guns have magazines and recoil, and there is a sniper rifle with x4 to x24 zoom, grenades, C4 and rocket launchers.

For long range, cruise, ballistic and hypersonic missiles each fly their own way, along with launcher trucks, artillery, planes and drones. To stop them you get radar, anti-air batteries, lasers, anti-drone nets and decoys.

Your base has a control room, a reactor, power, water and ventilation. Any of it can break, burn, flood or get hacked, and all of it can be repaired.

![Launcher trucks](docs/images/camions.jpg)

These images are rendered from the mod's models. They are not in-game screenshots.

## Install on Bedrock

1. Download `Arsenal_vXX.mcaddon` from the [releases](../../releases).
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
