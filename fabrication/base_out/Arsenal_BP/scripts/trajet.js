import { world, system } from "@minecraft/server";
import { gens, sub, mul, len, norm, quiet, sound, follow } from "./main.js";
import { flat, visual, drop } from "./missiles.js";

// ===================== TRAJECTOIRE CONTINUE =====================
// Chaque engin suit une seule courbe, du tube à l'impact. Très loin de tout joueur il accélère, sans jamais quitter la courbe.
export const ARCS = ["Tendue", "Normale", "Haute"], ARCS_M = [...ARCS, "Rasante", "Par le côté"];
/** Angle de départ des roquettes, en degrés */
export const PITCH = [27, 43, 62];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WARP = 42, SEE = 300;
const bez = (P, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return { x: a * P[0].x + b * P[1].x + c * P[2].x + d * P[3].x, y: a * P[0].y + b * P[1].y + c * P[2].y + d * P[3].y, z: a * P[0].z + b * P[1].z + c * P[2].z + d * P[3].z }; };
const slope = (P, u) => { const v = 1 - u, a = 3 * v * v, b = 6 * v * u, c = 3 * u * u, D = (k) => a * (P[1][k] - P[0][k]) + b * (P[2][k] - P[1][k]) + c * (P[3][k] - P[2][k]); return { x: D("x"), y: D("y"), z: D("z") }; };
/** Prépare la courbe ; up : départ vertical (missile) ou dans l'axe du tube (roquette) */
export function plan(m, arc = 1) {
  const d = Math.max(1, flat(m.to, m.from)), way = { x: (m.to.x - m.from.x) / d, y: 0, z: (m.to.z - m.from.z) / d };
  m.arc = arc; m.way = way; m.dist = d; m.u ??= 0; m.ty = m.to.y ?? m.from.y;
  if (m.rocket) { const r = d * 0.36, a = (PITCH[arc] * Math.PI) / 180, h = Math.min(330, r * Math.tan(a)); m.c1 = { h: r, y: h }; m.c2 = { h: r * 0.9, y: h }; }
  else if (m.air) { m.c1 = { h: Math.min(d * 0.4, 190), y: clamp(d * 0.2, 24, 90) }; m.c2 = { h: d * 0.03, y: clamp(d * 0.6, 60, 210) }; } // largué par avion : il grimpe devant puis plonge
  else if (arc === 3) { m.c1 = { h: 0, y: clamp(d * 0.3, 34, 58) }; m.c2 = { h: d * 0.55, y: 16 }; } // rasante : le radar la voit très tard
  else if (arc === 4) { m.side ??= Math.random() < 0.5 ? -1 : 1; const H = clamp(d * 0.4, 50, 200), s = clamp(d * 0.55, 40, 170) * m.side; m.c1 = { h: d * 0.1, y: H, s }; m.c2 = { h: d * 0.1, y: H * 0.8, s }; } // par le côté : la courbe fait le tour
  else if (m.M?.ras) { m.c1 = { h: 0, y: clamp(d * 0.3, 34, 62) }; m.c2 = { h: d * 0.62, y: 5 }; } // au ras du sol
  else { const H = clamp(d * [0.26, 0.42, 0.7][arc], [36, 52, 80][arc], [120, 230, 330][arc]); m.c1 = { h: 0, y: H }; m.c2 = { h: Math.min(d * [0.34, 0.2, 0.08][arc], [240, 140, 60][arc]), y: H * [0.7, 0.95, 1.1][arc] }; }
  curve(m);
  let L = 0, a = m.P[0]; m.len = [0];
  for (let i = 1; i <= 40; i++) { const b = bez(m.P, i / 40); L += len(sub(b, a)); m.len.push(L); a = b; }
  m.long = L;
  if (m.u > 0) { m.pos = bez(m.P, m.u); m.dir = norm(slope(m.P, m.u)); }
}
function curve(m) { const w = m.way, to = { x: m.to.x, y: m.ty, z: m.to.z }; m.P = [m.from, { x: m.from.x + w.x * m.c1.h, y: m.from.y + m.c1.y, z: m.from.z + w.z * m.c1.h }, { x: to.x - w.x * m.c2.h, y: to.y + m.c2.y, z: to.z - w.z * m.c2.h }, to]; if (m.c1.s) for (const [i, c] of [[1, m.c1], [2, m.c2]]) { const q = m.P[/** @type {number} */ (i)]; q.x -= w.z * c.s; q.z += w.x * c.s; } }
const done = (m) => { const i = Math.min(39, Math.floor(m.u * 40)); return m.len[i] + (m.len[i + 1] - m.len[i]) * (m.u * 40 - i); };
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
const cruise = (m) => pace(m.dist, m.rocket) * swift(m.M);
/** Ticks avant l'impact */
export function ticks(m) { if (!m.P) return 0; const r = remains(m), v = cruise(m), slow = Math.min(r, 620); return slow / v + (r - slow) / WARP + (m.u < 0.02 ? 24 : 0); }
/** Durée de vol estimée avant le tir */
export function flightTime(d, rocket = false, fast = 1) { const L = d * 1.28 + 40, v = pace(d, rocket) * fast, s = Math.min(L, 620); return s / v + (L - s) / WARP + (rocket ? 12 : 34); }
const near = (m, r) => gens().some((o) => o.dimension.id === m.dim.id && flat(o.location, m.pos) < r);
/** Avance d'un tick ; renvoie "arrive" au bout de la courbe */
export function advance(m, type, look) {
  const goal = m.to.y;
  if (goal !== undefined && Math.abs(goal - m.ty) > 0.02) { m.ty += clamp((goal - m.ty) * 0.12, -1.2, 1.2) * (m.u > 0.85 ? 3 : 1); if (Math.abs(goal - m.ty) < 0.3) m.ty = goal; curve(m); } // le relief de la cible est connu : la courbe s'ajuste en douceur
  const top = cruise(m);
  m.speed = m.rocket ? Math.min(top, m.speed + 0.2) : m.age < 16 ? m.speed * 1.12 + 0.012 : Math.min(top, m.speed + 0.055);
  const r = remains(m), far = r > 420 && m.u > 0.04 && !near(m, SEE);
  if (far && !m.far) { drop(m.entity); m.entity = undefined; }
  m.far = far;
  let run = far ? Math.min(WARP, r - 400) : m.speed;
  const old = m.pos;
  for (let k = 0; k < 4 && run > 0.0001; k++) { const g = len(slope(m.P, m.u)) || 1, part = Math.min(run, m.long / 30); m.u += part / g; run -= part; if (far) k--; if (m.u >= 1) break; }
  m.u = Math.min(1, m.u);
  let p = bez(m.P, m.u); const T = norm(slope(m.P, Math.min(0.999, m.u)));
  if ((m.M?.fast || m.M?.esquive) && m.u > 0.3) { const w = Math.sin(m.age * 0.45) * Math.min(5, remains(m) * 0.05), h = Math.cos(m.age * 0.31) * Math.min(3, remains(m) * 0.03); p = { x: p.x - m.way.z * w, y: p.y + h, z: p.z + m.way.x * w }; }
  if (m.M?.ras && !far) { // suit le relief, quelques blocs au-dessus
    let want = 0;
    if (m.u > 0.12 && remains(m) > 26) for (const k of [0, 9, 20]) { const g = quiet(() => m.dim.getTopmostBlock({ x: Math.floor(p.x + T.x * k), z: Math.floor(p.z + T.z * k) })?.location.y); if (g !== undefined) want = Math.max(want, g + 7 - p.y); }
    m.lift = (m.lift ?? 0) + clamp(want - (m.lift ?? 0), -0.35, 1.5); p = { x: p.x, y: p.y + m.lift, z: p.z };
  }
  m.vel = far ? mul(T, 1) : sub(p, old); m.dir = len(m.vel) > 0.01 ? norm(m.vel) : T; m.pos = p;
  m.phase = m.u < 0.2 && m.age < 46 ? "montee" : far ? "croisiere" : "chute";
  if (!far && !m.spectre && !m.entity?.isValid && (m.age < 3 || m.age % 3 === 0)) { m.entity = visual(m.dim, type, m.pos, look, m.dir); if (m.entity) quiet(() => m.entity.setProperty("arsenal:droit", 0)); }
  if (m.entity && !far) follow(m);
  return m.u >= 0.9995 ? "arrive" : far ? "loin" : "vol";
}
/** Obstacle sur le chemin (colline, immeuble) */
export const blocked = (m, ahead = 0) => (m.age < 14 || m.far || len(m.vel) < 0.05 ? undefined : quiet(() => m.dim.getBlockFromRay(m.pos, m.dir, { maxDistance: len(m.vel) + ahead, includePassableBlocks: false })));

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
    if (quiet(() => T.hasCapacity(zone)) === false) break;
    quiet(() => { T.createTickingArea(id, zone).catch(() => {}); lane.ids.push(id); });
  }
  lignes.set(cle, lane); return lane;
}
export function leave(m, wait = 60) {
  const l = m.lane; m.lane = undefined;
  if (!l || --l.users > 0) return;
  lignes.delete(l.cle);
  system.runTimeout(() => { for (const id of l.ids) quiet(() => world.tickingAreaManager.removeTickingArea(id)); }, wait);
}
