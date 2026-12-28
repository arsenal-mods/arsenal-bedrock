import { EN, bilingue } from "./langue.js";
import { memeFaction } from "./factions.js";
import { memePays } from "./pays.js";
import { amis } from "./diplomatie.js";
// ===================== ÉQUIPES =====================
// Partagé par toutes les fonctions : qui est avec qui pendant une bataille.
/** @type {{ b: any, t: any }} b : bataille entre bases ; t : TNT Wars */
export const jeu = { b: undefined, t: undefined };
const COUL$ = () => ([{ n: (EN ? "Neutral" : "Neutre"), c: "§f", th: 2, rgb: { red: 0.9, green: 0.93, blue: 0.95 } }, { n: (EN ? "Blue" : "Bleu"), c: "§9", th: 2, rgb: { red: 0.3, green: 0.6, blue: 1 } }, { n: (EN ? "Red" : "Rouge"), c: "§c", th: 3, rgb: { red: 1, green: 0.28, blue: 0.24 } }, { n: (EN ? "Green" : "Vert"), c: "§a", th: 0, rgb: { red: 0.38, green: 0.9, blue: 0.45 } }, { n: (EN ? "Yellow" : "Jaune"), c: "§e", th: 1, rgb: { red: 1, green: 0.8, blue: 0.28 } }]);
export let COUL = COUL$(); bilingue(COUL$, () => COUL, (v) => { COUL = v; });
export const equipeDe = (id) => (jeu.b ? jeu.b.eq.find((/** @type {any} */ e) => e.ids.includes(id)) : undefined);
/** Vrai ou faux si les deux sont dans la bataille ; indéfini sinon */
export const equipeT = (id) => (jeu.t ? jeu.t.eq.find((/** @type {any} */ e) => e.ids.includes(id)) : undefined);
export function lies(a, b) { if (jeu.t) { const x = equipeT(a), y = equipeT(b); return x && y ? x === y : undefined; } if (!jeu.b) return undefined; const x = equipeDe(a), y = equipeDe(b); return x && y ? x === y : undefined; }
/** Même faction, hors partie : pendant une bataille, seules les équipes de la bataille comptent */
export const confrere = (a, b) => a === b || (memeFaction(a, b) && !equipeDe(a) && !equipeDe(b) && !equipeT(a) && !equipeT(b));
/** Même pays, pays allié ou colonie, hors partie : alliés, mais chaque faction commande ses propres bases */
export const compatriote = (a, b) => (memePays(a, b) || amis(a, b)) && !equipeDe(a) && !equipeDe(b) && !equipeT(a) && !equipeT(b);
/** Peut donner des ordres à ce qui appartient à o */
export const chef = (p, o) => o === p.id || (lies(o, p.id) ?? confrere(o, p.id)) === true;
/** Pendant la préparation ou une pause, personne n'attaque */
export const treve = () => !!jeu.b && (jeu.b.phase !== "combat" || !!jeu.b.pause);
/** Un drone caméra ne se fait repérer que de près, et jamais avant le combat */
export const discret = (/** @type {any} */ m, /** @type {any} */ b) => !!m.cam && (treve() || Math.hypot(m.pos.x - b.x, m.pos.z - b.z) > 60);
/** En bataille, l'automatique laisse passer plus de choses : un joueur au pupitre fait la différence */
export const GUERRE = { auto: 0.78, main: 1.35, gatling: 0.5 };
/** Palier des missiles : il monte avec le temps de combat. Hors bataille, tout est permis */
export const palier = () => { const B = jeu.b; if (!B) return 3; if (B.phase !== "combat") return 1; if (B.opts?.v === "ligne") return 3; if (B.pal) return B.pal; const [a, b] = B.seuils ?? [180, 420]; return (B.ecoule ?? 0) >= b ? 3 : (B.ecoule ?? 0) >= a ? 2 : 1; };
/** Mode « Ligne de feu » : train blindé, organes cachés, trois endroits où être */
export const enLigne = () => jeu.b?.opts?.v === "ligne";
export const enGuerre = () => jeu.b?.phase === "combat";
/** Réacteur mis à l'arrêt, en attente de la frappe ou de la destruction de l'antenne */
export const arrete = (/** @type {any} */ F) => !!jeu.b && ((jeu.b.final?.f === F.id && !(jeu.b.final.bar > 0)) || !!jeu.b.file?.some((/** @type {any} */ o) => o.f === F.id));
/** Tous ceux de l'équipe, présents dans le monde */
export const camarades = (id, joueurs) => joueurs.filter((/** @type {any} */ o) => o.id === id || lies(id, o.id));

/** Branchements posés par trois.js : ce que vaut un coup, et le retour en base */
export const regles = { blinde: /** @type {(F: any) => boolean} */ (() => false), facteur: /** @type {(F: any, qui: any) => number} */ (() => 1), entrer: /** @type {(p: any, e: any) => void} */ (() => {}) };
/** La base du joueur pendant la campagne : une seule règle à retenir, un étage marche ou ne marche pas. Ni feu qui ronge, ni gaz, ni fuite, ni câble coupé, ni virus à deviner */
export const simple = (F) => { const B = jeu.b; return !!B?.camp && !!F && B.eq[0]?.fort === F.id; };
