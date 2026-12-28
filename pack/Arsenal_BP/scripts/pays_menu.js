import { EN } from "./langue.js";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { gens, quiet, own, hud } from "./main.js";
import { icon } from "./missiles.js";
import { equipeDe, equipeT } from "./equipes.js";
import { factionDe, factions, nomColore, NOM_MAX } from "./factions.js";
import { ask_, boutons, confirmer, couleurs, enLigne, factionMenu } from "./factions_menu.js";
import * as PA from "./pays.js";
import { decrire, fabriquer } from "./coffre.js";
import { system, world } from "@minecraft/server";
import { carteMenu } from "./carte_pays.js";
import { classementMenu, diplomatieMenu, niveau } from "./diplomatie_menu.js";
import { demandes, liens } from "./diplomatie.js";
import { rechercheMenu } from "./recherche_menu.js";
import { admins, claims, faible, maxi, MONDE, proprio, puissance, puissanceDe, regles, reglerMonde } from "./territoire.js";
import { assautDe } from "./assaut_pays.js";
// ===================== LE MENU DES PAYS =====================
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t));
function echec(p, t) { own(p, "etabli_erreur"); dire(p, "§c" + t); }
/** À tous les membres connectés de ces factions */
function annoncer(l, t, sauf) { for (const F of l) for (const q of F.m) { const p = q.id !== sauf && enLigne(q.id); if (p) { dire(p, t); own(p, "menu_ok", 0.7); } } }

async function fiche(p, P) {
  const f = new ModalFormData().title(P ? (EN ? "Name and colour" : "Nom et couleur") : (EN ? "New country" : "Nouveau pays"))
    .textField(EN ? `Name §8(2 to ${NOM_MAX} characters)` : `Nom §8(2 à ${NOM_MAX} caractères)`, EN ? "Northland" : "Nordland", { defaultValue: P?.n ?? "" })
    .dropdown(EN ? "Colour" : "Couleur", couleurs(), { defaultValueIndex: P?.c ?? 0 }).submitButton(P ? (EN ? "Save" : "Enregistrer") : (EN ? "Found" : "Fonder"));
  const r = await ask_(p, f); if (!r?.formValues) return undefined;
  const nom = PA.nettoyer(r.formValues[0]), c = Number(r.formValues[1]) || 0, non = PA.refusNomPays(nom, P);
  if (non) { echec(p, non === "court" ? (EN ? "The name needs at least 2 characters" : "Le nom doit faire au moins 2 caractères") : (EN ? "This name is already taken" : "Ce nom est déjà pris")); return undefined; }
  return { nom, c };
}

export async function paysMenu(p, back) {
  const F = factionDe(p.id), P = PA.paysDeFaction(F), again = () => paysMenu(p, back);
  if (!F) return boutons(p, EN ? "Country" : "Pays", EN ? "§7A country brings several factions together, with a shared chest.\n\n§fYou need a faction first: create one or join one." : "§7Un pays réunit plusieurs factions, avec un coffre commun.\n\n§fIl te faut d'abord une faction : crées-en une ou rejoins-en une.", [[EN ? "§lMy faction" : "§lMa faction", "", () => factionMenu(p, again)]], back);
  return P ? dedans(p, P, F, back, again) : dehors(p, F, back, again);
}

async function dehors(p, F, back, again) {
  const chef = F.chef === p.id, inv = PA.invitationsPays(F), l = [];
  if (chef) {
    for (const P of inv) {
      l.push([(EN ? "§l§2Join §r" : "§l§2Rejoindre §r") + nomColore(P), PA.membresPays(P).map((G) => G.n).join(", "), () => {
        if (F.chef !== p.id || !PA.entrer(P, F)) return again();
        annoncer(PA.membresPays(P), nomColore(F) + (EN ? "§f joins the country " : "§f rejoint le pays ") + nomColore(P)); return again();
      }]);
      l.push([(EN ? "§4Decline §r" : "§4Refuser §r") + nomColore(P), "", () => { if (F.chef === p.id) PA.annulerFaction(P, F); return again(); }]);
    }
    l.push([EN ? "§lFound a country" : "§lFonder un pays", EN ? "your faction becomes its capital" : "ta faction en devient la capitale", async () => {
      const r = await fiche(p); if (!r) return again();
      const P = F.chef === p.id && PA.fonder(F, r.nom, r.c); if (P) annoncer([F], (EN ? "Country founded: " : "Pays fondé : ") + nomColore(P));
      return again();
    }]);
  }
  const etat = chef ? (inv.length ? (EN ? "Your faction has been invited." : "Ta faction a une invitation.") : (EN ? "Your faction has no country." : "Ta faction n'a pas de pays.")) : (EN ? "Your faction has no country. Only its leader can found or join one." : "Ta faction n'a pas de pays. Seul son chef peut en fonder ou en rejoindre un.");
  return boutons(p, EN ? "Country" : "Pays", (EN ? "§7A country brings several factions together. They are allies and share a chest, but each keeps command of its own bases.\n\n§f" : "§7Un pays réunit plusieurs factions. Elles sont alliées et partagent un coffre, mais chacune garde le commandement de ses bases.\n\n§f") + etat, l, back);
}

async function dedans(p, P, F, back, again) {
  const pres = PA.president(P, p.id), chef = F.chef === p.id, C = PA.coffre(P), l = [];
  const corps = (EN ? "§7Factions\n" : "§7Factions\n") + PA.membresPays(P).map((G) => `${nomColore(G)}${G.i === P.cap ? (EN ? " §6(capital)" : " §6(capitale)") : ""}\n${G.m.map((q) => `  ${enLigne(q.id) ? "§a●" : "§8●"} §f${q.n}${q.id === G.chef ? (G.i === P.cap ? (EN ? " §6president" : " §6président") : (EN ? " §7leader" : " §7chef")) : ""}`).join("\n")}`).join("\n") + (EN ? `\n\n§7Claims §f${claims(P.i)}§7, power §f${regles.illim ? "unlimited" : Math.floor(puissance(P))}\n§7Your own power §f${Math.floor(puissanceDe(p.id))}§7 out of ${maxi(P)}` : `\n\n§7Claims §f${claims(P.i)}§7, puissance §f${regles.illim ? "illimitée" : Math.floor(puissance(P))}\n§7Ta puissance §f${Math.floor(puissanceDe(p.id))}§7 sur ${maxi(P)}`) + (faible(P) ? (EN ? "\n§cMore claims than power: your neighbours can take your borders" : "\n§cPlus de claims que de puissance : vos voisins peuvent prendre vos bords") : "");
  l.push([EN ? "§lCountry chest" : "§lCoffre du pays", EN ? `${C.l.length} of ${PA.places(P)} slots used` : `${C.l.length} places sur ${PA.places(P)}`, () => coffreMenu(p, P, again)]);
  const dem = pres ? demandes(P.i).length : 0, guerres = liens(P.i).filter((r) => r.t === "guerre").length;
  l.push([EN ? "§lTerritory map" : "§lCarte des territoires", EN ? "see, claim, give up" : "voir, revendiquer, rendre", () => carteMenu(p, again)]);
  l.push([EN ? "§lDiplomacy and war" : "§lDiplomatie et guerre", dem ? (EN ? `§2${dem} request${dem > 1 ? "s" : ""}` : `§2${dem} demande${dem > 1 ? "s" : ""}`) : guerres ? (EN ? `§4${guerres} war${guerres > 1 ? "s" : ""} under way` : `§4${guerres} guerre${guerres > 1 ? "s" : ""} en cours`) : (EN ? "treaties, assaults, colonies" : "traités, assauts, colonies"), () => diplomatieMenu(p, P, again)]);
  l.push([EN ? "Research" : "Recherche", EN ? `country level ${niveau(P)}` : `pays de niveau ${niveau(P)}`, () => rechercheMenu(p, P, again)], [EN ? "Rankings" : "Classement", "", () => classementMenu(p, P, again)]);
  if (P.ca) l.push([EN ? "Go to the capital" : "Aller à la capitale", EN ? "stay still for 5 seconds" : "5 secondes sans bouger", () => voyager(p, P)]);
  if (chef || pres || PA.cadre(P, p.id)) l.push([EN ? "Govern" : "Gouverner", EN ? "factions, officers, rights" : "factions, officiers, droits", () => gouverner(p, P, again)]);
  if (chef && P.f.length > 1) l.push([EN ? "§cLeave the country" : "§cQuitter le pays", EN ? "with your whole faction" : "avec toute ta faction", async () => {
    if (!(await confirmer(p, EN ? "Leave" : "Quitter", EN ? "§7Your faction becomes independent again. It keeps its bases, but loses access to the country chest." : "§7Ta faction redevient indépendante. Elle garde ses bases, mais n'a plus accès au coffre du pays.", EN ? "§cLeave" : "§cQuitter"))) return again();
    if (F.chef === p.id) { const G = PA.membresPays(P); if (PA.sortir(P, F)) annoncer(G, nomColore(F) + (EN ? "§f leaves the country " : "§f quitte le pays ") + nomColore(P)); }
    return again();
  }]);
  l.push([EN ? "My faction" : "Ma faction", nomColore(F), () => factionMenu(p, again)]);
  return boutons(p, nomColore(P), corps, l, back);
}

/** Tout ce qui se règle, à part : le menu du pays reste court */
async function gouverner(p, P, back) {
  const again = () => (PA.paysDe(p.id) === P ? gouverner(p, P, back) : paysMenu(p)), pres = PA.president(P, p.id), l = [];
  if (PA.cadre(P, p.id)) l.push([EN ? "Set the capital point here" : "Placer la capitale ici", EN ? "members can travel to it" : "les membres peuvent y aller", () => {
    if (p.dimension.id !== MONDE || proprio(p.location.x, p.location.z) !== P) { echec(p, EN ? "You must stand on your own land" : "Il faut être sur vos terres"); return again(); }
    const q = p.location; P.ca = { x: Math.floor(q.x) + 0.5, y: Math.floor(q.y * 10) / 10, z: Math.floor(q.z) + 0.5 }; PA.garderPays(); annoncer(PA.membresPays(P), EN ? "The capital point has moved" : "Le point de la capitale a changé"); return again(); }]);
  if (pres) {
    l.push([EN ? "Invite a faction" : "Inviter une faction", EN ? "its leader accepts from the menu" : "son chef accepte depuis le menu", () => inviterMenu(p, P, again)]);
    if (P.f.length > 1) l.push([EN ? "Manage factions" : "Gérer les factions", EN ? "exclude or move the capital" : "exclure ou changer de capitale", () => gerer(p, P, again)]);
    l.push([EN ? "Officers" : "Officiers", EN ? "they claim, launch assaults, use the reserved chest" : "ils revendiquent, lancent les assauts, ont accès au coffre réservé", () => officiers(p, P, again)]);
    l.push([EN ? "Rights of allies on your land" : "Droits des alliés sur vos terres", droitsAllies()[P.al ?? 1], () => { if (PA.president(P, p.id)) { P.al = ((P.al ?? 1) + 1) % 4; PA.garderPays(); own(p, "menu_ok"); } return again(); }]);
    l.push([EN ? "Chest: who can take" : "Coffre : qui peut retirer", P.r ? (EN ? "now: leaders and officers" : "en ce moment : chefs et officiers") : (EN ? "now: everyone" : "en ce moment : tout le monde"), () => { if (PA.president(P, p.id)) { PA.reglerRetrait(P, P.r ? 0 : 1); own(p, "menu_ok"); } return again(); }]);
    l.push([EN ? "Name and colour" : "Nom et couleur", "", async () => { const r = await fiche(p, P); if (r && PA.president(P, p.id) && PA.renommerPays(P, r.nom, r.c)) annoncer(PA.membresPays(P), (EN ? "The country is now " : "Le pays s'appelle maintenant ") + nomColore(P)); return again(); }]);
    l.push([EN ? "§4Dissolve the country" : "§4Dissoudre le pays", "", async () => {
      if (PA.coffre(P).l.length) { echec(p, EN ? "Empty the country chest first" : "Vide d'abord le coffre du pays"); return again(); }
      if (!(await confirmer(p, EN ? "Dissolve" : "Dissoudre", EN ? `§7The factions of §f${P.n}§7 become independent again. They keep their bases.` : `§7Les factions de §f${P.n}§7 redeviennent indépendantes. Elles gardent leurs bases.`, EN ? "§4Dissolve" : "§4Dissoudre"))) return again();
      const G = PA.membresPays(P); if (PA.president(P, p.id) && PA.tousPays().includes(P)) { if (PA.dissoudrePays(P)) annoncer(G, EN ? `The country ${P.n} has been dissolved` : `Le pays ${P.n} a été dissous`); else echec(p, EN ? "Empty the country chest first" : "Vide d'abord le coffre du pays"); }
      return again();
    }]);
  }
  return boutons(p, EN ? "Govern" : "Gouverner", nomColore(P), l, back);
}
const droitsAllies = () => (EN ? ["now: nothing", "now: doors", "now: doors and chests", "now: everything, even building"] : ["en ce moment : rien", "en ce moment : les portes", "en ce moment : portes et coffres", "en ce moment : tout, même construire"]);
async function officiers(p, P, back) {
  const chefs = new Set(PA.membresPays(P).map((F) => F.chef)), l = PA.habitants(P).filter((q) => !chefs.has(q.id)).map((q) => { const o = !!P.off?.includes(q.id); return [q.n, o ? (EN ? "§2officer, tap to remove" : "§2officier, toucher pour retirer") : (EN ? "tap to appoint" : "toucher pour nommer"), () => { if (PA.president(P, p.id)) { PA.nommerOfficier(P, q.id, !o); own(p, "menu_ok"); } return officiers(p, P, back); }]; });
  return boutons(p, EN ? "Officers" : "Officiers", l.length ? (EN ? "§7Faction leaders already have these rights." : "§7Les chefs de faction ont déjà ces droits.") : (EN ? "§7Everyone here already leads a faction." : "§7Tout le monde ici dirige déjà une faction."), l, back);
}
/** Voyage vers la capitale : cinq secondes sans bouger, jamais pendant un assaut ou une partie */
function voyager(p, P) {
  if (voyages.has(p.id)) return;
  const non = enPartie(p) ? (EN ? "Not during a match" : "Pas pendant une partie") : assautDe(P.i) ? (EN ? "Not during an assault" : "Pas pendant un assaut") : proprio(P.ca.x, P.ca.z) !== P ? (EN ? "The capital is no longer on your land" : "La capitale n'est plus sur vos terres") : ""; if (non) return echec(p, non);
  const d = { ...p.location }, dim = p.dimension.id; hud(p, EN ? "§eStay still for 5 seconds..." : "§eNe bouge pas pendant 5 secondes...", 90);
  for (let t = 1; t <= 10; t++) system.runTimeout(() => {
    if (!voyages.has(p.id) || !p.isValid) return; const q = p.location; if (p.dimension.id !== dim || Math.hypot(q.x - d.x, q.y - d.y, q.z - d.z) > 0.6 || enPartie(p) || assautDe(P.i)) { voyages.delete(p.id); hud(p, EN ? "§cTrip cancelled" : "§cVoyage annulé", 40); return; }
    if (t === 10) { voyages.delete(p.id); if (PA.paysDe(p.id) === P && P.ca) quiet(() => p.teleport(P.ca, { dimension: world.getDimension(MONDE) })); }
  }, t * 10);
  voyages.add(p.id);
}
/** @type {Set<string>} */
const voyages = new Set();
/** Règles du monde pour les pays : réservé à celui qui gère le monde */
export async function reglesPays(p, back) {
  return boutons(p, EN ? "Countries: world rules" : "Pays : règles du monde", "", [
    [EN ? "Claims" : "Claims", regles.illim ? (EN ? "now: unlimited" : "en ce moment : illimités") : (EN ? "now: limited by power" : "en ce moment : limités par la puissance"), () => { reglerMonde("illim", !regles.illim); own(p, "menu_ok"); return reglesPays(p, back); }],
    [EN ? "Ignore protections" : "Passer outre les protections", admins.has(p.id) ? (EN ? "§2yes, until you leave" : "§2oui, jusqu'à ta déconnexion") : (EN ? "no: you follow the rules too" : "non : tu suis les règles aussi"), () => { if (!admins.delete(p.id)) admins.add(p.id); own(p, "menu_ok"); return reglesPays(p, back); }],
  ], back);
}

async function inviterMenu(p, P, back) {
  const libres = factions().filter((F) => !PA.paysDeFaction(F));
  const l = libres.map((F) => [nomColore(F), P.inv.includes(F.i) ? (EN ? "invited, tap to cancel" : "invitée, toucher pour annuler") : F.m.map((q) => q.n).join(", "), () => {
    if (!PA.president(P, p.id)) return;
    if (P.inv.includes(F.i)) PA.annulerFaction(P, F);
    else if (PA.inviterFaction(P, F)) { const q = enLigne(F.chef); if (q) { dire(q, (EN ? `${p.name} invites your faction to the country ` : `${p.name} invite ta faction dans le pays `) + nomColore(P) + (EN ? "§f. Accept it with §a/arsenal:pays" : "§f. Accepte avec §a/arsenal:pays")); own(q, "menu_ok"); hud(q, (EN ? "§6Country invitation: §f/arsenal:pays" : "§6Invitation de pays : §f/arsenal:pays"), 80); } }
    return inviterMenu(p, P, back);
  }]);
  return boutons(p, EN ? "Invite a faction" : "Inviter une faction", libres.length ? (EN ? "§7Factions without a country." : "§7Factions sans pays.") : (EN ? "§7No faction available: each one already has a country." : "§7Aucune faction disponible : toutes ont déjà un pays."), l, back);
}

async function gerer(p, P, back) {
  const ici = () => gerer(p, P, back), l = PA.membresPays(P).filter((G) => G.i !== P.cap).map((G) => [nomColore(G), G.m.map((q) => q.n).join(", "), () => boutons(p, nomColore(G), "", [
    [EN ? "Make it the capital" : "En faire la capitale", EN ? "its leader becomes president" : "son chef devient président", () => { if (PA.president(P, p.id) && PA.nommerCapitale(P, G)) annoncer(PA.membresPays(P), nomColore(G) + (EN ? "§f is now the capital" : "§f est maintenant la capitale")); return paysMenu(p); }],
    [EN ? "§4Exclude" : "§4Exclure", "", async () => {
      if (!(await confirmer(p, EN ? "Exclude" : "Exclure", EN ? `§7Exclude §f${G.n}§7? The faction keeps its bases, but loses access to the chest.` : `§7Exclure §f${G.n}§7 ? La faction garde ses bases, mais n'a plus accès au coffre.`, EN ? "§4Exclude" : "§4Exclure"))) return ici();
      if (PA.president(P, p.id)) { const T = PA.membresPays(P); if (PA.sortir(P, G)) annoncer(T, nomColore(G) + (EN ? "§f was excluded from the country" : "§f a été exclue du pays")); }
      return ici();
    }],
  ], ici)]);
  return boutons(p, "Factions", "", l, back);
}

// ---------- le coffre
const sac = (p) => p.getComponent("minecraft:inventory")?.container;
const joli = (t) => { const s = t.replace(/^\w+:/, "").replace(/_/g, " "); return s.charAt(0).toUpperCase() + s.slice(1); };
/** Nom de l'objet dans la langue du joueur, sinon son identifiant */
function nomObjet(t, n) {
  if (n) return { text: n };
  const cle = t.startsWith("arsenal:") ? (SANS.test(t) ? `tile.${t}.name` : "item." + t) : quiet(() => fabriquer({ t }, 1).localizationKey);
  return cle ? { translate: cle } : { text: joli(t) };
}
const ligne = (...x) => (x.every((q) => typeof q === "string" || q.text !== undefined) ? x.map((q) => (typeof q === "string" ? q : q.text)).join("") : { rawtext: x.map((q) => (typeof q === "string" ? { text: q } : q)) });
/** Blocs de décor de la base : ils n'ont pas d'icône à eux */
const SANS = /:(alerte|baie|blindage_porte|bloc_\w+|borne|bouche|c4_bloc|cable_\w+|caisse|calage|caniveau|casier|colonne|conduite|cuve|dalle\w*|filet|filtre|garde|generateur|grille|lisere\w*|marquage|meuble|organe|panneau|plafond\w*|porte|prise_air|pupitre\w*|ratelier|reacteur|soubassement|table_holo|vitre)$/;
const image = (t) => (t.startsWith("arsenal:") && !SANS.test(t) ? icon(t) : undefined);
/** Pendant une partie, l'équipement est prêté : il n'entre pas dans le coffre, et rien n'en sort */
const enPartie = (p) => !!equipeDe(p.id) || !!equipeT(p.id);
function permis(p, P) {
  if (PA.paysDe(p.id) !== P) { echec(p, EN ? "You no longer have access to this chest" : "Tu n'as plus accès à ce coffre"); return false; }
  if (enPartie(p)) { echec(p, EN ? "The chest is closed during a match" : "Le coffre est fermé pendant une partie"); return false; }
  return p.isValid;
}

export async function coffreMenu(p, P, back) {
  if (!permis(p, P)) return;
  const C = PA.coffre(P), ici = () => coffreMenu(p, P, back), peut = PA.peutRetirer(P, p.id), l = [[EN ? "§l§2Deposit" : "§l§2Déposer", EN ? "from your inventory" : "depuis ton inventaire", () => deposerMenu(p, P, ici)]];
  for (const c of C.l) l.push([ligne(nomObjet(c.t, c.n), ` §8x${c.a}`), c.e ? (EN ? "enchanted" : "enchanté") : "", () => retirerMenu(p, P, c.u, ici), image(c.t)]);
  if (C.j.length) l.push([EN ? "History" : "Historique", EN ? "who deposited, who took" : "qui a déposé, qui a retiré", () => historique(p, P, ici)]);
  return boutons(p, EN ? "Country chest" : "Coffre du pays", (EN ? `§7${C.l.length} of ${PA.places(P)} slots used. ` : `§7${C.l.length} places sur ${PA.places(P)}. `) + (peut ? (EN ? "Tap an item to take it." : "Touche un objet pour le prendre.") : (EN ? "§cOnly leaders and officers can take items." : "§cSeuls les chefs et les officiers peuvent retirer.")), l, back);
}

async function deposerMenu(p, P, back) {
  if (!permis(p, P)) return;
  const c = sac(p), l = [], ici = () => deposerMenu(p, P, back); if (!c) return back();
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i); if (!it) continue; const id = it.typeId, n = it.amount;
    l.push([ligne(nomObjet(id, it.nameTag), ` §8x${n}`), i < 9 ? (EN ? "hotbar" : "barre rapide") : "", () => {
      if (!permis(p, P)) return; const q = c.getItem(i);
      if (!q || q.typeId !== id || q.amount !== n) { echec(p, EN ? "Your inventory has changed" : "Ton inventaire a changé"); return ici(); }
      const d = decrire(q); if (!d) { echec(p, EN ? "This item can't be stored without losing something (vanilla armor, potions, filled boxes, books...)" : "Cet objet ne peut pas être rangé sans rien perdre (armures du jeu, potions, boîtes remplies, livres...)"); return ici(); }
      const k = PA.deposer(P, d, q.maxAmount, p.name); if (!k) { echec(p, EN ? "The chest is full" : "Le coffre est plein"); return ici(); }
      if (k >= n) c.setItem(i, undefined); else { q.amount = n - k; c.setItem(i, q); }
      own(p, "menu_ok"); return ici();
    }, image(id)]);
  }
  return boutons(p, EN ? "Deposit" : "Déposer", l.length ? (EN ? "§7Tap an item: the whole stack goes into the chest." : "§7Touche un objet : toute la pile va dans le coffre.") : (EN ? "§7Your inventory is empty." : "§7Ton inventaire est vide."), l, back);
}

async function retirerMenu(p, P, u, back) {
  if (!permis(p, P)) return;
  if (!PA.peutRetirer(P, p.id)) { echec(p, EN ? "Only leaders and officers can take items" : "Seuls les chefs et les officiers peuvent retirer"); return back(); }
  const c = PA.coffre(P).l.find((q) => q.u === u); let n = 1; if (!c) return back();
  if (c.a > 1) {
    const max = c.a, r = await ask_(p, new ModalFormData().title(EN ? "Take" : "Retirer").slider(EN ? "Quantity" : "Quantité", 1, max, { defaultValue: max }).submitButton(EN ? "Take" : "Retirer"));
    if (!r?.formValues) return back(); n = Math.max(1, Math.min(max, Math.round(Number(r.formValues[0]) || 1)));
  }
  if (!permis(p, P) || !PA.peutRetirer(P, p.id)) return;
  const s = sac(p); if (!s) return; if (!s.emptySlotsCount) { echec(p, EN ? "Free a slot in your inventory" : "Libère une place dans ton inventaire"); return back(); }
  const it = quiet(() => fabriquer(c, n)); if (!it) { echec(p, EN ? "This item no longer exists in this version of the game" : "Cet objet n'existe plus dans cette version du jeu"); return back(); }
  if (!PA.sortirCase(P, u, n, p.name)) { echec(p, EN ? "Someone else has just taken it" : "Quelqu'un d'autre vient de le prendre"); return back(); }
  const reste = s.addItem(it); if (reste) p.dimension.spawnItem(reste, p.location);
  own(p, "menu_ok"); return back();
}

function historique(p, P, back) {
  const age = (d) => { const m = Math.max(0, Math.round((Date.now() - d) / 60000)); return m < 1 ? (EN ? "just now" : "à l'instant") : m < 60 ? (EN ? `${m} min ago` : `il y a ${m} min`) : m < 1440 ? (EN ? `${Math.floor(m / 60)} h ago` : `il y a ${Math.floor(m / 60)} h`) : (EN ? `${Math.floor(m / 1440)} d ago` : `il y a ${Math.floor(m / 1440)} j`); };
  const x = []; for (const q of PA.coffre(P).j) x.push(`${x.length ? "\n" : ""}${q.s > 0 ? "§a+" : "§c-"}${q.a} §f`, nomObjet(q.t, q.n), ` §7${q.p}, ${age(q.d)}`);
  return boutons(p, EN ? "History" : "Historique", ligne(...x), [], back);
}
