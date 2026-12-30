import { EN, bilingue } from "./langue.js";
import { world, system, BlockPermutation, EntityDamageCause, EasingType } from "@minecraft/server";
import { arracher, volable } from "./breche.js";
import { ActionFormData } from "./ecrans.js";
import { gens, quiet, fx, sound, own, hud, state, ask, shake, rnd, destruction, creative, live, monde } from "./main.js";
import { allumer } from "./feu.js";
import { gazer, irradier, user } from "./air.js";
import { alim } from "./courant.js";
import { confine, nomZone, noter } from "./zones.js";
import { bases, flat, icon } from "./missiles.js";
import { friend } from "./radar.js";
import { chef, enGuerre, jeu, palier, regles, simple, treve } from "./equipes.js";
import { absent, ecran } from "./corps.js";
import { abimer, at, camp, fortEn, local, permDe, plansDe, pt, sauverForts, vie } from "./forts.js";
import { blesser } from "./reacteur.js";
import { CHAUD, encours, souder } from "./soudure.js";
import { bouclierDe } from "./soutien.js";
import { eteindre } from "./mur.js";
import { PLANS } from "./plans.js";
import { hostile, intrusDe } from "./hostile.js";
import { perforant } from "./blindage.js";
import { infecte, passe } from "./cyber.js";
import { portesEtanches } from "./eau.js";
import { debranche, sectionne } from "./reseaux.js";
import { forceSeule, mut, seule } from "./partie.js";
import { blindage, parade } from "./chefs.js";
import { clef, limite } from "./prise.js";

// ===================== LA BASE DE DOUZE ÉTAGES =====================
// Chaque étage a un équipement. Percé ou saboté, il tombe en panne, avec un effet précis, jusqu'à la réparation.
export const tour = (F) => !!PLANS[F.t].et;
export const ENTREE = 0, RAMPES = 1, RADAR = 2, HANGAR = 3, SALLE = 4, MUNITIONS = 5, COURANT = 6, ATELIER = 7, BOUCLIER = 8, SERVEURS = 9, CANON = 10, REACTEUR = 11;
const EFFET$ = () => ([(EN ? "the Gatlings are down" : "les Gatling sont coupées"), (EN ? "launchers and air defense are down" : "les rampes et la DCA sont coupées"), (EN ? "the radar screens are blind" : "les écrans radar sont aveugles"), (EN ? "no more drones, armory closed" : "plus de drones, armurerie fermée"), (EN ? "the consoles are down" : "les pupitres sont coupés"), (EN ? "no more reloading" : "plus aucune recharge"), (EN ? "no more power: backup batteries, then total blackout" : "plus de courant : batteries de secours, puis noir total"), (EN ? "repairs twice as slow, no sprinklers, worn filters" : "réparations deux fois plus lentes, plus d'arrosage, filtres abîmés"), (EN ? "no more shield" : "plus de bouclier"), (EN ? "no more predicted trajectories, antivirus almost blind" : "plus de trajectoires prévues, antivirus presque aveugle"), (EN ? "no more cannon or scheduled attacks" : "plus de canon ni d'attaque programmée"), (EN ? "reactor hit" : "réacteur touché")]);
export let EFFET = EFFET$(); bilingue(EFFET$, () => EFFET, (v) => { EFFET = v; });
const DUREE = [700, 1200, 1800], SAB = 60000, SABOTABLES = [RADAR, MUNITIONS, COURANT, REACTEUR];
/** @type {((F: any, i: number, n: number, qui: string | undefined, quoi: string, casse: boolean) => void)[]} */
export const quandEtage = [];
/** État des étages, créé à la première demande */
export function etages(F) { return (F.et ??= PLANS[F.t].et.map(() => ({ h: 100, p: 0, r: 0, t: null }))); }
/** Solidité que cet étage peut encore atteindre : chaque panne en bataille en laisse un peu moins */
const USURE = [100, 85, 72, 60, 50];
export const plafond = (F, i) => USURE[Math.min(USURE.length - 1, etages(F)[i]?.u ?? 0)];
/** État d'un étage par rapport à ce qu'il peut encore atteindre ; négatif s'il est en panne */
export const forme = (F, i) => { const e = etages(F)[i]; return e.p ? -50 + e.r * 40 : (e.h / plafond(F, i)) * 100; };
const sabote = (F, i) => (F.sab?.[i] ?? 0) > Date.now();
/** L'équipement de cet étage fonctionne-t-il ? Toujours vrai dans les anciennes bases */
export const marche = (F, i) => !F || !tour(F) || (!etages(F)[i].p && !sabote(F, i) && !F.nox?.[i] && !debranche(F, i));
export const nomEtage = (F, i) => PLANS[F.t].et[i].n;
export const enPanne = (F) => (tour(F) ? etages(F).filter((e, i) => i < 11 && e.p).length : 0);
/** Santé générale de 0 à 1 : le réacteur compte pour les deux tiers */
export const sante = (F) => (tour(F) ? Math.max(0, F.hp) / 2000 + etages(F).slice(0, 11).reduce((s, e) => s + (e.p ? 0 : 0.5 + e.h / 200), 0) / 22 : Math.max(0, F.hp) / 1000);
/** Étage d'une hauteur du plan ; -1 à la surface */
export function etageDe(F, y) { const E = PLANS[F.t].et; for (let i = 0; i < E.length; i++) if (y >= E[i].s - 0.5) return y > -3 ? -1 : i; return E.length - 1; }
export const etageDuJoueur = (F, p) => etageDe(F, local(F, p.location).y);

// ---- le plan, bloc par bloc, pour percer et reboucher
/** @type {Map<string, Map<number, string>>} */
const grilles = new Map();
export const cle = (x, y, z) => x + 32 + (z + 32) * 64 + (y + 100) * 4096;
export function grille(F) { let g = grilles.get(F.t); if (!g) { g = new Map(); for (const [x, y, z, c] of plansDe(F.t)) g.set(cle(x, y, z), c); grilles.set(F.t, g); } return g; }
const SOLIDE = (c) => c !== undefined && !"ADORh^~Ó".includes(c) && !(c >= "À" && c <= "Ò") && c !== "ƒ";
/** Blocs à ne pas réparer tout seuls : ceux d'un étage en panne, autour du trou */
export function creuse(F, x, y, z) {
  if (sectionne(F, x, y, z)) return true;
  if (!F.et) return false; const E = PLANS[F.t].et;
  for (let i = 0; i < 11; i++) { const e = F.et[i]; if (e.p && e.t && y >= E[i].s && y <= E[i].s + E[i].h + 1 && Math.hypot(x - e.t[0], z - e.t[1]) < 3.7) return true; }
  return false;
}
function ote(F, dim, x, y, z, n) { const c = grille(F).get(cle(x, y, z)); if (!SOLIDE(c) || (c === "X" && !n.x)) return; const l = at(F, x, y, z), b = quiet(() => dim.getBlock(l)); if (!b || b.isAir) return; quiet(() => b.setType("minecraft:air")); if (n.k++ % 5 === 0) fx(dim, "exp_poussiere", { x: l.x + 0.5, y: l.y + 0.5, z: l.z + 0.5 }, { taille: 0.5 }); }

// ===================== PERCÉE =====================
/** Dégâts à un étage d'un impact en surface, et palier de l'engin : 1 perce quatre étages, 2 huit, 3 douze */
const FORCE = { 1: 80, 2: 46, 3: 26, 4: 52, 5: 100, 6: 0, 7: 80, 8: 180, 9: 84, 10: 38, 11: 90, 12: 98, 13: 118, 14: 115, 15: 148, 16: 188, 17: 63, 18: 112, 19: 132, 20: 58, 21: 72, 22: 118, 23: 84, 24: 96, 25: 120, 30: 212, r: 7, orb: 110 };
const rang = (m, type) => (jeu.b?.opts?.v === "ligne" ? 3 : 0) || (seule() ? palier() : 0) || Math.min(palier(), type === "orb" ? 3 : m.rocket || m.plane === "drone" ? 1 : m.plane ? 2 : m.M?.t ?? 1), portee = (m, type) => (m.og ? 3 : rang(m, type)); // une ogive lourde perce tout
/** Étage visé : celui choisi par le tireur s'il est à portée de l'engin, sinon au hasard, plutôt en profondeur */
export function viser(F, m, type = m.v) {
  const E = etages(F), max = limite(F) ?? 4 * (perce(F, E) ? 3 : Math.min(3, portee(m, type))) - 1, sous = (/** @type {number} */ i) => { while (i < max && i < REACTEUR && E[i].p) i++; return i; }; if (m.vise !== undefined) return sous(Math.min(m.vise, max)); // un étage déjà percé laisse passer la charge au suivant
  const l = E.map((e, i) => (i > max ? 0 : (e.p ? 0.12 : 1) * (1 + i * (jeu.b?.opts?.v === "ligne" ? 0 : 0.22)))); let k = Math.random() * l.reduce((a, b) => a + b, 0);
  for (let i = 0; i <= max; i++) if ((k -= l[i]) <= 0) return sous(i); return max;
}
/** Campagne : quand cinq étages ennemis sont en panne, tous les missiles du joueur descendent jusqu'au réacteur. On finit toujours par passer */
const perce = (F, E) => !!jeu.b?.camp && F.id !== jeu.b.eq[0].fort && E.filter((/** @type {any} */ e) => e.p).length >= 5;
/** Un engin touche la surface d'une base de douze étages */
export function percer(F, m, pos, type, k) {
  const n = FORCE[type]; if (!n || treve()) return;
  const dim = monde(F.d), P = PLANS[F.t], i = m.cible !== undefined && (m.cible === REACTEUR || !etages(F)[m.cible].p) ? m.cible : (m.cible = viser(F, m, type)), E8 = P.et, E = P.et[i], q = local(F, pos), x = Math.round(Math.max(E.x0 + 2, Math.min(14, q.x))), z = Math.round(Math.max(-8, Math.min(8, q.z)));
  let force = parade(F, m) * forceSeule(m) * n * k * Math.min(1.6, m.k ?? 1) * (m.plane === "drone" ? 0.5 : 1) * ((F.era ?? 0) > 0 ? 0.88 : 1) * (marche(F, BOUCLIER) ? 0.85 : 1), haut = 0;
  for (let j = 0; j < i; j++) if (!etages(F)[j].p) force *= 0.985;
  const cas = { k: 0, x: perforant(type, m) > 0 }, prof = E.s + E.h + 1, casse = destruction() && force > 12 && !simple(F); // en campagne, pas de puits sous les pieds de celui qui répare
  // la charge descend : un puits étroit, étage après étage, puis l'explosion à l'arrivée
  const pas = () => { for (let c = 0; c < 9 && haut > prof; c++, haut--) if (casse) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((!a && !b) || Math.random() < 0.42) ote(F, dim, x + a, haut, z + b, cas); const w = pt(F, x, haut, z); fx(dim, "lueur", w, { taille: 2.4 }); fx(dim, "fumee_etage", w); if (haut > prof) { system.runTimeout(pas, 1); return; } boum(); };
  const boum = () => {
    const c = pt(F, x, E.s + 2, z); fx(dim, "exp_flash", c, { taille: 2 }); fx(dim, "exp_boule", c, { taille: 1.4 }); fx(dim, "exp_debris", c, { taille: 0.8 }); for (let u = 0; u < 5; u++) fx(dim, "fumee_etage", pt(F, x + rnd(2), E.s + 2 + Math.random(), z + rnd(2))); sound(dim, "explosion_sourd", c, 3.4, 0.9);
    if (casse) { const r = Math.min(3.3, 1.5 + force / 60); for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let y = E.s; y <= prof; y++) if (Math.hypot(a, b, (y - E.s - 2.4) * 0.8) + Math.random() * 0.9 < r + (y === prof ? 0.6 : 0)) ote(F, dim, x + a, y, z + b, cas); }
    for (const e of quiet(() => dim.getEntities({ location: c, maxDistance: 6, families: ["player"] })) ?? []) quiet(() => { const d = Math.hypot(e.location.x - c.x, e.location.y - c.y, e.location.z - c.z); e.applyDamage(Math.round((simple(F) ? 7 : 22) * (1 - d / 7)), { cause: EntityDamageCause.entityExplosion }); });
    endommager(F, i, force, m.oid, m.plane ? m.M.n : m.rocket ? m.arme ?? (EN ? "Rocket" : "Roquette") : m.M?.n ?? (m.v === 30 ? (EN ? "13-ton bomb" : "Bombe de 13 tonnes") : (EN ? "Bomb" : "Bombe")), [x, z]); if (type === 8) for (const [j, u] of [[-1, 0.7], [1, 0.7], [-2, 0.4], [2, 0.4]]) if (i + j >= 0 && i + j < E8.length) endommager(F, i + j, force * u * (i + j === REACTEUR ? 0.5 : 1), m.oid, m.M?.n ?? (EN ? "Nuclear" : "Nucléaire")); suite(F, i, type, m.k ?? 1, [x, z]);
    if (type === 14 && i < REACTEUR) endommager(F, i + 1, force * (i + 1 === REACTEUR ? 0.25 : 0.5), m.oid, "SCALP"); else if (type === 16) for (const j of [i - 1, i + 1]) { if (j >= 0 && j < E8.length) endommager(F, j, force * (j === REACTEUR ? 0.15 : 0.35), m.oid, "Avangard"); }
    else if (type === 19) { if (i < REACTEUR && !etages(F)[i].p) { (F.sab ??= {})[i] = Date.now() + 25000; consequence(F, i); for (const p of gens()) if (friend(F.o, p.id) && p.dimension.id === F.d) hud(p, (EN ? `§8§lDARK EAGLE §r§cfloor ${i + 1} knocked out for twenty-five seconds` : `§8§lDARK EAGLE §r§cétage ${i + 1} éteint vingt-cinq secondes`), 80); } } // l'onde de choc fait tout disjoncter
    else if (type === 30) for (let j = Math.max(0, i - 4); j < i; j++) endommager(F, j, force * 0.2, m.oid, (EN ? "13-ton bomb" : "Bombe de 13 tonnes")); // elle casse en passant tout ce qu'elle traverse
  };
  pas();
}
/** Ce que l'ogive laisse derrière elle : feu, gaz, ou un simple départ de flammes */
const FEU = { 2: 72, 7: 44, 9: 16, 5: 14, 8: 70, 10: 10, 11: 14, 12: 14, 13: 10, 14: 14, 15: 26, 16: 22, 17: 12, 18: 18, 19: 8, 20: 12, 21: 14, 22: 16, 23: 10, 24: 20, 25: 26, 30: 20, orb: 60 };
function suite(F, i, type, k, w) {
  if (type === 3) { gazer(F, i, 60 * k); user(F, 45 * k, (EN ? "corrosive gas" : "gaz corrosif")); noter(F, (EN ? `Gas warhead, ${nomZone(F, i)}` : `Ogive à gaz, ${nomZone(F, i)}`), "§c"); return; }
  if (type === 2 || type === 7 || type === 8 || mut("feu") || Math.random() < 0.3) allumer(F, i, (FEU[type] ?? 14) * (mut("feu") ? 2.2 : 1) * Math.min(1.3, k), "impact", w); if (type === 8) for (let j = i - 2; j <= i + 2; j++) irradier(F, j, 60);
  if (i === ATELIER) user(F, 25, "impact");
}
/** Abîme un étage ; à zéro, il tombe en panne */
export function endommager(F, i, n, qui, quoi, trou) {
  if (n < 0.5 || treve() || (qui && friend(F.o, qui) && (jeu.b || qui !== F.o))) return;
  n *= blindage(F); if (i === REACTEUR) { blesser(F, n * 3, qui, quoi); return; }
  const L_ = vie(F); if (L_) L_.coup = system.currentTick;
  const e = etages(F)[i], h = e.h; e.h = Math.max(0, h - n * regles.facteur(F, qui) * (jeu.b?.k ?? 1) * (F.carte?.beton ? 0.82 : 1) * (jeu.b?.prime && jeu.b.prime === F.eqc ? 1.3 : 1) * (jeu.b?.subite ? 1.5 : 1)); const casse = !e.p && e.h <= 0;
  if (casse) tomber(F, i, quoi, trou); else if (!e.p) for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && !absent(p)) { if (flat(p.location, F) < 40) shake(p, 0.35, 0.4, "positional"); hud(p, (EN ? `§6Floor ${i + 1} hit §8- §f${nomEtage(F, i)}: ${Math.round(e.h)}%` : `§6Étage ${i + 1} touché §8- §f${nomEtage(F, i)} : ${Math.round(e.h)} %`), 40); }
  for (const f of quandEtage) quiet(() => f(F, i, h - e.h, qui, quoi, casse)); sauverForts();
}
function tomber(F, i, quoi, trou) {
  const e = etages(F)[i], E = PLANS[F.t].et[i], dim = monde(F.d), c = pt(F, E.o[0], E.o[1] + 1, E.o[2]); e.p = 1; e.r = 0; if (enGuerre() && jeu.b.opts.usure !== false && !simple(F)) e.u = (e.u ?? 0) + 1; e.t = simple(F) ? null : trou ?? [E.o[0], E.o[2]];
  sound(dim, "iem", c, 2.6, 0.6); fx(dim, "exp_flash", c, { taille: 1.4 }); for (let k = 0; k < 10; k++) fx(dim, "etincelles", c, { direction: { x: rnd(1), y: 0.8, z: rnd(1) } });
  consequence(F, i); noter(F, (EN ? `${nomZone(F, i).replace(/^./, (x) => x.toUpperCase())} down (${quoi.toLowerCase()})` : `${nomZone(F, i).replace(/^./, (x) => x.toUpperCase())} en panne (${quoi.toLowerCase()})`), "§c"); if (i === ATELIER) user(F, 70, (EN ? "workshop destroyed" : "atelier détruit")); if (quoi !== (EN ? "Fire" : "Incendie") && Math.random() < 0.4) allumer(F, i, 20, (EN ? "short circuit" : "court-circuit"), e.t ?? undefined);
  for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id)) { own(p, "alarme_combat", 0.6); hud(p, (EN ? `§4§lFLOOR ${i + 1} DOWN §r§c${nomEtage(F, i)} §7- ${EFFET[i]}` : `§4§lÉTAGE ${i + 1} EN PANNE §r§c${nomEtage(F, i)} §7- ${EFFET[i]}`), 100); }
}
/** Effets immédiats d'une panne ou d'un sabotage */
function consequence(F, i) { if (i === BOUCLIER) { const Z = bouclierDe(F); if (Z) Z.pv = 0; } if (i === SALLE) eteindre(F); }
/** Explosion quelconque à l'intérieur */
export function secouer(F, pos, power, src) {
  const q = local(F, pos), i = etageDe(F, q.y); if (i < 0) return; if (Math.random() < 0.35) allumer(F, i, 10 + power * 3, "explosion", [q.x, q.z]); if (i === ATELIER) user(F, power * 7, "explosion"); if (i === REACTEUR) return; const o = PLANS[F.t].et[i].o, d = Math.hypot(q.x - o[0], q.y - o[1], q.z - o[2]); if (d > 14) return;
  endommager(F, i, power * power * 2.4 * (1 - d / 16), src?.id, "Sabotage", [Math.round(Math.max(-8, Math.min(14, q.x))), Math.round(Math.max(-8, Math.min(8, q.z)))]);
}

/** Creuse une boule autour du cœur, quand il explose */
export function percee(F, r) {
  const dim = monde(F.d), c = PLANS[F.t].co ?? [0, 0, 0], X = c[0], Y = c[1] - 15, Z = c[2] - 11, n = { k: 0, x: true }, l = /** @type {number[][]} */ ([]); for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (Math.hypot(x, y * 1.15, z) + Math.random() * 1.4 < r) l.push([X + x, Y + y, Z + z]);
  l.sort((a, b) => Math.hypot(a[0] - X, a[1] - Y, a[2] - Z) - Math.hypot(b[0] - X, b[1] - Y, b[2] - Z)); for (let k = 0; k < l.length; k += 220) system.runTimeout(() => { for (const q of l.slice(k, k + 220)) if (grille(F).get(cle(q[0], q[1], q[2])) !== "R") ote(F, dim, q[0], q[1], q[2], n); }, k / 220); abimer(F);
}

// ===================== RÉPARATION =====================
/** Fait avancer la réparation d'un étage ; renvoie de 0 à 1 */
export function avancer(F, i, ticks) {
  const e = etages(F)[i], T = DUREE[i >> 2] * (marche(F, ATELIER) || i === ATELIER ? 1 : 2) * (F.en === 3 ? 0.6 : 1) * (F.carte?.atelier ? 0.65 : 1) * (mut("repar") ? 3 : 1);
  const max = plafond(F, i); if (!e.p) { e.h = Math.min(max, e.h + (ticks / T) * 80); return e.h / max; }
  e.r = Math.min(1, e.r + ticks / T); if (e.t && e.r < 0.62) combler(F, i, e.r / 0.55); else if (e.t) { combler(F, i, 1); e.t = null; }
  if (e.r >= 1) { e.p = 0; e.h = max; e.r = 0; relancer(F, i); } return e.p ? e.r : 1;
}
function relancer(F, i) {
  const E = PLANS[F.t].et[i], dim = monde(F.d), c = pt(F, E.o[0], E.o[1] + 1, E.o[2]); abimer(F); sound(dim, "deploiement_radar", c, 3); sound(dim, "menu_ok", c, 2); fx(dim, "exp_flash", c, { taille: 1 });
  for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id)) hud(p, (EN ? `§aFloor ${i + 1} running again §8- ${nomEtage(F, i)}${plafond(F, i) < 100 ? ` §6worn: ${plafond(F, i)}% at best` : ""}` : `§aÉtage ${i + 1} remis en marche §8- ${nomEtage(F, i)}${plafond(F, i) < 100 ? ` §6usé : ${plafond(F, i)} % au mieux` : ""}`), 70); sauverForts();
}
/** Hors bataille, la base se remet seule : étages 1 à 4 en douze minutes, le milieu en vingt, le fond en trente, le réacteur en vingt-cinq. Cadence : un appel par seconde */
const SEUL = 0.95;
export function seSoigner(F) { let n = 0; etages(F).forEach((/** @type {any} */ e, /** @type {number} */ i) => { if (i < REACTEUR && (e.p || e.h < plafond(F, i))) { avancer(F, i, SEUL * (e.p ? 1 : 1.25)); n++; } }); return n; }
/** Temps restant, en secondes, si personne ne touche à l'outil */
export function resteEtages(F) {
  return etages(F).reduce((/** @type {number} */ s, /** @type {any} */ e, /** @type {number} */ i) => { if (i >= REACTEUR || (!e.p && e.h >= plafond(F, i))) return s; const T = DUREE[i >> 2] * (marche(F, ATELIER) || i === ATELIER ? 1 : 2) * (F.en === 3 ? 0.6 : 1); return Math.max(s, ((e.p ? 1 - e.r : (100 - e.h) / 100) * T) / SEUL); }, 0);
}
/** Colonnes d'un trou, du bord vers le centre */
const DISQUE = Array.from({ length: 81 }, (_, i) => [(i % 9) - 4, Math.floor(i / 9) - 4]).sort((a, b) => Math.hypot(b[0], b[1]) - Math.hypot(a[0], a[1]));
/** Rebouche le trou, du bas vers le haut, à proportion de l'avancement */
export function combler(F, i, part) {
  const e = etages(F)[i], E = PLANS[F.t].et[i], dim = monde(F.d), g = grille(F); if (!e.t) return; const [cx, cz] = e.t, top = E.s + Math.ceil((E.h + 1) * Math.min(1, part)); let n = 0;
  for (let y = E.s; y <= top && n < 14; y++) for (const [ox, oz] of DISQUE) { // chaque couche se referme depuis ses bords
    if (n >= 14) break; const x = cx + ox, z = cz + oz, c = g.get(cle(x, y, z)); if (!c || c === "A" || c === "D") continue; const l = at(F, x, y, z), b = quiet(() => dim.getBlock(l)); if (!b || !(b.isAir || b.isLiquid || b.typeId === "minecraft:fire" || (CHAUD.test(b.typeId) && !encours(dim, l)))) continue;
    if (gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.x - l.x - 0.5) < 0.85 && Math.abs(p.location.z - l.z - 0.5) < 0.85 && l.y >= p.location.y - 0.2 && l.y < p.location.y + 1.9)) continue;
    souder(F.id, dim, l, permDe(F, c)); n++;
  }
}
/** Outil de réparation, dans sa propre base ; vrai si l'étage en avait besoin */
export function reparerEtage(p, F, spark) {
  const i = etageDuJoueur(F, p); if (i < 0 || i === REACTEUR) return false; const e = etages(F)[i], q = local(F, p.location), o = PLANS[F.t].et[i].o;
  if (sabote(F, i)) { F.sab[i] -= 9000; spark(); hud(p, sabote(F, i) ? (EN ? `§6Repairing the sabotage §8- ${Math.ceil((F.sab[i] - Date.now()) / 1000)} s` : `§6Réparation du sabotage §8- ${Math.ceil((F.sab[i] - Date.now()) / 1000)} s`) : (EN ? "§aSabotage repaired" : "§aSabotage réparé"), 20); return true; }
  if (!e.p && e.h >= plafond(F, i)) return false;
  const d = Math.min(Math.hypot(q.x - o[0], q.z - o[2]), e.t ? Math.hypot(q.x - e.t[0], q.z - e.t[1]) : 99);
  if (d > 7) { hud(p, (EN ? `§6Get closer ${e.t ? "to the hole or the machine" : "to the machine"} to repair the floor` : `§6Approche-toi ${e.t ? "du trou ou de l'équipement" : "de l'équipement"} pour réparer l'étage`), 30); return true; }
  const v = avancer(F, i, 9), B = bases.length; void B; spark(); hud(p, e.p ? (EN ? `§6${e.t ? "Filling the hole" : "Restarting"} §f${Math.round(v * 100)} %` : `§6${e.t ? "Tu rebouches le trou" : "Remise en marche"} §f${Math.round(v * 100)} %`) : v >= 1 ? (EN ? "§aFloor in perfect condition" : "§aÉtage en parfait état") : (EN ? `§aFloor: ${Math.round(e.h)}%` : `§aÉtage : ${Math.round(e.h)} %`), 20); return true;
}

// ===================== SABOTAGE =====================
/** Outil en main près de l'équipement ennemi : radar, munitions, courant ou réacteur, une minute */
export function saboter(p, F, pos, spark, now) {
  const i = etageDuJoueur(F, p); if (i < 0 || !(SABOTABLES.includes(i) || clef(F, i))) return false; const o = PLANS[F.t].et[i].o, q = local(F, p.location); if (Math.hypot(q.x - o[0], q.z - o[2]) > (i === REACTEUR ? 5 : 3.6) || Math.abs(q.y - o[1]) > 2) return false;
  if ((sabote(F, i) || etages(F)[i].p) && !(i === COURANT && volable(p, F))) { hud(p, (EN ? "§7Already out of order" : "§7Déjà hors service"), 30); return true; }
  const L = vie(F), S = (L.sabo ??= {}), h = S[i] && now - S[i].t < 40 ? S[i] : (S[i] = { n: 0, t: now }); h.n++; h.t = now; spark(); sound(p.dimension, "radar_bip", pos, 1.2, 1.2 + h.n * 0.05); hud(p, (EN ? `§6Sabotage: ${nomEtage(F, i).toLowerCase()} §f${"|".repeat(h.n)}§8${"|".repeat(Math.max(0, 11 - h.n))}` : `§6Sabotage : ${nomEtage(F, i).toLowerCase()} §f${"|".repeat(h.n)}§8${"|".repeat(Math.max(0, 11 - h.n))}`), 20);
  if (h.n === 3) for (const a of gens()) if (friend(F.o, a.id)) { own(a, "alerte_critique", 0.6); hud(a, (EN ? `§4§lSABOTAGE §r§cfloor ${i + 1}, ${nomEtage(F, i).toLowerCase()}` : `§4§lSABOTAGE §r§cétage ${i + 1}, ${nomEtage(F, i).toLowerCase()}`), 70); }
  if (h.n < 11) return true;
  S[i] = undefined; if (i === COURANT || i === REACTEUR) arracher(p, F); if (i === REACTEUR) blesser(F, 130, p.id, "Sabotage"); (F.sab ??= {})[i] = Date.now() + (i === REACTEUR ? 30000 : SAB); consequence(F, i); sauverForts(); own(p, "menu_ok"); hud(p, (EN ? `§aSabotaged: ${i === REACTEUR ? "reactor damaged" : EFFET[i] + " for one minute"}` : `§aSaboté : ${i === REACTEUR ? "réacteur entamé" : EFFET[i] + " pendant une minute"}`), 80);
  for (const f of quandEtage) quiet(() => f(F, i, 45, p.id, "Sabotage", false)); return true;
}

// ===================== PORTES =====================
/** Avis sur une porte de la grande base : ouverte ou non pour ses occupants ; undefined ailleurs */
/** @type {WeakMap<any, { t: number, l: any[] }>} */
const amisPar = new WeakMap();
/** Ceux qui peuvent passer les portes de cette base, avec leur position : calculé une fois par tick pour toutes les portes */
function amisDe(F) {
  let c = amisPar.get(F); if (c && c.t === system.currentTick) return c.l; const seul = F.gate === 1 && !infecte(F, "portes");
  c = { t: system.currentTick, l: gens().filter((p) => p.dimension.id === F.d && !absent(p) && (seul ? chef(p, F.o) : passe(F, p))).map((p) => ({ p, l: p.location })) }; amisPar.set(F, c); return c.l;
}
export function porteTour(F, L, k, mid, now) {
  if (!tour(F)) return undefined; const P = PLANS[F.t], D = P.portes[k], amis = amisDe(F).filter((a) => Math.abs(a.l.y - mid.y) < 3), pres = (r) => amis.some((a) => flat(a.l, mid) < r);
  if (k === P.volet) return F.entr === 2 ? false : F.entr === 1 || pres(5); // volet du bunker en surface : il se lève quand tu approches, dedans comme dehors, et se referme derrière toi
  const i = etageDe(F, D[2]), t = i >> 2; if (F.evac) return true; if (confine(F, i) || portesEtanches(F, i)) return false; // secteur confiné : il faut toucher la porte
  if (!alim(F, "portes")) { const M = (L.manu ??= {}); if (!pres(2.4)) { M[k] = undefined; return false; } M[k] ??= now; if (now - M[k] < 30) { if ((now - M[k]) % 9 === 0) for (const a of amis) if (flat(a.l, mid) < 2.4) hud(a.p, (EN ? "§6Door without power: opening by hand..." : "§6Porte sans courant : ouverture à la main..."), 12); return false; } return true; }
  if (t !== 1) return pres(t ? 4.6 : 4);
  // sas : la seconde porte attend que la première soit fermée, et le scanner te reconnaît
  const autre = L.g[k % 2 ? k - 1 : k + 1], dehors = D[0] === -10 ? -1 : 1;
  for (const { p, l } of amis) { const q = local(F, l), s = /** @type {any} */ (state(p)); if (Math.abs(q.z) > 2.6 || q.x < -13.2 || q.x > -3.8) continue; const cote = q.x < -9.55 ? -1 : q.x > -7.45 ? 1 : 0;
    if (cote) s.sas = cote; const veut = cote ? cote === dehors : (s.sas ?? -1) === -dehors; if (!veut) continue;
    if (!autre || autre.n <= 0) { if (!cote && L.g[k]?.n === 0) { sound(monde(F.d), "vision_on", mid, 0.8, 1.4); for (let u = 0; u < 5; u++) fx(monde(F.d), "voyant", pt(F, -8.5, D[2] + 0.4 + u * 0.55, rnd(1))); } return true; } }
  return false;
}
/** À quelle distance une porte refuse de se refermer sur quelqu'un */
export const gardePorte = (F) => (tour(F) ? 1.15 : 3.2);
/** Coups d'outil pour forcer une porte, selon la profondeur */
export function resistance(F, k) { if (!tour(F)) return 12; if (k === PLANS[F.t].volet || k === 99) return F.entr === 2 ? 16 : 8; return (confine(F, etageDe(F, PLANS[F.t].portes[k][2])) ? 1.6 : 1) * [8, 12, 22][etageDe(F, PLANS[F.t].portes[k][2]) >> 2]; }

// ===================== ÉCLAIRAGE =====================
/** Plafonnier posé en ce moment dans cette base ; rien pour le blanc ordinaire */
export const ampoule = (F) => ["", "plafond_ambre", "plafond_rouge", "plafond"][vie(F)?.lum ?? 0];

// ===================== TÉLÉPORTATION =====================
/** @type {Map<string, number>} */
const passages = new Map();
async function choisir(p, F, i) {
  const P = PLANS[F.t], E = etages(F), f = new ActionFormData().title((EN ? "Elevator" : "Ascenseur")).body(i < 0 ? (EN ? "§7You are on the surface, in the entrance bunker." : "§7Tu es en surface, dans le bunker d'entrée.") : (EN ? `§7You are on floor §f${i + 1}§7, ${P.et[i].n.toLowerCase()}.` : `§7Tu es à l'étage §f${i + 1}§7, ${P.et[i].n.toLowerCase()}.`)), l = [];
  if (i >= 0) { f.button((EN ? "Surface\n§8entrance bunker" : "Surface\n§8bunker d'entrée"), "textures/ui/up_arrow"); l.push(-1); }
  P.et.forEach((e, k) => { if (k === i) return; f.button((EN ? `${E[k].p ? "§4" : ""}${k + 1}. ${e.n}\n${E[k].p ? "§4down: " + EFFET[k] : sabote(F, k) ? "§6sabotaged" : E[k].h < 100 ? `§6damaged, ${Math.round(E[k].h)}%` : "§2running"}` : `${E[k].p ? "§4" : ""}${k + 1}. ${e.n}\n${E[k].p ? "§4en panne : " + EFFET[k] : sabote(F, k) ? "§6saboté" : E[k].h < 100 ? `§6abîmé, ${Math.round(E[k].h)} %` : "§2en service"}`), icon("arsenal:" + ["ciws", "lanceur", "radar", "avion_attaque", "console", "intercepteur", "outil", "etabli", "emetteur", "tablette", "designateur", "m_nucleaire"][k]).replace("console", "tablette")); l.push(k); });
  const r = await ask(p, f); if (r === undefined || !p.isValid) return; const but = l[r]; if (!alim(F, "bornes")) { hud(p, (EN ? "§cElevator without power: take the stairs" : "§cAscenseur sans courant : prends l'escalier"), 50); return; } passer(p, F, but);
}
/** Arrêt en surface : au fond du bunker, face à la porte */
const HAUT_ = [-20, 1, 3];
const arret = (P, k) => (k < 0 ? HAUT_ : P.et[k].b);
/** @type {Set<string>} */
const enCabine = new Set();
/** La cinématique du trajet : la caméra dans un angle de la cabine, un fondu au noir pendant le saut, puis elle revient dans les yeux quand les parois s'ouvrent */
function filmer(q, A, B, milieu, fin) {
  const yaw = (q.getRotation().y * Math.PI) / 180, f = { x: -Math.sin(yaw), z: Math.cos(yaw) }, d = { x: -f.z, z: f.x };
  // av : vers l'avant du joueur, cote : sur sa droite ; la cabine fait 2,4 blocs de large à l'intérieur
  const pt_ = (C, av, cote, h) => ({ x: C.x + f.x * av + d.x * cote, y: C.y + h, z: C.z + f.z * av + d.z * cote });
  const doux = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }, mel = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u });
  const NOIR = { red: 0, green: 0, blue: 0 }, retour = fin + 4, rendu = fin + 16;
  const pose = (location, facingLocation, ease) => q.camera.setCamera("minecraft:free", { location, facingLocation, ...(ease ? { easeOptions: { easeTime: 0.12, easeType: EasingType.Linear } } : {}) });
  const image = (t) => quiet(() => {
    if (!q.isValid) return;
    if (t >= rendu) { q.camera.clear(); return; }
    ecran(q);
    if (t < milieu + 2) { const u = doux(t / milieu); pose(pt_(A, 0.95 - 0.1 * u, 0.95 - 1.9 * u, 2.45 - 0.85 * u), pt_(A, 0, 0, 1.15), t > 0); } // de face, elle glisse d'un angle à l'autre
    else if (t < retour) { const u = doux((t - milieu - 2) / (retour - milieu - 2)); pose(pt_(B, -0.95, -0.95 + 0.6 * u, 2.45 - 0.45 * u), pt_(B, 0.3 + u, 0, 1.1 + 0.4 * u), t > milieu + 2); } // derrière l'épaule, face à la sortie
    else { const u = doux((t - retour) / (rendu - retour - 1)), yeux = q.getHeadLocation(), v = q.getViewDirection(); pose(mel(pt_(B, -0.95, -0.35, 2), yeux, u), mel(pt_(B, 1.3, 0, 1.5), { x: yeux.x + v.x * 4, y: yeux.y + v.y * 4, z: yeux.z + v.z * 4 }, u), true); }
    system.runTimeout(() => image(t + 2), 2);
  });
  system.runTimeout(() => quiet(() => q.camera.fade({ fadeColor: NOIR, fadeTime: { fadeInTime: 0.25, holdTime: 0.25, fadeOutTime: 0.4 } })), milieu - 5);
  image(0);
}
/** Ascenseur : les parois se referment, les lumières défilent, on arrive. Ceux qui sont sur la même plaque montent ensemble */
export function passer(p, F, k) {
  const P = PLANS[F.t], dim = monde(F.d), i = P.et.findIndex((/** @type {any} */ e) => Math.abs(local(F, p.location).y - e.b[1]) < 2.4), de = arret(P, i), dehors = k < 0 && F.entr === 2, vers = dehors ? [0, 1, 0] : arret(P, k), A = pt(F, de[0], de[1], de[2]), B = pt(F, vers[0], vers[1] + 0.05, vers[2]);
  if (enCabine.has(p.id)) return; const l = gens().filter((q) => q.id === p.id || (q.dimension.id === F.d && !absent(q) && !enCabine.has(q.id) && friend(F.o, q.id) && Math.hypot(q.location.x - A.x, q.location.z - A.z) < 1.3 && Math.abs(q.location.y - A.y) < 2)), n = Math.abs((k < 0 ? -1 : k) - i), duree = 34 + Math.min(40, n * 5), sens = k > i ? 1 : -1;
  const cab = (w) => { const e = quiet(() => dim.spawnEntity("arsenal:cabine", w)); if (e) { live.add(e.id); quiet(() => e.setRotation({ x: 0, y: 0 })); } return e; }, ote_ = (e) => { if (e) { live.delete(e.id); quiet(() => e.remove()); } };
  for (const q of l) { enCabine.add(q.id); /** @type {any} */ (state(q)).borne = 1; quiet(() => { q.addEffect("slowness", duree + 24, { amplifier: 250, showParticles: false }); q.teleport({ x: A.x + Math.max(-0.45, Math.min(0.45, q.location.x - A.x)), y: Math.max(A.y, q.location.y), z: A.z + Math.max(-0.45, Math.min(0.45, q.location.z - A.z)) }, { rotation: q.getRotation() }); }); }
  const a = cab(A); let b; sound(dim, "trappe", A, 1.6, 1.2); system.runTimeout(() => { quiet(() => a?.setProperty("arsenal:sens", sens)); sound(dim, "monte_charge", A, 1.6, 1.1); sound(dim, "tube_verrou", A, 1.2, 0.8); b = cab(B); }, 9); system.runTimeout(() => quiet(() => b?.setProperty("arsenal:sens", sens)), 18);
  const milieu = 20 + Math.floor(duree / 2), fin = 20 + duree;
  for (const q of l) if (!absent(q)) filmer(q, A, B, milieu, fin);
  system.runTimeout(() => { for (const q of l) quiet(() => { if (!q.isValid) return; q.teleport({ x: B.x + Math.max(-0.5, Math.min(0.5, q.location.x - A.x)), y: B.y, z: B.z + Math.max(-0.5, Math.min(0.5, q.location.z - A.z)) }, { dimension: dim, rotation: q.getRotation() }); }); passages.set(F.id + k, system.currentTick + 20); sound(dim, "monte_charge", B, 1.2, 1.25); }, milieu); system.runTimeout(() => ote_(a), milieu + 6);
  for (let t = 10; t < 20 + duree; t += 3) system.runTimeout(() => { const u = Math.max(0, Math.min(1, (t - 14) / duree)), e = Math.round(i + ((k < 0 ? -1 : k) - i) * u); for (const q of l) quiet(() => { hud(q, (EN ? `${sens > 0 ? "§8v" : "§8^"} §f§l${e < 0 ? "SURFACE" : `FLOOR ${e + 1}`} ${sens > 0 ? "§8v" : "§8^"}` : `${sens > 0 ? "§8v" : "§8^"} §f§l${e < 0 ? "SURFACE" : `ÉTAGE ${e + 1}`} ${sens > 0 ? "§8v" : "§8^"}`), 6); }); }, t);
  system.runTimeout(() => { quiet(() => { b?.setProperty("arsenal:sens", 0); b?.setProperty("arsenal:ouvre", 1); }); sound(dim, "trappe", B, 1.4, 1.3); sound(dim, "menu_ok", B, 0.6, 0.8); fx(dim, "purge", B, { direction: { x: 1, y: 0.2, z: 0 } }); fx(dim, "purge", B, { direction: { x: -1, y: 0.2, z: 0 } }); for (const q of l) { enCabine.delete(q.id); /** @type {any} */ (state(q)).borne = 1; quiet(() => { q.removeEffect("slowness"); }); hud(q, k < 0 ? "§f§lSURFACE" : (EN ? `§f§lFLOOR ${k + 1} §r§7- ${P.et[k].n}` : `§f§lÉTAGE ${k + 1} §r§7- ${P.et[k].n}`), 50); } }, 20 + duree);
  system.runTimeout(() => { ote_(a); ote_(b); }, 32 + duree);
}
function bornes(F, L, dim, now, P) {
  for (const p of gens()) {
    if (p.dimension.id !== F.d || absent(p)) continue; const s = /** @type {any} */ (state(p)), q = local(F, p.location); if (Math.abs(q.x) > 23 || Math.abs(q.z) > 12 || enCabine.has(p.id) || (q.y > -3 && Math.hypot(q.x - HAUT_[0], q.z - HAUT_[2]) > 1.4)) { if (s.borneF === F.id) s.borne = 0; continue; }
    const haut = Math.abs(q.x - HAUT_[0]) < 0.75 && Math.abs(q.z - HAUT_[2]) < 0.75 && Math.abs(q.y - HAUT_[1]) < 1.1, i = P.et.findIndex((/** @type {any} */ e) => Math.abs(q.x - e.b[0]) < 0.95 && Math.abs(q.z - e.b[2]) < 0.95 && Math.abs(q.y - e.b[1]) < 1.1); s.borneF = F.id; if (i < 0 && !haut) { s.borne = 0; continue; } if (s.borne || now < s.menu) continue; s.borne = 1;
    if (!friend(F.o, p.id)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cElevator locked §8- take the stairs" : "§cAscenseur verrouillé §8- prends l'escalier"), 50); for (const a of gens()) if (friend(F.o, a.id)) hud(a, (EN ? `§4§lINTRUDER §r§cat the elevator${i < 0 ? ", on the surface" : `, floor ${i + 1}`}` : `§4§lINTRUS §r§cà l'ascenseur${i < 0 ? ", en surface" : `, étage ${i + 1}`}`), 50); continue; }
    if (!alim(F, "bornes")) { own(p, "etabli_erreur"); hud(p, (EN ? "§cElevator without power §8- take the stairs" : "§cAscenseur sans courant §8- prends l'escalier"), 60); continue; }
    choisir(p, F, i).catch(() => { state(p).menu = 0; });
  }
}

// ===================== VIE DES ÉTAGES =====================
const LIEN = { ciws: ENTREE, lm: RAMPES, dca: RAMPES, lrm: RAMPES, radar: RADAR, cc: SALLE };
export function vivreEtages(F, L, dim, now, P, prop, set) {
  const E = etages(F);
  if (now % 10 === 0) {
    // rien n'existe pour rien : l'équipement d'un étage n'apparaît que si quelqu'un est à cet étage, au-dessus ou au-dessous
    const la = gens().filter((p) => p.dimension.id === F.d && flat(p.location, F) < P.R + 6 && p.location.y < F.y + 30).map((p) => p.location.y - F.y), pres = (/** @type {number} */ y, m = 9.5) => la.some((v) => Math.abs(v - y) < m), sans = (/** @type {string} */ k) => { const e = L.e?.[k]; if (e?.isValid) quiet(() => e.remove()); if (L.e) delete L.e[k]; if (L.p) delete L.p[k]; };
    L.voit = (/** @type {number} */ y) => la.some((v) => Math.abs(v - y) < 18);
    P.et.forEach((/** @type {any} */ e, /** @type {number} */ i) => {
      if (!pres(e.s + 2)) { sans("o" + i); sans("b" + i); return; }
      if (i < 11) { const k = "o" + i; if (prop(F, L, dim, k, "arsenal:organe", pt(F, e.o[0], e.o[1] + 0.06, e.o[2]))) { set(L, k, "type", i); set(L, k, "etat", E[i].p ? 1 : sabote(F, i) ? 2 : 0); set(L, k, "face", (F.r + (e.o[2] > 0 ? 2 : 0)) % 4); } }
      const b = "b" + i; if (prop(F, L, dim, b, "arsenal:borne_tp", pt(F, e.b[0], e.b[1], e.b[2]))) { set(L, b, "face", F.r); set(L, b, "etat", alim(F, "bornes") ? 0 : 1); set(L, b, "passe", now < (passages.get(F.id + i) ?? 0) ? 1 : 0); }
    });
    if (!pres(2, 24)) sans("bs"); else if (prop(F, L, dim, "bs", "arsenal:borne_tp", pt(F, HAUT_[0], HAUT_[1], HAUT_[2]))) { set(L, "bs", "face", F.r); set(L, "bs", "etat", alim(F, "bornes") ? 0 : 1); set(L, "bs", "passe", now < (passages.get(F.id + -1) ?? 0) ? 1 : 0); }
    P.lasers.forEach((/** @type {number[]} */ l, /** @type {number} */ k) => { if (!pres(l[1])) { sans("z" + k); return; } const c = pt(F, l[0], l[1], 0); if (!prop(F, L, dim, "z" + k, "arsenal:barriere", c)) return; const on = alim(F, "laser") && !gens().some((p) => p.dimension.id === F.d && friend(F.o, p.id) && !absent(p) && flat(p.location, c) < 3.6 && Math.abs(p.location.y - c.y) < 3); set(L, "z" + k, "face", F.r); if (set(L, "z" + k, "on", on ? 1 : 0) && L.lz?.[k] !== undefined) sound(dim, "clic", c, 1.2, on ? 0.8 : 1.3); (L.lz ??= [])[k] = on; });
    // une machine dont l'étage est en panne ne répond plus
    for (const b of bases) if (b.lot === F.id && LIEN[b.k] !== undefined && !marche(F, LIEN[b.k])) { if ((b.emp ?? 0) < Date.now() + 1500) b.emp = Date.now() + 1500; }
    for (let i = 0; i < 11; i++) if (E[i].p && E[i].t) { const c = pt(F, E[i].t[0], P.et[i].s + 1.4, E[i].t[1]); fx(dim, "fumee_etage", c); if (Math.random() < 0.5) fx(dim, "braise_vol", c); if (Math.random() < 0.3) { fx(dim, "etincelles", pt(F, P.et[i].o[0], P.et[i].o[1] + 1.4, P.et[i].o[2]), { direction: { x: rnd(1), y: 0.5, z: rnd(1) } }); sound(dim, "brouille_queue", c, 0.5, 1.2); } }
  }
  if (now % 20 === 0) { const n = enPanne(F); for (let i = 0, k = 0; i < 11 && k < 3; i++) if (E[i].p && E[i].t) { fx(dim, "colonne_noire", pt(F, E[i].t[0], 1.2, E[i].t[1])); k++; } if (n && now % 60 === 0) sound(dim, "flammes", pt(F, 3, 1, 0), 1.2, 0.6); }
  if (now % 4 === 0) { quiet(() => bornes(F, L, dim, now, P)); quiet(() => rayons(F, L, dim, now, P)); }
}
/** Barrières : un intrus qui les traverse se brûle, et toute la base le sait */
function rayons(F, L, dim, now, P) {
  for (const p of gens()) {
    if (p.dimension.id !== F.d || absent(p) || !intrusDe(F.o, p)) continue; const q = local(F, p.location);
    P.lasers.forEach((/** @type {number[]} */ l, /** @type {number} */ k) => { if (!L.lz?.[k] || Math.abs(q.x - l[0]) > 0.7 || Math.abs(q.z) > 1.7 || Math.abs(q.y - l[1]) > 1.5) return; const s = /** @type {any} */ (state(p)); if (now < (s.brule ?? 0)) return; s.brule = now + 10; quiet(() => p.applyDamage(7, { cause: EntityDamageCause.fire })); quiet(() => p.setOnFire(2, true)); sound(dim, "brouille", p.location, 1.4, 1.5); hud(p, (EN ? "§cLaser barrier §8- cut the power plant to turn it off" : "§cBarrière laser §8- coupe la centrale électrique pour l'éteindre"), 40); for (const a of gens()) if (friend(F.o, a.id)) { own(a, "alerte_critique", 0.5); hud(a, (EN ? `§4§lINTRUDER §r§cbarrier on floor ${etageDe(F, l[1]) + 1}` : `§4§lINTRUS §r§cbarrière de l'étage ${etageDe(F, l[1]) + 1}`), 60); } });
  }
}
/** Point de retour au combat : le dortoir, ou la surface s'il est en panne */
export function reveil(F) { const P = PLANS[F.t]; if (!tour(F)) return { x: P.spawn[0], y: P.spawn[1], z: P.spawn[2], fx: P.spawn[0], fz: 6 }; if (etages(F)[ATELIER].p) return { x: -20, y: 1, z: -8, fx: -20, fz: 0, dehors: true }; return { x: P.spawn[0], y: P.spawn[1], z: P.spawn[2], fx: -10, fz: 0 }; }
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => { r.registerCustomComponent("arsenal:organe", { onPlayerInteract({ player: p, block }) {
  if (!p || system.currentTick < state(p).menu || quiet(() => p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId) === "arsenal:outil") return; const F = fortEn(block.dimension.id, block.location); if (!F || !tour(F)) return; const i = etageDe(F, local(F, block.location).y); if (i < 0 || i === REACTEUR) return; const e = etages(F)[i];
  own(p, "clic"); hud(p, friend(F.o, p.id) ? (EN ? `§f§lFLOOR ${i + 1} §r§7${nomEtage(F, i)} §8- ${e.p ? `§4down: ${EFFET[i]}. §6Tool in hand to repair` : sabote(F, i) ? "§6sabotaged: tool in hand to repair" : e.h < 100 ? `§6${Math.round(e.h)} %` : "§ain perfect condition"}` : `§f§lÉTAGE ${i + 1} §r§7${nomEtage(F, i)} §8- ${e.p ? `§4en panne : ${EFFET[i]}. §6Outil en main pour réparer` : sabote(F, i) ? "§6saboté : outil en main pour réparer" : e.h < 100 ? `§6${Math.round(e.h)} %` : "§aen parfait état"}`) : (EN ? `§cEnemy machine §8- ${SABOTABLES.includes(i) ? "tool in hand: sabotage" : "C4 or grenades"}` : `§cÉquipement ennemi §8- ${SABOTABLES.includes(i) ? "outil en main : sabotage" : "C4 ou grenades"}`), 60);
} }); });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { // l'armurerie est à l'étage du hangar : en panne, ses caisses ne s'ouvrent plus
  if (!/barrel|chest|shulker/.test(ev.block.typeId)) return; const l = ev.block.location, F = fortEn(ev.block.dimension.id, l, 0); if (!F || !tour(F) || marche(F, HANGAR) || etageDe(F, local(F, l).y) !== HANGAR) return;
  ev.cancel = true; const p = ev.player; if (ev.isFirstEvent) system.run(() => { own(p, "etabli_erreur", 0.6); hud(p, (EN ? "§cArmory closed: floor 4 is down" : "§cArmurerie fermée : l'étage 4 est en panne"), 50); });
});
export const libreService = (p, F) => creative(p) && !jeu.b && !!F;
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === "arsenal:cabine" && !live.has(entity.id)) entity.remove(); }), 6));
