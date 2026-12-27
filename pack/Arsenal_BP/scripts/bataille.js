import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system, EasingType, GameMode, DisplaySlotId, ObjectiveSortOrder, WeatherType, LocationWaypoint, WaypointTexture, ItemStack, EquipmentSlot } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { gens, add, quiet, fx, sound, own, report, hud, state, ask, live, creative, countAmmo, explode, giveKit, imposer, illimite, shake, rnd, GUNS, CLIPS, world_, monde } from "./main.js";
import { bases, flat, flying, jammed, icon, save as saveBases, stopAll, tell, visual, drop } from "./missiles.js";
import { friend, sendPlane, sendSwarm } from "./radar.js";
import { COUL, equipeDe, jeu, lies, palier, regles, enLigne } from "./equipes.js";
import { abandonner, begin, garnir, local, marquerEquipe, neuf, pt, refuse, replier, sauverForts, tousForts, vie, working } from "./forts.js";
import { coeur, jauge, maxCoeur, PV, quandBlesse, soigner } from "./reacteur.js";
import { appeler, bouclierDe, lever, maBase, ravitailler, soutienMenu, toutPret } from "./soutien.js";
import { avancer, enPanne, etageDe, etages, forme, HANGAR, marche, nomEtage, quandEtage, reveil, sante, tour } from "./etages.js";
import { intendance } from "./quota.js";
import { lancerAssaut, tenirSalve } from "./assaut.js";
import { enChoix, oublier, reboucher, reprendreFrappe, suites, sursis } from "./orbite.js";
import { combler, enReparation, ouvrirCarnet } from "./cratere.js";
import { intrusDe } from "./hostile.js";
import { nettoyer, porteur, poserOgive, reperes } from "./terrain.js";
import { equipageMenu } from "./equipage.js";
import { bilan, bilanTexte, carteMenu, tenirCartes } from "./cartes.js";
import { appliquerRegle, debutVagues, ECLAIR, record, regle, tenirEclair, tenirVagues } from "./vagues.js";
import { coup, gros, prevu } from "./etat.js";
import { absent, occupe, quitter, rappel, rentrer, suivre, ecran } from "./corps.js";
import { cameraMenu } from "./cameras.js";
import { home, missile, OUTFITS } from "./confort.js";
import { PLANS } from "./plans.js";
import { oublierCyber, pirateIA, remonter } from "./cyber.js";
import { degeler, operateurMenu, tenirPause } from "./operateur.js";
import { remplirEau } from "./eau.js";
import { humide } from "./forts.js";
import { rearmer } from "./defenses.js";
import { placerSites, porteNoyau, SITES } from "./breche.js";
import { auCamp, canonDe, combat, debut, diplomatie, facteur, fermerTrois, filtrer, menuCanon, menuPacte, menuRebelle, rebelle, seconde } from "./trois.js";
import { convoi, fermerMoments, meilleurs, ouverture, palmares } from "./moments.js";
import { cacher, cacherMenu, dessein, fermerLigne, mainMenu, poserTrain, revenir, secondeLigne, viserLigne } from "./ligne.js";
import { guide, guider } from "./guide.js";
import { avancee, debutCombat, debutPartie, encore, evenementPlus, exclu, fermerPartie, interdit, mancheSuivante, mut, noterManche, pasEvenement, posthume, score, seconder, uniteScore } from "./partie.js";
import { BUTS } from "./scenarios.js";
import { toutSouder } from "./reseaux.js";
import { annulerCamp, campagneMenu, combatCamp, debutCamp, fermerCamp, finCamp, menuMission, placerCamp, prepCamp, reperesCamp, reprendreCamp, titreFin, titreMission, vivreCamp } from "./campagne.js";
import { priseMenu } from "./prise.js";
import { penserChef } from "./chefs.js";
import { calme } from "./calme.js";
const boucle = boucles("bataille");

// ===================== BATAILLE ENTRE BASES =====================
// Chaque équipe reçoit une base et doit détruire le réacteur de l'autre. Sites, largages et soutiens permettent de revenir dans la partie.
const STORE = "arsenal:bataille", RADIO = "arsenal:emetteur"; export const TYPES = ["mixte", "defense", "attaque", "ultime", "tour"], CHOIX = [4, 0, 1, 2, 3], DIST = [180, 240, 320, 420], DUREES = [15, 25, 40, 0];
const joueurs = gens;
export const save = () => quiet(() => garderMonde(STORE, jeu.b ? JSON.stringify(jeu.b) : undefined));
export const fort = (e) => tousForts().find((F) => F.id === e.fort);
export const de = (e) => joueurs().filter((p) => e.ids.includes(p.id));
export const nom = (e) => `${COUL[e.c].c}${COUL[e.c].n}§r`;
export const tous = (f) => { const B = jeu.b; for (const p of joueurs()) if (!B || p.dimension.id === B.d || equipeDe(p.id)) quiet(() => f(p)); };
export const dit = (t) => { if (!calme.on || calme.force) tous((p) => p.sendMessage(t)); };
/** Grand titre, sauf pour ceux qui ont un viseur ou une caméra à l'écran */
export function titre(p, a, b = "", t = 60) { const s = /** @type {any} */ (state(p)); if (s.scope) { hud(p, `${a} §r${b}`, t); return; } if (calme.on && !calme.force) return; quiet(() => p.onScreenDisplay.setTitle(a, { subtitle: b, fadeInDuration: 6, stayDuration: t, fadeOutDuration: 12 })); }

// ===================== MENU =====================
export async function batailleMenu(p) {
  const B = jeu.b;
  if (B) return enCours(p);
  const vieux = tousForts().filter((F) => F.ok && neuf(F) && F.d === p.dimension.id), f = new ActionFormData().title((EN ? "Battle between bases" : "Bataille entre bases")).body((EN ? "§7Each team has a twelve-floor underground base. Pierce them one by one, down to the §creactor§7, then guide the orbital strike.\n\n§f- Your missiles§7 pierce 4 floors, then 8 after 3 minutes, all 12 after 7.\n§f- Each floor hit§7 breaks down: radar, ammo, power...\n§f- Breach§7: enemy radar or power cut, their air defense is blind for 45 seconds.\n§f- Outside§7: three sites to capture, a warhead in the center.\n§f- The losing team§7 reloads faster. Unlimited ammo for everyone." : "§7Chaque équipe a une base souterraine de douze étages. Perce-les un à un, jusqu'au §créacteur§7, puis guide la frappe orbitale.\n\n§f- Tes missiles§7 percent 4 étages, puis 8 après 3 minutes, les 12 après 7.\n§f- Chaque étage touché§7 tombe en panne : radar, munitions, courant...\n§f- Brèche§7 : radar ou courant ennemi coupé, leur DCA est aveugle 45 secondes.\n§f- Dehors§7 : trois sites à prendre, une ogive au centre.\n§f- L'équipe en retard§7 recharge plus vite. Munitions illimitées pour tous."))
    .button((EN ? "§l§6Solo campaign§r\n§8twelve missions, five enemy commanders" : "§l§6Campagne solo§r\n§8douze missions, cinq commandants ennemis"), icon("arsenal:dossier_campagne")).button((EN ? "§l§6Base raid§r\n§8attack, break in, destroy the reactor" : "§l§6Prise de la base§r\n§8attaquer, entrer, détruire le réacteur"), icon("arsenal:module_tour")).button((EN ? "§l§2New battle§r\n§8every match type and every setting" : "§l§2Nouvelle bataille§r\n§8toutes les parties et tous les réglages"), icon("arsenal:module_ultime")).button((EN ? `With the bases already placed
§8${vieux.length} found here` : `Avec les bases déjà posées\n§8${vieux.length} trouvée${vieux.length > 1 ? "s" : ""} ici`), icon("arsenal:module_mixte")).button((EN ? "Alone against the computer\n§8twelve-floor base, no time limit" : "Seul contre l'ordinateur\n§8base de douze étages, sans limite de temps"), icon("arsenal:drone_kamikaze")).button((EN ? "§l§4Waves§r\n§8everyone together against the sky" : "§l§4Vagues§r\n§8tous ensemble contre le ciel") + (record() ? (EN ? `, record: ${record()}` : `, record : ${record()}`) : ""), icon("arsenal:m_multiple")).button((EN ? "§l§6Blitz match§r\n§810 minutes, small bases, one random rule" : "§l§6Partie éclair§r\n§810 minutes, petites bases, une règle au hasard"), icon("arsenal:grenade_flash")).button((EN ? "How to play" : "Comment jouer"), icon("arsenal:manuel")).button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const i_ = await ask(p, f);
  if (i_ === undefined) return; if (i_ === 0) return campagneMenu(p, () => batailleMenu(p)); if (i_ === 1) return priseMenu(p, () => batailleMenu(p)); const i = i_ - 2;
  if (i === 6) return home(p);
  if (i === 5) { await ask(p, new ActionFormData().title((EN ? "How to play" : "Comment jouer")).body(REGLES).button((EN ? "Got it" : "Compris"), "textures/ui/arrow_left")); return batailleMenu(p); }
  if (!hote(p)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cOnly an operator, or a player in creative, can start a battle" : "§cSeul un opérateur, ou un joueur en créatif, peut lancer une bataille"), 80); return; }
  if (p.dimension.id !== "minecraft:overworld") { own(p, "etabli_erreur"); hud(p, (EN ? "§cThe battle takes place in the Overworld" : "§cLa bataille se joue dans le monde normal"), 60); return; }
  if (i === 2) return lancer(p, { ...BASE_OPTS }, [[p], []]);
  if (i === 3) return lancer(p, { ...BASE_OPTS, dist: 0, duree: 3, relais: false, ev: false, mode: "vagues" }, [joueurs().filter((q) => q.dimension.id === p.dimension.id)]);
  if (i === 4) { const l = joueurs().filter((q) => q.dimension.id === p.dimension.id); return lancer(p, { ...BASE_OPTS, type: 0, dist: 0, prep: 1, minutes: 10, mode: "eclair" }, l.length > 1 ? [l.filter((_, k) => k % 2 === 0), l.filter((_, k) => k % 2)] : [l, []]); }
  if (i === 1 && vieux.length < 2) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou need at least two bases of this version, in different places" : "§cIl faut au moins deux bases de cette version, à des endroits différents"), 80); return; }
  if (i === 0) return operateurMenu(p, () => batailleMenu(p)); return reglages(p, true);
}
export const hote = (p) => creative(p) || joueurs().length === 1 || quiet(() => Number(p.commandPermissionLevel) >= 1) || jeu.b?.hote === p.id;
export const BASE_OPTS = { type: 4, dist: 1, prep: 2, duree: 3, relais: true, ev: true, equip: true, survie: true, jour: true, ia: 1, vieux: false, cartes: true, cyber: true, usure: true, v: "", pactes: true, rebelle: true };
/** Durée du combat en minutes ; 0 : sans limite */
export const minutes = (B) => B.opts.minutes ?? DUREES[B.opts.duree];
const REGLES$ = () => ((EN ? `§l1. Preparation§r
The bases are built and everyone spawns in their own, fully equipped. No firing allowed. The blue pads take you from one floor to another.

§l2. The twelve floors§r
Each floor has one system. Hit two or three times, it breaks down: no more radar, no more reloading, no more power... Repair it on the spot with the tool. Missiles pierce 4 floors, 8 after 3 minutes, all 12 after 7 minutes.

§l3. Attacking§r
Attack console: target floor, trajectory, decoys, immediate departure or in 60 seconds. The electromagnetic cannon shuts down their defenses for thirty seconds. A raider can sabotage the radar, the ammo, the power or the reactor. Explosives stuck to the reactor take at most half its health, then it locks down for two minutes.

§l4. Defending§r
Everything is unlimited, only reload time matters: a silo is back in 25 seconds. An empty air defense stops for twenty seconds, and that is when to strike. On the radar console, a flickering echo is a decoy: use it so your air defense ignores it.

§l5. The orbital strike§r
Enemy reactor destroyed: place the guidance antenna outside, within 70 blocks of their base, and protect it for 60 seconds. If they destroy it, their reactor restarts at 20%.

§l6. The end§r
The match lasts until only one base is left. Each floor that breaks down comes back weaker, and so does the reactor: no base holds forever. If you set a duration, the strongest base wins when time runs out, and the last two minutes are sudden death.

§l7. Hacking§r
Hacking console: one virus per system, cameras, radar, air defense, power, doors, air or consoles. Antivirus console: scan, clean, isolate, trace back. A rigged key planted on their consoles bypasses the firewall.

§l8. With three teams§r
Command Radio, Diplomacy: a three-minute pact with another base, damage between you divided by four. Betraying it blinds your ally for 45 seconds, but you take a third more damage.
Your base is gone? You become a rebel: a camp outside, raids, swarms, planes. Steal a power cell, bring it back to the camp, and your base restarts once at 40%.

§l9. Line of Fire§r
Three vital organs are hidden in your floors: lose all three and the base falls. An armored train runs between the bases: stay within ten blocks to push it. When it reaches the other side, it tears open three floors. Your base defends poorly while you are away. A missile shot down by hand sends a shot back at its silo.

§l10. Variants§r
Pick one in the operator console: shared cannon, hot potato, secret target, cold war, blackout, or random.` : `§l1. Préparation§r
Les bases se construisent et chacun apparaît dans la sienne, équipé. Aucun tir possible. Les bornes bleues mènent d'un étage à l'autre.

§l2. Les douze étages§r
Chaque étage a un équipement. Touché deux ou trois fois, il tombe en panne : plus de radar, plus de recharge, plus de courant... Répare-le sur place avec l'outil. Les missiles percent 4 étages, 8 après 3 minutes, les 12 après 7 minutes.

§l3. Attaquer§r
Pupitre Attaque : étage visé, trajectoire, leurres, départ immédiat ou dans 60 secondes. Le canon électromagnétique coupe leurs défenses trente secondes. Un commando peut saboter le radar, les munitions, le courant ou le réacteur. Des explosifs collés au réacteur lui prennent au plus la moitié de sa vie, puis il se verrouille deux minutes.

§l4. Se défendre§r
Tout est illimité, seul le temps de recharge compte : un silo revient en 25 secondes. Une DCA vidée s'arrête vingt secondes, et c'est là qu'il faut frapper. À la console radar, un écho qui tremble est un leurre : utilise-le pour que ta DCA l'ignore.

§l5. La frappe orbitale§r
Réacteur ennemi détruit : pose l'antenne de guidage dehors, à moins de 70 blocs de leur base, et protège-la 60 secondes. S'ils la détruisent, leur réacteur repart à 20 %.

§l6. Fin§r
La partie dure jusqu'à ce qu'il ne reste qu'une base. Chaque étage tombé en panne revient moins solide, le réacteur aussi : aucune base ne tient éternellement. Avec une durée choisie, la base la plus solide gagne à la fin du temps, et les deux dernières minutes sont en mort subite.

§l7. Piratage§r
Console Piratage : un virus par système, caméras, radar, DCA, courant, portes, air ou pupitres. Console Antivirus : analyser, nettoyer, isoler, remonter la trace. Une clé piégée, plantée sur leurs pupitres, passe le pare-feu.

§l8. À trois§r
Émetteur, Diplomatie : un pacte de trois minutes avec une autre base, dégâts divisés par quatre entre vous. Le trahir aveugle ton allié 45 secondes, mais tu encaisses un tiers de plus.
Ta base est rasée ? Tu deviens rebelle : un camp dehors, des raids, des essaims, des avions. Vole un noyau, rapporte-le au camp, et ta base repart une fois à 40 %.

§l9. Ligne de feu§r
Trois organes vitaux sont cachés dans tes étages : perds les trois et la base tombe. Un train blindé roule entre les bases : reste à moins de dix blocs pour le pousser. Arrivé chez l'autre, il ouvre trois étages. Ta base se défend mal quand tu n'y es pas. Un missile abattu à la main renvoie un tir sur son silo.

§l10. Variantes§r
Au choix dans la console d'opérateur : canon commun, patate chaude, cible secrète, guerre froide, blackout, ou au hasard.`));
let REGLES = REGLES$(); bilingue(REGLES$, () => REGLES, (v) => { REGLES = v; });
async function formulaire(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; return !r || r.canceled || !r.formValues ? undefined : r.formValues.filter((/** @type {any} */ v) => v !== undefined && v !== null); }
async function reglages(p, vieux) {
  const n = joueurs().length, V = await formulaire(p, new ModalFormData().title((EN ? "New battle" : "Nouvelle bataille"))
    .dropdown((EN ? "Teams" : "Équipes"), [(EN ? "2 teams" : "2 équipes"), (EN ? "3 teams" : "3 équipes"), (EN ? "4 teams" : "4 équipes")], { defaultValueIndex: 0 })
    .dropdown((EN ? "Base for each team" : "Base de chaque équipe"), CHOIX.map((t) => PLANS[TYPES[t]].n), { defaultValueIndex: 0 })
    .dropdown((EN ? "Distance between bases" : "Distance entre les bases"), DIST.map((d) => (EN ? `${d} blocks` : `${d} blocs`)), { defaultValueIndex: 1 })
    .slider((EN ? "Preparation (minutes)" : "Préparation (minutes)"), 1, 10, { valueStep: 1, defaultValue: 3 })
    .dropdown((EN ? "Combat duration" : "Durée du combat"), DUREES.map((d) => (d ? `${d} minutes` : (EN ? "no limit" : "sans limite"))), { defaultValueIndex: 3 })
    .toggle((EN ? "Upgrades to choose every 4 minutes" : "Améliorations au choix toutes les 4 minutes"), { defaultValue: true }).toggle((EN ? "Hacking and viruses" : "Piratage et virus"), { defaultValue: true }).toggle((EN ? "Wear: a floor that broke down comes back weaker" : "Usure : un étage tombé en panne revient moins solide"), { defaultValue: true }).toggle((EN ? "Three sites to capture outside" : "Trois sites à prendre dehors"), { defaultValue: true }).toggle((EN ? "Events: airdrops, storms, bounties, warhead in the center" : "Événements : largages, orages, primes, ogive au centre"), { defaultValue: true })
    .toggle((EN ? "Equip the players (nothing is removed from inventories)" : "Équiper les joueurs (rien n'est retiré de l'inventaire)"), { defaultValue: true }).toggle((EN ? "Put everyone in survival" : "Mettre tout le monde en survie"), { defaultValue: true }).toggle((EN ? "Daylight and clear weather, no monsters" : "Plein jour et beau temps, sans monstres"), { defaultValue: true })
    .dropdown((EN ? "Team with no player: run by the computer" : "Équipe sans joueur : tenue par l'ordinateur"), [(EN ? "Easy" : "Facile"), "Normal", (EN ? "Hard" : "Difficile")], { defaultValueIndex: 1 }).submitButton((EN ? "Choose the teams" : "Choisir les équipes")));
  if (!V) return batailleMenu(p);
  const o = { type: CHOIX[Number(V[1])], dist: Number(V[2]), prep: Number(V[3]), duree: Number(V[4]), cartes: !!V[5], cyber: !!V[6], usure: !!V[7], relais: !!V[8], ev: !!V[9], equip: !!V[10], survie: !!V[11], jour: !!V[12], ia: Number(V[13]), vieux }, k = Number(V[0]) + 2;
  const qui = joueurs(), noms = [...Array.from({ length: k }, (_, i) => COUL[i + 1].n), (EN ? "Spectator" : "Spectateur")], g = new ModalFormData().title((EN ? "Team line-up" : "Composition des équipes"));
  qui.forEach((q, i) => g.dropdown(q.name, noms, { defaultValueIndex: n === 1 ? 0 : i % k }));
  const W = await formulaire(p, g.submitButton((EN ? "§lSTART THE BATTLE" : "§lLANCER LA BATAILLE")));
  if (!W) return batailleMenu(p);
  const eq = Array.from({ length: k }, () => /** @type {any[]} */ ([])); qui.forEach((q, i) => { if (q.isValid && Number(W[i]) < k) eq[Number(W[i])].push(q); });
  if (eq.every((l) => !l.length)) { hud(p, (EN ? "§cYou need at least one player in a team" : "§cIl faut au moins un joueur dans une équipe"), 60); return; }
  return lancer(p, o, eq);
}
async function enCours(p, plus = false) {
  if (jeu.b?.camp && !plus) return menuMission(p, () => enCours(p, true)); const B = jeu.b, e = equipeDe(p.id), F = e && fort(e), f = new ActionFormData().title(B.camp ? (EN ? "Mission in progress" : "Mission en cours") : (EN ? "Battle in progress" : "Bataille en cours")).body((EN ? `${tableau()}\n\n§7${B.phase === "cine" ? "Orbital strike" : B.phase === "combat" ? (minutes(B) ? `Time left: §f${mmss(B.reste)}` : "No time limit") : B.phase === "prep" ? `Preparation: §f${mmss(B.reste)}` : "Setting up"}` : `${tableau()}\n\n§7${B.phase === "cine" ? "Frappe orbitale" : B.phase === "combat" ? (minutes(B) ? `Temps restant : §f${mmss(B.reste)}` : "Sans limite de temps") : B.phase === "prep" ? `Préparation : §f${mmss(B.reste)}` : "Mise en place"}`)), acts = [], put = (t, i, x) => { f.button(t, icon("arsenal:" + i)); acts.push(x); };
  if (F?.main) put((EN ? "§l§eUPGRADE TO CHOOSE§r\n§8one card out of three" : "§l§eAMÉLIORATION À CHOISIR§r\n§8une carte sur trois"), "piece", () => carteMenu(p, F, () => enCours(p)));
  if (enLigne() && F && B.phase === "prep") put((EN ? "§l§cMy secret base§r\n§8hide the three organs and two decoys" : "§l§cMa base secrète§r\n§8cacher les trois organes et deux leurres"), "module_tour", () => cacherMenu(p)); if (enLigne() && F && (B.phase === "prep" || (B.ecoule ?? 0) < 60)) put((EN ? "My hand of eight\n§8the support cards you bring" : "Ma main de huit\n§8les soutiens que tu emportes"), "emetteur", () => mainMenu(p));
  if (F) put((EN ? "§l§6Support§r\n§8shield, strikes, resupply" : "§l§6Soutiens§r\n§8bouclier, frappes, ravitaillement"), "emetteur", () => soutienMenu(p, F, () => enCours(p)));
  if (e && !e.out && diplomatie()) put((EN ? `§l§bDiplomacy§r
§8${B.pacte ? "a pact is active" : B.offre?.b === e.c ? "a pact is offered to you" : "sign a pact, or betray it"}` : `§l§bDiplomatie§r\n§8${B.pacte ? "un pacte est en cours" : B.offre?.b === e.c ? "un pacte t'est proposé" : "signer un pacte, ou le trahir"}`), "piece", () => menuPacte(p, () => enCours(p)));
  if (canonDe(p)) put((EN ? "§l§6Shared cannon§r\n§8choose the base it aims at" : "§l§6Canon commun§r\n§8choisir la base qu'il vise"), "designateur", () => menuCanon(p));
  if (e) put((EN ? "Change loadout\n§8in your base, gear is topped up" : "Changer de tenue\n§8dans ta base, l'équipement est complété"), "gilet", () => tenue(p, e));
  if (F && tour(F)) put((EN ? "Crew\n§8three men, one post each" : "Équipage\n§8trois hommes, un poste chacun"), "outil", () => equipageMenu(p, F, () => enCours(p)));
  if (e && B.phase !== "pose" && B.phase !== "cine" && !B.camp?.depot && porteur() !== p) put((EN ? "Return to base\n§8ten seconds without moving" : "Revenir à la base\n§8dix secondes sans bouger"), "module_defense", () => rappelBase(p, e));
  if (!e) put((EN ? "Watch the cameras\n§8from every team" : "Regarder les caméras\n§8celles de toutes les équipes"), "camera", () => cameraMenu(p, () => enCours(p)));
  if (!e) put((EN ? "Join the battle\n§8the smallest team" : "Rejoindre la bataille\n§8l'équipe la moins nombreuse"), "designateur", () => rejoindre(p));
  if (B.phase === "prep" && hote(p)) put((EN ? "§2Start right now" : "§2Commencer tout de suite"), "detonateur", () => { B.reste = 6; hud(p, (EN ? "§aStarting in a few seconds" : "§aDépart dans quelques secondes"), 40); });
  put((EN ? "How to play" : "Comment jouer"), "manuel", async () => { await ask(p, new ActionFormData().title((EN ? "How to play" : "Comment jouer")).body(REGLES).button((EN ? "Got it" : "Compris"), "textures/ui/arrow_left")); return enCours(p); });
  if (e && !B.camp && B.phase !== "cine") put((EN ? "Leave the battle\n§8the computer takes over your base" : "Quitter la bataille\n§8l'ordinateur prend ta base"), "drone_recon", () => quitterBataille(p, e));
  if (hote(p)) put((EN ? "§6Operator console§r\n§8pause, teams, events, winner" : "§6Console d'opérateur§r\n§8pause, équipes, événements, vainqueur"), "console_operateur", () => operateurMenu(p));
  if (hote(p) && !B.camp) put((EN ? "§4Stop the battle" : "§4Arrêter la bataille"), "brouilleur", async () => { const i = await ask(p, new ActionFormData().title((EN ? "Stop the battle" : "Arrêter la bataille")).body((EN ? "§7Nobody wins. The bases stay in place." : "§7Personne ne gagne. Les bases restent en place.")).button((EN ? "§4Stop" : "§4Arrêter")).button((EN ? "Keep playing" : "Continuer à jouer"))); if (i === 0) { dit((EN ? "§6[BATTLE] §7Stopped by " : "§6[BATAILLE] §7Arrêtée par ") + p.name); ranger(); combler(); } });
  const i = await ask(p, f); if (i !== undefined) return acts[i]?.();
}
export const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
export function tableau() { return jeu.b.eq.map((/** @type {any} */ e) => { const F = fort(e), v = F ? (e.out ? 0 : sante(F)) : 1; return (EN ? `${nom(e)} ${jauge(v, 20, COUL[e.c].c)} §f${Math.round(v * 100)} %${e.ia ? " §8(computer)" : ""}${F && tour(F) && !e.out ? ` §7reactor ${Math.round(Math.max(0, F.hp) / 10)}%, ${enPanne(F)} floor${enPanne(F) > 1 ? "s" : ""} down` : ""}${avancee(e) && !e.out ? `\n§e${avancee(e)}` : ""}\n§8${e.noms.join(", ")}` : `${nom(e)} ${jauge(v, 20, COUL[e.c].c)} §f${Math.round(v * 100)} %${e.ia ? " §8(ordinateur)" : ""}${F && tour(F) && !e.out ? ` §7réacteur ${Math.round(Math.max(0, F.hp) / 10)} %, ${enPanne(F)} étage${enPanne(F) > 1 ? "s" : ""} en panne` : ""}${avancee(e) && !e.out ? `\n§e${avancee(e)}` : ""}\n§8${e.noms.join(", ")}`); }).join("\n"); }

// ===================== MISE EN PLACE =====================
/** Remplace un joueur absent, ou l'ordinateur, pour construire et tirer */
export const fantome = (id, name, dim, at) => /** @type {any} */ ({ id, name, dimension: dim, location: at, isValid: false, isSneaking: false, typeId: "arsenal:fantome", commandPermissionLevel: 0, getGameMode: () => "Survival", getDynamicProperty: () => undefined, setDynamicProperty() {}, getComponent: () => undefined, getViewDirection: () => ({ x: 0, y: 0, z: 1 }), getRotation: () => ({ x: 0, y: 0 }), getHeadLocation: () => at, playSound() {}, sendMessage() {}, onScreenDisplay: { setActionBar() {}, setTitle() {} }, camera: {}, spawnParticle() {} });
export function zone(id, dim, x, z, r) { quiet(() => world.tickingAreaManager.removeTickingArea(id)); return quiet(() => { world.tickingAreaManager.createTickingArea(id, { dimension: dim, from: { x: x - r, y: -64, z: z - r }, to: { x: x + r, y: 319, z: z + r } }).catch((e) => noter(e)); return true; }); }
const SOFT = /leaves|_log|_wood|short_grass|tall_grass|fern|snow_layer|vine|flower|bush|mushroom|sapling|bamboo|cactus|sugar_cane|dandelion|poppy|tulip|orchid|allium|daisy|lily/;
/** Hauteur du terrain naturel ; négatif si c'est de l'eau */
export function sol(dim, x, z) { let b = quiet(() => dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })); for (let i = 0; b && i < 40 && (b.isAir || SOFT.test(b.typeId)); i++) b = quiet(() => b.below()); return b ? { y: b.location.y, eau: humide(b) || humide(quiet(() => b.above())) } : undefined; }
const DIR4 = [{ x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 1, z: 0 }];
export function lancer(p, opts, eq) {
  if (jeu.b) return; if (jeu.t) { own(p, "etabli_erreur"); hud(p, (EN ? "§6A TNT Wars match is in progress" : "§6Une partie de TNT Wars est en cours"), 60); return; } if (enReparation()) { own(p, "etabli_erreur"); hud(p, (EN ? "§6The last battlefield is being restored: try again in a few seconds" : "§6Le terrain de la dernière bataille se remet en état : réessaie dans quelques secondes"), 80); return; }
  const dim = p.dimension, c = { x: Math.floor(p.location.x), z: Math.floor(p.location.z) }, v = p.getViewDirection(), a0 = Math.atan2(v.z, v.x), n = eq.length, vieux = opts.vieux ? tousForts().filter((F) => F.ok && neuf(F) && F.d === dim.id && !working(F)) : [];
  if (opts.vieux && vieux.length < n) { own(p, "etabli_erreur"); hud(p, (EN ? `§c${n} bases are needed, there are ${vieux.length}` : `§cIl faut ${n} bases, il y en a ${vieux.length}`), 70); return; }
  const bas = sol(dim, c.x, c.z)?.y ?? p.location.y, fond = quiet(() => dim.heightRange.min) ?? -64;
  const creux = 4 - (opts.garde ? 0 : PLANS[TYPES[opts.type]].bas); if (!opts.vieux && bas - fond < creux) { own(p, "etabli_erreur"); hud(p, (EN ? `§cThe ground is too close to the bottom of the world §8- ${creux} blocks of depth are needed` : `§cLe sol est trop près du fond du monde §8- il faut ${creux} blocs de profondeur`), 140); p.sendMessage((EN ? `§6[BATTLE] §7This base goes ${creux - 4} blocks underground, and the bottom of the world is only ${Math.max(0, Math.round(bas - fond))} blocks down here. Start the battle in a normal world, on ground above level ${fond + creux}, or choose a small base.` : `§6[BATAILLE] §7Cette base descend à ${creux - 4} blocs sous terre, et le fond du monde n'est qu'à ${Math.max(0, Math.round(bas - fond))} blocs ici. Lance la bataille dans un monde normal, sur un terrain au-dessus du niveau ${fond + creux}, ou choisis une petite base.`)); return; }
  if (opts.vieux && opts.mode === "eclair" && n > vieux.length) return;
  const G = quiet(() => world.gameRules), avant = { inv: G?.keepInventory, mob: G?.doMobSpawning, pvp: G?.pvp, imm: G?.doImmediateRespawn, jour: G?.doDayLightCycle, heure: quiet(() => world.getTimeOfDay()) };
  const B = /** @type {any} */ (jeu.b = { phase: "pose", hote: p.id, d: dim.id, c, opts, reste: 0, avant, st: {}, regle: opts.mode === "eclair" ? ECLAIR[Math.floor(Math.random() * ECLAIR.length)].k : undefined, seuils: opts.minutes ? [120, 270] : [180, 420], zones: /** @type {any[]} */ ([]), k: 1 / (1 + 0.2 * (Math.max(1, ...eq.map((l) => l.length)) - 1)), ev: 0, orage: 0, prime: 0,
    camp: opts.camp, eq: eq.map((l, i) => ({ c: i + 1, ty: opts.types?.[i], ids: l.length ? l.map((q) => q.id) : ["ia:" + (i + 1)], noms: l.length ? l.map((q) => q.name) : [(EN ? "Computer" : "Ordinateur")], ia: !l.length, fort: undefined, rempart: false, x: 0, z: 0 })) });
  if (opts.forts) { B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => { if (vieux.some((F) => F.id === opts.forts[i])) e.fort = opts.forts[i]; }); delete opts.forts; }
  for (const F of vieux) { if (B.eq.some((/** @type {any} */ q) => q.fort === F.id)) continue; const e = B.eq.find((/** @type {any} */ q) => !q.fort && q.ids.includes(F.o)); if (e) e.fort = F.id; }
  for (const e of B.eq) if (opts.vieux && !e.fort) e.fort = vieux.find((F) => !B.eq.some((/** @type {any} */ q) => q.fort === F.id))?.id;
  if (opts.vieux) { const l = B.eq.map(fort); B.c = { x: Math.round(l.reduce((s, F) => s + F.x, 0) / n), z: Math.round(l.reduce((s, F) => s + F.z, 0) / n) }; }
  delete opts.camp; if (opts.garde && tousForts().some((F) => F.id === opts.garde)) B.eq[0].fort = opts.garde; if (B.camp) { const F = fort(B.eq[0]); if (F) Object.assign(c, { x: F.x, z: F.z }); else if (opts.moi) Object.assign(c, opts.moi); B.moi = { ...c }; if (n > 1) B.c = { x: Math.round(c.x + Math.cos(opts.caps[1] ?? 0) * (opts.ecarts[1] ?? 240) * 0.5), z: Math.round(c.z + Math.sin(opts.caps[1] ?? 0) * (opts.ecarts[1] ?? 240) * 0.5) }; }
  save(); ouvrirCarnet(B.d); own(p, "verrou"); if (!B.camp) dit((EN ? "§6[BATTLE] §f" : "§6[BATAILLE] §f") + B.eq.map((/** @type {any} */ e) => `${nom(e)} §7(${e.noms.join(", ")})`).join((EN ? " §8against " : " §8contre ")) + (EN ? "§7. Setting up..." : "§7. Mise en place..."));
  if (B.camp) titreMission(B); else tous((q) => titre(q, (EN ? "§l§6BATTLE" : "§l§6BATAILLE"), (EN ? "§7the bases are getting ready" : "§7les bases se préparent"), 70));
  B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => {
    if (e.fort) { const F = fort(e); reprendre(F, e); zone("bat_" + i, dim, F.x, F.z, PLANS[F.t].R + 4); return; }
    const a = B.camp ? (i ? opts.caps[i] ?? 0 : (opts.caps[1] ?? 0) + 3.1416) : a0 + (i * 6.2832) / n, R = PLANS[typeDe(B, e)].R, ec = B.camp ? (i ? opts.ecarts[i] ?? 240 : 0) : DIST[opts.dist] / (2 * Math.sin(3.1416 / Math.max(2, n))); e.x = Math.round((B.moi ?? c).x + Math.cos(a) * ec); e.z = Math.round((B.moi ?? c).z + Math.sin(a) * ec); e.r = DIR4.map((d, k) => [d.x * Math.cos(a) + d.z * Math.sin(a), k]).sort((x, y) => y[0] - x[0])[0][1];
    zone("bat_" + i, dim, e.x, e.z, R + 22); e.t = 0;
  });
  zone("bat_c", dim, B.c.x, B.c.z, 40);
}
/** Modèle de base d'une équipe : le même pour tous, sauf en campagne */
const typeDe = (B, e) => TYPES[e.ty ?? B.opts.type];
/** Une base existante passe à l'équipe */
function reprendre(F, e) {
  if (!F.plein) F.av ??= { o: F.o, on: F.on, th: F.th }; // base d'un joueur : elle lui revient après
  if (F.puits) reboucher(F); F.et = F.sab = F.carte = F.main = F.prog = F.ogive = F.uc = undefined; oublierCyber(F); F.eqc = e.c; if (tour(F)) marquerEquipe(F); for (const M of F.eqp ?? []) { M.mort = 0; M.pv = 24; }
  F.o = e.ids[0]; F.on = e.noms[0]; F.th = COUL[e.c].th; F.hp = PV; F.sv = {}; F.en ??= 0; F.gate = 0; F.mode = 0; F.fix = true; F.skip = []; F.gone = [];
  for (const b of bases) if (b.lot === F.id) { b.o = F.o; b.on = F.on; b.emp = 0; b.wear = 0; } sauverForts(); saveBases();
}
/** Cherche le meilleur terrain autour du point voulu, puis lance le chantier */
/** @type {Map<any, any[]>} */
const sondes = new Map();
/** Relief et eau à un emplacement possible */
function sonder(dim, X, Z, dx, dz, R, pas) {
  const h = []; let eau = 0; for (let x = -R; x <= R; x += pas) for (let z = -R; z <= R; z += pas) { const s = sol(dim, X + dx + x, Z + dz + z); if (!s) { h.push(999); continue; } h.push(s.y); if (s.eau) eau++; }
  const o = [...h].sort((a, b) => a - b), y = o[Math.floor(o.length / 2)]; return { x: X + dx, z: Z + dz, y, eau, note: o[o.length - 1] - o[0] + eau * 9 + (Math.abs(dx) + Math.abs(dz)) * 0.05 };
}
function implanter(e, i) {
  const B = jeu.b; if (!B) return;
  const dim = monde(B.d), t = typeDe(B, e), R = PLANS[t].R, pas = Math.floor(R / 2); e.t++;
  if (![[0, 0], [R + 14, R + 14], [-R - 14, -R - 14], [R + 14, -R - 14], [-R - 14, R + 14]].every(([x, z]) => quiet(() => dim.getBlock({ x: e.x + x, y: 64, z: e.z + z })))) {
    if (e.t === 3) for (const p of de(e)) quiet(() => { p.addEffect("slow_falling", 400, { showParticles: false }); p.addEffect("resistance", 400, { amplifier: 4, showParticles: false }); p.teleport({ x: e.x + 0.5, y: 150, z: e.z + 0.5 }, { dimension: dim }); }); // le terrain se charge plus vite autour d'un joueur
    if (e.t > 45) { zone("bat_" + i, dim, e.x, e.z, R + 22); e.t = 0; e.essais = (e.essais ?? 0) + 1; if (e.essais > 7) { dit((EN ? "§c[BATTLE] The terrain will not load: move closer and start again with a shorter distance." : "§c[BATAILLE] Le terrain ne se charge pas : rapproche-toi et relance avec une distance plus courte.")); ranger(); annulerCamp(B); } }
    return;
  }
  // neuf emplacements à comparer : un par tick, pour ne pas figer la partie
  const pret = sondes.get(e); if (!pret) { const l = /** @type {any[]} */ ([]), X = e.x, Z = e.z, cas = [0, -14, 14].flatMap((a) => [0, -14, 14].map((b) => [a, b])); sondes.set(e, l); const h_ = boucle(() => { const c = cas.shift(); if (!c || jeu.b !== B) { system.clearRun(h_); /** @type {any} */ (l).fini = true; return; } l.push(sonder(dim, X, Z, c[0], c[1], R, pas)); }, 1); return; }
  if (!(/** @type {any} */ (pret)).fini) return; sondes.delete(e); const L = pret; if (!L.length) return;
  L.sort((a, b) => a.note - b.note); let last = ""; const n = e.essais ?? 0;
  if (n < 4 && L[0].note > [11, 16, 22, 30][n]) { // terrain trop accidenté, ou dans l'eau : on regarde un peu plus loin, sans se rapprocher des autres
    e.meilleur = !e.meilleur || L[0].note < e.meilleur.note ? { x: L[0].x, z: L[0].z, note: L[0].note } : e.meilleur; e.essais = n + 1; e.ox ??= e.x; e.oz ??= e.z;
    const a = Math.atan2(e.oz - B.c.z, e.ox - B.c.x) + [0.28, -0.28, 0.5, -0.5][n], d = Math.hypot(e.ox - B.c.x, e.oz - B.c.z) < 6 ? 30 + n * 22 : Math.hypot(e.ox - B.c.x, e.oz - B.c.z) * [1.05, 1.05, 1.15, 1.15][n]; if (n < 3) { e.x = Math.round(B.c.x + Math.cos(a) * d); e.z = Math.round(B.c.z + Math.sin(a) * d); } else { e.x = e.meilleur.x; e.z = e.meilleur.z; }
    e.t = 0; zone("bat_" + i, dim, e.x, e.z, R + 22); return;
  }
  for (const s of L) {
    const g = fantome(e.ids[0], e.noms[0], dim, { x: s.x + 0.5, y: s.y + 1, z: s.z + 0.5 }), F0 = { t, eqc: e.c, th: COUL[e.c].th, r: e.r, d: B.d, x: s.x, y: s.y, z: s.z }, why = refuse(g, F0);
    if (why) { last = why; continue; }
    const F = begin(g, F0, undefined, true); if (!F) { last = (EN ? "terrain not saved" : "terrain non mémorisé"); continue; }
    F.plein = true; F.inf = false; e.fort = F.id; const w = pt(F, 0, 1, -R - 7), wy = sol(dim, w.x, w.z)?.y ?? s.y; sauverForts(); save();
    zone("bat_" + i, dim, F.x, F.z, R + 4);
    for (const p of de(e)) quiet(() => { p.teleport({ x: w.x, y: wy + 1.2, z: w.z }, { dimension: dim, facingLocation: { x: F.x, y: F.y + 2, z: F.z } }); p.addEffect("resistance", 200, { amplifier: 4, showParticles: false }); hud(p, (EN ? "§aYour base is being built in front of you" : "§aTa base se construit devant toi"), 100); });
    return;
  }
  const eau = /eau/.test(last); e.ox ??= e.x; e.oz ??= e.z; if (eau) { const a = Math.atan2(e.oz - B.c.z, e.ox - B.c.x) + rnd(0.7) + (n % 2 ? 0.5 : -0.5), d = Math.hypot(e.ox - B.c.x, e.oz - B.c.z) + n * 12 + Math.random() * 30; e.x = Math.round(B.c.x + Math.cos(a) * d); e.z = Math.round(B.c.z + Math.sin(a) * d); } else { e.x += Math.round(rnd(30)); e.z += Math.round(rnd(30)); } // dans l'eau : on cherche plus loin, de plus en plus large
  e.t = 0; e.essais = n + 1; zone("bat_" + i, dim, e.x, e.z, R + 22);
  if (e.essais > (eau ? 18 : 9)) { dit((EN ? `§c[BATTLE] No room for the ${COUL[e.c].n} base: ${last}. ${eau ? "Move away from the sea and start again." : "Try somewhere else."}` : `§c[BATAILLE] Pas de place pour la base ${COUL[e.c].n} : ${last}. ${eau ? "Éloigne-toi de la mer et relance." : "Essaie ailleurs."}`)); ranger(); annulerCamp(B); }
}
function preparer() {
  const B = jeu.b, dim = monde(B.d); B.phase = "prep"; B.reste = B.opts.prep * 60;
  quiet(() => { const G = world.gameRules; G.keepInventory = true; G.doMobSpawning = false; G.pvp = true; G.doImmediateRespawn = true; if (B.opts.jour) { G.doDayLightCycle = false; world.setTimeOfDay(3000); dim.setWeather(WeatherType.Clear); } });
  for (const e of B.eq) {
    const F = fort(e); if (!F) continue; F.hp = PV; F.sv = {}; F.ecran = undefined; toutSouder(F); e.rempart = false; F.et = F.sab = F.carte = F.main = F.prog = F.ogive = F.adv = F.canonT = F.uc = undefined; oublierCyber(F); F.eqc = e.c; F.jus = 100; F.nl = 0; F.noyes = 0; F.brT = 0; for (const b of bases) if (b.lot === F.id) b.veut = undefined; if (B.opts.vieux) garnir(F, dim);
    for (const b of bases) if (b.lot === F.id && (b.k === "ciws" || b.k === "dca")) { b.hold = false; b.all = false; b.c = { ...(b.c ?? {}), ...(b.k === "ciws" ? { joueur: true, sol: 28 } : { drone: false }) }; } // les drones sont pour les Gatling et les lasers : la DCA garde ses tirs pour les missiles
    for (const p of de(e)) entrer(p, e, true);
  }
  appliquerRegle(B, dim); if (!B.vague && B.opts.mode === undefined) { debut(B, dim); debutPartie(B, dim); } if (B.camp) quiet(() => debutCamp(B, dim)); saveBases(); sauverForts();
  if (enLigne()) { B.opts.relais = B.opts.ev = false; cacher(B); poserTrain(B); for (const e of B.eq) for (const p of de(e)) system.runTimeout(() => { if (jeu.b === B && B.phase === "prep" && p.isValid) cacherMenu(p).catch(() => { state(p).menu = 0; }); }, 90); }
  if (B.opts.relais && B.eq.length > 1) B.zones = placerSites(B, B.eq.map(fort));
  B.ev = 100; save(); balises(); if (B.camp) return; const R_ = regle() ?? (B.opts.nom ? { n: B.opts.nom, d: BUTS[B.opts.but ?? "coeur"].d } : undefined); if (B.opts._n > 1) dit((EN ? `§6[ROUND ${B.opts._n}] §7${B.eq.map((/** @type {any} */ e) => `${nom(e)} §f${B.opts._v?.[e.c - 1] ?? 0}`).join("§7, ")}` : `§6[MANCHE ${B.opts._n}] §7${B.eq.map((/** @type {any} */ e) => `${nom(e)} §f${B.opts._v?.[e.c - 1] ?? 0}`).join("§7, ")}`)); tous((p) => { titre(p, R_ ? `§l§6${R_.n.toUpperCase()}` : (EN ? "§l§bPREPARATION" : "§l§bPRÉPARATION"), R_ ? `§7${R_.d}` : (EN ? `§7${B.opts.prep} minute${B.opts.prep > 1 ? "s" : ""} to get organized` : `§7${B.opts.prep} minute${B.opts.prep > 1 ? "s" : ""} pour s'organiser`), 90); own(p, "klaxon", 0.7); });
  dit((EN ? "§6[BATTLE] §7Preparation: go to the control room (floor 5 in the large base) and look at the consoles. §fCommand Radio§7 in hand: support and loadout." : "§6[BATAILLE] §7Préparation : va en salle de contrôle (étage 5 dans la grande base), regarde les pupitres. §fÉmetteur§7 en main : soutiens et tenue."));
}
/** Place un joueur dans sa base, équipé */
export function entrer(p, e, premier) {
  const B = jeu.b, F = fort(e); if (!F) return; if (e.out) { if (!auCamp(p, e)) voirFin(p, e); return; } if (absent(p)) rentrer(p);
  if (B.opts.survie) quiet(() => { if (premier || p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); if (p.getGameMode() !== GameMode.Survival) p.setGameMode(GameMode.Survival); });
  if (premier) quiet(() => { if (p.getDynamicProperty("arsenal:reveil") === undefined) { const s = p.getSpawnPoint(); p.setDynamicProperty("arsenal:reveil", s ? JSON.stringify({ d: s.dimension.id, x: s.x, y: s.y, z: s.z }) : "non"); } });
  if (B.camp && placerCamp(p, premier)) return; const V = reveil(F), w = pt(F, V.x + rnd(0.8), V.y, V.z + rnd(1.2)); if (V.dehors) hud(p, (EN ? "§6Bunks down: you respawn on the surface" : "§6Dortoir en panne : tu reviens par la surface"), 70); quiet(() => { p.teleport(w, { dimension: monde(F.d), facingLocation: pt(F, V.fx, V.y + 1.6, V.fz) }); p.setSpawnPoint({ dimension: monde(F.d), x: Math.floor(w.x), y: Math.floor(w.y), z: Math.floor(w.z) }); });
  quiet(() => { p.addEffect("resistance", 100, { amplifier: 4, showParticles: false }); p.addEffect("instant_health", 1, { amplifier: 4, showParticles: false }); p.addEffect("saturation", 40, { showParticles: false }); });
  if (!premier) revenir(p, e); if (B.opts.equip) equiper(p, /** @type {any} */ (B.st[p.id])?.t ?? 0, premier || marche(F, HANGAR)); if (!premier && !marche(F, HANGAR)) hud(p, (EN ? "§6Armory closed: you leave with your gun, no explosives §8- repair floor 4" : "§6Armurerie fermée : tu repars avec ton arme, sans explosifs §8- répare l'étage 4"), 90);
}
const BASE_KIT = [[RADIO, 1], ["arsenal:tablette", 1], ["arsenal:outil", 1], ["arsenal:jumelles", 1], ["arsenal:trousse", 4], ["arsenal:piece", 16], ["arsenal:camera", 2], ["arsenal:c4", 4], ["arsenal:detonateur", 1], ["arsenal:extincteur", 1], ["arsenal:cartouche_filtre", 1], ["minecraft:iron_pickaxe", 1], ["arsenal:cle_virus", 1], ["arsenal:cle_antivirus", 1]];
/** Complète l'équipement sans rien retirer ; armurerie fermée : l'arme, ses munitions et les outils seulement */
export function equiper(p, k, tout = true) {
  const O = OUTFITS[k] ?? OUTFITS[0], c = quiet(() => p.getComponent("minecraft:inventory")?.container); if (!c) return;
  if (jeu.b?.camp) for (const id of [RADIO, "arsenal:outil"]) quiet(() => imposer(p, id)); const l = /** @type {any[][]} */ ([...O.list.map(([id, n]) => ["arsenal:" + id, n]), ...BASE_KIT].filter(([id]) => tout || GUNS[String(id)] || /emetteur|tablette|outil|jumelles|extincteur|cartouche_filtre|pickaxe|cle_/.test(String(id))));
  for (const [id] of [...l]) { const g = GUNS[String(id)]; if (!g || illimite(p)) continue; if (g.clip) { l.push([g.clip, 3]); const m = CLIPS[g.clip]?.ammo; if (m) l.push([m, Math.min(192, g.mag * 5)]); } else if (g.ammo) l.push([g.ammo, g.mag > 1 ? 24 : 6]); }
  for (const [id, n] of l) { const need = Number(n) - countAmmo(p, String(id)); if (need <= 0) continue; const max = quiet(() => new ItemStack(String(id), 1).maxAmount) ?? 1; for (let q = need; q > 0; q -= max) { if (quiet(() => c.emptySlotsCount) === 0) break; quiet(() => giveKit(p, [[String(id), Math.min(max, q)]])); } }
  const eq = quiet(() => p.getComponent("minecraft:equippable")); const tete = eq && quiet(() => eq.getEquipment(EquipmentSlot.Head))?.typeId; if (tete !== "arsenal:masque" && !countAmmo(p, "arsenal:masque")) { if (O.wear.some((w) => !w.startsWith("gilet") && w !== "masque") || tete) quiet(() => giveKit(p, [["arsenal:masque", 1]])); else quiet(() => eq?.setEquipment(EquipmentSlot.Head, new ItemStack("arsenal:masque", 1))); } // un masque à gaz pour tout le monde, quelle que soit la tenue
  for (const w of O.wear) { const slot = w.startsWith("gilet") ? EquipmentSlot.Chest : EquipmentSlot.Head; if (w === "masque") continue; if (eq && !quiet(() => eq.getEquipment(slot))) quiet(() => eq.setEquipment(slot, new ItemStack("arsenal:" + w, 1))); }
}
async function tenue(p, e) {
  const F = fort(e); if (!F || flat(p.location, F) > PLANS[F.t].R + 4) { own(p, "etabli_erreur"); hud(p, (EN ? "§6You have to be in your base to re-equip" : "§6Il faut être dans ta base pour te rééquiper"), 50); return; }
  if (!marche(F, HANGAR)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cArmory closed §7- repair floor 4" : "§cArmurerie fermée §7- répare l'étage 4"), 60); return; }
  const f = new ActionFormData().title((EN ? "Loadout" : "Tenue")).body((EN ? "§7Missing gear is added, the rest stays as it is. You will respawn with this loadout." : "§7L'équipement manquant est ajouté, le reste ne bouge pas. Tu réapparaîtras avec cette tenue.")); for (const O of OUTFITS) f.button(`${O.n}\n§8${O.d}`, icon("arsenal:" + O.i));
  const i = await ask(p, f); if (i === undefined) return; stat(p).t = i; equiper(p, i); own(p, "equiper"); hud(p, (EN ? `§aLoadout: ${OUTFITS[i].n}` : `§aTenue : ${OUTFITS[i].n}`), 40);
}
function rappelBase(p, e) {
  if (porteNoyau(p)) { own(p, "etabli_erreur"); hud(p, (EN ? "§6With the power cell, you have to walk home" : "§6Avec le noyau, il faut rentrer à pied"), 60); return; }
  const at = { ...p.location }; let n = 10; hud(p, (EN ? "§6Returning to base in 10 s, don't move" : "§6Retour à la base dans 10 s, ne bouge pas"), 25);
  const run = boucle(() => { if (!p.isValid || !jeu.b || flat(p.location, at) > 1.2) { system.clearRun(run); if (p.isValid) hud(p, (EN ? "§cReturn cancelled" : "§cRetour annulé"), 30); return; } n--; own(p, "radar_bip", 0.4); if (n > 0) { hud(p, (EN ? `§6Returning to base in ${n} s` : `§6Retour à la base dans ${n} s`), 25); return; } system.clearRun(run); entrer(p, e, false); }, 20);
}
/** Équipe tenue par l'ordinateur depuis le début, et pas seulement pendant une absence */
const machine = (e) => e.ia && !e.releve;
function rejoindre(p) {
  const B = jeu.b, e = [...B.eq].filter((q) => !q.out && ((fort(q)?.hp ?? 0) > 0 || B.phase === "pose")).sort((a, b) => (machine(a) ? 0 : a.ids.length) - (machine(b) ? 0 : b.ids.length))[0]; if (!e) { hud(p, (EN ? "§6No team can take you right now" : "§6Aucune équipe ne peut t'accueillir maintenant"), 60); return; }
  if (machine(e)) { const F = fort(e); e.ia = false; e.ids = [p.id, ...e.ids.filter((/** @type {string} */ i) => i.startsWith("ia:"))]; e.noms = [p.name]; if (F) { const old = F.o; F.o = p.id; F.on = p.name; for (const b of bases) if (b.o === old) { b.o = p.id; b.on = p.name; } saveBases(); sauverForts(); } } else { e.ids.push(p.id); e.noms.push(p.name); e.ia = false; e.releve = undefined; e.vide = 0; }
  save(); dit((EN ? `§6[BATTLE] §f${p.name}§7 joins the ${nom(e)} team` : `§6[BATAILLE] §f${p.name}§7 rejoint l'équipe ${nom(e)}`)); if (B.phase === "prep" || B.phase === "combat") entrer(p, e, true); balises();
}
/** L'ordinateur prend la place d'une équipe */
export function ordinateur(e) {
  const F = fort(e), id = "ia:" + e.c; e.ia = true; e.releve = undefined; e.vide = 0; e.ids = [id]; e.noms = [(EN ? "Computer" : "Ordinateur")]; if (F) { F.o = id; F.on = (EN ? "Computer" : "Ordinateur"); for (const b of bases) if (b.lot === F.id) { b.o = id; b.on = (EN ? "Computer" : "Ordinateur"); } saveBases(); sauverForts(); }
}
async function quitterBataille(p, e) {
  const seul = joueurs().filter((q) => equipeDe(q.id)).length < 2, i = await ask(p, new ActionFormData().title((EN ? "Leave the battle" : "Quitter la bataille")).body(seul ? (EN ? "§7You are the last player: the battle will stop." : "§7Tu es le dernier joueur : la bataille s'arrêtera.") : (EN ? "§7The computer takes over your base and the match goes on. You can come back from the same menu." : "§7L'ordinateur prend ta base et la partie continue. Tu pourras revenir par le même menu.")).button((EN ? "Leave, and go home" : "Quitter, et rentrer chez moi"), icon("arsenal:module_defense")).button((EN ? "Leave, and watch the end\n§8you fly freely" : "Quitter, et regarder la fin\n§8tu voles librement"), icon("arsenal:camera")).button((EN ? "Stay" : "Rester"), "textures/ui/cancel"));
  const B = jeu.b; if (i === undefined || i > 1 || !B || B.phase === "cine" || equipeDe(p.id) !== e) return; if (seul) { dit((EN ? "§6[BATTLE] §7Stopped: no players left" : "§6[BATAILLE] §7Arrêtée : plus aucun joueur")); ranger(); return; }
  if (porteur() === p) quiet(() => p.removeEffect("slowness")); const k = e.ids.indexOf(p.id); if (e.ids.length < 2) ordinateur(e); else { e.ids.splice(k, 1); e.noms.splice(k, 1); const F = fort(e); if (F && F.o === p.id) { F.o = e.ids[0]; F.on = e.noms[0]; for (const b of bases) if (b.lot === F.id) { b.o = F.o; b.on = F.on; } saveBases(); sauverForts(); } }
  save(); dit((EN ? `§6[BATTLE] §f${p.name}§7 leaves the ${nom(e)} team` : `§6[BATAILLE] §f${p.name}§7 quitte l'équipe ${nom(e)}`)); quiet(() => p.locatorBar.removeAllWaypoints()); if (absent(p)) rentrer(p);
  if (i === 1) { voirFin(p, e, true); return; } const l = { ...p.location }; rendre(p); const s = quiet(() => p.getSpawnPoint()), u = Math.atan2(l.z - B.c.z, l.x - B.c.x), x = B.c.x + Math.cos(u) * (DIST[B.opts.dist] / 2 + 130), z = B.c.z + Math.sin(u) * (DIST[B.opts.dist] / 2 + 130);
  quiet(() => { if (s) p.teleport({ x: s.x + 0.5, y: s.y + 0.6, z: s.z + 0.5 }, { dimension: s.dimension }); else { p.addEffect("slow_falling", 400, { showParticles: false }); p.teleport({ x, y: 160, z }, { dimension: monde(B.d) }); } });
}
/** Hors jeu : le joueur vole librement au-dessus du champ de bataille jusqu'à la fin */
export function voirFin(p, e, choix = false) {
  const F = fort(e), B = jeu.b; if (!B || !p?.isValid) return; if (absent(p)) rentrer(p);
  quiet(() => { if (p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); p.setGameMode(GameMode.Spectator); });
  const c = F ?? { x: B.c.x, y: 80, z: B.c.z }; quiet(() => p.teleport({ x: c.x + 0.5, y: c.y + 26, z: c.z + 0.5 }, { dimension: monde(B.d) })); if (!choix) titre(p, (EN ? "§l§4YOUR TEAM IS ELIMINATED" : "§l§4TON ÉQUIPE EST ÉLIMINÉE"), (EN ? "§7you fly freely until the end of the match" : "§7tu voles librement jusqu'à la fin de la partie"), 90);
}
/** Joueurs partis : au bout d'une minute, l'ordinateur tient leur base ; il la rend à leur retour */
function presences(B) {
  if (joueurs().filter((p) => equipeDe(p.id)).length < 1) return; for (const e of B.eq) {
    if (e.out || machine(e)) continue; const la = de(e).length > 0; if (la) { e.vide = 0; if (e.releve) { e.releve = undefined; e.ia = false; save(); dit((EN ? `§6[BATTLE] §f${de(e)[0].name}§7 is back and takes over the ${nom(e)} base` : `§6[BATAILLE] §f${de(e)[0].name}§7 est de retour et reprend la base ${nom(e)}`)); } continue; }
    e.vide = (e.vide ?? 0) + 1; if (e.vide === 60 && !e.releve) { e.releve = true; e.ia = true; save(); dit((EN ? `§6[BATTLE] §7Nobody left in the ${nom(e)}§7 team: the computer holds its base for now` : `§6[BATAILLE] §7Plus personne dans l'équipe ${nom(e)}§7 : l'ordinateur tient sa base en attendant`)); }
  }
}
export const stat = (p) => (jeu.b.st[p.id] ??= { n: p.name, k: 0, d: 0, r: 0, c: 0, t: 0 });

// ===================== COMBAT =====================
function combattre() { const B = jeu.b; B.phase = "combat"; B.reste = minutes(B) * 60; B.ecoule = 0; if (B.opts.mode === "vagues") debutVagues(B); save(); if (B.opts.mode === undefined) system.runTimeout(() => { if (jeu.b === B) { combat(B); if (!B.camp) ouverture(B); debutCombat(B); } }, 70); if (B.camp) { combatCamp(B); return; } tous((p) => { titre(p, (EN ? "§l§cFIGHT" : "§l§cAU COMBAT"), B.opts.mode === "vagues" ? (EN ? "§7survive as many waves as you can" : "§7tiens le plus de vagues possible") : (B.opts.but ?? "coeur") !== "coeur" ? `§7${BUTS[B.opts.but].d}` : TYPES[B.opts.type] === "tour" ? (EN ? "§7pierce their twelve floors down to the reactor" : "§7perce leurs douze étages jusqu'au réacteur") : (EN ? "§7destroy the enemy reactor" : "§7détruis le réacteur ennemi"), 70); own(p, "alarme_combat", 0.9); }); }
system.run(() => { regles.facteur = facteur; regles.entrer = (p, e) => entrer(p, e, true); });
system.run(() => { quandBlesse.push((F, n, qui, quoi) => {
  const B = jeu.b; if (!B || B.phase !== "combat") return;
  const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id); if (!e) return;
  const a = qui && equipeDe(qui); if (a && a !== e) { const p = joueurs().find((o) => o.id === qui); if (p) { stat(p).r += n; coup(p, n / 6, (EN ? `${COUL[e.c].n.toLowerCase()} reactor hit, ${Math.round(n / 10)}%` : `réacteur ${COUL[e.c].n.toLowerCase()} touché, ${Math.round(n / 10)} %`)); if (n > 60 && F.hp > 0) gros(p, F, pt(F, 5, 0, 0)); } }
  if (F.hp <= 250 && F.hp > 0 && !e.rempart) rempart(F, e);
  if (F.hp <= 0) eliminer(F, e, qui, quoi);
}); });
system.run(() => {
system.run(() => { quandEtage.push((F, i, n, qui, quoi, casse) => {
  const B = jeu.b; if (!B || B.phase !== "combat") return; const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id), a = qui && equipeDe(qui); if (!e || !a || a === e) return;
  const p = joueurs().find((o) => o.id === qui); if (casse) { a.perce = (a.perce ?? 0) + 1; dit((EN ? `§6[BATTLE] §f${nom(e)} floor ${i + 1} §7is down: ${nomEtage(F, i).toLowerCase()} §8(${String(quoi).toLowerCase()})` : `§6[BATAILLE] §fÉtage ${i + 1} ${nom(e)} §7en panne : ${nomEtage(F, i).toLowerCase()} §8(${String(quoi).toLowerCase()})`)); }
  if (!p) return; const s = stat(p); if (casse) s.et = (s.et ?? 0) + 1; coup(p, n * (casse ? 1.5 : 1), (EN ? `${COUL[e.c].n.toLowerCase()} floor ${i + 1} hit, ${nomEtage(F, i).toLowerCase()}${casse ? ", down" : ""}` : `étage ${i + 1} ${COUL[e.c].n.toLowerCase()} touché, ${nomEtage(F, i).toLowerCase()}${casse ? ", en panne" : ""}`)); if (n > 7) gros(p, F, pt(F, 5, 0, 0));
}); });
suites.frappe = (F, e, a) => { const B = jeu.b; if (!B) return; e.out = true; a.ecrase = true; posthume(e); dit((EN ? `§6[BATTLE] §fThe ${nom(e)} §fbase is wiped off the map by the ${nom(a)} team's orbital strike` : `§6[BATAILLE] §fLa base ${nom(e)} §fest rayée de la carte par la frappe orbitale de l'équipe ${nom(a)}`)); const reste = B.eq.filter((/** @type {any} */ q) => !q.out); balises(); if (reste.length <= 1) finir(reste[0], (EN ? "crushing victory" : "victoire écrasante")); else { for (const p of de(e)) voirFin(p, e); save(); } };
suites.sauver = () => { save(); };
suites.reprise = (F, e) => { e.rempart = true; dit((EN ? `§6[BATTLE] §fThe ${nom(e)} §freactor restarts at 20%` : `§6[BATAILLE] §fLe réacteur ${nom(e)} §frepart à 20 %`)); save(); };
});
/** Une seule fois par équipe : de quoi renverser la partie */
function rempart(F, e) {
  const B = jeu.b; e.rempart = true; e.elan = (B.ecoule ?? 0) + 90; lever(F, 20, 650); ravitailler(F); toutPret(F); F.vite = system.currentTick + 900; save();
  tous((p) => { const ami = friend(F.o, p.id); titre(p, ami ? (EN ? "§l§6LAST STAND" : "§l§6DERNIER REMPART") : (EN ? `§l${COUL[e.c].c}LAST STAND` : `§l${COUL[e.c].c}DERNIER REMPART`), ami ? (EN ? "§7shield, ammo, support twice as fast for 90 seconds" : "§7bouclier, munitions, soutiens deux fois plus rapides 90 secondes") : (EN ? `§7the ${COUL[e.c].n.toLowerCase()} base plays its last card` : `§7la base ${COUL[e.c].n.toLowerCase()} joue sa dernière carte`), 80); own(p, "corne", 0.8); });
}
function eliminer(F, e, qui, quoi) {
  const B = jeu.b; if (e.out) return; const p = joueurs().find((o) => o.id === qui); if (sursis(F, e, qui, quoi)) { if (p) stat(p).c++; save(); return; } if (B.final?.f === F.id) B.final = undefined; if (B.file) B.file = B.file.filter((/** @type {any} */ o) => o.f !== F.id); e.out = true; posthume(e); if (p) stat(p).c++;
  dit((EN ? `§6[BATTLE] §fThe ${nom(e)} §freactor is destroyed${p ? ` by §f${p.name}` : ""} §8(${String(quoi).toLowerCase()})` : `§6[BATAILLE] §fLe réacteur ${nom(e)} §fest détruit${p ? ` par §f${p.name}` : ""} §8(${String(quoi).toLowerCase()})`)); fusion(F, e);
  const reste = B.eq.filter((/** @type {any} */ q) => !q.out); if (reste.length <= 1) system.runTimeout(() => { if (jeu.b === B) film(F); }, 1); if (reste.length <= 1) finir(reste[0], B.vague ? (EN ? `base lost on wave ${B.vague.n}` : `base perdue à la vague ${B.vague.n}`) : (EN ? "reactor destroyed" : "réacteur détruit")); else { system.runTimeout(() => { if (jeu.b === B) for (const q of de(e)) voirFin(q, e); }, 30); save(); }
}
const ASTUCES_TOUR$ = () => ([(EN ? "Parasite virus first, salvo next: their interceptors miss one time out of two" : "Virus Parasite d'abord, salve ensuite : leurs intercepteurs ratent une fois sur deux"), (EN ? "Virus detected? Trace it back within forty-five seconds: you will see through their cameras" : "Un virus détecté ? Remonte la trace dans les quarante-cinq secondes : tu verras par leurs caméras"), (EN ? "A rigged key planted on an enemy console bypasses their firewall" : "Une clé piégée plantée sur un pupitre ennemi passe leur pare-feu"), (EN ? "A floor that breaks down comes back weaker: protect the ones already worn first" : "Un étage qui tombe en panne revient moins solide : protège surtout ceux qui sont déjà usés"), (EN ? "Cluster missiles first, the rest after: deployed defenses are blind for fifteen seconds" : "Fragmentation d'abord, le reste ensuite : les défenses sorties sont aveugles quinze secondes"), (EN ? "A fire is growing? Extinguisher in the armory, or the Air and fire console" : "Un feu qui grandit ? Extincteur à l'armurerie, ou console Air et incendie"), (EN ? "Filters breached and gas outside: switch the ventilation to closed circuit" : "Filtres percés et gaz dehors : passe la ventilation en circuit fermé"), (EN ? "An EMP shuts their reactor down for thirty seconds: save your salvo for that moment" : "Une IEM coupe leur réacteur trente secondes : garde ta salve pour ce moment"), (EN ? "Blue pads: step on them to change floors, as long as the power plant runs" : "Bornes bleues : monte dessus pour changer d'étage, tant que la centrale marche"), (EN ? "Repair a broken floor on the spot, tool in hand, near the hole or the machine" : "Un étage en panne se répare sur place, outil en main, près du trou ou de l'équipement"), (EN ? "Attack console: choose the target floor, the trajectory, and a departure in 60 seconds" : "Pupitre Attaque : choisis l'étage visé, la trajectoire, et le départ dans 60 secondes"), (EN ? "Radar console: a flickering echo is a decoy. Use it: your air defense will ignore it" : "Console radar : un écho qui tremble est un leurre. Utiliser dessus : ta DCA l'ignore"), (EN ? "Turret console: piloted interceptor, you guide it to the target yourself" : "Pupitre Tourelles : intercepteur piloté, tu le guides toi-même jusqu'à la cible"), (EN ? "Electromagnetic cannon: thirty seconds without defenses for the enemy, save your missiles for it" : "Canon électromagnétique : trente secondes sans défense chez l'ennemi, garde tes missiles pour ce moment"), (EN ? "A crate drops outside every four minutes: interceptors, missiles and decoys" : "Une caisse tombe dehors toutes les quatre minutes : intercepteurs, missiles et leurres"), (EN ? "The warhead in the center pierces all twelve floors: carry it home on foot, everyone can see you" : "L'ogive au centre perce les douze étages : ramène-la à pied, tout le monde te voit"), (EN ? "Floor 7, power plant: without it, no more lights, pads or barriers" : "Étage 7, centrale électrique : sans elle, plus de lumière, de bornes ni de barrières"), (EN ? "Crew: Command Radio in hand, three men, one post each" : "Équipage : émetteur en main, trois hommes, un poste chacun")]);
let ASTUCES_TOUR = ASTUCES_TOUR$(); bilingue(ASTUCES_TOUR$, () => ASTUCES_TOUR, (v) => { ASTUCES_TOUR = v; });
const ASTUCES$ = () => ([(EN ? "The control room is down below: each console has a role, look at it to read which one" : "La salle de contrôle est en bas : chaque pupitre a un rôle, regarde-le pour lire lequel"), (EN ? "Radar console: click a missile yourself, the interceptor hits twice as often" : "Pupitre Radar : clique toi-même sur un missile, l'intercepteur touche deux fois plus souvent"), (EN ? "Turret console: take control of a Gatling, jump to fire" : "Pupitre Tourelles : prends une Gatling en main, sauter pour tirer"), (EN ? "Command Radio in hand: base support and combat loadout" : "Émetteur en main : soutiens de la base, et tenue de combat"), (EN ? "Place your two cameras outside: they show up on the wall of screens" : "Pose tes deux caméras dehors : elles s'affichent sur le mur d'écrans"), (EN ? "Camera drone: go look at the enemy base right now, jump marks a target" : "Drone caméra : va voir la base ennemie dès maintenant, sauter marque une cible"), (EN ? "Reactor: click it to direct the base's energy" : "Réacteur : clique dessus pour orienter l'énergie de la base"), (EN ? "Mines in the reactor corridor: enemy raiders will come through there" : "Mines dans le couloir du réacteur : le commando adverse passera par là"), (EN ? "Sites: stay in the ring to capture them, each one helps your whole base" : "Sites : reste dans l'anneau pour les prendre, chacun aide toute ta base"), (EN ? "Attack console: a coordinated attack makes everything arrive at once" : "Pupitre Attaque : l'attaque coordonnée fait tout arriver en même temps"), (EN ? "Repair tool: reactor, batteries, walls, and enemy doors" : "Outil de réparation : réacteur, batteries, murs, et portes ennemies"), (EN ? "Smoke: the Gatlings can't see you anymore" : "Fumigène : les Gatling ne te voient plus")]);
let ASTUCES = ASTUCES$(); bilingue(ASTUCES$, () => ASTUCES, (v) => { ASTUCES = v; });
/** Tout le monde assiste à la fin : la caméra tourne autour de la base qui saute, puis chacun retrouve son corps */
export function film(F, sec = 17) {
  const B = jeu.b, dim = monde(F.d), c = { x: F.x + 0.5, y: F.y + 3, z: F.z + 0.5 }, t0 = system.currentTick; if (world_("loin") === false) return;
  const l = joueurs().filter((p) => p.dimension.id === F.d && equipeDe(p.id)); let sol_ = F.y;
  for (const p of l) { quiet(() => rappel.get(p.id)?.(" ")); if (absent(p)) rentrer(p); state(p).menu = t0 + 100000; quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.3, holdTime: 1.1, fadeOutTime: 0.8 } })); }
  const vus_ = /** @type {any[]} */ ([]), fini = () => { system.clearRun(run); for (const p of l) quiet(() => { if (!p.isValid) return; p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.5, fadeOutTime: 0.6 } }); p.camera.clear(); rentrer(p); state(p).menu = system.currentTick + 8; }); };
  system.runTimeout(() => { for (const p of l) if (p.isValid && quitter(p)) vus_.push(p); else state(p).menu = 0; }, 7);
  const run = boucle(() => {
    const t = system.currentTick - t0; if (t > sec * 20 || jeu.b !== B) return fini(); if (t < 8) return;
    const a = t * 0.0065 + 0.8, r = 44 - Math.min(8, t * 0.03), at = { x: c.x + Math.cos(a) * r, y: 0, z: c.z + Math.sin(a) * r }; if (t % 5 === 0) sol_ = Math.max(F.y, sol(dim, at.x, at.z)?.y ?? sol_); at.y = sol_ + 17 - Math.min(5, t * 0.015);
    for (const p of vus_) quiet(() => { if (!p.isValid) return; suivre(p, at, 5); ecran(p); p.camera.setCamera("minecraft:free", { location: at, facingLocation: c, easeOptions: { easeTime: 0.15, easeType: EasingType.Linear } }); });
  }, 1);
}
/** Le réacteur s'emballe : tout saute, du fond vers la surface */
export function fusion(F, e) {
  const dim = monde(F.d), R = PLANS[F.t].R, c = coeur(F), prof = tour(F) ? 78 : 16;
  for (let k = 0; k < 6; k++) system.runTimeout(() => { sound(dim, "alerte_critique", pt(F, 0, 2, 0), 8, 0.7 + k * 0.08); fx(dim, "exp_flash", c, { taille: 1 + k * 0.4 }); tell(dim, F, 140, (p, d) => shake(p, 0.4 * (1 - d / 150) + k * 0.05, 0.7, "positional")); }, k * 14);
  for (let k = 0; k < 26; k++) system.runTimeout(() => { const a = Math.random() * 6.283, r = Math.random() * R * 0.8, y = -prof + (k / 26) * (prof + 2), at = { x: F.x + Math.cos(a) * r, y: F.y + y, z: F.z + Math.sin(a) * r }; explode(dim, k ? at : c, { power: 6, radius: 9, dmg: 60, fire: k % 4 === 0, size: k % 3 ? 1.2 : 2, snd: k % 3 ? "explosion_sourd" : "explosion" }, undefined); }, 84 + k * 4);
  system.runTimeout(() => {
    const at = { x: F.x + 0.5, y: F.y + 2, z: F.z + 0.5 }; report(dim, at, "nucleaire", "nucleaire", 2, 500); fx(dim, "exp_flash", at, { taille: 5 });
    for (let t = 0; t < 60; t++) system.runTimeout(() => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + t, r = t * 1.4; fx(dim, "nuke_souffle", add(at, { x: Math.cos(a) * r, y: 1, z: Math.sin(a) * r }), { direction: { x: Math.cos(a), y: 0.1, z: Math.sin(a) } }); } if (t % 2 === 0) fx(dim, "nuke_colonne", add(at, { x: rnd(4), y: t * 0.5, z: rnd(4) })); }, t);
    tell(dim, at, 260, (p, d) => { shake(p, 1.6 * (1 - d / 280), 3, "positional"); quiet(() => p.camera.fade({ fadeColor: { red: 1, green: 0.95, blue: 0.85 }, fadeTime: { fadeInTime: 0.03, holdTime: 0.3, fadeOutTime: 1.2 } })); });
  }, 196);
  void e;
}
export function finir(e, motif) {
  const B = jeu.b; if (B.phase === "fin") return; B.phase = "fin"; B.reste = 999; B.final = undefined; B.file = undefined; const manches = noterManche(B, e); save(); const V_ = !!B.vague;
  system.runTimeout(() => {
    if (jeu.b !== B) return; if (B.camp) titreFin(B, e, motif); else tous((p) => { const m = equipeDe(p.id); titre(p, V_ ? (EN ? "§l§6MATCH OVER" : "§l§6PARTIE TERMINÉE") : e ? (m === e ? (e.ecrase ? (EN ? "§l§aCRUSHING VICTORY" : "§l§aVICTOIRE ÉCRASANTE") : (EN ? "§l§aVICTORY" : "§l§aVICTOIRE")) : m ? (EN ? "§l§cDEFEAT" : "§l§cDÉFAITE") : (EN ? `§lVICTORY ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}` : `§lVICTOIRE ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}`)) : e ? (m === e ? (EN ? "§l§aVICTORY" : "§l§aVICTOIRE") : m ? (EN ? "§l§cDEFEAT" : "§l§cDÉFAITE") : (EN ? `§lVICTORY ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}` : `§lVICTOIRE ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}`)) : (EN ? "§l§6DRAW" : "§l§6ÉGALITÉ"), (EN ? `§7${motif}${V_ ? `, record: ${record()}` : ""}` : `§7${motif}${V_ ? `, record : ${record()}` : ""}`), 120); own(p, e && m === e ? "elimine" : "fin_alerte"); });
    if (e) { const F = fort(e), dim = monde(B.d); if (F) for (let k = 0; k < 40; k++) system.runTimeout(() => { const a = Math.random() * 6.283, at = { x: F.x + Math.cos(a) * 14, y: F.y + 14 + Math.random() * 16, z: F.z + Math.sin(a) * 14 }; fx(dim, "exp_flash", at, { taille: 1 }); for (let i = 0; i < 10; i++) fx(dim, "etincelles", at, { direction: { x: rnd(1), y: rnd(1), z: rnd(1) } }); sound(dim, "explosion_grenade", at, 3, 1.3); }, k * 7); }
    const l = Object.values(B.st).sort((a, b) => b.r + b.k * 40 - (a.r + a.k * 40)); dit((EN ? `§6§l[BATTLE] ${V_ ? "Waves" : e ? `Victory for ${COUL[e.c].c}${COUL[e.c].n}` : "Draw"}§r §7- ${motif}${manches ? `\n§6${manches}` : ""}
${tableau()}

${l.map((s, i) => `${i ? "§f" : "§6★ "}${s.n}§7: ${s.k} kill${s.k > 1 ? "s" : ""}, ${s.d} death${s.d > 1 ? "s" : ""}, ${Math.round(s.r / 10)}% of reactor`).join("\n")}` : `§6§l[BATAILLE] ${V_ ? "Vagues" : e ? `Victoire ${COUL[e.c].c}${COUL[e.c].n}` : "Égalité"}§r §7- ${motif}${manches ? `\n§6${manches}` : ""}\n${tableau()}\n\n${l.map((s, i) => `${i ? "§f" : "§6★ "}${s.n}§7 : ${s.k} élimination${s.k > 1 ? "s" : ""}, ${s.d} mort${s.d > 1 ? "s" : ""}, ${Math.round(s.r / 10)} % de réacteur`).join("\n")}`)); if (!V_) palmares(B); const attente = e?.ecrase ? 150 : 200; let duree = 0; if (!V_ && !B.camp) { duree = Math.min(3, B.beaux?.length ?? 0) * 92 + 60; system.runTimeout(() => { if (jeu.b === B) quiet(() => meilleurs(B)); }, attente); }
    system.runTimeout(() => { if (jeu.b === B) apres(B, bilanTexte(B, e, (EN ? `${V_ ? "" : e ? `${COUL[e.c].n.toLowerCase()} victory, ` : "Draw, "}${motif}` : `${V_ ? "" : e ? `Victoire ${COUL[e.c].n.toLowerCase()}, ` : "Égalité, "}${motif}`))).catch(() => ranger()); }, (e?.ecrase ? 150 : 260) + duree);
  }, motif === (EN ? "reactor destroyed" : "réacteur détruit") || V_ ? 230 : 10);
}
async function apres(B, texte) {
  const ids = B.eq.map((/** @type {any} */ e) => e.fort), eq = B.eq.map((/** @type {any} */ e) => [...e.ids]), opts = B.opts, h = B.hote, p = joueurs().find((o) => o.id === h) ?? joueurs()[0];
  if (B.camp) return finCamp(B, texte, p); if (p && encore(B)) { const o = mancheSuivante(B); ranger(); for (const F of tousForts()) if (ids.includes(F.id)) { F.fix = true; F.hp = PV; } for (const q of joueurs()) hud(q, (EN ? "§6Next round: the bases are being repaired" : "§6Manche suivante : les bases se réparent"), 100); system.runTimeout(() => lancer(p, { ...o, vieux: true, forts: ids }, eq.map((/** @type {string[]} */ e) => joueurs().filter((q) => e.includes(q.id)))), 40); return; }
  bilan(B, texte, p?.id); const trous = tousForts().filter((F) => ids.includes(F.id) && F.puits); for (const F of trous) if (p) enChoix.add(F.id); ranger(); if (!p) { combler(); return; }
  if (trous.length) { const k = await ask(p, new ActionFormData().title((EN ? "The strike shaft" : "Le puits de la frappe")).body((EN ? `${texte}

§7The strike left an 80-block shaft, the floors cut clean through.` : `${texte}\n\n§7La frappe a laissé un puits de 80 blocs, les étages coupés net.`)).button((EN ? "§2Fill it in\n§8the base is rebuilt" : "§2Reboucher\n§8la base est reconstruite"), icon("arsenal:outil")).button((EN ? "§6Keep the shaft\n§8the base becomes a ruin to explore" : "§6Garder le puits\n§8la base devient une ruine à explorer"), icon("arsenal:m_bunker"))); texte = ""; for (const F of trous) { enChoix.delete(F.id); if (!F.puits || !tousForts().includes(F)) continue; if (k === 1) { oublier(F); abandonner(F); } } }
  const i = await ask(p, new ActionFormData().title((EN ? "Battle over" : "Bataille terminée")).body((EN ? `${texte ? texte + "\n\n" : ""}§7What should happen to the bases? The craters around them fill in either way, except for a rematch.` : `${texte ? texte + "\n\n" : ""}§7Que faire des bases ? Les cratères autour se rebouchent dans tous les cas, sauf pour une revanche.`)).button((EN ? "§2Rematch\n§8same teams, repaired bases" : "§2Revanche\n§8mêmes équipes, bases réparées"), icon("arsenal:module_ultime")).button((EN ? "Fold the bases\n§8the terrain goes back to how it was" : "Replier les bases\n§8le terrain redevient comme avant"), icon("arsenal:module_defense")).button((EN ? "Leave them in place" : "Les laisser en place"), "textures/ui/cancel"));
  const l = tousForts().filter((F) => ids.includes(F.id)); if (i !== 0) combler();
  if (i === 0) { if (l.length < eq.length) { lancer(p, { ...opts, vieux: false, _v: undefined, _n: undefined }, eq.map((/** @type {string[]} */ e) => joueurs().filter((q) => e.includes(q.id)))); return; } for (const F of l) { F.fix = true; F.hp = PV; } system.runTimeout(() => lancer(p, { ...opts, vieux: true, forts: ids, _v: undefined, _n: undefined }, eq.map((/** @type {string[]} */ e) => joueurs().filter((q) => e.includes(q.id)))), 20); }
  if (i === 1) l.forEach((F, k) => { zone("bat_" + k, monde(F.d), F.x, F.z, PLANS[F.t].R + 4); system.runTimeout(() => replier(F, p), 40 + k * 10); system.runTimeout(() => quiet(() => world.tickingAreaManager.removeTickingArea("bat_" + k)), 1600); });
}
/** Rend au joueur son mode de jeu et son lit */
export function rendre(p) {
  quiet(() => { const m = p.getDynamicProperty("arsenal:mode"); if (m !== undefined) { p.setGameMode(/** @type {any} */ (m)); p.setDynamicProperty("arsenal:mode", undefined); } });
  quiet(() => { const s = p.getDynamicProperty("arsenal:reveil"); if (s === undefined) return; p.setDynamicProperty("arsenal:reveil", undefined); const o = s === "non" ? undefined : JSON.parse(String(s)); p.setSpawnPoint(o ? { dimension: monde(o.d), x: o.x, y: o.y, z: o.z } : undefined); });
}
/** Remet le monde comme avant */
export function ranger() {
  const B = jeu.b; if (!B) return; if (B.pause) degeler(); if (B.camp) quiet(() => fermerCamp(B)); fermerPartie(B); jeu.b = undefined; save(); stopAll(); nettoyer(); fermerTrois(); fermerMoments(); fermerLigne();
  quiet(() => { const G = world.gameRules, a = B.avant ?? {}; if (a.inv !== undefined) G.keepInventory = a.inv; if (a.mob !== undefined) G.doMobSpawning = a.mob; if (a.pvp !== undefined) G.pvp = a.pvp; if (a.imm !== undefined) G.doImmediateRespawn = a.imm; if (B.opts.jour && a.jour !== undefined) { G.doDayLightCycle = a.jour; if (a.heure !== undefined) world.setTimeOfDay(a.heure); } });
  if (B.orage) quiet(() => monde(B.d).setWeather(WeatherType.Clear));
  for (const p of joueurs()) { if (absent(p)) rentrer(p); rendre(p); quiet(() => p.locatorBar.removeAllWaypoints()); }
  quiet(() => { const o = world.scoreboard.getObjective("arsenal_bat"); if (o) world.scoreboard.removeObjective(o); }); lignes = new Map();
  for (const z of B.zones) { const v = vus.get(z.x + "," + z.z); if (v) { live.delete(v.e.id); quiet(() => v.e.remove()); vus.delete(z.x + "," + z.z); } } if (caisse) { drop(caisse.e); caisse = undefined; }
  B.eq.forEach((/** @type {any} */ _, /** @type {number} */ i) => { const F = fort(B.eq[i]); if (!F || !working(F)) quiet(() => world.tickingAreaManager.removeTickingArea("bat_" + i)); }); quiet(() => world.tickingAreaManager.removeTickingArea("bat_c"));
  for (const F of tousForts()) if (B.eq.some((/** @type {any} */ e) => e.fort === F.id)) {
    F.plein = false; if (F.hp <= 300) F.hp = 300; F.carte = F.main = F.prog = F.ogive = F.adv = F.uc = undefined; toutSouder(F); oublierCyber(F); remplirEau(F); rearmer(F); for (const o of F.et ?? []) o.u = 0; for (const b of bases) if (b.lot === F.id) { b.faux = 0; b.regle = undefined; } const h = F.av ?? (String(F.o).startsWith("ia:") ? { o: B.hote, on: joueurs().find((p) => p.id === B.hote)?.name ?? (EN ? "Host" : "Hôte"), th: F.th } : undefined); F.av = undefined;
    if (h) { F.o = h.o; F.on = h.on; F.th = h.th; for (const b of bases) if (b.lot === F.id) { b.o = h.o; b.on = h.on; } }
  }
  sauverForts(); saveBases();
}

// ===================== RELAIS =====================
/** @type {Map<string, any>} */
const vus = new Map();
function relais(B, dim) {
  for (const z of B.zones) {
    const k = z.x + "," + z.z, near = joueurs().filter((p) => p.dimension.id === B.d && flat(p.location, z) < 90); let v = vus.get(k);
    if (!v && near.length) { const s = sol(dim, z.x, z.z); if (s) { z.y = s.y + 1; const at = { x: z.x + 0.5, y: z.y, z: z.z + 0.5 }, old = quiet(() => dim.getEntities({ type: "arsenal:relais", location: at, maxDistance: 2 })) ?? [], e = old[0] ?? quiet(() => dim.spawnEntity("arsenal:relais", at)); for (const o of old.slice(1)) quiet(() => o.remove()); if (e) { live.add(e.id); quiet(() => { e.teleport(at); e.setRotation({ x: 0, y: 0 }); }); vus.set(k, (v = { e })); } } }
    if (v && !v.e.isValid) { live.delete(v.e.id); vus.delete(k); v = undefined; }
    const on = near.filter((p) => flat(p.location, { x: z.x + 0.5, z: z.z + 0.5 }) < 5.4 && Math.abs(p.location.y - (z.y ?? p.location.y)) < 5 && !absent(p) && /survival|adventure|creative/i.test(String(p.getGameMode()))), eq = [...new Set(on.map((p) => equipeDe(p.id)).filter(Boolean))];
    if (B.phase === "combat" && eq.length === 1 && eq[0].c !== z.e) {
      if (z.p !== eq[0].c) { z.p = eq[0].c; z.j = 0; }
      z.j = Math.min(24, z.j + 2 * Math.min(2, on.length)); for (const p of on) { hud(p, `§f${z.n} ${jauge(z.j / 24, 16, COUL[z.p].c)}`, 25); own(p, "radar_bip", 0.5, 0.8 + z.j / 40); }
      if (z.j >= 24) { const perd = z.e; z.e = z.p; z.j = 0; const e = eq[0], F = fort(e); dit((EN ? `§6[SITE] §f${z.n}§7 captured by ${nom(e)}` : `§6[SITE] §f${z.n}§7 pris par ${nom(e)}`)); for (const p of on) { own(p, "menu_ok"); hud(p, `§a§l${z.n.toUpperCase()} §r§f${SITES[z.k]?.d ?? ""}`, 110); } for (const p of joueurs()) if (perd && equipeDe(p.id)?.c === perd) { own(p, "bip"); hud(p, (EN ? `§c${z.n} lost` : `§c${z.n} perdu`), 50); } balises(); save(); }
    } else if (eq.length > 1) { for (const p of on) hud(p, (EN ? `§6${z.n} contested` : `§6${z.n} disputé`), 25); } else if (z.j > 0) z.j = Math.max(0, z.j - 1);
    if (v) quiet(() => { v.e.setProperty("arsenal:equipe", z.e); v.e.setProperty("arsenal:prise", z.p || z.e); v.e.setProperty("arsenal:jauge", z.j); });
    if (z.e && B.reste % 3 === 0) { const E = B.eq.find((/** @type {any} */ q) => q.c === z.e), F = E && fort(E); if (F && F.hp > 0) for (const q of joueurs()) if (q.dimension.id === B.d && flat(q.location, z) < 45 && !absent(q) && lies(q.id, F.o) === false) for (const a of de(E)) quiet(() => a.spawnParticle("arsenal:cible", add(q.location, { x: 0, y: 1, z: 0 }))); } // le relais dénonce les ennemis proches
  }
}
/** Repères sur la barre du haut */
export function balises() {
  const B = jeu.b; if (!B) return; const dim = quiet(() => monde(B.d)); if (!dim) return;
  const tex = (/** @type {any} */ t) => ({ textureBoundsList: [{ lowerBound: 0, texture: t }] }), W = (p, x, y, z, t, c) => quiet(() => p.locatorBar.addWaypoint(new LocationWaypoint({ dimension: dim, x, y, z }, tex(t), COUL[c].rgb)));
  for (const p of joueurs()) { if (p.dimension.id !== B.d) continue; quiet(() => p.locatorBar.removeAllWaypoints()); for (const e of B.eq) { const F = fort(e); if (F && !e.out && (!B.camp || e.ids.includes(p.id))) W(p, F.x, F.y + 2, F.z, WaypointTexture.Square, e.c); } for (const z of B.zones) W(p, z.x, z.y ?? 70, z.z, WaypointTexture.Circle, z.e); if (caisse) W(p, caisse.x, caisse.sol, caisse.z, WaypointTexture.SmallStar, 4); for (const o of B.camp ? reperesCamp(B, p) : []) W(p, o.x, o.y ?? 70, o.z, o.rond ? WaypointTexture.Circle : WaypointTexture.SmallStar, o.c); for (const o of reperes()) W(p, o.x, o.y, o.z, o.k === "ogive" ? WaypointTexture.Square : WaypointTexture.SmallStar, o.k === "ogive" ? 4 : B.eq.find((/** @type {any} */ q) => q.fort === o.F)?.c ?? 0); }
}

// ===================== ÉVÉNEMENTS =====================
/** @type {any} */
let caisse;
export function largage(B, dim) {
  const a = Math.random() * 6.283, r = 10 + Math.random() * 28, x = Math.round(B.c.x + Math.cos(a) * r), z = Math.round(B.c.z + Math.sin(a) * r), s = sol(dim, x, z); if (!s || caisse) return false;
  const at = { x: x + 0.5, y: Math.min(300, s.y + 70), z: z + 0.5 }; caisse = { x, z, sol: s.y + 1, y: at.y, e: visual(dim, "arsenal:largage", at), t: 0, h: 0 };
  tous((p) => { own(p, "jet_loin", 0.7); hud(p, (EN ? "§6§lAIRDROP §r§7in the center: all your support ready and heavy weapons" : "§6§lLARGAGE §r§7au centre : tous tes soutiens prêts et des armes lourdes"), 90); }); dit((EN ? `§6[AIRDROP] §7A crate is falling near §f${x} ${z}§7. Stay next to it for two seconds to open it.` : `§6[LARGAGE] §7Une caisse tombe vers §f${x} ${z}§7. Reste deux secondes à côté pour l'ouvrir.`)); balises(); return true;
}
function vieCaisse() {
  const C = caisse, B = jeu.b; if (!C || !B) return; const dim = monde(B.d); C.t++;
  if (C.y > C.sol) { C.y = Math.max(C.sol, C.y - 0.42); quiet(() => { C.e?.clearVelocity(); C.e?.teleport({ x: C.x + 0.5, y: C.y, z: C.z + 0.5 }); }); if (C.y <= C.sol) { quiet(() => C.e?.setProperty("arsenal:chute", 0)); sound(dim, "crash", { x: C.x, y: C.sol, z: C.z }, 3); for (let i = 0; i < 16; i++) fx(dim, "onde_sol", { x: C.x + 0.5, y: C.sol + 0.2, z: C.z + 0.5 }, { direction: { x: Math.cos(i * 0.4), y: 0.1, z: Math.sin(i * 0.4) } }); } return; }
  if (C.t % 5) return; if (C.t % 20 === 0) for (let i = 0; i < 8; i++) fx(dim, "voyant", { x: C.x + 0.5, y: C.sol + 2 + i * 1.6, z: C.z + 0.5 });
  const on = joueurs().filter((p) => p.dimension.id === B.d && flat(p.location, { x: C.x + 0.5, z: C.z + 0.5 }) < 2.8 && Math.abs(p.location.y - C.sol) < 3 && !absent(p) && equipeDe(p.id));
  if (!on.length) { C.h = Math.max(0, C.h - 1); if (C.t > 3600) { drop(C.e); caisse = undefined; balises(); } return; }
  if (++C.h < 9) { for (const p of on) { hud(p, (EN ? `§6Opening ${jauge(C.h / 9, 12, "§6")}` : `§6Ouverture ${jauge(C.h / 9, 12, "§6")}`), 12); own(p, "clic", 0.4); } return; }
  const p = on[0], e = equipeDe(p.id), F = fort(e); drop(C.e); caisse = undefined; if (F) toutPret(F); giveKit(p, [["arsenal:roquette", 4], ["arsenal:c4", 4], ["arsenal:trousse", 4], ["arsenal:piece", 16], ["arsenal:grenade", 6], ...(countAmmo(p, "arsenal:lance_roquettes") ? [] : [["arsenal:lance_roquettes", 1]])]); own(p, "equiper"); dit((EN ? `§6[AIRDROP] §7Collected by ${nom(e)} §7: all their support is ready` : `§6[LARGAGE] §7Récupéré par ${nom(e)} §7: tous ses soutiens sont prêts`)); balises();
}
export function evenement(B, dim, force) {
  const e = B.eq.filter((/** @type {any} */ q) => !q.out), l = [["l", 4], ["c", B.conv || B.vague || B.opts.mode !== undefined ? 0 : 5], ["o", mut("orage") ? 0 : 2], ["p", 2], ["d", exclu("drones") ? 0 : 2], ...(B.opts.freq >= 2 && B.opts.mode === undefined ? [["t", 1], ["r", 1.5], ["n", 1], ["f", 1], ["s", 1.5], ["m", B.opts.freq > 2 ? 2 : 0]] : [])], n = l.reduce((s, x) => s + Number(x[1]), 0); if (evenementPlus(B, dim, force)) return; let k = Math.random() * n, t = "l"; for (const [c, w] of l) { k -= Number(w); if (k <= 0) { t = String(c); break; } } if (force) t = force; else if (evenementPlus(B, dim, t)) return; else if (!B.conv1 && !B.vague && B.opts.mode === undefined) t = "c"; if (t === "c") B.conv1 = true; if (t === "c") { if (convoi(B, dim)) return; t = "l"; }
  if (t === "l") { if (largage(B, dim)) return; t = "o"; } if (t === "o" && (B.regle === "orage" || B.opts.v === "blackout")) t = "p"; // l'orage permanent ne doit pas être remplacé par un court
  if (t === "o") { B.orage = Date.now() + 60000; quiet(() => dim.setWeather(WeatherType.Thunder, 1200)); tous((p) => { titre(p, (EN ? "§l§9MAGNETIC STORM" : "§l§9ORAGE MAGNÉTIQUE"), (EN ? "§7radars almost blind for one minute" : "§7radars presque aveugles pendant une minute"), 60); own(p, "iem", 0.5); }); return; }
  if (t === "p") { const m = [...e].sort((a, b) => fort(b).hp - fort(a).hp)[0]; B.prime = m.c; B.primeFin = (B.ecoule ?? 0) + 90; tous((p) => { titre(p, (EN ? "§l§6BOUNTY" : "§l§6PRIME"), (EN ? `§7the ${COUL[m.c].n.toLowerCase()} base takes a third more damage, 90 seconds` : `§7la base ${COUL[m.c].n.toLowerCase()} encaisse un tiers de dégâts en plus, 90 secondes`), 70); own(p, "corne", 0.6); }); return; }
  for (const q of e) { const F = fort(q), l = e.filter((/** @type {any} */ o) => o !== q), foe = l[Math.floor(Math.random() * l.length)]; if (F && foe) { const G = fort(foe), who = de(q)[0]; essaim(F, G, who, 8); } } tous((p) => { titre(p, (EN ? "§l§eSWARMS" : "§l§eESSAIMS"), (EN ? "§7each base launches eight drones" : "§7chaque base lance huit drones"), 60); own(p, "verrou"); });
}
export function essaim(F, G, p, n) {
  const dim = monde(F.d), g = p ?? fantome(F.o, F.on, dim, pt(F, 0, 4, 0)), t = { cx: Math.round(G.x + rnd(6)), cz: Math.round(G.z + rnd(6)), exact: true };
  return sendSwarm(g, /** @type {any} */ (t), /** @type {any} */ ({ v: 1, ...(p ? {} : { foe: F.o }) }), n);
}

// ===================== ORDINATEUR =====================
/** Qui attaquer : souvent le plus solide, parfois au hasard, jamais toujours le même */
function proie(e, B) { const l = filtrer(e, B.eq.filter((/** @type {any} */ q) => q !== e && !q.out && fort(q)?.hp > 0)); if (!l.length) return undefined; if (l.length > 1 && Math.random() < 0.45) return fort([...l].sort((a, b) => sante(fort(b)) - sante(fort(a)))[0]); return fort(l[Math.floor(Math.random() * l.length)]); }
/** Ce que l'ordinateur fait de toute façon : réparer, se couvrir, trier une partie des leurres */
export function entretien(e, B) {
  const F = fort(e), L = F && vie(F); if (!F || F.hp <= 0) return; const dur = B.opts.ia, now = B.ecoule, T = tour(F);
  if (L?.in?.length >= [4, 3, 2][dur] && !bouclierDe(F)) appeler(F, L.in.length > 8 ? "iem" : "bouclier"); if (sante(F) < 0.6 && now % 40 === 0) appeler(F, "reparer"); if (now % 90 === 0) appeler(F, "munitions");
  if (T) { // il répare un étage à la fois, et reconnaît une partie des leurres
    let k = -1, pire = 99; etages(F).forEach((/** @type {any} */ o, /** @type {number} */ i) => { const v = forme(F, i); if (i < 11 && v < pire) { pire = v; k = i; } }); if (k >= 0) avancer(F, k, (etages(F)[k].p ? 1 : 0.5) * [4, 8, 13][dur] * (e.doux ? 0.45 : 1) * (enLigne() && e.lieu === 1 ? 2.2 : 1)); if (F.hp < maxCoeur(F) && !B.subite && now % 6 === 0) soigner(F, 1 + dur, maxCoeur(F));
  }
  for (const m of flying) if (m.faux && !m.juge && m.dim.id === F.d && !friend(F.o, m.oid) && flat(m.to, F) < PLANS[F.t].R + 10 && flat(m.pos, F) < 260) { m.juge = true; if (Math.random() < [0.03, 0.18, 0.44][dur]) (m.ignore ??= new Set()).add(F.id); }
}
function penser(e, B) {
  const F = fort(e); if (!F || F.hp <= 0) return; entretien(e, B); const dim = monde(F.d), dur = B.opts.ia, now = B.ecoule, T = tour(F), g = fantome(F.o, F.on, dim, pt(F, 0, 4, 0));
  e.pris ??= [150, 90, 55][dur]; // ses équipes au sol prennent les relais que personne ne garde
  if (now >= e.pris) { e.pris = now + [140, 95, 60][dur]; const z = B.zones.find((/** @type {any} */ q) => q.e !== e.c && !joueurs().some((p) => p.dimension.id === B.d && flat(p.location, q) < 30 && !absent(p))); if (z) { z.e = e.c; z.p = z.j = 0; dit((EN ? `§6[SITE] §f${z.n}§7 captured by ${nom(e)}` : `§6[SITE] §f${z.n}§7 pris par ${nom(e)}`)); balises(); } }
  e.cyb ??= [260, 150, 90][dur]; if (now >= e.cyb && B.opts.cyber !== false) { e.cyb = now + Math.round([240, 150, 95][dur] * (0.8 + Math.random() * 0.5)); const G = proie(e, B); if (G) pirateIA(F, G, dur); } if (dur && now % 7 === 0 && Object.values(F.cy?.s ?? {}).some((/** @type {any} */ x) => x.vu && x.tr > 0 && x.tr < 38) && Math.random() < 0.05 * dur) for (const [s, x] of Object.entries(F.cy.s)) if (/** @type {any} */ (x).vu) { remonter(F, s); break; }
  if (B.froid) return; if (dessein(e) !== 2) { e.next = Math.max(e.next ?? 0, now + 4); return; } e.next ??= [45, 26, 16][dur]; const gele = () => !!B.final && [B.final.e, B.final.a].includes(e.c); if (now < e.next || gele()) return;
  if (interdit(F, "missiles") && interdit(F, "lourds")) { e.next = now + 2; return; } const G = proie(e, B); if (!G) return; F.adv = G.id; const R = PLANS[G.t].R, k = Math.min(1, now / 900) * 0.6 + dur * 0.2, at = (r = 0.6) => ({ cx: Math.round(G.x + rnd(R * r)), cz: Math.round(G.z + rnd(R * r)), exact: true }), d = Math.random();
  e.next = now + Math.round([56, 34, 20][dur] * (1.15 - 0.35 * k) * (0.8 + Math.random() * 0.4));
  const vise = () => { if (B.opts.but === "noir" && tour(G) && Math.random() < 0.55 && palier() > 1 && !etages(G)[6].p) return 6; if (enLigne() && tour(G)) return viserLigne(e, G, dur); // une salve se concentre : d'abord ce qui gêne l'ennemi, puis le réacteur dès qu'il est à portée
    if (!tour(G) || dur === 0 || Math.random() < 0.15) return -1; const t = palier(); if (t === 3 && Math.random() < 0.55) return 11; const l = [1, 2, 0, 1, 5, 6, 4, 2, 8, 9].filter((i) => i < t * 4 && !etages(G)[i].p); return l.length ? l[Math.floor(Math.random() * l.length)] : -1; };
  const salve = () => { // les vraies rampes de sa base, avec ses réserves
    const l_ = bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !jammed(b)), n = l_.filter((b) => !b.faux).length; if (l_.length) lancerAssaut(g, F, G, { etage: vise(), tra: Math.floor(Math.random() * (dur ? 4 : 2)), n: n ? Math.max(1, Math.round(n * (0.6 + Math.random() * 0.45))) : 0, roq: Math.random() < 0.35 + dur * 0.15 }); else e.next = now + 12; };
  const pretes = bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !jammed(b)).length;
  e.lourd ??= B.seuils[0]; if (now > e.lourd) { e.lourd = now + [190, 125, 85][dur]; const l = (now > B.seuils[1] ? ["dague", "zircon", "orbital", "noisetier", "scalp", "avangard", "sarmat", "brahmos", "aigle", "m51"] : ["orbital", "brahmos"]).sort(() => Math.random() - 0.5); if (l.some((x) => !appeler(F, x, undefined, at(0.35)))) return; }
  if (pretes >= [2, 4, 4][dur] || d < 0.12) { if (T && dur && now > 240 && Math.random() < 0.3 && !appeler(F, "canon")) { system.runTimeout(() => { if (jeu.b === B && !gele()) quiet(salve); }, 330); return; } if (dur && Math.random() < 0.18) appeler(F, "fauxm"); salve(); }
  else if (d < 0.76) quiet(() => essaim(F, G, undefined, 6 + Math.round(k * 12))); else if (d < 0.9) quiet(() => sendPlane(g, now > B.seuils[1] && Math.random() < 0.4 ? "furtif" : Math.random() < 0.5 ? "attaque" : "bombardier", at(0.4), { foe: F.o, v: now > B.seuils[1] && Math.random() < 0.5 ? 30 : Math.random() < 0.5 ? 1 : 7, flares: dur })); else if (now > 420 && k > 0.35) { if (appeler(F, ["dague", "zircon", "scalp", "avangard", "brahmos", "aigle"][Math.floor(Math.random() * 6)], undefined, at(0.3))) salve(); } else salve();
}

// ===================== TABLEAU DES SCORES =====================
/** @type {Map<string, string>} */
let lignes = new Map();
function scores(B) {
  if (B.camp) return; // en mission, une seule ligne à l'écran, et elle est ailleurs
  quiet(() => {
    const S = world.scoreboard, o = S.getObjective("arsenal_bat") ?? S.addObjective("arsenal_bat", (EN ? "§l§6 BATTLE " : "§l§6 BATAILLE ")), put = (k, n, v) => { const old = lignes.get(k); if (old && old !== n) quiet(() => o.removeParticipant(old)); lignes.set(k, n); o.setScore(n, v); };
    S.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: o, sortOrder: ObjectiveSortOrder.Descending });
    for (const e of B.eq) { const F = fort(e), n = B.zones.filter((/** @type {any} */ z) => z.e === e.c).length; put("e" + e.c, `${COUL[e.c].c}${COUL[e.c].n}${n ? ` §7${"●".repeat(n)}` : ""}`, e.out ? 0 : Math.max(1, Math.round((F ? sante(F) : 1) * 100))); }
    if (B.tr) { const T = B.tr, k = Math.round((T.s / T.v[T.b].L) * 100); put("tr", (EN ? `§eTrain to ${COUL[T.b].c}${COUL[T.b].n}` : `§eTrain vers ${COUL[T.b].c}${COUL[T.b].n}`), k); for (const e of B.eq) { const F = fort(e); if (F && e.vit) put("v" + e.c, (EN ? `${COUL[e.c].c}Organs ${COUL[e.c].n.toLowerCase()}` : `${COUL[e.c].c}Organes ${COUL[e.c].n.toLowerCase()}`), e.out ? 0 : 3 - e.vit.filter((/** @type {number} */ i) => F.et?.[i]?.p).length); } }
    if (B.opts.mode === undefined && uniteScore()) for (const e of B.eq) { const v = score(e); if (v !== undefined && !e.out) put("b" + e.c, `${COUL[e.c].c}${uniteScore()} ${COUL[e.c].n.toLowerCase()}`, v); }
    if (B.tt) put("tt", (EN ? `§eTurn: ${COUL[B.tt.c].c}${COUL[B.tt.c].n}` : `§eTour ${COUL[B.tt.c].c}${COUL[B.tt.c].n}`), B.tt.t);
    if (B.vague) put("t", (EN ? "§6Wave" : "§6Vague"), B.vague.n); else if (minutes(B) || B.phase === "prep") put("t", B.phase === "prep" ? (EN ? "§7Preparation, minutes" : "§7Préparation, minutes") : (EN ? "§7Minutes left" : "§7Minutes restantes"), Math.max(0, Math.ceil(B.reste / 60)));
  });
}

// ===================== BOUCLE =====================
let tic = 0;
boucle(() => { if (jeu.b && !jeu.b.pause && caisse) quiet(vieCaisse); }, 1);
boucle(() => {
  const B = jeu.b; if (!B) return; tic++; const dim = quiet(() => monde(B.d)); if (!dim) return;
  if (B.phase === "pose") {
    B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => { if (!e.fort) implanter(e, i); }); if (jeu.b !== B) return;
    if (B.eq.every((/** @type {any} */ e) => e.fort && fort(e)?.ok && !working(fort(e)))) preparer(); return;
  }
  if (B.phase === "fin" || B.phase === "cine") return;
  if (B.eq.some((/** @type {any} */ e) => !fort(e))) { dit((EN ? "§c[BATTLE] A base disappeared, the battle is cancelled." : "§c[BATAILLE] Une base a disparu, la bataille est annulée.")); ranger(); return; }
  if (!joueurs().some((p) => equipeDe(p.id) || p.id === B.arbitre)) return; // tout le monde est parti : en pause
  if (B.pause) { tenirPause(B); if (tic % 5 === 0) save(); return; }
  const antenne = B.phase === "combat" && !!B.final; // pendant l'antenne, seul le temps limite s'arrête : les autres équipes continuent
  if (!antenne) { if (B.phase === "prep" || minutes(B)) B.reste--; else B.reste = (B.reste + 1) % 6000; } if (B.phase === "combat") quiet(() => presences(B));
  relais(B, dim); if (tic % 5 === 0) save(); scores(B);
  if (B.opts.jour && tic % 10 === 1) for (const F of B.eq.map(fort)) if (F) for (const e of quiet(() => dim.getEntities({ families: ["monster"], location: { x: F.x, y: F.y, z: F.z }, maxDistance: 110 })) ?? []) quiet(() => { if (!e.nameTag) e.remove(); }); // aucune créature ne vient gêner la bataille
  if (B.camp && B.phase === "prep") { quiet(() => prepCamp(B, dim)); if (jeu.b !== B) return; }
  if (B.phase === "prep" && !B.camp && B.reste % 9 === 4 && B.reste > 12) { const t = (TYPES[B.opts.type] === "tour" ? ASTUCES_TOUR : ASTUCES)[(B.astuce = ((B.astuce ?? -1) + 1) % (TYPES[B.opts.type] === "tour" ? ASTUCES_TOUR : ASTUCES).length)]; for (const p of joueurs()) if (equipeDe(p.id) && !occupe(p) && system.currentTick >= state(p).menu) hud(p, (EN ? `§6Tip §8- §f${t}` : `§6Astuce §8- §f${t}`), 110); }
  if (B.phase === "prep") {
    if (B.camp) { if (B.reste <= 0) combattre(); return; }
    if ([60, 30, 10].includes(B.reste)) tous((p) => { hud(p, (EN ? `§bCombat in ${B.reste} s` : `§bCombat dans ${B.reste} s`), 50); own(p, "bip", 0.7); }); if (B.reste <= 5 && B.reste > 0) tous((p) => { titre(p, `§l§c${B.reste}`, "", 14); own(p, "klaxon", 0.5); });
    for (const p of joueurs()) { const e = equipeDe(p.id); if (!e || p.dimension.id !== B.d || absent(p)) continue; for (const o of B.eq) { const F = o !== e && fort(o); if (F && flat(p.location, F) < PLANS[F.t].R + 30) { entrer(p, e, false); hud(p, (EN ? "§6Not before combat starts" : "§6Pas avant le début du combat"), 60); } } }
    if (B.reste <= 0) combattre(); return;
  }
  B.ecoule = (B.ecoule ?? 0) + 1;
  for (const e of B.ecoule % 2 ? [...B.eq].reverse() : B.eq) { const F = fort(e); if (e.out || !F || F.hp <= 0) continue; quiet(() => intendance(F, B)); quiet(() => tenirCartes(B, e, F)); quiet(() => tenirSalve(F, B)); quiet(() => intrus(F, e, B.ecoule)); if (B.vague) quiet(() => tenirVagues(B, F, dim)); if (e.ia && !guide()) quiet(() => (B.camp ? penserChef(e, B) : penser(e, B))); }
  if (B.camp) { quiet(() => vivreCamp(B, dim)); if (jeu.b !== B || B.phase !== "combat") return; }
  if (B.opts.mode === undefined) { seconde(B, dim); quiet(() => seconder(B, dim)); if (jeu.b !== B || B.phase !== "combat") return; } if (B.guide) quiet(() => guider(B)); if (enLigne()) quiet(() => secondeLigne(B, dim)); if (B.regle || mut("essaims")) quiet(() => tenirEclair(B, dim, fantome)); if (!B.vague && TYPES[B.opts.type] === "tour") paliers(B, dim);
  if (B.prime && B.ecoule > B.primeFin) B.prime = 0; if (B.orage && Date.now() > B.orage) { B.orage = 0; quiet(() => dim.setWeather(WeatherType.Clear)); }
  if (B.opts.ev && !antenne && B.ecoule >= B.ev) { B.ev = B.ecoule + Math.round((130 + Math.random() * 70) * pasEvenement()); quiet(() => evenement(B, dim)); }
  if (minutes(B) && !antenne) {
    if (B.reste === 120 && minutes(B) >= 10) { B.subite = true; tous((p) => { titre(p, (EN ? "§l§4SUDDEN DEATH" : "§l§4MORT SUBITE"), (EN ? "§7double reload speed, weaker armor, no more reactor repairs" : "§7rechargement doublé, blindages affaiblis, plus de réparation du réacteur"), 90); own(p, "alarme_combat", 0.9); }); }
    if ([600, 300, 60, 30].includes(B.reste)) tous((p) => { hud(p, (EN ? `§6${B.reste >= 60 ? B.reste / 60 + " minute" + (B.reste > 60 ? "s" : "") : B.reste + " seconds"} left` : `§6Encore ${B.reste >= 60 ? B.reste / 60 + " minute" + (B.reste > 60 ? "s" : "") : B.reste + " secondes"}`), 60); own(p, "corne", 0.5); });
    if (B.reste <= 0) { const l = B.eq.filter((/** @type {any} */ e) => !e.out).sort((/** @type {any} */ a, /** @type {any} */ b) => sante(fort(b)) - sante(fort(a))); finir(l.length > 1 && Math.abs(sante(fort(l[0])) - sante(fort(l[1]))) < 0.005 ? undefined : l[0], (EN ? "time is up" : "temps écoulé")); }
  }
}, 20);
 /** Les missiles gagnent en profondeur ; une ogive lourde tombe au centre */
function paliers(B, dim) {
  const [a, b] = B.seuils; if (B.ecoule === a || B.ecoule === b) { const n = B.ecoule === a ? 2 : 3; tous((p) => { titre(p, (EN ? `§l§6TIER ${n}` : `§l§6PALIER ${n}`), (EN ? `§7missiles now pierce ${n === 2 ? "eight" : "all twelve"} floors` : `§7les missiles percent maintenant ${n === 2 ? "huit" : "les douze"} étages`), 80); own(p, "corne", 0.7); }); }
  if (B.opts.ev && B.ecoule > 200 && B.ecoule % 300 === 240) quiet(() => { if (poserOgive(B)) balises(); }); void dim;
}
const PIECES$ = () => ([[(l) => l.y > -4, (EN ? "at the entrance hatch" : "à la trappe d'entrée")], [(l) => l.y > -10, (EN ? "on the upper level" : "au niveau haut")], [(l) => l.z < -6.5, (EN ? "in the reactor room" : "dans la salle du réacteur")], [(l) => l.x < -5 && l.z < 4, (EN ? "in the armory" : "dans l'armurerie")], [(l) => l.x > 5 && l.z < 4, (EN ? "in the bunks" : "dans le dortoir")], [() => true, (EN ? "in the control room" : "dans la salle de contrôle")]]);
let PIECES = PIECES$(); bilingue(PIECES$, () => PIECES, (v) => { PIECES = v; });
/** Un ennemi sous terre : la base donne sa position à toute l'équipe */
function intrus(F, e, now) {
  for (const p of joueurs()) {
    if (p.dimension.id !== F.d || lies(p.id, F.o) !== false || absent(p) || !intrusDe(F.o, p) || p.location.y > F.y - 1 || flat(p.location, F) > PLANS[F.t].R) continue;
    const ou = tour(F) ? (/** @type {number} */ i) => (i < 0 ? (EN ? "on the surface" : "à la surface") : (EN ? `floor ${i + 1}, ${nomEtage(F, i).toLowerCase()}` : `étage ${i + 1}, ${nomEtage(F, i).toLowerCase()}`)) : undefined, lieu = ou ? ou(etageDe(F, local(F, p.location).y)) : PIECES.find(([f]) => /** @type {any} */ (f)(local(F, p.location)))?.[1], neuf_ = now > (e.alerte ?? 0); if (now < (e.redit ?? 0)) return;
    e.redit = now + 7; e.alerte = now + 30; for (const a of de(e)) { if (absent(a) && lieu === PIECES[2][1]) quiet(() => own(a, "bip")); hud(a, (EN ? `§4§lINTRUDER §r§c${lieu}` : `§4§lINTRUS §r§c${lieu}`), neuf_ ? 60 : 26); own(a, "alerte_critique", neuf_ ? 0.9 : 0.35); } return;
  }
}
/** Vrai si l'interception compte pour la bataille en cours */
export function gain(o, n) { const B = jeu.b, e = B?.phase === "combat" && equipeDe(o); return e && fort(e) ? n : 0; }
world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
  const B = jeu.b; if (!B || deadEntity.typeId !== "minecraft:player") return; const p = /** @type {any} */ (deadEntity), k = /** @type {any} */ (damageSource?.damagingEntity), e = equipeDe(p.id); if (!e) return;
  quiet(() => { stat(p).d++; if (k?.typeId === "minecraft:player" && k.id !== p.id && lies(k.id, p.id) === false) { stat(k).k++; own(k, "elimine"); hud(k, (EN ? `§a${p.name} eliminated` : `§a${p.name} éliminé`), 40); } });
});
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => quiet(() => { if (!p.isValid) return; const e = equipeDe(p.id); if (e?.out) { if (!auCamp(p, e)) voirFin(p, e); } else if (e && jeu.b.opts.survie && !absent(p)) { if (p.getGameMode() !== GameMode.Survival) p.setGameMode(GameMode.Survival); } else if (!e) rendre(p); }), 50);
  const B = jeu.b; if (!B) { if (p.getDynamicProperty("arsenal:gel")) degeler(p); return; }
  const e = equipeDe(p.id);
  if (!B.pause && p.getDynamicProperty("arsenal:gel")) degeler(p); if (!e) { if (initialSpawn) system.runTimeout(() => quiet(() => { p.sendMessage((EN ? "§6[BATTLE] §7A battle is in progress. Hold the Manual or the Command Radio, then \"Battle between bases\" to join it." : "§6[BATAILLE] §7Une bataille est en cours. Manuel ou émetteur en main, puis « Bataille entre bases » pour la rejoindre.")); if (B.opts.equip && !countAmmo(p, RADIO)) giveKit(p, [[RADIO, 1]]); }), 60); return; }
  system.runTimeout(() => { if (jeu.b === B && p.isValid && (B.phase === "prep" || B.phase === "combat")) { if (initialSpawn) balises(); else { entrer(p, e, false); if (B.phase === "combat") hud(p, (EN ? "§7Back at base §8- Command Radio: loadout and support" : "§7De retour à la base §8- émetteur : tenue et soutiens"), 70); } } }, initialSpawn ? 60 : 4);
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== RADIO || system.currentTick < state(p).menu) return; own(p, "clic");
  (jeu.b ? (rebelle(p) ? menuRebelle(p, rebelle(p)) : enCours(p)) : maBase(p) ? soutienMenu(p) : batailleMenu(p)).catch(() => { state(p).menu = 0; });
});
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && ((entity.typeId === "arsenal:relais" && !jeu.b) || (entity.typeId === "arsenal:largage" && !live.has(entity.id)))) entity.remove(); }), 8));
system.runTimeout(() => {
  const B = quiet(() => JSON.parse(lireMonde(STORE) ?? "null")); if (!B) return; B.seuils ??= [180, 420]; B.st ??= {}; jeu.b = B; if (B.phase === "fin") { ranger(); return; }
  B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => { const F = fort(e); if (F) zone("bat_" + i, monde(B.d), F.x, F.z, PLANS[F.t].R + 4); }); zone("bat_c", monde(B.d), B.c.x, B.c.z, 40); if (B.camp) quiet(() => reprendreCamp(B)); if (B.phase === "cine" && B.final) B.final.ph = 2; else if (B.phase === "cine") B.phase = "combat"; reprendreFrappe(); // le monde a été rouvert en pleine bataille
}, 8);
