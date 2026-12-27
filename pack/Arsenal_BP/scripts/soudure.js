import { boucles } from "./erreurs.js";
import { world, system, BlockPermutation } from "@minecraft/server";
import { fx, gens, norm, quiet, rnd, sound } from "./main.js";
const boucle = boucles("soudure");

// ===================== RÉPARATION SOUDÉE =====================
// Un bloc remis en place arrive brûlant, passe au rouge sombre, puis prend son aspect normal. Trois petits drones tournent autour du trou et soudent.
// Loin de tout joueur, le bloc est posé directement : personne n'est là pour le voir.
export const CHAUD = /^arsenal:bloc_(chaud|tiede)$/;
const VU = 44, MAX = 40, TIEDE = 8, FROID = 17;
/** @type {{ dim: any, l: any, v: any, t: number, k: number }[]} */
let chauds = [];
/** @type {Map<string, { dim: any, l: any[], t: number, i: number }>} */
const equipes = new Map();
const cle = (dim, l) => dim.id + l.x + "," + l.y + "," + l.z;
const temoin = (dim, l) => gens().find((p) => p.dimension.id === dim.id && Math.abs(p.location.y - l.y) < 24 && Math.hypot(p.location.x - l.x, p.location.z - l.z) < VU);
/** Pose le bloc v en l ; id : la base, dont les drones viennent travailler */
export function souder(id, dim, l, v) {
  const b = quiet(() => dim.getBlock(l)); if (!b || !v) return;
  if (!temoin(dim, l) || chauds.length >= MAX || /air|ladder|stair|slab|lantern/.test(v.type.id)) { quiet(() => b.setPermutation(v)); if (temoin(dim, l) && Math.random() < 0.3) fx(dim, "etincelles", { x: l.x + 0.5, y: l.y + 0.6, z: l.z + 0.5 }, { direction: { x: 0, y: 1, z: 0 } }); return; }
  if (!quiet(() => { b.setPermutation(BlockPermutation.resolve(/** @type {any} */ ("arsenal:bloc_chaud"))); return true; })) { quiet(() => b.setPermutation(v)); return; }
  chauds.push({ dim, l: { x: l.x, y: l.y, z: l.z }, v, t: system.currentTick + Math.floor(Math.random() * 6), k: 0 });
  const E = equipes.get(id) ?? { dim, l: [], t: 0, i: 0 }; E.t = system.currentTick; const j = E.i++ % 3, D = (E.l[j] ??= { e: undefined, p: undefined, but: undefined, c: undefined, k: j }); D.c = { x: l.x + 0.5, y: l.y + 0.5, z: l.z + 0.5 }; equipes.set(id, E);
}
/** Ces blocs sont-ils encore en train de refroidir ? */
export const encours = (dim, l) => chauds.some((c) => c.l.x === l.x && c.l.y === l.y && c.l.z === l.z && c.dim.id === dim.id);
function refroidir(now) {
  chauds = chauds.filter((c) => {
    const age = now - c.t; if (age < TIEDE) return true; const b = quiet(() => c.dim.getBlock(c.l)); if (!b) return age < 400; if (!CHAUD.test(b.typeId)) return false;
    if (age >= FROID) { quiet(() => b.setPermutation(c.v)); return false; }
    if (!c.k) { c.k = 1; quiet(() => b.setPermutation(BlockPermutation.resolve(/** @type {any} */ ("arsenal:bloc_tiede")))); } return true;
  });
}
function voler(id, E, now) {
  const fini = now - E.t > 50;
  for (const D of E.l) {
    if (!D?.c) continue; const p = temoin(E.dim, D.c);
    if (!D.e?.isValid) { if (fini || !p) continue; const s = norm({ x: p.location.x - D.c.x, y: 0, z: p.location.z - D.c.z }); D.p = { x: D.c.x + s.x * 4, y: D.c.y + 2.6 + D.k * 0.5, z: D.c.z + s.z * 4 }; D.e = quiet(() => E.dim.spawnEntity("arsenal:soudeur", D.p)); if (!D.e) continue; sound(E.dim, "fpv_decollage", D.p, 0.6, 1.2); }
    const s = p ? norm({ x: p.location.x - D.c.x, y: 0, z: p.location.z - D.c.z }) : { x: 1, y: 0, z: 0 }, w = { x: -s.z, z: s.x }, k = D.k - 1;
    const but = fini ? { x: D.p.x, y: D.p.y + 6, z: D.p.z } : { x: D.c.x + s.x * 2 + w.x * k * 0.9, y: D.c.y + 0.6 + Math.sin(now * 0.2 + D.k * 2) * 0.12, z: D.c.z + s.z * 2 + w.z * k * 0.9 };
    D.p = { x: D.p.x + (but.x - D.p.x) * 0.22, y: D.p.y + (but.y - D.p.y) * 0.22, z: D.p.z + (but.z - D.p.z) * 0.22 };
    if (!quiet(() => { D.e.teleport(D.p, { rotation: { x: 0, y: (Math.atan2(-(D.c.x - D.p.x), D.c.z - D.p.z) * 180) / Math.PI } }); return true; })) { D.e = undefined; continue; }
    if (fini || (now + D.k * 7) % 26 > 19) continue;
    if (now % 2 === D.k % 2) { fx(E.dim, "etincelles", D.c, { direction: { x: s.x + rnd(1), y: 0.5, z: s.z + rnd(1) } }); fx(E.dim, "lueur", { x: D.c.x + s.x * 0.5, y: D.c.y, z: D.c.z + s.z * 0.5 }, { taille: 0.8 + Math.random() * 0.6 }); }
    if (now % 6 === D.k * 2) fx(E.dim, "vapeur", D.c, { direction: { x: s.x * 0.4 + rnd(0.5), y: 1, z: s.z * 0.4 + rnd(0.5) } });
    if (now % 9 === D.k * 3) sound(E.dim, D.k ? "etabli_visser" : "thermite", D.c, D.k ? 0.7 : 0.45, D.k ? 0.8 + Math.random() * 0.4 : 1.5);
  }
  if (now - E.t > 74) { for (const D of E.l) quiet(() => D?.e?.remove()); equipes.delete(id); }
}
boucle(() => { const now = system.currentTick; if (chauds.length) refroidir(now); for (const [id, E] of equipes) voler(id, E, now); }, 1);
/** Un drone oublié par une partie précédente disparaît */
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === "arsenal:soudeur" && ![...equipes.values()].some((E) => E.l.some((D) => D?.e?.id === entity.id))) entity.remove(); }), 4));
