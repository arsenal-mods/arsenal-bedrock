import { system } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
import { apresPays, paysNo, tousPays } from "./pays.js";
// ===================== CONSEIL DES NATIONS =====================
// Chaque pays a une voix. Une proposition reste ouverte un jour réel, ou jusqu'à ce que tous aient voté ; il faut au moins deux votants et une
// majorité de oui. Une décision dure trois jours. Aucun autre module de jeu n'est importé ici : banque, industrie et missiles s'en servent.
const CLE = "arsenal:conseil", JOUR = 86400000; export const DUREE = 3 * JOUR;
/** k : embargo, nucleaire, treve, levee ; de : pays qui propose ; c : pays visé ; v : votes, 1 oui, 0 non
 * @typedef {{ i: number, k: string, de: number, c?: number, d: number, v: Record<string, number> }} Proposition */
/** @type {{ n: number, p: Proposition[], r: { k: string, c?: number, fin: number }[], h: any[][] }} */
let C = { n: 0, p: [], r: [], h: [] };
system.runTimeout(() => { try { const o = JSON.parse(lireMonde(CLE) ?? "null"); if (o?.p) C = o; } catch { /* rien d'enregistré */ } }, 1);
const garder = () => garderMonde(CLE, JSON.stringify(C));
/** Prévenir le monde @type {{ dire: (q: Proposition, oui: boolean, o: number, n: number) => void }} */
export const decision = { dire: () => {} };
const actif = (k, c) => C.r.find((r) => r.k === k && (c === undefined || r.c === c) && r.fin > Date.now());
export const interditNucleaire = () => !!actif("nucleaire");
export const treveMondiale = () => !!actif("treve");
export const sanctionne = (/** @type {number} */ i) => !!actif("embargo", i);
export const decisions = () => C.r.filter((r) => r.fin > Date.now());
export const propositions = () => C.p;
export const archives = () => C.h;
export function refusProposition(P, k, c) { if (tousPays().length < 2) return "seul"; if (C.p.some((q) => q.de === P.i)) return "deja"; if (C.p.some((q) => q.k === k && q.c === c) || (k !== "levee" && actif(k, c))) return "cours"; return k === "levee" && !actif("embargo", c) ? "rien" : ""; }
export function proposer(P, k, c) { if (refusProposition(P, k, c)) return undefined; const q = { i: ++C.n, k, de: P.i, ...(c === undefined ? {} : { c }), d: Date.now(), v: { [P.i]: 1 } }; C.p.push(q); garder(); depouiller(); return q; }
export function voter(P, q, oui) { if (!C.p.includes(q)) return false; q.v[P.i] = oui ? 1 : 0; garder(); depouiller(); return true; }
export const compte = (q) => { const l = Object.values(q.v); return [l.filter((v) => v).length, l.filter((v) => !v).length]; };
export function depouiller() {
  for (const q of [...C.p]) {
    const tous = tousPays().every((P) => q.v[P.i] !== undefined); if (!tous && Date.now() - q.d < JOUR) continue; const [o, n] = compte(q), oui = o + n >= 2 && o > n; C.p = C.p.filter((r) => r !== q);
    if (oui) { if (q.k === "levee") C.r = C.r.filter((r) => !(r.k === "embargo" && r.c === q.c)); else C.r.push({ k: q.k, ...(q.c === undefined ? {} : { c: q.c }), fin: Date.now() + DUREE }); }
    C.h.unshift([Date.now(), q.k, paysNo(q.de)?.n ?? "?", q.c === undefined ? "" : paysNo(q.c)?.n ?? "?", oui ? 1 : 0, o, n]); C.h.length = Math.min(C.h.length, 20); decision.dire(q, oui, o, n);
  }
  C.r = C.r.filter((r) => r.fin > Date.now()); garder();
}
system.runInterval(() => { if (C.p.length || C.r.some((r) => r.fin <= Date.now())) depouiller(); }, 1200);
apresPays.push((i) => { C.p = C.p.filter((q) => q.de !== i && q.c !== i); C.r = C.r.filter((r) => r.c !== i); for (const q of C.p) delete q.v[i]; garder(); });
