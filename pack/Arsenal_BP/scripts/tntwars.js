import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system, BlockPermutation, BlockVolume, DisplaySlotId, EntityDamageCause, EquipmentSlot, GameMode, ItemStack, ObjectiveSortOrder, StructureSaveMode, InputButton, ButtonState } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "./ecrans.js";
import { add, ask, explode, fx, gens, GUNS, held, hud, len, live, mul, norm, own, quiet, report, rnd, shake, sound, state, sub, viser as orienter, monde } from "./main.js";
import { COUL, equipeT, jeu } from "./equipes.js";
import { drop, visual } from "./missiles.js";
import { rendre } from "./bataille.js";
import { panneau } from "./menus.js";
import { occupe } from "./corps.js";
import { CANONS, EQUIPE, forteresse, GENES, ilot, LEG, RAMPE, REVEIL, TEINTE } from "./tntplan.js";
const boucle = boucles("tntwars");

// ===================== TNT WARS =====================
// Deux ou trois forteresses suspendues dans le ciel, un vide au milieu. Trois générateurs à faire sauter chez l'autre : canons à TNT, missiles, armes,
// et tout ce que tu sais construire. Tant qu'il te reste un générateur, tu reviens en jeu ; sans générateur, c'est ta dernière vie.
const CLE = "arsenal:tnt", TIR = "arsenal:boutefeu", DIR4 = [{ x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 1, z: 0 }], ECARTS = [36, 44, 54], GRAV = 0.045, FREIN = 0.996, VIT = [0, 1.42, 1.85, 2.45], RECH = 56, MISSILE = 1300, SUBIT = 900;
/** p : force, r : rayon des blessures, dmg : dégâts */
const OBUS$ = () => ([
  { n: (EN ? "Explosive" : "Explosif"), c: "§c", d: (EN ? "the simplest, a good hole" : "le plus simple, un bon trou"), p: 4.8, r: 6, dmg: 30 }, { n: (EN ? "Armor-piercing" : "Perforant"), c: "§6", d: (EN ? "goes through three walls before bursting" : "traverse trois murs avant d'éclater"), p: 4.4, r: 5, dmg: 26 }, { n: (EN ? "Incendiary" : "Incendiaire"), c: "§e", d: (EN ? "sets things on fire, drives defenders out" : "met le feu, chasse les défenseurs"), p: 2.8, r: 5, dmg: 18, feu: true },
  { n: (EN ? "Cluster" : "Fragmentation"), c: "§7", d: (EN ? "opens in flight into six small charges" : "s'ouvre en vol en six petites charges"), p: 3.4, r: 5, dmg: 20 }, { n: (EN ? "Sticky" : "Collant"), c: "§a", d: (EN ? "sticks, beeps for three seconds, then it all goes off" : "se colle, bipe trois secondes, puis tout part"), p: 6.6, r: 8, dmg: 44 }]);
export let OBUS = OBUS$(); bilingue(OBUS$, () => OBUS, (v) => { OBUS = v; });
const ARMES$ = () => ([(EN ? "All" : "Toutes"), (EN ? "Light" : "Légères"), (EN ? "None, TNT only" : "Aucune, tout à la TNT")]);
let ARMES = ARMES$(); bilingue(ARMES$, () => ARMES, (v) => { ARMES = v; });
const IA$ = () => ([(EN ? "easy" : "facile"), "normal", (EN ? "hard" : "difficile")]);
let IA = IA$(); bilingue(IA$, () => IA, (v) => { IA = v; });
export const T_OPTS = { dist: 1, prep: 2, armes: 0, missiles: true, vent: false, ia: 1, constr: true };
/** @type {any[]} */
let obus = [];
/** @type {any[]} */
let engins = [];
/** @type {any} */
let caisse;
/** @type {Map<string, any>} */
const choix = new Map();
const T_ = () => jeu.t, dimT = () => monde(jeu.t.d), membres = (e) => gens().filter((p) => e.ids.includes(p.id)), nom = (e) => `${COUL[e.c].c}${COUL[e.c].n}§r`, dedans = () => gens().filter((p) => jeu.t && p.dimension.id === jeu.t.d);
const sauver = () => quiet(() => garderMonde(CLE, jeu.t ? JSON.stringify({ d: jeu.t.d, c: jeu.t.c, R: jeu.t.R, Y: jeu.t.Y, avant: jeu.t.avant, hote: jeu.t.hote, eq: jeu.t.eq.map((/** @type {any} */ e) => ({ c: e.c, ids: e.ids, noms: e.noms, x: e.x, z: e.z, r: e.r })) }) : undefined));
const at = (e, x, y, z) => { const f = DIR4[e.r]; return { x: e.x + f.x * z - f.z * x, y: jeu.t.Y + y, z: e.z + f.z * z + f.x * x }; }, pt = (e, x, y, z) => { const l = at(e, x, y, z); return { x: l.x + 0.5, y: l.y, z: l.z + 0.5 }; };
const titre = (p, a, b = "", t = 60) => { if (/** @type {any} */ (state(p)).scope) { hud(p, `${a} §r${b}`, t); return; } quiet(() => p.onScreenDisplay.setTitle(a, { subtitle: b, fadeInDuration: 5, stayDuration: t, fadeOutDuration: 10 })); };
const dit = (t) => { for (const p of dedans()) p.sendMessage(t); };
/** @type {Map<string, any>} */
const perms = new Map();
function perm(c, e) {
  const k = `${c}${e?.c ?? 0}${"Hh".includes(c) ? e.r : ""}`; let v = perms.get(k); if (v) return v; if (EQUIPE[c]) v = BlockPermutation.resolve(`minecraft:${TEINTE[e?.c ?? 0]}_${EQUIPE[c]}`); else if (c === "l") v = BlockPermutation.resolve("minecraft:lantern", { hanging: true }); else if (c === "f" || c === "a") v = BlockPermutation.resolve(LEG[c], { persistent_bit: true }); else if (c === "G") v = BlockPermutation.resolve("arsenal:generateur", /** @type {any} */ ({ "arsenal:eq": e.c }));
  else if (c === "H" || c === "h") { const f = DIR4[e.r], s = c === "H" ? 1 : -1, wx = -f.z * s, wz = f.x * s; v = BlockPermutation.resolve("minecraft:ladder", { facing_direction: wz < 0 ? 2 : wz > 0 ? 3 : wx < 0 ? 4 : 5 }); } else v = quiet(() => BlockPermutation.resolve(LEG[c])) ?? BlockPermutation.resolve("minecraft:stone"); perms.set(k, v); return v;
}

// ===================== MENU =====================
async function formulaire(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; return !r || r.canceled || !r.formValues ? undefined : r.formValues.filter((/** @type {any} */ v) => v !== undefined && v !== null); }
const REGLES_T$ = () => ((EN ? `§lThe goal§r
Three generators in each fortress, at the lower level. Each takes three shells, a missile counts double, and an enemy pickaxe destroys it in one hit. Blow them all up. As long as you have one left, you come back after each death. Without a generator, it is your last life.

§lThe cannons§r
Three per fortress. Take the §6Firing Control§r and get close: the cannon follows your eyes, the curve shows where it will land.
§6Use§r: fire.
§6Sneak + use§r: change shell.
§6Jump§r next to the cannon: change the charge, short, medium or long.

§lThe missile§r
Away from a cannon, the same control launches a missile where you look. It is back in one minute. It can be shot down in flight, with a gun.

§lBuilding§r
TNT, redstone, water, blocks: your own cannons work too. Repair your walls, dig a shelter, cut the bridge.

§lIn the middle§r
A crate falls regularly on the islet: heavy shells, instant missile, armor or repair.

§lIf it drags on§r
After a quarter of an hour, the rocks crumble from the edges.` : `§lLe but§r
Trois générateurs dans chaque forteresse, au niveau du bas. Chacun encaisse trois obus, un missile compte double, et une pioche ennemie le détruit d'un coup. Fais-les tous sauter. Tant qu'il t'en reste un, tu reviens après chaque mort. Sans générateur, c'est ta dernière vie.

§lLes canons§r
Trois par forteresse. Prends la §6Commande de tir§r et approche-toi : le canon suit ton regard, la courbe montre où ça tombe.
§6Utiliser§r : tirer.
§6Accroupi + utiliser§r : changer d'obus.
§6Sauter§r à côté du canon : changer la charge, courte, moyenne ou longue.

§lLe missile§r
Loin d'un canon, la même commande lance un missile là où tu regardes. Il revient en une minute. On peut l'abattre en vol, à l'arme.

§lConstruire§r
TNT, redstone, eau, blocs : tes propres canons marchent aussi. Répare tes murs, creuse un abri, coupe le pont.

§lAu milieu§r
Une caisse tombe régulièrement sur l'îlot : obus lourds, missile immédiat, blindage ou réparation.

§lSi ça dure§r
Au bout d'un quart d'heure, les rochers s'effritent par les bords.`));
export let REGLES_T = REGLES_T$(); bilingue(REGLES_T$, () => REGLES_T, (v) => { REGLES_T = v; });
/** Choix des joueurs et des règles, depuis la console d'opérateur */
export async function menuTnt(p, back, avant) {
  if (jeu.t) return arbitrageTnt(p, back); if (jeu.b) { own(p, "etabli_erreur"); hud(p, (EN ? "§6A battle is already running" : "§6Une bataille est déjà en cours"), 60); return; }
  const l = gens(), noms = l.map((q) => q.name), k = await ask(p, new ActionFormData().title("TNT Wars").body((EN ? "§7Floating fortresses, a void in the middle, three generators each. TNT cannons, missiles, guns, and your own builds.\n\n§8The arena builds itself in the sky above you, and disappears at the end. Your inventory is set aside and given back." : "§7Des forteresses suspendues, un vide au milieu, trois générateurs chacun. Canons à TNT, missiles, armes, et tes propres constructions.\n\n§8L'arène se construit toute seule dans le ciel au-dessus de toi, et disparaît à la fin. Ton inventaire est mis de côté et rendu.")).button((EN ? "§l§c1 vs 1§r\n§8two fortresses face to face" : "§l§c1 contre 1§r\n§8deux forteresses face à face"), "textures/items/arsenal/boutefeu").button((EN ? "§l§c1 vs 1 vs 1§r\n§8three fortresses in a triangle" : "§l§c1 contre 1 contre 1§r\n§8trois forteresses en triangle"), "textures/items/arsenal/boutefeu").button((EN ? "How to play" : "Comment jouer"), "textures/items/arsenal/manuel").button((EN ? "Back" : "Retour"), "textures/ui/arrow_left"));
  if (k === undefined) return; if (k === 3) return back?.(); if (k === 2) { await ask(p, new ActionFormData().title("TNT Wars").body(REGLES_T).button((EN ? "Got it" : "Compris"), "textures/ui/arrow_left")); return menuTnt(p, back); }
  const n = k + 2, autres = noms.filter((x) => x !== p.name), ordre = autres.length >= n ? autres : [p.name, ...autres], O = { ...T_OPTS, ...avant }, f = new ModalFormData().title(n === 2 ? (EN ? "TNT Wars: 1 vs 1" : "TNT Wars : 1 contre 1") : (EN ? "TNT Wars: 1 vs 1 vs 1" : "TNT Wars : 1 contre 1 contre 1"));
  for (let i = 0; i < n; i++) f.dropdown((EN ? `${COUL[i + 1].c}${COUL[i + 1].n} fortress` : `Forteresse ${COUL[i + 1].c}${COUL[i + 1].n}`), [(EN ? "Computer" : "Ordinateur"), ...noms], { defaultValueIndex: Math.max(0, noms.indexOf(ordre[i] ?? "") + 1) });
  f.dropdown((EN ? "Distance" : "Écart"), [(EN ? "Short, intense" : "Court, nerveux"), (EN ? "Medium" : "Moyen"), (EN ? "Wide" : "Large")], { defaultValueIndex: O.dist }).slider((EN ? "Preparation (minutes)" : "Préparation (minutes)"), 0, 6, { valueStep: 1, defaultValue: O.prep }).dropdown((EN ? "Firearms" : "Armes à feu"), ARMES, { defaultValueIndex: O.armes }).toggle("Missiles", { defaultValue: O.missiles }).toggle((EN ? "Blocks, TNT and redstone to build with" : "Blocs, TNT et redstone pour construire"), { defaultValue: O.constr }).toggle((EN ? "Wind that pushes shells off course" : "Vent qui dévie les obus"), { defaultValue: O.vent }).dropdown((EN ? "Computer level" : "Niveau de l'ordinateur"), [(EN ? "Easy" : "Facile"), "Normal", (EN ? "Hard" : "Difficile")], { defaultValueIndex: O.ia });
  const V = await formulaire(p, f.submitButton((EN ? "§lLAUNCH" : "§lLANCER"))); if (!V) return menuTnt(p, back); const q = Array.from({ length: n }, (_, i) => (Number(V[i]) ? l[Number(V[i]) - 1] : undefined)), pris = q.filter(Boolean); if (new Set(pris).size < pris.length) { own(p, "etabli_erreur"); hud(p, (EN ? "§cA player can only hold one fortress" : "§cUn joueur ne peut tenir qu'une forteresse"), 60); return menuTnt(p, back, O); }
  const w = lancerTnt(p, { dist: Number(V[n]), prep: Number(V[n + 1]), armes: Number(V[n + 2]), missiles: !!V[n + 3], constr: !!V[n + 4], vent: !!V[n + 5], ia: Number(V[n + 6]) }, q.map((x) => (x?.isValid ? [x] : []))); if (w) { own(p, "etabli_erreur"); hud(p, "§c" + w, 100); }
}
export async function arbitrageTnt(p, back) {
  const T = jeu.t; if (!T) return menuTnt(p, back); const again = () => arbitrageTnt(p, back), M = panneau("TNT Wars", (EN ? `${T.eq.map((/** @type {any} */ e) => `${nom(e)} §8- §f${e.noms.join(", ")}\n${e.out ? "§4eliminated" : `§7Generators: §f${"■".repeat(vivants(e))}§8${"□".repeat(3 - vivants(e))} §7cannons: §f${e.canons.filter((/** @type {any} */ c) => !c.hs).length}`}`).join("\n\n")}\n\n§7${T.ph === "prep" ? `Preparation: §f${T.reste} s` : T.ph === "combat" ? `Fighting for §f${Math.floor(T.t / 60)} min ${T.t % 60} s` : T.ph === "pose" ? "The arena is being built" : "Match over"}` : `${T.eq.map((/** @type {any} */ e) => `${nom(e)} §8- §f${e.noms.join(", ")}\n${e.out ? "§4éliminée" : `§7Générateurs : §f${"■".repeat(vivants(e))}§8${"□".repeat(3 - vivants(e))} §7canons : §f${e.canons.filter((/** @type {any} */ c) => !c.hs).length}`}`).join("\n\n")}\n\n§7${T.ph === "prep" ? `Préparation : §f${T.reste} s` : T.ph === "combat" ? `Combat depuis §f${Math.floor(T.t / 60)} min ${T.t % 60} s` : T.ph === "pose" ? "L'arène se construit" : "Partie terminée"}`), back);
  if (T.ph === "prep") M.b((EN ? "Start the fight" : "Commencer le combat"), undefined, "m_explosif", () => { T.reste = 5; own(p, "menu_ok"); });
  if (T.ph === "combat") { M.b((EN ? "Drop a crate in the middle" : "Larguer une caisse au milieu"), undefined, "caisson_minigun", () => { larguer(T); own(p, "menu_ok"); }).b((EN ? "Missiles ready for everyone" : "Missiles prêts pour tous"), undefined, "m_scalp", () => { for (const e of T.eq) e.mis = 0; dit((EN ? "§6[REFEREE] §7Missiles ready for everyone" : "§6[ARBITRE] §7Missiles prêts pour tout le monde")); own(p, "menu_ok"); return again(); }).b((EN ? "Repair every fortress" : "Réparer toutes les forteresses"), (EN ? "walls only" : "murs seulement"), "outil", () => { for (const e of T.eq) if (!e.out) e.vite = 600; dit((EN ? "§6[REFEREE] §7The walls are being repaired" : "§6[ARBITRE] §7Les murs se réparent")); own(p, "menu_ok"); }); M.b((EN ? `Wind: ${T.o.vent ? "§2yes" : "§4no"}` : `Vent : ${T.o.vent ? "§2oui" : "§4non"}`), undefined, "drone_recon", () => { T.o.vent = !T.o.vent; if (!T.o.vent) T.vent = { x: 0, z: 0 }; own(p, "menu_onglet"); return again(); }); }
  if (T.ph === "combat" || T.ph === "prep") for (const e of T.eq) if (!e.out) M.b((EN ? `Bring ${nom(e)} back to its fortress` : `Ramener ${nom(e)} à sa forteresse`), (EN ? "if they are stuck" : "s'il est coincé"), "centre", () => { for (const q of membres(e)) entrer(q, e, false); });
  return M.b((EN ? "§4Stop the match" : "§4Arrêter la partie"), (EN ? "the arena disappears, everyone gets their items back" : "l'arène disparaît, chacun retrouve ses affaires"), "brouilleur", () => { dit((EN ? `§6[TNT WARS] §7Stopped by ${p.name}` : `§6[TNT WARS] §7Arrêtée par ${p.name}`)); fermer(); }).montrer(p);
}

// ===================== MISE EN PLACE =====================
const zone = (T) => { quiet(() => world.tickingAreaManager.removeTickingArea("tnt_arene")); quiet(() => { world.tickingAreaManager.createTickingArea("tnt_arene", { dimension: monde(T.d), from: { x: T.c.x - T.R, y: 0, z: T.c.z - T.R }, to: { x: T.c.x + T.R, y: 0, z: T.c.z + T.R } }).catch((e) => noter(e)); }); };
/** Lance une partie ; renvoie la raison du refus */
export function lancerTnt(p, o, eq) {
  if (jeu.t || jeu.b) return (EN ? "A match is already running" : "Une partie est déjà en cours"); if (nettoyage) return (EN ? "The old arena is still being cleared, wait a few seconds" : "L'ancienne arène s'efface encore, attends quelques secondes"); if (!eq.some((/** @type {any[]} */ l) => l.length)) return (EN ? "You need at least one player" : "Il faut au moins un joueur"); const dim = p.dimension; if (dim.id !== "minecraft:overworld") return (EN ? "Go to the Overworld" : "Va dans le monde normal");
  const n = eq.length, D = ECARTS[o.dist] + (n === 3 ? 6 : 0), v = p.getViewDirection(), a0 = n === 2 ? (Math.abs(v.x) > Math.abs(v.z) ? 0 : 1.5708) : 0, G = quiet(() => world.gameRules), c = { x: Math.floor(p.location.x), z: Math.floor(p.location.z) };
  /** @type {any} */ const T = { ph: "pose", t: 0, d: dim.id, c, o, R: D + 24, Y: 0, hote: p.id, reste: o.prep * 60, vent: { x: 0, z: 0 }, avant: { inv: G?.keepInventory, pvp: G?.pvp, imm: G?.doImmediateRespawn, mob: G?.doMobSpawning, tnt: G?.tntExplodes, butin: G?.doTileDrops, h: quiet(() => world.getTimeOfDay()) }, st: {}, der: undefined,
    eq: eq.map((/** @type {any[]} */ l, /** @type {number} */ i) => { const a = a0 + (i * 6.2832) / n, u = { x: -Math.cos(a), z: -Math.sin(a) }; return { c: i + 1, ids: l.length ? l.map((q) => q.id) : ["ia:t" + (i + 1)], noms: l.length ? l.map((q) => q.name) : [(EN ? "Computer" : "Ordinateur")], ia: !l.length, x: Math.round(c.x + Math.cos(a) * D), z: Math.round(c.z + Math.sin(a) * D), r: DIR4.map((d, k) => [d.x * u.x + d.z * u.z, k]).sort((x, y) => y[0] - x[0])[0][1], gen: GENES.map(() => 3), canons: CANONS.map(() => ({ pv: 2, hs: 0, pret: 0 })), mis: 0, lourd: 0, abri: 0, out: false }; }) };
  jeu.t = T; zone(T); for (const e of T.eq) for (const q of membres(e)) { titre(q, "§l§cTNT WARS", (EN ? "§7the arena is being built in the sky" : "§7l'arène se construit dans le ciel"), 80); own(q, "corne", 0.7); } chantier(T); return undefined;
}
/** @type {number | undefined} */
let travaux;
function chantier(T) {
  const g = construire(T); travaux = boucle(() => { if (jeu.t !== T) { if (travaux !== undefined) system.clearRun(travaux); travaux = undefined; return; } let r; try { r = g.next(); } catch (e) { noter(e); r = { done: true, value: (EN ? "construction failed" : "le chantier a échoué") }; } if (r.done) { if (travaux !== undefined) system.clearRun(travaux); travaux = undefined; if (r.value) { dit("§c[TNT WARS] " + r.value); fermer(); } } }, 1);
}
function* construire(T) {
  const dim = monde(T.d), coins = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]; let k = 0; while (!coins.every(([a, b]) => quiet(() => dim.getBlock({ x: T.c.x + a * T.R, y: 64, z: T.c.z + b * T.R })))) { if (++k > 900) return (EN ? "The terrain will not load here" : "Le terrain ne se charge pas ici"); if (k === 460) zone(T); yield; }
  let haut = -64; for (let x = -T.R; x <= T.R; x += 7) { for (let z = -T.R; z <= T.R; z += 7) { const b = quiet(() => dim.getTopmostBlock({ x: T.c.x + x, z: T.c.z + z })); if (b) haut = Math.max(haut, b.location.y); } yield; }
  const max = (quiet(() => dim.heightRange.max) ?? 320) - 52; T.Y = Math.min(max, Math.max(haut + 62, 150)); if (T.Y - 20 <= haut) return (EN ? "The land is too high here for an arena in the sky" : "Le relief est trop haut ici pour une arène dans le ciel"); sauver();
  const poser = function* (/** @type {any[]} */ l, /** @type {(x: number, y: number, z: number) => any} */ w, /** @type {any} */ e) { let n = 0; for (let i = 0; i < l.length;) { const [x, y, z, c] = l[i]; let j = i; while (j + 1 < l.length && l[j + 1][3] === c && l[j + 1][1] === y && l[j + 1][2] === z && l[j + 1][0] === l[j][0] + 1 && j - i < 30) j++; quiet(() => { if (j === i) dim.getBlock(w(x, y, z))?.setPermutation(perm(c, e)); else dim.fillBlocks(new BlockVolume(w(x, y, z), w(l[j][0], y, z)), perm(c, e), { ignoreChunkBoundErrors: true }); }); i = j + 1; if (++n % 70 === 0) yield; } };
  const F = forteresse(); for (const e of T.eq) { for (const _ of poser(F.filter((q) => !"Hh".includes(q[3])), (x, y, z) => at(e, x, y, z), e)) yield; for (const _ of poser(F.filter((q) => "Hh".includes(q[3])), (x, y, z) => at(e, x, y, z), e)) yield; sound(dim, "impact_metal", pt(e, 0, 6, 0), 6, 0.5); }
  for (const _ of poser(ilot(), (x, y, z) => ({ x: T.c.x + x, y: T.Y + y, z: T.c.z + z }), undefined)) yield;
  for (const e of T.eq) { for (const _ of pont(T, e, dim)) yield; }
  T.ph = "prep"; T.reste = Math.max(8, T.o.prep * 60); quiet(() => { const G = world.gameRules; G.keepInventory = true; G.pvp = false; G.doImmediateRespawn = true; G.doMobSpawning = false; G.tntExplodes = true; G.doTileDrops = false; }); for (const e of T.eq) for (const p of membres(e)) entrer(p, e, true); sauver(); scores(T);
  for (const p of dedans()) if (equipeT(p.id)) { titre(p, "§l§cTNT WARS", (EN ? `§7${T.reste} seconds to get organized, nothing explodes yet` : `§7${T.reste} secondes pour t'organiser, rien n'explose encore`), 90); p.sendMessage((EN ? "§6[TNT WARS] §7Blow up their three generators. §fFiring Control§7 in hand near a cannon: it follows your eyes. Sneak: change shell. Jump: change the charge. Away from a cannon: missile." : "§6[TNT WARS] §7Fais sauter leurs trois générateurs. §fCommande de tir§7 en main près d'un canon : il suit ton regard. Accroupi : changer d'obus. Sauter : changer la charge. Loin d'un canon : missile.")); }
  return undefined;
}
/** Pont de bois, trois blocs de large, du front jusqu'à l'îlot */
function* pont(T, e, dim) { const A = at(e, 0, 0, 10), d = Math.hypot(T.c.x - A.x, T.c.z - A.z), u = { x: (T.c.x - A.x) / d, z: (T.c.z - A.z) / d }; let n = 0; for (let k = 0; k < d - 7; k += 0.5) for (const s of [-1, 0, 1]) { const l = { x: Math.round(A.x + u.x * k - u.z * s), y: T.Y, z: Math.round(A.z + u.z * k + u.x * s) }; quiet(() => { const b = dim.getBlock(l); if (b?.isAir) b.setPermutation(perm("W")); }); if (++n % 60 === 0) yield; } }

// ===================== LES JOUEURS =====================
const SAC = "arsenal:sac", RETOUR = "arsenal:retour", cleSac = (p) => "arsenal:sac_" + p.id.replace(/\W/g, "_");
/** Met l'inventaire de côté dans une structure du monde : deux tonneaux posés une seconde, puis repris */
function ranger(p, e) {
  if (p.getDynamicProperty(SAC)) return true; const dim = dimT(), c = quiet(() => p.getComponent("minecraft:inventory")?.container), eq = quiet(() => p.getComponent("minecraft:equippable")); if (!c) return false; const l = at(e, 0, 34, 0), a = quiet(() => dim.getBlock(l)), b = quiet(() => dim.getBlock({ ...l, y: l.y + 1 })); if (!a?.isAir || !b?.isAir) return false;
  const ok = quiet(() => { a.setType("minecraft:barrel"); b.setType("minecraft:barrel"); const A = a.getComponent("minecraft:inventory").container, B = b.getComponent("minecraft:inventory").container; let n = 0; const met = (it) => { if (it) { (n < 27 ? A : B).setItem(n % 27, it); } n++; }; for (let i = 0; i < c.size; i++) met(c.getItem(i)); for (const s of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand]) met(eq?.getEquipment(s)); quiet(() => world.structureManager.delete(cleSac(p))); world.structureManager.createFromWorld(cleSac(p), dim, l, { ...l, y: l.y + 1 }, { includeEntities: false, saveMode: StructureSaveMode.World }); return !!world.structureManager.get(cleSac(p)); });
  quiet(() => { a.getComponent("minecraft:inventory")?.container.clearAll(); b.getComponent("minecraft:inventory")?.container.clearAll(); }); quiet(() => { a.setType("minecraft:air"); b.setType("minecraft:air"); }); if (!ok) return false;
  // on repose la copie pour vérifier qu'elle contient bien tout, avant de vider quoi que ce soit
  const n = porte(p), vu = quiet(() => { world.structureManager.place(cleSac(p), dim, l, { includeEntities: false }); return [l, { ...l, y: l.y + 1 }].reduce((s, q) => { const C = dim.getBlock(q)?.getComponent("minecraft:inventory")?.container; let k = 0; for (let i = 0; C && i < C.size; i++) k += C.getItem(i)?.amount ?? 0; C?.clearAll(); return s + k; }, 0); }) ?? -1; quiet(() => { dim.getBlock(l)?.setType("minecraft:air"); dim.getBlock({ ...l, y: l.y + 1 })?.setType("minecraft:air"); }); if (vu !== n) { quiet(() => world.structureManager.delete(cleSac(p))); return false; }
  p.setDynamicProperty(SAC, Math.max(1, n)); vider(p); return true;
}
/** Nombre d'objets portés, tout compris */
function porte(p) { const c = quiet(() => p.getComponent("minecraft:inventory")?.container), eq = quiet(() => p.getComponent("minecraft:equippable")); let n = 0; for (let i = 0; c && i < c.size; i++) n += c.getItem(i)?.amount ?? 0; for (const s of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand]) n += quiet(() => eq?.getEquipment(s))?.amount ?? 0; return n; }
function vider(p) { quiet(() => p.getComponent("minecraft:inventory")?.container.clearAll()); const eq = quiet(() => p.getComponent("minecraft:equippable")); for (const s of [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand]) quiet(() => eq?.setEquipment(s, undefined)); }
/** Rend l'inventaire ; rien n'est effacé tant que tout n'est pas revenu */
function rendreSac(p) {
  if (!p.isValid || !p.getDynamicProperty(SAC)) return true; const dim = p.dimension, l = { x: Math.floor(p.location.x), y: Math.floor(p.location.y) + 2, z: Math.floor(p.location.z) }; for (let k = 0; k < 60 && !(quiet(() => dim.getBlock(l))?.isAir && quiet(() => dim.getBlock({ ...l, y: l.y + 1 }))?.isAir); k++) l.y++; const a = quiet(() => dim.getBlock(l)), b = quiet(() => dim.getBlock({ ...l, y: l.y + 1 })); if (!a?.isAir || !b?.isAir) return false;
  if (!quiet(() => { world.structureManager.place(cleSac(p), dim, l, { includeEntities: false }); return true; })) return false; const A = quiet(() => dim.getBlock(l)?.getComponent("minecraft:inventory")?.container), B = quiet(() => dim.getBlock({ ...l, y: l.y + 1 })?.getComponent("minecraft:inventory")?.container), c = quiet(() => p.getComponent("minecraft:inventory")?.container), eq = quiet(() => p.getComponent("minecraft:equippable")); if (!A || !B || !c) { quiet(() => { a.setType("minecraft:air"); b.setType("minecraft:air"); }); return false; }
  vider(p); const S = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet, EquipmentSlot.Offhand]; for (let n = 0; n < c.size + 5; n++) quiet(() => { const it = (n < 27 ? A : B).getItem(n % 27); if (!it) return; if (n < c.size) c.setItem(n, it); else eq?.setEquipment(S[n - c.size], it); });
  quiet(() => { A.clearAll(); B.clearAll(); a.setType("minecraft:air"); b.setType("minecraft:air"); world.structureManager.delete(cleSac(p)); }); p.setDynamicProperty(SAC, undefined); return true;
}
/** Équipement d'un combattant */
function equiper(p, e) {
  const T = jeu.t, c = quiet(() => p.getComponent("minecraft:inventory")?.container), eq = quiet(() => p.getComponent("minecraft:equippable")); if (!c) return; const met = (id, n = 1) => { const have = compte(c, id); for (let k = n - have; k > 0;) { const it = quiet(() => new ItemStack(id, 1)); if (!it) return; const q = Math.min(k, it.maxAmount); it.amount = q; if (quiet(() => c.emptySlotsCount) === 0) return; quiet(() => c.addItem(it)); k -= q; } };
  met(TIR); if (T.o.armes === 0) { for (const id of ["fusil_assaut", "sniper", "lance_roquettes"]) arme(p, met, "arsenal:" + id); met("arsenal:grenade", 8); } else if (T.o.armes === 1) { arme(p, met, "arsenal:smg"); arme(p, met, "arsenal:pistolet"); } else met("minecraft:iron_sword"); met("minecraft:iron_pickaxe"); met("arsenal:trousse", 6);
  if (T.o.constr) for (const [id, n] of [["minecraft:tnt", 64], [`minecraft:${TEINTE[e.c]}_concrete`, 128], ["minecraft:stone_bricks", 64], ["minecraft:redstone", 64], ["minecraft:repeater", 16], ["minecraft:stone_button", 8], ["minecraft:water_bucket", 1], ["minecraft:obsidian", 16], ["minecraft:ladder", 16], ["minecraft:flint_and_steel", 1]]) met(String(id), Number(n));
  if (T.o.armes < 2 && eq) { if (!quiet(() => eq.getEquipment(EquipmentSlot.Chest))) quiet(() => eq.setEquipment(EquipmentSlot.Chest, new ItemStack("arsenal:gilet", 1))); } quiet(() => p.addEffect("saturation", 40, { showParticles: false }));
}
const compte = (c, id) => { let n = 0; for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it?.typeId === id) n += it.amount; } return n; };
function arme(p, met, id) { const g = GUNS[id]; met(id); if (!g) return; if (g.clip) met(g.clip, 2); void p; }
/** Dans sa forteresse, équipé et protégé trois secondes */
function entrer(p, e, premier) {
  const T = jeu.t; if (!T) return; if (e.out) return regarder(p, e);
  if (premier) { quiet(() => { if (!p.getDynamicProperty(RETOUR)) p.setDynamicProperty(RETOUR, JSON.stringify({ d: p.dimension.id, x: p.location.x, y: p.location.y, z: p.location.z })); if (p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); if (p.getDynamicProperty("arsenal:reveil") === undefined) { const s = p.getSpawnPoint(); p.setDynamicProperty("arsenal:reveil", s ? JSON.stringify({ d: s.dimension.id, x: s.x, y: s.y, z: s.z }) : "non"); } }); if (!ranger(p, e)) { hud(p, (EN ? "§6Your inventory could not be set aside: it stays with you" : "§6Ton inventaire n'a pas pu être mis de côté : il reste avec toi"), 100); } }
  quiet(() => { if (p.getGameMode() !== GameMode.Survival) p.setGameMode(GameMode.Survival); }); const dim = dimT(), w = pt(e, ...REVEIL); for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) quiet(() => { const l = at(e, REVEIL[0] + x, REVEIL[1] - 1, REVEIL[2] + z), b = dim.getBlock(l); if (b?.isAir) b.setPermutation(perm("D")); for (const h of [1, 2]) { const q = dim.getBlock({ ...l, y: l.y + h }); if (q && !q.isAir) q.setType("minecraft:air"); } });
  quiet(() => { p.addEffect("resistance", 60, { amplifier: 4, showParticles: false }); p.addEffect("instant_health", 1, { amplifier: 4, showParticles: false }); p.addEffect("slow_falling", 30, { showParticles: false }); p.teleport({ ...w, y: w.y + 0.1 }, { dimension: dim, facingLocation: pt(e, 0, 7, 20) }); p.setSpawnPoint({ dimension: dim, x: Math.floor(w.x), y: Math.floor(w.y), z: Math.floor(w.z) }); }); equiper(p, e);
}
/** Éliminé : il vole librement au-dessus de l'arène */
function regarder(p, e) { const T = jeu.t; quiet(() => p.setGameMode(GameMode.Spectator)); quiet(() => p.teleport({ x: T.c.x + 0.5, y: T.Y + 24, z: T.c.z + 0.5 }, { dimension: dimT() })); titre(p, (EN ? "§l§4YOU ARE ELIMINATED" : "§l§4TU ES ÉLIMINÉ"), (EN ? "§7you fly freely until the end" : "§7tu voles librement jusqu'à la fin"), 80); void e; }
const vivants = (e) => e.gen.filter(Boolean).length;
const stat = (id, n) => (jeu.t.st[id] ??= { n, k: 0, d: 0, g: 0, t: 0, m: 0 });

// ===================== LES CANONS =====================
/** Bouche du canon et direction du tube */
const bouche = (e, i, u) => add(add(pt(e, ...CANONS[i]), { x: 0, y: 1.06, z: 0 }), mul(u, 1.95));
const versDir = (cap, site) => { const a = (cap * Math.PI) / 180, b = (site * Math.PI) / 180; return { x: -Math.sin(a) * Math.cos(b), y: Math.sin(b), z: Math.cos(a) * Math.cos(b) }; };
/** Entités des canons : une par canon encore debout */
function tenirCanons(T, dim) {
  for (const e of T.eq) CANONS.forEach((q, i) => {
    const C = e.canons[i], w = pt(e, ...q), now = system.currentTick; if (e.out) { if (C.e) { drop(C.e); C.e = undefined; } return; }
    const sol = quiet(() => dim.getBlock(at(e, q[0], q[1] - 1, q[2]))); if (sol?.isAir && !C.hs) casser(e, C, w, dim); if (C.hs && now > C.hs) { if (sol?.isAir) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) quiet(() => { const b = dim.getBlock(at(e, q[0] + x, q[1] - 1, q[2] + z)); if (b?.isAir) b.setPermutation(perm("P")); }); C.hs = 0; C.pv = 2; sound(dim, "deploiement_radar", w, 2); for (const p of membres(e)) hud(p, (EN ? "§aA cannon is back in service" : "§aUn canon est remis en service"), 50); }
    let E = C.e?.isValid ? C.e : undefined; if (!E) { const l = quiet(() => dim.getEntities({ type: "arsenal:canon_tnt", location: w, maxDistance: 0.8 })) ?? []; for (const o of l.slice(1)) quiet(() => o.remove()); E = l[0] ?? visual(dim, "arsenal:canon_tnt", w); if (!E) return; live.add(E.id); C.p = {}; quiet(() => E.setProperty("arsenal:cap", Math.round(Math.atan2(-DIR4[e.r].x, DIR4[e.r].z) * 57.2958))); }
    C.e = E; quiet(() => { if (len(sub(E.location, w)) > 0.05) { E.clearVelocity(); E.teleport(w); } }); regler(C, "eq", e.c); regler(C, "hs", C.hs ? 1 : 0); regler(C, "pret", now >= C.pret ? 1 : 0);
  });
}
const regler = (C, n, v) => { C.p ??= {}; if (C.p[n] === v) return; C.p[n] = v; quiet(() => C.e?.setProperty("arsenal:" + n, v)); };
function casser(e, C, w, dim) { C.hs = system.currentTick + 700; fx(dim, "exp_flash", w, { taille: 1.6 }); fx(dim, "exp_boule", w, { taille: 1 }); sound(dim, "crash", w, 3, 0.8); for (const p of membres(e)) { hud(p, (EN ? "§cOne of your cannons is destroyed §8- back in 35 s" : "§cUn de tes canons est détruit §8- de retour dans 35 s"), 70); own(p, "alerte_critique", 0.6); } }
/** Canon à portée de main de ce joueur, dans sa forteresse */
function monCanon(p, e) { let r = -1, d = 3.7; CANONS.forEach((q, i) => { const w = pt(e, ...q), k = Math.hypot(p.location.x - w.x, p.location.z - w.z); if (Math.abs(p.location.y - w.y) < 2.4 && k < d) { d = k; r = i; } }); return r; }
const choixDe = (p) => { let c = choix.get(p.id); if (!c) choix.set(p.id, (c = { s: 0, ch: 2 })); return c; };
/** Courbe d'un obus : [points, impact] */
function courbe(dim, w, u, v, pas = 120) { const l = []; let a = w, b = mul(u, v); for (let k = 0; k < pas; k++) { const n = add(a, b); if (k % 2 === 0) { const h = quiet(() => rayBloc(dim, a, norm(b), { maxDistance: len(b) * 2 + 0.1, includePassableBlocks: false })); if (h) { l.push(add(h.block.location, h.faceLocation)); return [l, l[l.length - 1]]; } } a = n; b = { x: b.x * FREIN, y: b.y * FREIN - GRAV, z: b.z * FREIN }; if (k % 3 === 0) l.push(a); if (a.y < jeu.t.Y - 24) break; } return [l, undefined]; }
function tirer(e, i, u, ch, sorte, qui, dim) {
  const C = e.canons[i], w = bouche(e, i, u), lourd = e.lourd > 0; if (lourd) e.lourd--; C.pret = system.currentTick + RECH; C.n = ((C.n ?? 0) + 1) % 16; regler(C, "tir", C.n); regler(C, "pret", 0);
  envoyer(dim, w, mul(u, VIT[ch]), sorte, e, qui, lourd ? 1.45 : 1); fx(dim, "exp_flash", w, { taille: 1.8 }); fx(dim, "coeur_feu", w, { taille: 0.7 }); for (let k = 0; k < 5; k++) fx(dim, "flamme", w, { direction: add(u, { x: rnd(0.3), y: rnd(0.3), z: rnd(0.3) }) }); report(dim, w, "mortier", "explosion_loin", 1.8, 260, undefined, "basse_enorme"); sound(dim, "tube_verrou", w, 1.6, 0.6);
  for (const p of dedans()) if (len(sub(p.location, w)) < 12) shake(p, 0.55, 0.35, "positional"); const s = stat(qui, e.noms[0]); s.t++;
}
function envoyer(dim, pos, vel, sorte, e, qui, k = 1, eclat = false) { const E = quiet(() => dim.spawnEntity("arsenal:obus_tnt", pos)); if (E) { live.add(E.id); quiet(() => E.setProperty("arsenal:sorte", sorte)); } obus.push({ dim, pos, vel, s: sorte, e, qui, k, eclat, age: 0, E, perce: 0 }); }
const auteur = (id) => gens().find((p) => p.id === id);
const fini = (o) => { if (o.E) { live.delete(o.E.id); quiet(() => o.E.remove()); } obus = obus.filter((x) => x !== o); };
/** Explosion d'un obus ou d'un missile : tout passe par ici */
function boum(dim, w, K, qui) { const T = jeu.t; if (!T || T.ph !== "combat") return; T.der = { q: qui, t: T.t, fort: K.p > 6.5 }; explode(dim, w, { power: K.p, radius: K.r, dmg: K.dmg, fire: !!K.feu, size: K.z ?? 1.3, snd: K.z > 2 ? "explosion" : "explosion_grenade" }, auteur(qui)); if (K.z > 1.8) fx(dim, "coeur_feu", w, { taille: K.z }); choquer(T, dim, w, K.p); }
/** Les canons proches encaissent */
function choquer(T, dim, w, p) { for (const e of T.eq) if (!e.out) CANONS.forEach((q, i) => { const C = e.canons[i], a = pt(e, ...q); if (C.hs || len(sub(a, w)) > 1.6 + p * 0.45) return; if (--C.pv <= 0) casser(e, C, a, dim); else fx(dim, "etincelles", add(a, { x: 0, y: 1, z: 0 }), { direction: { x: 0, y: 1, z: 0 } }); }); }
function impact(o, w, dir) {
  const S = OBUS[o.s], k = o.k; if (o.eclat) { boum(o.dim, w, { ...S, p: 2.7 * k, r: 4, dmg: 14, z: 0.9 }, o.qui); return fini(o); }
  if (o.s === 1 && o.perce < 3) { o.perce++; boum(o.dim, w, { p: 2.1, r: 2.5, dmg: 10, z: 0.7 }, o.qui); o.pos = add(w, mul(dir, 1.5)); o.vel = mul(dir, Math.max(0.9, len(o.vel) * 0.75)); return; }
  if (o.s === 4) { o.colle = 60; o.pos = sub(w, mul(dir, 0.35)); o.vel = { x: 0, y: 0, z: 0 }; quiet(() => o.E?.teleport(o.pos)); return; }
  boum(o.dim, w, { ...S, p: S.p * k, dmg: S.dmg * k, z: 1.35 * k }, o.qui); if (o.s === 2) for (let i = 0; i < 7; i++) fx(o.dim, "brasier", add(w, { x: rnd(5), y: 0.4, z: rnd(5) }), { taille: 1.2 }); fini(o);
}
function volerObus() {
  const T = jeu.t; for (const o of [...obus]) {
    if (!T) { fini(o); continue; } o.age++; if (o.colle !== undefined) { if (o.colle % Math.max(4, Math.floor(o.colle / 6)) === 0) { sound(o.dim, "bip", o.pos, 2, 1 + (60 - o.colle) / 60); fx(o.dim, "voyant", add(o.pos, { x: 0, y: 0.6, z: 0 })); } if (--o.colle <= 0) { const S = OBUS[4]; boum(o.dim, o.pos, { ...S, p: S.p * o.k, z: 2 }, o.qui); fini(o); } continue; }
    const v = len(o.vel), d = norm(o.vel), h = quiet(() => rayBloc(o.dim, o.pos, d, { maxDistance: v + 0.2, includePassableBlocks: false })); if (h) { impact(o, add(h.block.location, h.faceLocation), d); continue; }
    o.pos = add(o.pos, o.vel); o.vel = { x: o.vel.x * FREIN + T.vent.x, y: o.vel.y * FREIN - GRAV, z: o.vel.z * FREIN + T.vent.z }; quiet(() => o.E?.teleport(o.pos)); if (o.age % 2 === 0) fx(o.dim, "sillage_feu", o.pos, { direction: mul(d, -1) });
    if (o.s === 3 && !o.eclat && o.vel.y < 0 && o.age > 14 && o.pos.y < T.Y + 26) { fx(o.dim, "exp_flash", o.pos, { taille: 1.2 }); sound(o.dim, "explosion_grenade", o.pos, 3, 1.4); for (let i = 0; i < 6; i++) envoyer(o.dim, o.pos, add(o.vel, { x: rnd(0.34), y: rnd(0.16), z: rnd(0.34) }), 3, o.e, o.qui, o.k, true); fini(o); continue; }
    if (o.pos.y < T.Y - 30 || o.age > 260 || Math.max(Math.abs(o.pos.x - T.c.x), Math.abs(o.pos.z - T.c.z)) > T.R + 2) fini(o);
  }
}

// ===================== LES MISSILES =====================
function lancer(e, but, qui, dim) {
  const w = pt(e, RAMPE[0], RAMPE[1] + 1, RAMPE[2]), u = { x: 0, y: 1, z: 0 }, E = visual(dim, "arsenal:missile_tw", w, undefined, u); e.mis = system.currentTick + MISSILE; engins.push({ dim, e, qui, pos: w, vel: mul(u, 0.4), but, age: 0, pv: 34, E });
  fx(dim, "exp_flash", w, { taille: 2.4 }); fx(dim, "coeur_feu", w, { taille: 1.1 }); report(dim, w, "roquette", "explosion_loin", 2, 260, undefined, "basse_lourd"); const s = stat(qui, e.noms[0]); s.m++;
  for (const p of dedans()) { const m = equipeT(p.id); if (!m || m === e) continue; own(p, "alarme_combat", 0.8); hud(p, (EN ? `§4§l${COUL[e.c].c}§l${COUL[e.c].n.toUpperCase()} §4§lMISSILE §r§cshoot it down before impact` : `§4§lMISSILE ${COUL[e.c].c}§l${COUL[e.c].n.toUpperCase()} §r§cabats-le avant l'impact`), 70); }
}
function volerMissiles() {
  const T = jeu.t; for (const m of [...engins]) {
    const fin = () => { drop(m.E); engins = engins.filter((x) => x !== m); }; if (!T || T.ph === "fin" || m.age++ > 500) { fin(); continue; }
    const but = m.age < 16 ? add(m.pos, { x: 0, y: 10, z: 0 }) : m.but, veut = norm(sub(but, m.pos)), v = Math.min(1.5, len(m.vel) + 0.06), d = norm(add(mul(norm(m.vel), 1), mul(veut, m.age < 16 ? 0.3 : 0.16 + m.age * 0.002))), h = quiet(() => rayBloc(m.dim, m.pos, d, { maxDistance: v + 0.3, includePassableBlocks: false }));
    if (h && m.age > 6) { const w = add(h.block.location, h.faceLocation); fin(); boum(m.dim, w, { p: 8.4, r: 10, dmg: 62, z: 2.4 }, m.qui); fx(m.dim, "coeur_onde", w, { taille: 5 }); continue; }
    m.vel = mul(d, v); m.pos = add(m.pos, m.vel); quiet(() => m.E?.teleport(m.pos)); orienter(m.E, d, sub(m.but, m.pos)); const q = sub(m.pos, mul(d, 1.8)); fx(m.dim, "flamme_missile", q, { direction: mul(d, -1) }); if (m.age % 2) fx(m.dim, "sillage_feu", q, { direction: mul(d, -1) }); if (m.age % 9 === 0) sound(m.dim, "rotation", m.pos, 1.6, 1.4);
  }
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId !== "arsenal:missile_tw") return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const m = engins.find((o) => o.E?.id === e.id), p = /** @type {any} */ (damageSource?.damagingEntity); if (!m || (p && equipeT(p.id) === m.e)) return; m.pv -= Math.min(20, damage); fx(m.dim, "etincelles", m.pos, { direction: { x: rnd(1), y: 0.5, z: rnd(1) } }); if (m.pv <= 0) abattre(m, p?.typeId === "minecraft:player" ? p : undefined);
});
function abattre(m, p) { drop(m.E); engins = engins.filter((x) => x !== m); fx(m.dim, "exp_flash", m.pos, { taille: 3 }); fx(m.dim, "coeur_feu", m.pos, { taille: 1.6 }); fx(m.dim, "exp_debris", m.pos, { taille: 1.2 }); report(m.dim, m.pos, "interception", "explosion_loin", 1.6, 240); for (const q of dedans()) if (equipeT(q.id)) hud(q, q === p ? (EN ? "§a§lMISSILE SHOT DOWN" : "§a§lMISSILE ABATTU") : (EN ? `§7${COUL[m.e.c].n.toLowerCase()} missile shot down${p ? ` by ${p.name}` : ""}` : `§7Missile ${COUL[m.e.c].n.toLowerCase()} abattu${p ? ` par ${p.name}` : ""}`), 50); if (p) own(p, "elimine", 0.8); }

// ===================== LA COMMANDE DE TIR =====================
/** Dix fois par seconde : le canon suit le regard, la courbe s'affiche */
function commander(T, dim) {
  const now = system.currentTick; for (const p of dedans()) {
    const e = equipeT(p.id); if (!e || e.out || held(p)?.typeId !== TIR || now < state(p).menu) continue; const i = monCanon(p, e), K = choixDe(p); if (i < 0) { if (now % 10 < 2) hud(p, !T.o.missiles ? (EN ? "§7Get close to a cannon" : "§7Approche-toi d'un canon") : T.ph !== "combat" ? (EN ? "§7Get close to a cannon §8- missile when combat starts" : "§7Approche-toi d'un canon §8- missile au début du combat") : now >= e.mis ? (EN ? "§a§lMISSILE READY §r§7look at your target, then use" : "§a§lMISSILE PRÊT §r§7regarde ta cible, puis utiliser") : (EN ? `§6Missile in ${Math.ceil((e.mis - now) / 20)} s §8- get close to a cannon` : `§6Missile dans ${Math.ceil((e.mis - now) / 20)} s §8- approche-toi d'un canon`), 14); continue; }
    const C = e.canons[i]; if (C.hs) { hud(p, (EN ? `§cCannon destroyed §8- back in ${Math.ceil((C.hs - now) / 20)} s` : `§cCanon détruit §8- de retour dans ${Math.ceil((C.hs - now) / 20)} s`), 14); continue; } const r = p.getRotation(), site = Math.max(-15, Math.min(76, -r.x)), u = versDir(r.y, site); C.u = u; regler(C, "cap", Math.round(((r.y + 540) % 360) - 180)); regler(C, "site", Math.round(site)); regler(C, "charge", K.ch); K.i = i;
    if (now % 4 < 2) { const [l, w] = /** @type {any} */ (courbe(dim, bouche(e, i, u), u, VIT[K.ch])); for (const q of l) quiet(() => p.spawnParticle("arsenal:voyant", q)); if (w) quiet(() => p.spawnParticle("arsenal:cible", w)); }
    const S = OBUS[K.s], pret = now >= C.pret, V = T.o.vent ? vent(T, r.y) : ""; hud(p, (EN ? `${pret ? "§a§lREADY" : `§6${((C.pret - now) / 20).toFixed(1)} s`} §r§8| ${S.c}${S.n}${e.lourd > 0 ? ` §6heavy x${e.lourd}` : ""} §8| §fcharge ${"●".repeat(K.ch)}§8${"○".repeat(3 - K.ch)}${V}` : `${pret ? "§a§lPRÊT" : `§6${((C.pret - now) / 20).toFixed(1)} s`} §r§8| ${S.c}${S.n}${e.lourd > 0 ? ` §6lourd x${e.lourd}` : ""} §8| §fcharge ${"●".repeat(K.ch)}§8${"○".repeat(3 - K.ch)}${V}`), 12);
  }
}
function vent(T, y) { const f = Math.hypot(T.vent.x, T.vent.z); if (f < 0.002) return (EN ? " §8| §7no wind" : " §8| §7sans vent"); const a = (((Math.atan2(-T.vent.x, T.vent.z) * 57.2958 - y) % 360) + 540) % 360 - 180; return (EN ? ` §8| §7${f > 0.0075 ? "strong" : "light"} wind, ${Math.abs(a) < 45 ? "tailwind" : Math.abs(a) > 135 ? "headwind" : a > 0 ? "to the right" : "to the left"}` : ` §8| §7vent ${f > 0.0075 ? "fort" : "léger"} ${Math.abs(a) < 45 ? "dans le dos" : Math.abs(a) > 135 ? "de face" : a > 0 ? "vers la droite" : "vers la gauche"}`); }
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== TIR) return; const T = jeu.t, e = T && equipeT(p.id), s = /** @type {any} */ (state(p)), now = system.currentTick; if (now < s.menu || now < (s.tirT ?? 0)) return; if (!e || e.out) { hud(p, (EN ? "§7The firing control is used in TNT Wars §8- operator console" : "§7La commande de tir sert dans TNT Wars §8- console d'opérateur"), 60); return; }
  s.tirT = now + 5; const i = monCanon(p, e), K = choixDe(p); if (p.isSneaking) { K.s = (K.s + 1) % OBUS.length; own(p, "clic"); hud(p, `${OBUS[K.s].c}§l${OBUS[K.s].n} §r§7${OBUS[K.s].d}`, 50); s.menu = now + 6; return; }
  if (T.ph !== "combat") { own(p, "clic", 0.5); hud(p, (EN ? "§6Firing starts when combat starts" : "§6Les tirs commencent au début du combat"), 40); return; } const dim = dimT(); if (i >= 0) { const C = e.canons[i]; if (C.hs || now < C.pret || !C.u) { own(p, "clic", 0.5); return; } tirer(e, i, C.u, K.ch, K.s, p.id, dim); return; }
  if (!T.o.missiles) return; if (now < e.mis) { own(p, "etabli_erreur", 0.5); return; } const D = p.getViewDirection(), voit = (/** @type {any} */ o) => quiet(() => rayBloc(p.dimension, o, D, { maxDistance: 220, includePassableBlocks: false })); let h = voit(p.getHeadLocation()); if (h && Math.hypot(h.block.location.x - e.x, h.block.location.z - e.z) < 19) h = voit(add(p.getHeadLocation(), mul(D, 24))) /* ses propres créneaux ne gênent pas la visée */; const w = h && add(h.block.location, h.faceLocation); if (!w || T.eq.every((/** @type {any} */ o) => o === e || Math.hypot(o.x - w.x, o.z - w.z) > 24) || w.y < T.Y - 20) { own(p, "etabli_erreur"); hud(p, (EN ? "§cLook at an enemy fortress" : "§cRegarde une forteresse ennemie"), 40); return; } lancer(e, w, p.id, dim); own(p, "menu_ok"); hud(p, (EN ? "§aMissile away" : "§aMissile parti"), 40);
});
world.afterEvents.playerButtonInput.subscribe(({ player: p, button, newButtonState }) => { if (!jeu.t || button !== InputButton.Jump || newButtonState !== ButtonState.Pressed || held(p)?.typeId !== TIR) return; const e = equipeT(p.id); if (!e || monCanon(p, e) < 0) return; const K = choixDe(p); K.ch = (K.ch % 3) + 1; own(p, "servo", 0.6, 0.8 + K.ch * 0.2); });

// ===================== GÉNÉRATEURS =====================
function surveiller(T, dim) {
  for (const e of T.eq) { if (e.out) continue; GENES.forEach((g, i) => {
    if (!e.gen[i]) return; const l = at(e, ...g), b = quiet(() => dim.getBlock(l)); if (!b || b.typeId === "arsenal:generateur") return; if (T.t < e.abri || T.ph !== "combat") { quiet(() => b.setPermutation(perm("G", e))); return; }
    const w = pt(e, ...g), pris = T.der && T.t - T.der.t < 6 ? T.der : undefined; if (!pris?.main && e.gen[i] > (pris?.fort ? 2 : 1)) { e.gen[i] -= pris?.fort ? 2 : 1; quiet(() => { const s = dim.getBlock({ ...l, y: l.y - 1 }); if (s?.isAir) s.setPermutation(perm("P")); b.setPermutation(perm("G", e)); }); fx(dim, "exp_flash", w, { taille: 2.4 }); for (let k = 0; k < 4; k++) fx(dim, "arc_em", add(w, { x: rnd(2), y: rnd(2), z: rnd(2) })); sound(dim, "impact_metal", w, 4, 0.6); for (const p of membres(e)) { hud(p, (EN ? `§cGenerator hit §f${"■".repeat(e.gen[i])}§8${"□".repeat(3 - e.gen[i])}` : `§cGénérateur touché §f${"■".repeat(e.gen[i])}§8${"□".repeat(3 - e.gen[i])}`), 60); own(p, "alerte_critique", 0.7); } if (pris) { const a = auteur(pris.q); if (a && equipeT(a.id) !== e) hud(a, (EN ? `§a${COUL[e.c].n.toLowerCase()} generator hit §f${"■".repeat(e.gen[i])}§8${"□".repeat(3 - e.gen[i])}` : `§aGénérateur ${COUL[e.c].n.toLowerCase()} touché §f${"■".repeat(e.gen[i])}§8${"□".repeat(3 - e.gen[i])}`), 50); } return; }
    e.gen[i] = 0; const n = vivants(e), q = T.der && T.t - T.der.t < 6 ? T.der.q : undefined, a = q && T.eq.find((/** @type {any} */ o) => o.ids.includes(q)); if (a && a !== e) stat(q, a.noms[0]).g++; fx(dim, "exp_flash", w, { taille: 5 }); fx(dim, "coeur_feu", w, { taille: 2.6 }); fx(dim, "coeur_onde", w, { taille: 4 }); for (let k = 0; k < 6; k++) fx(dim, "arc_em", add(w, { x: rnd(4), y: rnd(3), z: rnd(4) })); report(dim, w, "iem", "explosion_loin", 2, 300, undefined, "basse_enorme");
    dit((EN ? `§6[TNT WARS] §f${nom(e)} §fgenerator destroyed${a && a !== e ? ` by ${nom(a)}` : ""}§7, ${n} left` : `§6[TNT WARS] §fGénérateur ${nom(e)} §fdétruit${a && a !== e ? ` par ${nom(a)}` : ""}§7, il en reste ${n}`)); for (const p of dedans()) { const m = equipeT(p.id); if (!m) continue; if (m === e) { titre(p, n ? (EN ? "§l§4GENERATOR LOST" : "§l§4GÉNÉRATEUR PERDU") : (EN ? "§l§4LAST LIFE" : "§l§4DERNIÈRE VIE"), n ? (EN ? `§cyou have ${n} left` : `§cil t'en reste ${n}`) : (EN ? "§cno more respawns: hold on" : "§cplus de retour en jeu : tiens bon"), 70); own(p, "alarme_combat", 0.9); } else { hud(p, (EN ? `§a§l${COUL[e.c].n.toUpperCase()} GENERATOR DESTROYED` : `§a§lGÉNÉRATEUR ${COUL[e.c].n.toUpperCase()} DÉTRUIT`), 70); own(p, "elimine", 0.8); } } sauver(); scores(T); if (!n && e.ia) system.runTimeout(() => { if (jeu.t === T) eliminer(T, e); }, 60);
  }); }
}
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (!jeu.t || ev.block.typeId !== "arsenal:generateur") return; const T = jeu.t, p = ev.player, l = { ...ev.block.location }, e = equipeT(p.id), G = T.eq.find((/** @type {any} */ o) => GENES.some((g) => { const w = at(o, ...g); return w.x === l.x && w.y === l.y && w.z === l.z; })); if (!e || G === e || T.ph !== "combat") { ev.cancel = true; system.run(() => hud(p, (EN ? "§6This is your generator" : "§6C'est ton générateur"), 30)); return; } system.run(() => { T.der = { q: p.id, t: T.t, main: true }; }); });
world.beforeEvents.explosion.subscribe((ev) => { const T = jeu.t; if (T && T.ph !== "combat" && ev.dimension.id === T.d) { const l = quiet(() => ev.getImpactedBlocks()[0]?.location); if (!l || l.y > T.Y - 22) ev.cancel = true; } });
/** La forteresse part en morceaux, du bas vers le haut */
function eliminer(T, e) {
  if (e.out) return; e.out = true; const dim = dimT(); dit((EN ? `§6[TNT WARS] §fThe ${nom(e)} §ffortress is eliminated` : `§6[TNT WARS] §fLa forteresse ${nom(e)} §fest éliminée`)); sauver(); for (let k = 0; k < 26; k++) system.runTimeout(() => { if (jeu.t !== T) return; const w = pt(e, Math.round(rnd(24)), Math.min(11, Math.floor(k / 2.4)), Math.round(rnd(14))); fx(dim, "coeur_feu", w, { taille: 2 + Math.random() }); fx(dim, "exp_flash", w, { taille: 4 }); if (T.ph === "combat" || T.ph === "fin") quiet(() => dim.createExplosion(w, 5.5, { breaksBlocks: true, causesFire: k % 5 === 0 })); report(dim, w, k % 3 ? "explosion_grenade" : "explosion", "explosion_loin", 1.6, 300, undefined, "basse_enorme"); }, 6 + k * 4);
  system.runTimeout(() => { if (jeu.t !== T) return; const d = quiet(() => dim.spawnEntity("arsenal:deflagration", pt(e, 0, 5, 0))); if (d) { live.add(d.id); quiet(() => d.setProperty("arsenal:grand", 1)); system.runTimeout(() => { live.delete(d.id); quiet(() => d.remove()); }, 58); } }, 60);
  for (const p of membres(e)) system.runTimeout(() => { if (jeu.t === T && p.isValid) regarder(p, e); }, 12); const r = T.eq.filter((/** @type {any} */ o) => !o.out); scores(T); if (r.length <= 1) finir(T, r[0]);
}
function finir(T, e) {
  if (T.ph === "fin") return; T.ph = "fin"; T.fin = T.t; sauver(); const dim = dimT(); system.runTimeout(() => { if (jeu.t !== T) return; for (const p of dedans()) { const m = equipeT(p.id); titre(p, e ? (m === e ? (EN ? "§l§aVICTORY" : "§l§aVICTOIRE") : m ? (EN ? "§l§cDEFEAT" : "§l§cDÉFAITE") : (EN ? `§lVICTORY ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}` : `§lVICTOIRE ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}`)) : (EN ? "§l§6DRAW" : "§l§6ÉGALITÉ"), "§7TNT Wars", 120); own(p, m === e ? "elimine" : "fin_alerte"); } if (e) for (let k = 0; k < 24; k++) system.runTimeout(() => { const w = pt(e, rnd(26), 18 + rnd(10), rnd(18)); fx(dim, "exp_flash", w, { taille: 1.4 }); for (let i = 0; i < 9; i++) fx(dim, "etincelles", w, { direction: { x: rnd(1), y: rnd(1), z: rnd(1) } }); sound(dim, "explosion_grenade", w, 3, 1.3); }, k * 7);
    dit((EN ? `§6§l[TNT WARS] ${e ? `Victory for ${COUL[e.c].c}${COUL[e.c].n}` : "Draw"}§r §7after ${Math.floor(T.t / 60)} min ${T.t % 60} s
${Object.values(T.st).map((/** @type {any} */ s) => `§f${s.n}§7: ${s.g} generator${s.g > 1 ? "s" : ""}, ${s.k} kill${s.k > 1 ? "s" : ""}, ${s.d} death${s.d > 1 ? "s" : ""}, ${s.t} shells, ${s.m} missile${s.m > 1 ? "s" : ""}`).join("\n")}` : `§6§l[TNT WARS] ${e ? `Victoire ${COUL[e.c].c}${COUL[e.c].n}` : "Égalité"}§r §7après ${Math.floor(T.t / 60)} min ${T.t % 60} s\n${Object.values(T.st).map((/** @type {any} */ s) => `§f${s.n}§7 : ${s.g} générateur${s.g > 1 ? "s" : ""}, ${s.k} élimination${s.k > 1 ? "s" : ""}, ${s.d} mort${s.d > 1 ? "s" : ""}, ${s.t} obus, ${s.m} missile${s.m > 1 ? "s" : ""}`).join("\n")}`)); }, 130);
  system.runTimeout(async () => { if (jeu.t !== T) return; const h = gens().find((p) => p.id === T.hote) ?? gens()[0], eq = T.eq.map((/** @type {any} */ o) => [...o.ids]); if (!h) return fermer(); const i = await ask(h, new ActionFormData().title((EN ? "TNT Wars over" : "TNT Wars terminé")).body((EN ? "§7The arena is about to disappear. Everyone gets back their position, game mode and items." : "§7L'arène va disparaître. Chacun retrouve sa place, son mode de jeu et ses affaires.")).button((EN ? "§2Rematch\n§8same players, brand-new fortresses" : "§2Revanche\n§8mêmes joueurs, forteresses neuves"), "textures/items/arsenal/boutefeu").button((EN ? "Finish" : "Terminer"), "textures/ui/cancel")); if (jeu.t !== T) return; fermer(); if (i === 0) { const w = boucle(() => { if (nettoyage) return; system.clearRun(w); if (h.isValid) { const r = lancerTnt(h, T.o, eq.map((/** @type {string[]} */ l) => gens().filter((p) => l.includes(p.id)))); if (r) hud(h, "§c" + r, 80); } }, 10); } }, 400);
}

// ===================== FERMETURE =====================
let nettoyage = false;
/** Rend chacun à sa vie, puis efface l'arène */
export function fermer() {
  const T = jeu.t; if (!T) return; jeu.t = undefined; if (travaux !== undefined) { system.clearRun(travaux); travaux = undefined; } for (const o of [...obus]) fini(o); for (const m of engins) drop(m.E); engins = []; if (caisse) { drop(caisse.e); caisse = undefined; } for (const e of T.eq) for (const C of e.canons) if (C.e) drop(C.e); choix.clear();
  quiet(() => { const G = world.gameRules, a = T.avant ?? {}; if (a.inv !== undefined) G.keepInventory = a.inv; if (a.pvp !== undefined) G.pvp = a.pvp; if (a.imm !== undefined) G.doImmediateRespawn = a.imm; if (a.mob !== undefined) G.doMobSpawning = a.mob; if (a.tnt !== undefined) G.tntExplodes = a.tnt; if (a.butin !== undefined) G.doTileDrops = a.butin; }); if (T.avant?.h !== undefined) quiet(() => world.setTimeOfDay(T.avant.h)); quiet(() => { const o = world.scoreboard.getObjective("arsenal_tnt"); if (o) world.scoreboard.removeObjective(o); }); lignes = new Map(); sauver();
  for (const p of gens()) rentrer(p); effacer(T);
}
/** Le joueur retrouve son inventaire, sa place et son mode de jeu */
function rentrer(p) {
  const R = quiet(() => JSON.parse(String(p.getDynamicProperty(RETOUR) ?? "null"))); if (!R && !p.getDynamicProperty(SAC)) return; if (R) quiet(() => { p.addEffect("resistance", 100, { amplifier: 4, showParticles: false }); p.addEffect("slow_falling", 60, { showParticles: false }); p.teleport({ x: R.x, y: R.y + 0.1, z: R.z }, { dimension: monde(R.d) }); }); quiet(() => p.setDynamicProperty(RETOUR, undefined)); let n = 0; const h = boucle(() => { if (!p.isValid || ++n > 200) { system.clearRun(h); return; } if (n < 6 || !rendreSac(p)) return; system.clearRun(h); rendre(p); hud(p, (EN ? "§aYour inventory is back" : "§aTon inventaire est revenu"), 50); }, 2);
}
function effacer(T) {
  if (!T.Y) { quiet(() => world.tickingAreaManager.removeTickingArea("tnt_arene")); return; } nettoyage = true; const dim = monde(T.d), g = (function* () { for (let k = 0; k < 20; k++) yield; const S = 31; for (const e of quiet(() => dim.getEntities({ location: { x: T.c.x, y: T.Y, z: T.c.z }, maxDistance: T.R * 1.7 })) ?? []) if (/^(minecraft:(item|tnt|falling_block|xp_orb)|arsenal:(canon_tnt|obus_tnt|missile_tw|largage|debris|deflagration))$/.test(e.typeId) && e.location.y > T.Y - 30) quiet(() => e.remove()); for (let y = T.Y - 28; y <= T.Y + 48; y += S + 1) for (let x = T.c.x - T.R; x <= T.c.x + T.R; x += S + 1) for (let z = T.c.z - T.R; z <= T.c.z + T.R; z += S + 1) { quiet(() => dim.fillBlocks(new BlockVolume({ x, y, z }, { x: Math.min(T.c.x + T.R, x + S), y: Math.min(T.Y + 48, y + S), z: Math.min(T.c.z + T.R, z + S) }), "minecraft:air", { ignoreChunkBoundErrors: true })); yield; } })();
  const h = boucle(() => { let r; try { r = g.next(); } catch (e) { noter(e); r = { done: true }; } if (r.done) { system.clearRun(h); nettoyage = false; quiet(() => world.tickingAreaManager.removeTickingArea("tnt_arene")); for (const e of quiet(() => dim.getEntities({ type: "minecraft:item", location: { x: T.c.x, y: T.Y, z: T.c.z }, maxDistance: T.R * 1.7 })) ?? []) if (e.location.y > T.Y - 30) quiet(() => e.remove()); } }, 1);
}

// ===================== LA CAISSE DU MILIEU =====================
const LOTS$ = () => ([[(EN ? "§6Heavy shells" : "§6Obus lourds"), (EN ? "your next four shells hit half as hard again" : "tes quatre prochains obus frappent moitié plus fort"), (e) => { e.lourd += 4; }], [(EN ? "§cMissile ready" : "§cMissile prêt"), (EN ? "it launches whenever you like" : "il part quand tu veux"), (e) => { e.mis = 0; }], [(EN ? "§bArmor" : "§bBlindage"), (EN ? "your generators are untouchable for forty seconds" : "tes générateurs sont intouchables quarante secondes"), (e, T) => { e.abri = T.t + 40; }], [(EN ? "§aRepair" : "§aRéparation"), (EN ? "your walls rebuild themselves" : "tes murs se reconstruisent"), (e) => { e.vite = 260; }]]);
let LOTS = LOTS$(); bilingue(LOTS$, () => LOTS, (v) => { LOTS = v; });
function larguer(T) { if (caisse) return; const dim = dimT(), w = { x: T.c.x + 0.5, y: T.Y + 44, z: T.c.z + 0.5 }; caisse = { y: w.y, e: visual(dim, "arsenal:largage", w), h: 0, t: 0 }; for (const p of dedans()) if (equipeT(p.id)) { own(p, "jet_loin", 0.6); hud(p, (EN ? "§6§lCRATE IN THE MIDDLE §r§7stay next to it for two seconds" : "§6§lCAISSE AU MILIEU §r§7reste deux secondes à côté"), 80); } }
function vieCaisse(T, dim) {
  const C = caisse; if (!C) return; const sol = T.Y + 1; C.t++; if (C.y > sol) { C.y = Math.max(sol, C.y - 0.4); quiet(() => { C.e?.clearVelocity(); C.e?.teleport({ x: T.c.x + 0.5, y: C.y, z: T.c.z + 0.5 }); }); if (C.y <= sol) { quiet(() => C.e?.setProperty("arsenal:chute", 0)); sound(dim, "crash", { x: T.c.x, y: sol, z: T.c.z }, 3); } return; } if (C.t % 5) return; if (C.t % 20 === 0) for (let i = 0; i < 7; i++) fx(dim, "voyant", { x: T.c.x + 0.5, y: sol + 2 + i * 1.6, z: T.c.z + 0.5 });
  const on = dedans().filter((p) => equipeT(p.id) && !equipeT(p.id).out && Math.hypot(p.location.x - T.c.x - 0.5, p.location.z - T.c.z - 0.5) < 2.8 && Math.abs(p.location.y - sol) < 3); let e = on.length ? equipeT(on[0].id) : undefined; if (!e && C.t > 700) { const l = T.eq.filter((/** @type {any} */ o) => o.ia && !o.out); if (l.length) { e = l[Math.floor(Math.random() * l.length)]; C.h = 99; } } if (!e) { C.h = Math.max(0, C.h - 1); return; } if (++C.h < 8) { for (const p of on) { hud(p, (EN ? `§6Opening ${"|".repeat(C.h)}§8${"|".repeat(8 - C.h)}` : `§6Ouverture ${"|".repeat(C.h)}§8${"|".repeat(8 - C.h)}`), 12); own(p, "clic", 0.4); } return; }
  drop(C.e); caisse = undefined; const L = /** @type {any[]} */ (LOTS[Math.floor(Math.random() * LOTS.length)]); L[2](e, T); dit((EN ? `§6[CRATE] §7Taken by ${nom(e)}§7: ${L[0]}` : `§6[CAISSE] §7Prise par ${nom(e)}§7 : ${L[0]}`)); for (const p of membres(e)) { own(p, "equiper"); titre(p, `§l${L[0]}`, `§7${L[1]}`, 60); }
}

// ===================== L'ORDINATEUR =====================
/** Direction qui touche un point avec cette vitesse, ou la moins mauvaise */
function viser(w, but, v) { const d = sub(but, w), D = Math.hypot(d.x, d.z), cap = Math.atan2(-d.x, d.z) * 57.2958; let best = [1e9, 30]; for (let s = -8; s <= 72; s += 2) { let x = 0, y = 0, a = v * Math.cos(s / 57.2958), b = v * Math.sin(s / 57.2958); for (let k = 0; k < 160 && x < D; k++) { x += a; y += b; a *= FREIN; b = b * FREIN - GRAV; } const r = x < D ? 1e6 + D - x : Math.abs(y - d.y); if (r < best[0]) best = [r, s]; } return [cap, best[1], best[0]]; }
function penser(T, e, dim) {
  const n = T.o.ia, l = T.eq.filter((/** @type {any} */ o) => o !== e && !o.out); if (!l.length) return; for (const m of engins) if (m.e !== e && !m.juge && Math.hypot(m.pos.x - e.x, m.pos.z - e.z) < 34) { m.juge = true; if (Math.random() < [0.15, 0.32, 0.52][n]) { const w = pt(e, 0, 12, 0); for (let k = 0; k < 8; k++) system.runTimeout(() => { const d = sub(m.pos, w); fx(dim, "tracante", w, { direction: norm(d), vitesse: 160, duree: len(d) / 160 }); sound(dim, "minigun", w, 2); }, k * 2); system.runTimeout(() => { if (engins.includes(m)) abattre(m, undefined); }, 14); } }
  if (e.but === undefined || T.eq[e.but.c - 1].out || Math.random() < 0.05) { const G = l[Math.floor(Math.random() * l.length)], g = [0, 1, 2].filter((i) => G.gen[i]); e.but = { c: G.c, g: g[Math.floor(Math.random() * g.length)] ?? 0, n: 0 }; } const G = T.eq[e.but.c - 1]; if (!G.gen[e.but.g] && vivants(G)) { e.but = undefined; return; }
  const flou = [9, 6, 3.2][n] * Math.max(0.45, Math.pow(0.9, e.but.n)), r = Math.random(), ps = membres(G).filter((p) => !G.out && p.location.y > T.Y - 5), base = (r < 0.16 || (!vivants(G) && r < 0.7)) && ps.length ? ps[0].location : r < 0.28 ? pt(G, ...CANONS[Math.floor(Math.random() * 3)]) : pt(G, ...GENES[e.but.g]), but = add(base, { x: rnd(flou * 2), y: rnd(flou * 0.8), z: rnd(flou * 2) });
  e.tir ??= T.t + 4; if (T.t >= e.tir) { const L = [0, 1, 2].filter((i) => !e.canons[i].hs && system.currentTick >= e.canons[i].pret); if (L.length) { const i = L[Math.floor(Math.random() * L.length)], w = add(pt(e, ...CANONS[i]), { x: 0, y: 1.06, z: 0 }); let S = viser(w, but, VIT[2]), ch = 2; if (S[2] > 4) { S = viser(w, but, VIT[3]); ch = 3; } const u = versDir(S[0], S[1]), C = e.canons[i]; regler(C, "cap", Math.round(S[0])); regler(C, "site", Math.round(S[1])); regler(C, "charge", ch); const s = [0, 0, 1, 1, 3, 4, 2][Math.floor(Math.random() * 7)]; system.runTimeout(() => { if (jeu.t === T && !C.hs && !e.out) tirer(e, i, u, ch, s, e.ids[0], dim); }, 12); e.but.n++; e.tir = T.t + [9, 6, 4][n] + Math.floor(Math.random() * 3); } }
  if (T.o.missiles && system.currentTick >= e.mis && T.t > 40 && Math.random() < 0.08 + n * 0.05) lancer(e, but, e.ids[0], dim); if (T.t % [5, 3, 2][n] === 0) reparer(e, dim, 1);
}
/** Remet des blocs manquants de la forteresse */
function reparer(e, dim, n) { const F = forteresse(); for (let k = 0; k < 260 && n > 0; k++) { e.ri = ((e.ri ?? 0) + 1) % F.length; const [x, y, z, c] = F[e.ri]; if (c === "G" || y < 0) continue; const b = quiet(() => dim.getBlock(at(e, x, y, z))); if (!b || !(b.isAir || b.typeId === "minecraft:fire") || gens().some((p) => p.dimension.id === dim.id && Math.abs(p.location.x - b.location.x - 0.5) < 1 && Math.abs(p.location.z - b.location.z - 0.5) < 1 && Math.abs(p.location.y + 0.9 - b.location.y) < 1.9)) continue; quiet(() => b.setPermutation(perm(c, e))); n--; } }

// ===================== BOUCLES =====================
/** @type {Map<string, string>} */
let lignes = new Map();
function scores(T) { quiet(() => { const S = world.scoreboard, o = S.getObjective("arsenal_tnt") ?? S.addObjective("arsenal_tnt", "§l§c TNT WARS "), put = (k, n, v) => { const old = lignes.get(k); if (old && old !== n) quiet(() => o.removeParticipant(old)); lignes.set(k, n); o.setScore(n, v); }; S.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: o, sortOrder: ObjectiveSortOrder.Descending }); for (const e of T.eq) put("e" + e.c, (EN ? `${COUL[e.c].c}${COUL[e.c].n}${e.out ? " §8eliminated" : vivants(e) ? "" : " §4last life"}` : `${COUL[e.c].c}${COUL[e.c].n}${e.out ? " §8éliminée" : vivants(e) ? "" : " §4dernière vie"}`), e.out ? 0 : vivants(e)); }); }
boucle(() => { const T = jeu.t; if (!T || T.ph === "pose") return; const dim = quiet(dimT); if (!dim) return; if (obus.length) quiet(volerObus); if (engins.length) quiet(volerMissiles); if (T.ph === "combat") quiet(() => vieCaisse(T, dim)); if (system.currentTick % 2 === 0 && T.ph !== "fin") quiet(() => commander(T, dim)); }, 1);
boucle(() => {
  const T = jeu.t; if (!T || T.ph === "pose") return; const dim = quiet(dimT); if (!dim) return; quiet(() => tenirCanons(T, dim)); if (T.ph !== "fin") quiet(() => surveiller(T, dim));
  for (const p of dedans()) { const e = equipeT(p.id); if (!e || p.location.y > T.Y - 18) continue; if (e.out || String(quiet(() => p.getGameMode())) === "Spectator") continue; if (T.ph === "combat") quiet(() => { p.applyDamage(1000, { cause: EntityDamageCause.void }); if ((p.getComponent("minecraft:health")?.currentValue ?? 0) > 0) p.kill(); }); else entrer(p, e, false); }
}, 5);
boucle(() => {
  const T = jeu.t; if (!T || T.ph === "pose" || T.ph === "fin") return; const dim = quiet(dimT); if (!dim) return; if (!gens().some((p) => equipeT(p.id))) { T.vide = (T.vide ?? 0) + 1; if (T.vide > 90) fermer(); return; } T.vide = 0;
  if (T.ph === "prep") { T.reste--; if ([60, 30, 10].includes(T.reste)) for (const p of dedans()) hud(p, (EN ? `§bCombat in ${T.reste} s` : `§bCombat dans ${T.reste} s`), 50); if (T.reste <= 5 && T.reste > 0) for (const p of dedans()) if (equipeT(p.id)) { titre(p, `§l§c${T.reste}`, "", 14); own(p, "klaxon", 0.5); } if (T.reste <= 0) { T.ph = "combat"; T.t = 0; quiet(() => { world.gameRules.pvp = true; }); for (const e of T.eq) e.mis = system.currentTick + 500; for (const p of dedans()) if (equipeT(p.id)) { titre(p, (EN ? "§l§cFIRE!" : "§l§cFEU !"), (EN ? "§7blow up their three generators" : "§7fais sauter leurs trois générateurs"), 60); own(p, "alarme_combat", 0.9); } sauver(); } return; }
  T.t++; if (T.t % 10 === 0) sauver(); if (T.t % 60 === 1) quiet(() => world.setTimeOfDay(5500)); if (T.t % 85 === 45) larguer(T); if (T.o.vent && T.t % 40 === 1) { const a = Math.random() * 6.283, f = Math.random() * 0.011; T.vent = { x: Math.cos(a) * f, z: Math.sin(a) * f }; }
  for (const e of T.eq) { if (e.out) continue; if (e.ia) quiet(() => penser(T, e, dim)); if (e.vite > 0) { const n = Math.min(26, e.vite); reparer(e, dim, n); e.vite -= n; } if (T.t % 12 === 0) for (const p of membres(e)) if (!occupe(p) && String(quiet(() => p.getGameMode())) === "Survival") equiper(p, e); }
  if (T.t === SUBIT) for (const p of dedans()) if (equipeT(p.id)) { titre(p, (EN ? "§l§4THE ROCKS ARE CRUMBLING" : "§l§4LES ROCHERS S'EFFRITENT"), (EN ? "§7the edges are falling, finish it" : "§7les bords tombent, finis-en"), 90); own(p, "alarme_combat", 0.9); } if (T.t > SUBIT) for (const e of T.eq) if (!e.out) effriter(T, e, dim);
}, 20);
/** Mort subite : les bords partent les premiers, jusqu'aux générateurs */
function effriter(T, e, dim) { const r = Math.max(3, 17 - (T.t - SUBIT) / 22); for (let k = 0; k < 46; k++) { const q = forteresse()[Math.floor(Math.random() * forteresse().length)], d = Math.max(Math.abs(q[0]), Math.abs(q[2]) * 1.5); if (d < r || (q[3] === "G" && T.t < SUBIT + 200)) continue; const b = quiet(() => dim.getBlock(at(e, q[0], q[1], q[2]))); if (!b || b.isAir) continue; quiet(() => b.setType("minecraft:air")); if (k % 9 === 0) { const w = pt(e, q[0], q[1], q[2]); fx(dim, "gerbe_terre", w); sound(dim, "gravats", w, 2); } } }
world.afterEvents.entityDie.subscribe(({ deadEntity: p, damageSource }) => {
  const T = jeu.t; if (!T || p.typeId !== "minecraft:player") return; const e = equipeT(p.id); if (!e || T.ph !== "combat") return; const k = /** @type {any} */ (damageSource?.damagingEntity); quiet(() => { stat(p.id, /** @type {any} */ (p).name).d++; const a = k?.typeId === "minecraft:player" && equipeT(k.id); if (a && a !== e) { stat(k.id, k.name).k++; own(k, "elimine"); hud(k, (EN ? `§a${(p).name} eliminated` : `§a${/** @type {any} */ (p).name} éliminé`), 40); } }); if (!vivants(e) && !membres(e).some((q) => q.id !== p.id && (quiet(() => q.getComponent("minecraft:health")?.currentValue) ?? 0) > 0)) eliminer(T, e);
});
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  system.runTimeout(() => { if (!p.isValid) return; const T = jeu.t, e = T && equipeT(p.id); if (!e || T.ph === "pose") { if (initialSpawn && !e) rentrer(p); return; } if (T.ph === "fin") return; if (e.out) { regarder(p, e); return; } entrer(p, e, false); if (T.ph === "combat" && !initialSpawn) hud(p, vivants(e) ? (EN ? `§7You are back §8- generators left: ${vivants(e)}` : `§7De retour §8- ${vivants(e)} générateur${vivants(e) > 1 ? "s" : ""}`) : (EN ? "§4Last life" : "§4Dernière vie"), 60); }, initialSpawn ? 50 : 3);
});
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && /^arsenal:(canon_tnt|obus_tnt|missile_tw)$/.test(entity.typeId) && (!jeu.t || (entity.typeId !== "arsenal:canon_tnt" && !live.has(entity.id)))) entity.remove(); }), 6));
system.runTimeout(() => { const T = quiet(() => JSON.parse(lireMonde(CLE) ?? "null")); if (!T || jeu.t) return; Object.assign(T, { ph: "pose", st: {}, o: { ...T_OPTS }, vent: { x: 0, z: 0 } }); for (const e of T.eq) Object.assign(e, { canons: [], gen: [0, 0, 0], out: false }); jeu.t = T; zone(T); system.runTimeout(() => { if (jeu.t === T) { dit((EN ? "§6[TNT WARS] §7The world was closed during the match: it is cancelled, the arena is being cleared" : "§6[TNT WARS] §7Le monde a été fermé pendant la partie : elle est annulée, l'arène s'efface")); fermer(); } }, 160); }, 12);
