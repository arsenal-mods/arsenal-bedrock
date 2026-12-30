import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, BlockPermutation, ItemStack, LocationWaypoint, WaypointTexture } from "@minecraft/server";
import { add, creative, dress, fx, gens, giveItem, hud, live, monde, opt, own, quiet, sound, state, world_ } from "./main.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { drop, flat, visual } from "./missiles.js";
import { tousForts } from "./forts.js";
import { jeu } from "./equipes.js";
import { sol } from "./bataille.js";
import { absent } from "./corps.js";
import { avec, debout, groupe, LIBRE, oublierGroupe, soldat, vivreLibres } from "./troupes.js";
import { enPartie, MONDE, proprio } from "./territoire.js";
import { paysDe, garderPays } from "./pays.js";
import { banque, bougerSolde, montant } from "./banque.js";
import { avancer } from "./objectifs.js";
import { marquer } from "./semaine.js";
const boucle = boucles("aventure");

// ===================== CAMPS ENNEMIS ET ÉVÉNEMENTS =====================
// De quoi jouer seul ou à plusieurs sans attendre une guerre : des camps gardés, à piller, et de temps en temps un événement à prendre.
// Rien ne se construit sur une terre revendiquée, près d'une base, ni là où quelqu'un a bâti.
const CELLULE = 384, HOMMES = 7, RETOUR = 2 * 3600000, CLE = "arsenal:camps";
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[ARSENAL] §f" : "§6[ARSENAL] §f") + t));
const actif = (p) => p.isValid && p.dimension.id === MONDE && !enPartie(p.id) && !absent(p);
const libre = () => !jeu.b && !jeu.t;

// ---------- se laisser guider
/** @type {Map<string, { x: number, z: number, n: string, w?: any, r: number, k?: string }>} */
const guides = new Map();
function finGuide(p) { const g = guides.get(p.id); if (!g) return; guides.delete(p.id); if (g.w) quiet(() => p.locatorBar.removeWaypoint(g.w)); }
export function guider(p, x, z, n, r = 16) {
  finGuide(p); const g = { x, z, n, r, w: /** @type {any} */ (undefined), k: /** @type {string | undefined} */ (undefined) }; g.w = quiet(() => { const w = new LocationWaypoint({ dimension: monde(MONDE), x, y: p.location.y, z }, { textureBoundsList: [{ lowerBound: 0, texture: WaypointTexture.SmallStar }] }, { red: 0.9, green: 0.55, blue: 0.2 }); p.locatorBar.addWaypoint(w); return w; });
  guides.set(p.id, g); own(p, "menu_ok"); dire(p, EN ? `§7Follow the arrow to §f${n}§7: x ${x}, z ${z}` : `§7Suis la flèche jusqu'à §f${n}§7 : x ${x}, z ${z}`);
}
export const guide_ = (p) => guides.get(p.id);
export const arreterGuide = finGuide;
boucle(() => {
  for (const [id, g] of [...guides]) {
    const p = gens().find((q) => q.id === id); if (!p) { guides.delete(id); continue; } if (p.dimension.id !== MONDE || enPartie(id)) { finGuide(p); continue; } const d = Math.hypot(g.x - p.location.x, g.z - p.location.z); if (d < g.r) { finGuide(p); hud(p, EN ? `§a${g.n}: you are there` : `§a${g.n} : tu y es`, 50); continue; }
    if (state(p).menu > system.currentTick || /** @type {any} */ (state(p)).veh) continue; const a = (((Math.atan2(-(g.x - p.location.x), g.z - p.location.z) * 180) / Math.PI - p.getRotation().y + 765) % 360) / 90; hud(p, `§e${["↑", "→", "↓", "←"][Math.floor(a) % 4]} §f${g.n} §7${Math.round(d)} m`);
  }
}, 10);

// ---------- le terrain
const NATUREL = /^minecraft:(grass_block|dirt|coarse_dirt|podzol|sand|red_sand|gravel|stone|snow|snow_layer|mycelium|clay|mud|moss_block|andesite|diorite|granite|sandstone|rooted_dirt|dirt_with_roots|calcite|tuff|terracotta|.*_terracotta|packed_ice|snow_block)$/;
/** Une zone de terrain gardée chargée le temps d'y travailler ; rend faux si ce n'est pas possible */
async function charger(id, x, z, r) {
  const A = world.tickingAreaManager, dim = monde(MONDE), o = { dimension: dim, from: { x: x - r, y: -64, z: z - r }, to: { x: x + r, y: 319, z: z + r } }; quiet(() => A.removeTickingArea(id)); if (!quiet(() => A.hasCapacity(o))) return false;
  try { await A.createTickingArea(id, o); } catch { return false; } for (let k = 0; k < 40; k++) { if (quiet(() => dim.getBlock({ x: x - r, y: 60, z: z - r })) && quiet(() => dim.getBlock({ x: x + r, y: 60, z: z + r }))) return true; await system.waitTicks(5); } relacher(id); return false;
}
const relacher = (id) => quiet(() => world.tickingAreaManager.removeTickingArea(id));
/** Le sol convient-il ? Plat à quelques blocs près, sec, naturel, à personne. Rend la hauteur médiane */
function convient(dim, x, z, r, ecart) {
  const h = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const u = x + Math.round((i * r) / 2), v = z + Math.round((j * r) / 2), s = sol(dim, u, v); if (!s || s.eau || proprio(u, v)) return undefined; const b = quiet(() => dim.getBlock({ x: u, y: s.y, z: v })); if (!b || !NATUREL.test(b.typeId)) return undefined; h.push(s.y); }
  h.sort((a, b) => a - b); if (h[24] - h[0] > ecart) return undefined; if (tousForts().some((F) => F.d === dim.id && Math.hypot(F.x - x, F.z - z) < 120)) return undefined; return h[12] + 1;
}

// ===================== CAMPS =====================
/** Par cellule : 0 rien à y faire, sinon { x, y, z, e: 0 gardé ou 1 pris, n: soldats, t: date de la prise, c: coffre } @type {Record<string, any>} */
let camps = {}; let pret = false;
system.runTimeout(() => { camps = quiet(() => JSON.parse(lireMonde(CLE) ?? "{}")) ?? {}; pret = true; }, 3);
const garder = () => garderMonde(CLE, JSON.stringify(camps));
const hasard = (a, b, k) => { let h = Math.imul(a + 7919, 2654435761) ^ Math.imul(b + 104729, 1597334677) ^ Math.imul(k + 13, 374761393); h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const prevu = (a, b, k = 0) => ({ x: Math.round(a * CELLULE + 60 + hasard(a, b, k * 2) * (CELLULE - 120)), z: Math.round(b * CELLULE + 60 + hasard(a, b, k * 2 + 1) * (CELLULE - 120)) });
/** Le camp de cette cellule, bâti ou seulement prévu */
const campEn = (a, b) => { const q = camps[a + "," + b]; return q === 0 ? undefined : q ? { ...q, k: a + "," + b } : { ...prevu(a, b), e: 0, k: a + "," + b, neuf: true }; };
function autour(p, n = 1) { const a = Math.floor(p.location.x / CELLULE), b = Math.floor(p.location.z / CELLULE), l = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const q = campEn(a + i, b + j); if (q) l.push({ ...q, d: Math.hypot(q.x - p.location.x, q.z - p.location.z) }); } return l.sort((x, y) => x.d - y.d); }
export const campProche = (p) => (world_("camps") === false || p.dimension.id !== MONDE ? undefined : autour(p).find((q) => !q.e));
/** Les soldats sur le terrain : clé du camp vers leur groupe @type {Map<string, number>} */
const garnisons = new Map(); let chantier = false;
const poserBloc = (dim, x, y, z, t, s = undefined) => quiet(() => dim.getBlock({ x, y, z })?.setPermutation(BlockPermutation.resolve("minecraft:" + t, s)));
/** Dessine le camp : tout suit le terrain, rien ne flotte */
function batir(dim, X, Z, k) {
  const h = (x, z) => (sol(dim, x, z)?.y ?? 63) + 1, B = (x, y, z, t, s) => poserBloc(dim, x, y, z, t, s), vider = (x0, x1, y0, y1, z0, z1) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) quiet(() => { const b = dim.getBlock({ x, y, z }); if (b && !b.isAir) b.setType("minecraft:air"); }); };
  const plate = (x0, x1, z0, z1, haut) => { let y = -99; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) y = Math.max(y, h(x, z)); for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let q = h(x, z); q < y; q++) B(x, q, z, "coarse_dirt"); vider(x0, x1, y, y + haut, z0, z1); return y; };
  // muret de sacs autour, deux entrées
  for (let a = 0; a < 72; a++) { const t = (a / 72) * 6.2832, x = X + Math.round(Math.cos(t) * 13), z = Z + Math.round(Math.sin(t) * 13); if (Math.abs(z - Z) < 3) continue; const y = h(x, z); vider(x, x, y, y + 2, z, z); B(x, y, z, "mud_bricks"); if (hasard(x, z, 3) < 0.45) B(x, y + 1, z, "mud_brick_slab", { "minecraft:vertical_half": "bottom" }); }
  // deux tentes, celle du chef garde le coffre
  const tente = (cx, z0, sens, chef) => {
    const z1 = z0 + 5, y = plate(cx - 3, cx + 3, z0, z1, 5), fond = sens > 0 ? z0 : z1, laine = chef ? "brown_wool" : "green_wool"; for (let z = z0; z <= z1; z++) { for (const [d, q] of [[3, 0], [2, 1], [1, 2]]) { B(cx - d, y + q, z, laine); B(cx + d, y + q, z, laine); } B(cx, y + 3, z, laine); for (let x = cx - 2; x <= cx + 2; x++) B(x, y - 1, z, "spruce_planks"); }
    for (const [d, q] of [[2, 0], [1, 0], [0, 0], [1, 1], [0, 1], [0, 2]]) { B(cx - d, y + q, fond, laine); B(cx + d, y + q, fond, laine); } B(cx, y + 2, sens > 0 ? z1 : z0, "lantern", { hanging: true }); const w = fond + sens;
    if (chef) { B(cx, y, w, "chest", { "minecraft:cardinal_direction": sens > 0 ? "south" : "north" }); B(cx - 1, y, w, "barrel"); return { x: cx, y, z: w }; } B(cx - 1, y, w, "hay_block"); B(cx + 1, y, w, "hay_block"); return undefined;
  };
  const coffre = tente(X, Z - 9, 1, true); tente(X - 6, Z + 4, -1, false); tente(X + 5, Z + 4, -1, false);
  // une tour de guet, avec son échelle
  { const x = X + 8, z = Z - 6, y = plate(x - 1, x + 1, z - 1, z + 1, 8); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let q = 0; q < 7; q++) if (q !== 5) B(x + i, y + q, z + j, "spruce_fence"); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (i || j !== 1) B(x + i, y + 4, z + j, "spruce_planks"); B(x + i, y + 7, z + j, "spruce_slab", { "minecraft:vertical_half": "bottom" }); } for (let q = 0; q < 5; q++) { B(x, y + q, z, "spruce_log"); B(x, y + q, z + 1, "ladder", { facing_direction: 3 }); } for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(x + i, y + 5, z + j, "spruce_fence"); }
  // caisses, foyer éteint, mât et pavillon
  for (const [i, j, n] of [[-8, -4, 2], [-9, -3, 1], [-8, -3, 1], [9, 1, 2], [9, 2, 1]]) { const y = h(X + i, Z + j); for (let q = 0; q < n; q++) quiet(() => dim.getBlock({ x: X + i, y: y + q, z: Z + j })?.setPermutation(BlockPermutation.resolve("arsenal:caisse"))); }
  { const y = h(X, Z); B(X, y, Z, "campfire", { extinguished: true }); for (const [i, j] of [[2, 1], [-2, -1]]) B(X + i, h(X + i, Z + j), Z + j, "spruce_slab", { "minecraft:vertical_half": "bottom" }); }
  { const x = X - 5, z = Z - 7, y = h(x, z); for (let q = 0; q < 7; q++) B(x, y + q, z, "spruce_fence"); for (let i = 1; i < 4; i++) for (let q = 5; q < 7; q++) B(x + i, y + q, z, "red_wool"); B(x, y + 7, z, "lantern", { hanging: false }); }
  camps[k] = { x: X, y: h(X, Z), z: Z, e: 0, n: HOMMES, c: coffre }; garder();
}
async function fonder(a, b) {
  const k = a + "," + b; chantier = true;
  try {
    const dim = monde(MONDE), sp = quiet(() => world.getDefaultSpawnLocation());
    for (let i = 0; i < 6; i++) { const q = prevu(a, b, i); if (sp && Math.hypot(sp.x - q.x, sp.z - q.z) < 110) continue; if (!(await charger("arsenal_camp", q.x, q.z, 20))) return; if (camps[k] !== undefined) return; if (convient(dim, q.x, q.z, 14, 5) !== undefined) { batir(dim, q.x, q.z, k); return; } relacher("arsenal_camp"); await system.waitTicks(10); }
    camps[k] = 0; garder(); for (const [id, g] of guides) if (g.k === k) { const p = gens().find((o) => o.id === id); if (p) { finGuide(p); dire(p, EN ? "§7No camp there after all: the ground is not suitable. Ask for another one" : "§7Finalement, pas de camp là-bas : le terrain ne s'y prête pas. Demande-en un autre"); } }
  } finally { relacher("arsenal_camp"); chantier = false; }
}
/** Le butin : utile tout de suite, et parfois une belle arme @param {number} f valeur, 1 pour un camp */
export function butin(f = 1) {
  const n = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), it = (t, q) => quiet(() => new ItemStack("arsenal:" + t, Math.max(1, Math.round(q)))), l = [it("piece", n(8, 16) * f), it("balle_556", 64), it("carburant", n(4, 10)), it("trousse", n(1, 3))], sac = [["grenade", 4, 8], ["roquette", 3, 6], ["c4", 2, 4], ["balle_lourde", 40, 64], ["balle_sniper", 16, 32], ["grenade_fumigene", 2, 5], ["mine", 2, 5], ["intercepteur", 2, 4], ["m_explosif", 1, 1]];
  for (let i = 0; i < 3; i++) { const [q] = sac.splice(n(0, sac.length - 1), 1); l.push(it(q[0], n(Number(q[1]), Number(q[2])))); }
  if (Math.random() < 0.35 * f) { const a = ["pistolet", "smg", "fusil_assaut", "pompe_auto", "dmr", "sniper", "mitrailleuse"][n(0, 6)], x = it(a, 1); if (x) l.push(quiet(() => dress(x, { o: 0, c: 0, a: 0, m: 0, b: 0, r: Math.random() < 0.25 ? 3 : n(1, 2), p: n(0, 4) })) ?? x); }
  return l.filter(Boolean);
}
function prime(l, n) { for (const p of l) { bougerSolde(p.id, n); dire(p, (EN ? "§aReward: §e+" : "§aRécompense : §e+") + montant(n)); } }
function camPris(k) {
  const C = camps[k], dim = monde(MONDE); garnisons.delete(k); C.e = 1; C.n = 0; C.t = Date.now(); garder(); const la = gens().filter((p) => actif(p) && flat(p.location, C) < 70);
  quiet(() => { const c = dim.getBlock(C.c)?.getComponent("minecraft:inventory")?.container; if (c) for (const i of butin(1)) c.addItem(i); }); sound(dim, "fin_alerte", C, 3); for (const p of la) hud(p, EN ? "§aCamp captured! §fThe chest under the brown tent is open" : "§aCamp pris ! §fLe coffre, sous la tente brune, est ouvert", 90); prime(la.filter((p) => !creative(p)), 200);
  for (const P of new Set(la.map((p) => paysDe(p.id)).filter(Boolean))) { marquer(P, "camp"); avancer(P, "camp"); } for (let i = 0; i < 6; i++) fx(dim, "voyant", { x: C.c.x + 0.5, y: C.c.y + 1.5 + i * 0.6, z: C.c.z + 0.5 });
}
const estCoffre = (l) => { for (const k in camps) { const C = camps[k]; if (C && !C.e && C.c && C.c.x === l.x && C.c.y === l.y && C.c.z === l.z) return C; } return undefined; };
const verrou = (ev, l) => { const C = estCoffre(l); if (!C || creative(ev.player)) return; ev.cancel = true; const p = ev.player, n = C.n; system.run(() => { own(p, "clic"); hud(p, EN ? `§6Locked: take out the guards first §7(${n} left)` : `§6Verrouillé : élimine d'abord les gardes §7(${n} restant${n > 1 ? "s" : ""})`, 50); }); };
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { if (/chest$/.test(ev.block.typeId)) verrou(ev, ev.block.location); });
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (/chest$/.test(ev.block.typeId)) verrou(ev, ev.block.location); });
boucle(() => {
  if (!pret || !libre() || world_("camps") === false) { if (garnisons.size) for (const [k, g] of [...garnisons]) { oublierGroupe(g); garnisons.delete(k); } return; } const L = gens().filter(actif);
  for (const [k, g] of [...garnisons]) { const C = camps[k]; if (!C) { garnisons.delete(k); continue; } const n = avec(LIBRE.camp, () => debout(g).length); if (n !== C.n) { C.n = n; if (!n) { camPris(k); continue; } garder(); } if (!L.some((p) => flat(p.location, C) < 150)) { oublierGroupe(g); garnisons.delete(k); } }
  for (const p of L) for (const q of autour(p, 1).slice(0, 3)) {
    if (q.d > 150) break; if (q.neuf) { if (!chantier) { const [a, b] = q.k.split(",").map(Number); fonder(a, b).catch(() => { chantier = false; }); } continue; }
    const C = camps[q.k]; if (C.e && Date.now() - C.t > RETOUR && !L.some((o) => flat(o.location, C) < 110)) { C.e = 0; C.n = HOMMES; garder(); } if (C.e || garnisons.has(q.k) || q.d > 100 || C.n <= 0) continue;
    avec(LIBRE.camp, () => { const g = groupe(2, C.x, C.z, Math.max(0, C.n - 1), { k: "garde", x: C.x, z: C.z, r: 9 }), i = g[0]?.g ?? (LIBRE.camp.grp = LIBRE.camp.grp + 1); soldat(2, C.x + 1, C.z - 3, { k: "garde", x: C.x, z: C.z - 3, r: 4 }, { g: i, n: EN ? "Camp leader" : "Chef du camp", pv: 64, gros: 1 }); garnisons.set(q.k, i); });
  }
}, 40);

// ===================== ÉVÉNEMENTS =====================
/** @type {any} */
let E; let prochain = 0;
const RYTHME = [0, [50, 70], [22, 34]];
const NOMS = () => (EN ? { largage: "Supply drop", convoi: "Stranded convoy", zone: "Zone to hold" } : { largage: "Largage", convoi: "Convoi en panne", zone: "Zone à tenir" });
export const evenementEnCours = () => (E ? { k: E.k, n: NOMS()[E.k], x: E.x, z: E.z, reste: Math.max(0, Math.round((E.fin - system.currentTick) / 1200)) } : undefined);
const tousLes = (f) => { for (const p of gens()) if (actif(p)) f(p); };
export async function lancerEvenement(k = undefined, cible = undefined) {
  if (E || chantier || !libre()) return false; const L = gens().filter((p) => actif(p) && (cible ? p === cible : true)); if (!L.length) return false; const p = L[Math.floor(Math.random() * L.length)], a = Math.random() * 6.283, X = Math.round(p.location.x + Math.cos(a) * 125), Z = Math.round(p.location.z + Math.sin(a) * 125), dim = monde(MONDE); k ??= ["largage", "convoi", "zone"][Math.floor(Math.random() * 3)]; chantier = true;
  try {
    if (!(await charger("arsenal_evt", X, Z, 32))) return false; let q; for (let i = 0; i < 24 && !q; i++) { const x = X + Math.round((Math.random() - 0.5) * 44), z = Z + Math.round((Math.random() - 0.5) * 44), y = convient(dim, x, z, 6, 3); if (y !== undefined) q = { x, y, z }; } if (!q || E) { relacher("arsenal_evt"); return false; }
    E = { k, ...q, t: 0, h: 0, fin: system.currentTick + 12000, vague: 0 }; const n = NOMS()[k];
    if (k === "largage") { E.alt = q.y + 70; E.e = visual(dim, "arsenal:largage", { x: q.x + 0.5, y: E.alt, z: q.z + 0.5 }); sound(dim, "jet_loin", q, 6); }
    if (k === "convoi") { E.e = visual(dim, "arsenal:convoi", { x: q.x + 0.5, y: q.y, z: q.z + 0.5 }); quiet(() => { E.e.setProperty("arsenal:roule", 0); E.e.setRotation({ x: 0, y: Math.random() * 360 - 180 }); }); }
    if (k !== "zone") avec(LIBRE.camp, () => { const g = groupe(2, q.x, q.z, k === "convoi" ? 6 : 4, { k: "garde", x: q.x, z: q.z, r: 7 }); E.g = g[0]?.g; });
    const d = { largage: EN ? "a crate is coming down, soldiers are on their way" : "une caisse descend, des soldats sont en route", convoi: EN ? "a truck full of supplies, and its escort" : "un camion plein de matériel, et son escorte", zone: EN ? "hold the circle for 90 seconds against the waves" : "tiens le cercle 90 secondes contre les vagues" }[k];
    tousLes((o) => { dire(o, EN ? `§e${n}§f, ${Math.round(flat(o.location, q))} m away (x ${q.x}, z ${q.z}): ${d}. §7/pays, Missions to be guided there` : `§e${n}§f à ${Math.round(flat(o.location, q))} m (x ${q.x}, z ${q.z}) : ${d}. §7/pays, onglet Missions pour s'y faire guider`); own(o, "menu_ok", 0.7); }); return true;
  } finally { chantier = false; }
}
function finEvenement(gagnants, raison) {
  const X = E; if (!X) return; E = undefined; if (X.e) drop(X.e); relacher("arsenal_evt"); if (X.g !== undefined) { const g = X.g; system.runTimeout(() => oublierGroupe(g), gagnants ? 400 : 10); } for (const [id, g] of guides) if (g.k === "evt") { const p = gens().find((o) => o.id === id); if (p) finGuide(p); }
  const n = NOMS()[X.k]; if (!gagnants?.length) { if (raison) tousLes((p) => { if (flat(p.location, X) < 300) dire(p, `§7${n} : ${raison}`); }); return; }
  const dim = monde(MONDE), l = butin(X.k === "convoi" ? 1.5 : 1.2); l.forEach((i, j) => system.runTimeout(() => quiet(() => { const e = dim.spawnItem(i, { x: X.x + 0.5, y: X.y + 1.2, z: X.z + 0.5 }); e?.applyImpulse({ x: Math.cos(j) * 0.12, y: 0.22, z: Math.sin(j) * 0.12 }); }), j * 2)); prime(gagnants, X.k === "zone" ? 500 : 350); sound(dim, "fin_alerte", X, 3);
  const pays = [...new Set(gagnants.map((p) => paysDe(p.id)).filter(Boolean))]; for (const P of pays) { marquer(P, "evenement"); avancer(P, "evenement"); } tousLes((p) => dire(p, EN ? `§e${n}§f won by ${gagnants.map((q) => q.name).join(", ")}` : `§e${n}§f remporté par ${gagnants.map((q) => q.name).join(", ")}`));
}
function vivreEvenement() {
  if (!E) return; const dim = monde(MONDE), now = system.currentTick; E.t += 2; if (!libre()) return finEvenement(undefined, ""); if (now > E.fin) return finEvenement(undefined, EN ? "nobody came, it's over" : "personne n'est venu, c'est fini");
  if (E.k === "largage" && E.alt > E.y) { E.alt = Math.max(E.y, E.alt - 0.6); quiet(() => { E.e?.clearVelocity(); E.e?.teleport({ x: E.x + 0.5, y: E.alt, z: E.z + 0.5 }); }); if (E.alt <= E.y) { quiet(() => E.e?.setProperty("arsenal:chute", 0)); sound(dim, "crash", E, 3); for (let i = 0; i < 14; i++) fx(dim, "onde_sol", { x: E.x + 0.5, y: E.y + 0.2, z: E.z + 0.5 }, { direction: { x: Math.cos(i * 0.45), y: 0.1, z: Math.sin(i * 0.45) } }); } return; }
  if (E.t % 10) return; const R = E.k === "zone" ? 8 : E.k === "convoi" ? 5 : 3, on = gens().filter((p) => actif(p) && !creative(p) && flat(p.location, { x: E.x + 0.5, z: E.z + 0.5 }) < R && Math.abs(p.location.y - E.y) < 8 && !/spectator/i.test(String(quiet(() => p.getGameMode()))));
  if (E.t % 20 === 0) { if (E.k === "zone") for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, x = E.x + 0.5 + Math.cos(a) * R, z = E.z + 0.5 + Math.sin(a) * R; quiet(() => fx(dim, "voyant", { x, y: (sol(dim, x, z)?.y ?? E.y) + 1.4, z })); } else for (let i = 0; i < 7; i++) fx(dim, "voyant", { x: E.x + 0.5, y: E.y + 4 + i * 2, z: E.z + 0.5 }); }
  const barre = (k) => `§a${"|".repeat(Math.round(k * 20))}§8${"|".repeat(20 - Math.round(k * 20))}`; if (!on.length) { if (E.k !== "zone") E.h = Math.max(0, E.h - 1); return; }
  if (E.k === "zone") {
    E.h += 0.5; if ((E.vague === 0 && E.h > 6) || (E.vague === 1 && E.h > 32) || (E.vague === 2 && E.h > 60)) { E.vague++; const a = Math.random() * 6.283, x = E.x + Math.cos(a) * 27, z = E.z + Math.sin(a) * 27; avec(LIBRE.camp, () => { const g = groupe(2, x, z, 2 + E.vague, { k: "assaut", x: E.x, z: E.z }, E.g === undefined ? {} : { g: E.g }); E.g ??= g[0]?.g; }); for (const p of on) { hud(p, EN ? `§cWave ${E.vague}!` : `§cVague ${E.vague} !`, 36); own(p, "alarme_combat", 0.4); } }
    for (const p of on) hud(p, `${EN ? "§fHold on" : "§fTiens bon"}  ${barre(E.h / 90)}  §f${Math.max(0, Math.ceil(90 - E.h))} s`); if (E.h >= 90) finEvenement(on, ""); return;
  }
  const n = E.g === undefined ? 0 : avec(LIBRE.camp, () => debout(E.g).length); if (n) { for (const p of on) hud(p, EN ? `§6Clear the area first §7(${n} soldiers left)` : `§6Dégage d'abord la zone §7(${n} soldat${n > 1 ? "s" : ""} restant${n > 1 ? "s" : ""})`); return; }
  E.h++; for (const p of on) { hud(p, `${EN ? "§fOpening" : "§fOuverture"}  ${barre(E.h / 6)}`); own(p, "clic", 0.4); } if (E.h >= 6) finEvenement(on, "");
}
boucle(() => { quiet(vivreEvenement); vivreLibres(); }, 2);
boucle(() => {
  const r = RYTHME[Number(world_("evenements"))]; if (!r || !libre()) return; const now = system.currentTick; if (!prochain) prochain = now + 9600 + Math.random() * 4800; if (now < prochain || E || !gens().some((p) => actif(p) && !creative(p))) return;
  prochain = now + (r[0] + Math.random() * (r[1] - r[0])) * 1200; lancerEvenement().then((ok) => { if (!ok) prochain = system.currentTick + 1200; }).catch(() => { chantier = false; });
}, 100);
export function allerCamp(p) { const c = campProche(p); if (!c) return false; guider(p, c.x, c.z, EN ? "Enemy camp" : "Camp ennemi", 20); const g = guides.get(p.id); if (g) g.k = c.k; return true; }
export function allerEvenement(p) { if (!E) return false; guider(p, E.x, E.z, NOMS()[E.k], 12); const g = guides.get(p.id); if (g) g.k = "evt"; return true; }
world.beforeEvents.playerLeave.subscribe(({ player }) => { guides.delete(player.id); });
