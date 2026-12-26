import { EN } from "./langue.js";
import { system } from "@minecraft/server";
import { gens, own, hud } from "./main.js";
import { MISSILES, bases, jammed } from "./missiles.js";
import { vie } from "./forts.js";
import { tient } from "./breche.js";
import { friend } from "./radar.js";
import { COUL, equipeDe, palier } from "./equipes.js";
import { FULL } from "./appui.js";
import { charge } from "./machines.js";
import { retard } from "./soutien.js";
import { marche, MUNITIONS } from "./etages.js";
import { poste } from "./equipage.js";
import { puissance } from "./courant.js";
import { suits } from "./hyper.js";
import { cadence, exclu, famille, mut } from "./partie.js";

// ===================== RÉSERVES D'UNE BASE EN BATAILLE =====================
// Tout est illimité : seul le temps compte. Un silo se recharge en 25 secondes, plus longtemps pour les très gros missiles.
// Une DCA qui a tout tiré s'arrête vingt secondes pour se remplir : c'est le moment de frapper.
export const SILO = 500, PAUSE_DCA = 400;
/** Ce que les rampes chargent seules, selon le palier du moment */
const RATIONS = [[1, 1, 2, 1, 3, 1, 1, 2], [4, 5, 1, 6, 4, 5, 1, 4], [14, 9, 18, 15, 7, 16, 10, 18, 5, 17, 14, 19, 15, 20]];
/** Secondes de recharge d'un missile, selon son poids */
export const recharge = (v) => Math.round((SILO / 20) * (1 + ((MISSILES[v]?.q ?? 1) - 1) * 0.4));
/** Une fois par seconde : les rampes et la DCA se rechargent toutes seules, sans limite */
export function intendance(F, B) {
  const now = system.currentTick, k = (1 + retard(F) * 0.5) * (F.carte?.salve ? 1.35 : 1) * (tient(F, "depot") ? 1.4 : 1) * (B.pacte && [B.pacte.a, B.pacte.b].includes(F.eqc) ? 1.2 : 1) * (1 + 0.18 * poste(F, 0)) * (B.subite ? 2 : 1) * cadence(F); let n = 0, fini = false;
  if (!marche(F, MUNITIONS) || puissance(F) <= 0) return; // sans le réacteur, plus rien ne se recharge
  const rampes = bases.filter((b) => b.lot === F.id && b.k === "lm");
  rampes.forEach((b, i) => {
    if (jammed(b)) return; if (b.m || b.busy) { b.vide = 0; if (b.m) n++; if (b.g === "silo" && b.m && !b.r2) { if (!(b.prep <= now)) b.prep = now; else if (now - b.prep > (SILO * 1.6) / k) { b.r2 = 1; b.prep = undefined; } } return; } if (!b.vide || b.vide > now) { b.vide = now; return; } if (now - b.vide <= (b.r2 ? 130 : (recharge(b.last) * 20) / k)) return; // un silo garde un second missile prêt à monter
    const R = (B.regle === "hyper" || mut("hyper") ? [9, 11, 16, 9] : RATIONS[exclu("missiles") ? 2 : palier() - 1]).filter((x) => !exclu(famille(x))); if (!R.length) return; if (b.veut && exclu(famille(b.veut))) b.veut = undefined;
    const suivant = (((b.tour ?? (B.tour0 ??= Math.floor(Math.random() * 840)) + i * 5) % R.length) + R.length + 1) % R.length; let v = R[suivant]; if (!suits(b, v)) v = exclu("lourds") ? 5 : v === 17 || v === 20 ? 15 : 9; if (b.veut && suits(b, b.veut)) v = b.veut; const faux = !b.veut && i < (F.nl ?? 0);
    b.faux = faux ? 1 : 0; b.tour = suivant; b.m = b.last = faux ? 1 : v; b.vide = 0; b.r2 = b.g === "silo" ? 0 : b.r2; charge(b); n++; fini = true;
  });
  const calme = !vie(F)?.hot;
  for (const b of bases) { if (b.lot !== F.id || jammed(b)) continue;
    if (b.k === "dca") { // vide : vingt secondes sans rien tirer, puis pleine. Pas vide : elle complète pendant les accalmies
      if (b.n > 0) { b.sec = 0; if (calme && b.n < FULL.dca && B.ecoule % 2 === 0) b.n++; continue; } if (!(b.sec > 0)) { b.sec = now; continue; } if (now - b.sec > PAUSE_DCA / k) { b.sec = 0; b.n = FULL.dca; charge(b, 0); }
    } else if (b.k === "ciws" && b.n < FULL.ciws) b.n = Math.min(FULL.ciws, b.n + 20); else if (b.k === "lrm" && b.n < FULL.lrm && B.ecoule % 3 === 0) b.n++;
  }
  // DCA à sec : l'adversaire l'apprend, c'est sa fenêtre
  const dcas = bases.filter((b) => b.lot === F.id && b.k === "dca" && !jammed(b)); if (dcas.length && dcas.every((b) => b.n < 1) && B.ecoule > (F.secA ?? 0)) { F.secA = B.ecoule + 45; const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id); for (const p of gens()) if (equipeDe(p.id) && p.dimension.id === F.d) { const ami = friend(F.o, p.id); own(p, ami ? "alerte_critique" : "radar_bip", 0.7); hud(p, ami ? (EN ? "§4§lAIR DEFENSE EMPTY §r§ctwenty seconds to refill" : "§4§lDCA À SEC §r§cvingt secondes pour se remplir") : (EN ? `§6§l${COUL[e?.c ?? 0].n.toUpperCase()} AIR DEFENSE EMPTY §r§7twenty seconds to strike` : `§6§lDCA ${COUL[e?.c ?? 0].n.toUpperCase()} À SEC §r§7vingt secondes pour frapper`), 90); } }
  if (fini && n === rampes.length) for (const p of gens()) if (friend(F.o, p.id)) { own(p, "radar_bip", 0.6); hud(p, (EN ? "§aAll launchers are ready §8- Attack console" : "§aToutes les rampes sont prêtes §8- pupitre Attaque"), 60); }
}
