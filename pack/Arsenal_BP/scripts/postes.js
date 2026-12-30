import { rayBloc, rayEntites } from "./rayons.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { piloter } from "./assaut.js";
import { tour } from "./etages.js";
import { world, system, EasingType, InputButton, ButtonState, InputPermissionCategory } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, hud, state, ask, creative, hurt, shake, IGNORE, monde } from "./main.js";
import { bases, flying, icon, jammed, save, top } from "./missiles.js";
import { friend, hitAir, label } from "./radar.js";
import { openConsole } from "./console.js";
import { lift, partOf, put } from "./machines.js";
import { netMenu } from "./centre.js";
import { airFeuMenu, attaquer, aviation, commMenu, defconMenu, elecMenu, incidentsMenu, portesMenu, santeMenu } from "./menus.js";
import { satelliteVue } from "./satellite.js";
import { alim, surBatteries } from "./courant.js";
import { alerteGenerale } from "./defcon.js";
import { journalMenu } from "./journal.js";
import { chef, treve } from "./equipes.js";
import { corps, fermetures, occupe, rappel, veutSortir } from "./corps.js";
import { cameraMenu, camsDe, dirOf, regarder } from "./cameras.js";
import { choisir, surGrandEcran } from "./mur.js";
import { fortEn, neuf, pt } from "./forts.js";
import { maBase, soutienMenu } from "./soutien.js";
import { pilot } from "./fpv.js";
import { HANGAR, marche, SALLE } from "./etages.js";
import { hostile } from "./hostile.js";
import { FULL, gronde } from "./appui.js";
import { PLANS } from "./plans.js";
import { infecte, rancon } from "./cyber.js";
import { equipageMenu } from "./equipage.js";
import { piratageMenu } from "./cyber.js";
import { panneau } from "./menus.js";
const boucle = boucles("postes");

// ===================== PUPITRES =====================
const POSTES$ = () => ([(EN ? "Command" : "Commandement"), (EN ? "Fire-control radar" : "Radar de tir"), (EN ? "Cameras" : "Caméras"), (EN ? "Turrets" : "Tourelles"), (EN ? "Attack" : "Attaque"), (EN ? "Network" : "Réseau"), (EN ? "Aircraft and drones" : "Aviation et drones"), (EN ? "Reports" : "Bilans"), "DEFCON", (EN ? "Power and reactor" : "Électricité et réacteur"), (EN ? "Doors and sectors" : "Portes et secteurs"), (EN ? "Air and fire" : "Air et incendie"), "Communications", "Incidents", (EN ? "Base status" : "État de la base"), "Satellite"]);
export let POSTES = POSTES$(); bilingue(POSTES$, () => POSTES, (v) => { POSTES = v; });
const AIDE$ = () => ([(EN ? "support, energy" : "soutiens, énergie"), (EN ? "click a missile to intercept it" : "clique sur un missile pour l'intercepter"), (EN ? "watch, turn, mark targets" : "regarder, orienter, marquer des cibles"), (EN ? "manual Gatling, piloted interceptor, laser" : "Gatling en main, intercepteur piloté, laser"), (EN ? "salvos, cannon, tricks, aircraft" : "salves, canon, ruses, avions"), (EN ? "battery status and ammo" : "état des batteries et munitions"), (EN ? "aircraft, drones, probe, current flights" : "avions, drones, sonde, vols en cours"), (EN ? "summary of each fight" : "résumé de chaque combat"), (EN ? "five alert levels, or automatic" : "cinq niveaux d'alerte, ou automatique"), (EN ? "who gets power, backup batteries" : "qui a du courant, batteries de secours"), (EN ? "entrance, containment, evacuation" : "entrée, confinement, évacuation"), (EN ? "ventilation, filters, sprinklers" : "ventilation, filtres, arrosage"), (EN ? "warn the whole team" : "prévenir toute l'équipe"), (EN ? "breakdowns, fires, gas, intrusions" : "pannes, feux, gaz, intrusions"), (EN ? "health of each floor" : "santé de chaque étage"), (EN ? "the land seen from above" : "le territoire vu du ciel")]);
let AIDE = AIDE$(); bilingue(AIDE$, () => AIDE, (v) => { AIDE = v; });
function poste(p, F, n) {
  const hub = bases.find((b) => b.lot === F.id && b.k === "cc");
  if (n === 0) return soutienMenu(p, F);
  if (n === 1) return openConsole(p, hub);
  if (n === 2) return postCam(p, F);
  if (n === 3) return tourelles(p, F);
  if (n === 6) return aviation(p, F);
  if (n === 7) return journalMenu(p);
  if (n === 15) return satelliteVue(p, F); const nouveau = [defconMenu, elecMenu, portesMenu, airFeuMenu, commMenu, incidentsMenu, santeMenu][n - 8]; if (nouveau) return nouveau(p, F);
  if (!hub) { hud(p, (EN ? "§cThe tactical table is destroyed: this console no longer responds" : "§cLa table tactique est détruite : ce poste ne répond plus"), 50); return undefined; }
  return n === 4 ? attaquer(p, hub) : netMenu(p, hub);
}
/** Seize consoles, quatre postes : chaque console ouvre le sien, avec sa propre fonction en premier */
const QUATRE$ = () => ([[(EN ? "Fire" : "Tirer"), "§c", [4, 0, 6]], [(EN ? "Defend" : "Défendre"), "§b", [1, 3, 8, 10, 12, 5]], [(EN ? "Spy" : "Espionner"), "§d", [2, 15, 7]], [(EN ? "Repair" : "Réparer"), "§a", [14, 13, 9, 11]]]);
export let QUATRE = QUATRE$(); bilingue(QUATRE$, () => QUATRE, (v) => { QUATRE = v; });
export const quatre = (n) => QUATRE.find((q) => /** @type {number[]} */ (q[2]).includes(n)) ?? QUATRE[0];
const IMG = ["emetteur", "radar", "camera", "ciws", "m_lourd", "cable", "avion_attaque", "enregistreur", "m_nucleaire", "batterie", "module_defense", "extincteur", "manuel", "trousse", "outil", "drone_recon"];
/** Un poste complet, depuis une console ou la tablette */
export function posteMenu(p, F, g, n, back) {
  const [t, c, l] = /** @type {any} */ (g), M = panneau((EN ? `Console: ${t}` : `Poste : ${t}`), (EN ? "§7This whole console, on one page." : "§7Tout ce poste, en une page."), back); for (const k of n === undefined ? l : [n, ...l.filter((/** @type {number} */ x) => x !== n)]) M.b(k === n ? `§l${c}${POSTES[k]}` : POSTES[k], AIDE[k], IMG[k], () => poste(p, F, k)); if (t === (EN ? "Spy" : "Espionner")) M.b((EN ? "Hacking" : "Piratage"), (EN ? "viruses, enemy cameras" : "virus, caméras ennemies"), "cle_virus", () => piratageMenu(p, F, () => posteMenu(p, F, g, n, back))); if (t === (EN ? "Repair" : "Réparer")) M.b((EN ? "Crew" : "Équipage"), (EN ? "three men, one post each" : "trois hommes, un poste chacun"), "gilet", () => equipageMenu(p, F, () => posteMenu(p, F, g, n, back))); return M.montrer(p);
}
async function postCam(p, F) {
  const g = surGrandEcran(F), list = camsDe(p.id, F.d), f = new ActionFormData().title((EN ? "Video console" : "Poste vidéo")).body((EN ? `§7Big screen: §f${g ? g.n : "no picture"}${F.ecran ? "" : " §8(following the action)"}` : `§7Grand écran : §f${g ? g.n : "aucune image"}${F.ecran ? "" : " §8(suit l'action)"}`)), acts = [], put_ = (t, i, x) => { f.button(t, icon("arsenal:" + i)); acts.push(x); };
  if (g) put_((EN ? `§l§2Take control§r
§8${g.n}, full screen` : `§l§2Prendre la main§r\n§8${g.n}, plein écran`), "camera", () => system.runTimeout(() => regarder(p, g), 2));
  put_((EN ? "All cameras\n§8choose one" : "Toutes les caméras\n§8en choisir une"), "jumelles", () => cameraMenu(p, () => postCam(p, F)));
  if (F.ecran) put_((EN ? "Big screen: follow the action\n§8switches by itself to the camera that sees the enemy" : "Grand écran : suivre l'action\n§8passe seul à la caméra qui voit l'ennemi"), "radar", () => { choisir(F, undefined); own(p, "menu_onglet"); return postCam(p, F); });
  for (const c of list.filter((c) => c.ok && c !== g).slice(0, 10)) put_((EN ? `On the big screen: ${c.n}` : `Sur le grand écran : ${c.n}`), "tablette", () => { choisir(F, c); own(p, "menu_onglet"); hud(p, (EN ? `§aBig screen: ${c.n}` : `§aGrand écran : ${c.n}`), 40); });
  const i = await ask(p, f); if (i !== undefined) return acts[i]();
}
export async function droneMenu(p, F, back) {
  if (!marche(F, HANGAR)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cHangar down: no drone can take off, floor 4" : "§cHangar en panne : aucun drone ne peut décoller, étage 4"), 60); return; }
  const depart = pt(F, 0, 3, 2);
  const f = new ActionFormData().title((EN ? "Piloted drone" : "Drone piloté")).body((EN ? `§7The drone takes off from the surface, above you. Your body stays here.` : `§7Le drone décolle de la surface, au-dessus de toi. Ton corps reste ici.`))
    .button((EN ? `§l§2Camera drone§r
§8watch, zoom and mark targets` : `§l§2Drone caméra§r\n§8observe, zoome et marque les cibles`), icon("arsenal:drone_camera")).button((EN ? `§4Kamikaze drone§r
§8throw it at whatever you like` : `§4Drone kamikaze§r\n§8tu le jettes sur ce que tu veux`), icon("arsenal:drone_fpv")).button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), back ? "textures/ui/arrow_left" : "textures/ui/cancel");
  const i = await ask(p, f);
  if (i === 0) return void system.runTimeout(() => pilot(p, { cam: true, from: depart, libre: true }), 2);
  if (i === 1) { if (treve()) { hud(p, (EN ? "§6Not before the battle starts" : "§6Pas avant le début de la bataille"), 40); return; } return void system.runTimeout(() => pilot(p, { from: depart, libre: true }), 2); }
  if (i === 2) return back?.();
}
/** Bouton rouge : alerte générale pour toute la base */
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => { r.registerCustomComponent("arsenal:alerte", { onPlayerInteract({ player: p, block }) {
  if (!p || system.currentTick < state(p).menu || occupe(p)) return; const F = fortEn(block.dimension.id, block.location); if (!F || !neuf(F)) { hud(p, (EN ? "§7This button works inside a base" : "§7Ce bouton fonctionne dans une base"), 40); return; } if (!friend(F.o, p.id)) { hud(p, (EN ? "§cButton locked" : "§cBouton verrouillé"), 40); return; } if (!alim(F, "ecrans") && !surBatteries(F)) { own(p, "clic"); hud(p, (EN ? "§cNo power: the button does not respond" : "§cPlus de courant : le bouton ne répond pas"), 50); return; } state(p).menu = system.currentTick + 20; alerteGenerale(p, F);
} }); });
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => {
  r.registerCustomComponent("arsenal:pupitre", { onPlayerInteract({ player: p, block }) {
    if (!p || system.currentTick < state(p).menu || occupe(p)) return;
    const n = Number(quiet(() => block.permutation.getState(/** @type {any} */ ("arsenal:poste"))) ?? 0), F = fortEn(block.dimension.id, block.location) ?? maBase(p);
    own(p, "clic");
    if (!F || !neuf(F)) { if (n === 7) { journalMenu(p).catch(() => { state(p).menu = 0; }); return; } if (n === 1) { openConsole(p); return; } if (n === 2) { cameraMenu(p).catch(() => { state(p).menu = 0; }); return; } hud(p, (EN ? "§7This console works inside a base" : "§7Ce pupitre fonctionne dans une base"), 40); return; }
    if (!chef(p, F.o) && !friend(F.o, p.id)) { hud(p, (EN ? "§cConsole locked by the enemy" : "§cPoste verrouillé par l'ennemi"), 40); own(p, "etabli_erreur", 0.6); return; }
    if (F.fus && n === 9) { Promise.resolve(elecMenu(p, F)).catch(() => { state(p).menu = 0; }); return; }
    if (!alim(F, "ecrans")) { hud(p, (EN ? `§cConsole without power §8- ${F.coupe?.ecrans ? "cut from the Power console" : F.hp <= 0 ? "repair the reactor" : "reactor too weak or power plant down"}` : `§cPupitre sans courant §8- ${F.coupe?.ecrans ? "coupé depuis la console Électricité" : F.hp <= 0 ? "répare le réacteur" : "réacteur trop faible ou centrale en panne"}`), 60); own(p, "etabli_erreur", 0.6); if (n === 9) Promise.resolve(elecMenu(p, F)).catch(() => { state(p).menu = 0; }); return; }
    if (infecte(F, "ecrans", "rancon")) { own(p, "brouille_queue", 0.5); rancon(p, F).catch(() => { state(p).menu = 0; }); return; }
    if (!marche(F, SALLE)) { hud(p, (EN ? "§cConsole off: the control room is down, floor 5" : "§cPupitre éteint : la salle de contrôle est en panne, étage 5"), 60); own(p, "etabli_erreur", 0.6); return; }
    Promise.resolve(n === 1 || n === 3 || n === 4 || !tour(F) ? poste(p, F, n) : posteMenu(p, F, quatre(n), n)).catch(() => { state(p).menu = 0; });
  } });
});
/** Nom du poste quand on le regarde */
boucle(() => {
  for (const p of gens()) quiet(() => {
    if (occupe(p) || system.currentTick < state(p).menu) return;
    const F = fortEn(p.dimension.id, p.location); if (!F || !neuf(F) || p.location.y > F.y - 9 || p.location.y < F.y + PLANS[F.t].bas) return;
    const h = rayBloc(p.dimension, p.getHeadLocation(), p.getViewDirection(), { maxDistance: 4.5, includePassableBlocks: false }); if (h?.block.typeId === "arsenal:pupitre_cyber") { hud(p, h.block.permutation.getState(/** @type {any} */ ("arsenal:cote")) ? (EN ? "§5§lHacking§r §7- viruses, enemy cameras" : "§5§lPiratage§r §7- virus, caméras ennemies") : (EN ? "§a§lAntivirus§r §7- firewall, cleaning, isolation" : "§a§lAntivirus§r §7- pare-feu, nettoyage, isolement"), 7); return; } if (h?.block.typeId !== "arsenal:pupitre") return;
    const n = Number(h.block.permutation.getState(/** @type {any} */ ("arsenal:poste"))); hud(p, `${quatre(n)[1]}§l${String(quatre(n)[0]).toUpperCase()} §r§f${POSTES[n]} §7- ${AIDE[n]}`, 7);
  });
}, 5);

// ===================== TOURELLE EN MAIN =====================
/** @type {Map<string, any>} */
const mains = new Map();
export const pilotee = (b, tire = false) => { for (const T of mains.values()) if (T.b === b && (!tire || T.tire)) return true; return false; };
export async function tourelles(p, F, back) {
  const l = bases.filter((b) => b.lot === F.id && b.k === "ciws"), f = new ActionFormData().title((EN ? "Gatling turrets" : "Tourelles Gatling")).body((EN ? "§7You aim yourself: more accurate than the automatic mode, and you can fire at the ground.\n\n§fLook§7: aim\n§fAttack§7: open or cease fire\n§fJump§7: fire while held\n§fSneak§7: leave" : "§7Tu vises toi-même : plus précis que l'automatique, et tu peux tirer au sol.\n\n§fRegarder§7 : viser\n§fFrapper§7 : ouvrir ou cesser le feu\n§fSauter§7 : tirer tant que c'est appuyé\n§fAccroupi§7 : quitter"));
  for (const b of l) f.button((EN ? `${b.name || "Gatling"} §8${b.x} ${b.z}\n${jammed(b) ? "§1offline" : `${b.n ? "§2" : "§4"}${b.n} / ${FULL.ciws} rounds`}${pilotee(b) ? " §6already taken" : ""}` : `${b.name || "Gatling"} §8${b.x} ${b.z}\n${jammed(b) ? "§1hors service" : `${b.n ? "§2" : "§4"}${b.n} / ${FULL.ciws} obus`}${pilotee(b) ? " §6déjà prise" : ""}`), icon("arsenal:ciws"));
  f.button((EN ? `§l§1Piloted interceptor§r
§8you guide it to the target yourself` : `§l§1Intercepteur piloté§r\n§8tu le guides toi-même jusqu'à la cible`), icon("arsenal:intercepteur")); if (tour(F)) f.button((EN ? `Anti-drone laser: ${F.laser === false ? "§4off" : "§2active"}
§8energy ${Math.round(F.jus ?? 100)}%, drawn from the reactor` : `Laser antidrone : ${F.laser === false ? "§4coupé" : "§2actif"}\n§8énergie ${Math.round(F.jus ?? 100)} %, prise sur le réacteur`), icon("arsenal:antidrone")); f.button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), back ? "textures/ui/arrow_left" : "textures/ui/cancel");
  const i = await ask(p, f), b = i === undefined ? undefined : l[i]; if (i === l.length + (tour(F) ? 2 : 1)) return back?.(); if (i === l.length) return void system.runTimeout(() => piloter(p, F), 2); if (tour(F) && i === l.length + 1) { F.laser = F.laser === false; own(p, "menu_onglet"); return tourelles(p, F, back); }
  if (b) system.runTimeout(() => tenir(p, b), 2);
}
export function tenir(p, b) {
  if (occupe(p)) return;
  if (jammed(b) || pilotee(b) || !bases.includes(b)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cThis turret does not respond" : "§cCette tourelle ne répond pas"), 40); return; }
  const s = /** @type {any} */ (state(p)), now = system.currentTick, r = p.getRotation(), P = partOf(b), T = { p, b, yaw: P?.yaw ?? r.y, pitch: 0, ry: r.y, rx: r.x, t: now, feu: false, press: false, use: false, sneak: true, next: 0, snd: 0, n: 0 };
  mains.set(p.id, T); s.tourelle = T; s.menu = now + 100000; b.want = now + 200; rappel.set(p.id, (w) => lacher(p, w));
  quiet(() => { p.setDynamicProperty("arsenal:console", true); p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, false); });
  quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.03, blue: 0.03 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.2, fadeOutTime: 0.3 } })); quiet(() => p.camera.setFov({ fov: 58 })); own(p, "servo", 0.8);
}
export function lacher(p, why) {
  const T = mains.get(p.id); if (!T) return;
  mains.delete(p.id); rappel.delete(p.id); put(partOf(T.b), "tir", 0); save();
  if (T.feu || T.tire) sound(monde(T.b.d), "ciws_fin", top(T.b, 1.4), 3);
  if (!quiet(() => p.isValid)) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick; s.tourelle = undefined; s.menu = now + 8; s.next = Math.max(s.next ?? 0, now + 10); s.zoom = -1;
  quiet(() => p.camera.clear()); quiet(() => p.camera.setFov());
  quiet(() => { p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, true); p.setDynamicProperty("arsenal:console", undefined); });
  hud(p, why ?? " ", why ? 60 : 1);
}
system.run(() => { fermetures.push((p) => lacher(p)); });
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
function viser(T, now) {
  const { p, b } = T;
  if (!p.isValid || p.dimension.id !== b.d || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 1) <= 0) return lacher(p);
  if (!bases.includes(b)) return lacher(p, (EN ? "§cTurret destroyed" : "§cTourelle détruite")); if (jammed(b)) return lacher(p, (EN ? "§bTurret cut by an EMP" : "§bTourelle coupée par une IEM"));
  const r = p.getRotation(), dim = monde(b.d); b.want = now + 120;
  if (now - T.t > 3) { T.yaw = wrap(T.yaw + wrap(r.y - T.ry) * 0.9); T.pitch = Math.max(-80, Math.min(22, T.pitch + (r.x - T.rx) * 0.9)); }
  T.ry = r.y; T.rx = r.x; if (Math.abs(r.x) > 70) { T.rx = 0; quiet(() => p.teleport(p.location, { rotation: { x: 0, y: r.y } })); }
  const up = !b.pit || lift(b) >= b.pit, u = dirOf(T.yaw, T.pitch), base = top(b, 1.6), side = norm({ x: -u.z, y: 0, z: u.x }), eye = add(add(base, { x: 0, y: 1.25, z: 0 }), add(mul(u, -1.6), mul(side, 0.9)));
  quiet(() => p.camera.setCamera("minecraft:free", { location: eye, rotation: { x: T.pitch, y: T.yaw }, easeOptions: { easeTime: 0.08, easeType: EasingType.Linear } }));
  const P = partOf(b); if (P) { P.yaw = T.yaw; P.pitch = -T.pitch; P.lock = 9; put(P, "cap", Math.round(T.yaw)); put(P, "site", Math.max(-20, Math.min(90, Math.round(-T.pitch)))); }
  const down = (k) => quiet(() => p.inputInfo.getButtonState(k)) === ButtonState.Pressed, sortir = veutSortir(T, p, 8, true);
  if (sortir) return lacher(p);
  if (T.press || T.use) { if (now >= T.next) { T.next = now + 5; T.feu = !T.feu; } T.press = T.use = false; }
  const feu = up && b.n > 0 && !treve() && (T.feu || down(InputButton.Jump));
  if (feu !== !!T.tire) { T.tire = feu; put(P, "tir", feu ? 1 : 0); if (!feu) { if (!gronde(b)) quiet(() => dim.runCommand("stopsound @a arsenal.ciws_tir")); sound(dim, "ciws_fin", base, 3); T.snd = 0; } }
  if (feu) {
    if (now >= T.snd) { T.snd = now + 19; report(dim, base, "ciws_tir", "ciws_tir_loin", 1.2, 200); }
    if (!b.inf && now % 2 === 0) b.n--; const nose = add(base, mul(u, 2.3)), d = norm(add(u, { x: rnd(0.012), y: rnd(0.012), z: rnd(0.012) })), wall = quiet(() => rayBloc(dim, nose, d, { maxDistance: 180, includePassableBlocks: false })), reach = wall ? len(sub(add(wall.block.location, wall.faceLocation), nose)) : 180;
    fx(dim, "tracante", nose, { direction: d, vitesse: 170, duree: Math.min(0.9, reach / 170) }); fx(dim, "exp_flash", nose, { taille: 0.3 }); if (now % 3 === 0) fx(dim, "douille_grosse", base, { direction: { x: side.x, y: 0.4, z: side.z } });
    if (now % 4 === 0) quiet(() => shake(p, 0.12, 0.15, "rotational"));
    if (!hitAir(dim, nose, mul(d, reach), 7, p, 1.3)) {
      const h = quiet(() => rayEntites(dim, nose, d, { maxDistance: reach, excludeTypes: IGNORE }))?.find((q) => q.entity.id !== p.id && q.entity.getComponent("minecraft:health"));
      if (h) { hurt(h.entity, 3.4, p, false); fx(dim, "sang", h.entity.location, { direction: mul(d, -1) }); } else if (wall) { const at = add(wall.block.location, wall.faceLocation); fx(dim, "exp_etincelles", at, { taille: 0.4 }); fx(dim, "exp_poussiere", at, { taille: 0.3 }); }
    }
  }
  // repères : chaque engin ennemi, et le point où tirer pour le toucher
  if (now % 3 === 0) {
    const foes = flying.filter((m) => m.dim.id === b.d && m.phase !== "crash" && m.entity && m.pos && (!friend(b.o, m.oid) || hostile(b, m)) && len(sub(m.pos, base)) < 220).sort((x, y) => len(sub(x.pos, base)) - len(sub(y.pos, base))); T.foes = foes;
    for (const m of foes.slice(0, 6)) quiet(() => p.spawnParticle("arsenal:cible", m.pos));
    hud(p, (EN ? `${!up ? "§6The turret is rising..." : treve() ? "§6Preparation: fire blocked" : !b.n ? "§c§lOUT OF ROUNDS" : feu ? "§c§lFIRE" : "§aready"}§r §8| §f${b.n} rounds §8| ${foes[0] ? `§cTargets: ${foes.length}, ${label(foes[0]).toLowerCase()} at ${Math.round(len(sub(foes[0].pos, base)))} m` : "§7clear sky"}
§8attack: continuous fire, jump: shoot, §fSneak or walk back: leave` : `${!up ? "§6La tourelle monte..." : treve() ? "§6Préparation : tir bloqué" : !b.n ? "§c§lPLUS D'OBUS" : feu ? "§c§lFEU" : "§aprête"}§r §8| §f${b.n} obus §8| ${foes[0] ? `§c${foes.length} cible${foes.length > 1 ? "s" : ""}, ${label(foes[0]).toLowerCase()} à ${Math.round(len(sub(foes[0].pos, base)))} m` : "§7ciel dégagé"}\n§8frapper : feu continu, sauter : tirer, §fMaj ou reculer : quitter`), 5);
  }
  return undefined;
}
boucle(() => { const now = system.currentTick; for (const T of [...mains.values()]) { try { viser(T, now); } catch (e) { noter(e); lacher(T.p); } } }, 1);
world.beforeEvents.itemUse.subscribe((ev) => { const T = mains.get(ev.source.id); if (T) { ev.cancel = true; T.use = true; } });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { const T = mains.get(ev.player.id); if (T) { ev.cancel = true; if (ev.isFirstEvent) T.use = true; } });
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (mains.has(ev.player.id)) ev.cancel = true; });
world.beforeEvents.playerLeave.subscribe(({ player }) => { mains.delete(player.id); });
