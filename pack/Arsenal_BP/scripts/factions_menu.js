import { EN } from "./langue.js";
import { system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { gens, quiet, own, hud, state, ask } from "./main.js";
import { tousForts } from "./forts.js";
import * as FA from "./factions.js";
import { paysDeFaction, retenue } from "./pays.js";
import { paysMenu } from "./pays_menu.js";
// ===================== LE MENU DES FACTIONS =====================
const RETOUR = () => (EN ? "Back" : "Retour"), FLECHE = "textures/ui/arrow_left";
export const couleurs = () => (EN ? ["Blue", "Red", "Green", "Yellow", "Pink", "Orange", "Aqua", "Purple"] : ["Bleu", "Rouge", "Vert", "Jaune", "Rose", "Orange", "Turquoise", "Violet"]);
export const enLigne = (id) => gens().find((q) => q.id === id);
const dire = (p, t) => quiet(() => p.sendMessage("§6[FACTION] §f" + t));
/** Message à tous les membres connectés, sauf un */
function annoncer(F, t, sauf) { for (const q of F.m) { const p = q.id !== sauf && enLigne(q.id); if (p) { dire(p, t); own(p, "menu_ok", 0.7); } } }
function echec(p, t) { own(p, "etabli_erreur"); dire(p, "§c" + t); }

export async function boutons(p, titre, corps, l, retour) {
  const f = new ActionFormData().title(titre).body(corps);
  for (const [n, d, , ic] of l) f.button(!d ? n : typeof n === "string" ? `${n}\n§8${d}` : { rawtext: [...n.rawtext, { text: `\n§8${d}` }] }, ic);
  f.button(RETOUR(), FLECHE);
  const i = await ask(p, f);
  if (i === undefined) return;
  return i >= l.length ? retour?.() : l[i][2]();
}
export async function confirmer(p, titre, corps, oui) {
  return (await ask(p, new ActionFormData().title(titre).body(corps).button(oui).button(RETOUR(), FLECHE))) === 0;
}
export async function ask_(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; return r && !r.canceled ? r : undefined; }

/** Nom et couleur, pour créer ou modifier */
async function fiche(p, F) {
  const f = new ModalFormData().title(F ? (EN ? "Name and colour" : "Nom et couleur") : (EN ? "New faction" : "Nouvelle faction"))
    .textField(EN ? `Name §8(2 to ${FA.NOM_MAX} characters)` : `Nom §8(2 à ${FA.NOM_MAX} caractères)`, EN ? "The Iron Wolves" : "Les Loups", { defaultValue: F?.n ?? "" })
    .dropdown(EN ? "Colour" : "Couleur", couleurs(), { defaultValueIndex: F?.c ?? 0 }).submitButton(F ? (EN ? "Save" : "Enregistrer") : (EN ? "Create" : "Créer"));
  const r = await ask_(p, f);
  if (!r?.formValues) return undefined;
  const nom = FA.nettoyer(r.formValues[0]), c = Number(r.formValues[1]) || 0, non = FA.refusNom(nom, F);
  if (non) { echec(p, non === "court" ? (EN ? "The name needs at least 2 characters" : "Le nom doit faire au moins 2 caractères") : (EN ? "This name is already taken" : "Ce nom est déjà pris")); return undefined; }
  return { nom, c };
}

export async function factionMenu(p, back) {
  const F = FA.factionDe(p.id), again = () => factionMenu(p, back);
  return F ? membres(p, F, back, again) : sansFaction(p, back, again);
}

async function sansFaction(p, back, again) {
  const inv = FA.invitations(p.id), l = [];
  for (const G of inv) {
    l.push([(EN ? "§l§2Join §r" : "§l§2Rejoindre §r") + FA.nomColore(G), G.m.map((q) => q.n).join(", "), () => { if (FA.factionDe(p.id) || !FA.rejoindre(G, p)) return again(); annoncer(G, EN ? `${p.name} joins the faction` : `${p.name} rejoint la faction`, p.id); dire(p, (EN ? "You joined " : "Tu as rejoint ") + FA.nomColore(G) + (EN ? "§f. Its members' bases are now yours to use." : "§f. Les bases de ses membres sont maintenant utilisables par toi.")); own(p, "menu_ok"); return again(); }]);
    l.push([(EN ? "§4Decline §r" : "§4Refuser §r") + FA.nomColore(G), "", () => { FA.refuser(G, p.id); return again(); }]);
  }
  l.push([EN ? "§lCreate a faction" : "§lCréer une faction", EN ? "you lead it and invite your friends" : "tu la diriges et tu invites tes amis", async () => {
    const r = await fiche(p); if (!r) return again();
    const G = FA.creer(p, r.nom, r.c); if (G) { own(p, "menu_ok"); dire(p, (EN ? "Faction created: " : "Faction créée : ") + FA.nomColore(G)); }
    return again();
  }]);
  return boutons(p, "Faction", EN ? `§7Members of a faction share their bases: each one can command them, fire, repair and pass the doors.\n\n§f${inv.length ? "You have been invited." : "You are not in a faction."}` : `§7Les membres d'une faction partagent leurs bases : chacun peut les commander, tirer, réparer et passer les portes.\n\n§f${inv.length ? "Tu as une invitation." : "Tu n'es dans aucune faction."}`, l, back);
}

async function membres(p, F, back, again) {
  const chef = F.chef === p.id, ids = new Set(F.m.map((q) => q.id));
  const gensF = F.m.map((q) => `${enLigne(q.id) ? "§a●" : "§8●"} §f${q.n}${q.id === F.chef ? (EN ? " §6(leader)" : " §6(chef)") : ""}`).join("\n");
  const bases = tousForts().filter((o) => ids.has(o.o)).map((o) => `§8- §f${o.n} §7${EN ? "by" : "de"} ${F.m.find((q) => q.id === o.o)?.n ?? o.on} §8${Math.floor(o.x)} ${Math.floor(o.z)}`).join("\n");
  const corps = (EN ? "§7Members\n" : "§7Membres\n") + gensF + (EN ? "\n\n§7Shared bases\n" : "\n\n§7Bases partagées\n") + (bases || (EN ? "§8none yet: any member can place one" : "§8aucune pour l'instant : chaque membre peut en poser une"));
  const l = [], P = paysDeFaction(F), plein = () => { if (!retenue(F)) return false; echec(p, EN ? "Empty the country chest first: your faction is the last one in it" : "Vide d'abord le coffre du pays : ta faction est la dernière dedans"); return true; };
  l.push([EN ? "Country" : "Pays", P ? FA.nomColore(P) : (EN ? "unite several factions, with a shared chest" : "réunir plusieurs factions, avec un coffre commun"), () => paysMenu(p, again)]);
  if (chef) {
    l.push([EN ? "§lInvite a player" : "§lInviter un joueur", EN ? "they accept from their own menu" : "il accepte depuis son menu", () => inviterMenu(p, F, again)]);
    if (F.m.length > 1) l.push([EN ? "Manage members" : "Gérer les membres", EN ? "exclude or hand over the lead" : "exclure ou passer le commandement", () => gerer(p, F, again)]);
    l.push([EN ? "Name and colour" : "Nom et couleur", "", async () => { const r = await fiche(p, F); if (r && F.chef === p.id && FA.renommer(F, r.nom, r.c)) annoncer(F, (EN ? "The faction is now " : "La faction s'appelle maintenant ") + FA.nomColore(F)); return again(); }]);
    l.push([EN ? "§4Disband the faction" : "§4Dissoudre la faction", "", async () => {
      if (plein()) return again();
      if (!(await confirmer(p, EN ? "Disband" : "Dissoudre", EN ? `§7Everyone leaves §f${F.n}§7. Each base stays with the player whose name it carries.` : `§7Tout le monde quitte §f${F.n}§7. Chaque base reste au joueur dont elle porte le nom.`, EN ? "§4Disband" : "§4Dissoudre"))) return again();
      if (F.chef !== p.id || plein()) return again();
      annoncer(F, EN ? "The faction has been disbanded" : "La faction a été dissoute"); FA.dissoudre(F); return again();
    }]);
  }
  l.push([EN ? "§cLeave the faction" : "§cQuitter la faction", "", async () => {
    if (F.m.length === 1 && plein()) return again();
    const seul = F.m.length === 1, texte = seul
      ? (EN ? "§7You are the last member: the faction disappears, and your bases stay yours." : "§7Tu es le dernier membre : la faction disparaît, et tes bases restent à toi.")
      : (EN ? "§7You will no longer use the faction's bases. §fThe ones you placed stay with it§7: they go to the leader." : "§7Tu n'utiliseras plus les bases de la faction. §fCelles que tu as posées lui restent§7 : elles passent au chef.");
    if (!(await confirmer(p, EN ? "Leave" : "Quitter", texte, EN ? "§cLeave" : "§cQuitter"))) return again();
    if (F.m.length === 1 && plein()) return again();
    if (FA.factionDe(p.id) === F && FA.retirer(F, p.id)) { annoncer(F, EN ? `${p.name} left the faction` : `${p.name} a quitté la faction`); dire(p, EN ? "You left the faction" : "Tu as quitté la faction"); }
    return again();
  }]);
  return boutons(p, FA.nomColore(F), corps, l, back);
}

async function inviterMenu(p, F, back) {
  const libres = gens().filter((q) => !FA.factionDe(q.id));
  const l = libres.map((q) => [q.name, F.inv.includes(q.id) ? (EN ? "invited, tap to cancel" : "invité, toucher pour annuler") : (EN ? "tap to invite" : "toucher pour inviter"), () => {
    if (F.chef !== p.id) return;
    if (F.inv.includes(q.id)) FA.refuser(F, q.id);
    else if (FA.inviter(F, q.id) && q.isValid) { dire(q, (EN ? `${p.name} invites you to ` : `${p.name} t'invite dans `) + FA.nomColore(F) + (EN ? "§f. Accept it with §a/arsenal:faction" : "§f. Accepte avec §a/arsenal:faction")); own(q, "menu_ok"); hud(q, (EN ? "§6Faction invitation: §f/arsenal:faction" : "§6Invitation de faction : §f/arsenal:faction"), 80); }
    return inviterMenu(p, F, back);
  }]);
  return boutons(p, EN ? "Invite" : "Inviter", libres.length ? (EN ? "§7Connected players without a faction." : "§7Joueurs connectés sans faction.") : (EN ? "§7No player available: they must be connected and not in another faction." : "§7Aucun joueur disponible : il doit être connecté et sans faction."), l, back);
}

async function gerer(p, F, back) {
  const l = F.m.filter((q) => q.id !== p.id).map((q) => [q.n, enLigne(q.id) ? (EN ? "connected" : "connecté") : (EN ? "away" : "absent"), () => membre(p, F, q, () => gerer(p, F, back))]);
  return boutons(p, EN ? "Members" : "Membres", "", l, back);
}
async function membre(p, F, q, back) {
  return boutons(p, q.n, "", [
    [EN ? "Make leader" : "Nommer chef", EN ? "you become a regular member" : "tu redeviens simple membre", () => { if (F.chef === p.id && FA.nommerChef(F, q.id)) annoncer(F, EN ? `${q.n} now leads the faction` : `${q.n} dirige maintenant la faction`); return factionMenu(p); }],
    [EN ? "§4Exclude" : "§4Exclure", "", async () => {
      if (!(await confirmer(p, EN ? "Exclude" : "Exclure", EN ? `§7Exclude §f${q.n}§7? They lose access to the bases. The ones they placed stay with the faction, under your name.` : `§7Exclure §f${q.n}§7 ? Il perd l'accès aux bases. Celles qu'il a posées restent à la faction, à ton nom.`, EN ? "§4Exclude" : "§4Exclure"))) return back();
      if (F.chef === p.id && FA.retirer(F, q.id)) { annoncer(F, EN ? `${q.n} was excluded` : `${q.n} a été exclu`); const o = enLigne(q.id); if (o) dire(o, (EN ? "You were excluded from " : "Tu as été exclu de ") + FA.nomColore(F)); }
      return back();
    }],
  ], back);
}
