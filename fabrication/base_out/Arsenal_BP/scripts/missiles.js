import { world, system, ItemStack, EntityDamageCause, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, state, creative, countAmmo, takeAmmo, giveItem, ask, explode, cloud, follow, live, dropBomb, destruction, souffler, stun, wear, worn, maskOn, held, world_, setWorld, IGNORE } from "./main.js";

import { menuOf, stepRocket, volley, FULL } from "./appui.js";
import { remember as recall_ } from "./cibles.js";
import { CABLE, commanded, cut, netOf, wire } from "./reseau.js";
import "./centre.js";
import { brace, cracked, first, hidden, hot, muzzle, NOISETIER, ride, RIGS, second, smash, suits, swapHead, tend, wail, ZIRCON } from "./hyper.js";
import { advance, blocked, corridor, flightTime, leave, plan, remains, roar, ticks, ARCS, swift } from "./trajet.js";
import { cfg, extras, inSector, restock, sort } from "./reglages.js";
import { stepFpv } from "./fpv.js";
import { GUERRE, enGuerre, discret, chef, jeu, treve } from "./equipes.js";
import { energie, frappe } from "./reacteur.js";
import { abrite } from "./soutien.js";
import { achever, trainer } from "./trainee.js";
import { trace } from "./terrain.js";
import { fortOf } from "./forts.js";
import { marche, SALLE } from "./etages.js";
import { poste } from "./equipage.js";
import { hostile } from "./hostile.js";
import { charge, loading, mount, unmount, partOf, put as setPart, aim, idle, aimDir, kick, ahead, lift } from "./machines.js";
import { level, RADAR, TABLET, PLANES, command, friend, linked, stepPlane, shoot, snapshot, eta, swarmMenu, pickTarget, airMenu, closeLane } from "./radar.js";
import { fall } from "./epaves.js";
import { fired, lost, missed, record } from "./journal.js";
export { bases, flying, save, jammed, flat, top, key, mayUse, launcherMenu, dcaMenu, salvo, nuclear, visual, drop, tell, openArea, closeArea, ready, ground, icon, blockAt, impact, split };
export const addFlying = (m) => { flying.push(m); };
export const remove = (m) => { flying = flying.filter((o) => o !== m); };
// ===================== RÉGLAGES =====================
// palier, portée (blocs), écart (blocs), chance d'interception par la DCA
/** @type {any[]} */
export const MISSILES = [null,
  { id: "arsenal:m_explosif",   n: "Explosif",        c: "§a", t: 1, range: 1000,  gap: 3, dca: 0.7, d: "Gros cratère" },
  { id: "arsenal:m_incendiaire",n: "Incendiaire",     c: "§6", t: 1, range: 1000,  gap: 3, dca: 0.7, d: "Met toute la zone en feu" },
  { id: "arsenal:m_gaz",        n: "Gaz toxique",     c: "§2", t: 1, range: 1000,  gap: 3, dca: 0.7, d: "Nuage mortel sans masque" },
  { id: "arsenal:m_fragment",   n: "Fragmentation",   c: "§e", t: 2, range: 2500,  gap: 2, dca: 0.62, d: "S'ouvre en vol, 12 bombes" },
  { id: "arsenal:m_bunker",     n: "Anti-bunker",     c: "§8", t: 2, range: 2500,  gap: 0, dca: 0.58,  d: "Perce 14 blocs avant d'exploser" },
  { id: "arsenal:m_iem",        n: "IEM",             c: "§b", t: 2, range: 2500,  gap: 2, dca: 0.4, d: "Coupe batteries et DCA 90 s, sans casse" },
  { id: "arsenal:m_lourd",      n: "Thermobarique",   c: "§c", t: 3, range: 5000,  gap: 1, dca: 0.55, d: "Souffle énorme" },
  { id: "arsenal:m_nucleaire",  n: "Nucléaire",       c: "§4", t: 4, range: 10000, gap: 0, dca: 0.45, d: "Rase tout et laisse des radiations" },
  { id: "arsenal:m_hypersonique", n: "Hypersonique",  c: "§3", t: 3, range: 8000,  gap: 0, dca: 0.2, fast: 2.4, d: "Fonce et zigzague, difficile à intercepter" },
  { id: "arsenal:m_multiple",   n: "Têtes multiples", c: "§5", t: 3, range: 8000,  gap: 0, dca: 0.5, d: "Se sépare en 5 ogives, chacune sur son point" },
  { id: "arsenal:m_dague",      n: "Dague",           c: "§3", t: 3, range: 6000,  gap: 0, dca: 0.2, vit: 2.1, hs: true, type: "arsenal:dague", go: "hs_depart", sirene: true, furtif: true, d: "Tombe à la verticale, perce jusqu'aux caves" },
  { id: "arsenal:m_zircon",     n: "Zircon",          c: "§9", t: 3, range: 5000,  gap: 0, dca: 0.17, vit: 1.9, hs: true, type: "arsenal:zircon", go: "hs_fouet", furtif: true, ras: true, esquive: true, d: "Au ras du sol, renverse tout sur son passage" },
  { id: "arsenal:m_noisetier",  n: "Noisetier",       c: "§4", t: 3, range: 10000, gap: 0, dca: 0, vit: 1.7, hs: true, type: "arsenal:noisetier", go: "hs_depart", sirene: true, d: "36 projectiles en six vagues, rase un quartier" },
];
const RADAR_ID = "arsenal:radar", LAUNCHER = "arsenal:lanceur", DCA = "arsenal:dca", SAM = "arsenal:intercepteur", MARKER = "arsenal:designateur";
const SAM_MAX = 12, ALONE = 260, LINKED = 600, EMP_TIME = 1800;
const KINDS = { "arsenal:table_holo": "cc", "arsenal:camion_zircon": "lm", "arsenal:camion_lourd": "lm", "arsenal:silo": "lm", "arsenal:centre": "cc", "arsenal:ciws": "ciws", "arsenal:lrm": "lrm", [LAUNCHER]: "lm", [DCA]: "dca", [RADAR_ID]: "radar" };
const FACE = { x: 0, y: 1, z: 0 };

// ===================== REGISTRE =====================
let bases = [];
/** Sauvegarde en plusieurs morceaux : une propriété est limitée à 32 000 caractères */
const save = () => quiet(() => {
  const txt = JSON.stringify(bases.slice(-150)), n = Math.ceil(txt.length / 30000);
  for (let i = 0; i < n; i++) world.setDynamicProperty("arsenal:batteries" + (i || ""), txt.slice(i * 30000, (i + 1) * 30000));
  world.setDynamicProperty("arsenal:batteries_n", n);
});
const recall = () => { const n = Number(world.getDynamicProperty("arsenal:batteries_n") ?? 1); let t = ""; for (let i = 0; i < n; i++) t += String(world.getDynamicProperty("arsenal:batteries" + (i || "")) ?? (i ? "" : "[]")); return JSON.parse(t); };
const blockAt = (b) => quiet(() => world.getDimension(b.d).getBlock({ x: b.x, y: b.y, z: b.z }));
const top = (b, h = 1) => ({ x: b.x + 0.5, y: b.y + h + (b.pit ? lift(b) : 0), z: b.z + 0.5 });
const nuclear = () => world_("nucleaire") !== false;
const jammed = (b) => (b.emp ?? 0) > Date.now();
function register(block, player, kind) {
  const l = block.location, d = block.dimension.id;
  let b = bases.find((o) => o.d === d && o.x === l.x && o.y === l.y && o.z === l.z);
  if (!b) { b = { d, x: l.x, y: l.y, z: l.z, k: kind, o: player.id, on: player.name, m: 0, n: 0, all: false, air: true, cm: 0 }; if (RIGS[block.typeId]) b.g = RIGS[block.typeId]; bases.push(b); outfit(b, player); save(); }
  return b;
}
/** Nouvelle batterie : réglages préférés du joueur ; en créatif, elle arrive chargée et ne se vide pas */
function outfit(b, p) {
  Object.assign(b, quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:modele_" + b.k) ?? "{}"))) ?? {});
  if (creative(p) && b.k !== "radar" && b.k !== "cc") { b.inf = true; if (b.k === "lm") { b.m = b.last = first(b); if (b.g === "cam2") b.r2 = 1; } else b.n = FULL[b.k]; }
}
/** Pose une batterie par le menu : même effet qu'à la main */
export function install(block, p, lot, id, o = p.id, on = p.name) { const b = register(block, p, KINDS[id]); Object.assign(b, { lot, o, on }); save(); mount(b, true); sound(block.dimension, "etabli_poser", top(b), 1.5); return b; }
export function raze(b) { cut(b); bases = bases.filter((o) => o !== b); save(); unmount(b); quiet(() => blockAt(b)?.setType("minecraft:air")); }
/** Recharge les batteries à munitions infinies, avec leur bruit et leur délai habituels */
const pause = new Map();
function topUp() {
  for (const b of bases) {
    if (!b.inf || b.k === "radar" || b.k === "cc") continue;
    const low = b.k === "lm" ? !b.m : b.n <= FULL[b.k] * 0.3;
    if (!low || b.busy || b.left > 0 || jammed(b) || !blockAt(b)) { pause.delete(b); continue; }
    const t = pause.get(b);
    if (t === undefined) { pause.set(b, system.currentTick + 110); continue; } // le temps que le mât revienne
    if (system.currentTick < t) continue;
    pause.delete(b);
    if (b.k === "lm") { const v = first(b); if (MISSILES[v].t === 4 && !nuclear()) continue; b.m = v; if (b.g === "cam2") b.r2 = 1; setVisual(b, v); charge(b); } else { const n = b.n; b.n = FULL[b.k]; charge(b, n); }
    save();
  }
}
const FEED = { dca: SAM, ciws: "arsenal:balle_lourde", lrm: "arsenal:roquette_sol" };
/** Clic avec la bonne munition ou le désignateur en main : pas besoin d'ouvrir le menu */
function direct(p, b) {
  const id = held(p)?.typeId ?? "";
  if (id === CABLE) { wire(p, b); return true; }
  if (id === MARKER && (b.k === "lm" || b.k === "lrm")) {
    const t = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:cible"))));
    if (t?.d !== b.d) { hud(p, "§6Aucune cible désignée dans cette dimension", 50); return true; }
    Object.assign(b, { cx: t.x, cy: t.y, cz: t.z, exact: true }); save(); own(p, "verrou"); hud(p, `§aCible transmise : §f${t.x} ${t.z} §8(${Math.round(flat(t, b))} blocs)`, 60); return true;
  }
  if (id && id === FEED[b.k]) {
    const n = Math.min(FULL[b.k] - b.n, creative(p) ? 999 : countAmmo(p, id));
    if (n <= 0) return false;
    if (!creative(p)) takeAmmo(p, id, n);
    b.n += n; save(); charge(b, b.n - n); hud(p, `§aChargé : +${n} §8(${b.n} / ${FULL[b.k]})`, 50); return true;
  }
  const v = MISSILES.findIndex((M) => M?.id === id);
  if (b.k === "lm" && v === ZIRCON && second(p, b)) return true;
  if (b.k === "lm" && v > 0 && !suits(b, v)) { own(p, "etabli_erreur"); hud(p, v === ZIRCON ? "§cLe Zircon se tire depuis son camion à deux tubes" : v === NOISETIER ? "§cLe Noisetier se tire depuis son camion géant ou un silo" : "§cCe lanceur ne prend pas ce missile", 70); return true; }
  if (b.k === "lm" && v > 0 && !b.busy && b.m !== v) {
    if (v === 8 && !nuclear()) { hud(p, "§cMissile nucléaire interdit dans ce monde", 50); return true; }
    arm(p, b, v); hud(p, `§aChargé : ${MISSILES[v].c}${MISSILES[v].n}`, 50); return true;
  }
  return false;
}
/** Met un missile en place ; l'ancien est rendu en survie */
function arm(p, b, v) {
  if (!creative(p)) { takeAmmo(p, MISSILES[v].id, 1); if (b.m && !b.inf) giveItem(p, MISSILES[b.m].id, 1); }
  if (b.nk) { b.nk = 0; if (!creative(p) && !b.inf) giveItem(p, MISSILES[8].id, 1); }
  b.m = b.last = v; save(); setVisual(b, v);
  charge(b);
}
/** Fait disparaître un engin et rend ses zones chargées */
function retirer(m) { drop(m.entity); closeArea(m, 60); if (m.plane) closeLane(m, 20); else leave(m, 40); }
/** Retire tout ce qui vole, sans explosion */
export function stopAll() {
  const gone = flying.filter((m) => !m.fpv), n = gone.length; // le drone FPV se gère depuis sa caméra
  flying = flying.filter((m) => m.fpv);
  for (const m of gone) { m.phase = "crash"; drop(m.entity); closeArea(m, 1); if (m.plane) closeLane(m, 1); else leave(m, 1); }
  for (const s of sams) drop(s.entity);
  sams = []; for (const b of bases) b.left = 0;
  return n;
}
const setVisual = (b, v) => { const s = mount(b); if (s && b.k === "lm") setPart(s, "missile", v); };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const flight = (dist, M) => Math.round(flightTime(dist, false, swift(M)));
/** Une charge plus lourde réduit la portée */
export const rangeOf = (b) => Math.round((MISSILES[b.m]?.range ?? 0) * (1.5 - cfg(b, "charge") / 200));
const stock = (p, id) => (creative(p) ? 64 : countAmmo(p, id));

world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
  if (KINDS[block.typeId]) { const b = register(block, player, KINDS[block.typeId]); mount(b, true); if (bases.some((o) => o !== b && o.d === b.d && Math.abs(o.y - b.y) < 3 && Math.max(Math.abs(o.x - b.x), Math.abs(o.z - b.z)) < 3)) system.runTimeout(() => hud(player, "§6Trop serré : laisse au moins 2 blocs libres entre deux batteries", 80), 45); sound(block.dimension, "etabli_poser", top(block.location), 1.5); hud(player, block.typeId === "arsenal:centre" ? "§aCentre de commande installé §8- relie-lui tes batteries avec des câbles" : block.typeId === RADAR_ID ? "§aRadar en service §8- portée 1500 blocs" : "§aBatterie installée §8- utilise-la pour la configurer", 50); }
});
/** Le modèle dépasse du bloc : à main nue, cliquer juste à côté du socle ouvre aussi le menu */
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const { player, block, itemStack } = ev;
  if ((itemStack && itemStack.typeId !== MARKER && itemStack.typeId !== CABLE && !Object.values(FEED).includes(itemStack.typeId) && !MISSILES.some((M) => M?.id === itemStack.typeId)) || KINDS[block.typeId] || !ev.isFirstEvent) return;
  const l = block.location, d = block.dimension.id, b = bases.find((o) => o.d === d && Math.max(Math.abs(o.x - l.x), Math.abs(o.z - l.z)) <= (o.k === "cc" ? 2 : o.g?.startsWith("cam") ? 3 : 1) && (o.y === l.y || o.y === l.y + 1));
  if (!b) return;
  ev.cancel = true;
  system.run(() => { const k = blockAt(b); if (k && system.currentTick >= state(player).menu) openBase(player, k, b.k).catch(() => { state(player).menu = 0; }); });
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
  if (!KINDS[brokenBlockPermutation.type.id]) return;
  const l = block.location, b = bases.find((o) => o.d === block.dimension.id && o.x === l.x && o.y === l.y && o.z === l.z);
  if (!b) return;
  cut(b); bases = bases.filter((o) => o !== b); save(); unmount(b);
  const give = (id, n) => { for (let k = n; k > 0; k -= 64) quiet(() => block.dimension.spawnItem(new ItemStack(id, Math.min(k, 64)), top(b, 0.5))); };
  if (b.inf) return;
  if (b.m) give(MISSILES[b.m].id, 1);
  if (b.r2) give(MISSILES[ZIRCON].id, 1);
  if (b.nk) give(MISSILES[8].id, 1);
  if (b.n && FEED[b.k]) give(FEED[b.k], b.n);
});

// ===================== MENUS =====================
const ICON = "textures/items/arsenal/";
const icon = (id) => ICON + id.slice(8);
const coords = (b) => (b.cx === undefined ? "§8aucune" : `§f${b.cx} ${b.cy ?? "sol"} ${b.cz}`);
const mayUse = (p, b) => chef(p, b.o) || (jeu.b ? false : (b.k === "radar" && friend(b.o, p.id)) || quiet(() => p.commandPermissionLevel >= CommandPermissionLevel.GameDirectors));
async function openBase(p, block, kind) {
  const b = register(block, p, kind);
  if (!mayUse(p, b)) { own(p, "etabli_erreur"); hud(p, `§cCette batterie appartient à ${b.on}`, 40); return; }
  state(p).next = Math.max(state(p).next, system.currentTick + 6); // le désignateur en main ne vise pas la batterie
  if (direct(p, b)) { state(p).menu = system.currentTick + 8; return; }
  sound(block.dimension, "detonateur", top(b), 1);
  if (menuOf[kind]) return menuOf[kind](p, b);
  return kind === "radar" ? command(p) : kind === "dca" ? dcaMenu(p, b) : launcherMenu(p, b);
}
async function launcherMenu(p, b) {
  const M = MISSILES[b.m], open_ = b.cx !== undefined && !b.busy, mine = bases.filter((o) => o.k === "lm" && o.o === b.o && o.d === b.d && o.m), dist = b.cx === undefined ? 0 : flat({ x: b.cx, z: b.cz }, b);
  const reach = rangeOf(b), far = M && dist > reach;
  const form = new ActionFormData().title(b.name || { cam1: "Camion-lanceur géant", cam2: "Camion-lanceur à deux tubes", silo: "Silo de lancement" }[b.g] || "Batterie de missiles").body(
    `§7Missile : ${M ? `${M.c}${M.n} §8(palier ${M.t})` : "§8aucun"}\n§7Cible : ${coords(b)}\n${b.cx === undefined ? "" : `§7Distance : ${far ? "§c" : "§f"}${Math.round(dist)} blocs${M ? ` §8/ ${reach}` : ""}\n§7Vol : §f${Math.round(flight(dist, M) / 20)} s §8- courbe ${ARCS[cfg(b, "arc")].toLowerCase()}, charge ${cfg(b, "charge")} %\n`}${jammed(b) ? "\n§bBrouillée par une IEM" : ""}`);
  const acts = [];
  const put = (t, i, f) => { form.button(t, i); acts.push(f); };
  if (M && b.cx !== undefined && !far && !jammed(b)) { put("§l§4LANCER", icon(M.id), () => fire(p, b)); if (M.hs && open_) put("§4Lancer et suivre\n§8caméra embarquée", ICON + "jumelles", () => { b.eye = true; return fire(p, b); }); }
  if (b.m === 11 && nuclear()) put(`Tête : ${b.nk ? "§4nucléaire" : "classique"}\n§8${b.nk ? "toucher pour remettre la tête classique" : creative(p) ? "toucher pour passer en nucléaire" : "utilise un missile nucléaire"}`, ICON + "m_nucleaire", () => { swapHead(p, b); return launcherMenu(p, b); });
  if (b.g === "cam2") put(`Second tube : ${b.r2 ? "§2chargé" : "§4vide"}\n§8${b.r2 ? "prêt juste après le premier" : "toucher pour charger un Zircon"}`, ICON + "m_zircon", () => { if (!b.r2 && b.m && stock(p, MISSILES[ZIRCON].id)) second(p, b); else own(p, b.r2 ? "clic" : "etabli_erreur"); return launcherMenu(p, b); });
  put(M ? "Changer de missile" : "Charger un missile", ICON + "m_explosif", () => loadMenu(p, b));
  put(`Choisir la cible\n§8${b.cx === undefined ? "coordonnées, carnet, désignateur" : `${b.cx} ${b.cy ?? "sol"} ${b.cz}`}`, ICON + "designateur", async () => { const t = await pickTarget(p, b); if (t) { Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz, exact: !t.typed }); save(); own(p, "verrou"); } return launcherMenu(p, b); });
  put(`Contre-mesures : ${CM[b.cm ?? 0]}\n§8${creative(p) ? "gratuit en créatif" : `leurres x${countAmmo(p, "arsenal:leurres")}, brouilleurs x${countAmmo(p, "arsenal:brouilleur")}`}`, ICON + "leurres", () => { b.cm = ((b.cm ?? 0) + 1) % 4; save(); own(p, "clic"); return launcherMenu(p, b); });
  extras(p, b, (t, i, f) => put(t, icon(i), f), () => launcherMenu(p, b));
  if (mine.length > 1 && b.cx !== undefined) put(`§4Salve : ${mine.length} batteries\n§8toutes sur cette cible`, ICON + "m_fragment", async () => { if (await nukeOk(p, b, mine)) salvo(p, b, mine); else return launcherMenu(p, b); });
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]?.();
}
async function loadMenu(p, b) {
  const form = new ActionFormData().title("Choisir un missile").body("§7Le missile en place t'est rendu."), list = [];
  MISSILES.forEach((M, i) => { if (!M || !suits(b, i) || (M.t === 4 && !nuclear())) return; const n = stock(p, M.id); form.button(`${M.n} §8(palier ${M.t}) ${n ? `§2x${creative(p) ? "infini" : n}` : "§4aucun"}\n§8${M.d}`, icon(M.id)); list.push(i); });
  const i = await ask(p, form);
  if (i === undefined) return launcherMenu(p, b);
  const v = list[i];
  if (!stock(p, MISSILES[v].id)) { own(p, "etabli_erreur"); hud(p, "§cTu n'as pas ce missile (établi, rubrique missiles)", 50); return loadMenu(p, b); }
  arm(p, b, v);
  return launcherMenu(p, b);
}
/** 0 rien, 1 leurres, 2 brouilleur, 3 les deux */
export const CM = ["§8aucune", "§6leurres", "§bbrouilleur", "§dleurres + brouilleur"];
/** Prend les contre-mesures dans l'inventaire ; sans stock, l'engin part sans */
export function fit(p, cm) {
  const take = (bit, id) => { if (!(cm & bit)) return false; if (creative(p)) return true; if (countAmmo(p, id) < 1) { hud(p, "§6Contre-mesures en rupture : départ sans", 50); return false; } takeAmmo(p, id, 1); return true; };
  return { flares: take(1, "arsenal:leurres") ? 2 : 0, ecm: take(2, "arsenal:brouilleur") };
}
async function nukeOk(p, t, list) {
  if (!nuclear() || !list.some(hot)) return true;
  return (await ask(p, new ActionFormData().title("Confirmation").body(`§4§lOgive nucléaire dans la salve§r\n\n§7Cible : §f${t.cx} ${t.cz}\n§7Toute la zone sera rasée.`).button("§4Confirmer la salve").button("Annuler"))) === 0;
}
async function fire(p, b) {
  const M = MISSILES[b.m];
  if (!M) return;
  if (hot(b)) {
    const near = flat({ x: b.cx, z: b.cz }, p.location) < 90;
    const i = await ask(p, new ActionFormData().title("Confirmation").body(`§4§lTir nucléaire§r\n\n§7Cible : §f${b.cx} ${b.cz}\n§7Toute la zone sera rasée dans un rayon d'environ 25 blocs.${near ? "\n\n§cTu es trop près de la cible !" : ""}`).button("§4Confirmer le tir").button("Annuler"));
    if (i !== 0) { b.eye = false; return launcherMenu(p, b); }
  }
  b.left = cfg(b, "auto") ? cfg(b, "serie") - 1 : 0;
  launch(b, p, Math.max(60, cfg(b, "delai") * 20));
}
function salvo(p, b, list) {
  let k = 0, far = 0;
  for (const o of list) {
    if (jammed(o) || (hot(o) && !nuclear())) continue;
    if (flat({ x: b.cx, z: b.cz }, o) > rangeOf(o)) { far++; continue; }
    Object.assign(o, { cx: b.cx, cy: b.cy, cz: b.cz, exact: b.exact });
    launch(o, p, 60 + k++ * 14);
  }
  hud(p, `§cSalve : ${k} missile${k > 1 ? "s" : ""}${far ? ` §8(${far} hors de portée)` : ""}`, 60);
}
async function dcaMenu(p, b) {
  const have = stock(p, SAM), room = SAM_MAX - b.n, on = ["missile", "roquette", "avion", "drone"].filter((k) => cfg(b, k)).map((k) => k + "s");
  const form = new ActionFormData().title(b.name || "Batterie de DCA").body(`§7Intercepteurs : ${b.n ? "§a" : "§c"}${b.n} §8/ ${SAM_MAX}\n§7Portée : §f${reachOf(b)} blocs ${linked(b) ? "§a(radar relié)" : `§6(sans radar, ${ALONE} au plus)`}\n§7Cibles : §f${on.join(", ") || "§caucune"}\n§7Interceptions : §f${b.kills ?? 0}${jammed(b) ? "\n\n§bBrouillée par une IEM" : b.n ? b.hold ? "\n\n§cTir bloqué" : lockName(b) ? `\n\n§6Vise : §f${lockName(b)}` : "\n\n§aEn veille, tir automatique" : "\n\n§cÀ recharger"}`);
  const acts = [], put = (t, i, f) => { form.button(t, icon(i)); acts.push(f); };
  put(`Recharger\n§8${creative(p) ? "infini" : have} intercepteur${have > 1 ? "s" : ""} en stock`, SAM, () => { const n = Math.min(room, have); if (n > 0) { if (!creative(p)) takeAmmo(p, SAM, n); b.n += n; charge(b, b.n - n); } else own(p, "etabli_erreur"); save(); return dcaMenu(p, b); });
  put(`Tir : ${b.hold ? "§4bloqué" : "§2automatique"}`, "arsenal:dca", () => { b.hold = !b.hold; save(); own(p, "menu_onglet"); return dcaMenu(p, b); });
  put(`Entraînement : ${b.all ? "§2oui" : "§4non"}\n§8tire aussi sur tes engins qui passent, même s'ils visent ailleurs`, "arsenal:m_explosif", () => { b.all = !b.all; save(); own(p, "menu_onglet"); return dcaMenu(p, b); });
  extras(p, b, put, () => dcaMenu(p, b));
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]();
}

// ===================== TIR ET VOL =====================
let flying = [], serial = 0;
/** dir : orientation donnée dès l'apparition, pour que l'engin ne pivote pas au départ */
const visual = (dim, type, pos, v, dir) => { const e = quiet(() => dim.spawnEntity(type, pos)); if (e) { if (dir) quiet(() => e.setRotation({ x: (-Math.asin(Math.max(-1, Math.min(1, dir.y))) * 180) / Math.PI, y: (Math.atan2(-dir.x, dir.z) * 180) / Math.PI })); live.add(e.id); if (v !== undefined) quiet(() => e.setProperty("arsenal:missile", v)); } return e; };
const drop = (e) => { if (e) { live.delete(e.id); quiet(() => e.remove()); } };
const tell = (dim, pos, r, f) => { for (const o of gens()) if (o.dimension.id === dim.id && flat(o.location, pos) < r) f(o, flat(o.location, pos)); };
export function launch(b, p, delay) {
  const v = b.m, M = MISSILES[v], dim = world.getDimension(b.d);
  if (!v || b.busy || !Number.isFinite(b.cx) || !Number.isFinite(b.cz)) return;
  if (treve()) { quiet(() => p.isValid && hud(p, "§6Préparation : les tirs sont bloqués jusqu'au début de la bataille", 60)); return; }
  const wait = loading(b);
  if (wait) { delay += wait; quiet(() => p.isValid && hud(p, "§6Chargement en cours, mise à feu juste après", 50)); }
  const rig = b.g === "cam1" || b.g === "cam2", nk = !!b.nk && nuclear(), eye = !!b.eye;
  if (b.g) delay = Math.max(delay, 72);
  b.last = v; b.busy = true; b.go = v; b.gk = b.nk ? 1 : 0; b.m = 0; b.eye = false; b.nk = 0; save();
  const vise = b.vise, tra = b.tra, og = b.og, faux = b.faux ? 1 : 0; b.vise = b.tra = b.og = undefined; b.faux = 0;
  const oid = b.o, cm = fit(p, b.cm ?? 0), still = () => bases.includes(b) && (!blockAt(b) || KINDS[blockAt(b)?.typeId ?? ""] === "lm");
  if (delay >= 100) { for (let k = Math.floor(delay / 20); k > 3; k--) system.runTimeout(() => { if (still()) { sound(dim, "klaxon", top(b), 2.4, 0.85); quiet(() => p.isValid && hud(p, `§6Mise à feu dans ${k}...`, 18)); } }, delay - k * 20); }
  for (let k = 0; k < 3; k++) system.runTimeout(() => { if (!still()) return; sound(dim, "klaxon", top(b), 3, 0.95); quiet(() => p.isValid && hud(p, `§cMise à feu dans ${3 - k}...`, 18)); }, delay - 60 + k * 20);
  const route = { x: b.cx + 0.5, y: 0, z: b.cz + 0.5 }, lane = corridor(dim, top(b), route); // le terrain sous la trajectoire se charge pendant le compte à rebours
  system.runTimeout(() => { if (still()) { setPart(partOf(b), "etat", 1); if (rig) brace(b); else sound(dim, "mat_ouvert", top(b), 3); } }, delay - (b.g ? 58 : 44));
  system.runTimeout(() => { if (still()) { setPart(partOf(b), "etat", 2); sound(dim, "coquilles", top(b), 2.4, 1.15); } }, delay - 11); // le mât s'écarte
  for (let k = 0; k < 40; k++) system.runTimeout(() => { // vapeur, puis allumage : la fumée court au sol et la flamme sort du socle
    if (!still()) return;
    const a = Math.random() * 6.283, d = { x: Math.cos(a), y: 0.05, z: Math.sin(a) }, at = add(rig ? add(muzzle(b), { x: 0, y: -7.2, z: 0 }) : top(b, 0.5), mul(d, 1.1));
    if (rig && k >= 28) { for (let i = 0; i < 4; i++) { const q = a + (i * Math.PI) / 2; fx(dim, "onde_sol", at, { direction: { x: Math.cos(q), y: 0.05, z: Math.sin(q) } }); } return; }
    if (k < 28) { fx(dim, "vapeur", top(b, 0.8 + Math.random() * 2.2), { direction: { x: d.x, y: -0.4, z: d.z } }); return; }
    for (let i = 0; i < 4; i++) { const q = a + (i * Math.PI) / 2, w = { x: Math.cos(q), y: 0.05, z: Math.sin(q) }; fx(dim, "onde_sol", add(top(b, 0.45), mul(w, 1.3)), { direction: w }); if (i % 2) fx(dim, "flamme_missile", add(top(b, 0.6), mul(w, 1.1)), { direction: { x: w.x, y: 0.05, z: w.z } }); }
    if (k % 3 === 0) fx(dim, "exp_flash", at, { taille: 0.7 });
    if (k === 30) tell(dim, at, 26, (o, q) => shake(o, 0.5 * (1 - q / 28), 1, "positional"));
  }, delay - 40 + k);
  const gap = (b.exact ? 0 : M.gap) + cfg(b, "ecart"), to = { x: b.cx + 0.5 + Math.round(rnd(gap * 2)), y: b.cy, z: b.cz + 0.5 + Math.round(rnd(gap * 2)) };
  system.runTimeout(() => {
    b.busy = false; b.go = 0; b.shut = system.currentTick + 70;
    if (!still()) { quiet(() => p.isValid && hud(p, "§cTir annulé : la rampe est détruite", 60)); leave({ lane }, 1); return; }
    save();
    const go = M.go ?? "missile_depart", foot = rig ? add(muzzle(b), { x: 0, y: -7, z: 0 }) : top(b, 0.5);
    report(dim, foot, go, M.go ? go + "_loin" : "missile_loin", 1.7, 340, undefined, "basse_enorme"); fireworks(dim, foot);
    if (b.g === "silo") for (let q = 0; q < 24; q++) system.runTimeout(() => { fx(dim, "lancement", top(b, 9.4), { direction: { x: rnd(0.7), y: 1, z: rnd(0.7) } }); fx(dim, "gerbe_feu", top(b, 8.6), { direction: { x: rnd(0.4), y: 1, z: rnd(0.4) } }); }, q); // le puits crache le feu
    const s = partOf(b);
    setPart(s, "missile", 0);
    system.runTimeout(() => setPart(partOf(b), "etat", 0), 70); // le mât revient
    const from = muzzle(b);
    if (b.g === "cam2" && b.r2) { b.r2 = 0; b.m = v; save(); }
    tell(dim, from, 26, (o, d) => shake(o, 0.7 * (1 - d / 30), 1.6, "positional"));
    for (let r = 0; r < 3; r++) system.runTimeout(() => { for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + r * 0.1; fx(dim, r === 1 ? "sillage_blanc" : "onde_sol", add(from, { x: Math.cos(a) * r, y: -1.6, z: Math.sin(a) * r }), { direction: { x: Math.cos(a), y: 0.12, z: Math.sin(a) } }); } }, r * 4);
    const dist = flat(to, from);
    flying.push({ v, M, dim, owner: p, oid, on: quiet(() => p.name) ?? "", to, from, pos: from, vel: { x: 0, y: 0.05, z: 0 }, dir: FACE, phase: "montee", age: 0, dist, speed: 0.05, k: cfg(b, "charge") / 100, fuse: cfg(b, "fusee"), lane, nk, entity: visual(dim, M.type ?? "arsenal:balistique", from, M.hs ? undefined : v, FACE), area: undefined, chased: {}, known: {}, ...cm, vise, og, ...(faux ? { faux: true, blank: true, vise: undefined } : {}) });
    const shot = flying[flying.length - 1], FO = b.lot ? fortOf(b) : undefined; if (og) shot.k *= 1.5; if (FO?.carte?.ogives) shot.k *= 1.15; if (FO?.carte?.leurre) shot.net_ = true; if (M.hs) quiet(() => shot.entity?.setProperty("arsenal:droit", 1)); plan(shot, v === 11 || v === 13 ? 2 : tra ?? cfg(b, "arc")); openArea(shot); if (eye) ride(p, shot);
    if (faux) for (const s of [-1, 1]) system.runTimeout(() => { const o = { ...shot, to: { x: to.x + s * 9 + rnd(4), y: undefined, z: to.z - s * 7 + rnd(4) }, pos: from, u: undefined, dir: FACE, vel: { x: 0, y: 0.05, z: 0 }, phase: "montee", age: 0, speed: 0.05, lane: undefined, area: undefined, chased: {}, known: {}, tirs: undefined, ignore: undefined, tp: undefined, side: s, entity: visual(dim, "arsenal:balistique", from, v, FACE) }; plan(o, [1, 2, 4][1 + s]); flying.push(o); openArea(o); report(dim, foot, "missile_depart", "missile_loin", 1.2, 260); }, 14 + s * 6); // trois leurres par rampe
    if (b.left > 0) { b.left--; system.runTimeout(() => { if (!still() || b.m || !restock(b, M.id, 1)) return; b.m = v; save(); setVisual(b, v); charge(b); system.runTimeout(() => { if (still()) launch(b, p, 60); }, 74); }, 110); }
    quiet(() => p.isValid && hud(p, `${M.c}${M.n} §7en route, impact dans environ §f${Math.round(flight(dist, M) / 20)} s`, 80));
  }, delay);
}
/** Allumage : couronne de feu, puis nappe de fumée qui roule au sol et reste en suspens */
function fireworks(dim, at) {
  fx(dim, "exp_flash", at, { taille: 2.6 }); fx(dim, "exp_dome", at, { taille: 1.1 }); fx(dim, "exp_braises", at, { taille: 0.9 });
  for (let k = 0; k < 26; k++) system.runTimeout(() => { const n = k < 12 ? 6 : 3; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k * 0.7, w = { x: Math.cos(a), y: 0.06, z: Math.sin(a) }; fx(dim, "lancement", add(at, mul(w, 1.4)), { direction: w }); if (k < 14) fx(dim, "gerbe_feu", add(at, mul(w, 1)), { direction: w }); } if (k < 14) fx(dim, "lueur", add(at, { x: 0, y: 0.6 + k * 0.12, z: 0 }), { taille: 4.5 - k * 0.2 }); }, k);
}
/** Zones chargées à distance, partagées entre les missiles d'une même salve */
let areas = [];
function openArea(m) {
  const r = m.r ?? (m.M.t === 4 || m.nk ? 48 : m.v === 13 && !m.plane ? 40 : 32), x = Math.floor(m.to.x), z = Math.floor(m.to.z);
  let a = areas.find((o) => o.d === m.dim.id && o.r >= r && Math.abs(o.x - x) < 14 && Math.abs(o.z - z) < 14);
  if (!a) {
    a = { id: "ars_" + serial++, d: m.dim.id, x, z, r, users: 0 }; areas.push(a);
    const id = a.id;
    quiet(() => { world.tickingAreaManager.createTickingArea(id, { dimension: m.dim, from: { x: x - r, y: 0, z: z - r }, to: { x: x + r, y: 0, z: z + r } }).catch(() => {}); });
  }
  a.users++; m.area = a;
}
function closeArea(m, wait) {
  const a = m.area;
  if (!a) return;
  m.area = undefined;
  system.runTimeout(() => { if (--a.users > 0) return; areas = areas.filter((o) => o !== a); quiet(() => world.tickingAreaManager.removeTickingArea(a.id)); }, wait);
}
const ready = (m) => !!quiet(() => m.dim.getBlock({ x: Math.floor(m.to.x), y: 64, z: Math.floor(m.to.z) }));
function stepMissile(m) {
  m.age++;
  if (m.warhead) return stepWarhead(m);
  const how = advance(m, m.M.type ?? "arsenal:balistique", m.M.hs ? undefined : m.v);
  if (m.spectre && remains(m) < 95) { fx(m.dim, "etincelles_iem", m.pos, { direction: { x: 0, y: 1, z: 0 } }); drop(m.entity); closeArea(m, 1); leave(m, 1); return false; } // un écho seulement : il s'efface avant d'arriver
  if (!m.warned && ticks(m) < (m.M.furtif ? (m.M.sirene ? 64 : 34) : 150)) { m.warned = true; alarm(m); }
  wail(m);
  if (how === "loin") return true;
  if (m.to.y === undefined && m.age % 5 === 0 && ready(m)) { m.to.y = (quiet(() => m.dim.getTopmostBlock({ x: Math.floor(m.to.x), z: Math.floor(m.to.z) })?.location.y) ?? 64) + 1; }
  const left = remains(m), high = m.pos.y - (m.to.y ?? m.ty);
  if (!m.spectre) trail(m); roar(m);
  if (m.M.hs && tend(m)) return false;
  if (!m.M.hs && !m.dive && m.u > 0.5 && left < 230) { m.dive = true; report(m.dim, m.pos, m.M.fast ? "hypersonique" : "missile_arrive", "missile_arrive", 1.4, 190); }
  if (m.u > 0.55 && high < 82 && left < 105 && m.v === 10) { burst(m); return false; }
  if (m.u > 0.55 && high < 34 && left < 48 && m.v === 4) { drop(m.entity); split(m); closeArea(m, 260); leave(m, 260); return false; }
  const hit = blocked(m), air = m.fuse === 1 && m.u > 0.6 && high < 11;
  if (!hit && !air && how !== "arrive") return true;
  if (how === "arrive" && !ready(m)) { m.lost = true; drop(m.entity); quiet(() => m.owner?.isValid && hud(m.owner, "§cMissile perdu : zone inaccessible", 80)); closeArea(m, 1); leave(m, 1); return false; }
  const at = hit ? add(add(hit.block.location, hit.faceLocation), mul(m.dir, -0.4)) : m.pos;
  drop(m.entity); strikeAt(m, at); closeArea(m, m.v === 8 || m.nk ? 1500 : 340); leave(m, 200); return false;
}
/** Mise à feu : aérienne (souffle plus large), retardée (perce avant d'exploser) ou à l'impact */
function strikeAt(m, at) {
  achever({ ...m, pos: at }, "trainee"); if (!m.faux) trace(m.dim, at, m.v === 7 || m.v === 5 || m.M.hs ? 2 : 1);
  if (m.fuse === 1) { m.k = (m.k ?? 1) * 1.15; fx(m.dim, "exp_flash", at, { taille: 3 }); }
  if (m.fuse === 2 && m.v !== 6 && m.v !== 3) {
    for (let i = 1; i <= 3; i++) if (destruction()) system.runTimeout(() => quiet(() => souffler(m.dim, add(at, mul(m.dir, i * 1.6)), 2, { breaksBlocks: true })), i * 2);
    sound(m.dim, "impact_pierre", at, 4, 0.5); system.runTimeout(() => impact(m, add(at, mul(m.dir, 4.6))), 9); return;
  }
  impact(m, at);
}
function stepWarhead(m) {
  m.speed = Math.min(3.2, m.speed + 0.012); m.vel = mul(m.dir, m.speed);
  const left = len(sub(m.to, m.pos)), hit = quiet(() => m.dim.getBlockFromRay(m.pos, m.dir, { maxDistance: m.speed, includePassableBlocks: false }));
  if (hit || left <= m.speed) { drop(m.entity); strikeAt(m, hit ? add(add(hit.block.location, hit.faceLocation), mul(m.dir, -0.4)) : m.to); closeArea(m, 340); return false; }
  m.pos = add(m.pos, m.vel); trail(m, 0.6); follow(m);
  return true;
}
function trail(m, gros = 1) {
  const back = mul(norm(m.vel), -1);
  fx(m.dim, "flamme_missile", add(m.pos, mul(back, 2)), { direction: back }); fx(m.dim, "lueur", add(m.pos, mul(back, 2.2)), { taille: m.age < 40 ? 3.4 : 2.4 });
  if (m.age % 2 === 0) trainer(m, "trainee", 5, 1, false, gros);
}
/** Alerte de base pour ceux qui sont sous la cible, même sans radar */
function alarm(m) {
  for (let k = 0; k < 9; k++) system.runTimeout(() => { if (!flying.includes(m) || m.phase === "crash") return; const s = Math.max(0, Math.round(ticks(m) / 20)); tell(m.dim, m.to, 130, (o, d) => { if (!(/** @type {any} */ (state(o)).radarOn)) hud(o, `§4§lALERTE MISSILE §r§c${s} s §8- §f${Math.round(flat(o.location, m.to))} m${d < 40 ? " §c§lÀ COUVERT" : ""}`, 21); }); }, k * 20);
}

// ===================== IMPACTS =====================
const boom = (m, at, power, radius, dmg, size, fire = false) => { const k = m.k ?? 1; explode(m.dim, at, { power: Math.min(18, power * k), radius: radius * k, dmg: dmg * k, fire, size: size * Math.sqrt(k), snd: "explosion" }, m.owner); };
const ground = (m, x, z, y) => { const h = quiet(() => m.dim.getBlockFromRay({ x, y: y + 14, z }, { x: 0, y: -1, z: 0 }, { maxDistance: 34, includePassableBlocks: false })); return h ? { x, y: h.block.location.y + 1, z } : undefined; };
/** Ogive à têtes multiples : cinq missiles indépendants, que la DCA doit traiter un par un */
function burst(m) {
  m.burst = true;
  report(m.dim, m.pos, "explosion_grenade", "explosion_loin", 1.4, 260); fx(m.dim, "exp_flash", m.pos, { taille: 2.4 }); fx(m.dim, "exp_fumee", m.pos, { taille: 0.8 });
  drop(m.entity);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + rnd(0.5), r = i ? 11 + Math.random() * 7 : 0, x = m.to.x + Math.cos(a) * r, z = m.to.z + Math.sin(a) * r, g = ground(m, x, z, m.to.y), to = g ?? { x, y: m.to.y, z }, dir = norm(sub(to, m.pos));
    const o = { ...m, warhead: true, lane: undefined, k: 0.72 * (m.k ?? 1), speed: Math.max(1.8, m.speed), to, dir, vel: mul(dir, m.speed), entity: visual(m.dim, "arsenal:balistique", m.pos, 1, dir), chased: {}, known: { ...m.known }, area: undefined, mute: true, age: 1 };
    system.run(() => { flying.push(o); openArea(o); });
  }
  closeArea(m, 200); leave(m, 260);
}
function split(m) {
  if (m.blank) { impact(m, m.pos); return; }
  if (m.to) frappe(m, { ...m.to, y: m.to.y ?? m.pos.y });
  report(m.dim, m.pos, "explosion_grenade", "explosion_loin", 1.4, 260); fx(m.dim, "exp_flash", m.pos, { taille: 2 }); fx(m.dim, "exp_fumee", m.pos, { taille: 1 });
  const N = Math.round(12 * (m.k ?? 1));
  for (let i = 0; i < N; i++) { const a = (i / 12) * Math.PI * 2, r = 0.12 + Math.random() * 0.36; dropBomb(m.owner, m.dim, m.pos, { x: m.vel.x * 0.35 + Math.cos(a) * r, y: -0.7 - Math.random() * 0.4, z: m.vel.z * 0.35 + Math.sin(a) * r }); }
}
function impact(m, at) {
  frappe(m, at);
  if (m.blank) { explode(m.dim, at, { power: 0, radius: 6, dmg: 0, fire: false, size: 1.5, snd: "explosion", blank: true }, undefined); return; }
  if (m.nk) { nuke(m, at); return; }
  if (m.M.hs) { smash(m, at); return; }
  if (m.v === 1) boom(m, at, 8, 14, 70, 2.1);
  else if (m.v === 2) {
    boom(m, at, 4, 9, 34, 1.6, true);
    const k = m.k ?? 1;
    for (let i = 0; i < 90 * k; i++) system.runTimeout(() => {
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 12 * Math.sqrt(k), g = ground(m, at.x + Math.cos(a) * r, at.z + Math.sin(a) * r, at.y);
      if (!g) return;
      if (i % 3 === 0) fx(m.dim, "exp_boule", g, { taille: 0.55 });
      if (destruction()) quiet(() => { const b = m.dim.getBlock(g); if (b?.isAir) b.setType("minecraft:fire"); });
      if (i % 12 === 0) for (const e of m.dim.getEntities({ location: at, maxDistance: 12, excludeTypes: IGNORE })) quiet(() => e.setOnFire(6, true));
    }, 2 + Math.floor(i / 3));
  } else if (m.v === 3) { boom(m, at, 1.5, 5, 14, 1); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, r = i ? 6.5 : 0, g = ground(m, at.x + Math.cos(a) * r, at.z + Math.sin(a) * r, at.y); if (g) system.runTimeout(() => cloud(m.dim, g, "toxique", m.owner), i * 5); } }
  else if (m.v === 5) {
    boom(m, at, 3, 6, 30, 1.1);
    for (let k = 1; k <= 7; k++) system.runTimeout(() => { const p = add(at, { x: 0, y: -2 * k, z: 0 }); if (destruction()) quiet(() => souffler(m.dim, p, 2.6, { breaksBlocks: true })); sound(m.dim, "impact_pierre", p, 2, 0.6); }, k * 2);
    system.runTimeout(() => boom(m, add(at, { x: 0, y: -14, z: 0 }), 8.5, 13, 80, 2), 24);
  } else if (m.v === 6) emp(m, at);
  else if (m.v === 7) {
    boom(m, at, 12, 22, 110, 3);
    for (let i = 0; i < 8; i++) system.runTimeout(() => { const a = (i / 8) * 6.283, g = ground(m, at.x + Math.cos(a) * 9, at.z + Math.sin(a) * 9, at.y); if (g) boom(m, g, 6, 9, 30, 1.6, i % 2 === 0); }, 6 + i * 2);
  } else if (m.v === 8) nuke(m, at);
  else if (m.v === 9) { boom(m, at, 9, 13, 90, 2.2); if (destruction()) for (let k = 1; k <= 3; k++) system.runTimeout(() => quiet(() => souffler(m.dim, add(at, { x: 0, y: -2.2 * k, z: 0 }), 3.4, { breaksBlocks: true })), k * 2); }
  else if (m.v === 10) boom(m, at, 7, 11, 60, 1.9);
}
function emp(m, at) {
  report(m.dim, at, "iem", "iem", 1.6, 220); fx(m.dim, "iem_onde", add(at, { x: 0, y: 1, z: 0 })); fx(m.dim, "exp_flash", at, { taille: 3 });
  for (let i = 0; i < 40; i++) fx(m.dim, "etincelles_iem", add(at, { x: rnd(20), y: Math.random() * 5, z: rnd(20) }), { direction: { x: 0, y: 1, z: 0 } });
  for (const b of bases) if (b.d === m.dim.id && flat(top(b), at) < 60) { b.emp = Date.now() + (EMP_TIME * 50) / (commanded(b) ? 3 : 1); fx(m.dim, "etincelles_iem", top(b), { direction: { x: 0, y: 1, z: 0 } }); }
  save();
  tell(m.dim, at, 60, (o) => { quiet(() => o.camera.fade({ fadeColor: { red: 0.6, green: 0.85, blue: 1 }, fadeTime: { fadeInTime: 0.03, holdTime: 0.1, fadeOutTime: 0.9 } })); hud(o, "§bIMPULSION ÉLECTROMAGNÉTIQUE §8- batteries hors service", 80); });
}
function nuke(m, at) {
  const dim = m.dim;
  tell(dim, at, 420, (o, d) => {
    const k = Math.max(0.12, 1 - d / 420);
    quiet(() => o.camera.fade({ fadeColor: { red: 1, green: 0.97, blue: 0.88 }, fadeTime: { fadeInTime: 0.02, holdTime: 0.4 + k * 1.8, fadeOutTime: 1.2 + k * 2.4 } }));
    system.runTimeout(() => { own(o, "nucleaire", 0.5 + k * 0.5); shake(o, 0.3 + k * 1.6, 3 + k * 3, "positional"); if (d < 130) stun(o, 1 - d / 160, true); }, Math.round(d / 17));
  });
  boom(m, at, 14, 30, 200, 4, true);
  const rings = [[8, 7, 9], [13, 10, 8], [18, 14, 7], [23, 18, 5.5]];
  rings.forEach(([r, n, pw], q) => { for (let i = 0; i < n; i++) system.runTimeout(() => {
    const a = ((i + q * 0.4) / n) * 6.283, g = ground(m, at.x + Math.cos(a) * r, at.z + Math.sin(a) * r, at.y);
    if (!g) return;
    if (destruction()) quiet(() => souffler(dim, add(g, { x: 0, y: -1, z: 0 }), pw, { breaksBlocks: true, causesFire: i % 3 === 0 }));
    if (i % 2 === 0) fx(dim, "exp_boule", g, { taille: 2.2 });
  }, 4 + q * 7 + Math.floor(i / 2)); });
  for (const e of quiet(() => dim.getEntities({ location: at, maxDistance: 70, excludeTypes: IGNORE })) ?? []) quiet(() => {
    const to = sub(e.location, at), d = len(to), f = 1 - d / 72, dir = norm({ x: to.x, y: 0, z: to.z });
    e.applyDamage(Math.round(120 * f * f), { cause: EntityDamageCause.entityExplosion }); if (d < 48) e.setOnFire(Math.round(8 * f), true); e.applyKnockback({ x: dir.x * 4 * f, z: dir.z * 4 * f }, 0.9 * f);
  });
  for (let t = 0; t < 150; t++) system.runTimeout(() => {
    const h = Math.min(46, t * 0.62), y = { x: 0, y: h, z: 0 };
    if (t % 2 === 0) fx(dim, "nuke_colonne", add(add(at, { x: rnd(5), y: Math.random() * h, z: rnd(5) }), FACE));
    if (t > 26) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, r = 5 + Math.min(15, (t - 26) * 0.2); fx(dim, "nuke_chapeau", add(add(at, y), { x: Math.cos(a) * r, y: rnd(5), z: Math.sin(a) * r })); }
    if (t < 26) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + t, r = t * 1.9; fx(dim, "nuke_souffle", add(at, { x: Math.cos(a) * r, y: 1, z: Math.sin(a) * r }), { direction: { x: Math.cos(a), y: 0.1, z: Math.sin(a) } }); }
  }, t);
  fallout.push({ dim, at, end: system.currentTick + 1400 });
}
let fallout = [];
function radiation(now) {
  fallout = fallout.filter((z) => z.end > now);
  for (const z of fallout) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 26;
    fx(z.dim, "radiation", add(z.at, { x: Math.cos(a) * r, y: 2 + Math.random() * 6, z: Math.sin(a) * r }));
    if (now % 20) continue;
    for (const e of quiet(() => z.dim.getEntities({ location: z.at, maxDistance: 28, excludeTypes: IGNORE })) ?? []) quiet(() => {
      if (maskOn(e)) { if (now % 40 === 0) wear(e, "Head", worn(e, "Head"), 1); return; }
      e.applyDamage(1, { cause: EntityDamageCause.magic }); e.addEffect("weakness", 60, { showParticles: false });
      if (e.typeId === "minecraft:player") { const p = /** @type {any} */ (e); own(p, "geiger", 0.7); hud(p, "§eRADIATIONS §8- quitte la zone ou mets un masque", 21); }
    });
  }
}

// ===================== DCA =====================
let sams = [], decoys = [];
/** @type {Map<any, any>} */
const prey = new Map();
/** @type {Map<any, number>} */
const wait = new Map();
export const reachOf = (b) => Math.min(cfg(b, "portee"), linked(b) ? LINKED : ALONE);
/** Sans radar, la DCA ne voit que ce qui est tout près ; reliée, elle engage plus loin */
const target = (b, from, m) => m.dim.id === b.d && hostile(b, m) && (m.chased[key(b)] ?? 0) < 3 && !(b.lot && enGuerre() && ((m.tirs?.[b.lot] ?? 0) >= (m.v === 13 && !m.plane ? 9 : 3) || m.ignore?.has(b.lot))) && !hidden(m) && !discret(m, b)
  && cfg(b, sort(m)) && (sort(m) === "missile" || b.n > cfg(b, "reserve")) && inSector(b, m.pos) && (m.phase === "vol" || m.phase === "chute") && m.pos.y > b.y + cfg(b, "alt")
  && len(sub(m.pos, from)) < reachOf(b) * (m.ecm && !commanded(b) ? 0.6 : 1);
const key = (b) => `${b.x},${b.y},${b.z}`;
const FLYERS = ["minecraft:phantom", "minecraft:ghast", "minecraft:vex", "minecraft:blaze", "minecraft:wither", "minecraft:ender_dragon"];
/** @type {Map<any, any>} */
let lastOrders = new Map();
/** Cible attribuée à chaque batterie */
/** @type {Map<any, any>} */
const locks = new Map();
export const lockName = (b) => { const m = locks.get(b); return m && flying.includes(m) ? (m.plane ? m.M.n : "Missile " + m.M.n.toLowerCase()) : ""; };
/** Danger : 3 nucléaire, 2 grosse charge, 1 le reste */
const danger = (m) => (m.v === 13 && !m.plane ? 5 : m.M.hs ? 4 : m.v === 8 && !m.plane ? 3 : m.v === 9 && !m.plane ? 3 : m.rocket ? 1 : m.v === 7 || m.plane === "bombardier" ? 2 : 1);
const rush = (m) => (m.plane && m.rem < -15 ? 30 : eta(m)); // un avion qui repart n'est plus urgent
/** Répartition : chaque batterie prend la menace la moins couverte, en commençant par les plus urgentes.
    Un intercepteur déjà en route compte comme une couverture : la batterie passe à la suite, et revient seulement s'il rate. */
/** En réaliste, un intercepteur rate souvent : avec trois batteries prêtes ou plus, deux partent d'office */
const pair = (n) => (level() === 2 && n >= 3 ? 2 : 1);
function share(ready) {
  const cover = new Map(), add1 = (m) => cover.set(m, (cover.get(m) ?? 0) + 1), orders = new Map();
  for (const s of sams) if (s.m && !s.lure) add1(s.m);
  const free = [];
  for (const [b, from] of ready) {
    const m = locks.get(b);
    if (m && !b.fc && flying.includes(m) && m.phase !== "crash" && target(b, from, m) && (cover.get(m) ?? 0) < Math.max(danger(m), pair(ready.length))) { add1(m); orders.set(b, m); } else free.push([b, from]);
  }
  while (free.length) { // à chaque tour, la meilleure paire batterie-cible est retenue
    let best, low = Infinity;
    for (let i = 0; i < free.length; i++) {
      const [b, from] = free[i], net = linked(b);
      for (const m of flying) {
        if (m.phase === "crash") continue;
        const now_ = target(b, from, m), spot = now_ ? m.pos : net ? ahead(b, m) : undefined;
        if (!spot) continue;
        const n = cover.get(m) ?? 0, need = b.fc ? 4 : Math.max(danger(m), cfg(b, "parc"), pair(ready.length)), P = cfg(b, "prio"), over = n >= need ? 500 * (n - need + 1) : b.fc ? -n * 40 : n * 300;
        const s = over + (P === 1 ? flat(spot, from) / 3 : P === 2 ? rush(m) - danger(m) * 90 : P === 3 ? -len(m.vel) * 40 : rush(m) * 3 - danger(m) * 12 + flat(spot, from) / 25) + (now_ ? 0 : 90);
        if (s < low) { low = s; best = [i, b, m]; }
      }
    }
    if (!best) break;
    free.splice(best[0], 1); locks.set(best[1], best[2]); orders.set(best[1], best[2]); add1(best[2]);
  }
  for (const [b] of free) locks.delete(b);
  return orders;
}
/** Ordres donnés à la console : batterie -> { m, n, end } ; ils passent avant le tir automatique et le blocage */
/** @type {Map<any, any>} */
export const orders_ = new Map();
/** Intercepteurs que cette batterie guide en ce moment, et combien elle peut en guider */
export const guiding = (b) => { let n = 0; for (const s of sams) if (s.b === b) n++; return n; };
export const channels = (b) => [6, 3, 2][level()] + (energie(b) === 1 ? 1 : 0) + (netOf(b)?.hub && netOf(b).radar ? 1 : 0);
export const interceptors = () => sams;
/** Chance de coup au but : type d'engin, liaison, distance, vitesse, brouillage, difficulté */
export function odds(b, m, far = flat(m.pos, b)) {
  const L = level(), wired = !!commanded(b), net = linked(b);
  if (m.v === 13 && !m.plane) return net ? 0.9 : 0;
  if (m.M.hs) return m.M.dca * [2.4, 1.2, 0.8][L];
  const base = m.M.dca + (net ? 0.12 : 0) + (wired ? 0.06 : 0), quick = Math.max(0, len(m.vel) - 2) * 0.09, long = Math.max(0, far / reachOf(b) - 0.55) * 0.35;
  return Math.max(0.05, Math.min(0.95, (base - (L ? quick + long : 0)) * [1.3, 0.95, 0.75][L] * (m.ecm ? (wired ? 0.85 : 0.5) : 1)));
}
function defend(now) {
  const ready = [];
  for (const [b, o] of orders_) if (!bases.includes(b) || !b.n || jammed(b) || o.n <= 0 || now > o.end || !flying.includes(o.m) || o.m.phase === "crash") orders_.delete(b);
  for (const b of bases) if (b.k === "dca") { if (!b.n || (b.hold && !orders_.has(b)) || jammed(b)) { locks.delete(b); idle(b); } else ready.push([b, top(b, 2.2)]); }
  if (!ready.length) return;
  // au-delà de 20 engins en l'air, la répartition est refaite un tick sur trois
  if (!flying.length) lastOrders = new Map(); else if (flying.length <= 20 || now % 3 === 0) lastOrders = share(ready); else for (const [b, m] of lastOrders) if (m.phase === "crash" || !flying.includes(m) || !locks.has(b)) lastOrders.delete(b);
  const orders = new Map(lastOrders), firing = new Map();
  for (const [b] of ready) if (b.hold) orders.delete(b);
  for (const [b, o] of orders_) orders.set(b, o.m);
  for (const s of sams) if (s.m && !s.lure) firing.set(s.m, (firing.get(s.m) ?? 0) + 1);
  for (const [b, from] of ready) {
    const dim = world.getDimension(b.d), net = linked(b), m = orders.get(b), O = orders_.get(b), goal = m && (O ? (m.phase === "vol" || m.phase === "chute") && m.dim.id === b.d && len(sub(m.pos, from)) < reachOf(b) : target(b, from, m)) ? m : undefined;
    let mob;
    if (!m && b.air) {
      if (now % 10 === 0) prey.set(b, (jeu.b ? [] : quiet(() => dim.getEntities({ location: from, maxDistance: 110, families: [dim.id === "minecraft:the_end" ? "dragon" : "monster"] })) ?? []).filter((e) => FLYERS.includes(e.typeId)).find((e) => e.location.y > b.y + 3 && !sams.some((s) => s.mob?.id === e.id) && ![...prey].some(([o, x]) => o !== b && x?.id === e.id) && !quiet(() => dim.getBlockFromRay(from, norm(sub(e.location, from)), { maxDistance: Math.max(1, len(sub(e.location, from)) - 2), includePassableBlocks: false }))));
      mob = prey.get(b);
      if (mob && (!mob.isValid || sams.some((s) => s.mob?.id === mob.id))) { prey.delete(b); mob = undefined; }
    } else prey.delete(b);
    const spot = goal ? goal.pos : m ? ahead(b, m) : mob ? quiet(() => mob.location) : undefined;
    if (!spot) { idle(b); continue; }
    const locked = aim(b, spot); // la tourelle s'oriente d'abord, et ne tire qu'une fois pointée
    if (!locked || (!goal && !mob) || now < (wait.get(b) ?? 0) || guiding(b) >= channels(b)) continue;
    if (goal && !O && (firing.get(goal) ?? 0) >= (b.fc ? 4 : Math.max(danger(goal), cfg(b, "parc"), pair(ready.length)) + (rush(goal) < 1.6 ? 1 : 0))) continue; // déjà assez d'intercepteurs en route
    if (goal) { goal.chased[key(b)] = (goal.chased[key(b)] ?? 0) + 1; if (b.lot) { goal.tirs ??= {}; goal.tirs[b.lot] = (goal.tirs[b.lot] ?? 0) + 1; } firing.set(goal, (firing.get(goal) ?? 0) + 1); if (!O) locks.delete(b); else if (--O.n <= 0) orders_.delete(b); fired(goal); if (!goal.rwr) { goal.rwr = true; quiet(() => goal.owner?.isValid && goal.oid !== b.o && hud(goal.owner, `§4§lDÉTECTÉ §r§cUne DCA tire sur ton ${goal.plane ? goal.M.n.toLowerCase() : "missile"}`, 50)); } }
    b.n--; wait.set(b, now + (goal ? [13, 24, 50][cfg(b, "cadence")] : 50)); save();
    const dir = aimDir(b), at = add(from, mul(dir, 1.5));
    kick(b);
    report(dim, from, "dca_tir", "roquette_loin", 1.6, 240);
    for (let i = 0; i < 16; i++) fx(dim, i % 2 ? "onde_sol" : "souffle", sub(from, mul(dir, 1.6)), { direction: { x: -dir.x + rnd(0.35), y: -dir.y * 0.4 + rnd(0.2), z: -dir.z + rnd(0.35) } });
    fx(dim, "exp_flash", add(from, mul(dir, 1.8)), { taille: 0.8 }); fx(dim, "opercule", add(from, mul(dir, 1.8)), { direction: dir });
    tell(dim, from, 14, (o, d) => shake(o, 0.35 * (1 - d / 16), 0.4, "positional"));
    sams.push({ main: !!O, far: goal ? flat(goal.pos, b) : 0, b, net, dim, m: goal, mob, pos: at, dir, vel: mul(dir, 1.2), speed: 1.2, age: 0, entity: visual(dim, "arsenal:missile_vol", at, undefined, dir) });
  }
}
/** Leurres : grappe de feux qui descend lentement et attire l'intercepteur */
export function flare(m) {
  const back = mul(norm(m.vel), -1);
  for (let k = 0; k < 5; k++) system.runTimeout(() => quiet(() => {
    const side = { x: -back.z, y: 0, z: back.x };
    for (const x of [-1, 1]) decoys.push({ dim: m.dim, pos: add(m.pos, mul(back, 2)), vel: { x: m.vel.x * 0.3 + side.x * x * 0.45, y: m.vel.y * 0.2 - 0.1, z: m.vel.z * 0.3 + side.z * x * 0.45 }, age: 0 });
    if (k % 2 === 0) sound(m.dim, "leurre", m.pos, 5, 0.9 + k * 0.05);
  }), k * 3);
}
function stepDecoy(o) {
  o.vel = { x: o.vel.x * 0.96, y: Math.max(-0.35, o.vel.y - 0.02), z: o.vel.z * 0.96 }; o.pos = add(o.pos, o.vel);
  if (o.age % 2 === 0) fx(o.dim, "leurre_feu", o.pos, { direction: { x: 0, y: -0.2, z: 0 } });
  fx(o.dim, "leurre_fumee", o.pos);
  return ++o.age < 60;
}
/** Ce qui rend la DCA d'une base plus ou moins précise : carte, homme au radar, salle de contrôle en panne */
function aide(b) { const F = fortOf(b); return F ? (F.carte?.viseur ? 1.12 : 1) * (1 + 0.05 * poste(F, 2)) * (marche(F, SALLE) ? 1 : 0.7) : 1; }
function stepSam(s) {
  if (s.m && !s.lure && s.m.flares > 0 && !s.seen && len(sub(s.m.pos, s.pos)) < 46) {
    s.seen = true; s.m.flares--; flare(s.m);
    if (Math.random() < 0.72) { s.lure = { pos: s.m.pos, vel: { x: s.m.vel.x * 0.3 + rnd(0.4), y: -0.25, z: s.m.vel.z * 0.3 + rnd(0.4) } }; tell(s.dim, s.m.to, 160, (o) => hud(o, "§6Intercepteur leurré !", 40)); }
  }
  if (s.lure) {
    s.lure.pos = add(s.lure.pos, s.lure.vel); s.speed = Math.min(4.6, s.speed + 0.22);
    const w = norm(sub(s.lure.pos, s.pos)); s.dir = norm(add(mul(s.dir, 0.6), mul(w, 0.4))); s.vel = mul(s.dir, s.speed); s.pos = add(s.pos, s.vel);
    fx(s.dim, "flamme", s.pos, { direction: mul(s.dir, -1) }); if (s.age % 2 === 0) trainer(s, "trainee_fine", 5, 0.6);
    follow(s);
    if (++s.age < 140 && len(sub(s.lure.pos, s.pos)) > s.speed + 1.5) return true;
    drop(s.entity); fx(s.dim, "exp_boule", s.pos, { taille: 0.8 }); report(s.dim, s.pos, "explosion_grenade", "explosion_loin", 1.2, 240);
    return false;
  }
  const alive = s.m ? flying.includes(s.m) && s.m.phase !== "crash" : s.mob?.isValid, at = s.m ? s.m.pos : quiet(() => add(s.mob.location, FACE));
  if (++s.age > 230 || !alive || !at) { achever(s, "trainee_fine", 0.6); drop(s.entity); fx(s.dim, "exp_boule", s.pos, { taille: 0.5 }); return false; }
  s.speed = Math.min(6.4, s.speed + 0.24);
  const lead = s.m ? add(at, mul(s.m.vel, Math.min(20, len(sub(at, s.pos)) / s.speed))) : at, want = norm(sub(lead, s.pos)), k = s.age < 5 ? 0.08 : 0.4;
  s.dir = norm(add(mul(s.dir, 1 - k), mul(want, k))); s.vel = mul(s.dir, s.speed); s.pos = add(s.pos, s.vel);
  fx(s.dim, "flamme", s.pos, { direction: mul(s.dir, -1) }); if (s.age % 2 === 0) trainer(s, "trainee_fine", 5, 0.6);
  follow(s);
  if (len(sub(at, s.pos)) > s.speed + 1.8) return true;
  drop(s.entity); achever(s, "trainee_fine", 0.6);
  if (s.mob) { report(s.dim, at, "interception", "interception_loin", 1.2, 260); fx(s.dim, "exp_boule", at, { taille: 0.9 }); quiet(() => s.mob.applyDamage(60, { cause: EntityDamageCause.entityExplosion })); return false; }
  if (s.m.v === 13 && !s.m.plane ? cracked(s.m, s.b, s.net) : Math.random() < odds(s.b, s.m, s.far) * (enGuerre() && s.b.lot ? (s.main ? GUERRE.main : GUERRE.auto) : 1) * (s.b.lot ? aide(s.b) : 1)) {
    report(s.dim, at, "interception", "interception_loin", 1.5, 420); fx(s.dim, "exp_flash", at, { taille: 3 });
    shoot(s.m, "dca"); s.b.kills = (s.b.kills ?? 0) + 1; save();
    tell(s.dim, s.m.to, 130, (o) => { hud(o, s.m.plane ? `§a${s.m.M.n} abattu par la DCA !` : `§aMissile ${s.m.M.n.toLowerCase()} intercepté !`, 80); own(o, "elimine"); });
  } else { missed(s.m); report(s.dim, at, "interception", "interception_loin", 1.1, 300); fx(s.dim, "exp_boule", at, { taille: 1 }); tell(s.dim, s.m.to, 130, (o) => hud(o, s.m.v === 13 ? `§6Touché ${s.m.cracks?.size ?? 0} / 3 §8- trois DCA reliées sont nécessaires` : "§cInterception ratée", 30)); }
  return false;
}

// ===================== DÉSIGNATEUR =====================
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== MARKER || system.currentTick < state(p).next) return;
  state(p).next = system.currentTick + 10;
  const eye = p.getHeadLocation(), v = p.getViewDirection(), hit = quiet(() => p.dimension.getBlockFromRay(eye, v, { maxDistance: 300, includePassableBlocks: false }));
  if (!hit) { own(p, "etabli_erreur"); hud(p, "§cAucune cible à portée §8(300 blocs)", 40); return; }
  const l = hit.block.location, at = add(l, hit.faceLocation), d = len(sub(at, eye));
  if (d < 8 && bases.some((b) => b.d === p.dimension.id && Math.max(Math.abs(b.x - l.x), Math.abs(b.z - l.z)) <= 1 && Math.abs(b.y - l.y) <= 3)) return; // clic sur une batterie : on lui transmet la cible
  p.setDynamicProperty("arsenal:cible", JSON.stringify({ d: p.dimension.id, x: l.x, y: l.y + 1, z: l.z }));
  fx(p.dimension, "tracante", add(eye, { x: 0, y: -0.2, z: 0 }), { direction: v, vitesse: 160, duree: Math.min(0.6, d / 160) });
  for (let i = 0; i < 12; i++) system.runTimeout(() => fx(p.dimension, "voyant", add(at, { x: 0, y: 0.2, z: 0 })), i * 3);
  own(p, "verrou"); hud(p, `§aCible enregistrée : §f${l.x} ${l.y + 1} ${l.z} §8(${Math.round(d)} m) - accroupi : frapper`, 80);
  if (p.isSneaking) system.runTimeout(() => quick(p, { cx: l.x, cy: l.y + 1, cz: l.z, exact: true }).catch(() => { state(p).menu = 0; }), 6);
});
/** Désignateur accroupi : tout ce qui peut frapper ce point, en un clic */
async function quick(p, t) {
  const d = p.dimension.id, at = { x: t.cx, z: t.cz }, free = (b) => chef(p, b.o) && b.d === d && !b.busy && !jammed(b);
  const lms = bases.filter((b) => b.k === "lm" && b.m && free(b) && flat(at, b) <= rangeOf(b)).sort((a, b) => flat(at, a) - flat(at, b)), lrms = bases.filter((b) => b.k === "lrm" && b.n && free(b) && flat(at, b) >= 35 && flat(at, b) <= 900);
  const form = new ActionFormData().title("Frapper ce point").body(`§7Cible : §f${t.cx} ${t.cy} ${t.cz} §8(${Math.round(flat(at, p.location))} blocs de toi)`), acts = [], put = (n, i, f) => { form.button(n, icon("arsenal:" + i)); acts.push(f); };
  const aimed = (b) => Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz, exact: true });
  if (lms.length) put(`§4Un missile\n§8${MISSILES[lms[0].m].n}, la rampe la plus proche`, MISSILES[lms[0].m].id.slice(8), () => fire(p, aimed(lms[0])));
  if (lms.length > 1) put(`§4Salve\n§8${lms.length} missiles à portée`, "m_fragment", async () => { if (await nukeOk(p, { cx: t.cx, cz: t.cz }, lms)) salvo(p, t, lms); });
  if (lrms.length) put(`§4Roquettes\n§8${lrms.length} lance-roquettes à portée`, "roquette_sol", () => { for (const b of lrms) { b.left = 0; volley(p, aimed(b), Math.min(b.n, cfg(b, "nb"))); } });
  put("Frappe aérienne\n§8avion, bombardier, drones", "avion_attaque", () => airMenu(p, t));
  put("Nuée de drones", "nuee_drones", () => swarmMenu(p, t));
  put("Annuler\n§8la cible reste enregistrée", "designateur", () => {});
  recall_(p, t);
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]();
}

// ===================== BOUCLE =====================
system.runTimeout(() => {
  quiet(() => { for (const a of world.tickingAreaManager.getAllTickingAreas()) if (a.identifier.startsWith("ars_")) world.tickingAreaManager.removeTickingArea(a); });
  bases = quiet(recall) ?? [];
  if (!world.getDynamicProperty("arsenal:v23")) { for (const b of bases) b.all = false; quiet(() => world.setDynamicProperty("arsenal:v23", true)); } // nos propres missiles ne sont plus visés
  for (const b of bases) { b.busy = false; delete b.next; if (b.go) { b.m = b.go; b.go = 0; if (b.gk) { b.nk = 1; b.gk = 0; } } } // tir interrompu par la fermeture du monde : le missile est rendu
  for (const f of quiet(() => JSON.parse(String(world.getDynamicProperty("arsenal:vols") ?? "[]"))) ?? []) { // missiles en vol à la dernière sauvegarde
    const dim = quiet(() => world.getDimension(f.d)), M = MISSILES[f.v];
    if (!dim || !M) continue;
    const m = { ...f, M, dim, owner: undefined, pos: f.from, vel: FACE, dir: FACE, phase: "croisiere", age: 20, speed: 2, entity: undefined, area: undefined, chased: {}, known: {} };
    m.lane = corridor(dim, m.from, m.to); plan(m, f.arc ?? 1); flying.push(m); openArea(m);
  }
}, 1);
let kept = "[]";
/** Sauvegarde des missiles en vol, pour qu'ils arrivent même si le monde est fermé entre-temps */
function remember() {
  const txt = JSON.stringify(flying.filter((m) => !m.plane && !m.rocket && !m.warhead && !m.spectre && m.phase !== "crash").slice(0, 24).map((m) => ({ nk: m.nk, faux: m.faux, blank: m.blank, vise: m.vise, og: m.og, air: m.air, u: m.u, arc: m.arc, k: m.k, fuse: m.fuse, v: m.v, oid: m.oid, on: m.on, d: m.dim.id, to: m.to, from: m.from, dist: m.dist, flares: m.flares, ecm: m.ecm })));
  if (txt !== kept) { kept = txt; quiet(() => world.setDynamicProperty("arsenal:vols", txt)); }
  snapshot();
}
system.runInterval(() => {
  const now = system.currentTick;
  flying = flying.filter((m) => { try { if (abrite(m)) { retirer(m); return false; } const down = m.phase === "crash", on = down ? fall(m) : m.fpv ? stepFpv(m) : m.rocket ? stepRocket(m) : m.plane ? stepPlane(m) : stepMissile(m); if (on && m.entity && (down || m.plane)) follow(m); return on; } catch { drop(m.entity); closeArea(m, 1); return false; } });
  sams = sams.filter((s) => { try { return stepSam(s); } catch { drop(s.entity); return false; } });
  decoys = decoys.filter((o) => { try { return stepDecoy(o); } catch { return false; } });
  defend(now); record();
  if (now % 40 === 0) { remember(); topUp(); }
  if (fallout.length) radiation(now);
  if (now % 20 === 0) for (const b of [...bases]) {
    const k = blockAt(b);
    if (k && !KINDS[k.typeId]) { // socle détruit : ce qui était chargé explose
      lost(b); cut(b); bases = bases.filter((o) => o !== b); save(); unmount(b);
      const v = b.m || b.go;
      if (v || b.n) explode(k.dimension, top(b, 0.6), { power: v ? 5 : 3, radius: v ? 9 : 6, dmg: v ? 50 : 30, fire: true, size: v ? 1.6 : 1.1, snd: "explosion" }, undefined);
    } else if (k && now % 60 === 0 && jammed(b)) fx(k.dimension, "etincelles_iem", top(b), { direction: FACE });
  }
}, 1);
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg, blockComponentRegistry: blocks }) => {
  for (const [name, kind] of [["arsenal:centre", "cc"], ["arsenal:table_holo", "cc"], ["arsenal:camion_zircon", "lm"], ["arsenal:camion_lourd", "lm"], ["arsenal:silo", "lm"], ["arsenal:lanceur", "lm"], ["arsenal:dca", "dca"], ["arsenal:radar", "radar"], ["arsenal:ciws", "ciws"], ["arsenal:lrm", "lrm"]]) blocks.registerCustomComponent(name, { onPlayerInteract({ player, block }) { if (player && system.currentTick >= state(player).menu) openBase(player, block, kind).catch(() => { state(player).menu = 0; }); } });
  reg.registerCommand({ name: "arsenal:kit_missiles", description: "Donne radar, batteries, DCA, avions et tous les missiles", permissionLevel: CommandPermissionLevel.GameDirectors }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.run(() => { for (const [id, n] of [[RADAR, 1], ["arsenal:centre", 1], [CABLE, 64], [TABLET, 1], [LAUNCHER, 4], ["arsenal:camion_zircon", 1], ["arsenal:camion_lourd", 1], ["arsenal:avion_porteur", 4], [DCA, 2], ["arsenal:ciws", 2], ["arsenal:lrm", 1], ["arsenal:roquette_sol", 48], ["arsenal:balle_lourde", 128], [SAM, 32], [MARKER, 1], ["arsenal:nuee_drones", 4], ["arsenal:leurres", 16], ["arsenal:brouilleur", 8], ...Object.values(PLANES).map((P) => [P.id, 4]), ...MISSILES.filter((M) => M).map((M) => [M.id, 8]), ["arsenal:masque", 1], ["arsenal:jumelles", 1]]) giveItem(p, id, n); });
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:nucleaire", description: "Autorise ou interdit le missile nucléaire", permissionLevel: CommandPermissionLevel.GameDirectors, mandatoryParameters: [{ name: "actif", type: CustomCommandParamType.Boolean }] }, (_o, on) => {
    system.run(() => setWorld("nucleaire", on)); return { status: CustomCommandStatus.Success, message: "Missile nucléaire : " + (on ? "autorisé" : "interdit") };
  });
});
