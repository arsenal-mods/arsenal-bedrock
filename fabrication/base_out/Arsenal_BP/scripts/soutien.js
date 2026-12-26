import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, len, norm, rnd, quiet, fx, sound, own, hud, ask, live, creative, explode, report, shake, giveKit } from "./main.js";
import { bases, blockAt, flat, icon, save as saveBases, tell, visual, addFlying, openArea, MISSILES, nuclear, flying } from "./missiles.js";
import { FULL } from "./appui.js";
import { friend, pickTarget, sendPlane, sendSwarm, shoot } from "./radar.js";
import { charge } from "./machines.js";
import { chef, COUL, enGuerre, jeu, treve } from "./equipes.js";
import { fortEn, neuf, pt, sauverForts, tousForts, vie } from "./forts.js";
import { frappe, jauge, soigner } from "./reacteur.js";
import { corridor, plan } from "./trajet.js";
import { PLANS } from "./plans.js";
import { larguer } from "./cameras.js";
import { killed } from "./journal.js";
import { avancer, BOUCLIER, CANON, etages, HANGAR, marche, MUNITIONS, nomEtage, sante, tour } from "./etages.js";
import { ajouter, prendre } from "./quota.js";
import { adversaires, autreCible, cibleCanon, tirerCanon } from "./canon.js";
import { eteindreChez, fausseAlerte, fauxMissiles, pirate } from "./assaut.js";
import { parachuter } from "./terrain.js";
import { hostile, intrusDe } from "./hostile.js";

// ===================== BOUCLIER =====================
/** @type {any[]} */
let domes = [];
export const bouclierDe = (F) => domes.find((Z) => Z.F.id === F.id);
export function lever(F, sec = 14, pv = 420) {
  const old = bouclierDe(F); if (old) { old.fin += sec * 20; return; }
  const dim = world.getDimension(F.d), r = PLANS[F.t].R + 6, c = { x: F.x + 0.5, y: F.y - 1, z: F.z + 0.5 }, e = quiet(() => dim.spawnEntity("arsenal:bouclier", c));
  if (e) { live.add(e.id); quiet(() => { e.setRotation({ x: 0, y: 0 }); e.setProperty("arsenal:rayon", Math.min(60, r)); e.setProperty("arsenal:equipe", jeu.b?.eq.find((/** @type {any} */ q) => q.fort === F.id)?.c ?? 1); e.setProperty("arsenal:on", 1); }); }
  domes.push({ F, c, r, e, d: F.d, pv, max: pv, fin: system.currentTick + sec * 20, choc: 0 });
  sound(dim, "iem", c, 6, 1.4); sound(dim, "deploiement_radar", c, 5, 0.7);
  for (const p of gens()) if (p.dimension.id === F.d && flat(p.location, F) < r + 60) hud(p, friend(F.o, p.id) ? `§b§lBOUCLIER LEVÉ §r§7${sec} s` : "§6L'ennemi lève son bouclier", 60);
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
    touche(Z, at, m.M?.hs ? 130 : m.v === 8 ? 320 : m.plane === "drone" ? 9 : m.rocket ? 10 : 45); killed(m, "bouclier"); m.phase = "crash"; return true;
  }
  return false;
}
export function touche(Z, at, n) {
  const dim = world.getDimension(Z.d), u = norm(sub(at, Z.c));
  explode(dim, at, { power: 0, radius: 4, dmg: 0, fire: false, size: Math.min(2, 0.7 + n / 90), snd: "explosion", blank: true }, undefined);
  for (let i = 0; i < 10; i++) fx(dim, "etincelles_iem", at, { direction: { x: u.x + rnd(0.8), y: u.y + rnd(0.8), z: u.z + rnd(0.8) } });
  Z.choc = (Z.choc + 1) % 16; quiet(() => Z.e?.setProperty("arsenal:choc", Z.choc)); Z.pv -= n;
}
function baisser(Z, casse) {
  const dim = world.getDimension(Z.d); quiet(() => Z.e?.setProperty("arsenal:on", 0)); sound(dim, casse ? "iem" : "fin_alerte", Z.c, 5, casse ? 0.7 : 1);
  if (casse) for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, y = Math.random(), r = Math.sqrt(1 - y * y); fx(dim, "etincelles_iem", add(Z.c, { x: Math.cos(a) * r * Z.r, y: y * Z.r, z: Math.sin(a) * r * Z.r }), { direction: { x: 0, y: -0.4, z: 0 } }); }
  system.runTimeout(() => { if (Z.e) { live.delete(Z.e.id); quiet(() => Z.e.remove()); } }, 26);
  for (const p of gens()) if (p.dimension.id === Z.d && flat(p.location, Z.c) < Z.r + 60) hud(p, casse ? "§6Le bouclier a cédé" : "§7Bouclier baissé", 40);
}
system.runInterval(() => {
  if (!domes.length) return; const now = system.currentTick;
  domes = domes.filter((Z) => { const over = now >= Z.fin, casse = Z.pv <= 0; if (over || casse || !tousForts().includes(Z.F)) { baisser(Z, casse); return false; } return true; });
}, 2);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && (entity.typeId === "arsenal:bouclier" || entity.typeId === "arsenal:rayon") && !live.has(entity.id)) entity.remove(); }), 6));

// ===================== FRAPPE ORBITALE =====================
export function orbital(o, qui, dim, t) {
  const y = quiet(() => dim.getTopmostBlock({ x: t.cx, z: t.cz })?.location.y) ?? t.cy ?? 64, at = { x: t.cx + 0.5, y: y + 1, z: t.cz + 0.5 };
  for (let k = 0; k < 60; k += 2) system.runTimeout(() => { for (let i = 0; i < 6; i++) { const a = k * 0.12 + i * 1.047, r = 7 * (1 - k / 66); fx(dim, "voyant", { x: at.x + Math.cos(a) * r, y: at.y + 0.3, z: at.z + Math.sin(a) * r }); } }, k);
  for (let k = 0; k < 3; k++) system.runTimeout(() => sound(dim, "alerte_critique", at, 6, 0.8 + k * 0.15), k * 18);
  tell(dim, at, 90, (p) => hud(p, "§4§lTIR ORBITAL §r§cà couvert, tout de suite", 60));
  system.runTimeout(() => {
    const Z = domes.find((z) => z.d === dim.id && len(sub(at, z.c)) < z.r && (!friend(z.F.o, o) || !jeu.b)); let sol = at;
    if (Z) { const f = flat(at, Z.c), h = Math.sqrt(Math.max(1, Z.r * Z.r - f * f)); sol = { x: at.x, y: Z.c.y + h, z: at.z }; }
    const e = quiet(() => dim.spawnEntity("arsenal:rayon", sol)); if (e) { live.add(e.id); system.runTimeout(() => { live.delete(e.id); quiet(() => e.remove()); }, 56); }
    report(dim, at, "hs_noisetier", "hs_noisetier_loin", 2, 420, undefined, "basse_enorme"); tell(dim, at, 220, (p, d) => shake(p, 1.2 * (1 - d / 240), 2.4, "positional"));
    tell(dim, at, 160, (p, d) => quiet(() => p.camera.fade({ fadeColor: { red: 1, green: 0.9, blue: 0.8 }, fadeTime: { fadeInTime: 0.03, holdTime: 0.05 + 0.2 * (1 - d / 160), fadeOutTime: 0.6 } })));
    if (Z) { for (let k = 0; k < 9; k++) system.runTimeout(() => { if (domes.includes(Z)) touche(Z, sol, 48); }, k * 5); return; }
    for (let k = 0; k < 9; k++) system.runTimeout(() => { const a = Math.random() * 6.283, r = k ? 2.4 : 0; explode(dim, { x: at.x + Math.cos(a) * r, y: at.y - k * 1.1, z: at.z + Math.sin(a) * r }, { power: 5.5, radius: 8, dmg: 60, fire: k % 3 === 0, size: k ? 1.3 : 3, snd: k ? "explosion_sourd" : "explosion" }, qui); }, 2 + k * 5);
    frappe({ v: "orb", dim, oid: o, k: 1, M: { n: "Tir orbital" } }, at, "orb");
  }, 62);
}

// ===================== SOUTIENS =====================
const S = 20;
/** p : prix, cd : attente en secondes, w : pour attaquer (cible demandée), g : rubrique, e : étage nécessaire dans la grande base, ko : pourquoi c'est impossible */
export const SOUTIENS = /** @type {any[]} */ ([
  { k: "canon", g: 1, n: "Canon électromagnétique", d: "coupe la défense ennemie pendant 30 secondes", i: "m_iem", p: 80, cd: 150, ko: (F) => canonKo(F), f: (F, p) => tirerCanon(F, cibleCanon(F), p) },
  { k: "parachute", g: 1, n: "Largage en parachute", d: "un avion te largue près de l'ennemi, hors de portée des Gatling", i: "avion_porteur", p: 25, cd: 45, w: true, f: (F, p, t) => p && parachuter(p, t) },
  { k: "fauxm", g: 2, n: "Faux missiles", d: "six échos au radar : alarmes et intercepteurs pour rien", i: "leurres", p: 20, cd: 50, f: (F) => fauxMissiles(F) },
  { k: "piratage", g: 2, n: "Caméras piratées", d: "vois par leurs caméras pendant une minute", i: "camera", p: 15, cd: 80, f: (F) => pirate(F) },
  { k: "noir", g: 2, n: "Lumières coupées", d: "leur base dans le noir, vingt secondes", i: "detonateur", p: 15, cd: 70, f: (F) => eteindreChez(F) },
  { k: "fausse", g: 2, n: "Fausse alerte", d: "ils croient à une intrusion", i: "brouilleur", p: 8, cd: 40, f: (F) => fausseAlerte(F) },
  { k: "bouclier", n: "Bouclier", d: "arrête missiles, bombes et drones", i: "emetteur", p: 50, cd: 90, f: (F) => lever(F, F.en === 4 ? 20 : 14) },
  { k: "iem", n: "Impulsion défensive", d: "grille tous les drones et missiles proches", i: "m_iem", p: 45, cd: 75, f: (F) => impulsion(F) },
  { k: "munitions", n: "Ravitaillement éclair", d: "+8 intercepteurs et +2 missiles, batteries complétées", i: "intercepteur", p: 30, cd: 45, f: (F) => ravitailler(F) },
  { k: "reparer", n: "Réparation d'urgence", d: "murs, batteries détruites, réacteur +60", i: "outil", p: 45, cd: 60, f: (F) => reparer(F) },
  { k: "satellite", n: "Passage satellite", d: "montre tous les ennemis pendant 20 secondes", i: "drone_recon", p: 20, cd: 40, f: (F, p) => satellite(F, p) },
  { k: "caisse", n: "Caisse d'armes", d: "larguée sur toi : antichar, C4, soins, pièces", i: "caisson_minigun", p: 25, cd: 40, f: (F, p) => colis(p) },
  { k: "sonde", n: "Sonde caméra", d: "filme l'ennemi d'en haut pendant 70 secondes", i: "fusee_camera", p: 10, cd: 15, w: true, f: (F, p, t) => larguer(p?.id ?? F.o, F.on, world.getDimension(F.d), { x: t.cx, z: t.cz }, pt(F, 0, 2, 0), 60, p) },
  { k: "drones", n: "Nuée de 14 drones", d: "kamikazes, sature les défenses", i: "nuee_drones", p: 35, cd: 40, w: true, f: (F, p, t) => p && sendSwarm(p, t, { v: 1 }, 14) },
  { k: "bombardier", n: "Bombardier", d: "une bombe thermobarique", i: "avion_bombardier", p: 45, cd: 55, w: true, f: (F, p, t) => p && sendPlane(p, "bombardier", t, { v: 7, k: 1.1, flares: 2 }) },
  { k: "dague", n: "Dague", d: "hypersonique, perce jusqu'aux caves", i: "m_dague", p: 90, cd: 100, w: true, f: (F, p, t) => depuis(F, p, t, 11) },
  { k: "zircon", n: "Zircon", d: "hypersonique, au ras du sol", i: "m_zircon", p: 105, cd: 110, w: true, f: (F, p, t) => depuis(F, p, t, 12) },
  { k: "orbital", n: "Tir orbital", d: "un rayon venu du ciel, trois secondes d'alerte", i: "m_hypersonique", p: 120, cd: 140, w: true, f: (F, p, t) => orbital(p?.id ?? F.o, p, world.getDimension(F.d), t) },
  { k: "noisetier", n: "Noisetier", d: "36 projectiles : l'arme pour finir", i: "m_noisetier", p: 190, cd: 240, w: true, f: (F, p, t) => depuis(F, p, t, 13) },
]);
const canonKo = (F) => { const L = vie(F); return !tour(F) ? "Il faut une base de douze étages" : !marche(F, CANON) ? "Canon en panne : répare l'étage 11" : L?.canon ? "Le canon est déjà en route" : !cibleCanon(F) ? "Aucune base ennemie à viser" : ""; };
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
export const prix = (F, o) => Math.round(o.p * (1 - 0.35 * retard(F)) * (F.carte?.rabais ? 0.8 : 1) * (jeu.b?.regle === "orbital" && o.k === "orbital" ? 0.34 : 1));
const attente = (F, o) => { const t = F.sv?.[o.k] ?? 0; return Math.max(0, Math.ceil((t - Date.now()) / 1000)); };
export function crediter(F, n) { F.cr = Math.min(500, (F.cr ?? 0) + n); }
/** Lance un soutien ; renvoie un texte d'erreur, ou rien si c'est parti */
/** @param {any} F @param {string} k @param {any} [p] @param {any} [t] */
export function appeler(F, k, p, t) {
  const o = SOUTIENS.find((x) => x.k === k); if (!o) return "Inconnu";
  if (treve() && !["munitions", "reparer", "satellite", "caisse", "sonde", "piratage", "fausse"].includes(k)) return "Préparation : attends le début de la bataille";
  if (F.hp <= 0) return "Le réacteur est à l'arrêt";
  const et = tour(F) ? besoin(k) : undefined; if (et !== undefined && !marche(F, et)) return `${nomEtage(F, et)} en panne : répare l'étage ${et + 1}`; const ko = o.ko?.(F); if (ko) return ko;
  const w = attente(F, o); if (w && !gratuit(p)) return `Encore ${w} s d'attente`;
  const c = prix(F, o); if (!gratuit(p) && (F.cr ?? 0) < c) return `Il faut ${c} crédits, la base en a ${Math.floor(F.cr ?? 0)}`;
  if (!gratuit(p)) F.cr -= c;
  (F.sv ??= {})[k] = Date.now() + o.cd * 1000 * (jeu.b?.regle === "orbital" && k === "orbital" ? 0.25 : 1) * (F.en === 4 && k === "bouclier" ? 0.55 : 1); sauverForts();
  quiet(() => o.f(F, p, t));
  const L = vie(F); if (L) L.choc = ((L.choc ?? 0) + 1) % 16;
  for (const q of gens()) if (q.id !== p?.id && jeu.b && friend(F.o, q.id)) quiet(() => q.sendMessage(`§6[SOUTIEN] §f${p?.name ?? "La base"}§7 a appelé : §f${o.n}`));
  return undefined;
}
/** Base que ce joueur commande : celle où il est, sinon la plus proche */
export const maBase = (p) => { const l = tousForts().filter((F) => F.ok && neuf(F) && F.d === p.dimension.id && chef(p, F.o)), here = fortEn(p.dimension.id, p.location); return l.includes(here) ? here : l.sort((a, b) => flat(a, p.location) - flat(b, p.location))[0]; };
const rubrique = (o) => o.g ?? (o.w ? 1 : 0);
export async function soutienMenu(p, F = maBase(p), back) {
  if (!F) { own(p, "etabli_erreur"); hud(p, "§6Les soutiens viennent d'une base : construis-en une avec un module", 70); return; }
  const r = retard(F), free = gratuit(p), f = new ActionFormData().title("Soutiens").body(`§7Crédits : ${free ? "§aillimités en créatif" : `§f${Math.floor(F.cr ?? 0)}`}\n§7Réacteur : ${jauge(Math.max(0, F.hp) / 1000, 24, F.hp > 600 ? "§a" : F.hp > 250 ? "§6" : "§c")} §f${Math.round(F.hp / 10)} %${r > 0.05 ? `\n\n§6En retard : tout coûte ${Math.round(35 * r)} % de moins, et tu gagnes plus de crédits.` : ""}\n\n§8Les crédits montent tout seuls, plus vite avec des relais, des interceptions, des caisses et des frappes réussies.`), list = [0, 1, 2].flatMap((g) => SOUTIENS.filter((o) => rubrique(o) === g)); let g_ = -1;
  for (const o of list) { if (rubrique(o) !== g_) { g_ = rubrique(o); f.header(["Défendre la base", "Attaquer", "Ruses"][g_]); } const w = attente(F, o), c = prix(F, o), ok = free || (!w && (F.cr ?? 0) >= c); f.button(`${ok ? "§l§2" : "§4"}${o.n}§r §8${free ? "gratuit" : w ? `dans ${w} s` : c + " crédits"}\n§8${o.d}`, icon("arsenal:" + o.i)); }
  const plus = !!jeu.b && adversaires(F).length > 1, nomG = (/** @type {any} */ G) => { const e = jeu.b?.eq.find((/** @type {any} */ q) => q.fort === G?.id); return e ? COUL[e.c].n : ""; }; if (plus) f.button(`Canon et ruses contre : base ${nomG(cibleCanon(F))}\n§8toucher pour changer d'adversaire`, icon("arsenal:designateur"));
  f.button(back ? "Retour" : "Fermer", "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (plus && i === list.length) { autreCible(F); own(p, "menu_onglet"); return soutienMenu(p, F, back); }
  const o = list[i]; if (!o) return back?.();
  let t; if (o.w) { t = await pickTarget(p); if (!t) return soutienMenu(p, F, back); }
  const err = appeler(F, o.k, p, t);
  if (err) { own(p, "etabli_erreur"); hud(p, "§c" + err, 60); return soutienMenu(p, F, back); }
  own(p, "menu_ok"); hud(p, `§a${o.n} : c'est parti`, 50);
}
function impulsion(F) {
  const dim = world.getDimension(F.d), c = { x: F.x + 0.5, y: F.y + 3, z: F.z + 0.5 }; let n = 0;
  report(dim, c, "iem", "iem", 1.6, 260); fx(dim, "iem_onde", c); fx(dim, "exp_flash", c, { taille: 3 });
  for (const m of [...flying]) if (m.phase !== "crash" && m.phase !== "approche" && m.dim.id === F.d && (hostile(F, m) || !friend(F.o, m.oid)) && m.pos && flat(m.pos, F) < 120 && (m.plane === "drone" || (!m.plane && !m.M?.hs))) { fx(dim, "etincelles_iem", m.pos, { direction: { x: 0, y: 1, z: 0 } }); shoot(m, "iem"); n++; }
  for (const p of gens()) if (friend(F.o, p.id)) hud(p, n ? `§b${n} engin${n > 1 ? "s" : ""} grillé${n > 1 ? "s" : ""}` : "§7Impulsion : rien à portée", 50);
}
export function ravitailler(F) { if (jeu.b && F.q) ajouter(F, 8, 2, 3); for (const b of bases) if (b.lot === F.id && b.k !== "cc" && b.k !== "radar" && blockAt(b)) { if (b.k === "lm") { if (!b.m && !b.busy && (!jeu.b || !F.q || prendre(F, "m"))) { b.m = b.last = b.last && b.last !== 8 ? b.last : 1; charge(b); } } else if (b.n < FULL[b.k]) { const n = b.n; if (b.k === "dca" && jeu.b && F.q) { const q = Math.min(4, FULL.dca - b.n, Math.max(0, F.q.i)); F.q.i -= q; b.n += q; } else b.n = FULL[b.k]; charge(b, n); } } saveBases(); }
/** L'étage le plus abîmé gagne vingt-cinq points, ou un bon bout de réparation */
function reparerPire(F) { if (!tour(F)) return; const E = etages(F); let k = -1, pire = 99; E.forEach((/** @type {any} */ e, /** @type {number} */ i) => { const v = e.p ? -50 : e.h; if (i < 11 && v < pire) { pire = v; k = i; } }); if (k >= 0) avancer(F, k, 130); }
export function reparer(F) { F.vite = system.currentTick + 600; F.fix = true; for (const b of bases) if (b.lot === F.id) { b.wear = 0; b.emp = 0; } saveBases(); if (!jeu.b?.subite) soigner(F, 60, enGuerre() ? 700 : 1000); reparerPire(F); const L = vie(F); if (L) { L.camHS = {}; L.sauve = true; } }
/** Montre les ennemis à toute l'équipe, à travers tout */
/** @param {any} F @param {any} [p] @param {number} [sec] */
export function satellite(F, p, sec = 20) {
  const mates = () => gens().filter((q) => q.dimension.id === F.d && friend(F.o, q.id));
  for (const q of mates()) { own(q, "radar_bip"); hud(q, "§bPassage satellite : les ennemis apparaissent", 60); }
  for (let k = 0; k < sec * S; k += 6) system.runTimeout(() => { const foes = gens().filter((q) => q.dimension.id === F.d && intrusDe(F.o, q)); for (const q of mates()) for (const e of foes) quiet(() => q.spawnParticle("arsenal:cible", add(e.location, { x: 0, y: 1, z: 0 }))); }, k);
  void p;
}
function colis(p) { if (!p) return; giveKit(p, [["arsenal:lance_roquettes", 1], ["arsenal:roquette", 4], ["arsenal:c4", 4], ["arsenal:detonateur", 1], ["arsenal:trousse", 4], ["arsenal:piece", 16], ["arsenal:grenade", 6]].filter(([id]) => !/lance_roq|detonateur/.test(String(id)) || !possede(p, id))); fx(p.dimension, "souffle", p.location, { direction: { x: 0, y: 1, z: 0 } }); sound(p.dimension, "etabli_poser", p.location, 2); }
const possede = (p, id) => { const c = p.getComponent("minecraft:inventory")?.container; if (c) for (let i = 0; i < c.size; i++) if (c.getItem(i)?.typeId === id) return true; return false; };
/** Missile hypersonique tiré par la base elle-même, d'un silo caché sous la trappe centrale */
function depuis(F, p, t, v) {
  const dim = world.getDimension(F.d), M = MISSILES[v], from = pt(F, 0, 2, 3), to = { x: t.cx + 0.5, y: undefined, z: t.cz + 0.5 }; if (v === 8 && !nuclear()) return;
  for (let k = 0; k < 3; k++) system.runTimeout(() => sound(dim, "klaxon", from, 5, 0.9), k * 14);
  for (let k = 0; k < 40; k += 2) system.runTimeout(() => fx(dim, "purge", from, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }), k);
  system.runTimeout(() => {
    const m = { v, M, dim, owner: p?.isValid ? p : undefined, oid: p?.id ?? F.o, on: p?.name ?? F.on, to, from, pos: from, dir: { x: 0, y: 1, z: 0 }, vel: { x: 0, y: 0.05, z: 0 }, phase: "montee", age: 0, speed: 0.05, k: 1, fuse: 0, entity: visual(dim, M.type ?? "arsenal:balistique", from, undefined, { x: 0, y: 1, z: 0 }), area: undefined, chased: {}, known: {}, flares: 0, ecm: false, lane: corridor(dim, from, to) };
    quiet(() => m.entity?.setProperty("arsenal:droit", 1)); plan(m, 1); addFlying(m); openArea(m); report(dim, from, M.go ?? "missile_tir", "missile_loin", 2, 340);
  }, 46);
}
