import { system } from "@minecraft/server";
import { add, mul, norm, sub, rnd, quiet, fx, sound, report, shake, explode, destruction, souffler, IGNORE } from "./main.js";
import { addFlying, closeArea, drop, ground, openArea, tell, visual } from "./missiles.js";
import { leave, remains, ticks } from "./trajet.js";
import { ring, shed, wake } from "./hyper.js";

// ===================== MISSILES LOURDS =====================
// Inspirés d'engins qui existent : le SCALP rase le sol, l'Iskander largue des leurres, l'Avangard plane, le Sarmat porte dix ogives,
// le BrahMos fonce au ras du sol, le Dark Eagle éteint ce qu'il vise, le M51 groupe six ogives, et la bombe de treize tonnes descend au fond d'une base avant d'exploser.
export const SCALP = 14, ISKANDER = 15, AVANGARD = 16, SARMAT = 17, BRAHMOS = 18, DARK_EAGLE = 19, M51 = 20, YARS = 21, KALIBR = 22, NSM = 23, TOMAHAWK = 24, BOUREVESTNIK = 25, MOP = 30, OGIVES = 10;
/** À chaque tick en vol ; vrai si l'engin s'est ouvert et n'existe plus */
export function tendreLourd(m) {
  if (m.far) return false;
  if (m.v === AVANGARD || m.v === SARMAT || m.v === DARK_EAGLE || m.v === M51 || m.v === YARS) {
    if (!m.sep && m.age > (m.M.geant ? 62 : 46) && m.u > 0.06) { m.sep = 1; ring(m, 1.5); shed(m, 2, 0.5); report(m.dim, m.pos, "explosion_grenade", "explosion_loin", 0.8, 200); }
    if (m.sep && m.entity !== m.told) { m.told = m.entity; system.run(() => quiet(() => m.entity?.setProperty("arsenal:etage", 1))); }
  }
  if (m.v === BRAHMOS) { if (m.u > 0.25) wake(m); if (!m.cried && ticks(m) <= 12) { m.cried = true; report(m.dim, { ...m.to, y: m.to.y ?? m.pos.y }, "hs_ras", "hs_ras_loin", 1.8, 380); } }
  if (m.v === ISKANDER && !m.leurre && m.u > 0.5 && remains(m) < 150) { m.leurre = true; m.flares = (m.flares ?? 0) + (m.M.leurres ?? 0); sound(m.dim, "leurre", m.pos, 5, 0.8); for (let k = 0; k < 16; k++) fx(m.dim, "leurre_feu", add(m.pos, { x: rnd(1), y: rnd(1), z: rnd(1) }), { direction: { x: rnd(1), y: rnd(0.6), z: rnd(1) } }); }
  if ((m.v === SARMAT || m.v === M51 || m.v === YARS) && m.u > 0.52 && m.to.y !== undefined && (m.pos.y - m.to.y < 150 || remains(m) < 170)) { ouvrir(m); return true; }
  if (m.v === KALIBR && !m.bond && m.u > 0.4 && remains(m) < 95) { // le dernier étage se détache et bondit
    m.bond = true; m.M = { ...m.M, vit: 2.4 }; m.speed = Math.max(m.speed ?? 1, 1.9); m.esquive = true; ring(m, 1.2); for (let k = 0; k < 10; k++) fx(m.dim, "gerbe_feu", add(m.pos, mul(m.dir, -2.4)), { direction: { x: -m.dir.x + rnd(0.5), y: rnd(0.5), z: -m.dir.z + rnd(0.5) } }); fx(m.dim, "exp_flash", m.pos, { taille: 2.2 }); report(m.dim, m.pos, "hs_fouet", "hs_ras_loin", 1.4, 300);
  }
  if (m.v === TOMAHAWK && m.u > 0.4 && !m.blank) { const r = remains(m), n = m.seme ?? 0; if (n < 6 && r < 92 - n * 12 && r > 14) { m.seme = n + 1; semer(m); } }
  if (m.v === BOUREVESTNIK) { if (m.age % 2 === 0) fx(m.dim, "radiation", add(m.pos, mul(m.dir, -3.2)), { taille: 0.6 }); if (m.age % 24 === 1) sound(m.dim, "tu95", m.pos, 2.4, 1.3); if (m.u > 0.25) wake(m); }
  return false;
}
/** Une petite bombe lâchée en passant : elle tombe droit dessous */
function semer(m) {
  const c = { ...m.pos }, q = ground(m, c.x, c.z, m.to.y); if (!q) return; sound(m.dim, "tube_verrou", c, 2, 1.5); const N = Math.max(5, Math.min(24, Math.round((c.y - q.y) / 1.2)));
  for (let k = 1; k <= N; k++) system.runTimeout(() => fx(m.dim, "ogive_feu", { x: c.x + (q.x - c.x) * (k / N), y: c.y + (q.y - c.y) * (k / N) ** 2, z: c.z + (q.z - c.z) * (k / N) }), k);
  system.runTimeout(() => explode(m.dim, q, { power: 3.4, radius: 7, dmg: 34, fire: Math.random() < 0.3, size: 1, snd: "explosion_grenade" }, m.owner), N + 1);
}
/** La coiffe s'ouvre : dix ogives, chacune sa cible, et quatre leurres qui n'ont rien dedans */
function ouvrir(m) {
  report(m.dim, m.pos, "explosion_grenade", "explosion_loin", 1.8, 340); fx(m.dim, "exp_flash", m.pos, { taille: 3.4 }); fx(m.dim, "exp_fumee", m.pos, { taille: 1.2 }); ring(m, 1.8); drop(m.entity);
  const serre = m.v === M51, yars = m.v === YARS, N = serre ? 6 : yars ? 4 : OGIVES; // M51 : toutes au même endroit, et sur le même étage
  for (let i = 0; i < N + (serre ? 0 : yars ? 6 : 4); i++) {
    const vide = i >= N, a = i * 2.4 + rnd(0.3), r = !i ? 0 : serre ? 2 + Math.random() * 3 : yars ? 9 + Math.sqrt(i) * 3 : 3 + Math.sqrt(i) * 3.3, x = m.to.x + Math.cos(a) * r, z = m.to.z + Math.sin(a) * r, to = ground(m, x, z, m.to.y) ?? { x, y: m.to.y, z }, dir = norm(sub(to, m.pos));
    system.runTimeout(() => {
      const o = { ...m, warhead: true, lane: undefined, k: (serre ? 1 : yars ? 1.35 : 0.8) * (m.k ?? 1), speed: 2.3, to, dir, vel: mul(dir, 2.3), M: { ...m.M, dca: 0.36 }, entity: visual(m.dim, "arsenal:ogive", m.pos, undefined, dir), chased: {}, tirs: {}, known: { ...m.known }, area: undefined, mute: true, age: 1, sep: 0, told: undefined, cible: undefined, vise: m.vise ?? (serre ? m.cible : undefined), ...(vide ? { faux: true, blank: true } : {}) };
      addFlying(o); openArea(o);
    }, 1 + i * 2);
  }
  closeArea(m, 260); leave(m, 320);
}
/** Enfonce un puits étroit sous l'impact */
const forer = (m, at, n, pas, p) => { if (destruction() && !m.blank) for (let k = 1; k <= n; k++) system.runTimeout(() => quiet(() => souffler(m.dim, add(at, { x: 0, y: -pas * k, z: 0 }), p, { breaksBlocks: true })), k); };
/** Effet au point d'impact ; faux si ce n'est pas un engin d'ici */
export function choquer(m, at) {
  const k = m.k ?? 1, dim = m.dim, boum = (/** @type {any} */ o, p = at) => explode(dim, p, { power: 6, radius: 10, dmg: 50, fire: false, size: 1.5, snd: "explosion", ...o }, m.owner);
  if (m.v === SCALP) { // une première charge ouvre, la seconde entre par le trou
    boum({ power: 4 * k, radius: 7, dmg: 40 * k, size: 1.1, snd: "explosion_grenade" }); forer(m, at, 6, 1.9, 2.6);
    system.runTimeout(() => boum({ power: 9.5 * k, radius: 14 * k, dmg: 115 * k, size: 2 }, add(at, { x: 0, y: -10, z: 0 })), 8); return true;
  }
  if (m.v === ISKANDER) { boum({ power: 12.5 * k, radius: 19 * k, dmg: 140 * k, fire: true, size: 2.7 }); fx(dim, "exp_dome", at, { taille: 1.2 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; system.runTimeout(() => fx(dim, "gerbe_terre", add(at, { x: Math.cos(a) * 6, y: 0.4, z: Math.sin(a) * 6 })), 2 + i); } return true; }
  if (m.v === AVANGARD) { // presque rien n'explose : c'est la vitesse qui casse
    fx(dim, "exp_flash", at, { taille: 6 }); fx(dim, "exp_dome", at, { taille: 2 }); forer(m, at, 9, 1.9, 4.2); boum({ power: 14.5 * k, radius: 23 * k, dmg: 200 * k, fire: true, size: 3.4, snd: "hs_dague", loin: "hs_dague_loin" });
    for (let i = 0; i < 12; i++) { const a = i * 0.5236, q = ground(m, at.x + Math.cos(a) * 9, at.z + Math.sin(a) * 9, at.y); if (q) system.runTimeout(() => { fx(dim, "gerbe_terre", q); if (i % 3 === 0) boum({ power: 6 * k, radius: 8, dmg: 40 * k, size: 1.4, snd: "explosion_sourd" }, q); }, 4 + i); }
    tell(dim, at, 160, (o, d) => shake(o, 1.5 * (1 - d / 175), 1.8, "positional")); return true;
  }
  if (m.v === BRAHMOS) { // il arrive presque à plat : le choc continue droit devant
    boum({ power: 10.5 * k, radius: 16 * k, dmg: 115 * k, fire: true, size: 2.5 }); for (let i = 1; i < 5; i++) system.runTimeout(() => boum({ power: 5 * k, radius: 7, dmg: 40 * k, size: 1.2, snd: "explosion_sourd" }, add(at, { x: m.dir.x * i * 3.2, y: -1.6 * i, z: m.dir.z * i * 3.2 })), i * 2); return true;
  }
  if (m.v === DARK_EAGLE) { fx(dim, "exp_flash", at, { taille: 4.5 }); fx(dim, "exp_dome", at, { taille: 1.4 }); forer(m, at, 10, 1.9, 2.8); boum({ power: 11 * k, radius: 15 * k, dmg: 140 * k, size: 2.6, snd: "hs_dague", loin: "hs_dague_loin" }); for (let i = 0; i < 10; i++) fx(dim, "etincelles_iem", add(at, { x: rnd(3), y: 1, z: rnd(3) }), { direction: { x: rnd(1), y: 1, z: rnd(1) } }); return true; }
  if (m.v === M51) { boum({ power: 7.5 * k, radius: 11, dmg: 75 * k, fire: Math.random() < 0.25, size: 1.9 }); return true; }
  if (m.v === YARS) { boum({ power: 9 * k, radius: 13, dmg: 90 * k, fire: Math.random() < 0.4, size: 2.1 }); return true; }
  if (m.v === KALIBR) { fx(dim, "exp_flash", at, { taille: 3 }); forer(m, at, 5, 1.8, 2.6); boum({ power: 11 * k, radius: 16 * k, dmg: 125 * k, fire: true, size: 2.4 }); system.runTimeout(() => boum({ power: 6 * k, radius: 9, dmg: 55 * k, size: 1.4, snd: "explosion_sourd" }, add(at, { x: m.dir.x * 5, y: -6, z: m.dir.z * 5 })), 6); return true; }
  if (m.v === NSM) { boum({ power: 8 * k, radius: 11 * k, dmg: 95 * k, size: 1.8 }); for (let i = 0; i < 8; i++) fx(dim, "etincelles", add(at, { x: rnd(2), y: 1, z: rnd(2) }), { direction: { x: rnd(1), y: 1, z: rnd(1) } }); return true; }
  if (m.v === TOMAHAWK) { boum({ power: 10 * k, radius: 15 * k, dmg: 110 * k, fire: true, size: 2.3 }); return true; }
  if (m.v === BOUREVESTNIK) { // l'explosion est moyenne ; c'est le réacteur éventré qui fait le reste
    fx(dim, "exp_flash", at, { taille: 4 }); fx(dim, "exp_dome", at, { taille: 1.3 }); boum({ power: 11.5 * k, radius: 17 * k, dmg: 130 * k, fire: true, size: 2.7 }); if (m.blank) return true;
    for (let t = 1; t <= 45; t++) system.runTimeout(() => { if (t % 5 === 1) sound(dim, "geiger", at, 2.4); for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 14; fx(dim, "radiation", add(at, { x: Math.cos(a) * r, y: 0.6 + Math.random() * 1.5, z: Math.sin(a) * r })); } if (t % 2 === 0) for (const e of quiet(() => dim.getEntities({ location: at, maxDistance: 14, excludeTypes: IGNORE })) ?? []) quiet(() => { e.addEffect("poison", 60, { amplifier: 0, showParticles: false }); e.addEffect("weakness", 100, { showParticles: false }); }); }, t * 20); return true;
  }
  if (m.v === SARMAT) { boum({ power: 7.5 * k, radius: 11, dmg: 70 * k, fire: Math.random() < 0.3, size: 1.9 }); return true; }
  if (m.v === MOP) { // elle s'enfonce une seconde entière avant la mise à feu
    fx(dim, "gerbe_terre", at); fx(dim, "exp_poussiere", at, { taille: 1.6 }); sound(dim, "impact_pierre", at, 6, 0.4); forer(m, at, 13, 2, 2.4); tell(dim, at, 90, (o, d) => shake(o, 0.7 * (1 - d / 95), 1.2, "positional"));
    system.runTimeout(() => { const c = add(at, { x: 0, y: -24, z: 0 }); boum({ power: 14.5 * k, radius: 20, dmg: 205 * k, fire: true, size: 2.6, snd: "explosion_sourd" }, c); report(dim, at, "explosion", "explosion_loin", 1.8, 360, undefined, "basse_enorme"); fx(dim, "colonne_noire", add(at, { x: 0, y: 1, z: 0 })); for (let i = 0; i < 8; i++) fx(dim, "gerbe_terre", add(at, { x: rnd(5), y: 0.5, z: rnd(5) })); tell(dim, at, 150, (o, d) => shake(o, 1.6 * (1 - d / 165), 2.2, "positional")); }, 20); return true;
  }
  return false;
}
