import { EN } from "./langue.js";
import { ActionFormData, MENU } from "./ecrans.js";
import { ask } from "./main.js";
import { nomColore } from "./factions.js";
import { paysDe } from "./pays.js";
// ===================== L'ÉCRAN DU PAYS =====================
// Tous les menus d'un pays partagent les mêmes onglets, à gauche : on passe de l'un à l'autre sans revenir en arrière.
/** Ouvre une page ; rempli par pays_menu.js @type {Record<string, (p: any, P: any) => any>} */
export const NAV = {};
const ONGLETS = () => /** @type {[string, string, string][]} */ ([["accueil", EN ? "Home" : "Accueil", "accueil"], ["carte", EN ? "Map" : "Carte", "carte"], ["objectifs", "Missions", "objectifs"], ["coffre", EN ? "Treasury" : "Trésor", "coffre"], ["industrie", EN ? "Industry" : "Industrie", "usine"], ["diplo", EN ? "Diplomacy" : "Diplomatie", "diplomatie"], ["membres", EN ? "Members" : "Membres", "membres"]]);
/** Sept onglets ; les pages voisines s'ouvrent depuis des cartes, en haut de l'onglet : [page, onglet, nom, icône] */
const VOISINS = () => /** @type {[string, string, string, string][]} */ ([["voyage", "accueil", EN ? "Travel" : "Voyages", "voyage"], ["coffre", "coffre", EN ? "Chest" : "Coffre", "coffre"], ["banque", "coffre", EN ? "Bank" : "Banque", "banque"], ["ventes", "coffre", EN ? "Auctions" : "Ventes", "ventes"], ["industrie", "industrie", EN ? "Industry" : "Industrie", "usine"], ["recherche", "industrie", EN ? "Research" : "Recherche", "recherche"], ["diplo", "diplo", EN ? "Diplomacy" : "Diplomatie", "diplomatie"], ["conseil", "diplo", EN ? "Council" : "Conseil", "conseil"], ["classement", "diplo", EN ? "Rankings" : "Classement", "classement"], ["membres", "membres", EN ? "Members" : "Membres", "membres"], ["gouverner", "membres", EN ? "Govern" : "Gouverner", "gouverner"], ["historique", "membres", EN ? "History" : "Historique", "historique"]]);
/** Ce qu'une carte dit de la page voisine, et si elle a lieu d'être ; rempli par pays_menu.js @type {Record<string, (p: any, P: any) => string | undefined>} */
export const APERCU = {};
/** Même usage que « boutons », avec les onglets du pays ; un quatrième élément court comme « voyage » désigne une de nos icônes */
/** « haut » : ce qui passe avant les cartes, [valeur, nom, icône, action] pour une tuile et [texte, de 0 à 1, action, couleur] pour une jauge */
export const page = (/** @type {string} */ onglet) => async (p, titre, corps, l, retour, haut = undefined) => {
  const P = paysDe(p.id), nu = (t) => String(t).replace(/§./g, ""), T = ONGLETS(), W = VOISINS(), mere = W.find((q) => q[0] === onglet)?.[1] ?? onglet, V = P && !retour ? W.filter((q) => q[1] === mere && q[0] !== onglet && NAV[q[0]]).map((q) => [q, APERCU[q[0]] ? APERCU[q[0]](p, P) : ""]).filter((q) => q[1] !== undefined) : [], sous = typeof titre === "string" && P && !nu(titre).includes(P.n) && nu(titre) !== nu(P.n) ? `${nomColore(P)} §7| §f${titre}` : titre, f = new ActionFormData().title(sous).body(corps), H = [...(haut?.tuiles ?? []).map((q) => (f.tuile(q[0], q[1], q[2]), q[3])), ...(haut?.jauges ?? []).map((q) => (f.jauge(q[0], q[1], q[3]), q[2]))];
  for (const [q, d] of V) f.button(`${q[2]}\n§r§8${d || " "}`, MENU + q[3], true);
  for (const [n, d, , ic] of l) f.button(!d ? n : typeof n === "string" ? `${n}\n§r§8${d}` : { rawtext: [...n.rawtext, { text: `\n§r§8${d}` }] }, ic ? (ic.includes("/") ? ic : MENU + ic) : P ? MENU + ((W.find((q) => q[0] === onglet)?.[3] ?? T.find((q) => q[0] === onglet)?.[2] ?? "accueil")) : undefined, onglet === "coffre");
  if (retour) f.button(EN ? "Back" : "Retour", "textures/ui/arrow_left"); if (P) f.onglets(T.map(([k, n, i]) => ({ n, i, ouvert: k === mere })));
  let j = await ask(p, f); if (j === undefined) return; if (j < H.length) return H[j]?.(); j -= H.length; if (j < V.length) { const Q = paysDe(p.id); return Q ? NAV[V[j][0][0]]?.(p, Q) : undefined; } const i = j - V.length, b = l.length + (retour ? 1 : 0);
  if (i < l.length) return l[i][2](); if (i < b) return retour?.(); const k = T[i - b]?.[0], Q = paysDe(p.id); return k && Q ? NAV[k]?.(p, Q) : undefined;
};
