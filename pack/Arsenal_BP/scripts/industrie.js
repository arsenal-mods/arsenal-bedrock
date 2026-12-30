import { system, world } from "@minecraft/server";
import { EN } from "./langue.js";
import { fx, gens, live, monde, quiet, rnd, sound } from "./main.js";
import { consigner, deposer, garderPays, paysDe, paysNo, tousPays } from "./pays.js";
import { banque } from "./banque.js";
import { claimsDe, MONDE, proprioCase } from "./territoire.js";
import { niveau } from "./niveau.js";
import { crier } from "./assaut_pays.js";
import { sanctionne } from "./conseil.js";
import { boucles } from "./erreurs.js";
// ===================== INDUSTRIE =====================
// Certains chunks cachent un gisement, toujours le même pour un monde donné. Un pays y pose un puits, qui remplit ses réserves tant qu'un de ses
// membres est connecté. L'usine change ces réserves en carburant, en munitions et en missiles, livrés dans le coffre du pays.
const boucle = boucles("industrie"), POMPE = "arsenal:pompe";
export const GENRES = ["petrole", "metal", "titane"];
export const nomGenre = (g) => (EN ? ["oil", "metal", "titanium"] : ["pétrole", "métal", "titane"])[g];
export const unite = (g) => (EN ? ["barrels", "tons", "tons"] : ["barils", "tonnes", "tonnes"])[g];
const graine = () => { let h = 7; for (const c of String(world.seed ?? "arsenal")) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
let G0 = /** @type {number | undefined} */ (undefined);
/** Le gisement d'un chunk : 0 pétrole, 1 métal, 2 titane, -1 rien */
export function gisement(cx, cz) {
  G0 ??= graine(); let h = Math.imul(cx, 374761393) ^ Math.imul(cz, 668265263) ^ G0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); const v = ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  return v < 0.03 ? 0 : v < 0.055 ? 1 : v < 0.064 ? 2 : -1;
}
/** Par puits et par niveau, toutes les dix minutes */
const DEBIT = [6, 5, 2], PRIX = [600, 500, 1600], NIVEAUX = 3, PV = 100;
/** @typedef {{ g: number, n: number, pv: number }} Puits */
export const puitsDe = (P) => /** @type {Record<string, Puits>} */ (P.us ??= {});
export const reserve = (P, g) => Math.floor(P.st?.[g] ?? 0);
export const puitsPermis = (P) => 2 + Math.floor(niveau(P) / 2);
export const prixPuits = (g, n) => PRIX[g] * (n + 1);
export const debit = (P, g) => Object.values(puitsDe(P)).filter((q) => q.g === g && q.pv > 0).reduce((s, q) => s + DEBIT[g] * q.n, 0);
export const plafond = (P) => 200 + 100 * niveau(P);
export function refusPuits(P, cx, cz) {
  const g = gisement(cx, cz), k = cx + "," + cz, U = puitsDe(P)[k]; if (proprioCase(cx, cz) !== P) return "terre"; if (g < 0) return "rien"; if (U && U.n >= NIVEAUX) return "max"; if (!U && Object.keys(puitsDe(P)).length >= puitsPermis(P)) return "nombre"; return banque(P) < prixPuits(g, U?.n ?? 0) ? "argent" : "";
}
export function forer(P, cx, cz, nom) {
  if (refusPuits(P, cx, cz)) return false; const g = gisement(cx, cz), k = cx + "," + cz, U = puitsDe(P)[k], prix = prixPuits(g, U?.n ?? 0); P.or = banque(P) - prix; if (U) { U.n++; U.pv = PV; } else puitsDe(P)[k] = { g, n: 1, pv: PV };
  consigner(P, "puits", nom, g, cx * 16, cz * 16); system.run(() => poser(P, k)); return true;
}
export const prixReparer = (U) => Math.ceil(((PV - U.pv) / PV) * PRIX[U.g] * 0.4);
export function reparer(P, k) { const U = puitsDe(P)[k]; if (!U || U.pv >= PV || banque(P) < prixReparer(U)) return false; P.or = banque(P) - prixReparer(U); U.pv = PV; garderPays(); poser(P, k); return true; }
// ---------- la pompe que l'on voit : une entité par puits, posée quand son chunk est chargé
/** @type {Map<string, any>} */
const pompes = new Map();
const cle = (P, k) => P.i + "|" + k;
function poser(P, k) {
  const U = puitsDe(P)[k], id = cle(P, k); if (!U) return; const [cx, cz] = k.split(",").map(Number), dim = monde(MONDE); let e = pompes.get(id);
  if (!quiet(() => e?.isValid)) {
    const h = quiet(() => dim.getTopmostBlock({ x: cx * 16 + 8, z: cz * 16 + 8 })); if (!h) return; const at = { x: cx * 16 + 8.5, y: h.location.y + 1, z: cz * 16 + 8.5 };
    e = quiet(() => dim.getEntities({ type: POMPE, location: { ...at, y: at.y }, maxDistance: 24 }))?.find((q) => q.getDynamicProperty("arsenal:puits") === id); if (!e) { e = quiet(() => dim.spawnEntity(POMPE, at)); quiet(() => { e.setDynamicProperty("arsenal:puits", id); e.setRotation({ x: 0, y: ((cx * 7 + cz * 13) & 3) * 90 }); }); }
    if (!e) return; live.add(e.id); pompes.set(id, e);
  }
  quiet(() => { e.setProperty("arsenal:genre", U.g); e.setProperty("arsenal:niveau", U.n); e.setProperty("arsenal:etat", U.pv <= 0 ? 2 : enMarche(P) && reserve(P, U.g) < plafond(P) ? 1 : 0); });
}
const actifs = new Set();
const enMarche = (P) => actifs.has(P.i);
let tour = 0;
boucle(() => {
  tour++; actifs.clear(); for (const p of gens()) { const P = paysDe(p.id); if (P) actifs.add(P.i); }
  for (const P of tousPays()) {
    if (!P.us) continue; let change = false;
    for (const k of Object.keys(P.us)) { const [cx, cz] = k.split(",").map(Number); if (proprioCase(cx, cz) !== P) { delete P.us[k]; retirer(cle(P, k)); change = true; continue; } if (gens().some((p) => p.dimension.id === MONDE && Math.hypot(p.location.x - cx * 16 - 8, p.location.z - cz * 16 - 8) < 110)) poser(P, k); }
    if (enMarche(P) && tour % 6 === 0) { const S = (P.st ??= [0, 0, 0]); for (const g of [0, 1, 2]) { const d = debit(P, g); if (d && S[g] < plafond(P)) { S[g] = Math.min(plafond(P), Math.round((S[g] + d / 20) * 100) / 100); extrait.suite(P, g, d / 20); change = true; } } }
    if (enMarche(P) && P.pr?.length) { const q = P.pr[0]; q.r -= 5; if (q.r <= 0) { if (livrer(P, q)) { P.pr.shift(); change = true; } else q.r = 20; } if (tour % 6 === 0) change = true; }
    if (change) garderPays();
  }
}, 100);
/** Branché par objectifs.js @type {{ suite: (P: any, g: number, n: number) => void }} */
export const extrait = { suite: () => {} };
/** @type {{ suite: (P: any, n: number) => void }} */
export const fabrique = { suite: () => {} };
function retirer(id) { const e = pompes.get(id); pompes.delete(id); if (e) { live.delete(e.id); quiet(() => e.remove()); } }
// une pompe abîmée s'arrête ; détruite, elle est à réparer
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId !== POMPE) return; const id = String(quiet(() => e.getDynamicProperty("arsenal:puits")) ?? ""), [i, k] = id.split("|"), P = paysNo(Number(i)), U = P && puitsDe(P)[k]; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); if (!U || U.pv <= 0) return;
  const qui = damageSource?.damagingEntity?.typeId === "minecraft:player" ? paysDe(damageSource.damagingEntity.id) : undefined; if (qui === P && damage < 20) return; // un membre qui frappe par mégarde n'abîme rien
  U.pv = Math.max(0, U.pv - damage); garderPays(); if (U.pv > 0) return; const l = e.location; poser(P, k);
  fx(e.dimension, "exp_boule", l, { taille: 1.4 }); fx(e.dimension, "exp_debris", l, { taille: 1 }); sound(e.dimension, "explosion", l, 4, 1.1); crier([P.i], (EN ? `§cA ${nomGenre(U.g)} well has been destroyed at ` : `§cUn puits de ${nomGenre(U.g)} a été détruit en `) + k.split(",").map((n) => Number(n) * 16).join(", ")); consigner(P, "detruit", U.g, ...k.split(",").map((n) => Number(n) * 16));
});
boucle(() => { for (const e of pompes.values()) quiet(() => { if (e.isValid && e.getProperty("arsenal:etat") === 1 && gens().some((p) => p.dimension.id === e.dimension.id && Math.hypot(p.location.x - e.location.x, p.location.y - e.location.y, p.location.z - e.location.z) < 18)) sound(e.dimension, "art_moteur", e.location, 0.5, 0.75); }); }, 70);
boucle(() => { for (const e of pompes.values()) quiet(() => { if (e.isValid && e.getProperty("arsenal:etat") === 2) { fx(e.dimension, "epave_fumee", { x: e.location.x + rnd(0.6), y: e.location.y + 1.6, z: e.location.z + rnd(0.6) }); if (Math.random() < 0.4) fx(e.dimension, "epave_feu", { x: e.location.x + rnd(0.8), y: e.location.y + 0.4, z: e.location.z + rnd(0.8) }); } }); }, 6);
world.afterEvents.entityLoad.subscribe(({ entity: e }) => system.runTimeout(() => quiet(() => { if (!e.isValid || e.typeId !== POMPE) return; const id = String(e.getDynamicProperty("arsenal:puits") ?? ""), [i, k] = id.split("|"), P = paysNo(Number(i)); if (!P || !puitsDe(P)[k]) return e.remove(); const a = pompes.get(id); if (a?.isValid && a.id !== e.id) return e.remove(); live.add(e.id); pompes.set(id, e); }), 5));

// ---------- l'usine
/** objet, quantité, [pétrole, métal, titane], secondes, niveau de pays demandé */
export const RECETTES = () => /** @type {[string, number, number[], number, number][]} */ ([
  ["arsenal:carburant", 32, [6, 0, 0], 40, 1], ["arsenal:balle_556", 64, [0, 3, 0], 30, 1], ["arsenal:obus_artillerie", 16, [2, 8, 0], 60, 1], ["arsenal:batterie", 8, [0, 5, 0], 40, 1], ["arsenal:m_explosif", 2, [8, 10, 0], 90, 1], ["arsenal:m_incendiaire", 2, [16, 8, 0], 90, 2], ["arsenal:m_bunker", 1, [10, 18, 0], 120, 3], ["arsenal:m_iem", 1, [8, 14, 3], 120, 3],
  ["arsenal:intercepteur", 8, [6, 12, 0], 90, 2], ["arsenal:m_kalibr", 1, [22, 26, 4], 180, 4], ["arsenal:m_nsm", 1, [18, 22, 6], 180, 4], ["arsenal:m_tomahawk", 1, [26, 26, 4], 200, 4], ["arsenal:m_iskander", 1, [24, 30, 6], 200, 5], ["arsenal:m_hypersonique", 1, [30, 30, 14], 260, 6], ["arsenal:m_yars", 1, [60, 70, 30], 480, 8], ["arsenal:m_bourevestnik", 1, [40, 80, 45], 600, 9], ["arsenal:m_nucleaire", 1, [40, 90, 40], 600, 9]]);
export const FILE = 5;
export function refusFabrique(P, i) { const R = RECETTES()[i]; if (!R) return "rien"; if (niveau(P) < R[4]) return "niveau"; if ((P.pr?.length ?? 0) >= FILE) return "file"; if (sanctionne(P.i)) return "embargo"; return R[2].some((n, g) => reserve(P, g) < n) ? "reserve" : ""; }
export function fabriquer_(P, i, nom) { if (refusFabrique(P, i)) return false; const R = RECETTES()[i]; R[2].forEach((n, g) => { (P.st ??= [0, 0, 0])[g] -= n; }); (P.pr ??= []).push({ t: R[0], a: R[1], r: R[3], d: R[3], p: nom }); garderPays(); return true; }
/** Annule un ordre pas encore commencé : tout est rendu */
export function annulerOrdre(P, i) { const q = P.pr?.[i]; if (!q || q.r < q.d) return false; const R = RECETTES().find((r) => r[0] === q.t); R?.[2].forEach((n, g) => { P.st[g] += n; }); P.pr.splice(i, 1); garderPays(); return true; }
function livrer(P, q) { let r = q.a; while (r > 0) { const n = deposer(P, { t: q.t, a: Math.min(r, 64) }, 64, EN ? "factory" : "usine"); if (!n) { q.a = r; if (!q.plein) { q.plein = true; crier([P.i], EN ? "§6The factory is waiting: the country chest is full" : "§6L'usine attend : le coffre du pays est plein"); } return false; } r -= n; } fabrique.suite(P, q.a); crier([P.i], EN ? "§aThe factory has delivered an order to the country chest" : "§aL'usine a livré une commande dans le coffre du pays"); return true; }
/** Gisements dans les terres du pays, exploités ou non @returns {[number, number, number][]} */
export const gisementsDe = (P) => claimsDe(P.i).map((s) => s.split(",").map(Number)).map(([x, z]) => /** @type {[number, number, number]} */ ([x, z, gisement(x, z)])).filter((q) => q[2] >= 0);
/** Le gisement libre le plus proche d'un point, pour savoir où s'étendre */
export function prospecter(cx, cz, r = 14) { let m, d = 1e9; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const g = gisement(cx + x, cz + z), q = Math.hypot(x, z); if (g >= 0 && q < d && !proprioCase(cx + x, cz + z)) { d = q; m = [cx + x, cz + z, g]; } } return m; }
