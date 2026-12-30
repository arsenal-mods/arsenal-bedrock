import { EN } from "./langue.js";
import { ModalFormData } from "./ecrans.js";
import { gens, own, quiet } from "./main.js";
import { nomColore } from "./factions.js";
import { ask_, confirmer, enLigne } from "./factions_menu.js";
import { page } from "./ecrans_pays.js";
import { capitale, consigner, habitants, membresPays, paysNo, peut, recherche, tousPays } from "./pays.js";
import { accepter, annuler, coloniesDe, declarer, demander, demandeEntre, demandes, empireDe, lien, palmares, refusDemande, rompre } from "./diplomatie.js";
import { claims, faible, maxi, puissance, regles } from "./territoire.js";
import { arreter, assautDe, assauts, attente, BUT, camp, crier, demanderSoutien, ELIMINATION, FORMATS, lancerAssaut, refusAssaut, refusSoutien, repondreSoutien } from "./assaut_pays.js";
import { detail, niveau, note, seuilNiveau } from "./niveau.js";
import { banque, montant } from "./banque.js";
// ===================== MENUS : DIPLOMATIE, GUERRE, CLASSEMENT =====================
const boutons = page("diplo"), B_CLASSE = page("classement");
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t));
const echec = (p, t) => { own(p, "etabli_erreur"); dire(p, "§c" + t); };
const MOTIFS = () => (EN ? ["Conquest", "Revenge", "Resources", "Border dispute", "Betrayal", "Provocation"] : ["Conquête", "Vengeance", "Ressources", "Conflit de frontière", "Trahison", "Provocation"]);
function relation(P, Q) {
  const r = lien(P.i, Q.i); if (!r) return EN ? "§7neutral" : "§7neutre";
  return { allie: EN ? "§aally" : "§aallié", treve: EN ? "§etruce" : "§etrêve", guerre: EN ? "§cat war" : "§cen guerre", colonie: r.a === P.i ? (EN ? "§byour colony" : "§bvotre colonie") : (EN ? "§byour empire" : "§bvotre empire") }[r.t];
}
/** L'accord s'inscrit dans le journal des deux pays */
function signer(P, Q) { const t = NATURES()[lien(P.i, Q.i)?.t ?? ""] ?? "?"; consigner(P, "accord", Q.n, t); consigner(Q, "accord", P.n, t); }
const NATURES = () => /** @type {Record<string, string>} */ ({ allie: EN ? "alliance" : "alliance", treve: EN ? "truce" : "trêve", colonie: EN ? "colony" : "colonie" });
const NOMS = () => ({ allie: EN ? "an alliance" : "une alliance", treve: EN ? "a truce" : "une trêve", colonie: EN ? "to become its colony" : "de devenir sa colonie", paix0: EN ? "peace, with no winner" : "la paix, sans vainqueur", paix1: EN ? "peace: it submits and becomes your colony" : "la paix : il se soumet et devient votre colonie", paix2: EN ? "peace, if you become its colony" : "la paix, si vous devenez sa colonie" });

export async function diplomatieMenu(p, P, back = undefined) {
  const ici = () => diplomatieMenu(p, P, back), pres = peut(P, p.id, "diplo"), l = [];
  if (pres) for (const q of demandes(P.i)) {
    const Q = paysNo(q.de); if (!Q) continue;
    l.push([(EN ? "§l§2Accept: §r" : "§l§2Accepter : §r") + nomColore(Q), (EN ? "asks for " : "demande ") + NOMS()[q.t], async () => {
      if (/colonie|paix2/.test(q.t) && !(await confirmer(p, EN ? "Colony" : "Colonie", EN ? `§7You become a colony of §f${Q.n}§7: you no longer target each other, and it enters any war declared on you. You can break free later.` : `§7Vous devenez une colonie de §f${Q.n}§7 : vous ne vous visez plus, et il entre en guerre si l'on vous attaque. Vous pourrez vous libérer plus tard.`, EN ? "§2Accept" : "§2Accepter"))) return ici();
      if (peut(P, p.id, "diplo") && accepter(q)) { arreter(P.i, Q.i); crier([P.i, Q.i], `${nomColore(P)} §7/ ${nomColore(Q)}§f : ` + (EN ? "agreement signed, " : "accord signé, ") + relation(P, Q)); signer(P, Q); } return ici();
    }], [(EN ? "§4Refuse: §r" : "§4Refuser : §r") + nomColore(Q), "", () => { if (peut(P, p.id, "diplo")) { annuler(q); crier([Q.i], nomColore(P) + (EN ? "§f turned down your request" : "§f a refusé votre demande")); } return ici(); }]);
  }
  for (const A of assauts()) {
    const c = camp(A, P.i), V = nomColore(paysNo(A.a)) + "§r / " + nomColore(paysNo(A.b)); if (!peut(P, p.id, "assaut")) break;
    if (A.a === P.i || A.b === P.i) { for (const [i, k] of A.q) if (k === c) l.unshift([(EN ? "§l§2Accept the support of §r" : "§l§2Accepter le soutien de §r") + nomColore(paysNo(i)), EN ? "it fights at your side in this assault" : "il se bat à vos côtés dans cet assaut", () => { if (peut(P, p.id, "assaut")) repondreSoutien(A, i, true); return ici(); }]); continue; }
    for (const k of [0, 1]) if (!refusSoutien(A, k, P.i)) { const Q = paysNo(k ? A.b : A.a), fait = A.q.some((q) => q[0] === P.i); l.unshift([(EN ? "§l§4Support §r" : "§l§4Soutenir §r") + nomColore(Q), fait ? (EN ? "§6offer sent, waiting for their answer" : "§6proposition envoyée, en attente de leur réponse") : (EN ? "in the assault " : "dans l'assaut ") + V, () => { if (peut(P, p.id, "assaut") && demanderSoutien(A, k, P.i)) { own(p, "menu_ok"); crier([Q.i], nomColore(P) + (EN ? "§f offers its support. Accept it from §a/pays§f, Diplomacy" : "§f propose son soutien. Accepte depuis §a/pays§f, Diplomatie")); } return ici(); }]); }
  }
  const autres = tousPays().filter((Q) => Q !== P); for (const Q of autres) l.push([nomColore(Q), relation(P, Q), () => paysFiche(p, P, Q, ici)]);
  return boutons(p, EN ? "Diplomacy" : "Diplomatie", autres.length ? (EN ? "§7Tap a country to see it, sign a treaty or declare war." : "§7Touche un pays pour le voir, signer un traité ou déclarer la guerre.") : (EN ? "§7You are the only country for now." : "§7Vous êtes le seul pays pour l'instant."), l, back);
}

const LIGNES = () => /** @type {Record<string, string>} */ ({ membres: EN ? "Members" : "Membres", claims: "Claims", relations: EN ? "Treaties" : "Relations", recherche: EN ? "Research" : "Recherche", pib: EN ? "Sales" : "Ventes", machines: EN ? "Machines" : "Machines", ratio: EN ? "Kills per death" : "Éliminations par mort", assauts: EN ? "Assaults won" : "Assauts gagnés", mmr: "MMR" });
export function resume(Q) {
  const C = capitale(Q), s = palmares(Q.i), E = empireDe(Q.i), noms = (l) => l.map((i) => paysNo(i)?.n).filter(Boolean).join(", "), col = noms(coloniesDe(Q.i)), en = habitants(Q), on = en.filter((q) => enLigne(q.id)).length, m = Math.floor(puissance(Q)), rel = (t) => noms(tousPays().filter((R) => R !== Q && lien(R.i, Q.i)?.t === t).map((R) => R.i)), chefs = en.filter((q) => Q.off?.includes(q.id)).map((q) => q.n).join(", "), li = (a, b) => (b ? `\n§7${a} §f${b}` : "");
  return (Q.de ? `§o§7${Q.de}§r\n\n` : "") + (EN ? "§7Level §f" : "§7Niveau §f") + `${niveau(Q)} §8(${note(Q)}/${seuilNiveau(niveau(Q) + 1)})` + li("MMR", String(s.m)) + li(EN ? "President" : "Président", C?.m.find((q) => q.id === C.chef)?.n ?? "-") + li(EN ? "Officers" : "Officiers", chefs) + li("Factions", membresPays(Q).map((F) => F.n).join(", "))
    + li(EN ? "Members" : "Membres", `${en.length}§7, ${EN ? "online" : "connectés"} §f${on}`) + li(EN ? "Power" : "Puissance", regles.illim ? (EN ? "unlimited" : "illimitée") : `${m}/${en.length * maxi(Q)}`) + li("Claims", String(claims(Q.i))) + li(EN ? "Bank" : "Banque", montant(banque(Q)))
    + (faible(Q) ? (EN ? "\n§6More claims than power: neighbours can take its borders" : "\n§6Plus de claims que de puissance : ses voisins peuvent prendre ses bords") : "") + li(EN ? "Assaults" : "Assauts", EN ? `§a${s.v} won§7, §c${s.d} lost` : `§a${s.v} gagnés§7, §c${s.d} perdus`) + li(EN ? "Kills / deaths" : "Éliminations / morts", `${s.k} / ${s.x}`)
    + li(EN ? "Allies" : "Alliés", rel("allie")) + li(EN ? "Truces" : "Trêves", rel("treve")) + li(EN ? "At war with" : "En guerre avec", rel("guerre")) + (E ? li(EN ? "Colony of" : "Colonie de", paysNo(E)?.n) : "") + li("Colonies", col);
}
/** D'où vient le niveau, ligne par ligne */
export function niveauMenu(p, P, back) {
  const n = niveau(P), t = note(P), a = seuilNiveau(n), b = seuilNiveau(n + 1), k = Math.round((20 * (t - a)) / (b - a));
  return B_CLASSE(p, (EN ? "Level " : "Niveau ") + n, `§a${"|".repeat(k)}§j${"|".repeat(20 - k)} §f${t}/${b}\n\n` + detail(P).map(([c, v, q]) => `§7${LIGNES()[c]} §f${v} §8+${q}`).join("\n") + (EN ? "\n\n§7A higher level opens more travel points." : "\n\n§7Un niveau plus haut ouvre plus de points de voyage."), [], back);
}
export async function paysFiche(p, P, Q, back = undefined) {
  const ici = () => paysFiche(p, P, Q, back), pres = peut(P, p.id, "diplo"), r = lien(P.i, Q.i), l = []; if (!tousPays().includes(Q) || !tousPays().includes(P)) return back?.();
  let corps = resume(Q) + (EN ? "\n\n§7Between you: " : "\n\n§7Entre vous : ") + relation(P, Q);
  if (r?.t === "guerre") { const m = r.a === P.i ? 0 : 1, k = r.k ?? [0, 0], v = r.v ?? [0, 0]; corps += (EN ? `\n§7Reason §f${MOTIFS()[r.w ?? 0]}\n§7Kills §f${k[m]} - ${k[1 - m]}§7, assaults §f${v[m]} - ${v[1 - m]}` : `\n§7Motif §f${MOTIFS()[r.w ?? 0]}\n§7Éliminations §f${k[m]} - ${k[1 - m]}§7, assauts §f${v[m]} - ${v[1 - m]}`); }
  if (r?.t === "guerre" && peut(P, p.id, "assaut")) l.push([EN ? "§l§4Launch an assault" : "§l§4Lancer un assaut", EN ? "capture zones, claims to win" : "zones à tenir, claims à gagner", () => assautMenu(p, P, Q, ici)]);
  if (pres) {
    const prop = (t, n, d) => { if (refusDemande(P.i, Q.i, t)) return; const q = demandeEntre(P.i, Q.i, t); l.push([n, q ? (EN ? "§6sent, tap to cancel" : "§6envoyée, toucher pour annuler") : d, () => {
      if (!peut(P, p.id, "diplo")) return; const o = demandeEntre(P.i, Q.i, t), inv = demandeEntre(Q.i, P.i, t);
      if (o) annuler(o); else if (inv && /allie|treve|paix0/.test(t)) { if (accepter(inv)) { arreter(P.i, Q.i); crier([P.i, Q.i], `${nomColore(P)} §7/ ${nomColore(Q)}§f : ` + (EN ? "agreement signed, " : "accord signé, ") + relation(P, Q)); signer(P, Q); } }
      else if (demander(P.i, Q.i, t)) { own(p, "menu_ok"); crier([Q.i], nomColore(P) + (EN ? "§f asks for " : "§f demande ") + NOMS()[t] + (EN ? "§f. Answer with §a/pays" : "§f. Réponds avec §a/pays")); } return ici(); }]); };
    prop("paix0", EN ? "§2Offer peace" : "§2Proposer la paix", EN ? "no winner, a truce follows" : "sans vainqueur, une trêve suit"); prop("paix1", EN ? "Surrender" : "Capituler", EN ? "we become its colony" : "nous devenons sa colonie"); prop("paix2", EN ? "Demand surrender" : "Exiger la capitulation", EN ? "it becomes our colony" : "il devient notre colonie");
    prop("allie", EN ? "§2Offer an alliance" : "§2Proposer une alliance", EN ? "defenses no longer target each other" : "les défenses ne se visent plus"); prop("treve", EN ? "Offer a truce" : "Proposer une trêve", EN ? "no war while it lasts" : "pas de guerre tant qu'elle dure"); prop("colonie", EN ? "Offer to colonise" : "Proposer de coloniser", EN ? "you protect it, +5 power for you" : "vous le protégez, +5 de puissance pour vous");
    if (r && r.t !== "guerre") l.push([r.t === "colonie" ? (r.a === P.i ? (EN ? "§cFree this colony" : "§cLibérer cette colonie") : (EN ? "§cLeave the empire" : "§cQuitter l'empire")) : (EN ? "§cBreak the treaty" : "§cRompre l'accord"), "", async () => {
      if (!(await confirmer(p, EN ? "Break" : "Rompre", EN ? `§7You become neutral with §f${Q.n}§7 again.` : `§7Vous redevenez neutres avec §f${Q.n}§7.`, EN ? "§cConfirm" : "§cConfirmer"))) return ici();
      if (peut(P, p.id, "diplo") && rompre(P.i, Q.i)) { consigner(P, "rompu", Q.n); consigner(Q, "rompu", P.n); crier([P.i, Q.i], nomColore(P) + (EN ? "§f breaks the treaty with " : "§f rompt l'accord avec ") + nomColore(Q)); } return ici(); }]);
    if (!r || (r.t === "colonie" && r.b === P.i)) l.push([r ? (EN ? "§4War of independence" : "§4Guerre d'indépendance") : (EN ? "§4Declare war" : "§4Déclarer la guerre"), "", async () => {
      const f = await ask_(p, new ModalFormData().title(EN ? "Declare war" : "Déclarer la guerre").dropdown((EN ? "Reason for war on " : "Motif de guerre contre ") + Q.n, MOTIFS(), { defaultValueIndex: 0 }).submitButton(EN ? "Declare" : "Déclarer")); if (!f?.formValues) return ici();
      const w = Number(f.formValues[0]) || 0, t = peut(P, p.id, "diplo") && declarer(P.i, Q.i, w); if (t) { for (const i of t) { consigner(P, "guerre", paysNo(i)?.n); consigner(paysNo(i), "guerre", P.n); } } if (t) for (const q of gens()) dire(q, `§4§l${EN ? "WAR" : "GUERRE"}§r §f: ${nomColore(P)} §7${EN ? "against" : "contre"} ${t.map((i) => nomColore(paysNo(i))).join("§7, ")} §8(${MOTIFS()[w]})`); return ici(); }]);
  }
  return boutons(p, nomColore(Q), corps, l, back);
}
async function assautMenu(p, P, Q, back) {
  const non = refusAssaut(P.i, Q.i), A = assautDe(P.i);
  if (non) { echec(p, { treve: EN ? "The Council has voted a world truce" : "Le Conseil a voté une trêve mondiale", guerre: EN ? "You are not at war" : "Vous n'êtes pas en guerre", encours: EN ? "An assault is already under way" + (A ? "" : " for this country") : "Un assaut est déjà en cours" + (A ? "" : " pour ce pays"), terreA: EN ? "You need at least one claim" : "Il vous faut au moins un claim", terreB: EN ? "This country has no land to take" : "Ce pays n'a aucune terre à prendre", absent: EN ? "Nobody in this country is online" : "Personne de ce pays n'est connecté", repos: EN ? `Next assault possible in ${attente(P.i, Q.i)} min` : `Prochain assaut possible dans ${attente(P.i, Q.i)} min` }[non] ?? non); return back(); }
  const go = (f) => async () => { if (peut(P, p.id, "assaut") && !refusAssaut(P.i, Q.i)) lancerAssaut(P.i, Q.i, f); }, m = (f) => Math.round(FORMATS[f].s.reduce((a, b) => a + b, 0) / 60), n = recherche(P, "mil");
  return boutons(p, EN ? "Assault" : "Assaut", EN ? `§7Get ready, hold the zone on their land, then the one on yours. First to §f${BUT} points§7: alone in the zone you score every second, and a kill is worth ${ELIMINATION}.\n\n§7Allied countries can offer their support until you reach 80 points.\n\n§fIf you win, §7you take claims on their border, 25 MMR and 10% of their bank. §fIf you lose, §7it is the other way round, and each of you loses 5 power.\n\n§cOnce the fight starts, both countries can break, place and loot on the other's land.` : `§7Préparation, zone à tenir chez eux, puis zone chez vous. Le premier à §f${BUT} points§7 gagne : seuls dans la zone, vous marquez chaque seconde, et une élimination vaut ${ELIMINATION}.\n\n§7Des pays alliés peuvent proposer leur soutien tant que vous n'avez pas 80 points.\n\n§fSi vous gagnez, §7vous prenez des claims à leur frontière, 25 de MMR et 10 % de leur banque. §fSi vous perdez, §7c'est l'inverse, et chacun perd 5 de puissance.\n\n§cDès que le combat commence, chaque pays peut casser, poser et piller chez l'autre.`,
    [[EN ? `§4Short, ${m(0)} min` : `§4Court, ${m(0)} min`, EN ? `${FORMATS[0].n + n} claims at stake` : `${FORMATS[0].n + n} claims en jeu`, go(0)], [EN ? `§4Full, ${m(1)} min` : `§4Complet, ${m(1)} min`, EN ? `${FORMATS[1].n + n} claims at stake` : `${FORMATS[1].n + n} claims en jeu`, go(1)]], back);
}
export async function classementMenu(p, P, back, tri = 0) {
  const T = /** @type {[string, (Q: any) => number, (n: number) => string][]} */ ([[EN ? "level" : "niveau", note, (n) => String(n)], ["MMR", (Q) => palmares(Q.i).m, (n) => String(n)], [EN ? "wealth" : "richesse", banque, montant], ["claims", (Q) => claims(Q.i), (n) => String(n)]]), [nom, val, dire_] = T[tri], l = [...tousPays()].sort((a, b) => val(b) - val(a)), ici = () => classementMenu(p, P, back, tri), k = (tri + 1) % T.length;
  return B_CLASSE(p, EN ? "Rankings" : "Classement", (EN ? `§7By ${nom}\n\n` : `§7Par ${nom}\n\n`) + l.map((Q, i) => `§6${i + 1}. ${nomColore(Q)} §f${dire_(val(Q))}`).join("\n"), [[(EN ? "Rank by " : "Classer par ") + T[k][0], "", () => classementMenu(p, P, back, k)], ...l.map((Q) => [nomColore(Q), EN ? `level ${niveau(Q)}, ${claims(Q.i)} claims` : `niveau ${niveau(Q)}, ${claims(Q.i)} claims`, () => (!P || Q === P ? B_CLASSE(p, nomColore(Q), resume(Q), [], ici) : paysFiche(p, P, Q, ici))])], back);
}
