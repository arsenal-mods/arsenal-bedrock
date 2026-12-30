import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { flamber } from "./feu.js";
import { illimite, monde } from "./main.js";
import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, hud, state, creative, takeAmmo, giveItem, ask, explode, destruction, held, worn, hurt, lob, IGNORE } from "./main.js";
import { flying, flat } from "./missiles.js";
import { friend, shoot } from "./radar.js";

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const clear = (dim, a, b, gap = 0.5) => { const t = sub(b, a), d = len(t); return d < 1 || !quiet(() => rayBloc(dim, a, norm(t), { maxDistance: Math.max(0.1, d - gap), includePassableBlocks: false })); };
import { jeu } from "./equipes.js";

// ===================== CALCULATEUR DE TIR =====================
const G_BULLET = 0.025;
/** Correction de chute : relève le tir juste assez pour toucher à la distance mesurée */
export function zero(dir, range, speed) {
  if (!(range > 12)) return dir;
  const n = range / (speed * 0.99), drop_ = (G_BULLET * n * (n - 1)) / 2;
  return norm({ x: dir.x, y: dir.y + Math.max(0, drop_) / range, z: dir.z });
}
/** Point à viser pour une cible qui bouge : un cercle vert, visible du tireur seul */
export function lead(p, s, g, now) {
  if (now % 2) return;
  const eye = p.getHeadLocation(), v = p.getViewDirection();
  let at, vel, best = 0.996;
  for (const m of flying) { // avions et drones
    if (!m.entity || m.phase === "crash" || m.dim.id !== p.dimension.id) continue;
    const t = sub(m.pos, eye), d = len(t), k = dot(norm(t), v);
    if (k > best && d < g.range) { best = k; at = m.pos; vel = m.vel; s.range = d; }
  }
  if (!at && s.aimed?.isValid) quiet(() => { at = add(s.aimed.location, { x: 0, y: 1, z: 0 }); vel = s.aimed.getVelocity(); });
  if (!at || Math.hypot(vel.x, vel.z) < 0.06) return;
  const n = len(sub(at, eye)) / g.speed;
  quiet(() => p.spawnParticle("arsenal:avance", add(at, mul(vel, n))));
}

// ===================== MORTIER =====================
const M_G = 0.045, DRAG = 0.995, M_MIN = 14, M_MAX = 150;
/** Solution de tir : point visé, ou cible du désignateur si on vise le ciel */
export function mortar(p) {
  const eye = p.getHeadLocation(), v = p.getViewDirection(), hit = v.y < 0.55 ? quiet(() => rayBloc(p.dimension, eye, v, { maxDistance: M_MAX + 20, includePassableBlocks: false })) : undefined;
  let to = hit && add(hit.block.location, hit.faceLocation), mark = false;
  if (!to) { const c = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:cible")))); if (c?.d === p.dimension.id) { to = { x: c.x + 0.5, y: c.y + 1, z: c.z + 0.5 }; mark = true; } }
  if (!to) return { err: (EN ? "Aim at the ground, or mark a target with the designator" : "Vise le sol, ou marque une cible au désignateur") };
  const from = add(eye, { x: 0, y: 0.6, z: 0 }), d = flat(to, from);
  if (d < M_MIN) return { err: (EN ? `Too close §8(${Math.round(d)} m, ${M_MIN} at least)` : `Trop près §8(${Math.round(d)} m, ${M_MIN} au moins)`) };
  if (d > M_MAX) return { err: (EN ? `Too far §8(${Math.round(d)} m, ${M_MAX} at most)` : `Trop loin §8(${Math.round(d)} m, ${M_MAX} au plus)`) };
  const T = Math.round(46 + d * 0.32), reach = (1 - DRAG ** T) / (1 - DRAG);
  return { d, T, mark, from, to, vel: { x: (to.x - from.x) / reach, y: (to.y - from.y) / T + (M_G * (T + 1)) / 2, z: (to.z - from.z) / reach } };
}
export function fireMortar(p, sol, ammo) {
  const o = lob(p, sol.from, sol.vel, { gravity: M_G, life: sol.T + 60, ammo });
  if (o) system.runTimeout(() => sound(p.dimension, "mortier_siffle", sol.to, 3, 1), Math.max(1, sol.T - 41));
}

// ===================== LANCE-FLAMMES =====================
export function flame(p, g, view, now) {
  const dim = p.dimension, eye = p.getHeadLocation(), right = norm({ x: -view.z, y: 0, z: view.x }), aim = p.isSneaking, from = add(add(eye, mul(view, 1.5)), add(mul(right, aim ? 0 : 0.26), { x: 0, y: aim ? -0.16 : -0.26, z: 0 }));
  fx(dim, "jet_flammes", from, { direction: norm(add(view, mul(p.getVelocity(), 0.4))) });
  if (now % 3 === 0) fx(dim, "jet_fumee", add(from, mul(view, 3)), { direction: view });
  if (now % 3) return;
  const wet = quiet(() => dim.getBlock(eye)?.isLiquid);
  if (wet) return; if (now % 15 === 0) flamber(dim, add(from, mul(view, 3)), 5, (EN ? "Flamethrower" : "Lance-flammes"));
  const hit = quiet(() => rayBloc(dim, eye, view, { maxDistance: g.range, includePassableBlocks: false, includeLiquidBlocks: true })), reach = hit ? len(sub(add(hit.block.location, hit.faceLocation), eye)) : g.range;
  for (const e of quiet(() => dim.getEntities({ location: p.location, maxDistance: g.range + 1, excludeTypes: IGNORE })) ?? []) {
    if (e.id === p.id || !e.getComponent("minecraft:health")) continue;
    const at = add(e.location, { x: 0, y: 0.9, z: 0 }), t = sub(at, eye), d = len(t);
    if (dot(norm(t), view) < (d < 3 ? 0.75 : 0.955) || d > g.range || !clear(dim, eye, at)) continue;
    if (e.typeId === "minecraft:player" && friend(p.id, e.id)) continue;
    hurt(e, 3.6 * (g.boost ?? 1), p, false, true); quiet(() => e.setOnFire(7, true));
  }
  if (!hit || hit.block.isLiquid) return;
  const n = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], East: [1, 0, 0], West: [-1, 0, 0] }[hit.face], at = add(eye, mul(view, Math.max(0.5, reach - 0.3)));
  fx(dim, "nappe", at);
  if (destruction() && Math.random() < 0.45) quiet(() => { const f = dim.getBlock(add(hit.block.location, { x: n[0], y: n[1], z: n[2] })); if (f?.isAir) f.setType("minecraft:fire"); });
}

// ===================== FUSIL ANTI-DRONE =====================
/** Coupe la liaison radio des drones dans un cône ; les drones à fibre optique y sont insensibles */
export function jam(p, g, view, now) {
  const dim = p.dimension, eye = p.getHeadLocation(), from = add(eye, add(mul(view, 1.8), { x: 0, y: -0.16, z: 0 }));
  if (now % 3 === 0) fx(dim, "onde_brouillage", from, { direction: view });
  let n = 0, fibre = 0, down = 0;
  for (const m of flying) {
    if (!m.entity || m.phase !== "vol" || m.dim.id !== dim.id || (m.plane !== "drone" && m.plane !== "recon") || (m.oid !== p.id && friend(p.id, m.oid))) continue;
    const t = sub(m.pos, eye), d = len(t);
    if (d > g.range || dot(norm(t), view) < 0.972) continue;
    if (m.fibre) { fibre++; continue; }
    n++; m.jam = (m.jam ?? 0) + 1.5 - d / g.range;
    const flou = Math.min(0.55, 0.08 + m.jam * 0.03); m.pos = add(m.pos, { x: rnd(flou), y: rnd(flou * 0.7) - 0.02 * m.jam * 0.3, z: rnd(flou) }); if (m.dir) m.dir = norm(add(m.dir, { x: rnd(flou * 0.5), y: rnd(flou * 0.4), z: rnd(flou * 0.5) }));
    if (now % 4 === 0) fx(dim, "etincelles_iem", m.pos, { direction: { x: 0, y: 1, z: 0 } });
    if (m.jam > (m.plane === "recon" ? 34 : 13)) { sound(dim, "drone_brouille", m.pos, 5); shoot(m); down++; }
  }
  const s = /** @type {any} */ (state(p));
  if (down) { own(p, "elimine"); s.jammed = (s.jamAt > now - 60 ? s.jammed ?? 0 : 0) + down; s.jamAt = now; hud(p, (EN ? `§b${s.jammed} drone${s.jammed > 1 ? "s" : ""} neutralized` : `§b${s.jammed} drone${s.jammed > 1 ? "s" : ""} neutralisé${s.jammed > 1 ? "s" : ""}`), 24); }
  else if (now % 5 === 0 && (n || fibre)) hud(p, n ? (EN ? `§bLink cut: §f${n} drone${n > 1 ? "s" : ""}` : `§bLiaison coupée : §f${n} drone${n > 1 ? "s" : ""}`) : (EN ? "§6Fiber-optic drone: jamming has no effect" : "§6Drone à fibre optique : le brouillage est sans effet"), 8);
}

// ===================== FUMIGÈNE =====================
let screens = [];
export function smoke(dim, pos) { sound(dim, "tube_verrou", pos, 1); sound(dim, "gaz", pos, 1.6); screens.push({ dim, pos, age: 0 }); if (screens.length > 10) screens.shift(); }
const radius = (c) => Math.min(7.5, 1.5 + c.age * 0.09);
/** Un écran de fumée coupe-t-il la ligne de vue ? */
export function smoky(dim, a, b) {
  const t = sub(b, a), l = len(t), u = norm(t);
  return screens.some((c) => { if (c.dim.id !== dim.id || c.age < 25) return false; const q = sub(add(c.pos, { x: 0, y: 1.5, z: 0 }), a), k = Math.max(0, Math.min(l, dot(q, u))); return len(sub(q, mul(u, k))) < radius(c) * 0.75; });
}
function tendSmoke(now) {
  screens = screens.filter((c) => {
    const r = radius(c); c.age++;
    if (c.age < 420) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r; fx(c.dim, "ecran_fumee", add(c.pos, { x: Math.cos(a) * d, y: 0.3 + Math.random() * 2.8, z: Math.sin(a) * d }), { couleur: { x: 0.88, y: 0.89, z: 0.92 } }); }
    if (c.age % 20 === 0) for (const e of quiet(() => c.dim.getEntities({ location: c.pos, maxDistance: r, families: ["monster"] })) ?? []) quiet(() => { e.addEffect("slowness", 50, { amplifier: 1, showParticles: false }); e.addEffect("weakness", 50, { amplifier: 1, showParticles: false }); });
    return c.age < 560;
  });
}

// ===================== THERMITE =====================
let burns = [];
export function thermite(dim, pos, owner) { flamber(dim, pos, 40, (EN ? "Thermite Grenade" : "Grenade incendiaire")); fx(dim, "exp_flash", pos, { taille: 1.4 }); fx(dim, "exp_boule", pos, { taille: 0.5 }); sound(dim, "flammes_allume", pos, 2); sound(dim, "thermite", pos, 2.2); burns.push({ dim, pos: add(pos, { x: 0, y: 0.1, z: 0 }), owner, age: 0, deep: 0 }); }
function tendBurns(now) {
  burns = burns.filter((c) => {
    c.age++;
    fx(c.dim, "thermite", c.pos); if (c.age % 2) fx(c.dim, "nappe", c.pos); if (c.age % 5 === 0) { fx(c.dim, "jet_fumee", c.pos, { direction: { x: 0, y: 1, z: 0 } }); fx(c.dim, "exp_flash", c.pos, { taille: 0.5 }); }
    if (c.age % 8 === 0) for (const e of quiet(() => c.dim.getEntities({ location: c.pos, maxDistance: 3, excludeTypes: IGNORE })) ?? []) if (e.getComponent("minecraft:health")) { hurt(e, 4, c.owner?.isValid ? c.owner : undefined, false, true); quiet(() => e.setOnFire(6, true)); }
    if (c.age % 16 === 0 && c.deep < 5 && destruction()) quiet(() => { // fond le bloc du dessous, même du fer
      const b = c.dim.getBlock(add(c.pos, { x: 0, y: -0.6, z: 0 }));
      if (b && !b.isAir && !b.isLiquid && !/bedrock|obsidian|barrier|command|portal|netherite/.test(b.typeId)) { b.setType("minecraft:air"); c.pos = { x: c.pos.x, y: Math.floor(c.pos.y - 0.6) + 0.1, z: c.pos.z }; c.deep++; sound(c.dim, "random.fizz", c.pos, 1.5, 0.7); }
    });
    if (c.age % 30 === 0 && destruction()) quiet(() => { const b = c.dim.getBlock(add(c.pos, { x: rnd(3), y: 0.4, z: rnd(3) })); if (b?.isAir) b.setType("minecraft:fire"); });
    return c.age < 100;
  });
}

// ===================== MINES =====================
const MINE = "arsenal:mine_posee", BOOM_MINE = { power: 3, radius: 6, dmg: 46, fire: false, size: 1.05, snd: "explosion_grenade" };
let mines = [];
/** @type {Map<string, any>} */
const shells = new Map();
const keep = () => quiet(() => garderMonde("arsenal:mines", JSON.stringify(mines.filter((m) => !m.off).slice(-150).map(({ id, d, x, y, z, o, lot }) => ({ id, lot, d, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), o })))));
function shellOf(m, dim) {
  let e = shells.get(m.id);
  if (e?.isValid) return;
  e = quiet(() => dim.getEntities({ type: MINE, location: m, maxDistance: 0.5 }))?.[0] ?? quiet(() => dim.spawnEntity(MINE, m));
  if (e) shells.set(m.id, e);
}
const unearth = (m) => { mines = mines.filter((o) => o !== m); const e = shells.get(m.id); shells.delete(m.id); quiet(() => e?.remove()); keep(); };
/** Mines d'une base : posées et retirées avec elle */
export function bury(dim, at, owner, lot) { const m = { id: Math.random().toString(36).slice(2), d: dim.id, x: at.x, y: at.y, z: at.z, o: owner, lot, arm: system.currentTick + 60 }; mines.push(m); shellOf(m, dim); keep(); sound(dim, "mine_arme", at, 0.7); }
export function unbury(lot) { for (const m of mines.filter((o) => o.lot === lot)) unearth(m); }
function useMine(p) {
  const s = state(p), now = system.currentTick;
  if (now < s.next) return;
  s.next = now + 10;
  if (p.isSneaking) {
    const m = mines.filter((o) => o.o === p.id && o.d === p.dimension.id && len(sub(o, p.location)) < 4).sort((a, b) => len(sub(a, p.location)) - len(sub(b, p.location)))[0];
    if (m) { unearth(m); if (!illimite(p)) giveItem(p, "arsenal:mine", 1); sound(p.dimension, "tube_mis", p.location, 0.7); hud(p, (EN ? "§fMine recovered" : "§fMine récupérée"), 30); return; }
  }
  const hit = quiet(() => rayBloc(p.dimension, p.getHeadLocation(), p.getViewDirection(), { maxDistance: 5.5, includePassableBlocks: false }));
  if (!hit || hit.face !== "Up") { hud(p, (EN ? "§7Aim at the ground, within 5 blocks" : "§7Vise le sol, à moins de 5 blocs"), 30); return; }
  if (!illimite(p)) takeAmmo(p, "arsenal:mine", 1);
  const at = add(hit.block.location, hit.faceLocation), m = { id: now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), d: p.dimension.id, x: at.x, y: at.y, z: at.z, o: p.id, arm: now + 40 };
  mines.push(m); shellOf(m, p.dimension); keep(); sound(p.dimension, "mine_arme", at, 1);
  hud(p, (EN ? `§aMine placed §8- armed in 2 s, harmless to you and your allies (${mines.filter((o) => o.o === p.id).length})` : `§aMine posée §8- armée dans 2 s, sans danger pour toi et tes alliés (${mines.filter((o) => o.o === p.id).length})`), 50);
}
function tendMines(now) {
  const ps = gens().map((p) => ({ d: p.dimension.id, l: p.location })); let i = 0;
  for (const m of [...mines]) {
    if (jeu.b && !m.off && now >= (m.arm ?? 0) && now % 12 < 4) for (const q of gens()) if (q.dimension.id === m.d && q.id !== m.o && !friend(m.o, q.id) && len(sub(q.location, m)) < 4.2) own(q, "bip", 0.9, 1.6); // un bip à trois blocs : une chance de s'arrêter
    if (m.off || now < (m.arm ?? 0) || ((jeu.b || Math.floor(now / 4 + i++) % 4) && !ps.some(({ d, l }) => d === m.d && Math.abs(l.x - m.x) < 2.6 && Math.abs(l.z - m.z) < 2.6 && Math.abs(l.y - m.y) < 3))) continue; // les créatures sont cherchées plus rarement
    const dim = monde(m.d), under = quiet(() => dim.getBlock({ x: m.x, y: m.y - 0.3, z: m.z }));
    if (!under) continue; // zone non chargée
    shellOf(m, dim);
    if (under.isAir) { unearth(m); quiet(() => dim.spawnItem(new ItemStack("arsenal:mine", 1), m)); continue; }
    const foot = quiet(() => dim.getEntities({ location: m, maxDistance: 1.7, excludeTypes: IGNORE }))?.find((e) => Math.abs(e.location.y - m.y) < 1.2 && e.getComponent("minecraft:health") && !(e.typeId === "minecraft:player" && friend(m.o, e.id)));
    if (!foot) continue;
    m.off = true; sound(dim, "mine_declic", m, 1.4);
    system.runTimeout(() => { unearth(m); fx(dim, "exp_debris", m, { taille: 1.2 }); explode(dim, add(m, { x: 0, y: 0.3, z: 0 }), BOOM_MINE, gens().find((o) => o.id === m.o)); }, 6);
  }
}
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === MINE && !mines.some((m) => len(sub(m, entity.location)) < 0.6)) entity.remove(); }), 6));
system.runTimeout(() => { mines = quiet(() => JSON.parse(lireMonde("arsenal:mines") ?? "[]")) ?? []; }, 1);

// ===================== TROUSSE DE SOIN =====================
function heal(p) {
  const s = /** @type {any} */ (state(p)), now = system.currentTick, hp = p.getComponent("minecraft:health");
  if (now < s.next || s.healing) return;
  const mate = p.isSneaking ? gens().find((o) => o.id !== p.id && o.dimension.id === p.dimension.id && len(sub(o.location, p.location)) < 3.5) : undefined, who = mate ?? p, h = mate ? mate.getComponent("minecraft:health") : hp;
  if (!h || h.currentValue >= h.effectiveMax) { hud(p, mate ? (EN ? "§aYour ally is in top shape" : "§aTon allié est en pleine forme") : (EN ? "§aYou are already in top shape" : "§aTu es déjà en pleine forme"), 30); return; }
  s.healing = true; s.next = now + 62; sound(p.dimension, "soin", p.location, 0.9); quiet(() => p.addEffect("slowness", 45, { amplifier: 2, showParticles: false }));
  for (let k = 1; k <= 10; k++) system.runTimeout(() => { if (s.healing && p.isValid) hud(p, (EN ? `§aHealing §f${"|".repeat(k * 2)}§8${"|".repeat(20 - k * 2)}` : `§aSoin §f${"|".repeat(k * 2)}§8${"|".repeat(20 - k * 2)}`), 5); }, k * 4);
  system.runTimeout(() => quiet(() => {
    s.healing = false;
    if (!p.isValid || held(p)?.typeId !== "arsenal:trousse" || !who.isValid) { hud(p, (EN ? "§cHealing interrupted" : "§cSoin interrompu"), 30); return; }
    if (!illimite(p)) takeAmmo(p, "arsenal:trousse", 1);
    const c = who.getComponent("minecraft:health"); c.setCurrentValue(Math.min(c.effectiveMax, c.currentValue + 14));
    for (const x of ["poison", "wither", "nausea", "blindness", "weakness", "fatal_poison"]) who.removeEffect(x);
    who.addEffect("regeneration", 100, { showParticles: false }); who.extinguishFire(false); state(who).deaf = 0;
    fx(who.dimension, "soin", add(who.location, { x: 0, y: 1, z: 0 })); hud(p, mate ? (EN ? `§a${mate.name} is healed` : `§a${mate.name} est soigné`) : (EN ? "§aHealed" : "§aSoigné"), 30);
  }), 43);
}

// ===================== LUNETTES THERMIQUES =====================
const VISION = "arsenal:vision", HOT = { x: 1, y: 0.22, z: 0.1 }, WARM = { x: 1, y: 0.78, z: 0.2 }, MAN = { x: 0.3, y: 0.85, z: 1 };
const seen = (e, f) => quiet(() => e.getComponent("minecraft:type_family")?.hasTypeFamily(f));
function thermal(p, now) {
  const s = /** @type {any} */ (state(p)), on = quiet(() => worn(p, EquipmentSlot.Head)?.typeId) === VISION;
  s.bat ??= 600; if (on && !s.froid) { s.bat -= 4; if (s.bat <= 0) { s.froid = true; own(p, "clic"); quiet(() => p.removeEffect("night_vision")); } } else { s.bat = Math.min(600, s.bat + 3); if (s.froid && s.bat > 300) s.froid = false; } if (on && now % 20 === 0 && (s.bat < 200 || s.froid)) hud(p, s.froid ? (EN ? `§6Goggles: battery charging §f${Math.round(s.bat / 6)}%` : `§6Lunettes : batterie en charge §f${Math.round(s.bat / 6)} %`) : (EN ? `§6Goggles: battery §f${Math.round(s.bat / 6)}%` : `§6Lunettes : batterie §f${Math.round(s.bat / 6)} %`), 22); if (on && s.froid) return;
  if (on !== !!s.thermal) { s.thermal = on; own(p, on ? "vision_on" : "clic", 0.8); if (!on) quiet(() => p.removeEffect("night_vision")); }
  if (!on) return;
  if (now % 40 < 4) quiet(() => p.addEffect("night_vision", 300, { showParticles: false }));
  const eye = p.getHeadLocation(), v = p.getViewDirection();
  let n = 0;
  for (const e of quiet(() => p.dimension.getEntities({ location: p.location, maxDistance: 64, excludeTypes: IGNORE, closest: 40 })) ?? []) {
    if (e.id === p.id || n >= 22 || !e.getComponent("minecraft:health")) continue;
    const at = add(e.location, { x: 0, y: 1, z: 0 }), t = sub(at, eye);
    if (dot(norm(t), v) < 0.5 || !clear(p.dimension, eye, at, 0.8)) continue; // la chaleur traverse la fumée, pas les murs
    n++; mark(p, at, e.typeId === "minecraft:player" ? MAN : seen(e, "monster") ? HOT : WARM);
  }
}
import { MolangVariableMap } from "@minecraft/server";
const boucle = boucles("plus");
const mark = (p, at, c) => quiet(() => { const m = new MolangVariableMap(); m.setVector3("variable.couleur", c); p.spawnParticle("arsenal:chaleur", at, m); });

// ===================== MANUEL =====================
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const id = itemStack.typeId;
  if (system.currentTick < state(p).menu) return;
  if (id === "arsenal:mine") useMine(p);
  else if (id === "arsenal:trousse") heal(p);
});
boucle(() => {
  const now = system.currentTick;
  if (screens.length) tendSmoke(now);
  if (burns.length) tendBurns(now);
  if (mines.length && now % 4 === 0) tendMines(now);
  if (now % 4 === 0) for (const p of gens()) quiet(() => thermal(p, now));
}, 1);
