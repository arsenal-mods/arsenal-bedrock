import { garderMonde, lireMonde } from "./memoire.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { gens, hud, own, quiet } from "./main.js";
import { flat } from "./missiles.js";
import { friend } from "./radar.js";
import { absent } from "./corps.js";
import { local, neuf, plansDe, pt } from "./forts.js";
import { cle, etageDe, grille, tour } from "./etages.js";
import { PLANS } from "./plans.js";

// ===================== ZONES D'UNE BASE =====================
// La grande base a douze zones, une par étage ; les petites en ont deux. Le courant, l'air et le feu se comptent par zone.
const PETITE$ = () => ([{ n: (EN ? "Corridors and shaft" : "Couloirs et puits"), s: -9 }, { n: (EN ? "Control room and reactor" : "Salle de contrôle et réacteur"), s: -19 }]);
let PETITE = PETITE$(); bilingue(PETITE$, () => PETITE, (v) => { PETITE = v; });
export const zones = (F) => (tour(F) ? PLANS[F.t].et : PETITE);
/** Zone d'une hauteur du plan ; -1 à la surface */
export const zoneY = (F, y) => (tour(F) ? etageDe(F, y) : y > -3 ? -1 : y > -10.5 ? 0 : 1);
/** Zone où se trouve quelqu'un, -1 s'il est dehors */
export function zoneDe(F, l) { if (l.y > F.y - 2.4 || Math.max(Math.abs(l.x - F.x), Math.abs(l.z - F.z)) > PLANS[F.t].R + 1) return -1; return zoneY(F, local(F, l).y); }
export const nomZone = (F, i) => (tour(F) ? (EN ? `floor ${i + 1}, ${zones(F)[i].n.toLowerCase()}` : `étage ${i + 1}, ${zones(F)[i].n.toLowerCase()}`) : zones(F)[i].n.toLowerCase());
/** Secteurs que l'on peut confiner : quatre étages à la fois */
const SECTEURS$ = () => ([(EN ? "Top, floors 1 to 4" : "Haut, étages 1 à 4"), (EN ? "Middle, floors 5 to 8" : "Milieu, étages 5 à 8"), (EN ? "Bottom, floors 9 to 12" : "Fond, étages 9 à 12")]);
export let SECTEURS = SECTEURS$(); bilingue(SECTEURS$, () => SECTEURS, (v) => { SECTEURS = v; });
export const secteur = (F, i) => (tour(F) ? i >> 2 : i);
export const confine = (F, i) => i >= 0 && !!F.conf?.[secteur(F, i)];
/** @type {Map<string, number[][][]>} */
const libres_ = new Map();
/** Cases de sol libres d'une zone, en coordonnées du plan : [x, y, z] */
export function libres(F, i) { let l = /** @type {any} */ (libres_.get(F.t)); if (!l) { const g = trier(F); while (!g.next().done); l = libres_.get(F.t); } return l[i] ?? []; }
/** Le tri des cases libres, par petits bouts : fait pendant la préparation, pas au premier impact */
export function* trier(F) {
  if (libres_.has(F.t)) return; const l = /** @type {any} */ (zones(F).map(() => [])), g = grille(F); let n = 0;
  for (const [x, y, z, c] of plansDe(F.t)) { if (++n % 900 === 0) yield; if (y > -4 || !"dfePYK".includes(c)) continue; if (g.get(cle(x, y + 1, z)) !== "A" || g.get(cle(x, y + 2, z)) !== "A") continue; const k = zoneY(F, y + 1); if (k >= 0) l[k].push([x, y + 1, z]); }
  libres_.set(F.t, l);
}
/** Joueurs vivants présents dans une base, avec leur zone */
export function dedans(F) { const r = /** @type {{ p: any, i: number }[]} */ ([]); for (const p of gens()) { if (p.dimension.id !== F.d || absent(p)) continue; const i = zoneDe(F, p.location); if (i >= 0) r.push({ p, i }); } return r; }
/** Est-ce que ce joueur peut être blessé par la base ? */
export const mortel = (p) => /survival|adventure/i.test(String(quiet(() => p.getGameMode())));
export const equipe = (F) => gens().filter((p) => p.dimension.id === F.d && friend(F.o, p.id));
/** Prévient ceux de la base, où qu'ils soient dans le secteur */
export function prevenir(F, t, son, v = 0.6, r = 400) { for (const p of equipe(F)) { if (flat(p.location, F) > r) continue; if (son) own(p, son, v); hud(p, t, 80); } }
export const recente = (F) => neuf(F) && !!PLANS[F.t].bouches;

// ===================== JOURNAL DES INCIDENTS =====================
/** @type {Map<string, any[]>} */
const cahiers = new Map();
export function incidents(F) { let l = /** @type {any} */ (cahiers.get(F.id)); if (!l) { l = quiet(() => JSON.parse(lireMonde("arsenal:inc_" + F.id) ?? "[]")) ?? []; cahiers.set(F.id, l); } return l; }
/** Ajoute une ligne ; la même ligne répétée dans la minute n'est comptée qu'une fois */
export function noter(F, txt, c = "§7") {
  const l = incidents(F), T = Date.now(), d = l[0]; if (d && d.x === txt && T - d.t < 60000) { d.n = (d.n ?? 1) + 1; d.t = T; } else l.unshift({ t: T, x: txt, c }); if (l.length > 40) l.length = 40;
  if (!sales.has(F.id)) { sales.add(F.id); system.runTimeout(() => { sales.delete(F.id); quiet(() => garderMonde("arsenal:inc_" + F.id, JSON.stringify(l))); }, 40); }
}
const sales = new Set();
export function oublier(F) { cahiers.delete(F.id); quiet(() => garderMonde("arsenal:inc_" + F.id, undefined)); }
