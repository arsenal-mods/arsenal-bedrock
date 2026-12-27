import { boucles } from "./erreurs.js";
import { system } from "@minecraft/server";
import { fx, len, sub, world_ } from "./main.js";
const boucle = boucles("trainee");

// ===================== TRAÎNÉE DES MISSILES : QUINZE SECONDES =====================
// La fumée est posée par segments qui se touchent : aucun trou, même quand l'engin va vite. Elle s'élargit, dérive un peu, puis s'efface.
// Les épaves et les explosions, elles, ne fument toujours pas.
const VIE = 15, MAX = 5000;
/** @type {{ t: number, n: number }[]} */
let posees = [];
let total = 0;
/** Vent d'altitude, le même pour toutes les traînées */
export function vent() { const t = system.currentTick * 0.0005; return { x: Math.cos(t) * 1.5, y: 0, z: Math.sin(t * 1.37) * 1.5 }; }
/** Bouffées visibles en ce moment */
export const bouffees = () => total;
/** m : pos et dim ; type : trainee ou trainee_fine ; pas : longueur d'un segment ; vie : part des quinze secondes ; fin : pose le dernier bout même court */
export function trainer(m, type = "trainee", pas = 8, vie = 1, fin = false, gros = 1) {
  if (!m.pos) return; if (m.far) { m.tp = undefined; return; }
  if (!fin && (m.age ?? 0) % 3 === 0) fx(m.dim, "comete", m.pos, { taille: gros });
  if (type === "trainee_noire") return; if (!m.tp) { m.tp = m.pos; return; }
  const seg = sub(m.pos, m.tp), d = len(seg); if (d > 60) { m.tp = m.pos; return; } if (d < (fin ? 0.6 : (m.age ?? 99) < 60 ? (m.prof ? 1.6 : 3) : pas)) return;
  // beaucoup de missiles à la fois : moins de bouffées, mais plus larges, pour que ça reste fluide
  const now = system.currentTick, duree = VIE * Math.max(0.8, vie), plein = total > MAX * 0.4 ? Math.max(0.16, 1 - (total - MAX * 0.4) / (MAX * 0.6)) : 1, k = plein * (0.5 + Number(world_("effets")) / 200), n = Math.max(2, Math.ceil((d / (type === "trainee_fine" ? 0.85 : 1.2)) * k));
  fx(m.dim, type, m.tp, { seg, n, duree, vent: vent(), gros: gros * (k < 0.95 ? 1.1 + (1 - k) * 0.55 : 1) }); m.tp = m.pos;
  posees.push({ t: now + duree * 20, n }); total += n;
}
/** Dernier morceau, au moment de l'impact ou de l'interception */
export const achever = (m, type = "trainee", vie = 1) => trainer(m, type, 0, vie, true);
boucle(() => { const now = system.currentTick; if (posees.length) { posees = posees.filter((o) => { if (o.t > now) return true; total -= o.n; return false; }); if (!posees.length) total = 0; } }, 20);
