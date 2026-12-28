import { system } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
import { apresPays, paysDe, paysNo } from "./pays.js";
// ===================== DIPLOMATIE =====================
// Entre deux pays, une seule relation à la fois ; sans relation, ils sont neutres.
//   allie : on ne se vise pas ; treve : pas de guerre possible ; colonie : a est l'empire, b la colonie ; guerre : les assauts sont permis
const CLE = "arsenal:diplomatie";
/** w : motif ; k : morts causés par a et par b ; v : assauts gagnés par a et par b
 * @typedef {{ a: number, b: number, t: "allie" | "treve" | "colonie" | "guerre", d: number, w?: number, k?: number[], v?: number[] }} Lien */
/** Demande en attente ; paix0 : paix blanche ; paix1 : le demandeur se soumet ; paix2 : il exige la soumission
 * @typedef {{ de: number, a: number, t: "allie" | "treve" | "colonie" | "paix0" | "paix1" | "paix2" }} Demande */
/** @type {{ l: Lien[], q: Demande[], s: Record<string, { v: number, d: number, k: number }> }} */
let D = { l: [], q: [], s: {} };
/** @type {Map<string, Lien>} */
const index = new Map();
const cle = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
function ranger() { index.clear(); for (const r of D.l) index.set(cle(r.a, r.b), r); }
function garder() { ranger(); garderMonde(CLE, D.l.length || D.q.length || Object.keys(D.s).length ? JSON.stringify(D) : undefined); }
system.runTimeout(() => { try { const o = JSON.parse(lireMonde(CLE) ?? "null"); if (o?.l) D = o; } catch { /* rien d'enregistré */ } ranger(); }, 1);
apresPays.push((i) => { D.l = D.l.filter((r) => r.a !== i && r.b !== i); D.q = D.q.filter((r) => r.de !== i && r.a !== i); delete D.s[i]; garder(); });

export const lien = (/** @type {number} */ a, /** @type {number} */ b) => index.get(cle(a, b));
export const liens = (/** @type {number} */ i) => D.l.filter((r) => r.a === i || r.b === i);
export const autre = (/** @type {Lien} */ r, /** @type {number} */ i) => (r.a === i ? r.b : r.a);
export const enGuerreP = (a, b) => lien(a, b)?.t === "guerre";
export const amisP = (a, b) => { const t = lien(a, b)?.t; return t === "allie" || t === "colonie"; };
/** Deux joueurs de pays alliés, ou d'un empire et de sa colonie */
export function amis(a, b) { if (!D.l.length) return false; const A = paysDe(a), B = A && paysDe(b); return !!A && !!B && A !== B && amisP(A.i, B.i); }
export const empireDe = (i) => D.l.find((r) => r.t === "colonie" && r.b === i)?.a;
export const coloniesDe = (i) => D.l.filter((r) => r.t === "colonie" && r.a === i).map((r) => r.b);
export const demandes = (i) => D.q.filter((q) => q.a === i);
export const demandeEntre = (a, b, t) => D.q.find((q) => q.de === a && q.a === b && q.t === t);
export const palmares = (i) => D.s[i] ?? { v: 0, d: 0, k: 0 };
const stat = (i) => (D.s[i] ??= { v: 0, d: 0, k: 0 });
const oter = (a, b) => { D.l = D.l.filter((r) => cle(r.a, r.b) !== cle(a, b)); D.q = D.q.filter((q) => cle(q.de, q.a) !== cle(a, b)); };
const poser = (r) => { oter(r.a, r.b); D.l.push(r); };

/** Pourquoi cette demande est impossible : "" si elle l'est */
export function refusDemande(de, a, t) {
  if (de === a || !paysNo(de) || !paysNo(a)) return "pays";
  const r = lien(de, a)?.t;
  if (t.startsWith("paix")) { if (r !== "guerre") return "relation"; if (t === "paix1" && (empireDe(de) || coloniesDe(de).length) || t === "paix2" && (empireDe(a) || coloniesDe(a).length)) return "empire"; return ""; }
  if (r === "guerre") return "guerre"; if (r === "colonie" || r === t) return "relation";
  if (t === "colonie" && (empireDe(a) || empireDe(de) || coloniesDe(a).length)) return "empire";
  return "";
}
export function demander(de, a, t) { if (refusDemande(de, a, t) || demandeEntre(de, a, t)) return false; D.q.push({ de, a, t }); garder(); return true; }
export function annuler(q) { D.q = D.q.filter((o) => o !== q); garder(); }
export function accepter(q) {
  if (!D.q.includes(q)) return false; if (refusDemande(q.de, q.a, q.t)) { annuler(q); return false; }
  const d = Date.now();
  if (q.t === "paix0") poser({ a: q.de, b: q.a, t: "treve", d }); else if (q.t === "paix1") poser({ a: q.a, b: q.de, t: "colonie", d });
  else if (q.t === "paix2" || q.t === "colonie") poser({ a: q.de, b: q.a, t: "colonie", d }); else poser({ a: q.de, b: q.a, t: q.t, d });
  garder(); return true;
}
/** Fin d'une alliance, d'une trêve ou d'une colonie. Une guerre, elle, se finit par la paix */
export function rompre(a, b) { const r = lien(a, b); if (!r || r.t === "guerre") return false; oter(a, b); garder(); return true; }
/** Déclare la guerre ; l'empire de l'attaqué entre en guerre à ses côtés. Renvoie les pays touchés, ou rien si c'est impossible */
export function declarer(a, b, w) {
  if (a === b || !paysNo(a) || !paysNo(b)) return undefined; const r = lien(a, b);
  if (r && !(r.t === "colonie" && r.b === a)) return undefined; // il faut d'abord rompre ; une colonie, elle, peut se soulever
  const l = [b], E = empireDe(b); poser({ a, b, t: "guerre", d: Date.now(), w, k: [0, 0], v: [0, 0] });
  if (E && E !== a && !lien(a, E)) { D.l.push({ a, b: E, t: "guerre", d: Date.now(), w, k: [0, 0], v: [0, 0] }); l.push(E); }
  garder(); return l;
}
export function mort(a, b) { const r = lien(a, b); if (r?.t !== "guerre") return false; (r.k ??= [0, 0])[r.a === a ? 0 : 1]++; stat(a).k++; garder(); return true; }
export function assautFini(gagnant, perdant) { const r = lien(gagnant, perdant); if (r) (r.v ??= [0, 0])[r.a === gagnant ? 0 : 1]++; stat(gagnant).v++; stat(perdant).d++; garder(); }
