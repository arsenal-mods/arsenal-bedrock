import { EN, bilingue } from "./langue.js";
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
const ETAPES$ = () => ([[(EN ? "FIRE A MISSILE" : "TIRE UN MISSILE"), (EN ? "Command Radio in hand, then Support: choose an attack and aim at the other base" : "émetteur en main, puis Soutiens : choisis une attaque et vise l'autre base")], [(EN ? "STOP A MISSILE" : "ARRÊTE UN MISSILE"), (EN ? "here it comes! when the screen offers it, sneak to take the turret" : "il arrive ! quand l'écran le propose, accroupis-toi pour prendre la tourelle")], [(EN ? "REPAIR A FLOOR" : "RÉPARE UN ÉTAGE"), ""], [(EN ? "GO TO THE TRAIN" : "VA AU TRAIN"), (EN ? "leave by the elevator, and stay within ten blocks of the locomotive" : "sors par l'ascenseur, et reste à moins de dix blocs de la locomotive")]]);
let ETAPES = ETAPES$(); bilingue(ETAPES$, () => ETAPES, (v) => { ETAPES = v; });
export const guide = () => (jeu.b?.guide && jeu.b.guide.k < ETAPES.length ? jeu.b.guide : undefined);
function etape(B, G, p, F) {
  G.k++; G.t = B.ecoule; G.n = 0; if (G.k >= ETAPES.length) { B.guide = undefined; titre(p, (EN ? "§l§aYOU KNOW HOW TO PLAY" : "§l§aTU SAIS JOUER"), (EN ? "§7the computer wakes up: find its three organs" : "§7l'ordinateur se réveille : trouve ses trois organes"), 90); own(p, "elimine"); dit((EN ? "§a[GUIDE] §7The real match begins. Three places to be: at the train, on defense, or striking." : "§a[GUIDE] §7La vraie partie commence. Trois endroits où être : au train, en défense, ou à la frappe.")); toutPret(F); return; }
  titre(p, `§l§a${ETAPES[G.k][0]}`, (EN ? `§7step ${G.k + 1} of ${ETAPES.length}` : `§7étape ${G.k + 1} sur ${ETAPES.length}`), 60); own(p, "menu_ok");
}
/** Chaque seconde ; vrai tant que l'ordinateur doit attendre */
export function guider(B) {
  const G = guide(); if (!G || B.phase !== "combat") return !!G; const e = B.eq.find((/** @type {any} */ q) => !q.ia), a = B.eq.find((/** @type {any} */ q) => q !== e), F = e && fort(e), H = a && fort(a), p = gens().find((q) => equipeDe(q.id) === e); if (!e || !F || !H || !p) return true; a.lieu = 2; a.lieuT = B.ecoule + 5; const age = B.ecoule - G.t;
  if (G.k === undefined || G.k < 0) { G.k = -1; if (B.ecoule > 5) etape(B, G, p, F); return true; } let but = ETAPES[G.k][1];
  if (G.k === 0) { if ((e.tirT ?? -1) >= G.t) { etape(B, G, p, F); return true; } }
  else if (G.k === 1) { const dim = monde(B.d); if (!G.n) { G.n = 1; a.lieu = 2; toutPret(H); quiet(() => lancerAssaut(fantome(H.o, H.on, dim, pt(H, 0, 4, 0)), H, F, { etage: 1, tra: 0, n: 1, leurres: false, roq: false })); } if (age > 34) { etape(B, G, p, F); return true; } }
  else if (G.k === 2) { if (!G.n) { G.n = 1; G.i = [5, 6, 7].find((i) => !etages(F)[i].p) ?? 5; endommager(F, G.i, 400, a.ids[0], (EN ? "Practice" : "Exercice")); } but = (EN ? `tool in hand: blue pad to floor ${G.i + 1} (${nomEtage(F, G.i).toLowerCase()}), then use the tool on the machine` : `outil en main : borne bleue jusqu'à l'étage ${G.i + 1} (${nomEtage(F, G.i).toLowerCase()}), puis utilise l'outil sur l'équipement`); if (!etages(F)[G.i].p || age > 110) { if (etages(F)[G.i].p) hud(p, (EN ? "§7Let's move on: your crew will finish the repair" : "§7On continue : tes équipiers finiront la réparation"), 60); etape(B, G, p, F); return true; } }
  else if (G.k === 3 && B.tr?.qui === e.c && ++G.n > 4) { etape(B, G, p, F); return true; }
  if (age > 150) { hud(p, (EN ? "§7On to the next one" : "§7On passe à la suite"), 40); etape(B, G, p, F); return true; } if (B.ecoule % 3 === 0 && !occupe(p) && system.currentTick >= state(p).menu) hud(p, `§a§l${ETAPES[G.k][0]} §r§7${but}`, 62); return true;
}
