import { system } from "@minecraft/server";
import { quiet, sound } from "./main.js";
import { pt, vie } from "./forts.js";
import { REACTEUR, tour } from "./etages.js";
import { alim } from "./courant.js";
import { defcon } from "./defcon.js";
import { airDe } from "./air.js";
import { dedans, zones } from "./zones.js";

// ===================== ALARMES =====================
// Chaque danger a son signal, joué depuis le gyrophare de l'étage : on sait ce qui se passe sans lire. Aucune voix.
/** Du plus grave au moins grave. t : période en ticks ; s : [décalage, son, hauteur, force] ; g : couleur du gyrophare ; tous : dans toute la base, sinon à l'étage touché */
const SIGNAUX = /** @type {Record<string, { t: number, g: number, tous?: boolean, s: any[][] }>} */ ({
  fusion: { t: 40, g: 0, tous: true, s: [[0, "sirene", 1.12, 1], [0, "alerte_critique", 0.8, 0.8], [20, "alerte_critique", 1, 0.8], [30, "basse_lourd", 0.7, 1]] },
  coeur: { t: 60, g: 0, tous: true, s: [[0, "alerte_critique", 0.62, 0.8], [9, "alerte_critique", 0.62, 0.8], [30, "basse_lourd", 0.6, 0.8]] },
  incendie: { t: 44, g: 1, s: [[0, "klaxon", 1.45, 0.7], [7, "klaxon", 1.45, 0.7], [14, "klaxon", 1.45, 0.7]] },
  gaz: { t: 50, g: 1, s: [[0, "approche", 1.3, 0.6], [5, "approche", 1, 0.6], [22, "approche", 1.3, 0.6], [27, "approche", 1, 0.6]] },
  eau: { t: 80, g: 2, s: [[0, "corne", 0.62, 0.7], [26, "corne", 0.74, 0.6]] },
  intrus: { t: 52, g: 0, tous: true, s: [[0, "radar_alerte", 0.8, 0.7], [10, "radar_alerte", 1.1, 0.7], [20, "radar_alerte", 0.8, 0.7]] },
  attaque: { t: 120, g: 0, tous: true, s: [[0, "sirene", 0.92, 0.75]] },
  coupure: { t: 90, g: 1, s: [[0, "bip", 0.6, 0.7], [6, "bip", 0.5, 0.7]] },
});
const ORDRE = Object.keys(SIGNAUX);
/** Ce qui sonne à un étage en ce moment, ou undefined */
export function signal(F, L, i) {
  if (F.fus) return "fusion"; if (F.hp > 0 && F.hp <= 250) return "coeur"; if ((F.feu?.[i]?.v ?? 0) > 12) return "incendie"; const A = airDe(F); if ((A.g[i] ?? 0) > 14 || (A.r[i] ?? 0) > 30) return "gaz"; if ((F.ino?.[i] ?? 0) > 5 || F.fui?.[i]) return "eau";
  if (L.men && L.hot) return "intrus"; if (defcon(F) <= 2) return "attaque"; if (F.cab?.[i] || F.et?.[i]?.p) return "coupure"; return undefined;
}
/** Place du gyrophare d'un étage, sous le plafond */
const place = (F, i) => { const Z = zones(F)[i]; return tour(F) ? pt(F, 0, Z.s + Z.h + 0.98, i === REACTEUR ? -4 : 0) : i ? pt(F, 0, -10.02, 5) : pt(F, 0, -3.02, 0); };
/** Cinq fois par seconde au plus : gyrophares et sons, seulement là où il y a quelqu'un */
export function vivreAlarmes(F, L, dim, now, prop, set) {
  if (now % 4) return; const l = dedans(F), T = tour(F), J = (L.sig_ ??= {}), courant = alim(F, "lum") || (F.bat ?? 0) > 0;
  for (let i = T ? 0 : 1; i < zones(F).length; i++) {
    const k = "g" + i, pres = l.some((q) => Math.abs(q.i - i) < 2), s = pres && courant ? signal(F, L, i) : undefined;
    if (!s) { if (L.e?.[k]) { quiet(() => L.e[k].remove()); delete L.e[k]; delete L.p?.[k]; } if (J[i]) J[i] = undefined; continue; }
    const S = SIGNAUX[s], w = place(F, i); if (prop(F, L, dim, k, "arsenal:gyrophare", w)) set(L, k, "genre", S.g);
    if (F.sir === 0) continue; const o = J[i]?.s === s ? J[i] : (J[i] = { s, t: now }); if (now < o.t || !l.some((q) => q.i === i)) continue; o.t = now + S.t;
    for (const [d, n, h, v] of S.s) system.runTimeout(() => { if (signal(F, L, i) === s || d < 12) sound(dim, n, w, v * 1.4, h); }, d);
  }
}
/** Le plus grave des signaux de la base, pour la tablette */
export const pire = (F) => { const L = vie(F); if (!L) return undefined; return ORDRE.find((s) => zones(F).some((/** @type {any} */ _, /** @type {number} */ i) => signal(F, L, i) === s)); };
