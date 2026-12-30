import { EN } from "./langue.js";
import { world } from "@minecraft/server";
import { gens, hud, own, quiet, monde } from "./main.js";
import { nomColore } from "./factions.js";
import { dater, habitants, paysDe, paysNo, recherche, tousPays } from "./pays.js";
import { amisP, assautFini, enGuerreP, lien, mort } from "./diplomatie.js";
import { banque, montant } from "./banque.js";
import { treveMondiale } from "./conseil.js";
import { annexer, bouger, claims, claimsDe, enPartie, MONDE } from "./territoire.js";
import { absent } from "./corps.js";
import { boucles } from "./erreurs.js";
// ===================== ASSAUTS ENTRE PAYS =====================
// Préparation, zone à tenir chez le défenseur, pause, zone chez l'attaquant. Le premier à 100 points gagne, sinon le meilleur score ;
// à égalité, le défenseur. Un pays allié peut venir en soutien, si le camp l'accepte et tant que ce camp n'a pas 80 points.
// Rien n'est enregistré : si le monde se ferme, l'assaut est annulé et personne ne perd rien.
const boucle = boucles("assauts");
export const RAYON = 10, REPOS = 20 * 60000;
export const BUT = 100, TARD = 80, ELIMINATION = 5;
/** Secondes de chaque phase, chunks à gagner, points par seconde seul dans la zone */
export const FORMATS = [{ s: [60, 360, 60, 300], n: 3, r: 0.25 }, { s: [180, 900, 300, 600], n: 6, r: 0.1 }];
/** s : pays en soutien de chaque camp ; q : demandes de soutien [pays, camp] ; d : début
 * @typedef {{ a: number, b: number, f: number, ph: number, t: number, s: number[][], q: number[][], d: number, z?: { x: number, z: number }, z0?: { cx: number, cz: number }, pt: number[] }} Assaut */
/** @type {Assaut[]} */
let liste = [];
/** @type {Map<string, number>} */
const repos = new Map();
const paire = (a, b) => Math.min(a, b) + "|" + Math.max(a, b);
export const assauts = () => liste;
/** L'assaut où ce pays se bat, pour lui-même ou en soutien */
export const assautDe = (i) => liste.find((A) => camp(A, i) >= 0);
/** 0 attaquant, 1 défenseur, -1 aucun des deux */
export const camp = (A, i) => (A.a === i || A.s[0].includes(i) ? 0 : A.b === i || A.s[1].includes(i) ? 1 : -1);
/** Combat ouvert entre ces deux pays : les protections tombent */
export const combat = (A) => A.ph > 0;
/** i peut tout faire chez j : seules les terres des deux pays en guerre sont ouvertes, pas celles de leurs soutiens */
export const ouvert = (i, j) => liste.some((A) => combat(A) && ((A.b === j && camp(A, i) === 0) || (A.a === j && camp(A, i) === 1)));
export const attaque = (i) => liste.some((A) => combat(A) && (A.a === i || A.b === i));
const tous = (A) => [A.a, A.b, ...A.s[0], ...A.s[1]];
const la = (i) => { const P = paysNo(i), ids = new Set(P ? habitants(P).map((q) => q.id) : []); return gens().filter((p) => ids.has(p.id)); };
export const crier = (l, t, son = "menu_ok") => { for (const i of new Set(l)) for (const p of la(i)) { quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t)); own(p, son, 0.7); } };
export function refusAssaut(a, b) {
  if (treveMondiale()) return "treve"; if (!enGuerreP(a, b)) return "guerre"; if (assautDe(a) || assautDe(b)) return "encours"; if (!claims(a)) return "terreA"; if (!claims(b)) return "terreB";
  if (!la(b).some((p) => !enPartie(p.id))) return "absent"; if ((repos.get(paire(a, b)) ?? 0) > Date.now()) return "repos"; return "";
}
export const attente = (a, b) => Math.ceil(((repos.get(paire(a, b)) ?? 0) - Date.now()) / 60000);
function zone(i) { const l = claimsDe(i), [cx, cz] = l[Math.floor(Math.random() * l.length)].split(",").map(Number); return { x: cx * 16 + 8, z: cz * 16 + 8 }; }
export function lancerAssaut(a, b, f) {
  if (refusAssaut(a, b)) return undefined; const A = { a, b, f, ph: 0, t: FORMATS[f].s[0], pt: [0, 0], s: [[], []], q: [], d: Date.now() }; liste.push(A);
  const m = Math.round(A.t / 60); crier([a, b], nomColore(paysNo(a)) + (EN ? `§f launches an assault on ${nomColore(paysNo(b))}§f! Get ready: §e${m} min` : `§f lance un assaut contre ${nomColore(paysNo(b))}§f ! Préparez-vous : §e${m} min`));
  for (const [k, i] of [a, b].entries()) crier(tousPays().map((P) => P.i).filter((q) => !refusSoutien(A, k, q)), (EN ? `Your ally ${nomColore(paysNo(i))}§f is in an assault. An officer can offer support from §a/pays§f, Diplomacy` : `Votre allié ${nomColore(paysNo(i))}§f est dans un assaut. Un officier peut proposer un soutien depuis §a/pays§f, Diplomatie`)); return A;
}
function phase(A) {
  A.ph++; const F = FORMATS[A.f]; if (A.ph > 3) return finir(A); A.t = F.s[A.ph]; A.z = undefined;
  if (A.ph === 1) { if (!claims(A.b)) return finir(A); A.z = zone(A.b); A.z0 = { cx: A.z.x >> 4, cz: A.z.z >> 4 }; } else if (A.ph === 3) { if (!claims(A.a)) return finir(A); A.z = zone(A.a); }
  const z = A.z; crier(tous(A), z ? (EN ? `§eHold the zone in ${nomColore(paysNo(A.ph === 1 ? A.b : A.a))}§e: x ${z.x}, z ${z.z}` : `§eTenez la zone chez ${nomColore(paysNo(A.ph === 1 ? A.b : A.a))}§e : x ${z.x}, z ${z.z}`) : (EN ? "§eThe zone is closed. The next one opens on the attacker's land" : "§eLa zone est fermée. La prochaine s'ouvre chez l'attaquant"));
}
function finir(A) {
  liste = liste.filter((q) => q !== A); repos.set(paire(A.a, A.b), Date.now() + REPOS); const P = paysNo(A.a), Q = paysNo(A.b); if (!P || !Q) return;
  const gagne = A.pt[0] > A.pt[1], V = gagne ? P : Q, L = gagne ? Q : P, k = gagne ? 0 : 1; assautFini(V.i, L.i, A.s[k], A.s[1 - k]); for (const q of habitants(L)) bouger(q.id, -5);
  const pris = gagne ? annexer(P, Q, FORMATS[A.f].n + recherche(P, "mil"), A.z0?.cx ?? 0, A.z0?.cz ?? 0).length : 0, or = Math.floor(banque(L) * 0.1), pt = A.pt.map((n) => Math.floor(n)), s = pt.join(" - "); L.or = banque(L) - or; V.or = banque(V) + or; const pris_ = [0, 1, 2].map((g) => { const n = Math.floor((L.st?.[g] ?? 0) * 0.25); if (n) { L.st[g] -= n; (V.st ??= [0, 0, 0])[g] += n; } return n; }), sacs = pris_.reduce((a, n) => a + n, 0);
  const min = Math.max(1, Math.round((Date.now() - A.d) / 60000)), noms = A.s.map((l) => l.map((i) => paysNo(i)?.n).filter(Boolean).join(", ")); dater(P, "ha", 20, Q.n, pt[0], pt[1], gagne ? 1 : 0, min, noms[0], noms[1], pris, or); dater(Q, "ha", 20, P.n, pt[1], pt[0], gagne ? 0 : 1, min, noms[1], noms[0], pris, or);
  crier(tous(A), nomColore(V) + (gagne ? (EN ? `§f wins the assault (${s}) and takes §e${pris}§f claims` : `§f gagne l'assaut (${s}) et prend §e${pris}§f claims`) : (EN ? `§f holds off the assault (${s})` : `§f repousse l'assaut (${s})`)) + (or ? (EN ? `§f. Reparations: §e${montant(or)}` : `§f. Réparations : §e${montant(or)}`) : "") + (sacs ? (EN ? `§f. Seized: §e${pris_[0]} oil, ${pris_[1]} metal, ${pris_[2]} titanium` : `§f. Pris dans les réserves : §e${pris_[0]} pétrole, ${pris_[1]} métal, ${pris_[2]} titane`) : ""));
}
// ---------- soutien
/** Pourquoi ce pays ne peut pas soutenir ce camp, ou "" */
export function refusSoutien(A, k, i) {
  const moi = k ? A.b : A.a, eux = k ? A.a : A.b, t = lien(i, eux)?.t; if (!liste.includes(A)) return "fini"; if (assautDe(i)) return "encours"; if (!amisP(i, moi)) return "ami"; if (amisP(i, eux) || t === "treve") return "lie"; return A.pt[k] >= TARD ? "tard" : "";
}
export function demanderSoutien(A, k, i) { if (refusSoutien(A, k, i) || A.q.some((q) => q[0] === i)) return false; A.q.push([i, k]); return true; }
/** Le camp répond : le pays entre dans l'assaut, ou sa demande est oubliée */
export function repondreSoutien(A, i, oui) {
  const q = A.q.find((r) => r[0] === i); if (!q) return false; A.q = A.q.filter((r) => r !== q); if (!oui || refusSoutien(A, q[1], i)) return false;
  A.s[q[1]].push(i); crier(tous(A), nomColore(paysNo(i)) + (EN ? "§f enters the assault alongside " : "§f entre dans l'assaut aux côtés de ") + nomColore(paysNo(q[1] ? A.b : A.a))); return true;
}
/** Un pays disparu ou une paix signée arrête l'assaut sans vainqueur */
export function arreter(a, b) { const A = liste.find((q) => paire(q.a, q.b) === paire(a, b)); if (!A) return; liste = liste.filter((q) => q !== A); crier(tous(A), EN ? "§7The assault is called off" : "§7L'assaut est annulé"); }
const vif = (p) => p.isValid && !absent(p) && !enPartie(p.id) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0 && !/spectator/i.test(String(quiet(() => p.getGameMode())));
let tour = 0;
boucle(() => {
  if (!liste.length) return; tour++;
  for (const A of [...liste]) {
    const P = paysNo(A.a), Q = paysNo(A.b); if (!P || !Q || !enGuerreP(A.a, A.b)) { liste = liste.filter((q) => q !== A); continue; }
    const X = [[A.a, ...A.s[0]].flatMap(la), [A.b, ...A.s[1]].flatMap(la)], z = A.z; let tenue = "";
    if (z) {
      const dim = monde(MONDE), haut = quiet(() => dim.getTopmostBlock(z))?.location.y, ici = (/** @type {any[]} */ l) => l.some((p) => vif(p) && p.dimension.id === MONDE && Math.hypot(p.location.x - z.x, p.location.z - z.z) < RAYON && (haut === undefined || Math.abs(p.location.y - haut) < 12)), u = ici(X[0]), v = ici(X[1]);
      if (u !== v) A.pt[u ? 0 : 1] = Math.min(BUT, A.pt[u ? 0 : 1] + FORMATS[A.f].r * (1 + 0.1 * recherche(u ? P : Q, "mil")));
      tenue = u && v ? (EN ? "§6contested" : "§6disputée") : u ? nomColore(P) : v ? nomColore(Q) : (EN ? "§7empty" : "§7vide");
      if (haut !== undefined && tour % 2 === 0) for (let k = 0; k < 24; k++) { const r = (k / 24) * 6.283; quiet(() => dim.spawnParticle("arsenal:voyant", { x: z.x + Math.cos(r) * RAYON, y: haut + 1.6, z: z.z + Math.sin(r) * RAYON })); }
    }
    const mn = `${Math.floor(A.t / 60)}:${String(A.t % 60).padStart(2, "0")}`, pts = `${nomColore(P)} §f${Math.floor(A.pt[0])} - ${Math.floor(A.pt[1])} ${nomColore(Q)}`;
    for (const p of [...X[0], ...X[1]]) if (!absent(p) && !enPartie(p.id)) hud(p, z ? `${pts} §7| ${tenue} §7| ${Math.round(Math.hypot(p.location.x - z.x, p.location.z - z.z))} m (${z.x}, ${z.z}) | §e${mn}` : `${A.ph ? pts + " §7| " : ""}${A.ph ? (EN ? "§7next zone in" : "§7prochaine zone dans") : (EN ? "§7assault in" : "§7assaut dans")} §e${mn}`, 24);
    if (Math.max(...A.pt) >= BUT) finir(A); else if (--A.t <= 0) phase(A);
  }
}, 20);
world.afterEvents.entityDie.subscribe(({ deadEntity: p, damageSource }) => {
  const k = damageSource?.damagingEntity; if (p.typeId !== "minecraft:player" || k?.typeId !== "minecraft:player" || k.id === p.id || enPartie(p.id)) return;
  const K = paysDe(k.id), P = paysDe(p.id); if (!K || !P || K === P) return; mort(K.i, P.i);
  const A = assautDe(K.i); if (!A || !combat(A)) return; const u = camp(A, K.i), v = camp(A, P.i); if (v >= 0 && u !== v) A.pt[u] = Math.min(BUT, A.pt[u] + ELIMINATION);
});
