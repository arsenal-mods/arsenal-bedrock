<p align="center"><img src="../docs/images/accueil-java.webp" alt="Arsenal Java: a truck launches a missile at sunset" width="100%"></p>

<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

# Arsenal Java

**Dig a twelve-floor base, arm it, and blow up the one across the map.**

Arsenal is a modern warfare mod. You dig a twelve-floor base, fill it with missiles and defences, and try to blow up the reactor of the one across the map. Around that, there are firearms, artillery, drones and a solo campaign.

This page is about the Minecraft Java version. It is a copy of [Arsenal Bedrock](../README.en.md) 56.5, the original add-on.

> Back up your world before installing it. Updates are on the way, and every [bug report](../../../issues/new/choose) helps.

English and French are in the same file. The first time you open a world, the game asks which one to use. The choice applies to everyone in that world, and `/arsenal:langue` changes it later, outside a match. Item names follow each player's own Minecraft language.

![The ground opens and the twelve floors are built](../docs/images/construction.webp)

![The reactor lights up in the dark](../docs/images/reacteur-allumage.webp)

![An orbital strike goes through the whole base](../docs/images/frappe-orbitale.webp)

The animations come from the game, sped up or shortened.

## Install

You need Minecraft Java 1.21.1 and Fabric 0.16 or later.

1. Install [Fabric](https://fabricmc.net/use/installer/) for Minecraft 1.21.1.
2. Download `Arsenal_Java_v56.5.jar` from the [releases](../../../releases).
3. Put it in your `mods` folder (`%appdata%\.minecraft\mods` on Windows).
4. Start the Fabric profile.

Fabric API is already inside the file. On a server, the mod has to be installed on the server and by every player.

### Updating

Close Minecraft, replace the old `.jar` with the new one in `mods`, then open your world again. Bases, batteries and the campaign are kept, and a chat message confirms the update. If you forget to remove the old file, Fabric uses the newer one.

## First steps

Start in a creative world with `/arsenal:kit` (guns), `/arsenal:kit_equipement` (grenades and protection) and `/arsenal:kit_missiles` (everything that flies).

| Input | What it does |
|---|---|
| Right click | shoot, throw, place, open a machine's menu |
| Left click | reload |
| Sneak | look through the scope, lock on with the missile launcher |
| Scroll, while scoped | change the zoom |
| Left click with the radar tablet | open the radar console |
| Sneak or walk backwards | leave a camera, a turret or the radar |

For a first match, run `/arsenal:operateur` and pick "First guided match". It teaches four moves, then starts a real battle against the computer.

## What's in it

![An assault rifle firing](../docs/images/arme.jpg)

The guns go from the pistol to the 12.7 anti-materiel rifle, each with its own magazine, recoil and range. The sniper rifle zooms from x4 to x24. There are also rocket and missile launchers, a flamethrower, a portable mortar, C4, mines and six kinds of grenades.

![A salvo leaving the base](../docs/images/salve.jpg)

About twenty missiles, all with a different job: some dig, some cut the power, some only blind the defences so that the next salvo gets through. The seventeen artillery pieces include the CAESAR, PzH 2000, HIMARS and Grad. You can also send planes and drone swarms, or fly an FPV drone yourself.

![Launcher, turrets and radar](../docs/images/java-defenses.jpg)

To stop all that, you layer radar, anti-air batteries, Gatling turrets, lasers and anti-drone nets. They work on their own, but a player on the radar console does better.

![Cutaway of the base, with the job of each floor](../docs/images/base-en-coupe-en.jpg)

![The control room](../docs/images/salle-de-controle.jpg)


The largest base has twelve floors, each with a job. Lose the third and your radar screens go blank. Lose the seventh and the power goes, one system after another. Cables, air ducts and pipes can really be cut, fire spreads from room to room, and computers can be hacked.

Game modes: battles between two to four bases, a raid on an enemy base, a twelve-mission solo campaign, TNT Wars, and an operator console with ready-made scenarios.

## Factions

`/arsenal:faction` creates a faction and invites players. Its members share their bases: commands, firing, repairs and doors. Only the player who placed a base can fold it, and it stays with the faction if they leave.

The countries, territory and wars of Arsenal Bedrock 58 are not in the Java version yet.

## What has been tried

It has been tried in Minecraft 1.21.1: guns, explosives, FPV drone, menus, base building and a long battle against the computer.

Not checked yet: multiplayer and dedicated servers, frame rate on a PC with a graphics card, sound balance, and full playthroughs of the campaign, the base raid and TNT Wars (all three do start).

Bedrock and console players cannot join a Java world. New features come to Bedrock first, so this version will lag behind a little.

## If something goes wrong

- The game won't start: check that the profile is 1.21.1 and that there is only one Arsenal file in `mods`.
- Stuck in a camera view: type `/arsenal:quitter`.
- Explosions wreck your world: `/arsenal:destruction` turns block damage off.
- Anything else: open a [report](../../../issues/new/choose), say what you were doing, and attach `latest.log` from `.minecraft\logs`.

## Credits and license

Sounds and libraries are listed in [CREDITS.md](../CREDITS.md). All rights reserved for the rest: you can play the mod, but not copy or republish it ([LICENSE](../LICENSE)).

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.
