import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, BlockVolume, CommandPermissionLevel, EasingType, StructureSaveMode } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { panneau } from "./menus.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, hud, state, live, ask, creative, imposer, takeAmmo, countAmmo, world_, monde } from "./main.js";
import { bases, flat, raze, save as saveBases, stopAll } from "./missiles.js";
import { friend, pickTarget, sendPlane } from "./radar.js";
import { COUL, chef, equipeDe, jeu, enLigne } from "./equipes.js";
import { at, local, pt, sauverForts, tousForts, vie, working } from "./forts.js";
import { tour } from "./etages.js";
import { absent, quitter, rappel, rentrer, suivre, ecran } from "./corps.js";
import { retire } from "./bastion.js";
import { eteindre } from "./mur.js";
import { bouclierDe, lever, orbital, toutPret } from "./soutien.js";
import { faisceau } from "./canon.js";
import { PLANS } from "./plans.js";
import { baroud, vivreBaroud } from "./moments.js";
import { relance } from "./ligne.js";
const boucle = boucles("orbite");

// ===================== L'ANTENNE DE GUIDAGE =====================
// Réacteur détruit : l'attaquant a cent secondes pour poser une antenne près de la base ennemie, puis il la protège soixante secondes.
const ITEM = "arsenal:guidage", PV = 240, COMPTE = 60, POSE = 100, PRES = 6, LOIN = 70, REPRISE = 200;
/** Ce qu'il faut faire quand la frappe est finie, ou repoussée ; rempli par la bataille */
export const suites = { frappe: /** @type {(F: any, e: any, a: any) => void} */ (() => {}), reprise: /** @type {(F: any, e: any) => void} */ (() => {}), sauver: () => {} };
const equipe = (c) => jeu.b?.eq.find((/** @type {any} */ e) => e.c === c), laBase = (id) => tousForts().find((F) => F.id === id), membres = (e) => gens().filter((p) => e?.ids.includes(p.id));
const titre = (p, a, b, t = 70) => { if (/** @type {any} */ (state(p)).scope) { hud(p, `${a} §r${b}`, t); return; } quiet(() => p.onScreenDisplay.setTitle(a, { subtitle: b, fadeInDuration: 5, stayDuration: t, fadeOutDuration: 12 })); };
/** @type {any} */
let ant;
/** Le réacteur vient de tomber : vrai si la partie continue avec l'antenne */
export function sursis(F, e, qui, quoi) {
  const B = jeu.b, a = qui && equipeDe(qui); if (!B || !tour(F) || !a || a === e || a.out) return false; if (B.final?.f === F.id) return true; F.hp = 0; couper(F);
  if (B.final || B.file?.length) { // une autre frappe est en route : celle-ci attend son tour
    (B.file ??= []).push({ f: F.id, e: e.c, a: a.c, q: qui, quoi }); for (const p of gens()) { const m = equipeDe(p.id); if (m === a) { titre(p, (EN ? "§l§aENEMY REACTOR DESTROYED" : "§l§aRÉACTEUR ENNEMI DÉTRUIT"), (EN ? "§7another strike is being prepared, yours comes right after" : "§7une autre frappe se prépare, la tienne vient juste après"), 90); own(p, "elimine"); } else if (m === e) { titre(p, (EN ? "§l§4REACTOR OFFLINE" : "§l§4RÉACTEUR À L'ARRÊT"), (EN ? "§7another strike is being prepared, get ready to defend" : "§7une autre frappe se prépare, prépare-toi à défendre"), 90); own(p, "alarme_combat"); } } return true;
  }
  ouvrir(F, e, a, qui, quoi); return true;
}
/** Début du compte à rebours pour poser l'antenne */
function ouvrir(F, e, a, qui, quoi) {
  jeu.b.final = { f: F.id, e: e.c, a: a.c, q: qui, quoi, ph: 0, t: POSE, pv: PV }; baroud(F, e, jeu.b.final);
  for (const p of gens()) { const m = equipeDe(p.id); if (m === a) { titre(p, (EN ? "§l§aENEMY REACTOR DESTROYED" : "§l§aRÉACTEUR ENNEMI DÉTRUIT"), enLigne() ? (EN ? "§7hold on: the orbital strike comes right after" : "§7tiens bon : la frappe orbitale arrive juste après") : (EN ? "§7place the guidance antenna outside, near their base" : "§7pose l'antenne de guidage dehors, près de leur base"), 90); own(p, "elimine"); if (!enLigne()) donner(p); } else if (m === e) { titre(p, (EN ? "§l§4REACTOR OFFLINE" : "§l§4RÉACTEUR À L'ARRÊT"), enLigne() ? (EN ? "§7last salvo: hit hard enough to survive" : "§7dernière salve : frappe assez fort pour survivre") : (EN ? "§7they are going to guide an orbital strike: destroy their antenna" : "§7ils vont guider une frappe orbitale : détruis leur antenne"), 90); own(p, "alarme_combat"); } else if (m) hud(p, (EN ? `§6The ${COUL[e.c].n.toLowerCase()} reactor has fallen` : `§6Le réacteur ${COUL[e.c].n.toLowerCase()} est tombé`), 80); }
}
/** Réacteur tombé pendant une autre frappe : son tour arrive */
function suivante() {
  const B = jeu.b; while (B && !B.final && B.file?.length) { const N = B.file.shift(), F = laBase(N.f), e = equipe(N.e), a = equipe(N.a); if (!F || !e || e.out) continue; if (!a || a.out) { relancer(F, e, (EN ? "the aiming team is eliminated" : "l'équipe qui visait est éliminée")); continue; } ouvrir(F, e, a, N.q, N.quoi); }
  suites.sauver();
}
function donner(p) { quiet(() => imposer(p, ITEM)); }
/** Plus de courant du tout : les batteries dorment tant que le réacteur est mort */
function couper(F) { const t = Date.now() + 2500; for (const b of bases) if (b.lot === F.id && (b.emp ?? 0) < t) b.emp = t; }
function surface(dim, x, z) { return quiet(() => dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })?.location.y); }
function planter(F, w, p) {
  const N = jeu.b?.final; if (!N || N.ph !== 0 || N.bar > 0) return false; const dim = monde(F.d), at_ = { x: Math.floor(w.x) + 0.5, y: w.y, z: Math.floor(w.z) + 0.5 };
  N.ph = 1; N.t = COMPTE; N.pv = PV; N.pos = at_; for (const q of membres(equipe(N.a))) takeAmmo(q, ITEM, 64); dresser(dim, N);
  sound(dim, "mat_ouvert", at_, 4); for (let i = 0; i < 12; i++) fx(dim, "onde_sol", at_, { direction: { x: Math.cos(i * 0.52), y: 0.1, z: Math.sin(i * 0.52) } });
  for (const q of gens()) { const m = equipeDe(q.id); if (!m) continue; titre(q, m.c === N.a ? (EN ? "§l§6PROTECT THE ANTENNA" : "§l§6PROTÈGE L'ANTENNE") : (EN ? "§l§4DESTROY THE ANTENNA" : "§l§4DÉTRUIS L'ANTENNE"), (EN ? `§7orbital strike in ${COMPTE} seconds` : `§7frappe orbitale dans ${COMPTE} secondes`), 80); own(q, "corne", 0.9); } void p; return true;
}
function dresser(dim, N) { const e = quiet(() => dim.getEntities({ type: "arsenal:guidage_pose", location: N.pos, maxDistance: 2 }))?.[0] ?? quiet(() => dim.spawnEntity("arsenal:guidage_pose", N.pos)); if (!e) return undefined; live.add(e.id); quiet(() => { e.teleport(N.pos); e.setProperty("arsenal:equipe", N.a); e.setProperty("arsenal:actif", 1); e.nameTag = (EN ? "§6Guidance antenna" : "§6Antenne de guidage"); }); ant = e; return e; }
function oter() { const e = ant; ant = undefined; if (e) { live.delete(e.id); quiet(() => e.remove()); } }
/** Repoussé : le réacteur repart à vingt pour cent */
function reprise(why) {
  const B = jeu.b, N = B?.final; if (!N) return; const F = laBase(N.f), e = equipe(N.e); B.final = undefined; for (const q of gens()) takeAmmo(q, ITEM, 64); if (N.pos) { const dim = monde(B.d); report(dim, N.pos, "explosion", "explosion_loin", 1.4, 260); fx(dim, "exp_boule", N.pos, { taille: 1.2 }); fx(dim, "exp_flash", N.pos, { taille: 2 }); } oter(); if (F && e) relancer(F, e, why);
}
function relancer(F, e, why) {
  F.hp = REPRISE; relance(F); for (const b of bases) if (b.lot === F.id) b.emp = 0; saveBases(); sauverForts(); lever(F, 14, 450); toutPret(F);
  for (const q of gens()) { const m = equipeDe(q.id); if (m) { titre(q, m === e ? (EN ? "§l§aREACTOR RESTARTED" : "§l§aRÉACTEUR RELANCÉ") : (EN ? `§l${COUL[e.c].c}REACTOR RESTARTED` : `§l${COUL[e.c].c}RÉACTEUR RELANCÉ`), (EN ? `§7${why}: it restarts at 20%` : `§7${why} : il repart à 20 %`), 80); own(q, m === e ? "elimine" : "fin_alerte", 0.9); } } suites.reprise(F, e);
}
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== ITEM) return; const N = jeu.b?.final, m = equipeDe(p.id); if (N?.bar > 0 && m?.c === N.a) { hud(p, (EN ? `§6Wait for the end of their final salvo: ${N.bar} s` : `§6Attends la fin de leur baroud : ${N.bar} s`), 50); return; } if (!N || N.ph !== 0 || m?.c !== N.a) { hud(p, (EN ? "§7The antenna is used when an enemy reactor is destroyed" : "§7L'antenne sert quand un réacteur ennemi est détruit"), 50); return; }
  const F = laBase(N.f); if (!F) return; const h = quiet(() => rayBloc(p.dimension, p.getHeadLocation(), p.getViewDirection(), { maxDistance: 7, includePassableBlocks: false })), w = h ? { x: h.block.location.x, y: h.block.location.y + 1, z: h.block.location.z } : { x: p.location.x, y: Math.floor(p.location.y + 0.1), z: p.location.z }, d = flat(w, F), top = surface(p.dimension, w.x, w.z);
  const why = p.dimension.id !== F.d ? (EN ? "wrong world" : "mauvais monde") : d < PLANS[F.t].R + PRES ? (EN ? "too close to their base, step back a little" : "trop près de leur base, recule un peu") : d > LOIN ? (EN ? `too far from their base (${Math.round(d)} blocks, ${LOIN} at most)` : `trop loin de leur base (${Math.round(d)} blocs, ${LOIN} au plus)`) : top !== undefined && top > w.y + 0.5 ? (EN ? "it needs open sky above" : "il faut le ciel au-dessus") : "";
  if (why) { own(p, "etabli_erreur"); hud(p, (EN ? "§cAntenna: " : "§cAntenne : ") + why, 60); return; } planter(F, w, p);
});
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId !== "arsenal:guidage_pose") return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const N = jeu.b?.final; if (!N || N.ph !== 1) return; const p = /** @type {any} */ (damageSource?.damagingEntity), m = p && equipeDe(p.id); if (m?.c === N.a) return;
  N.pv -= Math.min(55, damage); fx(e.dimension, "etincelles", add(e.location, { x: 0, y: 1, z: 0 }), { direction: { x: rnd(1), y: 0.6, z: rnd(1) } }); sound(e.dimension, "impact_metal", e.location, 1.6);
  if (p?.typeId === "minecraft:player") hud(p, (EN ? `§6Antenna: ${Math.max(0, Math.round((N.pv / PV) * 100))}%` : `§6Antenne : ${Math.max(0, Math.round((N.pv / PV) * 100))} %`), 25); if (N.pv <= 0) { if (p?.typeId === "minecraft:player") { const s = jeu.b.st[p.id]; if (s) s.ant = (s.ant ?? 0) + 1; } reprise((EN ? "antenna destroyed" : "antenne détruite")); }
});
boucle(() => {
  const B = jeu.b, N = B?.final; if (!N) { if (ant) oter(); if (B?.phase === "combat" && B.file?.length) suivante(); return; } if (N.ph === 2) return; if (B.phase !== "combat" || B.pause) return; for (const o of B.file ?? []) { const G = laBase(o.f); if (G) couper(G); }
  const F = laBase(N.f), e = equipe(N.e), a = equipe(N.a); if (!F || !e || !a || e.out) { B.final = undefined; return; } if (a.out) { reprise((EN ? "the attacking team is eliminated" : "l'équipe attaquante est éliminée")); return; } const dim = monde(B.d); if (vivreBaroud(F, e, N, reprise)) return; if (enLigne()) { N.ph = 2; oter(); cinema(F, e, a); return; } couper(F); N.t--;
  if (N.ph === 0) {
    if (a.ia && N.t < POSE - 14) { const G = laBase(a.fort) ?? { x: F.x + 1, z: F.z }, v = Math.atan2(G.z - F.z, G.x - F.x) + rnd(1.2), r = PLANS[F.t].R + 14 + Math.random() * 16, x = F.x + Math.cos(v) * r, z = F.z + Math.sin(v) * r, y = surface(dim, x, z); if (y !== undefined) planter(F, { x, y: y + 1, z }); return; }
    if (N.t % 10 === 5) for (const p of membres(a)) donner(p);
    for (const p of membres(a)) if (N.t % 2 === 0) hud(p, (EN ? `§6§lGUIDANCE ANTENNA §r§7place it outside, within ${LOIN} blocks of their base §8- §f${N.t} s` : `§6§lANTENNE DE GUIDAGE §r§7pose-la dehors, à moins de ${LOIN} blocs de leur base §8- §f${N.t} s`), 45); for (const p of membres(e)) if (N.t % 2 === 0) hud(p, (EN ? `§c§lSTOP THEM FROM PLACING THE ANTENNA §r§f${N.t} s` : `§c§lEMPÊCHE-LES DE POSER L'ANTENNE §r§f${N.t} s`), 45);
    if (N.t <= 0) reprise((EN ? "no antenna placed" : "aucune antenne posée")); return;
  }
  const g = ant?.isValid ? ant : dresser(dim, N), urg = N.t <= 10; void g;
  for (const p of gens()) { const m = equipeDe(p.id); if (p.dimension.id !== B.d) continue; quiet(() => p.spawnParticle("arsenal:cible", add(N.pos, { x: 0, y: 1.4, z: 0 }))); if (m) { own(p, urg ? "bip" : "radar_bip", 0.5, urg ? 1.4 : 0.8 + (COMPTE - N.t) / 90); hud(p, (EN ? `${m.c === N.a ? "§6§lPROTECT THE ANTENNA" : "§c§lDESTROY THE ANTENNA"} §r§f${N.t} s §8| §7antenna ${Math.max(0, Math.round((N.pv / PV) * 100))}% §8| §7${Math.round(flat(p.location, N.pos))} m away` : `${m.c === N.a ? "§6§lPROTÈGE L'ANTENNE" : "§c§lDÉTRUIS L'ANTENNE"} §r§f${N.t} s §8| §7antenne ${Math.max(0, Math.round((N.pv / PV) * 100))} % §8| §7à ${Math.round(flat(p.location, N.pos))} m`), 25); } }
  if (e.ia && [46, 30, 14].includes(N.t)) for (let i = 0; i < [2, 3, 5][B.opts.ia ?? 1]; i++) quiet(() => sendPlane(/** @type {any} */ ({ id: F.o, name: F.on, dimension: dim, location: pt(F, 0, 4, 0), isValid: false, getViewDirection: () => ({ x: 0, y: 0, z: 1 }) }), "drone", { cx: Math.round(N.pos.x + rnd(3)), cy: N.pos.y, cz: Math.round(N.pos.z + rnd(3)), exact: true }, { foe: F.o, v: 1, mute: i > 0, late: i * 9 }));
  if (N.t === 6) for (const p of gens()) own(p, "sirene", 0.8); if (N.t > 0) return;
  N.ph = 2; oter(); cinema(F, e, a);
}, 20);

// ===================== LA FRAPPE ORBITALE =====================
// Une barre géante, lâchée par un satellite, perce les nuages, traverse les douze étages et soulève le sol en vague.
const RAYON = 11, FOND = 80, NOIR = { red: 0, green: 0, blue: 0 }, T = { espace: 26, ouvre: 38, lache: 108, air: 158, sol: 200, choc: 236, puits: 322, fin: 396, bout: 474 };
const lisse = (x) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
const nomPuits = (F) => "arsenal:puits_" + F.id, centre = (F, y) => pt(F, 5, y, 0);
function boite(F) { const a = at(F, 5 - RAYON - 1, 0, -RAYON - 1), b = at(F, 5 + RAYON + 1, 0, RAYON + 1); return { from: { x: Math.min(a.x, b.x), y: F.y - FOND - 1, z: Math.min(a.z, b.z) }, to: { x: Math.max(a.x, b.x), y: F.y + 12, z: Math.max(a.z, b.z) } }; }
/** Creuse le puits en vingt-trois tranches ; le terrain d'avant est gardé */
function* creuser(F, dim) {
  const c = at(F, 5, 0, 0); for (let i = 0; i <= RAYON; i++) for (const s of i ? [-1, 1] : [1]) { const w = Math.floor(Math.sqrt((RAYON + 0.4) ** 2 - i * i)); quiet(() => dim.fillBlocks(new BlockVolume({ x: c.x - w, y: F.y - FOND, z: c.z + i * s }, { x: c.x + w, y: F.y + 12, z: c.z + i * s }), "minecraft:air", { ignoreChunkBoundErrors: true })); if (s < 0 || !i) yield; }
  // bords fondus : chaque dalle tranchée rougeoie, et la matière a coulé en dessous
  const bord = []; for (let x = -RAYON - 2; x <= RAYON + 2; x++) for (let z = -RAYON - 2; z <= RAYON + 2; z++) { const d = Math.hypot(x, z); if (d > RAYON + 0.4 && d < RAYON + 1.7) bord.push([x, z]); } let n = 0;
  const fond_ = (x, y, z, t) => { const b = quiet(() => dim.getBlock({ x: c.x + x, y: F.y + y, z: c.z + z })); if (b && !b.isAir && !b.isLiquid) quiet(() => b.setType(t)); };
  for (const s of [0, ...PLANS[F.t].et.map((/** @type {any} */ e) => e.s)]) { for (const [x, z] of bord) { if (Math.random() < 0.16) { fond_(x, s, z, "minecraft:blackstone"); continue; } fond_(x, s, z, "minecraft:magma"); const l = Math.floor(Math.random() * Math.random() * 5); for (let k = 1; k <= l; k++) fond_(x, s - k, z, k === l || Math.random() < 0.4 ? "minecraft:blackstone" : "minecraft:magma"); if (++n % 34 === 0) yield; } }
  for (let k = 0; k < 240; k++) { const a = Math.random() * 6.283, r = Math.random() * RAYON, b = quiet(() => dim.getBlock({ x: Math.floor(c.x + 0.5 + Math.cos(a) * r), y: F.y - FOND - 1, z: Math.floor(c.z + 0.5 + Math.sin(a) * r) })); if (b && !b.isAir) quiet(() => b.setType("minecraft:magma")); if (k % 80 === 79) yield; }
}
/** Rend le terrain et la base tels qu'avant la frappe */
export function reboucher(F) { const dim = monde(F.d), { from } = boite(F); ecarter(F); quiet(() => { world.structureManager.place(nomPuits(F), dim, from, { includeEntities: false }); world.structureManager.delete(nomPuits(F)); }); F.puits = undefined; F.fix = true; sauverForts(); }
/** Personne ne doit se retrouver muré : tous ceux qui sont dans la base ou le puits remontent dehors */
function ecarter(F) {
  const dim = monde(F.d), R = PLANS[F.t].R; for (const p of gens()) { const c = absent(p), l = c?.loc ?? p.location, a = Math.random() * 6.283, x = F.x + Math.cos(a) * (R * 1.45 + 5), z = F.z + Math.sin(a) * (R * 1.45 + 5); if ((c?.d ?? p.dimension.id) !== F.d || Math.max(Math.abs(l.x - F.x), Math.abs(l.z - F.z)) > R + 1.5 || l.y > F.y + 13 || l.y < F.y - 95) continue;
    const w = { x, y: (surface(dim, x, z) ?? F.y) + 1.1, z }; if (c) c.loc = w; else quiet(() => { p.teleport(w, { dimension: dim }); p.addEffect("resistance", 60, { amplifier: 4, showParticles: false }); hud(p, (EN ? "§6The shaft is filling in: you were moved up to the surface" : "§6Le puits se rebouche : tu es remonté à la surface"), 70); }); }
}
/** Puits dont le sort est en train d'être choisi par un joueur */
export const enChoix = new Set();
/** @type {Map<string, number>} */
const chantiers = new Map();
// Un puits oublié (monde fermé, bataille arrêtée) se rebouche tout seul, dès que son terrain est chargé
boucle(() => {
  for (const F of tousForts()) {
    if (!F.puits || working(F) || jeu.b?.eq.some((/** @type {any} */ e) => e.fort === F.id) || enChoix.has(F.id)) continue; const dim = quiet(() => monde(F.d)), R = PLANS[F.t].R, id = "puits_" + F.id; if (!dim) continue;
    if (!chantiers.has(F.id)) { chantiers.set(F.id, 0); quiet(() => { world.tickingAreaManager.createTickingArea(id, { dimension: dim, from: { x: F.x - R - 2, y: 0, z: F.z - R - 2 }, to: { x: F.x + R + 2, y: 0, z: F.z + R + 2 } }).catch((e) => noter(e)); }); continue; }
    if (![-1, 0, 1].every((a) => [-1, 0, 1].every((b) => quiet(() => dim.getBlock({ x: F.x + a * R, y: F.y, z: F.z + b * R }))))) continue;
    reboucher(F); chantiers.delete(F.id); system.runTimeout(() => quiet(() => world.tickingAreaManager.removeTickingArea(id)), 1200); for (const p of gens()) if (p.dimension.id === F.d && flat(p.location, F) < 200) hud(p, (EN ? "§aThe orbital strike shaft is filled in, the base is being rebuilt" : "§aLe puits de la frappe orbitale est rebouché, la base se reconstruit"), 100);
  }
}, 40);
/** Oublie le terrain d'avant : le puits reste */
export const oublier = (F) => { quiet(() => world.structureManager.delete(nomPuits(F))); };
/** L'anneau de terre se soulève pour de vrai, un instant, puis retombe */
function vague(F, dim, r, leves) {
  const c = centre(F, 0), n = Math.round(r * 3.1); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r, x = Math.floor(c.x + Math.cos(a) * r), z = Math.floor(c.z + Math.sin(a) * r), b = quiet(() => dim.getTopmostBlock({ x, z })); if (!b || b.isLiquid || !/grass_block|dirt|sand|stone|podzol|snow$|gravel|terracotta|moss_block|mycelium/.test(b.typeId) || b.typeId.startsWith("arsenal")) continue; if (tousForts().some((o) => o !== F && o.d === F.d && flat(o, { x, z }) < PLANS[o.t].R + 2) || bases.some((o) => o.d === F.d && flat(o, { x, z }) < 3)) continue; const u = quiet(() => b.above()); if (!u?.isAir) continue; const P = b.permutation; quiet(() => u.setPermutation(P)); leves.push({ b: u, P, t: system.currentTick + 5 }); }
}
const retombe = (leves, tout = false) => { const now = system.currentTick; for (let i = leves.length - 1; i >= 0; i--) if (tout || leves[i].t <= now) { const o = leves[i]; quiet(() => { if (o.b.typeId === o.P.type.id) o.b.setType("minecraft:air"); }); leves.splice(i, 1); } };
/** Vingt secondes, vues par tout le monde */
export function cinema(F, e, a, essai) {
  const B = essai ?? jeu.b, dim = monde(F.d), t0 = system.currentTick, loin = world_("loin") !== false, l = gens().filter((p) => p.dimension.id === F.d), S = { x: F.x + 0.5, y: 284, z: F.z + 0.5 }, C0 = centre(F, 1), E = /** @type {Record<string, any>} */ ({}), leves = /** @type {any[]} */ ([]), vus = /** @type {any[]} */ ([]); if (!B) return;
  B.phase = "cine"; if (!essai) suites.sauver(); stopAll(); const heure = quiet(() => world.getTimeOfDay()); quiet(() => { const b = boite(F); world.structureManager.delete(nomPuits(F)); world.structureManager.createFromWorld(nomPuits(F), dim, b.from, b.to, { includeEntities: false, saveMode: StructureSaveMode.World }); });
  const fondu = (c, i, h, o) => { for (const p of vus.length ? vus : l) quiet(() => p.camera.fade({ fadeColor: c, fadeTime: { fadeInTime: i, holdTime: h, fadeOutTime: o } })); }, dire = (n, v = 1, k = 1) => { for (const p of l) own(p, n, v, k); };
  const naitre = (k, type, w) => { const x = quiet(() => dim.spawnEntity("arsenal:" + type, w)); if (x) { live.add(x.id); quiet(() => x.setRotation({ x: k === "marteau" ? 90 : 0, y: 0 })); E[k] = x; } return x; }, mourir = (k) => { const x = E[k]; if (x) { live.delete(x.id); quiet(() => x.remove()); delete E[k]; } }, prop = (k, n, v) => quiet(() => E[k]?.setProperty("arsenal:" + n, v)), place = (k, w) => quiet(() => E[k]?.teleport(w, k === "marteau" ? { rotation: { x: 90, y: 0 } } : undefined));
  for (const p of l) { quiet(() => rappel.get(p.id)?.(" ")); if (absent(p)) rentrer(p); state(p).menu = t0 + 100000; } fondu(NOIR, 0.35, 1.1, 0.5); dire("corne", 0.8, 0.7);
  system.runTimeout(() => { quiet(() => world.setTimeOfDay(12350)); if (loin) for (const p of l) if (p.isValid && quitter(p)) vus.push(p); }, 8);
  // chaque plan : où est la caméra, et ce qu'elle regarde
  const face = (w, cam) => { const u = norm(sub(cam, w)); prop("planete", "cap", Math.round((Math.atan2(-u.x, u.z) * 1800) / Math.PI)); prop("planete", "site", Math.round((Math.asin(u.y) * 1800) / Math.PI)); };
  const Pl = add(S, { x: 6, y: -60, z: -44 }), cote = Math.atan2(B.c.z - F.z, B.c.x - F.x) + 0.35, v0 = { x: Math.cos(cote), z: Math.sin(cote) }; let marteau = 0, solCam = F.y, dig = /** @type {any} */ (undefined), onde = 0, secoue = 0, mort = false;
  const dehors = (r, h) => { const x = C0.x + v0.x * r, z = C0.z + v0.z * r; return { x, y: Math.max(F.y, surface(dim, x, z) ?? F.y) + h, z }; };
  const finir = () => { if (mort) return; mort = true; system.clearRun(run); retombe(leves, true); for (const k of Object.keys(E)) mourir(k); quiet(() => { if (heure !== undefined) world.setTimeOfDay(heure); });
    const dos = dehors(PLANS[F.t].R + 9, 1.2); for (const p of l) quiet(() => { if (!p.isValid) return; const c = absent(p); if (c && Math.max(Math.abs(c.loc.x - F.x), Math.abs(c.loc.z - F.z)) <= PLANS[F.t].R + 2) c.loc = { x: dos.x + rnd(3), y: dos.y, z: dos.z + rnd(3) }; else if (!c && Math.max(Math.abs(p.location.x - F.x), Math.abs(p.location.z - F.z)) <= PLANS[F.t].R + 2) p.teleport(dos); p.camera.fade({ fadeColor: NOIR, fadeTime: { fadeInTime: 0.1, holdTime: 0.7, fadeOutTime: 0.6 } }); p.camera.clear(); p.camera.setFov(); rentrer(p); state(p).menu = system.currentTick + 8; });
    if (essai) { essai.fin(); return; }
    if (jeu.b === B) { B.final = undefined; B.phase = "combat"; F.puits = 1; sauverForts(); suites.frappe(F, e, a); } };
  const run = boucle(() => { try { plan(); } catch (e) { noter(e); finir(); } }, 1);
  function plan() {
    const t = system.currentTick - t0; if (t > T.bout || (essai ? !!jeu.b : jeu.b !== B)) return finir(); if (t < T.espace - 8) return; let cam, but, fov = 60;
    retombe(leves);
    if (t < T.air) { // ----- dans l'espace
      if (t === T.espace - 8) { naitre("espace", "espace", S); naitre("planete", "planete", Pl); naitre("satellite", "satellite", S); prop("satellite", "cap", 25); } if (t === T.espace) dire("radar_tour", 0.5, 0.4);
      if (t === T.ouvre) { prop("satellite", "ouvert", 1); dire("servo", 0.7, 0.45); } if (t === T.ouvre + 26 || t === T.ouvre + 48) dire("tube_verrou", 0.6, 0.6); if (t % 9 === 0 && t < T.lache) fx(dim, "poussiere_noire", add(S, { x: 0, y: 2, z: 8 }));
      if (t === T.lache - 14) dire("alerte_critique", 0.4, 0.8); if (t === T.lache) { prop("satellite", "pousse", 1); prop("satellite", "marteau", 0); dire("tube_verrou", 1, 0.45); dire("vapeur", 0.8, 0.7); for (let i = 0; i < 14; i++) fx(dim, "gaz_propulseur", add(S, { x: Math.cos(i * 0.45) * 2, y: -2, z: Math.sin(i * 0.45) * 2 }), { direction: { x: Math.cos(i * 0.45), y: -0.5, z: Math.sin(i * 0.45) } }); } if (t === T.lache + 16) prop("satellite", "pousse", 0);
      if (t === T.lache + 26) { naitre("marteau", "marteau", add(S, { x: 0, y: -14, z: 0 })); marteau = S.y - 14; } if (t > T.lache + 26) { marteau -= 0.25 + (t - T.lache - 26) * 0.045; place("marteau", { x: S.x, y: marteau, z: S.z }); }
      const k = lisse((t - T.espace) / (T.lache - T.espace)), j = lisse((t - T.lache) / 38), az = 0.75 - k * 0.62 - j * 0.75, el = 0.16 + k * 0.1 + j * 0.46, d = 35 - k * 6 + j * 9; cam = add(S, { x: Math.sin(az) * Math.cos(el) * d, y: Math.sin(el) * d, z: Math.cos(az) * Math.cos(el) * d }); but = add(S, { x: 0, y: -2 - j * 11, z: 0 }); fov = 66 - k * 10; const Pj = { ...Pl, y: Pl.y + j * 14 }; place("planete", Pj); face(Pj, cam);
      if (t === T.air - 5) fondu({ red: 1, green: 0.62, blue: 0.3 }, 0.2, 0.2, 0.35);
    } else if (t < T.sol) { // ----- la rentrée dans l'air : elle rougit
      if (t === T.air) { for (const k of ["espace", "planete", "satellite", "marteau"]) mourir(k); naitre("marteau", "marteau", { x: C0.x, y: 312, z: C0.z }); marteau = 312; prop("marteau", "chaleur", 1); dire("hs_dague", 0.8, 0.6); dire("vol_missile", 1, 0.5); }
      const j = (t - T.air) / (T.sol - T.air); marteau -= 1.6 + j * 1.6; place("marteau", { x: C0.x, y: marteau, z: C0.z }); if (t === T.air + 13) prop("marteau", "chaleur", 2); if (t === T.air + 27) prop("marteau", "chaleur", 3); const h = { x: C0.x, y: marteau, z: C0.z };
      for (let i = 0; i < 3; i++) fx(dim, "flamme_missile", add(h, { x: rnd(2), y: 4 + i * 2, z: rnd(2) }), { direction: { x: 0, y: 1, z: 0 } }); fx(dim, "trainee", h, { seg: { x: 0, y: 12, z: 0 }, n: 10, duree: 14, vent: { x: 1, y: 0, z: 0 }, gros: 2 });
      cam = { x: C0.x + 21 - j * 5, y: marteau + 9 - j * 22, z: C0.z + 13 }; but = { x: h.x, y: h.y - 2 + j * 3, z: h.z }; fov = 58; if (t === T.sol - 4) fondu({ red: 1, green: 1, blue: 1 }, 0.15, 0.1, 0.25);
    } else if (t < T.puits) { // ----- vu du sol : les nuages s'ouvrent, puis l'impact
      const c = dehors(PLANS[F.t].R + 33 + Math.max(0, t - T.choc) * 0.12, 9); solCam += (c.y - solCam) * (t === T.sol ? 1 : 0.1); cam = { ...c, y: solCam };
      if (t === T.sol) { marteau = 262; prop("marteau", "chaleur", 3); dire("missile_arrive", 1, 0.55); } if (t === T.sol + 6 || t === T.sol + 12) { fx(dim, "anneau_nuage", { x: C0.x, y: 196, z: C0.z }, { taille: 34 }); fx(dim, "anneau_nuage", { x: C0.x, y: 190, z: C0.z }, { taille: 22 }); } if (t === T.sol + 4) for (const y of [150, 185]) fx(dim, "exp_flash", { x: C0.x, y, z: C0.z }, { taille: 7 });
      if (t < T.choc) { const j = (t - T.sol) / (T.choc - T.sol), y = 262 - (262 - F.y) * j * j * (0.6 + 0.4 * j); fx(dim, "trainee", { x: C0.x, y, z: C0.z }, { seg: { x: 0, y: Math.max(1, marteau - y), z: 0 }, n: Math.min(40, 6 + Math.round(marteau - y)), duree: 22, vent: { x: 1.2, y: 0, z: 0.4 }, gros: 2.6 }); marteau = y; place("marteau", { x: C0.x, y, z: C0.z }); fx(dim, "lueur", { x: C0.x, y: y - 8, z: C0.z }, { taille: 16 - j * 6 }); fx(dim, "flamme_missile", { x: C0.x, y: y + 6, z: C0.z }, { direction: { x: 0, y: 1, z: 0 } }); but = { x: C0.x, y: F.y + (y - F.y) * 0.55 + 10 * (1 - j), z: C0.z }; fov = 74; }
      if (t === T.choc - 3) quiet(() => dim.runCommand("stopsound @a"));
      if (t === T.choc) { // un instant de silence, tout blanc
        mourir("marteau"); fondu({ red: 1, green: 1, blue: 1 }, 0.02, 0.35, 0.9); quiet(() => dim.runCommand("stopsound @a")); if (!F.essai) detruire(F, dim); dig = creuser(F, dim); faisceau(dim, { x: C0.x, y: F.y, z: C0.z }, { x: C0.x, y: 300, z: C0.z }, 5, 0, 10); fx(dim, "exp_flash", C0, { taille: 9 }); }
      if (t === T.choc + 11) { dire("nucleaire", 1, 0.8); dire("hs_noisetier", 1, 0.7); dire("basse_enorme", 1, 0.7); secoue = 1; for (let i = 0; i < 6; i++) fx(dim, "gerbe_terre", add(C0, { x: rnd(16), y: 1, z: rnd(16) })); }
      if (t === T.choc + 40) dire("gravats", 1, 0.6); if (t === T.choc + 62) dire("explosion_loin", 0.9, 0.6);
      if (t > T.choc && dig) for (let i = 0; i < 4; i++) if (dig.next().done) { dig = undefined; break; }
      if (t > T.choc + 8) { const q = t - T.choc - 8, r = RAYON + 3 + q * 1.15; if (q < 58) { if (q % 2 === 0) { vague(F, dim, r, leves); const n = Math.min(26, 10 + Math.round(r / 3)); for (let i = 0; i < n; i++) { const g = (i / n) * 6.283 + q, x = C0.x + Math.cos(g) * r, z = C0.z + Math.sin(g) * r, w = { x, y: (surface(dim, x, z) ?? F.y) + 1, z }, u = { x: Math.cos(g), y: 0.75, z: Math.sin(g) }; fx(dim, "vague_terre", w, { direction: u }); if (i % 2) fx(dim, "motte", w, { direction: u }); if (i % 4 === 0) fx(dim, "souffle_geant", w, { direction: { ...u, y: 0.15 } }); } } onde = r; } if (q % 5 === 0) fx(dim, "gerbe_terre", add(C0, { x: rnd(14), y: 0, z: rnd(14) })); }
      if (t >= T.choc) { const q = lisse((t - T.choc - 8) / 60); but = { x: C0.x, y: F.y + 8 + q * 16, z: C0.z }; fov = 74 - q * 6; const f = secoue * Math.max(0, 1 - Math.abs(flat(cam, C0) - onde) / 30) + secoue * Math.max(0, 0.6 - (t - T.choc - 11) / 60); if (f > 0) cam = add(cam, { x: rnd(1.6 * f), y: rnd(1.6 * f), z: rnd(1.6 * f) }); }
      if (t === T.puits - 5) fondu({ red: 0.12, green: 0.09, blue: 0.07 }, 0.25, 0.12, 0.4);
    } else if (t < T.fin) { // ----- la descente dans le puits, étage après étage
      if (dig) for (let i = 0; i < 6; i++) if (dig.next().done) { dig = undefined; break; } const j = (t - T.puits) / (T.fin - T.puits), y = 12 - lisse(j) * (FOND - 12), g = j * 2.6 + 0.4; cam = add(centre(F, y), { x: Math.cos(g) * 5.5, y: 0, z: Math.sin(g) * 5.5 }); but = add(centre(F, y - 7 - 9 * (1 - j)), { x: Math.cos(g + Math.PI) * 9, y: 0, z: Math.sin(g + Math.PI) * 9 }); fov = 78;
      if (t % 2 === 0) { const h = Math.random() * 6.283, w = add(centre(F, y - 12 + rnd(18)), { x: Math.cos(h) * RAYON, y: 0, z: Math.sin(h) * RAYON }); fx(dim, "braise_vol", w); if (t % 6 === 0) { fx(dim, "fumee_etage", w); fx(dim, "etincelles", w, { direction: { x: -Math.cos(h), y: 0.2, z: -Math.sin(h) } }); } fx(dim, "lueur", w, { taille: 3 }); } if (t % 18 === 0) dire("flammes", 0.6, 0.6); if (t === T.puits + 12) dire("vapeur", 0.5, 0.5); if (t === T.fin - 4) fondu(NOIR, 0.2, 0.15, 0.5);
    } else { // ----- ce qu'il reste
      const j = (t - T.fin) / (T.bout - T.fin), g = cote + 0.5 + j * 0.5, r = 40 + j * 12; cam = { x: C0.x + Math.cos(g) * r, y: Math.max(F.y, surface(dim, C0.x + Math.cos(g) * r, C0.z + Math.sin(g) * r) ?? F.y) + 26 + j * 12, z: C0.z + Math.sin(g) * r }; if (t === T.fin) solCam = cam.y; solCam += (cam.y - solCam) * 0.12; cam.y = solCam; but = centre(F, -6); fov = 62; if (t % 5 === 0) { fx(dim, "colonne_noire", add(C0, { x: rnd(12), y: 0, z: rnd(12) })); fx(dim, "braise_vol", add(C0, { x: rnd(16), y: 0, z: rnd(16) })); }
      if (t === T.fin + 10) { for (const p of l) { const m = equipeDe(p.id); quiet(() => p.onScreenDisplay.setTitle(essai ? (EN ? "§l§6ORBITAL STRIKE" : "§l§6FRAPPE ORBITALE") : m === e ? (EN ? "§l§4BASE WIPED OFF THE MAP" : "§l§4BASE RAYÉE DE LA CARTE") : (EN ? "§l§6CRUSHING VICTORY" : "§l§6VICTOIRE ÉCRASANTE"), { subtitle: essai ? (EN ? "§7test over" : "§7essai terminé") : (EN ? `§7${COUL[a.c].c}${COUL[a.c].n}§7 guided the orbital strike` : `§7${COUL[a.c].c}${COUL[a.c].n}§7 a guidé la frappe orbitale`), fadeInDuration: 10, stayDuration: 60, fadeOutDuration: 14 })); } dire("corne", 1, 0.6); }
    }
    if (!cam || !but) return; for (const p of vus) quiet(() => { if (!p.isValid) return; suivre(p, cam, 4); ecran(p); p.camera.setCamera("minecraft:free", { location: cam, facingLocation: but, easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } }); if (t % 10 === 0) p.camera.setFov({ fov, easeOptions: { easeTime: 0.5, easeType: EasingType.Linear } }); });
  }
}
/** Tout ce qui fonctionnait dans la base disparaît avec elle */
function detruire(F, dim) { const Z = bouclierDe(F); if (Z) Z.pv = 0; eteindre(F); retire(F, dim); for (const b of [...bases]) if (b.lot === F.id) raze(b); const L = vie(F); if (L) { L.e = {}; L.p = {}; L.canon = undefined; } F.canonT = undefined; }
/** Le monde a été fermé en pleine frappe : on passe directement à la fin */
export function reprendreFrappe() { const B = jeu.b, N = B?.final; if (!N || N.ph !== 2) return; const F = laBase(N.f), e = equipe(N.e), a = equipe(N.a); B.final = undefined; B.phase = "combat"; if (F && e && a) system.runTimeout(() => { detruire(F, monde(F.d)); F.puits = 1; sauverForts(); suites.frappe(F, e, a); }, 60); }
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && /^arsenal:(guidage|espace|planete|satellite|marteau)$/.test(entity.typeId) && !live.has(entity.id)) entity.remove(); }), 6));

// ===================== ESSAI DE LA FRAPPE =====================
// Un objet réservé au créatif : la vraie frappe, où l'on veut, sans bataille. Le terrain d'avant revient après.
const ESSAI = "arsenal:telecommande_orbitale", NOTE = "arsenal:essai";
let enEssai = /** @type {any} */ (undefined);
const permis = (p) => creative(p) || quiet(() => p.commandPermissionLevel >= CommandPermissionLevel.GameDirectors);
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId === ESSAI && system.currentTick >= state(p).menu) essaiMenu(p).catch(() => { state(p).menu = 0; }); });
export async function essaiMenu(p, back) {
  const refus = !permis(p) ? (EN ? "Creative mode and operators only" : "Réservé au créatif et aux opérateurs") : jeu.b ? (EN ? "Not during a battle" : "Pas pendant une bataille") : enEssai === "film" ? (EN ? "A strike is already running" : "Une frappe est déjà en cours") : ""; if (refus) { own(p, "etabli_erreur"); hud(p, "§c" + refus, 60); return; }
  if (enEssai) return remettreMenu(p);
  const vu = quiet(() => rayBloc(p.dimension, p.getHeadLocation(), p.getViewDirection(), { maxDistance: 200, includePassableBlocks: false }))?.block.location, F = tousForts().filter((o) => o.ok && !o.puits && tour(o) && chef(p, o.o) && o.d === p.dimension.id && flat(o, p.location) < 200 && !working(o))[0], M = panneau((EN ? "Orbital strike: test" : "Frappe orbitale : essai"), (EN ? "§7The full strike, with its twenty-second cinematic. Everyone in this world sees it.\n\n§7The original terrain is kept in memory: after the film, you choose to put it back or to keep the hole." : "§7La frappe complète, avec sa cinématique de vingt secondes. Tous ceux qui sont dans ce monde la voient.\n\n§7Le terrain d'avant est gardé en mémoire : après le film, tu choisis de le remettre ou de garder le trou."), back);
  M.si(!!vu, (EN ? "§4Where I am looking" : "§4Là où je regarde"), vu && (EN ? `${vu.x} ${vu.z}, ${Math.round(flat(vu, p.location))} blocks away` : `${vu.x} ${vu.z}, à ${Math.round(flat(vu, p.location))} blocs`), "jumelles", () => tirerEssai(p, vu)).b((EN ? "§4Another target" : "§4Une autre cible"), (EN ? "coordinates, designator, saved targets" : "coordonnées, désignateur, cibles notées"), "designateur", async () => { const t = await pickTarget(p); return t ? tirerEssai(p, { x: t.cx, z: t.cz }) : essaiMenu(p, back); });
  if (F) M.b((EN ? "§4On my twelve-floor base" : "§4Sur ma base de douze étages"), (EN ? "it is flattened, then rebuilds itself" : "elle est rasée, puis se reconstruit seule"), "module_tour", async () => { const i = await ask(p, new ActionFormData().title((EN ? "Flatten your base?" : "Raser ta base ?")).body((EN ? "§7The strike goes through all twelve floors, as in battle. The shaft then fills in and the base comes back, batteries included." : "§7La frappe traverse les douze étages, comme en bataille. Le puits se rebouche ensuite et la base revient, batteries comprises.")).button((EN ? "§4Strike" : "§4Frapper")).button((EN ? "Cancel" : "Annuler"))); if (i === 0) lancerEssai(p, F); else return essaiMenu(p, back); });
  return M.b((EN ? "Simple orbital shot" : "Tir orbital simple"), (EN ? "the support beam, without cinematic or restoration" : "le rayon des soutiens, sans cinématique ni remise en état"), "m_hypersonique", async () => { const t = await pickTarget(p); if (t) orbital(p.id, p, p.dimension, t); }).montrer(p);
}
function tirerEssai(p, c) {
  const dim = p.dimension, x = Math.floor(c.x), z = Math.floor(c.z), y = surface(dim, x, z), R = RAYON + 3, pres = tousForts().find((o) => o.d === dim.id && flat(o, { x, z }) < PLANS[o.t].R + R + 4), ko = flat(c, p.location) > 220 ? (EN ? "Too far: 220 blocks at most" : "Trop loin : 220 blocs au plus") : y === undefined || ![[-R, -R], [R, -R], [-R, R], [R, R]].every(([a, b]) => surface(dim, x + a, z + b) !== undefined) ? (EN ? "Terrain not loaded: move closer" : "Terrain pas chargé : approche-toi") : pres ? (EN ? `Too close to ${pres.n.toLowerCase()}: aim further away, or choose "on my base"` : `Trop près de ${pres.n.toLowerCase()} : vise plus loin, ou choisis « sur ma base »`) : quiet(() => dim.heightRange.max) !== 320 ? (EN ? "Only in the Overworld" : "Seulement dans le monde normal") : "";
  if (ko) { own(p, "etabli_erreur"); hud(p, "§c" + ko, 80); return; } lancerEssai(p, { essai: true, id: "essai", t: "tour", d: dim.id, x: x - 5, y, z, r: 0, n: (EN ? "Test" : "Essai"), o: p.id });
}
function lancerEssai(p, F) {
  enEssai = "film"; const v = { c: { x: p.location.x, z: p.location.z }, phase: "cine", fin: () => {
    if (!F.essai) { enEssai = undefined; F.puits = 1; F.feu = {}; sauverForts(); hud(p, (EN ? "§aYour base is being rebuilt in a few seconds" : "§aTa base se reconstruit dans quelques secondes"), 80); return; }
    enEssai = F; quiet(() => garderMonde(NOTE, JSON.stringify(F))); system.runTimeout(() => { if (p.isValid) remettreMenu(p).catch(() => { state(p).menu = 0; }); }, 50); hud(p, (EN ? "§7The terrain comes back by itself in two minutes, unless you keep the hole" : "§7Le terrain revient seul dans deux minutes, sauf si tu gardes le trou"), 90); system.runTimeout(() => { if (enEssai === F) rendre(); }, 2400);
  } };
  own(p, "detonateur"); hud(p, (EN ? "§4§lORBITAL STRIKE" : "§4§lFRAPPE ORBITALE"), 40); system.runTimeout(() => { if (jeu.b) { enEssai = undefined; return; } cinema(F, { c: 2 }, { c: 1 }, v); }, 20);
}
function rendre() { const F = enEssai; if (!F || F === "film") return; enEssai = undefined; reboucher(F); quiet(() => garderMonde(NOTE, undefined)); for (const p of gens()) if (p.dimension.id === F.d && flat(p.location, F) < 200) hud(p, (EN ? "§aTerrain back to how it was" : "§aTerrain remis comme avant"), 60); }
async function remettreMenu(p) { const F = enEssai; if (!F || F === "film") return; return panneau((EN ? "Orbital strike: test" : "Frappe orbitale : essai"), (EN ? "§7The hole is 23 blocks wide and 80 deep." : "§7Le trou fait 23 blocs de large et 80 de profondeur.")).b((EN ? "§2Restore the terrain" : "§2Remettre le terrain"), (EN ? "exactly as before" : "exactement comme avant"), "etabli", () => rendre()).b((EN ? "§6Keep the hole" : "§6Garder le trou"), (EN ? "permanent" : "définitif"), "textures/ui/cancel", () => { if (enEssai === F) { enEssai = undefined; oublier(F); quiet(() => garderMonde(NOTE, undefined)); } }).b((EN ? "Later" : "Plus tard"), (EN ? "it comes back by itself after two minutes" : "il revient seul au bout de deux minutes"), "telecommande_orbitale", () => {}).montrer(p); }
// monde fermé avant la remise en état : on la fait dès que le terrain est chargé
system.runTimeout(() => { const F = quiet(() => JSON.parse(lireMonde(NOTE) ?? "null")); if (!F) return; enEssai = F; const h = boucle(() => { if (enEssai !== F) { system.clearRun(h); return; } const dim = monde(F.d); if ([-14, 14].every((a) => [-14, 14].every((b) => quiet(() => dim.getBlock({ x: F.x + 5 + a, y: F.y, z: F.z + b }))))) { system.clearRun(h); rendre(); } }, 60); }, 60);
