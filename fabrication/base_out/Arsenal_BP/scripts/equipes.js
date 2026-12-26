// ===================== ÉQUIPES =====================
// Partagé par toutes les fonctions : qui est avec qui pendant une bataille.
/** @type {{ b: any }} */
export const jeu = { b: undefined };
export const COUL = [{ n: "Neutre", c: "§f", th: 2, rgb: { red: 0.9, green: 0.93, blue: 0.95 } }, { n: "Bleu", c: "§9", th: 2, rgb: { red: 0.3, green: 0.6, blue: 1 } }, { n: "Rouge", c: "§c", th: 3, rgb: { red: 1, green: 0.28, blue: 0.24 } }, { n: "Vert", c: "§a", th: 0, rgb: { red: 0.38, green: 0.9, blue: 0.45 } }, { n: "Jaune", c: "§e", th: 1, rgb: { red: 1, green: 0.8, blue: 0.28 } }];
export const equipeDe = (id) => (jeu.b ? jeu.b.eq.find((/** @type {any} */ e) => e.ids.includes(id)) : undefined);
/** Vrai ou faux si les deux sont dans la bataille ; indéfini sinon */
export function lies(a, b) { if (!jeu.b) return undefined; const x = equipeDe(a), y = equipeDe(b); return x && y ? x === y : undefined; }
/** Peut donner des ordres à ce qui appartient à o */
export const chef = (p, o) => o === p.id || lies(o, p.id) === true;
/** Pendant la préparation, personne n'attaque */
export const treve = () => !!jeu.b && jeu.b.phase !== "combat";
/** Un drone caméra ne se fait repérer que de près, et jamais avant le combat */
export const discret = (/** @type {any} */ m, /** @type {any} */ b) => !!m.cam && (treve() || Math.hypot(m.pos.x - b.x, m.pos.z - b.z) > 60);
/** En bataille, l'automatique laisse passer plus de choses : un joueur au pupitre fait la différence */
export const GUERRE = { auto: 0.6, main: 1.3, gatling: 0.55 };
/** Palier des missiles : il monte avec le temps de combat. Hors bataille, tout est permis */
export const palier = () => { const B = jeu.b; if (!B) return 3; if (B.phase !== "combat") return 1; if (B.pal) return B.pal; const [a, b] = B.seuils ?? [300, 720]; return (B.ecoule ?? 0) >= b ? 3 : (B.ecoule ?? 0) >= a ? 2 : 1; };
export const enGuerre = () => jeu.b?.phase === "combat";
/** Réacteur mis à l'arrêt, en attente de la frappe ou de la destruction de l'antenne */
export const arrete = (/** @type {any} */ F) => !!jeu.b && (jeu.b.final?.f === F.id || !!jeu.b.file?.some((/** @type {any} */ o) => o.f === F.id));
/** Tous ceux de l'équipe, présents dans le monde */
export const camarades = (id, joueurs) => joueurs.filter((/** @type {any} */ o) => o.id === id || lies(id, o.id));
