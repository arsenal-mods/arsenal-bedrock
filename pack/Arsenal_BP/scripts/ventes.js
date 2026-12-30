import { system } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
import { bougerSolde } from "./banque.js";
// ===================== HÔTEL DES VENTES =====================
// Les joueurs vendent leurs objets entre eux, au prix qu'ils choisissent. L'objet est retiré de l'inventaire à la mise en vente ;
// le vendeur est payé même absent. Rien n'est jamais détruit : une annonce reste jusqu'à ce qu'on l'achète ou qu'on la reprenne.
const CLE = "arsenal:ventes"; export const MAXI = 8, TOUT = 200, TAXE = 0.05;
/** o : objet décrit par coffre.js ; v, n : vendeur ; prix total @typedef {{ i: number, o: any, v: string, n: string, prix: number, d: number }} Annonce */
/** @type {{ n: number, l: Annonce[] }} */
let V = { n: 0, l: [] };
system.runTimeout(() => { try { const o = JSON.parse(lireMonde(CLE) ?? "null"); if (o?.l) V = o; } catch { /* rien d'enregistré */ } }, 1);
const garder = () => garderMonde(CLE, JSON.stringify(V));
export const annonces = () => V.l;
export const miennes = (/** @type {string} */ id) => V.l.filter((a) => a.v === id);
/** Vrai si l'annonce est enregistrée : l'appelant peut alors retirer l'objet */
export function annoncer(p, o, prix) { if (miennes(p.id).length >= MAXI || V.l.length >= TOUT || !(prix > 0)) return undefined; const a = { i: ++V.n, o, v: p.id, n: p.name, prix, d: Date.now() }; V.l.push(a); if (garder()) return a; V.l.pop(); return undefined; }
/** Retire l'annonce ; elle n'appartient plus à personne, l'appelant remet l'objet */
export function reprendre(id, a) { if (a.v !== id || !V.l.includes(a)) return false; V.l = V.l.filter((q) => q !== a); garder(); return true; }
/** Paie et retire l'annonce ; faux si elle est déjà partie ou si l'argent manque */
export function acheterAnnonce(id, a) { if (!V.l.includes(a) || a.v === id || !bougerSolde(id, -a.prix)) return false; V.l = V.l.filter((q) => q !== a); garder(); bougerSolde(a.v, a.prix - Math.floor(a.prix * TAXE)); return true; }
