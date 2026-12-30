import { rayBloc } from "./rayons.js";
import { boucles, noter } from "./erreurs.js";
import { trainer } from "./trainee.js";
import { system, ItemStack, BlockVolume } from "@minecraft/server";
import { beau, follow, add, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, slam, IGNORE, explode, releaseGasSmall, destruction, souffler } from "./main.js";
import { drop, tell, closeArea, visual, ground } from "./missiles.js";
import { closeLane } from "./radar.js";
const boucle = boucles("epaves");

// ===================== TOUCHÉ EN VOL =====================
/** Morceaux enflammés qui se détachent, simulés sans entité : seule leur fumée se voit */
let debris = [];
/** Vrais morceaux d'épave : ils volent, roulent, puis restent au sol. 1 aile, 2 fuselage, 3 moteur, 4 dérive, 5 tôle, 6 aile de drone, 7 corps de missile, 8 bloc brûlé */
let junk = [];
const JUNK_MAX = () => (beau() ? 80 : 36);
const PIECES = { attaque: [1, 3, 4, 2, 5, 1, 8, 5, 3], bombardier: [1, 3, 3, 4, 2, 1, 2, 3, 5, 8, 5, 2, 8, 3], drone: [6, 5, 6, 8], recon: [6, 5, 2, 6, 8], missile: [7, 5, 7, 8] };
/** share : part des morceaux à lâcher (0 à 1) ; from : décalage dans la liste, pour ne pas lâcher deux fois les mêmes */
export function scatter(m, pos, vel, share = 1, late = false) {
  const all = PIECES[m.plane ?? "missile"] ?? PIECES.missile, cut = Math.round(all.length * (late ? 1 - share : 0)), list = late ? all.slice(cut) : all.slice(0, Math.max(1, Math.round(all.length * share)));
  const crowd = junk.length > 20, big = m.M?.heavy ? 3 : m.plane === "attaque" ? 2 : m.plane === "recon" || m.v === 8 ? 1 : m.plane ? 0 : 1;
  for (const piece of crowd ? list.slice(0, 2) : list) {
    while (junk.length >= JUNK_MAX()) drop(junk.shift()?.entity); // les plus vieux morceaux laissent la place
    const at = add(pos, { x: rnd(big + 0.4), y: Math.random() * 0.6, z: rnd(big + 0.4) }), e = visual(m.dim, "arsenal:debris", at);
    if (!e) continue;
    quiet(() => { e.setProperty("arsenal:piece", piece); e.setProperty("arsenal:grand", big); });
    const f = 0.3 + big * 0.07;
    junk.push({ dim: m.dim, entity: e, pos: at, dir: { x: 0, y: 1, z: 0 }, vel: { x: vel.x * (0.5 + Math.random() * 0.5) + rnd(f), y: vel.y + Math.random() * f, z: vel.z * (0.5 + Math.random() * 0.5) + rnd(f) }, big, age: 0, hot: Math.random() < 0.55, bounces: 0 });
  }
}
function stepJunk(o) {
  o.age++;
  if (o.age > 1700) { drop(o.entity); return false; }
  if (o.rest) {
    if (junk.length > 26 && !o.fade && o.age - o.rest > 240) o.rest = o.age - 561; if (o.age - o.rest > 560 && !o.fade) { o.fade = true; quiet(() => o.entity.setProperty("arsenal:sol", 2)); }
    if (o.age - o.rest > 590) { drop(o.entity); return false; }
    if (o.hot && o.age - o.rest < 420 && o.age % 14 === 0) { fx(o.dim, "sillage_noir", o.pos, { taille: 0.16 + o.big * 0.09 }); if (o.age - o.rest < 200) fx(o.dim, "epave_feu", o.pos, { taille: 0.22 + o.big * 0.1 }); }
    if (o.age % 60 === 0 && !quiet(() => rayBloc(o.dim, add(o.pos, { x: 0, y: 0.2, z: 0 }), { x: 0, y: -1, z: 0 }, { maxDistance: 0.8, includePassableBlocks: false, includeLiquidBlocks: true }))) { o.rest = 0; o.vel = { x: 0, y: 0, z: 0 }; quiet(() => o.entity.setProperty("arsenal:sol", 0)); } // le sol a disparu
    if (!o.entity?.isValid) { drop(o.entity); return false; }
    return true;
  }
  o.vel = { x: o.vel.x * 0.985, y: Math.max(-2, o.vel.y - 0.05), z: o.vel.z * 0.985 };
  const s = len(o.vel), hit = o.age % 2 || s < 0.12 ? quiet(() => rayBloc(o.dim, o.pos, norm(o.vel), { maxDistance: s * 2.1 + 0.05, includePassableBlocks: false, includeLiquidBlocks: true })) : undefined;
  if (hit) {
    const at = add(hit.block.location, hit.faceLocation);
    if (hit.face === "Up") {
      o.pos = add(at, { x: 0, y: 0.1 + o.big * 0.05, z: 0 });
      if (s > 0.3) { sound(o.dim, "impact_metal", o.pos, 0.6 + o.big * 0.4, 0.75 - o.big * 0.08 + rnd(0.1)); fx(o.dim, "etincelles", o.pos, { direction: { x: 0, y: 1, z: 0 } }); fx(o.dim, "exp_poussiere", o.pos, { taille: 0.18 + o.big * 0.1 }); }
      if (++o.bounces > 2 || s < 0.35) { o.rest = o.age; quiet(() => { o.entity.clearVelocity(); o.entity.teleport(o.pos); o.entity.setProperty("arsenal:sol", 1); }); return true; }
      o.vel = { x: o.vel.x * 0.5, y: Math.abs(o.vel.y) * 0.3, z: o.vel.z * 0.5 };
    } else { o.pos = add(at, mul(norm(o.vel), -0.2)); o.vel = { x: o.vel.x * -0.25, y: o.vel.y * 0.5, z: o.vel.z * -0.25 }; }
  } else o.pos = add(o.pos, o.vel);
  if (o.pos.y < -66) { drop(o.entity); return false; }
  if (o.hot && o.age % 2 === 0) fx(o.dim, "sillage_noir", o.pos, { taille: 0.2 + o.big * 0.08 });
  follow(o);
  return true;
}
/** Carcasses au sol qui continuent de brûler */
let wrecks = [];
export function shed(dim, pos, vel, n, force = 0.45) {
  for (let i = 0; i < n && debris.length < 44; i++) debris.push({ dim, pos, vel: { x: vel.x * 0.5 + rnd(force), y: vel.y * 0.3 + Math.random() * force, z: vel.z * 0.5 + rnd(force) }, life: 90 + Math.random() * 50, age: 0 });
}
/** Déclenche la chute : m garde sa place dans la liste des objets en vol, en phase "crash" */
export function strike(m) {
  const plane = !!m.plane, z = plane ? 0.9 + m.size * 0.16 : m.v === 8 ? 2.2 : 1.5;
  for (const n of ["exp_flash", "exp_boule", "exp_etincelles", "exp_fumee", "exp_debris"]) fx(m.dim, n, m.pos, { taille: z });
  report(m.dim, m.pos, "explosion", "explosion_loin", 1.6, 400);
  if (!m.entity) m.entity = visual(m.dim, plane ? m.M.type : "arsenal:balistique", m.pos, plane ? undefined : m.v);
  if (!m.rocket) quiet(() => m.entity?.setProperty(plane ? "arsenal:etat" : "arsenal:chute", plane ? 3 : 1));
  m.phase = "crash"; m.age = 0; m.spin = (Math.random() < 0.5 ? -1 : 1) * (plane ? 1.4 + Math.random() : 3);
  m.vel = plane ? mul(m.vel, 0.85) : { x: m.vel.x * 0.42 + rnd(0.3), y: m.vel.y * 0.3, z: m.vel.z * 0.42 + rnd(0.3) };
  falling++;
  shed(m.dim, m.pos, m.vel, falling > 10 ? 1 : plane ? 4 + Math.round(m.size / 2) : 3);
  scatter(m, m.pos, mul(m.vel, 0.7), 0.4);
  tell(m.dim, m.pos, 190, (o, d) => own(o, "avion_chute", Math.max(0.25, 1 - d / 210)));
}
/** Nombre d'engins en chute : au-delà d'une dizaine, la fumée est allégée */
let falling = 0;
/** Un tick de chute ; renvoie faux une fois au sol */
export function fall(m) {
  m.age++;
  if (m.slide) return skid(m);
  const plane = !!m.plane, big = plane ? 0.7 + m.size * 0.16 : m.v === 8 ? 1.3 : 0.9, a = (m.spin * Math.PI) / 180, v = m.vel;
  m.vel = { x: (v.x * Math.cos(a) - v.z * Math.sin(a)) * 0.994, y: Math.max(-2.4, v.y - (plane ? 0.03 : 0.045)), z: (v.x * Math.sin(a) + v.z * Math.cos(a)) * 0.994 };
  const s = len(m.vel), hit = quiet(() => rayBloc(m.dim, m.pos, norm(m.vel), { maxDistance: s, includePassableBlocks: false, includeLiquidBlocks: true }));
  if (hit && HEAVY[m.plane] && !hit.block.isLiquid && hit.face === "Up" && Math.hypot(m.vel.x, m.vel.z) > 0.45) { touchdown(m, add(hit.block.location, { x: 0.5, y: 1, z: 0.5 }), big); return true; }
  if (hit || m.pos.y < -64 || m.age > 420) { falling = Math.max(0, falling - 1); drop(m.entity); if (hit) crash(m, add(hit.block.location, { x: 0.5, y: 1, z: 0.5 }), big); closeArea(m, hit ? 420 : 1); closeLane(m, 420); return false; }
  const from = m.pos;
  m.pos = add(m.pos, m.vel);
  const steps = Math.max(1, Math.ceil(s / (falling > 25 ? 4 : falling > 10 ? 2.4 : 1.1)));
  if (HEAVY[m.plane] || !plane) trainer(m, "trainee_noire", 4, 0.7, false, big); else for (let i = 0; i < steps; i++) fx(m.dim, "sillage_noir", add(from, mul(m.vel, i / steps)), { taille: big });
  fx(m.dim, "sillage_feu", m.pos, { taille: big, direction: mul(norm(m.vel), -1) });
  if (HEAVY[m.plane] && m.age === 24) { // l'aile lâche : l'avion se met en vrille
    m.spin *= 2.1; report(m.dim, m.pos, "dechirure", "explosion_loin", 1.8, 320);
    fx(m.dim, "exp_flash", m.pos, { taille: 2.6 * big }); fx(m.dim, "exp_boule", m.pos, { taille: 1.5 * big }); fx(m.dim, "exp_fumee", m.pos, { taille: 1.2 * big }); fx(m.dim, "exp_etincelles", m.pos, { taille: 1.5 * big });
    shed(m.dim, m.pos, m.vel, 7, 0.7); scatter(m, m.pos, mul(m.vel, 0.8), 0.2);
  }
  if (m.age % 14 === 7) { fx(m.dim, "exp_boule", m.pos, { taille: big * 0.45 }); fx(m.dim, "exp_etincelles", m.pos, { taille: big * 0.5 }); sound(m.dim, "explosion_grenade", m.pos, 3, 0.9 + rnd(0.15)); shed(m.dim, m.pos, m.vel, 1); }
  return true;
}
/** Appareils assez gros pour labourer le sol avant d'exploser */
const HEAVY = { bombardier: 52, attaque: 40, recon: 26 };
/** Premier contact : l'avion rebondit sur le ventre et part en glissade */
function touchdown(m, at, big) {
  m.slide = 1; m.pos = add(at, { x: 0, y: 0.7, z: 0 }); m.vel = { x: m.vel.x * 1.15, y: 0, z: m.vel.z * 1.15 };
  quiet(() => m.entity?.setProperty("arsenal:etat", 5));
  explode(m.dim, at, { blank: m.blank, power: destruction() ? 2 : 0, radius: 5, dmg: 24, fire: true, size: 0.9 * big, snd: "explosion_grenade" }, m.owner);
  report(m.dim, at, "raclage", "explosion_loin", 1.8, 260);
  tell(m.dim, at, 90, (o, d) => shake(o, 0.9 * (1 - d / 95), 2, "positional"));
  shed(m.dim, add(at, { x: 0, y: 0.6, z: 0 }), m.vel, 4, 0.5);
}
/** Glissade : sillon creusé, gerbes de terre et d'étincelles, tout ce qui est devant est fauché */
function skid(m) {
  const dim = m.dim, big = 0.7 + m.size * 0.16, s = Math.hypot(m.vel.x, m.vel.z), d = norm({ x: m.vel.x, y: 0, z: m.vel.z }), side = { x: -d.z, y: 0, z: d.x };
  const ray = (p, q, l) => quiet(() => rayBloc(dim, p, q, { maxDistance: l, includePassableBlocks: false, includeLiquidBlocks: true }));
  const wall = ray(add(m.pos, { x: 0, y: 1.3, z: 0 }), d, s + 1.6), next = add(m.pos, { x: m.vel.x, y: 0, z: m.vel.z }), low = ray(add(next, { x: 0, y: 2.2, z: 0 }), { x: 0, y: -1, z: 0 }, 9);
  if (wall || s < 0.28 || ++m.slide > HEAVY[m.plane] || low?.block.isLiquid) {
    falling = Math.max(0, falling - 1); drop(m.entity); stopScream(dim);
    crash(m, { x: m.pos.x, y: Math.floor(m.pos.y), z: m.pos.z }, big); closeArea(m, 420); closeLane(m, 420); return false;
  }
  const y = low ? low.block.location.y + 1.7 : m.pos.y - 0.7;
  m.pos = { x: next.x, y: m.pos.y + Math.max(-0.7, Math.min(0.6, y - m.pos.y)), z: next.z }; m.vel = { x: m.vel.x * 0.972, y: 0, z: m.vel.z * 0.972 };
  const g = add(m.pos, { x: 0, y: -0.5, z: 0 });
  for (const k of [-1, 1]) {
    const w = add(g, mul(side, k * big * 1.3));
    fx(dim, "onde_sol", w, { direction: { x: side.x * k + d.x * 0.6, y: 0.5, z: side.z * k + d.z * 0.6 } });
    fx(dim, "etincelles", w, { direction: { x: side.x * k * 0.6 - d.x, y: 0.7, z: side.z * k * 0.6 - d.z } });
  }
  if (m.slide % 2) { fx(dim, "exp_poussiere", g, { taille: 0.55 * big }); fx(dim, "sillage_feu", m.pos, { taille: big * 1.2, direction: mul(d, -1) }); }
  if (m.slide % 3 === 0) { fx(dim, "exp_debris", g, { taille: 0.6 * big }); fx(dim, "sillage_noir", add(m.pos, { x: 0, y: 0.8, z: 0 }), { taille: big * 1.1 }); if (destruction() && !m.blank) quiet(() => souffler(dim, add(g, { x: 0, y: -0.7, z: 0 }), 1.5 + big * 0.35, { breaksBlocks: true, causesFire: m.slide % 9 === 0 })); }
  if (m.slide % 26 === 0) report(dim, m.pos, "raclage", undefined, 1.8, 90);
  if (m.slide % 15 === 0) { scatter(m, add(m.pos, { x: 0, y: 0.6, z: 0 }), { x: m.vel.x * 0.7, y: 0.4, z: m.vel.z * 0.7 }, 0.08); shed(dim, m.pos, m.vel, 2, 0.5); }
  if (!m.blank) for (const e of quiet(() => dim.getEntities({ location: m.pos, maxDistance: 2 + big * 1.5, excludeTypes: IGNORE })) ?? []) quiet(() => { e.applyDamage(24); e.applyKnockback({ x: d.x * 2.5, z: d.z * 2.5 }, 0.6); });
  return true;
}
const stopScream = (dim) => { if (falling < 2) quiet(() => dim.runCommand("stopsound @a arsenal.avion_chute")); };
const GLASS = ["minecraft:glass", "minecraft:glass_pane", "minecraft:tinted_glass", ...["white", "light_gray", "gray", "black", "brown", "red", "orange", "yellow", "lime", "green", "cyan", "light_blue", "blue", "purple", "magenta", "pink"].flatMap((c) => [`minecraft:${c}_stained_glass`, `minecraft:${c}_stained_glass_pane`])];
/** Écrasement d'un gros appareil : boule de feu qui monte, onde au sol, vitres soufflées, terrain en feu */
function cataclysm(m, at, big) {
  const dim = m.dim, H = add(at, { x: 0, y: 1, z: 0 });
  report(dim, at, "crash", "crash_loin", 2, 520, undefined, "basse_enorme");
  slam(dim, at, 0.75 * big, 70 + 28 * big);
  fx(dim, "exp_flash", H, { taille: 3.2 * big });
  tell(dim, at, 55, (o) => quiet(() => o.camera.fade({ fadeColor: { red: 1, green: 0.72, blue: 0.38 }, fadeTime: { fadeInTime: 0.02, holdTime: 0, fadeOutTime: 0.45 } }))); // éclair orangé
  tell(dim, at, 130, (o, d) => shake(o, 1.6 * (1 - d / 140), 2.2, "positional"));
  for (let i = 1; i <= 9; i++) system.runTimeout(() => { // la colonne de feu grimpe puis noircit
    const up = add(at, { x: rnd(0.7 * big), y: 1 + i * 1.35 * big, z: rnd(0.7 * big) });
    fx(dim, "exp_boule", up, { taille: big * (1.7 - i * 0.1) }); if (i % 2) fx(dim, "exp_fumee", add(up, { x: 0, y: 1.5, z: 0 }), { taille: big * (1 + i * 0.1) });
  }, i * 2);
  for (let r = 0; r < 6; r++) system.runTimeout(() => { // onde de poussière qui court au sol
    const R = 2 + r * 2.7 * big, n = 18 + r * 4;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; fx(dim, "onde_sol", add(at, { x: Math.cos(a) * R, y: 0.3, z: Math.sin(a) * R }), { direction: { x: Math.cos(a), y: 0.1, z: Math.sin(a) } }); }
  }, 1 + r * 2);
  shed(dim, H, { x: m.vel.x * 1.4, y: 2.6, z: m.vel.z * 1.4 }, 14, 0.95);
  if (!destruction() || m.blank) return;
  system.runTimeout(() => { // kérosène projeté vers l'avant
    for (let i = 0; i < 16 * big; i++) {
      const f = Math.random() * 7 * big, g = ground(m, at.x + m.vel.x * f + rnd(4 * big), at.z + m.vel.z * f + rnd(4 * big), at.y);
      if (g) quiet(() => { const b = dim.getBlock(g); if (b?.isAir) b.setType("minecraft:fire"); });
    }
  }, 6);
  system.runTimeout(() => quiet(() => { // les vitres explosent avec le souffle
    const R = Math.round(13 + 6 * big), c = { x: Math.floor(at.x), y: Math.floor(at.y), z: Math.floor(at.z) };
    const found = [...dim.getBlocks(new BlockVolume({ x: c.x - R, y: c.y - 6, z: c.z - R }, { x: c.x + R, y: c.y + 14, z: c.z + R }), { includeTypes: GLASS }, true).getBlockLocationIterator()].slice(0, 160);
    found.forEach((l, i) => system.runTimeout(() => quiet(() => { dim.setBlockType(l, "minecraft:air"); const q = add(l, { x: 0.5, y: 0.5, z: 0.5 }); if (i % 4 === 0) sound(dim, "random.glass", q, 2, 0.7 + Math.random() * 0.4); if (i % 2) fx(dim, "etincelles", q, { direction: norm(add(q, mul(at, -1))) }); }), Math.floor(i / 25)));
  }), 8);
}
function crash(m, at, big) {
  const plane = !!m.plane, dim = m.dim;
  stopScream(dim);
  if (HEAVY[m.plane]) cataclysm(m, at, big);
  explode(dim, at, { power: plane ? 2.4 + m.size * 0.6 : 3.2, blank: m.blank, radius: plane ? 6 + m.size : 7, dmg: 40, fire: true, size: 0.9 + big * 0.7, snd: "explosion" }, m.owner);
  tell(dim, at, 60, (o, d) => shake(o, 1.1 * big * (1 - d / 64), 0.9, "positional"));
  shed(dim, add(at, { x: 0, y: 0.6, z: 0 }), { x: m.vel.x, y: 1.6, z: m.vel.z }, plane ? 7 : 4, 0.6);
  scatter(m, add(at, { x: 0, y: 0.8, z: 0 }), { x: m.vel.x * 0.35, y: 0.55, z: m.vel.z * 0.35 }, 0.6, true);
  if (plane) quiet(() => { const n = m.plane === "drone" ? (Math.random() < 0.35 ? 1 : 0) : m.M?.heavy ? 6 : m.plane === "attaque" ? 4 : 2; if (n) dim.spawnItem(new ItemStack("arsenal:piece", n), add(at, { x: 0, y: 1, z: 0 })); }); // pièces récupérables
  for (let i = 1; i <= (plane && falling < 12 ? 3 : 1); i++) system.runTimeout(() => { // réservoirs et munitions qui sautent ensuite
    const g = ground(m, at.x + rnd(3 * big), at.z + rnd(3 * big), at.y);
    if (!g) return;
    fx(dim, "exp_boule", g, { taille: 0.7 * big }); fx(dim, "exp_etincelles", g, { taille: 0.7 }); report(dim, g, "explosion_grenade", "explosion_loin", 1.2, 200);
    if (destruction() && !m.blank) quiet(() => souffler(dim, g, 1.8, { breaksBlocks: true, causesFire: true }));
  }, i * 11 + Math.floor(Math.random() * 8));
  if (m.v === 3) system.runTimeout(() => releaseGasSmall(dim, at, "toxique", m.owner), 8); // la charge chimique fuit
  wrecks.push({ dim, at, big, end: system.currentTick + (HEAVY[m.plane] ? 900 : 380) });
  if (wrecks.length > 10) wrecks.shift();
}
function stepDebris(o) {
  o.age++; o.vel = { x: o.vel.x * 0.985, y: o.vel.y - 0.045, z: o.vel.z * 0.985 };
  const s = len(o.vel), hit = o.age % 2 ? quiet(() => rayBloc(o.dim, o.pos, norm(o.vel), { maxDistance: s * 2.05, includePassableBlocks: false })) : undefined; // un regard sur deux, mais deux fois plus loin
  if (hit) { fx(o.dim, "exp_etincelles", o.pos, { taille: 0.35 }); fx(o.dim, "sillage_noir", o.pos, { taille: 0.35 }); return false; }
  o.pos = add(o.pos, o.vel);
  fx(o.dim, "sillage_feu", o.pos, { taille: 0.22, direction: mul(norm(o.vel), -1) });
  if (o.age % 2) fx(o.dim, "sillage_noir", o.pos, { taille: 0.26 });
  return o.age < o.life;
}
/** Fumée d'un appareil touché mais encore en vol */
export function wounded(m) {
  const k = m.hp / m.M.hp;
  if (k > 0.6) return;
  fx(m.dim, "sillage_noir", m.pos, { taille: 0.25 + (0.6 - k) * 0.9 });
  if (k < 0.3 && m.age % 2) fx(m.dim, "sillage_feu", m.pos, { taille: 0.4, direction: mul(norm(m.vel), -1) });
}
boucle(() => {
  const now = system.currentTick;
  if (debris.length) debris = debris.filter((o) => { try { return stepDebris(o); } catch (e) { noter(e); return false; } });
  if (junk.length) junk = junk.filter((o) => { try { return stepJunk(o); } catch (e) { noter(e); drop(o.entity); return false; } });
  if (now % 4 || !wrecks.length) return;
  wrecks = wrecks.filter((w) => w.end > now);
  for (const w of wrecks) {
    const left = Math.min(1, (w.end - now) / 200), at = add(w.at, { x: rnd(1.4 * w.big), y: 0.2, z: rnd(1.4 * w.big) });
    fx(w.dim, "epave_fumee", at, { taille: w.big * (0.5 + left * 0.5) }); fx(w.dim, "epave_feu", at, { taille: w.big * left });
    if (w.big > 1.1 && now % 8 === 0) fx(w.dim, "epave_fumee", add(at, { x: 0, y: 4 + Math.random() * 5, z: 0 }), { taille: w.big * 1.7 * (0.4 + left * 0.6) }); // colonne visible de loin
    if (now % 28 === 0) sound(w.dim, "fire.fire", w.at, 1.5, 0.8);
  }
}, 1);
