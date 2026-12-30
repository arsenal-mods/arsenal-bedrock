import { rayBloc, rayEntites } from "./rayons.js";
import { boucles, noter } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EasingType, InputButton, ButtonState } from "@minecraft/server";
import { illimite } from "./main.js";
import { gens, add, sub, mul, len, norm, quiet, fx, sound, own, hud, state, creative, takeAmmo, explode, world_, IGNORE } from "./main.js";
import { flying, addFlying, remove, visual, drop, top, bases } from "./missiles.js";
import { shoot, friend, PLANES } from "./radar.js";
import { scatter } from "./epaves.js";
import { wreck } from "./appui.js";
import { absent, veutSortir, occupe, quitter, rappel, rentrer, suivre } from "./corps.js";
import { marquer, vivants } from "./cameras.js";
import { treve } from "./equipes.js";
import { bloque } from "./partie.js";
const boucle = boucles("fpv");

// ===================== DRONE FPV =====================
// Le joueur reste sur place ; la caméra vole avec le drone, qui va où il regarde.
export const FPV = "arsenal:drone_fpv";
const RADIO = 420, FIBRE = 130, LIFE = 1200, CAM = "arsenal:drone_camera", LONG = 1200, LIFE_CAM = 3600, NEAR = 110, FOV = [80, 45, 30], BOOM = { power: 3.4, radius: 6, dmg: 60, fire: false, size: 1.25, snd: "fpv_choc" };
let serial = 0;
/** o : cam (drone d'observation), from (départ), libre (déjà payé) */
/** @param {any} p @param {any} [o] */
export function pilot(p, o = {}) {
  const s = /** @type {any} */ (state(p)), now = system.currentTick;
  if (s.fpv || (!o.from && (now < s.next || now < s.menu))) return;
  if (occupe(p)) return;
  if (treve() && !o.cam) { hud(p, (EN ? "§6Not before the battle starts" : "§6Pas avant le début de la bataille"), 40); return; }
  if (!o.cam && bloque(p.id, "drones", p)) return;
  const v = p.getViewDirection(), eye = p.getHeadLocation(), pos = o.from ?? add(eye, mul(norm({ x: v.x, y: 0.15, z: v.z }), 1.4)), fibre = !o.cam && !o.from && p.isSneaking;
  if (!o.from && quiet(() => rayBloc(p.dimension, eye, norm(sub(pos, eye)), { maxDistance: 1.8, includePassableBlocks: false }))) { hud(p, (EN ? "§cNot enough room to take off" : "§cPas assez de place pour décoller"), 40); return; }
  if (!illimite(p) && !o.libre) takeAmmo(p, o.cam ? CAM : FPV, 1);
  const m = { plane: "drone", fpv: true, fibre, v: 1, k: 1, M: { ...PLANES.drone, type: o.cam ? "arsenal:drone_cam" : "arsenal:fpv", n: o.cam ? (EN ? "Camera Drone" : "Drone caméra") : (EN ? "FPV Drone" : "Drone FPV"), speed: 0.9, hp: 9, size: 0.9, dca: 0.4 }, cam: !!o.cam, z: 0, blank: !!o.cam, sneak: true, dim: p.dimension, owner: p, oid: p.id, on: p.name, pos, from: pos, to: pos, home: pos, dir: v, vel: { x: 0, y: 0.12, z: 0 }, rem: 60, phase: "vol", age: 0, hp: 9, size: 0.9, chased: {}, known: {}, flares: 0, ecm: false, spot: now, entity: visual(p.dimension, o.cam ? "arsenal:drone_cam" : "arsenal:fpv", pos, undefined, v) };
  if (!m.entity) { hud(p, (EN ? "§cCannot take off here" : "§cDécollage impossible ici"), 40); return; }
  if (fibre) quiet(() => m.entity.setProperty("arsenal:fibre", 1));
  rappel.set(p.id, (why) => { shoot(m); land(p, why); });
  addFlying(m); s.fpv = m; s.fpvAt = { ...p.location }; s.menu = now + 100000; s.next = now + 10;
  sound(p.dimension, "fpv_decollage", pos, 1.4);
  quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.03, blue: 0.03 }, fadeTime: { fadeInTime: 0.1, holdTime: 0.1, fadeOutTime: 0.35 } }));
  quiet(() => p.camera.setFov({ fov: o.cam ? FOV[0] : 92, easeOptions: { easeTime: 0.2, easeType: EasingType.OutQuad } }));
}
/** Rend la main au joueur */
function land(p, why) {
  const s = /** @type {any} */ (state(p)), m = s.fpv;
  if (!m) return;
  s.fpv = undefined; s.menu = system.currentTick + 8; s.next = system.currentTick + 12; s.zoom = -1;
  if (m.zone) { const id = m.zone; system.runTimeout(() => quiet(() => world.tickingAreaManager.removeTickingArea(id)), 200); m.zone = undefined; }
  rappel.delete(p.id);
  if (!p.isValid) return;
  rentrer(p);
  own(p, "fpv_statique", 0.9);
  quiet(() => p.runCommand("stopsound @s arsenal.fpv_moteur"));
  quiet(() => p.camera.fade({ fadeColor: { red: 0.75, green: 0.78, blue: 0.78 }, fadeTime: { fadeInTime: 0, holdTime: 0.12, fadeOutTime: 0.3 } }));
  system.runTimeout(() => quiet(() => { p.camera.clear(); p.camera.setFov({ easeOptions: { easeTime: 0.15, easeType: EasingType.OutQuad } }); p.removeEffect("slowness"); p.removeEffect("night_vision"); }), 2);
  if (why) hud(p, why, 60);
}
export function detonate(p, at) {
  const m = /** @type {any} */ (state(p)).fpv;
  if (!m || m.age < 6) return;
  if (m.cam) { m.z = (m.z + 1) % FOV.length; own(p, "zoom", 0.7); quiet(() => p.camera.setFov({ fov: FOV[m.z], easeOptions: { easeTime: 0.2, easeType: EasingType.OutQuad } })); return; }
  const pos = at ?? m.pos, dim = m.dim;
  m.done = true; remove(m); drop(m.entity);
  let hits = 0;
  for (const b of [...bases]) if (b.d === dim.id && len(sub(top(b, 0.8), pos)) < 3.6 && (b.o === p.id || !friend(p.id, b.o)) && wreck(b, 4)) hits++;
  explode(dim, pos, BOOM, p);
  scatter(m, pos, { x: m.vel.x * -0.2, y: 0.45, z: m.vel.z * -0.2 }, 1);
  land(p, hits ? (EN ? "§aBattery destroyed!" : "§aBatterie détruite !") : (EN ? `§fImpact at §a${Math.round(len(sub(pos, m.home)))} m` : `§fImpact à §a${Math.round(len(sub(pos, m.home)))} m`));
}
/** Un tick de vol ; renvoie faux quand le drone n'existe plus */
export function stepFpv(m) {
  const p = m.owner, dim = m.dim, now = system.currentTick;
  if (m.done) return false;
  if (!p?.isValid || p.dimension.id !== dim.id || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) <= 0) { shoot(m); return true; }
  const s = /** @type {any} */ (state(p)), view = p.getViewDirection(), push = quiet(() => p.inputInfo.getMovementVector().y) ?? 0;
  m.age++;
  const fast = m.cam ? (push > 0.1 ? 1.1 : push < -0.1 ? -0.35 : 0) : push > 0.1 ? 1.25 : push < -0.1 ? 0 : 0.5, want = mul(view, fast);
  m.vel = add(m.vel, mul(sub(want, m.vel), push < -0.1 || m.cam ? 0.2 : 0.13)); m.dir = view;
  const step = len(m.vel), d = norm(m.vel);
  if (step > 0.02) {
    const wall = quiet(() => rayBloc(dim, m.pos, d, { maxDistance: step + 0.35, includePassableBlocks: false, includeLiquidBlocks: true }));
    const body = quiet(() => rayEntites(dim, m.pos, d, { maxDistance: step + 0.4, excludeTypes: IGNORE }))?.find((h) => h.entity.id !== p.id && h.entity.getComponent("minecraft:health"));
    if (m.cam) { if (wall) m.vel = { x: 0, y: 0, z: 0 }; } else if (wall || body) { detonate(p, body ? add(m.pos, mul(d, body.distance)) : add(add(wall.block.location, wall.faceLocation), mul(d, -0.3))); return false; }
    if (!m.cam) for (const o of flying) if (o !== m && o.entity && o.phase === "vol" && o.dim.id === dim.id && len(sub(o.pos, m.pos)) < o.size + 0.8) { o.hp = 0; shoot(o, "joueur"); detonate(p); hud(p, (EN ? `§a${o.M.n} rammed in flight!` : `§a${o.M.n} percuté en vol !`), 60); return false; } // drone intercepteur
  }
  m.pos = add(m.pos, m.vel); m.to = m.pos; m.rem = 60;
  const gone = len(sub(m.pos, m.home)), max = m.fibre ? FIBRE : m.cam ? LONG : RADIO, weak = gone / max, left = 1 - m.age / (m.cam ? LIFE_CAM : LIFE);
  if (weak > 1 || left <= 0) { shoot(m); land(p, left <= 0 ? (EN ? "§cBattery empty" : "§cBatterie vide") : m.fibre ? (EN ? "§cFiber at the end of the spool" : "§cFibre au bout de la bobine") : (EN ? "§cSignal lost: too far" : "§cSignal perdu : trop loin")); return true; }
  // le corps ne bouge pas pendant le pilotage
  if (!absent(p) && len(sub(p.location, m.pos)) > NEAR && world_("loin") !== false) quitter(p);
  if (absent(p)) suivre(p, m.pos, 14); else {
  if (now % 10 === 1) quiet(() => p.addEffect("slowness", 25, { amplifier: 250, showParticles: false }));
  if (len(sub(p.location, s.fpvAt)) > 0.6 && Math.abs(p.location.y - s.fpvAt.y) < 1.5) quiet(() => p.teleport(s.fpvAt, { rotation: p.getRotation() })); else if (Math.abs(p.location.y - s.fpvAt.y) >= 1.5) s.fpvAt = { ...p.location };
  }
  if (m.cam) { camera(m, p, s, now); if (m.done) return false; }
  else if (absent(p)) { // en spectateur, frapper et utiliser ne répondent plus : sauter et s'accroupir les remplacent
    if (m.age > 12 && quiet(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed) { detonate(p); return false; }
    if (veutSortir(m, p, 20)) { shoot(m); land(p, (EN ? "§7Drone abandoned" : "§7Drone abandonné")); return true; }
  }
  quiet(() => p.camera.setCamera("minecraft:free", { location: add(m.pos, mul(view, 0.55 + (m.av ?? 0))), rotation: p.getRotation(), easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } }));
  if (now % 21 === 0 || m.age === 2) { own(p, "fpv_moteur", 0.5, 0.82 + step * 0.42); for (const o of gens()) if (o.id !== p.id && o.dimension.id === dim.id && len(sub(o.location, m.pos)) < 60) quiet(() => o.playSound("arsenal.fpv_moteur", { location: m.pos, volume: 3, pitch: 0.82 + step * 0.42 })); }
  if (m.cam) { if (now % 5 === 0) { const h = m.z === 2 ? quiet(() => rayBloc(dim, m.pos, view, { maxDistance: 150, includePassableBlocks: false })) : undefined; m.loin = m.z === 2 ? Math.min(80, (h ? len(sub(h.block.location, m.pos)) : 110) * 0.6) : 0; } m.av = (m.av ?? 0) + ((m.loin ?? 0) - (m.av ?? 0)) * 0.25; }
  if (m.fibre && step > 0.1) fx(dim, "fibre", m.pos);
  if (!m.fibre && weak > 0.85 && now % 24 === 0) { own(p, "fpv_statique", 0.5); quiet(() => p.camera.fade({ fadeColor: { red: 0.5, green: 0.5, blue: 0.5 }, fadeTime: { fadeInTime: 0, holdTime: 0.03, fadeOutTime: 0.18 } })); }
  if (now % 3 === 0 && !m.cam) hud(p, (EN ? `${left < 0.2 ? "§c" : "§a"}BAT ${Math.round(left * 100)}%  §8|  ${weak > 0.85 ? "§c" : "§f"}${Math.round(gone)} m §8/ ${max}  |  §f${Math.round(step * 72)} km/h  §8|  ${m.fibre ? "§bFIBER" : m.jam > 2 ? "§cJAMMED" : "§7RADIO"}
§8forward: throttle - back: brake - §c${absent(p) ? "jump" : "attack"}: detonate` : `${left < 0.2 ? "§c" : "§a"}BAT ${Math.round(left * 100)} %  §8|  ${weak > 0.85 ? "§c" : "§f"}${Math.round(gone)} m §8/ ${max}  |  §f${Math.round(step * 72)} km/h  §8|  ${m.fibre ? "§bFIBRE" : m.jam > 2 ? "§cBROUILLÉ" : "§7RADIO"}\n§8avancer : gaz - reculer : frein - §c${absent(p) ? "sauter" : "frapper"} : exploser`), 4);
  if (len(sub(m.pos, m.home)) > 40 && (!m.zoneAt || len(sub(m.zoneAt, m.pos)) > 18)) { // le terrain autour du drone reste chargé
    const old = m.zone, id = "ars_f" + serial++; m.zone = id; m.zoneAt = m.pos;
    quiet(() => { world.tickingAreaManager.createTickingArea(id, { dimension: dim, from: { x: Math.floor(m.pos.x) - 28, y: 0, z: Math.floor(m.pos.z) - 28 }, to: { x: Math.floor(m.pos.x) + 28, y: 0, z: Math.floor(m.pos.z) + 28 } }).catch((e) => noter(e)); });
    if (old) system.runTimeout(() => quiet(() => world.tickingAreaManager.removeTickingArea(old)), 30);
  }
  return true;
}
function marque(p, m) { const h = quiet(() => rayBloc(p.dimension, m.pos, p.getViewDirection(), { maxDistance: 300, includePassableBlocks: false })); if (!h || system.currentTick < (m.mark ?? 0)) return; const l = h.block.location; m.mark = system.currentTick + 10; marquer(p, { x: l.x, y: l.y + 1, z: l.z }, p.dimension.id); m.note = [(EN ? `§aTarget marked: §f${l.x} ${l.y + 1} ${l.z}` : `§aCible marquée : §f${l.x} ${l.y + 1} ${l.z}`), system.currentTick + 50]; }
/** Drone d'observation : repères sur ce qui vit, marquage, retour en s'accroupissant */
function camera(m, p, s, now) {
  const eye = { d: m.dim.id, pos: m.pos, o: p.id };
  if (now % 100 === 1) quiet(() => p.addEffect("night_vision", 400, { showParticles: false }));
  if (now % 8 === 0) { m.vus = vivants(eye, 130); for (const v of m.vus) if (v.foe || v.mob) quiet(() => p.spawnParticle("arsenal:cible", v.at)); }
  const saute = quiet(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed, dx = quiet(() => p.inputInfo.getMovementVector().x) ?? 0, cote = Math.abs(dx) > 0.6;
  if (saute && !m.saut) marque(p, m); m.saut = saute;
  if (cote && !m.cote) { m.z = Math.max(0, Math.min(FOV.length - 1, m.z + (dx < 0 ? 1 : -1))); own(p, "zoom", 0.7); quiet(() => p.camera.setFov({ fov: FOV[m.z], easeOptions: { easeTime: 0.2, easeType: EasingType.OutQuad } })); } m.cote = cote;
  const sneak = veutSortir(m, p, 12); if ((sneak || m.rentre) && m.age > 12) { m.done = true; remove(m); drop(m.entity); land(p, (EN ? "§aDrone home" : "§aDrone rentré")); return; } m.sneak = sneak;
  if (now % 4) return;
  const foes = (m.vus ?? []).filter((v) => v.foe), far = Math.round(len(sub(m.pos, m.home)));
  hud(p, (EN ? `${m.note && now < m.note[1] ? m.note[0] : foes.length ? `§cEnemies: ${foes.length}, ${foes[0].n}` : "§7nothing to report"}
§a§lDRONE§r §fx${[1, 2, 6][m.z]} §8| §f${far} m §8| §fbattery ${Math.round((1 - m.age / LIFE_CAM) * 100)}% §8| sideways: zoom - jump: mark
§fSneak or left-click: return` : `${m.note && now < m.note[1] ? m.note[0] : foes.length ? `§c${foes.length} ennemi${foes.length > 1 ? "s" : ""} : ${foes[0].n}` : "§7rien à signaler"}\n§a§lDRONE§r §fx${[1, 2, 6][m.z]} §8| §f${far} m §8| §fbatterie ${Math.round((1 - m.age / LIFE_CAM) * 100)} % §8| côtés : zoom - sauter : marquer\n§fMaj (s'accroupir) ou clic gauche : rentrer`), 6);
}
/** Abattu, brouillé ou perdu : le pilote récupère sa vue */
boucle(() => { for (const p of gens()) quiet(() => { const m = /** @type {any} */ (state(p)).fpv; if (m && (m.phase === "crash" || !flying.includes(m))) land(p, m.pris ? (EN ? "§cCaught in the anti-drone net" : "§cPris dans le filet anti-drones") : m.jam > 12 ? (EN ? "§cDrone jammed" : "§cDrone brouillé") : (EN ? "§cDrone lost" : "§cDrone perdu")); }); }, 2);
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const s = /** @type {any} */ (state(p));
  if (s.fpv?.cam) { marque(p, s.fpv); return; }
  if (s.fpv) { if (s.fpv.age > 15) { const m = s.fpv; shoot(m); land(p, (EN ? "§7Drone abandoned" : "§7Drone abandonné")); } return; }
  if (itemStack.typeId === FPV) pilot(p); else if (itemStack.typeId === CAM) pilot(p, { cam: true });
});
world.afterEvents.entityHurt.subscribe(({ hurtEntity }) => { if (hurtEntity.typeId !== "minecraft:player") return; const s = /** @type {any} */ (state(/** @type {any} */ (hurtEntity))); if (s.fpv) { hud(/** @type {any} */ (hurtEntity), (EN ? "§4§lYOU ARE UNDER ATTACK §r§c- use: let go of the drone" : "§4§lTU ES ATTAQUÉ §r§c- utiliser : lâcher le drone"), 30); own(/** @type {any} */ (hurtEntity), "bip", 1, 0.7); } });
