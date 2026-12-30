import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { add, explode, fx, gens, hud, len, live, norm, own, quiet, rnd, shake, sound, state, sub, surExplosion, monde } from "./main.js";
import { COUL, equipeDe, jeu } from "./equipes.js";
import { drop, flat, visual } from "./missiles.js";
import { fortEn } from "./forts.js";
import { absent, occupe } from "./corps.js";
import { sol, stat } from "./bataille.js";
import { vrai } from "./calme.js";
import { discretion, sombre } from "./infiltration.js";
const boucle = boucles("troupes");

// ===================== LES TROUPES DE LA CAMPAGNE =====================
// Des soldats qui patrouillent, donnent l'alerte, se déplacent sous le feu et lancent des grenades. Des camions, des radars et des mâts que l'on peut détruire.
// Tout ce qui compte est dans B.camp, donc sauvegardé avec la partie. Les entités ne sont que l'image : elles reviennent toutes seules.
const PAS = 2, VOIR = 36, PRES = 84;
/** Les soldats qui vivent dans le monde, hors de toute partie : mêmes règles, même cerveau. Leurs numéros ne croisent jamais ceux d'une campagne */
export const LIBRE = /** @type {any} */ ({ libre: true, d: "minecraft:overworld", eq: [{ ids: [] }], camp: { id: 1000000, grp: 1000000, tr: [], cib: [], grT: 0 } });
/** @type {any} */
let contexte;
export function avec(C, f) { const v = contexte; contexte = C; try { return f(); } finally { contexte = v; } }
const J = () => contexte ?? jeu.b?.camp, dif = () => (contexte ? 1 : jeu.b?.opts.ia ?? 1);
/** @type {Map<number, any>} */
const corpsDe = new Map();
/** @type {Map<number, any>} */
const cibleDe = new Map();
/** @type {any[]} */
let lancees = [];
const vivant = (p) => p.isValid && !absent(p) && /survival|adventure/i.test(String(quiet(() => p.getGameMode()))) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0;
const joueurs = (B) => B.libre ? gens().filter((p) => p.dimension.id === B.d && vivant(p) && !equipeDe(p.id)) : gens().filter((p) => p.dimension.id === B.d && vivant(p) && equipeDe(p.id) === B.eq[0]);
const nuit = () => { const h = quiet(() => world.getTimeOfDay()) ?? 0; return h > 13000 && h < 23000; };

// ===================== SOLDATS =====================
/** Ajoute un soldat. o : ordre, { k: "garde", x, z, r } patrouille, { k: "assaut", x, z } fonce, { k: "suit" } accompagne le joueur */
export function soldat(c, x, z, o, plus = {}) {
  const C = J(); if (!C) return undefined; C.tr ??= []; C.id = (C.id ?? 0) + 1; const s = { i: C.id, c, x, y: plus.y, z, pv: plus.pv ?? (c === 1 ? 44 : [17, 22, 27][dif()]), o, g: plus.g ?? 0, n: plus.n ?? "", ...(plus.et === undefined ? {} : { et: plus.et }), ...(plus.gros ? { gros: 1 } : {}) }; C.tr.push(s); return s;
}
/** Une équipe de n hommes autour d'un point */
export function groupe(c, x, z, n, o, plus = {}) { const C = J(); if (!C) return []; C.grp = (C.grp ?? 0) + 1; const g = C.grp; return Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.283 + g; return soldat(c, x + Math.cos(a) * (2 + (k % 3)), z + Math.sin(a) * (2 + (k % 3)), { ...o }, { g, ...plus }); }); }
export const debout = (g) => (J()?.tr ?? []).filter((/** @type {any} */ s) => s.pv > 0 && (g === undefined ? s.c === 2 : s.g === g));
const texteVie = (s) => (s.n ? `${COUL[s.c].c}${s.n}` : s.c === 1 ? (EN ? "§9Squadmate" : "§9Équipier") : "");
function oter(s) { const r = corpsDe.get(s.i); if (r?.e) drop(r.e); corpsDe.delete(s.i); }
const blesse = (s, n, p) => {
  if (s.pv <= 0) return; s.pv -= n; const r = corpsDe.get(s.i); alerter(s.g, s.c, p?.location); if (s.pv > 0) { if (s.gros && p?.typeId === "minecraft:player") { const k = Math.ceil((s.pv / (s.max ??= s.pv + n)) * 12); vrai(() => hud(p, `§c${s.n} §f${"■".repeat(k)}§8${"□".repeat(12 - k)}`, 40)); } return; } s.fin = 60; if (r?.e) quiet(() => { r.e.setProperty("arsenal:mort", 1); r.e.setProperty("arsenal:marche", 0); r.e.nameTag = ""; });
  if (p?.typeId === "minecraft:player") { own(p, "elimine", 0.8); hud(p, s.n ? (EN ? `§a${s.n} eliminated` : `§a${s.n} éliminé`) : (EN ? "§aSoldier eliminated" : "§aSoldat éliminé"), 40); if (jeu.b) quiet(() => stat(p).k++); } else if (s.c === 1) for (const q of gens()) if (equipeDe(q.id)) hud(q, (EN ? "§6One of your squadmates is down" : "§6Un de tes équipiers est à terre"), 60);
};
/** Tout le groupe sait qu'il y a quelqu'un */
export function alerter(g, c, w) { const now = system.currentTick; for (const s of J()?.tr ?? []) if (s.g === g && s.c === c) { const r = corpsDe.get(s.i); if (r) { r.alerte = now + 260; if (w) r.vuA = { x: w.x, y: w.y, z: w.z }; } } }
const libre = (dim, a, b) => { const v = sub(b, a), d = len(v); return d < 1.2 || !quiet(() => rayBloc(dim, a, norm(v), { maxDistance: Math.max(0.5, d - 0.6), includePassableBlocks: false })); };
const oeil = (s, b = false) => ({ x: s.x, y: s.y + (b ? 1.1 : 1.5), z: s.z });
/** Ce que ce soldat peut attaquer, du plus proche au plus loin */
/** Un soldat à l'intérieur ne voit que son étage */
const memeEtage = (s, w) => s.et === undefined || Math.abs(w.y - s.y) < 4.5;
function ennemis(B, s, P) { const l = s.c === 2 ? P.map((p) => ({ p, w: p.location, bas: p.isSneaking })) : []; for (const q of J().tr) if (q.c !== s.c && q.pv > 0 && q.y !== undefined) l.push({ q, w: q, bas: false }); return l.map((/** @type {any} */ t) => ({ ...t, d: Math.hypot(t.w.x - s.x, t.w.z - s.z) })).filter((t) => memeEtage(s, t.w)).sort((a, b) => a.d - b.d); }
function penser(B, dim, s, r, P, now, noir) {
  const l = ennemis(B, s, P), eveil = r.alerte > now, porte = eveil ? 52 : s.et !== undefined ? VOIR * discretion(s.et) : (noir ? 22 : VOIR); r.t = undefined;
  for (const t of l.slice(0, 3)) { if (t.d > porte * (t.bas && !eveil ? 0.55 : 1)) continue; if (!libre(dim, oeil(s), add(t.w, { x: 0, y: 1.1, z: 0 }))) continue; r.t = t; break; }
  if (r.t) { if (!eveil && s.c === 2) { r.pret = now + [26, 18, 12][dif()]; for (const p of P) if (Math.hypot(p.location.x - s.x, p.location.z - s.z) < 60 && now > (state(p).vuT ?? 0)) { /** @type {any} */ (state(p)).vuT = now + 160; vrai(() => hud(p, (EN ? "§cSpotted" : "§cRepéré"), 30)); } } alerter(s.g, s.c, r.t.w); r.sans = 0; } else { r.sans = (r.sans ?? 0) + 1; if (r.sans > 6) r.raf = 0; }
  // où aller
  const o = s.o, loin = o.x !== undefined ? Math.hypot(o.x - s.x, o.z - s.z) : 0; r.court = false;
  if (o.k === "suit") { const p = P[0]; if (!p) { r.but = undefined; return; } const w = p.location, d = Math.hypot(w.x - s.x, w.z - s.z), a = s.i * 2.4; if (d > 70 && w.y > s.y - 40) { const h = sol(dim, w.x + Math.cos(a) * 6, w.z + Math.sin(a) * 6); if (h && !fortEn(B.d, { x: w.x, y: w.y, z: w.z }, 0)) { s.x = w.x + Math.cos(a) * 6; s.z = w.z + Math.sin(a) * 6; s.y = h.y + 1; } } r.but = r.t && d < 22 ? flanc(s, r, now) : d > 4.5 ? { x: w.x + Math.cos(a) * 3, z: w.z + Math.sin(a) * 3 } : undefined; r.court = d > 9; return; }
  if (r.t) { const t = r.t; r.but = t.d > 24 && o.k !== "garde" ? { x: t.w.x, z: t.w.z } : t.d < 7 ? { x: s.x - (t.w.x - s.x), z: s.z - (t.w.z - s.z) } : flanc(s, r, now); r.court = t.d > 24; return; }
  if (eveil && r.vuA && (o.k !== "garde" || loin < (o.r ?? 8) + 26)) { r.but = Math.hypot(r.vuA.x - s.x, r.vuA.z - s.z) > 3 ? r.vuA : undefined; r.court = true; return; }
  if (o.k === "assaut") { r.but = loin > 3.5 ? o : undefined; r.court = loin > 10; return; }
  if (o.k === "garde") { if (loin > (o.r ?? 8) + 3) { r.but = o; r.court = loin > 20; return; } if (!r.but || Math.hypot(r.but.x - s.x, r.but.z - s.z) < 1.2) { if (now > (r.pause ?? 0)) { if (r.pause) { const a = Math.random() * 6.283, d = Math.random() * (o.r ?? 8); r.but = { x: o.x + Math.cos(a) * d, z: o.z + Math.sin(a) * d }; r.pause = 0; } else { r.but = undefined; r.pause = now + 50 + Math.random() * 90; } } } }
}
/** Pas de côté sous le feu, un nouveau toutes les deux secondes */
function flanc(s, r, now) { if (now < (r.flT ?? 0) && r.fl) return Math.hypot(r.fl.x - s.x, r.fl.z - s.z) > 0.8 ? r.fl : undefined; r.flT = now + 36 + Math.random() * 40; const u = norm({ x: r.t.w.x - s.x, y: 0, z: r.t.w.z - s.z }), k = (Math.random() < 0.5 ? 1 : -1) * (2.5 + Math.random() * 3.5), a = r.t.d > 17 ? 2.5 : 0; r.fl = Math.random() < 0.25 ? undefined : { x: s.x - u.z * k + u.x * a, z: s.z + u.x * k + u.z * a }; return r.fl; }
function marcher(B, dim, s, r) {
  if (!r.but) return false; const v = (r.court ? 0.2 : 0.085) * PAS * (s.o.k === "suit" && r.court ? 1.3 : 1), dx = r.but.x - s.x, dz = r.but.z - s.z, d = Math.hypot(dx, dz); if (d < 0.4) return false; const a0 = Math.atan2(dz, dx), max = r.bloque > 12 ? 7 : 1.4;
  for (const a of r.cote ? [0.7 * r.cote, 0, 1.4 * r.cote, -0.7 * r.cote] : [0, 0.7, -0.7, 1.4, -1.4]) {
    const x = s.x + Math.cos(a0 + a) * v, z = s.z + Math.sin(a0 + a) * v, bx = Math.floor(x), bz = Math.floor(z); let y = s.y;
    if (s.et !== undefined) { const q = (/** @type {number} */ k) => quiet(() => dim.getBlock({ x: bx, y: Math.floor(s.y + 0.2) + k, z: bz })), pied = q(0), tete = q(1), sous = q(-1); if (!pied?.isAir || !tete?.isAir || !sous || sous.isAir) continue; }
    else if (bx !== r.bx || bz !== r.bz || a) { const h = sol(dim, x, z); if (!h || h.eau || Math.abs(h.y + 1 - s.y) > max) continue; const F = fortEn(B.d, { x, y: h.y, z }, 0); if (F && s.o.k !== "suit" && !s.o.dedans) continue; y = h.y + 1; }
    s.x = x; s.z = z; r.bx = bx; r.bz = bz; s.y = y; r.cote = a ? Math.sign(a) : r.coteT > 0 ? r.cote : 0; r.coteT = a ? 10 : (r.coteT ?? 0) - 1; r.bloque = 0; return true;
  }
  r.bloque = (r.bloque ?? 0) + 1; r.cote = 0; if (r.bloque > 30) r.but = undefined; return false;
}
function tirer(B, dim, s, r, now) {
  const t = r.t; if (!t || now < (r.pret ?? 0) || now < (r.tirT ?? 0)) return; const w = t.q ? t.q : t.p?.isValid ? t.p.location : undefined; if (!w) return; const a = oeil(s), b = add(w, { x: 0, y: 1.1, z: 0 }), v = sub(b, a), D = len(v); if (D > 58 || !libre(dim, a, b)) return; const u = norm(v), bouge = !!r.but;
  r.tirT = now + (s.c === 1 ? 26 : [34, 27, 21][dif()]) + Math.random() * 14; r.k = ((r.k ?? 0) + 1) % 8; quiet(() => r.e?.setProperty("arsenal:tir", r.k)); const juste = (s.c === 1 ? 0.55 : [0.24, 0.36, 0.48][dif()] * (t.bas ? 0.7 : 1)) * (D > 34 ? 0.45 : D > 20 ? 0.72 : 1) * (bouge ? 0.75 : 1) * (s.et !== undefined ? (sombre(s.et) ? 0.6 : 1) : s.c === 2 && nuit() ? 0.75 : 1) * ((r.raf = (r.raf ?? 0) + 1) < 3 ? 0.4 : 1); // les deux premières rafales partent trop vite
  for (let i = 0; i < 3; i++) system.runTimeout(() => quiet(() => { fx(dim, "tracante", a, { direction: norm(add(u, { x: rnd(0.035), y: rnd(0.025), z: rnd(0.035) })), vitesse: 160, duree: D / 160 }); }), i * 2); sound(dim, "assaut", a, 3, 0.97 + Math.random() * 0.08);
  if (Math.random() < juste) { if (t.q) system.runTimeout(() => blesse(t.q, 7, undefined), 3); else quiet(() => t.p.applyDamage(s.gros ? 5 : 3, { cause: EntityDamageCause.entityAttack, damagingEntity: r.e })); }
}
/** Une grenade pour déloger quelqu'un qui reste à couvert */
function grenader(B, dim, s, r, P, now) {
  if (s.c !== 2 || r.t || !(r.alerte > now) || !r.vuA || now < (B.camp.grT ?? 0) || (r.sans ?? 0) < 7) return; const d = Math.hypot(r.vuA.x - s.x, r.vuA.z - s.z); if (d < 8 || d > 26 || !P.some((p) => Math.hypot(p.location.x - r.vuA.x, p.location.z - r.vuA.z) < 7)) return;
  B.camp.grT = now + [420, 300, 220][dif()]; const de_ = oeil(s), v = { x: r.vuA.x + rnd(1.4), y: r.vuA.y + 0.2, z: r.vuA.z + rnd(1.4) }; lancees.push({ dim, de: de_, v, t: 0, h: s.et === undefined ? 5 : 1.1, e: visual(dim, "arsenal:grenade_vol", de_) }); sound(dim, "goupille", de_, 2); for (const p of P) if (Math.hypot(p.location.x - v.x, p.location.z - v.z) < 9) vrai(() => hud(p, (EN ? "§6§lGRENADE §r§fmove!" : "§6§lGRENADE §r§fbouge !"), 34));
}
function vivreLancees() {
  if (!lancees.length) return; lancees = lancees.filter((g) => { g.t += PAS; const k = Math.min(1, g.t / 30), w = { x: g.de.x + (g.v.x - g.de.x) * k, y: g.de.y + (g.v.y - g.de.y) * k + Math.sin(k * 3.1416) * (g.h ?? 5), z: g.de.z + (g.v.z - g.de.z) * k }; quiet(() => g.e?.teleport(w)); if (g.t === 30) sound(g.dim, "rebond", w, 1); if (g.t < 52) return true; drop(g.e); explode(g.dim, add(g.v, { x: 0, y: 0.4, z: 0 }), { power: 0, radius: 4.6, dmg: 11, fire: false, size: 0.7, snd: "explosion_grenade" }, undefined); return false; });
}
function vivreSoldats(B, dim, now) {
  const C = B.camp; if (!C.tr?.length) return; const P = joueurs(B), vus = B.libre ? gens().filter((p) => p.dimension.id === B.d) : P, noir = nuit();
  C.tr = C.tr.filter((/** @type {any} */ s) => { if (s.pv > 0) return true; s.fin -= PAS; if (s.fin > 0) return true; oter(s); return false; });
  for (const s of C.tr) {
    if (s.pv <= 0) continue; const pres = vus.some((p) => (s.et === undefined || Math.abs(p.location.y - s.y) < 9) && Math.hypot(p.location.x - s.x, p.location.z - s.z) < PRES); let r = corpsDe.get(s.i); if (!r) corpsDe.set(s.i, (r = { alerte: 0, k: 0, ph: s.i % 10 }));
    if (s.o.t !== undefined && now < s.o.t) continue; if (!pres) { if (r.e) { drop(r.e); r.e = undefined; } if (s.o.k === "assaut" || s.o.k === "suit") { const g = s.o.k === "assaut" ? s.o : P[0]?.location; if (g) { const d = Math.hypot(g.x - s.x, g.z - s.z) || 1, v = 0.2 * PAS; if (d > 3) { s.x += ((g.x - s.x) / d) * v; s.z += ((g.z - s.z) / d) * v; } } } continue; }
    if (s.et !== undefined) r.y0 = r.yv ??= s.y; else if (s.y === undefined || r.y0 === undefined) { const h = sol(dim, s.x, s.z); if (!h) continue; if (!s.dedans) s.y = h.y + 1; r.y0 = r.yv = s.y; }
    if (!r.e?.isValid) { if (r.e) drop(r.e); r.e = visual(dim, "arsenal:escorte", s); quiet(() => { r.e?.setProperty("arsenal:equipe", s.c); if (r.e) r.e.nameTag = texteVie(s); }); r.m = r.v = undefined; if (!r.e) continue; }
    if ((now / PAS + r.ph) % 5 < 1) { penser(B, dim, s, r, P, now, noir); if (r.t === undefined) grenader(B, dim, s, r, P, now); }
    const bouge = marcher(B, dim, s, r); tirer(B, dim, s, r, now); r.yv += (s.y - r.yv) * 0.45; const vis = r.t ? (r.t.q ?? (r.t.p?.isValid ? r.t.p.location : undefined)) : bouge && r.but ? { x: r.but.x, y: s.y, z: r.but.z } : undefined;
    if (vis) { const c = (Math.atan2(-(vis.x - s.x), vis.z - s.z) * 180) / Math.PI, e = ((((c - (r.cap ?? c)) % 360) + 540) % 360) - 180; r.cap = (r.cap ?? c) + e * 0.45; } r.cap ??= s.i * 47;
    quiet(() => r.e.teleport({ x: s.x, y: r.yv, z: s.z }, { rotation: { x: 0, y: r.cap } })); const m = bouge ? 1 : 0, v = r.t ? 1 : 0; if (m !== r.m) { r.m = m; quiet(() => r.e.setProperty("arsenal:marche", m)); } if (v !== r.v) { r.v = v; quiet(() => r.e.setProperty("arsenal:vise", v)); }
    if (r.t && now % 10 < PAS) { const w = vis ?? s, site = Math.max(-40, Math.min(40, Math.round((Math.atan2(w.y - s.y, Math.max(1, r.t.d)) * 180) / Math.PI))); if (site !== r.site) { r.site = site; quiet(() => r.e.setProperty("arsenal:site", site)); } }
  }
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (!e.isValid) return; if (e.typeId === "arsenal:escorte" && !contexte && LIBRE.camp.tr.some((/** @type {any} */ x) => corpsDe.get(x.i)?.e?.id === e.id)) { avec(LIBRE.camp, () => { const s = LIBRE.camp.tr.find((/** @type {any} */ x) => corpsDe.get(x.i)?.e?.id === e.id); quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); blesse(s, damage, damageSource?.damagingEntity); }); return; }
  const C = J(); if (!C) return; const p = /** @type {any} */ (damageSource?.damagingEntity);
  if (e.typeId === "arsenal:escorte") { const s = C.tr?.find((/** @type {any} */ x) => corpsDe.get(x.i)?.e?.id === e.id); if (!s) return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); if (p && s.c === 1 && equipeDe(p.id)) return; blesse(s, damage, p); return; }
  const T = C.cib?.find((/** @type {any} */ x) => cibleDe.get(x.i)?.id === e.id); if (!T) return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); if (String(damageSource?.cause) === "entityExplosion" || (p && !equipeDe(p.id) && p.typeId !== "minecraft:player")) return; toucher(T, damage, p); // le souffle est compté une seule fois, plus bas
});

// ===================== CIBLES : CAMIONS, RADARS, MÂTS =====================
/** t : modèle, sans « arsenal: » ; route : points à suivre ; v : vitesse en blocs par battement */
export function cible(t, x, z, o = {}) { const C = J(); if (!C) return undefined; C.cib ??= []; C.id = (C.id ?? 0) + 1; const T = { i: C.id, t, x, y: o.y, z, pv: o.pv ?? 100, max: o.pv ?? 100, n: o.n ?? (EN ? "Target" : "Cible"), vu: o.vu !== false, yaw: o.yaw ?? 0, route: o.route, k: 0, v: o.v ?? 0.16, arr: 0, d: o.d, g: o.g, blinde: o.blinde }; C.cib.push(T); return T; }
export const ciblesDebout = (g) => (J()?.cib ?? []).filter((/** @type {any} */ T) => T.pv > 0 && (g === undefined || T.g === g));
/** Un lieu de mission à moins de vingt-six blocs ? */
export const lieuProche = (at) => { const C = J(); return !!C && jeu.b?.phase === "combat" && ((C.cib ?? []).some((/** @type {any} */ T) => Math.hypot(T.x - at.x, T.z - at.z) < 26) || Object.values(C.pl ?? {}).some((/** @type {any} */ L) => L?.x !== undefined && Math.hypot(L.x - at.x, L.z - at.z) < 26)); };
export function retirerCible(T) { const e = cibleDe.get(T.i); if (e) drop(e); cibleDe.delete(T.i); const C = J(); if (C?.cib) C.cib = C.cib.filter((/** @type {any} */ x) => x !== T); }
/** Appelé quand une cible est détruite ; rempli par les missions */
export const quandDetruite = /** @type {((T: any, p: any) => void)[]} */ ([]);
export function toucher(T, n, p) {
  if (!(T.pv > 0) || !(n > 0) || T.intouchable || jeu.b?.phase !== "combat") return; T.pv -= n; if (T.pv < T.max * 0.12) T.pv = 0; const dim = monde(jeu.b.d), w = { x: T.x, y: (T.y ?? 64) + 1.6, z: T.z }; for (let i = 0; i < 4; i++) fx(dim, "etincelles", add(w, { x: rnd(1.6), y: rnd(0.8), z: rnd(1.6) }), { direction: { x: rnd(1), y: 0.7, z: rnd(1) } }); T.vu = true;
  for (const q of gens()) if (equipeDe(q.id)) { const k = Math.max(0, T.pv / T.max); if (T.pv > 0 && !occupe(q)) hud(q, `§6${T.n} §f${"■".repeat(Math.ceil(k * 12))}§8${"□".repeat(12 - Math.ceil(k * 12))}`, 30); } if (T.pv > 0) return;
  T.pv = 0; const e = cibleDe.get(T.i); if (e) drop(e); cibleDe.delete(T.i); explode(dim, w, { power: 3, radius: 7, dmg: 24, fire: true, size: 2.2, snd: "explosion" }, undefined); fx(dim, "coeur_feu", w, { taille: 2 }); for (const q of gens()) if (equipeDe(q.id)) { own(q, "elimine", 0.9); hud(q, (EN ? `§a§l${T.n.toUpperCase()} DESTROYED` : `§a§l${T.n.toUpperCase()} DÉTRUIT`), 60); if (flat(q.location, w) < 60) shake(q, 0.4, 0.5, "positional"); } for (const f of quandDetruite) quiet(() => f(T, p));
}
system.run(() => { surExplosion.push((dim, pos, K) => { const B = jeu.b, C = B?.camp; if (!C?.cib?.length || dim.id !== B.d || K.blank) return; for (const T of [...C.cib]) { if (!(T.pv > 0)) continue; const d = Math.hypot(T.x - pos.x, (T.y ?? pos.y) + 1.5 - pos.y, T.z - pos.z), r = K.radius + 1.5; if (d < r) toucher(T, Math.max(4, K.dmg * (1.25 - d / r)) * (K.radius < 5.5 ? T.blinde ?? 1 : 1), undefined); } }); });
/** Où viser pour toucher une cible qui roule, si le tir met s secondes à arriver */
export function avance(T, s = 9) { if (!T.route || T.arr) return { x: T.x, z: T.z }; let x = T.x, z = T.z, k = T.k, reste = T.v * 20 * s; while (reste > 0 && k < T.route.length) { const [a, b] = T.route[k], d = Math.hypot(a - x, b - z); if (d > reste) { x += ((a - x) / d) * reste; z += ((b - z) / d) * reste; break; } reste -= d; x = a; z = b; k++; } return { x, z }; }
function vivreCibles(B, dim, now) {
  for (const T of B.camp.cib ?? []) {
    if (!(T.pv > 0)) continue; const proche = gens().some((p) => p.dimension.id === B.d && Math.hypot(p.location.x - T.x, p.location.z - T.z) < 180);
    if (T.route && T.k < T.route.length && !(T.arr > now)) { const [a, b] = T.route[T.k], dx = a - T.x, dz = b - T.z, d = Math.hypot(dx, dz) || 1; T.ux = (T.ux ?? dx / d) * 0.9 + (dx / d) * 0.1; T.uz = (T.uz ?? dz / d) * 0.9 + (dz / d) * 0.1; const n = Math.hypot(T.ux, T.uz) || 1; T.x += (T.ux / n) * T.v * PAS; T.z += (T.uz / n) * T.v * PAS; T.yaw = (Math.atan2(-T.ux, T.uz) * 180) / Math.PI; if (d < 4) T.k++; if (T.k >= T.route.length) T.fini = true; }
    if (T.y === undefined || (T.route && now % 4 < PAS)) { const s = sol(dim, T.x, T.z); if (s) T.yb = s.y + 1; if (T.y === undefined) T.y = T.yb; } if (T.y === undefined) continue; if (T.yb !== undefined) T.y += Math.max(-0.5, Math.min(0.5, (T.yb - T.y) * 0.25));
    let e = cibleDe.get(T.i); if (!e?.isValid) { if (e) { drop(e); cibleDe.delete(T.i); } if (!proche) continue; e = visual(dim, "arsenal:" + T.t, { x: T.x, y: T.y, z: T.z }); if (!e) continue; cibleDe.set(T.i, e); quiet(() => e.teleport({ x: T.x, y: T.y, z: T.z }, { rotation: { x: 0, y: T.yaw } })); for (const [k, v] of Object.entries(T.d ?? {})) quiet(() => e.setProperty("arsenal:" + k, /** @type {any} */ (v))); }
    if (T.route) { const roule = T.k < T.route.length && !(T.arr > now); quiet(() => e.teleport({ x: T.x, y: T.y, z: T.z }, { rotation: { x: 0, y: T.yaw } })); if (T.r !== roule) { T.r = roule; quiet(() => e.setProperty("arsenal:roule", roule ? 1 : 0)); } if (roule && now % 6 < PAS) fx(dim, "gerbe_terre", { x: T.x - (T.ux ?? 0) * 4 + rnd(2), y: T.y + 0.2, z: T.z - (T.uz ?? 0) * 4 + rnd(2) }); if (roule && now % 24 < PAS) sound(dim, "art_moteur", { x: T.x, y: T.y, z: T.z }, 2, 0.8); }
  }
}
boucle(() => { const B = jeu.b; if (!B?.camp || B.pause || (B.phase !== "combat" && B.phase !== "prep")) return; const dim = quiet(() => monde(B.d)), now = system.currentTick; if (!dim) return; quiet(() => vivreCibles(B, dim, now)); if (B.phase === "combat") { quiet(() => vivreSoldats(B, dim, now)); quiet(vivreLancees); } }, PAS);
/** Ceux de l'intérieur s'en vont */
export function vider() { const C = J(); if (!C?.tr) return; for (const s of C.tr) if (s.et !== undefined) oter(s); C.tr = C.tr.filter((/** @type {any} */ s) => s.et === undefined); }
/** Fait disparaître tout le monde */
export function fermerTroupes() { for (const r of corpsDe.values()) if (r.e) drop(r.e); corpsDe.clear(); for (const e of cibleDe.values()) drop(e); cibleDe.clear(); for (const g of lancees) drop(g.e); lancees = []; }
// une image restée dans un morceau de terrain déchargé disparaît dès qu'il revient
const IMAGES = new Set(["arsenal:escorte", "arsenal:convoi", "arsenal:camp_mat", "arsenal:camp_radar"]);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && IMAGES.has(entity.typeId) && !live.has(entity.id)) entity.remove(); }), 6));

/** Fait vivre les soldats libres ; appelé par aventure.js un battement sur deux */
export function vivreLibres() { const C = LIBRE.camp; if (C.tr.length) { const dim = quiet(() => monde(LIBRE.d)); if (dim) avec(C, () => quiet(() => vivreSoldats(LIBRE, dim, system.currentTick))); } if (lancees.length && !(jeu.b?.camp && jeu.b.phase === "combat")) quiet(vivreLancees); }
export function oublierGroupe(g) { avec(LIBRE.camp, () => { for (const s of LIBRE.camp.tr) if (s.g === g) oter(s); LIBRE.camp.tr = LIBRE.camp.tr.filter((/** @type {any} */ s) => s.g !== g); }); }
