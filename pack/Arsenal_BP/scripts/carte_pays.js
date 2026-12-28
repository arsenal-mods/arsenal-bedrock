import { EN } from "./langue.js";
import { system } from "@minecraft/server";
import { hud, own, quiet } from "./main.js";
import { nomColore, TEINTES } from "./factions.js";
import { boutons } from "./factions_menu.js";
import { cadre, paysDe } from "./pays.js";
import { lien } from "./diplomatie.js";
import { claims, enPartie, faible, MONDE, prendre, proprioCase, puissance, refusClaim, regles, rendre } from "./territoire.js";
import { marcheurs, RAISON } from "./frontieres.js";
import { crier } from "./assaut_pays.js";
// ===================== CARTE DES TERRITOIRES =====================
// Une case = un chunk, le nord en haut. On déplace le curseur, on revendique ou on rend la case choisie.
const L = 9, H = 6, CASE = "█";
const ligne = (/** @type {string[]} */ l) => { let s = "", c = ""; for (const k of l) { if (k !== c) s += c = k; s += CASE; } return s; };
/** @param {any} p @param {{ x: number, z: number, pas: number } | undefined} V */
export async function carteMenu(p, back, V = undefined) {
  if (p.dimension.id !== MONDE) { hud(p, EN ? "§cThe map only covers the Overworld" : "§cLa carte ne couvre que le monde normal", 60); return back?.(); }
  const ix = Math.floor(p.location.x) >> 4, iz = Math.floor(p.location.z) >> 4, v = V ?? { x: ix, z: iz, pas: 1 }, P = paysDe(p.id), chez = new Map(), T = [];
  const ici = () => carteMenu(p, back, v);
  for (let z = v.z - H; z <= v.z + H; z++) {
    const l = []; for (let x = v.x - L; x <= v.x + L; x++) { const Q = proprioCase(x, z); if (Q) chez.set(Q.i, Q); l.push(x === v.x && z === v.z ? "§4" : x === ix && z === iz ? "§f" : Q ? TEINTES[Q.c % TEINTES.length] : "§8"); }
    T.push(ligne(l));
  }
  const Q = proprioCase(v.x, v.z), lg = [...chez.values()].map((q) => `${TEINTES[q.c % TEINTES.length]}${CASE} §f${q.n}`).join("  "), moi = v.x === ix && v.z === iz, r = P && Q && P !== Q ? lien(P.i, Q.i)?.t : "";
  const etat = Q ? nomColore(Q) + (r ? " §7(" + ({ allie: EN ? "ally" : "allié", treve: EN ? "truce" : "trêve", colonie: EN ? "colony" : "colonie", guerre: EN ? "§cat war" : "§cen guerre" })[r] + "§7)" : "") + (Q !== P && faible(Q) ? (EN ? " §6weakened" : " §6affaibli") : "") : (EN ? "§7free land" : "§7terre libre");
  const corps = T.join("\n") + `\n§r§7${EN ? "North is up" : "Le nord est en haut"}. §4${CASE} §7${EN ? "chosen square" : "case choisie"}  §f${CASE} §7${EN ? "you" : "toi"}  §8${CASE} §7${EN ? "free" : "libre"}\n${lg}\n\n§7${EN ? "Square" : "Case"} §fx ${v.x * 16} z ${v.z * 16} §7: ${etat}${moi ? (EN ? " §8(you are here)" : " §8(tu es ici)") : ""}` + (P ? `\n§7${EN ? "Claims" : "Claims"} §f${claims(P.i)}§7, ${EN ? "power" : "puissance"} §f${regles.illim ? (EN ? "unlimited" : "illimitée") : Math.floor(puissance(P))}` : "");
  const l = [], chef = P && cadre(P, p.id) && !enPartie(p.id);
  if (chef) {
    const non = refusClaim(P, v.x, v.z);
    if (non === "deja") l.push([EN ? "§4Give up this square" : "§4Rendre cette case", "", () => { if (cadre(P, p.id) && rendre(P, v.x, v.z)) own(p, "menu_ok"); return ici(); }]);
    else l.push([(non ? "§8" : "§l§2") + (Q ? (EN ? "Take this square from " : "Prendre cette case à ") + Q.n : (EN ? "Claim this square" : "Revendiquer cette case")), non ? RAISON(non) : "", () => { if (!cadre(P, p.id)) return; const n = prendre(P, v.x, v.z); own(p, n ? "etabli_erreur" : "menu_ok"); if (!n && Q) crier([P.i, Q.i], nomColore(P) + (EN ? `§f takes land from ${nomColore(Q)}§f at x ${v.x * 16}, z ${v.z * 16}` : `§f prend une terre à ${nomColore(Q)}§f en x ${v.x * 16}, z ${v.z * 16}`)); return ici(); }]);
  }
  const va = (dx, dz) => () => carteMenu(p, back, { ...v, x: v.x + dx * v.pas, z: v.z + dz * v.pas });
  l.push([EN ? "Up (north)" : "Haut (nord)", "", va(0, -1)], [EN ? "Down (south)" : "Bas (sud)", "", va(0, 1)], [EN ? "Left (west)" : "Gauche (ouest)", "", va(-1, 0)], [EN ? "Right (east)" : "Droite (est)", "", va(1, 0)]);
  l.push([EN ? `Step: ${v.pas} square${v.pas > 1 ? "s" : ""}` : `Pas : ${v.pas} case${v.pas > 1 ? "s" : ""}`, EN ? "tap to change" : "toucher pour changer", () => carteMenu(p, back, { ...v, pas: v.pas === 1 ? 5 : 1 })]);
  if (!moi) l.push([EN ? "Back to me" : "Revenir sur moi", "", () => carteMenu(p, back)]);
  l.push([EN ? "Show borders in the world" : "Voir les frontières sur le terrain", EN ? "20 seconds, around you" : "20 secondes, autour de toi", () => frontieres(p)]);
  if (chef) l.push([marcheurs.has(p.id) ? (EN ? "§2Claim while walking: on" : "§2Revendiquer en marchant : oui") : (EN ? "Claim while walking: off" : "Revendiquer en marchant : non"), EN ? "each chunk you enter" : "chaque chunk où tu entres", () => { if (!marcheurs.delete(p.id)) { marcheurs.add(p.id); if (cadre(P, p.id)) prendre(P, ix, iz); } own(p, "menu_ok"); return ici(); }]);
  return boutons(p, EN ? "Territory map" : "Carte des territoires", corps, l, back);
}
/** Trace au sol les limites de territoire à moins de quatre chunks */
export function frontieres(p, tours = 20) {
  const cx = Math.floor(p.location.x) >> 4, cz = Math.floor(p.location.z) >> 4, l = /** @type {number[][]} */ ([]);
  for (let x = cx - 4; x <= cx + 4; x++) for (let z = cz - 4; z <= cz + 4; z++) for (const [a, b] of [[1, 0], [0, 1]]) if (proprioCase(x, z) !== proprioCase(x + a, z + b)) for (let k = 0; k <= 16; k += 2) l.push(a ? [x * 16 + 16, z * 16 + k] : [x * 16 + k, z * 16 + 16]);
  if (!l.length) { hud(p, EN ? "§7No border around here" : "§7Aucune frontière par ici", 50); return; }
  const haut = l.map(() => /** @type {number | undefined} */ (undefined));
  for (let t = 0; t < tours; t++) system.runTimeout(() => { if (!p.isValid || p.dimension.id !== MONDE) return; for (let i = t % 2; i < l.length; i += 2) quiet(() => { const [x, z] = l[i], y = (haut[i] ??= p.dimension.getTopmostBlock({ x, z })?.location.y); if (y !== undefined) p.spawnParticle("arsenal:voyant", { x, y: y + 1.4, z }); }); }, t * 20 + 1);
}
