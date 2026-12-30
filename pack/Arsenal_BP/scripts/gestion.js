import { EN } from "./langue.js";
import { ModalFormData } from "./ecrans.js";
import { system, world } from "@minecraft/server";
import { gens, hud, own, quiet } from "./main.js";
import * as FA from "./factions.js";
import { nomColore } from "./factions.js";
import { ask_, boutons as nus, confirmer, enLigne } from "./factions_menu.js";
import { page } from "./ecrans_pays.js";
import * as PA from "./pays.js";
import { MISSILES } from "./missiles.js";
import { GRADES } from "./banque_menu.js";
import { montant } from "./banque.js";
import { nomGenre } from "./industrie.js";
import { pointsPermis } from "./niveau.js";
import { assautDe, crier } from "./assaut_pays.js";
import { enPartie, MONDE, proprio, proprioCase } from "./territoire.js";
import { boucles } from "./erreurs.js";
// ===================== GESTION D'UN PAYS : GRADES, DROITS, POINTS, ACCÈS, JOURNAL =====================
const boucle = boucles("gestion");
const B_MEMBRES = page("membres"), B_VOYAGE = page("voyage"), B_HISTO = page("historique");
const dire = (p, t) => quiet(() => p.sendMessage((EN ? "§6[COUNTRY] §f" : "§6[PAYS] §f") + t));
const echec = (p, t) => { own(p, "etabli_erreur"); dire(p, "§c" + t); };

// ---------- membres et grades
export async function membresMenu(p, P, back = undefined) {
  const ici = () => membresMenu(p, P, back), l = PA.habitants(P).sort((a, b) => PA.rang(P, b.id) - PA.rang(P, a.id)).map((q) => [`${enLigne(q.id) ? "§2● " : "§8● "}§r${q.n}`, `${GRADES()[PA.rang(P, q.id)]}, ${FA.factionDe(q.id)?.n ?? ""}`, () => membre(p, P, q, ici)]);
  if (PA.peut(P, p.id, "inviter")) l.unshift([EN ? "§lInvite a player" : "§lInviter un joueur", EN ? "they join the capital faction" : "il entre dans la faction capitale", () => inviterJoueurs(p, P, ici)]);
  return B_MEMBRES(p, EN ? "Members" : "Membres", EN ? `§7${PA.habitants(P).length} members in ${P.f.length} faction${P.f.length > 1 ? "s" : ""}.` : `§7${PA.habitants(P).length} membres dans ${P.f.length} faction${P.f.length > 1 ? "s" : ""}.`, l, back);
}
/** On ne change que le grade de quelqu'un placé plus bas que soi, et jamais au-dessus du sien */
export function grader(p, P, id, n) { const moi = PA.rang(P, p.id), lui = PA.rang(P, id); if (moi < 3 || lui < 0 || lui > 2 || n === lui || !PA.donnerGrade(P, id, n)) return false; const nom = PA.habitants(P).find((q) => q.id === id)?.n; PA.consigner(P, "grade", p.name, nom, n); crier([P.i], `${nom} §7: §f${GRADES()[n]}`); return true; }
async function membre(p, P, q, back) {
  const r = PA.rang(P, q.id), F = FA.factionDe(q.id), l = []; if (r < 0) return back();
  if (PA.rang(P, p.id) >= 3 && r < 3) for (const n of [2, 1, 0]) if (n !== r) l.push([(EN ? "Make " : "Nommer ") + GRADES()[n], [EN ? "limited: builds only where you allow it" : "limité : il ne construit que là où tu l'autorises", EN ? "builds and uses the chest" : "construit et se sert du coffre", EN ? "claims, assaults, invitations, bank" : "claims, assauts, invitations, banque"][n], () => { grader(p, P, q.id, n); return back(); }]);
  if (F?.chef === p.id && q.id !== p.id) l.push([EN ? "§4Exclude" : "§4Exclure", "", async () => { if (await confirmer(p, EN ? "Exclude" : "Exclure", EN ? `§7Exclude §f${q.n}§7? They leave the faction and the country.` : `§7Exclure §f${q.n}§7 ? Il quitte la faction et le pays.`, EN ? "§4Exclude" : "§4Exclure") && F.chef === p.id && FA.retirer(F, q.id)) { PA.consigner(P, "exclu", p.name, q.n); crier([P.i], EN ? `${q.n} was excluded` : `${q.n} a été exclu`); } return back(); }]);
  return B_MEMBRES(p, q.n, `§7${GRADES()[r]}\n${EN ? "Faction" : "Faction"} §f${F?.n}`, l, back);
}
async function inviterJoueurs(p, P, back) {
  const l = gens().filter((q) => q.id !== p.id && !FA.factionDe(q.id));
  return B_MEMBRES(p, EN ? "Invite a player" : "Inviter un joueur", l.length ? "" : (EN ? "§7No available player: they must be connected and without a faction." : "§7Aucun joueur disponible : il doit être connecté et sans faction."), l.map((q) => [q.name, P.ij?.includes(q.id) ? (EN ? "invited, tap to cancel" : "invité, toucher pour annuler") : "", () => { if (q.isValid) inviter(p, P, q); return inviterJoueurs(p, P, back); }]), back);
}
export function inviter(p, P, q) { if (!PA.peut(P, p.id, "inviter")) return false; if (!PA.inviterJoueur(P, q.id)) return false; own(p, "menu_ok"); own(q, "menu_ok"); dire(q, (EN ? `${p.name} invites you to the country ` : `${p.name} t'invite dans le pays `) + nomColore(P) + (EN ? `§f. Accept with §a/f join ${P.n}` : `§f. Accepte avec §a/f join ${P.n}`)); hud(q, EN ? "§6Country invitation: §f/pays" : "§6Invitation de pays : §f/pays", 80); return true; }
export function rejoindre(p, P) { const F = FA.factionDe(p.id), ok = F ? F.chef === p.id && PA.entrer(P, F) : PA.entrerJoueur(P, p); if (!ok) return false; const n = F ? F.n : p.name; PA.consigner(P, "entre", n); crier([P.i], (F ? nomColore(F) : n) + (EN ? "§f joins the country" : "§f rejoint le pays")); return true; }

// ---------- permissions
const DROITS = () => /** @type {[string, string][]} */ ([["batir", EN ? "Build and break" : "Construire et casser"], ["coffres", EN ? "Open chests and furnaces" : "Ouvrir coffres et fours"], ["retirer", EN ? "Take from the country chest" : "Retirer du coffre du pays"], ["claim", EN ? "Claim and give up land" : "Revendiquer et rendre des terres"], ["acces", EN ? "Open a square to someone" : "Ouvrir une case à quelqu'un"], ["point", EN ? "Set the capital and the travel points" : "Placer la capitale et les points de voyage"], ["inviter", EN ? "Invite players" : "Inviter des joueurs"], ["banque", EN ? "Withdraw from the bank" : "Retirer de la banque"], ["assaut", EN ? "Launch and support assaults" : "Lancer et soutenir des assauts"], ["diplo", EN ? "Treaties and wars" : "Traités et guerres"]]);
export async function droitsMenu(p, P, back) {
  const f = new ModalFormData().title(EN ? "Permissions" : "Permissions"), g = [EN ? "everyone" : "tout le monde", ...GRADES().slice(1).map((n, i) => (i < 3 ? (EN ? `${n} and above` : `${n} et plus`) : n))]; for (const [k, n] of DROITS()) f.dropdown(n, g, { defaultValueIndex: PA.seuil(P, k) });
  const r = await ask_(p, f.submitButton(EN ? "Save" : "Enregistrer")); if (r?.formValues && PA.president(P, p.id)) { DROITS().forEach(([k], i) => { const n = Number(r.formValues?.[i]); if (n >= 0 && n <= 4 && n !== PA.seuil(P, k)) PA.reglerDroit(P, k, n); }); PA.consigner(P, "droits", p.name); own(p, "menu_ok"); } return back();
}

// ---------- capitale et points de voyage
/** @type {Set<string>} */
const voyages = new Set();
/** Cinq secondes sans bouger, jamais pendant un assaut ou une partie */
export function voyager(p, P, q) {
  if (voyages.has(p.id) || !q) return;
  const non = enPartie(p.id) ? (EN ? "Not during a match" : "Pas pendant une partie") : assautDe(P.i) ? (EN ? "Not during an assault" : "Pas pendant un assaut") : proprio(q.x, q.z) !== P ? (EN ? "This point is no longer on your land" : "Ce point n'est plus sur vos terres") : ""; if (non) return echec(p, non);
  const d = { ...p.location }, dim = p.dimension.id; hud(p, EN ? "§eStay still for 5 seconds..." : "§eNe bouge pas pendant 5 secondes...", 90);
  for (let t = 1; t <= 10; t++) system.runTimeout(() => {
    if (!voyages.has(p.id) || !p.isValid) return; const o = p.location; if (p.dimension.id !== dim || Math.hypot(o.x - d.x, o.y - d.y, o.z - d.z) > 0.6 || enPartie(p.id) || assautDe(P.i)) { voyages.delete(p.id); hud(p, EN ? "§cTrip cancelled" : "§cVoyage annulé", 40); return; }
    if (t === 10) { voyages.delete(p.id); if (PA.paysDe(p.id) === P && proprio(q.x, q.z) === P) quiet(() => p.teleport({ x: q.x, y: q.y, z: q.z }, { dimension: world.getDimension(MONDE) })); }
  }, t * 10);
  voyages.add(p.id);
}
const ici_ = (p, P) => { if (p.dimension.id !== MONDE || proprio(p.location.x, p.location.z) !== P) { echec(p, EN ? "You must stand on your own land" : "Il faut être sur vos terres"); return undefined; } const q = p.location; return { x: Math.floor(q.x) + 0.5, y: Math.floor(q.y * 10) / 10, z: Math.floor(q.z) + 0.5 }; };
export function placerCapitale(p, P) { if (!PA.peut(P, p.id, "point")) return false; const q = ici_(p, P); if (!q) return false; P.ca = q; PA.garderPays(); crier([P.i], EN ? "The capital point has moved" : "Le point de la capitale a changé"); return true; }
export function placerPoint(p, P, n) {
  if (!PA.peut(P, p.id, "point")) return false; const q = ici_(p, P), nom = PA.nettoyer(n); if (!q) return false; const l = (P.wa ??= []), v = l.find((w) => w.n.toLowerCase() === nom.toLowerCase()); if (nom.length < 2) { echec(p, EN ? "The name needs at least 2 characters" : "Le nom doit faire au moins 2 caractères"); return false; }
  if (!v && l.length >= pointsPermis(P)) { echec(p, EN ? `${pointsPermis(P)} points at most for now: raise the country level` : `${pointsPermis(P)} points au plus pour l'instant : fais monter le niveau du pays`); return false; }
  if (v) Object.assign(v, q); else l.push({ n: nom, ...q }); PA.garderPays(); own(p, "menu_ok"); return true;
}
export function oterPoint(p, P, n) { const l = P.wa ?? [], k = l.length; if (!PA.peut(P, p.id, "point")) return false; P.wa = l.filter((w) => w.n.toLowerCase() !== n.toLowerCase()); PA.garderPays(); return P.wa.length < k; }
export async function pointsMenu(p, P, back = undefined) {
  const ici = () => pointsMenu(p, P, back), ok = PA.peut(P, p.id, "point"), l = []; if (P.ca) l.push([EN ? "§lCapital" : "§lCapitale", EN ? "stay still for 5 seconds" : "5 secondes sans bouger", () => voyager(p, P, P.ca)]);
  for (const w of P.wa ?? []) l.push([w.n, `x ${Math.floor(w.x)}  z ${Math.floor(w.z)}`, () => (ok ? B_VOYAGE(p, w.n, "", [[EN ? "§lGo there" : "§lY aller", "", () => voyager(p, P, w)], [EN ? "§4Delete" : "§4Supprimer", "", () => { oterPoint(p, P, w.n); return ici(); }]], ici) : voyager(p, P, w))]);
  if (ok) l.push([EN ? "Set the capital point here" : "Placer la capitale ici", EN ? "you must stand on your land" : "il faut être sur vos terres", () => { placerCapitale(p, P); return ici(); }], [EN ? "Create a point here" : "Créer un point ici", `${P.wa?.length ?? 0}/${pointsPermis(P)}`, async () => { const r = await ask_(p, new ModalFormData().title(EN ? "New point" : "Nouveau point").textField(EN ? "Name" : "Nom", EN ? "Harbour" : "Port").submitButton(EN ? "Create" : "Créer")); if (r?.formValues) placerPoint(p, P, r.formValues[0]); return ici(); }]);
  return B_VOYAGE(p, EN ? "Travel" : "Voyager", l.length ? (EN ? "§7Never during an assault or a match." : "§7Jamais pendant un assaut ou une partie.") : (EN ? "§7No point yet. An officer can create one." : "§7Aucun point pour l'instant. Un officier peut en créer un."), l, back);
}

// ---------- accès à une case
export async function accesMenu(p, P, cx, cz, back) {
  const k = cx + "," + cz, ici = () => accesMenu(p, P, cx, cz, back), A = PA.accesDe(P, k), l = []; if (proprioCase(cx, cz) !== P || !PA.peut(P, p.id, "acces")) return back();
  const noms = new Map(FA.factions().flatMap((F) => F.m).map((q) => [q.id, q.n])); for (const q of gens()) noms.set(q.id, q.name);
  const ids = new Set([...(A?.j ?? []), ...PA.habitants(P).filter((q) => PA.rang(P, q.id) < PA.seuil(P, "batir")).map((q) => q.id), ...gens().filter((q) => PA.paysDe(q.id) !== P).map((q) => q.id)]);
  const change = (quoi, qui, nom) => { if (PA.peut(P, p.id, "acces") && proprioCase(cx, cz) === P) { const oui = PA.changerAcces(P, k, quoi, qui); PA.consigner(P, oui ? "acces" : "ferme", p.name, nom, cx * 16, cz * 16); own(p, "menu_ok"); } return ici(); }, etat = (o) => (o ? (EN ? "§2allowed, tap to remove" : "§2autorisé, toucher pour retirer") : (EN ? "tap to allow" : "toucher pour autoriser"));
  for (const Q of PA.tousPays()) if (Q !== P) l.push([(EN ? "Country " : "Pays ") + nomColore(Q), etat(A?.p?.includes(Q.i)), () => change("p", Q.i, Q.n)]);
  for (const id of ids) { const n = noms.get(id) ?? "?"; l.push([n, etat(A?.j?.includes(id)), () => change("j", id, n)]); }
  return nus(p, EN ? "Access to this square" : "Accès à cette case", (EN ? "§7Those allowed can build, break and open chests on this chunk only." : "§7Ceux qui sont autorisés peuvent construire, casser et ouvrir les coffres sur ce chunk seulement.") + `\n§8x ${cx * 16}  z ${cz * 16}`, l, back);
}

// ---------- journal
const age = (d) => { const m = Math.max(0, Math.round((Date.now() - d) / 60000)); return m < 1 ? (EN ? "just now" : "à l'instant") : m < 60 ? (EN ? `${m} min ago` : `il y a ${m} min`) : m < 1440 ? (EN ? `${Math.floor(m / 60)} h ago` : `il y a ${Math.floor(m / 60)} h`) : (EN ? `${Math.floor(m / 1440)} d ago` : `il y a ${Math.floor(m / 1440)} j`); };
const PHRASE = /** @type {Record<string, (a: any[]) => string>} */ ({
  verse: ([n, s]) => (EN ? `§a+${montant(s)} §fpaid in by ${n}` : `§a+${montant(s)} §fversés par ${n}`), retire: ([n, s]) => (EN ? `§c-${montant(s)} §ftaken by ${n}` : `§c-${montant(s)} §fretirés par ${n}`),
  envoie: ([n, s]) => (EN ? `§c-${montant(s)} §fpaid to ${n}` : `§c-${montant(s)} §fversés à ${n}`), recoit: ([n, s]) => (EN ? `§a+${montant(s)} §freceived from ${n}` : `§a+${montant(s)} §freçus de ${n}`),
  entre: ([n]) => (EN ? `${n} joins the country` : `${n} rejoint le pays`), sort: ([n]) => (EN ? `${n} leaves the country` : `${n} quitte le pays`), exclu: ([p, n]) => (EN ? `${n} excluded by ${p}` : `${n} exclu par ${p}`),
  grade: ([p, n, g]) => (EN ? `${n} made ${GRADES()[g]} by ${p}` : `${n} nommé ${GRADES()[g]} par ${p}`), droits: ([p]) => (EN ? `permissions changed by ${p}` : `permissions changées par ${p}`), tx: ([p]) => (EN ? `taxes changed by ${p}` : `taxes changées par ${p}`), sa: ([p]) => (EN ? `wages changed by ${p}` : `salaires changés par ${p}`),
  semaine: ([r, or]) => (EN ? `place ${r} of the week, +${montant(or)}` : `place ${r} de la semaine, +${montant(or)}`),
  puits: ([p, g, x, z]) => (EN ? `${p} drills a ${nomGenre(g)} well at ${x}, ${z}` : `${p} fore un puits de ${nomGenre(g)} en ${x}, ${z}`), detruit: ([g, x, z]) => (EN ? `§c${nomGenre(g)} well destroyed at ${x}, ${z}` : `§cpuits de ${nomGenre(g)} détruit en ${x}, ${z}`), objectif: ([k, s]) => (EN ? `§a+${montant(s)} §fobjective complete` : `§a+${montant(s)} §fobjectif atteint`), cede: ([n, x, z, s]) => (EN ? `land at ${x}, ${z} sold to ${n} for ${montant(s)}` : `terre ${x}, ${z} vendue à ${n} pour ${montant(s)}`), achete: ([n, x, z, s]) => (EN ? `land at ${x}, ${z} bought from ${n} for ${montant(s)}` : `terre ${x}, ${z} achetée à ${n} pour ${montant(s)}`),
  acces: ([p, n, x, z]) => (EN ? `${p} opens ${x}, ${z} to ${n}` : `${p} ouvre ${x}, ${z} à ${n}`), ferme: ([p, n, x, z]) => (EN ? `${p} closes ${x}, ${z} to ${n}` : `${p} ferme ${x}, ${z} à ${n}`), guerre: ([n]) => (EN ? `§cwar with ${n}` : `§cguerre avec ${n}`), accord: ([n, t]) => (EN ? `agreement with ${n}: ${t}` : `accord avec ${n} : ${t}`), rompu: ([n]) => (EN ? `agreement with ${n} broken` : `accord avec ${n} rompu`),
});
export async function journalMenu(p, P, back = undefined) {
  const ici = () => journalMenu(p, P, back), page = (t, l) => B_HISTO(p, t, l.join("\n") || (EN ? "§7Nothing yet." : "§7Rien pour l'instant."), [], ici);
  return B_HISTO(p, EN ? "History" : "Historique", (P.jo ?? []).slice(0, 12).map(([d, k, ...a]) => `§f${PHRASE[k]?.(a) ?? k} §8${age(d)}`).join("\n") || (EN ? "§7Nothing yet." : "§7Rien pour l'instant."), [
    [EN ? "Assaults" : "Assauts", "", () => page(EN ? "Assaults" : "Assauts", assautsDe(P))],
    [EN ? "Missiles" : "Missiles", EN ? "fired and received" : "tirés et reçus", () => page("Missiles", missilesDe(P))],
    [EN ? "Whole log" : "Journal complet", "", () => page(EN ? "Log" : "Journal", (P.jo ?? []).map(([d, k, ...a]) => `§f${PHRASE[k]?.(a) ?? k} §8${age(d)}`))]], back);
}
export const assautsDe = (P) => (P.ha ?? []).map(([d, n, a, b, g, m, avec, contre, c, or]) => `${g ? (EN ? "§aWon" : "§aGagné") : (EN ? "§cLost" : "§cPerdu")} §f${a} - ${b} ${EN ? "against" : "contre"} ${n} §8${age(d)}, ${m} min${c ? `\n§7  ${g ? "+" : "-"}${c} claims` : ""}${or ? ` §7${g ? "+" : "-"}${montant(or)}` : ""}${avec ? (EN ? `\n§7  with ${avec}` : `\n§7  avec ${avec}`) : ""}${contre ? (EN ? `\n§7  against them: ${contre}` : `\n§7  soutiens adverses : ${contre}`) : ""}`);
export const missilesDe = (P) => (P.mi ?? []).map(([d, s, v, n, x, z]) => `${s ? (EN ? "§6Fired" : "§6Tiré") : (EN ? "§cReceived" : "§cReçu")} §f${MISSILES[v]?.n ?? "?"} §7${s ? (n ? (EN ? "at " : "sur ") + n : "") : (n ? (EN ? "from " : "de ") + n : "")} §8${x}, ${z}, ${age(d)}`);
PA.tir.suite = (o, v, d, x, z) => { if (d !== MONDE || enPartie(o)) return; const P = PA.paysDe(o), Q = proprio(x, z), l = [Math.round(x), Math.round(z)]; if (P) PA.dater(P, "mi", 20, 1, v, Q && Q !== P ? Q.n : "", ...l); if (Q && Q !== P) PA.dater(Q, "mi", 20, 0, v, P?.n ?? "", ...l); };

// ---------- le pays devant le nom des joueurs
/** Ce que nous avons écrit : un autre addon peut aussi changer le nom, et on ne revient que sur le nôtre @type {Map<string, string>} */
const plaques = new Map();
boucle(() => { for (const p of gens()) { const P = enPartie(p.id) ? undefined : PA.paysDe(p.id), v = P ? `${nomColore(P)} §f${p.name}` : p.name, a = plaques.get(p.id); if (a === v || (!P && a === undefined)) continue; if (quiet(() => { p.nameTag = v; return true; })) plaques.set(p.id, v); } }, 40);
world.beforeEvents.playerLeave.subscribe(({ player }) => { plaques.delete(player.id); voyages.delete(player.id); });
