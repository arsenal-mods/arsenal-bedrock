import { camion, duo } from "./gabarits.js";
import { rayBloc } from "./rayons.js";
import { boucles, noter } from "./erreurs.js";
import { EN } from "./langue.js";
import { ART, fiche } from "./pieces.js";
import { world, system, EasingType, EntityDamageCause } from "@minecraft/server";
import { illimite, pour, monde } from "./main.js";
import { effacer } from "./calme.js";
import { ActionFormData } from "./ecrans.js";
import { descend, ecran } from "./corps.js";
import { fendre } from "./blindage.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, state, creative, countAmmo, takeAmmo, giveItem, ask, explode, destruction, souffler, follow as place, IGNORE } from "./main.js";
import { MISSILES, bases, blockAt, closeArea, drop, flat, flying, ground, icon, impact, nuclear, openArea, save, tell, top, visual } from "./missiles.js";
import { friend } from "./radar.js";
import { corridor, leave, plan, remains, ticks } from "./trajet.js";
import { frappe } from "./reacteur.js";
import { mount, partOf, thud } from "./machines.js";
import { cfg } from "./reglages.js";
const boucle = boucles("hyper");

// ===================== MISSILES HYPERSONIQUES =====================
export const DAGUE = 11, ZIRCON = 12, NOISETIER = 13;
/** Lanceurs particuliers : camions et silo sont des batteries « lm » avec un gabarit */
export const RIGS = { ...ART, "arsenal:table_holo": "table", "arsenal:camion_zircon": "cam2", "arsenal:camion_lourd": "cam1", "arsenal:camion_yars": "cam3", "arsenal:camion_iskander": "cam4", "arsenal:camion_conteneur": "cam5", "arsenal:silo": "silo" };
/** Quel engin va dans quel lanceur */
export const suits = (b, v) => (camion(b) ? camion(b).v.includes(v) : b.g === "silo" ? v !== ZIRCON : v <= DAGUE || [14, 15, 18, 22, 23, 24].includes(v));
export const first = (b) => (b.last && suits(b, b.last) ? b.last : camion(b)?.v[0] ?? 1);
/** Tête nucléaire dans la batterie, missile nucléaire ou Dague modifiée */
export const hot = (b) => !!b.m && (MISSILES[b.m].t === 4 || (b.m === DAGUE && !!b.nk));
/** Le radar ne voit un engin furtif que dans les dernières secondes */
export const hidden = (m) => !!m.M?.furtif && (m.plane ? !m.open && m.phase === "vol" && m.rem > 74 : !!m.P && ticks(m) > 110);
/** Bouche du tube : le camion dresse le sien derrière la cabine */
export function muzzle(b) {
  if (!camion(b)) return top(b, 2.08);
  const d = duo(b), side = d ? (b.r2 ? 0.56 : -0.56) : 0, [arriere, haut] = d ? [6.62, 9.9] : [9, 19.1];
  return surCamion(b, -arriere, side, haut);
}
/** Un point du camion : avant (+) ou arrière (-), côté, hauteur */
export function surCamion(b, av, side, h) {
  const y = ((mount(b)?.face ?? 180) * Math.PI) / 180, f = { x: -Math.sin(y), z: Math.cos(y) };
  return add(top(b, 0), { x: f.x * av + f.z * side, y: h, z: f.z * av - f.x * side });
}
/** Ce bloc est-il sous le camion, ou juste à côté ? */
export function sousCamion(b, l, marge = 0) {
  const F = fiche(b); if (!F && !camion(b)) return false;
  if (F) { const y = ((partOf(b)?.face ?? 180) * Math.PI) / 180, x = l.x - b.x, z = l.z - b.z, a = -Math.sin(y) * x + Math.cos(y) * z, c = Math.cos(y) * x + Math.sin(y) * z; return a <= F.av + marge && a >= -F.ar - marge && Math.abs(c) <= F.la + marge; }
  const y = ((partOf(b)?.face ?? 180) * Math.PI) / 180, fx_ = Math.round(-Math.sin(y)), fz = Math.round(Math.cos(y)), dx = l.x - b.x, dz = l.z - b.z, L = duo(b) ? 7 : 9;
  return Math.abs(dx * fx_ + dz * fz) <= L + marge && Math.abs(dx * fz - dz * fx_) <= 2 + marge;
}
/** Clic avec un second Zircon : il va dans l'autre tube */
export function second(p, b) {
  if (!duo(b) || !b.m || b.r2) return false;
  if (!illimite(p)) takeAmmo(p, MISSILES[b.m].id, 1);
  b.r2 = 1; save(); sound(monde(b.d), "chargement_missile", top(b), 3); hud(p, (EN ? "§aSecond tube loaded" : "§aSecond tube chargé"), 50); return true;
}
/** Tête de la Dague : classique ou nucléaire (un missile nucléaire est consommé, rendu si on change d'avis) */
export function swapHead(p, b) {
  if (b.nk) { b.nk = 0; if (!illimite(p) && !b.inf) giveItem(p, MISSILES[8].id, 1); }
  else { if (!illimite(p) && !b.inf) { if (!countAmmo(p, MISSILES[8].id)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou need a nuclear missile to change the warhead" : "§cIl faut un missile nucléaire pour changer la tête"), 60); return; } takeAmmo(p, MISSILES[8].id, 1); } b.nk = 1; }
  save(); own(p, "tube_verrou");
}

// ===================== ÉTAGES LARGUÉS =====================
/** @type {any[]} */
let waste = [];
export function shed(m, etage, slow) {
  const e = visual(m.dim, m.M.type, m.pos, undefined, m.dir);
  if (!e) return;
  quiet(() => { e.setProperty("arsenal:etage", etage); e.setProperty("arsenal:chute", 1); });
  waste.push({ entity: e, dim: m.dim, pos: m.pos, dir: m.dir, vel: add(mul(m.vel, slow), { x: rnd(0.12), y: 0, z: rnd(0.12) }), age: 0 });
}
function stepWaste(o) {
  o.vel = { x: o.vel.x * 0.985, y: o.vel.y - 0.045, z: o.vel.z * 0.985 };
  const hit = quiet(() => rayBloc(o.dim, o.pos, norm(o.vel), { maxDistance: len(o.vel) + 0.2, includePassableBlocks: false }));
  o.pos = add(o.pos, o.vel); place(o);
  if (o.age % 2 === 0) fx(o.dim, "sillage_noir", o.pos, { taille: 0.3 });
  if (!hit && ++o.age < 160) return true;
  drop(o.entity);
  if (hit) { fx(o.dim, "exp_poussiere", o.pos, { taille: 0.8 }); fx(o.dim, "exp_debris", o.pos, { taille: 0.6 }); sound(o.dim, "crash", o.pos, 3); }
  return false;
}
/** Anneau de vapeur du passage du mur du son */
export function ring(m, r = 1) {
  const d = m.dir, s = Math.abs(d.y) > 0.95 ? { x: 1, y: 0, z: 0 } : norm({ x: -d.z, y: 0, z: d.x }), w = { x: d.y * s.z - d.z * s.y, y: d.z * s.x - d.x * s.z, z: d.x * s.y - d.y * s.x };
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, o = add(mul(s, Math.cos(a)), mul(w, Math.sin(a))); fx(m.dim, "onde_sol", add(m.pos, mul(o, 0.8 * r)), { direction: o }); if (i % 2) fx(m.dim, "souffle", add(m.pos, mul(o, 1.4 * r)), { direction: o }); }
  fx(m.dim, "exp_flash", m.pos, { taille: 1.4 * r });
}

// ===================== EN VOL =====================
/** Distance du centre à la tuyère, avant et après chaque étage largué ; et du centre au nez */
const TUYERE = { 11: [1.85], 12: [4.1, 1.7], 13: [5.8, 5.8, -0.7], 14: [1.9], 15: [2.7], 16: [2.8, -0.2], 17: [5, 0.5], 18: [2.4], 19: [3, -1.4], 20: [4, -0.5] , 21: [4.6, 0.3], 22: [2.7], 23: [1.9], 24: [2.8], 25: [3] }, NEZ = { 11: 2.4, 12: 3.8, 13: 7.8, 14: 2.3, 15: 2.8, 16: 2.6, 17: 5, 18: 2.5, 19: 3.1, 20: 4 , 21: 5, 22: 2.6, 23: 2, 24: 2.8, 25: 3.6 };
export const tuyere = (m) => { const l = TUYERE[m.v]; return l ? l[Math.min(m.sep ?? 0, l.length - 1)] : 1.6; };
export const nez = (m) => NEZ[m.v] ?? 2.4;
/** Appelé à chaque tick par la boucle des missiles ; renvoie vrai si l'engin s'est divisé et n'existe plus */
export function tend(m) {
  if (m.far) return false;
  const back = mul(m.dir, -1), left = remains(m);
  if (m.v === ZIRCON && !m.sep && m.age > (m.air ? 2 : 34)) { m.sep = 1; ring(m); shed(m, 2, 0.45); }
  if (m.v === NOISETIER) { if (!m.sep && m.age > 40) { m.sep = 1; ring(m, 1.6); shed(m, 3, 0.5); } if (m.sep === 1 && m.age > 62) { m.sep = 2; shed(m, 4, 1.05); } }
  if (m.sep && m.entity !== m.told) { m.told = m.entity; const n = m.sep; system.run(() => quiet(() => m.entity?.setProperty("arsenal:etage", n))); }
  if (m.u > 0.32) { // halo de plasma : l'air brûle devant le nez
    const nose = add(m.pos, mul(m.dir, nez(m)));
    fx(m.dim, "halo", nose, { taille: 2.6 }); fx(m.dim, "halo", add(m.pos, mul(m.dir, 0.4)), { taille: 1.7 });
    for (let i = 0; i < 4; i++) fx(m.dim, "plasma", add(nose, mul(m.vel, -i / 4)), { direction: back });
  }
  if (m.v === ZIRCON) {
    siffler(m);
  }
  if (m.v === NOISETIER && m.u > 0.52 && left < 150 && m.to.y !== undefined) { drop(m.entity); rain(m); return true; }
  return false;
}
/** Le sifflement du Zircon : il grimpe d'un coup dans l'aigu, tient une note, puis retombe. Chacun l'entend une fois : quand le missile passe au plus près, ou juste avant l'impact près de la cible */
const MONTE = 13, SIFFLE = 44;
function siffler(m) {
  const t = ticks(m), v = Math.hypot(m.vel.x, m.vel.z); m.oui ??= new Set();
  for (const o of gens()) {
    if (m.oui.has(o.id) || o.dimension.id !== m.dim.id) continue; const l = o.location, but = flat(l, m.to);
    if (t <= SIFFLE) { m.oui.add(o.id); const u = norm(sub(m.pos, l)); if (but < 100) { effacer(o.id); pour(o, "hs_zircon", add(l, mul(u, 7)), 4); own(o, "hs_zircon", 0.8); } else if (but < 400) system.runTimeout(() => pour(o, "hs_zircon_loin", add(l, mul(u, 12)), Math.max(0.35, 2 - but / 220)), Math.round(but / 30)); continue; }
    if (but < 100 || v < 0.8) continue; const dx = l.x - m.pos.x, dz = l.z - m.pos.z, k = (dx * m.vel.x + dz * m.vel.z) / (v * v); if (k <= 0 || k > MONTE) continue;
    const p = add(m.pos, mul(m.vel, k)), d = len(sub(p, l)); if (flat(p, l) > 120) continue; m.oui.add(o.id); if (d < 130) { effacer(o.id); own(o, "hs_zircon", 0.7 * (1 - d / 180)); } pour(o, d < 130 ? "hs_zircon" : "hs_zircon_loin", add(l, mul(norm(sub(p, l)), 8)), Math.max(0.8, 4 - d / 70));
  }
}
/** Onde du BrahMos au ras du sol : poussière, et tout ce qui est dessous est jeté de côté */
export function wake(m) {
  const g = quiet(() => rayBloc(m.dim, m.pos, { x: 0, y: -1, z: 0 }, { maxDistance: 16, includePassableBlocks: false }));
  if (!g) return;
  const y = g.block.location.y + 1.1, side = norm({ x: -m.dir.z, y: 0, z: m.dir.x });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) fx(m.dim, i ? "exp_poussiere" : "onde_sol", add({ x: m.pos.x, y, z: m.pos.z }, mul(m.vel, -Math.random())), i ? { taille: 0.7 } : { direction: { x: side.x * s, y: 0.12, z: side.z * s } });
  if (m.blank) return;
  m.hitBy ??= new Set();
  for (const e of quiet(() => m.dim.getEntities({ location: { x: m.pos.x, y, z: m.pos.z }, maxDistance: 7.5, excludeTypes: IGNORE })) ?? []) {
    if (m.hitBy.has(e.id)) continue;
    m.hitBy.add(e.id);
    const t = sub(e.location, m.pos), s = t.x * side.x + t.z * side.z >= 0 ? 1 : -1;
    quiet(() => { e.applyDamage(3, { cause: EntityDamageCause.entityExplosion }); e.applyKnockback({ x: side.x * s * 2.6, z: side.z * s * 2.6 }, 0.7); });
    if (e.typeId === "minecraft:player") shake(/** @type {any} */ (e), 1.1, 0.7, "positional");
  }
}
/** Sirène de la cible, trois secondes avant */
export function wail(m) {
  if (!m.M.sirene || m.wailed || ticks(m) > 64) return;
  m.wailed = true;
  tell(m.dim, m.to, 130, (o) => own(o, "alarme_combat", 0.7));
}

// ===================== IMPACTS =====================
/** Le choc s'enfonce avant de tout casser */
function drill(m, at, n, p) { if (destruction() && !m.blank) for (let k = 1; k <= n; k++) system.runTimeout(() => quiet(() => souffler(m.dim, add(at, { x: m.dir.x * k * 0.5, y: -1.9 * k, z: m.dir.z * k * 0.5 }), p, { breaksBlocks: true })), k); }
export function smash(m, at) {
  const k = m.k ?? 1;
  if (m.v === DAGUE) { // un bâtiment, jusqu'aux caves
    fx(m.dim, "exp_flash", at, { taille: 4 }); drill(m, at, 6, 3.6);
    explode(m.dim, at, { power: 8 * k, radius: 12 * k, dmg: 120 * k, fire: true, size: 2.4, snd: "hs_dague", loin: "hs_dague_loin" }, m.owner);
    system.runTimeout(() => explode(m.dim, add(at, { x: 0, y: -8, z: 0 }), { power: 6 * k, radius: 8, dmg: 60 * k, fire: false, size: 1.4, snd: "explosion_sourd" }, m.owner), 9);
  } else { // une base entière : le choc continue droit devant
    const w = norm({ x: m.dir.x, y: 0, z: m.dir.z });
    explode(m.dim, at, { power: 11 * k, radius: 18 * k, dmg: 110 * k, fire: true, size: 3, snd: "explosion" }, m.owner);
    for (let i = 0; i < 9; i++) system.runTimeout(() => { const s = ((i % 3) - 1) * 7, f = 5 + Math.floor(i / 3) * 6, v = add(at, { x: w.x * f - w.z * s, y: 0.5, z: w.z * f + w.x * s }), q = ground(m, v.x, v.z, at.y); if (q) explode(m.dim, q, { power: 6.5 * k, radius: 9, dmg: 45 * k, fire: i % 3 === 0, size: 1.6, snd: "explosion_sourd" }, m.owner); }, 3 + i * 2);
  }
}
/** Six vagues de six projectiles brûlants : presque pas de feu, tout est dans le choc */
function rain(m) {
  const c = m.to, y0 = (m.to.y ?? m.ty) + 104, wave = 18.4, start = 16, lean = norm({ x: m.dir.x, y: 0, z: m.dir.z }), k = m.k ?? 1;
  system.runTimeout(() => frappe(m, { x: c.x, y: c.y ?? y0 - 104, z: c.z }), start + 40);
  ring(m, 1.4); system.runTimeout(() => report(m.dim, c, "hs_noisetier", "hs_noisetier_loin", 2, 420), start + 12 - 8);
  for (let i = 0; i < 6; i++) {
    const a0 = i * 2.4, R = i ? 8 + i * 2.4 : 0, q = { x: c.x + Math.cos(a0) * R, z: c.z + Math.sin(a0) * R };
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047 + i * 0.5, goal = { x: q.x + Math.cos(a) * 3.6, y: c.y, z: q.z + Math.sin(a) * 3.6 };
      system.runTimeout(() => fallOne(m, goal, y0, lean, i, j, k), Math.round(start + i * wave + j * 0.7));
    }
  }
  closeArea(m, 900); leave(m, 260);
}
function fallOne(m, goal, y0, lean, i, j, k) {
  const dim = m.dim, N = 12, from = { x: goal.x - lean.x * 26, y: y0, z: goal.z - lean.z * 26 }, d = norm(sub(goal, from)), e = visual(dim, "arsenal:ogive", from, undefined, d), o = { entity: e, pos: from, dir: d, vel: mul(d, len(sub(goal, from)) / N) };
  let n = 0; const pas = len(o.vel);
  const run = boucle(() => {
    n++; const old = o.pos, h = quiet(() => rayBloc(dim, old, d, { maxDistance: pas, includePassableBlocks: false }));
    o.pos = h ? add(add(h.block.location, h.faceLocation), mul(d, -0.4)) : add(old, o.vel); place(o);
    for (let q = 0; q < 5; q++) fx(dim, "ogive_feu", add(old, mul(sub(o.pos, old), q / 5)));
    fx(dim, "lueur", o.pos, { taille: 2.2 });
    if (!h && n < 40 && o.pos.y > -80) return; // elle descend jusqu'au vrai sol, même au fond d'un cratère
    system.clearRun(run); drop(e); if (!h) return; const at = o.pos;
    fx(dim, "exp_eclair", at, { taille: 1.3 }); fx(dim, "comete", at);
    if (m.blank) { explode(dim, at, { power: 0, radius: 4, dmg: 0, fire: false, size: 0.9, snd: "impact_pierre", blank: true }, undefined); return; }
    drill(m, at, j ? 2 : 5, j ? 2.6 : 3.4); system.runTimeout(() => fendre(dim, at, j ? 1.8 : 3), 5);
    explode(dim, at, { power: (j ? 3.6 : 5.6) * k, radius: j ? 6 : 9, dmg: (j ? 42 : 70) * k, fire: false, size: j ? 0.9 : 1.6, snd: j ? "impact_pierre" : "explosion_sourd" }, m.owner);
  }, 1);
}

// ===================== TROIS DCA RELIÉES =====================
/** Le Noisetier ne tombe que si trois DCA câblées ou reliées au radar le touchent avant qu'il se divise */
export function cracked(m, b, net) { if (!net) return false; m.cracks ??= new Set(); m.cracks.add(`${b.x},${b.y},${b.z}`); m.fendu = (m.fendu ?? 0) + 1; if (m.cracks.size >= 2 && m.fendu >= 3) return true; m.k = (m.k ?? 1) * 0.72; return false; } // chaque coup au but emporte déjà une partie des projectiles

// ===================== CAMÉRA EMBARQUÉE =====================
const SEE = 190;
/** @type {Map<string, any>} */
const eyes = new Map();
export function ride(p, m) {
  if (!p?.isValid) return;
  // en silo ou au ras du sol, une caméra collée au missile serait dans la terre : elle attend dehors, du côté le plus dégagé, qu'il soit sorti
  const f = m.from ?? m.pos, haut = (x, z) => quiet(() => m.dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })?.location.y) ?? f.y, sol = haut(f.x, f.z);
  const poste = m.pos.y < sol + 12 ? [[13, 9], [-13, 9], [13, -9], [-13, -9]].map(([a, b]) => ({ x: f.x + a, y: Math.max(haut(f.x + a, f.z + b), sol) + 4, z: f.z + b })).sort((a, b) => a.y - b.y)[0] : undefined;
  eyes.set(p.id, { p, m, t: 0, hold: 0, sol, poste }); state(p).menu = system.currentTick + 100000;
  quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.1, holdTime: 0.05, fadeOutTime: 0.3 } }));
  hud(p, (EN ? "§7Missile camera §8- sneak to come back" : "§7Caméra du missile §8- accroupis-toi pour revenir"), 80);
}
function release(id, why) {
  const E = eyes.get(id); eyes.delete(id);
  if (!E?.p.isValid) return;
  state(E.p).menu = system.currentTick + 8;
  quiet(() => { E.p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.05, fadeOutTime: 0.3 } }); });
  system.runTimeout(() => quiet(() => E.p.camera.clear()), 2);
  if (why) hud(E.p, why, 60);
}
function stepEye(id, E) {
  const { p, m } = E, free = (at, look, t) => quiet(() => p.camera.setCamera("minecraft:free", { location: at, facingLocation: look, easeOptions: { easeTime: t, easeType: EasingType.Linear } }));
  if (!p.isValid) { eyes.delete(id); return; }
  if ((E.t++ > 10 && descend(p)) || p.dimension.id !== m.dim.id) return release(id);
  const alive = flying.includes(m) && m.phase !== "crash"; ecran(p);
  if (alive && !E.hold) {
    if (flat(m.pos, p.location) > SEE) return release(id, (EN ? "§7Out of sight: the missile goes on without you" : "§7Hors de vue : le missile continue sans toi"));
    if (E.poste) { if (m.pos.y < E.sol + 26 && E.t < 160) return free(E.poste, { x: m.pos.x, y: Math.max(E.sol + 1, m.pos.y), z: m.pos.z }, 0.1); E.poste = undefined; }
    const up = Math.abs(m.dir.y) > 0.9, side = up ? { x: 1, y: 0, z: 0 } : norm({ x: -m.dir.z, y: 0, z: m.dir.x });
    free(add(add(m.pos, mul(m.dir, up ? -7 : -9)), add(mul(side, up ? 7 : 2.6), { x: 0, y: up ? 0 : 2.4, z: 0 })), add(m.pos, mul(m.dir, 6)), 0.1); return;
  }
  if (!E.hold) { // impact : la caméra recule et regarde la cible
    if (flat(m.to, p.location) > SEE) return release(id);
    const w = norm({ x: m.dir.x, y: 0, z: m.dir.z + 0.001 }), y = m.to.y ?? m.pos.y; free({ x: m.to.x - w.x * 34 - w.z * 12, y: y + 20, z: m.to.z - w.z * 34 + w.x * 12 }, { x: m.to.x, y: y + 4, z: m.to.z }, 0.25);
  }
  if (++E.hold > (m.v === NOISETIER ? 190 : 80)) release(id);
}

// ===================== LARGAGE PAR AVION =====================
/** L'intercepteur passe au-dessus du joueur, largue la Dague vers la cible et dégage */
export async function carrier(p, t) {
  const M = MISSILES[DAGUE], d = Math.round(flat({ x: t.cx, z: t.cz }, p.location)), can = nuclear() && (illimite(p) || countAmmo(p, MISSILES[8].id) > 0);
  if (d < 60 || d > M.range) { own(p, "etabli_erreur"); hud(p, d < 60 ? (EN ? "§cTarget too close §8(60 blocks at least)" : "§cCible trop proche §8(60 blocs au moins)") : (EN ? `§cToo far §8(${M.range} blocks at most)` : `§cTrop loin §8(${M.range} blocs au plus)`), 60); return; }
  const f = new ActionFormData().title((EN ? "Drop a Dagger" : "Larguer une Dague")).body((EN ? `§7Target: §f${t.cx} ${t.cy ?? "ground"} ${t.cz} §8(${d} blocks)
§7Uses: §fone carrier interceptor and one Dagger` : `§7Cible : §f${t.cx} ${t.cy ?? "sol"} ${t.cz} §8(${d} blocs)\n§7Consomme : §fun intercepteur porteur et une Dague`)), acts = [], go = (nk, eye) => () => send(p, t, nk, eye), put = (n, i, x) => { f.button(n, icon("arsenal:" + i)); acts.push(x); };
  put((EN ? "§4DROP" : "§4LARGUER"), "m_dague", go(false, false)); if (d < 420) put((EN ? "§4DROP AND FOLLOW\n§8onboard camera" : "§4LARGUER ET SUIVRE\n§8caméra embarquée"), "jumelles", go(false, true));
  if (can) put((EN ? "§4Nuclear warhead\n§8flattens the whole area" : "§4Tête nucléaire\n§8rase toute la zone"), "m_nucleaire", go(true, false));
  put((EN ? "Cancel" : "Annuler"), "avion_porteur", () => {});
  const i = await ask(p, f);
  if (i !== undefined) return acts[i]();
}
export function send(p, t, nk, eye) {
  const M = MISSILES[DAGUE], need = [["arsenal:avion_porteur", 1], [M.id, 1], ...(nk ? [[MISSILES[8].id, 1]] : [])];
  if (!illimite(p)) { if (need.some(([id, n]) => countAmmo(p, id) < n)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou need a carrier interceptor and a Dagger" : "§cIl faut un intercepteur porteur et une Dague"), 60); return; } for (const [id, n] of need) takeAmmo(p, id, n); }
  const dim = p.dimension, l = p.location, w = norm({ x: t.cx + 0.5 - l.x, y: 0, z: t.cz + 0.5 - l.z }), H = Math.min((quiet(() => dim.heightRange.max) ?? 320) - 10, l.y + 62), S = 2.6, side = { x: -w.z, y: 0, z: w.x }, oid = p.id;
  const o = { entity: /** @type {any} */ (undefined), pos: { x: l.x - w.x * 118 + side.x * 12, y: H, z: l.z - w.z * 118 + side.z * 12 }, dir: w, vel: mul(w, S) }, to = { x: t.cx + 0.5, y: t.cy, z: t.cz + 0.5 }, lane = corridor(dim, l, to);
  o.entity = visual(dim, "arsenal:porteur", o.pos, undefined, w); own(p, "verrou"); hud(p, (EN ? "§6The interceptor is coming, drop in 2 s" : "§6L'intercepteur arrive, largage dans 2 s"), 60);
  let n = 0;
  const run = boucle(() => {
    n++;
    if (n > 46) { const b = Math.min(1, (n - 46) / 30); o.vel = add(mul(norm(add(w, mul(side, b * 0.9))), S * 1.15), { x: 0, y: b * 0.9, z: 0 }); }
    o.pos = add(o.pos, o.vel); o.dir = norm(o.vel); if (o.entity?.isValid) place(o);
    for (const s of [-1, 1]) fx(dim, "gerbe_feu", add(add(o.pos, mul(o.dir, -3.2)), mul(side, s * 0.4)), { direction: mul(o.dir, -1) });
    if (n === 20) for (const q of gens()) if (q.dimension.id === dim.id && flat(q.location, o.pos) < 160) quiet(() => q.playSound("arsenal.passage", { location: o.pos, volume: 6, pitch: 0.8 }));
    if (n === 44) release_(p, dim, oid, add(o.pos, { x: 0, y: -1.6, z: 0 }), w, to, lane, nk, eye);
    if (n > 112) { system.clearRun(run); drop(o.entity); }
  }, 1);
}
function release_(p, dim, oid, from, w, to, lane, nk, eye) {
  const M = MISSILES[DAGUE], m = { v: DAGUE, M, dim, owner: p, oid, on: quiet(() => p.name) ?? "", to, from, pos: from, vel: mul(w, 2.2), dir: w, phase: "vol", age: 14, air: true, dist: 0, speed: 1.1, k: 1, fuse: 0, lane, nk: nk && nuclear(), entity: visual(dim, M.type, from, undefined, w), area: undefined, chased: {}, known: {}, flares: 0, ecm: false };
  plan(m, 2); flying.push(m); openArea(m);
  report(dim, from, "hs_depart", "hs_depart_loin", 1.7, 340); system.runTimeout(() => ring(m), 8);
  if (eye) ride(p, m);
  quiet(() => p.isValid && !eye && hud(p, (EN ? `§3Dagger §7dropped, impact in about §f${Math.round(ticks(m) / 20)} s` : `§3Dague §7larguée, impact dans environ §f${Math.round(ticks(m) / 20)} s`), 80));
}
boucle(() => {
  waste = waste.filter((o) => { try { return stepWaste(o); } catch (e) { noter(e); drop(o.entity); return false; } });
  for (const [id, E] of eyes) quiet(() => stepEye(id, E));
}, 1);
/** Vapeur au pied du camion pendant que le tube se dresse */
export function brace(b) { const dim = monde(b.d), at = top(b, 0); sound(dim, "monte_charge", at, 3); thud(dim, at, 0.6); for (let k = 0; k < 30; k += 3) system.runTimeout(() => { if (blockAt(b)) fx(dim, "purge", add(muzzle(b), { x: 0, y: -7, z: 0 }), { direction: { x: rnd(1), y: 0.2, z: rnd(1) } }); }, k); }
export const foes = (o, m) => !friend(o, m.oid);
export { impact, bases, cfg };
