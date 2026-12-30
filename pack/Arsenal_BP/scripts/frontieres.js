import { EN } from "./langue.js";
import { system, world } from "@minecraft/server";
import { creative, gens, hud, own, quiet, state } from "./main.js";
import { nomColore } from "./factions.js";
import { accesDe, paysDe, peut, recherche } from "./pays.js";
import { amisP, enGuerreP, lien } from "./diplomatie.js";
import { admins, champLibre, cleDe, enPartie, MONDE, prendre, proprio } from "./territoire.js";
import { attaque, ouvert } from "./assaut_pays.js";
import { absent } from "./corps.js";
import { boucles } from "./erreurs.js";
// ===================== PROTECTION DES TERRES =====================
// Chez un autre pays, on ne casse, ne pose et n'ouvre rien, sauf droit donné aux alliés ou assaut en cours. Les machines et les portes du mod
// gardent leurs propres règles : on peut toujours viser, tirer et pirater.
const boucle = boucles("frontieres");
const PORTE = /door|gate|button|lever/, COFFRE = /chest|barrel|shulker|hopper|furnace|smoker|dispenser|dropper|brewing|jukebox|lectern|shelf|crafter|pot$|beacon|composter|cauldron/, TOUCHE = /repeater|comparator|daylight|noteblock|sign|bed$|cake|candle|campfire|anvil|vault|bell|frame/;
/** 0 rien, 1 portes, 2 portes et coffres, 3 tout */
export function droit(p, l, d) {
  if (d !== MONDE) return 3; const P = proprio(l.x, l.z); if (!P) return 3; if (admins.has(p.id) || enPartie(p.id) || champLibre(d)) return 3;
  const M = paysDe(p.id), A = accesDe(P, cleDe(l.x, l.z)); if (A && (A.j?.includes(p.id) || (M && A.p?.includes(M.i)))) return 3; // accès donné sur cette case
  if (M && M !== P && ouvert(M.i, P.i)) return 3; if (M === P) return peut(P, p.id, "batir") ? 3 : peut(P, p.id, "coffres") ? 2 : 1; return M && amisP(M.i, P.i) ? (P.al ?? 1) : 0;
}
function refus(p, l) { const s = /** @type {any} */ (state(p)), now = system.currentTick; if (now < (s.terre ?? 0)) return; s.terre = now + 25; system.run(() => { if (!p.isValid) return; const P = proprio(l.x, l.z); own(p, "etabli_erreur", 0.5); hud(p, (EN ? "§cProtected land: " : "§cTerre protégée : ") + (P ? nomColore(P) : ""), 40); }); }
world.beforeEvents.playerBreakBlock.subscribe((ev) => { const l = ev.block.location; if (droit(ev.player, l, ev.block.dimension.id) < 3) { ev.cancel = true; refus(ev.player, { ...l }); } });
const FACES = /** @type {Record<string, number[]>} */ ({ North: [0, -1], South: [0, 1], East: [1, 0], West: [-1, 0] });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const { player: p, block } = ev, d = block.dimension.id; if (d !== MONDE) return; const l = block.location, [a, b] = FACES[String(ev.blockFace)] ?? [0, 0], id = block.typeId, it = ev.itemStack?.typeId, k = droit(p, l, d);
  let non = false, ou = l;
  if (k < 3) { const du = id.startsWith("arsenal:"); non = !du && (PORTE.test(id) ? k < 1 : COFFRE.test(id) ? k < 2 : TOUCHE.test(id)); }
  // poser, vider un seau, labourer, allumer : le bloc touché peut être libre et celui d'à côté protégé
  if (!non && it && (!id.startsWith("arsenal:") || p.isSneaking) && poseur(it) && !(k >= 1 && PORTE.test(id)) && !(k >= 2 && COFFRE.test(id))) { const w = { x: l.x + a, y: l.y, z: l.z + b }; if (k < 3) non = true; else if ((a || b) && droit(p, w, d) < 3) { non = true; ou = w; } }
  if (non) { ev.cancel = true; if (ev.isFirstEvent) refus(p, { ...ou }); }
});
/** Les armes et outils du mod se servent sans toucher au terrain ; tout le reste peut le changer */
const ARMES = /:(m_|module_|mine$|c4|silo|lanceur|camera|filet|pelle)/;
const poseur = (id) => !id.startsWith("arsenal:") || ARMES.test(id) || BLOCS.test(id);
const BLOCS = /:(centre|radar|ciws|lrm|dca|art_\w+|camion_\w+|etabli|caisse|panneau|dalle\w*|plafond\w*|vitre|grille|borne|calage|casier|baie|table_holo)$/;
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => { const e = ev.target; if (/armor_stand|chest_|hopper_|villager|painting|frame/.test(e.typeId) && droit(ev.player, e.location, e.dimension.id) < 2) { ev.cancel = true; refus(ev.player, { ...e.location }); } });
world.beforeEvents.explosion.subscribe((ev) => {
  const d = ev.dimension.id; if (d !== MONDE || champLibre(d)) return; const l = quiet(() => ev.getImpactedBlocks()); if (!l?.length) return;
  const src = /** @type {any} */ (ev.source), M = src?.typeId === "minecraft:player" ? paysDe(src.id) : undefined, vus = new Map(); let ote = false;
  const reste = l.filter((b) => {
    const q = b.location, c = cleDe(q.x, q.z); let part = vus.get(c);
    if (part === undefined) { const P = proprio(q.x, q.z); part = !P || (M && M === P) ? 0 : attaque(P.i) ? 0.2 * recherche(P, "def") : 1; vus.set(c, part); }
    if (part && (part >= 1 || Math.random() < part)) { ote = true; return false; } return true;
  });
  if (ote) quiet(() => ev.setImpactedBlocks(reste));
});

// ---------- entrer sur une terre, revendiquer en marchant, célérité chez soi
/** @type {Map<string, { c: string, i: number }>} */
const ou = new Map();
/** @type {Set<string>} */
export const marcheurs = new Set();
/** Pourquoi un claim est refusé, en clair */
export const RAISON = (k) => ({ deja: EN ? "already yours" : "déjà à vous", loin: EN ? "it must touch your territory" : "il doit toucher votre territoire", puissance: EN ? "not enough power" : "pas assez de puissance", ami: EN ? "it belongs to a friendly country" : "il appartient à un pays ami ou en trêve", pris: EN ? "it belongs to another country, which is strong enough to keep it" : "il appartient à un autre pays, assez puissant pour le garder", base: EN ? "someone else's base stands there" : "la base de quelqu'un d'autre s'y trouve" })[k] ?? k;
boucle(() => {
  for (const p of gens()) {
    if (absent(p) || enPartie(p.id)) continue; const c = p.dimension.id === MONDE ? cleDe(p.location.x, p.location.z) : "", v = ou.get(p.id); if (v?.c === c) continue;
    const M = paysDe(p.id); let gagne = false;
    if (c && marcheurs.has(p.id)) { if (!M || !peut(M, p.id, "claim")) marcheurs.delete(p.id); else { const [x, z] = c.split(",").map(Number), non = prendre(M, x, z); if (!non) gagne = true; else if (non !== "deja") { hud(p, (EN ? "§cNot claimed: " : "§cPas revendiqué : ") + RAISON(non), 50); if (non === "puissance") marcheurs.delete(p.id); } } }
    const P = c ? proprio(p.location.x, p.location.z) : undefined, i = P?.i ?? 0; ou.set(p.id, { c, i });
    if (gagne) { own(p, "menu_ok", 0.6); hud(p, (EN ? "§aClaimed for " : "§aRevendiqué pour ") + nomColore(M), 30); continue; }
    if (!v || v.i === i) continue;
    const r = P && M && P !== M ? (enGuerreP(M.i, P.i) ? (EN ? "§cat war" : "§cen guerre") : amisP(M.i, P.i) ? (EN ? "§afriendly" : "§aami") : lien(M.i, P.i)?.t === "treve" ? (EN ? "§etruce" : "§etrêve") : (EN ? "§7neutral" : "§7neutre")) : "";
    hud(p, P ? nomColore(P) + (r ? " §8- " + r : "") + (P.de && P !== M ? "\n§7" + P.de : "") : (EN ? "§7Free land" : "§7Terre libre"), 40);
  }
}, 10);
boucle(() => { for (const p of gens()) { const M = paysDe(p.id), n = M ? recherche(M, "ter") : 0; if (n && !creative(p) && p.dimension.id === MONDE && !enPartie(p.id) && proprio(p.location.x, p.location.z) === M) quiet(() => p.addEffect("haste", 120, { amplifier: n - 1, showParticles: false })); } }, 80);
world.afterEvents.playerLeave.subscribe(({ playerId }) => { ou.delete(playerId); marcheurs.delete(playerId); admins.delete(playerId); });
