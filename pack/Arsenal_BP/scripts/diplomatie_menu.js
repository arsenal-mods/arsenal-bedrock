import { EN } from "./langue.js";
import { ModalFormData } from "@minecraft/server-ui";
import { gens, own, quiet } from "./main.js";
import { nomColore } from "./factions.js";
import { ask_, boutons, confirmer, enLigne } from "./factions_menu.js";
import { cadre, capitale, coffre, habitants, membresPays, paysNo, president, recherche, tousPays } from "./pays.js";
import { accepter, annuler, coloniesDe, declarer, demander, demandeEntre, demandes, empireDe, lien, palmares, refusDemande, rompre } from "./diplomatie.js";
import { claims, faible, puissance, regles } from "./territoire.js";
import { arreter, assautDe, attente, crier, FORMATS, lancerAssaut, refusAssaut } from "./assaut_pays.js";
// ===================== MENUS : DIPLOMATIE, GUERRE, CLASSEMENT =====================
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t));
const echec = (p, t) => { own(p, "etabli_erreur"); dire(p, "§c" + t); };
export const niveau = (P) => 1 + Object.values(P.re ?? {}).reduce((s, n) => s + n, 0);
export function note(P) { const s = palmares(P.i); return claims(P.i) * 2 + (niveau(P) - 1) * 10 + s.v * 25 + s.k * 2 + coloniesDe(P.i).length * 15 + coffre(P).l.length; }
const MOTIFS = () => (EN ? ["Conquest", "Revenge", "Resources", "Border dispute", "Betrayal", "Provocation"] : ["Conquête", "Vengeance", "Ressources", "Conflit de frontière", "Trahison", "Provocation"]);
function relation(P, Q) {
  const r = lien(P.i, Q.i); if (!r) return EN ? "§7neutral" : "§7neutre";
  return { allie: EN ? "§aally" : "§aallié", treve: EN ? "§etruce" : "§etrêve", guerre: EN ? "§cat war" : "§cen guerre", colonie: r.a === P.i ? (EN ? "§byour colony" : "§bvotre colonie") : (EN ? "§byour empire" : "§bvotre empire") }[r.t];
}
const NOMS = () => ({ allie: EN ? "an alliance" : "une alliance", treve: EN ? "a truce" : "une trêve", colonie: EN ? "to become its colony" : "de devenir sa colonie", paix0: EN ? "peace, with no winner" : "la paix, sans vainqueur", paix1: EN ? "peace: it submits and becomes your colony" : "la paix : il se soumet et devient votre colonie", paix2: EN ? "peace, if you become its colony" : "la paix, si vous devenez sa colonie" });

export async function diplomatieMenu(p, P, back) {
  const ici = () => diplomatieMenu(p, P, back), pres = president(P, p.id), l = [];
  if (pres) for (const q of demandes(P.i)) {
    const Q = paysNo(q.de); if (!Q) continue;
    l.push([(EN ? "§l§2Accept: §r" : "§l§2Accepter : §r") + nomColore(Q), (EN ? "asks for " : "demande ") + NOMS()[q.t], async () => {
      if (/colonie|paix2/.test(q.t) && !(await confirmer(p, EN ? "Colony" : "Colonie", EN ? `§7You become a colony of §f${Q.n}§7: you no longer target each other, and it enters any war declared on you. You can break free later.` : `§7Vous devenez une colonie de §f${Q.n}§7 : vous ne vous visez plus, et il entre en guerre si l'on vous attaque. Vous pourrez vous libérer plus tard.`, EN ? "§2Accept" : "§2Accepter"))) return ici();
      if (president(P, p.id) && accepter(q)) { arreter(P.i, Q.i); crier([P.i, Q.i], `${nomColore(P)} §7/ ${nomColore(Q)}§f : ` + (EN ? "agreement signed, " : "accord signé, ") + relation(P, Q)); } return ici();
    }], [(EN ? "§4Refuse: §r" : "§4Refuser : §r") + nomColore(Q), "", () => { if (president(P, p.id)) { annuler(q); crier([Q.i], nomColore(P) + (EN ? "§f turned down your request" : "§f a refusé votre demande")); } return ici(); }]);
  }
  const autres = tousPays().filter((Q) => Q !== P); for (const Q of autres) l.push([nomColore(Q), relation(P, Q), () => paysFiche(p, P, Q, ici)]);
  return boutons(p, EN ? "Diplomacy" : "Diplomatie", autres.length ? (EN ? "§7Tap a country to see it, sign a treaty or declare war." : "§7Touche un pays pour le voir, signer un traité ou déclarer la guerre.") : (EN ? "§7You are the only country for now." : "§7Vous êtes le seul pays pour l'instant."), l, back);
}

export function resume(Q) {
  const C = capitale(Q), s = palmares(Q.i), E = empireDe(Q.i), col = coloniesDe(Q.i).map((i) => paysNo(i)?.n).filter(Boolean), en = habitants(Q), on = en.filter((q) => enLigne(q.id)).length;
  return (EN ? `§7President §f${C?.m.find((q) => q.id === C.chef)?.n ?? "-"}\n§7Factions §f${membresPays(Q).map((F) => F.n).join(", ")}\n§7Members §f${en.length}§7, online §f${on}\n§7Level §f${niveau(Q)}§7, score §f${note(Q)}\n§7Claims §f${claims(Q.i)}§7, power §f${regles.illim ? "unlimited" : Math.floor(puissance(Q))}` : `§7Président §f${C?.m.find((q) => q.id === C.chef)?.n ?? "-"}\n§7Factions §f${membresPays(Q).map((F) => F.n).join(", ")}\n§7Membres §f${en.length}§7, connectés §f${on}\n§7Niveau §f${niveau(Q)}§7, note §f${note(Q)}\n§7Claims §f${claims(Q.i)}§7, puissance §f${regles.illim ? "illimitée" : Math.floor(puissance(Q))}`)
    + (faible(Q) ? (EN ? "\n§6More claims than power: neighbours can take its borders" : "\n§6Plus de claims que de puissance : ses voisins peuvent prendre ses bords") : "") + (EN ? `\n§7Assaults §a${s.v} won§7, §c${s.d} lost` : `\n§7Assauts §a${s.v} gagnés§7, §c${s.d} perdus`) + (E ? (EN ? "\n§7Colony of §f" : "\n§7Colonie de §f") + paysNo(E)?.n : "") + (col.length ? "\n§7Colonies §f" + col.join(", ") : "");
}
async function paysFiche(p, P, Q, back) {
  const ici = () => paysFiche(p, P, Q, back), pres = president(P, p.id), r = lien(P.i, Q.i), l = []; if (!tousPays().includes(Q) || !tousPays().includes(P)) return back();
  let corps = resume(Q) + (EN ? "\n\n§7Between you: " : "\n\n§7Entre vous : ") + relation(P, Q);
  if (r?.t === "guerre") { const m = r.a === P.i ? 0 : 1, k = r.k ?? [0, 0], v = r.v ?? [0, 0]; corps += (EN ? `\n§7Reason §f${MOTIFS()[r.w ?? 0]}\n§7Kills §f${k[m]} - ${k[1 - m]}§7, assaults §f${v[m]} - ${v[1 - m]}` : `\n§7Motif §f${MOTIFS()[r.w ?? 0]}\n§7Éliminations §f${k[m]} - ${k[1 - m]}§7, assauts §f${v[m]} - ${v[1 - m]}`); }
  if (r?.t === "guerre" && cadre(P, p.id)) l.push([EN ? "§l§4Launch an assault" : "§l§4Lancer un assaut", EN ? "capture zones, claims to win" : "zones à tenir, claims à gagner", () => assautMenu(p, P, Q, ici)]);
  if (pres) {
    const prop = (t, n, d) => { if (refusDemande(P.i, Q.i, t)) return; const q = demandeEntre(P.i, Q.i, t); l.push([n, q ? (EN ? "§6sent, tap to cancel" : "§6envoyée, toucher pour annuler") : d, () => {
      if (!president(P, p.id)) return; const o = demandeEntre(P.i, Q.i, t), inv = demandeEntre(Q.i, P.i, t);
      if (o) annuler(o); else if (inv && /allie|treve|paix0/.test(t)) { if (accepter(inv)) { arreter(P.i, Q.i); crier([P.i, Q.i], `${nomColore(P)} §7/ ${nomColore(Q)}§f : ` + (EN ? "agreement signed, " : "accord signé, ") + relation(P, Q)); } }
      else if (demander(P.i, Q.i, t)) { own(p, "menu_ok"); crier([Q.i], nomColore(P) + (EN ? "§f asks for " : "§f demande ") + NOMS()[t] + (EN ? "§f. Answer with §a/arsenal:pays" : "§f. Réponds avec §a/arsenal:pays")); } return ici(); }]); };
    prop("paix0", EN ? "§2Offer peace" : "§2Proposer la paix", EN ? "no winner, a truce follows" : "sans vainqueur, une trêve suit"); prop("paix1", EN ? "Surrender" : "Capituler", EN ? "we become its colony" : "nous devenons sa colonie"); prop("paix2", EN ? "Demand surrender" : "Exiger la capitulation", EN ? "it becomes our colony" : "il devient notre colonie");
    prop("allie", EN ? "§2Offer an alliance" : "§2Proposer une alliance", EN ? "defenses no longer target each other" : "les défenses ne se visent plus"); prop("treve", EN ? "Offer a truce" : "Proposer une trêve", EN ? "no war while it lasts" : "pas de guerre tant qu'elle dure"); prop("colonie", EN ? "Offer to colonise" : "Proposer de coloniser", EN ? "you protect it, +5 power for you" : "vous le protégez, +5 de puissance pour vous");
    if (r && r.t !== "guerre") l.push([r.t === "colonie" ? (r.a === P.i ? (EN ? "§cFree this colony" : "§cLibérer cette colonie") : (EN ? "§cLeave the empire" : "§cQuitter l'empire")) : (EN ? "§cBreak the treaty" : "§cRompre l'accord"), "", async () => {
      if (!(await confirmer(p, EN ? "Break" : "Rompre", EN ? `§7You become neutral with §f${Q.n}§7 again.` : `§7Vous redevenez neutres avec §f${Q.n}§7.`, EN ? "§cConfirm" : "§cConfirmer"))) return ici();
      if (president(P, p.id) && rompre(P.i, Q.i)) crier([P.i, Q.i], nomColore(P) + (EN ? "§f breaks the treaty with " : "§f rompt l'accord avec ") + nomColore(Q)); return ici(); }]);
    if (!r || (r.t === "colonie" && r.b === P.i)) l.push([r ? (EN ? "§4War of independence" : "§4Guerre d'indépendance") : (EN ? "§4Declare war" : "§4Déclarer la guerre"), "", async () => {
      const f = await ask_(p, new ModalFormData().title(EN ? "Declare war" : "Déclarer la guerre").dropdown((EN ? "Reason for war on " : "Motif de guerre contre ") + Q.n, MOTIFS(), { defaultValueIndex: 0 }).submitButton(EN ? "Declare" : "Déclarer")); if (!f?.formValues) return ici();
      const w = Number(f.formValues[0]) || 0, t = president(P, p.id) && declarer(P.i, Q.i, w); if (t) for (const q of gens()) dire(q, `§4§l${EN ? "WAR" : "GUERRE"}§r §f: ${nomColore(P)} §7${EN ? "against" : "contre"} ${t.map((i) => nomColore(paysNo(i))).join("§7, ")} §8(${MOTIFS()[w]})`); return ici(); }]);
  }
  return boutons(p, nomColore(Q), corps, l, back);
}
async function assautMenu(p, P, Q, back) {
  const non = refusAssaut(P.i, Q.i), A = assautDe(P.i);
  if (non) { echec(p, { guerre: EN ? "You are not at war" : "Vous n'êtes pas en guerre", encours: EN ? "An assault is already under way" + (A ? "" : " for this country") : "Un assaut est déjà en cours" + (A ? "" : " pour ce pays"), terreA: EN ? "You need at least one claim" : "Il vous faut au moins un claim", terreB: EN ? "This country has no land to take" : "Ce pays n'a aucune terre à prendre", absent: EN ? "Nobody in this country is online" : "Personne de ce pays n'est connecté", repos: EN ? `Next assault possible in ${attente(P.i, Q.i)} min` : `Prochain assaut possible dans ${attente(P.i, Q.i)} min` }[non] ?? non); return back(); }
  const go = (f) => async () => { if (cadre(P, p.id) && !refusAssaut(P.i, Q.i)) lancerAssaut(P.i, Q.i, f); }, m = (f) => Math.round(FORMATS[f].s.reduce((a, b) => a + b, 0) / 60), n = recherche(P, "mil");
  return boutons(p, EN ? "Assault" : "Assaut", EN ? "§7Get ready, hold the zone on their land, then the one on yours. One point per second alone in the zone, 15 per kill.\n\n§fIf you win, §7you take claims on their border. §fIf you lose, §7each of you loses 5 power.\n\n§cOnce the fight starts, both countries can break, place and loot on the other's land." : "§7Préparation, zone à tenir chez eux, puis zone chez vous. Un point par seconde seuls dans la zone, 15 par élimination.\n\n§fSi vous gagnez, §7vous prenez des claims à leur frontière. §fSi vous perdez, §7chacun perd 5 de puissance.\n\n§cDès que le combat commence, chaque pays peut casser, poser et piller chez l'autre.",
    [[EN ? `§4Short, ${m(0)} min` : `§4Court, ${m(0)} min`, EN ? `${FORMATS[0].n + n} claims at stake` : `${FORMATS[0].n + n} claims en jeu`, go(0)], [EN ? `§4Full, ${m(1)} min` : `§4Complet, ${m(1)} min`, EN ? `${FORMATS[1].n + n} claims at stake` : `${FORMATS[1].n + n} claims en jeu`, go(1)]], back);
}
export async function classementMenu(p, P, back) {
  const l = [...tousPays()].sort((a, b) => note(b) - note(a));
  return boutons(p, EN ? "Rankings" : "Classement", (EN ? "§7Claims, level, assaults won, kills, colonies and chest.\n\n" : "§7Claims, niveau, assauts gagnés, éliminations, colonies et coffre.\n\n") + l.map((Q, i) => `§6${i + 1}. ${nomColore(Q)} §f${note(Q)}`).join("\n"), l.map((Q) => [nomColore(Q), EN ? `level ${niveau(Q)}, ${claims(Q.i)} claims` : `niveau ${niveau(Q)}, ${claims(Q.i)} claims`, () => (Q === P ? boutons(p, nomColore(Q), resume(Q), [], () => classementMenu(p, P, back)) : paysFiche(p, P, Q, () => classementMenu(p, P, back)))]), back);
}
