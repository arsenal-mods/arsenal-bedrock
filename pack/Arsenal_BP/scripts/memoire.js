import { world } from "@minecraft/server";
import { noter } from "./erreurs.js";
// ===================== SAUVEGARDES DU MONDE =====================
// Minecraft refuse une valeur de plus de 32 767 caractères : tout ce qui peut grossir passe par ici et se range en morceaux.
const PART = 10000; // un caractère peut prendre trois octets
/** Dernier texte écrit pour chaque morceau : ce qui n'a pas changé n'est pas réécrit
 * @type {Map<string, string>} */
const ecrits = new Map();
const ecrire = (k, v) => { if (v !== undefined && ecrits.get(k) === v) return; world.setDynamicProperty(k, v); if (v === undefined) ecrits.delete(k); else ecrits.set(k, v); };
/** Morceaux des versions d'avant la 55 : même nom suivi d'un chiffre */
const morceau = (cle, i) => (i ? cle + "#" + i : cle);
/** @param {string} cle @param {string | undefined} txt */
export function garderMonde(cle, txt) {
  try {
    const avant = Number(world.getDynamicProperty(cle + "_n") ?? 1), n = txt === undefined ? 0 : Math.max(1, Math.ceil(txt.length / PART));
    for (let i = 0; i < n; i++) ecrire(morceau(cle, i), /** @type {string} */ (txt).slice(i * PART, (i + 1) * PART));
    world.setDynamicProperty(cle + "_n", n > 1 ? n : undefined);
    for (let i = n; i < avant; i++) ecrire(morceau(cle, i), undefined);
    if (!n) ecrire(cle, undefined);
    for (let i = 1; i < avant; i++) if (world.getDynamicProperty(cle + i) !== undefined) world.setDynamicProperty(cle + i, undefined);
    return true;
  } catch (e) { noter(e, "sauvegarde " + cle); return false; }
}
/** @param {string} cle @returns {string | undefined} */
export function lireMonde(cle) {
  const n = Number(world.getDynamicProperty(cle + "_n") ?? 1); let t = "";
  for (let i = 0; i < n; i++) { const v = world.getDynamicProperty(morceau(cle, i)) ?? (i ? world.getDynamicProperty(cle + i) : undefined); if (typeof v !== "string") { if (!i) return undefined; noter(new Error("morceau " + i + " absent"), "sauvegarde " + cle); return undefined; } t += v; }
  return t;
}
