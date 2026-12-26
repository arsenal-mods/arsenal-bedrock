import { flamber } from "./feu.js";
import { illimite, monde } from "./main.js";
import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, hud, state, creative, takeAmmo, giveItem, ask, explode, destruction, held, worn, hurt, lob, IGNORE } from "./main.js";
import { flying, flat } from "./missiles.js";
import { friend, shoot } from "./radar.js";

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const clear = (dim, a, b, gap = 0.5) => { const t = sub(b, a), d = len(t); return d < 1 || !quiet(() => dim.getBlockFromRay(a, norm(t), { maxDistance: Math.max(0.1, d - gap), includePassableBlocks: false })); };
import { jeu } from "./equipes.js";
import { REGLES_T } from "./tntwars.js";
import { essaiMenu } from "./essai.js";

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
  const eye = p.getHeadLocation(), v = p.getViewDirection(), hit = v.y < 0.55 ? quiet(() => p.dimension.getBlockFromRay(eye, v, { maxDistance: M_MAX + 20, includePassableBlocks: false })) : undefined;
  let to = hit && add(hit.block.location, hit.faceLocation), mark = false;
  if (!to) { const c = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:cible")))); if (c?.d === p.dimension.id) { to = { x: c.x + 0.5, y: c.y + 1, z: c.z + 0.5 }; mark = true; } }
  if (!to) return { err: "Vise le sol, ou marque une cible au désignateur" };
  const from = add(eye, { x: 0, y: 0.6, z: 0 }), d = flat(to, from);
  if (d < M_MIN) return { err: `Trop près §8(${Math.round(d)} m, ${M_MIN} au moins)` };
  if (d > M_MAX) return { err: `Trop loin §8(${Math.round(d)} m, ${M_MAX} au plus)` };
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
  if (wet) return; if (now % 15 === 0) flamber(dim, add(from, mul(view, 3)), 5, "Lance-flammes");
  const hit = quiet(() => dim.getBlockFromRay(eye, view, { maxDistance: g.range, includePassableBlocks: false, includeLiquidBlocks: true })), reach = hit ? len(sub(add(hit.block.location, hit.faceLocation), eye)) : g.range;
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
  if (down) { own(p, "elimine"); s.jammed = (s.jamAt > now - 60 ? s.jammed ?? 0 : 0) + down; s.jamAt = now; hud(p, `§b${s.jammed} drone${s.jammed > 1 ? "s" : ""} neutralisé${s.jammed > 1 ? "s" : ""}`, 24); }
  else if (now % 5 === 0 && (n || fibre)) hud(p, n ? `§bLiaison coupée : §f${n} drone${n > 1 ? "s" : ""}` : "§6Drone à fibre optique : le brouillage est sans effet", 8);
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
export function thermite(dim, pos, owner) { flamber(dim, pos, 40, "Grenade incendiaire"); fx(dim, "exp_flash", pos, { taille: 1.4 }); fx(dim, "exp_boule", pos, { taille: 0.5 }); sound(dim, "flammes_allume", pos, 2); sound(dim, "thermite", pos, 2.2); burns.push({ dim, pos: add(pos, { x: 0, y: 0.1, z: 0 }), owner, age: 0, deep: 0 }); }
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
const keep = () => quiet(() => world.setDynamicProperty("arsenal:mines", JSON.stringify(mines.filter((m) => !m.off).slice(-150).map(({ id, d, x, y, z, o, lot }) => ({ id, lot, d, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), o })))));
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
    if (m) { unearth(m); if (!illimite(p)) giveItem(p, "arsenal:mine", 1); sound(p.dimension, "tube_mis", p.location, 0.7); hud(p, "§fMine récupérée", 30); return; }
  }
  const hit = quiet(() => p.dimension.getBlockFromRay(p.getHeadLocation(), p.getViewDirection(), { maxDistance: 5.5, includePassableBlocks: false }));
  if (!hit || hit.face !== "Up") { hud(p, "§7Vise le sol, à moins de 5 blocs", 30); return; }
  if (!illimite(p)) takeAmmo(p, "arsenal:mine", 1);
  const at = add(hit.block.location, hit.faceLocation), m = { id: now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), d: p.dimension.id, x: at.x, y: at.y, z: at.z, o: p.id, arm: now + 40 };
  mines.push(m); shellOf(m, p.dimension); keep(); sound(p.dimension, "mine_arme", at, 1);
  hud(p, `§aMine posée §8- armée dans 2 s, sans danger pour toi et tes alliés (${mines.filter((o) => o.o === p.id).length})`, 50);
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
system.runTimeout(() => { mines = quiet(() => JSON.parse(String(world.getDynamicProperty("arsenal:mines") ?? "[]"))) ?? []; }, 1);

// ===================== TROUSSE DE SOIN =====================
function heal(p) {
  const s = /** @type {any} */ (state(p)), now = system.currentTick, hp = p.getComponent("minecraft:health");
  if (now < s.next || s.healing) return;
  const mate = p.isSneaking ? gens().find((o) => o.id !== p.id && o.dimension.id === p.dimension.id && len(sub(o.location, p.location)) < 3.5) : undefined, who = mate ?? p, h = mate ? mate.getComponent("minecraft:health") : hp;
  if (!h || h.currentValue >= h.effectiveMax) { hud(p, mate ? "§aTon allié est en pleine forme" : "§aTu es déjà en pleine forme", 30); return; }
  s.healing = true; s.next = now + 62; sound(p.dimension, "soin", p.location, 0.9); quiet(() => p.addEffect("slowness", 45, { amplifier: 2, showParticles: false }));
  for (let k = 1; k <= 10; k++) system.runTimeout(() => { if (s.healing && p.isValid) hud(p, `§aSoin §f${"|".repeat(k * 2)}§8${"|".repeat(20 - k * 2)}`, 5); }, k * 4);
  system.runTimeout(() => quiet(() => {
    s.healing = false;
    if (!p.isValid || held(p)?.typeId !== "arsenal:trousse" || !who.isValid) { hud(p, "§cSoin interrompu", 30); return; }
    if (!illimite(p)) takeAmmo(p, "arsenal:trousse", 1);
    const c = who.getComponent("minecraft:health"); c.setCurrentValue(Math.min(c.effectiveMax, c.currentValue + 14));
    for (const x of ["poison", "wither", "nausea", "blindness", "weakness", "fatal_poison"]) who.removeEffect(x);
    who.addEffect("regeneration", 100, { showParticles: false }); who.extinguishFire(false); state(who).deaf = 0;
    fx(who.dimension, "soin", add(who.location, { x: 0, y: 1, z: 0 })); hud(p, mate ? `§a${mate.name} est soigné` : "§aSoigné", 30);
  }), 43);
}

// ===================== LUNETTES THERMIQUES =====================
const VISION = "arsenal:vision", HOT = { x: 1, y: 0.22, z: 0.1 }, WARM = { x: 1, y: 0.78, z: 0.2 }, MAN = { x: 0.3, y: 0.85, z: 1 };
const seen = (e, f) => quiet(() => e.getComponent("minecraft:type_family")?.hasTypeFamily(f));
function thermal(p, now) {
  const s = /** @type {any} */ (state(p)), on = quiet(() => worn(p, EquipmentSlot.Head)?.typeId) === VISION;
  s.bat ??= 600; if (on && !s.froid) { s.bat -= 4; if (s.bat <= 0) { s.froid = true; own(p, "clic"); quiet(() => p.removeEffect("night_vision")); } } else { s.bat = Math.min(600, s.bat + 3); if (s.froid && s.bat > 300) s.froid = false; } if (on && now % 20 === 0 && (s.bat < 200 || s.froid)) hud(p, s.froid ? `§6Lunettes : batterie en charge §f${Math.round(s.bat / 6)} %` : `§6Lunettes : batterie §f${Math.round(s.bat / 6)} %`, 22); if (on && s.froid) return;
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
const mark = (p, at, c) => quiet(() => { const m = new MolangVariableMap(); m.setVector3("variable.couleur", c); p.spawnParticle("arsenal:chaleur", at, m); });

// ===================== MANUEL =====================
const PAGES = () => [
  ["Artillerie", "art_caesar", "§lDix-sept pièces§r\nBlindés : PzH 2000, M109A7, 2S19 Msta-S, K9, 2S7 Pion. Sur camion : CAESAR, Archer. Tractés : M777, D-30, canon de 75, Grosse Bertha. Roquettes : HIMARS, M270, Grad, Smerch, TOS-1A, Katioucha.\n\n§lTirer§r\nPose la pièce sur un terrain dégagé, ouvre son menu, choisis la cible, puis §4FEU§r. Un §ftir de réglage§r d'abord : les coups suivants tombent deux fois plus près.\n\n§lFaçons de tirer§r\nSalve, coups simultanés (plusieurs obus, une seule arrivée), barrage roulant, harcèlement. Dans la tablette, Attaquer, puis §fTout sur une cible§r fait tirer toutes tes pièces ensemble.\n\n§lEn face§r\nLa Gatling abat une partie des obus. La DCA les ignore, sauf les grosses roquettes. Et au troisième coup, un radar ennemi trouve ta pièce : déplace-la, ou active la §fcontre-batterie§r sur les tiennes."],
  ["Tablette d'opérateur : préparer une partie", "console_operateur", "§lTrois clics§r\nChoisis une famille, une partie, puis §2Lancer§r. Les bases se construisent autour de toi et l'ordinateur tient les places vides.\n\n§lLa fiche§r\nUne ligne par réglage : joueurs, but, terrain, rythme, armes, règles spéciales, événements, équilibre. Touche une ligne pour la changer.\n\n§lBut§r\nRéacteur, siège, domination, démolition, course aux ogives, vol de noyaux, extinction, prise de la salle. Détruire le réacteur gagne toujours.\n\n§lDéroulement§r\nChacun son tour, escalade en trois actes, roulette, réserve limitée, manches.\n\n§lGarder§r\nEnregistre ta partie sous un nom : elle revient dans « Mes parties ». Pendant le jeu, la console change les règles en direct et programme des événements."],
  ["Filets anti-drones", "cable", "§lUn toit de mailles§r\nChaque base tend un grand filet sur mâts. Les côtés sont fermés par des rideaux jusqu'au sol. Un drone ennemi qui touche une maille explose dehors, sans rien abîmer. §6Un drone FPV piloté s'y prend toujours, même le tien§r : tu peux donc l'essayer seul. Chaque prise fait un trou : une grosse nuée finit par passer. Le filet se répare seul, vite au calme, lentement sous le feu.\n\n§lTes tirs passent§r\nDevant tes missiles, tes intercepteurs, tes roquettes et tes canons, le panneau s'enroule avant le passage puis se referme. Un missile ennemi n'est pas arrêté : il traverse et déchire.\n\n§lPasser quand même§r\nPercer le filet au missile, ou user un panneau : le quatrième drone au même endroit passe. Pour l'essayer ou l'enrouler : tablette, Défendre."],
  ["La Ligne de feu", "camion_lourd", "§lLe but§r\nChaque base cache §ftrois organes vitaux§7 parmi ses onze premiers étages. Détruis les trois et elle tombe. Deux leurres essaient de te tromper. Tous les étages peuvent être touchés : le fond n'est pas plus sûr que le haut.\n\n§lAlterne§r\nToujours faire la même chose marche de moins en moins : l'ennemi lit ton jeu. Tirer affaiblit ta défense quelques secondes.\n\n§lRien n'est perdu§r\nQuand un organe tombe, tes cloisons se verrouillent quarante secondes, et la base en retard encaisse un peu moins.\n\n§lTrois endroits, un seul toi§r\n§eAu train§r : reste à moins de dix blocs de la locomotive. Si l'autre est chez lui, elle file. Arrivée au bout, elle ouvre trois étages.\n§cÀ la frappe§r : sa base se défend mal quand il est dehors, et ton coup au but fait reculer son train.\n§bEn défense§r : un missile abattu à la main renvoie un tir sur la base qui l'a lancé.\n\n§lLe face-à-face§r\nUn gros missile arrive ? Accroupis-toi quand l'écran le propose. L'un guide, l'autre tire : regardez à gauche ou à droite.\n\n§lLa voie§r\nC4, mines, mortier ou roquettes la coupent quarante secondes. L'outil de réparation la rétablit.\n\n§lÀ trois§r\nTire sur l'aiguillage, au centre : le train ira chez quelqu'un d'autre."],
  ["Les moments forts", "camion_lourd", "§lDépart§r\nTous tes silos sont prêts à la première seconde : émetteur, puis Soutiens.\n\n§lLe convoi§r\nUn camion blindé traverse la carte. Reste cinq secondes à côté pour le détourner. S'il arrive chez toi, tes coups font moitié plus mal pendant 75 secondes et tes étages se réparent de 20 %. Les autres peuvent le reprendre, ou le détruire à l'arme et au missile.\n\n§lLes dégâts montent§r\nAprès huit minutes à deux, six minutes à trois, tout frappe un peu plus fort chaque minute. Il n'y a jamais de limite de temps.\n\n§lLe baroud d'honneur§r\nLa première fois que ton réacteur lâche, tu as 45 secondes et tous tes silos prêts. Remplis la barre de dégâts et il repart à 20 %. Une seule fois par base.\n\n§lLe film de la fin§r\nLes trois plus beaux coups sont rejoués, puis chacun reçoit son titre."],
  ["Plus beau : Vibrant Visuals", "jumelles", "§lLe réglage§r\nParamètres, Vidéo, mode graphique : choisis §fVibrant Visuals§7 si ton appareil le propose.\n\nLe métal brille, le béton reste mat, les écrans, les liserés et le réacteur rayonnent. Le mod reste soigné aussi dans le mode normal.\n\n§lSi ça rame§r\nDans le même menu, prends le réglage qui favorise les performances, ou baisse les ombres et la brume."],
  ["TNT Wars", "boutefeu", "§lOù le lancer§r\nConsole d'opérateur, puis TNT Wars. À deux ou à trois, l'ordinateur tient les places vides. L'arène se construit dans le ciel au-dessus de toi et disparaît à la fin. Ton inventaire est mis de côté, puis rendu.\n\n" + REGLES_T],
  ["À trois, et les variantes", "piece", "§lDiplomatie§r\nÉmetteur, puis Diplomatie. Un pacte dure trois minutes : dégâts divisés par quatre entre les deux alliés, silos plus rapides. Trahir ouvre une brèche chez l'allié, mais le traître encaisse un tiers de plus pendant 90 secondes.\n\n§lRebelle§r\nTa base est rasée et deux autres tiennent encore ? Tu reviens dans un camp, derrière ton ancienne base. Émetteur : capsule de raid, essaim, avion d'attaque. Un noyau volé et rapporté au camp relance ta base à 40 %, une seule fois.\n\n§lCanon commun§r\nReste huit secondes à côté du canon du centre : il tire pour toi toutes les 45 secondes. Émetteur : choisir la base visée.\n\n§lPatate chaude§r\nUne bombe de cent secondes au centre. Marche dessus pour la prendre, accroupis-toi pour la poser. Près d'une base, elle abîme quatre étages.\n\n§lCible secrète§r\nTes coups font moitié plus mal à ta proie, et moitié moins à l'autre. À trois seulement.\n\n§lGuerre froide§r\nLe premier qui tire aveugle sa cible 45 secondes, mais encaisse un tiers de plus pendant deux minutes. Au bout de cinq minutes, la guerre éclate toute seule.\n\n§lBlackout§r\nNuit et orage : radars presque aveugles, raids deux fois plus fréquents."],
  ["La base de douze étages", "module_tour", "§lUn étage, un équipement§r\n\n§61§r Gatling - §62§r rampes et DCA - §63§r radar et caméras - §64§r hangar et armurerie\n§65§r salle de contrôle - §66§r munitions - §67§r centrale électrique - §68§r atelier, air et dortoir\n§69§r bouclier - §610§r serveurs - §611§r canon - §612§r réacteur\n\n§6Ascenseur§r : monte sur une borne bleue, choisis l'étage, la cabine t'y emmène. Une borne dehors, à côté du bunker, descend dans la base. Sans courant, il reste l'escalier.\n§6En panne ?§r Outil en main, près du trou ou de l'équipement.\n§6Équipage§r : trois hommes, un poste chacun, à régler avec l'émetteur. Rampes : recharge plus rapide. Radar : DCA plus précise, et certains leurres reconnus.\n§6Lumières§r : blanc au calme, ambre en veille, rouge sous attaque, presque noires sans courant.\n\n§lChez l'ennemi§r\nL'outil force les portes et sabote quatre équipements : radar, munitions, courant, réacteur. Les barrières laser s'éteignent si la centrale tombe."],
  ["Salle de contrôle et DEFCON", "tablette", "§lUne console, un rôle§r\n\n§6Radar, attaque, tourelles, caméras, soutiens§r, et aussi : §6DEFCON§r, §6courant§r, §6air et incendie§r, §6portes et secteurs§r, §6santé de la base§r, §6journal§r, §6avions et drones§r, §6annonces§r. Le gros bouton rouge donne l'alerte générale.\n\n§lDEFCON§r\n§a5§r normal - §24§r vigilance - §63§r alerte - §c2§r attaque - §41§r maximal. Il change tout seul, ou tu le fixes.\n§63§r : détection plus tôt. §c2§r : la DCA recharge plus vite et guide un tir de plus. §41§r : entrée verrouillée, les Gatling tirent sur les intrus.\n\n§6Confinement§r : ferme un groupe d'étages. Le feu et le gaz n'y passent plus, les intrus non plus.\n§6Évacuation§r : compte à rebours, portes ouvertes, puis tout se verrouille. Avec §4sabordage§r, le cœur saute."],
  ["Virus et antivirus", "cle_virus", "§lPirater§r\nConsole Piratage, ou tablette : Attaquer, Piratage. Un virus par système :\n§5Espion§r : tu vois et tu orientes toutes leurs caméras.\n§5Aveugleur§r : leurs écrans ne montrent plus rien.\n§5Fantômes§r : faux missiles sur leur radar.\n§5Parasite§r : leurs intercepteurs ratent une fois sur deux.\n§5Surcharge§r : un tiers de courant en moins.\n§5Verrou§r : leurs portes s'ouvrent pour toi, plus pour eux.\n§5Étouffeur§r : l'air devient toxique dans les étages.\n§5Rançon§r : pupitres bloqués ; s'ils cèdent, tes silos et ta DCA se remplissent.\n§5Ver§r : se recopie toutes les 45 secondes.\n\nÀ distance, il faut de quinze à soixante secondes selon leur pare-feu, et ils peuvent couper. Chaque intrusion l'use. Une §5clé piégée§r plantée trois secondes sur un pupitre, une baie ou une caméra ennemie passe tout de suite.\nUn virus dans leur radar, leur DCA ou leur courant ouvre une §6brèche§r.\n\n§lSe défendre§r\nConsole §aAntivirus§r : analyser, nettoyer sur place, §6isoler§r un système vingt-cinq secondes, ou §6redémarrer§r tout le réseau. Détecté depuis moins de quarante-cinq secondes ? §5Remonte la trace§r : tu vois par leurs caméras et leur pare-feu saute. La §aclé antivirus§r nettoie tout d'un coup. Un équipier au poste Informaticien va deux fois plus vite. Tout ralentit si l'étage 10, les serveurs, est en panne."],
  ["Console d'opérateur", "console_operateur", "§lPour celui qui organise§r\nUn objet du catalogue, réservé aux opérateurs du monde. Aussi : §6/arsenal:operateur§r.\n\n§6Avant§r : 1 contre 1 ou 1 contre 1 contre 1, qui tient quelle base, l'ordinateur pour les places vides, les réglages, puis lancer. La dernière partie se relance en un clic.\n\n§6Pendant§r : pause, message à tous, réglages en direct. Pour chaque équipe : soutiens, munitions, réparations, soins, retour à la base, mais aussi brèche, panne, feu ou virus. Changer un joueur, éliminer une équipe, déclencher un événement, déclarer un vainqueur.\n\nSi tu ne prends pas de camp, tu es §6arbitre§r : tu voles, rien ne te vise, et toutes les caméras te sont ouvertes. Console en main, l'état des bases s'affiche."],
  ["Courant, air, incendie", "extincteur", "§lCourant§r\nLe réacteur alimente tout. Abîmé, il ne suffit plus : la base coupe dans l'ordre canon, bouclier, lasers, ascenseurs, écrans, puis ventilation, monte-charges, tourelles, radar. À l'arrêt, des batteries tiennent l'essentiel §f2 min 30§r. Ensuite, noir total.\n\n§lAir§r\nDeux prises d'air dehors, une bouche dans chaque pièce, et des filtres à l'étage 8. Un gaz devant les prises use les filtres. Percés, ils laissent tout entrer : la base devient mortelle sans masque.\n§6Circuit fermé§r : rien n'entre, rien ne sort. §6Extraction§r : vide les gaz. §6Cartouche§r en main sur l'armoire : filtres neufs.\n\n§lFeu§r\nImpacts, courts-circuits et thermite le déclenchent. Il grandit, abîme l'étage et passe au voisin. L'arrosage démarre en neuf secondes, tant qu'il y a du courant et de l'eau. Sinon, §6extincteur§r. Au dépôt de munitions, ne traîne pas : il explose."],
  ["L'eau : noyer le cœur, inondations", "extincteur", "§lLes cuves§r\nSix cuves entourent le réacteur de la grande base, trois par circuit ; deux dans les petites. Si le cœur rompt, elles se vident dessus toutes seules, même sans courant : l'eau tombe en cascade du plafond. §6Deux circuits pleins§r : noyé en un quart de minute. §6Un seul§r : ça ne suffit pas, il faut aider avec l'§6outil§r. Vides : rien. Elles se remplissent en sept ou huit minutes, une vingtaine pendant une bataille : elles sauvent le cœur une fois, pas deux de suite.\n§6Elles sont indestructibles§r : ni missile, ni C4, ni pioche. Vise le cœur.\nEn pleine attaque, sous 30 %, une §6injection de secours§r part seule : le cœur encaisse moitié moins pendant vingt secondes.\n\n§lArrêt d'urgence§r\nConsole Électricité et réacteur. Quatre-vingt-dix secondes sur batteries, mais le cœur encaisse trois fois moins, et s'il rompt, pas de fusion.\n\n§lInondation§r\nUn gros impact peut crever une conduite : l'eau tombe du plafond, s'étale, monte, passe les portes ouvertes et descend l'escalier. Soude-la avec l'outil. Au-dessus de la moitié, l'équipement de l'étage s'arrête. Les §6portes étanches§r se ferment seules, les pompes vident. L'eau éteint le feu. À la centrale électrique, elle est §esous tension§r.\n\n§lDépôt de munitions§r\nAu feu, un §6gaz extincteur§r part après cinq secondes d'alarme. Sors : le masque n'y peut rien."],
  ["Câbles, gaines et alarmes", "etabli", "§lTrois réseaux§r\nAu plafond de chaque étage : §ejaune§r, le courant des lampes et de l'équipement ; §7gris§r, l'air des bouches ; §9bleu§r, l'eau des arroseurs. Ils partent d'une §6colonne technique§r contre le mur du fond.\n\n§lTout se casse§r\nÀ la main, à la balle, à l'explosif. Ce qui est derrière la coupure s'arrête, le reste marche encore. §eCâble§r : lampes, puis équipement de l'étage. §7Gaine§r : bouches d'air. §9Tuyau§r : arroseurs à sec, et l'eau coule. §6Conduite ou colonne§r : les trois à la fois.\nToucher un câble sous tension électrocute, l'eau aussi.\n\n§lRéparer§r\nL'§6outil§r, juste sous la coupure. Sinon l'équipage soude, une coupure à la fois, tant que l'atelier marche. Rien ne revient tout seul.\n§6Chez l'ennemi§r : quatre coups d'outil sur la colonne technique, et l'étage perd tout.\n\n§lReconnaître une alarme§r\n§cRouge, sirène§r : attaque ou fusion. §cRouge, trois notes§r : intrus.\n§6Ambre, trois coups de klaxon§r : le feu est à cet étage. §6Ambre, quatre notes§r : gaz ou radiations. §6Ambre, deux bips§r : étage coupé ou en panne.\n§9Bleu, corne grave§r : inondation.\nElles se coupent dans §6Électricité et réacteur§r ; les gyrophares restent."],
  ["Hologramme et défenses de la base", "radar", "§lL'hologramme§r\nDans la salle de contrôle, ta base en coupe, étage par étage. §bBleu§r : tout va bien. §6Orange§r : abîmé. §cRouge§r : en panne. Gris : sans courant. Flammes, eau, gaz, virus, portes fermées, alliés et intrus : tout s'y voit en direct. À gauche, énergie et eau. À droite, les couches de défense. Le grand écran suit une caméra en direct.\n\n§lDe loin en près§r\n§61§r Alerte au départ : quel missile, d'où, dans combien de temps.\n§62§r Haute altitude : quatre intercepteurs contre hypersoniques, BrahMos, M51, Sarmat et têtes multiples. Un de plus toutes les 45 secondes.\n§63§r DCA et Gatling.\n§64§r Laser lourd : fait fondre missiles lents et roquettes, tant qu'il a de l'énergie.\n§65§r Micro-ondes : contre les nuées de cinq drones et plus.\n§66§r Dernière défense : huit charges, tirées juste avant l'impact.\n\nChacune se coupe dans le menu §6Défendre§r. Toutes ont besoin de courant, et une §cbrèche§r les aveugle quarante-cinq secondes."],
  ["Le cœur du réacteur", "detonateur", "§lIl se casse§r\n§6Pioche§r, §6C4§r, roquettes, outil : tout l'abîme sur place. Une pioche en fer met une bonne minute, un C4 collé dessus beaucoup moins.\n\n§lQuand il cède§r\nRadiations au fond, feux dans plusieurs étages, courant coupé. Hors bataille, le cœur s'emballe : §c60 secondes§r avant l'explosion. Les cuves le noient toutes seules si elles sont pleines. Sinon, tiens l'§6outil§r près de lui, ou passe par la console Courant. Trop tard ? Il s'effondre, explose, le feu remonte jusqu'à la surface et §ctoute la base brûle§r cinq minutes. Il redémarre seul au bout de six minutes, une fois le feu éteint.\nEn bataille, il explose tout de suite et la base prend feu ; l'ennemi peut alors guider sa frappe orbitale.\n\n§6Outil de réparation§r près du cœur : il le remet en état."],
  ["Attaquer et se défendre en bataille", "m_lourd", "§lPupitre Attaque§r\nÉtage visé, trajectoire, leurres, départ immédiat ou dans 60 secondes. Un étage déjà percé laisse passer la charge au suivant.\nLes leurres partent en plus de tes vrais missiles.\n\n§6Canon électromagnétique§r : coupe leurs défenses 30 secondes. Garde une salve prête.\n§6Ruses§r : faux missiles, caméras piratées, lumières coupées, fausse alerte. Avec plusieurs ennemis, choisis lequel dans ce menu.\n§6Ogive au centre§r : ramenée à pied, ta prochaine salve perce les douze étages.\n\n§lConsole radar§r\nUn écho qui tremble est un leurre. §6Utiliser§r dessus, un objet en main : ta DCA l'ignore.\n§lPupitre Tourelles§r\n§6Intercepteur piloté§r : tu le guides toi-même. §6Laser antidrone§r : automatique, il puise dans le réacteur.\n\n§lFrappe orbitale§r\nRéacteur ennemi détruit : pose l'antenne dehors, à moins de 70 blocs de leur base, et tiens 60 secondes. À plusieurs équipes, les frappes se font l'une après l'autre."],
  ["Prise de la base", "module_tour", "§lTu attaques, elle se défend§r\n\nÉmetteur ou console d'opérateur, puis §6Prise de la base§r. La base d'en face ne tire jamais sur la tienne.\n\n§61.§r Casse son entrée et sa DCA avec tes missiles. Des drones juste avant occupent sa DCA. Quand son bouclier est levé, attends.\n§62.§r Émetteur, « Sauter sur leur base » : un avion te largue à côté.\n§63.§r Force la porte à l'outil, descends par l'escalier, coupe deux verrous. Chaque verrou coupé devient ton point de départ si tu meurs.\n§64.§r Tout en bas, reste près du cœur pour poser les charges, puis remonte.\n\nNiveau et nombre de vies se règlent dans le menu. Ton record est gardé pour chaque niveau."],
  ["Campagne solo", "dossier_campagne", "§lDouze missions, seul contre l'ordinateur§r\n\n§6Dossier de campagne§r en main, ou émetteur, ou console d'opérateur. Ta base te suit d'une mission à l'autre.\n\n§6Quoi faire§r : la ligne en haut de l'écran donne le geste du moment, un seul. Le §erayon doré§r montre où aller. Une phrase entre « » est un bouton de l'§6émetteur§r. Perdu ? Émetteur, puis §6Je suis perdu§r. Si la ligne n'apparaît pas en haut : Dossier de campagne, puis Consigne.\n\nDans la campagne, un étage marche ou ne marche pas : ni gaz, ni fuite, ni virus à surveiller. Ton équipage répare seul les étages secondaires.\n\nChaque victoire donne un §6renfort§r : équipiers, artillerie, plaques, recharge plus rapide... Un seul sur trois, gardé jusqu'à la fin.\n\n§6Commandants§r : la Brute vide ses silos puis reste vingt-cinq secondes sans défense. Le Renard tire surtout des leurres. Le Patient attend que ta DCA soit vide. L'Ombre envoie des hommes chez toi. Le Maréchal imite les autres, et toi.\n\n§6Dehors§r : accroupi, les soldats te voient deux fois moins loin. Uniforme sombre : ennemi. Vert : à toi."],
  ["Bataille entre bases", "module_ultime", "§lDeux à quatre équipes§r\n\nManuel ou émetteur en main, puis §6Bataille entre bases§r. Choisis les équipes : les bases se creusent toutes seules, chacun apparaît dans la sienne, équipé.\n\n§6Vagues§r : tous ensemble contre le ciel, de plus en plus dur.\n§6Partie éclair§r : 10 minutes, petites bases, une règle au hasard.\n\n§6But§r : détruire le réacteur ennemi. Les frappes en surface l'ébranlent. Un commando dans sa salle lui fait dix fois plus de mal, mais jamais plus de la moitié en deux minutes.\n\n§6Tout est illimité§r : missiles, intercepteurs, munitions. Seul le temps compte. Un silo revient en 25 secondes, plus pour un très gros missile. Une DCA vidée s'arrête 20 secondes : tout le monde le sait, frappe à ce moment.\n\n§6Brèche§r : coupe leur radar (étage 3) ou leur courant (étage 7), par missile, virus ou sabotage. Leur défense est aveugle 45 secondes.\n\n§6Raid§r : tablette, Raid. Une capsule te dépose chez eux. Outil sur la centrale, étage 7, prends le noyau et rentre à pied : leur réacteur perd un quart.\n\n§6En attaque§r : pupitre Attaque, désignateur accroupi, drones, soutiens.\n§6En défense§r : l'automatique laisse passer du monde. Un joueur au radar de tir ou à une Gatling change tout.\n\n§6Trois sites dehors§r : reste dans l'anneau pour les prendre. §6Observatoire§r : tu vois leurs joueurs. §6Dépôt§r : tout se recharge 40 % plus vite. §6Station de brouillage§r : leur DCA touche un quart de moins.\n§6Caisses larguées§r : tous tes soutiens prêts et des armes lourdes.\n\n§6En retard ?§r Tes silos et tes soutiens reviennent plus vite. À 25 %, la base joue son §6dernier rempart§r.\n\nSeul ? L'ordinateur peut tenir l'autre base. Il prend aussi la place d'un joueur parti depuis une minute, et la lui rend à son retour."],
  ["Caméras et mur d'écrans", "camera", "§lVoir partout§r\n\n§6Salle de contrôle§r : le grand écran suit l'action tout seul. Le pupitre Caméras choisit l'image, ou te la donne en plein écran.\n\n§6Caméra§r : à poser sur un mur, un arbre, un toit, même chez l'ennemi.\n§6Fusée caméra§r : ouvre une sonde sous parachute au-dessus de la cible.\n§6Drone caméra§r : se pilote, discret au-delà de 60 blocs des défenses.\n\n§lEn plein écran§r\nRegarder : orienter. Avancer, reculer : zoom. Côtés : caméra suivante. §6Sauter§r : marquer la cible pour toute l'équipe. Accroupi, ou reculer un instant : quitter. En cas de souci : §6/arsenal:quitter§r.\n\nLoin de chez toi, ton corps reste à la base : s'il est touché, tu reviens aussitôt."],
  ["Réacteur, soutiens, réparations", "outil", "§lLe cœur de la base§r\n\n§6Réacteur§r : clique dessus pour orienter l'énergie : défense, radar, réparation ou bouclier.\n\n§6Outil de réparation§r : maintiens-le près du réacteur, d'une batterie abîmée ou des murs. Sur une porte ennemie, il la force en six secondes, pareil pour la trappe d'entrée. Un §6fumigène§r aveugle les Gatling le temps de passer.\n\n§6Soutiens§r (émetteur, ou pupitre étoile) : bouclier, impulsion, ravitaillement, caisse d'armes, sonde, bombardier, hypersoniques, tir orbital. Rien à payer : un délai pour chacun.\n\n§6Porte du réacteur et gaine de ventilation§r : les deux entrées à surveiller. Mines et C4 y font merveille."],
  ["Réparation seule et blindage", "etabli", "§lHors bataille§r\n\nLa base se répare seule, lentement : trois à sept minutes pour un étage en panne, huit pour une batterie détruite, vingt-cinq pour un réacteur presque mort, une demi-heure si tout est en ruine. L'§6outil§r va bien plus vite, sur place. Trois drones soudeurs referment les trous, du bord vers le milieu.\nEn bataille, seuls l'équipage et l'outil réparent vraiment, et un étage tombé en panne revient moins solide : 85 %, puis 72, 60, 50.\n\n§lBlindage§r\n\nLe toit d'ardoise renforcée arrête les explosions. Seuls le percent : §6Anti-bunker, Thermobarique, Hypersonique, Dague, Zircon, Noisetier, SCALP, Iskander, Avangard, Sarmat, BrahMos, Dark Eagle, M51, Nucléaire, tir orbital§r et les ogives lourdes.\n\n§lRiposter§r\n\nUn radar qui voit partir un missile note d'où. Ce point est dans §6Site de tir§r, dans tous les menus de cible."],
  ["Console radar", "radar", "§lDéfendre à la main§r\n\nTablette en main, §6clic gauche§r. Ou depuis le radar et le centre de commande.\n\n§6Regarder§r déplace le curseur, il se colle sur l'écho le plus proche.\n§6Frapper§r sur une cible : verrouiller. Frapper encore : la meilleure DCA tire. L'ordre est gardé si la cible n'est pas encore à portée.\n§6Sauter§r : cible suivante, la plus urgente d'abord.\n§6Accroupi§r : quitter.\n\n§6Auto / manuel§r : en manuel, tes DCA ne tirent que sur ton ordre.\n§6Salve x2§r : deux batteries sur la même cible, utile contre un hypersonique.\n\nL'écho n'est rafraîchi qu'au passage du faisceau, sauf pour la cible verrouillée."],
  ["Réseau et bilans", "enregistreur", "§lLiaisons§r\n§6Fibre§r : par câble jusqu'au centre. Impossible à brouiller, plus précis, un intercepteur guidé de plus.\n§6Radio§r : automatique à moins de 200 blocs du centre. Un brouilleur ennemi ou une IEM la coupe, la batterie se défend alors seule.\n\n§lEnregistreur de combat§r\nIl résume chaque attaque : ce qui est arrivé, ce qui a été abattu et par quoi, les pertes, et ce qu'il faut améliorer. Utilise-le, ou passe par le centre de commande.\n\n§lRéalisme§r\nUn engin au ras du sol passe sous l'horizon du radar : pose les radars en hauteur. Une DCA ne guide que deux ou trois intercepteurs à la fois, et les chances baissent avec la distance et la vitesse. La difficulté se règle dans les options du monde."],
  ["Choisir son missile", "m_explosif", "§lÀ chacun son travail§r\n\n§aExplosif§r : franc et économe, en salve.\n§6Incendiaire§r : gros incendie à l'étage touché.\n§2Gaz§r : ronge les filtres, puis passe par la ventilation.\n§eFragmentation§r : aveugle 15 s les défenses sorties. À tirer juste avant la vraie salve.\n§8Anti-bunker§r : le plus gros trou, à l'étage choisi.\n§bIEM§r : réacteur et bouclier coupés 30 s, batteries brouillées.\n§cThermobarique§r : souffle et incendie.\n§3Hypersonique§r : passe là où les autres tombent.\n§5Têtes multiples§r : cinq ogives, occupe toute la DCA.\n§4Nucléaire§r : cinq étages et des radiations, mais facile à abattre.\n§7SCALP§r : furtif, au ras du sol, ouvre deux étages.\n§2Iskander§r : zigzague et largue ses leurres.\n§6Avangard§r : planeur hypersonique, un choc énorme. Silo seulement.\n§4Sarmat§r : dix ogives et quatre leurres. Silo seulement.\n§9BrahMos§r : trois fois la vitesse du son, au ras du sol, vu très tard.\n§8Dark Eagle§r : hypersonique et précis, éteint 25 s l'équipement visé. Silo seulement.\n§1M51§r : six ogives serrées sur le même étage. Silo seulement.\n§8Bombardier furtif§r : invisible presque jusqu'au largage, avec sa bombe de 13 tonnes.\n\nPresque aucun missile ne passe seul contre une base en bon état : aveugle-la, puis tire en salve.\nEn bataille, choisis le missile d'un silo dans son menu : ton choix vaut pour les prochains chargements."],
  ["Couloir, maison, grotte", "pompe_auto", "§lDe près§r\n\n§6Fusil à pompe§r : le roi des couloirs.\n§6Lance-flammes§r : vide une grotte, contourne les gilets, met le feu. Portée 14 blocs.\n§6Pistolet-mitrailleur§r avec silencieux : discret.\n§6Aveuglante§r avant d'entrer, §6fumigène§r pour traverser à découvert."],
  ["Combat à moyenne distance", "fusil_assaut", "§lDe 20 à 100 blocs§r\n\n§6Fusil d'assaut§r : polyvalent, à garnir de modules.\n§6Mitrailleuse§r ou §6minigun§r contre un groupe.\n§6Lance-grenades§r : accroupi, l'obus éclate en l'air à la distance visée. Vise le bord d'un muret : il explose juste derrière."],
  ["Tir de précision", "sniper", "§lRegarder dans la lunette§r\n\n§6Accroupis-toi§r avec l'arme en main : la lunette s'ouvre. Relève-toi pour en sortir.\n\n§6Zoomer§r : molette sur PC, L1 et R1 à la manette. Frapper change aussi le zoom. L'arme se souvient de ton dernier réglage.\n\n§6Fusil de précision§r : x4, x8, x16 et x24, jusqu'à 340 blocs. Au plus fort zoom, bouge doucement.\n§6Antimatériel§r : jusqu'à x12, traverse les gilets.\n§6Fusil 7,62§r : jusqu'à x6, tir rapide.\n\nLa distance est mesurée et la §achute de balle corrigée toute seule§r. Le §acercle vert§r montre où tirer sur une cible qui bouge."],
  ["Mur, blindage, batterie ennemie", "antimateriel", "§lPercer§r\n\n§6Fusil antimatériel 12,7§r : traverse 3 murs, 4 tirs détruisent une batterie, une DCA ou un radar.\n§6Grenade incendiaire§r : fond 5 blocs vers le bas, même le fer.\n§6C4§r pour une porte, §6missile anti-bunker§r pour un abri profond.\n§6Drone FPV§r : 1 impact détruit une batterie."],
  ["Cible derrière une colline", "mortier", "§lTir courbe§r\n\n§6Mortier§r : vise le sol, l'arme calcule l'arc. De 14 à 150 blocs. Vise le ciel pour tirer sur la cible du désignateur.\n§6Lance-roquettes multiple§r : jusqu'à 12 roquettes, 900 blocs, en tir groupé ou sur zone.\n§6Batterie de missiles§r : jusqu'à 10 000 blocs."],
  ["Créature costaude", "lance_missiles", "§lGrosse cible§r\n\n§6Lance-missiles§r : accroupi, attends le verrouillage. Au sol, le missile monte puis §atombe par le dessus§r. Il suit aussi les avions.\n§6Lance-roquettes§r : tir droit, sans attente."],
  ["Drones et nuées", "antidrone", "§lContre les drones§r\n\n§6Fusil anti-drone§r : vise le groupe et maintiens, ils tombent tous. Sans effet sur un drone à fibre.\n§6Tourelle Gatling§r : automatique, abat drones, roquettes et missiles à courte portée, et les monstres proches.\nLa §6DCA§r reste faite pour les avions et les missiles."],
  ["Missiles et avions", "dca", "§lDéfense en couches§r\n\n1. §6Radar§r au centre : alerte et portée doublée.\n2. §6DCA§r à 30 blocs autour, chacune prend une cible différente.\n3. §6Gatling§r au plus près de ce que tu protèges.\n\nLe missile §6hypersonique§r passe souvent. Contre lui, il faut plusieurs couches."],
  ["Construire une base souterraine", "module_defense", "§lBases portatives§r\n\nUtilise un §6module§r : les charges ouvrent le sol, une plateforme descend et monte les étages, le réacteur démarre, la lumière remonte, puis l'herbe revient. Vingt à trente secondes. Le menu propose une §6caméra de cinéma§r : accroupi pour la passer.\n\n§6Entrer§r : la porte du bunker, en surface, s'ouvre quand toi ou un allié arrivez devant, ou quand vous la touchez. L'ascenseur est au fond, face à la porte. L'échelle est sous la trappe : accroupis-toi dessus pour l'ouvrir. Les ennemis doivent la forcer.\n\n§6En alerte§r, tout sort seul : DCA et Gatling sur monte-charge, filets anti-drones, mâts brouilleurs, faux lanceurs, bornes autour de l'entrée. Les murs ont un blindage réactif.\n\n§6Tester ta base§r : tire dessus toi-même, avec un missile, un avion ou une nuée. Elle se défend comme contre un ennemi, et ce qui passe fait de vrais dégâts. Les batteries détruites reviennent en huit minutes.\n\nPour voir le spectacle sans risque : centre de commande, ta base, §6Exercice d'alerte§r, puis §6Remonter à la surface§r."],
  ["Missiles hypersoniques", "m_dague", "§lTrois engins§r\n\n§6Dague§r : un seul bâtiment, jusqu'aux caves. Depuis une rampe, un silo, ou larguée par un §6intercepteur porteur§r (frappe aérienne). Tête nucléaire en option.\n\n§6Zircon§r : au ras du sol, il renverse tout sur son passage. Seulement depuis son §6camion à deux tubes§r.\n\n§6Noisetier§r : 36 projectiles en six vagues, un quartier entier. Depuis le §6camion géant§r ou un §6silo§r de base.\n\nContre la Dague et le Zircon, un intercepteur sur trois touche : tirés seuls, une base en arrête environ la moitié, en salve un sur quatre. Le Noisetier doit être touché trois fois par deux DCA reliées avant de se diviser ; chaque coup lui enlève déjà des projectiles.\nPlus un missile est gros, plus son silo met de temps à se recharger.\n\n§6Lancer et suivre§r : caméra embarquée, accroupis-toi pour revenir."],
  ["Relier ses batteries", "cable", "§lCâbles et centre de commande§r\n\nCâble en main : clique une batterie, puis une autre (64 blocs au plus). Recommence sur la même paire pour l'enlever.\n\nReliées au §6centre de commande§r, les batteries :\n- partagent le radar ;\n- résistent au brouillage ;\n- puisent dans les coffres posés à 3 blocs du centre ;\n- frappent ensemble, avec des §aimpacts simultanés§r.\n\n§cUne explosion toute proche coupe un câble§r : la batterie passe en radio. Il se remet seul en une minute et demie, ou tout de suite avec l'§6outil§r."],
  ["Garder un endroit", "mine", "§lDéfense§r\n\n§6Mines§r : posées au sol, sans danger pour toi et tes alliés. Accroupi : récupérer.\n§6Tourelle Gatling§r : tire seule sur les monstres à 40 blocs.\n§6C4§r et détonateur pour un piège commandé."],
  ["Piloter un drone FPV", "drone_fpv", "§lDrone FPV§r\n\nUtiliser : décollage en radio (420 blocs).\n§6Accroupi + utiliser§r : fibre optique, 130 blocs, impossible à brouiller.\n\nIl va où tu regardes. Avancer : accélérer. Reculer : freiner. §6Frapper : exploser§r. Utiliser : abandonner.\nTon corps reste sur place : cache-toi avant."],
  ["Gagner du temps", "tablette", "§lRaccourcis§r\n\n§6Clic sur une batterie avec sa munition en main§r : elle se charge, sans menu. Pareil avec un missile sur une rampe.\n§6Clic avec le désignateur§r sur une rampe ou un lance-roquettes : la cible lui est transmise.\n§6Accroupi + désignateur§r : vise un point et choisis avec quoi le frapper.\n§6Regarder une batterie§r : son état s'affiche.\nDans les coordonnées, §6~§r veut dire ma position, §6~50§r cinquante blocs plus loin."],
  ["Nuit, gaz, blessures", "vision", "§lÉquipement§r\n\n§6Lunettes thermiques§r : vision de nuit, et chaque être vivant est marqué, même derrière un fumigène.\n§6Trousse de soin§r : 7 cœurs en 2 secondes. Accroupi : soigne l'allié à côté.\n§6Masque§r contre gaz et radiations, §6gilet§r contre balles et souffle."],
];
export async function manual(p) {
  const form = new ActionFormData().title("Manuel de l'Arsenal").body("§7Que veux-tu savoir ?");
  for (const [t, i] of PAGES()) form.button(t, "textures/items/arsenal/" + i); form.button("§l§aSalle d'essai§r\n§8chaque objet, un par un", "textures/items/arsenal/etabli").button("Fermer", "textures/ui/cancel");
  const i = await ask(p, form);
  if (i === PAGES().length) return essaiMenu(p, () => manual(p)); if (i === undefined || i > PAGES().length) return;
  const k = await ask(p, new ActionFormData().title(PAGES()[i][0]).body(PAGES()[i][2]).button("Retour"));
  if (k === 0) return manual(p);
}

world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const id = itemStack.typeId;
  if (system.currentTick < state(p).menu) return;
  if (id === "arsenal:mine") useMine(p);
  else if (id === "arsenal:trousse") heal(p);
});
system.runInterval(() => {
  const now = system.currentTick;
  if (screens.length) tendSmoke(now);
  if (burns.length) tendBurns(now);
  if (mines.length && now % 4 === 0) tendMines(now);
  if (now % 4 === 0) for (const p of gens()) quiet(() => thermal(p, now));
}, 1);
