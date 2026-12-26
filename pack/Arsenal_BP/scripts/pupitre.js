import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { gens, hud, own, quiet, state } from "./main.js";
import { COUL } from "./equipes.js";
import { panneau } from "./menus.js";
import { PLANS } from "./plans.js";
import { BASE_OPTS, batailleMenu, lancer, TYPES } from "./bataille.js";
import { record } from "./vagues.js";
import { menuTnt } from "./tntwars.js";
import { essaiMenu } from "./essai.js";
import { jeu } from "./equipes.js";
import { campagneMenu } from "./campagne.js";
import { priseMenu } from "./prise.js";
import { save } from "./bataille.js";
import { DERNIERE, partir } from "./operateur.js";
import { ARMES, BUTS, EVENTS, FAMILLES, FREQ, MUTS, NIVEAUX, RYTHMES, SCENARIOS } from "./scenarios.js";

// ===================== PRÉPARER UNE PARTIE =====================
// Trois gestes suffisent : une famille, une partie, Lancer. Tout le reste tient sur une seule fiche : une ligne par réglage, un clic pour le changer.
const GARDEES = "arsenal:parties";
const BASES = [4, 0, 1, 2, 3];
const ECARTS$ = () => ([(EN ? "180 blocks, tense" : "180 blocs, tendu"), (EN ? "240 blocks" : "240 blocs"), (EN ? "320 blocks" : "320 blocs"), (EN ? "420 blocks, wide open" : "420 blocs, au large")]);
let ECARTS = ECARTS$(); bilingue(ECARTS$, () => ECARTS, (v) => { ECARTS = v; });
const DUREES$ = () => ([(EN ? "no time limit" : "sans limite de temps"), "15 minutes", "25 minutes", "40 minutes"]);
let DUREES = DUREES$(); bilingue(DUREES$, () => DUREES, (v) => { DUREES = v; });
const D_IDX = [3, 0, 1, 2];
const IA$ = () => ([(EN ? "easy" : "facile"), "normal", (EN ? "hard" : "difficile")]);
let IA = IA$(); bilingue(IA$, () => IA, (v) => { IA = v; });
const PALIERS$ = () => ([(EN ? "4 floors, then 8, then 12" : "4 étages, puis 8, puis 12"), (EN ? "8 floors from the start" : "8 étages dès le début"), (EN ? "all 12 floors from the start" : "les 12 étages dès le début")]);
let PALIERS = PALIERS$(); bilingue(PALIERS$, () => PALIERS, (v) => { PALIERS = v; });
const STOCKS = [0, 15, 30, 60, 120];
const TOURS = [0, 30, 45, 60, 90];
const MANCHES$ = () => ([(EN ? "just one" : "une seule"), (EN ? "two wins" : "deux gagnantes"), (EN ? "three wins" : "trois gagnantes")]);
let MANCHES = MANCHES$(); bilingue(MANCHES$, () => MANCHES, (v) => { MANCHES = v; });
/** Écrit en fonction : au chargement du mod, BASE_OPTS n'existe pas encore */
const neutre = () => ({ ...BASE_OPTS, but: "coeur", cible: 0, sans: /** @type {string[]} */ ([]), mut: /** @type {string[]} */ ([]), av: [0, 0, 0, 0], ryt: 1, man: 1, freq: 2, prog: /** @type {any[]} */ ([]), stock: 0, tour: 0, esc: false, roul: false, pieces: 0, commando: false, prep: 2, pal0: 0, nom: "" });
const copie = (o) => JSON.parse(JSON.stringify(o)), lire = (k) => quiet(() => JSON.parse(String(world.getDynamicProperty(k) ?? "null")));
async function formulaire(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; return !r || r.canceled || !r.formValues ? undefined : r.formValues.filter((/** @type {any} */ v) => v !== undefined && v !== null); }
const maj = (t) => t.replace(/^./, (/** @type {string} */ c) => c.toUpperCase());

/** Répartit les joueurs présents : un par équipe, l'ordinateur tient le reste ; au-delà, on complète les équipes */
function repartir(p, n) { const l = [p.name, ...gens().map((q) => q.name).filter((x) => x !== p.name)], q = Array.from({ length: n }, () => /** @type {string[]} */ ([])); l.forEach((x, i) => q[i % n].push(x)); return q; }
/** Une partie prête à jouer */
export function composer(p, S, n) {
  const k = Math.max(S.min ?? 2, Math.min(S.max ?? 4, n ?? Math.max(2, Math.min(3, gens().length)))), o = { ...copie(neutre()), ...copie(S.o), nom: S.n, sc: S.k }; if (BUTS[o.but].c.length && !o.cible) o.cible = BUTS[o.but].c[1]; o.ev = o.freq > 0; return { q: repartir(p, k), o };
}
/** Corrige ce qui ne peut pas marcher ensemble ; renvoie les explications */
export function verifier(C) {
  const { o, q } = C, m = /** @type {string[]} */ ([]), b = BUTS[o.but] ?? BUTS.coeur;
  if (b.tour && o.type !== 4) { o.type = 4; m.push((EN ? "Demolition is played with the twelve-floor base." : "La démolition se joue avec la base de douze étages.")); } if (o.but === "siege" && q.length > 2) { const r = q.splice(2).flat(); r.forEach((/** @type {string} */ x, /** @type {number} */ i) => q[i % 2].push(x)); m.push((EN ? "Siege is played with two teams." : "Le siège se joue à deux équipes.")); }
  if (o.v === "cible" && q.length < 3) { o.v = ""; m.push((EN ? "Secret target needs three teams: removed." : "La cible secrète demande trois équipes : retirée.")); } if (o.but === "points") o.relais = true; if (b.c.length && !o.cible) o.cible = b.c[1]; if (o.sans.includes("cyber")) o.cyber = false; else if (o.cyber === false) o.sans.push("cyber");
  if (o.but === "siege" && o.sans.includes("missiles")) { o.sans = o.sans.filter((/** @type {string} */ x) => x !== "missiles"); m.push((EN ? "A siege without missiles cannot be won: they are allowed again." : "Un siège sans missiles ne peut pas se gagner : ils sont de nouveau permis.")); } if (o.but === "siege" && o.stock) o.stock = 0; if (o.but === "siege" && o.tour) { o.tour = 0; m.push((EN ? "No turn-based play during a siege." : "Pas de tour par tour pendant un siège.")); }
  if (o.stock && o.sans.includes("missiles") && o.sans.includes("lourds")) o.stock = 0; if (["poste", "noyaux"].includes(o.but) && o.sans.includes("raid")) { o.sans = o.sans.filter((/** @type {string} */ x) => x !== "raid"); m.push((EN ? "Raids are needed for this goal: they are allowed again." : "Les raids sont nécessaires pour cet objectif : ils sont de nouveau permis.")); }
  if (o.but === "coeur" && ["missiles", "lourds", "orbital", "avions", "drones", "artillerie", "roquettes", "raid"].every((x) => o.sans.includes(x))) { o.sans = o.sans.filter((/** @type {string} */ x) => x !== "raid"); m.push((EN ? "At least one weapon is needed to win: raids stay allowed." : "Il faut au moins une arme pour gagner : les raids restent permis.")); }
  if (o.sans.includes("artillerie")) o.pieces = 0; if (o.mut.includes("geant") && o.mut.includes("blinde")) { o.mut = o.mut.filter((/** @type {string} */ x) => x !== "blinde"); m.push((EN ? "Giant warheads and armored bases cancel out: I kept the giant warheads." : "Ogives géantes et bases blindées s'annulent : j'ai gardé les ogives géantes.")); } if (o.esc && o.pieces === 0 && !o.sans.includes("artillerie")) o.pieces = 2;
  o.ev = o.freq > 0; return m;
}
/** Une ligne par sujet, en français courant */
export function resume(o, n, q) {
  const b = BUTS[o.but ?? "coeur"], S = o.sans ?? [], u = o.mut ?? [], av = (o.av ?? []).slice(0, n), P = (o.prog ?? []).length, liste = (l, max = 3) => (l.length > max ? (EN ? `${l.slice(0, max).join(", ")} and ${l.length - max} more` : `${l.slice(0, max).join(", ")} et ${l.length - max} de plus`) : l.join(", "));
  return {
    joueurs: q.map((/** @type {string[]} */ l, /** @type {number} */ i) => (EN ? `${COUL[i + 1].n} : ${l.length ? l.join(" and ") : `computer, ${IA[o.ia ?? 1]}`}` : `${COUL[i + 1].n} : ${l.length ? l.join(" et ") : `ordinateur ${IA[o.ia ?? 1]}`}`)).join(", "), but: `${b.n}${b.c.length ? `, ${o.cible} ${b.u}` : ""}`,
    terrain: (EN ? `${PLANS[TYPES[o.type]].n}, ${ECARTS[o.dist].split(",")[0]}, ${o.prep} min to get ready` : `${PLANS[TYPES[o.type]].n}, ${ECARTS[o.dist].split(",")[0]}, ${o.prep} min pour se préparer`), rythme: [RYTHMES[o.ryt ?? 1].n, o.tour ? (EN ? `taking turns, ${o.tour} s` : `chacun son tour, ${o.tour} s`) : "", o.esc ? (EN ? "three-act escalation" : "escalade en trois actes") : "", o.roul ? "roulette" : "", o.stock ? (EN ? `${o.stock} missiles per base` : `${o.stock} missiles par base`) : "", o.man > 1 ? (EN ? `rounds, ${MANCHES[o.man - 1]}` : `manches, ${MANCHES[o.man - 1]}`) : ""].filter(Boolean).join(", "),
    armes: S.length === 0 ? (EN ? "everything is allowed" : "tout est permis") : S.length > 5 ? (EN ? `only: ${liste(Object.keys(ARMES).filter((k) => !S.includes(k)).map((k) => ARMES[k].n.toLowerCase()), 4)}` : `seulement : ${liste(Object.keys(ARMES).filter((k) => !S.includes(k)).map((k) => ARMES[k].n.toLowerCase()), 4)}`) : (EN ? `without: ${liste(S.map((/** @type {string} */ k) => ARMES[k].n.toLowerCase()), 5)}` : `sans : ${liste(S.map((/** @type {string} */ k) => ARMES[k].n.toLowerCase()), 5)}`), muts: u.length ? liste(u.map((/** @type {string} */ k) => MUTS[k].n.toLowerCase()), 4) : (EN ? "none" : "aucune"),
    events: (EN ? `${FREQ[o.freq ?? 2].toLowerCase()}${P ? `, ${P} scheduled` : ""}` : `${FREQ[o.freq ?? 2].toLowerCase()}${P ? `, ${P} programmé${P > 1 ? "s" : ""}` : ""}`), equilibre: av.every((/** @type {number} */ x) => !x) ? (EN ? "all teams even" : "toutes les équipes à égalité") : av.map((/** @type {number} */ x, /** @type {number} */ i) => (x ? `${COUL[i + 1].n} ${NIVEAUX[x + 2].n.toLowerCase()}` : "")).filter(Boolean).join(", "),
  };
}

// ===================== ACCUEIL =====================
export async function accueilOperateur(p, back) {
  const l = gens(), d = lire(DERNIERE), G = lire(GARDEES) ?? [], again = () => accueilOperateur(p, back), M = panneau((EN ? "Operator Console" : "Console d'opérateur"), (EN ? `§7Players present: §f${l.map((q) => q.name).join(", ")}${l.length < 2 ? "\n§8Nobody to play against? The computer holds the other bases." : ""}` : `§7Joueurs présents : §f${l.map((q) => q.name).join(", ")}${l.length < 2 ? "\n§8Personne en face ? L'ordinateur tient les autres bases." : ""}`), back);
  if (p.dimension.id !== "minecraft:overworld") return M.b((EN ? "§6Go to the Overworld" : "§6Va dans le monde normal"), (EN ? "battles are only played there" : "les batailles ne se jouent que là-bas"), "designateur", again).montrer(p);
  if (d?.o && d.q) { const C = reprendre(p, d); M.b((EN ? `§l§2Play again: ${C.o.nom || "the last match"}` : `§l§2Rejouer : ${C.o.nom || "la dernière partie"}`), `${resume(C.o, C.q.length, C.q).joueurs}`, "module_ultime", () => fiche(p, C, again)); }
  M.b((EN ? "§l§6Solo campaign" : "§l§6Campagne solo"), (EN ? "twelve missions, five enemy commanders" : "douze missions, cinq commandants ennemis"), "dossier_campagne", () => campagneMenu(p, again)).b((EN ? "§l§6Base raid" : "§l§6Prise de la base"), (EN ? "attack, break in, destroy the reactor" : "attaquer, entrer, détruire le réacteur"), "module_tour", () => priseMenu(p, again)); M.rubrique((EN ? "Choose a match" : "Choisir une partie")); for (const f of FAMILLES) M.b(`§l${f.c}${f.n}`, f.d, f.i, () => famille(p, f, again)); M.b((EN ? "§l§6Surprise me" : "§l§6Surprends-moi"), (EN ? "a random match, with one extra rule" : "une partie au hasard, avec une règle en plus"), "piece", () => fiche(p, hasard(p), again));
  M.rubrique((EN ? "My way" : "À ma façon")).b((EN ? "Create my match" : "Créer ma partie"), (EN ? "start from total war and set everything" : "partir de la guerre totale et tout régler"), "etabli", () => fiche(p, composer(p, { k: "", n: (EN ? "Custom match" : "Partie sur mesure"), o: {} }), again)).si(G.length, (EN ? `My matches §8(${G.length})` : `Mes parties §8(${G.length})`), (EN ? "the ones you saved" : "celles que tu as enregistrées"), "enregistreur", () => gardees(p, again));
  M.rubrique((EN ? "Other modes" : "Autres modes")).b((EN ? "Line of Fire" : "Ligne de feu"), (EN ? "armored train, hidden organs, three places to be" : "train blindé, organes cachés, trois endroits où être"), "camion_lourd", () => fiche(p, composer(p, { k: "ligne", n: (EN ? "Line of Fire" : "Ligne de feu"), max: 3, d: "", o: { v: "ligne", dist: 1, relais: false, freq: 0 } }), again)).b((EN ? "Waves" : "Vagues"), (EN ? `everyone together against the sky${record() ? `, record: ${record()}` : ""}` : `tous ensemble contre le ciel${record() ? `, record : ${record()}` : ""}`), "m_fragment", () => lancer(p, { ...BASE_OPTS, dist: 0, duree: 3, relais: false, ev: false, mode: "vagues" }, [l.filter((q) => q.dimension.id === p.dimension.id)])).b("TNT Wars", (EN ? "two fortresses, TNT cannons, a bridge" : "deux forteresses, des canons à TNT, un pont"), "m_multiple", () => menuTnt(p, again)).b((EN ? "With the bases already placed" : "Avec les bases déjà posées"), (EN ? "nothing to rebuild, simple settings" : "sans rien reconstruire, réglages simples"), "module_mixte", () => batailleMenu(p));
  M.rubrique((EN ? "Learn" : "Apprendre")).b((EN ? "First guided match" : "Première partie guidée"), (EN ? "four moves, then a real match against the computer" : "quatre gestes, puis une vraie partie contre l'ordinateur"), "manuel", () => { if (partir(p, [[p.name], []], { ...copie(neutre()), v: "ligne", type: 4, dist: 1, relais: false, ev: false, freq: 0, ia: 0, prep: 1 }) && jeu.b) { jeu.b.guide = { k: -1, t: 0, n: 0 }; save(); } }).b((EN ? "Testing room" : "Salle d'essai"), (EN ? "every item in the mod, one by one" : "chaque objet du mod, un par un"), "telecommande_orbitale", () => essaiMenu(p, again));
  return M.montrer(p);
}
/** Une partie déjà jouée ou enregistrée : on remet les joueurs présents à leur place */
function reprendre(p, d) { const noms = new Set(gens().map((q) => q.name)), q = d.q.map((/** @type {any} */ t) => (Array.isArray(t) ? t : t ? [t] : []).filter((/** @type {string} */ x) => noms.has(x))), o = { ...copie(neutre()), ...copie(d.o), _v: undefined, _n: undefined, _ass: undefined }; for (const x of noms) if (!q.some((/** @type {string[]} */ t) => t.includes(x)) && x !== p.name) { const v = [...q].sort((a, b) => a.length - b.length)[0]; v.push(x); } if (!q.flat().length) q[0].push(p.name); return { q, o }; }
async function famille(p, f, back) {
  const again = () => famille(p, f, back), n = gens().length, M = panneau(f.n, (EN ? `§7${maj(f.d)}.
§8You can change everything on the sheet.` : `§7${maj(f.d)}.\n§8Tu pourras tout changer sur la fiche.`), back); for (const S of SCENARIOS.filter((s) => s.f === f.k)) M.b(`§l${S.n}`, (EN ? `${S.d.length > 92 ? S.d.slice(0, S.d.lastIndexOf(" ", 90)) + "..." : S.d}${S.min > 2 ? " §6(three teams)" : ""}` : `${S.d.length > 92 ? S.d.slice(0, S.d.lastIndexOf(" ", 90)) + "..." : S.d}${S.min > 2 ? " §6(trois équipes)" : ""}`), S.i, () => fiche(p, composer(p, S), again)); void n; return M.montrer(p);
}
function hasard(p) { const l = SCENARIOS.filter((s) => !(s.min > 2) || gens().length > 2), S = l[Math.floor(Math.random() * l.length)], C = composer(p, S), K = Object.keys(MUTS).filter((k) => !C.o.mut.includes(k) && k !== "fragile"), k = K[Math.floor(Math.random() * K.length)]; C.o.mut.push(k); C.o.nom = `${S.n}, ${MUTS[k].n.toLowerCase()}`; return C; }

// ===================== LA FICHE =====================
export async function fiche(p, C, back) {
  const m = verifier(C), { o, q } = C, R = resume(o, q.length, q), S = SCENARIOS.find((s) => s.k === o.sc), again = () => fiche(p, C, back);
  const M = panneau(o.nom || (EN ? "Custom match" : "Partie sur mesure"), (EN ? `${S ? `§f${S.d}\n\n` : ""}§6To win: §f${BUTS[o.but].d}${o.but === "coeur" ? "" : ", or destroy the reactor"}.${m.length ? `\n\n§6${m.join("\n")}` : ""}` : `${S ? `§f${S.d}\n\n` : ""}§6Pour gagner : §f${BUTS[o.but].d}${o.but === "coeur" ? "" : ", ou détruire le réacteur"}.${m.length ? `\n\n§6${m.join("\n")}` : ""}`), back);
  M.b((EN ? "§l§2START THE MATCH" : "§l§2LANCER LA PARTIE"), (EN ? "the bases are built around you" : "les bases se construisent autour de toi"), "detonateur", () => { quiet(() => world.setDynamicProperty(DERNIERE, JSON.stringify({ q, o }))); partir(p, q, o); });
  M.rubrique((EN ? "The essentials" : "L'essentiel")).b((EN ? "Players" : "Joueurs"), R.joueurs, "gilet", () => reglerJoueurs(p, C, again)).b((EN ? "Goal of the match" : "But de la partie"), R.but, BUTS[o.but].i, () => reglerBut(p, o, again)).b("Terrain", R.terrain, "module_tour", () => reglerTerrain(p, o, again));
  M.rubrique((EN ? "For a change" : "Pour varier")).b((EN ? "Pace and progress" : "Rythme et déroulement"), R.rythme, "detonateur", () => reglerRythme(p, o, again)).b((EN ? "Allowed weapons" : "Armes permises"), R.armes, "m_lourd", () => reglerArmes(p, o, again)).b((EN ? "Special rules" : "Règles spéciales"), R.muts, "m_multiple", () => reglerMuts(p, o, again)).b((EN ? "Events" : "Événements"), R.events, "caisson_minigun", () => reglerEvenements(p, o, again)).b((EN ? "Balance" : "Équilibre"), R.equilibre, "gilet_lourd", () => reglerEquilibre(p, o, q.length, again)).b((EN ? "Other settings" : "Autres réglages"), (EN ? "wear, upgrades, survival, duration..." : "usure, améliorations, survie, durée..."), "etabli", () => reglerReste(p, o, again));
  M.rubrique((EN ? "Keep" : "Garder")).b((EN ? "Save this match" : "Enregistrer cette partie"), (EN ? "to start it again later in two clicks" : "pour la relancer plus tard en deux clics"), "enregistreur", () => enregistrer(p, C, again)); return M.montrer(p);
}
async function reglerJoueurs(p, C, back) {
  const l = gens(), n = C.q.length, S = SCENARIOS.find((s) => s.k === C.o.sc), min = S?.min ?? 2, noms = [(EN ? "Blue team" : "Équipe bleue"), (EN ? "Red team" : "Équipe rouge"), (EN ? "Green team" : "Équipe verte"), (EN ? "Yellow team" : "Équipe jaune"), (EN ? "Referee, not playing" : "Arbitre, ne joue pas")], f = new ModalFormData().title((EN ? "Players" : "Joueurs")).dropdown((EN ? "Number of teams" : "Nombre d'équipes"), [(EN ? "2 teams" : "2 équipes"), (EN ? "3 teams" : "3 équipes"), (EN ? "4 teams" : "4 équipes")], { defaultValueIndex: n - 2 }).dropdown((EN ? "Computer level, for empty teams" : "Niveau de l'ordinateur, pour les équipes vides"), IA.map(maj), { defaultValueIndex: C.o.ia });
  for (const x of l) { const i = C.q.findIndex((/** @type {string[]} */ t) => t.includes(x.name)); f.dropdown(x.name, noms, { defaultValueIndex: i < 0 ? 4 : i }); } const V = await formulaire(p, f.submitButton((EN ? "Confirm" : "Valider"))); if (!V) return back();
  const k = Math.max(min, Number(V[0]) + 2), q = Array.from({ length: k }, () => /** @type {string[]} */ ([])); C.o.ia = Number(V[1]); l.forEach((x, i) => { const e = Number(V[i + 2]); if (e < 4) q[e < k ? e : e % k].push(x.name); }); C.q = q; return back();
}
async function reglerBut(p, o, back) {
  const M = panneau((EN ? "Goal of the match" : "But de la partie"), (EN ? "§7Destroying the enemy reactor wins in every case." : "§7Détruire le réacteur ennemi fait gagner dans tous les cas."), back); for (const [k, b] of Object.entries(BUTS)) M.b(`${o.but === k ? "§l§2" : ""}${b.n}`, b.d, b.i, async () => { o.but = k; if (!b.c.length) { o.cible = 0; return back(); } const V = await formulaire(p, new ModalFormData().title(b.n).dropdown(maj(b.u), b.c.map(String), { defaultValueIndex: Math.max(0, b.c.indexOf(o.cible) < 0 ? 1 : b.c.indexOf(o.cible)) }).submitButton((EN ? "Confirm" : "Valider"))); o.cible = b.c[V ? Number(V[0]) : 1]; return back(); }); return M.montrer(p);
}
async function reglerTerrain(p, o, back) {
  const V = await formulaire(p, new ModalFormData().title("Terrain").dropdown((EN ? "Everyone's base" : "Base de chacun"), BASES.map((t) => PLANS[TYPES[t]].n), { defaultValueIndex: Math.max(0, BASES.indexOf(o.type)) }).dropdown((EN ? "Distance between bases" : "Distance entre les bases"), ECARTS, { defaultValueIndex: o.dist }).slider((EN ? "Preparation (minutes)" : "Préparation (minutes)"), 1, 10, { valueStep: 1, defaultValue: o.prep }).toggle((EN ? "Three sites to capture outside" : "Trois sites à prendre dehors"), { defaultValue: o.relais }).toggle((EN ? "Daylight, clear weather, no monsters" : "Plein jour, beau temps, sans monstres"), { defaultValue: o.jour }).submitButton((EN ? "Confirm" : "Valider")));
  if (V) Object.assign(o, { type: BASES[Number(V[0])], dist: Number(V[1]), prep: Number(V[2]), relais: !!V[3], jour: !!V[4] }); return back();
}
export async function reglerRythme(p, o, back, direct = false) {
  const f = new ModalFormData().title((EN ? "Pace and progress" : "Rythme et déroulement")).dropdown((EN ? "Reload speed" : "Vitesse de recharge"), RYTHMES.map((r) => `${r.n} : ${r.d}`), { defaultValueIndex: o.ryt ?? 1 }).dropdown((EN ? "Taking turns" : "Chacun son tour"), TOURS.map((t) => (t ? (EN ? `yes, ${t} seconds each` : `oui, ${t} secondes chacun`) : (EN ? "no, everyone fires at the same time" : "non, tout le monde tire en même temps"))), { defaultValueIndex: Math.max(0, TOURS.indexOf(o.tour ?? 0)) }).toggle((EN ? "Roulette: a random special rule every 2 min 30" : "Roulette : une règle spéciale au hasard toutes les 2 min 30"), { defaultValue: !!o.roul });
  if (!direct) f.toggle((EN ? "Escalation: drones and guns, then missiles, then everything" : "Escalade : drones et canons, puis missiles, puis tout"), { defaultValue: !!o.esc }).dropdown((EN ? "Missile reserve per base" : "Réserve de missiles par base"), STOCKS.map((s) => (s ? (EN ? `${s} missiles, not one more` : `${s} missiles, pas un de plus`) : (EN ? "unlimited" : "illimitée"))), { defaultValueIndex: Math.max(0, STOCKS.indexOf(o.stock ?? 0)) }).dropdown((EN ? "Rounds" : "Manches"), MANCHES.map(maj), { defaultValueIndex: (o.man ?? 1) - 1 }).slider((EN ? "Artillery pieces placed near each base" : "Pièces d'artillerie posées près de chaque base"), 0, 4, { valueStep: 1, defaultValue: o.pieces ?? 0 });
  const V = await formulaire(p, f.submitButton((EN ? "Confirm" : "Valider"))); if (V) { Object.assign(o, { ryt: Number(V[0]), tour: TOURS[Number(V[1])], roul: !!V[2] }); if (!direct) Object.assign(o, { esc: !!V[3], stock: STOCKS[Number(V[4])], man: Number(V[5]) + 1, pieces: Number(V[6]) }); } return back();
}
export async function reglerArmes(p, o, back) {
  const K = Object.keys(ARMES), f = new ModalFormData().title((EN ? "Allowed weapons" : "Armes permises")); o.sans ??= []; for (const k of K) f.toggle(`${ARMES[k].n} §8- ${ARMES[k].d}`, { defaultValue: !o.sans.includes(k) }); const V = await formulaire(p, f.submitButton((EN ? "Confirm" : "Valider"))); if (V) { o.sans = K.filter((_, i) => !V[i]); o.cyber = !o.sans.includes("cyber"); } return back();
}
export async function reglerMuts(p, o, back) {
  const K = Object.keys(MUTS), f = new ModalFormData().title((EN ? "Special rules" : "Règles spéciales")); o.mut ??= []; for (const k of K) f.toggle(`${MUTS[k].n} §8- ${MUTS[k].d}`, { defaultValue: o.mut.includes(k) }); const V = await formulaire(p, f.submitButton((EN ? "Confirm" : "Valider"))); if (V) o.mut = K.filter((_, i) => V[i]); return back();
}
export async function reglerEquilibre(p, o, n, back) {
  const f = new ModalFormData().title((EN ? "Balance" : "Équilibre")); o.av ??= [0, 0, 0, 0]; for (let i = 0; i < n; i++) f.dropdown((EN ? `${COUL[i + 1].c}${COUL[i + 1].n} team` : `Équipe ${COUL[i + 1].c}${COUL[i + 1].n}`), NIVEAUX.map((x) => `${x.n} : ${x.d}`), { defaultValueIndex: (o.av[i] ?? 0) + 2 }); f.dropdown((EN ? "Computer level" : "Niveau de l'ordinateur"), IA.map(maj), { defaultValueIndex: o.ia ?? 1 }); const V = await formulaire(p, f.submitButton((EN ? "Confirm" : "Valider"))); if (V) { for (let i = 0; i < n; i++) o.av[i] = Number(V[i]) - 2; o.ia = Number(V[n]); } return back();
}
/** depuis : minute déjà jouée, en pleine partie */
export async function reglerEvenements(p, o, back, depuis = 0) {
  const P = (o.prog ?? []).filter((/** @type {any} */ x) => x.m > depuis), N = [(EN ? "nothing" : "rien"), ...EVENTS.map((e) => e[1])], f = new ModalFormData().title((EN ? "Events" : "Événements")).dropdown((EN ? "Random events" : "Événements au hasard"), FREQ, { defaultValueIndex: o.freq ?? 2 }); for (let i = 0; i < 4; i++) { const x = P[i]; f.dropdown((EN ? `Scheduled event ${i + 1}` : `Événement programmé ${i + 1}`), N, { defaultValueIndex: x ? EVENTS.findIndex((e) => e[0] === x.k) + 1 : 0 }).slider((EN ? "at minute" : "à la minute"), depuis + 1, depuis + 40, { valueStep: 1, defaultValue: x?.m ?? depuis + 3 + i * 4 }); }
  const V = await formulaire(p, f.submitButton((EN ? "Confirm" : "Valider"))); if (V) { o.freq = Number(V[0]); o.ev = o.freq > 0; o.prog = [0, 1, 2, 3].filter((i) => Number(V[1 + i * 2])).map((i) => ({ k: EVENTS[Number(V[1 + i * 2]) - 1][0], m: Number(V[2 + i * 2]) })); } return back();
}
async function reglerReste(p, o, back) {
  const V = await formulaire(p, new ModalFormData().title((EN ? "Other settings" : "Autres réglages")).dropdown((EN ? "Combat duration" : "Durée du combat"), DUREES.map(maj), { defaultValueIndex: Math.max(0, D_IDX.indexOf(o.duree)) }).dropdown((EN ? "Missiles pierce" : "Les missiles percent"), PALIERS, { defaultValueIndex: o.pal0 ?? 0 }).toggle((EN ? "Wear: a floor that broke down comes back weaker" : "Usure : un étage tombé en panne revient moins solide"), { defaultValue: o.usure }).toggle((EN ? "Upgrades to choose every 4 minutes" : "Améliorations au choix toutes les 4 minutes"), { defaultValue: o.cartes }).toggle((EN ? "Computer raiders in your base" : "Commandos de l'ordinateur dans ta base"), { defaultValue: !!o.commando })
    .toggle((EN ? "Equip the players (nothing is removed)" : "Équiper les joueurs (rien n'est retiré)"), { defaultValue: o.equip }).toggle((EN ? "Put players in survival" : "Mettre les joueurs en survie"), { defaultValue: o.survie }).toggle((EN ? "Three teams: pacts between two bases" : "À trois : pactes entre deux bases"), { defaultValue: o.pactes !== false }).toggle((EN ? "Three teams: the eliminated one goes on as a rebel" : "À trois : l'éliminé continue en rebelle"), { defaultValue: o.rebelle !== false }).submitButton((EN ? "Confirm" : "Valider")));
  if (V) Object.assign(o, { duree: D_IDX[Number(V[0])], pal0: Number(V[1]), usure: !!V[2], cartes: !!V[3], commando: !!V[4], equip: !!V[5], survie: !!V[6], pactes: !!V[7], rebelle: !!V[8] }); return back();
}

// ===================== PARTIES ENREGISTRÉES =====================
async function enregistrer(p, C, back) {
  const V = await formulaire(p, new ModalFormData().title((EN ? "Save" : "Enregistrer")).textField((EN ? "Name of the match" : "Nom de la partie"), (EN ? "e.g. Saturday's duel" : "ex. Le duel du samedi"), { defaultValue: C.o.nom || (EN ? "My match" : "Ma partie") }).submitButton((EN ? "Save" : "Enregistrer"))), n = String(V?.[0] ?? "").replace(/§./g, "").trim().slice(0, 28); if (!n) return back();
  C.o.nom = n; const l = (lire(GARDEES) ?? []).filter((/** @type {any} */ x) => x.o.nom !== n); l.unshift({ q: C.q, o: C.o }); quiet(() => world.setDynamicProperty(GARDEES, JSON.stringify(l.slice(0, 12)))); own(p, "menu_ok"); hud(p, (EN ? `§aMatch "${n}" saved` : `§aPartie « ${n} » enregistrée`), 60); return back();
}
async function gardees(p, back) {
  const l = lire(GARDEES) ?? [], again = () => gardees(p, back), M = panneau((EN ? "My matches" : "Mes parties"), l.length ? "" : (EN ? "§7None yet." : "§7Aucune pour l'instant."), back); for (const d of l) { const C = reprendre(p, d), R = resume(C.o, C.q.length, C.q); M.b(`§l${d.o.nom}`, `${R.but}, ${R.rythme.toLowerCase()}`, BUTS[C.o.but]?.i ?? "enregistreur", () => fiche(p, C, again)); }
  if (l.length) M.b((EN ? "§4Delete a match" : "§4Supprimer une partie"), (EN ? "choose which one" : "choisir laquelle"), "brouilleur", async () => { const S = panneau((EN ? "Delete which one?" : "Supprimer laquelle ?"), "", again); for (const d of l) S.b(d.o.nom, (EN ? "delete" : "supprimer"), "brouilleur", () => { quiet(() => world.setDynamicProperty(GARDEES, JSON.stringify(l.filter((/** @type {any} */ x) => x !== d)))); return gardees(p, back); }); return S.montrer(p); }); return M.montrer(p);
}
