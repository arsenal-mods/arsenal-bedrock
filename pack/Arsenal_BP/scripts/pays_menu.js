import { EN } from "./langue.js";
import { ActionFormData, ModalFormData } from "./ecrans.js";
import { gens, quiet, own, hud, opt, state } from "./main.js";
import { icon } from "./missiles.js";
import { equipeDe, equipeT } from "./equipes.js";
import { creer, factionDe, factions, invitations, nomColore, NOM_MAX, refusNom } from "./factions.js";
import { ask_, confirmer, couleurs, enLigne, factionMenu } from "./factions_menu.js";
import { APERCU, NAV, page } from "./ecrans_pays.js";
import { missionsMenu } from "./missions_menu.js";
import { annonces } from "./ventes.js";
import { propositions } from "./conseil.js";
import { annoncer as annoncerPas, etape } from "./pas.js";
import { points } from "./semaine.js";
import { MENU } from "./ecrans.js";
import { conseilMenu, industrieMenu, puits, ventesMenu } from "./industrie_menu.js";
import { objectifs, texte } from "./objectifs.js";
import * as PA from "./pays.js";
import { decrire, fabriquer } from "./coffre.js";
import { ButtonState, InputButton, ItemStack, system, world } from "@minecraft/server";
import { absent, occupe } from "./corps.js";
import { carteMenu, frontieres, vers } from "./carte_pays.js";
import { marcheurs, RAISON } from "./frontieres.js";
import { classementMenu, diplomatieMenu, niveauMenu, paysFiche, resume } from "./diplomatie_menu.js";
import { niveau } from "./niveau.js";
import { banque, montant, solde } from "./banque.js";
import { banqueMenu } from "./banque_menu.js";
import { accesMenu, droitsMenu, journalMenu, membresMenu, pointsMenu, rejoindre, voyager } from "./gestion.js";
import { demandes } from "./diplomatie.js";
import { rechercheMenu } from "./recherche_menu.js";
import { admins, claims, faible, maxi, MONDE, prendre, proprio, puissance, puissanceDe, regles, reglerMonde } from "./territoire.js";
import { assautDe, camp } from "./assaut_pays.js";
// ===================== LE MENU DES PAYS =====================
const boutons = page("accueil"), B_COFFRE = page("coffre"), B_GOUV = page("gouverner"), B_CLASSE = page("classement");
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t));
function echec(p, t) { own(p, "etabli_erreur"); dire(p, "§c" + t); }
/** À tous les membres connectés de ces factions */
function annoncer(l, t, sauf) { for (const F of l) for (const q of F.m) { const p = q.id !== sauf && enLigne(q.id); if (p) { dire(p, t); own(p, "menu_ok", 0.7); } } }

async function fiche(p, P) {
  const f = new ModalFormData().title(P ? (EN ? "Name and colour" : "Nom et couleur") : (EN ? "New country" : "Nouveau pays"))
    .textField(EN ? `Name §8(2 to ${NOM_MAX} characters)` : `Nom §8(2 à ${NOM_MAX} caractères)`, EN ? "Northland" : "Nordland", { defaultValue: P?.n ?? "" })
    .dropdown(EN ? "Colour" : "Couleur", couleurs(), { defaultValueIndex: P?.c ?? 0 }); if (P) f.textField(EN ? "Motto §8(shown to visitors)" : "Devise §8(montrée aux visiteurs)", "", { defaultValue: P.de ?? "" });
  f.submitButton(P ? (EN ? "Save" : "Enregistrer") : (EN ? "Found" : "Fonder"));
  const r = await ask_(p, f); if (!r?.formValues) return undefined;
  const nom = PA.nettoyer(r.formValues[0]), c = Number(r.formValues[1]) || 0, non = PA.refusNomPays(nom, P);
  if (non) { echec(p, non === "court" ? (EN ? "The name needs at least 2 characters" : "Le nom doit faire au moins 2 caractères") : (EN ? "This name is already taken" : "Ce nom est déjà pris")); return undefined; }
  return { nom, c, de: String(r.formValues[2] ?? "").replace(/§./g, "").trim().slice(0, 60) || undefined };
}

export async function paysMenu(p, back) {
  const F = factionDe(p.id), P = PA.paysDeFaction(F), again = () => paysMenu(p, back);
  const ouverts = PA.tousPays().filter((Q) => Q.ou || Q.ij?.includes(p.id)), entrees = ouverts.map((Q) => [(EN ? "§l§2Join §r" : "§l§2Rejoindre §r") + nomColore(Q), (Q.ij?.includes(p.id) ? (EN ? "you are invited" : "tu es invité") : (EN ? "open to everyone" : "ouvert à tous")) + (Q.de ? `, ${Q.de}` : ""), () => { if (rejoindre(p, Q)) own(p, "menu_ok"); return again(); }]);
  if (!F && !invitations(p.id).length) return boutons(p, EN ? "Country" : "Pays", EN ? "§7A country has its own land, a shared chest, allies and enemies.\n\n§fFound yours, then claim land on the map." : "§7Un pays a ses terres, un coffre commun, des alliés et des ennemis.\n\n§fFonde le tien, puis revendique des terres sur la carte.", [...entrees.filter((_, i) => ouverts[i].ij?.includes(p.id)),
    [EN ? "§lFound a country" : "§lFonder un pays", EN ? "a faction of the same name is created with it" : "une faction du même nom est créée avec lui", async () => {
      const r = await fiche(p); if (!r || factionDe(p.id)) return again();
      let nom = r.nom; for (let k = 2; refusNom(nom); k++) nom = r.nom.slice(0, NOM_MAX - 3) + " " + k; // une autre faction porte déjà ce nom
      const G = creer(p, nom, r.c), N = G && PA.fonder(G, r.nom, r.c); if (N) { own(p, "menu_ok"); dire(p, (EN ? "Country founded: " : "Pays fondé : ") + nomColore(N) + (EN ? "§f. Claim your first land from the territory map." : "§f. Revendique ta première terre depuis la carte des territoires.")); }
      return again(); }],
    ...entrees.filter((_, i) => !ouverts[i].ij?.includes(p.id)), [EN ? "Create or join a faction" : "Créer ou rejoindre une faction", EN ? "to enter a country as a group" : "pour entrer à plusieurs dans un pays", () => factionMenu(p, again)], [EN ? "Territory map" : "Carte des territoires", "", () => carteMenu(p, again)]], back);
  if (!F) return boutons(p, EN ? "Country" : "Pays", EN ? "§7A country brings several factions together, with a shared chest.\n\n§fYou have a faction invitation waiting: answer it first." : "§7Un pays réunit plusieurs factions, avec un coffre commun.\n\n§fTu as une invitation de faction : réponds-y d'abord.", [[EN ? "§lMy faction" : "§lMa faction", "", () => factionMenu(p, again)]], back);
  return P ? dedans(p, P, F, back, again) : dehors(p, F, back, again);
}

async function dehors(p, F, back, again) {
  const chef = F.chef === p.id, inv = PA.invitationsPays(F), l = [];
  if (chef) {
    for (const P of PA.tousPays()) if (P.ou && !inv.includes(P)) l.push([(EN ? "§2Join §r" : "§2Rejoindre §r") + nomColore(P), EN ? "open country" : "pays ouvert", () => { rejoindre(p, P); return again(); }]);
    for (const P of inv) {
      l.push([(EN ? "§l§2Join §r" : "§l§2Rejoindre §r") + nomColore(P), PA.membresPays(P).map((G) => G.n).join(", "), () => {
        if (F.chef !== p.id || !PA.entrer(P, F)) return again();
        PA.consigner(P, "entre", F.n); annoncer(PA.membresPays(P), nomColore(F) + (EN ? "§f joins the country " : "§f rejoint le pays ") + nomColore(P)); return again();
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
  const chef = F.chef === p.id, l = [], en = PA.habitants(P), dem = PA.peut(P, p.id, "diplo") ? demandes(P.i).length : 0, A = assautDe(P.i), aide = A && (A.a === P.i || A.b === P.i) && PA.peut(P, p.id, "assaut") ? A.q.filter((q) => q[1] === camp(A, P.i)).length : 0, ici = p.dimension.id === MONDE ? proprio(p.location.x, p.location.z) : undefined, [cx, cz] = [Math.floor(p.location.x) >> 4, Math.floor(p.location.z) >> 4], O = objectifs(P), reste = O.filter((o) => !o.ok);
  const alertes = [A ? (EN ? "§cAssault under way" : "§cAssaut en cours") : "", faible(P) ? (EN ? "§cMore claims than power: your neighbours can take your borders" : "§cPlus de claims que de puissance : vos voisins peuvent prendre vos bords") : ""].filter(Boolean).join("\n"), corps = [P.de ? `§o§7${P.de}§r` : "", alertes].filter(Boolean).join("\n");
  const haut = { tuiles: [[montant(banque(P)), EN ? "Bank" : "Banque", "banque", () => banqueMenu(p)], [`${claims(P.i)}§7/${regles.illim ? "∞" : Math.floor(puissance(P))}`, "Claims", "carte", () => carteMenu(p)], [`${en.filter((q) => enLigne(q.id)).length}§7/${en.length}`, EN ? "Members" : "Membres", "membres", () => membresMenu(p, P)],
    [montant(solde(p.id)), EN ? "Your money" : "Ton argent", "argent", () => banqueMenu(p)], [`${Math.floor(puissanceDe(p.id))}§7/${maxi(P)}`, EN ? "Your power" : "Ta puissance", "puissance", () => suivi(p, P)], [`${niveau(P)}`, EN ? "Level" : "Niveau", "niveau", () => suivi(p, P)]],
    jauges: [reste[0] ? [`§f${texte(reste[0])}  §7${Math.floor(reste[0].f)}/${reste[0].n}`, reste[0].f / reste[0].n, () => missionsMenu(p, P), "v"] : [EN ? "§aToday's objectives are done" : "§aObjectifs du jour terminés", 1, () => missionsMenu(p, P), "v"]] };
  if (dem || aide) l.push([EN ? "§l§6Waiting for your answer" : "§l§6Attend ta réponse", EN ? `${dem + aide} in Diplomacy` : `${dem + aide} dans Diplomatie`, () => diplomatieMenu(p, P, again), "diplomatie"]);
  if (p.dimension.id === MONDE && ici !== P && PA.peut(P, p.id, "claim")) l.push([EN ? "§lClaim this land" : "§lRevendiquer ici", ici ? nomColore(ici) : (EN ? "free land" : "terre libre"), () => { const non = prendre(P, cx, cz); if (non) echec(p, RAISON(non).replace(/^./, (k) => k.toUpperCase())); else own(p, "menu_ok"); return again(); }, "ajouter"]);
  { const e = etape(p); if (e) l.push([EN ? `§lFirst steps ${e.n}/${e.sur}` : `§lPremiers pas ${e.n}/${e.sur}`, e.t, () => { annoncerPas(p); }, "objectifs"]); }
  if (P.ca) l.push([EN ? "§lCapital" : "§lCapitale", EN ? "5 s without moving" : "5 s sans bouger", () => voyager(p, P, P.ca), "voyage"]);
  l.push([EN ? "§lBorders" : "§lFrontières", EN ? "show on the ground" : "les voir au sol", () => frontieres(p), "frontiere"], [EN ? "§lMy faction" : "§lMa faction", nomColore(F), () => factionMenu(p, again), "faction"]);
  if (chef && P.f.length > 1) l.push([EN ? "§cLeave the country" : "§cQuitter le pays", EN ? "with your faction" : "avec ta faction", async () => {
    if (!(await confirmer(p, EN ? "Leave" : "Quitter", EN ? "§7Your faction becomes independent again. It keeps its bases, but loses access to the country chest." : "§7Ta faction redevient indépendante. Elle garde ses bases, mais n'a plus accès au coffre du pays.", EN ? "§cLeave" : "§cQuitter"))) return again();
    if (F.chef === p.id) { const G = PA.membresPays(P); if (PA.sortir(P, F)) { if (PA.tousPays().includes(P)) PA.consigner(P, "sort", F.n); annoncer(G, nomColore(F) + (EN ? "§f leaves the country " : "§f quitte le pays ") + nomColore(P)); } }
    return again();
  }, "sortir"]);
  return boutons(p, nomColore(P), corps, l, back, haut);
}
/** Les onglets, à gauche de tous ces menus */
Object.assign(NAV, { accueil: (p) => paysMenu(p), carte: (p) => carteMenu(p), coffre: (p, P) => coffreMenu(p, P), banque: (p) => banqueMenu(p), industrie: (p, P) => industrieMenu(p, P), ventes: (p, P) => ventesMenu(p, P), objectifs: (p, P) => missionsMenu(p, P), diplo: (p, P) => diplomatieMenu(p, P), conseil: (p, P) => conseilMenu(p, P), voyage: (p, P) => pointsMenu(p, P), membres: (p, P) => membresMenu(p, P), recherche: (p, P) => rechercheMenu(p, P), classement: (p, P) => suivi(p, P), historique: (p, P) => journalMenu(p, P), gouverner: (p, P) => gouverner(p, P, undefined) });
Object.assign(APERCU, { voyage: (_, P) => (P.wa?.length ? `${P.wa.length} point${P.wa.length > 1 ? "s" : ""}` : (EN ? "capital, points" : "capitale, points")), coffre: (_, P) => (EN ? `${PA.coffre(P).l.length} items` : `${PA.coffre(P).l.length} objets`), banque: (_, P) => montant(banque(P)), ventes: () => { const n = annonces().length; return n ? (EN ? `${n} listing${n > 1 ? "s" : ""}` : `${n} annonce${n > 1 ? "s" : ""}`) : (EN ? "sell, buy" : "vendre, acheter"); }, industrie: () => (EN ? "wells, factory" : "puits, usine"), recherche: () => (EN ? "upgrades" : "améliorations"), diplo: () => (EN ? "treaties, war" : "traités, guerre"), conseil: () => (PA.tousPays().length > 2 ? (propositions().length ? (EN ? "a vote is open" : "un vote est ouvert") : (EN ? "world votes" : "votes mondiaux")) : undefined), classement: (_, P) => (EN ? `level ${niveau(P)}` : `niveau ${niveau(P)}`), membres: (_, P) => String(PA.habitants(P).length), gouverner: (p, P) => (PA.peut(P, p.id, "claim") ? (EN ? "name, rights" : "nom, droits") : undefined), historique: () => (EN ? "last events" : "derniers faits") });
function suivi(p, P, back = undefined) {
  const ici = () => suivi(p, P, back);
  return B_CLASSE(p, EN ? "Level and rankings" : "Niveau et classement", resume(P), [[EN ? "Level in detail" : "Détail du niveau", "", () => niveauMenu(p, P, ici), "recherche"], [EN ? "World rankings" : "Classement mondial", "", () => classementMenu(p, P, ici), "classement"]], back);
}

/** Depuis la carte */
vers.pays = (p) => paysMenu(p); vers.voyager = voyager; vers.acces = accesMenu; vers.puits = puits;
vers.diplomatie = (p, P, Q, back) => (Q ? paysFiche(p, P, Q, back) : diplomatieMenu(p, P, back)); vers.resume = (p, Q, back) => boutons(p, nomColore(Q), resume(Q), [], back);
/** Le registre en main : le menu du pays ; accroupi, la carte */
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId !== "arsenal:registre_pays" || system.currentTick < state(p).menu) return; own(p, "clic"); (p.isSneaking ? carteMenu(p) : paysMenu(p)).catch(() => { state(p).menu = 0; }); });
// ---------- accès rapide : aucune touche libre pour un addon, alors trois appuis rapides sur s'accroupir
/** @type {Map<string, number[]>} */
const appuis = new Map();
world.afterEvents.playerButtonInput.subscribe(({ player: p, button, newButtonState }) => {
  if (button !== InputButton.Sneak || newButtonState !== ButtonState.Pressed) return;
  const now = system.currentTick, l = (appuis.get(p.id) ?? []).filter((t) => now - t <= 24); l.push(now); appuis.set(p.id, l); if (l.length < 3) return;
  appuis.delete(p.id); if (!opt(p, "accpays") || now < state(p).menu || enPartie(p) || absent(p) || occupe(p) || quiet(() => p.isFlying)) return;
  own(p, "clic"); paysMenu(p).catch(() => { state(p).menu = 0; });
});
/** À l'arrivée : le registre offert une fois, et le mode d'emploi tant qu'on n'a pas de pays */
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (!initialSpawn) return;
  system.runTimeout(() => quiet(() => {
    if (!p.isValid || enPartie(p) || PA.paysDe(p.id)) return;
    if (!p.getDynamicProperty("arsenal:registre")) { const s = sac(p); if (s?.emptySlotsCount) { s.addItem(new ItemStack("arsenal:registre_pays", 1)); p.setDynamicProperty("arsenal:registre", true); } }
    p.sendMessage(EN ? "§6[COUNTRY] §fCreate your country: type §a/pays§f, sneak §a3 times quickly§f, or use the §aCountry Register§f." : "§6[PAYS] §fCrée ton pays : tape §a/pays§f, accroupis-toi §a3 fois vite§f, ou utilise le §aRegistre du pays§f.");
  }), 140);
});
world.beforeEvents.playerLeave.subscribe(({ player }) => { appuis.delete(player.id); });
/** Tout ce qui se règle, à part : le menu du pays reste court */
async function gouverner(p, P, back = undefined) {
  const again = () => (PA.paysDe(p.id) === P ? gouverner(p, P, back) : paysMenu(p)), pres = PA.president(P, p.id), l = [];
  if (PA.peut(P, p.id, "claim")) l.push([marcheurs.has(p.id) ? (EN ? "§2Claim while walking: on" : "§2Revendiquer en marchant : oui") : (EN ? "Claim while walking: off" : "Revendiquer en marchant : non"), EN ? "each chunk you enter" : "chaque chunk où tu entres", () => { if (!marcheurs.delete(p.id)) { marcheurs.add(p.id); if (p.dimension.id === MONDE) prendre(P, Math.floor(p.location.x) >> 4, Math.floor(p.location.z) >> 4); } own(p, "menu_ok"); return again(); }]);
  if (pres) {
    const bascule = (fait) => { if (PA.president(P, p.id)) { fait(); PA.garderPays(); own(p, "menu_ok"); } return again(); };
    l.push([EN ? "Permissions" : "Permissions", EN ? "who can do what, rank by rank" : "qui peut faire quoi, grade par grade", () => droitsMenu(p, P, again), "membres"]);
    l.push([EN ? "Who can join" : "Qui peut entrer", P.ou ? (EN ? "§2open: anyone, as a recruit" : "§2ouvert : tout le monde, comme recrue") : (EN ? "by invitation only" : "sur invitation seulement"), () => bascule(() => { P.ou = !P.ou; }), "accueil"]);
    l.push([EN ? "Name, colour and motto" : "Nom, couleur et devise", P.de ?? "", async () => { const r = await fiche(p, P); if (r && PA.president(P, p.id)) { P.de = r.de; if (PA.renommerPays(P, r.nom, r.c)) annoncer(PA.membresPays(P), (EN ? "The country is now " : "Le pays s'appelle maintenant ") + nomColore(P)); } return again(); }]);
    l.push([EN ? "Invite a faction" : "Inviter une faction", EN ? "its leader accepts from the menu" : "son chef accepte depuis le menu", () => inviterMenu(p, P, again), "ajouter"]);
    if (P.f.length > 1) l.push([EN ? "Manage factions" : "Gérer les factions", EN ? "exclude or move the capital" : "exclure ou changer de capitale", () => gerer(p, P, again), "faction"]);
    l.push([EN ? "Rights of allies on your land" : "Droits des alliés sur vos terres", droitsAllies()[P.al ?? 1], () => { if (PA.president(P, p.id)) { P.al = ((P.al ?? 1) + 1) % 4; PA.garderPays(); own(p, "menu_ok"); } return again(); }]);
    l.push([EN ? "Chest: who can take" : "Coffre : qui peut retirer", PA.seuil(P, "retirer") > 1 ? (EN ? "now: leaders and officers" : "en ce moment : chefs et officiers") : (EN ? "now: everyone" : "en ce moment : tout le monde"), () => { if (PA.president(P, p.id)) { PA.reglerRetrait(P, PA.seuil(P, "retirer") > 1 ? 0 : 1); own(p, "menu_ok"); } return again(); }]);
    l.push([EN ? "§4Dissolve the country" : "§4Dissoudre le pays", "", async () => {
      if (PA.coffre(P).l.length) { echec(p, EN ? "Empty the country chest first" : "Vide d'abord le coffre du pays"); return again(); }
      if (!(await confirmer(p, EN ? "Dissolve" : "Dissoudre", EN ? `§7The factions of §f${P.n}§7 become independent again. They keep their bases.` : `§7Les factions de §f${P.n}§7 redeviennent indépendantes. Elles gardent leurs bases.`, EN ? "§4Dissolve" : "§4Dissoudre"))) return again();
      const G = PA.membresPays(P); if (PA.president(P, p.id) && PA.tousPays().includes(P)) { if (PA.dissoudrePays(P)) annoncer(G, EN ? `The country ${P.n} has been dissolved` : `Le pays ${P.n} a été dissous`); else echec(p, EN ? "Empty the country chest first" : "Vide d'abord le coffre du pays"); }
      return again();
    }]);
  }
  return B_GOUV(p, EN ? "Govern" : "Gouverner", "", l, back);
}
const droitsAllies = () => (EN ? ["now: nothing", "now: doors", "now: doors and chests", "now: everything, even building"] : ["en ce moment : rien", "en ce moment : les portes", "en ce moment : portes et coffres", "en ce moment : tout, même construire"]);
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
    else if (PA.inviterFaction(P, F)) { const q = enLigne(F.chef); if (q) { dire(q, (EN ? `${p.name} invites your faction to the country ` : `${p.name} invite ta faction dans le pays `) + nomColore(P) + (EN ? "§f. Accept it with §a/pays" : "§f. Accepte avec §a/pays")); own(q, "menu_ok"); hud(q, (EN ? "§6Country invitation: §f/pays" : "§6Invitation de pays : §f/pays"), 80); } }
    return inviterMenu(p, P, back);
  }]);
  return B_GOUV(p, EN ? "Invite a faction" : "Inviter une faction", libres.length ? (EN ? "§7Factions without a country." : "§7Factions sans pays.") : (EN ? "§7No faction available: each one already has a country." : "§7Aucune faction disponible : toutes ont déjà un pays."), l, back);
}

async function gerer(p, P, back) {
  const ici = () => gerer(p, P, back), l = PA.membresPays(P).filter((G) => G.i !== P.cap).map((G) => [nomColore(G), G.m.map((q) => q.n).join(", "), () => B_GOUV(p, nomColore(G), "", [
    [EN ? "Make it the capital" : "En faire la capitale", EN ? "its leader becomes president" : "son chef devient président", () => { if (PA.president(P, p.id) && PA.nommerCapitale(P, G)) annoncer(PA.membresPays(P), nomColore(G) + (EN ? "§f is now the capital" : "§f est maintenant la capitale")); return paysMenu(p); }],
    [EN ? "§4Exclude" : "§4Exclure", "", async () => {
      if (!(await confirmer(p, EN ? "Exclude" : "Exclure", EN ? `§7Exclude §f${G.n}§7? The faction keeps its bases, but loses access to the chest.` : `§7Exclure §f${G.n}§7 ? La faction garde ses bases, mais n'a plus accès au coffre.`, EN ? "§4Exclude" : "§4Exclure"))) return ici();
      if (PA.president(P, p.id)) { const T = PA.membresPays(P); if (PA.sortir(P, G)) annoncer(T, nomColore(G) + (EN ? "§f was excluded from the country" : "§f a été exclue du pays")); }
      return ici();
    }],
  ], ici)]);
  return B_GOUV(p, "Factions", "", l, back);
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

export async function coffreMenu(p, P, back = undefined) {
  if (!permis(p, P)) return;
  const C = PA.coffre(P), ici = () => coffreMenu(p, P, back), peut = PA.peutRetirer(P, p.id), l = [[EN ? "§l§2Deposit" : "§l§2Déposer", EN ? "from your inventory" : "depuis ton inventaire", () => deposerMenu(p, P, ici), MENU + "ajouter"]];
  for (const c of C.l) l.push([ligne(nomObjet(c.t, c.n), ` §8x${c.a}`), c.e ? (EN ? "enchanted" : "enchanté") : "", () => retirerMenu(p, P, c.u, ici), image(c.t)]);
  if (C.j.length) l.push([EN ? "History" : "Historique", EN ? "who deposited, who took" : "qui a déposé, qui a retiré", () => historique(p, P, ici), MENU + "historique"]);
  return B_COFFRE(p, EN ? "Country chest" : "Coffre du pays", (EN ? `§7${C.l.length} of ${PA.places(P)} slots used. ` : `§7${C.l.length} places sur ${PA.places(P)}. `) + (peut ? (EN ? "Tap an item to take it." : "Touche un objet pour le prendre.") : (EN ? "§cYour rank does not let you take items." : "§cTon grade ne permet pas de retirer.")), l, back);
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
  return B_COFFRE(p, EN ? "Deposit" : "Déposer", l.length ? (EN ? "§7Tap an item: the whole stack goes into the chest." : "§7Touche un objet : toute la pile va dans le coffre.") : (EN ? "§7Your inventory is empty." : "§7Ton inventaire est vide."), l, back);
}

async function retirerMenu(p, P, u, back) {
  if (!permis(p, P)) return;
  if (!PA.peutRetirer(P, p.id)) { echec(p, EN ? "Your rank does not let you take items" : "Ton grade ne permet pas de retirer"); return back(); }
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
  return B_COFFRE(p, EN ? "History" : "Historique", ligne(...x), [], back);
}
