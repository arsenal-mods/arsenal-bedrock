import { EN } from "./langue.js";
import { world } from "@minecraft/server";
import { quiet } from "./main.js";
import { consigner, garderPays, tousPays } from "./pays.js";
import { banque, montant } from "./banque.js";
import { crier } from "./assaut_pays.js";
import { nomColore } from "./factions.js";
import { boucles } from "./erreurs.js";
// ===================== CLASSEMENT DE LA SEMAINE =====================
// Chaque pays marque des points pour ce qu'il fait vraiment : camps, événements, objectifs, assauts. Le lundi, les trois premiers sont payés et tout repart de zéro.
const boucle = boucles("semaine"), CLE = "arsenal:semaine", JOUR = 86400000;
export const PRIMES = [5000, 3000, 1500];
/** Points par action, et le texte montré dans le menu */
export const BAREME = () => /** @type {[string, number, string][]} */ ([["assaut", 10, EN ? "assault won" : "assaut gagné"], ["evenement", 4, EN ? "event won" : "événement remporté"], ["camp", 3, EN ? "camp captured" : "camp pris"], ["objectif", 2, EN ? "daily objective" : "objectif du jour"]]);
/** Numéro de la semaine, du lundi au dimanche, à l'heure du joueur */
const semaine = () => { const t = Date.now() - new Date().getTimezoneOffset() * 60000; return Math.floor((t / JOUR + 3) / 7); };
export const finSemaine = () => { const t = Date.now() - new Date().getTimezoneOffset() * 60000; return Math.ceil((semaine() + 1) * 7 - 3 - t / JOUR); };
export const points = (P) => (P?.sm?.s === semaine() ? P.sm.n : 0);
export const podium = () => [...tousPays()].filter((P) => points(P) > 0).sort((a, b) => points(b) - points(a));
export function marquer(P, k) { const n = BAREME().find((q) => q[0] === k)?.[1] ?? 0; if (!P || !n) return; solder(); P.sm = { s: semaine(), n: points(P) + n }; garderPays(); }
/** Un changement de semaine : on paie le podium de la précédente */
export function solder() {
  const s = semaine(), avant = Number(quiet(() => world.getDynamicProperty(CLE)) ?? s); if (avant === s) { if (quiet(() => world.getDynamicProperty(CLE)) === undefined) quiet(() => world.setDynamicProperty(CLE, s)); return; } quiet(() => world.setDynamicProperty(CLE, s));
  const L = /** @type {any[]} */ ([...tousPays()]).filter((P) => P.sm?.s === avant && P.sm.n > 0).sort((a, b) => b.sm.n - a.sm.n); if (!L.length) return;
  L.slice(0, 3).forEach((P, i) => { P.or = banque(P) + PRIMES[i]; consigner(P, "semaine", i + 1, PRIMES[i]); }); garderPays();
  crier(tousPays().map((P) => P.i), (EN ? "§6Weekly ranking: §f" : "§6Classement de la semaine : §f") + L.slice(0, 3).map((P, i) => `${i + 1}. ${nomColore(P)} §e+${montant(PRIMES[i])}`).join("§f, "));
}
boucle(solder, 600);
