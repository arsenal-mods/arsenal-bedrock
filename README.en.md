<p align="center"><img src="docs/images/bedrock-salve.webp" alt="Arsenal Bedrock: a missile salvo leaves the base at sunset" width="100%"></p>

<p align="center"><a href="README.md">Français</a> · <b>English</b></p>

# Arsenal Bedrock

**Dig a twelve-floor base, arm it, and blow up the one across the map.**

Arsenal is a missile warfare add-on for Minecraft Bedrock. Play it alone against the computer or with friends.

<p align="center"><a href="../../releases"><b>Download for Bedrock</b></a> &nbsp;·&nbsp; <a href="java/README.en.md"><b>Java version</b></a> &nbsp;·&nbsp; <a href="#install-and-play">Install</a></p>

> **The Bedrock version leaves beta with v55.1.** Still, back up your world before installing it, and [report](../../issues/new/choose) anything that goes wrong. The Java version is still a beta, and a Rust version is coming soon.

## Place one module and the ground opens

![The ground opens, a platform goes down and the twelve floors are built](docs/images/bedrock-construction.webp)

It takes a single item. Charges open the ground, a platform goes down, and the floors are built behind it. Once everything is in place, the turrets come up and the grass closes over.

## At the bottom, the reactor

![The reactor core running between its tanks](docs/images/bedrock-reacteur.webp)

It powers the whole base. If it goes, you lose, and it is what the other side is coming for.

## And when things go really wrong, it comes from space

![A satellite unfolds, drops a projectile, and it burns all the way down](docs/images/bedrock-frappe-orbitale.webp)

The orbital strike is the endgame weapon. The satellite unfolds, the projectile drops, and all that is left is a shaft through twelve floors.

## An attack in four steps

<table>
<tr><td width="50%" valign="top"><img src="docs/images/salve.jpg" alt="1. The salvo leaves" width="100%"><br><b>1. The salvo leaves</b><br>Six missiles leave the silos, each with its own path and its own job.</td><td width="50%" valign="top"><img src="docs/images/bedrock-defense.webp" alt="2. The defenses open fire" width="100%"><br><b>2. The defenses open fire</b><br>Radar gives the alert, Gatlings and air defense look for the target.</td></tr>
<tr><td width="50%" valign="top"><img src="docs/images/impact.jpg" alt="3. One gets through" width="100%"><br><b>3. One gets through</b><br>The floor it hits goes down, along with everything it kept running.</td><td width="50%" valign="top"><img src="docs/images/puits.jpg" alt="4. The base is open" width="100%"><br><b>4. The base is open</b><br>Go down and finish the job on foot, or strike again.</td></tr>
</table>

## Twelve floors, twelve weak spots

![Cutaway of the base, with the job of each floor](docs/images/base-en-coupe-en.jpg)

Without floor 3, the radar screens go dark. Without floor 7, the power goes, one system after another. Cables, air ducts and pipes can really be cut, fire moves from room to room, water rises, computers get hacked. All of it can be repaired, with the tool or by the crew.

![Moving through the control room, with a hologram of the base](docs/images/bedrock-salle-de-controle.webp)

Everything is run from the control room. The screens show the real state of the base, and every console is a station.

## The arsenal

![Artillery at sunset](docs/images/artillerie.jpg)

<table>
<tr><td width="50%" valign="top"><img src="docs/images/camion.jpg" alt="About twenty missiles" width="100%"><br><b>About twenty missiles</b><br>Cruise, ballistic or hypersonic, from a silo, a launcher or a truck.</td><td width="50%" valign="top"><img src="docs/images/arme.jpg" alt="Guns that kick" width="100%"><br><b>Guns that kick</b><br>From the pistol to the minigun, with magazines, a gun bench and an x4 to x24 scope.</td></tr>
</table>

There are also seventeen artillery pieces, planes, drone swarms and an FPV drone you fly yourself. To hold them off: radar, air defense, lasers, anti-drone nets and decoys.

## Ways to play

- **Battles between bases**, with two, three or four teams. The computer fills the empty seats.
- **Base raid**: weaken it from afar, get in, and plant the charges at the bottom.
- **Solo campaign** of twelve missions, against commanders who each fight their own way.
- **TNT Wars**, between fortresses floating in the sky.
- **Operator console**: ready-made matches, and rules you can change while playing.

## Playing as a faction

Create a faction with `/arsenal:faction`, or the "Faction" button in `/arsenal:menu`, then invite your friends. Bases are shared: every member can command them, fire, repair and go through the doors. Only the player who placed a base can fold it, and it stays with the faction if they leave.

![A TNT Wars fortress](docs/images/java-tnt-wars.jpg)

The animations were filmed in the Bedrock version, on PC, with graphics at maximum. The construction one is sped up. The still pictures come from the Java version, which has the same models and textures. For the cutaway, the ground in front of the base was removed.

## Install and play

| | Arsenal Bedrock (this page) | [Arsenal Java](java/README.en.md) |
|---|---|---|
| Minecraft | Bedrock 1.26.30 or later | Java 1.21.1 with Fabric |
| File to get | `Arsenal_Bedrock_vXX.mcaddon` | `Arsenal_Java_vXX.jar` |
| Languages | English and French | English and French |
| Status | stable release | beta |

Both are on the [releases](../../releases) page. They don't play together: Bedrock and console players cannot join a Java world.

1. Download `Arsenal_Bedrock_vXX.mcaddon` from the [releases](../../releases).
2. Open the file. Minecraft imports both packs.
3. In the world settings, turn on Arsenal under behavior packs and also under resource packs.
4. In game, type `/arsenal:kit` to get the weapons, or `/arsenal:menu` for help.

You need Minecraft Bedrock 1.26.30 or later.

Consoles cannot open a `.mcaddon` file. Host the world on a PC and let console players join it: they receive the packs when they connect.

<details>
<summary><b>Choosing the language</b></summary>

English and French are in the same file. The first time you open a world with Arsenal, the game asks which one to use. The choice applies to everyone in that world, and you can change it later with `/arsenal:langue`, outside a match. Item names follow each player's own Minecraft language.

</details>

<details>
<summary><b>Updating</b></summary>

Close the world, then open the new `.mcaddon` file. Minecraft replaces the old version, and your worlds pick up the new one the next time you open them, with their bases, batteries and campaign. A chat message confirms the update. Opening the same version twice, or an older one, changes nothing: Minecraft refuses or ignores it.

If the old version is still listed, delete it under Settings > Storage. Always back up your world before updating.

On a dedicated server, also put the new version number in `world_behavior_packs.json` and `world_resource_packs.json`.

</details>

<details>
<summary><b>Before you play</b></summary>

- The mod changes the player entity, so it can conflict with other add-ons that do the same.
- Command names are French in both languages: `/arsenal:langue` is the language, `/arsenal:quitter` gets you out of a stuck camera, `/arsenal:diagnostic` shows the latest errors to paste into a report.
- Explosions really break blocks. `/arsenal:destruction` turns this off.

</details>

## Credits

Some sounds come from free recordings, all listed in [CREDITS.md](CREDITS.md).

NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.

## License

All rights reserved: you can play the mod, but not copy or republish it. See [LICENSE](LICENSE).
