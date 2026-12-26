import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { fx, hud, own, quiet, rnd, sound, monde } from "./main.js";
import { at, fortEn, local, permDe, plansDe, pt, sauverForts, vie } from "./forts.js";
import { friend } from "./radar.js";
import { alim, puissance } from "./courant.js";
import { crever } from "./eau.js";
import { ATELIER, COURANT, etageDuJoueur, marche, quandEtage, REACTEUR, tour } from "./etages.js";
import { simple, treve } from "./equipes.js";
import { dedans, mortel, nomZone, noter, prevenir, zones, trier } from "./zones.js";
import { souder } from "./soudure.js";
import { PLANS } from "./plans.js";

// ===================== CÂBLES, GAINES ET TUYAUX =====================
// Dans chaque étage, trois réseaux partent de la colonne technique, suivent les conduites du plafond, puis se séparent vers chaque lampe, bouche et arroseur.
// Tout se casse : à la main, à la balle, à l'explosif. On suit alors le réseau case par case : ce qui est derrière la coupure ne reçoit plus rien, le reste marche encore.
// Rien ne revient tout seul comme un mur : il faut souder, ou attendre l'équipage, qui n'en répare qu'une à la fois.
const NOMS$ = () => (/** @type {Record<string, string[]>} */ ({ c: [(EN ? "Cable severed" : "Câble sectionné"), "§e", (EN ? "the cable" : "le câble")], a: [(EN ? "Burst air duct" : "Gaine d'air crevée"), "§7", (EN ? "the duct" : "la gaine")], e: [(EN ? "Punctured water pipe" : "Tuyau d'eau percé"), "§9", (EN ? "the pipe" : "le tuyau")], t: [(EN ? "Main line cut" : "Conduite principale coupée"), "§6", (EN ? "the main line" : "la conduite")], k: [(EN ? "Utility column destroyed" : "Colonne technique détruite"), "§6", (EN ? "the column" : "la colonne")] }));
let NOMS = NOMS$(); bilingue(NOMS$, () => NOMS, (v) => { NOMS = v; });
const DUREE = 80;
const TYPES = /** @type {Record<string, string>} */ ({ "arsenal:cable_courant": "c", "arsenal:cable_air": "a", "arsenal:cable_eau": "e", "arsenal:conduite": "t", "arsenal:colonne": "k" }), CAR = (c) => { const n = c.charCodeAt(0) - 0x400; return n >= 0 && n < 48 ? "cae"[n >> 4] : c === "x" || c === "z" ? "t" : c === "π" ? "k" : ""; };
/** Une case du plan en un seul nombre : bien plus rapide qu'un texte */
const clef = (x, y, z) => (x + 200) * 1e6 + (y + 300) * 1e3 + z + 200, NET = ["c", "a", "e"];
/** Ce caractère du plan appartient-il à un réseau ? */
export const reseau = (F, x, y, z, c) => tour(F) && !!CAR(c) && !!plan(F).de.get(clef(x, y, z));
/** @type {Map<string, any>} */
const traces = new Map();
/** Le réseau de chaque étage, tiré du plan de la base : cases, lampes, bouches, arroseurs, et l'entrée de l'équipement */
function plan(F) { const T = traces.get(F.t); if (T) return T; const g = dresser(F); let r = g.next(); while (!r.done) r = g.next(); return traces.get(F.t); }
/** Le même travail, par petits bouts */
function* dresser(F) {
  const Z = zones(F), P = PLANS[F.t], T = { et: Z.map(() => /** @type {any} */ ({ n: new Map(), col: [], lampes: [], bouches: [], jets: [], t: [], dep: [], eq: undefined })), de: new Map() }; let n = 0;
  for (const [x, y, z, c] of plansDe(F.t)) {
    if (++n % 900 === 0) yield; if (c === "l") { const i = Z.findIndex((/** @type {any} */ e) => y === e.s + e.h + 1 || y === e.s + e.h); if (i >= 0) T.et[i].lampes.push({ x, y, z, k: -1 }); } const k = CAR(c); if (!k) continue;
    const i = Z.findIndex((/** @type {any} */ e) => (k === "k" ? y > e.s && y < e.s + e.h : y === e.s + e.h)); if (i < 0) continue; const E = T.et[i], q = { x, y, z, c, k, id: clef(x, y, z) }; E.n.set(q.id, q); T.de.set(q.id, i); if (k === "k") E.col.push([x, y, z]); else if (k === "t") E.t.push(q);
  }
  for (const [i, x, y, z] of P.bouches ?? []) T.et[i]?.bouches.push([x, y, z]);
  for (const [i, E] of T.et.entries()) {
    yield; E.col.sort((/** @type {number[]} */ a, /** @type {number[]} */ b) => a[1] - b[1]); const lignes = new Map(); for (const q of E.t) if (!lignes.has(q.z) || lignes.get(q.z).x < q.x) lignes.set(q.z, q);
    E.dep = [...lignes.values()].filter((q) => E.t.filter((/** @type {any} */ o) => o.z === q.z).length > 3); // là où les conduites partent de la colonne
    for (const q of E.n.values()) if (q.k === "e" && [1, 2, 4, 8].includes((q.c.charCodeAt(0) - 0x400) & 15)) E.jets.push([q.x, q.y, q.z]);
    const o = Z[i].o; E.sain = NET.map((r) => atteint(E, new Set(), r)); const l = E.t.filter((/** @type {any} */ q) => E.sain[0].has(q.id)); E.eq = l.sort((/** @type {any} */ a, /** @type {any} */ b) => Math.hypot(a.x - o[0], a.z - o[2]) - Math.hypot(b.x - o[0], b.z - o[2]))[0];
  }
  traces.set(F.t, T);
}
/** Dressé d'avance pendant la préparation, pour que le premier impact ne coûte rien */
const enCours = new Set();
const VOIS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Cases encore alimentées d'un réseau, en partant de la colonne technique. Deux lignes de conduites partent d'elle par le mur du fond, et traversent les cloisons */
function atteint(E, mort, r) {
  const vu = new Set(), f = /** @type {any[]} */ ([]); if (mort.size && E.col.some((/** @type {number[]} */ q) => mort.has(clef(q[0], q[1], q[2])))) return vu;
  for (const q of E.dep) if (!mort.has(q.id)) { vu.add(q.id); f.push(q); }
  const passer = (q, v) => { if (vu.has(v.id) || mort.has(v.id) || (v.k !== "t" && v.k !== r) || (q.k !== "t" && v.k === "t")) return; vu.add(v.id); f.push(v); };
  while (f.length) { const q = f.pop(); for (const [a, b] of VOIS) { const d = a * 1e6 + b, v = E.n.get(q.id + d); if (v) passer(q, v); else if (q.k === "t") for (let n = 2; n < 5; n++) { const w = E.n.get(q.id + d * n); if (w) { if (w.k === "t" && (w.z === q.z || w.x === q.x)) passer(q, w); break; } } } } return vu;
}
const ICI = [...VOIS, [0, 0]], sert = (E, vu, r, x, y, z) => ICI.some(([a, b]) => { const k = clef(x + a, y, z + b), v = E.n.get(k); return v && vu.has(k) && (v.k === "t" || v.k === r); });
/** Recalcule ce que l'étage a perdu */
function suivre(F, i) {
  const O = F.cab?.[i]; if (!O) return; const E = plan(F).et[i], mort = new Set(O.l.map((/** @type {any} */ q) => clef(q.x, q.y, q.z))), sain = E.sain, V = NET.map((r) => atteint(E, mort, r)), y = zones(F)[i].s + zones(F)[i].h;
  const perdu = (/** @type {any[]} */ l, /** @type {number} */ r) => l.map((q, j) => [q, j]).filter(([q]) => sert(E, sain[r], NET[r], q[0], y, q[2]) && !sert(E, V[r], NET[r], q[0], y, q[2])).map(([, j]) => j);
  O.m = perdu(E.lampes.map((/** @type {any} */ q) => [q.x, q.y, q.z]), 0); O.b = perdu(E.bouches, 1); O.j = E.jets.map((/** @type {number[]} */ q, /** @type {number} */ j) => (sain[2].has(clef(q[0], q[1], q[2])) && !V[2].has(clef(q[0], q[1], q[2])) ? j : -1)).filter((/** @type {number} */ j) => j >= 0);
  O.c = E.eq && !V[0].has(clef(E.eq.x, E.eq.y, E.eq.z)) ? 1 : 0; O.a = O.b.length && O.b.length * 2 >= E.bouches.length ? 1 : 0; O.e = O.j.length && O.j.length * 2 >= E.jets.length ? 1 : 0; const L = vie(F); if (L?.peint) L.peint[i] = -1;
}
/** c : l'équipement de l'étage n'a plus de courant ; a : plus de ventilation ; e : plus d'arrosage */
export const coupe = (F, i, k) => !!F.cab?.[i]?.[k];
/** Cette lampe est-elle derrière une coupure ? k : rang de la lampe dans l'étage */
export function eteinte(F, i, x, z) { const O = F.cab?.[i]; if (!O?.m?.length) return false; const l = plan(F).et[i].lampes; return O.m.some((/** @type {number} */ j) => l[j].x === x && l[j].z === z); }
/** Une case coupée ne se répare pas avec les murs */
export function sectionne(F, x, y, z) { if (!F.cab) return false; for (const O of Object.values(F.cab)) if (/** @type {any} */ (O).l?.some((/** @type {any} */ c) => c.x === x && c.y === y && c.z === z)) return true; return false; }
/** Une case du réseau vient de disparaître : par une main, une balle, un impact. main : qui l'a cassée de près */
/** @param {any} F @param {number} x @param {number} y @param {number} z @param {string} [quoi] @param {any} [main] @param {boolean} [suite] d'autres cases du même étage suivent : on ne recalcule qu'à la dernière */
export function rompre(F, x, y, z, quoi = "", main, suite = false) {
  if (!tour(F) || !F.ok || F.puits || simple(F)) return false; const P = plan(F), i = P.de.get(clef(x, y, z)); if (i === undefined || sectionne(F, x, y, z)) return false; const q = P.et[i].n.get(clef(x, y, z)), O = ((F.cab ??= {})[i] ??= { l: [], c: 0, a: 0, e: 0 }), av = { m: O.m?.length ?? 0, b: O.b?.length ?? 0, j: O.j?.length ?? 0, c: O.c }, dim = monde(F.d), p = pt(F, x, y, z), N = NOMS[q.k], jus = puissance(F) > 0;
  O.l.push({ t: DUREE, x, y, z, c: q.c, k: q.k }); quiet(() => { const b = dim.getBlock(at(F, x, y, z)); if (b && !b.isAir) b.setType("minecraft:air"); }); if (suite) { if (["e", "t", "k"].includes(q.k) && alim(F, "eau")) crever(F, i, [x, z]); fx(dim, q.k === "a" || q.k === "e" ? "purge" : "etincelles_iem", p, { direction: { x: rnd(1), y: -0.6, z: rnd(1) } }); return true; } suivre(F, i);
  if (jus && q.k !== "a" && q.k !== "e") { fx(dim, "exp_flash", p, { taille: 0.7 }); sound(dim, "iem", p, 2, 1.2); } else sound(dim, "dechirure", p, 2, 0.7); for (let n = 0; n < 8; n++) fx(dim, q.k === "a" || q.k === "e" ? "purge" : "etincelles_iem", p, { direction: { x: rnd(1), y: -0.6, z: rnd(1) } });
  if (["e", "t", "k"].includes(q.k) && alim(F, "eau")) crever(F, i, [x, z]);
  if (main && jus && ["c", "t", "k"].includes(q.k) && mortel(main)) { quiet(() => main.applyDamage(q.k === "c" ? 4 : 7)); own(main, "brouille", 0.8); hud(main, (EN ? "§eElectric shock! §7Cut the power before touching the cables" : "§eDécharge ! §7Coupe le courant avant de toucher aux câbles"), 60); }
  const d = [O.c && !av.c ? (EN ? `§c${zones(F)[i].n.toLowerCase()} without power` : `§c${zones(F)[i].n.toLowerCase()} sans courant`) : "", O.m.length > av.m ? (EN ? `lamps out: ${O.m.length}` : `${O.m.length} lampe${O.m.length > 1 ? "s" : ""} éteinte${O.m.length > 1 ? "s" : ""}`) : "", O.b.length > av.b ? (EN ? `silent air vents: ${O.b.length}` : `${O.b.length} bouche${O.b.length > 1 ? "s" : ""} d'air muette${O.b.length > 1 ? "s" : ""}`) : "", O.j.length > av.j ? (EN ? `dry sprinklers: ${O.j.length}` : `${O.j.length} arroseur${O.j.length > 1 ? "s" : ""} à sec`) : ""].filter(Boolean).join("§7, ");
  const now = system.currentTick, L = vie(F); if (!L || now - (L.dit?.[i] ?? -99) > 12) { if (L) (L.dit ??= {})[i] = now; noter(F, `${N[0]}, ${nomZone(F, i)}${quoi ? ` (${quoi.toLowerCase()})` : ""}`, "§6"); prevenir(F, `${N[1]}§l${N[0].toUpperCase()} §r§f${nomZone(F, i)}${d ? ` §8- §7${d}` : ""}`, "tube_verrou", 0.8); }
  if (main && !friend(F.o, main.id)) { own(main, "menu_ok"); hud(main, d ? (EN ? `§aCut: §7${d}` : `§aCoupé : §7${d}`) : `§a${N[0]}`, 70); } else if (main && d) hud(main, (EN ? `§6Cut: §7${d} §8- weld it with the tool` : `§6Coupé : §7${d} §8- à souder avec l'outil`), 80); sauverForts(); return true;
}
/** Coupe un étage à distance : k = c, a ou e ; w : point du plan [x, z] */
export function trancher(F, i, k, w, quoi = "") {
  if (!tour(F) || treve() || i < 0) return false; const E = plan(F).et[i], l = [...E.n.values()].filter((q) => (q.k === k || (k === "c" && q.k === "t")) && !sectionne(F, q.x, q.y, q.z)); if (!l.length) return false;
  const c = w ? l.reduce((a, b) => (Math.hypot(b.x - w[0], b.z - w[1]) < Math.hypot(a.x - w[0], a.z - w[1]) ? b : a)) : l[Math.floor(Math.random() * l.length)]; return rompre(F, c.x, c.y, c.z, quoi);
}
/** Remet une case en place */
function ressouder(F, i, o, qui) {
  const O = F.cab?.[i]; if (!O) return; O.l = O.l.filter((/** @type {any} */ q) => q !== o); const dim = monde(F.d), l = at(F, o.x, o.y, o.z), p = pt(F, o.x, o.y, o.z); quiet(() => souder(F.id, dim, l, permDe(F, o.c))); suivre(F, i); if (["e", "t", "k"].includes(o.k) && F.fui?.[i]) delete F.fui[i]; const fini = !O.l.length; if (fini) delete F.cab[i];
  fx(dim, "etincelles", p, { direction: { x: 0, y: -1, z: 0 } }); sound(dim, "deploiement_radar", p, 1.6, 1.3); if (fini) { noter(F, (EN ? `Networks repaired${qui ? ` by ${qui}` : ""}, ${nomZone(F, i)}` : `Réseaux réparés${qui ? ` par ${qui}` : ""}, ${nomZone(F, i)}`), "§a"); prevenir(F, (EN ? `§aPower, air and water restored, ${nomZone(F, i)}` : `§aCourant, air et eau rétablis, ${nomZone(F, i)}`), "servo", 0.5); } sauverForts();
}
system.run(() => quandEtage.push((F, i, d, _q, quoi) => {
  if (d < 18 || quoi === "Sabotage") return; const r = Math.random(); if (quoi === (EN ? "Fire" : "Incendie")) { if (r < 0.05) trancher(F, i, "c", undefined, (EN ? "burned" : "brûlé")); return; }
  if (r < 0.12) trancher(F, i, "c", undefined, "impact"); else if (r < 0.2) trancher(F, i, "a", undefined, "impact"); else if (r < 0.28) trancher(F, i, "e", undefined, "impact");
}));
/** Tout remettre en place d'un coup : base relancée, ou remise à neuf par l'arbitre */
export function toutSouder(F) { const C = F.cab; F.cab = undefined; if (!C) return; const dim = monde(F.d), L = vie(F); if (L) L.peint = L.peint?.map(() => -1); for (const O of Object.values(C)) for (const o of /** @type {any} */ (O).l ?? []) quiet(() => dim.getBlock(at(F, o.x, o.y, o.z))?.setPermutation(permDe(F, o.c))); }
/** Une fois par seconde */
export function vivreReseaux(F, dim) {
  if (tour(F) && !traces.has(F.t) && !enCours.has(F.t)) { enCours.add(F.t); system.runJob((function* () { yield* dresser(F); yield* trier(F); enCours.delete(F.t); })()); }
  if (!F.cab) return; const l = dedans(F), ia = String(F.o).startsWith("ia:"); for (const [i_, O] of Object.entries(F.cab)) if (!Array.isArray(/** @type {any} */ (O).l)) delete F.cab[i_]; // ancienne sauvegarde
  const files = Object.entries(F.cab).sort((a, b) => Number(/** @type {any} */ (b[1]).c) - Number(/** @type {any} */ (a[1]).c)), une = files[0]; if (une && (marche(F, ATELIER) || ia)) { const o = /** @type {any} */ (une[1]).l[0]; o.t -= ia ? 1.6 : 0.7; if (o.t <= 0) ressouder(F, Number(une[0]), o, ia ? "" : (EN ? "the crew" : "l'équipage")); } // une seule soudure à la fois, d'abord là où l'équipement est à l'arrêt
  for (const [i_, O] of files) { const i = Number(i_), la = l.filter((q) => q.i === i); if (!la.length) continue; const jus = puissance(F) > 0;
    for (const o of /** @type {any} */ (O).l.slice(0, 4)) { const p = pt(F, o.x, o.y, o.z); if (o.k === "a") { for (let q = 0; q < 4; q++) system.runTimeout(() => fx(dim, "purge", p, { direction: { x: rnd(0.6), y: -1, z: rnd(0.6) } }), q * 5); sound(dim, "gaz", p, 0.6, 0.6); } else if (o.k !== "e" && jus) for (const t of [0, 4, 11]) if (Math.random() < 0.6) system.runTimeout(() => { fx(dim, "etincelles", p, { direction: { x: rnd(0.8), y: -1, z: rnd(0.8) } }); fx(dim, "arc_em", p); if (t) sound(dim, "brouille_queue", p, 0.5, 1.4); }, t); }
    if (jus && (F.ino?.[i] ?? 0) > 6 && /** @type {any} */ (O).l.some((/** @type {any} */ o) => o.k !== "a" && o.k !== "e")) for (const { p } of la) if (mortel(p) && quiet(() => p.isInWater)) { quiet(() => p.applyDamage(3)); hud(p, (EN ? "§4Water conducts electricity §c- get out, or cut the reactor" : "§4L'eau conduit le courant §c- sors, ou coupe le réacteur"), 40); own(p, "brouille_queue", 0.8); }
  }
}
/** Outil sous la coupure ; vrai si le coup a servi */
export function rebrancher(p, F, spark) {
  const i = etageDuJoueur(F, p), O = F.cab?.[i]; if (!O?.l?.length) return false; const q = local(F, p.location), o = [...O.l].sort((a, b) => Math.hypot(q.x - a.x, q.z - a.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; if (Math.hypot(q.x - o.x, q.z - o.z) > 3.8) return false;
  o.t -= 20; spark(); if (o.t <= 0) { ressouder(F, i, o, p.name); own(p, "menu_ok"); const n = F.cab?.[i]?.l.length ?? 0; hud(p, n ? (EN ? `§aWelded §8- ${n} more cut${n > 1 ? "s" : ""} on this floor` : `§aSoudé §8- encore ${n} coupure${n > 1 ? "s" : ""} à cet étage`) : (EN ? "§aWelded §8- the whole floor is supplied again" : "§aSoudé §8- tout l'étage est de nouveau alimenté"), 50); } else hud(p, (EN ? `${NOMS[o.k][1]}Welding: ${NOMS[o.k][2]} §f${Math.round((1 - o.t / DUREE) * 100)}%` : `${NOMS[o.k][1]}Soudure : ${NOMS[o.k][2]} §f${Math.round((1 - o.t / DUREE) * 100)} %`), 20); return true;
}
/** Chez l'ennemi : quatre coups d'outil sur la colonne technique la détruisent, et l'étage perd tout */
export function debrancher(p, F, spark, now) {
  const i = etageDuJoueur(F, p), R = PLANS[F.t].reseau?.[i]; if (!R || R[0] === 99) return false; const col = plan(F).et[i].col; if (!col.length || col.some((/** @type {number[]} */ c) => sectionne(F, c[0], c[1], c[2]))) return false; const q = local(F, p.location); if (Math.hypot(q.x - 15, q.z - R[0]) > 1.9) return false; const L = vie(F); if (!L) return false;
  const h = L.debr && now - L.debr.t < 40 && L.debr.i === i ? L.debr : (L.debr = { n: 0, i, t: now }); h.n++; h.t = now; spark(); hud(p, (EN ? `§6Utility column §f${"|".repeat(h.n)}§8${"|".repeat(Math.max(0, 4 - h.n))}` : `§6Colonne technique §f${"|".repeat(h.n)}§8${"|".repeat(Math.max(0, 4 - h.n))}`), 20); if (h.n < 4) return true; L.debr = undefined; rompre(F, col[1]?.[0] ?? col[0][0], col[1]?.[1] ?? col[0][1], col[0][2], "sabotage"); own(p, "menu_ok"); hud(p, (EN ? `§aFloor ${i + 1} cut off: no more power, air or water` : `§aÉtage ${i + 1} coupé : plus de courant, d'air ni d'eau`), 60); return true;
}
/** L'équipement d'un étage est-il privé de courant par une coupure ? La salle électrique et le cœur n'y perdent que la lumière */
export const debranche = (F, i) => i !== COURANT && i !== REACTEUR && coupe(F, i, "c");

// ---- ce qui casse
/** Case du plan d'un bloc du monde */
const casePlan = (F, l) => { const q = local(F, { x: l.x + 0.5, y: l.y, z: l.z + 0.5 }); return [Math.round(q.x), Math.round(q.y), Math.round(q.z)]; };
world.afterEvents.playerBreakBlock.subscribe(({ player, block, brokenBlockPermutation: b }) => { if (!TYPES[b.type.id]) return; const F = fortEn(block.dimension.id, block.location); if (!F) return; const [x, y, z] = casePlan(F, block.location); rompre(F, x, y, z, player.name, player); });
world.beforeEvents.explosion.subscribe((ev) => {
  const d = ev.dimension.id, l = (quiet(() => ev.getImpactedBlocks()) ?? []).filter((b) => TYPES[quiet(() => b.typeId) ?? ""]).map((b) => ({ ...b.location })); if (!l.length) return;
  system.run(() => {
    const dim = monde(d), par = new Map(); for (const w of l.slice(0, 24)) { const F = fortEn(d, w); if (!F || !tour(F) || quiet(() => dim.getBlock(w)?.isAir) !== true) continue; const c = casePlan(F, w), i = plan(F).de.get(clef(c[0], c[1], c[2])); if (i === undefined) continue; const k = F.id + "/" + i; if (!par.has(k)) par.set(k, { F, l: [] }); par.get(k).l.push(c); }
    // un étage par tick, et un seul calcul par étage
    let n = 0; for (const { F, l: L } of par.values()) system.runTimeout(() => { L.forEach((/** @type {number[]} */ c, /** @type {number} */ j) => rompre(F, c[0], c[1], c[2], "explosion", undefined, j < L.length - 1)); }, 1 + n++);
  });
});
/** Une balle touche un câble : deux balles pour un câble, quatre pour une conduite, huit pour la colonne */
const touches = new Map();
export function balleReseau(block, p) {
  const k = TYPES[block.typeId]; if (!k) return false; const l = block.location, F = fortEn(block.dimension.id, l); if (!F || (treve() && !friend(F.o, p?.id ?? ""))) return false; const c = `${l.x},${l.y},${l.z}`, n = (touches.get(c) ?? 0) + 1; touches.set(c, n); if (touches.size > 200) touches.clear();
  const dim = block.dimension, w = { x: l.x + 0.5, y: l.y + 0.7, z: l.z + 0.5 }; for (let i = 0; i < 3; i++) fx(dim, "etincelles", w, { direction: { x: rnd(1), y: -0.4, z: rnd(1) } }); if (n < { c: 2, a: 2, e: 2, t: 4, k: 8 }[k]) return true; touches.delete(c); const [x, y, z] = casePlan(F, l); if (rompre(F, x, y, z, "tir") && p) hud(p, `§f${NOMS[k][0]}`, 40); return true;
}
