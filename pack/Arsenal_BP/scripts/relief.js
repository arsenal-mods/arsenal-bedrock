import { system, world } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
import { gens, quiet, monde } from "./main.js";
import { MONDE } from "./territoire.js";
import { boucles } from "./erreurs.js";
// ===================== RELIEF DU MONDE =====================
// Ce que la carte des pays montre du terrain. Chaque chunk vu garde seize points : une couleur et une hauteur, relevées autour des joueurs.
// Rangé par régions de 16 x 16 chunks, une propriété du monde par région : seules celles qui ont changé sont réécrites.
const boucle = boucles("relief");
/** Couleurs du dessus des blocs, dans l'ordre où elles sont enregistrées : n'ajouter qu'à la fin @type {[RegExp, number[]][]} */
const TONS = [
  [/water|kelp|seagrass|bubble/, [58, 104, 176]], [/lava|magma/, [214, 92, 24]], [/snow|powder/, [238, 243, 247]], [/ice/, [150, 184, 236]],
  [/spruce_leaves|dark_oak_leaves|pale_oak_leaves/, [44, 78, 42]], [/cherry_leaves|pink_petals/, [226, 156, 184]], [/leaves|vine|azalea/, [58, 104, 40]], [/red_sand|terracotta|hardened_clay/, [178, 98, 48]],
  [/sand|end_stone/, [222, 208, 156]], [/gravel|clay|andesite/, [142, 140, 140]], [/podzol|mycelium|dirt|mud|root|farmland|path/, [128, 92, 60]], [/grass|moss|fern|flower|bush|lily/, [106, 156, 62]],
  [/log|wood|planks|oak|birch|spruce|jungle|acacia|mangrove|bamboo/, [150, 116, 70]], [/deepslate|basalt|blackstone|obsidian|coal/, [66, 66, 74]], [/stone|cobble|ore|granite|diorite|tuff|brick|concrete/, [124, 124, 124]],
  [/wheat|carrot|potato|beetroot|hay|melon|pumpkin/, [204, 180, 70]], [/glass|quartz|white|calcite/, [218, 218, 212]], [/^arsenal:/, [84, 90, 84]], [/./, [116, 128, 92]],
];
export const TON = TONS.map((t) => t[1]);
/** @type {Map<string, number>} */
const connus = new Map();
function ton(/** @type {string} */ id) { let n = connus.get(id); if (n === undefined) connus.set(id, (n = TONS.findIndex((t) => t[0].test(id)))); return n; }
const LARGE = 16, VIDE = "  ".repeat(16), MAX = 160, CLE = "arsenal:relief_";
/** clé de région → 256 chunks de 32 caractères @type {Map<string, { l: string[], sale: boolean, n: number }>} */
const regions = new Map();
const cleR = (cx, cz) => (cx >> 4) + "_" + (cz >> 4), rang = (cx, cz) => (cx & 15) + LARGE * (cz & 15);
/** @param {boolean} [creer] */
function region(cx, cz, creer) {
  const k = cleR(cx, cz); let R = regions.get(k); if (R) return R;
  const t = quiet(() => lireMonde(CLE + k)), l = Array(256).fill(VIDE); let n = 0;
  if (t?.length === 256 * 32) for (let i = 0; i < 256; i++) { l[i] = t.slice(i * 32, i * 32 + 32); if (l[i] !== VIDE) n++; } else if (!creer && !system.currentTick) return undefined;
  regions.set(k, (R = { l, sale: false, n })); return R;
}
/** Un chunk : 32 caractères, ou undefined s'il n'a jamais été vu */
export function vu(cx, cz) { const t = region(cx, cz)?.l[rang(cx, cz)]; return t && t !== VIDE ? t : undefined; }
/** Couleur (rang dans TON) et hauteur d'un quart de chunk, i et j de 0 à 3 */
export const couleurDe = (/** @type {string} */ t, i, j) => t.charCodeAt((j * 4 + i) * 2) - 48;
export const hauteurDe = (/** @type {string} */ t, i, j) => t.charCodeAt((j * 4 + i) * 2 + 1) - 100;
/** Relève un chunk ; vrai s'il est chargé et a changé, faux s'il est pareil, undefined s'il n'est pas chargé */
export function relever(dim, cx, cz) {
  let t = "";
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const q = { x: cx * 16 + i * 4 + 2, z: cz * 16 + j * 4 + 2 }; let b = quiet(() => dim.getTopmostBlock(q)); if (!b) return undefined;
    const h = quiet(() => b.above()); if (h && !h.isAir) b = h; // l'eau, la neige et les fleurs sont posées dessus
    t += String.fromCharCode(48 + ton(b.typeId), 100 + Math.max(-64, Math.min(320, b.location.y)));
  }
  const R = /** @type {any} */ (region(cx, cz, true)), k = rang(cx, cz); if (R.l[k] === t) return false; if (R.l[k] === VIDE) R.n++; R.l[k] = t; R.sale = true; return true;
}
// ---------- autour des joueurs, un peu à la fois
const RAYON = 7, ANNEAU = /** @type {number[][]} */ ([]); for (let x = -RAYON; x <= RAYON; x++) for (let z = -RAYON; z <= RAYON; z++) ANNEAU.push([x, z]); ANNEAU.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
/** @type {Map<string, { k: string, i: number }>} */
const tours = new Map();
boucle(() => {
  for (const p of gens()) {
    if (p.dimension.id !== MONDE) continue; const cx = Math.floor(p.location.x) >> 4, cz = Math.floor(p.location.z) >> 4, k = cx + "," + cz; let T = tours.get(p.id);
    if (!T || T.k !== k) tours.set(p.id, (T = { k, i: 0 }));
    for (let n = 0; T.i < ANNEAU.length && n < 40; n++) { const [x, z] = ANNEAU[T.i++]; if (vu(cx + x, cz + z)) continue; if (relever(p.dimension, cx + x, cz + z) !== undefined) break; }
    if (T.i >= ANNEAU.length && system.currentTick % 600 < 6) T.i = 0; // des chunks se sont chargés depuis
  }
}, 6);
// ce qui bouge sous les pieds se remet à jour
boucle(() => { for (const p of gens()) if (p.dimension.id === MONDE) relever(p.dimension, Math.floor(p.location.x) >> 4, Math.floor(p.location.z) >> 4); }, 100);
let ecrites = /** @type {string[] | undefined} */ (undefined);
boucle(() => {
  ecrites ??= quiet(() => JSON.parse(lireMonde(CLE + "liste") ?? "[]")) ?? [];
  for (const [k, R] of regions) {
    if (!R.sale) continue; R.sale = false; if (!ecrites.includes(k)) { if (ecrites.length >= MAX) continue; ecrites.push(k); garderMonde(CLE + "liste", JSON.stringify(ecrites)); }
    garderMonde(CLE + k, R.l.join("")); return; // une région à la fois
  }
}, 80);
world.afterEvents.playerLeave.subscribe(({ playerId }) => { tours.delete(playerId); });
/** Va chercher un carré de chunks jamais visités : ils se chargent le temps d'être relevés @type {{ id: string, l: number[][], fin: number } | undefined} */
let visite;
export const enVisite = () => !!visite;
export function visiter(cx, cz, c = 5) {
  if (visite) return false; const id = "arsenal_relief", dim = monde(MONDE), z = { dimension: dim, from: { x: cx * 16, y: 0, z: cz * 16 }, to: { x: (cx + c) * 16 - 1, y: 0, z: (cz + c) * 16 - 1 } };
  if (!quiet(() => world.tickingAreaManager.hasCapacity(z)) || world.tickingAreaManager.maxChunkCount - world.tickingAreaManager.chunkCount < 120) return false; // les missiles et les batailles passent avant
  const l = []; for (let x = 0; x < c; x++) for (let y = 0; y < c; y++) l.push([cx + x, cz + y]); visite = { id, l, fin: system.currentTick + 200 };
  quiet(() => world.tickingAreaManager.createTickingArea(id, z).catch(() => { visite = undefined; })); return true;
}
/** Avance la visite ; renvoie les chunks relevés à ce tour */
export function avancer(n = 4) {
  const V = visite, dim = V && monde(MONDE), faits = /** @type {number[][]} */ ([]); if (!V) return faits;
  for (let k = 0; k < n && V.l.length; k++) { const q = /** @type {number[]} */ (V.l.shift()); if (relever(dim, q[0], q[1]) === undefined) { V.l.push(q); break; } faits.push(q); }
  if (!V.l.length || system.currentTick > V.fin) { visite = undefined; quiet(() => world.tickingAreaManager.removeTickingArea(V.id)); }
  return faits;
}
export function arreterVisite() { if (visite) { const id = visite.id; visite = undefined; quiet(() => world.tickingAreaManager.removeTickingArea(id)); } }
system.runTimeout(() => quiet(() => world.tickingAreaManager.removeTickingArea("arsenal_relief")), 40); // le monde s'est fermé pendant une visite
