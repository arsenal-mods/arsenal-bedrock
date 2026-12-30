import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { artMenu } from "./artillerie.js";
import { fortOf } from "./forts.js";
import { illimite, monde } from "./main.js";
import { defcon } from "./defcon.js";
import { trainer } from "./trainee.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, creative, countAmmo, takeAmmo, ask, explode, hurt, dropBomb, destruction, souffler, IGNORE } from "./main.js";
import { flying, addFlying, bases, save, jammed, flat, top, visual, drop, tell, openArea, closeArea, ready, ground, icon, blockAt } from "./missiles.js";
import { friend, level, shoot, pickTarget, linked } from "./radar.js";
import { aim, charge, idle, loading, partOf, put } from "./machines.js";
import { shell } from "./journal.js";
import { energie, frappe } from "./reacteur.js";
import { pilotee } from "./postes.js";
import { smoke, smoky } from "./plus.js";
import { dessous, lacher_, perdu, advance, blocked, corridor, leave, plan, roar, ticks, PITCH } from "./trajet.js";
import { cfg, extras, inSector, restock, sort, FORMES, OGIVES } from "./reglages.js";
import { GUERRE, discret, enGuerre } from "./equipes.js";
import { hostile, intrusDe } from "./hostile.js";
import { gardeBase } from "./ligne.js";
import { bloque } from "./partie.js";
const boucle = boucles("appui");

// ===================== BATTERIE ENDOMMAGÉE =====================
/** Coups portés à une installation ; à 4, elle saute (la boucle des missiles voit le socle disparaître) */
export function wreck(b, n = 1) {
  b.wear = (b.wear ?? 0) + n;
  const dim = monde(b.d);
  fx(dim, "etincelles", top(b, 1.2), { direction: { x: 0, y: 1, z: 0 } }); sound(dim, "impact_metal", top(b), 3, 0.6);
  if (b.wear < 4) { fx(dim, "sillage_noir", top(b, 1.4), { taille: 0.4 }); return false; }
  quiet(() => blockAt(b)?.setType("minecraft:air"));
  return true;
}
/** Balle de 12,7 sur une installation */
export function breach(dim, block, shooter) {
  const l = block.location, b = bases.find((o) => o.d === dim.id && o.x === l.x && o.y === l.y && o.z === l.z);
  if (!b || (shooter && b.o !== shooter.id && friend(shooter.id, b.o))) return;
  const down = wreck(b);
  if (shooter?.isValid) hud(shooter, down ? (EN ? "§aInstallation destroyed!" : "§aInstallation détruite !") : (EN ? `§6Installation hit §8(${b.wear} / 4)` : `§6Installation touchée §8(${b.wear} / 4)`), 40);
}

/** Le modèle est plus large que son bloc : toucher la tourelle ou la rampe compte aussi */
export function graze(dim, from, dir, reach, shooter) {
  for (const b of bases) {
    if (b.d !== dim.id) continue;
    const t = sub(top(b, 1.1), from), k = t.x * dir.x + t.y * dir.y + t.z * dir.z;
    if (k < 2.5 || k > reach + 1.2 || len(sub(t, mul(dir, k))) > 1.35) continue;
    const block = blockAt(b);
    if (block) { breach(dim, block, shooter); return true; }
  }
  return false;
}

// ===================== TOURELLE GATLING =====================
export const CIWS = "arsenal:ciws", LRM = "arsenal:lrm", ROCKET = "arsenal:roquette_sol";
/** @type {Record<string, number>} */
/** Capacité de chaque batterie : la seule référence, partout */
export const FULL = { art: 40, dca: 16, ciws: 900, lrm: 12 };
const SAM = "arsenal:intercepteur", DRUM = FULL.ciws, SHELL = "arsenal:balle_lourde";
/** @type {Map<any, any>} */
const guns = new Map();
const gun = (b) => { let g = guns.get(b); if (!g) guns.set(b, (g = { m: undefined, mob: undefined, on: false, snd: 0, hot: 0 })); return g; };
const foe = (b, m) => !discret(m, b) && hostile(b, m);
function seek(b, from, dim, now) {
  const g = gun(b);
  let best, low = 1e9;
  for (const m of flying) {
    if (m.dim.id !== b.d || !foe(b, m) || !(m.phase === "vol" || m.phase === "chute") || !cfg(b, sort(m)) || !inSector(b, m.pos)) continue;
    const d = len(sub(m.pos, from));
    if (d > cfg(b, "portee") * (b.lot ? 1.15 : 1) || (m.fpv && m.oid === b.o)) continue;
    let n = 0; for (const [o, x] of guns) if (o !== b && x.m === m) n++;
    const P = cfg(b, "prio"), s = (m.obus ? 70 : 0) + (P === 2 ? d - (m.plane ? 0 : 200) : P === 3 ? -len(m.vel) * 80 : P === 1 ? d : d - (m.plane ? 0 : 30)) + n * 70 - (m === g.m ? 25 : 0);
    if (s < low) { low = s; best = m; }
  }
  g.m = best;
  const land = cfg(b, "sol"), men = cfg(b, "joueur") || (!!b.lot && defcon(fortOf(b)) === 1);
  if (best || !land || (!b.air && !men)) { g.mob = undefined; return; }
  if (g.mob && (!g.mob.isValid || len(sub(g.mob.location, from)) > land + 4)) g.mob = undefined;
  if (!g.mob && now % 10 === 0) g.mob = [...(b.air ? quiet(() => dim.getEntities({ location: from, maxDistance: land, families: ["monster"], excludeTypes: IGNORE })) ?? [] : []), ...(men ? gens().filter((o) => o.dimension.id === b.d && len(sub(o.location, from)) < land && intrusDe(b.o, o)) : [])]
    .filter((e) => inSector(b, e.location))
    .filter((e) => (quiet(() => e.getComponent("minecraft:health")?.currentValue) ?? 0) > 0).sort((a, c) => len(sub(a.location, from)) - len(sub(c.location, from))).slice(0, 8).find((e) => open(dim, from, e));
}
const open = (dim, from, e) => { const at = add(e.location, { x: 0, y: 1, z: 0 }), t = sub(at, from), d = len(t); return !smoky(dim, from, at) && !quiet(() => rayBloc(dim, add(from, mul(norm(t), 1)), norm(t), { maxDistance: Math.max(0.1, d - 1.8), includePassableBlocks: false })); };
/** Une autre Gatling tire-t-elle encore ? Couper le son couperait aussi le sien */
export const gronde = (b) => { for (const [o, x] of guns) if (o !== b && x.on && bases.includes(o)) return true; return bases.some((o) => o !== b && o.k === "ciws" && pilotee(o, true)); };
function cease(b, g) { if (!g.on) return; g.on = false; put(partOf(b), "tir", 0); if (!gronde(b)) quiet(() => monde(b.d).runCommand("stopsound @a arsenal.ciws_tir")); sound(monde(b.d), "ciws_fin", top(b, 1.4), 3); }
function tendCiws(b, now) {
  const g = gun(b);
  if (pilotee(b)) { g.on = false; g.m = g.mob = undefined; return; } // un joueur la tient
  if (!b.n || b.hold || jammed(b)) { cease(b, g); g.m = g.mob = undefined; idle(b); return; }
  const dim = monde(b.d), from = top(b, 1.45);
  if (now >= (g.lag ?? 0) && (now % 3 === 0 || (g.m && (!flying.includes(g.m) || g.m.phase === "crash")))) seek(b, from, dim, now);
  if (g.mob && ((quiet(() => g.mob.getComponent("minecraft:health")?.currentValue) ?? 0) <= 0 || (now % 10 === 5 && !quiet(() => open(dim, from, g.mob))))) g.mob = undefined;
  const at = g.m ? g.m.pos : g.mob ? quiet(() => add(g.mob.location, { x: 0, y: 1, z: 0 })) : undefined;
  if (!at) { cease(b, g); idle(b); return; }
  if (cfg(b, "rafale") && now % 34 > 15) { if (g.on) cease(b, g); return; } // rafales courtes : économe
  const d = len(sub(at, from)), spot = g.m ? add(at, mul(g.m.vel, d / 8)) : at, locked = aim(b, spot, true);
  if (!locked) { if (g.on && ++g.hot > 6) cease(b, g); return; }
  g.hot = 0;
  if (!g.on) { g.on = true; g.snd = 0; put(partOf(b), "tir", 1); }
  if (now >= g.snd) { g.snd = now + 19; report(dim, from, "ciws_tir", "ciws_tir_loin", 1.2, 200); }
  b.n--; g.dirty = true;
  const u = norm(sub(spot, from)), nose = add(from, mul(u, 2.3));
  for (let i = 0; i < 2; i++) fx(dim, "tracante", nose, { direction: norm(add(u, { x: rnd(0.02), y: rnd(0.02), z: rnd(0.02) })), vitesse: 170, duree: Math.min(0.75, (d + 12) / 170) });
  fx(dim, "exp_flash", nose, { taille: 0.28 + Math.random() * 0.12 });
  if (now % 2) fx(dim, "douille_grosse", add(from, { x: 0, y: -0.3, z: 0 }), { direction: { x: -u.z + rnd(0.3), y: 0.4, z: u.x + rnd(0.3) } });
  if (now % 6 === 0) fx(dim, "fumee_canon", nose, { direction: u });
  if (g.m) {
    const m = g.m;
    if (now % 3 === 0) { const q = add(m.pos, { x: rnd(5), y: rnd(5), z: rnd(5) }); fx(dim, "eclat_air", q); if (now % 9 === 0) fx(dim, "exp_boule", q, { taille: 0.22 }); fx(dim, "exp_flash", q, { taille: 0.3 }); fx(dim, "exp_fumee", q, { taille: 0.12 }); if (now % 6 === 0) sound(dim, "eclat_air", q, 5); }
    if (Math.random() > Math.max(0.25, Math.min(0.92, 1.05 - d / 140)) * (linked(b) ? 1.1 : 1) * (m.ecm ? 0.6 : 1) * [1.1, 0.55, 0.32][level()] * (energie(b) === 1 ? 1.4 : 1) * (b.lot ? GUERRE.gatling * gardeBase(b) : 1)) return;
    shell(m);
    m.hp = (m.hp ?? 45) - (m.M.hs ? 0.12 : m.plane ? 5 : m.rocket ? 4 : 2.3);
    fx(dim, "etincelles", m.pos, { direction: mul(u, -1) });
    if (m.hp > 0) return;
    shoot(m, "ciws"); b.kills = (b.kills ?? 0) + 1; g.m = undefined; g.lag = now + [3, 14, 22][level()]; // le temps de reprendre une piste
    tell(dim, from, 130, (o) => { if (!m.mute) hud(o, (EN ? `§a${m.plane ? m.M.n : m.obus ? "Shell" : "Missile"} shot down by the Gatling!` : `§a${m.plane ? m.M.n : m.obus ? "Obus" : "Missile"} abattu par la Gatling !`), 50); own(o, "touche_tete", 0.7); });
  } else if (g.mob && now % 2 === 0) { fx(dim, "sang", at, { direction: mul(u, -1) }); if (g.mob.typeId === "minecraft:player") { // un joueur a le temps de réagir : la tourelle le prévient, et le manque souvent
      if (now > (g.vu ?? 0)) { const q = /** @type {any} */ (g.mob); own(q, "verrou", 0.8, 0.7); hud(q, (EN ? "§c§lSPOTTED §r§7a Gatling is aiming at you: smoke, or take cover" : "§c§lREPÉRÉ §r§7une Gatling te vise : fumigène, ou à couvert"), 50); } g.vu = now + 60;
      if (Math.random() < (b.lot && enGuerre() ? 0.34 : 0.7) - d / 90) hurt(g.mob, 2.4, undefined, false);
    } else hurt(g.mob, 3.2, undefined, false); if (now % 6 === 0) sound(dim, "impact_chair", at, 1.5); }
}
async function ciwsMenu(p, b) {
  const have = illimite(p) ? DRUM : countAmmo(p, SHELL), room = DRUM - b.n;
  const form = new ActionFormData().title(b.name || (EN ? "Gatling Turret" : "Tourelle Gatling")).body((EN ? `§7Ammo: ${b.n ? "§a" : "§c"}${b.n} §8/ ${DRUM}
§7Range: §f${cfg(b, "portee")} blocks in the air, ${cfg(b, "sol")} on the ground
§7Kills: §f${b.kills ?? 0}
§7Radar: ${linked(b) ? "§alinked §8(more accurate)" : "§8not linked"}${jammed(b) ? "\n\n§bJammed by an EMP" : b.hold ? "\n\n§cFire blocked" : b.n ? "\n\n§aOn standby, automatic fire" : "\n\n§cNeeds reloading"}` : `§7Munitions : ${b.n ? "§a" : "§c"}${b.n} §8/ ${DRUM}\n§7Portée : §f${cfg(b, "portee")} blocs en l'air, ${cfg(b, "sol")} au sol\n§7Destructions : §f${b.kills ?? 0}\n§7Radar : ${linked(b) ? "§areliée §8(plus précise)" : "§8non reliée"}${jammed(b) ? "\n\n§bBrouillée par une IEM" : b.hold ? "\n\n§cTir bloqué" : b.n ? "\n\n§aEn veille, tir automatique" : "\n\n§cÀ recharger"}`));
  const acts = [], put_ = (t, i, f) => { form.button(t, icon(i)); acts.push(f); };
  put_((EN ? `Reload
§8${illimite(p) ? "unlimited" : have} heavy rounds` : `Recharger\n§8${illimite(p) ? "infini" : have} munitions lourdes`), SHELL, () => { const n = Math.min(room, have); if (n > 0) { if (!illimite(p)) takeAmmo(p, SHELL, n); b.n += n; charge(b, b.n - n); } else own(p, "etabli_erreur"); save(); return ciwsMenu(p, b); });
  put_((EN ? `Fire: ${b.hold ? "§4blocked" : "§2automatic"}` : `Tir : ${b.hold ? "§4bloqué" : "§2automatique"}`), CIWS, () => { b.hold = !b.hold; save(); own(p, "menu_onglet"); return ciwsMenu(p, b); });
  put_((EN ? `Training: ${b.all ? "§2yes" : "§4no"}
§8also shoots at your own craft passing by, even if they are aimed elsewhere` : `Entraînement : ${b.all ? "§2oui" : "§4non"}\n§8tire aussi sur tes engins qui passent, même s'ils visent ailleurs`), "arsenal:drone_kamikaze", () => { b.all = !b.all; save(); own(p, "menu_onglet"); return ciwsMenu(p, b); });
  extras(p, b, put_, () => ciwsMenu(p, b));
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]();
}

// ===================== LANCE-ROQUETTES MULTIPLE =====================
const TUBES = FULL.lrm, NEAR = 35, FAR = 900;
const SOL$ = () => ({ id: ROCKET, n: (EN ? "Rockets" : "Roquettes"), c: "§6", t: 1, range: FAR, gap: 0, dca: 0.55 });
let SOL = SOL$(); bilingue(SOL$, () => SOL, (v) => { SOL = v; });
async function lrmMenu(p, b) {
  const have = illimite(p) ? TUBES : countAmmo(p, ROCKET), room = TUBES - b.n, d = b.cx === undefined ? 0 : Math.round(flat({ x: b.cx, z: b.cz }, b)), ok = b.n > 0 && d >= NEAR && d <= FAR && !b.busy && !jammed(b), n = Math.min(b.n, cfg(b, "nb"));
  const form = new ActionFormData().title(b.name || (EN ? "Rocket Artillery" : "Lance-roquettes multiple")).body((EN ? `§7Rockets: ${b.n ? "§a" : "§c"}${b.n} §8/ ${TUBES}
§7Target: ${b.cx === undefined ? "§8none" : `§f${b.cx} ${b.cz} §8(${d} blocks${d < NEAR ? ", §ctoo close" : d > FAR ? ", §ctoo far" : ""}§8)`}
§7Range: §f${NEAR} to ${FAR} blocks
§7Pattern: §f${FORMES[cfg(b, "forme")]}, ${cfg(b, "rayon")} blocks §8- §f${OGIVES[cfg(b, "ogive")].toLowerCase()}${jammed(b) ? "\n\n§bJammed by an EMP" : ""}` : `§7Roquettes : ${b.n ? "§a" : "§c"}${b.n} §8/ ${TUBES}\n§7Cible : ${b.cx === undefined ? "§8aucune" : `§f${b.cx} ${b.cz} §8(${d} blocs${d < NEAR ? ", §ctrop près" : d > FAR ? ", §ctrop loin" : ""}§8)`}\n§7Portée : §f${NEAR} à ${FAR} blocs\n§7Motif : §f${FORMES[cfg(b, "forme")]}, ${cfg(b, "rayon")} blocs §8- §f${OGIVES[cfg(b, "ogive")].toLowerCase()}${jammed(b) ? "\n\n§bBrouillé par une IEM" : ""}`));
  const acts = [], put_ = (t, i, f) => { form.button(t, icon(i)); acts.push(f); };
  if (ok) { put_((EN ? `§4§lFIRE§r
§8salvo of ${n}` : `§4§lTIRER§r\n§8salve de ${n}`), ROCKET, () => { b.left = cfg(b, "auto") ? cfg(b, "serie") - 1 : 0; volley(p, b, n); }); if (n > 1) put_((EN ? "§4Single rocket\n§8to adjust your aim" : "§4Une seule roquette\n§8pour régler le tir"), ROCKET, () => { b.left = 0; volley(p, b, 1); }); }
  put_((EN ? "Choose the target\n§8coordinates, notebook, designator" : "Choisir la cible\n§8coordonnées, carnet, désignateur"), "arsenal:designateur", async () => { const t = await pickTarget(p, b); if (t) { b.cx = t.cx; b.cz = t.cz; b.cy = t.cy; save(); own(p, "bip"); } return lrmMenu(p, b); });
  put_((EN ? `Reload
§8${illimite(p) ? "unlimited" : have} in stock` : `Recharger\n§8${illimite(p) ? "infini" : have} en stock`), ROCKET, () => { const k = Math.min(room, have); if (k > 0) { if (!illimite(p)) takeAmmo(p, ROCKET, k); b.n += k; save(); charge(b, b.n - k); } else own(p, "etabli_erreur"); return lrmMenu(p, b); });
  extras(p, b, put_, () => lrmMenu(p, b));
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]();
}
/** Point visé par la roquette i, selon le motif choisi */
function spot(b, way, i, n) {
  const r = cfg(b, "rayon"), k = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, side = { x: -way.z, z: way.x }, put_ = (a, f) => ({ x: b.cx + 0.5 + side.x * a + way.x * f, y: b.cy, z: b.cz + 0.5 + side.z * a + way.z * f });
  switch (n > 1 ? cfg(b, "forme") : 0) {
    case 1: return put_(k * r, rnd(1.5));
    case 2: { const h = Math.ceil(n / 2), q = h > 1 ? (Math.floor(i / 2) / (h - 1)) * 2 - 1 : 0; return i % 2 ? put_(q * r, 0) : put_(0, q * r); }
    case 3: { const c = Math.ceil(Math.sqrt(n)), g = (v) => (c > 1 ? (v / (c - 1)) * 2 - 1 : 0); return put_(g(i % c) * r, g(Math.floor(i / c)) * r); }
    default: { const a = i * 2.4 + rnd(0.4), q = n > 1 ? Math.sqrt((i + 0.5) / n) * r : 0; return put_(Math.cos(a) * q, Math.sin(a) * q); }
  }
}
export function volley(p, b, n) {
  if (bloque(b.o, "roquettes", p)) return;
  const dim = monde(b.d), way = norm({ x: b.cx + 0.5 - b.x, y: 0, z: b.cz + 0.5 - b.z }), dir = norm({ x: way.x, y: Math.tan((PITCH[cfg(b, "arc")] * Math.PI) / 180), z: way.z }), far = add(top(b, 1.6), mul(dir, 60)), alive = () => bases.includes(b);
  b.busy = true; quiet(() => p.isValid && hud(p, (EN ? `§6Aiming... §7${n} rocket${n > 1 ? "s" : ""}` : `§6Pointage... §7${n} roquette${n > 1 ? "s" : ""}`), 50));
  const lane = corridor(dim, top(b), { x: b.cx, y: 0, z: b.cz }); lane.users += n - 1;
  let t = 0, sent = 0, hush = 0;
  const run = boucle(() => {
    if (!alive() || !b.n || jammed(b) || sent >= n) {
      system.clearRun(run); b.busy = false; save();
      if (sent < n) { lane.users -= n - sent - 1; leave({ lane }, 1); }
      if (sent >= n && b.left > 0 && alive()) { b.left--; system.runTimeout(() => { if (!alive()) return; const got = restock(b, ROCKET, TUBES - b.n); if (got) { b.n += got; save(); charge(b, b.n - got); } if (b.n) system.runTimeout(() => { if (alive() && !b.busy) volley(p, b, Math.min(b.n, cfg(b, "nb"))); }, 90); }, 50); }
      return;
    }
    if (!sent && !hush && !aim(b, far) && ++t < 110) return; // la rampe tourne d'abord
    if (!hush) { for (let k = 0; k < 2; k++) system.runTimeout(() => sound(dim, "klaxon", top(b), 3, 1.1), 26 + k * 13); }
    if (hush++ < 56) return;
    if ((hush - 57) % cfg(b, "pause")) return;
    send(p, b, dim, way, dir, spot(b, way, sent, n), sent++, lane);
  }, 1);
}
function send(p, b, dim, way, dir, to, i, lane) {
  b.n--; b.shots = ((b.shots ?? 0) + 1) % 8;
  const s = partOf(b), side = { x: -way.z, y: 0, z: way.x }, col = b.n % 4, from = add(add(top(b, 1.55 + Math.floor(b.n / 4) * 0.36), mul(dir, 1.5)), mul(side, (col - 1.5) * 0.44));
  put(s, "tubes", Math.min(12, b.n)); put(s, "tir", b.shots);
  report(dim, from, "lrm_tir", "lrm_tir_loin", 1.5, 340, undefined, "basse_lourd");
  for (let k = 0; k < 14; k++) fx(dim, k % 2 ? "onde_sol" : "souffle", sub(from, mul(dir, 3.4)), { direction: { x: -dir.x + rnd(0.5), y: -dir.y * 0.3 + rnd(0.2), z: -dir.z + rnd(0.5) } });
  for (let k = 0; k < 3; k++) fx(dim, "flamme_missile", sub(from, mul(dir, 3 + k * 0.5)), { direction: mul(dir, -1) });
  fx(dim, "exp_flash", from, { taille: 1.2 }); tell(dim, from, 18, (o, d) => shake(o, 0.4 * (1 - d / 20), 0.35, "positional"));
  const m = { rocket: true, v: 1, M: SOL, dim, owner: p, oid: b.o, on: b.on, to, from, pos: from, dir, vel: mul(dir, 1.1), speed: 1.2, phase: "montee", age: 0, beat: i * 7, lead: i % 3 === 0, hp: 18, r: 34, mute: i > 0, ogive: cfg(b, "ogive"), fuse: cfg(b, "fusee"), chased: {}, known: {}, flares: 0, lane, entity: visual(dim, "arsenal:roquette_sol_vol", from, undefined, dir), area: undefined };
  plan(m, cfg(b, "arc")); addFlying(m); openArea(m);
}
export function stepRocket(m) {
  m.age++;
  const how = advance(m, "arsenal:roquette_sol_vol");
  if (!m.warned && m.lead && ticks(m) < 80) { m.warned = true; if (!m.mute) tell(m.dim, m.to, 90, (o) => { hud(o, (EN ? "§4§lARTILLERY FIRE §r§c- TAKE COVER" : "§4§lTIR D'ARTILLERIE §r§c- À COUVERT"), 50); own(o, "alerte_critique", 0.6); }); }
  if (how === "loin") return true;
  if (m.to.y === undefined && m.age % 5 === 0 && ready(m)) m.to.y = (quiet(() => m.dim.getTopmostBlock({ x: Math.floor(m.to.x), z: Math.floor(m.to.z) })?.location.y) ?? 64) + 1;
  smokeTrail(m); roar(m);
  if (!m.dive && m.u > 0.5 && ticks(m) < 34) { m.dive = true; sound(m.dim, "roquette_sol_arrive", m.to, 4); }
  if (how === "arrive" && !blocked(m) && ready(m)) lacher_(m); const haut = m.ogive === 3 ? 26 : m.fuse === 1 ? 10 : 0;
  const hit = blocked(m), air = !hit && haut && m.u > 0.6 && ticks(m) < 40 && dessous(m, haut);
  if (!hit && !air && (how !== "arrive" || m.libre)) { if (!m.libre || !perdu(m)) return true; drop(m.entity); closeArea(m, 1); leave(m, 1); return false; }
  drop(m.entity); land(m, hit ? add(add(hit.block.location, hit.faceLocation), mul(m.dir, -0.4)) : m.pos); closeArea(m, 220); leave(m, 160);
  return false;
}
function land(m, at) {
  const dim = m.dim, hot = m.ogive === 1;
  if (m.ogive !== 2) frappe(m, at, "r");
  if (m.ogive === 2) { smoke(dim, at); return; }
  if (m.ogive === 3) { fx(dim, "exp_flash", at, { taille: 1.6 }); fx(dim, "exp_fumee", at, { taille: 0.5 }); report(dim, at, "explosion_grenade", "explosion_loin", 1.1, 200); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 0.1 + Math.random() * 0.3; dropBomb(m.owner, dim, at, { x: m.vel.x * 0.25 + Math.cos(a) * r, y: -0.7, z: m.vel.z * 0.25 + Math.sin(a) * r }); } return; }
  const go = (q) => explode(dim, q, { power: hot ? 1.8 : 3.3, radius: m.fuse === 1 ? 9 : 7, dmg: hot ? 22 : 36, fire: hot, size: 1.3, snd: "explosion" }, m.owner);
  if (m.fuse === 2) { sound(dim, "impact_pierre", at, 3, 0.6); for (let i = 1; i <= 2; i++) if (destruction()) system.runTimeout(() => quiet(() => souffler(dim, add(at, mul(m.dir, i * 1.5)), 1.8, { breaksBlocks: true })), i * 2); system.runTimeout(() => go(add(at, mul(m.dir, 3.4))), 7); } else go(at);
  if (hot) for (let i = 0; i < 16; i++) { const g = ground(m, at.x + rnd(9), at.z + rnd(9), at.y); if (!g) continue; fx(dim, "nappe", g); if (destruction()) quiet(() => { const f = dim.getBlock(g); if (f?.isAir) f.setType("minecraft:fire"); }); }
}
function smokeTrail(m) { const back = mul(m.dir, -1); fx(m.dim, "flamme", add(m.pos, mul(back, 1.6)), { direction: back }); if (m.age % 2 === 0) trainer(m, "trainee_fine", 6, 0.35); }

/** @type {Record<string, any>} */
export const menuOf = { ciws: ciwsMenu, lrm: lrmMenu, art: (p, b) => artMenu(p, b) };
boucle(() => {
  const now = system.currentTick;
  for (const b of bases) if (b.k === "ciws") quiet(() => tendCiws(b, now)); else if (b.k === "lrm" && !b.busy && now % 20 === 0) put(partOf(b), "tubes", Math.min(12, b.n));
  if (now % 40) return;
  for (const b of bases) if (cfg(b, "auto") && !b.busy && !jammed(b)) { // coffre voisin
    const [id, max] = b.k === "dca" ? [SAM, FULL.dca] : b.k === "ciws" ? [SHELL, DRUM] : b.k === "lrm" ? [ROCKET, TUBES] : ["", 0];
    if (!max || b.n > max * 0.7 || !blockAt(b) || loading(b) || (b.n > max * 0.25 && partOf(b)?.lock > 0)) continue; // jamais en plein combat, sauf presque à sec
    const got = restock(b, id, max - b.n); if (got) { b.n += got; save(); charge(b, b.n - got); }
  }
  let dirty = false;
  for (const [b, g] of guns) { if (!bases.includes(b)) guns.delete(b); else if (g.dirty) { g.dirty = false; dirty = true; } }
  if (dirty) save();
}, 1);
