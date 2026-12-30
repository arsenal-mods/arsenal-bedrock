import { rayBloc } from "./rayons.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { ModalFormData } from "./ecrans.js";
import { add, explode, fx, gens, hud, len, live, norm, own, quiet, report, rnd, sound, state, sub, surExplosion, monde } from "./main.js";
import { COUL, enLigne, equipeDe, jeu, regles } from "./equipes.js";
import { drop, flat, visual } from "./missiles.js";
import { pt, sauverForts } from "./forts.js";
import { endommager, etages, nomEtage, quandEtage, tour } from "./etages.js";
import { blesser } from "./reacteur.js";
import { SOUTIENS } from "./soutien.js";
import { absent, occupe } from "./corps.js";
import { PLANS } from "./plans.js";
import { de, dit, fort, nom, save, sol, stat, titre, tous, zone } from "./bataille.js";
const boucle = boucles("ligne");

// ===================== LA LIGNE DE FEU =====================
// Un train blindé entre les bases, trois organes vitaux cachés dans les étages, et un seul toi : au train, en défense, ou à la frappe.
const CRAN = 4;
const PRISE = 10;
const VITE = 0.05;
const RECUL = 11;
const VITAUX = 3;
const CLOISONS = 40;
const NOMS_V$ = () => ([(EN ? "Main pump" : "Pompe principale"), (EN ? "Emergency generator" : "Générateur de secours"), (EN ? "Fire control" : "Poste de tir")]);
let NOMS_V = NOMS_V$(); bilingue(NOMS_V$, () => NOMS_V, (v) => { NOMS_V = v; });
/** Refaire toujours la même chose marche de moins en moins : 1 quand on alterne, 0,6 quand on ne fait plus que ça */
export const routine = (e, k) => { const l = e?.parts; if (!l) return 1; return 1 - 0.9 * Math.max(0, l[k] / (l[0] + l[1] + l[2]) - 0.55); };
const debout = (B) => B.eq.filter((/** @type {any} */ e) => !e.out), eqDe = (B, c) => B.eq.find((/** @type {any} */ e) => e.c === c), minus = (e) => COUL[e.c].n.toLowerCase();
const vivant = (p) => p.isValid && !absent(p) && /survival|adventure|creative/i.test(String(quiet(() => p.getGameMode()))) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0;

// ---------- les organes et la main de huit ----------
const melange = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
const HUIT$ = () => ([[(EN ? "Balanced" : "Équilibrée"), ["bouclier", "reparer", "munitions", "drones", "bombardier", "brahmos", "fauxm", "satellite"]], [(EN ? "Assault" : "Assaut"), ["munitions", "bouclier", "zircon", "avangard", "scalp", "bombardier", "dague", "drones"]], [(EN ? "Siege" : "Siège"), ["reparer", "bouclier", "iem", "munitions", "sarmat", "m51", "parachute", "satellite"]], [(EN ? "Cunning" : "Ruse"), ["fauxm", "noir", "fausse", "bouclier", "furtif", "aigle", "orbital", "reparer"]]]);
export let HUIT = HUIT$(); bilingue(HUIT$, () => HUIT, (v) => { HUIT = v; });
/** Tirage par défaut : personne ne connaît la disposition de l'autre */
export function cacher(B) {
  for (const e of B.eq) { const l = melange([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); e.vit ??= l.slice(0, VITAUX); e.faux ??= l.slice(VITAUX, VITAUX + 2); e.su ??= {}; e.huit ??= [...HUIT[e.ia ? Math.floor(Math.random() * HUIT.length) : 0][1]]; } save();
}
/** Ce que l'équipe a sait de l'étage i de la base e */
export const connu = (a, e, i) => a?.su?.[e.c]?.[i];
export function apprendre(a, e, i) { if (!a || !e || a === e) return undefined; const S = (a.su ??= {}), M = (S[e.c] ??= {}); if (M[i] === undefined || M[i] === "faux") M[i] = e.vit?.includes(i) ? "vital" : e.faux?.includes(i) && M[i] === undefined ? "leurre" : "vide"; return M[i]; }
/** Texte d'un étage ennemi dans le menu d'attaque */
export function etiquette(a, G, i, n) { const e = jeu.b?.eq.find((/** @type {any} */ q) => q.fort === G.id), k = connu(a, e, i); return k === "vital" || k === "leurre" ? (EN ? `§4${i + 1}. VITAL ORGAN§r` : `§4${i + 1}. ORGANE VITAL§r`) : k === "vide" ? (EN ? `§8${i + 1}. ${n}, nothing here` : `§8${i + 1}. ${n}, rien ici`) : (EN ? `${i + 1}. ${n}, unknown` : `${i + 1}. ${n}, inconnu`); }
export async function cacherMenu(p) {
  const B = jeu.b, e = equipeDe(p.id), F = e && fort(e); if (!B || !e || !F || !enLigne()) return; if (B.phase !== "prep") { hud(p, (EN ? "§6Organs have to be hidden before combat" : "§6Les organes se cachent avant le combat"), 60); return; }
  const E = PLANS[F.t].et.slice(0, 11).map((/** @type {any} */ x, /** @type {number} */ i) => `${i + 1}. ${x.n}`), f = new ModalFormData().title((EN ? "Your secret base" : "Ta base secrète")); NOMS_V.forEach((n, k) => f.dropdown(`§c${n}`, E, { defaultValueIndex: e.vit[k] })); [0, 1].forEach((k) => f.dropdown((EN ? `§6Fake organ ${k + 1} §8(the enemy will fall for it)` : `§6Faux organe ${k + 1} §8(l'ennemi y croira)`), E, { defaultValueIndex: e.faux[k] }));
  f.dropdown((EN ? "§bYour hand of eight support cards" : "§bTa main de huit soutiens"), [(EN ? "Keep mine" : "Garder la mienne"), ...HUIT.map((h) => String(h[0])), (EN ? "Build it myself" : "La composer moi-même")], { defaultValueIndex: 0 }); state(p).menu = system.currentTick + 100000; const r = await f.submitButton((EN ? "§lHIDE" : "§lCACHER")).show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; if (!r || r.canceled || !r.formValues || jeu.b !== B) return;
  if (B.phase !== "prep") { hud(p, (EN ? "§6Too late: combat has started, your initial layout is kept" : "§6Trop tard : le combat a commencé, ta disposition de départ est gardée"), 80); return; }
  const V = r.formValues.filter((v) => v !== undefined && v !== null).map(Number), pris = /** @type {number[]} */ ([]), libre = melange([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); for (const x of V.slice(0, 5)) pris.push(pris.includes(x) ? /** @type {number} */ (libre.find((q) => !pris.includes(q) && !V.slice(0, 5).includes(q))) : x);
  e.vit = pris.slice(0, 3); e.faux = pris.slice(3, 5); if (V[5] > 0 && V[5] <= HUIT.length) e.huit = [.../** @type {string[]} */ (HUIT[V[5] - 1][1])]; save(); own(p, "verrou"); hud(p, (EN ? `§aOrgans hidden on floors ${e.vit.map((/** @type {number} */ i) => i + 1).sort((/** @type {number} */ a, /** @type {number} */ b) => a - b).join(", ")}` : `§aOrganes cachés aux étages ${e.vit.map((/** @type {number} */ i) => i + 1).sort((/** @type {number} */ a, /** @type {number} */ b) => a - b).join(", ")}`), 120); if (V[5] === HUIT.length + 1) return mainMenu(p);
}
/** Huit soutiens au choix ; en trop ou en moins, on complète */
export async function mainMenu(p) {
  const B = jeu.b, e = equipeDe(p.id); if (!B || !e || !enLigne()) return; const l = SOUTIENS.filter((o) => o.k !== "canon"), f = new ModalFormData().title((EN ? "Your hand of eight" : "Ta main de huit")); for (const o of l) f.toggle(`${o.n} §8${o.d}`, { defaultValue: e.huit.includes(o.k) });
  state(p).menu = system.currentTick + 100000; const r = await f.submitButton((EN ? "§lTAKE THESE EIGHT" : "§lPRENDRE CES HUIT")).show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; if (!r || r.canceled || !r.formValues || jeu.b !== B) return; if (B.phase === "combat" && B.ecoule > 60) { hud(p, (EN ? "§6The hand is chosen before the first minute" : "§6La main se choisit avant la première minute"), 60); return; } const V = r.formValues.filter((v) => typeof v === "boolean"), c = l.filter((_, i) => V[i]).map((o) => o.k), n = c.length; for (const k of HUIT[0][1]) if (c.length < 8 && !c.includes(k)) c.push(k);
  e.huit = c.slice(0, 8); save(); own(p, "menu_ok"); hud(p, n > 8 ? (EN ? "§6More than eight: the first eight are kept" : "§6Plus de huit : les huit premiers sont gardés") : n < 8 ? (EN ? "§6Fewer than eight: filled in for you" : "§6Moins de huit : complétés pour toi") : (EN ? "§aYour hand is ready" : "§aTa main est prête"), 80);
}
export const enMain = (F, k) => { if (!enLigne()) return true; const e = jeu.b.eq.find((/** @type {any} */ q) => q.fort === F.id); return !e?.huit || k === "canon" || e.huit.includes(k); };

// ---------- les coups au but : organe, leurre ou rien ----------
system.run(() => { quandEtage.push((F, i, n, qui, _quoi, casse) => {
  const B = jeu.b; if (!enLigne() || B.phase !== "combat") return; const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id), a = qui && equipeDe(qui); if (!e || !a || a === e || i > 10) return;
  if (n > 6) { const neuf = connu(a, e, i) === undefined, k = apprendre(a, e, i); if (neuf) for (const p of de(a)) system.runTimeout(() => { hud(p, k === "vide" ? (EN ? `§7Floor ${i + 1}, ${minus(e)} base: ${nomEtage(F, i).toLowerCase()}, no organ here` : `§7Étage ${i + 1} ${minus(e)} : ${nomEtage(F, i).toLowerCase()}, aucun organe ici`) : (EN ? `§a§lVITAL ORGAN FOUND §r§7floor ${i + 1}, ${minus(e)} base` : `§a§lORGANE VITAL TROUVÉ §r§7étage ${i + 1}, base ${minus(e)}`), 90); own(p, k === "vide" ? "menu_onglet" : "verrou", 0.9); }, 26);
    if (n > 14) reculer(B, a, e); }
  if (casse && connu(a, e, i) === "leurre") { a.su[e.c][i] = "vide"; for (const p of de(a)) system.runTimeout(() => { titre(p, (EN ? "§l§6IT WAS A DECOY" : "§l§6C'ÉTAIT UN LEURRE"), (EN ? `§7floor ${i + 1}: a fake organ` : `§7étage ${i + 1} : un faux organe`), 60); own(p, "etabli_erreur", 0.8); }, 30); }
  if (casse && e.vit?.includes(i)) { const r = VITAUX - perdus(F, e); e.clos = B.ecoule + CLOISONS; if (r > 0) for (const p of de(e)) system.runTimeout(() => hud(p, (EN ? `§b§lBULKHEADS LOCKED §r§7your base takes three times less damage for ${CLOISONS} s` : `§b§lCLOISONS VERROUILLÉES §r§7ta base encaisse trois fois moins pendant ${CLOISONS} s`), 90), 85); dit((EN ? `§c[ORGAN] §fA ${nom(e)} §fvital organ is destroyed§7, ${r} left` : `§c[ORGANE] §fUn organe vital ${nom(e)} §fest détruit§7, il en reste ${r}`)); for (const p of gens()) { const m = equipeDe(p.id); if (m) { titre(p, m === e ? (EN ? "§l§4VITAL ORGAN DESTROYED" : "§l§4ORGANE VITAL DÉTRUIT") : (EN ? `§l§aORGAN ${COUL[e.c].n.toUpperCase()} DESTROYED` : `§l§aORGANE ${COUL[e.c].n.toUpperCase()} DÉTRUIT`), m === e ? (EN ? `§7quickly repair floor ${i + 1}: you have ${r} left` : `§7répare vite l'étage ${i + 1} : il t'en reste ${r}`) : (EN ? `§7${r} more and the base falls` : `§7encore ${r} et la base tombe`), 80); own(p, m === e ? "alarme_combat" : "elimine", 0.8); } } save(); }
}); });
export const perdus = (F, e) => (e.vit ?? []).filter((/** @type {number} */ i) => etages(F)[i]?.p).length;
/** Étage visé par l'ordinateur : un organe déjà repéré, ou un étage encore inconnu. Il n'en sait pas plus que toi */
export function viserLigne(a, G, dur) {
  const e = jeu.b.eq.find((/** @type {any} */ q) => q.fort === G.id), l = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => !etages(G)[i].p), cru = l.filter((i) => ["vital", "leurre"].includes(connu(a, e, i))), nu = l.filter((i) => connu(a, e, i) === undefined), au = (/** @type {number[]} */ q) => q[Math.floor(Math.random() * q.length)];
  if (cru.length && (Math.random() < [0.45, 0.72, 0.88][dur] || !nu.length)) return au(cru); return nu.length ? au(nu) : l.length ? au(l) : -1;
}
/** Un avion, une sonde ou le satellite fouille la base : un étage de plus est connu */
export function espionner(a, G, quoi) { const B = jeu.b; if (!enLigne() || !a) return; const e = B.eq.find((/** @type {any} */ q) => q.fort === G?.id); if (!e || e === a) return; const l = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => connu(a, e, i) === undefined); if (!l.length) return; const i = l[Math.floor(Math.random() * l.length)], k = apprendre(a, e, i); save(); for (const p of de(a)) hud(p, (EN ? `§b${quoi} §7floor ${i + 1}, ${minus(e)} base: ${k === "vide" ? "nothing important" : "§a§lvital organ"}` : `§b${quoi} §7étage ${i + 1} ${minus(e)} : ${k === "vide" ? "rien d'important" : "§a§lorgane vital"}`), 90); }

// ---------- le train ----------
/** Une voie par équipe, du centre jusqu'au pied de sa base. s : distance au centre, sur la voie b */
export function poserTrain(B) {
  const l = B.eq.map((/** @type {any} */ e) => ({ e, F: fort(e) })).filter((/** @type {any} */ o) => o.F), n = l.length; if (n < 2) return; const cx = l.reduce((/** @type {number} */ s, /** @type {any} */ o) => s + o.F.x, 0) / n, cz = l.reduce((/** @type {number} */ s, /** @type {any} */ o) => s + o.F.z, 0) / n;
  const v = Object.fromEntries(l.map((/** @type {any} */ o) => { const dx = o.F.x - cx, dz = o.F.z - cz, d = Math.hypot(dx, dz) || 1; return [o.e.c, { ux: dx / d, uz: dz / d, L: Math.max(40, d - PLANS[o.F.t].R - 9) }]; }));
  B.tr = { x: cx, z: cz, v, b: B.eq[0].c, s: 0, q: 0, aig: B.eq[1].c, t: 0, seul: 0, rec: 0, fin: 0, coupe: undefined }; B.c = { x: Math.round(cx), z: Math.round(cz) }; const dim = monde(B.d); zone("bat_c", dim, B.c.x, B.c.z, 24); zone("bat_tr", dim, B.c.x, B.c.z, 12); save();
}
const point = (T, b, s) => { const v = T.v[b]; return { x: T.x + v.ux * s, z: T.z + v.uz * s }; };
/** Position d'un wagon placé d mètres derrière : il reste sur l'autre voie quand le train franchit le centre */
const suivant = (T, d) => (T.s - d >= 0 ? point(T, T.b, T.s - d) : (() => { const o = T.der && T.der !== T.b ? T.der : Number(Object.keys(T.v).find((k) => Number(k) !== T.b)); return point(T, o, d - T.s); })());
/** @type {Map<string, number>} */
const hauteurs = new Map();
function hauteur(dim, x, z) { const k = Math.round(x / 2) + "," + Math.round(z / 2); let h = hauteurs.get(k); if (h === undefined) { const s = sol(dim, x, z); if (!s) return undefined; h = Number(s.y) + 1; hauteurs.set(k, h); } return h; }
const lisse = (dim, T, b, s) => { let n = 0, t = 0; for (const d of [-6, -3, 0, 3, 6]) { const q = s + d >= 0 ? point(T, b, s + d) : point(T, b, 0), h = hauteur(dim, q.x, q.z); if (h !== undefined) { t += h; n++; } } return n ? t / n : undefined; };
/** @type {Map<string, any>} */
const rails = new Map();
/** @type {any[]} */
let rame = [];
/** @type {any} */
let levier;
/** @type {Map<string, any>} */
const lampes = new Map();
/** @type {any[]} */
let gardes = [];
const PAS = 8;
/** Les rails n'existent qu'autour des joueurs : aucun bloc du monde n'est changé */
function poserRails(B, dim) {
  const T = B.tr, J = gens().filter((p) => p.dimension.id === B.d).map((p) => { const c = quiet(() => p.location); return absent(p) ? undefined : c; }).filter(Boolean), W = { ...point(T, T.b, T.s) }; let n = 0;
  for (const [b, v] of Object.entries(T.v)) for (let k = 0; k * PAS < v.L + 4; k++) { const s = k * PAS + PAS / 2, id = b + ":" + k, q = point(T, b, s), pres = J.some((c) => flat(c, q) < 84) || flat(W, q) < 26, e = rails.get(id); if (!pres) { if (e) { drop(e); rails.delete(id); } continue; } if (e?.isValid || n > 2) continue;
    const h0 = lisse(dim, T, b, s - PAS / 2), h1 = lisse(dim, T, b, s + PAS / 2); if (h0 === undefined || h1 === undefined) continue; for (const o of quiet(() => dim.getEntities({ type: "arsenal:voie", location: { x: q.x, y: (h0 + h1) / 2, z: q.z }, maxDistance: 3 })) ?? []) quiet(() => o.remove());
    const r = visual(dim, "arsenal:voie", { x: q.x, y: (h0 + h1) / 2, z: q.z }); if (!r) continue; n++; quiet(() => { r.setProperty("arsenal:pente", Math.max(-45, Math.min(45, Math.round((Math.atan2(h1 - h0, PAS) * 180) / Math.PI)))); r.teleport(r.location, { rotation: { x: 0, y: (Math.atan2(-v.ux, v.uz) * 180) / Math.PI } }); }); rails.set(id, r); }
  if (B.eq.length > 2) { const h = hauteur(dim, T.x, T.z), w = { x: T.x, y: (h ?? 64), z: T.z }; if (h !== undefined && !levier?.isValid && J.some((c) => flat(c, w) < 90)) { for (const o of quiet(() => dim.getEntities({ type: "arsenal:aiguillage", location: w, maxDistance: 6 })) ?? []) quiet(() => o.remove()); const v = T.v[T.b]; levier = visual(dim, "arsenal:aiguillage", { x: w.x - v.uz * 4, y: w.y, z: w.z + v.ux * 4 }); } if (levier?.isValid) quiet(() => levier.setProperty("arsenal:eq", T.aig)); }
}
/** Qui tient le train : un joueur vivant, ou les gardes de l'ordinateur */
function auTrain(B, w) {
  const l = new Set(gens().filter((p) => p.dimension.id === B.d && vivant(p) && equipeDe(p.id) && !equipeDe(p.id).out && flat(p.location, w) < PRISE && Math.abs(p.location.y - w.y) < 8).map((p) => equipeDe(p.id).c)); for (const g of gardes) if (g.pv > 0) l.add(g.c); return [...l].filter((c) => !eqDe(B, c)?.out);
}
export const dessein = (e) => (enLigne() ? e.lieu ?? 2 : 2);
/** Trois rôles possibles pour l'ordinateur ; il finit par repérer tes habitudes */
function choisir(B, e) {
  if (B.ecoule < (e.lieuT ?? 0)) return; const dur = B.opts.ia ?? 1; e.lieuT = B.ecoule + 34 + Math.round(Math.random() * 18); const u = Math.random(), H = B.eq.find((/** @type {any} */ q) => !q.ia && !q.out && q !== e); e.lieu = u < 0.27 ? 0 : u < 0.55 ? 1 : 2;
  if (H?.habit && Math.random() < 0.12 + dur * 0.13) { const h = H.habit, m = h.indexOf(Math.max(...h)); e.lieu = [2, 0, 1][m]; } if (dur === 0 && e.lieu === 1 && Math.random() < 0.4) e.lieu = 2; const W = B.tr; if (W && W.b === e.c && W.s > W.v[W.b].L * 0.6 && Math.random() < 0.6) e.lieu = 0; if (e.lieu === 0 && B.ecoule < (e.gardeT ?? 0)) e.lieu = Math.random() < 0.5 ? 1 : 2;
}
/** Deux gardes de l'ordinateur descendent au train */
function tenirGardes(B, dim, w) {
  for (const e of debout(B)) { const l = gardes.filter((g) => g.c === e.c); if (!e.ia || e.lieu !== 0) { for (const g of l) finGarde(g); continue; } if (l.length || B.ecoule < (e.gardeT ?? 0)) continue; e.gardeT = B.ecoule + 45; const n = 1 + ((B.opts.ia ?? 1) > 0 ? 1 : 0); for (let k = 0; k < n; k++) gardes.push({ c: e.c, pv: 26, k, n: 0, e: undefined, a: k * 2.4 + rnd(0.6) }); }
  gardes = gardes.filter((g) => !g.fini); for (const g of gardes) { if (g.pv <= 0) { if (--g.reste <= 0) finGarde(g); continue; } const d = 3.4 + g.k * 1.6, v = B.tr.v[B.tr.b], q = { x: w.x + v.uz * (g.k ? d : -d) - v.ux * (4 + g.k * 6), z: w.z - v.ux * (g.k ? d : -d) - v.uz * (4 + g.k * 6) }, h = hauteur(dim, q.x, q.z) ?? w.y; g.w = { x: q.x, y: h, z: q.z };
    const J = gens().filter((p) => p.dimension.id === B.d && vivant(p) && equipeDe(p.id) && equipeDe(p.id).c !== g.c), but = J.map((p) => ({ p, d: len(sub(p.location, g.w)) })).sort((a, b) => a.d - b.d)[0]; if (!but || but.d > 80) { if (g.e) { drop(g.e); g.e = undefined; } continue; }
    if (!g.e?.isValid) { g.e = visual(dim, "arsenal:escorte", g.w); quiet(() => { g.e?.setProperty("arsenal:equipe", g.c); g.e && (g.e.nameTag = (EN ? `${COUL[g.c].c}Train guard` : `${COUL[g.c].c}Garde du train`)); }); } g.but = but.d < 34 ? but.p : undefined;
    if (g.but && (++g.n) % 2 === 0) { const a = add(g.w, { x: 0, y: 1.45, z: 0 }), b = add(g.but.location, { x: 0, y: 1.1, z: 0 }), D = len(sub(b, a)), u = norm(sub(b, a)); if (!quiet(() => rayBloc(dim, a, u, { maxDistance: Math.max(0.5, D - 0.6), includePassableBlocks: false }))) { const P = g.but, juste = Math.random() < [0.28, 0.42, 0.55][B.opts.ia ?? 1] * (P.isSneaking ? 0.7 : 1) * (D > 20 ? 0.7 : 1); quiet(() => g.e?.setProperty("arsenal:tir", (g.n >> 1) % 8)); for (let i = 0; i < 3; i++) system.runTimeout(() => quiet(() => { fx(dim, "tracante", a, { direction: norm(add(u, { x: rnd(0.03), y: rnd(0.02), z: rnd(0.03) })), vitesse: 160, duree: D / 160 }); }), i * 2); sound(dim, "assaut", a, 3, 1); if (juste) quiet(() => P.applyDamage(3, { cause: EntityDamageCause.entityAttack, damagingEntity: g.e })); } }
  }
}
const finGarde = (g) => { g.fini = true; if (g.e) drop(g.e); g.e = undefined; };
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId === "arsenal:aiguillage") { basculer(damageSource?.damagingEntity); return; } if (e.typeId !== "arsenal:escorte" || !e.isValid) return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const g = gardes.find((x) => x.e?.id === e.id), p = /** @type {any} */ (damageSource?.damagingEntity); if (!g || g.pv <= 0 || (p && equipeDe(p.id)?.c === g.c)) return; g.pv -= damage; if (g.pv > 0) return; g.reste = 3; quiet(() => { e.setProperty("arsenal:mort", 1); e.nameTag = ""; });
  const B = jeu.b, m = eqDe(B, g.c); if (!gardes.some((x) => x.c === g.c && x.pv > 0)) { m.gardeT = B.ecoule + 40; m.lieuT = B.ecoule + 3; } if (p?.typeId === "minecraft:player") { own(p, "elimine", 0.8); hud(p, (EN ? "§aGuard eliminated" : "§aGarde éliminé"), 40); stat(p).k++; }
});
/** Un tir sur l'aiguillage : le train ira chez quelqu'un d'autre */
function basculer(p) {
  const B = jeu.b, T = B?.tr; if (!enLigne() || !T || B.eq.length < 3 || B.ecoule < (T.aigT ?? 0)) return; const l = debout(B).map((/** @type {any} */ e) => e.c); if (l.length < 3) return; T.aigT = B.ecoule + 2; T.aig = l[(l.indexOf(T.aig) + 1) % l.length]; save(); const e = eqDe(B, T.aig); if (levier?.isValid) { sound(monde(B.d), "verrou", levier.location, 6, 0.7); quiet(() => levier.setProperty("arsenal:eq", T.aig)); }
  dit((EN ? `§e[SWITCH] §7The track now leads to ${nom(e)}${p?.typeId === "minecraft:player" ? ` §8(${p.name})` : ""}` : `§e[AIGUILLAGE] §7La voie mène maintenant chez ${nom(e)}${p?.typeId === "minecraft:player" ? ` §8(${p.name})` : ""}`)); for (const q of gens()) { const m = equipeDe(q.id); if (m) { own(q, m === e ? "corne" : "menu_onglet", 0.8); if (m === e) hud(q, (EN ? "§c§lTHE SWITCH POINTS AT YOUR BASE §r§7shoot it to change it" : "§c§lL'AIGUILLAGE POINTE SUR TA BASE §r§7tire dessus pour le changer"), 100); } }
}
/** Une frappe réussie pendant que l'autre est au train le fait reculer */
function reculer(B, a, e) { const T = B.tr; if (!T || B.ecoule < (T.recT ?? 0) || T.qui !== e.c) return; T.recT = B.ecoule + 14; T.rec = RECUL; T.recC = a.c; for (const p of de(a)) hud(p, (EN ? "§aTheir base was hit: the train moves back" : "§aSa base touchée : le train recule"), 60); for (const p of de(e)) hud(p, (EN ? "§6Your base was hit: the train moves back" : "§6Ta base est touchée : le train recule"), 60); }
/** Fait avancer le train de d mètres au profit de l'équipe c */
function pousser(B, c, d) {
  const T = B.tr; if (T.b === c) { T.s -= d; if (T.s < 0) { const l = debout(B).map((/** @type {any} */ e) => e.c).filter((/** @type {number} */ x) => x !== c), vers = l.includes(T.aig) ? T.aig : l[0]; if (vers === undefined) { T.s = 0; return; } T.der = T.b; T.b = Number(vers); T.s = -T.s; } } else T.s = Math.min(T.v[T.b].L, T.s + d);
}
/** @type {Map<string, number>} */
const regles_ = new Map();
/** N'envoie un réglage au jeu que s'il a changé */
const regler = (e, n, v) => { const k = e.id + n; if (regles_.get(k) === v) return; if (regles_.size > 200) regles_.clear(); regles_.set(k, v); e.setProperty("arsenal:" + n, v); };
/** La tourelle suit l'ennemi le plus proche ; à l'arrivée, elle se braque sur la base */
function tourner(B, T, q, cap) {
  const f = T.fin > 200 && fort(eqDe(B, T.b)), j = f ? undefined : gens().filter((p) => p.dimension.id === B.d && vivant(p) && equipeDe(p.id) && equipeDe(p.id).c !== T.qui && flat(p.location, q) < 40).sort((a, b) => flat(a.location, q) - flat(b.location, q))[0], c = f || j?.location; if (!c) return 0;
  return Math.max(-180, Math.min(180, Math.round((((Math.atan2(-(c.x - q.x), c.z - q.z) * 180) / Math.PI - cap + 900) % 360) - 180)));
}
let coups = 0, proche = true;
/** @type {string[]} */
const places = [];
/** Les gardes marchent, se tournent et visent pour de vrai */
function marcher(dim) {
  for (const g of gardes) { if (!g.e?.isValid || g.pv <= 0 || !g.w) continue; const l = quiet(() => g.e.location); if (!l) continue; const dx = g.w.x - l.x, dz = g.w.z - l.z, d = Math.hypot(dx, dz), m = d > 0.25, t = m ? Math.min(d, 0.17) / d : 0, c = g.but?.isValid ? quiet(() => g.but.location) : undefined, x = c ? c.x - l.x : dx, z = c ? c.z - l.z : dz, n = { x: l.x + dx * t, y: l.y + (g.w.y - l.y) * 0.25, z: l.z + dz * t };
    if (d > 24) { quiet(() => g.e.teleport(g.w)); continue; } if (m || c) quiet(() => g.e.teleport(n, { rotation: { x: 0, y: (Math.atan2(-x, z) * 180) / Math.PI } })); const s = c ? Math.max(-40, Math.min(40, Math.round((Math.atan2(c.y - l.y, Math.hypot(x, z)) * 180) / Math.PI))) : 0, k = (m ? 1 : 0) + (c ? 2 : 0) + (s + 40) * 4; if (k !== g.vu) { g.vu = k; quiet(() => { g.e.setProperty("arsenal:marche", m ? 1 : 0); g.e.setProperty("arsenal:vise", c ? 1 : 0); g.e.setProperty("arsenal:site", s); }); } }
  void dim;
}
function rouler() {
  const B = jeu.b, T = B?.tr; if (!T || !enLigne()) { if (rails.size || rame.length || levier) balayer(); return; } if (B.pause) return; const dim = monde(B.d), now = system.currentTick; T.t++;
  if (now % 6 === 0) quiet(() => poserRails(B, dim)); if (gardes.length) quiet(() => marcher(dim)); const W = point(T, T.b, T.s), y = lisse(dim, T, T.b, T.s); if (y !== undefined) T.y = T.y === undefined ? y : T.y + Math.max(-0.25, Math.min(0.25, (y - T.y) * 0.2)); if (T.y === undefined) return; const w = { x: W.x, y: T.y, z: W.z };
  if (now % 100 === 0) zone("bat_tr", dim, W.x, W.z, 12); let v = 0;
  if (B.phase === "combat" && T.fin <= 0) {
    if (now % 5 === 0) T.l = auTrain(B, w); const l = T.l ?? [], c = l.length === 1 ? l[0] : 0; T.disp = l.length > 1; T.qui = c || undefined; T.seul = l.length ? 0 : T.seul + 1; const arret = T.coupe && B.ecoule < T.coupe.t;
    if (T.rec > 0) { const d = Math.min(T.rec, 0.16); T.rec -= d; pousser(B, T.recC, d); v = 3; } else if (c && !arret) { const e = eqDe(B, c), F = T.b !== c && fort(eqDe(B, T.b)), foe = T.b !== c ? eqDe(B, T.b) : debout(B).filter((/** @type {any} */ q) => q !== e)[0], pres = F && T.s > T.v[T.b].L - 34 && etages(F)[0] && !etages(F)[0].p; v = VITE * (foe?.chez && !(foe.ia && foe.lieu === 2) ? 1.7 : 1) * (pres ? 0.62 : 1) * routine(e, 0); pousser(B, c, v); } else if (T.seul > 400 && T.s > 0.5) { T.s = Math.max(0, T.s - 0.02); }
    if (T.s >= T.v[T.b].L - 0.01 && T.b) arriver(B, dim, w); if (T.disp && now % 7 === 0) fx(dim, "etincelles", add(w, { x: rnd(2), y: 1, z: rnd(2) }), { direction: { x: rnd(1), y: 0.7, z: rnd(1) } });
  } else if (T.fin > 0) { T.fin--; T.s = Math.max(0, T.s - 0.4); v = 1; }
  const u = T.v[T.b], yaw = (Math.atan2(-u.ux, u.uz) * 180) / Math.PI; if (now % 20 === 0) proche = gens().some((p) => p.dimension.id === B.d && flat(p.location, W) < 130); for (let k = 0; k < 3; k++) { const q = k ? suivant(T, k * 8.6) : W, h = k ? lisse(dim, T, T.b, Math.max(0, T.s - k * 8.6)) ?? T.y : T.y; if (!rame[k]?.isValid) { if (!k) for (const o of quiet(() => dim.getEntities({ type: "arsenal:train" })) ?? []) quiet(() => o.remove()); rame[k] = visual(dim, "arsenal:train", { x: q.x, y: h + 0.78, z: q.z }); quiet(() => rame[k]?.setProperty("arsenal:wagon", k)); } let cap = yaw; if (k && T.s - k * 8.6 < 0) { const a = suivant(T, k * 8.6 - 1), b = suivant(T, k * 8.6 + 1); cap = (Math.atan2(-(a.x - b.x), a.z - b.z) * 180) / Math.PI; } const ou = `${q.x.toFixed(2)},${h.toFixed(2)},${q.z.toFixed(2)},${cap.toFixed(1)}`; if (rame[k] && rame[k].id + ou !== places[k] && (proche || now % 10 === k)) { places[k] = rame[k].id + ou; quiet(() => rame[k].teleport({ x: q.x, y: h + 0.78, z: q.z }, { rotation: { x: 0, y: cap } })); } if (now % 4 === k && rame[k]) quiet(() => { const s = T.s - k * 8.6, a = lisse(dim, T, T.b, Math.max(0, s + 4)), b = lisse(dim, T, T.b, Math.max(0, s - 4)); if (a !== undefined && b !== undefined && s > 4) regler(rame[k], "pente", Math.max(-45, Math.min(45, Math.round((Math.atan2(a - b, 8) * 180) / Math.PI)))); if (k < 2) regler(rame[k], "cap", tourner(B, T, q, cap)); }); }
  if (now % 20 === 0) quiet(() => { for (const e of rame) if (e) { regler(e, "roule", v ? 1 : 0); regler(e, "eq", T.qui ?? 0); } }); if (v && now % 22 === 0) sound(dim, "monte_charge", w, 2.4, 0.5); if (v > 1 && now % 9 === 0) fx(dim, "etincelles", add(w, { x: rnd(1.4), y: 0.3, z: rnd(1.4) }), { direction: { x: rnd(1), y: 0.4, z: rnd(1) } });
  if (v && now % 4 === 0) for (const p of gens()) if (p.dimension.id === B.d && vivant(p) && Math.abs(p.location.y - w.y) < 3) { const dx = p.location.x - w.x, dz = p.location.z - w.z, a = dx * u.ux + dz * u.uz, l = dx * -u.uz + dz * u.ux; if (a > -4 && a < 5 && Math.abs(l) < 1.9) { const s = l >= 0 ? 1 : -1; quiet(() => p.applyKnockback({ x: -u.uz * s * 0.7, z: u.ux * s * 0.7 }, 0.22)); } } // on ne reste pas devant une locomotive
}
/** Le train atteint une base : ses canons ouvrent trois étages */
function arriver(B, dim, w) {
  const T = B.tr, e = eqDe(B, T.b), F = fort(e), a = eqDe(B, T.l?.[0]) ?? debout(B).find((/** @type {any} */ q) => q !== e); T.fin = 300; T.coupe = undefined; T.rec = 0; if (!F || e.out) return; const l = melange([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => !etages(F)[i].p)).slice(0, 3); dit((EN ? `§e[TRAIN] §fThe ${nom(a)} §ftrain has reached ${nom(e)}` : `§e[TRAIN] §fLe train de ${nom(a)} §fest arrivé chez ${nom(e)}`));
  for (const p of gens()) { const m = equipeDe(p.id); if (m) { titre(p, m === e ? (EN ? "§l§4THE TRAIN IS AT YOUR BASE" : "§l§4LE TRAIN EST CHEZ TOI") : m === a ? (EN ? "§l§aTRAIN ARRIVED" : "§l§aTRAIN ARRIVÉ") : (EN ? `§l§eTRAIN AT ${COUL[e.c].n.toUpperCase()}` : `§l§eTRAIN CHEZ ${COUL[e.c].n.toUpperCase()}`), (EN ? "§7three floors torn open, then it goes back to the center" : "§7trois étages éventrés, puis il repart au centre"), 80); own(p, "corne", 1, 0.7); } } for (const p of de(a)) { const s = stat(p); s.tr = (s.tr ?? 0) + 1; }
  l.forEach((i, k) => system.runTimeout(() => { if (jeu.b !== B || e.out) return; const nez = add(w, { x: 0, y: 3, z: 0 }), c = { x: F.x + rnd(9), y: F.y + 2, z: F.z + rnd(9) }; coups = (coups + 1) % 8; quiet(() => rame[1]?.setProperty("arsenal:tir", coups)); fx(dim, "exp_flash", nez, { taille: 3 }); report(dim, nez, "antimat", "antimat_loin", 2, 300, undefined, "basse_enorme"); system.runTimeout(() => { explode(dim, c, { power: 4, radius: 8, dmg: 30, fire: false, size: 2, snd: "explosion" }, undefined); endommager(F, i, 290, a?.ids[0], (EN ? "Train guns" : "Canons du train")); }, 8); }, 14 + k * 26)); save();
}
/** Une explosion sur la voie la coupe : outil de réparation, ou quarante secondes */
system.run(() => { surExplosion.push((dim, pos, K) => {
  const B = jeu.b, T = B?.tr; if (!enLigne() || B.phase !== "combat" || !T || dim.id !== B.d || (K?.power ?? 0) < 3 || B.ecoule < (T.coupeT ?? 0)) return; const v = T.v[T.b], a = (pos.x - T.x) * v.ux + (pos.z - T.z) * v.uz, l = Math.abs((pos.x - T.x) * -v.uz + (pos.z - T.z) * v.ux); if (l > 4 || Math.abs(a - T.s) > 26 || Math.abs(pos.y - (T.y ?? pos.y)) > 6) return;
  T.coupe = { s: a, t: B.ecoule + 40, r: 0 }; T.coupeT = B.ecoule + 60; save(); for (const p of gens()) { const m = equipeDe(p.id); if (m) { hud(p, (EN ? "§6§lTRACK CUT §r§7the train is stuck §8- repair tool, or 40 seconds" : "§6§lVOIE COUPÉE §r§7le train est bloqué §8- outil de réparation, ou 40 secondes"), 90); own(p, "impact_metal", 0.8, 0.6); } }
}); });
function voie(B, dim) {
  const T = B.tr; if (!T.coupe) return; if (B.ecoule >= T.coupe.t) { T.coupe = undefined; for (const p of gens()) if (equipeDe(p.id)) hud(p, (EN ? "§aThe track is back in place" : "§aLa voie est rétablie"), 50); return; } const q = point(T, T.b, Math.max(0, T.coupe.s)), w = { x: q.x, y: (hauteur(dim, q.x, q.z) ?? T.y) + 0.4, z: q.z }; for (let i = 0; i < 3; i++) fx(dim, "etincelles", w, { direction: { x: rnd(1), y: 0.8, z: rnd(1) } });
  const p = gens().find((x) => x.dimension.id === B.d && vivant(x) && equipeDe(x.id) && len(sub(x.location, w)) < 5 && quiet(() => x.getComponent("minecraft:inventory")?.container?.getItem(x.selectedSlotIndex))?.typeId === "arsenal:outil"); if (p) { T.coupe.r++; sound(dim, "etabli_visser", w, 1.5); hud(p, (EN ? `§aRepairing the track ${"■".repeat(T.coupe.r)}§8${"□".repeat(Math.max(0, 4 - T.coupe.r))}` : `§aRéparation de la voie ${"■".repeat(T.coupe.r)}§8${"□".repeat(Math.max(0, 4 - T.coupe.r))}`), 25); if (T.coupe.r >= 4) { T.coupe = undefined; for (const o of gens()) if (equipeDe(o.id)) hud(o, (EN ? "§aThe track is repaired" : "§aLa voie est réparée"), 50); } }
}

// ---------- chaque seconde ----------
export function secondeLigne(B, dim) {
  const T = B.tr; for (const e of debout(B)) {
    const F = fort(e); if (!F) continue; let role = e.lieu ?? 2; if (e.ia) { choisir(B, e); e.chez = e.lieu !== 0; } else { const l = de(e).filter((p) => p.dimension.id === B.d); e.chez = l.some((p) => absent(p) || (vivant(p) && flat(p.location, F) < PLANS[F.t].R + 6)); const k = l.some((p) => T && vivant(p) && flat(p.location, point(T, T.b, T.s)) < 22) ? 0 : e.tirT > B.ecoule - 14 ? 2 : e.chez ? 1 : 2; e.habit = (e.habit ?? [1, 1, 1]).map((/** @type {number} */ x, /** @type {number} */ i) => x * 0.985 + (i === k ? 1 : 0)); role = k; }
    e.parts = (e.parts ?? [12, 12, 12]).map((/** @type {number} */ x, /** @type {number} */ i) => x * 0.988 + (i === role ? 1 : 0)); if (!e.ia && role !== 1 && routine(e, role) < 0.8 && B.ecoule > (e.luT ?? 0)) { e.luT = B.ecoule + 60; for (const p of de(e)) hud(p, role ? (EN ? "§6§lTHEY CAN READ YOU §r§7your strikes hit less hard: go to the train or defend for a while" : "§6§lON LIT TON JEU §r§7tes frappes portent moins : va au train ou défends un moment") : (EN ? "§6§lTHEY CAN READ YOU §r§7your train slows down: strike or defend for a while" : "§6§lON LIT TON JEU §r§7ton train ralentit : frappe ou défends un moment"), 100); }
    if (perdus(F, e) >= VITAUX && !e.chute) { e.chute = true; F.nu = true; const a = debout(B).find((/** @type {any} */ q) => q.c === e.par) ?? debout(B).find((/** @type {any} */ q) => q !== e); dit((EN ? `§4[ORGAN] §fAll three ${nom(e)} §forgans are destroyed: the reactor is running wild` : `§4[ORGANE] §fLes trois organes ${nom(e)} §fsont détruits : son réacteur s'emballe`)); system.runTimeout(() => { if (jeu.b === B && !e.out && F.nu) { F.nu = "ok"; blesser(F, 99999, a?.ids[0], (EN ? "Three organs destroyed" : "Trois organes détruits")); } }, 50); }
  }
  if (T) { quiet(() => tenirGardes(B, dim, { ...point(T, T.b, T.s), y: T.y ?? 64 })); quiet(() => voie(B, dim)); annoncer(B); } quiet(() => eclairerOrganes(B, dim));
}
let dernier = "";
function annoncer(B) {
  const T = B.tr, L = T.v[T.b].L, k = Math.min(CRAN, Math.floor((T.s / L) * (CRAN + 0.4))), c = eqDe(B, T.b), cle = T.b + ":" + k; if (cle !== dernier) { dernier = cle; if (k === 3) for (const p of gens()) { const m = equipeDe(p.id); if (m) { hud(p, m === c ? (EN ? "§4§lTHE TRAIN IS APPROACHING YOUR BASE" : "§4§lLE TRAIN APPROCHE DE TA BASE") : (EN ? `§aThe train is approaching the ${minus(c)} base` : `§aLe train approche de la base ${minus(c)}`), 80); own(p, m === c ? "alarme_combat" : "menu_onglet", 0.7); } } }
  const W = point(T, T.b, T.s); if (B.ecoule % 2 === 0) for (const p of gens()) { const m = equipeDe(p.id); if (!m || occupe(p) || p.dimension.id !== B.d || flat(p.location, W) > 46) continue; const n = Math.round((T.s / L) * 10); hud(p, (EN ? `§eTrain ${COUL[c.c].c}${"■".repeat(n)}§8${"□".repeat(10 - n)} §7to ${COUL[c.c].c}${COUL[c.c].n} §8| ${T.coupe ? "§6track cut" : T.disp ? "§6contested" : T.qui === m.c ? "§ayours, stay next to it" : T.qui ? "§cheld by the enemy" : "§7up for grabs"}` : `§eTrain ${COUL[c.c].c}${"■".repeat(n)}§8${"□".repeat(10 - n)} §7vers ${COUL[c.c].c}${COUL[c.c].n} §8| ${T.coupe ? "§6voie coupée" : T.disp ? "§6disputé" : T.qui === m.c ? "§aà toi, reste à côté" : T.qui ? "§cà l'ennemi" : "§7à prendre"}`), 45); }
}
/** Un voyant au-dessus de chaque organe : son équipe le voit de loin, un commando aussi s'il entre */
function eclairerOrganes(B, dim) {
  for (const e of debout(B)) { const F = fort(e); if (!F || !tour(F)) continue; const J = gens().filter((p) => p.dimension.id === B.d && flat(p.location, F) < 30 && p.location.y < F.y + 2); [...(e.vit ?? []), ...(e.faux ?? [])].forEach((/** @type {number} */ i, /** @type {number} */ n) => { const E = PLANS[F.t].et[i], k = e.c + ":" + i, w = pt(F, E.o[0], E.s + E.h + 0.1, E.o[2]), pres = J.some((p) => Math.abs(p.location.y - w.y) < 9), o = lampes.get(k); if (!pres) { if (o) { drop(o); lampes.delete(k); } return; } if (!o?.isValid) { for (const x of quiet(() => dim.getEntities({ type: "arsenal:vital", location: w, maxDistance: 1.5 })) ?? []) quiet(() => x.remove()); const x = visual(dim, "arsenal:vital", w); if (x) lampes.set(k, x); } quiet(() => lampes.get(k)?.setProperty("arsenal:etat", etages(F)[i].p ? 2 : n >= VITAUX ? 1 : 0)); }); }
}
/** Réapparaître plus près quand le train menace ta base */
export function revenir(p, e) { const B = jeu.b, T = B?.tr, F = fort(e); if (!enLigne() || !T || !F || B.phase !== "combat" || T.b !== e.c || T.s < T.v[T.b].L * 0.35) return false; const v = T.v[T.b], s = Math.min(T.v[T.b].L - 2, T.s + 26), q = point(T, T.b, s), dim = monde(B.d), h = hauteur(dim, q.x - v.uz * 6, q.z + v.ux * 6); if (h === undefined) return false; quiet(() => p.teleport({ x: q.x - v.uz * 6, y: h + 0.2, z: q.z + v.ux * 6 }, { dimension: dim, facingLocation: { x: point(T, T.b, T.s).x, y: h + 1.4, z: point(T, T.b, T.s).z } })); hud(p, (EN ? "§6The train is on your track: you respawn right in front of it" : "§6Le train est sur ta voie : tu reviens juste devant lui"), 80); return true; }
/** La défense automatique dépend de qui tient la base */
export function gardeBase(b) { if (!enLigne()) return 1; const e = jeu.b.eq.find((/** @type {any} */ q) => q.fort === b.lot); if (!e) return 1; if (e.ia) return [0.4, 2.3, 0.65][e.lieu ?? 2]; return !e.chez ? 0.4 : e.tirT > jeu.b.ecoule - 14 ? 0.8 : 1.6; }
/** Un missile abattu à la main : on remonte sa trajectoire jusqu'au silo qui l'a tiré */
export function remonterTir(F, m) {
  const B = jeu.b; if (!enLigne() || B.phase !== "combat" || !m || m.plane || m.faux) return; const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id), a = equipeDe(m.oid); if (!e || !a || a === e || B.ecoule < (e.remT ?? 0)) return; const G = fort(a); if (!G) return; e.remT = B.ecoule + 11; const i = viserLigne(e, G, 1); if (i < 0) return;
  for (const p of de(e)) { hud(p, (EN ? `§a§lSHOT TRACED §r§7your counter-battery hits floor ${i + 1}, ${minus(a)} base` : `§a§lTIR REMONTÉ §r§7ta contre-batterie frappe l'étage ${i + 1} ${minus(a)}`), 80); own(p, "verrou", 0.8); } const dim = monde(B.d); system.runTimeout(() => { if (jeu.b !== B || a.out) return; explode(dim, { x: G.x + rnd(10), y: G.y + 1.5, z: G.z + rnd(10) }, { power: 4, radius: 7, dmg: 26, fire: false, size: 1.5, snd: "explosion" }, undefined); endommager(G, i, 120, e.ids[0], (EN ? "Counter-battery" : "Contre-batterie")); }, 60);
}
/** Même chose pour un engin abattu à la Gatling, au laser tenu ou en intercepteur piloté */
export function remonterVers(m) { if (!enLigne() || !m?.to) return; const e = debout(jeu.b).find((/** @type {any} */ q) => { const F = fort(q); return F && flat(m.to, F) < PLANS[F.t].R + 12; }); if (e) remonterTir(fort(e), m); }
export const noterTir = (F) => { const e = jeu.b?.eq.find((/** @type {any} */ q) => q.fort === F?.id); if (e) e.tirT = jeu.b.ecoule; };
function balayer() { for (const e of [...rails.values(), ...rame, ...lampes.values(), ...gardes.map((g) => g.e), levier]) if (e) drop(e); rails.clear(); lampes.clear(); rame = []; gardes = []; levier = undefined; hauteurs.clear(); dernier = ""; quiet(() => world.tickingAreaManager.removeTickingArea("bat_tr")); }
export const fermerLigne = balayer;
/** Le réacteur ne craint rien tant qu'un organe tient */
export const blinde = (F) => enLigne() && F.nu !== "ok";
/** Baroud réussi : un organe repart */
export function relance(F) { if (!enLigne()) return; const e = jeu.b.eq.find((/** @type {any} */ q) => q.fort === F.id); if (!e) return; e.chute = false; F.nu = undefined; let n = 0; for (const i of e.vit) { const o = etages(F)[i]; if (o.p && n < 2) { Object.assign(o, { p: 0, r: 0, h: 70, t: null }); n++; } } sauverForts(); save(); }
system.run(() => { regles.blinde = blinde; });
boucle(() => { try { rouler(); } catch (e) { noter(e); } }, 1);
const MIENS = ["arsenal:train", "arsenal:voie", "arsenal:aiguillage", "arsenal:escorte", "arsenal:vital"];
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && MIENS.includes(entity.typeId) && !live.has(entity.id)) entity.remove(); }), 6));
