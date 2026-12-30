import { system } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
import { apresChangement, factionDe, factions, inviter, nettoyer, rejoindre } from "./factions.js";
// ===================== PAYS =====================
// Un pays réunit plusieurs factions. Elles sont alliées (radars et défenses les reconnaissent) et partagent un coffre,
// mais chacune garde ses bases : seul un membre de la faction les commande. La faction capitale gouverne, et son chef est le président.
const CLE = "arsenal:pays", COFFRE = "arsenal:coffre_";
/** Autant qu'un grand coffre */
const PLACES = 54;
const LIGNES = 30;
/** r : qui peut retirer, 0 tout le monde, 1 les cadres ; off : officiers ; re : recherche ; al : droits des alliés ; ca : point de la capitale
 * @typedef {{ mx?: Record<string, any>, mn?: number, i: number, n: string, c: number, cap: number, f: number[], inv: number[], r: number, off?: string[], re?: Record<string, number>, rec?: string[], pe?: Record<string, number>, jo?: any[][], ac?: Record<string, { j?: string[], p?: number[] }>, or?: number, pib?: number, tx?: number[], sa?: number[], ct?: number, wa?: { n: string, x: number, y: number, z: number }[], ou?: boolean, us?: Record<string, { g: number, n: number, pv: number }>, st?: number[], pr?: any[], ob?: { d: number, l: any[] }, vt?: Record<string, number>, ij?: string[], ha?: any[][], mi?: any[][], de?: string, al?: number, ca?: { x: number, y: number, z: number } }} Pays */
/** u : numéro ; t : objet ; a : quantité ; le reste seulement s'il y en a @typedef {{ u: number, t: string, a: number, [k: string]: any }} Case */
/** @type {Pays[]} */
let liste = [];
/** faction → pays @type {Map<number, Pays>} */
const index = new Map();
/** @type {Map<number, { u: number, l: Case[], j: any[] }>} */
const coffres = new Map();
function ranger() { index.clear(); for (const P of liste) for (const f of P.f) index.set(f, P); }
function garder() { ranger(); return garderMonde(CLE, liste.length ? JSON.stringify(liste) : undefined); }
/** Branchés par territoire.js et diplomatie.js : ce qu'un pays disparu laisse derrière lui */
export const apresPays = /** @type {((i: number) => void)[]} */ ([]);
/** Branché par territoire.js : pourquoi une base ne peut pas être posée ici, ou "" @type {{ base: (p: any, F: any, r: number) => string }} */
export const interdit = { base: () => "" };
function supprimer(P) { for (const g of apresPays) g(P.i); liste = liste.filter((q) => q !== P); coffres.delete(P.i); garderMonde(COFFRE + P.i, undefined); }
/** Une faction dissoute sort de son pays ; un pays sans faction disparaît */
apresChangement.suite = () => {
  const la = new Set(factions().map((F) => F.i)); let change = false;
  for (const P of liste) { const ici = new Set(factions().filter((F) => P.f.includes(F.i)).flatMap((F) => F.m.map((q) => q.id))); for (const k of /** @type {("off" | "rec")[]} */ (["off", "rec"])) if (P[k]?.some((id) => !ici.has(id))) { P[k] = P[k].filter((id) => ici.has(id)); change = true; } }
  for (const P of [...liste]) {
    if (P.f.every((f) => la.has(f)) && P.inv.every((f) => la.has(f))) continue;
    change = true; P.f = P.f.filter((f) => la.has(f)); P.inv = P.inv.filter((f) => la.has(f));
    if (!P.f.length) supprimer(P); else if (!P.f.includes(P.cap)) P.cap = P.f[0];
  }
  if (change) garder();
};
system.runTimeout(() => { try { const l = JSON.parse(lireMonde(CLE) ?? "[]"); if (Array.isArray(l)) liste = l; } catch { liste = []; } ranger(); }, 1);

export const tousPays = () => liste;
export const paysDeFaction = (F) => (F ? index.get(F.i) : undefined);
export const paysDe = (/** @type {string} */ id) => paysDeFaction(factionDe(id));
export const memePays = (/** @type {string} */ a, /** @type {string} */ b) => { const P = paysDe(a); return !!P && P === paysDe(b); };
export const paysNo = (/** @type {number} */ i) => liste.find((P) => P.i === i);
export const garderPays = () => garder();
/** Chefs de faction et officiers : territoire, assauts, coffre réservé */
export const cadre = (/** @type {Pays} */ P, /** @type {string} */ id) => paysDe(id) === P && (factionDe(id)?.chef === id || !!P.off?.includes(id));
// ---------- grades et permissions
/** Grade minimal par défaut : 0 recrue, 1 membre, 2 officier, 3 chef de faction, 4 président */
export const DROITS = /** @type {Record<string, number>} */ ({ batir: 1, coffres: 1, retirer: 1, claim: 2, acces: 2, point: 2, inviter: 2, banque: 2, assaut: 2, diplo: 4 });
export function rang(/** @type {Pays} */ P, /** @type {string} */ id) { if (paysDe(id) !== P) return -1; const F = factionDe(id); return F?.chef === id ? (F.i === P.cap ? 4 : 3) : P.off?.includes(id) ? 2 : P.rec?.includes(id) ? 0 : 1; }
export const seuil = (/** @type {Pays} */ P, /** @type {string} */ k) => P.pe?.[k] ?? (k === "retirer" && P.r ? 2 : DROITS[k]);
export const peut = (/** @type {Pays} */ P, /** @type {string} */ id, /** @type {string} */ k) => { const r = rang(P, id); return r >= 0 && r >= seuil(P, k); };
export function reglerDroit(P, k, n) { (P.pe ??= {})[k] = n; garder(); }
/** Recrue, membre ou officier ; les chefs gardent leur place */
export function donnerGrade(P, id, n) { if (rang(P, id) < 0 || rang(P, id) > 2) return false; P.off = (P.off ?? []).filter((q) => q !== id); P.rec = (P.rec ?? []).filter((q) => q !== id); if (n === 2) P.off.push(id); if (n === 0) P.rec.push(id); garder(); return true; }
/** Journal du pays : [date, genre, ...détails] */
export function consigner(P, ...a) { if (!P) return; (P.jo ??= []).unshift([Date.now(), ...a]); P.jo.length = Math.min(P.jo.length, 40); garder(); }
/** Accès donnés sur une case à un joueur ou à un pays entier */
export const accesDe = (/** @type {Pays} */ P, /** @type {string} */ k) => P.ac?.[k];
export function changerAcces(P, k, quoi, qui) { const A = ((P.ac ??= {})[k] ??= {}), l = (A[quoi] ??= []), i = l.indexOf(qui); if (i < 0) l.push(qui); else l.splice(i, 1); if (!l.length) delete A[quoi]; if (!Object.keys(A).length) delete P.ac[k]; garder(); return i < 0; }
export function oterAcces(P, k) { if (P.ac?.[k]) { delete P.ac[k]; garder(); } }
export const habitants = (/** @type {Pays} */ P) => membresPays(P).flatMap((F) => F.m);
export const recherche = (/** @type {Pays} */ P, /** @type {string} */ k) => P.re?.[k] ?? 0;
export const places = (/** @type {Pays} */ P) => PLACES + 9 * recherche(P, "log");
export function nommerOfficier(P, id, oui) { P.off = (P.off ?? []).filter((q) => q !== id); if (oui) P.off.push(id); garder(); }
export const membresPays = (/** @type {Pays} */ P) => factions().filter((F) => P.f.includes(F.i));
export const capitale = (/** @type {Pays} */ P) => factions().find((F) => F.i === P.cap);
export const president = (/** @type {Pays} */ P, /** @type {string} */ id) => capitale(P)?.chef === id;
export const invitationsPays = (F) => (F ? liste.filter((P) => P.inv.includes(F.i)) : []);
export function refusNomPays(nom, sauf) { if (nom.length < 2) return "court"; return liste.some((P) => P !== sauf && P.n.toLowerCase() === nom.toLowerCase()) ? "pris" : ""; }
export { nettoyer };

export function fonder(F, nom, c = 0) {
  if (index.has(F.i) || refusNomPays(nom)) return undefined;
  const P = { i: liste.reduce((s, q) => Math.max(s, q.i), 0) + 1, n: nom, c, cap: F.i, f: [F.i], inv: [], r: 0 };
  for (const q of liste) q.inv = q.inv.filter((f) => f !== F.i);
  liste.push(P); garder(); return P;
}
export function inviterFaction(P, F) { if (index.has(F.i) || P.inv.includes(F.i)) return false; P.inv.push(F.i); garder(); return true; }
export function annulerFaction(P, F) { P.inv = P.inv.filter((f) => f !== F.i); garder(); }
export function entrer(P, F) {
  if (index.has(F.i) || !(P.ou || P.inv.includes(F.i)) || !liste.includes(P)) return false;
  P.f.push(F.i); for (const q of liste) q.inv = q.inv.filter((f) => f !== F.i); garder(); return true;
}
/** Un joueur sans faction entre directement dans le pays, par sa faction capitale. Sans invitation, il commence recrue */
export const invitationsJoueur = (/** @type {string} */ id) => liste.filter((P) => P.ij?.includes(id));
export function inviterJoueur(P, id) { if (factionDe(id)) return false; P.ij ??= []; const oui = !P.ij.includes(id); P.ij = oui ? [...P.ij, id] : P.ij.filter((q) => q !== id); garder(); return oui; }
export function entrerJoueur(P, p) {
  const F = capitale(P), attendu = !!P.ij?.includes(p.id); if (!F || factionDe(p.id) || !(attendu || P.ou)) return false;
  inviter(F, p.id); if (!rejoindre(F, p)) return false; for (const q of liste) if (q.ij) q.ij = q.ij.filter((id) => id !== p.id); if (!attendu) (P.rec ??= []).push(p.id); garder(); return true;
}
/** Listes datées : assauts (ha) et missiles (mi) */
export function dater(P, k, n, ...a) { if (!P) return; (P[k] ??= []).unshift([Date.now(), ...a]); P[k].length = Math.min(P[k].length, n); garder(); }
/** Branchés par gestion.js et objectifs.js : un missile vient de partir @type {{ suite: (o: string, v: number, d: string, x: number, z: number) => void, objectif: (o: string) => void }} */
export const tir = { suite: () => {}, objectif: () => {} };
/** La dernière faction ne peut pas partir en laissant un coffre plein : son contenu serait perdu */
export const retenue = (F) => { const P = paysDeFaction(F); return !!P && P.f.length === 1 && coffre(P).l.length > 0; };
export function sortir(P, F) {
  if (!P.f.includes(F.i) || retenue(F)) return false;
  P.f = P.f.filter((f) => f !== F.i); if (!P.f.length) supprimer(P); else if (P.cap === F.i) P.cap = P.f[0];
  garder(); return true;
}
export function nommerCapitale(P, F) { if (!P.f.includes(F.i)) return false; P.cap = F.i; garder(); return true; }
export function renommerPays(P, nom, c) { if (refusNomPays(nom, P)) return false; P.n = nom; P.c = c; garder(); return true; }
export function reglerRetrait(P, r) { P.r = r; if (P.pe) delete P.pe.retirer; garder(); }
export function dissoudrePays(P) { if (coffre(P).l.length) return false; supprimer(P); garder(); return true; }

// ---------- le coffre
export function coffre(P) {
  let C = coffres.get(P.i);
  if (!C) { try { C = JSON.parse(lireMonde(COFFRE + P.i) ?? "null"); } catch { C = undefined; } C ??= { u: 0, l: [], j: [] }; coffres.set(P.i, C); }
  return /** @type {{ u: number, l: Case[], j: any[] }} */ (C);
}
const garderCoffre = (P) => garderMonde(COFFRE + P.i, JSON.stringify(coffre(P)));
export const peutRetirer = (P, id) => peut(P, id, "retirer");
const signature = (c) => { const { u, a, ...reste } = c; return JSON.stringify(reste); };
function noter(P, nom, s, t, n, a) { const C = coffre(P); C.j.unshift({ p: nom, s, t, ...(n ? { n } : {}), a, d: Date.now() }); C.j.length = Math.min(C.j.length, LIGNES); }
/** Range un objet déjà décrit ; renvoie la quantité rangée. ecrit : faux si le monde a refusé la sauvegarde, et rien n'est alors rangé */
export function deposer(P, d, max, nom) {
  const C = coffre(P), avant = JSON.stringify(C), sig = signature(d); let r = d.a;
  if (max > 1) for (const c of C.l) if (r && c.a < max && signature(c) === sig) { const k = Math.min(r, max - c.a); c.a += k; r -= k; }
  if (r && C.l.length < places(P)) { C.l.push({ ...d, u: ++C.u, a: r }); r = 0; }
  const n = d.a - r; if (!n) return 0;
  noter(P, nom, 1, d.t, d.n, n);
  if (!garderCoffre(P)) { coffres.set(P.i, JSON.parse(avant)); garderCoffre(P); return 0; }
  return n;
}
/** Sort n objets d'une case ; faux si la case a changé entre-temps ou si la sauvegarde est refusée */
export function sortirCase(P, u, n, nom) {
  const C = coffre(P), c = C.l.find((q) => q.u === u); if (!c || n < 1 || c.a < n) return false;
  const avant = JSON.stringify(C); c.a -= n; if (!c.a) C.l = C.l.filter((q) => q !== c); noter(P, nom, -1, c.t, c.n, n);
  if (!garderCoffre(P)) { coffres.set(P.i, JSON.parse(avant)); garderCoffre(P); return false; }
  return true;
}
/** Paie avec le coffre : tout ou rien. Seuls les objets ordinaires comptent, jamais un objet nommé ou enchanté */
export function compter(P, t) { let n = 0; for (const c of coffre(P).l) if (c.t === t && signature(c) === signature({ t })) n += c.a; return n; }
/** @param {any} P @param {[string, number][]} prix @param {string} nom */
export function payer(P, prix, nom) {
  if (prix.some(([t, n]) => compter(P, t) < n)) return false;
  const C = coffre(P), avant = JSON.stringify(C);
  for (const [t, n] of prix) { let r = n; for (const c of C.l) if (r && c.t === t && signature(c) === signature({ t })) { const k = Math.min(r, c.a); c.a -= k; r -= k; } noter(P, nom, -1, t, undefined, n); }
  C.l = C.l.filter((c) => c.a > 0);
  if (!garderCoffre(P)) { coffres.set(P.i, JSON.parse(avant)); garderCoffre(P); return false; }
  return true;
}
