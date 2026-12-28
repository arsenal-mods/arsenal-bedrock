import { EN } from "./langue.js";
import { world } from "@minecraft/server";
import { gens, hud, own, quiet, monde } from "./main.js";
import { nomColore } from "./factions.js";
import { habitants, paysDe, paysNo, recherche } from "./pays.js";
import { assautFini, enGuerreP, mort } from "./diplomatie.js";
import { annexer, bouger, claims, claimsDe, enPartie, MONDE } from "./territoire.js";
import { absent } from "./corps.js";
import { boucles } from "./erreurs.js";
// ===================== ASSAUTS ENTRE PAYS =====================
// Préparation, zone à tenir chez le défenseur, pause, zone chez l'attaquant. Le meilleur score gagne ; à égalité, le défenseur.
// Rien n'est enregistré : si le monde se ferme, l'assaut est annulé et personne ne perd rien.
const boucle = boucles("assauts");
export const RAYON = 10, REPOS = 20 * 60000;
/** Secondes de chaque phase, et chunks à gagner */
export const FORMATS = [{ s: [60, 360, 60, 300], n: 3 }, { s: [180, 900, 300, 600], n: 6 }];
/** @typedef {{ a: number, b: number, f: number, ph: number, t: number, z?: { x: number, z: number }, z0?: { cx: number, cz: number }, pt: number[] }} Assaut */
/** @type {Assaut[]} */
let liste = [];
/** @type {Map<string, number>} */
const repos = new Map();
const paire = (a, b) => Math.min(a, b) + "|" + Math.max(a, b);
export const assauts = () => liste;
export const assautDe = (i) => liste.find((A) => A.a === i || A.b === i);
/** Combat ouvert entre ces deux pays : les protections tombent */
export const combat = (A) => A.ph > 0;
export const ouvert = (i, j) => liste.some((A) => combat(A) && ((A.a === i && A.b === j) || (A.a === j && A.b === i)));
export const attaque = (i) => liste.some((A) => combat(A) && (A.a === i || A.b === i));
const la = (i) => { const P = paysNo(i), ids = new Set(P ? habitants(P).map((q) => q.id) : []); return gens().filter((p) => ids.has(p.id)); };
export const crier = (l, t, son = "menu_ok") => { for (const i of new Set(l)) for (const p of la(i)) { quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t)); own(p, son, 0.7); } };
export function refusAssaut(a, b) {
  if (!enGuerreP(a, b)) return "guerre"; if (assautDe(a) || assautDe(b)) return "encours"; if (!claims(a)) return "terreA"; if (!claims(b)) return "terreB";
  if (!la(b).some((p) => !enPartie(p.id))) return "absent"; if ((repos.get(paire(a, b)) ?? 0) > Date.now()) return "repos"; return "";
}
export const attente = (a, b) => Math.ceil(((repos.get(paire(a, b)) ?? 0) - Date.now()) / 60000);
function zone(i) { const l = claimsDe(i), [cx, cz] = l[Math.floor(Math.random() * l.length)].split(",").map(Number); return { x: cx * 16 + 8, z: cz * 16 + 8 }; }
export function lancerAssaut(a, b, f) {
  if (refusAssaut(a, b)) return undefined; const A = { a, b, f, ph: 0, t: FORMATS[f].s[0], pt: [0, 0] }; liste.push(A);
  const m = Math.round(A.t / 60); crier([a, b], nomColore(paysNo(a)) + (EN ? `§f launches an assault on ${nomColore(paysNo(b))}§f! Get ready: §e${m} min` : `§f lance un assaut contre ${nomColore(paysNo(b))}§f ! Préparez-vous : §e${m} min`)); return A;
}
function phase(A) {
  A.ph++; const F = FORMATS[A.f]; if (A.ph > 3) return finir(A); A.t = F.s[A.ph]; A.z = undefined;
  if (A.ph === 1) { if (!claims(A.b)) return finir(A); A.z = zone(A.b); A.z0 = { cx: A.z.x >> 4, cz: A.z.z >> 4 }; } else if (A.ph === 3) { if (!claims(A.a)) return finir(A); A.z = zone(A.a); }
  const z = A.z; crier([A.a, A.b], z ? (EN ? `§eHold the zone in ${nomColore(paysNo(A.ph === 1 ? A.b : A.a))}§e: x ${z.x}, z ${z.z}` : `§eTenez la zone chez ${nomColore(paysNo(A.ph === 1 ? A.b : A.a))}§e : x ${z.x}, z ${z.z}`) : (EN ? "§eThe zone is closed. The next one opens on the attacker's land" : "§eLa zone est fermée. La prochaine s'ouvre chez l'attaquant"));
}
function finir(A) {
  liste = liste.filter((q) => q !== A); repos.set(paire(A.a, A.b), Date.now() + REPOS); const P = paysNo(A.a), Q = paysNo(A.b); if (!P || !Q) return;
  const gagne = A.pt[0] > A.pt[1], V = gagne ? P : Q, L = gagne ? Q : P; assautFini(V.i, L.i); for (const q of habitants(L)) bouger(q.id, -5);
  const pris = gagne ? annexer(P, Q, FORMATS[A.f].n + recherche(P, "mil"), A.z0?.cx ?? 0, A.z0?.cz ?? 0).length : 0, s = `${A.pt.map((n) => Math.floor(n)).join(" - ")}`;
  crier([P.i, Q.i], nomColore(V) + (gagne ? (EN ? `§f wins the assault (${s}) and takes §e${pris}§f claims` : `§f gagne l'assaut (${s}) et prend §e${pris}§f claims`) : (EN ? `§f holds off the assault (${s})` : `§f repousse l'assaut (${s})`)));
}
/** Un pays disparu ou une paix signée arrête l'assaut sans vainqueur */
export function arreter(a, b) { const A = liste.find((q) => paire(q.a, q.b) === paire(a, b)); if (!A) return; liste = liste.filter((q) => q !== A); crier([a, b], EN ? "§7The assault is called off" : "§7L'assaut est annulé"); }
const vif = (p) => p.isValid && !absent(p) && !enPartie(p.id) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0 && !/spectator/i.test(String(quiet(() => p.getGameMode())));
let tour = 0;
boucle(() => {
  if (!liste.length) return; tour++;
  for (const A of [...liste]) {
    const P = paysNo(A.a), Q = paysNo(A.b); if (!P || !Q || !enGuerreP(A.a, A.b)) { liste = liste.filter((q) => q !== A); continue; }
    const X = [la(A.a), la(A.b)], z = A.z; let tenue = "";
    if (z) {
      const dim = monde(MONDE), haut = quiet(() => dim.getTopmostBlock(z))?.location.y, ici = (/** @type {any[]} */ l) => l.some((p) => vif(p) && p.dimension.id === MONDE && Math.hypot(p.location.x - z.x, p.location.z - z.z) < RAYON && (haut === undefined || Math.abs(p.location.y - haut) < 12)), u = ici(X[0]), v = ici(X[1]);
      if (u !== v) A.pt[u ? 0 : 1] += 1 + 0.1 * recherche(u ? P : Q, "mil");
      tenue = u && v ? (EN ? "§6contested" : "§6disputée") : u ? nomColore(P) : v ? nomColore(Q) : (EN ? "§7empty" : "§7vide");
      if (haut !== undefined && tour % 2 === 0) for (let k = 0; k < 24; k++) { const r = (k / 24) * 6.283; quiet(() => dim.spawnParticle("arsenal:voyant", { x: z.x + Math.cos(r) * RAYON, y: haut + 1.6, z: z.z + Math.sin(r) * RAYON })); }
    }
    const mn = `${Math.floor(A.t / 60)}:${String(A.t % 60).padStart(2, "0")}`, pts = `${nomColore(P)} §f${Math.floor(A.pt[0])} - ${Math.floor(A.pt[1])} ${nomColore(Q)}`;
    for (const p of [...X[0], ...X[1]]) if (!absent(p) && !enPartie(p.id)) hud(p, z ? `${pts} §7| ${tenue} §7| ${Math.round(Math.hypot(p.location.x - z.x, p.location.z - z.z))} m (${z.x}, ${z.z}) | §e${mn}` : `${A.ph ? pts + " §7| " : ""}${A.ph ? (EN ? "§7next zone in" : "§7prochaine zone dans") : (EN ? "§7assault in" : "§7assaut dans")} §e${mn}`, 24);
    if (--A.t <= 0) phase(A);
  }
}, 20);
world.afterEvents.entityDie.subscribe(({ deadEntity: p, damageSource }) => {
  const k = damageSource?.damagingEntity; if (p.typeId !== "minecraft:player" || k?.typeId !== "minecraft:player" || k.id === p.id || enPartie(p.id)) return;
  const K = paysDe(k.id), P = paysDe(p.id); if (!K || !P || K === P || !mort(K.i, P.i)) return;
  const A = liste.find((q) => combat(q) && paire(q.a, q.b) === paire(K.i, P.i)); if (A) A.pt[A.a === K.i ? 0 : 1] += 15;
});
