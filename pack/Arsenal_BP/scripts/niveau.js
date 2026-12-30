import { habitants } from "./pays.js";
import { liens, palmares } from "./diplomatie.js";
import { claims } from "./territoire.js";
// ===================== NIVEAU DE PAYS =====================
/** Ce qui fait monter un pays, ligne par ligne : [clé, valeur affichée, points] @returns {[string, string, number][]} */
export function detail(P) {
  const s = palmares(P.i), re = Object.values(P.re ?? {}).reduce((a, n) => a + n, 0), rel = liens(P.i).filter((r) => r.t !== "guerre").length, ratio = s.k / Math.max(1, s.x);
  return [["membres", String(habitants(P).length), habitants(P).length * 25], ["claims", String(claims(P.i)), claims(P.i) * 3], ["relations", String(rel), Math.min(10, rel) * 15], ["recherche", `${re}/15`, re * 30], ["pib", String(P.pib ?? 0), Math.floor(Math.sqrt(P.pib ?? 0) * 2)],
    ["machines", String(Object.values(P.mx ?? {}).filter((/** @type {any} */ m) => m.pv > 0).length), Object.values(P.mx ?? {}).reduce((/** @type {number} */ a, /** @type {any} */ m) => a + (m.pv > 0 ? 10 * m.n : 0), 0)], ["ratio", ratio.toFixed(2), s.k >= 5 ? Math.floor(Math.min(5, ratio) * 20) : 0], ["assauts", `${s.v}/${s.v + s.d}`, s.v * 20 + s.d * 5], ["mmr", String(s.m), Math.floor(s.m / 2)]];
}
export const note = (P) => detail(P).reduce((a, l) => a + l[2], 0);
/** Chaque niveau demande un peu plus que le précédent */
export const niveau = (P) => 1 + Math.floor(Math.sqrt(note(P) / 12));
export const seuilNiveau = (/** @type {number} */ n) => 12 * (n - 1) * (n - 1);
/** Points de téléportation permis, en plus de la capitale */
export const pointsPermis = (P) => Math.min(12, 2 + Math.floor(niveau(P) / 3));
