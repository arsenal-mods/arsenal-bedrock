import { ItemStack, system } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
import { consigner, garderPays, paysDe, paysNo, rang } from "./pays.js";
import { empireDe } from "./diplomatie.js";
import { sanctionne } from "./conseil.js";
import { creative, gens } from "./main.js";
import { boucles } from "./erreurs.js";
// ===================== ARGENT, BANQUE, TAXES =====================
// Chaque joueur a un compte, chaque pays une banque. L'argent vient du marché, où l'on vend ses récoltes et ses minerais.
// Une fois par jour réel, un membre connecté paie sa taxe et reçoit son salaire, selon son grade.
const boucle = boucles("banque"), CLE = "arsenal:comptes", JOUR = 86400000;
/** s : solde ; j : dernier jour réglé @type {Record<string, { s: number, j?: number }>} */
let comptes = {};
let sale = false;
system.runTimeout(() => { try { comptes = JSON.parse(lireMonde(CLE) ?? "{}"); } catch { comptes = {}; } }, 1);
boucle(() => { if (sale) { sale = false; garderMonde(CLE, JSON.stringify(comptes)); } }, 40);
const compte = (id) => (comptes[id] ??= { s: 0 });
export const solde = (/** @type {string} */ id) => comptes[id]?.s ?? 0;
/** @param {string} id @param {number} n */
export function bougerSolde(id, n) { const C = compte(id); if (C.s + n < 0) return false; C.s += n; sale = true; return true; }
export const banque = (P) => P.or ?? 0;
export const montant = (/** @type {number} */ n) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, " ") + " $";
/** Nombre entier positif tapé par le joueur, ou 0 */
export const lireMontant = (/** @type {any} */ t) => { const n = Math.floor(Number(String(t ?? "").replace(/[\s$]/g, ""))); return Number.isFinite(n) && n > 0 && n < 1e12 ? n : 0; };
export function verser(P, id, nom, n) { if (!n || !bougerSolde(id, -n)) return false; P.or = banque(P) + n; consigner(P, "verse", nom, n); return true; }
export function retirer(P, id, nom, n) { if (!n || banque(P) < n) return false; P.or = banque(P) - n; bougerSolde(id, n); consigner(P, "retire", nom, n); return true; }
export function payerJoueur(de, a, n) { return !!n && de !== a && bougerSolde(de, -n) && bougerSolde(a, n); }
export function payerPays(P, Q, n) { if (!n || P === Q || banque(P) < n) return false; P.or = banque(P) - n; Q.or = banque(Q) + n; consigner(P, "envoie", Q.n, n); consigner(Q, "recoit", P.n, n); return true; }

// ---------- le marché
/** Prix de vente à l'unité ; on rachète au double @type {[string, number][]} */
export const MARCHE = [["minecraft:wheat", 1], ["minecraft:carrot", 1], ["minecraft:potato", 1], ["minecraft:beetroot", 1], ["minecraft:sugar_cane", 1], ["minecraft:melon_slice", 1], ["minecraft:pumpkin", 2], ["minecraft:leather", 4], ["minecraft:coal", 2], ["minecraft:copper_ingot", 2], ["minecraft:redstone", 2], ["minecraft:lapis_lazuli", 3], ["minecraft:quartz", 3], ["minecraft:iron_ingot", 6], ["minecraft:gold_ingot", 12], ["minecraft:emerald", 25], ["minecraft:diamond", 80], ["minecraft:netherite_ingot", 600]];
const sac = (p) => p.getComponent("minecraft:inventory")?.container;
const nu = (/** @type {any} */ it) => !it.nameTag && !it.getLore().length && !it.getDynamicPropertyIds().length;
export function possede(p, t) { const c = sac(p); let n = 0; if (c) for (let i = 0; i < c.size; i++) { const q = c.getItem(i); if (q?.typeId === t && nu(q)) n += q.amount; } return n; }
/** Vend n objets ; renvoie la somme gagnée. Pas en créatif : tout y est gratuit */
export function vendre(p, t, n) {
  const prix = MARCHE.find((q) => q[0] === t)?.[1], c = sac(p); if (!prix || !c || n < 1 || creative(p) || possede(p, t) < n) return 0; let r = n;
  for (let i = 0; i < c.size && r; i++) { const q = c.getItem(i); if (q?.typeId !== t || !nu(q)) continue; const k = Math.min(r, q.amount); r -= k; if (k === q.amount) c.setItem(i, undefined); else { q.amount -= k; c.setItem(i, q); } }
  const P = paysDe(p.id), g = Math.floor(n * prix * (P && sanctionne(P.i) ? 0.5 : 1)); bougerSolde(p.id, g); if (P) { P.pib = (P.pib ?? 0) + g; garderPays(); vente.suite(P, g); } return g;
}
/** Branché par objectifs.js @type {{ suite: (P: any, n: number) => void }} */
export const vente = { suite: () => {} };
export function acheter(p, t, n) {
  const prix = MARCHE.find((q) => q[0] === t)?.[1], c = sac(p); if (!prix || !c || n < 1 || c.emptySlotsCount < Math.ceil(n / 64) || !bougerSolde(p.id, -n * prix * 2)) return false;
  for (let r = n; r > 0; r -= 64) { const reste = c.addItem(new ItemStack(t, Math.min(64, r))); if (reste) p.dimension.spawnItem(reste, p.location); } return true;
}

// ---------- taxes et salaires, du grade recrue (0) au président (4)
export const taxe = (P, r) => P.tx?.[r] ?? 0;
export const salaire = (P, r) => P.sa?.[r] ?? 0;
export function reglerPaie(P, k, l) { P[k] = l; garderPays(); }
/** Prévenu quand un membre a payé ou reçu @type {{ dire: (p: any, P: any, t: number, s: number) => void }} */
export const apresPaie = { dire: () => {} };
export function regler(p, force = false) {
  const P = paysDe(p.id), C = compte(p.id), d = Date.now(); if (!P) return; if (!force && d - (C.j ?? 0) < JOUR) { return; }
  const nouveau = C.j === undefined; C.j = d; sale = true; if (nouveau && !force) return; // le premier jour est offert
  const r = rang(P, p.id), t = Math.min(taxe(P, r), C.s), s = Math.min(salaire(P, r), banque(P) + t); if (!t && !s) return;
  C.s += s - t; P.or = banque(P) + t - s; const E = paysNo(empireDe(P.i) ?? -1), part = E && t ? Math.floor((t * Math.min(50, E.ct ?? 0)) / 100) : 0;
  if (E && part && banque(P) >= part) { P.or = banque(P) - part; E.or = banque(E) + part; } garderPays(); apresPaie.dire(p, P, t, s);
}
boucle(() => { for (const p of gens()) regler(p); }, 600);
