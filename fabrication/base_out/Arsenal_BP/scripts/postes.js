import { piloter } from "./assaut.js";
import { tour } from "./etages.js";
import { world, system, EasingType, InputButton, ButtonState, InputPermissionCategory } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, hud, state, ask, creative, hurt, shake, IGNORE } from "./main.js";
import { bases, flying, icon, jammed, save, top } from "./missiles.js";
import { friend, hitAir, label, swarmMenu } from "./radar.js";
import { openConsole } from "./console.js";
import { lift, partOf, put } from "./machines.js";
import { attackMenu, netMenu } from "./centre.js";
import { journalMenu } from "./journal.js";
import { chef, treve } from "./equipes.js";
import { corps, descend, occupe, rappel } from "./corps.js";
import { cameraMenu, camsDe, dirOf, regarder } from "./cameras.js";
import { choisir, surGrandEcran } from "./mur.js";
import { fortEn, neuf, pt } from "./forts.js";
import { maBase, soutienMenu } from "./soutien.js";
import { pilot } from "./fpv.js";
import { HANGAR, marche, SALLE } from "./etages.js";
import { hostile } from "./hostile.js";
import { gronde } from "./appui.js";
import { PLANS } from "./plans.js";

// ===================== PUPITRES =====================
export const POSTES = ["Commandement", "Radar de tir", "Caméras", "Tourelles", "Attaque", "Réseau", "Drones", "Bilans"];
const AIDE = ["soutiens, énergie, crédits", "clique sur un missile pour l'intercepter", "regarder, orienter, marquer des cibles", "Gatling en main, intercepteur piloté, laser", "salves, canon, ruses, avions", "état des batteries et munitions", "envoyer un drone ou une sonde", "résumé de chaque combat"];
function poste(p, F, n) {
  const hub = bases.find((b) => b.lot === F.id && b.k === "cc");
  if (n === 0) return soutienMenu(p, F);
  if (n === 1) return openConsole(p, hub);
  if (n === 2) return postCam(p, F);
  if (n === 3) return tourelles(p, F);
  if (n === 6) return drones(p, F);
  if (n === 7) return journalMenu(p);
  if (!hub) { hud(p, "§cLa table tactique est détruite : ce poste ne répond plus", 50); return undefined; }
  return n === 4 ? attackMenu(p, hub) : netMenu(p, hub);
}
async function postCam(p, F) {
  const g = surGrandEcran(F), list = camsDe(p.id, F.d), f = new ActionFormData().title("Poste vidéo").body(`§7Grand écran : §f${g ? g.n : "aucune image"}${F.ecran ? "" : " §8(suit l'action)"}`), acts = [], put_ = (t, i, x) => { f.button(t, icon("arsenal:" + i)); acts.push(x); };
  if (g) put_(`§l§2Prendre la main§r\n§8${g.n}, plein écran`, "camera", () => system.runTimeout(() => regarder(p, g), 2));
  put_("Toutes les caméras\n§8en choisir une", "jumelles", () => cameraMenu(p, () => postCam(p, F)));
  if (F.ecran) put_("Grand écran : suivre l'action\n§8passe seul à la caméra qui voit l'ennemi", "radar", () => { choisir(F, undefined); own(p, "menu_onglet"); return postCam(p, F); });
  for (const c of list.filter((c) => c.ok && c !== g).slice(0, 10)) put_(`Sur le grand écran : ${c.n}`, "tablette", () => { choisir(F, c); own(p, "menu_onglet"); hud(p, `§aGrand écran : ${c.n}`, 40); });
  const i = await ask(p, f); if (i !== undefined) return acts[i]();
}
async function drones(p, F) {
  if (!marche(F, HANGAR)) { own(p, "etabli_erreur"); hud(p, "§cHangar en panne : aucun drone ne peut décoller, étage 4", 60); return; }
  const cost = (n) => (creative(p) ? "gratuit" : `${n} crédits`), pay = (n) => { if (creative(p)) return true; if ((F.cr ?? 0) < n) { own(p, "etabli_erreur"); hud(p, `§cIl faut ${n} crédits`, 40); return false; } F.cr -= n; return true; }, depart = pt(F, 0, 3, 2);
  const f = new ActionFormData().title("Poste des drones").body(`§7Crédits : §f${Math.floor(F.cr ?? 0)}\n\n§7Les drones décollent de la surface, au-dessus de toi. Ton corps reste ici.`)
    .button(`§l§2Drone caméra§r §8${cost(4)}\n§8observe, zoome et marque les cibles`, icon("arsenal:drone_camera")).button(`§4Drone kamikaze FPV§r §8${cost(12)}\n§8tu le jettes sur ce que tu veux`, icon("arsenal:drone_fpv")).button("Sonde et autres soutiens", icon("arsenal:fusee_camera")).button("Nuée de drones\n§8avec tes caisses", icon("arsenal:nuee_drones")).button("Fermer", "textures/ui/cancel");
  const i = await ask(p, f);
  if (i === 0 && pay(4)) return void system.runTimeout(() => pilot(p, { cam: true, from: depart, libre: true }), 2);
  if (i === 1) { if (treve()) { hud(p, "§6Pas avant le début de la bataille", 40); return; } if (pay(12)) return void system.runTimeout(() => pilot(p, { from: depart, libre: true }), 2); }
  if (i === 2) return soutienMenu(p, F);
  if (i === 3) return swarmMenu(p);
}
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => {
  r.registerCustomComponent("arsenal:pupitre", { onPlayerInteract({ player: p, block }) {
    if (!p || system.currentTick < state(p).menu || occupe(p)) return;
    const n = Number(quiet(() => block.permutation.getState(/** @type {any} */ ("arsenal:poste"))) ?? 0), F = fortEn(block.dimension.id, block.location) ?? maBase(p);
    own(p, "clic");
    if (!F || !neuf(F)) { if (n === 7) { journalMenu(p).catch(() => { state(p).menu = 0; }); return; } if (n === 1) { openConsole(p); return; } if (n === 2) { cameraMenu(p).catch(() => { state(p).menu = 0; }); return; } hud(p, "§7Ce pupitre fonctionne dans une base", 40); return; }
    if (!chef(p, F.o) && !friend(F.o, p.id)) { hud(p, "§cPoste verrouillé par l'ennemi", 40); own(p, "etabli_erreur", 0.6); return; }
    if (F.hp <= 0) { hud(p, "§cPlus de courant : répare le réacteur", 50); return; }
    if (!marche(F, SALLE)) { hud(p, "§cPupitre éteint : la salle de contrôle est en panne, étage 5", 60); own(p, "etabli_erreur", 0.6); return; }
    Promise.resolve(poste(p, F, n)).catch(() => { state(p).menu = 0; });
  } });
});
/** Nom du poste quand on le regarde */
system.runInterval(() => {
  for (const p of gens()) quiet(() => {
    if (occupe(p) || system.currentTick < state(p).menu) return;
    const F = fortEn(p.dimension.id, p.location); if (!F || !neuf(F) || p.location.y > F.y - 9 || p.location.y < F.y + PLANS[F.t].bas) return;
    const h = p.dimension.getBlockFromRay(p.getHeadLocation(), p.getViewDirection(), { maxDistance: 4.5, includePassableBlocks: false }); if (h?.block.typeId !== "arsenal:pupitre") return;
    const n = Number(h.block.permutation.getState(/** @type {any} */ ("arsenal:poste"))); hud(p, `§f§l${POSTES[n]}§r §7- ${AIDE[n]}`, 7);
  });
}, 5);

// ===================== TOURELLE EN MAIN =====================
/** @type {Map<string, any>} */
const mains = new Map();
export const pilotee = (b, tire = false) => { for (const T of mains.values()) if (T.b === b && (!tire || T.tire)) return true; return false; };
async function tourelles(p, F) {
  const l = bases.filter((b) => b.lot === F.id && b.k === "ciws"), f = new ActionFormData().title("Tourelles Gatling").body("§7Tu vises toi-même : plus précis que l'automatique, et tu peux tirer au sol.\n\n§fRegarder§7 : viser\n§fFrapper§7 : ouvrir ou cesser le feu\n§fSauter§7 : tirer tant que c'est appuyé\n§fAccroupi§7 : quitter");
  for (const b of l) f.button(`${b.name || "Gatling"} §8${b.x} ${b.z}\n${jammed(b) ? "§1hors service" : `${b.n ? "§2" : "§4"}${b.n} / 600 obus`}${pilotee(b) ? " §6déjà prise" : ""}`, icon("arsenal:ciws"));
  f.button(`§l§1Intercepteur piloté§r\n§8tu le guides toi-même jusqu'à la cible`, icon("arsenal:intercepteur")); if (tour(F)) f.button(`Laser antidrone : ${F.laser === false ? "§4coupé" : "§2actif"}\n§8énergie ${Math.round(F.jus ?? 100)} %, prise sur le réacteur`, icon("arsenal:antidrone")); f.button("Fermer", "textures/ui/cancel");
  const i = await ask(p, f), b = i === undefined ? undefined : l[i]; if (i === l.length) return void system.runTimeout(() => piloter(p, F), 2); if (tour(F) && i === l.length + 1) { F.laser = F.laser === false; own(p, "menu_onglet"); return tourelles(p, F); }
  if (b) system.runTimeout(() => tenir(p, b), 2);
}
export function tenir(p, b) {
  if (occupe(p)) return;
  if (jammed(b) || pilotee(b) || !bases.includes(b)) { own(p, "etabli_erreur"); hud(p, "§cCette tourelle ne répond pas", 40); return; }
  const s = /** @type {any} */ (state(p)), now = system.currentTick, r = p.getRotation(), P = partOf(b), T = { p, b, yaw: P?.yaw ?? r.y, pitch: 0, ry: r.y, rx: r.x, t: now, feu: false, press: false, use: false, sneak: true, next: 0, snd: 0, n: 0 };
  mains.set(p.id, T); s.tourelle = T; s.menu = now + 100000; b.want = now + 200; rappel.set(p.id, (w) => lacher(p, w));
  quiet(() => { p.setDynamicProperty("arsenal:console", true); p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, false); });
  quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.03, blue: 0.03 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.2, fadeOutTime: 0.3 } })); quiet(() => p.camera.setFov({ fov: 58 })); own(p, "servo", 0.8);
}
export function lacher(p, why) {
  const T = mains.get(p.id); if (!T) return;
  mains.delete(p.id); rappel.delete(p.id); put(partOf(T.b), "tir", 0); save();
  if (T.feu || T.tire) sound(world.getDimension(T.b.d), "ciws_fin", top(T.b, 1.4), 3);
  if (!quiet(() => p.isValid)) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick; s.tourelle = undefined; s.menu = now + 8; s.next = Math.max(s.next ?? 0, now + 10); s.zoom = -1;
  quiet(() => p.camera.clear()); quiet(() => p.camera.setFov());
  quiet(() => { p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, true); p.setDynamicProperty("arsenal:console", undefined); });
  hud(p, why ?? " ", why ? 60 : 1);
}
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
function viser(T, now) {
  const { p, b } = T;
  if (!p.isValid || p.dimension.id !== b.d || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 1) <= 0) return lacher(p);
  if (!bases.includes(b)) return lacher(p, "§cTourelle détruite"); if (jammed(b)) return lacher(p, "§bTourelle coupée par une IEM");
  const r = p.getRotation(), dim = world.getDimension(b.d); b.want = now + 120;
  if (now - T.t > 3) { T.yaw = wrap(T.yaw + wrap(r.y - T.ry) * 0.9); T.pitch = Math.max(-80, Math.min(22, T.pitch + (r.x - T.rx) * 0.9)); }
  T.ry = r.y; T.rx = r.x; if (Math.abs(r.x) > 70) { T.rx = 0; quiet(() => p.teleport(p.location, { rotation: { x: 0, y: r.y } })); }
  const up = !b.pit || lift(b) >= b.pit, u = dirOf(T.yaw, T.pitch), base = top(b, 1.6), side = norm({ x: -u.z, y: 0, z: u.x }), eye = add(add(base, { x: 0, y: 1.25, z: 0 }), add(mul(u, -1.6), mul(side, 0.9)));
  quiet(() => p.camera.setCamera("minecraft:free", { location: eye, rotation: { x: T.pitch, y: T.yaw }, easeOptions: { easeTime: 0.08, easeType: EasingType.Linear } }));
  const P = partOf(b); if (P) { P.yaw = T.yaw; P.pitch = -T.pitch; P.lock = 9; put(P, "cap", Math.round(T.yaw)); put(P, "site", Math.max(-20, Math.min(90, Math.round(-T.pitch)))); }
  const down = (k) => quiet(() => p.inputInfo.getButtonState(k)) === ButtonState.Pressed, sneak = descend(p);
  if (sneak && !T.sneak && now - T.t > 8) return lacher(p); T.sneak = sneak;
  if (T.press || T.use) { if (now >= T.next) { T.next = now + 5; T.feu = !T.feu; } T.press = T.use = false; }
  const feu = up && b.n > 0 && !treve() && (T.feu || down(InputButton.Jump));
  if (feu !== !!T.tire) { T.tire = feu; put(P, "tir", feu ? 1 : 0); if (!feu) { if (!gronde(b)) quiet(() => dim.runCommand("stopsound @a arsenal.ciws_tir")); sound(dim, "ciws_fin", base, 3); T.snd = 0; } }
  if (feu) {
    if (now >= T.snd) { T.snd = now + 19; report(dim, base, "ciws_tir", "ciws_tir_loin", 1.2, 200); }
    if (!b.inf && now % 2 === 0) b.n--; const nose = add(base, mul(u, 2.3)), d = norm(add(u, { x: rnd(0.012), y: rnd(0.012), z: rnd(0.012) })), wall = quiet(() => dim.getBlockFromRay(nose, d, { maxDistance: 180, includePassableBlocks: false })), reach = wall ? len(sub(add(wall.block.location, wall.faceLocation), nose)) : 180;
    fx(dim, "tracante", nose, { direction: d, vitesse: 170, duree: Math.min(0.9, reach / 170) }); fx(dim, "exp_flash", nose, { taille: 0.3 }); if (now % 3 === 0) fx(dim, "douille_grosse", base, { direction: { x: side.x, y: 0.4, z: side.z } });
    if (now % 4 === 0) quiet(() => shake(p, 0.12, 0.15, "rotational"));
    if (!hitAir(dim, nose, mul(d, reach), 7, p, 1.3)) {
      const h = quiet(() => dim.getEntitiesFromRay(nose, d, { maxDistance: reach, excludeTypes: IGNORE }))?.find((q) => q.entity.id !== p.id && q.entity.getComponent("minecraft:health"));
      if (h) { hurt(h.entity, 3.4, p, false); fx(dim, "sang", h.entity.location, { direction: mul(d, -1) }); } else if (wall) { const at = add(wall.block.location, wall.faceLocation); fx(dim, "exp_etincelles", at, { taille: 0.4 }); fx(dim, "exp_poussiere", at, { taille: 0.3 }); }
    }
  }
  // repères : chaque engin ennemi, et le point où tirer pour le toucher
  if (now % 3 === 0) {
    const foes = flying.filter((m) => m.dim.id === b.d && m.phase !== "crash" && m.entity && m.pos && (!friend(b.o, m.oid) || hostile(b, m)) && len(sub(m.pos, base)) < 220).sort((x, y) => len(sub(x.pos, base)) - len(sub(y.pos, base))); T.foes = foes;
    for (const m of foes.slice(0, 6)) quiet(() => p.spawnParticle("arsenal:cible", m.pos));
    hud(p, `${!up ? "§6La tourelle monte..." : treve() ? "§6Préparation : tir bloqué" : !b.n ? "§c§lPLUS D'OBUS" : feu ? "§c§lFEU" : "§aprête"}§r §8| §f${b.n} obus §8| ${foes[0] ? `§c${foes.length} cible${foes.length > 1 ? "s" : ""}, ${label(foes[0]).toLowerCase()} à ${Math.round(len(sub(foes[0].pos, base)))} m` : "§7ciel dégagé"}\n§8frapper : feu continu, sauter : tirer, §fMaj : quitter`, 5);
  }
  return undefined;
}
system.runInterval(() => { const now = system.currentTick; for (const T of [...mains.values()]) { try { viser(T, now); } catch { lacher(T.p); } } }, 1);
world.beforeEvents.itemUse.subscribe((ev) => { const T = mains.get(ev.source.id); if (T) { ev.cancel = true; T.use = true; } });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { const T = mains.get(ev.player.id); if (T) { ev.cancel = true; if (ev.isFirstEvent) T.use = true; } });
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (mains.has(ev.player.id)) ev.cancel = true; });
world.beforeEvents.playerLeave.subscribe(({ player }) => { mains.delete(player.id); });
