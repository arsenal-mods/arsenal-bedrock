import { rayBloc } from "./rayons.js";
import { interdit } from "./pays.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles } from "./erreurs.js";
import { EN, bilingue, renommer } from "./langue.js";
import { FULL } from "./appui.js";
import { congedier, equipageMenu } from "./equipage.js";
import { world, system, BlockTypes, EasingType, ItemStack, BlockPermutation, BlockVolume, StructureSaveMode } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { gens, add, quiet, fx, own, sound, hud, state, creative, takeAmmo, ask, shake, rnd, world_, monde } from "./main.js";
import { bases, flat, flying, icon, install, raze, save as saveBases, top } from "./missiles.js";
import { friend } from "./radar.js";
import { dressUp } from "./reglages.js";
import { hoist, partOf, put as placer, thud } from "./machines.js";
import { bury, unbury } from "./plus.js";
import { plug } from "./reseau.js";
import { PLANS } from "./plans.js";
import { drop as forgetNet, tendBase, wake as wakeBase, retire } from "./bastion.js";
import { chef, enGuerre, jeu } from "./equipes.js";
import { apresDepart } from "./factions.js";
import { lueur } from "./infiltration.js";
import { eteindre } from "./mur.js";
import { absent, descend, rentrer, ecran } from "./corps.js";
import { ampoule, cle as cube, creuse, gardePorte, grille, porteTour, resteEtages, seSoigner, tour } from "./etages.js";
import { eveiller, PV, socle, soigner } from "./reacteur.js";
import { niveau } from "./etat.js";
import { CHAUD, encours, souder } from "./soudure.js";
import { alim, vivreCourant } from "./courant.js";
import { vivreAir } from "./air.js";
import { toutEteindre, vivreFeu } from "./feu.js";
import { relance, vivreFusion } from "./fusion.js";
import { defcon, vivreDefcon } from "./defcon.js";
import { noter, oublier, prevenir, recente, zoneDe, zones, zoneY } from "./zones.js";
import { infecte, passe, vivreCyber } from "./cyber.js";
import { vivreEau } from "./eau.js";
import { etancher, toutSecher } from "./nappes.js";
import { eteinte, reseau, rompre, vivreReseaux } from "./reseaux.js";
const boucle = boucles("forts");

// ===================== BASES QUI SE CONSTRUISENT SEULES =====================
// x : droite, z : devant (l'entrée est en -z, face au joueur), y 0 : niveau du sol
const THEMES$ = () => (["Olive", (EN ? "Desert" : "Désert"), (EN ? "Arctic" : "Arctique"), (EN ? "Night" : "Nuit")]);
export let THEMES = THEMES$(); bilingue(THEMES$, () => THEMES, (v) => { THEMES = v; });
const ALL = { W: "sea_lantern", c: "crafting_table", Y: "yellow_concrete", K: "black_concrete", B: "iron_bars", X: "reinforced_deepslate", b: "barrel", t: "crafting_table", T: "arsenal:etabli", H: "ladder", h: "ladder", I: "ladder", i: "ladder", A: "air" };
const SKIN = [
  { M: "green_terracotta", m: "cyan_terracotta", S: "polished_deepslate", F: "gray_concrete", f: "deepslate_tiles", P: "smooth_stone", _: "smooth_stone_slab", L: "ochre_froglight", D: "polished_blackstone" },
  { M: "smooth_sandstone", m: "packed_mud", S: "mud_bricks", F: "light_gray_terracotta", f: "brown_terracotta", P: "cut_sandstone", _: "smooth_sandstone_slab", L: "ochre_froglight", D: "brown_concrete" },
  { M: "white_concrete", m: "light_gray_concrete", S: "polished_andesite", F: "light_gray_concrete", f: "stone_bricks", P: "smooth_stone", _: "smooth_stone_slab", L: "pearlescent_froglight", D: "gray_concrete" },
  { M: "black_concrete", m: "gray_concrete", S: "polished_blackstone_bricks", F: "deepslate_tiles", f: "polished_deepslate", P: "deepslate_bricks", _: "deepslate_tile_slab", L: "pearlescent_froglight", D: "polished_blackstone" },
];
/** Bases à deux niveaux : habillage du mod, un thème par peinture ; quelques blocs du jeu s'accordent */
const NEUF = [["polished_andesite_stairs", "light_gray"], ["smooth_sandstone_stairs", "brown"], ["polished_andesite_stairs", "light_gray"], ["polished_deepslate_stairs", "gray"]].map(([m, c]) => ({ "^": m, "~": m, b: c + "_shulker_box" })), LEG = /** @type {any} */ (PLANS).LEG;
/** Base posée avec la v20 : ancien plan, sans mécanismes */
export const old = (F) => F.t.startsWith("v20_");
/** Plan à deux niveaux, avec salle de contrôle et réacteur */
export const neuf = (F) => !/^v2\d_/.test(F.t);
export const mod = (t) => t.replace(/^v2\d_/, "");
/** Vers où regarde le joueur : f = devant ; l'entrée et les machines font face au joueur */
export const DIRS = [{ x: 0, z: 1, back: "north" }, { x: -1, z: 0, back: "east" }, { x: 0, z: -1, back: "south" }, { x: 1, z: 0, back: "west" }];
const KIND = { centre: "cc", radar: "radar", dca: "dca", ciws: "ciws", lrm: "lrm", lanceur: "lm" };
const SOFT = /leaves|_log|_wood|grass|fern|snow_layer|vine|flower|bush|mushroom|sapling|bamboo|cactus|sugar_cane/;
const COLORS = ["white", "orange", "magenta", "light_blue", "yellow", "lime", "pink", "gray", "light_gray", "cyan", "purple", "blue", "brown", "green", "red", "black"];
const STORES_ = ["lit_blast_furnace", "lit_smoker", "copper_chest", "exposed_copper_chest", "weathered_copper_chest", "oxidized_copper_chest", ...COLORS.map((c) => c + "_shulker_box"), "chest", "trapped_chest", "barrel", "furnace", "lit_furnace", "blast_furnace", "smoker", "hopper", "dropper", "dispenser", "brewing_stand", "ender_chest", "beacon", "crafter", "undyed_shulker_box", "bed", "mob_spawner", "trial_spawner", "vault", "end_portal_frame", "portal"].map((n) => "minecraft:" + n);
/** @type {string[] | undefined} */
let known;
/** Seulement les blocs que cette version du jeu connaît */
const stores = () => (known ??= STORES_.filter((n) => quiet(() => BlockTypes.get(n))));
const LADDER = "HhIi";
/** @type {any[]} */
let forts = [];
/** @type {Map<string, any>} */
const live = new Map();
const save = () => { garderMonde("arsenal:forts", JSON.stringify(forts)); };
const relire = () => JSON.parse(lireMonde("arsenal:forts") ?? "[]");
export const fortOf = (b) => forts.find((f) => f.id === b.lot);
export const fortsOf = (p) => forts.filter((f) => f.o === p.id);
export const at = (F, x, y, z) => { const f = DIRS[F.r]; return { x: F.x + f.x * z - f.z * x, y: F.y + y, z: F.z + f.z * z + f.x * x }; };
const perms = new Map(), THEMED = /^(panneau|lisere|lisere_a|lisere_r|soubassement|dalle|dalle_lum|plafond|plafond_lum|plafond_rouge|porte)$/;
/** Câble, gaine ou tuyau : quels bras sont montrés, une fois la base tournée. Un bout de ligne traverse tout le bloc ; un bout de tuyau porte un arroseur */
function cable(F, n) {
  const k = `r${F.r}${n}`; let v = perms.get(k); if (v) return v; const q = n >> 4, f = DIRS[F.r]; let m = n & 15; const seul = [1, 2, 4, 8].includes(m), S = /** @type {Record<string, boolean>} */ ({ n: false, e: false, s: false, w: false });
  if (seul && q < 2) m |= m > 2 ? m >> 2 : m << 2; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([x, z], b) => { if (!(m & (1 << b))) return; const X = f.x * z - f.z * x, Z = f.z * z + f.x * x; S[Z < 0 ? "n" : Z > 0 ? "s" : X > 0 ? "e" : "w"] = true; }); if (q === 2) S.t = seul;
  v = quiet(() => BlockPermutation.resolve("arsenal:" + ["cable_courant", "cable_air", "cable_eau"][q], /** @type {any} */ (Object.fromEntries(Object.entries(S).map(([a, b]) => ["arsenal:" + a, b]))))) ?? BlockPermutation.resolve("minecraft:air"); perms.set(k, v); return v;
}
function perm(F, c) {
  if (c === "l") { const a = ampoule(F); if (a) return quiet(() => BlockPermutation.resolve("arsenal:" + a, /** @type {any} */ ({ "arsenal:theme": F.th }))); }
  const code = c.charCodeAt(0);
  if (code >= 0x400 && code < 0x430) return cable(F, code - 0x400);
  if (code >= 0x100 && code < 0x110) return camp(F) && (code - 0x100) & (1 << (camp(F) - 1)) ? perm(F, "E") : perm(F, "n");
  if (c === "E") return BlockPermutation.resolve(`minecraft:${TEAM[camp(F)]}_concrete`);
  const k = `${old(F) ? "v" : neuf(F) ? "n" : ""}${F.th}${F.r}${c === "g" || c === "t" ? c + F.sol : c}`;
  let v = perms.get(k);
  if (v) return v;
  if (neuf(F) && (LEG[c] || NEUF[F.th][c])) {
    const [id_, dir, more] = LEG[c] ?? [], f = DIRS[F.r], w = dir && { x: f.x * dir[1] - f.z * dir[0], z: f.z * dir[1] + f.x * dir[0] }, side = w && (w.z < 0 ? "north" : w.z > 0 ? "south" : w.x < 0 ? "west" : "east"), mc = NEUF[F.th][c];
    if (c === "^" || c === "~") v = quiet(() => BlockPermutation.resolve("minecraft:" + mc, /** @type {any} */ ({ weirdo_direction: { east: 0, west: 1, south: 2, north: 3 }[side], upside_down_bit: false })));
    else if (mc) v = quiet(() => BlockPermutation.resolve("minecraft:" + mc));
    else v = quiet(() => BlockPermutation.resolve("arsenal:" + id_, /** @type {any} */ ({ ...(dir ? { "minecraft:cardinal_direction": side } : {}), ...(more ?? {}), ...(THEMED.test(id_) ? { "arsenal:theme": F.th } : {}) })));
    if (v) { perms.set(k, v); return v; }
  }
  const n = c === "g" ? F.sol ?? "grass_block" : c === "t" && !old(F) ? (/sand/.test(F.sol ?? "") ? "sandstone" : "dirt") : SKIN[F.th][c] ?? ALL[c] ?? "stone", id = n.includes(":") ? n : "minecraft:" + n, f = DIRS[F.r];
  let st;
  if (c === "_") st = { "minecraft:vertical_half": "bottom" };
  if (c === "b") st = { facing_direction: 1 };
  if (LADDER.includes(c)) { const [lx, lz] = { H: [0, -1], h: [0, 1], I: [-1, 0], i: [1, 0] }[c], wx = f.x * lz - f.z * lx, wz = f.z * lz + f.x * lx; st = { facing_direction: wz < 0 ? 2 : wz > 0 ? 3 : wx < 0 ? 4 : 5 }; }
  v = (st && quiet(() => BlockPermutation.resolve(id, /** @type {any} */ (st)))) || quiet(() => BlockPermutation.resolve(id)) || BlockPermutation.resolve("minecraft:stone");
  perms.set(k, v);
  return v;
}
/** Tous les blocs d'un plan, du bas vers le haut */
const lists = new Map();
export function cells(t) { const l = lists.get(t); if (l) return l; for (const _ of deplier(t)) void _; return lists.get(t); }
/** Déplie un plan par tranches de huit couches */
function* deplier(t) {
  if (lists.has(t)) return; const P = PLANS[t], l = /** @type {any[]} */ ([]); let n = 0;
  for (const [y, rows] of Object.entries(P.y).sort((a, b) => Number(a[0]) - Number(b[0]))) { if (++n % 8 === 0) yield; rows.forEach((/** @type {string} */ row, i) => { if (!row) return; const k = row.indexOf("|"), lead = Number(row.slice(0, k)), t = row.slice(k + 1); for (let j = 0; j < t.length; j++) if (t[j] !== ".") l.push([lead + j - P.R, Number(y), i - P.R, t[j]]); }); }
  for (const q of P.sup ?? []) l.push(q); // cases ajoutées depuis : toujours en fin de liste
  lists.set(t, l);
}
const inside = (P, x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) <= P.R + m && Math.abs(x) + Math.abs(z) <= 2 * P.R - P.c + m;
export const box = (F, m = 1) => { const R = PLANS[F.t].R + m; return { from: { x: F.x - R, y: F.y + Math.min(-6, PLANS[F.t].bas) - 1, z: F.z - R }, to: { x: F.x + R, y: F.y + PLANS[F.t].haut, z: F.z + R } }; };
/** Remplit une rangée, sans buter sur les limites de zone */
const row = (F, dim, y, z, r, b) => { const a = at(F, -r, y, z), c = at(F, r, y, z); quiet(() => dim.fillBlocks(new BlockVolume(a, c), b, { ignoreChunkBoundErrors: true })); };
const span = (P, z, m) => { let r = -1; for (let x = 0; x <= P.R + m; x++) if (inside(P, x, z, m)) r = x; return r; };
const clunk = (F, dim, y, v = 1.6) => { const P = PLANS[F.t], a = Math.random() * 6.283; sound(dim, Math.random() < 0.5 ? "tube_verrou" : "etabli_poser", { x: F.x + Math.cos(a) * P.R * 0.7, y: F.y + y, z: F.z + Math.sin(a) * P.R * 0.7 }, v, 0.6 + Math.random() * 0.5); };

// ===================== MENU DU MODULE =====================
const TELL$ = () => ({ tour: (EN ? "twelve floors, 6 silos, 4 air defense, 4 Gatling, 2 rocket artillery, 1 radar, electromagnetic cannon" : "douze étages, 6 silos, 4 DCA, 4 Gatling, 2 lance-roquettes, 1 radar, canon électromagnétique"), defense: (EN ? "4 air defense and 2 Gatling on lifts, 1 radar" : "4 DCA et 2 Gatling sur monte-charge, 1 radar"), attaque: (EN ? "6 silos, 2 rocket artillery, 2 Gatling, 1 radar" : "6 silos, 2 lance-roquettes, 2 Gatling, 1 radar"), mixte: (EN ? "6 silos, 4 air defense, 4 Gatling, 2 rocket artillery, 1 radar" : "6 silos, 4 DCA, 4 Gatling, 2 lance-roquettes, 1 radar"), ultime: (EN ? "6 silos, 8 air defense, 6 Gatling, 2 rocket artillery, 2 radars, mines" : "6 silos, 8 DCA, 6 Gatling, 2 lance-roquettes, 2 radars, mines") });
let TELL = TELL$(); bilingue(TELL$, () => TELL, (v) => { TELL = v; });
export const TYPES = Object.keys(TELL);
const TEAM = ["light_gray", "blue", "red", "lime", "yellow"];
/** Équipe d'une base : 1 à 4 en bataille, 0 sinon */
export const camp = (F) => F.eqc ?? 0;
/** Emplacement devant le joueur */
function site(p, t, th) {
  const v = p.getViewDirection(), r = Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? 3 : 1) : v.z > 0 ? 0 : 2, f = DIRS[r], l = p.location, R = PLANS[t].R + 5;
  return { t, th, r, d: p.dimension.id, x: Math.floor(l.x) + f.x * R, y: Math.floor(l.y - 0.1), z: Math.floor(l.z) + f.z * R };
}
/** Y a-t-il de l'eau, de la glace de mer ou de la lave sur l'emprise, ou juste autour ? */
export function noyee(dim, F) {
  const R = PLANS[F.t].R + 3, pas = 5; let n = 0;
  for (let x = -R; x <= R; x += pas) for (let z = -R; z <= R; z += pas) { // on descend du ciel : getTopmostBlock peut ignorer les liquides
    const X = F.x + x, Z = F.z + z, t = quiet(() => dim.getTopmostBlock({ x: X, z: Z })); if (!t) continue; if (humide(t) || humide(quiet(() => t.above()))) n++; else { const b = quiet(() => dim.getBlock({ x: X, y: F.y, z: Z })), h = quiet(() => dim.getBlock({ x: X, y: F.y + 1, z: Z })); if (humide(b) || humide(h)) n++; }
    if (n > 2) return true;
  }
  return false;
}
export const humide = (b) => !!b && (b.isLiquid || !!quiet(() => b.isWaterlogged) || /water|lava|kelp|seagrass|frosted_ice|blue_ice|packed_ice|bubble/.test(b.typeId));
/** Pourquoi on ne peut pas construire ici ; undefined si tout va bien */
export function refuse(p, F) {
  const dim = p.dimension, { from, to } = box(F), H = quiet(() => dim.heightRange) ?? { min: -64, max: 320 };
  if (from.y <= H.min || to.y >= H.max) return (EN ? "too close to the top or bottom of the world" : "trop près du haut ou du fond du monde");
  const terre = interdit.base(p, F, PLANS[F.t].R); if (terre) return terre;
  if (forts.some((o) => o.d === F.d && Math.max(Math.abs(o.x - F.x), Math.abs(o.z - F.z)) <= PLANS[o.t].R + PLANS[F.t].R + 3)) return (EN ? "another base is too close" : "une autre base est trop proche");
  if (bases.some((b) => b.d === F.d && b.x >= from.x - 2 && b.x <= to.x + 2 && b.z >= from.z - 2 && b.z <= to.z + 2 && b.y > from.y - 4 && b.y < to.y)) return (EN ? "there is already a battery here" : "il y a déjà une batterie à cet endroit");
  for (const x of [from.x, to.x]) for (const z of [from.z, to.z]) if (!quiet(() => dim.getBlock({ x, y: F.y, z }))) return (EN ? "terrain not loaded yet, move forward a little" : "terrain pas encore chargé, avance un peu");
  if (noyee(dim, F)) return (EN ? "there is water: the base would be flooded" : "il y a de l'eau : la base serait inondée");
  for (let y = from.y; y <= to.y; y += 8) { const found = quiet(() => [...dim.getBlocks(new BlockVolume({ ...from, y }, { ...to, y: Math.min(to.y, y + 7) }), { includeTypes: stores() }, true).getBlockLocationIterator()][0]); if (found) return (EN ? `a chest, a bed or a machine is in the way (${found.x} ${found.y} ${found.z})` : `un coffre, un lit ou une machine est sur l'emplacement (${found.x} ${found.y} ${found.z})`); }
  return undefined;
}
/** Sol naturel de l'endroit : il recouvre la base */
const SOILS = /^minecraft:(grass_block|sand|red_sand|snow|podzol|dirt|coarse_dirt|mycelium|stone|moss_block|gravel|netherrack|end_stone|dirt_with_roots)$/;
const soil = (p) => { const l = p.location, id = quiet(() => rayBloc(p.dimension, { x: l.x, y: l.y + 0.5, z: l.z }, { x: 0, y: -1, z: 0 }, { maxDistance: 5, includePassableBlocks: false })?.block.typeId) ?? ""; return SOILS.test(id) ? id.slice(10) : "grass_block"; };
/** Contour lumineux de l'emprise */
function outline(p, F, time = 160) {
  const P = PLANS[F.t], edge = /** @type {number[][]} */ ([]);
  for (let x = -P.R; x <= P.R; x++) for (let z = -P.R; z <= P.R; z++) if (inside(P, x, z) && (!inside(P, x + 1, z) || !inside(P, x - 1, z) || !inside(P, x, z + 1) || !inside(P, x, z - 1))) edge.push([x, 0, z]);
  for (let k = 0; k < time; k += 8) system.runTimeout(() => { for (let i = (k / 8) % 2; i < edge.length; i += 2) { const q = at(F, edge[i][0], 1.3, edge[i][2]); quiet(() => p.dimension.spawnParticle("arsenal:voyant", { x: q.x + 0.5, y: q.y, z: q.z + 0.5 })); } }, k);
}
export async function deployMenu(p, t, item, th = 0, cine = true) {
  const P = PLANS[t], F = site(p, t, th), why = refuse(p, F), side = P.R * 2 + 1;
  const i = await ask(p, new ActionFormData().title(P.n).body((EN ? `§7Contents: §f${TELL[t]}, wiring
§7Underground: §f${t === "tour" ? "one machine per floor, airlocks, laser barriers, teleport pads, crew" : "control room with its wall of screens, reactor, armory, bunks"}
§7Mechanisms: §fhatches, cameras, anti-drone nets, jammers, decoys, bollards, reactive armor
§7Size: §f${side} x ${side} blocks, on ${t === "tour" ? "twelve floors, 88 blocks deep" : "two levels"}
§7Location: §fright in front of you, the entrance is the hatch closest to you

${why ? `§cNot possible here: ${why}` : "§aThis spot works.§7 The terrain is saved: it comes back as it was if you fold the base."}` : `§7Contenu : §f${TELL[t]}, câblage\n§7Sous terre : §f${t === "tour" ? "un équipement par étage, sas, barrières laser, bornes de téléportation, équipage" : "salle de contrôle et son mur d'écrans, réacteur, armurerie, dortoir"}\n§7Mécanismes : §ftrappes, caméras, filets anti-drones, brouilleurs, leurres, bornes, blindage réactif\n§7Taille : §f${side} x ${side} blocs, sur ${t === "tour" ? "douze étages, 88 blocs de profondeur" : "deux niveaux"}\n§7Emplacement : §fjuste devant toi, l'entrée est la trappe la plus proche de toi\n\n${why ? `§cImpossible ici : ${why}` : "§aL'emplacement convient.§7 Le terrain est mémorisé : il revient tel quel si tu replies la base."}`))
    .button(why ? (EN ? "§8Build here" : "§8Construire ici") : (EN ? "§l§2BUILD HERE" : "§l§2CONSTRUIRE ICI"), icon("arsenal:module_" + t)).button((EN ? "Show the footprint\n§8glowing outline, 8 seconds" : "Voir l'emprise au sol\n§8contour lumineux, 8 secondes"), icon("arsenal:designateur")).button((EN ? `Paint: ${THEMES[th]}
§8tap to change` : `Peinture : ${THEMES[th]}\n§8toucher pour changer`), "textures/items/arsenal/livree_" + th).button((EN ? `Cinematic camera: ${cine ? "§2yes" : "§4no"}
§8${cine ? "sneak to skip it" : "you watch the construction yourself"}` : `Caméra de cinéma : ${cine ? "§2oui" : "§4non"}\n§8${cine ? "accroupi pour la passer" : "tu regardes le chantier de tes yeux"}`), icon("arsenal:camera")).button((EN ? "Cancel" : "Annuler"), "textures/ui/cancel"));
  if (i === 1) { outline(p, F); hud(p, (EN ? "§aFootprint shown §8- use the module again to build" : "§aEmprise affichée §8- réutilise le module pour construire"), 100); return; }
  if (i === 2) return deployMenu(p, t, item, (th + 1) % 4, cine);
  if (i === 3) return deployMenu(p, t, item, th, !cine);
  if (i !== 0) return;
  if (why) { own(p, "etabli_erreur"); hud(p, (EN ? `§cNot possible here: ${why}` : `§cImpossible ici : ${why}`), 80); return; }
  begin(p, F, item, false, cine);
}
let rang = 0;
export function begin(p, F0, item, libre = false, cine = false) {
  const { from, to } = box(F0), id = "f" + Date.now().toString(36) + (rang++ % 36).toString(36), F = { ...F0, id, n: PLANS[F0.t].n, o: p.id, on: p.name, ok: false, v: 3, hp: 1000, en: 0, era: 0, mode: 0, sol: soil(p), rep: true, gate: 0, skip: [], gone: [], inf: creative(p) };
  const kept = quiet(() => { world.structureManager.createFromWorld("arsenal:" + id, p.dimension, from, to, { includeEntities: false, saveMode: StructureSaveMode.World }); return true; });
  if (!kept) { own(p, "etabli_erreur"); hud(p, (EN ? "§cThe terrain could not be saved, try a little further away" : "§cLe terrain n'a pas pu être mémorisé, essaie un peu plus loin"), 80); return undefined; }
  F.st = quiet(() => JSON.parse(String(item?.getDynamicProperty("etat") ?? "null"))) ?? undefined;
  if (!libre && !creative(p)) takeAmmo(p, "arsenal:module_" + F.t, 1);
  forts.push(F); save(); run(F, raise(F, p, cine));
  return F;
}
/** Exécute un chantier, un morceau par tick */
const jobs = new Map();
export const working = (F) => jobs.has(F.id);
function run(F, g) {
  jobs.set(F.id, g);
  const h = boucle(() => { let r; try { r = g.next(); } catch (e) { noter(e); r = { done: true }; F.fix = true; F.creuser = true; F.ok = true; F.chantier = undefined; ranger(F); save(); } if (r.done) { system.clearRun(h); jobs.delete(F.id); quiet(() => world.tickingAreaManager.removeTickingArea("chantier_" + F.id)); } }, 1);
}
/** Garde toute la base chargée pendant le chantier : si le joueur s'éloigne, les blocs du bout ne se poseraient pas */
function* charger(F, dim) {
  const R = PLANS[F.t].R + 2, coins = () => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => quiet(() => dim.getBlock({ x: F.x + a * R, y: F.y + 1, z: F.z + b * R })));
  quiet(() => { world.tickingAreaManager.createTickingArea("chantier_" + F.id, { dimension: dim, from: { x: F.x - R, y: -64, z: F.z - R }, to: { x: F.x + R, y: 0, z: F.z + R } }).catch((e) => noter(e)); }); for (let k = 0; k < 100 && !coins(); k++) yield;
}
/** Blocs du bunker et du sol qui manquent encore, hors trappes et portes */
const enSurface = (F) => { const P = PLANS[F.t], T = P.trappes ?? []; return cells(F.t).map((q, i) => [q, i]).filter(([q]) => q[1] >= 0 && q[3] !== "A" && q[3] !== "D" && !(q[1] === 0 && T.some((/** @type {number[]} */ t) => Math.abs(q[0] - t[0]) <= Math.abs(t[2]) + 1 && Math.abs(q[2] - t[1]) <= Math.abs(t[2]) + 1))); };
const troue = (F, dim, q) => { const b = quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))); return !b ? undefined : b.isAir; };

/** Regroupe les blocs identiques qui se suivent sur x */
function rangees(l) { const r = /** @type {any[]} */ ([]); let o; for (const q of l) { if (o && o[4] === q[3] && o[2] === q[1] && o[3] === q[2] && o[1] === q[0] - 1) o[1] = q[0]; else r.push((o = [q[0], q[0], q[1], q[2], q[3]])); } return r; }
// ===================== CONSTRUCTION =====================
// Le module se plante, un tracé lumineux fait le tour, les charges ouvrent le sol, puis une plateforme descend : derrière elle les étages se montent
// dans le noir. Au fond le réacteur démarre, la lumière remonte en refermant chaque étage, les tourelles sortent ensemble, et l'herbe se referme.
/** Blocs lumineux posés éteints pendant la descente */
const ETEINT = { l: "q", e: "d", N: "n", "ł": "n", "ŕ": "n" };
/** Ouverture du puits central, dans le plan de la base */
const emprise = (t) => (/tour/.test(t) ? { x0: -5, x1: 16, z0: -10, z1: 10 } : { x0: -5, x1: 5, z0: -5, z1: 5 });
const adouci = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
/** Un vecteur du plan, tourné comme la base */
const sens = (F, x, y, z) => { const f = DIRS[F.r]; return { x: f.x * z - f.z * x, y, z: f.z * z + f.x * x }; };
/** Pièces mobiles d'un chantier : on ne les laisse jamais traîner */
const OUTILLAGE = ["arsenal:plateforme", "arsenal:module_pose"];
function ranger(F) { const dim = monde(F.d); for (const type of OUTILLAGE) for (const e of quiet(() => dim.getEntities({ type, location: { x: F.x, y: F.y, z: F.z }, maxDistance: 130 })) ?? []) quiet(() => e.remove()); }
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && OUTILLAGE.includes(entity.typeId) && !jobs.size) entity.remove(); }), 6));
/** Caméra de cinéma du chantier : elle glisse vers le point voulu, accroupi pour la passer */
function cinema(F, p) {
  const C = { on: true, at: pt(F, -26, 20, -34), vue: pt(F, 0, 0, 0), but: pt(F, -26, 20, -34), cible: pt(F, 0, 0, 0), k: 0.05, t: 0 };
  C.fin = () => { if (!C.on) return; C.on = false; quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.2, fadeOutTime: 0.35 } })); quiet(() => p.camera.clear()); };
  C.va = (a, b, k = 0.05) => { C.but = a; C.cible = b; C.k = k; };
  C.pas = () => {
    if (!C.on) return; if (!quiet(() => p.isValid)) { C.on = false; return; } if (++C.t > 8 && descend(p)) return C.fin();
    const g = (a, b) => ({ x: a.x + (b.x - a.x) * C.k, y: a.y + (b.y - a.y) * C.k, z: a.z + (b.z - a.z) * C.k }); C.at = g(C.at, C.but); C.vue = g(C.vue, C.cible);
    ecran(p); quiet(() => p.camera.setCamera("minecraft:free", { location: C.at, facingLocation: C.vue, easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } })); if (C.t === 10) hud(p, (EN ? "§7Sneak: skip the cinematic camera" : "§7Accroupi : passer la caméra de cinéma"), 60);
  };
  return C;
}
function* raise(F, p, cine = false) {
  const P = PLANS[F.t], dim = monde(F.d), c = { x: F.x + 0.5, y: F.y + 1, z: F.z + 0.5 }, grande = tour(F), O = emprise(F.t), cx = (O.x0 + O.x1) / 2, cz = (O.z0 + O.z1) / 2, hx = O.x1 - cx + 1, hz = O.z1 - cz + 1, W = (x, y, z) => pt(F, x, y, z);
  const note = (t) => quiet(() => p.isValid && hud(p, t, 40)), dans = (x, z) => x >= O.x0 && x <= O.x1 && z >= O.z0 && z <= O.z1, film = cine ? cinema(F, p) : undefined;
  const bruit = (n, y, v = 2, r = 1) => sound(dim, n, W(cx, y, cz), v, r), secoue = (k) => { for (const q of gens()) if (q.dimension.id === F.d && flat(q.location, F) < P.R + 34) shake(q, k, 0.45, "positional"); };
  F.chantier = true; save(); yield* charger(F, dim); note((EN ? "§6Probing the ground: water pockets are being sealed..." : "§6Sondage du terrain : les poches d'eau sont bouchées...")); if ((yield* etancher(F, dim)) > 0) sound(dim, "gravats", c, 2, 0.6); note((EN ? "§6Anchoring the module..." : "§6Ancrage du module...")); yield* deplier(F.t);
  for (const q of gens()) if (q.dimension.id === F.d && Math.abs(q.location.y - F.y) < 9) { const l = q.location, f = DIRS[F.r], dx = l.x - F.x - 0.5, dz = l.z - F.z - 0.5, z = f.x * dx + f.z * dz, x = -f.z * dx + f.x * dz; if (Math.abs(x) <= P.R + 1 && Math.abs(z) <= P.R + 1) quiet(() => q.teleport({ ...W(0, 1, -P.R - 3) })); } // personne au-dessus du trou
  // ---- tout le plan, trié : ce qui entoure le puits se monte pendant la descente, ce qui est dedans se referme à la fin
  const all = cells(F.t), etages_ = grande ? P.et.map((e, i) => ({ s: e.s, top: i ? P.et[i - 1].s - 1 : -1 })) : [{ s: -9, top: -1 }, { s: P.bas, top: -10 }], N = etages_.length, niveau_ = (y) => { let i = 0; while (i < N - 1 && y < etages_[i].s) i++; return i; };
  const coque = etages_.map(() => /** @type {any[]} */ ([])), creux = etages_.map(() => /** @type {any[]} */ ([])), pend = etages_.map(() => /** @type {any[]} */ ([])), dedans = etages_.map(() => /** @type {any[]} */ ([])), lumieres = etages_.map(() => /** @type {any[]} */ ([])), toit = /** @type {any[]} */ ([]), sol = /** @type {any[]} */ ([]), haut = /** @type {any[]} */ ([]);
  const accroche = (q) => LADDER.includes(q[3]);
  const tri = (function* () { let n = 0; for (const q of all) { // étalé sur une vingtaine de ticks : la tour compte près de 80 000 blocs
    if (++n % 4000 === 0) yield; const [x, y, z, ch] = q; if (y > 0) { haut.push(q); continue; } if (y === 0) { sol.push(q); continue; } const i = niveau_(y);
    if (dans(x, z)) { if (y >= -2) { if (ch !== "A") toit.push(q); } else if (ch !== "A") dedans[i].push(q); continue; }
    if (ch === "A") creux[i].push(q); else if (accroche(q)) pend[i].push(q); else coque[i].push(q); if (ETEINT[ch]) lumieres[i].push(q);
  } })();
  const garde = () => { for (const q of gens()) if (q.dimension.id === F.d && q.location.y < F.y - 1.5 && q.location.y > F.y + P.bas - 3) { const l = q.location, f = DIRS[F.r], dx = l.x - F.x - 0.5, dz = l.z - F.z - 0.5, z = f.x * dx + f.z * dz, x = -f.z * dx + f.x * dz; if (Math.abs(x) <= P.R && Math.abs(z) <= P.R) quiet(() => { q.teleport({ ...W(0, 1, -P.R - 3) }); hud(q, (EN ? "§cConstruction in progress §8- stay at the edge of the hole" : "§cChantier en cours §8- reste au bord du trou"), 60); }); } }; // une chute dans le puits ne tue personne
  const tic = () => { film?.pas(); if (system.currentTick % 3 === 0) garde(); };
  const suites = (l, sombre) => rangees(sombre ? l.map((q) => (ETEINT[q[3]] ? [q[0], q[1], q[2], ETEINT[q[3]]] : q)) : l);
  /** @type {any[]} */ let file = [];
  const pose = (l) => { for (const q of l) file.push(q); };
  const travaille = (n = 170, blocs = 2200) => { let k = 0; while (k < file.length && n-- > 0 && blocs > 0) { const [x0, x1, y, z, ch] = file[k++]; blocs -= x1 - x0 + 1; quiet(() => { if (x0 === x1) dim.getBlock(at(F, x0, y, z))?.setPermutation(perm(F, ch)); else dim.fillBlocks(new BlockVolume(at(F, x0, y, z), at(F, x1, y, z)), perm(F, ch), { ignoreChunkBoundErrors: true }); }); } if (k) file = file.slice(k); return !file.length; };
  const vider = (x0, x1, y0, y1, z0, z1) => quiet(() => dim.fillBlocks(new BlockVolume(at(F, x0, y0, z0), at(F, x1, y1, z1)), "minecraft:air", { ignoreChunkBoundErrors: true }));
  // ---- 1. terrain dégagé, le module tombe et plante ses pieds, le tracé fait le tour
  for (let y = P.haut; y >= 1; y--) { for (let z = -P.R - 1; z <= P.R + 1; z++) { const r = span(P, z, 1); if (r >= 0) row(F, dim, y, z, r, "minecraft:air"); } if (y % 2) { tri.next(); tic(); yield; } }
  const fond = (function* () { let n = 0; for (let z = -P.R; z <= P.R; z++) for (let x = -P.R; x <= P.R; x++) { if (!inside(P, x, z)) continue; for (let y = -1; y >= -6; y--) { const b = quiet(() => dim.getBlock(at(F, x, y, z))); if (!b || (!b.isAir && !b.isLiquid && !SOFT.test(b.typeId))) break; quiet(() => b.setPermutation(perm(F, "t"))); } if (++n % 110 === 0) yield; } })();
  const caisse = quiet(() => dim.spawnEntity(/** @type {any} */ ("arsenal:module_pose"), W(cx, 1, cz))); quiet(() => caisse?.setRotation({ x: 0, y: F.r * 90 })); sound(dim, "deploiement_lm", c, 4);
  const bord = (u, s) => { const L = 2 * hx + 2 * hz; let d = u * L; if (d < hx) return W(cx + s * d, 1.15, cz + hz); d -= hx; if (d < 2 * hz) return W(cx + s * hx, 1.15, cz + hz - d); d -= 2 * hz; return W(cx + s * (hx - d), 1.15, cz - hz); };
  let fondu = false; film?.va(W(-22, 17, -P.R - 6), W(cx, 0, cz), 0.03);
  for (let k = 0; k < 58; k++) {
    tri.next(); if (!fondu) fondu = !!fond.next().done; else travaille();
    if (k === 7) { bruit("crash", 1, 2.4, 0.7); secoue(0.7); for (let i = 0; i < 20; i++) { const a = i * 0.314; fx(dim, "onde_sol", W(cx + Math.cos(a) * 1.5, 1.2, cz + Math.sin(a) * 1.5), { direction: { x: Math.cos(a), y: 0.1, z: Math.sin(a) } }); } }
    const j = [16, 20, 24, 28].indexOf(k); if (j >= 0) { const q = W(cx + (j % 2 ? 1.6 : -1.6), 1.2, cz + (j > 1 ? 0.9 : -0.9)); sound(dim, "impact_metal", q, 2.4, 0.5); fx(dim, "purge", q, { direction: { x: 0, y: 1, z: 0 } }); fx(dim, "etincelles", q, { direction: { x: 0, y: 1, z: 0 } }); secoue(0.22); }
    if (k === 29) { while (!tri.next().done) yield; bruit("radar_tour", 1, 2.4, 1.4); pose(suites(coque[0], true)); pose(suites(pend[0], true)); if (N > 1) { pose(suites(coque[1], true)); pose(suites(pend[1], true)); } }
    if (k >= 30) { const u = Math.min(1, (k - 29) / 24); for (const s of [-1, 1]) { const q = bord(u, s); if (u < 1) { fx(dim, "lueur", q, { taille: 1.6 }); fx(dim, "etincelles", q, { direction: { x: 0, y: 1, z: 0 } }); } if (k % 4 === 0) for (let i = 0; i <= 12; i++) if (i / 12 <= u) fx(dim, "voyant", bord(i / 12, s)); } }
    tic(); yield;
  }
  // ---- 2. les charges font le tour, le sol s'ouvre derrière elles
  note((EN ? "§6Opening the ground..." : "§6Ouverture du sol..."));
  const colonnes = []; for (let x = O.x0; x <= O.x1; x++) for (let z = O.z0; z <= O.z1; z++) colonnes.push([x, z, Math.abs(Math.atan2(x - cx, z - cz)) / Math.PI]); colonnes.sort((a, b) => a[2] - b[2]); let co = 0;
  film?.va(W(24, 19, -P.R - 4), W(cx, -1, cz), 0.028);
  for (let i = 0; i < 15; i++) {
    for (const s of [-1, 1]) { const q = bord((i + 0.5) / 15, s); fx(dim, "exp_flash", q, { taille: 1.2 }); fx(dim, "exp_debris", q, { taille: 0.7 }); fx(dim, "exp_etincelles", q, { taille: 0.5 }); for (let k = 0; k < 4; k++) fx(dim, "lancement", q, { direction: { x: rnd(1.6), y: 1, z: rnd(1.6) } }); sound(dim, "explosion_grenade", q, 1.7, 0.7 + i * 0.015); } secoue(0.35);
    for (let k = 0; k < 3; k++) { const jusque = Math.ceil((colonnes.length * (i * 3 + k + 1)) / 45); for (; co < jusque; co++) vider(colonnes[co][0], colonnes[co][0], -2, 0, colonnes[co][1], colonnes[co][1]); travaille(120, 1500); tic(); yield; }
    if (i === 7) { for (let k = 0; k < 8; k++) fx(dim, "souffle", W(cx + rnd(2), 1.4, cz + rnd(2)), { direction: { x: rnd(1), y: 0.8, z: rnd(1) } }); quiet(() => caisse?.remove()); }
  }
  bruit("basse_enorme", 0, 2.4); bruit("gravats", 0, 3, 0.8); secoue(0.9);
  // ---- 3. la plateforme descend, un étage après l'autre
  note(grande ? (EN ? "§6The platform is going down: twelve floors..." : "§6La plateforme descend : douze étages...") : (EN ? "§6The platform is going down..." : "§6La plateforme descend..."));
  const plat = quiet(() => dim.spawnEntity(/** @type {any} */ ("arsenal:plateforme"), W(cx, -1, cz))); quiet(() => { plat?.setRotation({ x: 0, y: F.r * 90 }); plat?.setProperty("arsenal:taille", grande ? 1 : 0); });
  let ici = -1, creuse_ = -2; const PAS = grande ? 14 : 20, PAUSE = grande ? 5 : 8, lampes = [[-0.55, -0.55], [0.55, 0.55], [-0.55, 0.55], [0.55, -0.55]].map(([a, b]) => [Math.round(cx + a * hx), Math.round(cz + b * hz)]); let feux = /** @type {any[]} */ ([]);
  const eclaire = (y) => { for (const l of feux) quiet(() => { const b = dim.getBlock(l); if (b && /light_block/.test(b.typeId)) b.setType("minecraft:air"); }); feux = []; if (y !== undefined) for (const [x, z] of lampes) { const l = at(F, x, y, z); if (quiet(() => { const b = dim.getBlock(l); if (!b?.isAir) return false; b.setType("minecraft:light_block_13"); return true; })) feux.push(l); } };
  const suivi = (y, k) => film?.va(W(O.x0 + 1.6, y + (grande ? 12 : 8), O.z0 + 1.6), W(cx + 2, y - 1, cz + 3), k);
  bruit("monte_charge", 0, 3, 0.7);
  for (let i = 0; i < N; i++) {
    while (file.length) { travaille(); tic(); yield; } // le puits ne descend jamais dans un étage dont les murs manquent : l'eau et la lave restent dehors
    if (i + 2 < N) { pose(suites(coque[i + 2], true)); pose(suites(pend[i + 2], true)); }
    const E = etages_[i], depart = ici, trous = suites(creux[i]).sort((a, b) => b[2] - a[2]); let t_ = 0;
    if (i === Math.floor(N / 2) && grande) bruit("monte_charge", ici, 3, 0.65);
    for (let k = 1; k <= PAS; k++) {
      const y = depart + (E.s + 1 - depart) * adouci(k / PAS), ligne = Math.max(E.s, Math.floor(y) - 1); if (creuse_ >= ligne) { vider(O.x0, O.x1, ligne, creuse_, O.z0, O.z1); creuse_ = ligne - 1; }
      let n = 60; while (t_ < trous.length && (trous[t_][2] >= ligne || k === PAS) && n-- > 0) { const [x0, x1, y_, z] = trous[t_++]; vider(x0, x1, y_, y_, z, z); }
      ici = y; quiet(() => plat?.teleport(W(cx, y, cz))); if (k % 4 === 0) eclaire(Math.floor(y) + 3); suivi(y, 0.09);
      if (k % 2) for (const s of [-1, 1]) fx(dim, "onde_sol", W(cx + s * (hx - 1 - Math.random() * 6), y - 0.6, cz + rnd(2 * hz)), { direction: sens(F, s * 0.3, 0.2, 0) }); if (k % 9 === 0) bruit("raclage", y, 1.4, 0.6);
      travaille(110, 1400); tic(); yield;
    }
    while (t_ < trous.length) { for (let n = 80; n > 0 && t_ < trous.length; n--) { const [x0, x1, y_, z] = trous[t_++]; vider(x0, x1, y_, y_, z, z); } tic(); yield; }
    // l'étage est en place : un choc, des étincelles aux quatre coins
    secoue(0.45); bruit("impact_metal", ici, 3, 0.42 + i * 0.012); bruit("tube_verrou", ici, 2.6, 0.7);
    for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) fx(dim, "onde_sol", W(cx + s * (hx - 1), ici + 0.2, cz + (k - 1.5) * hz * 0.5), { direction: sens(F, -s, 0.12, rnd(0.5)) }); for (const z of [-0.7, 0.7]) fx(dim, "etincelles", W(cx + s * (hx + 0.2), ici + 2.4, cz + z * hz), { direction: sens(F, -s, 0.4, 0) }); fx(dim, "purge", W(cx + s * hx, ici + 0.6, cz), { direction: sens(F, -s, 0.3, 0) }); }
    for (let k = 0; k < PAUSE; k++) { travaille(); tic(); yield; }
  }
  while (file.length) { travaille(); tic(); yield; }
  // ---- 4. au fond : le sol se pose, le réacteur tousse et prend
  note((EN ? "§6Starting the reactor..." : "§6Démarrage du réacteur...")); quiet(() => plat?.teleport(W(cx, ici - 0.08, cz))); const bas = N - 1, plafondBas = etages_[bas].top - (grande ? 0 : 1); pose(suites(dedans[bas].filter((q) => q[1] < plafondBas && !accroche(q)), true)); pose(suites(dedans[bas].filter((q) => q[1] < plafondBas && accroche(q)), true)); while (file.length) { travaille(); tic(); yield; }
  quiet(() => plat?.remove()); eclaire(P.bas + 5); const pied = socle(F), rea = quiet(() => dim.spawnEntity(/** @type {any} */ ("arsenal:reacteur"), pied)); quiet(() => { rea?.setRotation({ x: 0, y: 0 }); rea?.setProperty("arsenal:theme", F.th); rea?.setProperty("arsenal:etat", 3); });
  if (!grande) film?.va(W(-3.6, P.bas + 7, 3), { x: pied.x, y: pied.y + 2.8, z: pied.z }, 0.07);
  for (let k = 0; k < 98; k++) { // la caméra tourne autour du cœur en s'approchant, du côté où aucune cuve ne le cache
    if (grande && film) { const u = adouci(k / 97), a = 2.45 - 0.5 * u, r = 8.6 - 2.4 * u; film.va(W(-r * Math.sin(a), P.bas + 6.8 - 2.2 * u, r * 0.55), W(0, P.bas + 4.4, 0), 0.11); }
    if (k === 12) { quiet(() => rea?.setProperty("arsenal:etat", 0)); eveiller(dim, pied); } tic(); yield; }
  // ---- 5. la lumière remonte et referme les étages
  note((EN ? "§6Lighting and closing the floors..." : "§6Éclairage et fermeture des étages...")); eclaire(); const T5 = grande ? 4 : 11, montee = N * T5 + 6;
  for (let k = 0; k < montee || file.length; k++) {
    const u = Math.min(1, (k + 10) / montee), y = P.bas + 7 + (18 - P.bas) * u; film?.va(W(O.x0 + 1.6, y, O.z0 + 1.6), W(cx + 4, y - (u > 0.9 ? 14 : 4), cz + 5), 0.16);
    if (k % T5 === 0 && k / T5 < N) { const i = N - 1 - k / T5, l = i === bas ? dedans[i].filter((q) => q[1] >= plafondBas || ETEINT[q[3]]) : dedans[i]; pose(suites(l.filter((q) => !accroche(q)))); pose(suites(l.filter(accroche))); pose(suites(lumieres[i])); bruit("clic", etages_[i].s + 3, 2, 0.5); bruit("tube_verrou", etages_[i].s + 3, 2, 1.1 + (N - i) * 0.04); }
    travaille(230, 2600); tic(); yield;
  }
  wakeBase(F); if (F.plein) garnir(F, dim);
  // ---- 6. les batteries, toutes ensemble
  note((EN ? "§6Deploying the batteries..." : "§6Déploiement des batteries...")); film?.va(W(-20, 13, -P.R - 6), W(0, 1, 0), 0.05);
  for (const i of order(P)) { machine(F, i, p); tic(); yield; }
  const puits = bases.filter((b) => b.lot === F.id && b.pit), ciels = P.trappes.filter((q) => q[3] > 0); for (const [x, z, r] of ciels) for (let a = -r; a <= r; a++) vider(x + a, x + a, 0, 0, z - r, z + r);
  sound(dim, "trappe", c, 4); sound(dim, "monte_charge", c, 4); sound(dim, "corne", c, 2.4); for (const [x, z] of ciels) for (let k = 0; k < 4; k++) fx(dim, "lancement", W(x + rnd(3), 1.1, z + rnd(3)), { direction: { x: rnd(1), y: 0.5, z: rnd(1) } });
  for (let k = 0; k < 40; k++) { let arrive = true; for (const b of puits) if (!hoist(b, true)) arrive = false; tic(); yield; if (arrive) break; }
  secoue(0.5); sound(dim, "deploiement_dca", c, 3); sound(dim, "impact_metal", c, 3, 0.5); const salut = (cap, site) => { for (const b of puits) { const s_ = partOf(b); if (!s_ || b.k === "radar" || b.k === "lm") continue; const face = s_.face ?? 180; let y = face + cap; y = ((y + 540) % 360) - 180; placer(s_, "cap", Math.round(y)); placer(s_, "site", site); } };
  for (let k = 0; k < 44; k++) { if (k === 2) salut(55, 48); if (k === 16) salut(-45, 48); if (k === 32) salut(0, 20); tic(); yield; }
  // ---- 7. l'herbe se referme du bord vers le milieu, les tourelles redescendent
  note((EN ? "§6Camouflaging the surface..." : "§6Camouflage de la surface...")); film?.va(W(20, 12, -P.R - 5), W(0, 0, 0), 0.04); sound(dim, "gravats", c, 3, 1.2); sound(dim, "monte_charge", c, 3, 0.92);
  pose(suites(toit.filter((q) => !accroche(q)))); const bordure = [...sol].sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2])); let g = 0;
  for (let k = 0; k < 38 || g < bordure.length || file.length; k++) {
    travaille(120, 1500); const jusque = Math.min(bordure.length, Math.ceil((bordure.length * (k - 3)) / 34)); for (; g < jusque; g++) { const q = bordure[g]; quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))?.setPermutation(perm(F, q[3]))); if (g % 26 === 0) fx(dim, "souffle", W(q[0], 1.2, q[2]), { direction: { x: 0, y: 1, z: 0 } }); }
    for (const b of puits) hoist(b, false); if (k % 7 === 0) sound(dim, "impact_terre", W(rnd(2 * P.R), 1, rnd(2 * P.R)), 1.6, 0.7); tic(); yield;
  }
  let n = 0; for (const q of haut.sort((a, b) => (accroche(a) ? 1 : 0) - (accroche(b) ? 1 : 0) || a[1] - b[1])) { quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))?.setPermutation(perm(F, q[3]))); if (++n % 40 === 0) { tic(); yield; } }
  // ---- 8. câblage, mines, mise en service
  note((EN ? "§6Wiring the network..." : "§6Câblage du réseau...")); for (const _ of wires(F)) void _;
  for (const [x, y, z] of P.mines) { const l = at(F, x, y, z), h = quiet(() => rayBloc(dim, { x: l.x + 0.5, y: l.y + 6, z: l.z + 0.5 }, { x: 0, y: -1, z: 0 }, { maxDistance: 14, includePassableBlocks: false })); if (h) bury(dim, add(h.block.location, h.faceLocation), F.o, F.id); if (Math.random() < 0.4) { tic(); yield; } }
  for (let k = 0; k < 14; k++) { for (const b of puits) hoist(b, false); tic(); yield; }
  for (let tour_ = 0, S = enSurface(F); tour_ < 12; tour_++) { // contrôle final : le bunker est bien là, en entier
    let manque = 0, k = 0; for (const [q] of S) { const t = troue(F, dim, q); if (t !== false) { manque++; if (t) quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))?.setPermutation(perm(F, q[3]))); } if (++k % 300 === 0) { tic(); yield; } }
    if (!manque) break; for (k = 0; k < 10; k++) { tic(); yield; }
  }
  F.ok = true; F.st = undefined; F.chantier = undefined; F.m28 = 6; save(); film?.fin();
  sound(dim, "klaxon", { ...c, y: c.y + 4 }, 6); sound(dim, "deploiement_radar", c, 4); for (let i = 0; i < 40; i++) { const a = i * 0.157; fx(dim, "sillage_blanc", W(Math.cos(a) * (P.R - 3), 1.3, Math.sin(a) * (P.R - 3)), { direction: sens(F, Math.cos(a), 0.05, Math.sin(a)) }); }
  for (const q of gens()) if (q.dimension.id === F.d && flat(q.location, F) < P.R + 30) { shake(q, 0.5, 0.6, "positional"); hud(q, (EN ? `§a§l${F.n.toUpperCase()} OPERATIONAL §r§8- click the command center` : `§a§l${F.n.toUpperCase()} OPÉRATIONNELLE §r§8- clique sur le centre de commande`), 140); }
}
/** Remplit les coffres d'une base de bataille */
export function garnir(F, dim = monde(F.d)) {
  const stock = jeu.b ? [["arsenal:intercepteur", 8], ["arsenal:balle_lourde", 256], ["arsenal:roquette_sol", 24], ["arsenal:m_explosif", 1], ["arsenal:m_fragment", 1]] : [["arsenal:intercepteur", 48], ["arsenal:balle_lourde", 256], ["arsenal:roquette_sol", 24], ["arsenal:m_explosif", 6], ["arsenal:m_fragment", 3], ["arsenal:m_bunker", 3], ["arsenal:m_lourd", 2], ["arsenal:m_iem", 2]], small = [["arsenal:balle_556", 192], ["arsenal:trousse", 12], ["arsenal:grenade", 16], ["arsenal:c4", 8], ["arsenal:roquette", 6], ["arsenal:grenade_fumigene", 8], ["arsenal:mine", 8], ["arsenal:extincteur", 1], ["arsenal:cartouche_filtre", 2], ["arsenal:masque", 1]];
  PLANS[F.t].coffres.forEach(([x, y, z], i) => quiet(() => {
    const c = dim.getBlock(at(F, x, y, z))?.getComponent("minecraft:inventory")?.container; if (!c) return;
    for (const [id, n] of i < 4 ? stock.filter((_, k) => k % 4 === i) : small.filter((_, k) => k % 3 === i % 3)) for (let k = Number(n); k > 0;) { const it = new ItemStack(String(id), 1), q = Math.min(k, it.maxAmount); it.amount = q; c.addItem(it); k -= q; }
  }));
}
const order = (P) => P.mach.map((_, i) => i).sort((a, b) => rank(P.mach[a]) - rank(P.mach[b]));
const rank = (m) => (m[0] === "centre" || m[0] === "table_holo" ? 0 : m[0] === "radar" ? 1 : 2);
/** Pose la machine i du plan ; st : état gardé au repli, 0 si elle avait été détruite */
function machine(F, i, p, empty = false) {
  const P = PLANS[F.t], [id, x, y, z, pit] = P.mach[i], st = F.st?.[i], dim = monde(F.d), l = at(F, x, y, z);
  if (F.st && st === 0) { if (!F.gone.includes(i)) F.gone.push(i); return undefined; }
  const spot = quiet(() => dim.getBlock(l));
  if (!spot || !quiet(() => { spot.setPermutation(BlockPermutation.resolve(/** @type {any} */ ("arsenal:" + id), /** @type {any} */ ({ "minecraft:cardinal_direction": DIRS[F.r].back }))); return true; })) return undefined;
  const b = install(spot, p, F.id, "arsenal:" + id, F.o, F.on);
  b.i = i; b.lv = F.th; if (pit) b.pit = pit; b.inf = F.inf && b.k !== "radar" && b.k !== "cc";
  if (!b.inf && b.k !== "radar" && b.k !== "cc") { b.n = empty ? 0 : st?.n ?? FULL[b.k] ?? 0; b.m = b.k === "lm" ? (empty ? 0 : st?.m ?? 1) : 0; b.last = b.m || 1; if (!empty && st?.nk) b.nk = st.nk; if (!empty && st?.r2) b.r2 = st.r2; }
  else if (b.g === "silo") b.m = b.last = [1, 11, 13][i % 3];
  dressUp(b); saveBases();
  return b;
}
function* wires(F) {
  const hub = bases.find((b) => b.lot === F.id && b.k === "cc");
  if (hub) for (const b of bases.filter((o) => o.lot === F.id && o !== hub)) if (plug(hub, b)) { sound(monde(F.d), "tube_verrou", top(b), 1.6, 1.2); fx(monde(F.d), "etincelles", top(b, 0.9), { direction: { x: 0, y: 1, z: 0 } }); yield [b]; }
}

// ===================== REPLI =====================
function* fold(F, p, libre = false) {
  const P = PLANS[F.t], dim = monde(F.d), c = { x: F.x + 0.5, y: F.y + 1, z: F.z + 0.5 }, { from, to } = box(F), mine = bases.filter((b) => b.lot === F.id);
  const state_ = P.mach.map((_, i) => { const b = mine.find((o) => o.i === i); return b ? { n: b.n, m: b.m, nk: b.nk, r2: b.r2 } : 0; }), out = at(F, 0, 1, -P.R - 4);
  F.ok = false; if (neuf(F)) { toutEteindre(F); toutSecher(F); oublier(F); } save(); sound(dim, "deploiement_lm", c, 5); if (!old(F)) retire(F, dim); if (tour(F)) congedier(F); eteindre(F);
  for (const q of gens()) if (absent(q) && flat(absent(q).loc, F) < P.R + 4) rentrer(q);
  for (const b of mine.reverse()) { raze(b); thud(dim, top(b, 0), 0.6); for (let i = 0; i < 6; i++) fx(dim, "souffle", top(b, 0.6), { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }); sound(dim, "tube_verrou", top(b), 2, 0.7); for (let k = 0; k < 4; k++) yield; }
  unbury(F.id); forgetNet(F);
  // le contenu de tous les coffres de l'enceinte est rendu devant l'entrée
  for (let y = from.y; y <= to.y; y += 8) for (const l of quiet(() => [...dim.getBlocks(new BlockVolume({ ...from, y }, { ...to, y: Math.min(to.y, y + 7) }), { includeTypes: stores() }, true).getBlockLocationIterator()]) ?? []) { const box_ = quiet(() => dim.getBlock(l)?.getComponent("minecraft:inventory")?.container); if (box_) for (let i = 0; i < box_.size; i++) { const it = box_.getItem(i); if (it) { if (!libre || !it.typeId.startsWith("arsenal:")) quiet(() => dim.spawnItem(it, { x: out.x + 0.5, y: out.y + 1, z: out.z + 0.5 })); box_.setItem(i, undefined); } } }
  yield;
  for (let y = P.haut; y >= 1; y--) { for (let z = -P.R; z <= P.R; z++) { const r = span(P, z, 0); if (r >= 0) row(F, dim, y, z, r, "minecraft:air"); } if (y < P.haut - 6) { clunk(F, dim, y); for (let i = 0; i < 10; i++) { const a = i * 0.628; fx(dim, "onde_sol", { x: c.x + Math.cos(a) * P.R * 0.8, y: F.y + y, z: c.z + Math.sin(a) * P.R * 0.8 }, { direction: { x: Math.cos(a), y: 0.05, z: Math.sin(a) } }); } yield; yield; } }
  for (const q of gens()) if (q.dimension.id === F.d && Math.abs(q.location.x - F.x) <= P.R + 1 && Math.abs(q.location.z - F.z) <= P.R + 1 && q.location.y < to.y && q.location.y > from.y) quiet(() => q.teleport({ x: out.x + 0.5 + rnd(1.5), y: Math.max(out.y, (quiet(() => dim.getTopmostBlock({ x: out.x, z: out.z })?.location.y) ?? out.y - 1) + 1) + 0.2, z: out.z + 0.5 + rnd(1.5) }));
  quiet(() => { world.structureManager.place("arsenal:" + F.id, dim, from, { includeEntities: false }); world.structureManager.delete("arsenal:" + F.id); }); if (F.puits) quiet(() => world.structureManager.delete("arsenal:puits_" + F.id));
  forts = forts.filter((o) => o !== F); live.delete(F.id); save(); thud(dim, c, 1.2);
  const it = new ItemStack("arsenal:module_" + mod(F.t), 1);
  if (!F.inf && neuf(F)) { it.setDynamicProperty("etat", JSON.stringify(state_)); it.setLore([(EN ? `§r§7Folded base §8- ${state_.filter((x) => x).length} machines out of ${state_.length}` : `§r§7Base repliée §8- ${state_.filter((x) => x).length} machines sur ${state_.length}`)]); }
  if (!libre && p.isValid && !(creative(p) && F.inf)) { const rest = p.getComponent("minecraft:inventory")?.container?.addItem(it); if (rest) p.dimension.spawnItem(rest, p.location); }
  quiet(() => hud(p, (EN ? "§aBase folded, terrain restored" : "§aBase repliée, terrain remis en état"), 90)); own(p, "menu_ok");
}
/** La base devient une ruine : ses blocs restent, le mod ne s'en occupe plus */
export function abandonner(F) { const dim = monde(F.d); congedier(F); retire(F, dim); eteindre(F); for (const b of [...bases]) if (b.lot === F.id) raze(b); unbury(F.id); forgetNet(F); quiet(() => world.structureManager.delete("arsenal:" + F.id)); forts = forts.filter((o) => o !== F); live.delete(F.id); save(); }
/** Repli sans question, pour la fin d'une bataille */
export function replier(F, p) { if (forts.includes(F) && !working(F)) run(F, fold(F, p, true)); }
export const repliable = (p, F) => F.o === p.id || (creative(p) && !jeu.b);
export async function pack(p, F) {
  if (working(F)) { hud(p, (EN ? "§6Construction in progress" : "§6Chantier en cours"), 40); return; }
  if (!repliable(p, F)) { own(p, "etabli_erreur"); hud(p, (EN ? `§6Only ${F.on} can fold this base` : `§6Seul ${F.on} peut replier cette base`), 50); return; }
  if (jeu.b?.eq.some((e) => e.fort === F.id)) { hud(p, (EN ? "§6Not possible during a battle" : "§6Impossible pendant une bataille"), 50); return; }
  const i = await ask(p, new ActionFormData().title((EN ? "Fold the base" : "Replier la base")).body((EN ? `§f${F.n}

§7The original terrain comes back and you get the module back, with its ammo. Chest contents are dropped in front of the entrance.

§6Anything you built yourself inside the walls disappears.` : `§f${F.n}\n\n§7Le terrain d'avant revient et le module t'est rendu, avec ses munitions. Le contenu des coffres est déposé devant l'entrée.\n\n§6Ce que tu as construit toi-même dans l'enceinte disparaît.`)).button((EN ? "§4Fold" : "§4Replier")).button((EN ? "Cancel" : "Annuler")));
  if (i === 0) run(F, fold(F, p));
}
const GATES$ = () => ([(EN ? "automatic" : "automatiques"), (EN ? "locked (your faction)" : "verrouillées (ta faction)"), (EN ? "always open" : "toujours ouvertes")]);
export let GATES = GATES$(); bilingue(GATES$, () => GATES, (v) => { GATES = v; });
/** Menu des toutes premières bases, sans salle de contrôle */
export async function moderne(p, F, back) {
  const mine = chef(p, F.o) || (creative(p) && !jeu.b);
  if (!mine) { own(p, "etabli_erreur"); hud(p, (EN ? `§c${F.on}'s base` : `§cBase de ${F.on}`), 40); return; }
  const lost = PLANS[F.t].mach.length - bases.filter((b) => b.lot === F.id).length;
  const i = await ask(p, new ActionFormData().title(F.n).body((EN ? `§7Machines: §f${PLANS[F.t].mach.length - lost} §8/ ${PLANS[F.t].mach.length}
§7Doors: §f${GATES[F.gate]}
§7Automatic wall repair: ${F.rep ? "§ayes" : "§cno"}
§7Destroyed batteries: §frebuilt in 8 minutes` : `§7Machines : §f${PLANS[F.t].mach.length - lost} §8/ ${PLANS[F.t].mach.length}\n§7Portes : §f${GATES[F.gate]}\n§7Réparation automatique des murs : ${F.rep ? "§aoui" : "§cnon"}\n§7Batteries détruites : §freconstruites en 8 minutes`))
    .button((EN ? `Doors: ${GATES[F.gate]}
§8tap to change` : `Portes : ${GATES[F.gate]}\n§8toucher pour changer`), icon("arsenal:detonateur")).button((EN ? `Automatic repair: ${F.rep ? "§2yes" : "§4no"}
§8a block you break yourself stays broken` : `Réparation automatique : ${F.rep ? "§2oui" : "§4non"}\n§8un bloc que tu casses toi-même reste cassé`), icon("arsenal:etabli")).button((EN ? `Paint: ${THEMES[F.th]}
§8tap to repaint` : `Peinture : ${THEMES[F.th]}\n§8toucher pour repeindre`), "textures/items/arsenal/livree_" + F.th).button((EN ? "§4Fold the base\n§8gives back the terrain and the module" : "§4Replier la base\n§8rend le terrain et le module"), icon("arsenal:module_" + mod(F.t))).button((EN ? "Back" : "Retour"), "textures/ui/arrow_left"));
  if (i === undefined) return;
  if (i === 0) { F.gate = (F.gate + 1) % 3; save(); own(p, "menu_onglet"); } else if (i === 1) { F.rep = !F.rep; save(); own(p, "menu_onglet"); }
  else if (i === 2) { if (working(F)) hud(p, (EN ? "§6Construction in progress" : "§6Chantier en cours"), 40); else { F.th = (F.th + 1) % 4; save(); run(F, repaint(F)); } return; }
  else if (i === 3) return pack(p, F); else return back?.();
  return moderne(p, F, back);
}
export function repeindre(p, F) { if (working(F)) { hud(p, (EN ? "§6Construction in progress" : "§6Chantier en cours"), 40); return; } F.th = (F.th + 1) % 4; save(); run(F, repaint(F)); }
function* repaint(F) {
  const dim = monde(F.d), skip = new Set(F.skip); let n = 0;
  for (const b of bases) if (b.lot === F.id) { b.lv = F.th; dressUp(b); }
  saveBases();
  for (const [i, q] of cells(F.t).entries()) { if (!(q[3] in SKIN[0] || (neuf(F) && THEMED.test(LEG[q[3]]?.[0] ?? ""))) || q[3] === "D" || skip.has(i)) continue; const l = at(F, q[0], q[1], q[2]), b = quiet(() => dim.getBlock(l)); if (b && !b.isAir) quiet(() => b.setPermutation(perm(F, q[3]))); if (++n % 60 === 0) { fx(dim, "souffle", { x: l.x + 0.5, y: l.y + 0.8, z: l.z + 0.5 }, { direction: { x: 0, y: 0.5, z: 0 } }); yield; } }
}

// ===================== VIE DE LA BASE =====================
/** Nombre de rangs déjà levés d'une porte, en partant du bas */
function rangsOuverts(F, dim, x, y, z, h) { let n = 0; while (n < h && quiet(() => dim.getBlock(at(F, x, y + n, z))?.typeId) !== quiet(() => perm(F, "D").type.id)) n++; return n; }
/** On touche une porte : elle s'ouvre dix secondes pour toi et tes alliés */
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const { player: p, block } = ev; if (!/^arsenal:(porte|blindage_porte)$/.test(block.typeId) || !ev.isFirstEvent) return; const l = block.location, d = block.dimension.id;
  system.run(() => {
    const F = fortEn(d, l, 2), L = F && live.get(F.id); if (!F || !L || !F.ok) return; const now = system.currentTick;
    const k = PLANS[F.t].portes.findIndex(([x0, x1, y0, y1, z0, z1]) => { const a = at(F, x0, y0, z0), b = at(F, x1, y1, z1); return l.x >= Math.min(a.x, b.x) && l.x <= Math.max(a.x, b.x) && l.z >= Math.min(a.z, b.z) && l.z <= Math.max(a.z, b.z) && l.y >= a.y && l.y <= b.y; }); if (k < 0) return;
    if (k === PLANS[F.t].volet && F.entr === 2 && !chef(p, F.o) && friend(F.o, p.id)) { hud(p, (EN ? "§6Entrance locked from the control room" : "§6Entrée verrouillée depuis la salle de contrôle"), 40); own(p, "etabli_erreur", 0.6); return; }
    if (infecte(F, "portes") && friend(F.o, p.id)) { if (now < (state(p).force ?? 0)) return; state(p).force = now + 60; own(p, "servo", 0.8, 0.5); hud(p, (EN ? "§5Hacked door: you are forcing it by hand..." : "§5Porte piratée : tu la forces à la main..."), 44); system.runTimeout(() => { if (p.isValid && flat(p.location, l) < 4) (L.pirate ??= {})[k] = system.currentTick + 120; }, 40); return; }
    if (!(F.gate === 1 ? chef(p, F.o) : passe(F, p))) { if (now >= (state(p).dit ?? 0)) { state(p).dit = now + 30; own(p, "etabli_erreur", 0.6); hud(p, (EN ? "§cLocked door §8- the repair tool can hack it" : "§cPorte verrouillée §8- l'outil de réparation permet de la pirater"), 40); } return; }
    (L.pirate ??= {})[k] = Math.max(L.pirate[k] ?? 0, now + 200); own(p, "menu_ok", 0.5);
  });
});
/** Porte du bunker : deux vantaux d'acier qui coulissent. Derrière eux, des blocs invisibles qui se percent comme une vraie porte */
function blindee(F, L, dim, now, k, D, open) {
  const [x0, x1, y0, y1, z0] = D, m = pt(F, (x0 + x1) / 2, y0, z0), S = (L.pb ??= { o: undefined, t: -99, pose: undefined }), e = (L.pbe?.isValid ? L.pbe : undefined) ?? (L.pbe = quiet(() => { const l = dim.getEntities({ type: "arsenal:porte_blindee", location: m, maxDistance: 1.5 }); for (const q of l.slice(1)) q.remove(); const n = l[0] ?? dim.spawnEntity("arsenal:porte_blindee", m); n.teleport(m); n.setRotation({ x: 0, y: 0 }); L.pbv = {}; return n; }));
  const prop = (n, v) => { if (e && L.pbv?.[n] !== v) { (L.pbv ??= {})[n] = v; quiet(() => e.setProperty("arsenal:" + n, v)); } }, blocs = (f) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) quiet(() => { const b = dim.getBlock(at(F, x, y, z0)); if (b) f(b); }); };
  if (e && now % 20 < 1) quiet(() => { const l = e.location, r = e.getRotation(); if (Math.abs(l.x - m.x) + Math.abs(l.y - m.y) + Math.abs(l.z - m.z) > 0.02 || Math.abs(r.y) > 0.5) { e.clearVelocity(); e.teleport(m); e.setRotation({ x: 0, y: 0 }); } }); // un souffle a pu la mettre de travers : elle se redresse seule
  if (S.casse && now < S.casse) open = true; else if (S.casse) { S.casse = undefined; S.pose = undefined; noter(F, (EN ? "Bunker door repaired" : "Porte du bunker réparée"), "§a"); }
  prop("face", F.r % 4); prop("verrou", F.entr === 2 ? 1 : 0);
  if (!open && S.pose === false && gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.y - m.y) < 3 && flat(p.location, m) < 2.1)) return; // personne ne se fait écraser
  if (open !== S.o) { const neuf_ = S.o !== undefined; S.o = open; S.t = now; prop("ouvert", open ? 1 : 0); if (neuf_) { sound(dim, "monte_charge", m, 2.6, 1.15); sound(dim, "tube_verrou", m, 2.4, 0.55); for (const s of [-1, 1]) for (let q = 0; q < 4; q++) fx(dim, "purge", { x: m.x + rnd(3), y: m.y + 0.3 + q * 0.7, z: m.z }, { direction: { x: s, y: 0.1, z: rnd(0.4) } }); } }
  if (open && S.pose !== false && now - S.t >= 17) { blocs((b) => { if (/^arsenal:(porte|blindage_porte)$/.test(b.typeId)) b.setType("minecraft:air"); }); S.pose = false; }
  else if (!open && S.pose !== true && now - S.t >= 19) { blocs((b) => { if (b.isAir || b.typeId === "arsenal:porte") b.setType("arsenal:blindage_porte"); }); S.pose = true; sound(dim, "crash", m, 1.2, 1.4); thud(dim, m, 0.7); }
  else if (!open && S.pose === true && now % 15 === 0) { let n = 0; blocs((b) => { if (b.typeId !== "arsenal:blindage_porte") n++; }); if (n > 2) { S.casse = now + 6000; blocs((b) => { if (b.typeId === "arsenal:blindage_porte") b.setType("minecraft:air"); }); S.pose = false; noter(F, (EN ? "Bunker door torn open" : "Porte du bunker éventrée"), "§c"); prevenir(F, (EN ? "§4§lBUNKER DOOR TORN OPEN §r§cthe entrance is open" : "§4§lPORTE DU BUNKER ÉVENTRÉE §r§cl'entrée est ouverte"), "alerte_critique"); sound(dim, "crash", m, 3, 0.8); fx(dim, "exp_debris", { ...m, y: m.y + 1 }, { taille: 1.4 }); } }
  void k;
}
/** Portes : elles se lèvent pour toi et tes alliés, et se referment derrière */
function gates(F, L, dim, now) {
  const P = PLANS[F.t];
  P.portes.forEach(([x0, x1, y0, y1, z0, z1], k) => {
    const h = y1 - y0 + 1, c = at(F, (x0 + x1) / 2, y0, (z0 + z1) / 2), mid = { x: c.x + 0.5, y: c.y, z: c.z + 0.5 };
    if (!L.g[k] && !quiet(() => dim.getBlock(c))) return;
    // on part de ce qui est vraiment posé : une porte crue ouverte alors qu'elle est fermée ne bougerait plus jamais
    const G = (L.g[k] ??= { n: rangsOuverts(F, dim, x0, y0, z0, h), t: 0 });
    const avis = porteTour(F, L, k, mid, now); // les portes de la grande base ont leurs propres règles
    const near = avis !== undefined ? avis : gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.y - mid.y) < 6 && flat(p.location, mid) < 5.5 + (z1 - z0) / 2 && (F.gate === 1 && !infecte(F, "portes") ? chef(p, F.o) : passe(F, p)) && !absent(p)), open = (F.gate === 2 && !(k === P.volet && F.entr === 2)) || near || now < (L.pirate?.[k] ?? 0);
    if (k === P.volet && recente(F)) { blindee(F, L, dim, now, k, [x0, x1, y0, y1, z0, z1], open); return; }
    if (open ? G.n >= h : G.n <= 0) return; if (!quiet(() => dim.getBlock(c))) return;
    if (!open && gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.y - mid.y) < 4 && flat(p.location, mid) < gardePorte(F))) return;
    if ((open && G.n === 0) || (!open && G.n === h)) sound(dim, "coquilles", mid, 2.4, 1.1);
    const y = open ? y0 + G.n : y0 + G.n - 1; // on ouvre par le bas, on referme par le haut
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const l = at(F, x, y, z); quiet(() => dim.getBlock(l)?.setPermutation(perm(F, open ? "A" : "D"))); }
    fx(dim, "souffle", { ...mid, y: F.y + y + 0.5 }, { direction: { x: 0, y: -0.4, z: 0 } });
    G.n += open ? 1 : -1;
    if (G.n === 0) { sound(dim, "tube_verrou", mid, 2.2, 0.6); thud(dim, mid, 0.4); }
  });
}
/** Une explosion a touché cette base : on recompte ce qui manque */
export function abimer(F) { const L = live.get(F.id); if (L) { L.abime = true; L.net = false; L.sale = true; L.touche = system.currentTick; } }
world.beforeEvents.explosion.subscribe((ev) => { const l = quiet(() => ev.getImpactedBlocks()[0]?.location), F = l && fortEn(ev.dimension.id, l, 4); if (F) abimer(F); });
/** Temps restant avant que la base soit remise à neuf, en secondes ; 0 si tout va bien */
export function resteReparation(F) {
  const L = live.get(F.id); if (!L) return 0; const now = system.currentTick, mort = Math.max(0, ...[...L.dead.values()].map((t) => (DELAI - now + t) / 20));
  return Math.round(Math.max(L.reste ? (L.reste / L.debit) * 0.2 : 0, tour(F) ? resteEtages(F) : 0, mort, neuf(F) && (F.hp ?? PV) < PV ? ((PV - F.hp) / PV) * 1470 : 0));
}
/** Une batterie détruite est reconstruite huit minutes plus tard, quatre et demie pendant une bataille */
const DELAI = 9600;
/** Hors bataille : la base compte ce qui manque, puis règle sa cadence pour tout remettre en une douzaine de minutes. Le fond de la base et les équipements en panne prennent plus de temps */
function convalescence(F, L, now) {
  if (now % 20 || now - Math.max(L.touche ?? -999, L.coup ?? -999) < 200 || F.fus || (defcon(F) <= 2 && Math.random() < 0.5)) return; // on attend la fin du bombardement, et en alerte l'équipage est aux postes
  let n = tour(F) ? seSoigner(F) : 0;
  for (const b of bases) if (b.lot === F.id && (b.wear ?? 0) > 0) { b.wear = Math.max(0, b.wear - 0.007); n++; if (!b.wear) saveBases(); }
  if (neuf(F) && F.hp !== undefined && F.hp < PV) { n++; if (F.hp <= 0) relance(F, L); else if (now % 100 === 0) soigner(F, 3.4); }
  if (n || L.dead.size || L.abime || L.reste) { L.malade = true; return; }
  if (!L.malade) return; L.malade = false; save();
  for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < 120) { own(p, "menu_ok", 0.8); hud(p, (EN ? `§a§l${F.n.toUpperCase()} §r§afully repaired` : `§a§l${F.n.toUpperCase()} §r§aentièrement réparée`), 80); }
}
/** Bloc à remettre : du vide, un liquide, du feu, ou un bloc brûlant oublié par un arrêt du monde */
const VIDE_ = new Set(["air", "fire", "water", "flowing_water", "lava", "flowing_lava"].map((n) => "minecraft:" + n)), manquant = (b, dim, l) => { const t = b.typeId; return VIDE_.has(t) || (t.startsWith("arsenal:bloc_") && CHAUD.test(t) && !encours(dim, l)); };
/** Quelqu'un se tient-il là ? */
const occupe = (F, l) => gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.x - l.x - 0.5) < 0.9 && Math.abs(p.location.z - l.z - 0.5) < 0.9 && l.y >= p.location.y - 0.2 && l.y < p.location.y + 1.9);
/** Range les blocs manquants : d'abord ceux qui touchent encore du solide, puis de proche en proche vers le milieu du trou */
function depuisLesBords(F, l) {
  const all = cells(F.t), G = grille(F), K = cube, M = new Map(l.map((i) => [K(all[i][0], all[i][1], all[i][2]), i])), VOIS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  /** @type {number[]} */ let front = []; const vus = new Set(), ordre = /** @type {number[]} */ ([]);
  for (const i of l) { const q = all[i]; if (VOIS.some(([a, b, c]) => { const k = K(q[0] + a, q[1] + b, q[2] + c), g = G.get(k); return !M.has(k) && g !== "A" && g !== "D"; })) { front.push(i); vus.add(i); } }
  while (front.length) { const suite = /** @type {number[]} */ ([]); front.sort((a, b) => all[a][1] - all[b][1]); for (const i of front) { ordre.push(i); const q = all[i]; for (const [a, b, c] of VOIS) { const j = M.get(K(q[0] + a, q[1] + b, q[2] + c)); if (j !== undefined && !vus.has(j)) { vus.add(j); suite.push(j); } } } front = suite; }
  for (const i of l) if (!vus.has(i)) ordre.push(i); return ordre;
}
/** Répare les murs abîmés et reconstruit les batteries */
function mend(F, L, dim, now) {
  const enBataille = enGuerre() && jeu.b.eq.some((/** @type {any} */ e) => e.fort === F.id), all = cells(F.t), calme = !enBataille && !F.fix, compte = calme && L.abime && now - (L.touche ?? -999) > 60, reprise = calme && L.reste > 0;
  if (calme) convalescence(F, L, now);
  if (!enBataille && L.touche === undefined && now % 40 < 4) { // jamais touchée, et pourtant il manque du bunker : on le remonte tout de suite
    let n = 0; for (const [q, i] of (L.surface ??= enSurface(F))) { if (n >= 16) break; if (L.skip.has(i) || !troue(F, dim, q)) continue; const l = at(F, q[0], q[1], q[2]); if (occupe(F, l)) continue; quiet(() => dim.getBlock(l)?.setPermutation(perm(F, q[3]))); if (n++ % 4 === 0) fx(dim, "etincelles", { x: l.x + 0.5, y: l.y + 0.5, z: l.z + 0.5 }, { direction: { x: 0, y: 1, z: 0 } }); }
  }
  if (compte && L.compte === undefined) { L.compte = 0; L.vu = 0; L.liste = []; }
  // au repos, la ronde est lente ; après une attaque, elle compte vite, puis répare à la cadence calculée
  const fast = F.fix ? 400 : L.compte !== undefined && calme ? Math.max(200, Math.ceil(all.length / 90)) : reprise ? 700 : calme ? 140 : L.net && now - (L.touche ?? -999) > 200 ? 24 : tour(F) ? 420 : mod(F.t) === "ultime" ? 240 : 150;
  const quota = F.fix ? 200 : L.compte !== undefined && calme ? 1e9 : reprise ? Math.floor((L.cumul = Math.min((L.cumul ?? 0) + L.debit, L.debit + 4))) : (Math.random() < (now < (F.vite ?? 0) ? 1 : F.en === 3 ? 0.5 : 0.2) ? 1 : 0); let done = 0;
  if (reprise && L.compte === undefined && L.trous) { // la liste est connue : on referme chaque trou depuis ses bords
    for (let k = 0; k < 60 && done < quota && L.trous.length; k++) {
      const j = L.trous.shift(), [x, y, z, c] = all[j], l = at(F, x, y, z), b = quiet(() => dim.getBlock(l)); if (!b) { L.trous.push(j); break; }
      if (!manquant(b, dim, l) || L.skip.has(j) || creuse(F, x, y, z)) { L.reste = L.trous.length; continue; }
      if (occupe(F, l)) { L.trous.splice(Math.min(20, L.trous.length), 0, j); done += 0.2; continue; }
      souder(F.id, dim, l, perm(F, c)); done++; L.reste = L.trous.length;
    }
    L.cumul -= done; if (!L.trous.length) { L.trous = undefined; L.reste = 0; }
  } else for (let k = 0; k < fast && done < quota; k++) {
    L.i = (L.i + 1) % all.length;
    if (!L.i) { L.net = !L.sale; L.sale = false; } // un tour entier sans rien trouver : la ronde ralentit jusqu'au prochain impact
    if (!L.i && F.fix) { F.fix = false; F.creuser = undefined; save(); }
    if (L.compte !== undefined && ++L.compte > all.length) { L.compte = undefined; L.abime = false; L.trous = depuisLesBords(F, L.liste); L.liste = []; L.reste = L.vu; L.debit = Math.max(0.22, L.vu / (F.en === 3 ? 1500 : 3600)); if (L.vu > 12) for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < 90) hud(p, (EN ? `§6Repairs: ${L.vu} blocks, ${Math.max(1, Math.ceil(resteReparation(F) / 60))} min at most` : `§6Réparation : ${L.vu} blocs, ${Math.max(1, Math.ceil(resteReparation(F) / 60))} min au plus`), 80); return; }
    const [x, y, z, c] = all[L.i];
    if (((c === "D" || c === "A") && !F.creuser) || L.skip.has(L.i) || creuse(F, x, y, z)) continue;
    const l = at(F, x, y, z), b = quiet(() => dim.getBlock(l));
    if (F.fix && F.creuser && b) { // chantier interrompu : on finit de creuser, de monter et d'allumer
      const garde = /^arsenal:(calage|porte|blindage_porte|filet|borne)/.test(b.typeId) || bases.some((q) => q.lot === F.id && q.x === l.x && q.y === l.y && q.z === l.z) || quiet(() => b.getComponent("minecraft:inventory"));
      if (c === "A" || c === "D") { if (/light_block/.test(b.typeId) || (!b.isAir && !garde)) { quiet(() => b.setType("minecraft:air")); done++; } continue; }
      if (!garde && b.typeId !== quiet(() => perm(F, c).type.id)) { quiet(() => b.setPermutation(perm(F, c))); done++; continue; }
    }
    if (!b || c === "A" || c === "D" || !manquant(b, dim, l)) continue; if (reseau(F, x, y, z, c) && !F.fix) { rompre(F, x, y, z, "impact"); continue; } L.sale = true;
    if (L.compte !== undefined && calme) { L.vu++; L.liste.push(L.i); continue; }
    if (occupe(F, l)) continue;
    if (F.fix) quiet(() => b.setPermutation(perm(F, c))); else souder(F.id, dim, l, perm(F, c)); done++; if (L.reste > 0) L.reste--;
  }
  if (reprise && L.reste > 0 && !L.trous) { L.cumul -= done; L.tours = (L.i < (L.avant ?? 0) ? (L.tours ?? 0) + 1 : L.tours ?? 0); L.avant = L.i; if (L.tours > 1) { L.tours = 0; L.reste = 0; } } // deux rondes sans rien trouver de plus : c'est fini
  if (now % 40) return;
  PLANS[F.t].mach.forEach((m, i) => {
    if (F.gone.includes(i) || bases.some((b) => b.lot === F.id && b.i === i)) { L.dead.delete(i); return; }
    const t = L.dead.get(i) ?? now; L.dead.set(i, t);
    const p = gens().find((o) => o.id === F.o) ?? /** @type {any} */ ({ id: F.o, name: F.on, getDynamicProperty: () => undefined, getGameMode: () => "Survival" }); // propriétaire absent : la base se répare quand même
    if ((now - t < (enBataille ? 5400 : DELAI) && !F.fix) || !quiet(() => dim.getBlock(at(F, m[1], m[2], m[3])))) return;
    const b = machine(F, i, p, !F.fix); L.dead.delete(i);
    if (b) for (const _ of wires(F)) void _;
  });
}
/** Plafonniers : blanc au calme, ambre en veille, rouge sous attaque, presque tout éteint sans courant ; le changement court d'étage en étage */
const LAMPES = ["plafond_lum", "plafond_ambre", "plafond_rouge", "plafond"];
function eclairage(F, L, dim, now) {
  if (!neuf(F)) return;
  // les lampes sont rangées par étage, et on ne repeint que les étages où il y a quelqu'un, juste au-dessus et juste au-dessous
  if (!L.lampes) { const Z = zones(F); L.lampes = Z.map(() => []); for (const q of cells(F.t)) if (q[3] === "l") { const i = zoneY(F, q[1] - 1); if (i >= 0) L.lampes[i].push(q); } L.peint = Z.map(() => -1); L.pas = Z.map(() => 0); L.lum = 0; }
  if (now % 5 === 0) {
    const n = niveau(F, L, now), pire = n > L.lum; if (n === L.lum) L.lumT = undefined; else if (pire || n === 0 ? pire || now - (L.lumT ??= now) > 160 : now - (L.lumT ??= now) > 100) { L.lumT = undefined; L.lum = n; const c = salle(F, 0, -12, 4); sound(dim, n === 3 ? "iem" : pire ? "alerte_critique" : "servo", c, 2.2, n === 3 ? 0.5 : pire ? 0.75 : 1.3); }
const l = gens().filter((p) => p.dimension.id === F.d).map((p) => zoneDe(F, p.location)).filter((i) => i >= 0); L.eclaire = L.lampes.map((/** @type {any} */ _, /** @type {number} */ i) => i).filter((/** @type {number} */ i) => l.some((k) => Math.abs(k - i) < 2)); // ceux qui regardent par une caméra comptent aussi
  }
  let reste = tour(F) ? 8 : 4; for (const i of L.eclaire ?? []) {
    const but = lueur(F, i) ?? L.lum, l = L.lampes[i]; if (L.peint[i] !== but) { L.peint[i] = but; L.pas[i] = 0; }
    for (; reste > 0 && L.pas[i] < l.length; reste--) { const k = L.pas[i]++, q = l[k], b = quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))); if (b && /arsenal:plafond/.test(quiet(() => b.typeId) ?? "")) { const v = eteinte(F, i, q[0], q[2]) ? "plafond" : but === 3 && k % 4 === 0 ? "plafond_rouge" : LAMPES[but]; if (b.typeId !== "arsenal:" + v) quiet(() => b.setPermutation(BlockPermutation.resolve("arsenal:" + v, /** @type {any} */ ({ "arsenal:theme": F.th })))); } }
    if (!reste) break;
  }
}
boucle(() => {
  const now = system.currentTick;
  for (const F of forts) {
    if (!F.ok || working(F) || F.puits) continue;
    let L = live.get(F.id);
    if (!L) live.set(F.id, (L = { i: 0, g: [], skip: new Set(F.skip), dead: new Map(), abime: true, reste: 0, debit: 1 }));
    const dim = monde(F.d);
    if (!F.plein && !jeu.b?.eq.some((/** @type {any} */ e) => e.fort === F.id) && !gens().some((p) => p.dimension.id === F.d && flat(p.location, F) < 140) && !(flying.some((m) => m.phase !== "crash" && m.dim.id === F.d && flat(m.to, F) < PLANS[F.t].R + 70) && [-1, 1].every((s) => quiet(() => dim.getBlock({ x: F.x + s * PLANS[F.t].R, y: F.y, z: F.z + s * PLANS[F.t].R }))))) continue; // attaquée pendant ton absence, elle se défend aussi
    if (L.la === undefined || now % 20 === 0) L.la = [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => quiet(() => dim.getBlock({ x: F.x + a * PLANS[F.t].R, y: F.y, z: F.z + b * PLANS[F.t].R })));
    if (!L.la) continue; // terrain pas encore chargé
    if (now % 3 === 0) quiet(() => gates(F, L, dim, now));
    if (neuf(F)) {
      if (recente(F) && F.m28 !== 6) { const de = F.m28 ?? 0; F.m28 = 6; run(F, moderniser(F, de)); continue; }
      if (jeu.b?.pause) continue; const k = (now + F.x) % 20; if (k === 15) quiet(() => vivreCyber(F, L, dim, now)); if (k % 10 === 0) quiet(() => vivreCourant(F, L, dim, now)); if (now % 5 === 0) quiet(() => vivreDefcon(F, L, dim, now));
      if (k === 3) quiet(() => vivreAir(F, L, dim, now)); else if (k === 7) quiet(() => vivreFeu(F, L, dim)); else if (k === 13) quiet(() => vivreFusion(F, L, dim)); else if (k === 9) quiet(() => vivreEau(F, L, dim, now)); else if (k === 11) quiet(() => vivreReseaux(F, dim)); if (k === 17 && now % 400 < 20) save();
    }
    quiet(() => eclairage(F, L, dim, now));
    if (!old(F)) quiet(() => tendBase(F, L, dim, now, PLANS[F.t], (x, y, z) => at(F, x, y, z), (c) => perm(F, c), save));
    if (now % 4 === 0 && (F.rep || F.fix)) quiet(() => mend(F, L, dim, now));
  }
}, 1);
/** Une base plus ancienne reçoit ses bouches d'aération, ses prises d'air, ses filtres et ses nouvelles consoles */
const at_ = (F, x, y, z) => { const l = at(F, x, y, z); return { x: l.x + 0.5, y: l.y, z: l.z + 0.5 }; };
/** v41 : le damier de béton et la bordure de pierre deviennent un vrai marquage peint et un caniveau d'acier ; rien d'autre ne bouge */
function* refaireSols(F, dim) {
  let n = 0; for (const q of cells(F.t)) { if ((q[3] !== "¶" && q[3] !== "f") || q[1] >= 0) continue; const b = quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))); if (b && !b.isAir && b.typeId.startsWith("minecraft:")) quiet(() => b.setPermutation(perm(F, q[3]))); if (++n % 24 === 0) yield; }
}
function* moderniser(F, de) {
  const dim = monde(F.d); let n = 0; yield* deplier(F.t); const maj = new Set((PLANS[F.t].maj ?? []).map((/** @type {number[]} */ l) => l.join())), ote = new Set(F.skip), bunker = (/** @type {any[]} */ q) => tour(F) && q[1] > 0 && q[1] < 5 && q[2] > 2 && q[2] < 6 && q[0] < -16;
  if (de >= 5) { yield* refaireSols(F, dim); save(); return; }
  if (tour(F)) for (const e of quiet(() => dim.getEntities({ type: "arsenal:borne_tp", location: at_(F, -22, 1, 2), maxDistance: 0.8 })) ?? []) quiet(() => e.remove()); // l'ascenseur de surface a changé de place
  if (de < 5) yield* etancher(F, dim, true); // l'eau et la lave qui touchaient la base sont remplacées par de la roche
  for (const [i, q] of cells(F.t).entries()) { const neuve = maj.has(`${q[0]},${q[1]},${q[2]}`) || bunker(q); if (!neuve && (de >= 2 || (!"ųþƒÐ".includes(q[3]) && !(q[3] >= "È" && q[3] <= "Ò")))) continue; if (neuve) { if (ote.has(i)) continue; const v = bunker(q) ? undefined : quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))); if (v && ("Ójxπ".includes(q[3]) || q[3] >= "\u0400" ? !v.isAir : v.isAir)) continue; } const b = quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))); if (b) quiet(() => b.setPermutation(perm(F, q[3]))); if (b && q[3] === "Ñ") for (let k = 1; k < 3; k++) { const h = quiet(() => dim.getBlock(at(F, q[0], q[1] + k, q[2]))); if (quiet(() => h?.typeId) === "arsenal:baie") quiet(() => h?.setType("minecraft:air")); } if (++n % 6 === 0) yield; }
  yield* refaireSols(F, dim);
  F.fil ??= 100; F.eau ??= 100; F.bat ??= 100; save(); noter(F, (EN ? "Base modernized: core, tanks, wiring, watertight basement" : "Base modernisée : cœur, cuves, câblage, sous-sol étanche"), "§a"); prevenir(F, (EN ? "§aBase modernized §8- new core, visible networks, watertight basement" : "§aBase modernisée §8- nouveau cœur, réseaux visibles, sous-sol étanche"), "menu_ok");
}
/** Un bloc retiré par le propriétaire ou un allié n'est pas remis */
world.afterEvents.playerBreakBlock.subscribe(({ player, block }) => {
  const l = block.location;
  for (const F of forts) {
    if (!F.ok || F.d !== block.dimension.id || !friend(F.o, player.id) || flat(F, l) > PLANS[F.t].R * 1.5) continue;
    const f = DIRS[F.r], dx = l.x - F.x, dz = l.z - F.z, z = f.x * dx + f.z * dz, x = -f.z * dx + f.x * dz, y = l.y - F.y, i = cells(F.t).findIndex((q) => q[0] === x && q[1] === y && q[2] === z), k = PLANS[F.t].mach.findIndex((m) => m[1] === x && m[2] === y && m[3] === z);
    if (i >= 0 && F.skip.length < 600 && !reseau(F, x, y, z, cells(F.t)[i][3])) { F.skip.push(i); live.get(F.id)?.skip.add(i); save(); }
    if (k >= 0) { F.gone.push(k); save(); }
  }
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const t = itemStack.typeId.startsWith("arsenal:module_") ? itemStack.typeId.slice(15) : "";
  if (TELL[t] && !jeu.b) deployMenu(p, t, itemStack).catch((e) => noter(e));
});
/** Le nom d'une base est enregistré avec elle : il suit la langue du monde */
const nommer = () => { let n = 0; for (const F of forts) { const t = PLANS[F.t]?.n; if (typeof t === "string" && F.n !== t) { F.n = t; n++; } } if (n) save(); };
renommer(nommer);
system.runTimeout(() => {
  forts = quiet(relire) ?? [];
  for (const F of forts) if (!F.v) { F.t = "v20_" + F.t; F.v = 2; }
  for (const F of forts) if (F.v === 2) { if (!old(F)) F.t = "v22_" + F.t; F.v = 3; }
  if (!world.getDynamicProperty("arsenal:v25")) { for (const F of forts) if (F.ok && neuf(F)) F.fix = true; quiet(() => world.setDynamicProperty("arsenal:v25", true)); } // batteries perdues parce que la défense dormait : elles reviennent une fois
  for (const F of forts) if (!F.ok) { F.ok = true; F.fix = true; if (F.chantier) F.creuser = true; F.chantier = undefined; } // chantier coupé par la fermeture du monde : la réparation le termine
  nommer();
}, 3);


/** Repeint les marques d'équipe : chiffre, bandeaux */
export function marquerEquipe(F) { const dim = monde(F.d); for (const q of cells(F.t)) { const c = q[3].charCodeAt(0); if (q[3] === "E" || (c >= 0x100 && c < 0x110)) quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))?.setPermutation(perm(F, q[3]))); } }
export const tousForts = () => forts;
// un membre s'en va : ses bases et leurs machines restent à la faction, au nom du chef
apresDepart.suite = (id, q) => {
  const passees = new Set();
  for (const F of forts) {
    if (/** @type {any} */ (F).av?.o === id) Object.assign(/** @type {any} */ (F).av, { o: q.id, on: q.n }); // base prêtée à une bataille : elle reviendra au chef
    if (F.o !== id || jeu.b?.eq.some((e) => e.fort === F.id)) continue;
    F.o = q.id; F.on = q.n; passees.add(F.id);
  }
  for (const b of bases) if (b.o === id && passees.has(b.lot)) { b.o = q.id; b.on = q.n; }
  if (passees.size) saveBases();
  save();
};
/** Sauvegarde groupée : au plus une fois toutes les cinq secondes, quoi qu'il arrive entre-temps */
let aSauver = false; export const sauverForts = () => { if (aSauver) return; aSauver = true; system.runTimeout(() => { aSauver = false; save(); }, 100); };
export const vie = (F) => live.get(F.id);
/** La base dont ce point fait partie, étages compris */
export const fortEn = (d, l, m = 1) => forts.find((F) => F.d === d && Math.max(Math.abs(F.x - l.x), Math.abs(F.z - l.z)) <= PLANS[F.t].R + m && l.y > F.y + Math.min(-24, PLANS[F.t].bas - 2) && l.y < F.y + 14);
/** Point au milieu d'un bloc du plan, avec des décimales : x droite, z devant */
export const pt = (F, x, y, z) => { const f = DIRS[F.r]; return { x: F.x + 0.5 + f.x * z - f.z * x, y: F.y + y, z: F.z + 0.5 + f.z * z + f.x * x }; };
/** Comme pt, mais compté depuis la salle de contrôle : elle est ailleurs dans la base de douze étages */
export const salle = (F, x, y, z) => { const s = PLANS[F.t].sa ?? [0, 0, 0]; return pt(F, x + s[0], y + s[1], z + s[2]); };
/** Blocs du plan, pour les étages */
export const plansDe = cells, permDe = perm;
/** Coordonnées du plan d'un point du monde */
export const local = (F, l) => { const f = DIRS[F.r], dx = l.x - F.x - 0.5, dz = l.z - F.z - 0.5; return { x: -f.z * dx + f.x * dz, y: l.y - F.y, z: f.x * dx + f.z * dz }; };
const COTES$ = () => ([(EN ? "south" : "sud"), (EN ? "southwest" : "sud-ouest"), (EN ? "west" : "ouest"), (EN ? "northwest" : "nord-ouest"), (EN ? "north" : "nord"), (EN ? "northeast" : "nord-est"), (EN ? "east" : "est"), (EN ? "southeast" : "sud-est")]);
let COTES = COTES$(); bilingue(COTES$, () => COTES, (v) => { COTES = v; });
/** Mâts caméra de toutes les bases récentes */
export function matsDe() {
  const l = [], now = system.currentTick;
  for (const F of forts) { const P = PLANS[F.t]; if (!F.ok || !P.cams || !neuf(F)) continue; P.cams.forEach(([x, z], k) => { const w = pt(F, x, 5.7, z), a = (Math.atan2(-(w.x - F.x - 0.5), w.z - F.z - 0.5) * 180) / Math.PI; l.push({ id: `${F.id}:c${k}`, d: F.d, o: F.o, lot: F.id, k, yaw: a, pos: w, n: `Base, ${COTES[(Math.round(a / 45) + 8) % 8]}`, ok: now >= (vie(F)?.camHS?.[k] ?? 0) && alim(F, "ecrans") }); }); }
  return l;
}
/** Une explosion met hors service les mâts proches, 60 secondes */
export function souffleMats(dim, pos, r) {
  for (const F of forts) { const L = live.get(F.id), P = PLANS[F.t]; if (!L || F.d !== dim.id || !P.cams || flat(pos, F) > P.R + r + 4) continue; P.cams.forEach(([x, z], k) => { const w = pt(F, x, 3, z); if (Math.hypot(w.x - pos.x, w.y - pos.y, w.z - pos.z) < r * 0.55 + 1) (L.camHS ??= {})[k] = system.currentTick + 1200; }); }
}
