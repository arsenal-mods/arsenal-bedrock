import { garderMonde, lireMonde } from "./memoire.js";
import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system, EasingType, WeatherType } from "@minecraft/server";
import { equipageSeul } from "./gestes.js";
import { countAmmo, gens, giveKit, held, hud, monde, own, quiet, state, world_ } from "./main.js";
import { equipeDe, jeu } from "./equipes.js";
import { bases, drop, flat, flying, visual } from "./missiles.js";
import { fortEn, pt, replier, sauverForts, tousForts, vie, working } from "./forts.js";
import { PV } from "./reacteur.js";
import { etages, nomEtage, quandEtage, tour } from "./etages.js";
import { ravitailler, toutPret } from "./soutien.js";
import { combler, enReparation } from "./cratere.js";
import { absent, occupe, quitter, rappel, rentrer, suivre, veutSortir, ecran } from "./corps.js";
import { panneau } from "./menus.js";
import { calme, vrai } from "./calme.js";
import { consigne, cote, effacerFil, montrer, prochain, sousTerre } from "./fil.js";
import { toutEteindre } from "./feu.js";
import { airDe } from "./air.js";
import { remplirEau } from "./eau.js";
import { oublierCyber } from "./cyber.js";
import { rearmer } from "./defenses.js";
import { toutSouder } from "./reseaux.js";
import { PLANS } from "./plans.js";
import { BASE_OPTS, balises, equiper, finir, fort, hote, lancer, mmss, ranger, save, sol, titre, zone } from "./bataille.js";
import { poserPieces, recharger, retirerCommandos, vivreCommandos } from "./partie.js";
import { CHEFS, NOMS_ARMES, noterHabitudes, preferee } from "./chefs.js";
import { avance, ciblesDebout, debout, fermerTroupes, soldat } from "./troupes.js";
import { CHAPITRES, MISSIONS } from "./missions.js";
import { PRISE, priseMenu } from "./prise.js";
const boucle = boucles("campagne");

// ===================== LA CAMPAGNE SOLO =====================
// Ta base te suit d'une mission à l'autre. Chaque mission pose une situation différente, chaque victoire donne un renfort, et ce que tu laisses de côté revient à la fin.
const STORE = "arsenal:campagne";
const DIFS$ = () => ([(EN ? "Easy" : "Facile"), "Normal", (EN ? "Hard" : "Difficile")]);
let DIFS = DIFS$(); bilingue(DIFS$, () => DIFS, (v) => { DIFS = v; });
/** @type {any} */
let C;
const neuve = (dif = 1, renf = []) => ({ v: 1, dif, fait: {}, renf, hab: {}, flags: {}, echec: {}, base: undefined, cap: Math.random() * 6.283, vus: [], temps: 0 });
export const campagne = () => (C ??= quiet(() => JSON.parse(lireMonde(STORE) ?? "null")) ?? undefined);
const garder = () => quiet(() => garderMonde(STORE, C ? JSON.stringify(C) : undefined));
/** Une mission de la campagne, ou un mode à part qui se sert du même moteur */
export const M_ = (k) => (k === "prise" ? PRISE : MISSIONS.find((m) => m.k === k));
const horsJeu = () => !!mission()?.hors;
const mission = () => jeu.b?.camp && M_(jeu.b.camp.k);
/** Joueurs de la campagne présents */
export const nous = (B = jeu.b) => gens().filter((p) => equipeDe(p.id) === B?.eq[0]);
const tousNous = (f) => { for (const p of nous()) quiet(() => f(p)); };

// ===================== RENFORTS =====================
/** c : amélioration déjà connue de la base ; sinon, un renfort propre à la campagne */
const RENFORTS$ = () => ([
  { k: "escouade", n: (EN ? "Two squadmates" : "Deux équipiers"), d: (EN ? "two soldiers follow you outside and fight with you" : "deux soldats te suivent dehors et se battent avec toi"), i: "gilet_lourd", max: 2 }, { k: "batterie", n: (EN ? "Artillery battery" : "Batterie d'artillerie"), d: (EN ? "two guns placed near your base every mission" : "deux canons posés près de ta base à chaque mission"), i: "art_caesar" }, { k: "gilets", n: (EN ? "New armor plates" : "Plaques neuves"), d: (EN ? "you take a fifth less damage" : "tu encaisses un cinquième de dégâts en moins"), i: "gilet" }, { k: "eclaireurs", n: (EN ? "Scout drones" : "Drones éclaireurs"), d: (EN ? "nearby soldiers and targets visible through walls" : "soldats et cibles proches visibles à travers les murs"), i: "drone_recon" },
  { k: "salve", c: 1, n: (EN ? "Quick loaders" : "Chargeurs rapides"), d: (EN ? "your launchers and air defense reload a third faster" : "tes rampes et ta DCA se rechargent un tiers plus vite"), i: "lanceur" }, { k: "atelier", c: 1, n: (EN ? "Repair teams" : "Équipes de réparation"), d: (EN ? "floors are repaired a third faster" : "les étages se réparent un tiers plus vite"), i: "outil" }, { k: "beton", c: 1, n: (EN ? "Reinforced concrete" : "Béton armé"), d: (EN ? "your floors take 18% less damage" : "tes étages encaissent 18 % de mieux"), i: "module_defense" }, { k: "viseur", c: 1, n: (EN ? "Refined guidance" : "Guidage affiné"), d: (EN ? "your air defense hits more often" : "ta DCA touche plus souvent"), i: "dca" },
  { k: "laser", c: 1, n: (EN ? "Overcharged lasers" : "Lasers suralimentés"), d: (EN ? "they recharge almost twice as fast" : "ils rechargent presque deux fois plus vite"), i: "ciws" }, { k: "ogives", c: 1, n: (EN ? "Reinforced warheads" : "Ogives renforcées"), d: (EN ? "your missiles hit 15% harder" : "tes missiles frappent 15 % plus fort"), i: "m_lourd" }, { k: "rabais", c: 1, n: (EN ? "Priority link" : "Liaison prioritaire"), d: (EN ? "all support comes back a quarter faster" : "tous les soutiens reviennent un quart plus vite"), i: "emetteur" }, { k: "leurre", c: 1, n: (EN ? "Polished decoys" : "Leurres soignés"), d: (EN ? "your fake missiles hardly flicker on radar anymore" : "tes faux missiles ne tremblent presque plus au radar"), i: "leurres" },
]);
export let RENFORTS = RENFORTS$(); bilingue(RENFORTS$, () => RENFORTS, (v) => { RENFORTS = v; });
export const aRenfort = (k) => (horsJeu() ? [] : (campagne()?.renf ?? [])).filter((/** @type {string} */ x) => x === k).length;
function tirage() { const l = RENFORTS.filter((r) => aRenfort(r.k) < (r.max ?? 1)), r = []; if (!aRenfort("escouade")) r.push(l.splice(0, 1)[0]); while (r.length < 3 && l.length) r.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return r; }

// ===================== CE QUI EST OUVERT =====================
const reussies = (ch) => MISSIONS.filter((m) => m.ch === ch && campagne()?.fait[m.k]).length;
export function ouverte(m) {
  const c = campagne(); if (!c) return false; if (m.ch === 0) { const i = MISSIONS.indexOf(m); return i === 0 || !!c.fait[MISSIONS[i - 1].k]; }
  if (m.ch === 1) return reussies(0) >= 3; if (m.ch === 2) return reussies(1) >= 3; const l = MISSIONS.filter((x) => x.ch === 3); return reussies(2) >= 2 && (m === l[0] || !!c.fait[l[0].k]);
}
const suivante = () => MISSIONS.find((m) => ouverte(m) && !campagne().fait[m.k]);
/** Une mission laissée de côté : elle pèse sur la fin */
export const manque = (k) => !campagne()?.fait[k];
export const drapeau = (k) => campagne()?.flags[k];

// ===================== LE DOSSIER =====================
export async function campagneMenu(p, back) {
  const c = campagne(), again = () => campagneMenu(p, back); if (jeu.b?.camp) return menuMission(p);
  if (!c) { const M = panneau((EN ? "Campaign" : "Campagne"), (EN ? "§7Tonight, without warning, the enemy strikes your base. Four commanders, then their marshal.\n\n§fTwelve missions, alone against the computer.§7 Your base follows you from one to the next, each victory brings a reinforcement, and you choose which battles to fight along the way.\n\n§7Allow 5 to 15 minutes per mission. You can stop whenever you like, even in the middle of a fight.\n\n§8If friends are around, you all play on the same side." : "§7Cette nuit, sans prévenir, l'ennemi frappe ta base. Quatre commandants, puis leur maréchal.\n\n§fDouze missions, seul contre l'ordinateur.§7 Ta base te suit de l'une à l'autre, chaque victoire donne un renfort, et tu choisis en route quelles batailles livrer.\n\n§7Compte 5 à 15 minutes par mission. Tu peux t'arrêter quand tu veux, même en plein combat.\n\n§8Avec des amis présents, vous jouez du même côté."), back); M.rubrique((EN ? "Enemy level, can be changed later" : "Niveau de l'ennemi, modifiable plus tard")); DIFS.forEach((n, i) => M.b(`§l${["§2", "§6", "§4"][i]}${n}`, [(EN ? "to enjoy the story" : "pour découvrir l'histoire"), (EN ? "the intended balance" : "l'équilibre prévu"), (EN ? "it aims better and never lets you breathe" : "il vise mieux et ne te laisse pas souffler")][i], ["manuel", "module_mixte", "m_nucleaire"][i], () => { C = neuve(i); garder(); return fiche(p, MISSIONS[0], again); })); return M.montrer(p); }
  const s = suivante(), n = MISSIONS.filter((m) => c.fait[m.k]).length, M = panneau((EN ? "Campaign" : "Campagne"), (EN ? `§7Missions completed: §f${n} of ${MISSIONS.length}§7, level §f${DIFS[c.dif].toLowerCase()}§7
§7Reinforcements: §f${c.renf.length ? c.renf.map((/** @type {string} */ k) => RENFORTS.find((r) => r.k === k)?.n.toLowerCase()).join(", ") : "none yet"}` : `§7Missions réussies : §f${n} sur ${MISSIONS.length}§7, niveau §f${DIFS[c.dif].toLowerCase()}§7\n§7Renforts : §f${c.renf.length ? c.renf.map((/** @type {string} */ k) => RENFORTS.find((r) => r.k === k)?.n.toLowerCase()).join(", ") : "aucun pour l'instant"}`), back);
  if (c.choix) M.b((EN ? "§l§eA REINFORCEMENT IS WAITING" : "§l§eUN RENFORT T'ATTEND"), (EN ? "choose one out of three" : "choisis-en un sur trois"), "caisson_minigun", () => choisirRenfort(p, again)); if (s) M.b((EN ? `§l§2Continue: ${s.n}` : `§l§2Continuer : ${s.n}`), s.r, s.i, () => fiche(p, s, again));
  CHAPITRES.forEach((h, ch) => { const l = MISSIONS.filter((m) => m.ch === ch), v = l.filter(ouverte); if (!v.length) { if (ch && MISSIONS.some((m) => m.ch === ch - 1 && ouverte(m))) M.rubrique(`${h.n} §8- ${h.v}`); return; } M.rubrique(`${h.n}${h.b ? ` §8- ${h.b}` : ""}`); for (const m of l) if (ouverte(m)) M.b(`${c.fait[m.k] ? "§2" : "§l"}${m.n}`, c.fait[m.k] ? (EN ? `completed in ${mmss(c.fait[m.k].t)}, you can replay it` : `réussie en ${mmss(c.fait[m.k].t)}, tu peux la rejouer`) : m.r, m.i, () => fiche(p, m, again)); });
  M.rubrique("Dossier").b((EN ? "Enemy commanders" : "Commandants ennemis"), (EN ? "their habits, and their weakness" : "leurs habitudes, et leur faiblesse"), "jumelles", () => dossierChefs(p, again)).b((EN ? `Level: ${DIFS[c.dif]}` : `Niveau : ${DIFS[c.dif]}`), (EN ? "tap to change" : "toucher pour changer"), "etabli", () => { c.dif = (c.dif + 1) % 3; garder(); own(p, "menu_onglet"); return again(); }).b((EN ? `Objective line: ${c.droite ? "on the side" : "top of the screen"}` : `Consigne : ${c.droite ? "sur le côté" : "en haut de l'écran"}`), (EN ? "tap to move it" : "toucher pour changer d'endroit"), "designateur", () => { c.droite = !c.droite; garder(); own(p, "menu_onglet"); return again(); }).b((EN ? "§4Restart the campaign" : "§4Recommencer la campagne"), n === MISSIONS.length ? (EN ? "keeping your reinforcements, or from scratch" : "en gardant tes renforts, ou de zéro") : (EN ? "erase everything and start over" : "tout effacer et repartir du début"), "brouilleur", () => recommencer(p, n === MISSIONS.length, again));
  return M.montrer(p);
}
async function recommencer(p, finie, back) { const M = panneau((EN ? "Start over" : "Recommencer"), (EN ? "§7Your base stays in place." : "§7Ta base reste en place."), back); if (finie) M.b((EN ? "§2Keep my reinforcements" : "§2En gardant mes renforts"), (EN ? "the level goes up one step" : "le niveau monte d'un cran"), "m_nucleaire", () => { C = { ...neuve(Math.min(2, C.dif + 1), C.renf), base: C.base }; garder(); return campagneMenu(p, back); }); return M.b((EN ? "§4From scratch" : "§4De zéro"), (EN ? "missions and reinforcements erased" : "missions et renforts effacés"), "brouilleur", () => { C = { ...neuve(C.dif), base: C.base }; garder(); return campagneMenu(p, back); }).montrer(p); }
async function dossierChefs(p, back) { const c = campagne(), l = Object.entries(CHEFS).map(([k, h]) => (c.vus.includes(k) ? (EN ? `§c§l${h.n}§r §7(${h.s})
§f${h.d}
§aWeakness: §7${h.f}` : `§c§l${h.n}§r §7(${h.s})\n§f${h.d}\n§aFaiblesse : §7${h.f}`) : (EN ? "§8Unknown commander: you have not faced them yet." : "§8Commandant inconnu : tu ne l'as pas encore affronté."))); return panneau((EN ? "Enemy commanders" : "Commandants ennemis"), l.join("\n\n") + (c.vus.length ? (EN ? `

§7Your most used weapon: §f${NOMS_ARMES[preferee(c.hab)]}§7. The Marshal has noticed too.` : `\n\n§7Ton arme la plus utilisée : §f${NOMS_ARMES[preferee(c.hab)]}§7. Le Maréchal le note aussi.`) : ""), back).montrer(p); }
async function fiche(p, m, back) {
  const l = gens().filter((q) => q.dimension.id === p.dimension.id), k = campagne().echec[m.k] ?? 0, M = panneau(m.n, (EN ? `${typeof m.d === "function" ? m.d() : m.d}

§6What you are going to do
${m.plan.map((/** @type {string} */ t, /** @type {number} */ i) => `§e${i + 1}. §f${t}`).join("\n")}

§8During the mission, follow the line at the top and the golden beam. Lost? Take out the Command Radio.${k > 1 ? "\n\n§aYour base takes hits better this time." : ""}${l.length > 1 ? `

§7With you: §f${l.filter((q) => q !== p).map((q) => q.name).join(", ")}` : ""}` : `${typeof m.d === "function" ? m.d() : m.d}\n\n§6Ce que tu vas faire\n${m.plan.map((/** @type {string} */ t, /** @type {number} */ i) => `§e${i + 1}. §f${t}`).join("\n")}\n\n§8Pendant la mission, suis le bandeau en haut et le rayon doré. Perdu ? Prends l'émetteur.${k > 1 ? "\n\n§aTa base encaisse mieux cette fois." : ""}${l.length > 1 ? `\n\n§7Avec toi : §f${l.filter((q) => q !== p).map((q) => q.name).join(", ")}` : ""}`), back);
  return M.b((EN ? "§l§2START THE MISSION" : "§l§2LANCER LA MISSION"), campagne().base && maBase_() ? (EN ? "your base is ready" : "ta base est prête") : (EN ? "your base is built around you, stay on open ground" : "ta base se construit autour de toi, reste sur un terrain dégagé"), "detonateur", () => partirMission(p, m)).montrer(p);
}
const maBase_ = () => { const F = tousForts().find((o) => o.id === campagne()?.base); return F?.ok && tour(F) ? F : undefined; };
/** Attend que le terrain soit remis en état, puis lance */
/** Un mode hors campagne : ni sauvegarde, ni renforts, et sa propre base, retirée à la fin */
export const lancerHors = (p, m, r) => partirMission(p, m, 0, r);
function partirMission(p, m, essais = 0, hors = /** @type {any} */ (undefined)) {
  if (!p.isValid) return; if (jeu.b || jeu.t) { hud(p, (EN ? "§6A match is already in progress" : "§6Une partie est déjà en cours"), 60); return; } if (!hote(p)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cOnly an operator, or a player in creative, can start this match" : "§cSeul un opérateur, ou un joueur en créatif, peut lancer cette partie"), 80); return; } if (p.dimension.id !== "minecraft:overworld") { own(p, "etabli_erreur"); hud(p, (EN ? "§cThis match takes place in the Overworld" : "§cCette partie se joue dans le monde normal"), 60); return; }
  const F = hors ? undefined : maBase_(), attend = enReparation() || rangement > 0 || (F && (working(F) || F.puits)); if (attend && essais < 150) { if (essais % 2 === 0) hud(p, (EN ? "§6The terrain is being restored, the mission starts by itself right after" : "§6Le terrain se remet en état, la mission part toute seule juste après"), 50); system.runTimeout(() => partirMission(p, m, essais + 1, hors), 20); return; }
  const c = hors ? { ...neuve(hors.dif), cap: Math.random() * 6.283 } : campagne(), en = m.eq ?? [], aide = (c.echec[m.k] ?? 0) > 1 ? 1 : 0, l = gens().filter((q) => q.dimension.id === p.dimension.id);
  const opts = { ...BASE_OPTS, but: "coeur", cible: 0, sans: [], mut: [], ryt: 1, man: 1, freq: 0, prog: [], stock: 0, tour: 0, esc: false, roul: false, pieces: 0, commando: false, type: 4, dist: 1, prep: 0.2, duree: 3, relais: false, ev: false, cartes: false, pactes: false, rebelle: false, jour: true, vieux: false, v: "", ...JSON.parse(JSON.stringify(m.o ?? {})), nom: m.n, ia: c.dif, av: [aide + (c.dif ? 0 : 1), ...en.map((/** @type {any} */ e) => e.av?.[c.dif] ?? 0)], types: [m.soi ?? 4, ...en.map((/** @type {any} */ e) => e.ty)], caps: [0, ...en.map((/** @type {any} */ e) => c.cap + (e.a ?? 0))], ecarts: [0, ...en.map((/** @type {any} */ e) => e.ec ?? 240)], garde: F?.id, piecesEq: [m.o?.piecesSoi ?? (!hors && aRenfort("batterie") ? 2 : 0), ...en.map((/** @type {any} */ e) => e.pieces ?? 0)], mode: en.length ? undefined : "camp", camp: { k: m.k, et: -1, t: 0, pl: {}, n: {}, film: 0, calme: !!m.calme, niv: hors?.niv } };
  if (hors) { // loin des bases déjà posées dans le monde
    const l = tousForts().filter((o) => o.d === p.dimension.id), loin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ d) => l.every((o) => Math.hypot(o.x - x, o.z - z) > d), o = /** @type {any} */ (opts); let x = Math.floor(p.location.x), z = Math.floor(p.location.z); for (let k = 0; k < 40 && !loin(x, z, 95); k++) { const a = k * 2.4, d = 60 + k * 6; x = Math.floor(p.location.x + Math.cos(a) * d); z = Math.floor(p.location.z + Math.sin(a) * d); }
    o.moi = { x, z }; for (let k = 0; k < 16 && !loin(x + Math.cos(o.caps[1]) * o.ecarts[1], z + Math.sin(o.caps[1]) * o.ecarts[1], 110); k++) o.caps[1] += 0.393;
  }
  if (F && flat(p.location, F) > 250) { const w = pt(F, 0, 1, -PLANS[F.t].R - 7); quiet(() => p.teleport({ x: w.x, y: (sol(p.dimension, w.x, w.z)?.y ?? F.y) + 1.2, z: w.z })); }
  if (!hors && !countAmmo(p, "arsenal:dossier_campagne")) quiet(() => giveKit(p, [["arsenal:dossier_campagne", 1]]));
  lancer(p, opts, [l, ...en.map(() => [])]); const B = jeu.b; if (!B) return; B.arbitre = p.id; en.forEach((/** @type {any} */ e, /** @type {number} */ i) => { const q = B.eq[i + 1], h = CHEFS[e.chef]; q.chef = e.chef; q.noms = [h?.n ?? (EN ? "Enemy" : "Ennemi")]; q.calme = !!e.calme; q.doux = !!e.doux; if (h && !c.vus.includes(e.chef)) c.vus.push(e.chef); }); for (const k of m.chefs ?? []) if (!c.vus.includes(k)) c.vus.push(k); if (!hors) garder(); save();
}

// ===================== PENDANT LA MISSION =====================
export const ctx = (B) => { const J = B.camp, F = fort(B.eq[0]), G = B.eq[1] && fort(B.eq[1]); return { B, J, F, G, dim: monde(B.d), P: nous(B), t: J.t, d: B.opts.ia ?? 1, p: nous(B)[0] }; };
/** Une transmission du poste central : une ligne de texte, sans bip */
export function central(t) { tousNous((p) => p.sendMessage((EN ? `§e[HQ] §f${t}` : `§e[POSTE CENTRAL] §f${t}`))); }
/** Un titre court. son : "bien", "danger" ou rien */
export const annonce = (a, b, son = "") => vrai(() => tousNous((p) => { titre(p, a, b, 54); if (son === "bien") own(p, "menu_ok", 0.9); if (son === "danger") own(p, "corne", 0.6); }));
const T_ = (x, X) => (typeof x === "function" ? x(X) : x);
export function etapeSuivante(B, k) {
  const J = B.camp, M = mission(); J.et = k ?? J.et + 1; J.t = 0; const E = M?.etapes[J.et]; if (!E) { gagner(M?.fin ?? (EN ? "mission accomplished" : "mission accomplie")); return; } save();
  quiet(() => E.deb?.(ctx(B))); balises();
}
export const gagner = (motif) => { const B = jeu.b; if (B?.camp && B.phase === "combat") finir(B.eq[0], motif); };
export const perdre = (motif) => { const B = jeu.b; if (B?.camp && B.phase === "combat") finir(B.eq[1], motif); };
/** Ce que le joueur doit faire maintenant : l la ligne, k la barre, c l'endroit, w le prochain point de passage */
export function maintenant(B, p) {
  const X = ctx(B), E = mission()?.etapes[B.camp.et], N = B.final, moi = B.eq[0]; if (!E || !X.F) return undefined;
  if (N && !(N.ph === 2)) { // la frappe orbitale passe avant tout le reste
    const eux = N.e !== moi.c; if (N.bar > 0) return eux ? { l: (EN ? `He is firing everything he has: hold on, ${N.bar} s` : `Il lâche tout ce qu'il a : tiens bon, ${N.bar} s`), k: N.bar / 45 } : { l: (EN ? `Your reactor is failing: hit hard, ${N.bar} s` : `Ton réacteur lâche : frappe fort, ${N.bar} s`), k: N.bar / 45, or: 1 };
    const G = tousForts().find((F) => F.id === N.f); if (N.ph === 1) { const n = suite(X, p, { w: N.pos }); return { l: n.t ?? (eux ? (EN ? `Protect the antenna: ${N.t} s` : `Protège l'antenne : ${N.t} s`) : (EN ? `Destroy their antenna: ${N.t} s` : `Détruis leur antenne : ${N.t} s`)), k: N.t / 60, w: n.w, or: 1 }; }
    if (eux && G) { const loin = flat(p.location, G), trop = loin < PLANS[G.t].R + 8, pres = loin < 64 && !trop, u = Math.atan2(p.location.z - G.z, p.location.x - G.x), n = suite(X, p, { w: { x: G.x + Math.cos(u) * 45, z: G.z + Math.sin(u) * 45 } }); return { l: n.t ?? (!pres ? (trop ? (EN ? "Step back a little from his base" : "Recule un peu de sa base") : (EN ? "Get closer to his base, with the antenna on you" : "Approche-toi de sa base, antenne sur toi")) : (quiet(() => p.dimension.getTopmostBlock({ x: Math.floor(p.location.x), z: Math.floor(p.location.z) })?.location.y) ?? 0) > p.location.y + 0.6 ? (EN ? "Find an open-air spot, very close" : "Trouve un endroit à ciel ouvert, tout près") : enMain(p) === "arsenal:guidage" ? (EN ? "Place the antenna here: click the ground" : "Pose l'antenne ici : clique par terre") : (EN ? "Take the guidance antenna in your hand" : "Prends l'antenne de guidage dans ta main")), k: N.t / 100, w: pres ? undefined : n.w, or: 1 }; } return { l: (EN ? `Stop them from placing their antenna: ${N.t} s` : `Empêche-les de poser leur antenne : ${N.t} s`), k: N.t / 100, or: 1 };
  }
  const v = quiet(() => E.vue(X, p)); if (!v) return undefined; const n = v.c ? suite(X, p, v.c) : {}; return { ...v, l: n.t ?? radio(p, v.l), k: v.k ?? B.camp.et / (mission()?.etapes.length ?? 1), w: v.brut ?? n.w, dedans: n.dedans || !!v.brut, chemin: !!n.t };
}
/** « Émetteur » en début de ligne : prendre la radio, puis l'utiliser. Un geste à la fois */
const enMain = (p) => quiet(() => held(p))?.typeId;
const radio = (p, l) => (l ? l.replace((EN ? /^Command Radio(?: in hand)?: / : /^Émetteur(?: en main)? : /), enMain(p) === "arsenal:emetteur" ? (EN ? "Use the Command Radio: " : "Utilise l'émetteur : ") : (EN ? "Take out the Command Radio: " : "Prends l'émetteur : ")) : l);
const suite = (X, p, c) => { const n = quiet(() => prochain(X.F, p, c)) ?? {}; if (n.w && n.w.y === undefined) n.w = { ...n.w, y: (sol(X.dim, n.w.x, n.w.z)?.y ?? p.location.y - 1) + 1 }; return n; };
/** Un seul point sur la barre du haut : là où aller */
export function reperesCamp(B, p) { const v = maintenant(B, p); return v?.w ? [{ ...v.w, c: 4 }] : []; }
/** Cibles de la mission, proposées en tête de la liste des tirs ; un camion est visé en avance */
export function ciblesTir(p) { const B = jeu.b; if (!B?.camp || equipeDe(p.id) !== B.eq[0]) return []; return ciblesDebout().filter((/** @type {any} */ T) => T.vu).map((/** @type {any} */ T) => { const w = avance(T); return { n: T.n + (T.route && !T.arr ? (EN ? " §8(aimed ahead)" : " §8(visé en avance)") : ""), x: Math.round(w.x), z: Math.round(w.z), y: undefined }; }); }
/** Le menu de l'émetteur pendant une mission : les gestes du moment, et rien d'autre */
export async function menuMission(p, plus) {
  const M = mission(), B = jeu.b, E = M?.etapes[B.camp.et], again = () => menuMission(p, plus); if (!M) return plus?.(); const v = maintenant(B, p), l = (quiet(() => E?.act?.(ctx(B), p)) ?? []);
  const N = panneau(M.n, (EN ? `§6${(v?.l ?? "The mission begins").replace(/^(?:Use|Take out) the Command Radio: /, "Choose ")}` : `§6${(v?.l ?? "La mission commence").replace(/^(?:Utilise|Prends) l'émetteur : /, "Choisis ")}`)); for (const a of l) N.b(`§l§2${a[0]}`, a[1], a[2], a[3]); N.b((EN ? "§lI'm lost" : "§lJe suis perdu"), (EN ? "what to do, where, and with what" : "quoi faire, où, et avec quoi"), "manuel", () => perdu(p, again)); return N.b((EN ? "Everything else" : "Tout le reste"), (EN ? "support, crew, loadout, give up" : "soutiens, équipage, tenue, abandonner"), "tablette", () => panneau((EN ? "Everything else" : "Tout le reste"), "").b((EN ? "All base menus" : "Tous les menus de la base"), (EN ? "support, loadout, crew" : "soutiens, tenue, équipage"), "module_tour", plus).b((EN ? "§4Give up the mission" : "§4Abandonner la mission"), (EN ? "you can start it again" : "tu pourras la relancer"), "brouilleur", () => abandonner(p, again)).montrer(p)).montrer(p);
}
/** L'explication complète, et un raccourci pour y aller */
async function perdu(p, back) {
  const M = mission(), B = jeu.b, E = M?.etapes[B.camp.et], X = ctx(B), v = maintenant(B, p); if (!M || !E) return back?.(); const c = quiet(() => E.vue(X, p))?.c, N = panneau((EN ? "I'm lost" : "Je suis perdu"), (EN ? `§6Now: §f${v?.l}

${E.aide}

§7To succeed: §f${M.but}` : `§6Maintenant : §f${v?.l}\n\n${E.aide}\n\n§7Pour réussir : §f${M.but}`), back);
  if (c && !B.camp.depot && !c.G) { const w = c.et !== undefined ? pt(X.F, ...PLANS[X.F.t].et[c.et].b) : pt(X.F, -20, 1, 9); if (Math.hypot(w.x - p.location.x, w.y - p.location.y, w.z - p.location.z) > 9 && (c.et !== undefined || sousTerre(X.F, p) >= 0)) N.b((EN ? "§l§2Take me there" : "§l§2M'y conduire"), c.et !== undefined ? (EN ? `straight to floor ${c.et + 1}` : `directement à l'étage ${c.et + 1}`) : (EN ? "straight to the surface" : "directement à la surface"), "designateur", () => { quiet(() => p.teleport({ x: w.x, y: w.y + 0.2, z: w.z })); }); }
  return N.montrer(p);
}
async function abandonner(p, back) { const B = jeu.b; return panneau((EN ? "Give up?" : "Abandonner ?"), horsJeu() ? (EN ? "§7The assault stops, both bases disappear." : "§7L'assaut s'arrête, les deux bases disparaissent.") : (EN ? "§7The current mission is lost, the campaign stays." : "§7La mission en cours est perdue, la campagne reste."), back).b((EN ? "§4Give up" : "§4Abandonner"), horsJeu() ? (EN ? "back to the menu" : "retour au menu") : (EN ? "back to the dossier" : "retour au dossier"), "brouilleur", () => { if (jeu.b !== B) return; const f = ennemis(B), h = horsJeu(); ranger(); replierEux(f, p); if (h) replierTout(B, p); system.runTimeout(() => (h ? priseMenu(p) : campagneMenu(p)), 30); }).montrer(p); }

// ===================== PRÉPARATION : LIEUX, FILM, DÉPART =====================
/** Les bases sont debout : renforts, réglages de la mission */
export function debutCamp(B, dim) {
  calme.on = true; cote(!!campagne()?.droite); const J = B.camp, M = mission(), X = ctx(B), c = campagne(); if (!M || !X.F) return; if (c && !M.hors && c.base !== X.F.id) { c.base = X.F.id; garder(); }
  X.F.carte = {}; for (const r of RENFORTS) if (r.c && aRenfort(r.k)) X.F.carte[r.k] = 1; if (!Object.keys(X.F.carte).length) X.F.carte = undefined; X.F.nl = 0; remettre(X.F); sauverForts(); if (B.opts.mode === "camp") { if (aRenfort("batterie")) poserPieces(B, dim); } quiet(() => M.prep?.(X)); toutPret(X.F); ravitailler(X.F); save();
}
/** Rien ne reste de la mission d'avant : ni feu, ni gaz, ni fuite, ni virus */
function remettre(F) { quiet(() => toutEteindre(F)); quiet(() => { const A = airDe(F); for (const k of ["g", "f", "r"]) A[k] = A[k].map(() => 0); }); F.fil = 100; F.jus = 100; F.nox = F.sab = undefined; quiet(() => toutSouder(F)); quiet(() => remplirEau(F)); quiet(() => rearmer(F)); quiet(() => oublierCyber(F)); F.fix = true; const L = vie(F); if (L) L.noir = L.br = L.al = 0; }
const DECALE = [0, 0.32, -0.32, 0.65, -0.65, 1, -1, 1.4];
/** Cherche un terrain plat et sec pour chaque lieu de la mission, un par un */
function chercher(B, dim, X) {
  const J = B.camp, L = mission()?.lieux?.(X) ?? []; for (const [i, l] of L.entries()) {
    if (J.pl[l.k]) continue; const R = (J.rech ??= {}), q = (R[l.k] ??= { n: 0, t: 0 }), a = l.a + DECALE[Math.min(7, q.n)], d = l.d * (q.n > 4 ? 0.85 : 1), x = Math.round(l.de.x + Math.cos(a) * d), z = Math.round(l.de.z + Math.sin(a) * d); if (!q.t) zone("camp_" + i, dim, x, z, 18); q.t++;
    if (![[14, 14], [-14, -14], [14, -14], [-14, 14]].every(([u, v]) => quiet(() => dim.getBlock({ x: x + u, y: 64, z: z + v })))) { if (q.t > 14) { q.n++; q.t = 0; if (q.n > 7) J.pl[l.k] = { x, z, y: undefined }; } return false; }
    let mieux, note = 99; for (let k = 0; k < 40; k++) { const u = x + Math.round(Math.cos(k * 2.4) * Math.sqrt(k) * 2.2), v = z + Math.round(Math.sin(k * 2.4) * Math.sqrt(k) * 2.2), h = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([e, f]) => /** @type {any} */ (sol(dim, u + e, v + f))); if (h.some((o) => !o) || fortEn(B.d, { x: u, y: h[0].y, z: v }, 10)) continue; const y = h.map((o) => o.y), n = Math.max(...y) - Math.min(...y) + h.filter((o) => o.eau).length * 8 + k * 0.02; if (n < note) { note = n; mieux = { x: u, y: h[0].y + 1, z: v }; } if (note < 1.2) break; }
    if (!mieux || (note > 6 && q.n < 7)) { q.n++; q.t = 0; return false; } J.pl[l.k] = mieux; if (!l.garde) quiet(() => world.tickingAreaManager.removeTickingArea("camp_" + i)); else zone("camp_" + i, dim, mieux.x, mieux.z, l.r ?? 12); return false;
  } return true;
}
/** @type {any} */
let film;
export function prepCamp(B, dim) {
  const J = B.camp, X = ctx(B), M = mission(); if (!M) return; B.reste = Math.max(B.reste, 3); if (!X.P.length || film) return; if (!chercher(B, dim, X)) { tousNous((p) => consigne(p, (EN ? "§7The mission is being prepared..." : "§7La mission se prépare..."), 1)); return; }
  if (!J.film) { J.film = 1; save(); travelling(X.P, quiet(() => M.plans?.(X)) ?? [], () => { J.film = 2; save(); }); return; } if (J.film === 1 && !film) J.film = 2; if (J.film === 2) B.reste = 0;
}
export function combatCamp(B) {
  const X = ctx(B), n = aRenfort("escouade") * 2; if (n && !mission()?.seul) { const R = PLANS[X.F.t].R, w = pt(X.F, 0, 1, -R - 5); for (let i = 0; i < n; i++) soldat(1, w.x + i * 1.6 - 1, w.z + (i % 2), { k: "suit" }); } quiet(() => mission()?.combat?.(X)); system.runTimeout(() => { if (jeu.b === B && B.camp.et < 0) etapeSuivante(B); }, 20);
}
/** Deux signaux seulement : une attaque commence, un étage tombe. Et une main tendue si rien n'avance */
function alarmes(B, X) {
  const J = B.camp, now = B.ecoule, moi = B.eq[0].ids; if (!X.F) return; if (flying.some((m) => !m.faux && m.phase !== "crash" && !m.cam && m.to && !moi.includes(m.oid) && flat(m.to, X.F) < 34)) { if (now - (J.vol ?? -99) > 40) vrai(() => { for (const p of X.P) { own(p, "alarme_combat", 0.45); hud(p, (EN ? "§cAn attack is coming at your base" : "§cUne attaque arrive sur ta base"), 44); } }); J.vol = now; }
  for (const p of X.P) { const s = /** @type {any} */ (state(p)), t = `${J.et}|${String(maintenant(B, p)?.l).replace(/\d+/g, "")}`; if (t !== s.lig) { s.lig = t; s.ligT = now; } else if (now - s.ligT >= 55 && (now - s.ligT) % 110 === 55 && !occupe(p) && !absent(p)) vrai(() => hud(p, (EN ? "§7Stuck? Take out the Command Radio, then \"I'm lost\"" : "§7Bloqué ? Prends l'émetteur, puis « Je suis perdu »"), 110)); }
}
system.run(() => { quandEtage.push((F, i, _n, _q, _w, casse) => { const B = jeu.b; if (!casse || !B?.camp || B.phase !== "combat" || F.id !== B.eq[0].fort) return; const J = B.camp; (J.panne ??= {})[i] = (J.panne[i] ?? 0) + 1; const now = B.ecoule; if (now - (J.panT ?? -9) < 6) return; J.panT = now; vrai(() => { for (const p of nous(B)) { own(p, "explosion_sourd", 0.8, 0.8); hud(p, (EN ? `§cFloor ${i + 1} is down: ${nomEtage(F, i).toLowerCase()}` : `§cÉtage ${i + 1} en panne : ${nomEtage(F, i).toLowerCase()}`), 60); } }); }); });
/** Pourquoi c'est perdu, et quoi essayer : une raison, un conseil */
function pourquoi(B, M) {
  const J = B.camp, F = fort(B.eq[0]), n = F && tour(F) ? etages(F).filter((/** @type {any} */ e) => e.p).length : 0, tirs = Object.values(campagne()?.hab ?? {}).reduce((a, b) => a + Number(b), 0) - (J.h0 ?? 0);
  const r = !J.vies && B.eq[1]?.chef && B.opts.but !== "siege" && tirs < 3 ? (EN ? "You hardly fired. Take out the Command Radio: the first button is always the action to do now." : "Tu n'as presque pas tiré. Prends l'émetteur : le premier bouton est toujours l'action du moment.") : n >= 5 ? (EN ? `${n} floors were down at the same time. Repair the power plant first (floor 7), then the radar (floor 3).` : `${n} étages étaient en panne en même temps. Répare d'abord la centrale (étage 7), puis le radar (étage 3).`) : "";
  return (EN ? `${r ? `§fWhy: §7${r}

` : ""}§fTo try: §7${M.conseil}` : `${r ? `§fPourquoi : §7${r}\n\n` : ""}§fÀ essayer : §7${M.conseil}`);
}
/** Quatre fois par seconde : la ligne et le rayon */
boucle(() => {
  const B = jeu.b; if (!B?.camp || B.phase !== "combat" || B.pause || film) return; for (const p of nous(B)) quiet(() => {
    const v = maintenant(B, p); if (!v?.l) return; consigne(p, `${v.or ? "§e§l" : v.chemin ? "§b" : "§f"}${v.l}`, v.k); if (!v.w || absent(p) || occupe(p) || p.dimension.id !== B.d) return; const d = Math.hypot(v.w.x - p.location.x, v.w.z - p.location.z); if (d > (v.dedans ? 1.2 : 3)) montrer(p, v.w, v.dedans);
  });
}, 5);
/** Une fois par seconde */
export function vivreCamp(B, dim) {
  const J = B.camp, X = ctx(B), M = mission(), c = M?.hors ? (B.camp.hc ??= neuve()) : campagne(); if (!M || !c) return; J.t++; X.t = J.t; J.h0 ??= Object.values(c.hab).reduce((a, b) => a + Number(b), 0); J.tot = (J.tot ?? 0) + 1; noterHabitudes(B, c.hab); if (B.opts.mode === "camp") { quiet(() => vivreCommandos(B, dim)); if (B.ecoule % 30 === 0) recharger(B); }
  if (aRenfort("gilets") && B.ecoule % 8 === 0) tousNous((p) => p.addEffect("resistance", 240, { amplifier: 0, showParticles: false }));
  if ((aRenfort("eclaireurs") || J.vision) && B.ecoule % 2 === 0) for (const p of X.P) for (const s of debout()) if (s.y !== undefined && Math.hypot(s.x - p.location.x, s.z - p.location.z) < 80) quiet(() => p.spawnParticle("arsenal:cible", { x: s.x, y: s.y + 1, z: s.z }));
  tenirPoints(B, dim, X); if (J.et < 0) return; quiet(() => M.sec?.(X)); if (jeu.b !== B || B.phase !== "combat") return; const E = M.etapes[J.et]; if (E && quiet(() => E.sec(X))) { quiet(() => E.fin?.(X)); if (jeu.b === B && B.phase === "combat") etapeSuivante(B); return; }
  if (B.ecoule % 2 === 0) balises(); quiet(() => alarmes(B, X)); if (B.final && B.final.e !== B.eq[0].c && !J.muettes) { J.muettes = 1; for (const b of bases) if (b.lot === B.final.f && (b.k === "ciws" || b.k === "dca")) b.c = { ...(b.c ?? {}), joueur: false }; } // réacteur éteint : on peut approcher à pied pour poser l'antenne
  if (B.opts.mode === "camp") equipageSeul(X);
}

// ---- points à prendre : le mât et son anneau
/** @type {Map<number, any>} */
const mats = new Map();
export function pointDe(i, n, w, e = 2) { const J = jeu.b.camp; (J.pts ??= []).push({ i, n, x: w.x, y: w.y, z: w.z, e, j: 0 }); }
/** Appelé quand un point change de camp */
export const quandPoint = /** @type {((o: any) => void)[]} */ ([]);
function tenirPoints(B, dim, X) {
  for (const o of B.camp.pts ?? []) {
    if (o.y === undefined) { const s = sol(dim, o.x, o.z); if (s) o.y = s.y + 1; else continue; } const pres = X.P.filter((p) => flat(p.location, { x: o.x + 0.5, z: o.z + 0.5 }) < 5.4 && Math.abs(p.location.y - o.y) < 6 && !absent(p) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0), eux = debout().filter((/** @type {any} */ s) => Math.hypot(s.x - o.x, s.z - o.z) < 6).length;
    let e = mats.get(o.i); if (!e?.isValid && X.P.some((p) => flat(p.location, o) < 100)) { for (const q of quiet(() => dim.getEntities({ type: "arsenal:relais", location: o, maxDistance: 3 })) ?? []) quiet(() => q.remove()); e = visual(dim, "arsenal:relais", { x: o.x + 0.5, y: o.y, z: o.z + 0.5 }); if (e) mats.set(o.i, e); }
    if (pres.length && eux) o.j = o.e === 1 ? 0 : o.j; else if (pres.length && o.e !== 1) { o.j += 4; if (o.j >= 24) prendre(o, 1); } else if (eux && !pres.length && o.e !== 2) { o.j += 2; if (o.j >= 24) prendre(o, 2); } else o.j = Math.max(0, o.j - 2);
    if (e) quiet(() => { e.setProperty("arsenal:equipe", o.e); e.setProperty("arsenal:prise", o.j ? (o.e === 1 ? 2 : 1) : o.e); e.setProperty("arsenal:jauge", Math.min(24, o.j)); });
  }
}
function prendre(o, c) { o.e = c; o.j = 0; save(); balises(); if (c === 2) annonce((EN ? "§6Station lost" : "§6Station perdue"), (EN ? "§7take it back" : "§7reprends-la")); for (const f of quandPoint) quiet(() => f(o)); }

// ===================== LE FILM D'OUVERTURE =====================
/** l : plans, { c : centre, r : rayon, h : hauteur, a : angle de départ, da : rotation, s : secondes, t : titre, d : texte }. S'accroupir passe le film */
export function travelling(P, l, fini) {
  const B = jeu.b, qui = /** @type {any[]} */ ([]), t0 = system.currentTick; if (!l.length || !P.length || world_("loin") === false) { fini(); return; } film = {};
  const noir = (p, h) => quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.15, holdTime: h, fadeOutTime: 0.45 } }));
  for (const p of P) { quiet(() => rappel.get(p.id)?.(" ")); if (absent(p)) rentrer(p); state(p).menu = t0 + 100000; noir(p, 0.9); }
  system.runTimeout(() => { for (const p of P) if (p.isValid && quitter(p)) { rappel.set(p.id, () => sortir(p)); qui.push({ p, V: {} }); } else if (p.isValid) state(p).menu = system.currentTick + 8; if (!qui.length) finir_(); }, 5);
  const rendre = (p) => quiet(() => { rappel.delete(p.id); if (!p.isValid) return; noir(p, 0.3); p.camera.clear(); if (absent(p)) rentrer(p); state(p).menu = system.currentTick + 8; }), sortir = (p) => { const i = qui.findIndex((q) => q.p === p); if (i >= 0) { qui.splice(i, 1); rendre(p); } };
  let k = 0, u = -8, y = /** @type {number | undefined} */ (undefined); const finir_ = () => { system.clearRun(run); for (const q of [...qui]) rendre(q.p); film = undefined; fini(); };
  const run = boucle(() => {
    if (jeu.b !== B) return finir_(); u++; if (u < 0) return; const o = l[k]; if (!o || (!qui.length && u > 2)) return finir_(); const n = o.s * 20, a = o.a + (o.da * u) / n, x = o.c.x + Math.cos(a) * o.r, z = o.c.z + Math.sin(a) * o.r, dim = monde(B.d);
    if (u % 5 === 0) { const s = sol(dim, x, z); if (s) y = y === undefined ? s.y : y + (s.y - y) * 0.3; } const cam = { x, y: Math.max((o.c.y ?? 66) + o.h * 0.6, (y ?? o.c.y ?? 66) + 5) + o.h * 0.4, z }, vise = { x: o.c.x, y: (o.c.y ?? 66) + (o.v ?? 2), z: o.c.z };
    for (const q of [...qui]) { const p = q.p; if (!p.isValid) { qui.splice(qui.indexOf(q), 1); continue; } if (u === 0) { noir(p, k ? 0.35 : 0.1); quiet(() => vrai(() => p.onScreenDisplay.setTitle(o.t, { subtitle: o.d ?? "", fadeInDuration: 8, stayDuration: n - 24, fadeOutDuration: 12 }))); } quiet(() => suivre(p, cam, 5)); ecran(p); quiet(() => p.camera.setCamera("minecraft:free", { location: cam, facingLocation: vise, ...(u < 2 ? {} : { easeOptions: { easeTime: 0.15, easeType: EasingType.Linear } }) })); if (u % 40 === 20 && !k) vrai(() => hud(p, (EN ? "§8sneak to skip" : "§8accroupis-toi pour passer"), 40)); if (veutSortir(q.V, p, 14)) sortir(p); }
    if (u >= n) { k++; u = -1; y = undefined; }
  }, 1);
}
/** Le joueur réapparaît là où la mission le veut ; faux : dans sa base, comme d'habitude */
export function placerCamp(p, premier) {
  const B = jeu.b, w = B?.camp?.depot; if (!w || premier || B.phase !== "combat") return false; const dim = monde(B.d), y = w.y ?? (sol(dim, w.x, w.z)?.y ?? 80) + 1; quiet(() => { p.teleport({ x: w.x + 0.5, y: y + 0.2, z: w.z + 0.5 }, { dimension: dim }); p.setSpawnPoint({ dimension: dim, x: Math.floor(w.x), y: Math.floor(y), z: Math.floor(w.z) }); p.addEffect("resistance", 100, { amplifier: 4, showParticles: false }); p.addEffect("instant_health", 1, { amplifier: 4, showParticles: false }); p.addEffect("saturation", 40, { showParticles: false }); }); if (B.opts.equip) equiper(p, B.st[p.id]?.t ?? 0, true); quiet(() => mission()?.retour?.(ctx(B), p)); return true;
}

// ===================== FIN DE MISSION =====================
export const titreMission = (B) => { const M = M_(B.camp.k); calme.on = true; vrai(() => tousNous((q) => titre(q, `§l§6${M.n.toUpperCase()}`, `§7${M.hors ? M.r : CHAPITRES[M.ch].n}`, 90))); };
export function titreFin(B, e, motif) { const g = e === B.eq[0]; B.camp.gagne = g; effacerFil(); vrai(() => tousNous((p) => { titre(p, g ? (EN ? "§l§aMISSION ACCOMPLISHED" : "§l§aMISSION ACCOMPLIE") : (EN ? "§l§cMISSION FAILED" : "§l§cMISSION ÉCHOUÉE"), `§7${motif}`, 120); own(p, g ? "elimine" : "fin_alerte"); })); save(); }
const ennemis = (B) => B.eq.slice(1).map((/** @type {any} */ e) => e.fort).filter(Boolean);
let rangement = 0;
/** Les bases ennemies disparaissent et le terrain revient ; la tienne est réparée */
function replierEux(ids, p, deb = 1) {
  combler(); const F0 = maBase_(); if (F0) { F0.fix = true; F0.hp = PV; F0.et = F0.sab = undefined; sauverForts(); }
  ids.forEach((/** @type {string} */ id, /** @type {number} */ k) => { const F = tousForts().find((o) => o.id === id); if (!F) return; rangement++; zone("bat_" + (k + deb), monde(F.d), F.x, F.z, PLANS[F.t].R + 4); let t = 0, fait = false; const h = boucle(() => { t++; const G = tousForts().find((o) => o.id === id); if (G && !fait && !working(G) && (!G.puits || t > 60) && p?.isValid) { fait = true; replier(G, p); } if (G && t < 150) return; system.clearRun(h); rangement--; quiet(() => world.tickingAreaManager.removeTickingArea("bat_" + (k + deb))); }, 20); });
}
/** Pas de place pour une des bases : celles déjà bâties pour cette partie s'en vont, celle de la campagne reste */
export const annulerCamp = (B) => { if (!B?.camp) return; const l = B.eq.map((/** @type {any} */ e) => e.fort).filter((/** @type {any} */ id) => id && id !== campagne()?.base), p = gens().find((q) => q.id === B.hote) ?? gens()[0]; if (l.length && p) replierEux(l, p); };
/** Hors campagne, la base du joueur s'en va aussi */
const replierTout = (B, p) => { const id = B.eq[0].fort; if (id) replierEux([id], p, 5); };
/** La partie est finie : on range, on note, on raconte */
export async function finCamp(B, texte, p) {
  const J = B.camp, M = M_(J.k), c = campagne(), ids = ennemis(B); quiet(() => M?.bilan?.(ctx(B), J.gagne, c)); const debrief = M && (J.gagne ? T_(M.apres, ctx(B)) : pourquoi(B, M)); ranger(); replierEux(ids, p); if (M?.hors) { quiet(() => replierTout(B, p)); if (!p?.isValid) return; const o = { dif: B.opts.ia ?? 1, niv: J.niv }; return panneau(J.gagne ? (EN ? "Base taken" : "Base prise") : (EN ? "Assault repelled" : "Assaut repoussé"), `${debrief}\n\n§8${texte.split("\n")[0]}`).b(J.gagne ? (EN ? "§l§2Play again" : "§l§2Rejouer") : (EN ? "§l§2Try again right now" : "§l§2Recommencer tout de suite"), (EN ? "another base, other locks" : "une autre base, d'autres verrous"), "module_tour", () => lancerHors(p, M, o)).b((EN ? "Change the settings" : "Changer les réglages"), (EN ? "level and lives" : "niveau et vies"), "etabli", () => priseMenu(p)).montrer(p); } if (!c || !M) return;
  if (J.gagne) { const neuf = !c.fait[M.k], t = J.tot ?? 0; c.fait[M.k] = { t: neuf ? t : Math.min(t, c.fait[M.k].t) }; c.echec[M.k] = 0; Object.assign(c.flags, J.flags ?? {}); if (neuf) c.choix = tirage().map((r) => r.k); } else c.echec[M.k] = (c.echec[M.k] ?? 0) + 1; c.temps += J.tot ?? 0; garder(); if (!p?.isValid) return;
  if (J.gagne && M.k === "marechal") return epilogue(p); const N = panneau(J.gagne ? (EN ? "Mission accomplished" : "Mission accomplie") : (EN ? "Mission failed" : "Mission échouée"), `${debrief}\n\n§8${texte.split("\n")[0]}`, () => campagneMenu(p)); if (J.gagne) N.b((EN ? "§l§2Choose a reinforcement" : "§l§2Choisir un renfort"), (EN ? "one out of three, it stays with you to the end" : "un sur trois, il te suit jusqu'à la fin"), "caisson_minigun", () => (c.choix ? choisirRenfort(p) : campagneMenu(p))); else N.b((EN ? "§l§2Try again right now" : "§l§2Recommencer tout de suite"), (c.echec[M.k] ?? 0) > 1 ? (EN ? "with reinforcements for your base" : "avec du renfort pour ta base") : (EN ? "same mission, repaired base" : "même mission, base réparée"), "detonateur", () => partirMission(p, M)); return N.montrer(p);
}
async function choisirRenfort(p, back = () => campagneMenu(p)) { const c = campagne(), l = (c.choix ?? []).map((/** @type {string} */ k) => RENFORTS.find((r) => r.k === k)).filter(Boolean); if (!l.length) { c.choix = undefined; garder(); return campagneMenu(p); } const M = panneau((EN ? "Reinforcement" : "Renfort"), (EN ? "§7Only one of the three. It stays with you until the end of the campaign." : "§7Un seul des trois. Il reste avec toi jusqu'à la fin de la campagne."), back); for (const r of l) M.b(`§l§2${r.n}`, r.d, r.i, () => { c.renf.push(r.k); c.choix = undefined; garder(); own(p, "menu_ok"); hud(p, `§a${r.n} §7: ${r.d}`, 80); return campagneMenu(p); }); return M.montrer(p); }
async function epilogue(p) { const c = campagne(), h = Math.round(c.temps / 60), l = MISSIONS.filter((m) => !c.fait[m.k]).map((m) => m.n.toLowerCase()); return panneau((EN ? "Silence" : "Le silence"), (EN ? `§fFor the first time since the night of the awakening, the radar shows nothing.

§7The Marshal has lost his base, his commanders and his missiles. The line held because someone was underneath, repairing in the dark.

§6Campaign complete§7 after §f${h} minutes§7 of combat.
§7Your favorite weapon: §f${NOMS_ARMES[preferee(c.hab)]}§7.${l.length ? `
§7Battles left aside: §f${l.join(", ")}§7. They are still open.` : "\n§7You left no battle behind."}` : `§fPour la première fois depuis la nuit du réveil, le radar ne montre rien.\n\n§7Le Maréchal a perdu sa base, ses commandants et ses missiles. La ligne a tenu parce que quelqu'un était dessous, à réparer dans le noir.\n\n§6Campagne terminée§7 en §f${h} minutes§7 de combat.\n§7Ton arme préférée : §f${NOMS_ARMES[preferee(c.hab)]}§7.${l.length ? `\n§7Batailles laissées de côté : §f${l.join(", ")}§7. Elles sont toujours ouvertes.` : "\n§7Tu n'as laissé aucune bataille de côté."}`), () => campagneMenu(p)).montrer(p); }
export function fermerCamp(B) { film = undefined; calme.on = false; effacerFil(); fermerTroupes(); for (const e of mats.values()) drop(e); mats.clear(); const F = fort(B.eq[0]); if (F) { retirerCommandos(F); F.sab = undefined; F.carte = undefined; } quiet(() => M_(B.camp.k)?.ferme?.(ctx(B))); for (let i = 0; i < 9; i++) quiet(() => world.tickingAreaManager.removeTickingArea("camp_" + i)); if (B.opts.mut?.includes("orage")) quiet(() => monde(B.d).setWeather(WeatherType.Clear)); }
/** Le monde est rouvert en pleine mission */
export function reprendreCamp(B) { const X = ctx(B), J = B.camp; calme.on = true; cote(!!campagne()?.droite); if (J.film === 1) J.film = 2; J.grT = 0; for (const T of J.cib ?? []) T.arr = T.gat = 0; for (const s of J.sta ?? []) s.gat = 0; for (const [i, l] of (M_(J.k)?.lieux?.(X) ?? []).entries()) if (l.garde && J.pl[l.k]) zone("camp_" + i, monde(B.d), J.pl[l.k].x, J.pl[l.k].z, l.r ?? 12); }
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId !== "arsenal:dossier_campagne" || system.currentTick < state(p).menu) return; own(p, "clic"); campagneMenu(p).catch(() => { state(p).menu = 0; }); });
