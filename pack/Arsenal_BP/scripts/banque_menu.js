import { EN } from "./langue.js";
import { ModalFormData } from "./ecrans.js";
import { creative, gens, own, quiet } from "./main.js";
import { nomColore } from "./factions.js";
import { ask_ } from "./factions_menu.js";
import { page } from "./ecrans_pays.js";
import { consigner, garderPays, paysDe, peut, president, rang, tousPays } from "./pays.js";
import { acheter, apresPaie, banque, lireMontant, MARCHE, montant, payerJoueur, payerPays, possede, reglerPaie, retirer, salaire, solde, taxe, vendre, verser } from "./banque.js";
import { coloniesDe, empireDe } from "./diplomatie.js";
import { crier } from "./assaut_pays.js";
import { enPartie } from "./territoire.js";
import { fabriquer } from "./coffre.js";
// ===================== MENUS : ARGENT, MARCHÉ, TAXES =====================
const boutons = page("banque");
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[BANK] §f" : "§6[BANQUE] §f") + t));
const echec = (p, t) => { own(p, "etabli_erreur"); dire(p, "§c" + t); };
export const GRADES = () => (EN ? ["recruit", "member", "officer", "faction leader", "president"] : ["recrue", "membre", "officier", "chef de faction", "président"]);
/** Demande une somme ; 0 si le joueur renonce ou tape autre chose */
async function somme(p, titre, max, bouton) {
  const r = await ask_(p, new ModalFormData().title(titre).textField((EN ? "Amount §8(at most " : "Montant §8(au plus ") + montant(max) + ")", "100").submitButton(bouton)); if (!r?.formValues) return 0;
  const n = lireMontant(r.formValues[0]); if (!n || n > max) { echec(p, !n ? (EN ? "Type a whole number" : "Tape un nombre entier") : (EN ? "Not enough money" : "Pas assez d'argent")); return 0; } return n;
}
export async function banqueMenu(p, back = undefined) {
  const P = paysDe(p.id), ici = () => banqueMenu(p, back), l = [], moi = solde(p.id); let corps = ""; const haut = { tuiles: [[montant(moi), EN ? "Your account" : "Ton compte", "argent", ici], ...(P ? [[montant(banque(P)), EN ? "Country bank" : "Banque du pays", "banque", ici], [montant(salaire(P, rang(P, p.id)) - taxe(P, rang(P, p.id))), EN ? "Per day, for you" : "Par jour, pour toi", "historique", ici]] : [])] };
  if (P) { const r = rang(P, p.id); corps = (EN ? `§7As a §f${GRADES()[r]}§7, each day you pay §f${montant(taxe(P, r))}§7 and receive §f${montant(salaire(P, r))}` : `§7Comme §f${GRADES()[r]}§7, tu paies chaque jour §f${montant(taxe(P, r))}§7 et tu reçois §f${montant(salaire(P, r))}`); }
  l.push([EN ? "§lSell" : "§lVendre", EN ? "crops and ores against money" : "récoltes et minerais contre de l'argent", () => vendreMenu(p, ici)], [EN ? "Buy" : "Acheter", EN ? "twice the selling price" : "au double du prix de vente", () => acheterMenu(p, ici)]);
  if (P) {
    if (moi) l.push([EN ? "Pay into the country" : "Verser au pays", "", async () => { const n = await somme(p, EN ? "Pay in" : "Verser", solde(p.id), EN ? "Pay in" : "Verser"); if (n && paysDe(p.id) === P && verser(P, p.id, p.name, n)) own(p, "menu_ok"); return ici(); }]);
    if (peut(P, p.id, "banque") && banque(P)) {
      l.push([EN ? "Withdraw from the country" : "Retirer du pays", EN ? "written in the log" : "écrit dans le journal", async () => { const n = await somme(p, EN ? "Withdraw" : "Retirer", banque(P), EN ? "Withdraw" : "Retirer"); if (n && peut(P, p.id, "banque") && retirer(P, p.id, p.name, n)) own(p, "menu_ok"); return ici(); }]);
      if (tousPays().length > 1) l.push([EN ? "Pay another country" : "Payer un autre pays", "", () => boutons(p, EN ? "Pay a country" : "Payer un pays", "", tousPays().filter((Q) => Q !== P).map((Q) => [nomColore(Q), "", async () => { const n = await somme(p, Q.n, banque(P), EN ? "Pay" : "Payer"); if (n && peut(P, p.id, "banque") && tousPays().includes(Q) && payerPays(P, Q, n)) { own(p, "menu_ok"); crier([P.i, Q.i], nomColore(P) + (EN ? `§f pays §e${montant(n)}§f to ` : `§f verse §e${montant(n)}§f à `) + nomColore(Q)); } return ici(); }]), ici)]);
    }
  }
  const autres = gens().filter((q) => q.id !== p.id); if (moi && autres.length) l.push([EN ? "Pay a player" : "Payer un joueur", "", () => boutons(p, EN ? "Pay a player" : "Payer un joueur", "", autres.map((q) => [q.name, "", async () => { const n = await somme(p, q.name, solde(p.id), EN ? "Pay" : "Payer"); if (n && payerJoueur(p.id, q.id, n)) { own(p, "menu_ok"); if (q.isValid) dire(q, EN ? `${p.name} pays you §e${montant(n)}` : `${p.name} te verse §e${montant(n)}`); } return ici(); }]), ici)]);
  if (P && president(P, p.id)) l.push([EN ? "Taxes and wages" : "Taxes et salaires", EN ? "by rank, once a day" : "par grade, une fois par jour", () => paieMenu(p, P, ici)]);
  return boutons(p, EN ? "Bank and market" : "Banque et marché", corps, l, back, haut);
}
const nomDe = (t) => { const k = quiet(() => fabriquer({ t }, 1).localizationKey); return k ? { translate: k } : { text: t.replace("minecraft:", "") }; };
const titre = (t, s) => ({ rawtext: [nomDe(t), { text: s }] });
function libre(p) { if (enPartie(p.id)) { echec(p, EN ? "The market is closed during a match" : "Le marché est fermé pendant une partie"); return false; } if (creative(p)) { echec(p, EN ? "The market is closed in creative mode" : "Le marché est fermé en créatif"); return false; } return p.isValid; }
async function vendreMenu(p, back) {
  if (!libre(p)) return back(); const ici = () => vendreMenu(p, back), l = MARCHE.map(([t, prix]) => ({ t, prix, n: possede(p, t) })).filter((q) => q.n);
  return boutons(p, EN ? "Sell" : "Vendre", l.length ? (EN ? "§7Named or enchanted items are never sold." : "§7Un objet nommé ou enchanté n'est jamais vendu.") : (EN ? "§7You have nothing the market buys. It takes wheat, carrots, potatoes, beetroots, sugar cane, melons, pumpkins, leather, coal, copper, redstone, lapis, quartz, iron, gold, emeralds, diamonds and netherite." : "§7Tu n'as rien que le marché achète. Il prend le blé, les carottes, les pommes de terre, les betteraves, la canne à sucre, les pastèques, les citrouilles, le cuir, le charbon, le cuivre, la redstone, le lapis, le quartz, le fer, l'or, les émeraudes, les diamants et la netherite."),
    l.map((q) => [titre(q.t, ` §8x${q.n}`), EN ? `${montant(q.prix)} each, ${montant(q.prix * q.n)} for all` : `${montant(q.prix)} pièce, ${montant(q.prix * q.n)} le tout`, async () => {
      let n = 1; if (q.n > 1) { const r = await ask_(p, new ModalFormData().title(EN ? "Sell" : "Vendre").slider(EN ? "Quantity" : "Quantité", 1, q.n, { defaultValue: q.n }).submitButton(EN ? "Sell" : "Vendre")); if (!r?.formValues) return ici(); n = Math.round(Number(r.formValues[0]) || 1); }
      if (!libre(p)) return back(); const g = vendre(p, q.t, n); if (g) { own(p, "menu_ok"); dire(p, (EN ? "Sold for §e" : "Vendu pour §e") + montant(g)); } else echec(p, EN ? "Your inventory has changed" : "Ton inventaire a changé"); return ici(); }]), back);
}
async function acheterMenu(p, back) {
  if (!libre(p)) return back(); const ici = () => acheterMenu(p, back);
  return boutons(p, EN ? "Buy" : "Acheter", (EN ? "§7Your account §f" : "§7Ton compte §f") + montant(solde(p.id)), MARCHE.map(([t, prix]) => [titre(t, ""), EN ? `${montant(prix * 2)} each` : `${montant(prix * 2)} pièce`, async () => {
    const max = Math.min(64, Math.floor(solde(p.id) / (prix * 2))); if (!max) { echec(p, EN ? "Not enough money" : "Pas assez d'argent"); return ici(); } let n = 1;
    if (max > 1) { const r = await ask_(p, new ModalFormData().title(EN ? "Buy" : "Acheter").slider(EN ? "Quantity" : "Quantité", 1, max, { defaultValue: 1 }).submitButton(EN ? "Buy" : "Acheter")); if (!r?.formValues) return ici(); n = Math.round(Number(r.formValues[0]) || 1); }
    if (!libre(p)) return back(); if (acheter(p, t, n)) own(p, "menu_ok"); else echec(p, EN ? "Free a slot in your inventory" : "Libère une place dans ton inventaire"); return ici(); }]), back);
}
async function paieMenu(p, P, back) {
  const E = empireDe(P.i) !== undefined, regler = async (k, titre_) => {
    const f = new ModalFormData().title(titre_); for (const [r, n] of GRADES().entries()) f.textField(n, "0", { defaultValue: String((k === "tx" ? taxe : salaire)(P, r)) }); const r = await ask_(p, f.submitButton(EN ? "Save" : "Enregistrer"));
    if (r?.formValues && president(P, p.id)) { reglerPaie(P, k, r.formValues.map((/** @type {any} */ v) => lireMontant(v))); consigner(P, k, p.name); own(p, "menu_ok"); } return paieMenu(p, P, back); };
  const ligne = (g) => GRADES().map((n, r) => `§7${n} §f${montant(g(P, r))}`).join("\n"), l = [[EN ? "Set the taxes" : "Régler les taxes", "", () => regler("tx", EN ? "Taxes per day" : "Taxes par jour")], [EN ? "Set the wages" : "Régler les salaires", "", () => regler("sa", EN ? "Wages per day" : "Salaires par jour")]];
  if (coloniesDe(P.i).length) l.push([EN ? "Colony tax" : "Taxe des colonies", EN ? `${P.ct ?? 0}% of their taxes` : `${P.ct ?? 0} % de leurs taxes`, async () => { const r = await ask_(p, new ModalFormData().title(EN ? "Colony tax" : "Taxe des colonies").slider("%", 0, 50, { defaultValue: P.ct ?? 0, valueStep: 5 }).submitButton(EN ? "Save" : "Enregistrer")); if (r?.formValues && president(P, p.id)) { P.ct = Math.round(Number(r.formValues[0]) || 0); garderPays(); } return paieMenu(p, P, back); }]);
  return boutons(p, EN ? "Taxes and wages" : "Taxes et salaires", (EN ? "§7Settled once a day, for members who log in. Wages stop when the bank is empty.\n\n§6Taxes\n" : "§7Réglés une fois par jour, pour les membres qui se connectent. Les salaires s'arrêtent quand la banque est vide.\n\n§6Taxes\n") + ligne(taxe) + (EN ? "\n\n§6Wages\n" : "\n\n§6Salaires\n") + ligne(salaire) + (E ? (EN ? "\n\n§7Your empire takes a share of your taxes." : "\n\n§7Votre empire prélève une part de vos taxes.") : ""), l, back);
}
apresPaie.dire = (p, P, t, s) => dire(p, `${nomColore(P)}§f : ` + [t ? (EN ? `tax §c-${montant(t)}` : `taxe §c-${montant(t)}`) : "", s ? (EN ? `§fwage §a+${montant(s)}` : `§fsalaire §a+${montant(s)}`) : ""].filter(Boolean).join("§f, "));
