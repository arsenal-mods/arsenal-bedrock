import { rayBloc } from "./rayons.js";
import { noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { add, gens, sub, mul, len, norm, quiet, sound, follow } from "./main.js";
import { flat, visual, drop } from "./missiles.js";

// ===================== TRAJECTOIRE CONTINUE =====================
// Chaque engin suit une seule courbe, du tube à l'impact. Très loin de tout joueur il accélère, sans jamais quitter la courbe.
const ARCS$ = () => ([(EN ? "Flat" : "Tendue"), (EN ? "Normal" : "Normale"), (EN ? "High" : "Haute")]);
export let ARCS = ARCS$(); bilingue(ARCS$, () => ARCS, (v) => { ARCS = v; });
const ARCS_M$ = () => ([...ARCS, (EN ? "Low-level" : "Rasante"), (EN ? "From the side" : "Par le côté")]);
export let ARCS_M = ARCS_M$(); bilingue(ARCS_M$, () => ARCS_M, (v) => { ARCS_M = v; });
/** Angle de départ des roquettes, en degrés */
export const PITCH = [27, 43, 62];
/** Rien de ce qui vole ne s'arrête dans un filet */
const FILET = ["arsenal:filet"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WARP = 42, SEE = 300, SEG = 80;
/** Courbe lisse (B-spline cubique) : elle part dans l'axe des deux premiers points et arrive dans l'axe des deux derniers. Quatre points redonnent l'ancienne courbe */
const noeud = (n, i) => (i < 4 ? 0 : i >= n ? 1 : (i - 3) / (n - 3));
function base(n, u) { const s = Math.min(n - 4, Math.floor(u * (n - 3))) + 3, N = [1, 0, 0, 0], g = [0, 0, 0, 0], h = [0, 0, 0, 0]; for (let k = 1; k <= 3; k++) { g[k] = u - noeud(n, s + 1 - k); h[k] = noeud(n, s + k) - u; let r = 0; for (let q = 0; q < k; q++) { const w = N[q] / (h[q + 1] + g[k - q] || 1); N[q] = r + h[q + 1] * w; r = g[k - q] * w; } N[k] = r; } return { s, N }; }
const bez = (P, u) => { const { s, N } = base(P.length, Math.max(0, Math.min(1, u))), o = { x: 0, y: 0, z: 0 }; for (let k = 0; k < 4; k++) { const q = P[s - 3 + k]; o.x += N[k] * q.x; o.y += N[k] * q.y; o.z += N[k] * q.z; } return o; };
const slope = (P, u) => { const e = 0.0004, a = Math.max(0, Math.min(1 - e, u - e / 2)), p = bez(P, a), q = bez(P, a + e); return { x: (q.x - p.x) / e, y: (q.y - p.y) / e, z: (q.z - p.z) / e }; };

/** Manœuvres : amplitude de côté, de hauteur, rythme ; fin : seulement dans les derniers blocs */
const ESQ = { 9: { a: 3.2, h: 2, w: 0.3 }, 12: { a: 2, h: 0.5, w: 0.26, fin: 130 }, 15: { a: 4, h: 1, w: 0.34, fin: 130 }, 16: { a: 3, h: 1, w: 0.2 }, 18: { a: 6, h: 0.4, w: 0.24, fin: 210 } };

// ===================== LE VOL DE CHAQUE MISSILE =====================
// Chaque point : [part du chemin, hauteur, écart de côté, hauteur de référence : 0 le départ, 1 la cible]. Les formes suivent le vol réel, réduit à l'échelle du jeu.
// g : ce que la chute change à la vitesse (il ralentit en haut et accélère en plongeant)
/** Balistique : montée droite, bascule lente, grand arc, retour raide */
const arcs = (H) => [[0, 0], [0, H * 0.42], [0.08, H * 0.86], [0.3, H * 1.16], [0.6, H * 1.16], [0.88, H * 0.72], [1, 0]];
/** Balistique très haut : il retombe presque à la verticale */
const cloche = (H) => [[0, 0], [0, H * 0.45], [0.05, H * 0.9], [0.26, H * 1.18], [0.62, H * 1.18], [0.92, H * 0.95], [0.995, H * 0.5], [1, 0]];
/** Sur un tir court, un rebond ou une descente au ras du sol n'a pas la place : la courbe se simplifie */
const mele = (d, simple, vrai) => { const q = clamp((d - 65) / 165, 0, 1); return vrai.map((p, i) => [p[0], simple[i] + (p[1] - simple[i]) * q, (p[2] ?? 0) * q]); };
const VOLS = {
  5: { g: 0.75, f: (d) => cloche(clamp(d * 0.55, 60, 200)) }, // anti-bunker : il lui faut tomber droit
  7: { g: 0.7, f: (d) => arcs(clamp(d * 0.42, 48, 170)) },
  8: { g: 0.75, f: (d) => cloche(clamp(d * 0.7, 80, 230)) },
  9: { g: 0.5, f: (d) => { const H = clamp(d * 0.36, 48, 130); return [[0, 0], [0, H * 0.45], [0.07, H * 0.95], [0.24, H * 1.15], [0.5, H * 0.95], [0.74, H * 0.86], [0.93, H * 0.62], [1, 0]]; } },
  10: { g: 0.7, f: (d) => cloche(clamp(d * 0.62, 90, 210)) }, // la coiffe s'ouvre haut
  // Dague : arc aplati très haut, puis il bascule et tombe à pic
  11: { g: 0.8, fixe: true, f: (d) => { const H = clamp(d * 0.62, 78, 210); return [[0, 0], [0, H * 0.45], [0.1, H * 0.92], [0.36, H * 1.1], [0.72, H * 1.06], [0.955, H * 0.95], [0.998, H * 0.45], [1, 0]]; } },
  // Zircon : montée raide au propulseur, vol très haut en ondulant (il rebondit sur l'air), puis plongée en accélérant
  12: { g: 0.55, f: (d) => { const H = clamp(d * 0.5, 62, 175), s = 3 + d * 0.012; return mele(d, [0, 0.4, 0.8, 1.02, 1.08, 1.1, 1.08, 1.02, 0.86, 0.5, 0].map((k) => k * H), [[0, 0], [0, H * 0.4], [0.04, H * 0.82], [0.16, H * 1.16], [0.3, H * 0.86, s], [0.43, H * 1.1, -s], [0.56, H * 0.84, s], [0.69, H * 1.02, -s], [0.83, H * 0.86], [0.945, H * 0.5], [1, 0]]); } },
  // Noisetier : presque à la verticale à l'aller comme au retour
  13: { g: 0.8, fixe: true, f: (d) => { const H = clamp(d * 0.95, 130, 245); return [[0, 0], [0, H * 0.5], [0.03, H * 0.95], [0.22, H * 1.2], [0.62, H * 1.2], [0.95, H * 0.98], [1, H * 0.55], [1, 0]]; } },
  // SCALP : il descend très bas, suit le relief, puis remonte d'un coup devant la cible et pique
  14: { g: 0.15, bas: true, f: (d) => { if (d < 115) return [[0, 0], [0, 20], [0.06, 36], [0.3, 33], [0.6, 37], [0.87, 34], [0.99, 16], [1, 0]]; const n = (/** @type {number} */ x) => 1 - Math.min(x, d * (x / 110)) / d; const e = Math.min(1, n(92) / 0.36), h = clamp(d / 140, 0.62, 1), b = clamp((190 - d) * 0.17, 0, 19); return [[0, 0], [0, 20], [0.03 * e, 34], [0.1 * e, 30], [0.2 * e, 12 + b], [0.32 * e, 6 + b], [n(92), 6 + b], [n(68), 8 + b], [n(48), 40 * h], [n(27), 66 * h], [n(9), 58 * h], [n(2), 26 * h], [1, 0]]; } },
  // Iskander : arc tendu, jamais très haut, puis fin de course verticale
  15: { g: 0.7, f: (d) => { const H = clamp(d * 0.4, 54, 135); return [[0, 0], [0, H * 0.42], [0.09, H * 0.86], [0.3, H * 1.08], [0.58, H * 1.04], [0.84, H * 0.92], [0.965, H * 0.68], [0.998, H * 0.32], [1, 0]]; } },
  // Avangard : poussé très haut, il rentre, se redresse, puis plane en rebondissant et en changeant de cap
  16: { g: 0.5, f: (d) => { const H = clamp(d * 0.55, 78, 190), s = 6 + d * 0.05; return mele(d, [0, 0.48, 0.86, 1.02, 1.0, 0.95, 0.9, 0.84, 0.78, 0.7, 0.56, 0.24, 0].map((k) => k * H), [[0, 0], [0, H * 0.5], [0.05, H * 1.02], [0.18, H * 1.34], [0.33, H * 0.72], [0.42, H * 0.46, s], [0.53, H * 0.74, s], [0.63, H * 0.44, -s], [0.74, H * 0.62, -s], [0.85, H * 0.42, s * 0.4], [0.96, H * 0.4], [1, H * 0.12], [1, 0]]); } },
  // Sarmat : lourd, il monte longtemps tout droit, puis un arc immense
  17: { g: 0.8, fixe: true, f: (d) => { const H = clamp(d * 0.95, 140, 250); return [[0, 0], [0, H * 0.4], [0, H * 0.72], [0.08, H * 1.08], [0.32, H * 1.24], [0.64, H * 1.18], [0.92, H * 0.78], [1, 0]]; } },
  // BrahMos : il saute, se couche au-dessus du sol en une seconde, file au ras du relief et finit en virages
  18: { g: 0.05, bas: true, f: (d) => d < 115 ? [[0, 0], [0, 17], [0.05, 29], [0.2, 31], [0.45, 19], [0.7, 7], [0.9, 5], [1, 1]] : [[0, 0], [0, 18], [0.015, 32], [0.08, 37], [0.19, 20], [0.34, 5], [0.55, 4], [0.8, 4], [0.93, 5], [1, 1]] },
  // Dark Eagle : poussé très haut, il rentre et plane d'un trait, sans rebond, avant de piquer
  19: { g: 0.5, f: (d) => { const H = clamp(d * 0.55, 78, 190); return mele(d, [0, 0.48, 0.86, 1.02, 0.98, 0.92, 0.84, 0.76, 0.56, 0.22, 0].map((k) => k * H), [[0, 0], [0, H * 0.5], [0.05, H * 1.02], [0.19, H * 1.3], [0.35, H * 0.82], [0.5, H * 0.6], [0.7, H * 0.53], [0.87, H * 0.47], [0.965, H * 0.4], [0.998, H * 0.16], [1, 0]]); } },
  // M51 : poudre, départ vif, arc haut
  20: { g: 0.8, fixe: true, f: (d) => { const H = clamp(d * 0.8, 120, 225); return [[0, 0], [0, H * 0.46], [0.05, H * 0.95], [0.27, H * 1.22], [0.62, H * 1.18], [0.92, H * 0.8], [1, 0]]; } },
  // Yars : poudre, départ vif, arc très haut
  21: { g: 0.8, fixe: true, f: (d) => { const H = clamp(d * 0.9, 130, 245); return [[0, 0], [0, H * 0.48], [0.04, H * 0.96], [0.25, H * 1.24], [0.6, H * 1.2], [0.92, H * 0.8], [1, 0]]; } },
  // Kalibr et NSM : ils sautent, se couchent, filent au ras du relief ; le NSM serpente à la fin
  22: { g: 0.05, bas: true, f: (d) => d < 115 ? [[0, 0], [0, 17], [0.05, 29], [0.2, 31], [0.45, 19], [0.7, 7], [0.9, 5], [1, 1]] : [[0, 0], [0, 18], [0.015, 32], [0.08, 36], [0.2, 18], [0.36, 7], [0.6, 6], [0.82, 5], [0.94, 5], [1, 1]] },
  23: { g: 0.05, bas: true, f: (d) => d < 115 ? [[0, 0], [0, 17], [0.05, 27], [0.2, 27], [0.45, 16], [0.7, 6], [0.9, 5], [1, 1]] : [[0, 0], [0, 18], [0.015, 30], [0.08, 33], [0.2, 15], [0.4, 4], [0.6, 4, 9], [0.74, 4, -9], [0.87, 4, 6], [1, 1]] },
  // Bourevestnik : il part de travers et fait un grand détour au ras du sol
  25: { g: 0.05, bas: true, f: (d) => d < 115 ? [[0, 0], [0, 17], [0.05, 29], [0.2, 31], [0.45, 19], [0.7, 7], [0.9, 5], [1, 1]] : [[0, 0], [0, 20], [0.02, 36], [0.09, 40], [0.2, 24], [0.36, 12], [0.6, 11], [0.82, 9], [0.94, 6], [1, 1]] },
};
const LARGUE = { g: 0.8, f: (d) => [[0, 0, 0, 0], [Math.min(0.12, 26 / d), -5, 0, 0], [0.26, 4, 0, 0], [0.5, 40, 0, 0], [0.78, 58, 0, 0], [0.965, 52, 0, 0.05], [0.998, 24, 0, 0.6], [1, 0, 0, 1]] }; // Dague larguée : elle tombe, s'allume, monte, puis plonge à pic
/** Prépare la courbe ; up : départ vertical (missile) ou dans l'axe du tube (roquette) */
export function plan(m, arc = 1) {
  const d = Math.max(1, flat(m.to, m.from)), way = { x: (m.to.x - m.from.x) / d, y: 0, z: (m.to.z - m.from.z) / d };
  m.arc = arc; m.way = way; m.dist = d; m.u ??= 0; m.ty = m.to.y ?? m.from.y;
  const V = m.rocket ? undefined : m.air ? (m.v === 11 ? LARGUE : undefined) : VOLS[m.v] ?? (m.v === 24 ? VOLS[14] : undefined) ?? { g: 0.7, f: (/** @type {number} */ x) => arcs(clamp(x * 0.44, 50, 165)) }; m.g = V?.g ?? 0;
  if (V) {
    const e = V.fixe || V.bas || m.air ? 1 : [0.78, 1, 1.25, 0.62, 1][arc]; m.f = V.f(d).map(([f, y, s = 0, k = f]) => [f, y * e, s, k]);
    if (arc === 4 && !m.air) { m.side ??= Math.random() < 0.5 ? -1 : 1; const s = clamp(d * 0.45, 30, 130) * m.side; for (const q of m.f) q[2] += s * Math.sin(Math.PI * q[0]); } // par le côté : tout le vol fait le tour
  } else {
    let c1, c2; if (m.rocket) { const r = d * 0.36, a = ((m.angle ?? PITCH[arc]) * Math.PI) / 180, h = Math.min(330, r * Math.tan(a)); c1 = { h: r, y: h }; c2 = { h: r * 0.9, y: h }; }
    else { c1 = { h: Math.min(d * 0.4, 190), y: clamp(d * 0.2, 24, 90) }; c2 = { h: d * 0.03, y: clamp(d * 0.6, 60, 210) }; } // largué par avion : il grimpe devant puis plonge
    m.f = [[0, 0, 0, 0], [c1.h / d, c1.y, 0, 0], [1 - c2.h / d, c2.y, 0, 1], [1, 0, 0, 1]];
  }
  curve(m); { const q = m.P[Math.min(3, m.P.length - 2)], x = q.x - m.P[0].x, z = q.z - m.P[0].z, l = Math.hypot(x, z); m.cap = l > 1 ? { x: x / l, y: 0, z: z / l } : way; }
  let L = 0, R = 0, a = m.P[0], haut = 1; const Y = []; m.len = [0]; m.tps = [0]; for (let i = 0; i <= SEG; i++) { const y = bez(m.P, i / SEG).y - Math.min(m.from.y, m.ty); Y.push(y); haut = Math.max(haut, y); }
  m.fac = Y.map((y) => Math.sqrt(1 + m.g * (0.55 - y / haut))); // lent au sommet, rapide en bas
  for (let i = 1; i <= SEG; i++) { const b = bez(m.P, i / SEG), l = len(sub(b, a)); L += l; R += l / ((m.fac[i] + m.fac[i - 1]) / 2); m.len.push(L); m.tps.push(R); a = b; }
  m.kv = m.rocket || m.air ? 1 : clamp(L / (d * 1.3 + 20), 0.9, 1.55); // un vol plus haut va plus vite : il ne dure pas beaucoup plus
  m.long = L;
  if (m.u > 0) { m.pos = bez(m.P, m.u); m.dir = norm(slope(m.P, m.u)); }
}
function curve(m) { const w = m.way, d = Math.max(1, flat(m.to, m.from)), h = m.ty - m.from.y; m.P = m.f.map(([f, y, s, k]) => ({ x: m.from.x + w.x * d * f - w.z * s, y: m.from.y + h * k + y, z: m.from.z + w.z * d * f + w.x * s })); }
/** Lit un tableau le long de la courbe */
const lire = (T, u) => { const i = Math.min(SEG - 1, Math.floor(u * SEG)); return T[i] + (T[i + 1] - T[i]) * (u * SEG - i); };
const done = (m) => lire(m.len, m.u);
/** Détourne un missile en vol (fumée, leurre) */
export function deviate(m, x, z) { m.to.x = x; m.to.z = z; const d = Math.max(1, flat(m.to, m.from)); m.way = { x: (x - m.from.x) / d, y: 0, z: (z - m.from.z) / d }; curve(m); }
/** n points de la courbe, d'ici à l'impact */
export const points = (m, n) => Array.from({ length: n }, (_, i) => bez(m.P, m.u + ((1 - m.u) * (i + 1)) / n));
/** Blocs restants sur la courbe */
export const remains = (m) => Math.max(0, m.long - done(m));
/** Vitesse de croisière : plus lente sur un tir court, pour qu'on voie la courbe */
const pace = (d, rocket) => (rocket ? clamp(1.65 + d / 170, 1.8, 3.9) : clamp(1.45 + d / 230, 1.6, 3.1));
/** Facteur de vitesse d'un missile */
export const swift = (M) => M?.vit ?? (M?.fast ? 1.5 : 1);
const cruise = (m) => pace(m.dist, m.rocket) * swift(m.M) * (m.kv ?? 1);
/** Ticks perdus au démarrage selon le lanceur et la vitesse de croisière, mesurés sur les vrais départs */
const retard = (prof, v) => (prof === "rampe" ? 33 + 10 * v : prof === "silo" ? 12 * v : prof === "tube" ? 1 + 2.84 * v : prof ? 1 : 24);
/** Ticks avant l'impact */
export function ticks(m) {
  if (!m.P) return 0; const r = remains(m), v = cruise(m), slow = m.dist < 600 ? r : Math.min(r, m.D ? 400 + Math.max(0, 330 - done(m)) : 620), parti = m.u >= 0.02;
  return ((m.tps[SEG] - lire(m.tps, m.u)) * (slow / (r || 1))) / v + (r - slow) / WARP + (parti ? (m.D && m.speed < v ? (v - m.speed) ** 2 / (0.11 * v) : 0) : retard(m.prof, v)) + (m.D ? m.D.attente(m) : 0);
}
/** Durée de vol estimée avant le tir ; prof : le genre de lanceur */
export function flightTime(d, rocket = false, fast = 1, prof = "") {
  const v = pace(d, rocket) * fast; if (rocket || !prof) { const L = d * 1.28 + 40, s = Math.min(L, 620); return s / v + (L - s) / WARP + (rocket ? 12 : 34); }
  const L = prof === "tube" ? d : d * 1.28 - 5, s = Math.min(L, prof === "tube" ? 620 : 730); return s / v + (L - s) / WARP + retard(prof, v) + (prof === "tube" ? 22 : prof === "silo" ? 28 : 0);
}
const durees = new Map();
/** Durée de vol d'un missile avant le tir, calculée sur sa vraie courbe */
export function duree(d, v, M, arc, prof) {
  const cle = `${v}|${Math.round(d / 6)}|${arc}|${prof}`, deja = durees.get(cle); if (deja !== undefined) return deja; if (durees.size > 400) durees.clear();
  const m = { v, M, prof, from: { x: 0, y: 0, z: 0 }, to: { x: d, y: 0, z: 0 }, side: 1 }; plan(m, arc); const t = ticks(m) + (prof === "tube" ? 22 : prof === "silo" ? 28 : 0); durees.set(cle, t); return t;
}
const near = (m, r) => gens().some((o) => o.dimension.id === m.dim.id && flat(o.location, m.pos) < r);
const fond = (dim) => quiet(() => dim.heightRange.min) ?? -64;
/** Chute libre : la direction se couche vers le sol, sans jamais s'éloigner du point visé (la zone chargée est autour) */
export function plonger(m) {
  const f = flat(m.pos, m.to) > 14 ? 0.6 : 0.97; m.dir = norm({ x: m.dir.x * f, y: m.dir.y - 0.1, z: m.dir.z * f }); m.vel = mul(m.dir, m.speed);
}
/** Au bout de la courbe il n'y a plus rien (le bloc visé a sauté) : l'engin continue sur sa lancée jusqu'à toucher vraiment quelque chose */
export function lacher_(m) { m.libre = 1; m.speed = Math.max(1.8, Math.min(4, m.speed)); m.vel = mul(m.dir, m.speed); }
/** Il n'y a rien sous lui jusqu'au fond du monde */
export const perdu = (m) => m.libre > 160 || m.pos.y < fond(m.dim);
/** Du solide (ou de l'eau) à moins de n blocs sous l'engin */
export const dessous = (m, n) => !!quiet(() => rayBloc(m.dim, m.pos, { x: 0, y: -1, z: 0 }, { maxDistance: n, includePassableBlocks: false, includeLiquidBlocks: true, excludeTypes: FILET }));
/** Avance d'un tick ; renvoie "arrive" au bout de la courbe, "libre" une fois le point visé dépassé */
export function advance(m, type, look) {
  if (m.libre) { // ce tronçon a été sondé au tick précédent : aucun bloc ne peut être traversé
    m.libre++; m.pos = add(m.pos, m.vel); plonger(m); m.phase = "chute";
    if (!m.entity?.isValid && m.age % 3 === 0) m.entity = visual(m.dim, type, m.pos, look, m.dir, m.cap); if (m.entity) follow(m);
    return "libre";
  }
  const goal = m.to.y;
  if (goal !== undefined && Math.abs(goal - m.ty) > 0.02) { m.ty += clamp((goal - m.ty) * 0.12, -1.2, 1.2) * (m.u > 0.85 ? 3 : 1); if (Math.abs(goal - m.ty) < 0.3) m.ty = goal; curve(m); } // le relief de la cible est connu : la courbe s'ajuste en douceur
  if (m.froid) { m.D.ejecter(m, type, look); return "vol"; }
  const top = cruise(m) * lire(m.fac, Math.min(1, m.u));
  m.speed = m.D ? m.D.allure(m, top) : m.rocket ? Math.min(top, m.speed + 0.2) : m.age < 16 ? m.speed * 1.12 + 0.012 : Math.min(top, m.speed + 0.055);
  const r = remains(m), far = r > 420 && m.u > 0.04 && !near(m, SEE);
  if (far && !m.far) { drop(m.entity); m.entity = undefined; }
  m.far = far;
  let run = far ? Math.min(WARP, r - 400) : m.speed;
  const old = m.pos;
  for (let k = 0; k < 4 && run > 0.0001; k++) { const g = len(slope(m.P, m.u)) || 1, part = Math.min(run, m.long / 30); m.u += part / g; run -= part; if (far) k--; if (m.u >= 1) break; }
  m.u = Math.min(1, m.u);
  let p = bez(m.P, m.u); const T = norm(slope(m.P, Math.min(0.999, m.u)));
  const S = ESQ[m.v]; if (S && !m.air && (S.fin ? remains(m) < S.fin && m.u > 0.45 : m.u > 0.34)) { // l'esquive s'installe en une seconde, et se referme avant l'impact
    m.es ??= m.age; const n = m.age - m.es, e = Math.min(1, n / 20), w = Math.sin(n * S.w) * e * Math.min(S.a, remains(m) * 0.05), h = Math.sin(n * S.w * 0.7) * e * Math.min(S.h, remains(m) * 0.03); p = { x: p.x - m.way.z * w, y: p.y + h, z: p.z + m.way.x * w }; }
  if (m.M?.ras && !far) { // suit le relief, quelques blocs au-dessus
    let want = 0;
    if (m.u > 0.2 && remains(m) > (m.v === 14 || m.v === 24 ? 110 : 26)) for (const k of [0, 9, 20, 32]) { const g = quiet(() => m.dim.getTopmostBlock({ x: Math.floor(p.x + T.x * k), z: Math.floor(p.z + T.z * k) })?.location.y); if (g !== undefined) want = Math.max(want, g + 7 - p.y); }
    const veut = clamp((want - (m.lift ?? 0)) * 0.3, -0.35, 1.5); m.lv = (m.lv ?? 0) + clamp(veut - (m.lv ?? 0), -0.12, 0.3); m.lift = (m.lift ?? 0) + m.lv; p = { x: p.x, y: p.y + m.lift, z: p.z };
  }
  m.vel = far ? mul(T, 1) : sub(p, old); m.dir = len(m.vel) > 0.01 ? norm(m.vel) : T; m.pos = p;
  m.phase = m.u < 0.2 && m.age < (m.prof === "rampe" || m.prof === "silo" ? 78 : 46) ? "montee" : far ? "croisiere" : "chute";
  if (!far && !m.spectre && !m.entity?.isValid && (m.age < 3 || m.age % 3 === 0)) { m.entity = visual(m.dim, type, m.pos, look, m.dir, m.cap); }
  if (m.entity && !far) follow(m);
  return m.u >= 0.9995 ? "arrive" : far ? "loin" : "vol";
}
/** Obstacle sur le chemin (colline, immeuble) */
export const blocked = (m, ahead = 0) => (m.age < (m.prof === "rampe" ? 30 : m.prof === "obus" ? 3 : 14) || m.froid || m.couche && m.age - m.couche < 12 || m.far || len(m.vel) < 0.05 ? undefined : quiet(() => rayBloc(m.dim, m.pos, m.dir, { maxDistance: len(m.vel) + ahead, includePassableBlocks: false, includeLiquidBlocks: !!m.libre, excludeTypes: FILET })));

// ===================== BRUIT DE L'ENGIN EN VOL =====================
export function roar(m) {
  if (m.far || !m.pos) return;
  const small = !!m.rocket, every = small ? 20 : 32;
  if (m.u > 0.05 && (m.age + (m.beat ?? 0)) % every === 0 && (!small || m.lead)) sound(m.dim, small ? "vol_fusee" : "vol_missile", m.pos, small ? 5 : 8, 1);
  m.over ??= new Set();
  if (m.u > 0.25 && m.age % 2 === 0) for (const o of gens()) { // passage au-dessus de la tête
    if (m.over.has(o.id) || o.dimension.id !== m.dim.id || flat(o.location, m.pos) > 46 || flat(o.location, m.to) < 30) continue;
    m.over.add(o.id); if (!small || m.lead) quiet(() => o.playSound("arsenal.passage", { location: m.pos, volume: 6, pitch: small ? 1.15 : 0.92 }));
  }
}

// ===================== COULOIR CHARGÉ =====================
let no = 0;
/** @type {Map<string, any>} */
const lignes = new Map();
/** Garde chargé le terrain sous la courbe : tout le trajet s'il est court, sinon le départ et l'arrivée */
export function corridor(dim, from, to) {
  const g = (v) => Math.round(v / 36), cle = [dim.id, g(from.x), g(from.z), g(to.x), g(to.z)].join(), deja = lignes.get(cle); if (deja) { deja.users++; return deja; } // une salve partage le même couloir
  const lane = { ids: /** @type {string[]} */ ([]), users: 1, cle }, d = flat(from, to), w = { x: (to.x - from.x) / (d || 1), z: (to.z - from.z) / (d || 1) }, STEP = 18, END = 250;
  for (let s = 0; s <= d; s += STEP) {
    if (d > END * 2 && s > END && s < d - END) continue;
    const x = Math.floor(from.x + w.x * s), z = Math.floor(from.z + w.z * s), id = "ars_t" + no++, zone = { dimension: dim, from: { x: x - 13, y: 0, z: z - 13 }, to: { x: x + 13, y: 0, z: z + 13 } };
    const T = world.tickingAreaManager;
    if (quiet(() => T.hasCapacity(zone)) === false || (quiet(() => T.maxChunkCount - T.chunkCount) ?? 300) < 100) break; // le reste est gardé pour la zone visée : sans elle, la défense de la base dormirait
    quiet(() => { T.createTickingArea(id, zone).catch((e) => noter(e)); lane.ids.push(id); });
  }
  lignes.set(cle, lane); return lane;
}
export function leave(m, wait = 60) {
  const l = m.lane; m.lane = undefined;
  if (!l || --l.users > 0) return;
  lignes.delete(l.cle);
  system.runTimeout(() => { for (const id of l.ids) quiet(() => world.tickingAreaManager.removeTickingArea(id)); }, wait);
}
