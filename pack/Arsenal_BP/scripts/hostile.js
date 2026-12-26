import { flat } from "./missiles.js";
import { friend } from "./radar.js";
import { fortOf } from "./forts.js";
import { equipeDe, jeu } from "./equipes.js";
import { PLANS } from "./plans.js";
import { passe } from "./partie.js";

// ===================== QUI EST DANGEREUX =====================
// Une seule règle pour la DCA, les Gatling, les lasers, les filets, le bouclier et les alarmes.
/** Base dont dépend une batterie ; une base se renvoie elle-même */
const maison = (o) => (PLANS[o.t] ? o : o.lot ? fortOf(o) : undefined);
/** Cet engin retombe-t-il chez o ? marge : blocs autour des murs */
const chez = (o, F, m, marge, seul) => flat(m.to, F ?? o) < (F ? PLANS[F.t].R + marge : seul);
/** o : batterie ou base ; m : engin en vol. Même un tir à soi est dangereux s'il retombe chez soi */
export function hostile(o, m) {
  if (m.essai) return false; // drones d'essai du filet : seul le filet les arrête
  if (passe(m)) return false;
  const F = maison(o);
  if (friend(o.o, m.oid)) return !m.fpv && !m.cam && m.plane !== "recon" && ((m.oid === o.o && !!o.all && flat(m.to, o) < 260) || chez(o, F, m, 12, 60));
  return !(jeu.b && F) || chez(o, F, m, 60, 90); // en bataille, chacun garde ses intercepteurs pour lui
}
/** Son propre tir qui revient sur soi */
export const retour = (o, m) => m.oid === o.o && hostile(o, m);
const VIVANT = /survival|adventure/i;
/** Un joueur que la base d'o doit repousser : ennemi, vivant, et qui joue vraiment la bataille */
export const intrusDe = (o, p) => !friend(o, p.id) && (!jeu.b || !!equipeDe(p.id)) && VIVANT.test(String(p.getGameMode()));
