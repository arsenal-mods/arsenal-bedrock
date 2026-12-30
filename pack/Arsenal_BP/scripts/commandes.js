import { EN } from "./langue.js";
import { CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, system } from "@minecraft/server";
import { ModalFormData } from "./ecrans.js";
import { gens, own, quiet, state } from "./main.js";
import { creer, factionDe, nomColore, NOM_MAX, refusNom, retirer as quitter } from "./factions.js";
import { ask_, enLigne, factionMenu } from "./factions_menu.js";
import { page } from "./ecrans_pays.js";
import { missionsMenu } from "./missions_menu.js";
import { conseilMenu, industrieMenu, ventesMenu } from "./industrie_menu.js";
import * as PA from "./pays.js";
import { paysMenu, coffreMenu } from "./pays_menu.js";
import { diplomatieMenu, niveauMenu, paysFiche, resume, classementMenu } from "./diplomatie_menu.js";
import { amisP } from "./diplomatie.js";
import { banqueMenu, GRADES } from "./banque_menu.js";
import { lireMontant, montant, retirer, solde, verser } from "./banque.js";
import { droitsMenu, grader, inviter, journalMenu, membresMenu, missilesDe, oterPoint, placerCapitale, placerPoint, pointsMenu, rejoindre, voyager } from "./gestion.js";
import { carteMenu } from "./carte_pays.js";
import { marcheurs, RAISON } from "./frontieres.js";
import { claims, MONDE, prendre, puissanceDe, maxi, rendre } from "./territoire.js";
import { rechercheMenu } from "./recherche_menu.js";
import { niveau } from "./niveau.js";
// ===================== COMMANDE /f ET MESSAGES =====================
// /f tout seul ouvre le menu du pays ; /f <action> fait la même chose sans menu. /ff parle à son pays, /fa à ses alliés aussi.
const boutons = page("historique"), B_CLASSE = page("classement");
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t)), non = (p, t) => { own(p, "etabli_erreur"); dire(p, "§c" + t); }, oui = (p, t) => { own(p, "menu_ok"); dire(p, t); };
const plat = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const paysNomme = (t) => PA.tousPays().find((P) => plat(P.n) === plat(t)) ?? PA.tousPays().find((P) => t && plat(P.n).startsWith(plat(t)));
const joueurNomme = (t) => gens().find((q) => plat(q.name) === plat(t)) ?? gens().find((q) => t && plat(q.name).startsWith(plat(t)));
const chunk = (p) => [Math.floor(p.location.x) >> 4, Math.floor(p.location.z) >> 4];
/** Ce qui demande un pays : [permission ou "", action] @type {Record<string, [string, (p: any, P: any, t: string) => any]>} */
const DEDANS = {
  chest: ["", (p, P) => coffreMenu(p, P)], home: ["", (p, P) => (P.ca ? voyager(p, P, P.ca) : non(p, EN ? "No capital yet: /f sethome" : "Pas encore de capitale : /f sethome"))], sethome: ["point", (p, P) => placerCapitale(p, P)],
  warp: ["", (p, P, t) => { if (!t) return pointsMenu(p, P); const w = P.wa?.find((q) => plat(q.n) === plat(t)); return w ? voyager(p, P, w) : non(p, EN ? "No point has this name" : "Aucun point ne porte ce nom"); }],
  setwarp: ["point", (p, P, t) => { if (placerPoint(p, P, t)) oui(p, EN ? "Point saved" : "Point enregistré"); }], delwarp: ["point", (p, P, t) => { if (oterPoint(p, P, t)) oui(p, EN ? "Point deleted" : "Point supprimé"); else non(p, EN ? "No point has this name" : "Aucun point ne porte ce nom"); }],
  claim: ["claim", (p, P) => { if (p.dimension.id !== MONDE) return non(p, EN ? "Only in the Overworld" : "Seulement dans le monde normal"); const r = prendre(P, ...chunk(p)); return r ? non(p, RAISON(r).replace(/^./, (k) => k.toUpperCase())) : oui(p, (EN ? "Land claimed. Claims: " : "Terre revendiquée. Claims : ") + claims(P.i)); }],
  unclaim: ["claim", (p, P) => (p.dimension.id === MONDE && rendre(P, ...chunk(p)) ? oui(p, EN ? "Land given up" : "Terre rendue") : non(p, EN ? "This land is not yours" : "Cette terre n'est pas à vous"))],
  autoclaim: ["claim", (p, P) => { const o = !marcheurs.delete(p.id); if (o) { marcheurs.add(p.id); if (p.dimension.id === MONDE) prendre(P, ...chunk(p)); } oui(p, o ? (EN ? "Claiming while you walk" : "Tu revendiques en marchant") : (EN ? "Stopped claiming" : "Tu ne revendiques plus")); }],
  members: ["", (p, P) => membresMenu(p, P)], invite: ["inviter", (p, P, t) => { const q = joueurNomme(t); if (!q) return non(p, EN ? "This player is not connected" : "Ce joueur n'est pas connecté"); return inviter(p, P, q) ? dire(p, EN ? `Invitation sent to ${q.name}` : `Invitation envoyée à ${q.name}`) : non(p, EN ? "Not possible: already in a faction, or invitation cancelled" : "Impossible : il a déjà une faction, ou l'invitation vient d'être annulée"); }],
  promote: ["", (p, P, t) => monter(p, P, t, 1)], demote: ["", (p, P, t) => monter(p, P, t, -1)], perm: ["", (p, P) => (PA.president(P, p.id) ? droitsMenu(p, P) : non(p, EN ? "President only" : "Réservé au président"))],
  deposit: ["", (p, P, t) => { const n = lireMontant(t); return n && verser(P, p.id, p.name, n) ? oui(p, (EN ? "Paid in: " : "Versé : ") + montant(n)) : non(p, EN ? `You have ${montant(solde(p.id))}. Type /f deposit 100` : `Tu as ${montant(solde(p.id))}. Tape /f deposit 100`); }],
  withdraw: ["banque", (p, P, t) => { const n = lireMontant(t); return n && retirer(P, p.id, p.name, n) ? oui(p, (EN ? "Withdrawn: " : "Retiré : ") + montant(n)) : non(p, EN ? "The bank does not hold that much" : "La banque n'a pas cette somme"); }],
  diplo: ["", (p, P, t) => { const Q = paysNomme(t); return Q && Q !== P ? paysFiche(p, P, Q, () => diplomatieMenu(p, P)) : diplomatieMenu(p, P); }], assault: ["", (p, P) => diplomatieMenu(p, P)], industry: ["", (p, P) => industrieMenu(p, P)], goals: ["", (p, P) => missionsMenu(p, P)], council: ["", (p, P) => conseilMenu(p, P)], research: ["", (p, P) => rechercheMenu(p, P)], level: ["", (p, P) => niveauMenu(p, P)], log: ["", (p, P) => journalMenu(p, P)],
  missiles: ["", (p, P) => boutons(p, "Missiles", missilesDe(P).join("\n") || (EN ? "§7Nothing yet." : "§7Rien pour l'instant."), [], undefined)],
  motto: ["", (p, P, t) => { if (!PA.president(P, p.id)) return non(p, EN ? "President only" : "Réservé au président"); P.de = t.replace(/§./g, "").slice(0, 60) || undefined; PA.garderPays(); oui(p, P.de ?? "-"); }],
  leave: ["", (p, P) => { const F = factionDe(p.id); if (!F) return; if (F.chef === p.id) return factionMenu(p); if (quitter(F, p.id)) { PA.consigner(P, "sort", p.name); oui(p, EN ? "You left the country" : "Tu as quitté le pays"); } }],
};
function monter(p, P, t, d) { const q = PA.habitants(P).find((o) => plat(o.n) === plat(t)); if (!q) return non(p, EN ? "Nobody has this name in your country" : "Personne ne porte ce nom dans ton pays"); const n = Math.max(0, Math.min(2, PA.rang(P, q.id) + d)); if (!grader(p, P, q.id, n)) non(p, EN ? "Not possible at this rank" : "Impossible à ce grade"); }
/** Ouvert à tous @type {Record<string, (p: any, t: string) => any>} */
const LIBRE = {
  map: (p) => carteMenu(p), hdv: (p) => ventesMenu(p, PA.paysDe(p.id)), bank: (p) => banqueMenu(p), top: (p) => classementMenu(p, PA.paysDe(p.id)), help: (p) => dire(p, `§7${[...Object.keys(LIBRE), ...Object.keys(DEDANS)].map((k) => "/f " + k).join(", ")}`),
  f: (p, t) => { const Q = t ? paysNomme(t) : PA.paysDe(p.id), P = PA.paysDe(p.id); if (!Q) return non(p, t ? (EN ? "No country has this name" : "Aucun pays ne porte ce nom") : (EN ? "You have no country" : "Tu n'as pas de pays")); return P && P !== Q ? paysFiche(p, P, Q) : B_CLASSE(p, nomColore(Q), resume(Q), [], undefined); },
  list: (p) => dire(p, PA.tousPays().map((P) => `${nomColore(P)} §7${EN ? "level" : "niveau"} ${niveau(P)}, ${PA.habitants(P).filter((q) => enLigne(q.id)).length}/${PA.habitants(P).length}${P.ou ? (EN ? " §aopen" : " §aouvert") : ""}`).join("§f, ") || (EN ? "No country yet" : "Aucun pays pour l'instant")),
  p: (p, t) => { const q = t ? joueurNomme(t) : p; if (!q) return non(p, EN ? "This player is not connected" : "Ce joueur n'est pas connecté"); const P = PA.paysDe(q.id); dire(p, `${q.name} §7: ${P ? `${nomColore(P)}§7, ${GRADES()[PA.rang(P, q.id)]}` : (EN ? "no country" : "sans pays")}, ${EN ? "power" : "puissance"} §f${Math.floor(puissanceDe(q.id))}§7/${maxi(P)}`); },
  join: (p, t) => { const P = paysNomme(t); if (!P) return non(p, EN ? "No country has this name" : "Aucun pays ne porte ce nom"); if (!rejoindre(p, P)) non(p, factionDe(p.id) ? (EN ? "Leave your faction first, or let its leader do it" : "Quitte d'abord ta faction, ou laisse son chef le faire") : (EN ? "This country is by invitation only" : "Ce pays n'accepte que sur invitation")); },
  create: (p, t) => {
    const nom = PA.nettoyer(t), F0 = factionDe(p.id); if (F0 && (F0.chef !== p.id || PA.paysDeFaction(F0))) return non(p, EN ? "You must lead a faction without a country, or have no faction" : "Il faut diriger une faction sans pays, ou n'avoir aucune faction"); const r = PA.refusNomPays(nom); if (r) return non(p, r === "court" ? (EN ? "The name needs at least 2 characters" : "Le nom doit faire au moins 2 caractères") : (EN ? "This name is already taken" : "Ce nom est déjà pris"));
    let fn = nom; for (let k = 2; refusNom(fn); k++) fn = nom.slice(0, NOM_MAX - 3) + " " + k; const F = F0 ?? creer(p, fn, 0), P = F && PA.fonder(F, nom, F.c); if (P) oui(p, (EN ? "Country founded: " : "Pays fondé : ") + nomColore(P)); },
};
export const ACTIONS = [...Object.keys(LIBRE), ...Object.keys(DEDANS)];
export function agir(p, a, t = "") {
  if (!a) return paysMenu(p); if (LIBRE[a]) return LIBRE[a](p, t); const P = PA.paysDe(p.id), D = DEDANS[a]; if (!D) return paysMenu(p);
  if (!P) return non(p, EN ? "You have no country: /pays" : "Tu n'as pas de pays : /pays"); if (D[0] && !PA.peut(P, p.id, D[0])) return non(p, EN ? "Your rank does not allow it" : "Ton grade ne le permet pas"); return D[1](p, P, t);
}
/** Message au pays, et à ses alliés si large */
export async function parler(p, large, t) {
  const P = PA.paysDe(p.id); if (!P) return non(p, EN ? "You have no country" : "Tu n'as pas de pays");
  if (!t) { const r = await ask_(p, new ModalFormData().title(large ? (EN ? "Message to allies" : "Message aux alliés") : (EN ? "Message to the country" : "Message au pays")).textField("Message", "").submitButton(EN ? "Send" : "Envoyer")); t = String(r?.formValues?.[0] ?? ""); }
  t = t.replace(/§./g, "").trim().slice(0, 200); if (!t || PA.paysDe(p.id) !== P) return;
  for (const q of gens()) { const Q = PA.paysDe(q.id); if (Q && (Q === P || (large && amisP(P.i, Q.i)))) quiet(() => q.sendMessage(`${large ? (EN ? "§d[Allies] " : "§d[Alliés] ") : (EN ? "§a[Country] " : "§a[Pays] ")}${large ? nomColore(P) + " " : ""}§f${p.name} §7: §f${t}`)); }
}
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => {
  const mots = Array.from({ length: 6 }, (_, i) => ({ name: i ? "mot" + (i + 1) : "texte", type: CustomCommandParamType.String })), faire = (g) => (/** @type {any} */ o, /** @type {any[]} */ ...a) => {
    const p = /** @type {any} */ (o.sourceEntity); if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => { if (p.isValid) Promise.resolve().then(() => g(p, a)).catch(() => { state(p).menu = 0; }); }, 4); return { status: CustomCommandStatus.Success }; }, joindre = (a) => a.filter((q) => q !== undefined).join(" ");
  reg.registerEnum("arsenal:action", ACTIONS);
  quiet(() => reg.registerCommand({ name: "arsenal:f", description: "Your country / Ton pays : /f map, /f claim, /f home...", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false, optionalParameters: [{ name: "arsenal:action", type: CustomCommandParamType.Enum }, ...mots] }, faire((p, a) => agir(p, a[0], joindre(a.slice(1))))));
  quiet(() => reg.registerCommand({ name: "arsenal:ff", description: "Message to your country / Message à ton pays", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false, optionalParameters: mots }, faire((p, a) => parler(p, false, joindre(a)))));
  quiet(() => reg.registerCommand({ name: "arsenal:fa", description: "Message to your allies / Message à tes alliés", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false, optionalParameters: mots }, faire((p, a) => parler(p, true, joindre(a)))));
});
