import { system, world } from "@minecraft/server";
import { EN } from "./langue.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { apresPays, habitants, oterAcces, interdit, paysDe, paysNo, recherche } from "./pays.js";
import { amisP, coloniesDe, lien } from "./diplomatie.js";
import { tousForts } from "./forts.js";
import { PLANS } from "./plans.js";
import { gens } from "./main.js";
import { equipeDe, equipeT, jeu } from "./equipes.js";
import { boucles } from "./erreurs.js";
// ===================== TERRITOIRE ET PUISSANCE =====================
// Un claim est un chunk de 16 x 16 du monde normal, du fond au ciel. Chaque claim demande un point de puissance ;
// un pays qui en a trop pour sa puissance peut se faire prendre ses bords par un voisin.
const boucle = boucles("territoire");
const CLE = "arsenal:claims", PUI = "arsenal:puissance", REG = "arsenal:pays_regles";
export const MONDE = "minecraft:overworld";
export const DEPART = 30, PLANCHER = -5, MAXI = 60, MORT = 3, MINUTES = 5;
/** "cx,cz" → numéro du pays @type {Map<string, number>} */
let carte = new Map();
/** @type {Map<number, number>} */
const nombres = new Map();
/** Puissance de chaque joueur @type {Record<string, number>} */
let force = {};
/** Règles du monde : illim, puissance infinie */
export const regles = { illim: false };
/** Joueurs qui passent outre les protections, le temps de la session @type {Set<string>} */
export const admins = new Set();
let sale = false, salePui = false;
export const cleDe = (x, z) => (Math.floor(x) >> 4) + "," + (Math.floor(z) >> 4);
function recompter() { nombres.clear(); for (const i of carte.values()) nombres.set(i, (nombres.get(i) ?? 0) + 1); }
/** Rangé par pays : plus court que de répéter son numéro */
function garder() { sale = false; const o = {}; for (const [k, i] of carte) (o[i] ??= []).push(k); garderMonde(CLE, carte.size ? JSON.stringify(o) : undefined); }
const change = () => { recompter(); if (!sale) { sale = true; system.run(() => { if (sale) garder(); }); } };
system.runTimeout(() => {
  try { const o = JSON.parse(lireMonde(CLE) ?? "{}"); for (const i in o) for (const k of o[i]) carte.set(k, Number(i)); } catch { carte = new Map(); }
  try { force = JSON.parse(lireMonde(PUI) ?? "{}"); } catch { force = {}; }
  try { Object.assign(regles, JSON.parse(lireMonde(REG) ?? "{}")); } catch { /* par défaut */ } recompter();
}, 1);
export function reglerMonde(k, v) { regles[k] = v; garderMonde(REG, JSON.stringify(regles)); }
apresPays.push((i) => { for (const [k, j] of carte) if (j === i) carte.delete(k); change(); });

export const claims = (i) => nombres.get(i) ?? 0;
export const claimsDe = (i) => [...carte].filter((e) => e[1] === i).map((e) => e[0]);
export const proprio = (/** @type {number} */ x, /** @type {number} */ z) => (carte.size ? paysNo(/** @type {number} */ (carte.get(cleDe(x, z)))) : undefined);
export const proprioCase = (cx, cz) => paysNo(/** @type {number} */ (carte.get(cx + "," + cz)));
// ---------- puissance
export const maxi = (P) => MAXI + (P ? 15 * recherche(P, "gen") : 0);
export const puissanceDe = (id) => force[id] ?? DEPART;
export const puissance = (P) => habitants(P).reduce((s, q) => s + Math.min(maxi(P), puissanceDe(q.id)), 0) + 5 * coloniesDe(P.i).length;
export function bouger(id, n) { force[id] = Math.max(PLANCHER, Math.min(maxi(paysDe(id)), puissanceDe(id) + n)); salePui = true; }
boucle(() => { for (const p of gens()) bouger(p.id, 1 / MINUTES); }, 1200);
boucle(() => { if (salePui) { salePui = false; for (const k in force) force[k] = Math.round(force[k] * 10) / 10; garderMonde(PUI, JSON.stringify(force)); } }, 600);
export const faible = (P) => !regles.illim && claims(P.i) > puissance(P);
/** En partie, ni territoire ni puissance : la bataille a ses propres règles */
export const enPartie = (id) => !!equipeDe(id) || !!equipeT(id);
world.afterEvents.entityDie.subscribe(({ deadEntity: p }) => { if (p.typeId === "minecraft:player" && !enPartie(p.id)) bouger(p.id, -MORT); });
// ---------- prendre et rendre
const VOISINS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const touche = (i, cx, cz) => VOISINS.some(([a, b]) => carte.get(cx + a + "," + (cz + b)) === i);
export const bord = (cx, cz) => { const i = carte.get(cx + "," + cz); return VOISINS.some(([a, b]) => carte.get(cx + a + "," + (cz + b)) !== i); };
/** Bases posées sur ce chunk */
const basesSur = (cx, cz) => tousForts().filter((F) => { const R = PLANS[F.t].R; return F.d === MONDE && !F.eqc && F.x + R >= cx * 16 && F.x - R < cx * 16 + 16 && F.z + R >= cz * 16 && F.z - R < cz * 16 + 16; });
/** "" si le pays peut prendre ce chunk, sinon la raison */
export function refusClaim(P, cx, cz) {
  const Q = proprioCase(cx, cz); if (Q === P) return "deja";
  if (claims(P.i) && !touche(P.i, cx, cz)) return "loin";
  if (!regles.illim && claims(P.i) + 1 > puissance(P)) return "puissance";
  if (Q) { const r = lien(P.i, Q.i)?.t; if (amisP(P.i, Q.i) || r === "treve") return "ami"; if (!claims(P.i) || !faible(Q) || !bord(cx, cz)) return "pris"; }
  if (basesSur(cx, cz).some((F) => { const B = paysDe(F.o); return B !== P && !(Q && B === Q); })) return "base";
  return "";
}
/** Branché par objectifs.js @type {{ suite: (P: any) => void }} */
export const pris = { suite: () => {} };
export function prendre(P, cx, cz) { const non = refusClaim(P, cx, cz); if (non) return non; const Q = proprioCase(cx, cz); if (Q) oterAcces(Q, cx + "," + cz); carte.set(cx + "," + cz, P.i); change(); pris.suite(P); return ""; }
export function rendre(P, cx, cz) { const k = cx + "," + cz; if (carte.get(k) !== P.i) return false; carte.delete(k); oterAcces(P, k); if (P.vt) delete P.vt[k]; change(); return true; }
/** Une case change de main par accord : pas de condition de puissance pour celui qui la cède */
export function ceder(A, B, cx, cz) { const k = cx + "," + cz; if (carte.get(k) !== A.i) return false; oterAcces(A, k); carte.set(k, B.i); change(); return true; }
export const voisin = (P, cx, cz) => touche(P.i, cx, cz);
/** Après un assaut : n chunks du bord, les plus proches de la zone, changent de pays */
export function annexer(A, B, n, cx, cz) {
  const l = []; for (let k = 0; k < n; k++) {
    const q = claimsDe(B.i).map((s) => s.split(",").map(Number)).filter(([x, z]) => bord(x, z)).sort((u, v) => Math.hypot(u[0] - cx, u[1] - cz) - Math.hypot(v[0] - cx, v[1] - cz))[0]; if (!q) break;
    oterAcces(B, q.join(",")); carte.set(q.join(","), A.i); l.push(q);
  }
  change(); return l;
}
interdit.base = (p, F, r) => {
  if (F.d !== MONDE || !carte.size || admins.has(p.id) || enPartie(p.id)) return ""; const P = paysDe(p.id);
  for (let cx = (F.x - r) >> 4; cx <= (F.x + r) >> 4; cx++) for (let cz = (F.z - r) >> 4; cz <= (F.z + r) >> 4; cz++) { const Q = proprioCase(cx, cz); if (Q && Q !== P) return EN ? `this land belongs to ${Q.n}` : `ce terrain appartient à ${Q.n}`; }
  return "";
};
/** Partie en cours dans cette dimension : ses explosions ne respectent pas les frontières */
export const champLibre = (d) => (!!jeu.b && jeu.b.d === d) || !!jeu.t;
