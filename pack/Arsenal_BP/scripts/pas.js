import { EN } from "./langue.js";
import { system } from "@minecraft/server";
import { gens, giveItem, own, quiet, state } from "./main.js";
import { boucles } from "./erreurs.js";
import { paysDe, tir } from "./pays.js";
import { claims, enPartie } from "./territoire.js";
import { tousForts } from "./forts.js";
import { vehiculeDe } from "./vehicules.js";
import { absent } from "./corps.js";
// ===================== LES PREMIERS PAS =====================
// Cinq étapes, dans l'ordre, qui remplacent les longues explications : on apprend en faisant, et chaque étape donne de quoi réussir la suivante.
const boucle = boucles("pas"), CLE = "arsenal:pas", FINI = 99;
/** Ceux qui ont déjà tiré un missile depuis l'ouverture du monde @type {Set<string>} */
const tireurs = new Set(); { const avant = tir.objectif; tir.objectif = (o) => { avant(o); tireurs.add(o); }; }
/** titre, comment faire, réussite, cadeau pour la suite */
const ETAPES = () => /** @type {[string, string, (p: any) => boolean, [string, number][]][]} */ ([
  [EN ? "Found your country" : "Fonde ton pays", EN ? "type /pays, or sneak three times quickly" : "tape /pays, ou accroupis-toi trois fois vite", (p) => !!paysDe(p.id), []],
  [EN ? "Claim your land" : "Revendique ta terre", EN ? "/pays, then Claim here" : "/pays, puis Revendiquer ici", (p) => claims(paysDe(p.id)?.i ?? -1) > 0, [["arsenal:module_defense", 1]]],
  [EN ? "Build your base" : "Construis ta base", EN ? "take the Defense Module in hand and click the ground" : "prends le module de défense en main et clique sur le sol", (p) => tousForts().some((F) => F.ok && F.o === p.id), [["arsenal:lanceur", 1], ["arsenal:m_explosif", 2]]],
  [EN ? "Fire a missile" : "Tire un missile", EN ? "place the launcher, click it with a missile, then choose a target" : "pose la rampe, clique dessus avec un missile, puis choisis une cible", (p) => tireurs.has(p.id), [["arsenal:jeep", 1]]],
  [EN ? "Drive the jeep" : "Conduis la jeep", EN ? "place it on the ground and click it" : "pose-la au sol et clique dessus", (p) => !!vehiculeDe(p), [["arsenal:carburant", 8]]],
]);
const lire = (p) => Number(quiet(() => p.getDynamicProperty(CLE)) ?? 0), ecrire = (p, n) => quiet(() => p.setDynamicProperty(CLE, n));
/** L'étape en cours : numéro, total, titre, explication ; rien quand c'est terminé */
export function etape(p) { const n = lire(p), L = ETAPES(); return n >= L.length ? undefined : { n: n + 1, sur: L.length, t: L[n][0], d: L[n][1] }; }
export const passer = (p) => ecrire(p, FINI);
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[FIRST STEPS] §f" : "§6[PREMIERS PAS] §f") + t));
export const annoncer = (p) => { const e = etape(p); if (e) dire(p, `§e${e.n}/${e.sur}  ${e.t}§f : §7${e.d}`); };
boucle(() => {
  for (const p of gens()) {
    const n = lire(p), L = ETAPES(); if (n >= L.length || enPartie(p.id) || absent(p) || system.currentTick < state(p).menu || !quiet(() => L[n][2](p))) continue; ecrire(p, n + 1); own(p, "menu_ok"); for (const [id, q] of L[n][3]) quiet(() => giveItem(p, id, q));
    if (n + 1 < L.length) { dire(p, EN ? `§aDone: ${L[n][0]}.${L[n][3].length ? "§7 What you need next is in your inventory." : ""}` : `§aC'est fait : ${L[n][0].toLowerCase()}.${L[n][3].length ? "§7 Ce qu'il faut pour la suite est dans ton inventaire." : ""}`); annoncer(p); }
    else dire(p, EN ? "§aAll done. §7Next: /pays, Missions, to raid a camp or win an event." : "§aTout est fait. §7La suite : /pays, onglet Missions, pour piller un camp ou remporter un événement.");
  }
}, 40);
