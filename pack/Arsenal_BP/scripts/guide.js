import { world, system } from "@minecraft/server";
import { gens, hud, own, quiet, state, monde } from "./main.js";
import { equipeDe, jeu } from "./equipes.js";
import { lancerAssaut } from "./assaut.js";
import { endommager, etages, nomEtage } from "./etages.js";
import { pt } from "./forts.js";
import { occupe } from "./corps.js";
import { toutPret } from "./soutien.js";
import { dit, fantome, fort, titre } from "./bataille.js";

// ===================== LA PREMIÈRE PARTIE GUIDÉE =====================
// Quatre gestes, dans une vraie partie contre l'ordinateur, qui attend sagement que tu aies fini.
const ETAPES = [["TIRE UN MISSILE", "émetteur en main, puis Soutiens : choisis une attaque et vise l'autre base"], ["ARRÊTE UN MISSILE", "il arrive ! quand l'écran le propose, accroupis-toi pour prendre la tourelle"], ["RÉPARE UN ÉTAGE", ""], ["VA AU TRAIN", "sors par l'ascenseur, et reste à moins de dix blocs de la locomotive"]];
export const guide = () => (jeu.b?.guide && jeu.b.guide.k < ETAPES.length ? jeu.b.guide : undefined);
function etape(B, G, p, F) {
  G.k++; G.t = B.ecoule; G.n = 0; if (G.k >= ETAPES.length) { B.guide = undefined; titre(p, "§l§aTU SAIS JOUER", "§7l'ordinateur se réveille : trouve ses trois organes", 90); own(p, "elimine"); dit("§a[GUIDE] §7La vraie partie commence. Trois endroits où être : au train, en défense, ou à la frappe."); toutPret(F); return; }
  titre(p, `§l§a${ETAPES[G.k][0]}`, `§7étape ${G.k + 1} sur ${ETAPES.length}`, 60); own(p, "menu_ok");
}
/** Chaque seconde ; vrai tant que l'ordinateur doit attendre */
export function guider(B) {
  const G = guide(); if (!G || B.phase !== "combat") return !!G; const e = B.eq.find((/** @type {any} */ q) => !q.ia), a = B.eq.find((/** @type {any} */ q) => q !== e), F = e && fort(e), H = a && fort(a), p = gens().find((q) => equipeDe(q.id) === e); if (!e || !F || !H || !p) return true; a.lieu = 2; a.lieuT = B.ecoule + 5; const age = B.ecoule - G.t;
  if (G.k === undefined || G.k < 0) { G.k = -1; if (B.ecoule > 5) etape(B, G, p, F); return true; } let but = ETAPES[G.k][1];
  if (G.k === 0) { if ((e.tirT ?? -1) >= G.t) { etape(B, G, p, F); return true; } }
  else if (G.k === 1) { const dim = monde(B.d); if (!G.n) { G.n = 1; a.lieu = 2; toutPret(H); quiet(() => lancerAssaut(fantome(H.o, H.on, dim, pt(H, 0, 4, 0)), H, F, { etage: 1, tra: 0, n: 1, leurres: false, roq: false })); } if (age > 34) { etape(B, G, p, F); return true; } }
  else if (G.k === 2) { if (!G.n) { G.n = 1; G.i = [5, 6, 7].find((i) => !etages(F)[i].p) ?? 5; endommager(F, G.i, 400, a.ids[0], "Exercice"); } but = `outil en main : borne bleue jusqu'à l'étage ${G.i + 1} (${nomEtage(F, G.i).toLowerCase()}), puis utilise l'outil sur l'équipement`; if (!etages(F)[G.i].p || age > 110) { if (etages(F)[G.i].p) hud(p, "§7On continue : tes équipiers finiront la réparation", 60); etape(B, G, p, F); return true; } }
  else if (G.k === 3 && B.tr?.qui === e.c && ++G.n > 4) { etape(B, G, p, F); return true; }
  if (age > 150) { hud(p, "§7On passe à la suite", 40); etape(B, G, p, F); return true; } if (B.ecoule % 3 === 0 && !occupe(p) && system.currentTick >= state(p).menu) hud(p, `§a§l${ETAPES[G.k][0]} §r§7${but}`, 62); return true;
}
