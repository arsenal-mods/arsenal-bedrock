import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, hud, state, creative, takeAmmo, giveItem, ask, explode, destruction, held, worn, hurt, lob, IGNORE } from "./main.js";
import { flying, flat } from "./missiles.js";
import { friend, shoot } from "./radar.js";

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const clear = (dim, a, b, gap = 0.5) => { const t = sub(b, a), d = len(t); return d < 1 || !quiet(() => dim.getBlockFromRay(a, norm(t), { maxDistance: Math.max(0.1, d - gap), includePassableBlocks: false })); };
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
  if (wet) return;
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
export function thermite(dim, pos, owner) { fx(dim, "exp_flash", pos, { taille: 1.4 }); fx(dim, "exp_boule", pos, { taille: 0.5 }); sound(dim, "flammes_allume", pos, 2); sound(dim, "thermite", pos, 2.2); burns.push({ dim, pos: add(pos, { x: 0, y: 0.1, z: 0 }), owner, age: 0, deep: 0 }); }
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
    if (m) { unearth(m); if (!creative(p)) giveItem(p, "arsenal:mine", 1); sound(p.dimension, "tube_mis", p.location, 0.7); hud(p, "§fMine récupérée", 30); return; }
  }
  const hit = quiet(() => p.dimension.getBlockFromRay(p.getHeadLocation(), p.getViewDirection(), { maxDistance: 5.5, includePassableBlocks: false }));
  if (!hit || hit.face !== "Up") { hud(p, "§7Vise le sol, à moins de 5 blocs", 30); return; }
  if (!creative(p)) takeAmmo(p, "arsenal:mine", 1);
  const at = add(hit.block.location, hit.faceLocation), m = { id: now.toString(36) + Math.floor(Math.random() * 1e6).toString(36), d: p.dimension.id, x: at.x, y: at.y, z: at.z, o: p.id, arm: now + 40 };
  mines.push(m); shellOf(m, p.dimension); keep(); sound(p.dimension, "mine_arme", at, 1);
  hud(p, `§aMine posée §8- armée dans 2 s, sans danger pour toi et tes alliés (${mines.filter((o) => o.o === p.id).length})`, 50);
}
function tendMines(now) {
  const ps = gens().map((p) => ({ d: p.dimension.id, l: p.location })); let i = 0;
  for (const m of [...mines]) {
    if (m.off || now < (m.arm ?? 0) || ((jeu.b || Math.floor(now / 4 + i++) % 4) && !ps.some(({ d, l }) => d === m.d && Math.abs(l.x - m.x) < 2.6 && Math.abs(l.z - m.z) < 2.6 && Math.abs(l.y - m.y) < 3))) continue; // les créatures sont cherchées plus rarement
    const dim = world.getDimension(m.d), under = quiet(() => dim.getBlock({ x: m.x, y: m.y - 0.3, z: m.z }));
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
  s.healing = true; s.next = now + 52; sound(p.dimension, "soin", p.location, 0.9); quiet(() => p.addEffect("slowness", 45, { amplifier: 2, showParticles: false }));
  for (let k = 1; k <= 10; k++) system.runTimeout(() => { if (s.healing && p.isValid) hud(p, `§aSoin §f${"|".repeat(k * 2)}§8${"|".repeat(20 - k * 2)}`, 5); }, k * 4);
  system.runTimeout(() => quiet(() => {
    s.healing = false;
    if (!p.isValid || held(p)?.typeId !== "arsenal:trousse" || !who.isValid) { hud(p, "§cSoin interrompu", 30); return; }
    if (!creative(p)) takeAmmo(p, "arsenal:trousse", 1);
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
const PAGES = [
  ["La base de douze étages", "module_tour", "§lUn étage, un équipement§r\n\n§61§r Gatling - §62§r rampes et DCA - §63§r radar et caméras - §64§r hangar et armurerie\n§65§r salle de contrôle - §66§r munitions - §67§r centrale électrique - §68§r atelier et dortoir\n§69§r bouclier - §610§r serveurs - §611§r canon - §612§r réacteur\n\n§6Bornes bleues§r : monte dessus pour changer d'étage. Sans courant, il reste l'escalier.\n§6En panne ?§r Outil en main, près du trou ou de l'équipement.\n§6Équipage§r : trois hommes, un poste chacun, à régler avec l'émetteur. Rampes : recharge plus rapide. Radar : DCA plus précise, et certains leurres reconnus.\n§6Lumières§r : blanc au calme, ambre en veille, rouge sous attaque, presque noires sans courant.\n\n§lChez l'ennemi§r\nL'outil force les portes et sabote quatre équipements : radar, munitions, courant, réacteur. Les barrières laser s'éteignent si la centrale tombe."],
  ["Attaquer et se défendre en bataille", "m_lourd", "§lPupitre Attaque§r\nÉtage visé, trajectoire, leurres, départ immédiat ou dans 60 secondes. Un étage déjà percé laisse passer la charge au suivant.\nLes leurres partent en plus de tes vrais missiles.\n\n§6Canon électromagnétique§r : coupe leurs défenses 30 secondes. Garde une salve prête.\n§6Ruses§r : faux missiles, caméras piratées, lumières coupées, fausse alerte. Avec plusieurs ennemis, choisis lequel dans ce menu.\n§6Ogive au centre§r : ramenée à pied, ta prochaine salve perce les douze étages.\n\n§lConsole radar§r\nUn écho qui tremble est un leurre. §6Utiliser§r dessus, un objet en main : ta DCA l'ignore.\n§lPupitre Tourelles§r\n§6Intercepteur piloté§r : tu le guides toi-même. §6Laser antidrone§r : automatique, il puise dans le réacteur.\n\n§lFrappe orbitale§r\nRéacteur ennemi détruit : pose l'antenne dehors, à moins de 70 blocs de leur base, et tiens 60 secondes. À plusieurs équipes, les frappes se font l'une après l'autre."],
  ["Bataille entre bases", "module_ultime", "§lDeux à quatre équipes§r\n\nManuel ou émetteur en main, puis §6Bataille entre bases§r. Choisis les équipes : les bases se creusent toutes seules, chacun apparaît dans la sienne, équipé.\n\n§6Vagues§r : tous ensemble contre le ciel, de plus en plus dur.\n§6Partie éclair§r : 10 minutes, petites bases, une règle au hasard.\n\n§6But§r : détruire le réacteur ennemi. Les frappes en surface l'ébranlent. Un commando dans sa salle lui fait dix fois plus de mal, mais jamais plus de la moitié en deux minutes.\n\n§6En attaque§r : pupitre Attaque, désignateur accroupi, drones, soutiens.\n§6En défense§r : l'automatique laisse passer du monde. Un joueur au radar de tir ou à une Gatling change tout.\n\n§6Relais§r : reste dans l'anneau pour le prendre. Crédits en plus, et les ennemis proches sont dénoncés.\n§6Caisses larguées§r : 60 crédits et des armes lourdes.\n\n§6En retard ?§r Tu gagnes plus et tu paies moins. À 25 %, la base joue son §6dernier rempart§r.\n\nSeul ? L'ordinateur peut tenir l'autre base. Il prend aussi la place d'un joueur parti depuis une minute, et la lui rend à son retour."],
  ["Caméras et mur d'écrans", "camera", "§lVoir partout§r\n\n§6Salle de contrôle§r : le grand écran suit l'action tout seul. Le pupitre Caméras choisit l'image, ou te la donne en plein écran.\n\n§6Caméra§r : à poser sur un mur, un arbre, un toit, même chez l'ennemi.\n§6Fusée caméra§r : ouvre une sonde sous parachute au-dessus de la cible.\n§6Drone caméra§r : se pilote, discret au-delà de 60 blocs des défenses.\n\n§lEn plein écran§r\nRegarder : orienter. Avancer, reculer : zoom. Côtés : caméra suivante. §6Sauter§r : marquer la cible pour toute l'équipe. Accroupi : quitter.\n\nLoin de chez toi, ton corps reste à la base : s'il est touché, tu reviens aussitôt."],
  ["Réacteur, soutiens, réparations", "outil", "§lLe cœur de la base§r\n\n§6Réacteur§r : clique dessus pour orienter l'énergie : défense, radar, réparation ou bouclier.\n\n§6Outil de réparation§r : maintiens-le près du réacteur (des pièces d'arme sont consommées en bataille), d'une batterie abîmée ou des murs. Sur une porte ennemie, il la force en six secondes, pareil pour la trappe d'entrée. Un §6fumigène§r aveugle les Gatling le temps de passer.\n\n§6Soutiens§r (émetteur, ou pupitre étoile) : bouclier, impulsion, ravitaillement, caisse d'armes, sonde, bombardier, hypersoniques, tir orbital. Payés en crédits, un délai pour chacun.\n\n§6Porte du réacteur et gaine de ventilation§r : les deux entrées à surveiller. Mines et C4 y font merveille."],
  ["Réparation seule et blindage", "etabli", "§lHors bataille§r\n\nLa base se répare seule en cinq minutes environ : murs, trappes, quatre premiers étages, batteries. Les étages 5 à 8 demandent huit minutes, les étages 9 à 11 et le réacteur dix à douze. L'§6outil§r va plus vite, sur place.\nEn bataille, seuls l'équipage et l'outil réparent vraiment.\n\n§lBlindage§r\n\nLe toit d'ardoise renforcée arrête les explosions. Seuls le percent : §6Anti-bunker, Thermobarique, Hypersonique, Dague, Zircon, Noisetier, Nucléaire, tir orbital§r et les ogives lourdes.\n\n§lRiposter§r\n\nUn radar qui voit partir un missile note d'où. Ce point est dans §6Site de tir§r, dans tous les menus de cible."],
  ["Console radar", "radar", "§lDéfendre à la main§r\n\nTablette en main, §6clic gauche§r. Ou depuis le radar et le centre de commande.\n\n§6Regarder§r déplace le curseur, il se colle sur l'écho le plus proche.\n§6Frapper§r sur une cible : verrouiller. Frapper encore : la meilleure DCA tire. L'ordre est gardé si la cible n'est pas encore à portée.\n§6Sauter§r : cible suivante, la plus urgente d'abord.\n§6Accroupi§r : quitter.\n\n§6Auto / manuel§r : en manuel, tes DCA ne tirent que sur ton ordre.\n§6Salve x2§r : deux batteries sur la même cible, utile contre un hypersonique.\n\nL'écho n'est rafraîchi qu'au passage du faisceau, sauf pour la cible verrouillée."],
  ["Réseau et bilans", "enregistreur", "§lLiaisons§r\n§6Fibre§r : par câble jusqu'au centre. Impossible à brouiller, plus précis, un intercepteur guidé de plus.\n§6Radio§r : automatique à moins de 200 blocs du centre. Un brouilleur ennemi ou une IEM la coupe, la batterie se défend alors seule.\n\n§lEnregistreur de combat§r\nIl résume chaque attaque : ce qui est arrivé, ce qui a été abattu et par quoi, les pertes, et ce qu'il faut améliorer. Utilise-le, ou passe par le centre de commande.\n\n§lRéalisme§r\nUn engin au ras du sol passe sous l'horizon du radar : pose les radars en hauteur. Une DCA ne guide que deux ou trois intercepteurs à la fois, et les chances baissent avec la distance et la vitesse. La difficulté se règle dans les options du monde."],
  ["Couloir, maison, grotte", "pompe_auto", "§lDe près§r\n\n§6Fusil à pompe§r : le roi des couloirs.\n§6Lance-flammes§r : vide une grotte, contourne les gilets, met le feu. Portée 14 blocs.\n§6Pistolet-mitrailleur§r avec silencieux : discret.\n§6Aveuglante§r avant d'entrer, §6fumigène§r pour traverser à découvert."],
  ["Combat à moyenne distance", "fusil_assaut", "§lDe 20 à 100 blocs§r\n\n§6Fusil d'assaut§r : polyvalent, à garnir de modules.\n§6Mitrailleuse§r ou §6minigun§r contre un groupe.\n§6Lance-grenades§r : accroupi, l'obus éclate en l'air à la distance visée. Vise le bord d'un muret : il explose juste derrière."],
  ["Tir de précision", "dmr", "§lAu loin§r\n\n§6Fusil 7,62§r : tir rapide, 190 blocs.\n§6Fusil de précision§r : silencieux possible, 220 blocs.\n\nDans la lunette, la distance est mesurée et la §achute de balle corrigée toute seule§r. Le §acercle vert§r montre où tirer sur une cible qui bouge, avion compris.\nFrapper change le zoom."],
  ["Mur, blindage, batterie ennemie", "antimateriel", "§lPercer§r\n\n§6Fusil antimatériel 12,7§r : traverse 3 murs, 4 tirs détruisent une batterie, une DCA ou un radar.\n§6Grenade incendiaire§r : fond 5 blocs vers le bas, même le fer.\n§6C4§r pour une porte, §6missile anti-bunker§r pour un abri profond.\n§6Drone FPV§r : 1 impact détruit une batterie."],
  ["Cible derrière une colline", "mortier", "§lTir courbe§r\n\n§6Mortier§r : vise le sol, l'arme calcule l'arc. De 14 à 150 blocs. Vise le ciel pour tirer sur la cible du désignateur.\n§6Lance-roquettes multiple§r : jusqu'à 12 roquettes, 900 blocs, en tir groupé ou sur zone.\n§6Batterie de missiles§r : jusqu'à 10 000 blocs."],
  ["Créature costaude", "lance_missiles", "§lGrosse cible§r\n\n§6Lance-missiles§r : accroupi, attends le verrouillage. Au sol, le missile monte puis §atombe par le dessus§r. Il suit aussi les avions.\n§6Lance-roquettes§r : tir droit, sans attente."],
  ["Drones et nuées", "antidrone", "§lContre les drones§r\n\n§6Fusil anti-drone§r : vise le groupe et maintiens, ils tombent tous. Sans effet sur un drone à fibre.\n§6Tourelle Gatling§r : automatique, abat drones, roquettes et missiles à courte portée, et les monstres proches.\nLa §6DCA§r reste faite pour les avions et les missiles."],
  ["Missiles et avions", "dca", "§lDéfense en couches§r\n\n1. §6Radar§r au centre : alerte et portée doublée.\n2. §6DCA§r à 30 blocs autour, chacune prend une cible différente.\n3. §6Gatling§r au plus près de ce que tu protèges.\n\nLe missile §6hypersonique§r passe souvent. Contre lui, il faut plusieurs couches."],
  ["Construire une base souterraine", "module_defense", "§lBases portatives§r\n\nUtilise un §6module§r : la base se creuse seule devant toi, puis l'herbe revient. En surface, il ne reste que des trappes.\n\n§6Entrer§r : approche-toi de la trappe la plus proche, elle s'ouvre pour toi et tes alliés. Échelle, couloir, salle de commandement.\n\n§6En alerte§r, tout sort seul : DCA et Gatling sur monte-charge, filets anti-drones, mâts brouilleurs, faux lanceurs, fumée, bornes autour de l'entrée. Les murs ont un blindage réactif.\n\n§6Tester ta base§r : tire dessus toi-même, avec un missile, un avion ou une nuée. Elle se défend comme contre un ennemi, et ce qui passe fait de vrais dégâts. Les batteries détruites reviennent en trois minutes.\n\nPour voir le spectacle sans risque : centre de commande, ta base, §6Exercice d'alerte§r, puis §6Remonter à la surface§r."],
  ["Missiles hypersoniques", "m_dague", "§lTrois engins§r\n\n§6Dague§r : un seul bâtiment, jusqu'aux caves. Depuis une rampe, un silo, ou larguée par un §6intercepteur porteur§r (frappe aérienne). Tête nucléaire en option.\n\n§6Zircon§r : au ras du sol, il renverse tout sur son passage. Seulement depuis son §6camion à deux tubes§r.\n\n§6Noisetier§r : 36 projectiles en six vagues, un quartier entier. Depuis le §6camion géant§r ou un §6silo§r de base.\n\nContre la Dague et le Zircon, un intercepteur sur six touche : il en faut plusieurs, et une base entière en arrête environ un sur deux. Le Noisetier ne tombe que si trois DCA reliées le touchent avant qu'il se divise.\n\n§6Lancer et suivre§r : caméra embarquée, accroupis-toi pour revenir."],
  ["Relier ses batteries", "cable", "§lCâbles et centre de commande§r\n\nCâble en main : clique une batterie, puis une autre (64 blocs au plus). Recommence sur la même paire pour l'enlever.\n\nReliées au §6centre de commande§r, les batteries :\n- partagent le radar ;\n- résistent au brouillage ;\n- puisent dans les coffres posés à 3 blocs du centre ;\n- frappent ensemble, avec des §aimpacts simultanés§r."],
  ["Garder un endroit", "mine", "§lDéfense§r\n\n§6Mines§r : posées au sol, sans danger pour toi et tes alliés. Accroupi : récupérer.\n§6Tourelle Gatling§r : tire seule sur les monstres à 40 blocs.\n§6C4§r et détonateur pour un piège commandé."],
  ["Piloter un drone FPV", "drone_fpv", "§lDrone FPV§r\n\nUtiliser : décollage en radio (420 blocs).\n§6Accroupi + utiliser§r : fibre optique, 130 blocs, impossible à brouiller.\n\nIl va où tu regardes. Avancer : accélérer. Reculer : freiner. §6Frapper : exploser§r. Utiliser : abandonner.\nTon corps reste sur place : cache-toi avant."],
  ["Gagner du temps", "tablette", "§lRaccourcis§r\n\n§6Clic sur une batterie avec sa munition en main§r : elle se charge, sans menu. Pareil avec un missile sur une rampe.\n§6Clic avec le désignateur§r sur une rampe ou un lance-roquettes : la cible lui est transmise.\n§6Accroupi + désignateur§r : vise un point et choisis avec quoi le frapper.\n§6Regarder une batterie§r : son état s'affiche.\nDans les coordonnées, §6~§r veut dire ma position, §6~50§r cinquante blocs plus loin."],
  ["Nuit, fumée, blessures", "vision", "§lÉquipement§r\n\n§6Lunettes thermiques§r : vision de nuit, et chaque être vivant est marqué, même dans la fumée.\n§6Trousse de soin§r : 7 cœurs en 2 secondes. Accroupi : soigne l'allié à côté.\n§6Masque§r contre gaz et radiations, §6gilet§r contre balles et souffle."],
];
export async function manual(p) {
  const form = new ActionFormData().title("Manuel de l'Arsenal").body("§7Que veux-tu savoir ?");
  for (const [t, i] of PAGES) form.button(t, "textures/items/arsenal/" + i);
  const i = await ask(p, form);
  if (i === undefined) return;
  const k = await ask(p, new ActionFormData().title(PAGES[i][0]).body(PAGES[i][2]).button("Retour"));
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
