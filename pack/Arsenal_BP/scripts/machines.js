import { duo } from "./gabarits.js";
import { boucles } from "./erreurs.js";
import { ART } from "./pieces.js";
import { world, system } from "@minecraft/server";
import { gens, add, sub, len, norm, quiet, sound, fx, rnd, shake, monde } from "./main.js";
import { bases, blockAt, top, jammed, key, flat } from "./missiles.js";
import { alert } from "./alarmes.js";
import { hostile } from "./hostile.js";
import { reveil } from "./vivant.js";
const boucle = boucles("machines");

// ===================== PARTIES MOBILES =====================
// Le bloc est le socle ; ce qui bouge (rampe, tourelle, antenne) est une entité posée dessus, recréée si elle manque.
const RIG = /** @type {Record<string, any>} */ ({ ...Object.fromEntries(Object.entries(ART).map(([k, v]) => [v, { type: k.replace("arsenal:", "arsenal:piece_"), h: 0 }])), table: { type: "arsenal:table_tac", h: 0 }, cam2: { type: "arsenal:porte_zircon", h: 0 }, cam1: { type: "arsenal:porte_lourd", h: 0 }, cam3: { type: "arsenal:porte_yars", h: 0 }, cam4: { type: "arsenal:porte_iskander", h: 0 }, cam5: { type: "arsenal:porte_conteneur", h: 0 }, silo: { type: "arsenal:silo", h: 0 } });
export const PARTS = { cc: { type: "arsenal:centre_tour", h: 0 }, ciws: { type: "arsenal:gatling_tour", h: 0 }, lrm: { type: "arsenal:lrm_tour", h: 0 }, lm: { type: "arsenal:rampe", h: 0 }, dca: { type: "arsenal:tourelle", h: 0 }, radar: { type: "arsenal:antenne", h: 0 } };
const kit = (b) => RIG[b.g] ?? PARTS[b.k];
// ---- monte-charge : une machine de base souterraine vit au fond de son puits et monte à la surface
/** @type {Map<string, number>} */
const lifts = new Map();
export const lift = (b) => lifts.get(id(b)) ?? 0;
/** Fait monter ou descendre d'un cran ; renvoie vrai quand la machine est arrivée */
export function hoist(b, up) {
  const h = lift(b), goal = up ? b.pit : 0;
  if (h === goal) return true;
  const pas = Math.max(0.29, b.pit / 34), n = up ? Math.min(goal, h + pas) : Math.max(0, h - pas); lifts.set(id(b), n);
  const s = partOf(b); if (s) quiet(() => { s.e.clearVelocity(); s.e.teleport(top(b, 0)); });
  return n === goal;
}
const YAW = { north: 180, south: 0, east: -90, west: 90 };
/** @type {Map<string, any>} */
const parts = new Map();
const id = (b) => b.d + key(b);
export const partOf = (b) => { const s = parts.get(id(b)); return s?.e?.isValid ? s : undefined; };
/** N'envoie une propriété au jeu que si elle change */
export function put(s, name, v) { if (s && name === "cap" && s.v.cache) return; if (!s || v === undefined || s.v[name] === v || (name === "cap" && v !== s.face && Math.abs(v - s.v.cap) < 2)) return; s.v[name] = v; quiet(() => { s.e.setProperty("arsenal:" + name, v); reveil(s.e); }); }
export function mount(b, fresh = false) {
  const block = blockAt(b);
  if (!block) return undefined;
  let s = partOf(b);
  if (!s) {
    const P = kit(b), dim = monde(b.d), at = top(b, P.h), found = quiet(() => dim.getEntities({ type: P.type, location: at, maxDistance: b.pit ? b.pit + 1 : 1.6 })) ?? [];
    for (const e of found.slice(1)) quiet(() => e.remove());
    const e = found[0] ?? quiet(() => dim.spawnEntity(P.type, at));
    if (!e) return undefined;
    const face = YAW[String(quiet(() => block.permutation.getState(/** @type {any} */ ("minecraft:cardinal_direction"))) ?? "north")] ?? 180, face0 = b.k === "art" && b.cap !== undefined ? b.cap : face;
    s = { e, v: {}, face: face0, yaw: face0, pitch: 25, lock: 0, shots: 0, since: fresh ? system.currentTick : -999 };
    parts.set(id(b), s);
    quiet(() => { e.teleport(at); e.setRotation({ x: 0, y: 0 }); });
    put(s, "neuf", fresh ? 1 : 0);
    if (b.k !== "radar") put(s, "cap", Math.round(face0));
    if (fresh) { deploy(b, dim, at); }
  }
  const at = top(b, kit(b).h), off = quiet(() => len(sub(s.e.location, at))) ?? 0;
  if (off > 0.03) quiet(() => { s.e.clearVelocity(); s.e.teleport(at); s.e.setRotation({ x: 0, y: 0 }); }); // une explosion a pu la pousser
  quiet(() => { const h = s.e.getComponent("minecraft:health"); if (h && h.currentValue < 1000) h.resetToMaxValue(); s.e.extinguishFire(false); });
  if (b.pit) put(s, "cache", lift(b) === 0 && !b.busy && !gens().some((p) => p.dimension.id === b.d && Math.abs(p.location.y - b.y) < 9 && flat(p.location, b) < 24) ? 1 : 0); // au fond de son puits, sans témoin : pas dessinée
  put(s, "hs", jammed(b) ? 1 : 0); if (b.k === "art") { put(s, "alerte", jammed(b) ? 0 : b.busy ? 2 : b.n ? 1 : 0); return s; } put(s, "design", b.ds ?? 0); put(s, "livree", b.lv ?? 0);
  put(s, "alerte", jammed(b) ? 0 : b.busy || alert(b) || s.v.tir === 1 && b.k === "ciws" ? 2 : b.k === "radar" || b.k === "cc" || (b.k === "lm" ? b.m : b.n && !b.hold) ? 1 : 0);
  if (b.k === "lm" && !b.busy) { put(s, "missile", b.m); if (system.currentTick > (b.shut ?? 0)) { put(s, "etat", 0); if (duo(b)) put(s, "caps", b.m ? (b.r2 ? 2 : 1) : 0); } }
  if (b.k === "dca" || b.k === "lrm") put(s, "tubes", shown(b));
  return s;
}
/** Choc d'une masse d'acier : poussière en couronne et secousse */
export function thud(dim, at, k) {
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; fx(dim, "onde_sol", add(at, { x: Math.cos(a) * 1.2, y: 0.12, z: Math.sin(a) * 1.2 }), { direction: { x: Math.cos(a), y: 0.06, z: Math.sin(a) } }); }
  for (const o of gens()) { const d = o.dimension.id === dim.id ? len(sub(o.location, at)) : 99; if (d < 14) shake(o, 0.55 * k * (1 - d / 15), 0.35, "positional"); }
}
function deploy(b, dim, at) {
  sound(dim, b.k === "art" ? "art_deploie" : "deploiement_" + (b.k === "cc" ? "lm" : b.k), at, 3);
  for (const [t, k] of [[1, 0.9], [32, 1], [61, 1.5]]) system.runTimeout(() => thud(dim, at, k), t); // chaque choc du son se voit et se sent
  for (let i = 0; i < 26; i++) system.runTimeout(() => fx(dim, "souffle", add(at, { x: 0, y: 0.15, z: 0 }), { direction: { x: rnd(1), y: 0.05, z: rnd(1) } }), i < 13 ? i : 44 + i);
  for (const t of [32, 61]) system.runTimeout(() => sparks(dim, at), t);
  purge(dim, at, 65);
}
const sparks = (dim, at) => { for (let i = 0; i < 6; i++) { const a = i * 1.047; fx(dim, "etincelles", add(at, { x: Math.cos(a) * 0.9, y: 0.7, z: Math.sin(a) * 0.9 }), { direction: { x: Math.cos(a), y: 0.7, z: Math.sin(a) } }); } };
/** Purge d'air comprimé : quatre jets de vapeur au ras du socle */
function purge(dim, at, t0) { for (let k = 0; k < 18; k++) system.runTimeout(() => { for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; fx(dim, "purge", add(at, { x: Math.cos(a) * 1.1, y: 0.5, z: Math.sin(a) * 1.1 }), { direction: { x: Math.cos(a), y: 0.12, z: Math.sin(a) } }); } }, t0 + k); }

// ===================== RECHARGEMENT =====================
// lock : tick du verrouillage (gros choc) ; first et step : arrivée de chaque munition ; tout est calé sur le son
const LOAD = { art: { snd: "recharge_lrm", lock: 61, end: 68, max: 40 }, lm: { snd: "chargement_missile", lock: 41, end: 58, max: 1 }, dca: { snd: "recharge_dca", lock: 58, end: 64, first: 20, step: 4, max: 8 }, lrm: { snd: "recharge_lrm", lock: 61, end: 68, first: 18, step: 3.2, max: 12 }, ciws: { snd: "recharge_ciws", lock: 52, end: 58, max: 1 } };
/** @type {Map<string, any>} */
const loads = new Map();
/** Ticks restants avant la fin du chargement */
export const loading = (b) => { const l = loads.get(id(b)); return l ? Math.max(0, l.end - system.currentTick) : 0; };
/** Munitions visibles : elles arrivent une par une pendant le chargement */
function shown(b) {
  const L = LOAD[b.k], l = loads.get(id(b)), n = Math.min(L.max, b.n);
  if (!l || !L.step || system.currentTick >= l.end) return n;
  return Math.min(n, l.from + Math.max(0, Math.floor((system.currentTick - l.t - L.first) / L.step) + 1));
}
export function charge(b, from = 0) {
  const L = LOAD[b.k], s = partOf(b), dim = monde(b.d), at = top(b, 0), now = system.currentTick, me = { t: now, from: Math.min(from, L.max), end: now + L.end }, still = () => loads.get(id(b)) === me && bases.includes(b);
  const late = (t, f) => system.runTimeout(() => { if (still()) f(); }, t);
  loads.set(id(b), me);
  sound(dim, L.snd, top(b), 3); put(s, "charge", b.k === "lm" || b.k === "art" ? undefined : 1);
  if (L.step) for (let i = 0; i < L.max; i++) late(Math.round(L.first + i * L.step), () => put(partOf(b), "tubes", shown(b)));
  thud(dim, at, 0.5);
  if (b.k === "lm") for (let k = 4; k < 41; k += 3) late(k, () => fx(dim, "vapeur", top(b, 0.5 + k / 25), { direction: { x: rnd(1), y: 0.1, z: rnd(1) } }));
  late(L.lock, () => { if (b.k !== "lm" && b.k !== "art") put(partOf(b), "charge", 0); thud(dim, at, 1.7); sparks(dim, at); });
  late(L.lock + 9, () => thud(dim, at, 0.5));
  purge(dim, at, L.lock + 14);
  late(L.end, () => { put(partOf(b), "tubes", b.k === "lm" || b.k === "ciws" || b.k === "art" ? undefined : shown(b)); });
}
export function unmount(b) {
  const P = kit(b), at = top(b, P.h);
  parts.delete(id(b)); loads.delete(id(b)); lifts.delete(id(b));
  for (const e of quiet(() => monde(b.d).getEntities({ type: P.type, location: at, maxDistance: 1.7 })) ?? []) quiet(() => e.remove());
}
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => {
  if (!entity.isValid) return;
  if ([...Object.values(PARTS), ...Object.values(RIG)].some((P) => P.type === entity.typeId) && !bases.some((b) => kit(b).type === entity.typeId && b.d === entity.dimension.id && Math.hypot(b.x + 0.5 - entity.location.x, b.z + 0.5 - entity.location.z) < 1.5 && Math.abs(entity.location.y - b.y) < (b.pit ?? 0) + 1.5)) entity.remove();
}), 8));

// ===================== VISÉE DE LA TOURELLE =====================
const wrap = (a) => ((a % 360) + 540) % 360 - 180;
/** Oriente la tourelle vers un point ; renvoie vrai quand elle est pointée depuis assez longtemps pour tirer */
export function aim(b, at, quick = false) {
  const s = partOf(b);
  if (b.pit) { b.want = system.currentTick + 120; if (lift(b) < b.pit) return false; }
  if (!s) return true; // zone non chargée : la batterie tire sans visuel
  if (system.currentTick - s.since < 70 || loading(b)) return false; // encore en train de se déployer ou de charger
  const d = norm(sub(at, top(b, 1.6))), yaw = (Math.atan2(-d.x, d.z) * 180) / Math.PI, pitch = Math.max(quick ? -18 : 5, Math.min(82, (Math.asin(d.y) * 180) / Math.PI));
  const dy = wrap(yaw - s.yaw), dp = pitch - s.pitch, steep = d.y > 0.97;
  const Y = quick ? 17 : 9, P = quick ? 13 : 6;
  turn(b, s, Math.max(-Y, Math.min(Y, dy)), Math.max(-P, Math.min(P, dp)));
  const ok = (steep || Math.abs(dy) < 9) && Math.abs(dp) < 9;
  s.lock = ok ? s.lock + 1 : 0;
  if (s.lock === 1 && system.currentTick - (s.told ?? -99) > 30) { s.told = system.currentTick; sound(monde(b.d), "pointe", top(b, 1.5), 1.6); }
  return s.lock >= (quick ? 2 : 4);
}
function turn(b, s, dy, dp) {
  s.yaw = wrap(s.yaw + dy); s.pitch += dp;
  put(s, "cap", Math.round(s.yaw)); put(s, "site", Math.round(s.pitch));
  const now = system.currentTick;
  if (Math.abs(dy) + Math.abs(dp) > 3 && now - (s.heard ?? -99) > 19) { s.heard = now; sound(monde(b.d), "servo", top(b), 1.6, 0.95 + rnd(0.1)); }
}
/** Veille : au repos la machine revient droite, face à sa base, et balaie le ciel par moments */
export function idle(b) {
  const s = partOf(b);
  if (!s || system.currentTick - s.since < 70 || loading(b)) return;
  s.lock = 0; const hs = jammed(b), t = (system.currentTick + ((b.x * 37 + b.z * 91) & 255)) % 420, scrute = !hs && b.n && !b.hold && t < 150 ? Math.sin((t / 150) * 6.2832) * 32 : 0; // au repos, bien droite sur son socle ; un balayage de temps en temps
  turn(b, s, Math.max(-3, Math.min(3, wrap(s.face + scrute - s.yaw))), Math.max(-1.5, Math.min(1.5, (hs ? 4 : 22) - s.pitch)));
}
export function aimDir(b) {
  const s = partOf(b);
  if (!s) return { x: 0, y: 1, z: 0 };
  const y = (s.yaw * Math.PI) / 180, p = (s.pitch * Math.PI) / 180;
  return { x: -Math.sin(y) * Math.cos(p), y: Math.sin(p), z: Math.cos(y) * Math.cos(p) };
}
export function kick(b) { const s = partOf(b); if (s) { s.shots = (s.shots + 1) % 8; put(s, "tir", s.shots); put(s, "tubes", shown(b)); } }
/** Point à viser pour une menace annoncée par le radar mais pas encore à portée ; undefined si elle ne concerne pas cette batterie */
export function ahead(b, m) {
  if (m.ecm || m.obus && !m.gros || m.dim.id !== b.d || m.phase === "crash" || !hostile(b, m) || Math.min(flat(m.to, b), flat(m.pos, b)) > 700) return undefined;
  return m.phase === "vol" || m.phase === "chute" ? m.pos : undefined;
}
/** Vie des machines au repos : vapeur du missile chargé, ronronnement de l'antenne */
let beat = 0;
boucle(() => {
  beat++;
  for (const b of bases) {
    if (jammed(b) || !partOf(b)) continue;
    const dim = monde(b.d);
    if (b.k === "lm" && b.m && !b.busy) { const a = Math.random() * 6.283; for (let i = 0; i < 3; i++) fx(dim, "vapeur", top(b, 0.9 + Math.random() * 1.8), { direction: { x: Math.cos(a), y: -0.2, z: Math.sin(a) } }); if (beat % 9 === 0) sound(dim, "vapeur", top(b), 0.7); }
    if (b.k === "radar" && beat % 7 === 0) sound(dim, "radar_tour", top(b, 2), 0.6);
  }
}, 10);
// chacune son tour, sur dix ticks : jamais toutes dans la même image
boucle(() => { const l = [...bases]; for (let i = system.currentTick % 10; i < l.length; i += 10) mount(l[i]); }, 1);
