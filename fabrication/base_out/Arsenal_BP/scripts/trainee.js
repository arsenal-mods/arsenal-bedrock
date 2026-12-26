import { system } from "@minecraft/server";
import { fx, len, sub, world_ } from "./main.js";

// ===================== TRAÎNÉES D'UNE MINUTE =====================
// La fumée est posée par segments qui se touchent : aucun trou, même quand l'engin va vite. Elle s'élargit, dérive et s'efface au bout d'une minute.
const VIE = [60, 25, 8], MAX = 7600;
/** @type {{ t: number, n: number }[]} */
let posees = [];
let total = 0;
/** Vent d'altitude, le même pour toutes les fumées */
export function vent() { const t = system.currentTick * 0.0005; return { x: Math.cos(t) * 1.5, y: 0, z: Math.sin(t * 1.37) * 1.5 }; }
/** Bouffées visibles en ce moment */
export const bouffees = () => total;
/** m : pos et dim ; type : trainee, trainee_fine ou trainee_noire ; vie : part de la minute ; fin : pose le dernier bout même s'il est court */
export function trainer(m, type = "trainee", pas = 8, vie = 1, fin = false, gros = 1) {
  if (!m.pos) return; if (m.far) { m.tp = undefined; return; } if (!m.tp) { m.tp = m.pos; return; }
  const seg = sub(m.pos, m.tp), d = len(seg); if (d > 60) { m.tp = m.pos; return; } if (d < (fin ? 0.6 : (m.age ?? 99) < 46 ? 3 : pas)) return;
  const now = system.currentTick, duree = VIE[Number(world_("trainees")) || 0] * vie, plein = total > MAX * 0.6 ? 1 - Math.min(0.5, (total - MAX * 0.6) / MAX) : 1, k = plein * (0.5 + Number(world_("effets")) / 200), n = Math.max(2, Math.ceil((d / (type === "trainee_fine" ? 0.75 : 1.1)) * k));
  fx(m.dim, type, m.tp, { seg, n, duree, vent: vent(), gros: gros * (k < 0.95 ? 1.12 + (1 - k) * 0.5 : 1) }); m.tp = m.pos;
  posees.push({ t: now + duree * 20, n }); total += n;
}
/** Dernier morceau, au moment de l'impact ou de l'interception */
export const achever = (m, type, vie = 1) => trainer(m, type, 0, vie, true);
system.runInterval(() => { const now = system.currentTick; if (posees.length) { posees = posees.filter((o) => { if (o.t > now) return true; total -= o.n; return false; }); if (!posees.length) total = 0; } }, 20);
