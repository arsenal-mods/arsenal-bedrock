import { boucles, noter as signaler } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, BlockPermutation } from "@minecraft/server";
import { gens, quiet, hud, fx, monde } from "./main.js";
import { jeu } from "./equipes.js";
import { fortEn } from "./forts.js";
const boucle = boucles("cratere");

// ===================== CRATÈRES D'UNE BATAILLE =====================
// Chaque bloc soufflé hors des bases est noté avant de disparaître, et remis en place à la fin. La liste survit à la fermeture du monde.
const CLE = "arsenal:crat", PAGE = 27000, PAGES = 60, LOT = 220, COULE = /(^|_)sand$|gravel|concrete_powder/;
/** @type {string[]} */
let palette = [];
/** @type {Map<string, number>} */
let rang = new Map();
/** @type {Set<string>} */
let notes = new Set();
let page = "", n = 0, sale = false, chantier = false;
const lire = (k) => quiet(() => world.getDynamicProperty(CLE + k)), ecrire = (k, v) => quiet(() => world.setDynamicProperty(CLE + k, v));
export const enReparation = () => chantier;
function noter(b) {
  const l = b.location, c = `${l.x},${l.y},${l.z}`; if (notes.has(c) || n >= PAGES) return; const t = b.typeId; if (t === "minecraft:air" || t.startsWith("arsenal:") || t === "minecraft:fire" || fortEn(jeu.b.d, l, 1)) return;
  const e = quiet(() => b.permutation.getAllStates()) ?? {}, k = t + "|" + JSON.stringify(e); let i = rang.get(k); if (i === undefined) { if (palette.length > 900) return; i = palette.length; palette.push(k); rang.set(k, i); }
  notes.add(c); page += `${l.x.toString(36)},${l.y.toString(36)},${l.z.toString(36)},${i.toString(36)};`; sale = true; if (page.length > PAGE) tourner();
}
/** Pages pleines : écrites un peu plus tard, car rien ne peut s'enregistrer pendant une explosion */
/** @type {[number, string][]} */
let pleines = [];
function tourner() { pleines.push([n, page]); n++; page = ""; }
function poser() { for (const [i, t] of pleines) ecrire("_" + i, t); pleines = []; if (page) ecrire("_" + n, page); ecrire("_n", n + (page ? 1 : 0)); ecrire("_p", JSON.stringify(palette)); sale = false; }
world.beforeEvents.explosion.subscribe((ev) => {
  if (!jeu.b || jeu.b.d !== ev.dimension.id) return; const l = quiet(() => ev.getImpactedBlocks()); if (!l?.length) return;
  quiet(() => { for (const b of l) { noter(b); let h = b; for (let k = 0; k < 8; k++) { const u = quiet(() => h.above()); if (!u || !COULE.test(u.typeId)) break; noter(u); h = u; } } }); // le sable et le gravier au-dessus tomberaient dans le trou
});
boucle(() => { if (sale && !chantier) poser(); }, 100);
/** Lance la remise en état ; sans effet s'il n'y a rien à reboucher */
export function combler() {
  if (chantier) return; if (sale) poser(); const total = Number(lire("_n") ?? 0); if (!total) return; ecrire("_fin", true); chantier = true;
  const g = remettre(total), h = boucle(() => { let r; try { r = g.next(); } catch (e) { signaler(e); r = { done: true }; } if (r.done) { system.clearRun(h); vider(total); } }, 1);
}
function vider(total) { for (let i = 0; i < total; i++) ecrire("_" + i, undefined); for (const k of ["_n", "_p", "_fin", "_d"]) ecrire(k, undefined); palette = []; rang = new Map(); notes = new Set(); page = ""; n = 0; sale = false; chantier = false; quiet(() => world.tickingAreaManager.removeTickingArea("crateres")); }
function* remettre(total) {
  const dim = monde(String(lire("_d") ?? "minecraft:overworld")), P = JSON.parse(String(lire("_p") ?? "[]")), perms = new Map(), vus = new Set(), carres = new Map(); let faits = 0;
  for (let i = 0; i < total; i++) { for (const s of String(lire("_" + i) ?? "").split(";")) { if (!s) continue; const [x, y, z, k] = s.split(",").map((v) => parseInt(v, 36)), c = `${x},${y},${z}`; if (vus.has(c)) continue; vus.add(c); const q = `${Math.floor(x / 48)},${Math.floor(z / 48)}`; (carres.get(q) ?? carres.set(q, []).get(q)).push([x, y, z, k]); } yield; }
  const perm = (k) => { if (!perms.has(k)) { const s = P[k] ?? "minecraft:dirt|{}", i = s.indexOf("|"); perms.set(k, quiet(() => BlockPermutation.resolve(s.slice(0, i), JSON.parse(s.slice(i + 1)))) ?? quiet(() => BlockPermutation.resolve(s.slice(0, i)))); } return perms.get(k); };
  const pres = gens().filter((p) => p.dimension.id === dim.id); for (const p of pres) hud(p, (EN ? "§6The craters are filling in..." : "§6Les cratères se rebouchent..."), 60);
  for (const [q, l] of carres) {
    const [cx, cz] = q.split(",").map(Number); quiet(() => world.tickingAreaManager.removeTickingArea("crateres")); quiet(() => { world.tickingAreaManager.createTickingArea("crateres", { dimension: dim, from: { x: cx * 48, y: 0, z: cz * 48 }, to: { x: cx * 48 + 47, y: 0, z: cz * 48 + 47 } }).catch((e) => signaler(e)); });
    for (let k = 0; k < 200 && ![[0, 0], [47, 0], [0, 47], [47, 47], [24, 24]].every(([a, b]) => quiet(() => dim.getBlock({ x: cx * 48 + a, y: 64, z: cz * 48 + b }))); k++) yield;
    l.sort((a, b) => a[1] - b[1]); let k = 0; for (const [x, y, z, i] of l) {
      const b = quiet(() => dim.getBlock({ x, y, z })), t = quiet(() => b?.typeId) ?? ""; if (b && (b.isAir || b.isLiquid || t === "minecraft:fire" || COULE.test(t)) && !fortEn(dim.id, { x, y, z }, 0) && !gens().some((p) => p.dimension.id === dim.id && Math.abs(p.location.x - x - 0.5) < 0.9 && Math.abs(p.location.z - z - 0.5) < 0.9 && y > p.location.y - 0.9 && y < p.location.y + 1.9)) { const v = perm(i); if (v) { quiet(() => b.setPermutation(v)); if (++faits % 60 === 0) fx(dim, "exp_poussiere", { x: x + 0.5, y: y + 0.5, z: z + 0.5 }, { taille: 0.4 }); } }
      if (++k % LOT === 0) yield;
    } yield;
  }
  for (const p of gens()) if (p.dimension.id === dim.id && faits) hud(p, (EN ? `§aTerrain restored §8- ${faits} blocks` : `§aTerrain remis en état §8- ${faits} blocs`), 70);
}
/** Au début d'une bataille : le monde où l'on note */
export const ouvrirCarnet = (d) => { ecrire("_d", d); };
system.runTimeout(() => { // monde rouvert : la suite de la liste, ou la fin de la remise en état
  const total = Number(lire("_n") ?? 0); if (!total) return; if (lire("_fin") || !jeu.b) { combler(); return; } palette = JSON.parse(String(lire("_p") ?? "[]")); rang = new Map(palette.map((k, i) => [k, i])); n = total;
}, 60);

