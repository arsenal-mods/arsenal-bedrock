import { system } from "@minecraft/server";
import { gens, own, hud } from "./main.js";
import { bases, jammed } from "./missiles.js";
import { friend } from "./radar.js";
import { jeu, palier } from "./equipes.js";
import { FULL } from "./appui.js";
import { charge } from "./machines.js";
import { retard } from "./soutien.js";
import { marche, MUNITIONS } from "./etages.js";
import { poste } from "./equipage.js";

// ===================== RÉSERVES D'UNE BASE EN BATAILLE =====================
// Par tranche de dix minutes : 96 intercepteurs, 24 vrais missiles, 24 leurres. Au-delà, il faut aller chercher la livraison dehors.
export const QUOTA = { i: 96, m: 24, l: 24 }, TRANCHE = 600;
/** Ce que les rampes chargent seules, selon le palier du moment */
const RATIONS = [[1, 1, 2, 1, 3, 1, 1, 2], [4, 5, 1, 6, 4, 5, 1, 4], [7, 9, 5, 10, 7, 4, 9, 7]];
const actif = () => !!jeu.b && jeu.b.opts.quota !== false;
/** Remet les réserves à neuf ; l'équipe en retard reçoit un peu plus */
export function remplir(F, k = 1) { const r = k * (1 + 0.25 * retard(F)) * (jeu.b?.subite ? 2 : 1); const o = F.q ?? { i: 0, m: 0, l: 0 }, plein = (/** @type {"i" | "m" | "l"} */ c) => Math.max(o[c], Math.round(QUOTA[c] * r)); F.q = { i: plein("i"), m: plein("m"), l: plein("l") }; } // ce qui dépasse n'est jamais perdu
export function ajouter(F, i, m, l) { F.q ??= { i: 0, m: 0, l: 0 }; F.q.i += i; F.q.m += m; F.q.l += l; }
/** Prend dans la réserve ; vrai s'il en restait. Sans quota, tout est permis */
export function prendre(F, k, n = 1) { if (!actif() || !F.q) return true; if (F.q[k] < n) return false; F.q[k] -= n; return true; }
export const texteQuota = (F) => (actif() && F.q ? `§7Réserves : §f${F.q.i}§7 intercepteurs, §f${F.q.m}§7 missiles, §f${F.q.l}§7 leurres §8- ravitaillement dans ${Math.max(1, Math.ceil((TRANCHE - ((jeu.b.ecoule ?? 0) % TRANCHE)) / 60))} min` : "");
/** Une fois par seconde : les rampes et la DCA se rechargent sur la réserve */
export function intendance(F, B) {
  const now = system.currentTick, k = (1 + retard(F) * 0.5) * (F.carte?.salve ? 1.35 : 1) * (1 + 0.18 * poste(F, 0)) * (B.subite ? 2 : 1); let n = 0, fini = false;
  if (B.ecoule > 1 && B.ecoule % TRANCHE === 0) { remplir(F); for (const p of gens()) if (friend(F.o, p.id)) { own(p, "menu_ok", 0.6); hud(p, "§aRéserves de la base complétées", 60); } }
  if (!marche(F, MUNITIONS)) return;
  const rampes = bases.filter((b) => b.lot === F.id && b.k === "lm");
  rampes.forEach((b, i) => {
    if (jammed(b)) return; if (b.m || b.busy) { b.vide = 0; if (b.m) n++; return; } if (!b.vide) { b.vide = now; return; } if (now - b.vide <= 800 / k) return;
    const faux = i < (F.nl ?? 1) && prendre(F, "l", 3); if (!faux && !prendre(F, "m")) { if (!F.vide) { F.vide = true; for (const p of gens()) if (friend(F.o, p.id)) hud(p, "§6Plus de missiles en réserve §8- la prochaine livraison tombe dehors", 80); } return; }
    F.vide = false; b.faux = faux ? 1 : 0; const R = B.regle === "hyper" ? [9, 11, 9, 9] : RATIONS[palier() - 1]; b.tour = (((b.tour ?? b.x + b.z) % R.length) + R.length + 1) % R.length; b.m = b.last = faux ? 1 : R[b.tour]; b.vide = 0; charge(b); n++; fini = true;
  });
  for (const b of bases) { if (b.lot !== F.id || jammed(b)) continue;
    if (b.k === "dca" && b.n < FULL.dca && B.ecoule % Math.max(3, Math.round(9 / k)) === 0) { if (prendre(F, "i")) b.n++; } else if (b.k === "ciws" && b.n < FULL.ciws) b.n = Math.min(FULL.ciws, b.n + 7); else if (b.k === "lrm" && b.n < FULL.lrm && B.ecoule % 6 === 0) b.n++;
  }
  if (fini && n === rampes.length) for (const p of gens()) if (friend(F.o, p.id)) { own(p, "radar_bip", 0.6); hud(p, "§aToutes les rampes sont prêtes §8- pupitre Attaque", 60); }
}
