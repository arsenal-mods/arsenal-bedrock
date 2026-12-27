import { boucles } from "./erreurs.js";
import { world, system, BlockPermutation } from "@minecraft/server";
import { gens, quiet, monde } from "./main.js";
import { at, cells, neuf, tousForts, vie } from "./forts.js";
import { tour } from "./etages.js";
import { flat } from "./missiles.js";
import { PLANS } from "./plans.js";
const boucle = boucles("habits");

// ===================== HABILLAGE =====================
// Quatre dessins pour les murs, les sols et les plafonds : une fois la base debout, on change le dessin de certains blocs selon leur place, sans rien poser d'autre.
const QUI = /^(panneau|dalle|plafond|soubassement|lisere|lisere_a|lisere_r|dalle_lum)$/, VARIE = /^(panneau|dalle|plafond|soubassement|lisere)$/;
/** Une ambiance par étage dans la tour de style Origine : acier clair, sable, clinique, anthracite */
const AMBIANCE = [0, 0, 2, 1, 3, 1, 0, 1, 2, 3, 2, 2];
/** Hasard fixe : la même place donne toujours le même dessin */
const de = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const theme = (F, id, y) => { if (F.th !== 0 || !tour(F) || id === "plafond" || y >= 0) return F.th; const e = PLANS[F.t].et; for (let i = 0; i < e.length; i++) if (y >= e[i].s) return AMBIANCE[i] ?? 0; return AMBIANCE[e.length - 1]; };
function dessin(id, l, y) {
  if (!VARIE.test(id)) return 0;
  const h = de(l.x, l.y, l.z), g = de(l.x >> 1, l.y, l.z >> 1);
  if (id === "panneau") return h < 0.66 ? 0 : h < 0.8 ? 1 : h < 0.91 ? 2 : 3;
  if (id === "dalle") return g > 0.93 ? 2 : g > 0.84 ? 1 : h > 0.88 ? 3 : 0;
  if (id === "plafond") return (l.z % 6 + 6) % 6 === 0 ? 1 : h > 0.8 ? 2 : 0;
  if (id === "soubassement") return ((l.x + l.z) % 3 + 3) % 3 === 0 ? 0 : 1;
  return Math.floor(-y / 6) & 3; // liseré : une couleur par étage
}
/** @type {Map<string, any[]>} */
const listes = new Map();
/** @returns {any[]} */
const liste = (F) => { let l = listes.get(F.t); if (!l) listes.set(F.t, (l = cells(F.t).filter((/** @type {any[]} */ q) => QUI.test(PLANS.LEG[q[3]]?.[0] ?? "")))); return l ?? []; };
/** @type {Map<string, any>} */
const perms = new Map();
const perm = (id, th, v) => { const k = id + th + v; let p = perms.get(k); if (!p) perms.set(k, (p = BlockPermutation.resolve("arsenal:" + id, /** @type {any} */ ({ "arsenal:theme": th, ...(VARIE.test(id) ? { "arsenal:var": v } : {}) })))); return p; };
boucle(() => {
  for (const F of tousForts()) {
    const L = vie(F); if (!F.ok || !L || !neuf(F) || (L.hab ?? 0) > system.currentTick) continue; const l = liste(F); if (!l.length || !gens().some((p) => p.dimension.id === F.d && flat(p.location, F) < 60)) continue;
    const dim = monde(F.d); let n = 34; L.hi ??= 0; while (n-- > 0 && L.hi < l.length) { const [x, y, z, c] = l[L.hi++], w = at(F, x, y, z), id = PLANS.LEG[c][0], v = dessin(id, w, y), th = theme(F, id, y); if (!v && th === F.th) { n += 0.7; continue; } const b = quiet(() => dim.getBlock(w)); if (!b) { L.hi--; return; }
      if (quiet(() => b.typeId) !== "arsenal:" + id) continue; const o = quiet(() => b.permutation), q = perm(id, th, v); if (o && o !== q && (o.getState(/** @type {any} */ ("arsenal:theme")) !== th || (VARIE.test(id) && o.getState(/** @type {any} */ ("arsenal:var")) !== v))) quiet(() => b.setPermutation(q)); }
    if (L.hi >= l.length) { L.hi = 0; L.hab = system.currentTick + 6000; } return;
  }
}, 2);
