import { EN } from "./langue.js";
import { page } from "./ecrans_pays.js";
import { own } from "./main.js";
import { montant } from "./banque.js";
import * as OB from "./objectifs.js";
import { BAREME, finSemaine, podium, points, PRIMES } from "./semaine.js";
import { allerCamp, allerEvenement, arreterGuide, campProche, evenementEnCours, guide_ } from "./aventure.js";
import { nomColore } from "./factions.js";
import { MONDE } from "./territoire.js";
// ===================== MENU : MISSIONS =====================
// Tout ce qu'on peut faire maintenant, au même endroit, avec la distance et un guide.
const P1 = page("objectifs");
export async function missionsMenu(p, P, back = undefined) {
  const O = OB.objectifs(P), t = OB.finDuJour(), l = [], ici = () => missionsMenu(p, P, back), loin = (o) => Math.round(Math.hypot(o.x - p.location.x, o.z - p.location.z)), E = evenementEnCours(), C = campProche(p), S = podium(), r = S.indexOf(P);
  if (guide_(p)) l.push([EN ? "Stop the guide" : "Arrêter le guide", guide_(p).n, () => { arreterGuide(p); own(p, "clic"); return ici(); }, "sortir"]);
  if (E && p.dimension.id === MONDE) l.push([`§l§6${E.n}`, EN ? `${loin(E)} m away, ${E.reste} min left: guide me` : `à ${loin(E)} m, encore ${E.reste} min : m'y guider`, () => { allerEvenement(p); }, "objectifs"]);
  if (C) l.push([EN ? "§lNearest enemy camp" : "§lCamp ennemi le plus proche", EN ? `${loin(C)} m away: guide me` : `à ${loin(C)} m : m'y guider`, () => { allerCamp(p); }, "guerre"]);
  l.push([EN ? "Weekly ranking" : "Classement de la semaine", points(P) ? (EN ? `${points(P)} points, place ${r + 1} of ${S.length}` : `${points(P)} points, place ${r + 1} sur ${S.length}`) : (EN ? "no points yet" : "pas encore de points"), () => semaineMenu(p, P, ici), "classement"]);
  return P1(p, "Missions", EN ? `§7Three objectives a day. New ones in §f${t > 90 ? Math.round(t / 60) + " h" : t + " min"}§7. All three done: half as much again.` : `§7Trois objectifs par jour. Les prochains dans §f${t > 90 ? Math.round(t / 60) + " h" : t + " min"}§7. Les trois réussis : moitié en plus.`, l, back, { jauges: O.map((o) => [`${o.ok ? "§a" : "§f"}${OB.texte(o)}  §7${Math.floor(o.f)}/${o.n}  §6${montant(o.or)}`, o.f / o.n, ici, "v"]) });
}
function semaineMenu(p, P, back) {
  const S = podium(), j = finSemaine();
  return P1(p, EN ? "This week" : "Cette semaine", (S.length ? S.slice(0, 8).map((Q, i) => `§6${i + 1}. ${nomColore(Q)} §f${points(Q)}${i < 3 ? `  §8${montant(PRIMES[i])}` : ""}`).join("\n") : (EN ? "§7No country has scored yet this week." : "§7Aucun pays n'a encore marqué cette semaine.")) + "\n\n§7" + BAREME().map(([, n, t]) => `${t} §f+${n}§7`).join(", ") + (EN ? `\n§8Paid on Monday, in ${j} day${j > 1 ? "s" : ""}` : `\n§8Versé lundi, dans ${j} jour${j > 1 ? "s" : ""}`), [], back);
}
