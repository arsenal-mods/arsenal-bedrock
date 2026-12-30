import { system, world } from "@minecraft/server";
import { garderMonde, lireMonde } from "./memoire.js";
// ===================== FACTIONS =====================
// Les bases d'un membre sont à toute la faction. Une base reste inscrite au nom de celui qui l'a posée ;
// s'il s'en va, elle reste à la faction et passe au nom du chef. Aucun autre module n'est importé ici : equipes.js s'en sert partout.
const CLE = "arsenal:factions";
export const TEINTES = ["§9", "§c", "§a", "§e", "§d", "§6", "§b", "§5"];
export const NOM_MAX = 20;
/** @typedef {{ id: string, n: string }} Membre */
/** @typedef {{ i: number, n: string, c: number, chef: string, m: Membre[], inv: string[] }} Faction */
/** @type {Faction[]} */
let liste = [];
/** identifiant de joueur → sa faction (chef est consulté très souvent) @type {Map<string, Faction>} */
const index = new Map();
function ranger() { index.clear(); for (const F of liste) for (const q of F.m) index.set(q.id, F); }
/** Branché par pays.js : une faction dissoute quitte son pays @type {{ suite: () => void }} */
export const apresChangement = { suite: () => {} };
function garder() { ranger(); garderMonde(CLE, liste.length ? JSON.stringify(liste) : undefined); apresChangement.suite(); }
system.runTimeout(() => { try { const l = JSON.parse(lireMonde(CLE) ?? "[]"); if (Array.isArray(l)) liste = l; } catch { liste = []; } ranger(); }, 1);

export const factions = () => liste;
export const factionDe = (/** @type {string} */ id) => index.get(id);
export const memeFaction = (/** @type {string} */ a, /** @type {string} */ b) => { const F = index.get(a); return !!F && F === index.get(b); };
export const invitations = (/** @type {string} */ id) => liste.filter((F) => F.inv.includes(id));
export const nomColore = (/** @type {{ n: string, c: number } | undefined} */ F) => (F ? `${TEINTES[F.c % TEINTES.length]}${F.n}§r` : "?");

export const nettoyer = (/** @type {any} */ t) => String(t ?? "").replace(/§./g, "").replace(/§/g, "").replace(/\s+/g, " ").trim().slice(0, NOM_MAX);
/** "court", "pris" ou "" si le nom convient */
export function refusNom(nom, sauf) { if (nom.length < 2) return "court"; return liste.some((F) => F !== sauf && F.n.toLowerCase() === nom.toLowerCase()) ? "pris" : ""; }

export function creer(p, nom, c = 0) {
  if (index.has(p.id) || refusNom(nom)) return undefined;
  const F = { i: liste.reduce((s, q) => Math.max(s, q.i), 0) + 1, n: nom, c, chef: p.id, m: [{ id: p.id, n: p.name }], inv: [] };
  for (const q of liste) q.inv = q.inv.filter((id) => id !== p.id);
  liste.push(F); garder(); return F;
}
export function inviter(F, id) { if (index.has(id) || F.inv.includes(id)) return false; F.inv.push(id); garder(); return true; }
export function refuser(F, id) { F.inv = F.inv.filter((q) => q !== id); garder(); }
export function rejoindre(F, p) {
  if (index.has(p.id) || !F.inv.includes(p.id) || !liste.includes(F)) return false;
  F.m.push({ id: p.id, n: p.name }); for (const q of liste) q.inv = q.inv.filter((id) => id !== p.id); garder(); return true;
}
/** Branché par forts.js : ce que laisse un partant passe au chef @type {{ suite: (id: string, chef: Membre) => void }} */
export const apresDepart = { suite: () => {} };
/** Départ ou exclusion : sans chef, le plus ancien prend la suite ; vide, la faction disparaît */
export function retirer(F, id) {
  if (!F.m.some((q) => q.id === id)) return false;
  F.m = F.m.filter((q) => q.id !== id);
  if (!F.m.length) liste = liste.filter((q) => q !== F); else if (F.chef === id) F.chef = F.m[0].id;
  garder(); if (F.m.length) apresDepart.suite(id, /** @type {Membre} */ (F.m.find((q) => q.id === F.chef))); return true;
}
export function nommerChef(F, id) { if (!F.m.some((q) => q.id === id)) return false; F.chef = id; garder(); return true; }
export function renommer(F, nom, c) { if (refusNom(nom, F)) return false; F.n = nom; F.c = c; garder(); return true; }
export function dissoudre(F) { liste = liste.filter((q) => q !== F); garder(); }

// un joueur qui a changé de pseudo garde sa place
world.afterEvents.playerSpawn.subscribe(({ player: p }) => { const q = index.get(p.id)?.m.find((o) => o.id === p.id); if (q && q.n !== p.name) { q.n = p.name; garder(); } });
