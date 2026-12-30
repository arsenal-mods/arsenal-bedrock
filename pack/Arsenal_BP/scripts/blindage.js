import { quiet, fx, sound, destruction } from "./main.js";
import { fortEn } from "./forts.js";

// ===================== BLINDAGE DES BASES =====================
// L'ardoise renforcée du toit et des planchers résiste à toutes les explosions du jeu.
// Seuls les engins perforants ou très puissants l'ouvrent : ici, le rayon du trou selon l'engin.
const X = "minecraft:reinforced_deepslate";
const PERCE = /** @type {Record<string, number>} */ ({ 5: 3.4, 7: 3.6, 8: 9, 9: 3, 11: 3.4, 12: 4, 13: 2.6, 14: 3.2, 15: 3.4, 16: 4.8, 17: 2.4, 18: 3.6, 19: 4.4, 20: 2.6, 21: 2.8, 22: 3.4, 23: 3, 24: 2.8, 25: 3.6, 30: 6, orb: 5.5 });
/** Rayon ouvert par cet engin, 0 s'il ne perce pas ; une ogive lourde perce toujours */
export const perforant = (type, m) => PERCE[type] ?? (m?.og ? 3 : m?.perce ?? 0);
/** Ouvre le blindage autour d'un impact */
export function fendre(dim, at, r) {
  if (!r || !destruction() || !fortEn(dim.id, { x: at.x, y: Math.min(at.y, at.y - 1), z: at.z }, 4)) return 0;
  const R = Math.ceil(r), X0 = Math.floor(at.x), Y0 = Math.floor(at.y), Z0 = Math.floor(at.z); let n = 0;
  for (let y = R; y >= -R - 2; y--) for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
    if (Math.hypot(x, Math.max(0, Math.abs(y) - 2), z) + Math.random() * 0.8 > r) continue;
    const b = quiet(() => dim.getBlock({ x: X0 + x, y: Y0 + y, z: Z0 + z })); if (!b || quiet(() => b.typeId) !== X) continue;
    quiet(() => b.setType("minecraft:air")); if (n++ % 5 === 0) { const c = { x: X0 + x + 0.5, y: Y0 + y + 0.5, z: Z0 + z + 0.5 }; fx(dim, "etincelles", c, { direction: { x: Math.random() - 0.5, y: 0.9, z: Math.random() - 0.5 } }); fx(dim, "exp_poussiere", c, { taille: 0.6 }); }
  }
  if (n) sound(dim, "impact_metal", at, 4, 0.5);
  return n;
}
