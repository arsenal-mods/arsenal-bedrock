import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, len, norm, rnd, quiet, fx, sound, own, hud, ask, live, creative, explode, report, shake, giveKit, monde } from "./main.js";
import { bases, blockAt, flat, icon, save as saveBases, tell, visual, addFlying, openArea, MISSILES, nuclear, flying } from "./missiles.js";
import { FULL } from "./appui.js";
import { friend, pickTarget, sendPlane, sendSwarm, shoot } from "./radar.js";
import { charge } from "./machines.js";
import { chef, COUL, enGuerre, enLigne, jeu, treve } from "./equipes.js";
import { fortEn, neuf, pt, sauverForts, tousForts, vie } from "./forts.js";
import { frappe, jauge, maxCoeur, soigner } from "./reacteur.js";
import { corridor, plan } from "./trajet.js";
import { PLANS } from "./plans.js";
import { larguer } from "./cameras.js";
import { killed } from "./journal.js";
import { avancer, BOUCLIER, CANON, etages, forme, HANGAR, marche, MUNITIONS, nomEtage, sante, tour } from "./etages.js";
import { adversaires, autreCible, cibleCanon, tirerCanon } from "./canon.js";
import { eteindreChez, fausseAlerte, fauxMissiles } from "./assaut.js";
import { parachuter } from "./terrain.js";
import { hostile, intrusDe } from "./hostile.js";
import { alim } from "./courant.js";
import { enMain, espionner, noterTir } from "./ligne.js";
import { cadence, consommer, familleSoutien, interdit, mut } from "./partie.js";
const boucle = boucles("soutien");

// ===================== BOUCLIER =====================
/** @type {any[]} */
let domes = [];
export const bouclierDe = (F) => domes.find((Z) => Z.F.id === F.id);
export function lever(F, sec = 14, pv = 540) {
  const old = bouclierDe(F); if (old) { old.fin += sec * 20; return; }
  const dim = monde(F.d), r = PLANS[F.t].R + 6, c = { x: F.x + 0.5, y: F.y - 1, z: F.z + 0.5 }, e = quiet(() => dim.spawnEntity("arsenal:bouclier", c));
  if (e) { live.add(e.id); quiet(() => { e.setRotation({ x: 0, y: 0 }); e.setProperty("arsenal:rayon", Math.min(60, r)); e.setProperty("arsenal:equipe", jeu.b?.eq.find((/** @type {any} */ q) => q.fort === F.id)?.c ?? 1); e.setProperty("arsenal:on", 1); }); }
  domes.push({ F, c, r, e, d: F.d, pv, max: pv, fin: system.currentTick + sec * 20, choc: 0 });
  sound(dim, "iem", c, 6, 1.4); sound(dim, "deploiement_radar", c, 5, 0.7);
  for (const p of gens()) if (p.dimension.id === F.d && flat(p.location, F) < r + 60) hud(p, friend(F.o, p.id) ? (EN ? `§b§lSHIELD RAISED §r§7${sec} s` : `§b§lBOUCLIER LEVÉ §r§7${sec} s`) : (EN ? "§6The enemy raises its shield" : "§6L'ennemi lève son bouclier"), 60);
}
/** Un engin ennemi touche-t-il un bouclier ? Il y explose, et le bouclier s'use */
export function abrite(m) {
  if (!domes.length || m.phase === "crash" || m.phase === "approche" || m.far || !m.pos) return false;
  for (const Z of domes) {
    if (Z.d !== m.dim.id || !hostile(Z.F, m)) continue;
    const t = sub(m.pos, Z.c), l = len(t);
    if (l > Z.r + 0.5 || l < Z.r - 9 || t.y < 0) continue;
    if (m.plane && m.plane !== "drone") continue; // un avion passe au-dessus, sa bombe non
    const at = add(Z.c, { x: (t.x / l) * Z.r, y: (t.y / l) * Z.r, z: (t.z / l) * Z.r });
    touche(Z, at, m.M?.hs ? 130 : m.v === 8 ? 320 : m.plane === "drone" ? 9 : m.obus ? 4 + m.F.cal / 60 : m.rocket ? 10 : 45); killed(m, "bouclier"); m.phase = "crash"; return true;
  }
  return false;
}
export function touche(Z, at, n) {
  const dim = monde(Z.d), u = norm(sub(at, Z.c));
  explode(dim, at, { power: 0, radius: 4, dmg: 0, fire: false, size: Math.min(2, 0.7 + n / 90), snd: "explosion", blank: true }, undefined);
  for (let i = 0; i < 10; i++) fx(dim, "etincelles_iem", at, { direction: { x: u.x + rnd(0.8), y: u.y + rnd(0.8), z: u.z + rnd(0.8) } });
  Z.choc = (Z.choc + 1) % 16; quiet(() => Z.e?.setProperty("arsenal:choc", Z.choc)); Z.pv -= n;
}
function baisser(Z, casse) {
  const dim = monde(Z.d); quiet(() => Z.e?.setProperty("arsenal:on", 0)); sound(dim, casse ? "iem" : "fin_alerte", Z.c, 5, casse ? 0.7 : 1);
  if (casse) for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, y = Math.random(), r = Math.sqrt(1 - y * y); fx(dim, "etincelles_iem", add(Z.c, { x: Math.cos(a) * r * Z.r, y: y * Z.r, z: Math.sin(a) * r * Z.r }), { direction: { x: 0, y: -0.4, z: 0 } }); }
  system.runTimeout(() => { if (Z.e) { live.delete(Z.e.id); quiet(() => Z.e.remove()); } }, 26);
  for (const p of gens()) if (p.dimension.id === Z.d && flat(p.location, Z.c) < Z.r + 60) hud(p, casse ? (EN ? "§6The shield gave way" : "§6Le bouclier a cédé") : (EN ? "§7Shield down" : "§7Bouclier baissé"), 40);
}
boucle(() => {
  if (!domes.length) return; const now = system.currentTick;
  domes = domes.filter((Z) => { const over = now >= Z.fin, casse = Z.pv <= 0; if (over || casse || !tousForts().includes(Z.F)) { baisser(Z, casse); return false; } return true; });
}, 2);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && (entity.typeId === "arsenal:bouclier" || entity.typeId === "arsenal:rayon") && !live.has(entity.id)) entity.remove(); }), 6));

// ===================== FRAPPE ORBITALE =====================
export function orbital(o, qui, dim, t) {
  const y = quiet(() => dim.getTopmostBlock({ x: t.cx, z: t.cz })?.location.y) ?? t.cy ?? 64, at = { x: t.cx + 0.5, y: y + 1, z: t.cz + 0.5 };
  for (let k = 0; k < 60; k += 2) system.runTimeout(() => { for (let i = 0; i < 6; i++) { const a = k * 0.12 + i * 1.047, r = 7 * (1 - k / 66); fx(dim, "voyant", { x: at.x + Math.cos(a) * r, y: at.y + 0.3, z: at.z + Math.sin(a) * r }); } }, k);
  for (let k = 0; k < 3; k++) system.runTimeout(() => sound(dim, "alerte_critique", at, 6, 0.8 + k * 0.15), k * 18);
  tell(dim, at, 90, (p) => hud(p, (EN ? "§4§lORBITAL STRIKE §r§ctake cover, right now" : "§4§lTIR ORBITAL §r§cà couvert, tout de suite"), 60));
  system.runTimeout(() => {
    at.y = (quiet(() => dim.getTopmostBlock({ x: t.cx, z: t.cz })?.location.y) ?? y) + 1; // le sol a pu changer pendant l'alerte
    const Z = domes.find((z) => z.d === dim.id && len(sub(at, z.c)) < z.r && (!friend(z.F.o, o) || !jeu.b)); let sol = at;
    if (Z) { const f = flat(at, Z.c), h = Math.sqrt(Math.max(1, Z.r * Z.r - f * f)); sol = { x: at.x, y: Z.c.y + h, z: at.z }; }
    const e = quiet(() => dim.spawnEntity("arsenal:rayon", sol)); if (e) { live.add(e.id); system.runTimeout(() => { live.delete(e.id); quiet(() => e.remove()); }, 56); }
    report(dim, at, "hs_noisetier", "hs_noisetier_loin", 2, 420, undefined, "basse_enorme"); tell(dim, at, 220, (p, d) => shake(p, 1.2 * (1 - d / 240), 2.4, "positional"));
    tell(dim, at, 160, (p, d) => quiet(() => p.camera.fade({ fadeColor: { red: 1, green: 0.9, blue: 0.8 }, fadeTime: { fadeInTime: 0.03, holdTime: 0.05 + 0.2 * (1 - d / 160), fadeOutTime: 0.6 } })));
    if (Z) { for (let k = 0; k < 9; k++) system.runTimeout(() => { if (domes.includes(Z)) touche(Z, sol, 48); }, k * 5); return; }
    for (let k = 0; k < 9; k++) system.runTimeout(() => { const a = Math.random() * 6.283, r = k ? 2.4 : 0; explode(dim, { x: at.x + Math.cos(a) * r, y: at.y - k * 1.1, z: at.z + Math.sin(a) * r }, { power: 5.5, radius: 8, dmg: 60, fire: k % 3 === 0, size: k ? 1.3 : 3, snd: k ? "explosion_sourd" : "explosion" }, qui); }, 2 + k * 5);
    frappe({ v: "orb", dim, oid: o, k: 1, M: { n: (EN ? "Orbital strike" : "Tir orbital") } }, at, "orb");
  }, 62);
}

// ===================== SOUTIENS =====================
const S = 20;
/** cd : attente en secondes, w : pour attaquer (cible demandée), g : rubrique, e : étage nécessaire dans la grande base, ko : pourquoi c'est impossible */
const SOUTIENS$ = () => (/** @type {any[]} */ ([
  { k: "canon", g: 1, n: (EN ? "Electromagnetic cannon" : "Canon électromagnétique"), d: (EN ? "shuts down enemy defenses for 30 seconds" : "coupe la défense ennemie pendant 30 secondes"), i: "m_iem", cd: 150, ko: (F) => canonKo(F), f: (F, p) => tirerCanon(F, cibleCanon(F), p) },
  { k: "parachute", g: 1, n: (EN ? "Parachute drop" : "Largage en parachute"), d: (EN ? "a plane drops you near the enemy, out of Gatling range" : "un avion te largue près de l'ennemi, hors de portée des Gatling"), i: "avion_porteur", cd: 45, w: true, f: (F, p, t) => p && parachuter(p, t) },
  { k: "fauxm", g: 2, n: (EN ? "Fake missiles" : "Faux missiles"), d: (EN ? "six radar echoes: alarms and interceptors for nothing" : "six échos au radar : alarmes et intercepteurs pour rien"), i: "leurres", cd: 50, f: (F) => fauxMissiles(F) },
  { k: "noir", g: 2, n: (EN ? "Lights out" : "Lumières coupées"), d: (EN ? "their base in the dark, twenty seconds" : "leur base dans le noir, vingt secondes"), i: "detonateur", cd: 70, f: (F) => eteindreChez(F) },
  { k: "fausse", g: 2, n: (EN ? "False alarm" : "Fausse alerte"), d: (EN ? "they think someone broke in" : "ils croient à une intrusion"), i: "brouilleur", cd: 40, f: (F) => fausseAlerte(F) },
  { k: "bouclier", n: (EN ? "Shield" : "Bouclier"), d: (EN ? "stops missiles, bombs and drones" : "arrête missiles, bombes et drones"), i: "emetteur", cd: 90, f: (F) => lever(F, F.en === 4 ? 20 : 14) },
  { k: "iem", n: (EN ? "Defensive pulse" : "Impulsion défensive"), d: (EN ? "fries every drone and missile nearby" : "grille tous les drones et missiles proches"), i: "m_iem", cd: 75, f: (F) => impulsion(F) },
  { k: "munitions", n: (EN ? "Lightning resupply" : "Ravitaillement éclair"), d: (EN ? "silos, air defense, Gatlings and rockets full right away" : "silos, DCA, Gatling et roquettes pleins tout de suite"), i: "intercepteur", cd: 45, f: (F) => ravitailler(F) },
  { k: "reparer", n: (EN ? "Emergency repair" : "Réparation d'urgence"), d: (EN ? "walls, destroyed batteries, reactor +60" : "murs, batteries détruites, réacteur +60"), i: "outil", cd: 60, f: (F) => reparer(F) },
  { k: "satellite", n: (EN ? "Satellite pass" : "Passage satellite"), d: (EN ? "shows every enemy for 20 seconds" : "montre tous les ennemis pendant 20 secondes"), i: "drone_recon", cd: 40, f: (F, p) => satellite(F, p) },
  { k: "caisse", n: (EN ? "Weapon crate" : "Caisse d'armes"), d: (EN ? "dropped on you: anti-tank, C4, medkits, parts" : "larguée sur toi : antichar, C4, soins, pièces"), i: "caisson_minigun", cd: 40, f: (F, p) => colis(p) },
  { k: "sonde", n: (EN ? "Camera probe" : "Sonde caméra"), d: (EN ? "films the enemy from above for 70 seconds" : "filme l'ennemi d'en haut pendant 70 secondes"), i: "fusee_camera", cd: 15, w: true, f: (F, p, t) => larguer(p?.id ?? F.o, F.on, monde(F.d), { x: t.cx, z: t.cz }, pt(F, 0, 2, 0), 60, p) },
  { k: "drones", n: (EN ? "Swarm of 10 drones" : "Nuée de 10 drones"), d: (EN ? "kamikazes in tight formation" : "kamikazes en formation serrée"), i: "nuee_drones", cd: 40, w: true, f: (F, p, t) => p && sendSwarm(p, t, { v: 1, k: 1.35 }, 10) },
  { k: "bombardier", n: (EN ? "Bomber" : "Bombardier"), d: (EN ? "one thermobaric bomb" : "une bombe thermobarique"), i: "avion_bombardier", cd: 55, w: true, f: (F, p, t) => p && sendPlane(p, "bombardier", t, { v: 7, k: 1.1, flares: 2 }) },
  { k: "dague", n: (EN ? "Dagger" : "Dague"), d: (EN ? "hypersonic, pierces to the cellars" : "hypersonique, perce jusqu'aux caves"), i: "m_dague", cd: 100, w: true, f: (F, p, t) => depuis(F, p, t, 11) },
  { k: "zircon", n: "Zircon", d: (EN ? "hypersonic, hugging the ground" : "hypersonique, au ras du sol"), i: "m_zircon", cd: 110, w: true, f: (F, p, t) => depuis(F, p, t, 12) },
  { k: "scalp", n: (EN ? "Two SCALPs" : "Deux SCALP"), d: (EN ? "stealthy, hugging the ground, each opens two floors" : "furtifs, au ras du sol, chacun ouvre deux étages"), i: "m_scalp", cd: 90, w: true, f: (F, p, t) => { depuis(F, p, t, 14); system.runTimeout(() => quiet(() => depuis(F, p, t, 14)), 30); } },
  { k: "avangard", n: "Avangard", d: (EN ? "hypersonic glider, one enormous impact" : "planeur hypersonique, un choc énorme"), i: "m_avangard", cd: 150, w: true, f: (F, p, t) => depuis(F, p, t, 16) },
  { k: "brahmos", n: (EN ? "Two BrahMos" : "Deux BrahMos"), d: (EN ? "very fast, hugging the ground" : "très rapides, au ras du sol"), i: "m_brahmos", cd: 95, w: true, f: (F, p, t) => { depuis(F, p, t, 18); system.runTimeout(() => quiet(() => depuis(F, p, t, 18)), 26); } },
  { k: "aigle", n: "Dark Eagle", d: (EN ? "hypersonic and precise, knocks out a floor for 25 seconds" : "hypersonique et précis, éteint un étage 25 secondes"), i: "m_dark_eagle", cd: 150, w: true, f: (F, p, t) => depuis(F, p, t, 19) },
  { k: "m51", n: "M51", d: (EN ? "six warheads packed onto the same spot" : "six ogives serrées au même endroit"), i: "m_m51", cd: 210, w: true, f: (F, p, t) => depuis(F, p, t, 20) },
  { k: "furtif", n: (EN ? "Stealth bomber" : "Bombardier furtif"), d: (EN ? "invisible until it drops its 13-ton bomb" : "invisible jusqu'au largage de sa bombe de 13 tonnes"), i: "avion_furtif", cd: 170, w: true, f: (F, p, t) => p && sendPlane(p, "furtif", t, { v: 30, flares: 2 }) },
  { k: "orbital", n: (EN ? "Orbital strike" : "Tir orbital"), d: (EN ? "a beam from the sky, three seconds of warning" : "un rayon venu du ciel, trois secondes d'alerte"), i: "m_hypersonique", cd: 140, w: true, f: (F, p, t) => orbital(p?.id ?? F.o, p, monde(F.d), t) },
  { k: "sarmat", n: "Sarmat", d: (EN ? "ten warheads and four decoys" : "dix ogives et quatre leurres"), i: "m_sarmat", cd: 260, w: true, f: (F, p, t) => depuis(F, p, t, 17) },
  { k: "noisetier", n: (EN ? "Hazel" : "Noisetier"), d: (EN ? "36 projectiles: the finishing weapon" : "36 projectiles : l'arme pour finir"), i: "m_noisetier", cd: 240, w: true, f: (F, p, t) => depuis(F, p, t, 13) },
]));
export let SOUTIENS = SOUTIENS$(); bilingue(SOUTIENS$, () => SOUTIENS, (v) => { SOUTIENS = v; });
const canonKo = (F) => { const L = vie(F); return !tour(F) ? (EN ? "You need a twelve-floor base" : "Il faut une base de douze étages") : !marche(F, CANON) ? (EN ? "Cannon down: repair floor 11" : "Canon en panne : répare l'étage 11") : !alim(F, "canon") ? (EN ? "Not enough power for the cannon" : "Pas assez de courant pour le canon") : L?.canon ? (EN ? "The cannon is already running" : "Le canon est déjà en route") : !cibleCanon(F) ? (EN ? "No enemy base to aim at" : "Aucune base ennemie à viser") : ""; };
/** Étage dont dépend un soutien, dans la grande base */
const besoin = (k) => (k === "bouclier" ? BOUCLIER : k === "munitions" ? MUNITIONS : k === "drones" ? HANGAR : undefined);
/** Santé d'une base sur 1000, étages compris */
const note = (F) => (F ? sante(F) * 1000 : 0);
/** Écart avec le meilleur adversaire, de 0 (devant) à 1 (très en retard) */
export function retard(F) {
  if (!jeu.b) return 0;
  const best = Math.max(0, ...jeu.b.eq.map((/** @type {any} */ e) => (e.fort === F.id ? 0 : note(tousForts().find((o) => o.id === e.fort)))));
  return Math.max(0, Math.min(1, (best - note(F)) / 600));
}
const gratuit = (p) => !!p && creative(p) && !jeu.b;
/** Attente d'un soutien, en secondes : plus courte pour l'équipe en retard */
const delai = (F, o) => o.cd * (1 - 0.35 * retard(F)) * (F.carte?.rabais ? 0.75 : 1) * (jeu.b?.regle === "riche" || mut("riche") ? 0.35 : 1) / Math.sqrt(cadence(F)) * (jeu.b?.regle === "orbital" && o.k === "orbital" ? 0.25 : 1) * (F.en === 4 && o.k === "bouclier" ? 0.55 : 1) * (jeu.b?.ecoule < (jeu.b?.eq.find((/** @type {any} */ e) => e.fort === F.id)?.elan ?? 0) ? 0.5 : 1);
const attente = (F, o) => { const t = F.sv?.[o.k] ?? 0; return Math.max(0, Math.ceil((t - Date.now()) / 1000)); };
/** Tous les soutiens reviennent tout de suite */
export function toutPret(F) { F.sv = {}; sauverForts(); }
/** Lance un soutien ; renvoie un texte d'erreur, ou rien si c'est parti */
/** @param {any} F @param {string} k @param {any} [p] @param {any} [t] */
export function appeler(F, k, p, t) {
  const o = SOUTIENS.find((x) => x.k === k); if (!o) return (EN ? "Unknown" : "Inconnu"); if (!enMain(F, k)) return (EN ? "This support card is not in your hand of eight" : "Ce soutien n'est pas dans ta main de huit");
  if (treve() && !["munitions", "reparer", "satellite", "caisse", "sonde", "fausse"].includes(k)) return (EN ? "Preparation: wait for the battle to start" : "Préparation : attends le début de la bataille");
  { const w = interdit(F, familleSoutien(k)); if (w) return w; }
  if (F.hp <= 0) return (EN ? "The reactor is offline" : "Le réacteur est à l'arrêt"); if (k === "bouclier" && !alim(F, "bouclier")) return (EN ? "Not enough power for the shield" : "Pas assez de courant pour le bouclier");
  const et = tour(F) ? besoin(k) : undefined; if (et !== undefined && !marche(F, et)) return (EN ? `${nomEtage(F, et)} down: repair floor ${et + 1}` : `${nomEtage(F, et)} en panne : répare l'étage ${et + 1}`); const ko = o.ko?.(F); if (ko) return ko;
  const w = attente(F, o); if (w && !gratuit(p)) return (EN ? `${w} s left to wait` : `Encore ${w} s d'attente`);
  (F.sv ??= {})[k] = Date.now() + delai(F, o) * 1000; sauverForts();
  quiet(() => o.f(F, p, t)); if (enLigne() && jeu.b.phase === "combat") { if (o.w && k !== "parachute" && k !== "sonde") noterTir(F); if (k === "satellite" || k === "sonde") { const a = jeu.b.eq.find((/** @type {any} */ q) => q.fort === F.id), l = jeu.b.eq.filter((/** @type {any} */ q) => q !== a && !q.out); const e = l[Math.floor(Math.random() * l.length)]; if (e) espionner(a, { id: e.fort }, k === "sonde" ? (EN ? "Probe:" : "Sonde :") : (EN ? "Satellite:" : "Satellite :")); } }
  const L = vie(F); if (L) L.choc = ((L.choc ?? 0) + 1) % 16;
  for (const q of gens()) if (q.id !== p?.id && jeu.b && friend(F.o, q.id)) hud(q, (EN ? `§6${p?.name ?? "The base"} §7: §f${o.n}` : `§6${p?.name ?? "La base"} §7: §f${o.n}`), 40);
  return undefined;
}
/** Base que ce joueur commande : celle où il est, sinon la plus proche */
export const maBase = (p) => { const l = tousForts().filter((F) => F.ok && neuf(F) && F.d === p.dimension.id && chef(p, F.o)), here = fortEn(p.dimension.id, p.location); return l.includes(here) ? here : l.sort((a, b) => flat(a, p.location) - flat(b, p.location))[0]; };
const rubrique = (o) => o.g ?? (o.w ? 1 : 0);
export async function soutienMenu(p, F = maBase(p), back, groupes = [0, 1, 2]) {
  if (!F) { own(p, "etabli_erreur"); hud(p, (EN ? "§6Support comes from a base: build one with a module" : "§6Les soutiens viennent d'une base : construis-en une avec un module"), 70); return; }
  const r = retard(F), free = gratuit(p), f = new ActionFormData().title(groupes.length === 1 && !groupes[0] ? (EN ? "Defensive support" : "Soutiens de défense") : groupes.length === 2 && groupes[0] === 1 ? (EN ? "Special strikes and tricks" : "Frappes spéciales et ruses") : (EN ? "Support" : "Soutiens")).body((EN ? `§7Reactor: ${jauge(Math.max(0, F.hp) / 1000, 24, F.hp > 600 ? "§a" : F.hp > 250 ? "§6" : "§c")} §f${Math.round(F.hp / 10)}%${r > 0.05 ? `

§6Losing: everything comes back ${Math.round(35 * r)}% faster.` : ""}

§8Nothing to pay: each support card comes back after its cooldown.` : `§7Réacteur : ${jauge(Math.max(0, F.hp) / 1000, 24, F.hp > 600 ? "§a" : F.hp > 250 ? "§6" : "§c")} §f${Math.round(F.hp / 10)} %${r > 0.05 ? `\n\n§6En retard : tout revient ${Math.round(35 * r)} % plus vite.` : ""}\n\n§8Rien ne se paie : chaque soutien revient après son délai.`)), list = groupes.flatMap((g) => SOUTIENS.filter((o) => rubrique(o) === g && enMain(F, o.k))); let g_ = -1;
  for (const o of list) { if (rubrique(o) !== g_) { g_ = rubrique(o); f.header([(EN ? "Defend the base" : "Défendre la base"), (EN ? "Attack" : "Attaquer"), (EN ? "Tricks" : "Ruses")][g_]); } const w = free ? 0 : attente(F, o); f.button((EN ? `${w ? "§4" : "§l§2"}${o.n}§r §8${w ? `in ${w} s` : "ready"}\n§8${o.d}` : `${w ? "§4" : "§l§2"}${o.n}§r §8${w ? `dans ${w} s` : "prêt"}\n§8${o.d}`), icon("arsenal:" + o.i)); }
  const plus = !!jeu.b && adversaires(F).length > 1, nomG = (/** @type {any} */ G) => { const e = jeu.b?.eq.find((/** @type {any} */ q) => q.fort === G?.id); return e ? COUL[e.c].n : ""; }; if (plus) f.button((EN ? `Cannon and tricks against: ${nomG(cibleCanon(F))} base
§8tap to change opponent` : `Canon et ruses contre : base ${nomG(cibleCanon(F))}\n§8toucher pour changer d'adversaire`), icon("arsenal:designateur"));
  f.button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (plus && i === list.length) { autreCible(F); own(p, "menu_onglet"); return soutienMenu(p, F, back, groupes); }
  const o = list[i]; if (!o) return back?.();
  let t; if (o.w) { t = await pickTarget(p); if (!t) return soutienMenu(p, F, back, groupes); }
  const err = appeler(F, o.k, p, t);
  if (err) { own(p, "etabli_erreur"); hud(p, "§c" + err, 60); return soutienMenu(p, F, back, groupes); }
  own(p, "menu_ok"); hud(p, (EN ? `§a${o.n}: here we go` : `§a${o.n} : c'est parti`), 50);
}
function impulsion(F) {
  const dim = monde(F.d), c = { x: F.x + 0.5, y: F.y + 3, z: F.z + 0.5 }; let n = 0;
  report(dim, c, "iem", "iem", 1.6, 260); fx(dim, "iem_onde", c); fx(dim, "exp_flash", c, { taille: 3 });
  for (const m of [...flying]) if (m.phase !== "crash" && m.phase !== "approche" && m.dim.id === F.d && (hostile(F, m) || !friend(F.o, m.oid)) && m.pos && flat(m.pos, F) < 120 && (m.plane === "drone" || (!m.plane && !m.M?.hs))) { fx(dim, "etincelles_iem", m.pos, { direction: { x: 0, y: 1, z: 0 } }); shoot(m, "iem"); n++; }
  for (const p of gens()) if (friend(F.o, p.id)) hud(p, n ? (EN ? `§bFried: ${n}` : `§b${n} engin${n > 1 ? "s" : ""} grillé${n > 1 ? "s" : ""}`) : (EN ? "§7Pulse: nothing in range" : "§7Impulsion : rien à portée"), 50);
}
export function ravitailler(F) { for (const b of bases) if (b.lot === F.id && b.k !== "cc" && b.k !== "radar" && blockAt(b)) { if (b.k === "lm") { if (!b.m && !b.busy) { b.m = b.last = b.last && b.last !== 8 ? b.last : 1; charge(b); } if (b.g === "silo") b.r2 = 1; } else if (b.n < FULL[b.k]) { const n = b.n; b.sec = 0; b.n = FULL[b.k]; charge(b, n); } } saveBases(); }
/** L'étage le plus abîmé gagne vingt-cinq points, ou un bon bout de réparation */
function reparerPire(F) { if (!tour(F)) return; const E = etages(F); let k = -1, pire = 99; E.forEach((/** @type {any} */ e, /** @type {number} */ i) => { const v = forme(F, i); if (i < 11 && v < pire) { pire = v; k = i; } }); if (k >= 0) avancer(F, k, 300); }
export function reparer(F) { F.vite = system.currentTick + 600; F.fix = true; for (const b of bases) if (b.lot === F.id) { b.wear = 0; b.emp = 0; } saveBases(); if (!jeu.b?.subite) soigner(F, 60, maxCoeur(F)); reparerPire(F); const L = vie(F); if (L) { L.camHS = {}; L.sauve = true; } }
/** Montre les ennemis à toute l'équipe, à travers tout */
/** @param {any} F @param {any} [p] @param {number} [sec] */
export function satellite(F, p, sec = 20) {
  const mates = () => gens().filter((q) => q.dimension.id === F.d && friend(F.o, q.id));
  for (const q of mates()) { own(q, "radar_bip"); hud(q, (EN ? "§bSatellite pass: enemies are showing up" : "§bPassage satellite : les ennemis apparaissent"), 60); }
  for (let k = 0; k < sec * S; k += 6) system.runTimeout(() => { const foes = gens().filter((q) => q.dimension.id === F.d && intrusDe(F.o, q)); for (const q of mates()) for (const e of foes) quiet(() => q.spawnParticle("arsenal:cible", add(e.location, { x: 0, y: 1, z: 0 }))); }, k);
  void p;
}
function colis(p) { if (!p) return; giveKit(p, [["arsenal:lance_roquettes", 1], ["arsenal:roquette", 4], ["arsenal:c4", 4], ["arsenal:detonateur", 1], ["arsenal:trousse", 4], ["arsenal:piece", 16], ["arsenal:grenade", 6]].filter(([id]) => !/lance_roq|detonateur/.test(String(id)) || !possede(p, id))); fx(p.dimension, "souffle", p.location, { direction: { x: 0, y: 1, z: 0 } }); sound(p.dimension, "etabli_poser", p.location, 2); }
const possede = (p, id) => { const c = p.getComponent("minecraft:inventory")?.container; if (c) for (let i = 0; i < c.size; i++) if (c.getItem(i)?.typeId === id) return true; return false; };
/** Missile hypersonique tiré par la base elle-même, d'un silo caché sous la trappe centrale */
function depuis(F, p, t, v) {
  consommer(F);
  const dim = monde(F.d), M = MISSILES[v], from = pt(F, 0, 2, 3), to = { x: t.cx + 0.5, y: undefined, z: t.cz + 0.5 }; if (v === 8 && !nuclear()) return;
  for (let k = 0; k < 3; k++) system.runTimeout(() => sound(dim, "klaxon", from, 5, 0.9), k * 14);
  for (let k = 0; k < 40; k += 2) system.runTimeout(() => fx(dim, "purge", from, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }), k);
  system.runTimeout(() => {
    const m = { v, M, dim, owner: p?.isValid ? p : undefined, oid: p?.id ?? F.o, on: p?.name ?? F.on, to, from, pos: from, dir: { x: 0, y: 1, z: 0 }, vel: { x: 0, y: 0.05, z: 0 }, phase: "montee", age: 0, speed: 0.05, k: 1, fuse: 0, entity: visual(dim, M.type ?? "arsenal:balistique", from, undefined, { x: 0, y: 1, z: 0 }), area: undefined, chased: {}, known: {}, flares: 0, ecm: false, lane: corridor(dim, from, to) };
    plan(m, M.geant ? 2 : 1); addFlying(m); openArea(m); report(dim, from, M.go ?? "missile_depart", "missile_loin", 2, 340);
  }, 46);
}
