import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system, EasingType, InputButton, ButtonState } from "@minecraft/server";
import { illimite, monde } from "./main.js";
import { ActionFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, quiet, fx, sound, own, hud, state, ask, creative, takeAmmo, world_ } from "./main.js";
import { bases, flat, flying, icon, visual, drop } from "./missiles.js";
import { friend, label, pickTarget } from "./radar.js";
import { remember } from "./cibles.js";
import { camarades, chef, equipeDe, jeu } from "./equipes.js";
import { absent, corps, veutSortir, fermetures, occupe, quitter, rappel, rentrer, suivre } from "./corps.js";
import { matsDe } from "./forts.js";
import { smoky } from "./plus.js";
import { camerasOk, espionne } from "./cyber.js";
const boucle = boucles("cameras");

// ===================== CAMÉRAS =====================
// Dômes posés à la main, mâts des bases, sondes sous parachute et drones : toutes se regardent de la même façon.
const DOME = "arsenal:camera", FUSEE = "arsenal:fusee_camera", SONDE = "arsenal:sonde", STORE = "arsenal:cameras", NEAR = 120;
const FACE = { up: { x: 0, y: 1, z: 0 }, down: { x: 0, y: -1, z: 0 }, north: { x: 0, y: 0, z: -1 }, south: { x: 0, y: 0, z: 1 }, west: { x: -1, y: 0, z: 0 }, east: { x: 1, y: 0, z: 0 } };
/** @type {any[]} */
let domes = [];
/** @type {any[]} */
let sondes = [];
const save = () => quiet(() => garderMonde(STORE, JSON.stringify(domes.map(({ id, d, x, y, z, f, o, n }) => ({ id, d, x, y, z, f, o, n })))));
const yawOf = (v) => (Math.atan2(-v.x, v.z) * 180) / Math.PI;
export const dirOf = (yaw, pitch) => { const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180; return { x: -Math.sin(a) * Math.cos(b), y: -Math.sin(b), z: Math.cos(a) * Math.cos(b) }; };
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Mâts d'une base ; l'objet reste le même d'un appel à l'autre, pour garder son orientation */
/** @type {Map<string, any>} */
const masts = new Map();
function mats() {
  const l = [];
  for (const m of matsDe()) { let c = masts.get(m.id); if (!c) masts.set(m.id, (c = { yaw: m.yaw, pitch: 8, home: m.yaw })); Object.assign(c, { id: m.id, k: "mat", d: m.d, o: m.o, n: m.n, lot: m.lot, pos: m.pos, ok: m.ok && camerasOk(m.lot), base: m }); l.push(c); }
  return l;
}
function dome(c) { const f = FACE[c.f] ?? FACE.up; c.k = "dome"; c.pos = { x: c.x + 0.5 - f.x * 0.2, y: c.y + 0.5 - f.y * 0.2, z: c.z + 0.5 - f.z * 0.2 }; if (c.yaw === undefined) { c.yaw = c.home = f.y ? 0 : yawOf(f); c.pitch = f.y < 0 ? 40 : 10; } c.ok = true; return c; }
/** Toutes les caméras de ce camp, dans l'ordre : base, dômes, sondes */
/** Caméras dont on a volé l'image pour un temps */
/** @type {{ lot?: string, id?: string, o: string, fin: number }[]} */
let vols = [];
export const pirater = (/** @type {any} */ lot, o, t, /** @type {any} */ id) => { vols = [...vols.filter((v) => v.fin > system.currentTick), { lot, id, o, fin: system.currentTick + t }]; };
const vole = (c, id) => (c.lot && espionne(c.lot, id)) || vols.some((v) => system.currentTick < v.fin && friend(v.o, id) && ((c.lot && v.lot === c.lot) || (v.id && v.id === `${c.d}|${c.x},${c.y},${c.z}`)));
/** Caméra de quelqu'un d'autre, vue grâce à un piratage */
export const piratee = (c, id) => c.o !== id && !friend(c.o, id) && vole(c, id);
export const camsDe = (id, d) => [...mats(), ...domes.map(dome), ...sondes].filter((c) => c.d === d && c.o && (c.o === id || friend(c.o, id) || vole(c, id) || (jeu.b && !equipeDe(id))));
export const camById = (id) => [...mats(), ...domes.map(dome), ...sondes].find((c) => c.id === id);
export const numero = (list, c) => Math.max(0, list.indexOf(c)) + 1;

// ===================== IMAGE POUR LE MUR D'ÉCRANS =====================
const BATI = /^arsenal:|concrete|brick|iron|planks|stairs|slab|glass|wool|terracotta|polished|smooth_|quartz|door|fence|wall|chest|barrel|shulker|lamp|rail|glowstone|froglight|lantern/, SOMBRE = /leaves|_log|_wood|vine|bush|obsidian|coal|blackstone/, EAU = /water|lava|kelp|seagrass/, CLAIR = /snow|sand|white|calcite|diorite|birch|ice/;
const albedo = new Map();
/** Ce qui est construit ressort, la végétation s'efface */
function ton(id) { let v = albedo.get(id); if (v === undefined) albedo.set(id, (v = EAU.test(id) ? 0.12 : SOMBRE.test(id) ? 0.36 : BATI.test(id) ? 1 : CLAIR.test(id) ? 0.72 : 0.56)); return v; }
const FACES = { Up: 0.8, Down: 0.25, North: 0.42, South: 0.48, East: 0.6, West: 0.34 };
/** Calcule une image en demi-teintes par lancer de rayons ; à avancer petit à petit. Renvoie un tableau de niveaux 0 à 7 */
export function* image(cam, w, h, fov = 62) {
  const dim = monde(cam.d), n = w * h, out = new Uint8Array(n), lum = new Float32Array(n), prof = new Float32Array(n), k = Math.tan((fov * Math.PI) / 360), F = dirOf(cam.yaw, cam.pitch), R = norm({ x: -F.z, y: 0, z: F.x }), U = { x: R.y * F.z - R.z * F.y, y: R.z * F.x - R.x * F.z, z: R.x * F.y - R.y * F.x }, pos = cam.pos, far = 110;
  for (let y = 0; y < h; y++) {
    const v = (1 - (2 * (y + 0.5)) / h) * k * (h / w) * 1.02;
    for (let x = 0; x < w; x++) {
      const u = ((2 * (x + 0.5)) / w - 1) * k, d = norm({ x: F.x + R.x * u + U.x * v, y: F.y + R.y * u + U.y * v, z: F.z + R.z * u + U.z * v });
      const hit = quiet(() => rayBloc(dim, pos, d, { maxDistance: far, includePassableBlocks: false, includeLiquidBlocks: true })), i = y * w + x;
      if (!hit) { prof[i] = 999; lum[i] = 0; }
      else { const b = hit.block, l = b.location; prof[i] = Math.hypot(l.x + 0.5 - pos.x, l.y + 0.5 - pos.y, l.z + 0.5 - pos.z); lum[i] = ton(quiet(() => b.typeId) ?? "") * (FACES[hit.face] ?? 0.5) * (1 - Math.min(0.55, prof[i] / 190)); }
      yield;
    }
  }
  // les contours donnent la lecture : arête claire devant, creux sombre derrière
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, p = prof[i]; let L = lum[i];
    if (p < 900) for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0]]) { const X = x + dx, Y = y + dy; if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const q = prof[Y * w + X]; if (q > p * 1.28 + 2) L += dy ? 0.34 : 0.2; else if (p > q * 1.4 + 3 && !dy) L *= 0.55; }
    out[i] = Math.max(p < 900 ? 1 : 0, Math.min(6, Math.round(L * 7)));
  }
  // tout ce qui vit ou vole ressort en blanc sur un halo noir, comme sur une caméra thermique
  for (const o of vivants(cam, far)) {
    const q = project(cam, o.at, w, h, k); if (!q) continue;
    const r = (o.r * w) / (2 * k * q.z) / 2, rx = Math.min(4, r * (o.haut ? 0.45 : 0.9)), ry = Math.min(7, r * (o.haut ? 1.05 : 0.7)), X0 = Math.round(rx), Y0 = Math.round(ry);
    for (let j = -Y0 - 1; j <= Y0 + 1; j++) for (let i = -X0 - 1; i <= X0 + 1; i++) { const X = q.x + i, Y = q.y + j; if (X < 0 || X >= w || Y < 0 || Y >= h) continue; const on = Math.abs(i) <= X0 && Math.abs(j) <= Y0; if (on) out[Y * w + X] = 7; else if (out[Y * w + X] < 7) out[Y * w + X] = 0; }
  }
  return out;
}
function project(cam, at, w, h, k) {
  const F = dirOf(cam.yaw, cam.pitch), R = norm({ x: -F.z, y: 0, z: F.x }), U = { x: R.y * F.z - R.z * F.y, y: R.z * F.x - R.x * F.z, z: R.x * F.y - R.y * F.x }, d = sub(at, cam.pos), z = d.x * F.x + d.y * F.y + d.z * F.z;
  if (z < 1) return undefined;
  const u = (d.x * R.x + d.y * R.y + d.z * R.z) / z / k, v = ((d.x * U.x + d.y * U.y + d.z * U.z) / z / k) * (w / h);
  return Math.abs(u) > 1.02 || Math.abs(v) > 1.02 ? undefined : { x: Math.floor(((u + 1) / 2) * w), y: Math.floor(((1 - v) / 2) * h), z };
}
/** Joueurs, créatures et engins devant la caméra, sans obstacle */
export function vivants(cam, far = 110) {
  const dim = monde(cam.d), l = [], see = (at) => { const t = sub(at, cam.pos), d = len(t); return !quiet(() => rayBloc(dim, cam.pos, norm(t), { maxDistance: Math.max(0.2, d - 1), includePassableBlocks: false })) && !smoky(dim, cam.pos, at); };
  for (const p of gens()) { if (p.dimension.id !== cam.d || absent(p) || /spectator/i.test(String(quiet(() => p.getGameMode())))) continue; const at = add(p.location, { x: 0, y: 1, z: 0 }); if (len(sub(at, cam.pos)) < far && see(at)) l.push({ at, r: 1, haut: true, p, foe: !friend(cam.o, p.id), n: p.name }); }
  for (const e of (quiet(() => dim.getEntities({ location: cam.pos, maxDistance: Math.min(far, 64), families: ["mob"], excludeFamilies: ["arsenal"] })) ?? []).slice(0, 14)) { const at = quiet(() => add(e.location, { x: 0, y: 0.8, z: 0 })); if (at && see(at)) l.push({ at, r: 1, e, mob: true, n: e.typeId.replace(/^.*:/, "").replace(/_/g, " ") }); }
  for (const m of flying) if (m.dim.id === cam.d && m.phase !== "crash" && m.entity && m.pos && len(sub(m.pos, cam.pos)) < far * 2) l.push({ at: m.pos, r: 2.4, m, foe: m.oid !== cam.o && !friend(cam.o, m.oid), n: label(m) });
  return l;
}
export const repere = (cam, at, w, h, fov = 62) => project(cam, at, w, h, Math.tan((fov * Math.PI) / 360));

// ===================== REGARDER =====================
/** Le jeu refuse un champ de moins de 30 degrés : au dernier cran, la caméra avance aussi vers ce qu'elle vise */
const ZOOM = [68, 42, 30, 30];
const CRAN = [1, 2, 3, 6];
const CAPS$ = () => (["S", (EN ? "SW" : "SO"), (EN ? "W" : "O"), (EN ? "NW" : "NO"), "N", "NE", "E", "SE"]);
let CAPS = CAPS$(); bilingue(CAPS$, () => CAPS, (v) => { CAPS = v; });
export const cap = (yaw) => CAPS[(Math.round(yaw / 45) + 8) % 8];
/** @type {Map<string, any>} */
const vues = new Map();
export const vueDe = (p) => vues.get(p.id);
/** Quelqu'un regarde-t-il cette caméra ? */
export const regardee = (id) => [...vues.values()].some((V) => V.cam.id === id);
export function regarder(p, cam) {
  if (occupe(p)) return false;
  const list = camsDe(p.id, p.dimension.id).filter((c) => c.ok), c = cam ?? list[0];
  if (!c) { own(p, "etabli_erreur"); hud(p, (EN ? "§6No camera: place a dome, fire a camera rocket or build a base" : "§6Aucune caméra : pose un dôme, tire une fusée caméra ou construis une base"), 80); return false; }
  const s = /** @type {any} */ (state(p)), now = system.currentTick, r = p.getRotation(), V = { p, cam: c, ry: r.y, rx: r.x, z: 0, t: now, sneak: true, jump: true, axe: 1, next: now + 6, press: false, use: false, la: { ...p.location }, main: quiet(() => p.selectedSlotIndex) };
  vues.set(p.id, V); s.vue = V; s.menu = now + 100000;
  rappel.set(p.id, (why) => fermer(p, why));
  prendre(V); return true;
}
function prendre(V) { // change de caméra
  const { p, cam } = V, loin = (flat(corps(p), cam.pos) > NEAR || cam.k === "sat") && world_("loin") !== false;
  if (loin && !absent(p)) quitter(p);
  if (absent(p)) suivre(p, cam.pos, 1);
  V.t = system.currentTick; V.neige = loin ? 22 : 7;
  own(p, "fpv_statique", 0.4); quiet(() => p.camera.fade({ fadeColor: { red: 0.03, green: 0.06, blue: 0.05 }, fadeTime: { fadeInTime: 0.05, holdTime: V.neige / 20, fadeOutTime: 0.35 } }));
  quiet(() => p.camera.setFov({ fov: ZOOM[V.z] }));
}
export function fermer(p, why) {
  const V = vues.get(p.id); if (!V) return;
  vues.delete(p.id); rappel.delete(p.id);
  if (!quiet(() => p.isValid)) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick; s.vue = undefined; s.menu = now + 8; if (V.main !== undefined) quiet(() => { p.selectedSlotIndex = V.main; }); s.next = Math.max(s.next ?? 0, now + 10); s.zoom = -1;
  quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.03, blue: 0.03 }, fadeTime: { fadeInTime: 0.05, holdTime: absent(p) ? 0.5 : 0.08, fadeOutTime: 0.3 } }));
  rentrer(p);
  quiet(() => p.camera.clear()); quiet(() => p.camera.setFov()); quiet(() => { p.removeEffect("night_vision"); p.removeEffect("slowness"); });
  own(p, "clic", 0.6); hud(p, why ?? " ", why ? 60 : 1);
}
function pointe(V) { // point regardé, à 300 blocs au plus
  const c = V.cam, d = dirOf(c.yaw, c.pitch), dim = monde(c.d), h = quiet(() => rayBloc(dim, c.pos, d, { maxDistance: 300, includePassableBlocks: false }));
  return h && { x: h.block.location.x, y: h.block.location.y + 1, z: h.block.location.z };
}
/** Marque le point regardé pour toute l'équipe */
export function marquer(p, at, d) {
  const t = { cx: at.x, cy: at.y, cz: at.z, exact: true };
  for (const o of camarades(p.id, gens())) quiet(() => {
    o.setDynamicProperty("arsenal:cible", JSON.stringify({ d, x: at.x, y: at.y, z: at.z })); remember(o, t); own(o, "verrou", o.id === p.id ? 1 : 0.6);
    if (o.id !== p.id) o.sendMessage((EN ? `§6[TARGET] §f${p.name}§7 marked §f${at.x} ${at.y} ${at.z}§7: it is in all your targeting menus.` : `§6[CIBLE] §f${p.name}§7 a marqué §f${at.x} ${at.y} ${at.z}§7 : elle est dans tous tes menus de tir.`));
  });
  for (let i = 0; i < 14; i++) system.runTimeout(() => fx(monde(d), "voyant", { x: at.x + 0.5, y: at.y + 0.3 + i * 0.12, z: at.z + 0.5 }), i * 2);
}
function zoomer(V, k) { const z = clamp(V.z + k, 0, ZOOM.length - 1); if (z === V.z) return; V.z = z; own(V.p, "zoom", 0.7); quiet(() => V.p.camera.setFov({ fov: ZOOM[z], easeOptions: { easeTime: 0.2, easeType: EasingType.OutQuad } })); }
function pas(V, now) {
  const { p, cam } = V;
  if (!p.isValid || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 1) <= 0 || p.dimension.id !== cam.d) { fermer(p); return; }
  if (!cam.ok) { const l = camsDe(p.id, cam.d).filter((c) => c.ok); if (!l.length) { fermer(p, (EN ? "§cSignal lost" : "§cSignal perdu")); return; } V.cam = l[0]; prendre(V); hud(p, (EN ? "§cCamera destroyed" : "§cCaméra détruite"), 30); return; }
  const r = p.getRotation(), k = V.z === 3 ? 0.2 : ZOOM[V.z] / ZOOM[0];
  if (now - V.t > 3) { cam.yaw = wrap(cam.yaw + wrap(r.y - V.ry) * (0.35 + 0.65 * k)); cam.pitch = clamp(cam.pitch + (r.x - V.rx) * (0.35 + 0.65 * k), cam.k === "sonde" ? -10 : -70, 89); }
  V.ry = r.y; V.rx = r.x;
  if (Math.abs(r.x) > 70) { V.rx = 0; quiet(() => p.teleport(p.location, { rotation: { x: 0, y: r.y } })); }
  if (absent(p)) suivre(p, cam.pos, 3);
  else { // le corps reste en place
    if (now % 10 === 1) quiet(() => p.addEffect("slowness", 25, { amplifier: 250, showParticles: false }));
    const h = Math.abs(p.location.y - V.la.y); if (h >= 1.5) V.la = { ...p.location }; else if (len(sub(p.location, V.la)) > 0.6) quiet(() => p.teleport(V.la, { rotation: p.getRotation() }));
  }
  V.av = (V.av ?? 0) + ((V.z === 3 ? Math.min(90, (V.at ? len(sub(V.at, cam.pos)) : 110) * 0.6) : 0) - (V.av ?? 0)) * 0.25;
  quiet(() => p.camera.setCamera("minecraft:free", { location: V.av > 0.05 ? add(cam.pos, mul(dirOf(cam.yaw, cam.pitch), V.av)) : cam.pos, rotation: { x: cam.pitch, y: cam.yaw }, easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } }));
  if (now % 100 === 1) quiet(() => p.addEffect("night_vision", 400, { showParticles: false }));
  const down = (b) => quiet(() => p.inputInfo.getButtonState(b)) === ButtonState.Pressed, jump = down(InputButton.Jump);
  if (veutSortir(V, p, 8, cam.k !== "sat")) { fermer(p); return; }
  if (jump && !V.jump) V.use = true;
  if (cam.k === "sat") return survol(V, now, jump);
  const axe = quiet(() => p.inputInfo.getMovementVector()) ?? { x: 0, y: 0 }, big = Math.max(Math.abs(axe.x), Math.abs(axe.y)) > 0.45;
  if (big && !V.axe) {
    if (Math.abs(axe.y) >= Math.abs(axe.x)) zoomer(V, axe.y > 0 ? 1 : -1);
    else { const l = camsDe(p.id, cam.d).filter((c) => c.ok), k = l.indexOf(cam); V.axe = 1; if (l.length > 1) { V.cam = l[(k + (axe.x < 0 ? 1 : l.length - 1)) % l.length]; prendre(V); return; } } // x positif : gauche
  }
  V.axe = big ? 1 : 0;
  V.jump = jump;
  if (V.press) { V.press = false; if (now - V.t > 8) { fermer(p); return; } } // clic gauche : on sort aussi
  const cran = quiet(() => p.selectedSlotIndex) ?? 0; if (V.cran !== undefined && cran !== V.cran) { const d = ((cran - V.cran + 13) % 9) - 4; zoomer(V, d < 0 ? 1 : -1); } V.cran = cran; // molette : zoom
  if (V.use) { V.use = false; if (now >= V.next) { V.next = now + 10; const at = pointe(V); if (at) { marquer(p, at, cam.d); V.note = [(EN ? `§aTarget marked for the team: §f${at.x} ${at.y} ${at.z}` : `§aCible marquée pour l'équipe : §f${at.x} ${at.y} ${at.z}`), now + 50]; } else own(p, "etabli_erreur", 0.6); } }
  if (now % 6 === 0) V.vus = vivants(cam);
  if (now % 6 === 0) for (const o of V.vus.slice(0, 10)) if (o.foe || o.mob) quiet(() => p.spawnParticle("arsenal:cible", o.at));
  if (now % 4) return;
  const list = camsDe(p.id, cam.d), foes = (V.vus ?? []).filter((o) => o.foe), near = foes[0], at = now % 8 === 0 ? (V.at = pointe(V)) : V.at;
  hud(p, (EN ? `${V.note && now < V.note[1] ? V.note[0] : near ? `§cEnemies: ${foes.length}, ${near.n} at ${Math.round(len(sub(near.at, cam.pos)))} m` : `§7${(V.vus ?? []).length ? `${V.vus.length} contact${V.vus.length > 1 ? "s" : ""}` : "nothing to report"}`}
${piratee(cam, p.id) ? "§5§lHACKED " : "§a§l"}${numero(list, cam)}. ${cam.n}§r §f${cap(cam.yaw)} ${Math.round((cam.yaw + 540) % 360)}° §8| §fx${CRAN[V.z]}${at ? ` §8| §f${Math.round(len(sub(at, cam.pos)))} m` : ""} 
§fSneak, left-click or walk back: leave§8 - scroll: zoom - sideways: next camera - jump: mark` : `${V.note && now < V.note[1] ? V.note[0] : near ? `§c${foes.length} ennemi${foes.length > 1 ? "s" : ""} : ${near.n} à ${Math.round(len(sub(near.at, cam.pos)))} m` : `§7${(V.vus ?? []).length ? `${V.vus.length} contact${V.vus.length > 1 ? "s" : ""}` : "rien à signaler"}`}\n${piratee(cam, p.id) ? "§5§lPIRATÉE " : "§a§l"}${numero(list, cam)}. ${cam.n}§r §f${cap(cam.yaw)} ${Math.round((cam.yaw + 540) % 360)}° §8| §fx${CRAN[V.z]}${at ? ` §8| §f${Math.round(len(sub(at, cam.pos)))} m` : ""} \n§fMaj, clic gauche ou reculer : quitter§8 - molette : zoom - côtés : autre caméra - sauter : marquer`), 6);
}
/** Vue satellite : les touches de marche déplacent l'image, la molette change l'altitude, sauter marque */
function survol(V, now, jump) {
  const { p, cam } = V, axe = quiet(() => p.inputInfo.getMovementVector()) ?? { x: 0, y: 0 }, a = (cam.yaw * Math.PI) / 180, k = 0.35 + cam.haut * 0.012, dx = (-Math.sin(a) * axe.y + Math.cos(a) * axe.x) * k, dz = (Math.cos(a) * axe.y + Math.sin(a) * axe.x) * k; cam.pitch = clamp(cam.pitch, 55, 89);
  const x = clamp(cam.pos.x + dx, cam.centre.x - 420, cam.centre.x + 420), z = clamp(cam.pos.z + dz, cam.centre.z - 420, cam.centre.z + 420); const cran = quiet(() => p.selectedSlotIndex) ?? 0; if (V.cran !== undefined && cran !== V.cran) { const d = ((cran - V.cran + 13) % 9) - 4; cam.haut = clamp(cam.haut + (d < 0 ? -16 : 16), 30, 190); own(p, "zoom", 0.4); } V.cran = cran;
  cam.pos = { x, y: cam.pos.y + (Math.min(cam.sol + cam.haut, 312) - cam.pos.y) * 0.2, z }; if (jump && !V.jump) V.use = true; V.jump = jump; if (V.press) { V.press = false; if (now - V.t > 8) { fermer(p); return; } }
  if (V.use) { V.use = false; if (now >= V.next) { V.next = now + 10; const at = pointe(V); if (at) { marquer(p, at, cam.d); V.note = [(EN ? `§aTarget marked for the team: §f${at.x} ${at.y} ${at.z}` : `§aCible marquée pour l'équipe : §f${at.x} ${at.y} ${at.z}`), now + 50]; } } }
  if (now % 6 === 0) { V.vus = vivants(cam); for (const o of V.vus.slice(0, 12)) if (o.foe || o.mob) quiet(() => p.spawnParticle("arsenal:cible", o.at)); } if (now % 4) return; const at = now % 8 === 0 ? (V.at = pointe(V)) : V.at, foes = (V.vus ?? []).filter((o) => o.foe).length;
  hud(p, (EN ? `${V.note && now < V.note[1] ? V.note[0] : foes ? `§cEnemies in sight: ${foes}` : "§7nothing to report"}
§b§lSATELLITE§r §faltitude ${Math.round(cam.haut)} m${at ? ` §8| §f${at.x} ${at.z}` : ""}
§fmovement keys: move§8 - scroll: altitude - jump: mark - §fSneak or left-click: leave` : `${V.note && now < V.note[1] ? V.note[0] : foes ? `§c${foes} ennemi${foes > 1 ? "s" : ""} en vue` : "§7rien à signaler"}\n§b§lSATELLITE§r §faltitude ${Math.round(cam.haut)} m${at ? ` §8| §f${at.x} ${at.z}` : ""}\n§ftouches de marche : se déplacer§8 - molette : altitude - sauter : marquer - §fMaj ou clic gauche : quitter`), 6);
}
boucle(() => { const now = system.currentTick; for (const V of [...vues.values()]) { try { pas(V, now); } catch (e) { noter(e); fermer(V.p); } } }, 1);
world.beforeEvents.itemUse.subscribe((ev) => { const V = vues.get(ev.source.id); if (V) { ev.cancel = true; V.use = true; } });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { const V = vues.get(ev.player.id); if (V) { ev.cancel = true; if (ev.isFirstEvent) V.use = true; } });
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (vues.has(ev.player.id)) ev.cancel = true; });
world.beforeEvents.playerLeave.subscribe(({ player }) => { vues.delete(player.id); });
system.run(() => { fermetures.push((p) => fermer(p)); });
/** Liste de toutes ses caméras */
export async function cameraMenu(p, back) {
  const list = camsDe(p.id, p.dimension.id), here = corps(p), f = new ActionFormData().title((EN ? "Cameras" : "Caméras")).body(list.length ? (EN ? "§7Look around to turn the camera. Scroll to zoom, move sideways to switch cameras. Jump marks a target for the whole team.\n§fTo leave: sneak, left-click, or walk back for a second." : "§7Regarder tourne la caméra. La molette zoome, aller sur les côtés change de caméra. Sauter marque une cible pour toute l'équipe.\n§fPour quitter : Maj (s'accroupir), clic gauche, ou reculer une seconde.") : (EN ? "§7No camera.\n\n§f- Security camera§7: goes on any surface.\n§f- Camera rocket§7: drops a probe under a parachute above the enemy.\n§f- Camera drone§7: you fly it yourself.\n§f- Bases§7: four masts rise from the ground when you look through them." : "§7Aucune caméra.\n\n§f- Caméra de surveillance§7 : se pose sur n'importe quelle surface.\n§f- Fusée caméra§7 : largue une sonde sous parachute au-dessus de l'ennemi.\n§f- Drone caméra§7 : tu le pilotes toi-même.\n§f- Bases§7 : quatre mâts sortent du sol quand on les regarde."));
  for (const [i, c] of list.entries()) f.button((EN ? `${c.ok ? "§1" : "§4"}${i + 1}. ${c.n}${piratee(c, p.id) ? " §5hacked" : ""}\n§8${c.ok ? `${Math.round(flat(c.pos, here))} blocks${c.k === "sonde" ? ", in flight" : ""}` : "no picture"}` : `${c.ok ? "§1" : "§4"}${i + 1}. ${c.n}${piratee(c, p.id) ? " §5piratée" : ""}\n§8${c.ok ? `${Math.round(flat(c.pos, here))} blocs${c.k === "sonde" ? ", en vol" : ""}` : "aucune image"}`), icon(c.k === "sonde" ? FUSEE : c.k === "mat" ? "arsenal:radar" : DOME));
  f.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (list[i]) { system.runTimeout(() => regarder(p, list[i]), 2); return; }
  return back?.();
}

// ===================== DÔMES =====================
world.afterEvents.playerPlaceBlock.subscribe(({ player: p, block }) => {
  if (block.typeId !== DOME) return;
  const l = block.location, f = String(quiet(() => block.permutation.getState(/** @type {any} */ ("minecraft:block_face"))) ?? "up"), n = domes.filter((c) => c.o === p.id).length + 1;
  domes.push({ id: "D" + Date.now().toString(36) + n, d: block.dimension.id, x: l.x, y: l.y, z: l.z, f, o: p.id, n: (EN ? `Dome ${n}` : `Dôme ${n}`) }); save(); own(p, "etabli_visser"); hud(p, (EN ? `§aCamera ${n} online §8- use it, or watch from the tablet` : `§aCaméra ${n} en service §8- utilise-la, ou regarde depuis la tablette`), 60);
});
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => {
  r.registerCustomComponent(DOME, { onPlayerInteract({ player, block }) {
    if (!player || system.currentTick < state(player).menu) return;
    const l = block.location, c = domes.find((o) => o.d === block.dimension.id && o.x === l.x && o.y === l.y && o.z === l.z);
    if (c && friend(c.o, player.id)) regarder(player, dome(c)); else hud(player, (EN ? "§cEnemy camera: break it" : "§cCaméra ennemie : casse-la"), 30);
  } });
});
// ===================== FUSÉE CAMÉRA =====================
async function lancerSonde(p) {
  const t = await pickTarget(p); if (!t) return;
  const from = corps(p), dist = flat({ x: t.cx, z: t.cz }, from);
  if (dist > 1500) { own(p, "etabli_erreur"); hud(p, (EN ? "§cToo far §8(1500 blocks at most)" : "§cTrop loin §8(1500 blocs au plus)"), 50); return; }
  if (!illimite(p)) takeAmmo(p, FUSEE, 1);
  larguer(p.id, p.name, p.dimension, { x: t.cx, z: t.cz }, add(p.location, { x: 0, y: 1.6, z: 0 }), Math.round(20 + dist / 7), p);
}
/** Une fusée part, puis la sonde s'ouvre 55 blocs au-dessus de la cible et descend en 70 secondes */
export function larguer(o, on, dim, t, from, delay, p) {
  sound(dim, "lance_grenades", from, 3); const e = visual(dim, "arsenal:missile_vol", from, undefined, { x: 0, y: 1, z: 0 }); let y = 0;
  const up = boucle(() => { y += 1.4; if (y > 60) { system.clearRun(up); drop(e); return; } const at = add(from, { x: 0, y, z: 0 }); quiet(() => e?.teleport(at)); fx(dim, "flamme", at, { direction: { x: 0, y: -1, z: 0 } }); fx(dim, "sillage_sam", at); }, 1);
  const id = "ars_s" + (serie++), zone = { dimension: dim, from: { x: Math.floor(t.x) - 24, y: 0, z: Math.floor(t.z) - 24 }, to: { x: Math.floor(t.x) + 24, y: 0, z: Math.floor(t.z) + 24 } };
  quiet(() => { world.tickingAreaManager.createTickingArea(id, zone).catch((e) => noter(e)); });
  if (p) hud(p, (EN ? `§aRocket away §8- the probe opens in ${Math.round(delay / 20)} s` : `§aFusée partie §8- la sonde s'ouvre dans ${Math.round(delay / 20)} s`), 70);
  const c = { id: "S" + id, k: "sonde", d: dim.id, o, n: (EN ? `Probe ${sondes.length + 1}` : `Sonde ${sondes.length + 1}`), yaw: 0, home: 0, pitch: 60, ok: false, pos: { x: t.x + 0.5, y: 200, z: t.z + 0.5 }, zone: id, t: 0, hp: 14, e: /** @type {any} */ (undefined) };
  sondes.push(c);
  system.runTimeout(() => {
    const y0 = quiet(() => dim.getTopmostBlock({ x: Math.floor(t.x), z: Math.floor(t.z) })?.location.y) ?? 70, max = quiet(() => dim.heightRange.max) ?? 320;
    c.sol = y0 + 1; c.pos = { x: t.x + 0.5, y: Math.min(max - 6, y0 + 55), z: t.z + 0.5 }; c.e = visual(dim, SONDE, c.pos); quiet(() => c.e.setProperty("arsenal:chute", 1)); c.ok = true; c.end = system.currentTick + 1500;
    sound(dim, "deploiement_radar", c.pos, 3, 1.6); fx(dim, "exp_flash", c.pos, { taille: 0.5 });
    const q = gens().find((x) => x.id === o); if (q && !occupe(q)) { own(q, "radar_bip"); hud(q, (EN ? "§aProbe in place §8- open Cameras on the tablet, or go to the console" : "§aSonde en place §8- ouvre Caméras sur la tablette, ou va au pupitre"), 90); }
  }, delay);
  return c;
}
let serie = 0;
function vieSonde(c, now) {
  if (!c.ok) return true;
  const dim = monde(c.d), bas = c.pos.y <= c.sol + 0.6;
  if (!bas) { c.pos = { x: c.pos.x + Math.sin(now * 0.013) * 0.05, y: c.pos.y - 0.038, z: c.pos.z + Math.cos(now * 0.011) * 0.05 }; quiet(() => { c.e?.clearVelocity(); c.e?.teleport(c.pos); }); } else if (!c.pose) { c.pose = true; quiet(() => c.e?.setProperty("arsenal:chute", 0)); }
  if (now % 10 === 0) c.pitch = Math.min(c.pitch, bas ? 20 : 89);
  if (now < c.end && c.hp > 0) return true;
  c.ok = false; fx(dim, "exp_boule", c.pos, { taille: 0.4 }); sound(dim, "crash", c.pos, 2); drop(c.e); quiet(() => world.tickingAreaManager.removeTickingArea(c.zone)); return false;
}
/** Balle ou éclat : une sonde touchée tombe */
export function toucheSonde(dim, from, d, dmg) {
  const l = len(d) || 1, u = mul(d, 1 / l);
  for (const c of sondes) { if (!c.ok || c.d !== dim.id) continue; const t = sub(c.pos, from), k = clamp(t.x * u.x + t.y * u.y + t.z * u.z, 0, l); if (len(sub(t, mul(u, k))) < 1.6) { c.hp -= dmg; fx(dim, "etincelles", c.pos, { direction: { x: 0, y: 1, z: 0 } }); return true; } }
  return false;
}
boucle(() => {
  const now = system.currentTick;
  if (sondes.length) sondes = sondes.filter((c) => { try { return vieSonde(c, now); } catch (e) { noter(e); return false; } });
  if (now % 20 === 0 && domes.length) { const n = domes.length; domes = domes.filter((c) => { const b = quiet(() => monde(c.d).getBlock({ x: c.x, y: c.y, z: c.z })); const ok = !b || b.typeId === DOME; if (!ok) { c.ok = false; for (const p of gens()) if (p.id === c.o || chef(p, c.o)) hud(p, (EN ? `§c${c.n} destroyed` : `§c${c.n} détruite`), 40); } return ok; }); if (domes.length !== n) save(); }
}, 1);
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId === FUSEE && system.currentTick >= state(p).menu && !occupe(p)) lancerSonde(p).catch(() => { state(p).menu = 0; }); });
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === SONDE && !sondes.some((c) => c.e?.id === entity.id)) entity.remove(); }), 5));
system.runTimeout(() => { domes = quiet(() => JSON.parse(lireMonde(STORE) ?? "[]")) ?? []; }, 2);
