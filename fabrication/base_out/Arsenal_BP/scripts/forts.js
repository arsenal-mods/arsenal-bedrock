import { congedier, equipageMenu } from "./equipage.js";
import { world, system, BlockTypes, ItemStack, BlockPermutation, BlockVolume, StructureSaveMode } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, quiet, fx, own, sound, hud, creative, takeAmmo, ask, shake, rnd } from "./main.js";
import { bases, flat, flying, icon, install, raze, save as saveBases, top } from "./missiles.js";
import { friend } from "./radar.js";
import { dressUp } from "./reglages.js";
import { thud } from "./machines.js";
import { bury, unbury } from "./plus.js";
import { plug } from "./reseau.js";
import { PLANS } from "./plans.js";
import { drop as forgetNet, tendBase, wake as wakeBase, baseButtons, retire } from "./bastion.js";
import { chef, enGuerre, jeu } from "./equipes.js";
import { eteindre } from "./mur.js";
import { absent, rentrer } from "./corps.js";
import { ampoule, creuse, gardePorte, porteTour, resteEtages, seSoigner, tour } from "./etages.js";
import { PV, soigner } from "./reacteur.js";
import { niveau } from "./etat.js";

// ===================== BASES QUI SE CONSTRUISENT SEULES =====================
// x : droite, z : devant (l'entrée est en -z, face au joueur), y 0 : niveau du sol
export const THEMES = ["Olive", "Désert", "Arctique", "Nuit"];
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
const save = () => quiet(() => world.setDynamicProperty("arsenal:forts", JSON.stringify(forts)));
export const fortOf = (b) => forts.find((f) => f.id === b.lot);
export const fortsOf = (p) => forts.filter((f) => f.o === p.id);
export const at = (F, x, y, z) => { const f = DIRS[F.r]; return { x: F.x + f.x * z - f.z * x, y: F.y + y, z: F.z + f.z * z + f.x * x }; };
const perms = new Map(), THEMED = /^(panneau|lisere|lisere_a|lisere_r|soubassement|dalle|dalle_lum|plafond|plafond_lum|plafond_rouge|porte)$/;
function perm(F, c) {
  if (c === "l") { const a = ampoule(F); if (a) return quiet(() => BlockPermutation.resolve("arsenal:" + a, /** @type {any} */ ({ "arsenal:theme": F.th }))); }
  const code = c.charCodeAt(0);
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
function cells(t) {
  let l = lists.get(t);
  if (l) return l;
  const P = PLANS[t]; l = [];
  for (const [y, rows] of Object.entries(P.y).sort((a, b) => Number(a[0]) - Number(b[0]))) rows.forEach((/** @type {string} */ row, i) => { if (!row) return; const k = row.indexOf("|"), lead = Number(row.slice(0, k)), t = row.slice(k + 1); for (let j = 0; j < t.length; j++) if (t[j] !== ".") l.push([lead + j - P.R, Number(y), i - P.R, t[j]]); });
  lists.set(t, l);
  return l;
}
const inside = (P, x, z, m = 0) => Math.max(Math.abs(x), Math.abs(z)) <= P.R + m && Math.abs(x) + Math.abs(z) <= 2 * P.R - P.c + m;
export const box = (F, m = 1) => { const R = PLANS[F.t].R + m; return { from: { x: F.x - R, y: F.y + Math.min(-6, PLANS[F.t].bas) - 1, z: F.z - R }, to: { x: F.x + R, y: F.y + PLANS[F.t].haut, z: F.z + R } }; };
/** Remplit une rangée, sans buter sur les limites de zone */
const row = (F, dim, y, z, r, b) => { const a = at(F, -r, y, z), c = at(F, r, y, z); quiet(() => dim.fillBlocks(new BlockVolume(a, c), b, { ignoreChunkBoundErrors: true })); };
const span = (P, z, m) => { let r = -1; for (let x = 0; x <= P.R + m; x++) if (inside(P, x, z, m)) r = x; return r; };
const clunk = (F, dim, y, v = 1.6) => { const P = PLANS[F.t], a = Math.random() * 6.283; sound(dim, Math.random() < 0.5 ? "tube_verrou" : "etabli_poser", { x: F.x + Math.cos(a) * P.R * 0.7, y: F.y + y, z: F.z + Math.sin(a) * P.R * 0.7 }, v, 0.6 + Math.random() * 0.5); };

// ===================== MENU DU MODULE =====================
const TELL = { tour: "douze étages, 6 silos, 4 DCA, 4 Gatling, 2 lance-roquettes, 1 radar, canon électromagnétique", defense: "4 DCA et 2 Gatling sur monte-charge, 1 radar", attaque: "6 silos, 2 lance-roquettes, 2 Gatling, 1 radar", mixte: "6 silos, 4 DCA, 4 Gatling, 2 lance-roquettes, 1 radar", ultime: "6 silos, 8 DCA, 6 Gatling, 2 lance-roquettes, 2 radars, mines" };
export const TYPES = Object.keys(TELL);
const TEAM = ["light_gray", "blue", "red", "lime", "yellow"];
/** Équipe d'une base : 1 à 4 en bataille, 0 sinon */
export const camp = (F) => F.eqc ?? 0;
/** Emplacement devant le joueur */
function site(p, t, th) {
  const v = p.getViewDirection(), r = Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? 3 : 1) : v.z > 0 ? 0 : 2, f = DIRS[r], l = p.location, R = PLANS[t].R + 5;
  return { t, th, r, d: p.dimension.id, x: Math.floor(l.x) + f.x * R, y: Math.floor(l.y - 0.1), z: Math.floor(l.z) + f.z * R };
}
/** Pourquoi on ne peut pas construire ici ; undefined si tout va bien */
export function refuse(p, F) {
  const dim = p.dimension, { from, to } = box(F), H = quiet(() => dim.heightRange) ?? { min: -64, max: 320 };
  if (from.y <= H.min || to.y >= H.max) return "trop près du haut ou du fond du monde";
  if (forts.some((o) => o.d === F.d && Math.max(Math.abs(o.x - F.x), Math.abs(o.z - F.z)) <= PLANS[o.t].R + PLANS[F.t].R + 3)) return "une autre base est trop proche";
  if (bases.some((b) => b.d === F.d && b.x >= from.x - 2 && b.x <= to.x + 2 && b.z >= from.z - 2 && b.z <= to.z + 2 && b.y > from.y - 4 && b.y < to.y)) return "il y a déjà une batterie à cet endroit";
  for (const x of [from.x, to.x]) for (const z of [from.z, to.z]) if (!quiet(() => dim.getBlock({ x, y: F.y, z }))) return "terrain pas encore chargé, avance un peu";
  for (let y = from.y; y <= to.y; y += 8) { const found = quiet(() => [...dim.getBlocks(new BlockVolume({ ...from, y }, { ...to, y: Math.min(to.y, y + 7) }), { includeTypes: stores() }, true).getBlockLocationIterator()][0]); if (found) return `un coffre, un lit ou une machine est sur l'emplacement (${found.x} ${found.y} ${found.z})`; }
  return undefined;
}
/** Sol naturel de l'endroit : il recouvre la base */
const SOILS = /^minecraft:(grass_block|sand|red_sand|snow|podzol|dirt|coarse_dirt|mycelium|stone|moss_block|gravel|netherrack|end_stone|dirt_with_roots)$/;
const soil = (p) => { const l = p.location, id = quiet(() => p.dimension.getBlockFromRay({ x: l.x, y: l.y + 0.5, z: l.z }, { x: 0, y: -1, z: 0 }, { maxDistance: 5, includePassableBlocks: false })?.block.typeId) ?? ""; return SOILS.test(id) ? id.slice(10) : "grass_block"; };
/** Contour lumineux de l'emprise */
function outline(p, F, time = 160) {
  const P = PLANS[F.t], edge = /** @type {number[][]} */ ([]);
  for (let x = -P.R; x <= P.R; x++) for (let z = -P.R; z <= P.R; z++) if (inside(P, x, z) && (!inside(P, x + 1, z) || !inside(P, x - 1, z) || !inside(P, x, z + 1) || !inside(P, x, z - 1))) edge.push([x, 0, z]);
  for (let k = 0; k < time; k += 8) system.runTimeout(() => { for (let i = (k / 8) % 2; i < edge.length; i += 2) { const q = at(F, edge[i][0], 1.3, edge[i][2]); quiet(() => p.dimension.spawnParticle("arsenal:voyant", { x: q.x + 0.5, y: q.y, z: q.z + 0.5 })); } }, k);
}
export async function deployMenu(p, t, item, th = 0) {
  const P = PLANS[t], F = site(p, t, th), why = refuse(p, F), side = P.R * 2 + 1;
  const i = await ask(p, new ActionFormData().title(P.n).body(`§7Contenu : §f${TELL[t]}, câblage\n§7Sous terre : §f${t === "tour" ? "un équipement par étage, sas, barrières laser, bornes de téléportation, équipage" : "salle de contrôle et son mur d'écrans, réacteur, armurerie, dortoir"}\n§7Mécanismes : §ftrappes, caméras, filets anti-drones, brouilleurs, fumée, leurres, bornes, blindage réactif\n§7Taille : §f${side} x ${side} blocs, sur ${t === "tour" ? "douze étages, 88 blocs de profondeur" : "deux niveaux"}\n§7Emplacement : §fjuste devant toi, l'entrée est la trappe la plus proche de toi\n\n${why ? `§cImpossible ici : ${why}` : "§aL'emplacement convient.§7 Le terrain est mémorisé : il revient tel quel si tu replies la base."}`)
    .button(why ? "§8Construire ici" : "§l§2CONSTRUIRE ICI", icon("arsenal:module_" + t)).button("Voir l'emprise au sol\n§8contour lumineux, 8 secondes", icon("arsenal:designateur")).button(`Peinture : ${THEMES[th]}\n§8toucher pour changer`, "textures/items/arsenal/livree_" + th).button("Annuler", "textures/ui/cancel"));
  if (i === 1) { outline(p, F); hud(p, "§aEmprise affichée §8- réutilise le module pour construire", 100); return; }
  if (i === 2) return deployMenu(p, t, item, (th + 1) % 4);
  if (i !== 0) return;
  if (why) { own(p, "etabli_erreur"); hud(p, `§cImpossible ici : ${why}`, 80); return; }
  begin(p, F, item);
}
let rang = 0;
export function begin(p, F0, item, libre = false) {
  const { from, to } = box(F0), id = "f" + Date.now().toString(36) + (rang++ % 36).toString(36), F = { ...F0, id, n: PLANS[F0.t].n, o: p.id, on: p.name, ok: false, v: 3, hp: 1000, en: 0, cr: 60, era: 0, mode: 0, sol: soil(p), rep: true, gate: 0, skip: [], gone: [], inf: creative(p) };
  const kept = quiet(() => { world.structureManager.createFromWorld("arsenal:" + id, p.dimension, from, to, { includeEntities: false, saveMode: StructureSaveMode.World }); return true; });
  if (!kept) { own(p, "etabli_erreur"); hud(p, "§cLe terrain n'a pas pu être mémorisé, essaie un peu plus loin", 80); return undefined; }
  F.st = quiet(() => JSON.parse(String(item?.getDynamicProperty("etat")))) ?? undefined;
  if (!libre && !creative(p)) takeAmmo(p, "arsenal:module_" + F.t, 1);
  forts.push(F); save(); run(F, raise(F, p));
  return F;
}
/** Exécute un chantier, un morceau par tick */
const jobs = new Map();
export const working = (F) => jobs.has(F.id);
function run(F, g) {
  jobs.set(F.id, g);
  const h = system.runInterval(() => { let r; try { r = g.next(); } catch { r = { done: true }; F.fix = true; F.ok = true; save(); } if (r.done) { system.clearRun(h); jobs.delete(F.id); } }, 1);
}

/** Regroupe les blocs identiques qui se suivent sur x */
function rangees(l) { const r = /** @type {any[]} */ ([]); let o; for (const q of l) { if (o && o[4] === q[3] && o[2] === q[1] && o[3] === q[2] && o[1] === q[0] - 1) o[1] = q[0]; else r.push((o = [q[0], q[0], q[1], q[2], q[3]])); } return r; }
// ===================== CONSTRUCTION =====================
function* raise(F, p) {
  const P = PLANS[F.t], dim = world.getDimension(F.d), c = { x: F.x + 0.5, y: F.y + 1, z: F.z + 0.5 }, note = (t) => quiet(() => p.isValid && hud(p, t, 40)), c_ = c;
  // 1. le module s'ancre
  sound(dim, "deploiement_lm", c, 5); thud(dim, c, 1.6); outline(p, F, 40); note("§6Ancrage du module...");
  for (let k = 0; k < 24; k++) { for (let i = 0; i < 8; i++) { const a = i * 0.785 + k * 0.13, r = 1 + k * P.R / 24; fx(dim, "onde_sol", { x: c.x + Math.cos(a) * r, y: c.y + 0.2, z: c.z + Math.sin(a) * r }, { direction: { x: Math.cos(a), y: 0.08, z: Math.sin(a) } }); } yield; }
  // 2. déblaiement, de haut en bas
  note("§6Terrassement...");
  for (let y = P.haut; y >= 1; y--) { for (let z = -P.R - 1; z <= P.R + 1; z++) { const r = span(P, z, 1); if (r >= 0) row(F, dim, y, z, r, "minecraft:air"); } if (y % 2) { clunk(F, dim, y); yield; } }
  // 3. fondations : le vide sous la dalle est comblé
  let n = 0;
  for (let z = -P.R; z <= P.R; z++) for (let x = -P.R; x <= P.R; x++) {
    if (!inside(P, x, z)) continue;
    for (let y = -1; y >= -6; y--) { const b = quiet(() => dim.getBlock(at(F, x, y, z))); if (!b || (!b.isAir && !b.isLiquid && !SOFT.test(b.typeId))) break; quiet(() => b.setPermutation(perm(F, "t"))); }
    if (++n % 130 === 0) yield;
  }
  // 4. dalle en onde, sous-sol, puis murs couche par couche
  const all = cells(F.t), floor = all.filter((q) => q[1] === 0).sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])), low = all.filter((q) => q[1] < 0), high = all.filter((q) => q[1] > 0);
  const pace = Math.max(34, Math.round(all.length / 190));
  n = 0; note("§6Creusement...");
  const put = (q, dust) => { const l = at(F, q[0], q[1], q[2]); quiet(() => dim.getBlock(l)?.setPermutation(perm(F, q[3]))); if (dust) fx(dim, "souffle", { x: l.x + 0.5, y: l.y + 0.8, z: l.z + 0.5 }, { direction: { x: rnd(0.6), y: 0.5, z: rnd(0.6) } }); };
  const hung = (o) => (LADDER.includes(o[3]) ? 1 : 0);
  const dig = low.filter((o) => o[3] === "A").sort((a, b) => b[1] - a[1]), shell = low.filter((o) => o[3] !== "A" && !hung(o));
  if (tour(F)) { // les murs d'abord : l'eau et la lave des grottes restent dehors ; les blocs identiques côte à côte sont posés d'un coup
    let k = 0, blocs = 0; for (const [liste, bruit] of /** @type {[any[], string][]} */ ([[shell, ""], [low.filter(hung), ""], [dig, "gravats"]])) { note(bruit ? "§6Aménagement des douze étages..." : "§6Creusement : blindage et murs..."); for (const [x0, x1, y, z, c] of rangees(liste)) { if (x0 === x1) quiet(() => dim.getBlock(at(F, x0, y, z))?.setPermutation(perm(F, c))); else quiet(() => dim.fillBlocks(new BlockVolume(at(F, x0, y, z), at(F, x1, y, z)), perm(F, c), { ignoreChunkBoundErrors: true })); blocs += x1 - x0 + 1; if (++k >= 170 || blocs > 2200) { k = blocs = 0; if (Math.random() < 0.3) clunk(F, dim, y); if (bruit && Math.random() < 0.25) sound(dim, bruit, { x: c_.x, y: F.y + y, z: c_.z }, 1.4); yield; } } } }
  else for (const q of dig) { put(q, n % 40 === 0); if (++n % (pace * 2) === 0) { if (Math.random() < 0.3) clunk(F, dim, q[1]); if (Math.random() < 0.2) sound(dim, "gravats", { x: c.x, y: F.y + q[1], z: c.z }, 1.4); yield; } }
  note("§6Coulage du béton et du blindage...");
  if (!tour(F)) for (const q of [...shell, ...low.filter(hung)]) { put(q, false); if (++n % (pace * 2) === 0) { if (Math.random() < 0.3) clunk(F, dim, q[1]); yield; } }
  note("§6Camouflage de la surface...");
  for (const q of floor) { put(q, n % 14 === 0); if (++n % (pace + 12) === 0) { if (n % 3 === 0) clunk(F, dim, 0); yield; } }
  if (high.length) note("§6Élévation des murs...");
  let level = 0;
  for (const q of high.sort((a, b) => hung(a) - hung(b) || a[1] - b[1] || Math.atan2(a[0], a[2]) - Math.atan2(b[0], b[2]))) {
    if (q[1] !== level) { level = q[1]; thud(dim, { x: c.x, y: F.y + level, z: c.z }, 0.35); }
    put(q, n % 16 === 0);
    if (++n % pace === 0) { if (Math.random() < 0.4) clunk(F, dim, level); if (Math.random() < 0.25) { const l = at(F, q[0], q[1], q[2]); fx(dim, "etincelles", { x: l.x + 0.5, y: l.y + 1, z: l.z + 0.5 }, { direction: { x: 0, y: 1, z: 0 } }); } yield; }
  }
  wakeBase(F);
  if (F.plein) garnir(F, dim);
  // 5. machines, le centre d'abord
  note("§6Déploiement des batteries...");
  for (const i of order(P)) { machine(F, i, p); for (let k = 0; k < 9; k++) yield; }
  // 6. câblage, mines, mise en service
  for (let k = 0; k < 40; k++) yield;
  note("§6Câblage du réseau...");
  for (const [,] of wires(F)) for (let k = 0; k < 4; k++) yield;
  for (const [x, y, z] of P.mines) { const l = at(F, x, y, z), g = quiet(() => dim.getBlockFromRay({ x: l.x + 0.5, y: l.y + 6, z: l.z + 0.5 }, { x: 0, y: -1, z: 0 }, { maxDistance: 14, includePassableBlocks: false })); if (g) bury(dim, add(g.block.location, g.faceLocation), F.o, F.id); if (Math.random() < 0.4) yield; }
  for (let k = 0; k < 20; k++) yield;
  F.ok = true; F.st = undefined; save();
  sound(dim, "klaxon", { ...c, y: c.y + 4 }, 6); sound(dim, "deploiement_radar", c, 4);
  for (const q of gens()) if (q.dimension.id === F.d && flat(q.location, F) < P.R + 30) { shake(q, 0.5, 0.6, "positional"); hud(q, `§a§l${F.n.toUpperCase()} OPÉRATIONNELLE §r§8- clique sur le centre de commande`, 140); }
}
/** Remplit les coffres d'une base de bataille */
export function garnir(F, dim = world.getDimension(F.d)) {
  const stock = jeu.b ? [["arsenal:intercepteur", 8], ["arsenal:balle_lourde", 256], ["arsenal:roquette_sol", 24], ["arsenal:m_explosif", 1], ["arsenal:m_fragment", 1]] : [["arsenal:intercepteur", 48], ["arsenal:balle_lourde", 256], ["arsenal:roquette_sol", 24], ["arsenal:m_explosif", 6], ["arsenal:m_fragment", 3], ["arsenal:m_bunker", 3], ["arsenal:m_lourd", 2], ["arsenal:m_iem", 2]], small = [["arsenal:balle_556", 192], ["arsenal:trousse", 12], ["arsenal:grenade", 16], ["arsenal:c4", 8], ["arsenal:roquette", 6], ["arsenal:grenade_fumigene", 8], ["arsenal:mine", 8]];
  PLANS[F.t].coffres.forEach(([x, y, z], i) => quiet(() => {
    const c = dim.getBlock(at(F, x, y, z))?.getComponent("minecraft:inventory")?.container; if (!c) return;
    for (const [id, n] of i < 4 ? stock.filter((_, k) => k % 4 === i) : small.filter((_, k) => k % 3 === i % 3)) for (let k = Number(n); k > 0;) { const it = new ItemStack(String(id), 1), q = Math.min(k, it.maxAmount); it.amount = q; c.addItem(it); k -= q; }
  }));
}
const order = (P) => P.mach.map((_, i) => i).sort((a, b) => rank(P.mach[a]) - rank(P.mach[b]));
const rank = (m) => (m[0] === "centre" || m[0] === "table_holo" ? 0 : m[0] === "radar" ? 1 : 2);
/** Pose la machine i du plan ; st : état gardé au repli, 0 si elle avait été détruite */
function machine(F, i, p, empty = false) {
  const P = PLANS[F.t], [id, x, y, z, pit] = P.mach[i], st = F.st?.[i], dim = world.getDimension(F.d), l = at(F, x, y, z);
  if (F.st && st === 0) { if (!F.gone.includes(i)) F.gone.push(i); return undefined; }
  const spot = quiet(() => dim.getBlock(l));
  if (!spot || !quiet(() => { spot.setPermutation(BlockPermutation.resolve(/** @type {any} */ ("arsenal:" + id), /** @type {any} */ ({ "minecraft:cardinal_direction": DIRS[F.r].back }))); return true; })) return undefined;
  const b = install(spot, p, F.id, "arsenal:" + id, F.o, F.on);
  b.i = i; b.lv = F.th; if (pit) b.pit = pit; b.inf = F.inf && b.k !== "radar" && b.k !== "cc";
  if (!b.inf && b.k !== "radar" && b.k !== "cc") { b.n = empty ? 0 : st?.n ?? { dca: 12, ciws: 600, lrm: 12 }[b.k] ?? 0; b.m = b.k === "lm" ? (empty ? 0 : st?.m ?? 1) : 0; b.last = b.m || 1; if (!empty && st?.nk) b.nk = st.nk; if (!empty && st?.r2) b.r2 = st.r2; }
  else if (b.g === "silo") b.m = b.last = [1, 11, 13][i % 3];
  dressUp(b); saveBases();
  return b;
}
function* wires(F) {
  const hub = bases.find((b) => b.lot === F.id && b.k === "cc");
  if (hub) for (const b of bases.filter((o) => o.lot === F.id && o !== hub)) if (plug(hub, b)) { sound(world.getDimension(F.d), "tube_verrou", top(b), 1.6, 1.2); fx(world.getDimension(F.d), "etincelles", top(b, 0.9), { direction: { x: 0, y: 1, z: 0 } }); yield [b]; }
}

// ===================== REPLI =====================
function* fold(F, p, libre = false) {
  const P = PLANS[F.t], dim = world.getDimension(F.d), c = { x: F.x + 0.5, y: F.y + 1, z: F.z + 0.5 }, { from, to } = box(F), mine = bases.filter((b) => b.lot === F.id);
  const state_ = P.mach.map((_, i) => { const b = mine.find((o) => o.i === i); return b ? { n: b.n, m: b.m, nk: b.nk, r2: b.r2 } : 0; }), out = at(F, 0, 1, -P.R - 4);
  F.ok = false; save(); sound(dim, "deploiement_lm", c, 5); if (!old(F)) retire(F, dim); if (tour(F)) congedier(F); eteindre(F);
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
  if (!F.inf && neuf(F)) { it.setDynamicProperty("etat", JSON.stringify(state_)); it.setLore([`§r§7Base repliée §8- ${state_.filter((x) => x).length} machines sur ${state_.length}`]); }
  if (!libre && p.isValid && !(creative(p) && F.inf)) { const rest = p.getComponent("minecraft:inventory")?.container?.addItem(it); if (rest) p.dimension.spawnItem(rest, p.location); }
  quiet(() => hud(p, "§aBase repliée, terrain remis en état", 90)); own(p, "menu_ok");
}
/** La base devient une ruine : ses blocs restent, le mod ne s'en occupe plus */
export function abandonner(F) { const dim = world.getDimension(F.d); congedier(F); retire(F, dim); eteindre(F); for (const b of [...bases]) if (b.lot === F.id) raze(b); unbury(F.id); forgetNet(F); quiet(() => world.structureManager.delete("arsenal:" + F.id)); forts = forts.filter((o) => o !== F); live.delete(F.id); save(); }
/** Repli sans question, pour la fin d'une bataille */
export function replier(F, p) { if (forts.includes(F) && !working(F)) run(F, fold(F, p, true)); }
export async function pack(p, F) {
  if (working(F)) { hud(p, "§6Chantier en cours", 40); return; }
  if (jeu.b?.eq.some((e) => e.fort === F.id)) { hud(p, "§6Impossible pendant une bataille", 50); return; }
  const i = await ask(p, new ActionFormData().title("Replier la base").body(`§f${F.n}\n\n§7Le terrain d'avant revient et le module t'est rendu, avec ses munitions. Le contenu des coffres est déposé devant l'entrée.\n\n§6Ce que tu as construit toi-même dans l'enceinte disparaît.`).button("§4Replier").button("Annuler"));
  if (i === 0) run(F, fold(F, p));
}
const STANCE = ["automatique", "tout sorti", "tout rentré"];
const GATES = ["automatiques", "verrouillées (toi seul)", "toujours ouvertes"];
export async function fortMenu(p, F, back) {
  const mine = chef(p, F.o) || (creative(p) && !jeu.b);
  if (!mine) { own(p, "etabli_erreur"); hud(p, `§cBase de ${F.on}`, 40); return; }
  const lost = PLANS[F.t].mach.length - bases.filter((b) => b.lot === F.id).length;
  if (!old(F)) {
    const f = new ActionFormData().title(F.n), again = () => fortMenu(p, F, back), acts = baseButtons(p, F, f, again, save), put = (t, ic, x) => { f.button(t, ic); acts.push(x); };
    f.body(`§7Machines : §f${PLANS[F.t].mach.length - lost} §8/ ${PLANS[F.t].mach.length}\n§7Machines de surface : §f${STANCE[F.mode ?? 0]}\n§7Blindage réactif : §f${F.era ?? 0} plaques\n§7Portes : §f${GATES[F.gate]}\n§7Réparation : ${!F.rep ? "§6arrêtée" : enGuerre() ? "§fréduite pendant la bataille" : resteReparation(F) ? `§fencore ${Math.max(1, Math.ceil(resteReparation(F) / 60))} min au plus` : "§abase en parfait état"}`);
    put(`Portes et trappe d'entrée : ${GATES[F.gate]}\n§8toucher pour changer`, icon("arsenal:detonateur"), () => { F.gate = (F.gate + 1) % 3; save(); own(p, "menu_onglet"); return again(); });
    put(`Réparation automatique : ${F.rep ? "§2oui" : "§4non"}\n§8tout en 5 min, plus long si le fond est touché`, icon("arsenal:etabli"), () => { F.rep = !F.rep; save(); own(p, "menu_onglet"); return again(); });
    put(`Peinture : ${THEMES[F.th]}\n§8toucher pour repeindre`, "textures/items/arsenal/livree_" + F.th, () => { if (working(F)) hud(p, "§6Chantier en cours", 40); else { F.th = (F.th + 1) % 4; save(); run(F, repaint(F)); } });
    if (tour(F)) put("Équipage\n§8trois hommes, un poste chacun", icon("arsenal:gilet"), () => equipageMenu(p, F, again));
    put("§4Replier la base\n§8rend le terrain et le module", icon("arsenal:module_" + mod(F.t)), () => pack(p, F)); put("Retour", "textures/ui/arrow_left", () => back?.());
    const i = await ask(p, f);
    return i === undefined ? undefined : acts[i]?.();
  }
  const i = await ask(p, new ActionFormData().title(F.n).body(`§7Machines : §f${PLANS[F.t].mach.length - lost} §8/ ${PLANS[F.t].mach.length}\n§7Portes : §f${GATES[F.gate]}\n§7Réparation automatique des murs : ${F.rep ? "§aoui" : "§cnon"}\n§7Batteries détruites : §freconstruites en 3 minutes`)
    .button(`Portes : ${GATES[F.gate]}\n§8toucher pour changer`, icon("arsenal:detonateur")).button(`Réparation automatique : ${F.rep ? "§2oui" : "§4non"}\n§8un bloc que tu casses toi-même reste cassé`, icon("arsenal:etabli")).button(`Peinture : ${THEMES[F.th]}\n§8toucher pour repeindre`, "textures/items/arsenal/livree_" + F.th).button("§4Replier la base\n§8rend le terrain et le module", icon("arsenal:module_" + mod(F.t))).button("Retour", "textures/ui/arrow_left"));
  if (i === undefined) return;
  if (i === 0) { F.gate = (F.gate + 1) % 3; save(); own(p, "menu_onglet"); } else if (i === 1) { F.rep = !F.rep; save(); own(p, "menu_onglet"); }
  else if (i === 2) { if (working(F)) hud(p, "§6Chantier en cours", 40); else { F.th = (F.th + 1) % 4; save(); run(F, repaint(F)); } return; }
  else if (i === 3) return pack(p, F); else return back?.();
  return fortMenu(p, F, back);
}
function* repaint(F) {
  const dim = world.getDimension(F.d), skip = new Set(F.skip); let n = 0;
  for (const b of bases) if (b.lot === F.id) { b.lv = F.th; dressUp(b); }
  saveBases();
  for (const [i, q] of cells(F.t).entries()) { if (!(q[3] in SKIN[0] || (neuf(F) && THEMED.test(LEG[q[3]]?.[0] ?? ""))) || q[3] === "D" || skip.has(i)) continue; const l = at(F, q[0], q[1], q[2]), b = quiet(() => dim.getBlock(l)); if (b && !b.isAir) quiet(() => b.setPermutation(perm(F, q[3]))); if (++n % 60 === 0) { fx(dim, "souffle", { x: l.x + 0.5, y: l.y + 0.8, z: l.z + 0.5 }, { direction: { x: 0, y: 0.5, z: 0 } }); yield; } }
}

// ===================== VIE DE LA BASE =====================
/** Portes : elles se lèvent pour toi et tes alliés, et se referment derrière */
function gates(F, L, dim, now) {
  const P = PLANS[F.t];
  P.portes.forEach(([x0, x1, y0, y1, z0, z1], k) => {
    const G = (L.g[k] ??= { n: y1 - y0 + 1, t: 0 }), h = y1 - y0 + 1, c = at(F, (x0 + x1) / 2, y0, (z0 + z1) / 2), mid = { x: c.x + 0.5, y: c.y, z: c.z + 0.5 };
    if (!quiet(() => dim.getBlock(c))) return;
    const avis = porteTour(F, L, k, mid, now); // les portes de la grande base ont leurs propres règles
    const near = avis !== undefined ? avis : gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.y - mid.y) < 6 && flat(p.location, mid) < 5.5 + (z1 - z0) / 2 && (F.gate === 1 ? chef(p, F.o) : friend(F.o, p.id)) && !absent(p)), open = F.gate === 2 || near || now < (L.pirate?.[k] ?? 0);
    if (open ? G.n >= h : G.n <= 0) return;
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
export function abimer(F) { const L = live.get(F.id); if (L) { L.abime = true; L.touche = system.currentTick; } }
world.beforeEvents.explosion.subscribe((ev) => { const l = quiet(() => ev.getImpactedBlocks()[0]?.location), F = l && fortEn(ev.dimension.id, l, 4); if (F) abimer(F); });
/** Temps restant avant que la base soit remise à neuf, en secondes ; 0 si tout va bien */
export function resteReparation(F) {
  const L = live.get(F.id); if (!L) return 0; const now = system.currentTick, mort = Math.max(0, ...[...L.dead.values()].map((t) => (DELAI - now + t) / 20));
  return Math.round(Math.max(L.reste ? (L.reste / L.debit) * 0.2 : 0, tour(F) ? resteEtages(F) : 0, mort, neuf(F) && (F.hp ?? PV) < PV ? ((PV - F.hp) / PV) * 600 : 0));
}
/** Une batterie détruite est reconstruite trois minutes plus tard, deux pendant une bataille */
const DELAI = 3600;
/** Hors bataille : la base compte ce qui manque, puis règle sa cadence pour tout remettre en moins de cinq minutes. Le fond de la base et les équipements en panne prennent plus de temps */
function convalescence(F, L, now) {
  if (now % 20 || now - Math.max(L.touche ?? -999, L.coup ?? -999) < 200) return; // on attend la fin du bombardement
  let n = tour(F) ? seSoigner(F) : 0;
  for (const b of bases) if (b.lot === F.id && (b.wear ?? 0) > 0) { b.wear = Math.max(0, b.wear - 0.02); n++; if (!b.wear) saveBases(); }
  if (neuf(F) && F.hp !== undefined && F.hp < PV) { n++; if (F.hp <= 0) { L.noir = (L.noir ?? 0) + 1; if (L.noir > 90) { L.noir = 0; soigner(F, 60); } } else if (now % 100 === 0) soigner(F, 8.5); }
  if (n || L.dead.size || L.abime || L.reste) { L.malade = true; return; }
  if (!L.malade) return; L.malade = false; save();
  for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < 120) { own(p, "menu_ok", 0.8); hud(p, `§a§l${F.n.toUpperCase()} §r§aentièrement réparée`, 80); }
}
/** Répare les murs abîmés et reconstruit les batteries */
function mend(F, L, dim, now) {
  const all = cells(F.t), calme = !enGuerre() && !F.fix, compte = calme && L.abime && now - (L.touche ?? -999) > 60, reprise = calme && L.reste > 0;
  if (calme) convalescence(F, L, now);
  if (compte && L.compte === undefined) { L.compte = 0; L.vu = 0; }
  // au repos, la ronde est lente ; après une attaque, elle compte vite, puis répare à la cadence calculée
  const fast = F.fix ? 400 : L.compte !== undefined && calme ? Math.max(200, Math.ceil(all.length / 90)) : reprise ? 700 : calme ? 140 : tour(F) ? 420 : mod(F.t) === "ultime" ? 240 : 150;
  const quota = F.fix ? 200 : L.compte !== undefined && calme ? 1e9 : reprise ? Math.floor((L.cumul = Math.min((L.cumul ?? 0) + L.debit, L.debit + 4))) : (mod(F.t) === "ultime" ? 5 : 2) * (F.en === 3 || now < (F.vite ?? 0) ? 3 : 1); let done = 0;
  for (let k = 0; k < fast && done < quota; k++) {
    L.i = (L.i + 1) % all.length;
    if (!L.i && F.fix) { F.fix = false; save(); }
    if (L.compte !== undefined && ++L.compte > all.length) { L.compte = undefined; L.abime = false; L.reste = L.vu; L.debit = Math.max(0.7, L.vu / (F.en === 3 ? 500 : 1200)); if (L.vu > 12) for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < 90) hud(p, `§6Réparation : ${L.vu} blocs, ${Math.max(1, Math.ceil(resteReparation(F) / 60))} min au plus`, 80); return; }
    const [x, y, z, c] = all[L.i];
    if (c === "D" || c === "A" || L.skip.has(L.i) || creuse(F, x, y, z)) continue;
    const l = at(F, x, y, z), b = quiet(() => dim.getBlock(l));
    if (!b || !(b.isAir || b.isLiquid || b.typeId === "minecraft:fire")) continue;
    if (L.compte !== undefined && calme) { L.vu++; continue; }
    if (gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.x - l.x - 0.5) < 0.9 && Math.abs(p.location.z - l.z - 0.5) < 0.9 && l.y >= p.location.y - 0.2 && l.y < p.location.y + 1.9)) continue;
    quiet(() => b.setPermutation(perm(F, c))); done++; if (L.reste > 0) L.reste--;
    if (Math.random() * done > 2) continue; const m = { x: l.x + 0.5, y: l.y + 0.6, z: l.z + 0.5 }; fx(dim, "etincelles", m, { direction: { x: 0, y: 1, z: 0 } }); if (Math.random() < 0.4) sound(dim, "etabli_visser", m, 0.9);
  }
  if (reprise) { L.cumul -= done; L.tours = (L.i < (L.avant ?? 0) ? (L.tours ?? 0) + 1 : L.tours ?? 0); L.avant = L.i; if (L.tours > 1) { L.tours = 0; L.reste = 0; } } // deux rondes sans rien trouver de plus : c'est fini
  if (now % 40) return;
  PLANS[F.t].mach.forEach((m, i) => {
    if (F.gone.includes(i) || bases.some((b) => b.lot === F.id && b.i === i)) { L.dead.delete(i); return; }
    const t = L.dead.get(i) ?? now; L.dead.set(i, t);
    const p = gens().find((o) => o.id === F.o) ?? /** @type {any} */ ({ id: F.o, name: F.on, getDynamicProperty: () => undefined, getGameMode: () => "Survival" }); // propriétaire absent : la base se répare quand même
    if ((now - t < (enGuerre() ? 2400 : DELAI) && !F.fix) || !quiet(() => dim.getBlock(at(F, m[1], m[2], m[3])))) return;
    const b = machine(F, i, p, !F.fix); L.dead.delete(i);
    if (b) for (const _ of wires(F)) void _;
  });
}
/** Plafonniers : blanc au calme, ambre en veille, rouge sous attaque, presque tout éteint sans courant ; le changement court d'étage en étage */
const LAMPES = ["plafond_lum", "plafond_ambre", "plafond_rouge", "plafond"];
function eclairage(F, L, dim, now) {
  if (!neuf(F)) return;
  L.lampes ??= cells(F.t).filter((q) => q[3] === "l").sort((a, b) => (tour(F) ? b[1] - a[1] || a[0] - b[0] : Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])));
  if (L.lum === undefined) { const q = L.lampes[1], b = q && quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))), k = LAMPES.indexOf((b?.typeId ?? "").slice(8)); L.lum = Math.max(0, k); L.allume = L.lampes.length; }
  if (now % 5 === 0) {
    const n = niveau(F, L, now); if (n !== L.lum) { const c = salle(F, 0, -12, 4), pire = n > L.lum; L.lum = n; L.allume = 0; sound(dim, n === 3 ? "iem" : pire ? "alerte_critique" : "servo", c, 2.2, n === 3 ? 0.5 : pire ? 0.75 : 1.3); }
  }
  for (let k = 0; k < (tour(F) ? 7 : 4) && L.allume < L.lampes.length; k++) { const i = L.allume++, q = L.lampes[i], b = quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))); if (b && /arsenal:plafond/.test(quiet(() => b.typeId) ?? "")) { const v = L.lum === 3 && i % 4 === 0 ? "plafond_rouge" : LAMPES[L.lum]; quiet(() => b.setPermutation(BlockPermutation.resolve("arsenal:" + v, /** @type {any} */ ({ "arsenal:theme": F.th })))); } }
}
system.runInterval(() => {
  const now = system.currentTick;
  for (const F of forts) {
    if (!F.ok || working(F) || F.puits) continue;
    let L = live.get(F.id);
    if (!L) live.set(F.id, (L = { i: 0, g: [], skip: new Set(F.skip), dead: new Map(), abime: true, reste: 0, debit: 1 }));
    const dim = world.getDimension(F.d);
    if (!F.plein && !jeu.b?.eq.some((/** @type {any} */ e) => e.fort === F.id) && !gens().some((p) => p.dimension.id === F.d && flat(p.location, F) < 140) && !(flying.some((m) => m.phase !== "crash" && m.dim.id === F.d && flat(m.to, F) < PLANS[F.t].R + 70) && [-1, 1].every((s) => quiet(() => dim.getBlock({ x: F.x + s * PLANS[F.t].R, y: F.y, z: F.z + s * PLANS[F.t].R }))))) continue; // attaquée pendant ton absence, elle se défend aussi
    if (L.la === undefined || now % 20 === 0) L.la = [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => quiet(() => dim.getBlock({ x: F.x + a * PLANS[F.t].R, y: F.y, z: F.z + b * PLANS[F.t].R })));
    if (!L.la) continue; // terrain pas encore chargé
    if (now % 3 === 0) quiet(() => gates(F, L, dim, now));
    quiet(() => eclairage(F, L, dim, now));
    if (!old(F)) quiet(() => tendBase(F, L, dim, now, PLANS[F.t], (x, y, z) => at(F, x, y, z), (c) => perm(F, c), save));
    if (now % 4 === 0 && (F.rep || F.fix)) quiet(() => mend(F, L, dim, now));
  }
}, 1);
/** Un bloc retiré par le propriétaire ou un allié n'est pas remis */
world.afterEvents.playerBreakBlock.subscribe(({ player, block }) => {
  const l = block.location;
  for (const F of forts) {
    if (!F.ok || F.d !== block.dimension.id || !friend(F.o, player.id) || flat(F, l) > PLANS[F.t].R * 1.5) continue;
    const f = DIRS[F.r], dx = l.x - F.x, dz = l.z - F.z, z = f.x * dx + f.z * dz, x = -f.z * dx + f.x * dz, y = l.y - F.y, i = cells(F.t).findIndex((q) => q[0] === x && q[1] === y && q[2] === z), k = PLANS[F.t].mach.findIndex((m) => m[1] === x && m[2] === y && m[3] === z);
    if (i >= 0 && F.skip.length < 600) { F.skip.push(i); live.get(F.id)?.skip.add(i); save(); }
    if (k >= 0) { F.gone.push(k); save(); }
  }
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const t = itemStack.typeId.startsWith("arsenal:module_") ? itemStack.typeId.slice(15) : "";
  if (TELL[t] && !jeu.b) deployMenu(p, t, itemStack).catch(() => {});
});
system.runTimeout(() => {
  forts = quiet(() => JSON.parse(String(world.getDynamicProperty("arsenal:forts") ?? "[]"))) ?? [];
  for (const F of forts) if (!F.v) { F.t = "v20_" + F.t; F.v = 2; }
  for (const F of forts) if (F.v === 2) { if (!old(F)) F.t = "v22_" + F.t; F.v = 3; }
  if (!world.getDynamicProperty("arsenal:v25")) { for (const F of forts) if (F.ok && neuf(F)) F.fix = true; quiet(() => world.setDynamicProperty("arsenal:v25", true)); } // batteries perdues parce que la défense dormait : elles reviennent une fois
  for (const F of forts) if (!F.ok) { F.ok = true; F.fix = true; } // chantier coupé par la fermeture du monde : la réparation le termine
}, 3);


/** Repeint les marques d'équipe : chiffre, bandeaux */
export function marquerEquipe(F) { const dim = world.getDimension(F.d); for (const q of cells(F.t)) { const c = q[3].charCodeAt(0); if (q[3] === "E" || (c >= 0x100 && c < 0x110)) quiet(() => dim.getBlock(at(F, q[0], q[1], q[2]))?.setPermutation(perm(F, q[3]))); } }
export const tousForts = () => forts;
export const sauverForts = save;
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
const COTES = ["sud", "sud-ouest", "ouest", "nord-ouest", "nord", "nord-est", "est", "sud-est"];
/** Mâts caméra de toutes les bases récentes */
export function matsDe() {
  const l = [], now = system.currentTick;
  for (const F of forts) { const P = PLANS[F.t]; if (!F.ok || !P.cams || !neuf(F)) continue; P.cams.forEach(([x, z], k) => { const w = pt(F, x, 5.7, z), a = (Math.atan2(-(w.x - F.x - 0.5), w.z - F.z - 0.5) * 180) / Math.PI; l.push({ id: `${F.id}:c${k}`, d: F.d, o: F.o, lot: F.id, k, yaw: a, pos: w, n: `Base, ${COTES[(Math.round(a / 45) + 8) % 8]}`, ok: now >= (vie(F)?.camHS?.[k] ?? 0) }); }); }
  return l;
}
/** Une explosion met hors service les mâts proches, 60 secondes */
export function souffleMats(dim, pos, r) {
  for (const F of forts) { const L = live.get(F.id), P = PLANS[F.t]; if (!L || F.d !== dim.id || !P.cams || flat(pos, F) > P.R + r + 4) continue; P.cams.forEach(([x, z], k) => { const w = pt(F, x, 3, z); if (Math.hypot(w.x - pos.x, w.y - pos.y, w.z - pos.z) < r * 0.55 + 1) (L.camHS ??= {})[k] = system.currentTick + 1200; }); }
}
