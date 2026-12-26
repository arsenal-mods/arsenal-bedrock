import { world, system, BlockVolume } from "@minecraft/server";
import { fx, own, quiet, rnd, sound, monde } from "./main.js";
import { at, local, pt, vie } from "./forts.js";
import { cle, grille, REACTEUR, tour } from "./etages.js";
import { coeur } from "./reacteur.js";
import { alim } from "./courant.js";
import { dedans, zones } from "./zones.js";
import { PLANS } from "./plans.js";

// ===================== LA VRAIE EAU =====================
// L'eau d'une base est celle du jeu : une source au plafond qui tombe, coule, s'étale, passe les portes ouvertes et descend l'escalier.
// Le niveau d'un étage décide seulement jusqu'où les sources avancent ; le jeu fait le reste.
const EAU = "minecraft:water", MOUILLE = [EAU, "minecraft:flowing_water"], LIQUIDES = [...MOUILLE, "minecraft:lava", "minecraft:flowing_lava", "minecraft:seagrass", "minecraft:kelp", "minecraft:bubble_column"];
const liquide = (b) => !!b && /^minecraft:(flowing_)?water$/.test(b.typeId), source = (b) => b?.typeId === EAU && (Number(quiet(() => b.permutation.getState("liquid_depth")) ?? 0) === 0);
/** Remplace, dans un volume quelconque, certains blocs par un autre ; renvoie combien ont changé */
function changer(dim, a, b, en, types) {
  const V = new BlockVolume(a, b), o = (l) => ({ blockFilter: { includeTypes: l }, ignoreChunkBoundErrors: true }); let r = quiet(() => dim.fillBlocks(V, en, o(types)));
  if (r === undefined) for (const t of types) { const q = quiet(() => dim.fillBlocks(V, en, o([t]))); r ??= q; } // un nom de bloc inconnu dans une autre version du jeu ne doit pas tout arrêter
  return Number(quiet(() => r?.getCapacity?.()) ?? 0);
}

// ---- sous terre : aucune poche d'eau ne doit toucher la base
const MARGE = 4;
/** Bouche les nappes, les grottes noyées et la lave tout autour de la base, avant de creuser. dedans : on remet à neuf une base déjà construite */
export function* etancher(F, dim, deja) {
  const P = PLANS[F.t], R = P.R + MARGE, cote = 2 * R + 1, haut = Math.max(1, Math.floor(32000 / (cote * cote))); let n = 0;
  if (deja) { const [x0, x1, z0, z1] = tour(F) ? [-17, 17, -11, 11] : [-14, 14, -15, 9]; for (let y = P.bas; y <= -3; y += haut) { n += changer(dim, at(F, x0, y, z0), at(F, x1, Math.min(-3, y + haut - 1), z1), "minecraft:air", MOUILLE); yield; } }
  for (let y = P.bas - MARGE; y <= -2; y += haut) { const h = Math.min(-2, y + haut - 1), a = at(F, -R, y, -R), b = at(F, R, h, R); n += changer(dim, a, b, F.y + y < 0 ? "minecraft:deepslate" : "minecraft:stone", LIQUIDES); yield; yield; }
  return n;
}

// ---- dans un étage : l'eau avance par rangées, depuis la fuite
/** Jusqu'où vont les sources, couche par couche, selon le niveau de 0 à 100 */
const part = (v, k) => Math.max(0, Math.min(1, (v - [6, 50, 84][k]) / [40, 32, 14][k]));
/** Limites de la salle d'un étage, dans le plan */
const salle_ = (F, i) => (tour(F) ? [i < 4 ? -9 : -6, 16, -10, 10] : [-5, 5, -14, -8]);
/** Cases d'eau d'une couche, rangées par rangée : une rangée entière d'un mur à l'autre s'assèche sans que l'eau se recrée toute seule */
function rangs(F, i, k, x0) {
  const g = grille(F), [a, b, c, d] = salle_(F, i), y = zones(F)[i].s + 1 + k, l = [];
  for (let x = a; x <= b; x++) { const r = []; for (let z = c; z <= d; z++) if (g.get(cle(x, y, z)) === "A") r.push([x, y, z]); if (r.length) l.push(r); }
  return l.sort((p, q) => Math.abs(p[0][0] - x0) - Math.abs(q[0][0] - x0));
}
/** Où la conduite a crevé, au plafond de l'étage */
export const bec = (F, i, o) => { const E = zones(F)[i], g = grille(F), y = E.s + (tour(F) ? E.h : 6); for (let h = y; h > E.s + 2; h--) if (g.get(cle(o.x, h, o.z)) === "A") return [o.x, h, o.z]; return [o.x, E.s + 3, o.z]; };
/** Retire toute l'eau d'un étage, escalier compris */
export function secher(F, dim, i) { const T = tour(F), s = zones(F)[i].s, h = T ? zones(F)[i].h : 7; return changer(dim, at(F, T ? -17 : -14, s + 1, T ? -11 : -15), at(F, T ? 17 : 14, s + h, T ? 11 : 9), "minecraft:air", MOUILLE); }
/** Met les vraies sources d'eau au niveau voulu ; une fois par seconde */
export function couler(F, L, dim) {
  const N = (L.onde ??= {}), Z = new Set([...Object.keys(F.ino ?? {}), ...Object.keys(N), ...Object.keys(F.fui ?? {})].map(Number));
  for (const i of Z) {
    const v = F.ino?.[i] ?? 0, fuite = F.fui?.[i], x0 = fuite?.x ?? F.inx?.[i] ?? (tour(F) ? (i === REACTEUR ? 5 : -6) : 0); if (fuite) (F.inx ??= {})[i] = fuite.x;
    const M = (N[i] ??= { n: undefined, x: x0, r: [0, 1, 2].map((k) => rangs(F, i, k, x0)) });
    if (M.x !== x0 && v < 6) { M.x = x0; M.r = [0, 1, 2].map((k) => rangs(F, i, k, x0)); }
    if (!M.n) { M.n = [0, 0, 0]; if (!F.cas) secher(F, dim, i); } // monde rouvert : on repart d'un étage sec, il se remplit aussitôt
    for (let k = 0; k < 3; k++) {
      const but = Math.round(part(v, k) * M.r[k].length); let pas = Math.abs(but - M.n[k]) > 6 ? 5 : 2;
      while (pas-- > 0 && M.n[k] !== but) {
        const monte = but > M.n[k], rang = M.r[k][monte ? M.n[k] : M.n[k] - 1]; let vu = true;
        for (const [x, y, z] of rang) quiet(() => { const b = dim.getBlock(at(F, x, y, z)); if (!b) { vu = false; return; } if (monte ? b.isAir || b.typeId === "minecraft:fire" || liquide(b) : liquide(b)) b.setType(monte ? EAU : "minecraft:air"); });
        if (!vu) break; M.n[k] += monte ? 1 : -1;
      }
    }
    // la conduite : une vraie source au plafond, tant que la fuite dure
    if (fuite) { const q = bec(F, i, fuite), l = at(F, q[0], q[1], q[2]); M.bec = q; quiet(() => { const b = dim.getBlock(l); if (b && (b.isAir || (liquide(b) && !source(b)))) b.setType(EAU); }); }
    else if (M.bec) { const [x, y, z] = M.bec; quiet(() => { const b = dim.getBlock(at(F, x, y, z)); if (liquide(b)) b.setType("minecraft:air"); }); M.bec = undefined; }
    if (v < 1 && !fuite) { M.fin = (M.fin ?? 0) + 1; if (M.fin === 4 || M.fin === 9) secher(F, dim, i); if (M.fin > 9) { delete N[i]; if (F.inx) delete F.inx[i]; } } else M.fin = 0; // deux coups de pompe pour les dernières flaques
  }
}
/** De l'eau du dehors est entrée par un trou : la pompe d'assèchement passe d'étage en étage */
export function assecher(F, L, dim, noter) {
  const coup = Math.max(L.touche ?? 0, L.coup ?? 0); if (coup !== L.sec_?.[0]) L.sec_ = [coup, 0]; if (L.sec_[1] > zones(F).length) return; // un tour complet sans une goutte : on attend le prochain impact
  if (!alim(F, "eau") || !(L.reste > 0 || L.trous || L.abime || F.et?.some((/** @type {any} */ e) => e.p))) return; const n = zones(F).length, i = (L.pompe = ((L.pompe ?? -1) + 1) % n); if ((F.ino?.[i] ?? 0) > 0 || F.fui?.[i] || L.onde?.[i]) return;
  const n_ = secher(F, dim, i); L.sec_[1] = n_ ? 0 : L.sec_[1] + 1; if (n_ > 12 && system.currentTick > (L.infil ?? 0)) { L.infil = system.currentTick + 1200; noter(i); }
}

// ---- le noyage du cœur : huit chutes d'eau tombent du plafond autour de lui
const CHUTES = [[3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2], [0, -3], [2, -2]];
/** Ouvre ou ferme les chutes au-dessus du cœur */
export function chutes(F, dim, on) {
  if (!!F.cas === on) return; const c = coeur(F), g = grille(F), Y = Math.floor(c.y - F.y) + (tour(F) ? 6 : 3); let vu = true;
  for (const [a, b] of CHUTES) quiet(() => { const l = { x: Math.floor(c.x) + a, y: F.y + Y, z: Math.floor(c.z) + b }, q = local(F, { x: l.x + 0.5, y: l.y + 0.1, z: l.z + 0.5 }); if (g.get(cle(Math.round(q.x), Math.round(q.y), Math.round(q.z))) !== "A") return; const B = dim.getBlock(l); if (!B) { vu = false; return; } if (on ? B.isAir || liquide(B) : liquide(B)) B.setType(on ? EAU : "minecraft:air"); });
  if (!vu) return; F.cas = on ? 1 : undefined; if (on) { sound(dim, "vapeur", c, 5, 0.6); quiet(() => dim.playSound("bucket.empty_water", c, { volume: 4, pitch: 0.5 })); }
}
/** Plus une goutte : fin de bataille, repli, remise à neuf */
export function toutSecher(F) { const dim = quiet(() => monde(F.d)), L = vie(F); if (!dim) return; F.cas = undefined; if (L) L.onde = {}; for (let i = 0; i < zones(F).length; i++) if (L) L.onde[i] = undefined; if (L) L.onde = {}; let k = 0; for (let i = 0; i < zones(F).length; i++) system.runTimeout(() => secher(F, dim, i), k++); }
/** Le bruit de l'eau et ses éclaboussures, pour ceux qui sont là */
export function clapoter(F, dim) {
  const l = dedans(F); for (const [k, o] of Object.entries(F.fui ?? {})) { const i = Number(k); if (!l.some((q) => q.i === i)) continue; const b = bec(F, i, o), w = pt(F, b[0], b[1], b[2]), s = pt(F, o.x, zones(F)[i].s + 1.1 + part(F.ino?.[i] ?? 0, 0) * 0.8, o.z);
    quiet(() => dim.playSound("liquid.water", s, { volume: 2.4, pitch: 0.9 })); for (let q = 0; q < 6; q++) system.runTimeout(() => { fx(dim, "eclaboussure", s, { direction: { x: rnd(0.8), y: 1, z: rnd(0.8) } }); if (q % 2) fx(dim, "purge", w, { direction: { x: rnd(0.5), y: -0.4, z: rnd(0.5) } }); }, q * 3); }
  for (const { p, i } of l) if ((F.ino?.[i] ?? 0) > 6 && quiet(() => p.isInWater)) own(p, "vapeur", 0.05, 0.5);
}
