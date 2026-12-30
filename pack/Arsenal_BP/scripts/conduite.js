/*!
MIT License

Copyright (c) 2026 Yasuyuki Takeo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// ===================== CONDUITE =====================
// Le mouvement des véhicules, battement par battement. Adapté de « Yasuflatland Ride » (https://github.com/yasuflatland-lf/yasuflatland-ride-minecraft),
// Copyright (c) 2026 Yasuyuki Takeo, licence MIT, reproduite dans CREDITS.md. Le sol et l'air freinent ce que le script pousse : on mesure ce
// freinage d'un battement à l'autre et on le compense, axe par axe, pour ne pas le confondre avec un mur.
const FROT = 0.69, FROT_MIN = 0.2, LISSE = 0.2, AIR = 0.91, AIR_HAUT = 0.98, AXE_MIN = 0.03, MUR = 0.15, GLISSE_MUR = 0.05;
export const PAS = { un: 0.45, deux: 0.75, battements: 10, vmin: 0.15 };
const borne = (x, a, b) => Math.max(a, Math.min(b, x)), dot = (a, b) => a.x * b.x + a.z * b.z;
export const tourner = (y) => ((((y + 180) % 360) + 360) % 360) - 180;
export const avant = (yaw) => ({ x: -Math.sin((yaw * Math.PI) / 180), z: Math.cos((yaw * Math.PI) / 180) });
/** speed vitesse voulue (blocs par battement), voulu : ce qu'on a donné au battement d'avant, frot : le freinage mesuré, saut : battements restants après une marche */
export const depart = (yaw) => /** @type {any} */ ({ speed: 0, yaw: tourner(yaw), frot: undefined, voulu: undefined, saut: 0, choc: 0 });

/** Accélérer, freiner, reculer, ou se laisser aller */
function vitesse(s, gaz, L) {
  if (gaz > 0) s = s < 0 ? Math.min(0, s + Math.max(L.libre, L.frein * gaz)) : s + L.accel * gaz * (1 - 0.55 * Math.max(0, s) / L.max);
  else if (gaz < 0) s = s > 0 ? Math.max(0, s + Math.min(-L.libre, L.frein * gaz)) : s + L.accelArriere * gaz;
  else s -= Math.sign(s) * Math.min(Math.abs(s), L.libre);
  return borne(s, -L.arriere, L.max);
}
/** Un mur annule la vitesse sur son axe ; un sol mou freine les deux axes pareil */
function murs(v, w, garde, sol) {
  const r = (a, b) => (Math.abs(b) > AXE_MIN ? a / b : undefined), rx = r(v.x, w.x), rz = r(v.z, w.z);
  const mur = (a, b) => a !== undefined && (sol ? a < MUR || (a < garde && b !== undefined && b >= garde && b - a > 1e-6 * b) : a < garde);
  return { x: mur(rx, rz), z: mur(rz, rx) };
}
/** Ce qu'il reste de vitesse : tout le long du mur, rien vers lui */
function apresMur(s, v, f, m) {
  const g = Math.sign(s); if (!g) return 0; let k = Math.max(0, g * dot(v, f));
  if (m.x !== m.z) { const ff = m.x ? f.z : f.x, vf = m.x ? v.z : v.x; if (Math.abs(ff) >= GLISSE_MUR && Math.sign(vf) === Math.sign(ff) * g) k = Math.abs(vf) / Math.abs(ff); }
  return g * Math.min(Math.abs(s), k);
}
/** La vitesse visée : droit devant, avec une part de ce qui glissait de côté */
function cible(f, s, v, cote, max) {
  const l = dot(v, f), x = f.x * s + (v.x - f.x * l) * cote, z = f.z * s + (v.z - f.z * l) * cote, n = Math.hypot(x, z); return n > max && n > 0 ? { x: (x * max) / n, z: (z * max) / n } : { x, z };
}
/** Au sol. e : état, q : { gaz, virage, main }, v : vitesse lue dans le jeu. Rend la poussée à donner */
export function rouler(e, q, v, auSol, marche, L) {
  let s = vitesse(e.speed, q.gaz, L), mur = false; e.choc = 0; e.yaw = tourner(e.yaw + q.virage * Math.min(1, Math.abs(s) / L.plein) * Math.sign(s)); const f = avant(e.yaw);
  if (e.voulu && auSol) {
    const m = murs(v, e.voulu, (e.frot ?? FROT) * 0.5, true); mur = m.x || m.z;
    if (mur) { const n = apresMur(s, v, f, m); e.choc = Math.abs(s) - Math.abs(n); s = n; } else { const n2 = dot(e.voulu, e.voulu); if (n2 > 0.0025) { const r = borne(dot(v, e.voulu) / n2, FROT_MIN, 1); e.frot = e.frot === undefined ? r : e.frot * (1 - LISSE) + r * LISSE; } }
  }
  // en l'air contre un mur : tout s'est arrêté d'un coup
  if (!auSol && !e.saut && Math.abs(s) > 0.2 && Math.hypot(v.x, v.z) < 0.02) { e.choc = Math.abs(s); s = 0; mur = true; }
  const fr = auSol ? e.frot ?? FROT : AIR; let haut = 0; const h = q.gaz > 0 && s >= 0 && auSol ? marche(f, s) : 0; if (h) { haut = h === 2 ? PAS.deux : PAS.un; s = Math.max(s, PAS.vmin); e.saut = PAS.battements; e.choc = 0; }
  const saute = e.saut > 0; if (saute) e.saut--; const c = cible(f, s, v, saute || mur ? 0 : 1 - (q.main ? L.mainAdherence : L.adherence), L.max), d = { x: c.x / fr, z: c.z / fr }, k = auSol || saute ? 1 : 0.2;
  e.speed = s; e.voulu = auSol ? d : undefined; return { x: (d.x - v.x) * k, y: haut, z: (d.z - v.z) * k };
}
/** En l'air, sans pesanteur : le freinage est connu. L'appareil tourne même à l'arrêt. vy : vitesse verticale visée */
export function voler(e, q, v, vy, L) {
  let s = vitesse(e.speed, q.gaz, L), mur = false; e.choc = 0; e.yaw = tourner(e.yaw + q.virage); const f = avant(e.yaw);
  if (e.voulu) { const m = murs(v, e.voulu, AIR * 0.5, false); mur = m.x || m.z; if (mur) { const n = apresMur(s, v, f, m); e.choc = Math.abs(s) - Math.abs(n); s = n; } }
  const c = cible(f, s, v, mur ? 0 : 1 - L.adherence, L.max), d = { x: c.x / AIR, z: c.z / AIR }; e.speed = s; e.voulu = d; return { x: d.x - v.x, y: vy / AIR_HAUT - v.y, z: d.z - v.z };
}
/** Hauteur de la marche devant : 0 rien ou un mur, 1 ou 2 blocs. plein(devant, côté, hauteur) */
export function hauteurMarche(plein, s, C) {
  if (plein(0, 0, Math.ceil(C.haut) + 0.5)) return 0; const n = Math.ceil(C.haut), fin = C.avant + s * 4 + 0.3 + 1e-9;
  for (let d = C.avant + 0.1; d <= fin; d += 0.25) {
    let h = 0; for (const c of [0, -C.cote, C.cote]) { if (!plein(d, c, 0.5)) continue; const k = plein(d, c, 1.5) ? 2 : 1; for (let i = 0; i < n; i++) if (plein(d, c, k + i + 0.5)) return 0; h = Math.max(h, k); } if (h) return h;
  }
  return 0;
}
/** Le stick, avec ses pièges : un pouce posé un peu de travers ne doit pas faire reculer */
export function stick(mv) {
  const x = borne(mv.x, -1, 1), y = mv.y, ax = Math.abs(x), ay = Math.abs(y); if (ax > 0.1 && ay <= ax * 0.364) return { gaz: 0, virage: -x, cote: true };
  return { gaz: ay <= 0.1 ? 0 : Math.sign(y) * Math.min(1, ay / 0.6), virage: ax <= 0.1 ? 0 : -x, cote: false };
}
