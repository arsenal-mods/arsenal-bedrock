import { camion, duo, mono } from "./gabarits.js";
import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { ART, fiche } from "./pieces.js";
import { stepObus } from "./artillerie.js";
import { puissance } from "./courant.js";
import { defcon } from "./defcon.js";
import { world, system, ItemStack, EntityDamageCause, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, EquipmentSlot } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, state, creative, countAmmo, takeAmmo, giveItem, ask, explode, cloud, follow, live, dropBomb, destruction, souffler, stun, wear, worn, maskOn, held, world_, setWorld, IGNORE, viser, monde } from "./main.js";

import { menuOf, stepRocket, volley, FULL } from "./appui.js";
/** Plus grand que son bloc : camion ou pièce d'artillerie */
const grand = (b) => /^(cam|art)/.test(b.g ?? "");
import { remember as recall_ } from "./cibles.js";
import { CABLE, casser, commanded, cut, netOf, wire } from "./reseau.js";
import "./centre.js";
import { cracked, first, hidden, hot, muzzle, NOISETIER, ride, RIGS, second, smash, suits, swapHead, tend, wail, ZIRCON, tuyere, sousCamion, surCamion } from "./hyper.js";
import { dessous, lacher_, perdu, plonger, advance, blocked, corridor, duree, leave, plan, remains, roar, ticks, ARCS, swift } from "./trajet.js";
import { cfg, extras, inSector, restock, retours, sort } from "./reglages.js";
import { stepFpv } from "./fpv.js";
import { GUERRE, enGuerre, equipeDe, discret, chef, confrere, jeu, treve } from "./equipes.js";
import { recharge } from "./quota.js";
import { illimite } from "./main.js";
import { energie, frappe } from "./reacteur.js";
import { abrite } from "./soutien.js";
import { achever, trainer } from "./trainee.js";
import { allume, bouche, genre, gronder, lacher, nuage, preparer, profil } from "./depart.js";
import { trace } from "./terrain.js";
import { fortOf } from "./forts.js";
import { tir } from "./pays.js";
import { interditNucleaire } from "./conseil.js";
import { marche, SALLE } from "./etages.js";
import { poste } from "./equipage.js";
import { hostile } from "./hostile.js";
import { charge, loading, mount, unmount, partOf, put as setPart, aim, idle, aimDir, kick, ahead, lift } from "./machines.js";
import { level, RADAR, TABLET, PLANES, command, friend, linked, stepPlane, shoot, snapshot, eta, swarmMenu, pickTarget, airMenu, closeLane } from "./radar.js";
import { fall } from "./epaves.js";
import { fired, lost, missed, record } from "./journal.js";
import { infecte } from "./cyber.js";
import { choquer, tendreLourd } from "./lourds.js";
import { gene } from "./breche.js";
import { terre } from "./etat.js";
import { gardeBase, remonterTir, dessein } from "./ligne.js";
import { bloque, consommer, famille } from "./partie.js";
const boucle = boucles("missiles");
export { bases, flying, save, jammed, flat, top, key, mayUse, launcherMenu, dcaMenu, salvo, nuclear, visual, drop, tell, openArea, closeArea, ready, ground, icon, blockAt, impact, split };
export const addFlying = (m) => { flying.push(m); };
export const remove = (m) => { flying = flying.filter((o) => o !== m); };
// ===================== RÉGLAGES =====================
// palier, portée (blocs), écart (blocs), chance d'interception par la DCA
/** @type {any[]} */
const MISSILES$ = () => ([null,
  { id: "arsenal:m_explosif",   n: (EN ? "Explosive" : "Explosif"),        c: "§a", t: 1, range: 1000,  gap: 3, dca: 0.38, d: (EN ? "Simple and cheap: fire it in salvos" : "Franc et économe : à tirer en salve") },
  { id: "arsenal:m_incendiaire",n: (EN ? "Incendiary" : "Incendiaire"),     c: "§6", t: 1, range: 1000,  gap: 3, dca: 0.38, d: (EN ? "Starts a big fire on the floor it hits" : "Allume un gros incendie à l'étage touché") },
  { id: "arsenal:m_gaz",        n: (EN ? "Toxic Gas" : "Gaz toxique"),     c: "§2", t: 1, range: 1000,  gap: 3, dca: 0.38, d: (EN ? "Clogs the filters, then gets in through the vents" : "Bouche les filtres, puis entre par la ventilation") },
  { id: "arsenal:m_fragment",   n: (EN ? "Cluster" : "Fragmentation"),   c: "§e", t: 2, range: 2500,  gap: 2, dca: 0.36, d: (EN ? "12 bomblets: blinds deployed defenses for 15 s" : "12 bombes : aveugle 15 s les défenses sorties") },
  { id: "arsenal:m_bunker",     n: (EN ? "Bunker Buster" : "Anti-bunker"),     c: "§8", t: 2, range: 2500,  gap: 0, dca: 0.36, d: (EN ? "The biggest hole, on one precise floor" : "Le plus gros trou à un étage précis") },
  { id: "arsenal:m_iem",        n: (EN ? "EMP" : "IEM"),             c: "§b", t: 2, range: 2500,  gap: 2, dca: 0.3, d: (EN ? "Cuts batteries, reactor and shield, breaks nothing" : "Coupe batteries, réacteur et bouclier, sans casse") },
  { id: "arsenal:m_lourd",      n: (EN ? "Thermobaric" : "Thermobarique"),   c: "§c", t: 3, range: 5000,  gap: 1, dca: 0.36, d: (EN ? "Huge blast and fire" : "Souffle énorme et incendie") },
  { id: "arsenal:m_nucleaire",  n: (EN ? "Nuclear" : "Nucléaire"),       c: "§4", t: 4, range: 10000, gap: 0, dca: 0.62, q: 4, d: (EN ? "Five floors and radiation, but easy to shoot down" : "Cinq étages et des radiations, mais facile à abattre") },
  { id: "arsenal:m_hypersonique", n: (EN ? "Hypersonic" : "Hypersonique"),  c: "§3", t: 3, range: 8000,  gap: 0, dca: 0.24, q: 2, fast: 2.4, d: (EN ? "Rushes in and zigzags: gets through alone where others fall" : "Fonce et zigzague : passe seul là où les autres tombent") },
  { id: "arsenal:m_multiple",   n: (EN ? "MIRV" : "Têtes multiples"), c: "§5", t: 3, range: 8000,  gap: 0, dca: 0.36, q: 2, d: (EN ? "Five warheads: keeps the whole air defense busy" : "Cinq ogives : occupe toute la DCA") },
  { id: "arsenal:m_dague",      n: (EN ? "Dagger" : "Dague"),           c: "§3", t: 3, range: 6000,  gap: 0, dca: 0.33, q: 2, vit: 2.1, hs: true, type: "arsenal:dague", go: "hs_depart", sirene: true, furtif: true, d: (EN ? "Falls straight down, pierces to the cellars" : "Tombe à la verticale, perce jusqu'aux caves") },
  { id: "arsenal:m_zircon",     n: "Zircon",          c: "§9", t: 3, range: 5000,  gap: 0, dca: 0.3, q: 2, vit: 2.3, hs: true, type: "arsenal:zircon", go: "hs_fouet", furtif: true, esquive: true, d: (EN ? "Climbs very high, weaves, then dives with a chilling whistle" : "Monte très haut, ondule, puis plonge dans un sifflement qui glace") },
  { id: "arsenal:m_noisetier",  n: (EN ? "Hazel" : "Noisetier"),       c: "§4", t: 3, range: 10000, gap: 0, dca: 0, q: 3, vit: 1.7, hs: true, type: "arsenal:noisetier", go: "hs_depart", sirene: true, d: (EN ? "36 projectiles in six waves, flattens a district" : "36 projectiles en six vagues, rase un quartier") },
  { id: "arsenal:m_scalp",      n: "SCALP",           c: "§7", t: 3, range: 4000,  gap: 0, dca: 0.3, q: 2, vit: 1.05, type: "arsenal:scalp", furtif: true, sirene: true, ras: true, d: (EN ? "Stealthy, hugs the ground, pops up and dives: pierces one floor and opens the next" : "Furtif, au ras du sol, remonte et pique : perce un étage et ouvre le suivant") },
  { id: "arsenal:m_iskander",   n: "Iskander",        c: "§2", t: 3, range: 3000,  gap: 1, dca: 0.34, q: 2, vit: 1.6, type: "arsenal:iskander", esquive: true, leurres: 2, d: (EN ? "Zigzags in its dive and drops its own decoys" : "Zigzague en plongée et largue ses propres leurres") },
  { id: "arsenal:m_avangard",   n: "Avangard",        c: "§6", t: 3, range: 10000, gap: 0, dca: 0.2, q: 3, vit: 2.3, hs: true, type: "arsenal:avangard", go: "hs_depart", sirene: true, esquive: true, glisse: true, d: (EN ? "Hypersonic glider: a single, enormous impact (silo)" : "Planeur hypersonique : un seul choc, énorme (silo)") },
  { id: "arsenal:m_sarmat",     n: "Sarmat",          c: "§4", t: 3, range: 12000, gap: 0, dca: 0.24, q: 5, vit: 1.25, type: "arsenal:sarmat", go: "hs_depart", sirene: true, geant: true, d: (EN ? "Ten warheads and four decoys: overwhelms every defense (silo)" : "Dix ogives et quatre leurres : noie toute la défense (silo)") },
  { id: "arsenal:m_brahmos",    n: "BrahMos",         c: "§9", t: 3, range: 4000,  gap: 0, dca: 0.25, q: 2, vit: 1.9, type: "arsenal:brahmos", go: "hs_fouet", ras: true, esquive: true, d: (EN ? "Three times the speed of sound, hugging the ground: seen very late" : "Trois fois la vitesse du son, au ras du sol : vu très tard") },
  { id: "arsenal:m_dark_eagle", n: "Dark Eagle",      c: "§8", t: 3, range: 10000, gap: 0, dca: 0.2, q: 3, vit: 2.4, hs: true, type: "arsenal:dark_eagle", go: "hs_depart", sirene: true, glisse: true, precis: true, d: (EN ? "Hypersonic and precise: knocks out the targeted machine for 25 s (silo)" : "Hypersonique et précis : éteint l'équipement visé 25 s (silo)") },
  { id: "arsenal:m_m51",        n: "M51",             c: "§1", t: 3, range: 12000, gap: 0, dca: 0.26, q: 4, vit: 1.5, type: "arsenal:m51", go: "hs_depart", sirene: true, geant: true, d: (EN ? "Six warheads packed onto the same floor (silo)" : "Six ogives serrées sur le même étage (silo)") },
  { id: "arsenal:m_yars",       n: "Yars",            c: "§2", t: 3, range: 14000, gap: 0, dca: 0.22, q: 4, vit: 1.6, type: "arsenal:yars", go: "hs_depart", sirene: true, geant: true, esquive: true, d: (EN ? "Four warheads that spread over a base, behind six decoys (silo or Yars truck)" : "Quatre ogives qui s'écartent sur toute une base, derrière six leurres (silo ou camion Yars)") },
  { id: "arsenal:m_kalibr",     n: "Kalibr",          c: "§f", t: 3, range: 6000,  gap: 0, dca: 0.28, q: 2, vit: 1.0, type: "arsenal:kalibr", furtif: true, ras: true, d: (EN ? "Cruises quietly just above the ground, then its last stage bolts at three times the speed" : "Croise sans bruit au ras du sol, puis son dernier étage bondit à trois fois la vitesse") },
  { id: "arsenal:m_nsm",        n: "NSM",             c: "§7", t: 3, range: 2500,  gap: 0, dca: 0.2, q: 1, vit: 1.15, type: "arsenal:nsm", furtif: true, ras: true, esquive: true, d: (EN ? "Small, stealthy and agile: it dodges, and hits the machine it was aimed at" : "Petit, furtif et agile : il esquive, et frappe la machine qu'il vise") },
  { id: "arsenal:m_tomahawk",   n: "Tomahawk",        c: "§9", t: 3, range: 9000,  gap: 0, dca: 0.34, q: 2, vit: 0.95, type: "arsenal:tomahawk", sirene: true, ras: true, d: (EN ? "Very long range; drops a trail of bomblets on its way in, then strikes" : "Très longue portée ; sème un chapelet de bombes en arrivant, puis frappe") },
  { id: "arsenal:m_bourevestnik", n: (EN ? "Burevestnik" : "Bourevestnik"), c: "§6", t: 3, range: 30000, gap: 1, dca: 0.36, q: 4, vit: 0.9, type: "arsenal:bourevestnik", sirene: true, ras: true, d: (EN ? "Nuclear engine, no range limit: it goes around, and contaminates the place it hits" : "Moteur nucléaire, aucune limite de portée : il contourne, et contamine l'endroit qu'il touche") },
]);
export let MISSILES = MISSILES$(); bilingue(MISSILES$, () => MISSILES, (v) => { MISSILES = v; });
const RADAR_ID = "arsenal:radar", LAUNCHER = "arsenal:lanceur", DCA = "arsenal:dca", SAM = "arsenal:intercepteur", MARKER = "arsenal:designateur";
const ALONE = 260, LINKED = 600, EMP_TIME = 1800;
const KINDS = { ...Object.fromEntries(Object.keys(ART).map((k) => [k, "art"])), "arsenal:table_holo": "cc", "arsenal:camion_zircon": "lm", "arsenal:camion_lourd": "lm", "arsenal:camion_yars": "lm", "arsenal:camion_iskander": "lm", "arsenal:camion_conteneur": "lm", "arsenal:silo": "lm", "arsenal:centre": "cc", "arsenal:ciws": "ciws", "arsenal:lrm": "lrm", [LAUNCHER]: "lm", [DCA]: "dca", [RADAR_ID]: "radar" };
const FACE = { x: 0, y: 1, z: 0 };

// ===================== REGISTRE =====================
let bases = [];
const ecrire = () => { garderMonde("arsenal:batteries", JSON.stringify(bases.slice(-400))); };
/** Sauvegarde groupée : au plus une fois toutes les trois secondes */
let aEcrire = false; const save = () => { if (aEcrire) return; aEcrire = true; system.runTimeout(() => { aEcrire = false; ecrire(); }, 60); };
const recall = () => JSON.parse(lireMonde("arsenal:batteries") ?? "[]");
const blockAt = (b) => quiet(() => monde(b.d).getBlock({ x: b.x, y: b.y, z: b.z }));
const top = (b, h = 1) => ({ x: b.x + 0.5, y: b.y + h + (b.pit ? lift(b) : 0), z: b.z + 0.5 });
const nuclear = () => world_("nucleaire") !== false && !interditNucleaire();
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
  if (creative(p) && b.k !== "radar" && b.k !== "cc") { b.inf = true; if (b.k === "lm") { b.m = b.last = first(b); if (duo(b)) b.r2 = 1; } else b.n = FULL[b.k]; }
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
    if (!low || (b.lot && puissance(fortOf(b)) <= 0) || b.busy || b.left > 0 || jammed(b) || !blockAt(b)) { pause.delete(b); continue; }
    const t = pause.get(b);
    if (t === undefined) { pause.set(b, system.currentTick + 110); continue; } // le temps que le mât revienne
    if (system.currentTick < t) continue;
    pause.delete(b);
    if (b.k === "lm") { const v = first(b); if (MISSILES[v].t === 4 && !nuclear()) continue; b.m = v; if (duo(b)) b.r2 = 1; setVisual(b, v); charge(b); } else { const n = b.n; b.n = FULL[b.k]; charge(b, n); }
    save();
  }
}
const FEED = { art: "arsenal:obus_artillerie", dca: SAM, ciws: "arsenal:balle_lourde", lrm: "arsenal:roquette_sol" };
/** Clic avec la bonne munition ou le désignateur en main : pas besoin d'ouvrir le menu */
function direct(p, b) {
  const id = held(p)?.typeId ?? "";
  if (id === CABLE) { wire(p, b); return true; }
  if (id === MARKER && (b.k === "lm" || b.k === "lrm" || b.k === "art")) {
    const t = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:cible"))));
    if (t?.d !== b.d) { hud(p, (EN ? "§6No designated target in this dimension" : "§6Aucune cible désignée dans cette dimension"), 50); return true; }
    Object.assign(b, { cx: t.x, cy: t.y, cz: t.z, exact: true }); save(); own(p, "verrou"); hud(p, (EN ? `§aTarget sent: §f${t.x} ${t.z} §8(${Math.round(flat(t, b))} blocks)` : `§aCible transmise : §f${t.x} ${t.z} §8(${Math.round(flat(t, b))} blocs)`), 60); return true;
  }
  if (id && id === FEED[b.k]) {
    const n = Math.min(FULL[b.k] - b.n, illimite(p) ? 999 : countAmmo(p, id));
    if (n <= 0) return false;
    if (!illimite(p)) takeAmmo(p, id, n);
    b.n += n; save(); charge(b, b.n - n); hud(p, (EN ? `§aLoaded: +${n} §8(${b.n} / ${FULL[b.k]})` : `§aChargé : +${n} §8(${b.n} / ${FULL[b.k]})`), 50); return true;
  }
  const v = MISSILES.findIndex((M) => M?.id === id);
  if (b.k === "lm" && v === ZIRCON && second(p, b)) return true;
  if (b.k === "lm" && v > 0 && !suits(b, v)) { own(p, "etabli_erreur"); hud(p, [16, 17, 19, 20].includes(v) ? (EN ? "§cThis missile is too big: it is fired from a silo" : "§cCe missile est trop gros : il se tire depuis un silo") : v === ZIRCON ? (EN ? "§cThe Zircon is fired from its twin-tube truck" : "§cLe Zircon se tire depuis son camion à deux tubes") : v === NOISETIER ? (EN ? "§cThe Hazel is fired from its heavy truck or a silo" : "§cLe Noisetier se tire depuis son camion géant ou un silo") : (EN ? "§cThis launcher does not take this missile" : "§cCe lanceur ne prend pas ce missile"), 70); return true; }
  if (b.k === "lm" && v > 0 && !b.busy && b.m !== v) {
    if ((v === 8 || v === 25) && !nuclear()) { hud(p, (EN ? "§cNuclear missile forbidden in this world" : "§cMissile nucléaire interdit dans ce monde"), 50); return true; }
    if (compte_(p, b)) { vouloir(p, b, v); return true; }
    arm(p, b, v); hud(p, (EN ? `§aLoaded: ${MISSILES[v].c}${MISSILES[v].n}` : `§aChargé : ${MISSILES[v].c}${MISSILES[v].n}`), 50); return true;
  }
  return false;
}
/** Met un missile en place ; l'ancien est rendu en survie */
function arm(p, b, v) {
  if (!illimite(p)) { takeAmmo(p, MISSILES[v].id, 1); if (b.m && !b.inf) giveItem(p, MISSILES[b.m].id, 1); }
  if (b.nk) { b.nk = 0; if (!illimite(p) && !b.inf) giveItem(p, MISSILES[8].id, 1); }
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
const flight = (dist, M, b) => Math.round(duree(dist, MISSILES.indexOf(M), M, b ? cfg(b, "arc") : 1, b ? genre(b) : ""));
/** Une charge plus lourde réduit la portée */
export const rangeOf = (b) => Math.round((MISSILES[b.m]?.range ?? 0) * (1.5 - cfg(b, "charge") / 200));
const stock = (p, id) => (creative(p) ? 64 : jeu.b && illimite(p) ? (id === MISSILES[8].id ? 0 : 64) : countAmmo(p, id));
/** En bataille, un silo ne change pas de missile d'un claquement de doigts : le choix vaut pour le chargement suivant */
function vouloir(p, b, v) { b.veut = v; save(); own(p, "menu_ok"); hud(p, b.m ? (EN ? `§aReady: ${MISSILES[b.m].n}. Next: §f${MISSILES[v].n}` : `§aPrêt : ${MISSILES[b.m].n}. Ensuite : §f${MISSILES[v].n}`) : (EN ? `§aPlanned: §f${MISSILES[v].n} §8- ${recharge(v)} s to load` : `§aPrévu : §f${MISSILES[v].n} §8- ${recharge(v)} s de chargement`), 80); }
const compte_ = (p, b) => !!jeu.b && !!b.lot && jeu.b.eq.some((/** @type {any} */ e) => e.fort === b.lot) && !!equipeDe(p.id);

/** Un camion fait sa vraie taille : on prévient si un mur ou un arbre le traverse */
function degage(b) {
  const dim = monde(b.d), F = fiche(b), L = duo(b) ? 6 : 8; let n = 0;
  for (let a = F ? -Math.floor(F.ar) : -L; a <= (F ? Math.floor(F.av) : L); a += 2) for (const c of [-1, 1]) for (const h of [1, 2]) { const w = surCamion(b, a, c, h), k = quiet(() => dim.getBlock({ x: Math.floor(w.x), y: Math.floor(w.y), z: Math.floor(w.z) })); if (k && !k.isAir && !k.isLiquid && !/grass|fern|flower|snow_layer|bush|vine|petals|litter|carpet/.test(k.typeId)) n++; }
  return n < 2;
}
/** Frapper la carrosserie à main nue ouvre aussi le menu : le camion est bien plus grand que son bloc */
world.afterEvents.playerSwingStart.subscribe(({ player: p, swingSource }) => {
  if (String(swingSource) === "UseItem" || !bases.some(grand) || system.currentTick < (state(p).menu ?? 0)) return;
  if (quiet(() => p.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand))) return;
  const e = p.getHeadLocation(), v = p.getViewDirection(), mur = quiet(() => rayBloc(p.dimension, e, v, { maxDistance: 6, includePassableBlocks: false })), max = mur ? len(sub(add(mur.block.location, mur.faceLocation), e)) : 6; if (mur && KINDS[mur.block.typeId]) return;
  for (let s = 0.6; s <= max; s += 0.4) { const w = add(e, mul(v, s)), l = { x: Math.floor(w.x), z: Math.floor(w.z) }, b = bases.find((o) => o.d === p.dimension.id && grand(o) && w.y > o.y + 0.3 && w.y < o.y + 3.6 && sousCamion(o, l, -0.6)); if (b) { const k = blockAt(b); if (k) openBase(p, k, b.k).catch(() => { state(p).menu = 0; }); return; } }
});
world.afterEvents.playerPlaceBlock.subscribe(({ player, block }) => {
  if (KINDS[block.typeId]) { const b = register(block, player, KINDS[block.typeId]); mount(b, true); if (jeu.b && b.k === "art") b.bat = 1; if (grand(b) && !degage(b)) system.runTimeout(() => hud(player, (EN ? `§6Life-size ${b.k === "art" ? "Piece" : "Truck"}: clear ${duo(b) ? "13 blocks by 3" : mono(b) ? "18 blocks by 4" : `${Math.ceil(fiche(b).av + fiche(b).ar)} blocks by ${Math.ceil(fiche(b).la * 2)}`} along its axis` : `§6${b.k === "art" ? "Pièce" : "Camion"} à taille réelle : dégage ${duo(b) ? "13 blocs sur 3" : mono(b) ? "18 blocs sur 4" : `${Math.ceil(fiche(b).av + fiche(b).ar)} blocs sur ${Math.ceil(fiche(b).la * 2)}`} dans son axe`), 100), 40); if (bases.some((o) => o !== b && o.d === b.d && Math.abs(o.y - b.y) < 3 && Math.max(Math.abs(o.x - b.x), Math.abs(o.z - b.z)) < 3)) system.runTimeout(() => hud(player, (EN ? "§6Too tight: leave at least 2 free blocks between two batteries" : "§6Trop serré : laisse au moins 2 blocs libres entre deux batteries"), 80), 45); sound(block.dimension, "etabli_poser", top(block.location), 1.5); hud(player, block.typeId === "arsenal:centre" ? (EN ? "§aCommand center installed §8- link your batteries to it with cables" : "§aCentre de commande installé §8- relie-lui tes batteries avec des câbles") : block.typeId === RADAR_ID ? (EN ? "§aRadar online §8- range 1500 blocks" : "§aRadar en service §8- portée 1500 blocs") : (EN ? "§aBattery installed §8- use it to set it up" : "§aBatterie installée §8- utilise-la pour la configurer"), 50); }
});
/** Le modèle dépasse du bloc : à main nue, cliquer juste à côté du socle ouvre aussi le menu */
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const { player, block, itemStack } = ev;
  if ((itemStack && itemStack.typeId !== MARKER && itemStack.typeId !== CABLE && !Object.values(FEED).includes(itemStack.typeId) && !MISSILES.some((M) => M?.id === itemStack.typeId)) || KINDS[block.typeId] || !ev.isFirstEvent) return;
  const l = block.location, d = block.dimension.id, b = bases.find((o) => o.d === d && (grand(o) ? sousCamion(o, l) : Math.max(Math.abs(o.x - l.x), Math.abs(o.z - l.z)) <= (o.k === "cc" ? 2 : 1)) && (o.y === l.y || o.y === l.y + 1));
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
const icon = (id) => (id.startsWith("textures/") ? id : ICON + id.slice(8));
const coords = (b) => (b.cx === undefined ? (EN ? "§8none" : "§8aucune") : (EN ? `§f${b.cx} ${b.cy ?? "ground"} ${b.cz}` : `§f${b.cx} ${b.cy ?? "sol"} ${b.cz}`));
const mayUse = (p, b) => chef(p, b.o) || (jeu.b ? false : (b.k === "radar" && friend(b.o, p.id)) || quiet(() => p.commandPermissionLevel >= CommandPermissionLevel.GameDirectors));
async function openBase(p, block, kind) {
  const b = register(block, p, kind);
  if (!mayUse(p, b)) { own(p, "etabli_erreur"); hud(p, (EN ? `§cThis battery belongs to ${b.on}` : `§cCette batterie appartient à ${b.on}`), 40); return; }
  state(p).next = Math.max(state(p).next, system.currentTick + 6); // le désignateur en main ne vise pas la batterie
  if (direct(p, b)) { state(p).menu = system.currentTick + 8; return; }
  sound(block.dimension, "detonateur", top(b), 1); retours.delete(p.id);
  if (menuOf[kind]) return menuOf[kind](p, b);
  return kind === "radar" ? command(p) : kind === "dca" ? dcaMenu(p, b) : launcherMenu(p, b);
}
async function launcherMenu(p, b) {
  const M = MISSILES[b.m], open_ = b.cx !== undefined && !b.busy, mine = bases.filter((o) => o.k === "lm" && confrere(o.o, b.o) && o.d === b.d && o.m), dist = b.cx === undefined ? 0 : flat({ x: b.cx, z: b.cz }, b);
  const reach = rangeOf(b), far = M && dist > reach;
  const form = new ActionFormData().title(b.name || { cam1: (EN ? "Heavy Launcher Truck" : "Camion-lanceur géant"), cam2: (EN ? "Twin-Tube Launcher Truck" : "Camion-lanceur à deux tubes"), cam3: (EN ? "Yars Mobile Launcher" : "Lanceur mobile Yars"), cam4: (EN ? "Iskander-M Launcher" : "Lanceur Iskander-M"), cam5: (EN ? "Container Truck" : "Camion au conteneur"), silo: (EN ? "Launch Silo" : "Silo de lancement") }[b.g] || (EN ? "Missile Battery" : "Batterie de missiles")).body(
    (EN ? `§7Missile: ${M ? `${M.c}${M.n} §8(tier ${M.t})` : "§8none"}
§7Target: ${coords(b)}
${b.cx === undefined ? "" : `§7Distance: ${far ? "§c" : "§f"}${Math.round(dist)} blocks${M ? ` §8/ ${reach}` : ""}
§7Flight: §f${Math.round(flight(dist, M, b) / 20)} s §8- arc ${ARCS[cfg(b, "arc")].toLowerCase()}, charge ${cfg(b, "charge")}%
`}${jammed(b) ? "\n§bJammed by an EMP" : ""}` : `§7Missile : ${M ? `${M.c}${M.n} §8(palier ${M.t})` : "§8aucun"}\n§7Cible : ${coords(b)}\n${b.cx === undefined ? "" : `§7Distance : ${far ? "§c" : "§f"}${Math.round(dist)} blocs${M ? ` §8/ ${reach}` : ""}\n§7Vol : §f${Math.round(flight(dist, M, b) / 20)} s §8- courbe ${ARCS[cfg(b, "arc")].toLowerCase()}, charge ${cfg(b, "charge")} %\n`}${jammed(b) ? "\n§bBrouillée par une IEM" : ""}`));
  const acts = [];
  const put = (t, i, f) => { form.button(t, i); acts.push(f); };
  if (M && b.cx !== undefined && !far && !jammed(b)) { put((EN ? "§l§4LAUNCH" : "§l§4LANCER"), icon(M.id), () => fire(p, b)); if (M.hs && open_) put((EN ? "§4Launch and follow\n§8onboard camera" : "§4Lancer et suivre\n§8caméra embarquée"), ICON + "jumelles", () => { b.eye = true; return fire(p, b); }); }
  if (b.m === 11 && nuclear()) put((EN ? `Warhead: ${b.nk ? "§4nuclear" : "standard"}
§8${b.nk ? "tap to go back to the standard warhead" : creative(p) ? "tap to switch to nuclear" : "uses a nuclear missile"}` : `Tête : ${b.nk ? "§4nucléaire" : "classique"}\n§8${b.nk ? "toucher pour remettre la tête classique" : creative(p) ? "toucher pour passer en nucléaire" : "utilise un missile nucléaire"}`), ICON + "m_nucleaire", () => { swapHead(p, b); return launcherMenu(p, b); });
  if (duo(b)) put((EN ? `Second tube: ${b.r2 ? "§2loaded" : "§4empty"}
§8${b.r2 ? "ready right after the first" : "tap to load a Zircon"}` : `Second tube : ${b.r2 ? "§2chargé" : "§4vide"}\n§8${b.r2 ? "prêt juste après le premier" : "toucher pour charger un Zircon"}`), ICON + "m_zircon", () => { if (!b.r2 && b.m && stock(p, MISSILES[ZIRCON].id)) second(p, b); else own(p, b.r2 ? "clic" : "etabli_erreur"); return launcherMenu(p, b); });
  put(M ? (EN ? "Change missile" : "Changer de missile") : (EN ? "Load a missile" : "Charger un missile"), ICON + "m_explosif", () => loadMenu(p, b));
  put((EN ? `Choose the target
§8${b.cx === undefined ? "coordinates, notebook, designator" : `${b.cx} ${b.cy ?? "ground"} ${b.cz}`}` : `Choisir la cible\n§8${b.cx === undefined ? "coordonnées, carnet, désignateur" : `${b.cx} ${b.cy ?? "sol"} ${b.cz}`}`), ICON + "designateur", async () => { const t = await pickTarget(p, b); if (t) { Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz, exact: !t.typed }); save(); own(p, "verrou"); } return launcherMenu(p, b); });
  put((EN ? `Countermeasures: ${CM[b.cm ?? 0]}
§8${illimite(p) ? "free in creative" : `decoys x${countAmmo(p, "arsenal:leurres")}, jammers x${countAmmo(p, "arsenal:brouilleur")}`}` : `Contre-mesures : ${CM[b.cm ?? 0]}\n§8${illimite(p) ? "gratuit en créatif" : `leurres x${countAmmo(p, "arsenal:leurres")}, brouilleurs x${countAmmo(p, "arsenal:brouilleur")}`}`), ICON + "leurres", () => { b.cm = ((b.cm ?? 0) + 1) % 4; save(); own(p, "clic"); return launcherMenu(p, b); });
  extras(p, b, (t, i, f) => put(t, icon(i), f), () => launcherMenu(p, b));
  if (mine.length > 1 && b.cx !== undefined) put((EN ? `§4Salvo: ${mine.length} batteries
§8all on this target` : `§4Salve : ${mine.length} batteries\n§8toutes sur cette cible`), ICON + "m_fragment", async () => { if (await nukeOk(p, b, mine)) salvo(p, b, mine); else return launcherMenu(p, b); });
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]?.();
}
async function loadMenu(p, b) {
  const form = new ActionFormData().title((EN ? "Choose a missile" : "Choisir un missile")).body(compte_(p, b) ? (EN ? "§7Unlimited ammo. Your choice applies to the next reloads: the bigger the missile, the longer it takes." : "§7Munitions illimitées. Ton choix vaut pour les prochains chargements : plus le missile est gros, plus c'est long.") : (EN ? "§7You get the current missile back." : "§7Le missile en place t'est rendu.")), list = [];
  MISSILES.forEach((M, i) => { if (!M || !suits(b, i) || (M.t === 4 && !nuclear())) return; const n = stock(p, M.id); form.button((EN ? `${M.n} §8(tier ${M.t}) ${n ? `§2x${illimite(p) ? "unlimited" : n}` : "§4none"}
§8${M.d}` : `${M.n} §8(palier ${M.t}) ${n ? `§2x${illimite(p) ? "infini" : n}` : "§4aucun"}\n§8${M.d}`), icon(M.id)); list.push(i); });
  const i = await ask(p, form);
  if (i === undefined) return launcherMenu(p, b);
  const v = list[i];
  if (!stock(p, MISSILES[v].id)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou don't have this missile (bench, missiles section)" : "§cTu n'as pas ce missile (établi, rubrique missiles)"), 50); return loadMenu(p, b); }
  if (compte_(p, b)) { vouloir(p, b, v); return launcherMenu(p, b); }
  arm(p, b, v);
  return launcherMenu(p, b);
}
/** 0 rien, 1 leurres, 2 brouilleur, 3 les deux */
const CM$ = () => ([(EN ? "§8none" : "§8aucune"), (EN ? "§6decoys" : "§6leurres"), (EN ? "§bjammer" : "§bbrouilleur"), (EN ? "§ddecoys + jammer" : "§dleurres + brouilleur")]);
export let CM = CM$(); bilingue(CM$, () => CM, (v) => { CM = v; });
/** Prend les contre-mesures dans l'inventaire ; sans stock, l'engin part sans */
export function fit(p, cm) {
  const take = (bit, id) => { if (!(cm & bit)) return false; if (illimite(p)) return true; if (countAmmo(p, id) < 1) { hud(p, (EN ? "§6Out of countermeasures: launching without" : "§6Contre-mesures en rupture : départ sans"), 50); return false; } takeAmmo(p, id, 1); return true; };
  return { flares: take(1, "arsenal:leurres") ? 2 : 0, ecm: take(2, "arsenal:brouilleur") };
}
async function nukeOk(p, t, list) {
  if (!nuclear() || !list.some(hot)) return true;
  return (await ask(p, new ActionFormData().title("Confirmation").body((EN ? `§4§lNuclear warhead in the salvo§r

§7Target: §f${t.cx} ${t.cz}
§7The whole area will be flattened.` : `§4§lOgive nucléaire dans la salve§r\n\n§7Cible : §f${t.cx} ${t.cz}\n§7Toute la zone sera rasée.`)).button((EN ? "§4Confirm the salvo" : "§4Confirmer la salve")).button((EN ? "Cancel" : "Annuler")))) === 0;
}
async function fire(p, b) {
  const M = MISSILES[b.m];
  if (!M) return;
  if (hot(b)) {
    const near = flat({ x: b.cx, z: b.cz }, p.location) < 90;
    const i = await ask(p, new ActionFormData().title("Confirmation").body((EN ? `§4§lNuclear launch§r

§7Target: §f${b.cx} ${b.cz}
§7Everything will be flattened within about 25 blocks.${near ? "\n\n§cYou are too close to the target!" : ""}` : `§4§lTir nucléaire§r\n\n§7Cible : §f${b.cx} ${b.cz}\n§7Toute la zone sera rasée dans un rayon d'environ 25 blocs.${near ? "\n\n§cTu es trop près de la cible !" : ""}`)).button((EN ? "§4Confirm the launch" : "§4Confirmer le tir")).button((EN ? "Cancel" : "Annuler")));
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
  hud(p, (EN ? `§cSalvo: ${k} missile${k > 1 ? "s" : ""}${far ? ` §8(${far} out of range)` : ""}` : `§cSalve : ${k} missile${k > 1 ? "s" : ""}${far ? ` §8(${far} hors de portée)` : ""}`), 60);
}
async function dcaMenu(p, b) {
  const have = stock(p, SAM), room = FULL.dca - b.n, on = ["missile", "roquette", "avion", "drone"].filter((k) => cfg(b, k)).map((k) => k + "s");
  const form = new ActionFormData().title(b.name || (EN ? "Air Defense Battery" : "Batterie de DCA")).body((EN ? `§7Interceptors: ${b.n ? "§a" : "§c"}${b.n} §8/ ${FULL.dca}
§7Range: §f${reachOf(b)} blocks ${linked(b) ? "§a(radar linked)" : `§6(no radar, ${ALONE} at most)`}
§7Targets: §f${on.join(", ") || "§cnone"}
§7Interceptions: §f${b.kills ?? 0}${jammed(b) ? "\n\n§bJammed by an EMP" : b.n ? b.hold ? "\n\n§cFire blocked" : lockName(b) ? `

§6Aiming at: §f${lockName(b)}` : "\n\n§aOn standby, automatic fire" : "\n\n§cNeeds reloading"}` : `§7Intercepteurs : ${b.n ? "§a" : "§c"}${b.n} §8/ ${FULL.dca}\n§7Portée : §f${reachOf(b)} blocs ${linked(b) ? "§a(radar relié)" : `§6(sans radar, ${ALONE} au plus)`}\n§7Cibles : §f${on.join(", ") || "§caucune"}\n§7Interceptions : §f${b.kills ?? 0}${jammed(b) ? "\n\n§bBrouillée par une IEM" : b.n ? b.hold ? "\n\n§cTir bloqué" : lockName(b) ? `\n\n§6Vise : §f${lockName(b)}` : "\n\n§aEn veille, tir automatique" : "\n\n§cÀ recharger"}`));
  const acts = [], put = (t, i, f) => { form.button(t, icon(i)); acts.push(f); };
  put((EN ? `Reload
§8${illimite(p) ? "unlimited" : have} interceptor${have > 1 ? "s" : ""} in stock` : `Recharger\n§8${illimite(p) ? "infini" : have} intercepteur${have > 1 ? "s" : ""} en stock`), SAM, () => { const n = Math.min(room, have); if (n > 0) { if (!illimite(p)) takeAmmo(p, SAM, n); b.n += n; charge(b, b.n - n); } else own(p, "etabli_erreur"); save(); return dcaMenu(p, b); });
  put((EN ? `Fire: ${b.hold ? "§4blocked" : "§2automatic"}` : `Tir : ${b.hold ? "§4bloqué" : "§2automatique"}`), "arsenal:dca", () => { b.hold = !b.hold; save(); own(p, "menu_onglet"); return dcaMenu(p, b); });
  put((EN ? `Training: ${b.all ? "§2yes" : "§4no"}
§8also shoots at your own craft passing by, even if they are aimed elsewhere` : `Entraînement : ${b.all ? "§2oui" : "§4non"}\n§8tire aussi sur tes engins qui passent, même s'ils visent ailleurs`), "arsenal:m_explosif", () => { b.all = !b.all; save(); own(p, "menu_onglet"); return dcaMenu(p, b); });
  extras(p, b, put, () => dcaMenu(p, b));
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]();
}

// ===================== TIR ET VOL =====================
let flying = [], serial = 0;
/** dir : orientation donnée dès l'apparition, pour que l'engin ne pivote pas au départ */
const visual = (dim, type, pos, v, dir, cap) => { const e = quiet(() => dim.spawnEntity(type, pos)); if (e) { if (dir) viser(e, dir, cap); live.add(e.id); if (v !== undefined) quiet(() => e.setProperty("arsenal:missile", v)); } return e; };
const drop = (e) => { if (e) { live.delete(e.id); quiet(() => e.remove()); } };
const tell = (dim, pos, r, f) => { for (const o of gens()) if (o.dimension.id === dim.id && flat(o.location, pos) < r) f(o, flat(o.location, pos)); };
export function launch(b, p, delay) {
  const v = b.m, M = MISSILES[v], dim = monde(b.d);
  if (!v || b.busy || !Number.isFinite(b.cx) || !Number.isFinite(b.cz)) return;
  if (treve()) { quiet(() => p.isValid && hud(p, (EN ? "§6Preparation: firing is blocked until the battle starts" : "§6Préparation : les tirs sont bloqués jusqu'au début de la bataille"), 60)); return; }
  if (bloque(b.o, famille(v), p)) return; if (!b.faux) consommer(b.o);
  const wait = loading(b);
  if (wait) { delay += wait; quiet(() => p.isValid && hud(p, (EN ? "§6Loading, launch right after" : "§6Chargement en cours, mise à feu juste après"), 50)); }
  const nk = !!b.nk && nuclear(), eye = !!b.eye;
  if (b.g) delay = Math.max(delay, camion(b) ? 116 : 72);
  b.last = v; b.busy = true; b.go = v; b.gk = b.nk ? 1 : 0; b.m = 0; b.eye = false; b.nk = 0; save();
  const vise = b.vise, tra = b.tra, og = b.og, faux = b.faux ? 1 : 0; b.vise = b.tra = b.og = undefined; b.faux = 0;
  if (!faux) { tir.suite(b.o, v, b.d, b.cx, b.cz); tir.objectif(b.o); } const oid = b.o, cm = fit(p, b.cm ?? 0), still = () => bases.includes(b) && (!blockAt(b) || KINDS[blockAt(b)?.typeId ?? ""] === "lm");
  if (delay >= 100) { for (let k = Math.floor(delay / 20); k > 3; k--) system.runTimeout(() => { if (still()) { sound(dim, "klaxon", top(b), 2.4, 0.85); quiet(() => p.isValid && hud(p, (EN ? `§6Launch in ${k}...` : `§6Mise à feu dans ${k}...`), 18)); } }, delay - k * 20); }
  for (let k = 0; k < 3; k++) system.runTimeout(() => { if (!still()) return; sound(dim, "klaxon", top(b), 3, 0.95); quiet(() => p.isValid && hud(p, (EN ? `§cLaunch in ${3 - k}...` : `§cMise à feu dans ${3 - k}...`), 18)); }, delay - 60 + k * 20);
  const route = { x: b.cx + 0.5, y: 0, z: b.cz + 0.5 }, lane = corridor(dim, top(b), route); // le terrain sous la trajectoire se charge pendant le compte à rebours
  preparer(b, dim, delay, still); if (!b.g) system.runTimeout(() => { if (still()) gronder(dim, top(b, 0.5), M); }, Math.max(1, delay - 12));
  const gap = (b.exact ? 0 : M.gap) + cfg(b, "ecart"), to = { x: b.cx + 0.5 + Math.round(rnd(gap * 2)), y: b.cy, z: b.cz + 0.5 + Math.round(rnd(gap * 2)) };
  system.runTimeout(() => {
    b.busy = false; b.go = 0; b.shut = system.currentTick + 80;
    if (!still()) { quiet(() => p.isValid && hud(p, (EN ? "§cLaunch cancelled: the launcher is destroyed" : "§cTir annulé : la rampe est détruite"), 60)); leave({ lane }, 1); return; }
    save();
    lacher(b, dim, M);
    const s = partOf(b);
    setPart(s, "missile", 0); setPart(s, "etat", 3);
    const from = bouche(b), foot = top(b, 0.5);
    system.runTimeout(() => { setPart(partOf(b), "etat", 0); if (duo(b)) setPart(partOf(b), "caps", b.r2 ? 2 : b.m ? 1 : 0); }, 76); // le mât revient
    if (duo(b) && b.r2) { b.r2 = 0; b.m = v; save(); }
    const dist = flat(to, from);
    flying.push({ v, M, dim, owner: p, oid, on: quiet(() => p.name) ?? "", to, from, pos: from, vel: { x: 0, y: 0.05, z: 0 }, dir: FACE, phase: "montee", age: 0, dist, speed: 0.05, k: cfg(b, "charge") / 100, fuse: cfg(b, "fusee"), lane, nk, entity: visual(dim, M.type ?? "arsenal:balistique", from, M.type ? undefined : v, FACE), area: undefined, chased: {}, known: {}, ...cm, vise, og, ...(faux ? { faux: true, blank: true, vise: undefined } : {}) });
    const shot = flying[flying.length - 1], FO = b.lot ? fortOf(b) : undefined; if (og) shot.k *= 1.5; if (FO?.carte?.ogives) shot.k *= 1.15; if (FO?.carte?.leurre) shot.net_ = true; profil(shot, b); plan(shot, v === 11 || v === 13 || v === 17 || v === 21 ? 2 : v === 25 ? 4 : tra ?? cfg(b, "arc")); openArea(shot); if (eye) ride(p, shot);
    if (faux) for (const s of [-1, 1]) system.runTimeout(() => { const o = { ...shot, to: { x: to.x + s * 9 + rnd(4), y: undefined, z: to.z - s * 7 + rnd(4) }, pos: from, u: undefined, dir: FACE, vel: { x: 0, y: 0.05, z: 0 }, phase: "montee", age: 0, speed: 0.05, lane: undefined, area: undefined, chased: {}, known: {}, tirs: undefined, ignore: undefined, tp: undefined, gel: undefined, side: s, entity: visual(dim, M.type ?? "arsenal:balistique", from, M.type ? undefined : v, FACE) }; plan(o, [1, 2, 4][1 + s]); flying.push(o); openArea(o); report(dim, foot, "missile_depart", "missile_loin", 1.2, 260); }, 14 + s * 6); // trois leurres par rampe
    if (b.left > 0) { b.left--; system.runTimeout(() => { if (!still() || b.m || !restock(b, M.id, 1)) return; b.m = v; save(); setVisual(b, v); charge(b); system.runTimeout(() => { if (still()) launch(b, p, 60); }, 74); }, 110); }
    quiet(() => p.isValid && hud(p, (EN ? `${M.c}${M.n} §7on its way, impact in about §f${Math.round(flight(dist, M, b) / 20)} s` : `${M.c}${M.n} §7en route, impact dans environ §f${Math.round(flight(dist, M, b) / 20)} s`), 80));
  }, delay);
}
/** Zones chargées à distance, partagées entre les missiles d'une même salve */
let areas = [];
function openArea(m) {
  const r = m.r ?? (m.M.t === 4 || m.nk ? 48 : (m.v === 13 || m.v === 17 || m.v === 20 || m.v === 21) && !m.plane ? 40 : 32), x = Math.floor(m.to.x), z = Math.floor(m.to.z);
  let a = areas.find((o) => o.d === m.dim.id && o.r >= r && Math.abs(o.x - x) < 14 && Math.abs(o.z - z) < 14);
  if (!a) {
    a = { id: "ars_" + serial++, d: m.dim.id, x, z, r, users: 0 }; areas.push(a);
    const id = a.id;
    quiet(() => { world.tickingAreaManager.createTickingArea(id, { dimension: m.dim, from: { x: x - r, y: 0, z: z - r }, to: { x: x + r, y: 0, z: z + r } }).catch((e) => noter(e)); });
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
  const how = advance(m, m.M.type ?? "arsenal:balistique", m.M.type ? undefined : m.v);
  if (m.spectre && remains(m) < 95) { fx(m.dim, "etincelles_iem", m.pos, { direction: { x: 0, y: 1, z: 0 } }); drop(m.entity); closeArea(m, 1); leave(m, 1); return false; } // un écho seulement : il s'efface avant d'arriver
  if (!m.warned && ticks(m) < (m.M.furtif ? (m.M.sirene ? 64 : 34) : 150)) { m.warned = true; alarm(m); }
  wail(m);
  if (how === "loin") return true;
  if (m.to.y === undefined && m.age % 5 === 0 && ready(m)) { m.to.y = (quiet(() => m.dim.getTopmostBlock({ x: Math.floor(m.to.x), z: Math.floor(m.to.z) })?.location.y) ?? 64) + 1; }
  const left = remains(m), high = m.pos.y - (m.to.y ?? m.ty);
  if (!m.spectre) { if (allume(m)) trail(m); else for (let i = 0; i < 2; i++) fx(m.dim, "souffle", add(m.pos, { x: rnd(1.4), y: -2.4 - Math.random() * 2, z: rnd(1.4) }), { direction: { x: rnd(1), y: -0.4, z: rnd(1) } }); } nuage(m); roar(m);
  if (m.M.hs && tend(m)) return false;
  if (m.v > 13 && tendreLourd(m)) return false;
  if (!m.M.hs && !m.dive && m.u > 0.5 && left < 230) { m.dive = true; report(m.dim, m.pos, m.M.fast ? "hypersonique" : "missile_arrive", "missile_arrive", 1.4, 190); }
  if (m.u > 0.55 && high < 82 && left < 105 && m.v === 10) { burst(m); return false; }
  if (m.u > 0.55 && high < 34 && left < 48 && m.v === 4) { drop(m.entity); split(m); closeArea(m, 260); leave(m, 260); return false; }
  if (how === "arrive" && !blocked(m) && ready(m)) lacher_(m);
  const hit = blocked(m), air = !hit && m.fuse === 1 && m.u > 0.6 && left < 60 && dessous(m, 11);
  if (!hit && !air && (how !== "arrive" || m.libre)) { if (!m.libre || !perdu(m)) return true; drop(m.entity); closeArea(m, 1); leave(m, 1); return false; } // tombé dans le vide
  if (how === "arrive" && !ready(m)) { m.lost = true; drop(m.entity); quiet(() => m.owner?.isValid && hud(m.owner, (EN ? "§cMissile lost: area unreachable" : "§cMissile perdu : zone inaccessible"), 80)); closeArea(m, 1); leave(m, 1); return false; }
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
  const left = len(sub(m.to, m.pos)), hit = quiet(() => rayBloc(m.dim, m.pos, m.dir, { maxDistance: m.speed, includePassableBlocks: false, includeLiquidBlocks: !!m.libre }));
  if (hit) { drop(m.entity); strikeAt(m, add(add(hit.block.location, hit.faceLocation), mul(m.dir, -0.4))); closeArea(m, 340); return false; }
  m.pos = add(m.pos, m.vel); if (m.libre || left <= m.speed) { m.libre = (m.libre ?? 0) + 1; plonger(m); if (perdu(m)) { drop(m.entity); closeArea(m, 1); return false; } } trail(m, 0.6); follow(m); // rien au point prévu : elle continue jusqu'au sol
  return true;
}
function trail(m, gros = 1) {
  const back = mul(norm(m.vel), -1);
  const q = m.M?.type ? tuyere(m) : 1.8; fx(m.dim, "flamme_missile", add(m.pos, mul(back, q)), { direction: back }); fx(m.dim, "lueur", add(m.pos, mul(back, q + 0.3)), { taille: m.age < 40 ? 3.4 : 2.4 });
  if (m.age % 2 === 0) trainer(m, "trainee", 5, 1, false, gros);
}
/** Alerte de base pour ceux qui sont sous la cible, même sans radar */
function alarm(m) {
  for (let k = 0; k < 9; k++) system.runTimeout(() => { if (!flying.includes(m) || m.phase === "crash") return; const s = Math.max(0, Math.round(ticks(m) / 20)); tell(m.dim, m.to, 130, (o, d) => { if (!(/** @type {any} */ (state(o)).radarOn) && !(jeu.b && terre(o))) hud(o, (EN ? `§4§lMISSILE ALERT §r§c${s} s §8- §f${Math.round(flat(o.location, m.to))} m${d < 40 ? " §c§lTAKE COVER" : ""}` : `§4§lALERTE MISSILE §r§c${s} s §8- §f${Math.round(flat(o.location, m.to))} m${d < 40 ? " §c§lÀ COUVERT" : ""}`), 21); }); }, k * 20);
}

// ===================== IMPACTS =====================
const boom = (m, at, power, radius, dmg, size, fire = false) => { const k = m.k ?? 1; explode(m.dim, at, { power: Math.min(18, power * k), radius: radius * k, dmg: dmg * k, fire, size: size * Math.sqrt(k), snd: "explosion" }, m.owner); };
const ground = (m, x, z, y) => { const h = quiet(() => rayBloc(m.dim, { x, y: y + 14, z }, { x: 0, y: -1, z: 0 }, { maxDistance: 80, includePassableBlocks: false })); return h ? { x, y: h.block.location.y + 1, z } : undefined; };
/** Ogive à têtes multiples : cinq missiles indépendants, que la DCA doit traiter un par un */
function burst(m) {
  m.burst = true;
  report(m.dim, m.pos, "explosion_grenade", "explosion_loin", 1.4, 260); fx(m.dim, "exp_flash", m.pos, { taille: 2.4 }); fx(m.dim, "exp_fumee", m.pos, { taille: 0.8 });
  drop(m.entity);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + rnd(0.5), r = i ? 11 + Math.random() * 7 : 0, x = m.to.x + Math.cos(a) * r, z = m.to.z + Math.sin(a) * r, h = m.to.y ?? m.ty ?? m.pos.y - 60, g = ground(m, x, z, h), to = g ?? { x, y: h, z }, dir = norm(sub(to, m.pos));
    const o = { ...m, warhead: true, lane: undefined, k: 0.72 * (m.k ?? 1), speed: Math.max(1.8, m.speed), to, dir, vel: mul(dir, m.speed), entity: visual(m.dim, "arsenal:balistique", m.pos, 1, dir), chased: {}, tirs: {}, known: { ...m.known }, area: undefined, mute: true, age: 1 };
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
  if (m.v > 13 && choquer(m, at)) return;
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
  tell(m.dim, at, 60, (o) => { quiet(() => o.camera.fade({ fadeColor: { red: 0.6, green: 0.85, blue: 1 }, fadeTime: { fadeInTime: 0.03, holdTime: 0.1, fadeOutTime: 0.9 } })); hud(o, (EN ? "§bELECTROMAGNETIC PULSE §8- batteries offline" : "§bIMPULSION ÉLECTROMAGNÉTIQUE §8- batteries hors service"), 80); });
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
/** Radiations d'une bombe nucléaire autour d'un point, de 0 à 70 */
export const retombees = (dim, q) => { let n = 0; for (const z of fallout) if (z.dim.id === dim.id) n = Math.max(n, 70 * Math.max(0, 1 - Math.hypot(z.at.x - q.x, z.at.z - q.z) / 60)); return n; };
function radiation(now) {
  fallout = fallout.filter((z) => z.end > now);
  for (const z of fallout) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 26;
    fx(z.dim, "radiation", add(z.at, { x: Math.cos(a) * r, y: 2 + Math.random() * 6, z: Math.sin(a) * r }));
    if (now % 20) continue;
    for (const e of quiet(() => z.dim.getEntities({ location: z.at, maxDistance: 28, excludeTypes: IGNORE })) ?? []) quiet(() => {
      if (maskOn(e)) { if (now % 40 === 0) wear(e, "Head", worn(e, "Head"), 1); return; }
      e.applyDamage(1, { cause: EntityDamageCause.magic }); e.addEffect("weakness", 60, { showParticles: false });
      if (e.typeId === "minecraft:player") { const p = /** @type {any} */ (e); own(p, "geiger", 0.7); hud(p, (EN ? "§eRADIATION §8- leave the area or put on a mask" : "§eRADIATIONS §8- quitte la zone ou mets un masque"), 21); }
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
const target = (b, from, m) => !(m.obus && !m.gros) && m.dim.id === b.d && hostile(b, m) && (m.chased[key(b)] ?? 0) < 3 && !(b.lot && ((m.tirs?.[b.lot] ?? 0) >= (m.v === 13 && !m.plane ? 9 : m.plane && m.plane !== "drone" ? 5 : 3) || m.ignore?.has(b.lot))) && !hidden(m) && !discret(m, b)
  && cfg(b, sort(m)) && (sort(m) === "missile" || b.n > cfg(b, "reserve")) && inSector(b, m.pos) && (m.phase === "vol" || m.phase === "chute") && m.pos.y > b.y + cfg(b, "alt")
  && len(sub(m.pos, from)) < reachOf(b) * (m.ecm && !commanded(b) ? 0.6 : 1);
const key = (b) => `${b.x},${b.y},${b.z}`;
const FLYERS = ["minecraft:phantom", "minecraft:ghast", "minecraft:vex", "minecraft:blaze", "minecraft:wither", "minecraft:ender_dragon"];
/** @type {Map<any, any>} */
let lastOrders = new Map();
/** Cible attribuée à chaque batterie */
/** @type {Map<any, any>} */
const locks = new Map();
export const lockName = (b) => { const m = locks.get(b); return m && flying.includes(m) ? (m.plane ? m.M.n : (EN ? m.M.n : "Missile ") + (EN ? " missile" : m.M.n.toLowerCase())) : ""; };
/** Danger : 3 nucléaire, 2 grosse charge, 1 le reste */
const danger = (m) => (m.v === 13 && !m.plane ? 5 : m.M.hs ? 4 : m.v === 8 && !m.plane ? 3 : (m.v === 9 || (m.v === 17 || m.v === 20 || m.v === 21) && !m.warhead) && !m.plane ? 3 : m.rocket || m.faux && m.warhead ? 1 : m.v === 7 || m.v > 13 || m.M.heavy ? 2 : 1);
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
export const channels = (b) => [6, 3, 2][level()] + (energie(b) === 1 ? 1 : 0) + (netOf(b)?.hub && netOf(b).radar ? 1 : 0) + (b.lot && defcon(fortOf(b)) <= 2 ? 1 : 0);
export const interceptors = () => sams;
/** Chance de coup au but : type d'engin, liaison, distance, vitesse, brouillage, difficulté */
export function odds(b, m, far = flat(m.pos, b)) {
  const L = level(), wired = !!commanded(b), net = linked(b);
  if (m.v === 13 && !m.plane) return net ? 0.9 : 0;
  const g = b.lot && gene(fortOf(b)) ? 0.75 : 1; // station de brouillage tenue par un ennemi
  if (m.M.hs) return m.M.dca * [2.4, 1.2, 0.8][L] * g;
  const base = m.M.dca + (net ? 0.12 : 0) + (wired ? 0.06 : 0), quick = Math.max(0, len(m.vel) - 2) * 0.09, long = Math.max(0, far / reachOf(b) - 0.55) * 0.35;
  return Math.max(0.05, Math.min(0.95, (base - (L ? quick + long : 0)) * [1.3, 0.95, 0.75][L] * (m.ecm ? (wired ? 0.85 : 0.5) : 1) * g));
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
    const dim = monde(b.d), net = linked(b), m = orders.get(b), O = orders_.get(b), goal = m && (O ? (m.phase === "vol" || m.phase === "chute") && m.dim.id === b.d && len(sub(m.pos, from)) < reachOf(b) : target(b, from, m)) ? m : undefined;
    let mob;
    if (!m && b.air) {
      if (now % 10 === 0) prey.set(b, (jeu.b ? [] : quiet(() => dim.getEntities({ location: from, maxDistance: 110, families: [dim.id === "minecraft:the_end" ? "dragon" : "monster"] })) ?? []).filter((e) => FLYERS.includes(e.typeId)).find((e) => e.location.y > b.y + 3 && !sams.some((s) => s.mob?.id === e.id) && ![...prey].some(([o, x]) => o !== b && x?.id === e.id) && !quiet(() => rayBloc(dim, from, norm(sub(e.location, from)), { maxDistance: Math.max(1, len(sub(e.location, from)) - 2), includePassableBlocks: false }))));
      mob = prey.get(b);
      if (mob && (!mob.isValid || sams.some((s) => s.mob?.id === mob.id))) { prey.delete(b); mob = undefined; }
    } else prey.delete(b);
    const spot = goal ? goal.pos : m ? ahead(b, m) : mob ? quiet(() => mob.location) : undefined;
    if (!spot) { idle(b); continue; }
    const locked = aim(b, spot); // la tourelle s'oriente d'abord, et ne tire qu'une fois pointée
    if (!locked || (!goal && !mob) || now < (wait.get(b) ?? 0) || guiding(b) >= channels(b)) continue;
    if (goal && !O && (firing.get(goal) ?? 0) >= (b.fc ? 4 : Math.max(danger(goal), cfg(b, "parc"), pair(ready.length)) + (rush(goal) < 1.6 ? 1 : 0))) continue; // déjà assez d'intercepteurs en route
    if (goal) { goal.chased[key(b)] = (goal.chased[key(b)] ?? 0) + 1; if (b.lot) { goal.tirs ??= {}; goal.tirs[b.lot] = (goal.tirs[b.lot] ?? 0) + 1; } firing.set(goal, (firing.get(goal) ?? 0) + 1); if (!O) locks.delete(b); else if (--O.n <= 0) orders_.delete(b); fired(goal); if (!goal.rwr) { goal.rwr = true; quiet(() => goal.owner?.isValid && goal.oid !== b.o && hud(goal.owner, (EN ? `§4§lDETECTED §r§cAn air defense is firing at your ${goal.plane ? goal.M.n.toLowerCase() : "missile"}` : `§4§lDÉTECTÉ §r§cUne DCA tire sur ton ${goal.plane ? goal.M.n.toLowerCase() : "missile"}`), 50)); } }
    b.n--; wait.set(b, now + (goal ? Math.round([12, 21, 46][cfg(b, "cadence")] * (b.lot && defcon(fortOf(b)) <= 2 ? 0.75 : 1)) : 50)); save();
    const dir = aimDir(b);
    kick(b);
    report(dim, from, "dca_tir", "roquette_loin", 1.6, 240);
    // chaque intercepteur sort de son tube, crache derrière lui, et son moteur prend deux mètres plus loin
    const q = Math.max(0, Math.min(7, (partOf(b)?.v.tubes ?? 1))), droite = norm({ x: -dir.z, y: 0, z: dir.x }), haut = { x: -dir.y * -droite.z, y: Math.hypot(dir.x, dir.z), z: -dir.y * droite.x }, deca = add(mul(droite, [0.52, 1.03, 0.52, 1.03, -1.03, -0.52, -1.03, -0.52][q]), mul(haut, q % 4 > 1 ? 0.3 : -0.1)), nez = add(add(from, mul(dir, 1.7)), deca), dos = add(add(from, mul(dir, -1.7)), deca);
    for (let i = 0; i < 8; i++) fx(dim, "purge", dos, { direction: { x: -dir.x + rnd(0.3), y: -dir.y + rnd(0.2), z: -dir.z + rnd(0.3) } });
    for (let i = 0; i < 9; i++) fx(dim, "lancement", dos, { direction: { x: -dir.x + rnd(0.7), y: -dir.y * 0.8, z: -dir.z + rnd(0.7) } });
    fx(dim, "gerbe_feu", dos, { direction: mul(dir, -1) }); fx(dim, "opercule", nez, { direction: dir }); fx(dim, "opercule", nez, { direction: dir }); fx(dim, "souffle", nez, { direction: dir });
    for (let k = 1; k < 8; k++) system.runTimeout(() => fx(dim, "fumee_canon", nez, { direction: { x: 0, y: 1, z: 0 } }), k * 5);
    tell(dim, from, 14, (o, d) => shake(o, 0.5 * (1 - d / 16), 0.4, "positional"));
    sams.push({ main: !!O, far: goal ? flat(goal.pos, b) : 0, b, net, dim, m: goal, mob, pos: nez, dir, vel: mul(dir, 0.6), speed: 0.6, age: 0, entity: visual(dim, "arsenal:missile_vol", nez, undefined, dir) });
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
function aide(b) { const F = fortOf(b); return F ? (F.carte?.viseur ? 1.12 : 1) * (1 + 0.05 * poste(F, 2)) * (marche(F, SALLE) ? 1 : 0.7) * (infecte(F, "dca") ? 0.5 : 1) : 1; }
function stepSam(s) {
  if (s.m && !s.lure && s.m.flares > 0 && !s.seen && len(sub(s.m.pos, s.pos)) < 46) {
    s.seen = true; s.m.flares--; flare(s.m);
    if (Math.random() < 0.72) { s.lure = { pos: s.m.pos, vel: { x: s.m.vel.x * 0.3 + rnd(0.4), y: -0.25, z: s.m.vel.z * 0.3 + rnd(0.4) } }; tell(s.dim, s.m.to, 160, (o) => hud(o, (EN ? "§6Interceptor decoyed!" : "§6Intercepteur leurré !"), 40)); }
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
  if (s.age === 3) { s.speed = 1.9; fx(s.dim, "exp_flash", s.pos, { taille: 1.4 }); sound(s.dim, "roquette", s.pos, 2.2, 1.3); const c = norm({ x: -s.dir.z, y: 0, z: s.dir.x }); for (let i = 0; i < 9; i++) { const t = i * 0.698; fx(s.dim, "souffle", s.pos, { direction: { x: c.x * Math.cos(t), y: Math.sin(t), z: c.z * Math.cos(t) } }); } } // le moteur prend
  s.speed = s.age < 3 ? 0.6 : Math.min(6.4, s.speed + 0.26);
  const lead = s.m ? add(at, mul(s.m.vel, Math.min(20, len(sub(at, s.pos)) / s.speed))) : at, want = norm(sub(lead, s.pos)), k = s.age < 3 ? 0.02 : Math.min(0.4, 0.08 + (s.age - 3) * 0.045);
  s.dir = norm(add(mul(s.dir, 1 - k), mul(want, k))); s.vel = mul(s.dir, s.speed); s.pos = add(s.pos, s.vel);
  if (s.age > 2) { fx(s.dim, "flamme", s.pos, { direction: mul(s.dir, -1) }); if (s.age < 40) fx(s.dim, "lueur", sub(s.pos, s.dir), { taille: 1.4 }); if (s.age % 2 === 0) trainer(s, "trainee_fine", 5, 0.6); }
  follow(s);
  if (len(sub(at, s.pos)) > s.speed + 1.8) return true;
  drop(s.entity); achever(s, "trainee_fine", 0.6);
  if (s.mob) { report(s.dim, at, "interception", "interception_loin", 1.2, 260); fx(s.dim, "exp_boule", at, { taille: 0.9 }); quiet(() => s.mob.applyDamage(60, { cause: EntityDamageCause.entityExplosion })); return false; }
  if (s.m.v === 13 && !s.m.plane ? cracked(s.m, s.b, s.net) : Math.random() < odds(s.b, s.m, s.far) * (s.b.lot ? (s.main ? GUERRE.main : GUERRE.auto) : 1) * (s.b.lot ? aide(s.b) * (s.main ? 1 : gardeBase(s.b)) : 1)) { if (s.b.lot && (s.main || (dessein({ lieu: 2, ...jeu.b?.eq.find((/** @type {any} */ q) => q.fort === s.b.lot) }) === 1 && Math.random() < 0.85))) remonterTir({ id: s.b.lot }, s.m);
    report(s.dim, at, "interception", "interception_loin", 1.5, 420); fx(s.dim, "exp_flash", at, { taille: 3 });
    shoot(s.m, "dca"); s.b.kills = (s.b.kills ?? 0) + 1; save();
    tell(s.dim, s.m.to, 130, (o) => { hud(o, s.m.plane ? (EN ? `§a${s.m.M.n} shot down by the air defense!` : `§a${s.m.M.n} abattu par la DCA !`) : (EN ? `§a${s.m.M.n.toLowerCase()} missile intercepted!` : `§aMissile ${s.m.M.n.toLowerCase()} intercepté !`), 80); own(o, "elimine"); });
  } else { missed(s.m); report(s.dim, at, "interception", "interception_loin", 1.1, 300); fx(s.dim, "exp_boule", at, { taille: 1 }); tell(s.dim, s.m.to, 130, (o) => hud(o, s.m.v === 13 ? (EN ? `§6Hit ${s.m.cracks?.size ?? 0} / 3 §8- three linked air defenses are needed` : `§6Touché ${s.m.cracks?.size ?? 0} / 3 §8- trois DCA reliées sont nécessaires`) : (EN ? "§cInterception missed" : "§cInterception ratée"), 30)); }
  return false;
}

// ===================== DÉSIGNATEUR =====================
/** Jumelles en main : frapper marque la cible, s'accroupir change le zoom */
world.afterEvents.playerSwingStart.subscribe(({ player: p, swingSource }) => { const s = /** @type {any} */ (state(p)); if (s.bino && String(swingSource) !== "UseItem") marquerCible(p); });
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId === MARKER) marquerCible(p); });
const LONGUE = 900, PAS_VUE = 48;
let vise = 0;
/** Premier bloc touché le long du regard, ou la distance où le terrain n'est plus chargé */
function regard(dim, eye, v, de, a) {
  for (let s = de; s < a; s += 16) {
    const w = add(eye, mul(v, s)); if (w.y < -64 || w.y > 320) return { ciel: true };
    const n = Math.min(16.2, a - s + 0.2), b = add(w, mul(v, n));
    if (!quiet(() => dim.getBlock({ x: Math.floor(w.x), y: 64, z: Math.floor(w.z) })) || !quiet(() => dim.getBlock({ x: Math.floor(b.x), y: 64, z: Math.floor(b.z) }))) return { bord: s };
    const hit = quiet(() => rayBloc(dim, w, v, { maxDistance: n, includePassableBlocks: false })); if (hit) return { hit };
  }
  return { ciel: true };
}
/** Le désignateur porte à 900 blocs : au-delà de ce que le jeu garde chargé, il charge la ligne de visée morceau par morceau */
function marquerCible(p) {
  const s = /** @type {any} */ (state(p)); if (system.currentTick < s.next || s.loin) return;
  s.next = system.currentTick + 10;
  const eye = p.getHeadLocation(), v = p.getViewDirection(), dim = p.dimension, r = regard(dim, eye, v, 0, LONGUE);
  if (r.hit) return noterCible(p, eye, v, r.hit);
  if (r.ciel || r.bord === undefined || v.y > -0.004) { own(p, "etabli_erreur"); hud(p, (EN ? "§cAim at the ground or a building §8- the designator reaches 900 blocks" : "§cVise le sol ou un bâtiment §8- le désignateur porte à 900 blocs"), 50); return; }
  s.loin = true; let de = r.bord, t = 0, id = ""; const fin = () => { if (id) quiet(() => world.tickingAreaManager.removeTickingArea(id)); s.loin = false; };
  const ouvrir = () => {
    if (id) quiet(() => world.tickingAreaManager.removeTickingArea(id)); id = "ars_vue_" + (vise = (vise + 1) % 1000); t = 0;
    const a = add(eye, mul(v, de)), b = add(eye, mul(v, Math.min(LONGUE, de + PAS_VUE))), zone = { dimension: dim, from: { x: Math.floor(Math.min(a.x, b.x)) - 2, y: 0, z: Math.floor(Math.min(a.z, b.z)) - 2 }, to: { x: Math.floor(Math.max(a.x, b.x)) + 2, y: 0, z: Math.floor(Math.max(a.z, b.z)) + 2 } };
    quiet(() => { world.tickingAreaManager.createTickingArea(id, zone).catch((e) => noter(e)); });
  };
  const suite = () => {
    if (!p.isValid) return fin(); if (de >= LONGUE || eye.y + v.y * de < -64) { fin(); own(p, "etabli_erreur"); return hud(p, (EN ? "§cNothing within 900 blocks in this direction" : "§cRien à moins de 900 blocs dans cette direction"), 50); }
    const q = regard(dim, eye, v, de, Math.min(LONGUE, de + PAS_VUE));
    if (q.hit) { fin(); return noterCible(p, eye, v, q.hit); }
    if (q.bord !== undefined && q.bord >= de + 16) { de = q.bord; ouvrir(); } else if (q.bord !== undefined) { if (++t > 30) { fin(); own(p, "etabli_erreur"); return hud(p, (EN ? "§cTerrain too slow to load §8- move a little closer" : "§cTerrain trop lent à charger §8- rapproche-toi un peu"), 60); } } else { de += PAS_VUE; ouvrir(); }
    if (t % 3 === 0) { hud(p, (EN ? `§eMeasuring… §f${Math.round(de)} m` : `§eMesure en cours… §f${Math.round(de)} m`), 12); own(p, "bip", 0.35, 1.5); } system.runTimeout(suite, 4);
  };
  ouvrir(); system.runTimeout(suite, 4);
}
/** La cible est retenue : un trait laser, un repère au sol, et le menu de frappe si on est accroupi */
function noterCible(p, eye, v, hit) {
  const l = hit.block.location, at = add(l, hit.faceLocation), d = len(sub(at, eye)), dim = p.dimension;
  if (d < 8 && bases.some((b) => b.d === dim.id && Math.max(Math.abs(b.x - l.x), Math.abs(b.z - l.z)) <= 1 && Math.abs(b.y - l.y) <= 3)) return; // clic sur une batterie : on lui transmet la cible
  p.setDynamicProperty("arsenal:cible", JSON.stringify({ d: dim.id, x: l.x, y: l.y + 1, z: l.z }));
  const cote = norm({ x: -v.z, y: 0, z: v.x }), o = add(add(eye, mul(v, 0.9)), add(mul(cote, 0.22), { x: 0, y: -0.2, z: 0 })), u = sub(at, o), L = Math.min(len(u), 120), dir = norm(u);
  fx(dim, "laser", add(o, mul(dir, L / 2)), { direction: dir, demi: L / 2, epais: 0.012, duree: 0.45 });
  for (let i = 0; i < 16; i++) system.runTimeout(() => fx(dim, "voyant", add(at, { x: 0, y: 0.2, z: 0 })), i * 3);
  for (let i = 0; i < 4; i++) system.runTimeout(() => fx(dim, "laser", add(at, { x: 0, y: 9, z: 0 }), { direction: { x: 0, y: 1, z: 0 }, demi: 9, epais: 0.05, duree: 0.5 }), i * 9);
  own(p, "verrou"); hud(p, (EN ? `§aTarget saved: §f${l.x} ${l.y + 1} ${l.z} §8(${Math.round(d)} m) - sneak: strike` : `§aCible enregistrée : §f${l.x} ${l.y + 1} ${l.z} §8(${Math.round(d)} m) - accroupi : frapper`), 80);
  if (p.isSneaking) system.runTimeout(() => quick(p, { cx: l.x, cy: l.y + 1, cz: l.z, exact: true }).catch(() => { state(p).menu = 0; }), 6);
}
/** Désignateur accroupi : tout ce qui peut frapper ce point, en un clic */
async function quick(p, t) {
  const d = p.dimension.id, at = { x: t.cx, z: t.cz }, free = (b) => chef(p, b.o) && b.d === d && !b.busy && !jammed(b);
  const lms = bases.filter((b) => b.k === "lm" && b.m && free(b) && flat(at, b) <= rangeOf(b)).sort((a, b) => flat(at, a) - flat(at, b)), lrms = bases.filter((b) => b.k === "lrm" && b.n && free(b) && flat(at, b) >= 35 && flat(at, b) <= 900);
  const form = new ActionFormData().title((EN ? "Strike this point" : "Frapper ce point")).body((EN ? `§7Target: §f${t.cx} ${t.cy} ${t.cz} §8(${Math.round(flat(at, p.location))} blocks from you)` : `§7Cible : §f${t.cx} ${t.cy} ${t.cz} §8(${Math.round(flat(at, p.location))} blocs de toi)`)), acts = [], put = (n, i, f) => { form.button(n, icon("arsenal:" + i)); acts.push(f); };
  const aimed = (b) => Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz, exact: true });
  if (lms.length) put((EN ? `§4One missile
§8${MISSILES[lms[0].m].n}, the closest launcher` : `§4Un missile\n§8${MISSILES[lms[0].m].n}, la rampe la plus proche`), MISSILES[lms[0].m].id.slice(8), () => fire(p, aimed(lms[0])));
  if (lms.length > 1) put((EN ? `§4Salvo
§8${lms.length} missiles in range` : `§4Salve\n§8${lms.length} missiles à portée`), "m_fragment", async () => { if (await nukeOk(p, { cx: t.cx, cz: t.cz }, lms)) salvo(p, t, lms); });
  if (lrms.length) put((EN ? `§4Rockets
§8${lrms.length} rocket launchers in range` : `§4Roquettes\n§8${lrms.length} lance-roquettes à portée`), "roquette_sol", () => { for (const b of lrms) { b.left = 0; volley(p, aimed(b), Math.min(b.n, cfg(b, "nb"))); } });
  put((EN ? "Air strike\n§8plane, bomber, drones" : "Frappe aérienne\n§8avion, bombardier, drones"), "avion_attaque", () => airMenu(p, t));
  put((EN ? "Drone swarm" : "Nuée de drones"), "nuee_drones", () => swarmMenu(p, t));
  put((EN ? "Cancel\n§8the target stays saved" : "Annuler\n§8la cible reste enregistrée"), "designateur", () => {});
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
  for (const f of quiet(() => JSON.parse(lireMonde("arsenal:vols") ?? "[]")) ?? []) { // missiles en vol à la dernière sauvegarde
    const dim = quiet(() => monde(f.d)), M = MISSILES[f.v];
    if (!dim || !M) continue;
    const m = { ...f, M, dim, owner: undefined, pos: f.from, vel: FACE, dir: FACE, phase: "croisiere", age: 20, speed: 2, entity: undefined, area: undefined, chased: {}, known: {} };
    m.lane = corridor(dim, m.from, m.to); plan(m, f.arc ?? 1); flying.push(m); openArea(m);
  }
}, 1);
let kept = "[]";
/** Sauvegarde des missiles en vol, pour qu'ils arrivent même si le monde est fermé entre-temps */
function remember() {
  const txt = JSON.stringify(flying.filter((m) => !m.plane && !m.rocket && !m.warhead && !m.spectre && m.phase !== "crash").slice(0, 24).map((m) => ({ nk: m.nk, faux: m.faux, blank: m.blank, vise: m.vise, og: m.og, air: m.air, u: m.u, arc: m.arc, k: m.k, fuse: m.fuse, v: m.v, oid: m.oid, on: m.on, d: m.dim.id, to: m.to, from: m.from, dist: m.dist, flares: m.flares, ecm: m.ecm })));
  if (txt !== kept) { kept = txt; quiet(() => garderMonde("arsenal:vols", txt)); }
  snapshot();
}
boucle(() => {
  if (jeu.b?.pause) return; // pause de l'arbitre : tout reste suspendu en l'air
  const now = system.currentTick;
  flying = flying.filter((m) => { try { if (!Number.isFinite(m.pos.x + m.pos.y + m.pos.z)) { noter(new Error("position perdue"), "missile " + m.v); drop(m.entity); retirer(m); return false; } if (m.habite) return m.pas(); if (abrite(m)) { retirer(m); return false; } const down = m.phase === "crash" && !m.obus, on = down ? fall(m) : m.obus ? stepObus(m) : m.fpv ? stepFpv(m) : m.rocket ? stepRocket(m) : m.plane ? stepPlane(m) : stepMissile(m); if (on && m.entity && (down || m.plane)) follow(m); return on; } catch (e) { noter(e); drop(m.entity); closeArea(m, 1); return false; } });
  sams = sams.filter((s) => { try { return stepSam(s); } catch (e) { noter(e); drop(s.entity); return false; } });
  decoys = decoys.filter((o) => { try { return stepDecoy(o); } catch (e) { noter(e); return false; } });
  defend(now); record();
  if (now % 40 === 0) { remember(); topUp(); }
  if (fallout.length) radiation(now);
  if (now % 20 === 0) for (const b of [...bases]) {
    const k = blockAt(b);
    if (k && !KINDS[k.typeId]) { // socle détruit : ce qui était chargé explose
      lost(b); casser(b); bases = bases.filter((o) => o !== b); save(); unmount(b);
      const v = b.m || b.go;
      if (v || b.n) explode(k.dimension, top(b, 0.6), { power: v ? 5 : 3, radius: v ? 9 : 6, dmg: v ? 50 : 30, fire: true, size: v ? 1.6 : 1.1, snd: "explosion" }, undefined);
    } else if (k && now % 60 === 0 && jammed(b)) fx(k.dimension, "etincelles_iem", top(b), { direction: FACE });
  }
}, 1);
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg, blockComponentRegistry: blocks }) => {
  for (const [name, kind] of [...Object.keys(ART).map((k) => [k, "art"]), ["arsenal:centre", "cc"], ["arsenal:table_holo", "cc"], ["arsenal:camion_zircon", "lm"], ["arsenal:camion_lourd", "lm"], ["arsenal:camion_yars", "lm"], ["arsenal:camion_iskander", "lm"], ["arsenal:camion_conteneur", "lm"], ["arsenal:silo", "lm"], ["arsenal:lanceur", "lm"], ["arsenal:dca", "dca"], ["arsenal:radar", "radar"], ["arsenal:ciws", "ciws"], ["arsenal:lrm", "lrm"]]) blocks.registerCustomComponent(name, { onPlayerInteract({ player, block }) { if (player && system.currentTick >= state(player).menu) openBase(player, block, kind).catch(() => { state(player).menu = 0; }); } });
  reg.registerCommand({ name: "arsenal:kit_missiles", description: "Gives radar, batteries, air defense, aircraft and every missile / Donne radar, batteries, DCA, avions et tous les missiles", permissionLevel: CommandPermissionLevel.GameDirectors }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.run(() => { for (const [id, n] of [[RADAR, 1], ["arsenal:centre", 1], [CABLE, 64], [TABLET, 1], [LAUNCHER, 4], ["arsenal:camion_zircon", 1], ["arsenal:camion_lourd", 1], ["arsenal:camion_yars", 1], ["arsenal:camion_iskander", 1], ["arsenal:camion_conteneur", 1], ["arsenal:silo", 1], ["arsenal:avion_porteur", 4], [DCA, 2], ["arsenal:ciws", 2], ["arsenal:lrm", 1], ...Object.keys(ART).map((k) => [k, 1]), ["arsenal:obus_artillerie", 64], ["arsenal:roquette_sol", 48], ["arsenal:balle_lourde", 128], [SAM, 32], [MARKER, 1], ["arsenal:nuee_drones", 4], ["arsenal:leurres", 16], ["arsenal:brouilleur", 8], ...Object.values(PLANES).map((P) => [P.id, 4]), ...MISSILES.filter((M) => M).map((M) => [M.id, 8]), ["arsenal:masque", 1], ["arsenal:jumelles", 1]]) giveItem(p, id, n); });
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:nucleaire", description: "Allows or forbids the nuclear missile / Autorise ou interdit le missile nucléaire", permissionLevel: CommandPermissionLevel.GameDirectors, mandatoryParameters: [{ name: "actif", type: CustomCommandParamType.Boolean }] }, (_o, on) => {
    system.run(() => setWorld("nucleaire", on)); return { status: CustomCommandStatus.Success, message: (EN ? "Nuclear missile: " : "Missile nucléaire : ") + (on ? (EN ? "allowed" : "autorisé") : (EN ? "forbidden" : "interdit")) };
  });
});
