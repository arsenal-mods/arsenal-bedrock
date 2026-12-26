import { system, world } from "@minecraft/server";
// ===================== FRANÇAIS / ENGLISH =====================
// Chaque texte est écrit dans les deux langues, à l'endroit où il sert : EN ? "english" : "français".
// Les tables de textes, elles, sont calculées au chargement : bilingue() les remet dans la bonne langue sans recharger le monde.
export let EN = false;
export const VERSION = 54;
/** @type {any[]} */
const tables = [];
/** @param {() => any} calcul @param {() => any} lire @param {(v: any) => void} ecrire */
export function bilingue(calcul, lire, ecrire) { tables.push([calcul, lire, ecrire]); }

/** Remplace dans la table en service les seuls textes qui n'ont pas changé depuis le chargement */
function passer(ici, avant, apres, vus) {
  if (avant === apres) return ici;
  if (typeof apres === "string") return ici === avant ? apres : ici;
  if (apres instanceof RegExp) return apres;
  if (!ici || typeof ici !== "object" || !avant || !apres || typeof apres !== "object" || vus.has(ici)) return ici;
  vus.add(ici);
  for (const k of Object.keys(apres)) { const v = passer(ici[k], avant[k], apres[k], vus); if (v !== ici[k]) ici[k] = v; }
  return ici;
}
/** Ce qui porte un nom enregistré se renomme ici après un changement de langue */
/** @type {(() => void)[]} */
const apresChoix = [];
export const renommer = (f) => { apresChoix.push(f); };
/** @param {boolean} en */
export function parler(en) {
  if (en === EN) return;
  const avant = tables.map((t) => t[0]()); EN = en;
  const vus = new Set();
  tables.forEach(([calcul, lire, ecrire], i) => { const a = lire(), b = passer(a, avant[i], calcul(), vus); if (b !== a) ecrire(b); });
  for (const f of apresChoix) f();
  for (const d of ["overworld", "nether", "the_end"]) try { for (const e of world.getDimension(d).getEntities({ families: ["arsenal"] })) regler(e); } catch { /* dimension pas encore chargée */ }
}

// ---------- choix du monde
const CLE = "arsenal:langue";
/** Langue choisie dans ce monde, ou undefined si personne n'a encore choisi */
export const choisie = () => { const v = world.getDynamicProperty(CLE); return v === "en" || v === "fr" ? v : undefined; };
export function choisir(en) { world.setDynamicProperty(CLE, en ? "en" : "fr"); parler(en); }
/** Langue du jeu d'un joueur : sert de proposition tant que rien n'est choisi */
export const parle = (p) => { try { return !/^fr/i.test(p.clientSystemInfo?.locale ?? "fr"); } catch { return false; } };

// ---------- écrans peints de la salle de contrôle
const ECRANS = new Set(["ecran_radar", "radar_mural", "ecran_etat", "etat_vif", "panneau_dc", "panneau_def", "panneau_eau", "cadre_vif"].map((k) => "arsenal:" + k));
function regler(e) { try { if (e.isValid && ECRANS.has(e.typeId) && e.getProperty("arsenal:lg") !== (EN ? 1 : 0)) e.setProperty("arsenal:lg", EN ? 1 : 0); } catch { /* retiré entre-temps */ } }
world.afterEvents.entitySpawn.subscribe(({ entity }) => regler(entity));
world.afterEvents.entityLoad.subscribe(({ entity }) => regler(entity));

// ---------- version du monde
/** Dernière version du mod qui a ouvert ce monde : undefined si le monde est neuf, 0 si elle est antérieure à la 54 */
export let venait;
system.run(() => {
  try {
    const v = world.getDynamicProperty("arsenal:mod");
    venait = typeof v === "number" ? v : world.getDynamicPropertyIds().some((k) => k.startsWith("arsenal:") && k !== CLE) ? 0 : undefined;
    if (venait === undefined || venait < VERSION) world.setDynamicProperty("arsenal:mod", VERSION);
    parler(choisie() === "en");
  } catch (e) { console.warn("[Arsenal] langue : " + e); }
});
