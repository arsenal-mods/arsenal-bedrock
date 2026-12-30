import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { ciblesTir } from "./campagne.js";
import { fiche } from "./pieces.js";
import { reperer } from "./artillerie.js";
import { world, system, EntityDamageCause, EntitySwingSource } from "@minecraft/server";
import { illimite } from "./main.js";
import { ActionFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, state, creative, countAmmo, takeAmmo, ask, destruction, souffler, held, follow, world_, IGNORE } from "./main.js";
import { CM, fit, MISSILES, bases, flying, addFlying, save, jammed, flat, top, launcherMenu, dcaMenu, salvo, nuclear, visual, drop, tell, openArea, closeArea, ready, ground, icon, impact, split } from "./missiles.js";
import { menuOf } from "./appui.js";
import { perdu, plonger, leave, ticks } from "./trajet.js";
import { extras, KIND, retours } from "./reglages.js";
import { askCoords, looked, recent, remember as recall, saved } from "./cibles.js";
import { FOE } from "./confort.js";
import { accueil } from "./menus.js";
import { LIEN, linkOf, membersOf, scrambled, netOf } from "./reseau.js";
import { avenge } from "./centre.js";
import { carrier, hidden, hot } from "./hyper.js";
import { openConsole } from "./console.js";
import { chef, compatriote, confrere, jeu, lies, treve } from "./equipes.js";
import { factionDe } from "./factions.js";
import { cameraMenu, toucheSonde } from "./cameras.js";
import { hostile } from "./hostile.js";
import { energie } from "./reacteur.js";
import { journalMenu, killed, seen } from "./journal.js";
import { strike as strikeDown, wounded, scatter } from "./epaves.js";
import { remonterVers } from "./ligne.js";
import { bloque } from "./partie.js";
const boucle = boucles("radar");

// ===================== RÉGLAGES =====================
export const SWARM = "arsenal:nuee_drones", RADAR = "arsenal:radar", TABLET = "arsenal:tablette";
const SOLO = 150, REACH = { missile: 1500, avion: 1000, drone: 450 }, LINK = 600;
/** Charges au choix : v = ogive (mêmes effets que les missiles) */
const LOADS$ = () => ({
  1: { n: "Explosive", d: (EN ? "Big crater" : "Gros cratère"), i: "m_explosif" }, 2: { n: (EN ? "Incendiary" : "Incendiaire"), d: (EN ? "Sets the whole area on fire" : "Met toute la zone en feu"), i: "m_incendiaire" }, 4: { n: (EN ? "Cluster bomb" : "À fragmentation"), d: (EN ? "Opens in flight above the target" : "S'ouvre en vol au-dessus de la cible"), i: "m_fragment" },
  5: { n: (EN ? "Penetrating" : "Pénétrante"), d: (EN ? "Pierces 14 blocks then explodes" : "Perce 14 blocs puis explose"), i: "m_bunker" }, 7: { n: (EN ? "Thermobaric" : "Thermobarique"), d: (EN ? "Huge blast" : "Souffle énorme"), i: "m_lourd" }, 3: { n: (EN ? "Toxic Gas" : "Gaz toxique"), d: (EN ? "Deadly without a mask" : "Mortel sans masque"), i: "m_gaz" },
  8: { n: (EN ? "Nuclear" : "Nucléaire"), d: (EN ? "Uses a nuclear missile" : "Consomme un missile nucléaire"), i: "m_nucleaire", need: "arsenal:m_nucleaire" },
  30: { n: (EN ? "Bunker buster, 13 tons" : "Anti-bunker, 13 tonnes"), d: (EN ? "Goes through the base and explodes at the bottom" : "Traverse la base et explose au fond"), i: "b_mop", need: "arsenal:b_mop" },
});
let LOADS = LOADS$(); bilingue(LOADS$, () => LOADS, (v) => { LOADS = v; });
const SHELLS$ = () => ({ 0: { n: "Standard", d: (EN ? "Balanced" : "Équilibrée"), i: "balle_lourde" }, 1: { n: (EN ? "Armor-piercing" : "Perforante"), d: (EN ? "High damage, goes through walls" : "Dégâts élevés, traverse les murs"), i: "mod_mun_1" }, 2: { n: (EN ? "Incendiary" : "Incendiaire"), d: (EN ? "Sets the line of fire ablaze" : "Enflamme la ligne de tir"), i: "mod_mun_2" }, 3: { n: "Explosive", d: (EN ? "Each shell explodes" : "Chaque obus explose"), i: "mod_mun_3" } });
let SHELLS = SHELLS$(); bilingue(SHELLS$, () => SHELLS, (v) => { SHELLS = v; });
const POWERS$ = () => ([{ n: (EN ? "Normal" : "Normale"), k: 1, p: 0 }, { n: (EN ? "Heavy" : "Lourde"), k: 1.35, p: 8 }, { n: (EN ? "Maximum" : "Maximale"), k: 1.75, p: 20 }]);
let POWERS = POWERS$(); bilingue(POWERS$, () => POWERS, (v) => { POWERS = v; });
/** speed : blocs/tick, alt : hauteur au-dessus de la cible, dca : chance d'être touché par un intercepteur */
const PLANES$ = () => ({
  attaque:    { id: "arsenal:avion_attaque",   type: "arsenal:avion",      n: (EN ? "Attack Aircraft" : "Avion d'attaque"),  c: "§e", speed: 1.8, alt: 42, hp: 140, size: 4,   dca: 0.45, d: (EN ? "Strafes 45 blocks with its cannon, ammo of your choice" : "Mitraille 45 blocs au canon, munition au choix"), shells: true },
  bombardier: { id: "arsenal:avion_bombardier",type: "arsenal:bombardier", n: (EN ? "Tu-95 Bomber" : "Bombardier Tu-95"), c: "§6", speed: 1.55, alt: 70, hp: 200, size: 6,   dca: 0.5,  d: (EN ? "One big bomb of your choice, right on the target" : "Une grosse bombe au choix, pile sur la cible"), loads: [1, 2, 4, 5, 7, 3, 8], heavy: true },
  furtif:     { id: "arsenal:avion_furtif",    type: "arsenal:furtif",     n: (EN ? "Stealth bomber" : "Bombardier furtif"), c: "§8", speed: 1.7, alt: 78, hp: 170, size: 6, dca: 0.34, furtif: true, d: (EN ? "Invisible until its bay opens, carries the 13-ton bomb" : "Invisible jusqu'à l'ouverture des soutes, porte la bombe de 13 tonnes"), loads: [30, 5, 7, 1, 8], heavy: true },
  drone:      { id: "arsenal:drone_kamikaze",  type: "arsenal:drone",      n: (EN ? "Kamikaze Drone" : "Drone kamikaze"),   c: "§c", speed: 1.15, alt: 28, hp: 16,  size: 1.8, dca: 0.55, d: (EN ? "Flies low, dives on the target, charge of your choice" : "Vole bas, plonge sur la cible, charge au choix"), loads: [1, 2, 5, 3], low: true },
  recon:      { id: "arsenal:drone_recon",     type: "arsenal:reco",       n: (EN ? "Recon Drone" : "Drone de reconnaissance"), c: "§b", speed: 1.5, alt: 88, hp: 40, size: 3, dca: 0.4, d: (EN ? "Reveals enemy batteries within 160 blocks" : "Révèle les batteries ennemies à 160 blocs") },
});
export let PLANES = PLANES$(); bilingue(PLANES$, () => PLANES, (v) => { PLANES = v; });
/** VIEW : distance à laquelle l'appareil devient visible ; OUT : distance où il s'efface ; DASH : vitesse d'approche avant d'être visible */
const RANGE_AIR = 3000, VIEW = 250, OUT = 150, DASH = 2.6;

// ===================== ALLIÉS ET RÉSEAU =====================
/** @type {Record<string, {id: string, n: string}[]>} */
let allies = {};
/** a considère b comme un allié */
export const friend = (a, b) => a === b || (lies(a, b) ?? (confrere(a, b) || compatriote(a, b) || !!allies[a]?.some((o) => o.id === b)));
export const net = (pid, dim) => bases.filter((b) => b.k === "radar" && b.d === dim && friend(b.o, pid) && !jammed(b));
/** Une batterie reliée à un radar ami tire plus loin et plus juste */
let linkTick = -1;
/** @type {Map<any, boolean>} */
const links = new Map();
export function linked(b) {
  const now = system.currentTick;
  if (now !== linkTick) { linkTick = now; links.clear(); }
  let v = links.get(b);
  if (v === undefined) links.set(b, (v = findLink(b)));
  return v;
}
const findLink = (b) => netOf(b)?.radar || !scrambled(b) && bases.some((r) => r.k === "radar" && r.d === b.d && friend(r.o, b.o) && !jammed(r) && flat(r, b) < LINK);
/** Position réelle, même pendant la croisière en altitude */
export const where = (m) => m.pos;
/** Secondes avant impact ou passage */
export function eta(m) {
  if (m.plane) return m.phase === "approche" ? ((m.rem - VIEW) / DASH + VIEW) / m.M.speed / 20 : Math.max(0, m.rem / m.M.speed / 20);
  return m.P ? ticks(m) / 20 : len(sub(m.to, m.pos)) / 2.4 / 20;
}
/** Un brouilleur réduit beaucoup la portée du radar ; de près, le radar perce le brouillage */
/** 0 facile, 1 normale, 2 réaliste */
export const level = () => Number(world_("defense")) || 0;
/** Horizon radar : un engin au ras du sol n'apparaît que de près, une hauteur voit plus loin */
export const horizon = (r, m) => (level() ? (level() === 2 ? 110 : 170) * (energie(r) === 2 ? 1.7 : 1) + Math.max(0, where(m).y - r.y) * 11 + Math.max(0, r.y - 64) * 3 : jeu.b?.orage > Date.now() ? 700 : 1e9) * (jeu.b?.orage > Date.now() ? 0.4 : 1);
export const sees = (r, m) => m.dim.id === r.d && !hidden(m) && flat(where(m), r) < horizon(r, m) && flat(where(m), r) < (m.plane ? (m.M.low ? REACH.drone : REACH.avion) : REACH.missile) * (m.ecm ? 0.4 : 1);
export const label = (m) => (m.ecm ? (EN ? "Jammed signal" : "Signal brouillé") : m.pack ? (EN ? `Swarm of ${m.pack} drones` : `Nuée de ${m.pack} drones`) : m.obus ? (EN ? "Artillery fire" : "Tir d'artillerie") : m.rocket ? (EN ? "Rocket salvo" : "Salve de roquettes") : m.plane ? m.M.n : (EN ? m.M.n : "Missile ") + (EN ? " missile" : m.M.n.toLowerCase()));
export const enemy = (r, m) => !friend(r.o, m.oid) || hostile(r, m);
export function contacts(pid, dim) {
  const rs = net(pid, dim);
  if (!rs.length) { // sans radar, la tablette garde un petit récepteur autour du joueur
    const p = gens().find((o) => o.id === pid && o.dimension.id === dim);
    return p ? flying.filter((m) => m.phase !== "crash" && !m.ecm && m.dim.id === dim && !hidden(m) && flat(where(m), p.location) < SOLO) : [];
  }
  return flying.filter((m) => m.phase !== "crash" && rs.some((r) => sees(r, m)));
}
export const threat = (pid, dim, m) => { const rs = net(pid, dim); return rs.length ? rs.some((r) => enemy(r, m)) : !friend(pid, m.oid); };
/** Pourquoi il n'y a pas de radar, et quoi faire */
export function noRadar(p) {
  const own_ = bases.filter((b) => b.k === "radar" && friend(b.o, p.id)), here = own_.filter((b) => b.d === p.dimension.id);
  if (here.length) return (EN ? `Radar jammed for another ${Math.max(1, Math.ceil((Math.min(...here.map((b) => b.emp ?? 0)) - Date.now()) / 1000))} s` : `Radar brouillé encore ${Math.max(1, Math.ceil((Math.min(...here.map((b) => b.emp ?? 0)) - Date.now()) / 1000))} s`);
  if (own_.length) return (EN ? "Your radar is in another dimension" : "Ton radar est dans une autre dimension");
  return bases.some((b) => b.k === "radar" && b.d === p.dimension.id) ? (EN ? "This radar belongs to another player" : "Ce radar appartient à un autre joueur") : (EN ? "Place a Radar to see up to 1500 m" : "Pose un Radar pour voir à 1500 m");
}
/** @type {Record<string, any[]>} */
let sites = {}, intel = {};
/** Garde le point de départ d'un tir parmi les cibles de son camp */
function noterUn(id, m, x, z, d) { sites[id] = [{ x, y: Math.floor(m.from.y), z, n: m.M.n, on: m.oid === id ? (EN ? "you" : "toi") : m.owner?.isValid ? m.owner.name : m.on || (EN ? "unknown" : "inconnu"), d, t: Date.now() }, ...(sites[id] ?? []).filter((o) => Math.abs(o.x - x) > 2 || Math.abs(o.z - z) > 2)].slice(0, 6); }
export function noterDepart(id, m, x, z, d) { for (const q of factionDe(id)?.m.map((o) => o.id).filter((o) => confrere(id, o)) ?? [id]) noterUn(q, m, x, z, d); }
/** Une base est touchée : dit d'où le tir est parti si un radar l'a vu, et l'ajoute aux cibles */
const dits = new Map();
export function signaler(F, m) {
  if (m.plane || m.rocket || m.faux || !m.from || m.oid === FOE || !m.known) return; const now = system.currentTick, x = Math.floor(m.from.x), z = Math.floor(m.from.z), vu = Object.keys(m.known).some((o) => friend(o, F.o)), k = F.id + (vu ? x + "," + z : "?"); if (now - (dits.get(k) ?? -999) < 200) return; dits.set(k, now); if (dits.size > 60) dits.clear();
  if (vu) noterDepart(F.o, m, x, z, F.d);
  for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id)) quiet(() => { if (jeu.b) return; p.sendMessage(vu ? (EN ? `§4[BASE] §cHit by ${label(m)}. §6Launch located: §f${x} ${z}§7. It is now a target: tablet, then §fRetaliate§7, or "Firing site" in every menu.` : `§4[BASE] §cTouchée par ${label(m)}. §6Départ repéré : §f${x} ${z}§7. C'est une cible : tablette, puis §fRiposter§7, ou « Site de tir » dans tous les menus.`) : (EN ? `§4[BASE] §cHit by ${label(m)}. §7No radar saw where it came from.` : `§4[BASE] §cTouchée par ${label(m)}. §7Aucun radar n'a vu d'où il venait.`)); if (vu) own(p, "verrou", 0.7); });
}
function scan() {
  for (const r of bases) {
    if (r.k !== "radar" || jammed(r)) continue;
    for (const m of flying) {
      if (m.phase === "crash" || m.known[r.o] || !hostile(r, m) || !sees(r, m)) continue;
      for (const q of factionDe(r.o)?.m ?? [{ id: r.o }]) if (confrere(r.o, q.id)) m.known[q.id] = true; seen(m); if (m.obus) quiet(() => reperer(r, m));
      if (m.mute) continue; // un seul message pour toute la nuée
      const s = Math.round(eta(m)), near = flat(m.to, r) < 260, x = Math.floor(m.from.x), z = Math.floor(m.from.z);
      const note = m.oid !== FOE && !m.plane && !m.rocket && !m.faux && !friend(r.o, m.oid); if (note) noterDepart(r.o, m, x, z, r.d);
      if (m.oid !== FOE && !m.plane && !m.rocket && !friend(r.o, m.oid)) avenge(r.o, r.d, x, z);
      for (const p of gens()) {
        if (!friend(r.o, p.id)) continue;
        if (!jeu.b) quiet(() => p.sendMessage((EN ? `§4[RADAR] §c${label(m)} §7detected, ${m.plane ? "coming" : "fired"} from §f${x} ${z}§7, heading to §f${Math.floor(m.to.x)} ${Math.floor(m.to.z)}§7, arriving in §f${s} s${note ? "§7. Launch point added to your targets" : ""}` : `§4[RADAR] §c${label(m)} §7détecté ${m.plane ? "venant" : "tiré"} de §f${x} ${z}§7, cap sur §f${Math.floor(m.to.x)} ${Math.floor(m.to.z)}§7, arrivée dans §f${s} s${note ? "§7. Départ noté dans tes cibles" : ""}`)));
        if (!(/** @type {any} */ (state(p)).radarOn) && !(jeu.b && system.currentTick < (/** @type {any} */ (state(p)).radarDit ?? 0))) { /** @type {any} */ (state(p)).radarDit = system.currentTick + 400; hud(p, (EN ? `§4§lRADAR §r§c${label(m)} §7- arriving in §f${s} s` : `§4§lRADAR §r§c${label(m)} §7- arrivée §f${s} s`), 50); }
        if (!near) own(p, "radar_bip", 0.6);
      }
    }
  }
}

// ===================== ÉCRAN EN DIRECT =====================
const SENS$ = () => ([(EN ? "ahead" : "devant"), (EN ? "ahead to the right" : "devant à droite"), (EN ? "to the right" : "à droite"), (EN ? "behind to the right" : "derrière à droite"), (EN ? "behind" : "derrière"), (EN ? "behind to the left" : "derrière à gauche"), (EN ? "to the left" : "à gauche"), (EN ? "ahead to the left" : "devant à gauche")]);
let SENS = SENS$(); bilingue(SENS$, () => SENS, (v) => { SENS = v; });
/** Direction d'un point par rapport au regard du joueur */
function cote(p, at) { const o = p.location, y = (p.getRotation().y * Math.PI) / 180, dx = at.x - o.x, dz = at.z - o.z, a = Math.atan2(dx * -Math.cos(y) + dz * -Math.sin(y), dx * -Math.sin(y) + dz * Math.cos(y)); return SENS[(Math.round((a * 180) / Math.PI / 45) + 8) % 8]; }
/** Quelques lignes lisibles d'un coup d'œil : le grand écran, lui, est dans la console */
export function screen(p) {
  const o = p.location, d = p.dimension.id, list = contacts(p.id, d), bad = list.filter((m) => threat(p.id, d, m)).sort((a, b) => eta(a) - eta(b)), rs = net(p.id, d), site = (sites[p.id] ?? []).find((s) => s.d === d), l = [];
  for (const m of bad.slice(0, 4)) { const s = Math.round(eta(m)); l.push(`${s < 6 ? "§4§l" : "§c"}${label(m)}§r §f${Math.round(flat(where(m), o))} m §7${cote(p, where(m))} §8- §f${s} s`); }
  if (bad.length > 4) l.push((EN ? `§c+ ${bad.length - 4} more` : `§c+ ${bad.length - 4} autres`));
  if (!bad.length) l.push((EN ? `§aClear sky${list.length ? ` §8- §7${list.length} friendly` : ""}` : `§aCiel dégagé${list.length ? ` §8- §7${list.length} engin${list.length > 1 ? "s" : ""} ami${list.length > 1 ? "s" : ""}` : ""}`));
  if (!rs.length) l.push(`§6${noRadar(p)}`); if (site) l.push((EN ? `§6Firing site located §f${site.x} ${site.z} §8- ${Math.round(flat(site, o))} m ${cote(p, site)}` : `§6Site de tir repéré §f${site.x} ${site.z} §8- ${Math.round(flat(site, o))} m ${cote(p, site)}`));
  return l.join("\n") + (EN ? "\n§8right-click: menu and retaliation - left-click: full radar screen" : "\n§8clic droit : menu et riposte - clic gauche : grand écran radar");
}
function tablet(p, now) {
  const s = /** @type {any} */ (state(p)), on = quiet(() => held(p)?.typeId) === TABLET;
  if (!on) { if (s.radarOn) { s.radarOn = false; hud(p, " ", 1); } return; }
  s.radarOn = true;
  if (now < s.menu) return;
  if (now % 4 === 0) hud(p, screen(p), 8);
  if (now % 40 === 0) own(p, contacts(p.id, p.dimension.id).some((m) => threat(p.id, p.dimension.id, m)) ? "bip" : "radar_bip", 0.35);
}

// ===================== POSTE DE COMMANDEMENT =====================
const mine = (p, k) => bases.filter((b) => chef(p, b.o) && b.d === p.dimension.id && (!k || b.k === k));
export const command = (p) => accueil(p);
export const siteTir = (p) => (sites[p.id] ?? []).find((s) => s.d === p.dimension.id);
/** Salve de rampes choisies ; sans cible, on la demande d'abord */
export async function salve(p, t, list, back) { const c = t ?? (await pickTarget(p)); return c ? strike(p, c, list) : back?.(); }
async function strike(p, t, list) {
  if (!list.length) { own(p, "etabli_erreur"); hud(p, (EN ? "§cNo loaded launcher" : "§cAucune rampe chargée"), 50); return; }
  const reach = list.filter((b) => flat({ x: t.cx, z: t.cz }, b) <= MISSILES[b.m].range), nuke = nuclear() && reach.some(hot);
  const i = await ask(p, new ActionFormData().title((EN ? "Confirm the salvo" : "Confirmer la salve")).body((EN ? `§7Target: §f${t.cx} ${t.cy ?? "ground"} ${t.cz}
§7Missiles in range: §f${reach.length} §8/ ${list.length}
${reach.map((b) => `§8- ${MISSILES[b.m].c}${MISSILES[b.m].n}`).join("\n")}${nuke ? "\n\n§4§lWarning: nuclear warhead in the salvo" : ""}` : `§7Cible : §f${t.cx} ${t.cy ?? "sol"} ${t.cz}\n§7Missiles à portée : §f${reach.length} §8/ ${list.length}\n${reach.map((b) => `§8- ${MISSILES[b.m].c}${MISSILES[b.m].n}`).join("\n")}${nuke ? "\n\n§4§lAttention : ogive nucléaire dans la salve" : ""}`)).button((EN ? "§4Fire" : "§4Tirer")).button((EN ? "Cancel" : "Annuler")));
  if (i === 0) salvo(p, t, list);
}
export async function batteries(p, back) {
  const list = mine(p).filter((b) => b.k !== "radar" && b.k !== "cc"), form = new ActionFormData().title((EN ? "My batteries" : "Mes batteries")).body(list.length ? (EN ? "§7Choose a battery to command remotely." : "§7Choisis une batterie à commander à distance.") : (EN ? "§7No battery in this dimension." : "§7Aucune batterie dans cette dimension."));
  for (const b of list) if (menuOf[b.k]) form.button((EN ? `${b.name || (b.k === "art" ? fiche(b)?.n : KIND[b.k])} §8${b.x} ${b.y} ${b.z}\n${b.n ? "" : "§4"}${b.n} ${b.k === "ciws" ? "ammo" : b.k === "art" ? "shells" : "rockets"}${jammed(b) ? " §1jammed" : ""}` : `${b.name || (b.k === "art" ? fiche(b)?.n : KIND[b.k])} §8${b.x} ${b.y} ${b.z}\n${b.n ? "" : "§4"}${b.n} ${b.k === "ciws" ? "munitions" : b.k === "art" ? "obus" : "roquettes"}${jammed(b) ? " §1brouillée" : ""}`), icon("arsenal:" + (b.k === "art" ? b.g : b.k))); else form.button(b.k === "lm" ? (EN ? `${b.name || "Launcher"} §8${b.x} ${b.y} ${b.z}\n${b.m ? MISSILES[b.m].n : "§4empty"}${jammed(b) ? " §1jammed" : ""}` : `${b.name || "Rampe"} §8${b.x} ${b.y} ${b.z}\n${b.m ? MISSILES[b.m].n : "§4vide"}${jammed(b) ? " §1brouillée" : ""}`) : (EN ? `${b.name || "Air defense"} §8${b.x} ${b.y} ${b.z}
${b.n ? "" : "§4"}${b.n} interceptors${linked(b) ? " §2linked" : ""}${jammed(b) ? " §1jammed" : ""}` : `${b.name || "DCA"} §8${b.x} ${b.y} ${b.z}\n${b.n ? "" : "§4"}${b.n} intercepteurs${linked(b) ? " §2reliée" : ""}${jammed(b) ? " §1brouillée" : ""}`), icon(b.k === "lm" ? MISSILES[b.m || 1].id : "arsenal:intercepteur"));
  form.button((EN ? "Back" : "Retour"));
  const i = await ask(p, form);
  if (i === undefined) return;
  const b = list[i];
  if (b) retours.set(p.id, { b, f: () => batteries(p, back) });
  return !b ? (back ?? command)(p) : menuOf[b.k] ? menuOf[b.k](p, b) : b.k === "lm" ? launcherMenu(p, b) : dcaMenu(p, b);
}
export async function allyMenu(p, back) {
  const cur = allies[p.id] ?? [], rest = gens().filter((q) => q.id !== p.id && !cur.some((a) => a.id === q.id));
  const form = new ActionFormData().title((EN ? "Allies" : "Alliés")).body((EN ? "§7An ally sees your radar, gets your alerts and is not targeted by your air defense. They cannot fire your launchers." : "§7Un allié voit ton radar, reçoit tes alertes et n'est pas visé par ta DCA. Il ne peut pas tirer avec tes rampes."));
  for (const a of cur) form.button((EN ? `§2${a.n}
§8remove` : `§2${a.n}\n§8retirer`));
  for (const q of rest) form.button((EN ? `${q.name}
§8add` : `${q.name}\n§8ajouter`));
  form.button((EN ? "Back" : "Retour"));
  const i = await ask(p, form);
  if (i === undefined) return;
  if (i >= cur.length + rest.length) return (back ?? command)(p);
  allies[p.id] = i < cur.length ? cur.filter((_, k) => k !== i) : [...cur, { id: rest[i - cur.length].id, n: rest[i - cur.length].name }];
  quiet(() => garderMonde("arsenal:allies", JSON.stringify(allies)));
  return allyMenu(p, back);
}
/** Choix d'un point : saisie, désignateur, site de tir ennemi ou batterie repérée */
export async function pickTarget(p, b) {
  const d = b?.d ?? p.dimension.id, from = b ?? p.location, form = new ActionFormData().title((EN ? "Choose the target" : "Choisir la cible")), out = [], away = (t) => (EN ? `${t.x} ${t.z} - ${Math.round(flat(t, from))} blocks` : `${t.x} ${t.z} - ${Math.round(flat(t, from))} blocs`);
  const put = (t, i, v) => { form.button(t, icon(i)); out.push(v); }, pt = (o) => ({ cx: o.x, cy: o.y, cz: o.z, exact: true }), mark = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:cible")))), eye = p.dimension.id === d ? looked(p) : undefined;
  for (const o of ciblesTir(p)) put(`§l§6${o.n}§r\n§8${away(o)}`, "arsenal:designateur", { cx: o.x, cy: undefined, cz: o.z, exact: true });
  put((EN ? "Enter coordinates\n§8and save them in the notebook" : "Entrer les coordonnées\n§8et les garder dans le carnet"), "arsenal:tablette", "saisie");
  for (const o of (sites[p.id] ?? []).filter((o) => o.d === d)) put((EN ? `§4Firing site: ${o.on} §8(${o.n})
§8${away(o)}${o.t ? `, ${Math.max(1, Math.round((Date.now() - o.t) / 60000))} min ago` : ""}` : `§4Site de tir : ${o.on} §8(${o.n})\n§8${away(o)}${o.t ? `, il y a ${Math.max(1, Math.round((Date.now() - o.t) / 60000))} min` : ""}`), "arsenal:m_lourd", { cx: o.x, cy: o.y, cz: o.z, exact: true });
  if (eye) put((EN ? `The point I am looking at
§8${away({ x: eye.cx, z: eye.cz })}` : `Le point que je regarde\n§8${away({ x: eye.cx, z: eye.cz })}`), "arsenal:jumelles", eye);
  if (mark?.d === d) put((EN ? `Designator
§8${away(mark)}` : `Désignateur\n§8${away(mark)}`), "arsenal:designateur", pt(mark));
  for (const o of saved(p).filter((o) => o.d === d)) put(`§1${o.n}\n§8${away(o)}`, "arsenal:manuel", pt(o));
  for (const e of (intel[p.id] ?? []).filter((e) => e.d === d).slice(0, 8)) put(`§4${e.n}\n§8${away(e)}`, "arsenal:drone_recon", { cx: e.x, cz: e.z, exact: true });
  for (const o of recent(p).filter((o) => o.d === d && !(mark?.x === o.x && mark?.z === o.z) && !saved(p).some((q) => q.x === o.x && q.z === o.z))) put((EN ? `Recent target
§8${away(o)}` : `Cible récente\n§8${away(o)}`), "arsenal:m_explosif", pt(o));
  const i = await ask(p, form);
  if (i === undefined) return undefined;
  const t = out[i] === "saisie" ? await askCoords(p, b?.cx === undefined ? {} : { x: b.cx, y: b.cy, z: b.cz, d }) : out[i];
  if (t && p.dimension.id === d) recall(p, t);
  return t;
}

// ===================== FRAPPES AÉRIENNES =====================
/** direct : appareil tenu en main, qui ouvre tout de suite sa propre préparation */
/** @param {any} p @param {any} [aimed] @param {any} [back] @param {string} [direct] @param {number} [bombe] */
export async function airMenu(p, aimed, back, direct, bombe) {
  if (direct) return preparer(p, aimed, direct, bombe);
  const form = new ActionFormData().title((EN ? "Air strike" : "Frappe aérienne")).body((EN ? "§7The aircraft comes from your direction. Enemy air defense and players can shoot it down." : "§7L'appareil arrive depuis ta direction. La DCA ennemie et les joueurs peuvent l'abattre.")), keys = Object.keys(PLANES);
  for (const k of keys) { const P = PLANES[k], n = illimite(p) ? (EN ? "unlimited" : "infini") : countAmmo(p, P.id); form.button((EN ? `${P.n} ${n ? "§2x" + n : "§4none"}\n§8${P.d}` : `${P.n} ${n ? "§2x" + n : "§4aucun"}\n§8${P.d}`), icon(P.id)); }
  const last = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:frappe")))), again = last && PLANES[last.kind] && (last.opt.v !== 8 || nuclear());
  if (again) form.button((EN ? `§2Repeat the last strike
§8${PLANES[last.kind].n}${last.count > 1 ? " x" + last.count : ""}, ${((PLANES[last.kind].shells ? SHELLS : LOADS)[last.opt.v]?.n ?? "recon").toLowerCase()}` : `§2Refaire la dernière frappe\n§8${PLANES[last.kind].n}${last.count > 1 ? " x" + last.count : ""}, ${((PLANES[last.kind].shells ? SHELLS : LOADS)[last.opt.v]?.n ?? "reconnaissance").toLowerCase()}`), icon(PLANES[last.kind].id));
  const n_ = illimite(p) ? (EN ? "unlimited" : "infini") : Math.min(countAmmo(p, "arsenal:avion_porteur"), countAmmo(p, "arsenal:m_dague")); form.button((EN ? `Interceptor and Dagger ${n_ ? "§2x" + n_ : "§4none"}
§8hypersonic missile dropped in flight` : `Intercepteur et Dague ${n_ ? "§2x" + n_ : "§4aucun"}\n§8missile hypersonique largué en vol`), icon("arsenal:avion_porteur")); if (!aimed) form.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const i = await ask(p, form);
  if (i === undefined) return;
  if (i === keys.length + (again ? 2 : 1)) return aimed ? undefined : (back ?? command)(p);
  if (i === keys.length + (again ? 1 : 0)) { const t = aimed ?? (await pickTarget(p)); return t ? carrier(p, t) : airMenu(p); }
  if (i === keys.length) return sortie(p, last, aimed);
  return preparer(p, aimed, keys[i]);
}
/** @param {any} p @param {any} aimed @param {string} kind @param {number} [bombe] */
async function preparer(p, aimed, kind, bombe) {
  const P = PLANES[kind];
  if (!illimite(p) && !countAmmo(p, P.id)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cAircraft to craft at the bench, missiles section" : "§cAppareil à fabriquer à l'établi, rubrique missiles"), 50); return airMenu(p, aimed); }
  const opt = { v: 0, k: 1 }, bill = [];
  if (P.shells) { const v = await choose(p, (EN ? "Cannon ammo" : "Munition du canon"), Object.keys(SHELLS).map((x) => [Number(x), SHELLS[x]])); if (v === undefined) return airMenu(p, aimed); opt.v = v; }
  if (P.loads) {
    const v = bombe ?? await choose(p, P.heavy ? (EN ? "Bomb type" : "Type de bombe") : (EN ? "Drone charge" : "Charge du drone"), P.loads.filter((x) => x !== 8 || nuclear()).map((x) => [x, LOADS[x]]));
    if (v === undefined) return airMenu(p, aimed);
    opt.v = v;
    if (LOADS[v].need) bill.push([LOADS[v].need, 1]);
    if (P.heavy && v !== 8 && v !== 3 && v !== 30) {
      const i = await ask(p, POWERS.reduce((f, W) => f.button((EN ? `${W.n}
§8effect x${W.k}${W.p && !illimite(p) ? ` - ${W.p} weapon parts` : ""}` : `${W.n}\n§8effet x${W.k}${W.p && !illimite(p) ? ` - ${W.p} pièces d'arme` : ""}`), icon(LOADS[v].i.replace(/^/, "arsenal:"))), new ActionFormData().title((EN ? "Power" : "Puissance")).body((EN ? `§7Bomb: §f${LOADS[v].n}` : `§7Bombe : §f${LOADS[v].n}`))));
      if (i === undefined) return airMenu(p, aimed);
      opt.k = POWERS[i].k; if (POWERS[i].p) bill.push(["arsenal:piece", POWERS[i].p]);
    }
  }
  if (!illimite(p) && bill.some(([id, n]) => countAmmo(p, id) < n)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou are missing what is needed to arm the aircraft" : "§cIl manque de quoi armer l'appareil"), 50); return airMenu(p, aimed); }
  let count = 1;
  if (P.low) {
    const have = illimite(p) ? 99 : countAmmo(p, P.id), sizes = [1, 4, 8, 12, 20].filter((n) => n <= have), form = new ActionFormData().title((EN ? "How many drones?" : "Combien de drones ?")).body((EN ? "§7A swarm arrives in a group and targets the area around the target. It saturates air defense." : "§7Une nuée arrive groupée et vise les alentours de la cible. Elle sature la DCA."));
    for (const n of sizes) form.button(n === 1 ? (EN ? "A single drone\n§8precise strike" : "Un seul drone\n§8frappe précise") : (EN ? `Swarm of ${n}
§8${n} drones, spread over the area` : `Nuée de ${n}\n§8${n} drones, dispersés sur la zone`), icon(P.id));
    const i = await ask(p, form);
    if (i === undefined) return airMenu(p, aimed);
    count = sizes[i];
  }
  const cm = await ask(p, CM.reduce((f, n, i) => f.button(n.replace(/§./g, "").replace(/^./, (x) => x.toUpperCase()) + "\n§8" + [(EN ? "the aircraft leaves with nothing extra" : "l'appareil part nu"), (EN ? "often diverts interceptors, twice" : "détourne souvent les intercepteurs, 2 fois"), (EN ? "radar blind from afar, air defense half as accurate" : "radar aveugle de loin, DCA deux fois moins juste"), (EN ? "both at once" : "les deux à la fois")][i], icon(i === 2 ? "arsenal:brouilleur" : i ? "arsenal:leurres" : P.id)), new ActionFormData().title((EN ? "Countermeasures" : "Contre-mesures")).body(illimite(p) ? "" : (EN ? `§7In stock: decoys §f${countAmmo(p, "arsenal:leurres")}§7, jammers §f${countAmmo(p, "arsenal:brouilleur")}` : `§7En stock : leurres §f${countAmmo(p, "arsenal:leurres")}§7, brouilleurs §f${countAmmo(p, "arsenal:brouilleur")}`))));
  if (cm === undefined) return airMenu(p, aimed);
  return sortie(p, { kind, opt, count, cm, bill }, aimed);
}
/** Dernière étape d'une frappe : cible, paiement, décollage. Le choix est retenu pour la prochaine fois. */
async function sortie(p, F, aimed) {
  const P = PLANES[F.kind], bill = [[P.id, F.count], ...F.bill], t = aimed ?? (await pickTarget(p));
  if (!t) return airMenu(p);
  if (flat({ x: t.cx, z: t.cz }, p.location) > RANGE_AIR) { own(p, "etabli_erreur"); hud(p, (EN ? `§cToo far §8(${RANGE_AIR} blocks at most)` : `§cTrop loin §8(${RANGE_AIR} blocs au plus)`), 50); return; }
  if (!illimite(p)) {
    if (bill.some(([id, n]) => countAmmo(p, id) < n)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou are missing what is needed to repeat this strike" : "§cIl manque de quoi refaire cette frappe"), 50); return; }
    for (const [id, n] of bill) takeAmmo(p, id, n);
  }
  quiet(() => p.setDynamicProperty("arsenal:frappe", JSON.stringify(F)));
  const kit = fit(p, F.cm);
  if (F.count > 1) sendSwarm(p, t, { ...F.opt, ...kit }, F.count); else sendPlane(p, F.kind, t, { ...F.opt, ...kit });
}
/** Entrée directe : l'objet « Nuée de drones » ou le bouton du poste de commandement */
export async function swarmMenu(p, aimed, back) {
  const crates = illimite(p) ? 99 : countAmmo(p, SWARM), loose = illimite(p) ? 99 : countAmmo(p, PLANES.drone.id), sizes = [8, 20, 35, 60].filter((n) => crates >= Math.ceil(n / 20) || loose >= n);
  if (!sizes.length) { own(p, "etabli_erreur"); hud(p, (EN ? "§cYou need a \"Kamikaze Drone Swarm\" crate or at least 8 kamikaze drones" : "§cIl faut une caisse « Nuée de drones » ou au moins 8 drones kamikazes"), 70); return; }
  const form = new ActionFormData().title((EN ? "Drone swarm" : "Nuée de drones")).body((EN ? `§7The drones arrive in a group, weave, then each dives on a different point around the target.

§7Crates: §f${illimite(p) ? "unlimited" : crates} §8(one crate for 20 drones)` : `§7Les drones arrivent groupés, ondulent, puis plongent chacun sur un point différent autour de la cible.\n\n§7Caisses : §f${illimite(p) ? "illimitées" : crates} §8(une caisse pour 20 drones)`));
  for (const n of sizes) form.button((EN ? `${n} drones
§8${n < 20 ? "small group" : n < 35 ? "saturates two or three air defenses" : n < 60 ? "saturates a real defense" : "deluge, may cause lag"}` : `${n} drones\n§8${n < 20 ? "petit groupe" : n < 35 ? "sature deux ou trois DCA" : n < 60 ? "sature une vraie défense" : "déluge, peut faire ramer"}`), icon(SWARM));
  form.button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), back ? "textures/ui/arrow_left" : "textures/ui/cancel");
  const i = await ask(p, form);
  if (i === undefined) return; if (i >= sizes.length) return back?.();
  const v = await choose(p, (EN ? "Drone charge" : "Charge des drones"), PLANES.drone.loads.map((x) => [x, LOADS[x]]));
  if (v === undefined) return swarmMenu(p, aimed, back);
  const t = aimed ?? (await pickTarget(p));
  if (!t) return;
  if (flat({ x: t.cx, z: t.cz }, p.location) > RANGE_AIR) { own(p, "etabli_erreur"); hud(p, (EN ? `§cToo far §8(${RANGE_AIR} blocks at most)` : `§cTrop loin §8(${RANGE_AIR} blocs au plus)`), 50); return; }
  if (!illimite(p)) { const need = Math.ceil(sizes[i] / 20); if (crates >= need) takeAmmo(p, SWARM, need); else takeAmmo(p, PLANES.drone.id, sizes[i]); }
  sendSwarm(p, t, { v }, sizes[i]);
}
async function choose(p, title, list) {
  const form = new ActionFormData().title(title);
  for (const [, L] of list) form.button(`${L.n}\n§8${L.d}`, icon("arsenal:" + L.i));
  const i = await ask(p, form);
  return i === undefined ? undefined : list[i][0];
}
export function sendPlane(p, kind, t, opt = {}) {
  if (treve() && !opt.libre) { hud(p, (EN ? "§6Preparation: attacks are blocked until the battle starts" : "§6Préparation : les attaques sont bloquées jusqu'au début de la bataille"), 60); return undefined; }
  if (!opt.libre && kind !== "reco" && bloque(opt.foe ?? p.id, kind === "drone" ? "drones" : "avions", opt.mute ? undefined : p)) return undefined;
  const M = PLANES[kind], to = { x: t.cx + 0.5, y: t.cy, z: t.cz + 0.5 }, gap = { x: to.x - p.location.x, y: 0, z: to.z - p.location.z };
  const dir = opt.dir ? opt.dir : Math.hypot(gap.x, gap.z) > 3 ? norm(gap) : norm({ x: p.getViewDirection().x, y: 0, z: p.getViewDirection().z + 0.001 });
  const rem = VIEW + (opt.dir ? 170 : Math.max(40, Math.min(170, len(gap) - VIEW))) + (opt.late ?? 0), from = { x: to.x - dir.x * rem, y: p.location.y + M.alt, z: to.z - dir.z * rem };
  const m = { plane: kind, M, v: opt.v ?? (M.loads ? 1 : 0), k: (opt.k ?? 1) * (kind === "drone" ? 0.55 : 1), dim: p.dimension, owner: opt.foe ? undefined : p, oid: opt.foe ?? p.id, on: opt.foe, blank: !!opt.blank, to, from, pos: from, dir, vel: mul(dir, M.speed), rem, dist: rem, phase: "approche", age: 0, wait: 0, hp: M.hp, size: M.size, r: 40, area: opt.area, lane: opt.lane, entity: undefined, chased: {}, known: {}, flares: opt.flares ?? 0, ecm: !!opt.ecm, wave: opt.wave, lift: opt.lift ?? 0, mute: !!opt.mute, pack: opt.pack ?? 0 };
  if (m.area) m.area.users++; else openArea(m);
  if (m.lane) m.lane.users++; else m.lane = openLane(m);
  addFlying(m);
  if (!m.mute && !opt.foe) { own(p, "verrou"); hud(p, (EN ? `${M.c}${opt.pack ? `Swarm of ${opt.pack} drones` : M.n} §7on its way, over the area in §f${Math.round(eta(m))} s` : `${M.c}${opt.pack ? `Nuée de ${opt.pack} drones` : M.n} §7en route, sur zone dans §f${Math.round(eta(m))} s`), 80); }
  return m;
}
/** Nuée : un groupe serré, chacun sa trajectoire ondulante et son point d'impact */
export function sendSwarm(p, t, opt, n) {
  const lead = sendPlane(p, "drone", t, { ...opt, pack: n, wave: 0, wide: true }); if (!lead) return undefined;
  const side = { x: -lead.dir.z, z: lead.dir.x };
  for (let i = 1; i < n; i++) { // rangs de 8, décalés, pour rester dans le couloir chargé
    const a = i * 2.4, r = 3 + Math.sqrt(i) * 3, row = Math.floor(i / 8), x = ((i % 8) - 3.5) * 4.2 + rnd(1.6) + (row % 2 ? 2 : 0);
    const m = sendPlane(p, "drone", { cx: Math.round(t.cx + Math.cos(a) * r), cy: undefined, cz: Math.round(t.cz + Math.sin(a) * r), exact: true }, { ...opt, k: 0.8, mute: true, lane: lead.lane, area: lead.area, late: row * 9 + 4 + rnd(3), wave: i * 1.7, lift: rnd(7) });
    if (!m) continue;
    m.drift = { x: side.x * x, z: side.z * x };
  }
  return lead;
}
/** Couloir de zones chargées le long de la route : l'appareil peut apparaître loin et repartir loin sans être coupé */
function openLane(m) {
  const lane = /** @type {{ ids: string[], users: number }} */ ({ ids: [], users: 1 }), g = /** @type {any} */ ({ plane: m.plane, M: m.M, dir: m.dir, pos: { x: m.to.x - m.dir.x * VIEW, y: 0, z: m.to.z - m.dir.z * VIEW }, rem: VIEW, ghost: true });
  let last;
  for (let i = 0; i < 400 && g.rem > -OUT; i++) {
    steer(g); g.pos = add(g.pos, g.vel); g.rem -= g.M.speed;
    if (m.M.low && g.rem < 0) break;
    if ((last && flat(last, g.pos) < 26) || flat(g.pos, m.to) < 36) continue;
    last = g.pos;
    const id = "ars_c" + laneNo++, x = Math.floor(g.pos.x), z = Math.floor(g.pos.z), r = m.pack ? 24 : 15;
    const zone = { dimension: m.dim, from: { x: x - r, y: 0, z: z - r }, to: { x: x + r, y: 0, z: z + r } };
    if (quiet(() => world.tickingAreaManager.hasCapacity(zone)) === false || (quiet(() => world.tickingAreaManager.maxChunkCount - world.tickingAreaManager.chunkCount) ?? 300) < 80) break;
    quiet(() => { world.tickingAreaManager.createTickingArea(id, zone).catch((e) => noter(e)); });
    lane.ids.push(id);
  }
  return lane;
}
let laneNo = 0;
export function closeLane(m, wait = 60) {
  const l = m.lane; m.lane = undefined; if (l?.cle) { leave({ lane: l }, wait); return; }
  if (!l || --l.users > 0) return;
  system.runTimeout(() => { for (const id of l.ids) quiet(() => world.tickingAreaManager.removeTickingArea(id)); }, wait);
}
export const news = (m, text) => { if (!m.mute) quiet(() => m.owner?.isValid && hud(m.owner, text, 70)); };
export function stepPlane(m) {
  m.age++;
  if (m.phase === "approche") {
    if (m.rem <= VIEW) {
      const entry = { x: m.to.x - m.dir.x * m.rem + (m.drift?.x ?? 0), y: 100, z: m.to.z - m.dir.z * m.rem + (m.drift?.z ?? 0) };
      if (!ready(m)) { if (++m.wait > 300) { news(m, (EN ? "§cAircraft called back: area unreachable" : "§cAppareil rappelé : zone inaccessible")); closeArea(m, 1); closeLane(m, 1); return false; } return true; }
      if (!quiet(() => m.dim.getBlock(entry)) && ++m.wait < 80) return true; // laisse le temps au terrain lointain de se charger
      const y = quiet(() => m.dim.getTopmostBlock({ x: Math.floor(m.to.x), z: Math.floor(m.to.z) })?.location.y);
      if (m.to.y === undefined) m.to.y = (y ?? 64) + 1;
      m.pos = { ...entry, y: Math.min((quiet(() => m.dim.heightRange.max) ?? 320) - 4, Math.max(m.to.y, y ?? 0) + m.M.alt + m.lift) };
      m.entity = visual(m.dim, m.M.type, m.pos, undefined, m.dir); m.phase = "vol"; m.base = m.pos.y;
      return true;
    }
    m.pos = add(m.pos, mul(m.vel, DASH)); m.rem -= m.M.speed * DASH;
    return true;
  }
  if (!m.entity?.isValid && m.age % 4 === 0) { drop(m.entity); m.entity = visual(m.dim, m.M.type, m.pos); }
  if (m.pose && m.poseE !== m.entity) pose(m, m.pose); // avion réapparu en vol : il retrouve ses soutes et son inclinaison
  if (!m.M.low && !m.heard && m.rem < m.M.speed * 20 * (m.plane === "bombardier" ? 3.2 : m.plane === "furtif" ? 0.8 : 2)) { // le bruit culmine au passage
    m.heard = true;
    for (const o of gens()) { const d = flat(o.location, m.to); if (o.dimension.id === m.dim.id && d < 240) own(o, (m.plane === "bombardier" ? "tu95" : "jet") + (d < 110 ? "" : "_loin"), Math.max(0.25, 1 - d / 260)); }
  }
  if (!m.dive) steer(m);
  wounded(m);
  m.pos = add(m.pos, m.vel);
  if (m.plane === "drone") { if (m.age % 18 === 0 && (!m.mute || m.wave % 5 < 1.7)) sound(m.dim, "helice", m.pos, 4); }
  else if (m.plane !== "recon" && m.plane !== "furtif") for (const x of [-1, 1]) fx(m.dim, "condensation", add(add(m.pos, mul(m.dir, m.plane === "bombardier" ? -5 : -4)), { x: -m.dir.z * x * (m.plane === "bombardier" ? 10 : 1.4), y: 0.6, z: m.dir.x * x * (m.plane === "bombardier" ? 10 : 1.4) }));
  if (m.dive) {
    const d = sub(m.to, m.pos), l = len(d); m.speed = Math.min(1.6, len(m.vel) + 0.04);
    if (m.libre || l < m.speed) { m.libre = (m.libre ?? 0) + 1; m.dir = norm(m.vel); plonger(m); } else m.vel = mul(norm(d), m.speed); // plus rien au point visé : il continue de tomber
    const hit = quiet(() => rayBloc(m.dim, m.pos, norm(m.vel), { maxDistance: len(m.vel), includePassableBlocks: false, includeLiquidBlocks: !!m.libre }));
    if (m.libre && perdu(m)) { drop(m.entity); closeArea(m, 1); closeLane(m); return false; }
    if (hit) { m.pos = add(add(hit.block.location, hit.faceLocation), mul(norm(m.vel), -0.3)); drop(m.entity); closeArea(m, 200); closeLane(m); impact(m, m.pos); scatter(m, add(m.pos, { x: 0, y: 0.6, z: 0 }), { x: m.vel.x * -0.2, y: 0.5, z: m.vel.z * -0.2 }, 1); return false; }
    return true;
  }
  m.rem -= m.M.speed;
  if (m.plane === "attaque") strafe(m);
  if (m.M.heavy) {
    if (m.rem < 52 && !m.open) { m.open = true; pose(m, 1); }
    if (m.rem <= 40 && !m.dropped) { m.dropped = true; release(m); }
  }
  if (m.plane === "drone" && m.rem <= 26) m.dive = true;
  if (m.plane === "recon" && m.rem <= 0 && !m.done) { m.done = true; reveal(m); }
  if (m.rem < -OUT + m.M.speed * 26) pose(m, 4); // s'efface dans le lointain
  if (m.rem < -OUT) { drop(m.entity); closeLane(m, 10); closeArea(m, m.v === 8 ? 1500 : 320); if (m.plane !== "recon") news(m, (EN ? `§a${m.M.n}: mission accomplished` : `§a${m.M.n} : mission accomplie`)); return false; }
  return true;
}
const pose = (m, n) => { if (!m.ghost && (m.pose !== n || m.poseE !== m.entity)) { m.pose = n; if (m.entity) quiet(() => { m.entity.setProperty("arsenal:etat", n); m.poseE = m.entity; }); } };
/** Trajectoire vivante : l'avion d'attaque pique puis cabre, et les deux repartent en virage */
function steer(m) {
  let vy = 0;
  if (m.plane === "attaque") vy = m.rem > 72 ? 0 : m.rem > 6 ? -0.5 : m.rem > -8 ? 0.1 : 0.62;
  if (m.M.heavy && m.rem < -14) vy = 0.12;
  const out = m.plane === "attaque" ? -10 : -14;
  if (m.rem < out && (m.plane === "attaque" || m.M.heavy)) {
    pose(m, 2);
    const a = ((m.plane === "attaque" ? 1.5 : 0.55) * Math.PI) / 180, d = m.dir;
    m.dir = { x: d.x * Math.cos(a) - d.z * Math.sin(a), y: 0, z: d.x * Math.sin(a) + d.z * Math.cos(a) };
  }
  m.vy = (m.vy ?? 0) + (vy - (m.vy ?? 0)) * 0.12;
  m.vel = { x: m.dir.x * m.M.speed, y: m.vy, z: m.dir.z * m.M.speed };
  if (!m.M.low || m.ghost) return;
  if (m.age % 4 === 0) { const h = quiet(() => rayBloc(m.dim, add(m.pos, { x: m.dir.x * 10, y: 40, z: m.dir.z * 10 }), { x: 0, y: -1, z: 0 }, { maxDistance: 90, includePassableBlocks: false })); m.floor = h ? h.block.location.y + 14 : undefined; }
  m.vel.y = Math.max(-0.5, Math.min(0.6, (Math.max(m.base, m.floor ?? -99) - m.pos.y) * 0.1)); // suit le relief
  if (m.wave !== undefined) { const w = Math.sin(m.age * 0.16 + m.wave) * 0.34; m.vel = { x: m.vel.x - m.dir.z * w, y: m.vel.y + Math.cos(m.age * 0.21 + m.wave) * 0.1, z: m.vel.z + m.dir.x * w }; }
}
/** Bombe unique, visée au bloc près : la chute est calculée pour finir sur la cible */
let bombs = [];
function release(m) {
  const pos = add(m.pos, { x: 0, y: -3, z: 0 }), drop_ = pos.y - m.to.y, G = 0.05, T = Math.max(12, Math.ceil(Math.sqrt((2 * drop_) / G)));
  const o = { v: m.v, k: m.k, blank: m.blank, dim: m.dim, owner: m.owner, to: m.to, M: { t: m.v === 8 ? 4 : 1 }, pos, vel: { x: (m.to.x - pos.x) / T, y: 0, z: (m.to.z - pos.z) / T }, dir: { x: 0, y: -1, z: 0 }, G, age: 0, T, entity: m.v === 30 ? visual(m.dim, "arsenal:bombe_mop", pos, undefined, { x: 0, y: -1, z: 0 }) : visual(m.dim, "arsenal:bombe_lourde", pos, m.v) };
  bombs.push(o);
  sound(m.dim, "tube_verrou", pos, 4, 0.6);
  system.runTimeout(() => tell(m.dim, m.to, 110, (q, d) => own(q, "bombe_lourde", Math.max(0.3, 1 - d / 130))), Math.max(0, T - 66));
}
function stepBomb(o) {
  o.age++; o.vel.y -= o.G;
  const s = len(o.vel), hit = quiet(() => rayBloc(o.dim, o.pos, norm(o.vel), { maxDistance: s, includePassableBlocks: false }));
  if (o.v === 4 && o.pos.y - o.to.y < 30) { drop(o.entity); split(o); return false; }
  if (!hit && o.pos.y < -80) { drop(o.entity); return false; }
  if (hit) { drop(o.entity); const at = add(hit.block.location, hit.faceLocation); tell(o.dim, at, 60, (q, d) => shake(q, 1.4 * (1 - d / 70), 1.2, "positional")); impact(o, add(at, { x: 0, y: 0.3, z: 0 })); return false; }
  o.pos = add(o.pos, o.vel); follow(o);
  fx(o.dim, "condensation", o.pos);
  return true;
}
function strafe(m) {
  if (m.rem < 44 && !m.gun) { m.gun = true; report(m.dim, m.to, "gau_passe", "gau_passe_loin", 1.8, 320, undefined, "basse_lourd"); }
  const k = (44 - m.rem) / 44;
  if (k < 0 || k > 1) return;
  const nose = add(m.pos, mul(m.dir, 5));
  fx(m.dim, "douille_grosse", add(m.pos, { x: 0, y: -1.5, z: 0 }), { direction: { x: rnd(0.4), y: -0.4, z: rnd(0.4) } });
  fx(m.dim, "exp_flash", nose, { taille: 0.4 });
  for (let i = 0; i < 3; i++) {
    const s = -22 + 44 * k + rnd(2), w = rnd(3.2), g = ground(m, m.to.x + m.dir.x * s - m.dir.z * w, m.to.z + m.dir.z * s + m.dir.x * w, m.to.y);
    if (!g) continue;
    const d = sub(g, nose), l = len(d);
    if (i === 0) fx(m.dim, "tracante", nose, { direction: norm(d), vitesse: 160, duree: Math.min(0.6, l / 160) });
    fx(m.dim, "exp_etincelles", g, { taille: 0.5 }); fx(m.dim, "exp_poussiere", g, { taille: 0.45 });
    const A = m.v, heavy = A === 3;
    if (heavy) { fx(m.dim, "exp_boule", g, { taille: 0.5 }); if (i === 0 && m.age % 3 === 0) sound(m.dim, "explosion_grenade", g, 2, 1.2); }
    if (destruction() && Math.random() < (heavy ? 0.5 : A === 1 ? 0.55 : 0.3)) quiet(() => souffler(m.dim, A === 1 ? add(g, { x: 0, y: -2, z: 0 }) : g, heavy ? 2.4 : A === 1 ? 1.8 : 1.3, { breaksBlocks: true }));
    if (A === 2 && destruction()) quiet(() => { const b = m.dim.getBlock(g); if (b?.isAir) b.setType("minecraft:fire"); });
    for (const e of quiet(() => m.dim.getEntities({ location: g, maxDistance: heavy ? 3.4 : 2.4, excludeTypes: IGNORE })) ?? []) quiet(() => { e.applyDamage(A === 1 ? 22 : 14, { cause: EntityDamageCause.entityExplosion }); if (A === 2) e.setOnFire(7, true); });
  }
}
function reveal(m) {
  const NAMES = { cc: (EN ? "Command Center" : "Centre de commande"), ciws: (EN ? "Gatling Turret" : "Tourelle Gatling"), lrm: (EN ? "Rocket Launcher" : "Lance-roquettes"), lm: (EN ? "Missile launcher" : "Rampe de missiles"), dca: (EN ? "Air defense" : "DCA"), radar: "Radar" };
  const list = bases.filter((b) => b.d === m.dim.id && !friend(m.oid, b.o) && flat(top(b), m.to) < 160).map((b) => ({ d: b.d, x: b.x, z: b.z, n: (EN ? `${b.on}'s ${b.k === "art" ? fiche(b)?.n ?? "Artillery" : NAMES[b.k]}` : `${b.k === "art" ? fiche(b)?.n ?? "Artillerie" : NAMES[b.k]} de ${b.on}`), y: b.y, end: Date.now() + 9e5 }));
  intel[m.oid] = [...list, ...(intel[m.oid] ?? []).filter((e) => !list.some((o) => o.x === e.x && o.z === e.z))].slice(0, 30);
  news(m, list.length ? (EN ? `§b${list.length} installation(s) spotted` : `§b${list.length} installation(s) repérée(s)`) : (EN ? "§bRecon: no enemy installation" : "§bReconnaissance : aucune installation ennemie"));
  quiet(() => { if (m.owner?.isValid && list.length) m.owner.sendMessage((EN ? "§b[RECON] §7Installations spotted, added to your radar:\n" : "§b[RECO] §7Installations repérées, ajoutées à ton radar :\n") + list.slice(0, 10).map((e) => `§8- §f${e.n} §7: ${e.x} ${e.y} ${e.z}`).join("\n")); });
}

// ===================== TIR SUR CE QUI VOLE =====================
/** Balle ou missile d'épaule : renvoie vrai si un appareil ou un missile est touché entre from et from + d */
export function hitAir(dim, from, d, dmg, shooter, margin = 0) {
  if (toucheSonde(dim, from, d, dmg)) return true;
  if (!flying.length) return false;
  const l = len(d), u = l > 0.001 ? mul(d, 1 / l) : d;
  for (const m of flying) {
    if (!m.entity || m.phase === "crash" || m.dim.id !== dim.id || (m.habite && m.dedans(shooter?.id))) continue;
    const t = sub(m.pos, from), k = Math.max(0, Math.min(l, t.x * u.x + t.y * u.y + t.z * u.z));
    if (len(sub(t, mul(u, k))) > (m.size ?? 1.5) + margin) continue;
    fx(dim, "etincelles", m.pos, { direction: mul(u, -1) });
    m.hp = (m.hp ?? 45) - dmg;
    if (shooter?.typeId === "minecraft:player") own(shooter, "touche", 0.6);
    if (m.hp <= 0) { shoot(m, "joueur"); if (shooter?.typeId === "minecraft:player") { own(shooter, "elimine"); hud(shooter, (EN ? `§a${m.plane ? m.M.n + " shot down" : "Missile destroyed"} !` : `§a${m.plane ? m.M.n + " abattu" : "Missile détruit"} !`), 60); } }
    return true;
  }
  return false;
}
export function blastAir(dim, pos, radius, dmg, shooter) {
  for (const m of flying) if (m.plane && !(m.habite && m.dedans(shooter?.id)) && m.entity && m.phase !== "crash" && !(m.wave !== undefined && (shooter?.id ?? FOE) === m.oid) && m.dim.id === dim.id && len(sub(m.pos, pos)) < radius * 0.7 + m.size) { m.hp -= dmg * 2; if (m.hp <= 0) { shoot(m, "joueur"); if (shooter?.typeId === "minecraft:player") hud(shooter, (EN ? `§a${m.M.n} shot down!` : `§a${m.M.n} abattu !`), 60); } }
}
export const isAir = (e) => e.typeId === "arsenal:fpv" || e.typeId === "arsenal:drone_cam" || Object.values(PLANES).some((P) => P.type === e.typeId);
/** Touché : l'appareil ou le missile tombe en flammes et s'écrase */
/** @param {any} m @param {string} [by] */
export function shoot(m, by) {
  if (m.phase === "crash") return; if (m.habite) { m.abattu(by); return; }
  killed(m, by); if (by === "joueur") remonterVers(m);
  if (m.plane) news(m, (EN ? `§cYour ${m.M.n.toLowerCase()} was shot down` : `§cTon ${m.M.n.toLowerCase()} a été abattu`));
  strikeDown(m);
}

// ===================== BOUCLE ET ÉVÉNEMENTS =====================
world.afterEvents.playerSwingStart.subscribe(({ player, heldItemStack, swingSource }) => {
  if (heldItemStack?.typeId !== TABLET || (swingSource !== EntitySwingSource.Attack && swingSource !== EntitySwingSource.Mine)) return;
  const s = /** @type {any} */ (state(player)), now = system.currentTick;
  if (now < (s.radarNext ?? 0)) return;
  s.radarNext = now + 10; if (now >= s.menu && !s.console && !s.vue && !s.fpv && !s.tourelle) openConsole(player);
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (system.currentTick < state(p).menu) return;
  if (itemStack.typeId === TABLET) { if (p.isSneaking) return openConsole(p); own(p, "clic"); command(p).catch(() => { state(p).menu = 0; }); }
  if (itemStack.typeId === SWARM) { swarmMenu(p).catch(() => { state(p).menu = 0; }); return; }
  const kind = Object.keys(PLANES).find((k) => PLANES[k].id === itemStack.typeId);
  const raz = () => { state(p).menu = 0; };
  if (kind) airMenu(p, undefined, undefined, kind).catch(raz);
  else if (itemStack.typeId === "arsenal:b_mop") airMenu(p, undefined, undefined, "furtif", 30).catch(raz);
  else if (itemStack.typeId === "arsenal:avion_porteur") pickTarget(p).then((t) => (t ? carrier(p, t) : undefined)).catch(raz);
});
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => {
  if (!entity.isValid) return;
  if ((isAir(entity) || entity.typeId === "arsenal:balistique" || entity.typeId === "arsenal:bombe_lourde" || entity.typeId === "arsenal:roquette_sol_vol") && !bombs.some((o) => o.entity?.id === entity.id) && !flying.some((m) => m.entity?.id === entity.id)) entity.remove();
}), 5));
system.runTimeout(() => { allies = quiet(() => JSON.parse(lireMonde("arsenal:allies") ?? "{}")) ?? {}; const old = quiet(() => JSON.parse(lireMonde("arsenal:renseignements") ?? "null")); if (old) { sites = old.s ?? {}; intel = old.i ?? {}; } }, 1);
let kept = "";
/** Garde les sites de tir et les repérages d'une partie à l'autre */
export function snapshot() { const txt = JSON.stringify({ s: sites, i: intel }); if (txt !== kept) { kept = txt; quiet(() => garderMonde("arsenal:renseignements", txt)); } }
boucle(() => {
  const now = system.currentTick;
  bombs = bombs.filter((o) => { try { return stepBomb(o); } catch (e) { noter(e); drop(o.entity); return false; } });
  if (now % 5 === 0 && flying.length) scan();
  if (now % 4 === 0) for (const p of gens()) quiet(() => tablet(p, now));
  if (now % 600 === 0) for (const k of Object.keys(intel)) intel[k] = intel[k].filter((e) => e.end > Date.now());
}, 1);
