import { rayBloc, rayEntites } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { ART } from "./pieces.js";
import { calme, laisse } from "./calme.js";
import { world, system, ItemStack, GameMode, EntityDamageCause, EntitySwingSource, MolangVariableMap, EasingType, EquipmentSlot, InputMode, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import "./missiles.js";
import { trainer } from "./trainee.js";
import { balleReseau } from "./reseaux.js";
import "./fpv.js";
import "./secours.js";
import "./confort.js";
import { zero, lead, mortar, fireMortar, flame, jam, smoke, smoky, thermite } from "./plus.js";
import { graze } from "./appui.js";
import { detonate as detonateFpv } from "./fpv.js";
import { hitAir, blastAir, isAir, friend } from "./radar.js";
import { secousse } from "./reacteur.js";
import { equipeDe, equipeT, jeu } from "./equipes.js";
import { lieuProche } from "./troupes.js";
import { souffleMats } from "./forts.js";
import "./bataille.js";
import "./postes.js";
import "./orbite.js";
import "./equipage.js";
import "./terrain.js";
import "./tntwars.js";
import "./habits.js";
import "./vivant.js";
import "./aide.js";
import "./face.js";
import "./essai.js";
import "./retouches.js";
import "./vehicules.js";
import "./aventure.js";
import "./mini_usines.js";
import "./chantier.js";
import "./pas.js";
import { SLOTS, CRAFTS, NAMES, EXPO } from "./donnees.js";
import { RECHARGE } from "./recharges.js";
const boucle = boucles("main");

// ===================== RÉGLAGES =====================
// every / reload : ticks (20 = 1 s) · spread : degrés · speed : blocs/tick · zoom : champ de vision en visée
export const GUNS = {
  "arsenal:pistolet":        { clip: "arsenal:chargeur_pistolet", mag: 20, every: 2, pj: .67, dmg: 5, range: 60, speed: 18, spread: 1.6, bloom: 0.35, reload: 40, zoom: 52, snd: "pistolet", tail: 1, rec: 1.0, side: 0.5, shake: 0.07, bass: "basse_leger" },
  "arsenal:smg":             { clip: "arsenal:chargeur_smg", mag: 40, every: 1, pj: .7, dmg: 3.5, range: 46, court: true, mobile: true, speed: 19, spread: 1.7, bloom: 0.16, reload: 52, zoom: 50, snd: "smg", tail: 1, rec: 0.5, side: 0.45, shake: 0.05, bass: "basse_leger" },
  "arsenal:fusil_assaut":    { clip: "arsenal:chargeur_assaut", mag: 30, every: 2, pj: .52, dmg: 8, range: 128, speed: 36, spread: 0.8, bloom: 0.24, reload: 60, zoom: 44, snd: "assaut", tail: 1, rec: 0.85, side: 0.45, shake: 0.09, bass: "basse_lourd" },
  "arsenal:mitrailleuse":    { clip: "arsenal:caisson_mitrailleuse", mag: 100, every: 2, pj: .46, dmg: 10, range: 140, speed: 34, appui: true, spread: 3.4, bloom: 0.1, reload: 108, zoom: 46, snd: "lourd", tail: 1, rec: 0.75, side: 0.6, shake: 0.12, bass: "basse_lourd" },
  "arsenal:minigun":         { clip: "arsenal:caisson_minigun", mag: 300, every: 1, burst: 2, pj: .24, dmg: 7, range: 100, speed: 34, spread: 2.2, bloom: 0, reload: 110, spinup: 14, zoom: 55, snd: "minigun", loop: 160, chauffe: 110, tail: 1, rec: 0.3, side: 0.5, shake: 0.16 },
  "arsenal:pompe_auto":      { clip: "arsenal:chargeur_pompe", mag: 12, every: 7, dmg: 4, pellets: 9, range: 36, speed: 15, spread: 4.2, bloom: 0.3, reload: 70, zoom: 52, snd: "pompe", rec: 3.4, side: 1.2, shake: 0.3, bass: "basse_enorme" },
  "arsenal:sniper":          { clip: "arsenal:chargeur_sniper", mag: 5, every: 22, dmg: 36, range: 340, speed: 56, spread: 2.5, aim: 0.006, bloom: 0, reload: 76, zoom: 30, levels: [4, 8, 16, 24], cran: 1, semi: true, pierce: 3, snd: "sniper", rec: 6.0, side: 1.4, shake: 0.45, bass: "basse_enorme" },
  "arsenal:lance_roquettes": { ammo: "arsenal:roquette", mag: 1, every: 10, reload: 76, zoom: 48, semi: true, spread: 0.5, projectile: "rocket", snd: "roquette", rec: 4.0, side: 1.5, shake: 0.45, bass: "basse_enorme" },
  "arsenal:lance_missiles":  { ammo: "arsenal:missile", mag: 1, every: 10, reload: 88, zoom: 40, semi: true, spread: 0, projectile: "missile", snd: "roquette", rec: 3.0, side: 1.0, shake: 0.4, bass: "basse_enorme" },
  "arsenal:lance_grenades":  { ammo: "arsenal:grenade_40mm", mag: 6, every: 8, reload: 96, zoom: 52, spread: 0.8, projectile: "gl", snd: "lance_grenades", rec: 2.6, side: 0.9, shake: 0.2, bass: "basse_lourd" },
  "arsenal:dmr":             { clip: "arsenal:chargeur_dmr", mag: 20, every: 4, pj: .43, dmg: 17, range: 190, speed: 42, spread: 1.9, aim: 0.014, bloom: 0.3, reload: 64, zoom: 30, levels: [2.5, 4, 6], semi: true, brass: true, pierce: 2, snd: "dmr", rec: 2.5, side: 0.8, shake: 0.2, bass: "basse_lourd" },
  "arsenal:antimateriel":    { clip: "arsenal:chargeur_antimateriel", mag: 5, every: 15, dmg: 62, range: 300, speed: 54, spread: 4.5, aim: 0.008, bloom: 0, reload: 92, zoom: 30, levels: [2.5, 6, 12], semi: true, brass: true, pierce: 5, ap: true, heavy: true, snd: "antimat", rec: 8.5, side: 2, shake: 0.6, bass: "basse_enorme" },
  "arsenal:lance_flammes":   { clip: "arsenal:reservoir", mag: 160, every: 1, dmg: 1.2, range: 14, spread: 3, bloom: 0, reload: 88, zoom: 54, snd: "flammes", loop: 43, tail: 1, rec: 0.05, side: 0.06, shake: 0.03, flame: true },
  "arsenal:antidrone":       { clip: "arsenal:batterie", mag: 200, every: 1, range: 150, spread: 0, bloom: 0, reload: 70, zoom: 44, snd: "brouille", loop: 39, tail: 1, rec: 0, side: 0, shake: 0, jam: true },
  "arsenal:mortier":         { ammo: "arsenal:obus_mortier", mag: 1, every: 10, reload: 64, zoom: 58, semi: true, spread: 0, projectile: "mortier", snd: "mortier", rec: 3.6, side: 1.0, shake: 0.4, bass: "basse_enorme" },
};
export const CLIPS = {
  "arsenal:chargeur_dmr": { ammo: "arsenal:balle_lourde", size: 20 },
  "arsenal:chargeur_antimateriel": { ammo: "arsenal:balle_127", size: 5 },
  "arsenal:reservoir": { ammo: "arsenal:carburant", size: 160 },
  "arsenal:batterie": { ammo: "minecraft:redstone", size: 200 },
  "arsenal:chargeur_pistolet": { ammo: "arsenal:balle_9mm", size: 20 },
  "arsenal:chargeur_smg": { ammo: "arsenal:balle_9mm", size: 40 },
  "arsenal:chargeur_assaut": { ammo: "arsenal:balle_556", size: 30 },
  "arsenal:caisson_mitrailleuse": { ammo: "arsenal:balle_lourde", size: 100 },
  "arsenal:caisson_minigun": { ammo: "arsenal:balle_556", size: 300 },
  "arsenal:chargeur_pompe": { ammo: "arsenal:cartouche", size: 12 },
  "arsenal:chargeur_sniper": { ammo: "arsenal:balle_sniper", size: 5 },
};
const BLAST = {
  rocket:  { power: 4,   radius: 7.5, dmg: 42, fire: true,  size: 1.25, snd: "explosion" },
  missile: { power: 4.5, radius: 8.5, dmg: 56, fire: true,  size: 1.45, snd: "explosion" },
  grenade: { power: 2,   radius: 7.5, dmg: 30, fire: false, size: 0.85, snd: "explosion_grenade" },
  gl:      { power: 2.2, radius: 6,   dmg: 24, fire: false, size: 0.8,  snd: "explosion_grenade" },
  flash:   { power: 0, radius: 0, dmg: 0, fire: false, size: 0.8, snd: "aveuglante" },
  mortier: { power: 3.4, radius: 8,   dmg: 42, fire: false, size: 1.25, snd: "explosion" },
  c4:      { power: 5.5, radius: 9.5, dmg: 64, fire: false, size: 1.6,  snd: "explosion" },
};
const FLIGHT = {
  rocket:  { type: "arsenal:roquette_vol", speed: 1.3, max: 3.2, accel: 0.14, gravity: 0.004, life: 120 },
  missile: { type: "arsenal:missile_vol", speed: 0.9, max: 2.3, accel: 0.07, gravity: 0, life: 200 },
  grenade: { type: "arsenal:grenade_vol", speed: 1.05, gravity: 0.05, life: 60, bounce: true },
  flash:   { type: "arsenal:flash_vol", speed: 1.05, gravity: 0.05, life: 36, bounce: true },
  lacrymo: { type: "arsenal:lacrymo_vol", speed: 1.05, gravity: 0.05, life: 38, bounce: true },
  toxique: { type: "arsenal:toxique_vol", speed: 1.05, gravity: 0.05, life: 38, bounce: true },
  fumigene: { type: "arsenal:fumigene_vol", speed: 1.05, gravity: 0.05, life: 34, bounce: true },
  incendiaire: { type: "arsenal:incendiaire_vol", speed: 1.05, gravity: 0.05, life: 40, bounce: true },
  gl:      { type: "arsenal:obus_vol", speed: 1.7, gravity: 0.045, life: 120 },
};
export const KIT = [...Object.keys(GUNS).map((id) => [id, 1]), ...Object.keys(CLIPS).map((id) => [id, 1]),
  ["arsenal:balle_9mm", 64], ["arsenal:balle_556", 64], ["arsenal:balle_lourde", 64], ["arsenal:cartouche", 48],
  ["arsenal:balle_sniper", 20], ["arsenal:roquette", 8], ["arsenal:missile", 8], ["arsenal:grenade_40mm", 24], ["arsenal:balle_127", 20], ["arsenal:obus_mortier", 16], ["arsenal:carburant", 64], ["minecraft:redstone", 64]];
export const KIT_GEAR = [["arsenal:manuel", 1], ["arsenal:registre_pays", 1], ["arsenal:drone_fpv", 8], ["arsenal:trousse", 8], ["arsenal:mine", 16], ["arsenal:grenade_fumigene", 16], ["arsenal:grenade_incendiaire", 16], ["arsenal:vision", 1], ["arsenal:grenade", 16], ["arsenal:grenade_flash", 16], ["arsenal:grenade_lacrymo", 16], ["arsenal:grenade_toxique", 16], ["arsenal:c4", 16], ["arsenal:detonateur", 1],
  ["arsenal:gilet", 1], ["arsenal:gilet_lourd", 1], ["arsenal:masque", 1], ["arsenal:jumelles", 1], ["arsenal:etabli", 1], ["arsenal:piece", 64]];

// Icônes du HUD (police glyph_E4)
const ICON = { "arsenal:balle_9mm": "\uE400", "arsenal:balle_556": "\uE401", "arsenal:balle_lourde": "\uE402", "arsenal:cartouche": "\uE403",
  "arsenal:balle_sniper": "\uE404", "arsenal:roquette": "\uE405", "arsenal:missile": "\uE406", "arsenal:grenade_40mm": "\uE407", "arsenal:balle_127": "\uE40C", "arsenal:carburant": "\uE40D", "minecraft:redstone": "\uE40E", "arsenal:obus_mortier": "\uE40F" };
const I_MAG = "\uE408", I_SKULL = "\uE409", I_LOCK = "\uE40A", I_C4 = "\uE40B";

const FLYING = [...Object.values(FLIGHT).map((f) => f.type), "arsenal:bombe_vol", "arsenal:debris"];
export const IGNORE = ["arsenal:temoin", "arsenal:ecran_carte", "arsenal:consigne", ...Object.keys(ART).map((k) => k.replace("arsenal:", "arsenal:piece_")), "arsenal:obus_art", "arsenal:roquette_art", "arsenal:filet_haut", "arsenal:canon_tnt", "arsenal:obus_tnt", "arsenal:gyrophare", "arsenal:deflagration", "arsenal:holo_base", "arsenal:holo_petite", "arsenal:panneau_eau", "arsenal:panneau_def", "arsenal:panneau_dc", "arsenal:bandeau", "arsenal:brahmos", "arsenal:dark_eagle", "arsenal:m51", "arsenal:ecran_vif", "arsenal:cadre_vif", "arsenal:petits_ecrans", "arsenal:etat_vif", "arsenal:radar_vif", "arsenal:table_vif", "arsenal:scalp", "arsenal:iskander", "arsenal:avangard", "arsenal:sarmat", "arsenal:bombe_mop", "arsenal:intercepteur_haut", "arsenal:furtif", "arsenal:cabine", "arsenal:porte_blindee", "arsenal:soudeur", "arsenal:plateforme", "arsenal:module_pose", "arsenal:organe", "arsenal:borne_tp", "arsenal:barriere", "arsenal:canon_em", "arsenal:satellite", "arsenal:marteau", "arsenal:charge", "arsenal:voile", "arsenal:faisceau", "arsenal:espace", "arsenal:planete", "arsenal:porte_zircon", "arsenal:porte_lourd", "arsenal:silo", "arsenal:trappe", "arsenal:mat_brouilleur", "arsenal:leurre", "arsenal:leurre_radar", "arsenal:dague", "arsenal:zircon", "arsenal:noisetier", "arsenal:ogive", "arsenal:porteur", "arsenal:centre_tour", "arsenal:guidage_pose", "arsenal:cable_pose", "minecraft:item", "minecraft:xp_orb", "arsenal:expo", "arsenal:ecran_radar", "arsenal:ecran_pix", "arsenal:ecran_cadre", "arsenal:ecran_etat", "arsenal:radar_mural", "arsenal:holo", "arsenal:holo_vif", "arsenal:bouclier", "arsenal:rayon", "arsenal:table_tac", "arsenal:reacteur", "arsenal:relais", "arsenal:largage", "arsenal:sonde", "arsenal:camera_mat", "arsenal:drone_cam", "arsenal:antenne", "arsenal:rampe", "arsenal:tourelle", "arsenal:c4_colle", "arsenal:balistique", "arsenal:bombe_lourde", "arsenal:gatling_tour", "arsenal:lrm_tour", "arsenal:mine_posee", "arsenal:fpv", "arsenal:roquette_sol_vol", ...FLYING];
const SCOPE_SNIPER = "\uE4F0", SCOPE_X4 = "\uE4F1", MASK_VIEW = "\uE4F2", BINO_VIEW = "\uE4F3", FPV_VIEW = "\uE4F4", HEAT_VIEW = "\uE4F5", CAM_VIEW = "\uE4F6", GUN_VIEW = "\uE4F7";
const AIR = "minecraft:air";

// ===================== OPTIONS =====================
/** Options de chaque joueur. head : titre de rubrique */
const OPT$ = () => ({
  vol: { head: (EN ? "Sound" : "Son"), n: (EN ? "Arsenal volume (%)" : "Volume de l'Arsenal (%)"), max: 150, v: 100 },
  menus: { head: (EN ? "Menus" : "Menus"), n: (EN ? "Arsenal menu style (off: the game's own menus)" : "Menus au style de l'Arsenal (non : les menus du jeu)"), v: true },
  accpays: { head: (EN ? "Shortcuts" : "Raccourcis"), n: (EN ? "Sneak 3 times quickly: open my country" : "S'accroupir 3 fois vite : ouvrir mon pays"), v: true },
  recul: { head: (EN ? "Comfort" : "Confort"), n: (EN ? "Recoil of my weapons (%)" : "Recul de mes armes (%)"), max: 150, v: 100 },
  conduite: { head: (EN ? "Vehicles" : "Véhicules"), n: (EN ? "Driving" : "Conduite"), list: [(EN ? "Full: weight, drift, triggers" : "Complète : poids, élan, gâchettes"), (EN ? "Simple: the game's own, goes where you look" : "Simple : celle du jeu, va où tu regardes")], v: 0 },
  plans: { n: (EN ? "Two-second camera shot on my big hits" : "Plan caméra de deux secondes sur mes gros coups"), v: true },
  secousse: { n: (EN ? "Screen shake (%)" : "Secousses de l'écran (%)"), max: 150, v: 100 },
  vite: { n: (EN ? "Short reloads (30% faster)" : "Rechargements courts (30 % plus rapides)"), v: false },
  auto: { n: (EN ? "Reload by itself when the gun is empty" : "Recharger tout seul quand l'arme est vide"), v: true },
  hud: { head: (EN ? "Display" : "Affichage"), n: (EN ? "Ammo on screen" : "Munitions à l'écran"), v: true },
  statut: { n: (EN ? "Battery status when I look at it" : "État d'une batterie quand je la regarde"), v: true },
  souris: { n: (EN ? "Cursor speed on the radar screen (%)" : "Vitesse du curseur sur l'écran radar (%)"), max: 250, v: 100 },
  carte: { n: (EN ? "Brightness of the country map (%)" : "Luminosité de la carte des pays (%)"), max: 200, v: 100 },
  libre: { head: (EN ? "In creative" : "En créatif"), n: (EN ? "Reloading" : "Rechargement"), list: [(EN ? "Never" : "Jamais"), (EN ? "Launchers only" : "Lanceurs seulement"), (EN ? "Always, like in survival" : "Toujours, comme en survie")], v: 1 },
});
export let OPT = OPT$(); bilingue(OPT$, () => OPT, (v) => { OPT = v; });
/** Options communes au monde */
const WORLD$ = () => ({
  destruction: { n: (EN ? "Explosions break blocks" : "Les explosions cassent les blocs"), v: true },
  nucleaire: { n: (EN ? "Nuclear weapons allowed" : "Armes nucléaires autorisées"), v: true },
  degats: { n: (EN ? "Bullet damage (%)" : "Dégâts des balles (%)"), min: 20, max: 200, v: 100 },
  souffle: { n: (EN ? "Explosion power (%)" : "Puissance des explosions (%)"), min: 20, max: 200, v: 100 },
  recul: { n: (EN ? "Global recoil (%)" : "Recul général (%)"), max: 300, v: 100 },
  defense: { n: (EN ? "Air defense difficulty" : "Difficulté de la défense aérienne"), list: [(EN ? "Easy: air defense hits almost everything" : "Facile : la DCA touche presque tout"), (EN ? "Normal" : "Normale"), (EN ? "Realistic: radar horizon, limited guidance, misses" : "Réaliste : horizon radar, guidage limité, ratés")], v: 2 },
  camps: { n: (EN ? "Enemy camps to raid in the world" : "Camps ennemis à piller dans le monde"), v: true },
  evenements: { n: (EN ? "Events (supply drop, convoy, zone to hold)" : "Événements (largage, convoi, zone à tenir)"), list: [(EN ? "Never" : "Jamais"), (EN ? "Rare: about every hour" : "Rares : toutes les heures environ"), (EN ? "Normal: about every half hour" : "Normaux : toutes les demi-heures environ")], v: 2 },
  loin: { n: (EN ? "Long-range cameras (the player becomes a spectator while watching)" : "Caméras à longue distance (le joueur devient spectateur le temps de regarder)"), v: true },
  effets: { n: (EN ? "Particle amount (%), lower it if the game lags" : "Quantité de particules (%), à baisser si ça rame"), min: 20, max: 100, v: 100 },
  secours: { n: (EN ? "Fallback motion (if tubes and turrets stay frozen)" : "Mouvements de secours (si tubes et tourelles restent figés)"), v: false },
  qualite: { n: (EN ? "Display" : "Affichage"), list: [(EN ? "Smooth: everything that matters, nothing more" : "Fluide : tout ce qui compte, rien de trop"), (EN ? "Beautiful: more sparks and debris" : "Beau : plus d'étincelles et de débris")], v: 0 },
});
export let WORLD = WORLD$(); bilingue(WORLD$, () => WORLD, (v) => { WORLD = v; });
const choices = new Map(), worldly = new Map();
export function opt(p, k) {
  let o = choices.get(p.id);
  if (!o) choices.set(p.id, (o = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:options") ?? "{}"))) ?? {}));
  return o[k] ?? OPT[k].v;
}
export function setOpt(p, all) { choices.set(p.id, all); quiet(() => p.setDynamicProperty("arsenal:options", JSON.stringify(all))); }
export function world_(k) { let v = worldly.get(k); if (v === undefined) worldly.set(k, (v = quiet(() => world.getDynamicProperty("arsenal:" + k)) ?? WORLD[k].v)); return v; }
export function setWorld(k, v) { worldly.set(k, v); quiet(() => world.setDynamicProperty("arsenal:" + k, v)); }
export const setRecoil = () => { recoilSetting = undefined; };
const loudness = (p) => opt(p, "vol") / 100;
/** Particules qui portent une information : jamais réduites */
const VITAL = /trainee|flash|boule|onde|coeur_|colonne_feu|brasier|tracante|laser|cible|voyant|souffle|flamme/;

// ===================== OUTILS =====================
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const len = (a) => Math.hypot(a.x, a.y, a.z);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const rnd = (k) => (Math.random() - 0.5) * k;
const quiet = (f) => { try { return f(); } catch (e) { noter(e); return undefined; } };
const short = (id) => id.slice(8);
const NORMAL = { Up: [0, 1, 0], Down: [0, -1, 0], North: [0, 0, -1], South: [0, 0, 1], East: [1, 0, 0], West: [-1, 0, 0] };
const axisOf = (face) => (face === "Up" || face === "Down" ? "y" : face === "East" || face === "West" ? "x" : "z");

const states = new Map();
function state(p) {
  let s = states.get(p.id);
  if (!s) states.set(p.id, (s = { firing: null, next: 0, bloom: 0, lastShot: 0, reload: null, n: 0, pose: "", zoom: 0, lock: null, hud: "", rx: 0, ry: 0, back: 0, deaf: 0, scope: "", mods: "", gid: "", g: undefined, menu: 0 }));
  return s;
}
const destruction = () => !!jeu.t || world_("destruction") !== false;
/** Explosion qui casse sans rien laisser tomber : des milliers d'objets au sol faisaient ramer. Coffres et inventaires gardent leur contenu */
function souffler(dim, at, power, o) {
  if (o?.breaksBlocks && sauf(at)) o = { ...o, breaksBlocks: false, causesFire: false }; // le sol tient sous les objectifs d'une mission : sinon la cible renaît chaque fois plus bas
  const r = world.gameRules, v = quiet(() => r.doTileDrops);
  if (v) quiet(() => { r.doTileDrops = false; });
  quiet(() => dim.createExplosion(at, power, o));
  if (v) quiet(() => { r.doTileDrops = true; });
}
const sauf = (at) => { try { return !!jeu.b?.camp && lieuProche(at); } catch { return false; } };
const creative = (p) => p.getGameMode() === GameMode.Creative;
const container = (p) => p.getComponent("minecraft:inventory")?.container;
const held = (p) => container(p)?.getItem(p.selectedSlotIndex);

/** Plus aucune fumée qui traîne : ni colonne, ni nuage d'explosion. Restent les flammes, les éclats, la grenade fumigène, et la traînée de quinze secondes des missiles */
const FUMEE = new Set(["trainee_noire", "trainee_missile", "sillage_noir", "sillage_blanc", "sillage_sam", "epave_fumee", "colonne_noire", "fumee_etage", "fumee_canon", "exp_fumee", "exp_colonne", "exp_poussiere", "leurre_fumee", "jet_fumee", "poussiere_noire", "vapeur", "condensation", "anneau_nuage", "lancement", "souffle_geant", "nuke_souffle", "vague_terre", "onde_sol", "gaz_propulseur", "exp_gerbe"]);
export const beau = () => Number(world_("qualite")) === 1;
function fx(dim, name, pos, vars) {
  if (FUMEE.has(name)) return;
  const part = Number(world_("effets")) * (beau() ? 1 : 0.6);
  if (part < 100 && Math.random() * 100 > part && !VITAL.test(name)) return;
  quiet(() => {
    let m;
    if (vars) {
      m = new MolangVariableMap();
      for (const [k, v] of Object.entries(vars)) typeof v === "number" ? m.setFloat("variable." + k, v) : m.setVector3("variable." + k, v);
    }
    dim.spawnParticle("arsenal:" + name, pos, m);
  });
}
const deaf = (o) => state(o).deaf > system.currentTick;
const MUFFLED = new Set(["pistolet", "smg", "assaut", "lourd", "pompe", "sniper", "minigun", "roquette", "lance_grenades", "explosion", "dmr", "antimat", "mortier"]);
/** Version d'un son telle qu'on l'entend les oreilles qui sifflent */
function hears(o, name) { const [n, k] = heard(o, name); return [n, k * loudness(o)]; }
function heard(o, name) {
  if (!deaf(o)) return [name, 1];
  const base = name.startsWith("explosion") || name === "aveuglante" ? "explosion" : name.replace(/_(loin|queue)$/, "");
  return MUFFLED.has(base) ? [base + "_sourd", 0.6] : [name, 0.12];
}
/** Sons entretenus ou coupés net par le mod : ils ne prennent jamais de retard */
const EN_BOUCLE = /minigun|avion_chute|flammes|ciws_tir|brouille|sirene|alarme|helice|moteur|fpv|vol_|_ras/;
function sound(dim, name, pos, volume = 1, pitch = 1) {
  const id = name.includes(".") ? name : "arsenal." + name, tone = pitch * (1 + rnd(0.08)), reach = 24 * Math.max(1, volume);
  for (const o of gens()) quiet(() => {
    if (o.dimension.id !== dim.id) return; const d = len(sub(o.location, pos)); if (d >= reach || !laisse(o, name, d, true)) return;
    const jouer = () => o.playSound(id, { location: pos, volume: volume * (deaf(o) ? 0.12 : 1) * loudness(o), pitch: tone });
    if (d < 34 || EN_BOUCLE.test(id)) jouer(); else system.runTimeout(() => quiet(jouer), Math.round(d / 17)); // le son file à 340 m/s : de loin, on voit avant d'entendre
  });
}
/** Un bruit placé, pour un seul joueur */
const pour = (o, name, pos, volume = 1, pitch = 1) => quiet(() => { if (!laisse(o, name, 0, true)) return; const [n, k] = heard(o, name); o.playSound("arsenal." + n, { location: pos, volume: volume * k * loudness(o), pitch }); });
const own = (p, name, volume = 1, pitch = 1) => quiet(() => laisse(p, name) && p.playSound("arsenal." + name, { volume: volume * (deaf(p) ? 0.25 : 1) * loudness(p), pitch }));
/** Signaux lus directement par le modèle de l'arme et du joueur (propriétés de l'entité joueur) */
const signal = (p, name, value) => quiet(() => p.setProperty("arsenal:" + name, value));
function gesture(p, n) { signal(p, "geste", n); system.runTimeout(() => signal(p, "geste", 0), 12); }
const shake = (p, force, time, kind = "rotational") => quiet(() => opt(p, "secousse") && p.runCommand(`camerashake add @s ${Math.min(4, (force * opt(p, "secousse")) / 100).toFixed(2)} ${time} ${kind}`));

/** Bruit entendu par tous : proche = sec, loin = sourd et en retard (vitesse du son) */
function report(dim, pos, near, far, volume, reach, self, bass) {
  for (const o of gens()) {
    if (o.dimension.id !== dim.id) continue;
    const d = len(sub(o.location, pos));
    if (d > reach) continue;
    const pitch = 1 + rnd(0.05);
    if (self && o.id === self.id) {
      const [n, k] = hears(o, near);
      quiet(() => o.playSound("arsenal." + n, { volume: volume * k, pitch }));
      if (bass) quiet(() => o.playSound("arsenal." + bass, { volume: k, pitch }));
    } else if (d <= 40) {
      if (!laisse(o, near, d, true)) continue; const [n, k] = hears(o, near);
      quiet(() => o.playSound("arsenal." + n, { location: pos, volume: volume * k * 3, pitch }));
      if (bass && d < 24) quiet(() => o.playSound("arsenal." + bass, { location: pos, volume: 2 * k, pitch }));
    } else if (far) system.runTimeout(() => quiet(() => { if (!laisse(o, far, d, true)) return; const [n, k] = hears(o, far); o.playSound("arsenal." + n, { location: pos, volume: (k * reach) / 16, pitch }); }), Math.round(d / 17));
  }
}
const silence = (dim, name) => quiet(() => { for (const v of ["", "_loin", "_sourd"]) dim.runCommand(`stopsound @a arsenal.${name}${v}`); });

// ===================== MODULES =====================
// Fiche d'une arme : o optique, c canon, a accessoire, m chargeur, r rareté
const MODULES$ = () => ({
  o: { label: (EN ? "Optic" : "Optique"), icon: "opt", list: [null, { n: (EN ? "Red dot sight" : "Viseur point rouge"), d: (EN ? "Clear aim, accuracy +25%" : "Visée nette, précision +25 %"), p: 6 }, { n: (EN ? "Holographic sight" : "Viseur holographique"), d: (EN ? "Wide view, accuracy +35%" : "Grand champ, précision +35 %"), p: 8 }, { n: (EN ? "x4 scope" : "Lunette x4"), d: (EN ? "A real full-screen scope" : "Vraie lunette plein écran"), p: 12 }] },
  c: { label: (EN ? "Barrel" : "Canon"), icon: "can", list: [null, { n: (EN ? "Suppressor" : "Silencieux"), d: (EN ? "Muffled shots, no flash, range -15%" : "Tir étouffé, sans flamme, portée -15 %"), p: 8 }, { n: (EN ? "Compensator" : "Compensateur"), d: (EN ? "Recoil -40%, range -8%" : "Recul -40 %, portée -8 %"), p: 8 }, { n: (EN ? "Long barrel" : "Canon long"), d: (EN ? "Range +35%, damage +8%, less accurate from the hip" : "Portée +35 %, dégâts +8 %, moins précis à la hanche"), p: 10 }] },
  a: { label: (EN ? "Accessory" : "Accessoire"), icon: "acc", list: [null, { n: (EN ? "Vertical grip" : "Poignée verticale"), d: (EN ? "Recoil -30%, spread -15%, reload +10%" : "Recul -30 %, dispersion -15 %, rechargement +10 %"), p: 6 }, { n: "Laser", d: (EN ? "Hip fire twice as accurate, but the red dot can be seen" : "Tir à la hanche deux fois plus précis, mais le point rouge se voit"), p: 8 }] },
  m: { label: (EN ? "Magazine" : "Chargeur"), icon: "cha", list: [null, { n: (EN ? "Extended" : "Grande capacité"), d: (EN ? "+50% ammo, reload +25%" : "+50 % de munitions, rechargement +25 %"), p: 10 }, { n: (EN ? "Quick magazine" : "Chargeur rapide"), d: (EN ? "Reload 30% shorter, 10% fewer rounds" : "Rechargement 30 % plus court, 10 % de balles en moins"), p: 8 }] },
  b: { label: (EN ? "Ammo" : "Munition"), icon: "mun", list: [null, { n: (EN ? "Armor-piercing" : "Perforante"), d: (EN ? "Goes through bodies and thin walls, half as affected by vests, damage -10%" : "Traverse corps et murs fins, moitié moins arrêtée par les gilets, dégâts -10 %"), p: 6 }, { n: (EN ? "Incendiary" : "Incendiaire"), d: (EN ? "Sets targets and scenery on fire" : "Enflamme les cibles et le décor"), p: 6 }, { n: "Explosive", d: (EN ? "Small explosion on each impact, damage -30%" : "Petite explosion à chaque impact, dégâts -30 %"), p: 12 }, { n: (EN ? "High power" : "Haute puissance"), d: (EN ? "Damage +30%, recoil +40%" : "Dégâts +30 %, recul +40 %"), p: 10 }] },
  p: { label: (EN ? "Paint" : "Peinture"), icon: "pei", list: [null, { n: (EN ? "Desert" : "Désert"), d: (EN ? "changes nothing but the look" : "ne change que l'allure"), p: 2 }, { n: (EN ? "Forest" : "Forêt"), d: (EN ? "changes nothing but the look" : "ne change que l'allure"), p: 2 }, { n: (EN ? "Arctic" : "Arctique"), d: (EN ? "changes nothing but the look" : "ne change que l'allure"), p: 2 }, { n: (EN ? "Gold" : "Or"), d: (EN ? "to be seen from afar" : "pour qu'on te voie de loin"), p: 12 }] },
});
export let MODULES = MODULES$(); bilingue(MODULES$, () => MODULES, (v) => { MODULES = v; });
const RARITY$ = () => ([{ n: (EN ? "Common" : "Commune"), c: "§f", k: 1 }, { n: (EN ? "Uncommon" : "Atypique"), c: "§a", k: 1.08, p: 8, x: ["minecraft:iron_ingot", 8] }, { n: "Rare", c: "§9", k: 1.17, p: 14, x: ["minecraft:gold_ingot", 8] },
  { n: (EN ? "Epic" : "Épique"), c: "§d", k: 1.27, p: 22, x: ["minecraft:diamond", 4] }, { n: (EN ? "Legendary" : "Légendaire"), c: "§6", k: 1.4, p: 32, x: ["minecraft:netherite_scrap", 2] }]);
export let RARITY = RARITY$(); bilingue(RARITY$, () => RARITY, (v) => { RARITY = v; });
const NO_MODS = { o: 0, c: 0, a: 0, m: 0, b: 0, r: 0, p: 0 };
export const parseMods = (txt) => { const v = { ...NO_MODS }; for (const [, k, n] of String(txt ?? "").matchAll(/([ocambrp])(\d)/g)) v[k] = Number(n); return v; };
const writeMods = (m) => Object.entries(m).map(([k, v]) => k + v).join("");
export function tune(id, m) {
  const g = { ...GUNS[id] }, k = RARITY[m.r].k;
  g.mods = m; g.aimK = [1, 0.75, 0.65, 0.5][m.o]; g.hipK = m.a === 2 ? 0.5 : m.a === 1 ? 0.85 : 1;
  if (g.dmg) g.dmg *= k;
  g.rare = k; // en partie, une arme rare ne tape pas plus fort sur un joueur
  g.boost = k;
  g.rec *= (m.c === 2 ? 0.6 : 1) * (m.a === 1 ? 0.7 : 1); g.side *= m.c === 2 ? 0.6 : 1;
  if (m.c === 1) { g.quiet = true; g.range *= 0.85; }
  if (m.c === 2 && g.dmg) g.range *= 0.92; if (m.c === 3) g.hipK *= 1.35; if (m.a === 1) g.reload = Math.round(g.reload * 1.1);
  if (m.c === 3) { g.range *= 1.35; g.dmg *= 1.08; g.speed *= 1.15; }
  if (m.b === 1 && !g.projectile) { g.dmg *= 0.9; g.pierce = (g.pierce ?? 1) + 2; g.ap = true; }
  if (m.b === 2) { g.burn = true; g.dmg *= 0.9; }
  if (m.b === 3) { g.he = true; g.dmg *= 0.7; }
  if (m.b === 4) { g.dmg *= 1.3; g.rec *= 1.4; g.speed *= 1.1; g.boost *= 1.3; }
  if (m.m === 1) { g.mag = Math.round(g.mag * 1.5); g.reload = Math.round(g.reload * 1.25); }
  if (m.m === 2) { g.reload = Math.round(g.reload * 0.7); if (g.mag > 9) g.mag = Math.round(g.mag * 0.9); }
  if (m.o === 3) { g.zoom = 30; g.levels = [2.5, 4]; g.scope = SCOPE_X4; }
  if (id === "arsenal:sniper" || id === "arsenal:antimateriel") g.scope = SCOPE_SNIPER;
  if (id === "arsenal:dmr") g.scope = SCOPE_X4;
  return g;
}
/** Caractéristiques de l'arme tenue, modules compris */
function G(p, id) {
  if (!GUNS[id]) return undefined;
  const s = state(p);
  return s.gid === id && s.g ? s.g : refresh(p, s, held(p));
}
function refresh(p, s, item) {
  const id = item?.typeId ?? "";
  if (!GUNS[id]) { s.gid = id; s.g = undefined; s.mods = ""; s.uid = ""; return undefined; }
  let uid = String(item.getDynamicProperty("uid") ?? "");
  if (!uid) { uid = newUid(); item.setDynamicProperty("uid", uid); quiet(() => container(p).setItem(p.selectedSlotIndex, item)); }
  if (s.uid !== uid) { if (s.uid && s.reload) cancelReload(p, s); s.uid = uid; }
  const txt = String(item.getDynamicProperty("mods") ?? "");
  if (s.gid !== id || s.mods !== txt || !s.g) { s.gid = id; s.mods = txt; s.g = tune(id, parseMods(txt)); s.pose = ""; }
  return s.g;
}
export function dress(item, m) {
  const id = item.typeId, R = RARITY[m.r], lines = [];
  item.setDynamicProperty("mods", writeMods(m));
  item.nameTag = `§r${R.c}${NAMES[id] ?? id}${m.r ? " §l" + R.n.toUpperCase() : ""}`;
  for (const k of ["o", "c", "a", "m", "b"]) if (m[k]) lines.push(`§r§7- ${MODULES[k].list[m[k]].n}`);
  item.setLore([(EN ? `§r${R.c}${R.n} §8- damage x${R.k}` : `§r${R.c}${R.n} §8- dégâts x${R.k}`), ...lines]);
  return item;
}

// ===================== HUD =====================
/** En bataille, ce qui ne demande aucune décision reste dans le journal de la base, pas à l'écran */
const MUET$ = () => ((EN ? /took the bait|Interception missed|Floor \d+ hit §8|Automatic sprinklers|is back §8|recognized a decoy|DEFCON \d|missile intercepted|Terre touchée/ : /a mordu au leurre|Interception ratée|Étage \d+ touché §8|Arrosage automatique|est de retour|a reconnu un leurre|DEFCON \d|Missile .* intercepté|Terre touchée/));
let MUET = MUET$(); bilingue(MUET$, () => MUET, (v) => { MUET = v; });
/** En partie : ce qui est urgent passe devant, et le bruit de fond ne revient pas sans cesse */
const URGENT$ = () => ((EN ? /^§[46c]§l|^§a§l(DESTROYED|HIT|READY|MISSILE|THE CONVOY)|MISSILE|FINAL SALVO|YOU ARE (?!HIT)|BOMB|ANTENNA/ : /^§[46c]§l|^§a§l(DÉTRUIT|TOUCHÉ|PRÊT|MISSILE|CONVOI)|MISSILE|BAROUD|TU ES |BOMBE|ANTENNE/));
let URGENT = URGENT$(); bilingue(URGENT$, () => URGENT, (v) => { URGENT = v; });
const BRUIT$ = () => ((EN ? /interception|LAUNCH DETECTED|BASE ALERT|^§.(§l)?RADAR|LAST MOMENT|Mask:|ARTILLERY FIRE/ : /interception|DÉPART DÉTECTÉ|ALERTE BASE|^§.(§l)?RADAR|DERNIER INSTANT|Masque :|D'ARTILLERIE/));
let BRUIT = BRUIT$(); bilingue(BRUIT$, () => BRUIT, (v) => { BRUIT = v; });
function hud(p, text, hold = 0) {
  if (jeu.b && MUET.test(text)) return; if (calme.on && !calme.force && hold) { const q = /** @type {any} */ (state(p)); if (!(q.console || q.fpv || q.vue || q.tourelle || q.pilote) && system.currentTick - (q.agit ?? -99) > 14) return; } // en mission : on ne répond qu'à un geste
  if (jeu.b?.phase === "combat") { const s = /** @type {any} */ (state(p)), now = system.currentTick, n = BRUIT.test(text) ? 0 : URGENT.test(text) ? 2 : 1; if (n < (s.hudN ?? 0) && now < (s.hudF ?? 0)) return; if (!n) { const k = text.replace(/§./g, "").slice(0, 9), v = (s.bruit ??= {}); if (now < (v[k] ?? 0)) return; v[k] = now + 200; } s.hudN = n; s.hudF = now + Math.min(50, hold); }
  const view = /** @type {any} */ (state(p)).console; if (view && view.text !== text) return; // console ouverte : son texte passe seul
  const s = state(p), now = system.currentTick;
  if (!hold && now < (s.hudHold ?? 0)) return;
  if (hold) s.hudHold = now + hold;
  if (text === s.hud && now < (s.hudAt ?? 0) + 25) return;
  s.hud = text; s.hudAt = now;
  quiet(() => p.onScreenDisplay.setActionBar(text));
}
/** Munitions sans compter : en créatif, et pour tout joueur d'une bataille */
export const illimite = (p) => creative(p) || (!!jeu.b && jeu.b.phase !== "fin" && !!equipeDe(p.id)) || !!equipeT(p.id);
function showAmmo(p, id) {
  if (!opt(p, "hud")) return;
  const g = G(p, id), s = state(p), m = magOf(p, id), icon = ICON[ammoType(g)];
  let reserve = "§7∞";
  if (!illimite(p)) {
    const loose = countAmmo(p, ammoType(g));
    if (g.clip) { const f = clips(p, g.clip).filter((c) => c.rounds > 0); reserve = `§f${I_MAG} §7x${f.length}  §8${loose}`; }
    else reserve = `§7${loose}`;
  }
  const low = m === 0 ? "§c" : m <= g.mag / 4 ? "§6" : "§f";
  const lock = id === "arsenal:lance_missiles" && s.lock ? (s.lock.ready ? (EN ? `   §c${I_LOCK} TARGET LOCKED` : `   §c${I_LOCK} CIBLE VERROUILLÉE`) : (EN ? `   §6${I_LOCK} locking on…` : `   §6${I_LOCK} acquisition…`)) : "";
  const lens = s.optic ? (EN ? `   §b${s.optic} §f${s.range ? Math.round(s.range) + " m §aaim corrected" : "§7-- m"} §8${s.g?.levels ? (manette(p) ? "L1 R1" : "scroll") : "attack"}: zoom` : `   §b${s.optic} §f${s.range ? Math.round(s.range) + " m §atir corrigé" : "§7-- m"} §8${s.g?.levels ? (manette(p) ? "L1 R1" : "molette") : "frapper"} : zoom`) : id === "arsenal:mortier" ? tube(p) : g.levels && system.currentTick - (s.sortie ?? 0) < 120 ? (EN ? "   §bSneak to look through the scope" : "   §bAccroupis-toi pour regarder dans la lunette") : "";
  hud(p, `§f${icon} ${low}§l${m}§r§8 / ${g.mag}   ${reserve}${lock}${lens}`);
}

const tube = (p) => { const q = /** @type {any} */ (mortar(p)); return q.err ? `   §6${q.err}` : (EN ? `   §a${Math.round(q.d)} m §8- ${(q.T / 20).toFixed(1)} s${q.mark ? " - designator" : ""}` : `   §a${Math.round(q.d)} m §8- ${(q.T / 20).toFixed(1)} s${q.mark ? " - désignateur" : ""}`); };

// ===================== MUNITIONS =====================
const ammoType = (g) => (g.clip ? CLIPS[g.clip].ammo : g.ammo);
/** Chaque arme a son numéro : deux armes identiques ne partagent plus leur chargeur */
const magKey = (p, id) => "mag:" + (state(p).uid || id);
const newUid = () => Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
const rawMag = (p, id) => p.getDynamicProperty(magKey(p, id));
const inserted = (p, id) => typeof rawMag(p, id) === "number" && Number(rawMag(p, id)) >= 0;
function magOf(p, id) {
  if (inserted(p, id)) return Number(rawMag(p, id));
  return illimite(p) || !G(p, id).clip ? G(p, id).mag : 0;
}
const setMag = (p, id, v) => p.setDynamicProperty(magKey(p, id), v);

function countAmmo(p, type) {
  const c = container(p); let n = 0;
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it?.typeId === type) n += it.amount; }
  return n;
}
function takeAmmo(p, type, wanted) {
  const c = container(p); let taken = 0;
  if (!c) return 0;
  for (let i = 0; i < c.size && taken < wanted; i++) {
    const it = c.getItem(i);
    if (it?.typeId !== type) continue;
    const n = Math.min(it.amount, wanted - taken);
    taken += n;
    if (it.amount === n) c.setItem(i, undefined); else { it.amount -= n; c.setItem(i, it); }
  }
  return taken;
}
function giveItem(p, id, n) {
  const most = quiet(() => new ItemStack(id, 1).maxAmount) ?? 64;
  while (n > 0) { const k = Math.min(most, n), rest = container(p)?.addItem(new ItemStack(id, k)); if (rest) p.dimension.spawnItem(rest, p.location); n -= k; }
}
export function makeClip(type, rounds) {
  const spec = CLIPS[type], clip = new ItemStack(type, 1), bars = Math.round((rounds / spec.size) * 10);
  clip.setDynamicProperty("balles", rounds);
  clip.setLore([`§r§f${rounds} §7/ ${spec.size}  ${rounds ? "§a" : "§8"}${"|".repeat(bars)}§8${"|".repeat(10 - bars)}`, (EN ? "§r§8Use: fill all magazines" : "§r§8Utiliser : remplir tous les chargeurs")]);
  return clip;
}
const roundsIn = (it) => Number(it?.getDynamicProperty("balles") ?? 0);
function clips(p, type) {
  const c = container(p), out = [];
  if (c) for (let i = 0; i < c.size; i++) { const it = c.getItem(i); if (it?.typeId === type) out.push({ slot: i, rounds: roundsIn(it) }); }
  return out.sort((a, b) => b.rounds - a.rounds);
}
/** Un seul geste remplit tous les chargeurs de l'inventaire */
function fillClips(p) {
  const s = state(p), c = container(p);
  if (!c || system.currentTick < s.next) return;
  s.next = system.currentTick + 10;
  let filled = 0, missing = false;
  for (let i = 0; i < c.size; i++) {
    const it = c.getItem(i), spec = it && CLIPS[it.typeId];
    if (!spec) continue;
    const have = roundsIn(it), need = spec.size - have;
    if (need <= 0) continue;
    const got = illimite(p) ? need : takeAmmo(p, spec.ammo, need);
    if (got) { c.setItem(i, makeClip(it.typeId, have + got)); filled++; }
    if (got < need) missing = true;
  }
  if (filled) for (let k = 0; k < 4; k++) system.runTimeout(() => quiet(() => p.isValid && sound(p.dimension, "remplir", p.location, 0.7)), k * 4);
  hud(p, filled ? (EN ? `§a${I_MAG} ${filled} magazine${filled > 1 ? "s" : ""} filled${missing ? " §7(out of ammo)" : ""}` : `§a${I_MAG} ${filled} chargeur${filled > 1 ? "s" : ""} rempli${filled > 1 ? "s" : ""}${missing ? " §7(munitions épuisées)" : ""}`) : missing ? (EN ? "§cNo compatible ammo" : "§cAucune munition compatible") : (EN ? "§aAll magazines are full" : "§aTous les chargeurs sont pleins"), 30);
}

function startReload(p, id) {
  const g = G(p, id), s = state(p), m = magOf(p, id), now = system.currentTick;
  if (s.reload || now < s.next - 2 && g.semi && g.clip) return;
  let mode = "clip";
  if (m >= g.mag) { inspect(p, s); return; }
  if (illimite(p)) mode = "free";
  else if (g.clip) {
    const best = clips(p, g.clip)[0], loose = countAmmo(p, ammoType(g));
    const size = CLIPS[g.clip].size, extra = g.mag > size ? Math.min(loose, g.mag - size) : 0;
    if (best?.rounds && best.rounds + extra + (m > 0 ? 1 : 0) > m) mode = "clip";
    else if (loose && m < g.mag) mode = "loose"; // pas de chargeur plein : on remplit directement celui de l'arme
    else { if (m === 0) { own(p, "clic"); hud(p, (EN ? `§c${ICON[ammoType(g)]} Out of ammo` : `§c${ICON[ammoType(g)]} Plus de munitions`), 25); } return; }
  } else {
    if (m >= g.mag) return;
    if (!countAmmo(p, g.ammo)) { if (m === 0) { own(p, "clic"); hud(p, (EN ? `§c${ICON[g.ammo]} Out of ammo` : `§c${ICON[g.ammo]} Plus de munitions`), 25); } return; }
  }
  const quick = opt(p, "vite") && g.mods?.m !== 2, plein = RECHARGE[id], R = m > 0 && plein.tac ? plein.tac : plein, T = Math.max(8, Math.round(((g.reload * R.t) / plein.b) * (quick ? 0.7 : 1))), // il reste des balles : pas de culasse à manœuvrer, c'est plus court
     key = (s.rid = (s.rid ?? 0) + 1), fam = { fusil_assaut: "assaut", mitrailleuse: "lourd", minigun: "lourd", pompe_auto: "pompe", dmr: "assaut", antimateriel: "sniper", lance_flammes: "lourd", antidrone: "smg" }[short(id)] ?? short(id);
  s.firing = null;
  s.reload = { id, end: now + T, total: T, mode };
  signal(p, "geste", 0); signal(p, "recharge", (quick || g.mods?.m === 2 ? 2 : 1) + (R === plein ? 0 : 2));
  const k = T / R.t, on = (tick, f) => system.runTimeout(() => { if (s.reload && s.rid === key && p.isValid) f(); }, Math.max(1, Math.round(tick * k)));
  for (const [tick, name, vol, ton] of R.e) on(tick, () => sound(p.dimension, name, p.location, vol, ton ?? 1)); // chaque bruit est calé sur le geste
  if (R.chute && g.clip && !g.flame && !g.jam && ["pistolet", "smg", "assaut", "lourd", "sniper"].includes(fam)) on(R.chute, () => { // le chargeur vide tombe et reste au sol
    const v = p.getViewDirection(); fx(p.dimension, "chargeur_" + fam, add(add(p.getHeadLocation(), mul(norm({ x: v.x, y: 0, z: v.z }), 0.55)), { x: 0, y: -0.55, z: 0 }), { direction: { x: v.x * 0.3, y: -0.6, z: v.z * 0.3 } });
    system.runTimeout(() => { if (p.isValid) sound(p.dimension, "impact_metal", p.location, 0.35, 1.5); }, 9);
  });
}
/** Arme pleine : elle tourne devant les yeux */
function inspect(p, s) {
  if (s.zoom || s.firing || system.currentTick < (s.seenAt ?? 0)) return;
  const A = RECHARGE[held(p)?.typeId ?? ""]?.armer; s.seenAt = system.currentTick + (A ? 76 : 56); signal(p, "geste", 1); own(p, A ? "gant" : "inspecte", 0.8);
  if (A) for (const [t, n, v, r] of [[28, A, 0.55, 1.25], [36, A, 0.5, 0.95], [46, "gant", 0.7, 1]]) system.runTimeout(() => { if (p.isValid && !s.reload && !s.firing && s.lastShot < s.seenAt - 76 && RECHARGE[held(p)?.typeId ?? ""]?.armer === A) own(p, n, v, r); }, t); // on entrouvre la culasse pour voir la balle
  system.runTimeout(() => signal(p, "geste", 0), 12);
}
function finishReload(p, r) {
  signal(p, "recharge", 0);
  const { id, mode } = r, g = G(p, id), m = magOf(p, id), chambered = g.clip && m > 0 ? 1 : 0;
  if (illimite(p)) setMag(p, id, g.mag);
  else if (!g.clip) setMag(p, id, m + takeAmmo(p, g.ammo, g.mag - m));
  else if (mode === "loose") setMag(p, id, m + takeAmmo(p, ammoType(g), g.mag - m));
  else {
    const best = clips(p, g.clip)[0];
    if (!best?.rounds) return;
    const size = CLIPS[g.clip].size, old = m - chambered;
    container(p).setItem(best.slot, inserted(p, id) ? makeClip(g.clip, Math.min(size, old)) : undefined);
    if (old > size) giveItem(p, ammoType(g), old - size);
    setMag(p, id, best.rounds + chambered + (g.mag > size ? takeAmmo(p, ammoType(g), g.mag - best.rounds) : 0));
  }
  showAmmo(p, id);
}
function cancelReload(p, s) { s.reload = null; s.rid = (s.rid ?? 0) + 1; signal(p, "recharge", 0); }

// ===================== PROTECTIONS =====================
// balles : part arrêtée au corps · souffle : part arrêtée des explosions
export const VESTS = { "arsenal:gilet": { balles: 0.35, souffle: 0.2 }, "arsenal:gilet_lourd": { balles: 0.6, souffle: 0.45, lourd: true } };
const MASK = "arsenal:masque";
const worn = (e, slot) => quiet(() => e.getComponent("minecraft:equippable")?.getEquipment(slot));
function wear(e, slot, item, n) {
  quiet(() => {
    if (e.typeId === "minecraft:player" && creative(e)) return;
    const d = item.getComponent("minecraft:durability");
    if (!d) return;
    const eq = e.getComponent("minecraft:equippable");
    if (d.damage + n >= d.maxDurability) { eq.setEquipment(slot, undefined); sound(e.dimension, "random.break", e.location, 1); }
    else { d.damage += n; eq.setEquipment(slot, item); }
  });
}
/** Dégâts restants après le gilet */
function shielded(e, amount, key) {
  const item = worn(e, EquipmentSlot.Chest), v = item && VESTS[item.typeId];
  if (!v) return amount;
  wear(e, EquipmentSlot.Chest, item, Math.max(1, Math.round(amount * v[key] * 0.5)));
  if (key === "balles") sound(e.dimension, "impact_gilet", e.location, 1.2);
  return amount * (1 - v[key]);
}

// ===================== GAZ =====================
const GAS = { lacrymo: { couleur: { x: 0.9, y: 0.88, z: 0.74 }, vie: 260, rayon: 5.5 }, toxique: { couleur: { x: 0.52, y: 0.72, z: 0.2 }, vie: 300, rayon: 6 } };
let clouds = [];
function releaseGas(dim, pos, kind, owner) {
  sound(dim, "tube_verrou", pos, 1); sound(dim, "gaz", pos, 1.4);
  clouds.push({ dim, pos: add(pos, { x: 0, y: 0.3, z: 0 }), kind, owner, age: 0 });
  if (clouds.length > 24) clouds.shift(); for (const g of surGaz) quiet(() => g(dim, pos, kind));
}
function choke(p, kind, now) {
  const s = state(p);
  if (now >= (s.cough ?? 0)) { s.cough = now + 34 + Math.random() * 26; sound(p.dimension, "toux", p.location, 1); shake(p, 0.35, 0.35, "positional"); }
  if (kind === "lacrymo") {
    quiet(() => { p.addEffect("blindness", 50, { showParticles: false }); p.addEffect("slowness", 50, { amplifier: 1, showParticles: false }); p.addEffect("nausea", 140, { showParticles: false }); });
    if (now >= (s.tears ?? 0)) { s.tears = now + 60; quiet(() => p.camera.fade({ fadeColor: { red: 0.85, green: 0.83, blue: 0.72 }, fadeTime: { fadeInTime: 0.5, holdTime: 0.25, fadeOutTime: 1.6 } })); }
  } else quiet(() => { p.addEffect("nausea", 120, { showParticles: false }); p.addEffect("slowness", 40, { showParticles: false }); });
}
/** Force des gaz autour d'un point : 60 par nuage toxique, 30 par lacrymogène */
export function nuages(dim, pos, r) { let n = 0; for (const c of clouds) if (c.dim.id === dim.id && Math.hypot(c.pos.x - pos.x, c.pos.z - pos.z) < r && Math.abs(c.pos.y - pos.y) < 7) n += c.kind === "toxique" ? 60 : 30; return n; }
/** Use le masque porté */
export function usure(p, n) { const it = worn(p, EquipmentSlot.Head); if (it?.typeId === MASK) wear(p, EquipmentSlot.Head, it, n); }
function tendClouds(now) {
  clouds = clouds.filter((c) => quiet(() => {
    const K = GAS[c.kind], r = Math.min(K.rayon, 1.2 + c.age * 0.07);
    c.age++;
    if (c.age < K.vie - 60 && c.age % 2 === 0) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * r;
      fx(c.dim, "gaz", add(c.pos, { x: Math.cos(a) * d, y: Math.random() * Math.min(2.6, r * 0.6), z: Math.sin(a) * d }), { couleur: K.couleur });
    }
    if (c.age < 90 && c.age % 5 === 0) fx(c.dim, "jet_gaz", c.pos, { couleur: K.couleur });
    if (c.age === 74) sound(c.dim, "gaz", c.pos, 1);
    if (c.age % 10 === 0) for (const e of c.dim.getEntities({ location: c.pos, maxDistance: r + 0.8, excludeTypes: IGNORE })) {
      if (!e.getComponent("minecraft:health") || Math.abs(e.location.y - c.pos.y) > 4 || covered(c.dim, c.pos, e)) continue;
      const item = worn(e, EquipmentSlot.Head), masked = item?.typeId === MASK, player = e.typeId === "minecraft:player";
      if (masked) { if (c.age % 20 === 0) wear(e, EquipmentSlot.Head, item, 1); continue; }
      if (player) choke(/** @type {any} */ (e), c.kind, now);
      else quiet(() => e.addEffect("slowness", 40, { amplifier: c.kind === "lacrymo" ? 3 : 1, showParticles: false }));
      if (c.kind === "lacrymo" && !player) quiet(() => { e.addEffect("weakness", 60, { amplifier: 2, showParticles: false }); e.addEffect("blindness", 60, { showParticles: false }); });
      if (c.kind === "toxique" && c.age % 20 === 0) quiet(() => e.applyDamage(3, { cause: EntityDamageCause.magic }));
    }
    return c.age < K.vie;
  }) ?? false);
}

// ===================== DÉGÂTS =====================
// Le jeu ignore les coups rapprochés, sauf s'ils sont plus forts que le précédent : on envoie donc le cumul
// de la demi-seconde, et chaque balle compte immédiatement.
const wounds = new Map();
/** Un allié déclaré n'est pas blessé par tes tirs ni tes explosions */
export const allied = (a, b) => !!a && a.typeId === "minecraft:player" && b?.typeId === "minecraft:player" && a.id !== b.id && friend(a.id, b.id);
function hurt(target, amount, shooter, head, ap = false) {
  if (allied(shooter, target)) return;
  const now = system.currentTick, hp = target.getComponent("minecraft:health");
  if (!hp || hp.currentValue <= 0) return;
  amount *= Number(world_("degats")) / 100;
  if (!head) amount = ap ? (amount + shielded(target, amount, "balles")) / 2 : shielded(target, amount, "balles");
  let w = wounds.get(target.id);
  if (!w || now - w.start >= 10) wounds.set(target.id, (w = { target, sum: 0, start: now, late: 0, shooter }));
  w.sum += amount; w.shooter = shooter;
  const before = hp.currentValue, src = shooter?.isValid ? shooter : undefined;
  quiet(() => target.applyDamage(w.sum, src ? { cause: EntityDamageCause.entityAttack, damagingEntity: src } : undefined));
  const after = quiet(() => target.getComponent("minecraft:health")?.currentValue) ?? 0;
  if (after >= before) w.late += amount; // refusé : redonné à la fin de la fenêtre
  if (src?.typeId === "minecraft:player") {
    const player = /** @type {import("@minecraft/server").Player} */ (src), s = state(player);
    if (after <= 0) { own(player, "elimine", 1); hud(player, (EN ? `§c${I_SKULL} §fEliminated${head ? " §6headshot!" : ""}` : `§c${I_SKULL} §fÉliminé${head ? " §6tête !" : ""}`), 22); }
    else if (s.hitAt !== now) { s.hitAt = now; own(player, head ? "touche_tete" : "touche", 1, 1 + rnd(0.1)); }
  }
}
function healWindow(now) {
  for (const [k, w] of wounds) {
    if (!w.target.isValid) { wounds.delete(k); continue; }
    if (now - w.start < 11) continue;
    wounds.delete(k);
    if (w.late > 0) quiet(() => w.target.applyDamage(w.late, w.shooter?.isValid ? { cause: EntityDamageCause.entityAttack, damagingEntity: w.shooter } : undefined));
  }
}

// ===================== BALLES =====================
let bullets = [];
const BULLET_GRAVITY = 0.025;
const SOFT = /leaves|glass|planks|log|wood|fence|door|wool|sign|bamboo|hay|crate|chest|barrel|bookshelf/;
const GLASS = /glass|leaves/;
const METAL = /iron|copper|anvil|netherite|gold|chain|lantern|cauldron|rail|hopper/;
const HARD = /stone|deepslate|brick|concrete|obsidian|ore|quartz|terracotta|basalt|andesite|granite|diorite|tuff|prismarine|calcite/;
const DUST = [[/sand|end_stone|sandstone/, 0.86, 0.79, 0.58], [/dirt|mud|farmland|path|podzol|grass/, 0.42, 0.31, 0.2], [/leaves|moss|vine|plant/, 0.32, 0.46, 0.2], [/wood|log|planks|fence|door|chest|barrel|crafting/, 0.62, 0.45, 0.27],
  [/snow|ice|quartz|calcite/, 0.92, 0.95, 0.98], [/nether|brick|red|terracotta/, 0.5, 0.27, 0.22], [/deepslate|obsidian|basalt|black/, 0.26, 0.26, 0.29]];
function dust(type) { const d = DUST.find(([r]) => /** @type {RegExp} */ (r).test(type)); return d ? { x: d[1], y: d[2], z: d[3] } : { x: 0.6, y: 0.59, z: 0.57 }; }

function spreadDir(v, degrees) {
  const r = Math.tan((degrees * Math.PI) / 180) * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2;
  const right = norm(Math.abs(v.y) > 0.99 ? { x: 1, y: 0, z: 0 } : { x: -v.z, y: 0, z: v.x });
  const up = { x: right.y * v.z - right.z * v.y, y: right.z * v.x - right.x * v.z, z: right.x * v.y - right.y * v.x };
  return norm(add(v, add(mul(right, Math.cos(a) * r), mul(up, Math.sin(a) * r))));
}
const rightOf = (v) => norm({ x: -v.z, y: 0, z: v.x });
function muzzle(p, v, forward = 1.3) {
  const aim = p.isSneaking;
  return add(add(p.getHeadLocation(), mul(v, forward)), add(mul(rightOf(v), aim ? 0.02 : 0.24), { x: 0, y: aim ? -0.1 : -0.2, z: 0 }));
}
function bullet(p, g, dir, tracer) {
  const b = { owner: p, g, dim: p.dimension, pos: p.getHeadLocation(), vel: mul(dir, g.speed), power: 1, left: g.range, pierce: g.pierce ?? 1, hit: new Set([p.id]), bounce: 1, heard: new Set() };
  const origin = b.pos;
  const alive = quiet(() => stepBullet(b));
  if (tracer) {
    const from = muzzle(p, dir, 1.6), to = b.end ?? add(origin, mul(dir, g.speed)), d = sub(to, from), L = len(d);
    if (L > 3) fx(b.dim, "tracante", from, { direction: norm(d), vitesse: 160, duree: Math.min((alive ? g.range * 0.6 : L) / 160, 0.6) });
  }
  if (alive) bullets.push(b);
}
/** Une balle tirée d'ailleurs que de la main : affût de véhicule. sauf : ceux qu'elle ne peut pas toucher */
export function tirDe(p, g, from, dir, sauf, trace) {
  const d = spreadDir(dir, g.spread), b = { owner: p, g, dim: p.dimension, pos: from, vel: mul(d, g.speed), power: 1, left: g.range, pierce: 1, hit: new Set(sauf), bounce: 1, heard: new Set(sauf) }, alive = quiet(() => stepBullet(b));
  if (trace) { const to = b.end ?? add(from, mul(d, g.speed)), L = len(sub(to, from)); if (L > 3) fx(b.dim, "tracante", from, { direction: d, vitesse: 160, duree: Math.min((alive ? g.range * 0.6 : L) / 160, 0.6) }); }
  fx(b.dim, "fumee_canon", from, { direction: d }); if (alive) bullets.push(b);
}
/** Une roquette de panier : même engin que le lance-roquettes */
export function roquetteDe(p, from, dir) {
  const F = FLIGHT.rocket, dim = p.dimension, entity = quiet(() => dim.spawnEntity(F.type, from)); if (entity) { live.add(entity.id); viser(entity, dir, undefined); }
  shots.push({ ...F, kind: "rocket", entity, dim, pos: from, dir, vel: mul(dir, F.speed), owner: p, age: 0, target: undefined, boost: 1, ammo: 0 }); for (let i = 0; i < 3; i++) fx(dim, "souffle", add(from, mul(dir, -1.4)), { direction: mul(dir, -1) });
}
function impact(b, hit, point, dir) {
  const type = hit.block.typeId, n = NORMAL[hit.face], normal = { x: n[0], y: n[1], z: n[2] }, at = add(point, mul(normal, 0.03));
  fx(b.dim, "impact", at, { direction: normal, couleur: dust(type) });
  if (!GLASS.test(type)) fx(b.dim, "trou_" + axisOf(hit.face), at);
  if (METAL.test(type) || (HARD.test(type) && Math.random() < 0.5)) fx(b.dim, "etincelles", at, { direction: normal });
}
/** Balle explosive : petit souffle, sans toucher le tireur */
function pop(b, at) {
  const now = system.currentTick;
  const s = /** @type {any} */ (state(b.owner));
  if (now - (s.popAt ?? -9) < 2) return;
  s.popAt = now;
  fx(b.dim, "exp_boule", at, { taille: 0.22 }); fx(b.dim, "exp_etincelles", at, { taille: 0.3 }); sound(b.dim, "explosion_grenade", at, 0.7, 1.7);
  for (const e of quiet(() => b.dim.getEntities({ location: at, maxDistance: 2.2, excludeTypes: IGNORE })) ?? []) if (e.id !== b.owner.id && !b.hit.has(e.id) && e.getComponent("minecraft:health")) hurt(e, 3, b.owner, false);
  if (destruction() && Math.random() < 0.3) quiet(() => souffler(b.dim, at, 1.1, { breaksBlocks: true }));
}
function stepBullet(b) {
  const g = b.g, dim = b.dim, step = Math.min(len(b.vel), b.left), dir = norm(b.vel);
  if (step <= 0.01 || b.power < 0.15) return false;
  const hit = rayBloc(dim, b.pos, dir, { maxDistance: step, includePassableBlocks: false, includeLiquidBlocks: true });
  const point = hit && add(hit.block.location, hit.faceLocation), reach = point ? len(sub(point, b.pos)) : step;
  if (hitAir(dim, b.pos, mul(dir, reach), g.dmg * b.power * (g.heavy ? 1.6 : 1), b.owner, g.levels ? 0.6 : 0)) { b.end = add(b.pos, mul(dir, reach)); return false; }
  if (g.heavy && graze(dim, b.pos, dir, reach, b.owner)) { b.end = add(b.pos, mul(dir, reach)); return false; }
  const targets = rayEntites(dim, b.pos, dir, { maxDistance: Math.max(0.1, reach), excludeTypes: IGNORE })
    .filter((h) => !b.hit.has(h.entity.id) && h.entity.getComponent("minecraft:health")).sort((x, y) => x.distance - y.distance);
  for (const h of targets) {
    const e = h.entity, at = add(b.pos, mul(dir, h.distance)), headY = e.getHeadLocation().y, footY = e.location.y;
    const head = at.y >= headY - 0.22, legs = !head && at.y < footY + (headY - footY) * 0.4;
    const gone = g.range - b.left + h.distance, fall = gone < g.range / 3 ? 1 : Math.max(g.court ? 0.15 : 0.4, 1 - 0.6 * ((gone - g.range / 3) / (g.range * 2 / 3)));
    b.hit.add(e.id); b.end = at;
    hurt(e, g.dmg * b.power * fall * (head ? (g.pj && e.typeId === "minecraft:player" ? 1.5 : 2.2) : legs ? 0.7 : 1) * (e.typeId === "minecraft:player" ? (g.pj ?? 1) / (jeu.b || jeu.t ? g.rare ?? 1 : 1) : 1), b.owner, head, g.ap);
    if (g.burn) quiet(() => e.setOnFire(4, true));
    if (g.he) pop(b, at);
    fx(dim, "sang", at, { direction: mul(dir, -1) });
    sound(dim, "impact_chair", at, 1);
    if (--b.pierce <= 0) return false;
    b.power *= 0.7;
  }
  for (const o of gens()) { // balle qui frôle
    if (b.heard.has(o.id) || o.id === b.owner.id || o.dimension.id !== dim.id) continue;
    const to = sub(o.getHeadLocation(), b.pos), k = Math.max(0, Math.min(reach, dot(to, dir)));
    if (len(sub(to, mul(dir, k))) < 3) { b.heard.add(o.id); own(o, "sifflement", 1, 1 + rnd(0.3)); }
  }
  if (hit) {
    b.end = point;
    const type = hit.block.typeId, axis = axisOf(hit.face);
    if (g.heavy) { fx(dim, "exp_debris", point, { taille: 0.5 }); fx(dim, "exp_poussiere", point, { taille: 0.35 }); }
    if (g.he) { impact(b, hit, point, dir); pop(b, add(point, mul(dir, -0.2))); return false; }
    if (g.burn) { fx(dim, "etincelles", point, { direction: mul(dir, -1) }); if (destruction() && Math.random() < 0.25) quiet(() => { const n = NORMAL[hit.face], f = dim.getBlock(add(hit.block.location, { x: n[0], y: n[1], z: n[2] })); if (f?.isAir) f.setType("minecraft:fire"); }); }
    if (/water|lava/.test(type)) { fx(dim, "eclaboussure", point); sound(dim, "random.splash", point, 0.5, 1.5); return false; }
    if (len(sub(point, b.owner.location)) < 90) impact(b, hit, point, dir);
    if (SOFT.test(type)) {
      quiet(() => balleReseau(hit.block, b.owner));
      if (GLASS.test(type)) { sound(dim, /glass/.test(type) ? "random.glass" : "dig.grass", point, 0.8); if (destruction()) quiet(() => hit.block.setType(AIR)); }
      else { sound(dim, "impact_bois", point, 1.2); sound(dim, "dig.wood", point, 0.5, 1.2); }
      b.power *= GLASS.test(type) ? 0.85 : g.pierce ? 0.7 : 0.45;
      b.pos = add(point, mul(dir, 1.05)); b.left -= reach + 1.05;
      return true;
    }
    const metal = METAL.test(type), hard = metal || HARD.test(type);
    if (g.ap && (!metal || g.heavy) && (b.drilled ?? 0) < (g.heavy ? 3 : 1) && !quiet(() => dim.getBlock(add(point, mul(dir, 1.1))))?.isSolid) { // mur d'un bloc d'épaisseur
      b.drilled = (b.drilled ?? 0) + 1; b.power *= g.heavy ? 0.8 : 0.6; if (g.heavy && destruction() && Math.random() < 0.6) quiet(() => hit.block.setType(AIR)); sound(dim, "impact_pierre", point, 1.2); b.pos = add(point, mul(dir, 1.1)); b.left -= reach + 1.1;
      return true;
    }
    if (hard && b.bounce > 0 && !g.pellets && Math.abs(dir[axis]) < 0.35) {
      b.bounce--; b.vel[axis] *= -1; b.vel = mul(b.vel, 0.6); b.power *= 0.5; b.left -= reach;
      sound(dim, "ricochet", point, 1.3); fx(dim, "etincelles", point, { direction: norm(b.vel) });
      b.pos = add(point, mul(norm(b.vel), 0.1));
      return true;
    }
    sound(dim, metal ? "impact_metal" : hard ? "impact_pierre" : "impact_terre", point, 1.2);
    return false;
  }
  b.pos = add(b.pos, mul(dir, step)); b.left -= step; b.end = b.pos;
  b.vel = mul({ x: b.vel.x, y: b.vel.y - BULLET_GRAVITY, z: b.vel.z }, 0.995);
  return b.left > 0;
}

// ===================== TIR =====================
function shoot(p, id, loud = true) {
  const g = G(p, id), s = state(p), dim = p.dimension, view = p.getViewDirection(), now = system.currentTick;
  let sol;
  if (g.projectile === "mortier") { sol = mortar(p); if (sol.err) { own(p, "clic"); hud(p, "§6" + sol.err, 35); return; } }
  const v = p.getVelocity(), moving = Math.hypot(v.x, v.z) > 0.1, aim = p.isSneaking;
  const spread = (g.spread + s.bloom) * (aim ? 0.22 * g.aimK : g.hipK) * (g.appui && aim && !moving ? 0.55 : 1) * (moving && !aim && !g.mobile ? 1.35 : 1) * (p.isOnGround ? 1 : 1.6);
  if (!(creative(p) && opt(p, "libre") < (g.clip ? 2 : 1))) setMag(p, id, magOf(p, id) - 1);
  s.n++; s.lastShot = now;
  s.bloom = Math.min((g.bloom ?? 0) * 8, s.bloom + (g.bloom ?? 0));
  if (loud) {
    s.shotG = g;
    if (g.quiet) report(dim, p.getHeadLocation(), g.snd + "_sil", "", 0.8, 26, p);
    else if (!g.loop) report(dim, p.getHeadLocation(), g.snd, g.snd + "_loin", 1, 260, p, g.bass);
    else if (now >= (s.loopAt ?? 0)) { s.loopAt = now + g.loop; report(dim, p.getHeadLocation(), g.snd, g.snd + "_loin", 1, 320, p); }
    const calm = aim ? 0.7 : 1;
    s.rx += g.rec * calm * (0.85 + Math.random() * 0.3) * (g.semi || g.pellets ? 1 : Math.min(1, 0.55 + s.n * 0.06)); s.ry += (id === "arsenal:fusil_assaut" ? Math.sin(s.n * 0.55) * 0.8 + rnd(0.25) : rnd(2)) * g.side * calm; // le fusil d'assaut suit toujours le même dessin
    if (!g.loop || now % 3 === 0) shake(p, g.shake * calm * recoilPower(), g.semi || g.pellets ? 0.25 : 0.1);
    if (g.every > 1 || s.n % 2) signal(p, "tir", (s.flip = ((s.flip ?? 0) + 1) % 8));
  }
  if (g.flame) { flame(p, g, view, now); showAmmo(p, id); return; }
  if (g.jam) { jam(p, g, view, now); showAmmo(p, id); return; }
  if (sol) fireMortar(p, sol, g.mods.b);
  else if (g.projectile) launch(p, g.projectile, spreadDir(view, aim ? g.spread * 0.3 : g.spread), view);
  else {
    const flat = aim && g.aim !== undefined ? g.aim : spread, sight = aim && g.levels && s.optic ? zero(view, s.range, g.speed) : view; // lunette : chute de balle corrigée
    for (let i = 0; i < (g.pellets ?? 1); i++) bullet(p, g, spreadDir(sight, flat), g.pellets ? i < 4 : g.semi || g.every > 1 ? s.n % 2 === 0 || g.semi : s.n % 3 === 0);
    if (!g.semi || g.brass) eject(p, view, g);
    else system.runTimeout(() => { if (p.isValid) { eject(p, p.getViewDirection(), g); fx(p.dimension, "fumee_canon", muzzle(p, p.getViewDirection(), 0.7), { direction: { x: 0, y: 1, z: 0 } }); } }, 14);
  }
  const m = muzzle(p, view, 1.9);
  fx(dim, "fumee_canon", m, { direction: view });
  if (g.heavy) for (let i = 2; i < 22; i++) fx(dim, "sillage_feu", add(p.getHeadLocation(), mul(view, i * 5)), { direction: view });
  if (id === "arsenal:sniper") system.runTimeout(() => { if (p.isValid && held(p)?.typeId === id) sound(p.dimension, "sniper_culasse", p.location, 0.9); }, 8);
  showAmmo(p, id);
}
const BRASS = { pistolet: "douille_petite", smg: "douille_petite", assaut: "douille", lourd: "douille_grosse", minigun: "douille_grosse", sniper: "douille_grosse", dmr: "douille", antimat: "douille_grosse", pompe: "douille_cartouche" };
function eject(p, view, g) {
  const r = rightOf(view), at = add(add(p.getHeadLocation(), mul(view, 0.7)), add(mul(r, 0.3), { x: 0, y: -0.18, z: 0 }));
  const out = () => ({ direction: norm(add(mul(r, 1), { x: rnd(0.4), y: 0.75 + rnd(0.3), z: rnd(0.4) })) });
  fx(p.dimension, BRASS[g.snd] ?? "douille", at, out());
  if (g.snd === "lourd") fx(p.dimension, "maillon", at, out());
  const n = state(p).n, k = g.every > 1 ? 1 : 3;
  if (n % k === 0) for (const d of g.semi ? [8, 13] : [8 + (n % 4)]) system.runTimeout(() => { if (p.isValid) sound(p.dimension, "douille", p.location, d > 11 ? 0.25 : 0.45, g.snd === "lourd" || g.snd === "minigun" ? 0.75 : 1); }, d);
}
function release(p, s) {
  const id = s.firing;
  s.firing = null; s.loopAt = 0;
  if (!id || !GUNS[id]) return;
  const g = s.shotG ?? GUNS[id];
  if (g.loop) silence(p.dimension, g.snd);
  if (g.tail && s.n && !g.quiet) report(p.dimension, p.getHeadLocation(), g.snd + "_queue", "", g.loop ? 1 : 0.7, 40, p);
  if (g.spinup) sound(p.dimension, "rotation_fin", p.location, 0.8);
  if (s.n > 8) for (let i = 0; i < (s.n > 18 ? 14 : 5); i++) system.runTimeout(() => { if (p.isValid && held(p)?.typeId === id && !s.firing) fx(p.dimension, "fumee_canon", muzzle(p, p.getViewDirection(), 1.7), { direction: { x: 0, y: 1, z: 0 } }); }, 1 + Math.round(i * 2.6)); // le canon fume encore après une longue rafale
}
function trigger(p, id) {
  const g = G(p, id), s = state(p), now = system.currentTick;
  if (now < s.menu || /** @type {any} */ (s).veh) return; // le pilote a les mains prises
  s.n = 0;
  if (s.reload || now < s.next && g.semi) return;
  if (magOf(p, id) <= 0) { startReload(p, id); return; }
  if (g.semi) {
    s.next = now + g.every;
    shoot(p, id);
    if (g.projectile && magOf(p, id) <= 0) system.runTimeout(() => { if (p.isValid && held(p)?.typeId === id) startReload(p, id); }, 9);
    return;
  }
  s.firing = id;
  s.next = Math.max(s.next, now + (g.spinup ?? 0));
  if (g.spinup) sound(p.dimension, "rotation", p.location, 0.9);
  else if (now >= s.next) fireLoop(p, s, now); // premier coup immédiat
}
// Recul : la vue monte vraiment, puis redescend en partie quand on relâche
let recoilSetting;
const recoilPower = () => (recoilSetting ??= Number(world_("recul")) / 100);
const turn = { ok: 0, ko: 0 };
function applyRecoil(p, s, now) {
  const k = (recoilPower() * opt(p, "recul")) / 100;
  if (k <= 0) { s.rx = s.ry = s.back = 0; return; }
  let dx = 0, dy = 0;
  if (Math.abs(s.rx) > 0.03 || Math.abs(s.ry) > 0.03) {
    dx = -s.rx * 0.62; dy = s.ry * 0.62; s.rx *= 0.38; s.ry *= 0.38;
    s.back = Math.min(7, s.back - dx * 0.4);
  } else if (s.back > 0.08 && now - s.lastShot > 4) { dx = Math.min(s.back, Math.max(0.2, s.back * 0.28)); s.back -= dx; }
  if (!dx && !dy) return;
  const r = p.getRotation(), to = { x: Math.max(-89, Math.min(89, r.x + dx * k)), y: ((r.y + dy * k + 540) % 360) - 180 };
  if (turn.ko > 5 && !turn.ok) { quiet(() => p.teleport(p.location, { rotation: to, keepVelocity: true })); return; } // si setRotation reste sans effet
  quiet(() => p.setRotation(to));
  if (turn.ok < 3 && Math.abs(dx * k) > 0.6) system.runTimeout(() => quiet(() => { const moved = p.getRotation().x - r.x; moved * dx > 0 && Math.abs(moved) > Math.abs(dx * k) * 0.35 ? turn.ok++ : turn.ko++; }), 1);
}
function fireLoop(p, s, now) {
  const id = s.firing, g = G(p, id);
  if (now < s.next) return;
  if (g.chauffe) { s.chaud = Math.max(0, (s.chaud ?? 0) - Math.max(0, now - (s.chaudT ?? now) - 1) * 0.8) + 1; s.chaudT = now; if (now % 8 === 0) quiet(() => p.addEffect("slowness", 14, { amplifier: 1, showParticles: false })); if (s.chaud > g.chauffe) { release(p, s); s.next = now + 50; s.chaud = g.chauffe * 0.35; s.chaudT = now + 50; sound(p.dimension, "vapeur", p.location, 1.2); hud(p, (EN ? "§6Barrels red-hot: two and a half seconds of rest" : "§6Canons brûlants : deux secondes et demie de repos"), 50); return; } }
  for (let k = 0; k < (g.burst ?? 1); k++) {
    if (magOf(p, id) <= 0) { release(p, s); if (opt(p, "auto") || illimite(p)) system.runTimeout(() => { if (p.isValid && held(p)?.typeId === id) startReload(p, id); }, 3); else { own(p, "clic"); hud(p, (EN ? "§cEmpty §8- attack: reload" : "§cVide §8- frapper : recharger"), 25); } return; }
    shoot(p, id, k === 0);
  }
  s.next = now + g.every;
}

// ===================== EXPLOSIONS =====================
/** Point de départ d'un objet lancé : devant le mur si on y est collé, jamais dedans */
function depart(dim, tete, dir, d) {
  const h = quiet(() => rayBloc(dim, tete, dir, { maxDistance: d + 0.2, includePassableBlocks: false }));
  return add(tete, mul(dir, h ? Math.max(0, len(sub(add(h.block.location, h.faceLocation), tete)) - 0.2) : d));
}
const COTES = [{ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }], EPAIS = 0.13;
const SORTIES = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]], MOU = /grass$|fern|flower|bush|sapling|mushroom$|vine|torch|rail|carpet|_plant|dandelion|poppy|tulip|orchid|roots|sprouts|wheat|web|redstone_wire|button|sign|kelp|dripleaf|fungus/;
/** Ce point est-il dans la matière ? Le jeu ne dit pas si un bloc est solide : on part de l'air d'à côté et on regarde si une surface sépare de ce point.
 * Une dalle, une barrière ou de l'herbe ne remplissent donc pas toute leur case */
function plein(dim, q) {
  const b = quiet(() => dim.getBlock(q)); if (!b || b.isAir || b.isLiquid) return false; const c = b.location;
  for (const [x, y, z] of SORTIES) {
    const v = quiet(() => dim.getBlock({ x: c.x + x, y: c.y + y, z: c.z + z })); if (!v || !(v.isAir || v.isLiquid || MOU.test(v.typeId))) continue;
    const bord = x ? (x > 0 ? c.x + 1 - q.x : q.x - c.x) : y ? (y > 0 ? c.y + 1 - q.y : q.y - c.y) : z > 0 ? c.z + 1 - q.z : q.z - c.z, d = bord + 0.3;
    return !!quiet(() => rayBloc(dim, { x: q.x + x * d, y: q.y + y * d, z: q.z + z * d }, { x: -x, y: -y, z: -z }, { maxDistance: d + 0.02, includePassableBlocks: false })); // à fleur de surface, c'est déjà dedans
  }
  return !MOU.test(b.typeId);
}
/** Une grenade a une épaisseur : on l'écarte des murs, et si un coin l'a avalée elle revient au dernier endroit libre */
function ecarter(o) {
  if (plein(o.dim, o.pos)) { if (o.libre) { o.pos = { ...o.libre }; o.vel = { x: o.vel.x * -0.3, y: Math.min(0, o.vel.y), z: o.vel.z * -0.3 }; } return; }
  if (o.rest) return;
  for (const c of COTES) {
    const h = quiet(() => rayBloc(o.dim, o.pos, c, { maxDistance: EPAIS, includePassableBlocks: false })); if (!h) continue;
    const k = c.x ? "x" : "z", mur = h.block.location[k] + h.faceLocation[k]; o.pos = { ...o.pos, [k]: mur - c[k] * EPAIS }; if (o.vel[k] * c[k] > 0) o.vel = { ...o.vel, [k]: o.vel[k] * -0.4 };
  }
  if (!plein(o.dim, o.pos)) o.libre = { ...o.pos };
}
/** Remonte un projectile qui se retrouverait dans un bloc */
function unstick(o) {
  // dalles, chemins, neige, terre labourée : on cherche la vraie surface juste au-dessus
  const up = quiet(() => o.dim.getBlock({ x: o.pos.x, y: o.pos.y + 0.55, z: o.pos.z })), g = up?.isAir ? quiet(() => rayBloc(o.dim, { x: o.pos.x, y: o.pos.y + 0.55, z: o.pos.z }, { x: 0, y: -1, z: 0 }, { maxDistance: 0.7, includePassableBlocks: false })) : undefined;
  if (g) { const y = g.block.location.y + g.faceLocation.y; if (y > o.pos.y - 0.1) {
    o.pos = { x: o.pos.x, y: y + 0.13, z: o.pos.z };
    if (o.vel.y < -0.13) { sound(o.dim, "rebond", o.pos, Math.min(1, len(o.vel))); o.vel = { x: o.vel.x * 0.62, y: o.vel.y * -0.42, z: o.vel.z * 0.62 }; } // elle rebondit
    else if (o.vel.y <= 0) { o.vel = { x: o.vel.x * 0.84, y: 0, z: o.vel.z * 0.84 }; if (Math.hypot(o.vel.x, o.vel.z) < 0.06) { o.vel = { x: 0, y: 0, z: 0 }; o.rest = true; } } // elle roule, puis s'arrête
  } }
  if (!plein(o.dim, o.pos)) return; const b = quiet(() => o.dim.getBlock(o.pos)); if (!b) return;
  for (let k = 1; k <= 3; k++) {
    const h = quiet(() => rayBloc(o.dim, add(o.pos, { x: 0, y: k, z: 0 }), { x: 0, y: -1, z: 0 }, { maxDistance: k + 0.5, includePassableBlocks: false }));
    if (h && h.block.location.y + h.faceLocation.y > o.pos.y) { o.pos = { x: o.pos.x, y: h.block.location.y + h.faceLocation.y + 0.16, z: o.pos.z }; o.vel = { x: o.vel.x * 0.5, y: 0, z: o.vel.z * 0.5 }; return; }
  }
}
const covered = (dim, pos, o) => { const to = sub(o.getHeadLocation(), pos), d = len(to); return d > 0.8 && !!quiet(() => rayBloc(dim, pos, norm(to), { maxDistance: d - 0.4, includePassableBlocks: false })); };
/** Oreilles qui sifflent : sons étouffés, sifflement, battements de cœur, jambes lourdes */
function stun(p, force, flash) {
  if (force < 0.12 || p.getGameMode() === GameMode.Spectator) return;
  const s = state(p), now = system.currentTick, k = Math.min(1, force);
  const [name, time] = k > 0.68 ? ["acouphene_long", 220] : k > 0.36 ? ["acouphene_moyen", 130] : ["acouphene_court", 64];
  if (now + time * 0.6 > s.deaf) {
    s.deaf = now + Math.round(time * 0.62);
    system.runTimeout(() => quiet(() => { p.runCommand("stopsound @s arsenal.acouphene_court"); p.runCommand("stopsound @s arsenal.acouphene_moyen"); p.playSound("arsenal." + name, { volume: 0.55 + k * 0.45 }); }), 3);
  }
  quiet(() => p.addEffect("slowness", Math.round(20 + k * 50), { amplifier: k > 0.6 ? 2 : 0, showParticles: false }));
  system.runTimeout(() => shake(p, 0.1 + k * 0.22, (time / 20) * 0.5, "rotational"), 10);
  if (!flash && k > 0.6) quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.01, blue: 0.01 }, fadeTime: { fadeInTime: 0.04, holdTime: 0.12 + k * 0.2, fadeOutTime: 0.8 + k } }));
}
/** Onde de choc ressentie : elle arrive avec le son, bouscule le joueur et déforme la vue (marche même si le tremblement de caméra est coupé) */
function slam(dim, pos, force, reach) {
  for (const o of gens()) {
    const d = o.dimension.id === dim.id ? len(sub(o.location, pos)) : 1e9;
    if (d > reach || o.getGameMode() === GameMode.Spectator) continue;
    system.runTimeout(() => quiet(() => {
      if (!o.isValid) return;
      const s = state(o), k = Math.min(1, force * (1 - d / reach) * (covered(dim, add(pos, { x: 0, y: 1.5, z: 0 }), o) ? 0.6 : 1)), away = norm({ x: o.location.x - pos.x, y: 0, z: o.location.z - pos.z });
      if (k < 0.08) return;
      if (d > 8) own(o, "souffle", 0.35 + k * 0.65);
      if (!s.optic && !s.far) { // coup de poing dans la vue, puis retour souple
        o.camera.setFov({ fov: 72 + 34 * k, easeOptions: { easeTime: 0.05, easeType: EasingType.OutQuad } });
        system.runTimeout(() => quiet(() => { if (!s.optic && !s.far) o.camera.setFov({ easeOptions: { easeTime: 0.35 + k * 0.4, easeType: EasingType.OutQuad } }); }), 3);
      }
      if (o.isOnGround) o.applyKnockback({ x: away.x * 0.9 * k, z: away.z * 0.9 * k }, 0.12 + 0.24 * k);
    }), Math.max(1, Math.round(d / 17)));
  }
}
function flashbang(dim, ground, owner) {
  const up = quiet(() => rayBloc(dim, ground, { x: 0, y: 1, z: 0 }, { maxDistance: 1.1, includePassableBlocks: false })), pos = add(ground, { x: 0, y: up ? 0.25 : 0.9, z: 0 }); // elle claque au-dessus du sol
  fx(dim, "exp_flash", pos, { taille: 2.2 }); fx(dim, "exp_etincelles", pos, { taille: 0.8 }); fx(dim, "exp_fumee", pos, { taille: 0.35 });
  report(dim, pos, "aveuglante", "explosion_loin", 1.6, 200);
  for (const o of gens()) {
    if (o.dimension.id !== dim.id) continue;
    const to = sub(pos, o.getHeadLocation()), d = len(to);
    if (d > 26) continue;
    const hidden = covered(dim, pos, o) && covered(dim, add(pos, { x: 0, y: up ? 0 : 0.9, z: 0 }), o) && covered(dim, add(ground, { x: 0, y: 0.2, z: 0 }), o), look = dot(norm(to), o.getViewDirection()); // 1 = regarde la grenade, -1 = dos tourné
    const blind = hidden ? (d < 7 ? 0.22 : 0) : Math.max(0.35, 1 - d / 26) * (look > 0.35 ? 1.15 : look > -0.2 ? 0.8 : 0.45);
    if (blind > 0.06) quiet(() => o.camera.fade({ fadeColor: { red: 1, green: 1, blue: 1 }, fadeTime: { fadeInTime: 0.02, holdTime: Math.min(3.5, blind * 3.4), fadeOutTime: 0.6 + blind * 3.2 } }));
    stun(o, (1 - d / 22) * (hidden ? 0.5 : 1), true);
  }
  for (const e of quiet(() => dim.getEntities({ location: pos, maxDistance: 14, excludeTypes: [...IGNORE, "minecraft:player"] })) ?? []) quiet(() => {
    const f = 1 - len(sub(e.location, pos)) / 16;
    e.addEffect("slowness", Math.round(120 * f), { amplifier: 5, showParticles: false }); e.addEffect("weakness", Math.round(160 * f), { amplifier: 3, showParticles: false }); e.addEffect("blindness", Math.round(140 * f), { showParticles: false });
  });
}
/** Prévenus à chaque explosion : (dimension, position, réglages) */
export const surExplosion = /** @type {((dim: any, pos: any, K: any) => void)[]} */ ([]);
export function explode(dim, pos, kind, owner, boost = 1) {
  if (kind === "flash") { flashbang(dim, pos, owner); return; }
  if (kind === "fumigene") { smoke(dim, pos); return; }
  if (kind === "incendiaire") { thermite(dim, pos, owner); return; }
  if (GAS[kind]) { releaseGas(dim, pos, kind, owner); return; }
  const K_ = typeof kind === "string" ? BLAST[kind] : kind, W = Number(world_("souffle")) / 100, K = W === 1 ? K_ : { ...K_, power: Math.min(18, K_.power * W), radius: K_.radius * Math.sqrt(W), dmg: K_.dmg * W }, src = owner?.isValid ? owner : undefined, z = K.size; for (const g of surExplosion) quiet(() => g(dim, pos, K));
  fx(dim, "exp_flash", pos, { taille: z }); fx(dim, "exp_boule", pos, { taille: z }); fx(dim, "exp_onde", add(pos, { x: 0, y: 0.15, z: 0 }), { taille: z });
  fx(dim, "exp_etincelles", pos, { taille: z }); fx(dim, "exp_debris", pos, { taille: z }); fx(dim, "exp_poussiere", pos, { taille: z }); fx(dim, "exp_fumee", add(pos, { x: 0, y: 0.6, z: 0 }), { taille: z });
  report(dim, pos, K.snd, K.loin ?? "explosion_loin", 1.6, 360, undefined, "basse_enorme");
  if (z >= 0.9) system.runTimeout(() => eclairer(dim, pos, z), 1); if (z >= 1.2) blaze(dim, pos, z); else fx(dim, "exp_braises", pos, { taille: z * 0.7 });
  system.runTimeout(() => sound(dim, "gravats", pos, 1), 10);
  if (z >= 1.2) slam(dim, pos, Math.min(1.6, z / 1.9), 22 * z);
  for (const o of gens()) {
    if (o.dimension.id !== dim.id) continue;
    const d = len(sub(o.location, pos));
    if (d < 34) shake(o, 1.1 * z * (1 - d / 34), 0.6, "positional");
    const near = 1 - d / (K.radius * 1.9);
    if (near > 0 && !K.blank) stun(o, near * (covered(dim, pos, o) ? 0.55 : 1) * Math.min(1.15, 0.75 + z * 0.3), false);
  }
  if (K.blank) return; // exercice à blanc : le spectacle, sans les dégâts
  for (const e of quiet(() => dim.getEntities({ location: pos, maxDistance: K.radius, excludeTypes: IGNORE })) ?? []) {
    if (!e.getComponent("minecraft:health") || allied(src, e)) continue;
    const to = sub(add(e.location, { x: 0, y: 0.9, z: 0 }), pos), d = len(to);
    if (d > 0.9 && quiet(() => rayBloc(dim, pos, norm(to), { maxDistance: d - 0.4, includePassableBlocks: false }))) continue; // à couvert
    const f = Math.max(0, 1 - d / (K.radius + 1)), push = norm({ x: to.x, y: 0, z: to.z });
    const player = src?.typeId === "minecraft:player" && src.id !== e.id ? src : undefined;
    const hit = shielded(e, K.dmg * f * boost, "souffle");
    quiet(() => e.applyDamage(Math.max(1, Math.round(hit)), src ? { cause: EntityDamageCause.entityExplosion, damagingEntity: src } : { cause: EntityDamageCause.entityExplosion }));
    if (player && (quiet(() => e.getComponent("minecraft:health")?.currentValue) ?? 0) <= 0) { own(player, "elimine"); hud(player, (EN ? `§c${I_SKULL} §fEliminated` : `§c${I_SKULL} §fÉliminé`), 22); }
    quiet(() => e.applyKnockback({ x: push.x * 2.4 * f, z: push.z * 2.4 * f }, 0.75 * f));
  }
  for (const c of [...charges]) if (c.dim === dim.id && !c.fired && len(sub(center(c), pos)) < K.radius * 0.6) blowCharge(c, 3); // réaction en chaîne
  blastAir(dim, pos, K.radius, K.dmg * boost, src);
  secousse(dim, pos, K.power, src); souffleMats(dim, pos, K.radius);
  if (destruction()) quiet(() => souffler(dim, pos, K.power, { breaksBlocks: true, causesFire: K.fire, source: src }));
}

/** Une vraie lumière, un quart de seconde : l'explosion éclaire les murs autour d'elle */
let eclats = 0;
function eclairer(dim, pos, z) {
  if (eclats > 3) return; const l = { x: Math.floor(pos.x), y: Math.floor(pos.y + 1), z: Math.floor(pos.z) }; let b = quiet(() => dim.getBlock(l)); if (b && !b.isAir) b = quiet(() => dim.getBlock({ ...l, y: l.y + 2 })); if (!b?.isAir) return; const w = b.location; eclats++;
  quiet(() => b.setType("minecraft:light_block_15")); system.runTimeout(() => { eclats--; quiet(() => { const c = dim.getBlock(w); if (c && /light_block/.test(c.typeId)) c.setType("minecraft:air"); }); }, Math.round(4 + z * 1.5));
}
/** Grande explosion en plusieurs temps : éclair, dôme de choc, gerbe de terre, débris en feu, colonne de fumée */
let comets = [];
function blaze(dim, pos, z) {
  const up = (h) => add(pos, { x: 0, y: h, z: 0 }), late = (t, f) => system.runTimeout(f, t);
  fx(dim, "exp_dome", pos, { taille: z }); fx(dim, "exp_eclair", pos, { taille: z }); fx(dim, "exp_gerbe", pos, { taille: z }); fx(dim, "exp_braises", up(0.3), { taille: z });
  late(1, () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; fx(dim, "onde_sol", add(pos, { x: Math.cos(a) * z, y: 0.3, z: Math.sin(a) * z }), { direction: { x: Math.cos(a), y: 0.07, z: Math.sin(a) } }); } });
  for (let i = 0; i < 4; i++) late(2 + i * 2, () => fx(dim, "exp_boule", add(pos, { x: rnd(3 * z), y: 0.4 + Math.random() * 1.6 * z, z: rnd(3 * z) }), { taille: z * (0.62 - i * 0.07) }));
  for (let i = 0; i < 9; i++) late(5 + i * 5, () => fx(dim, "exp_colonne", up(0.6 + i * 0.55 * z), { taille: z }));
  if (comets.length < 24) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, r = (0.16 + Math.random() * 0.26) * Math.sqrt(z); comets.push({ dim, z, pos: up(0.6), vel: { x: Math.cos(a) * r, y: (0.42 + Math.random() * 0.4) * Math.sqrt(z), z: Math.sin(a) * r }, age: 0 }); }
}
function stepComet(c) {
  c.vel = { x: c.vel.x * 0.985, y: c.vel.y - 0.045, z: c.vel.z * 0.985 }; c.pos = add(c.pos, c.vel);
  fx(c.dim, "comete", c.pos); if (c.age % 2 === 0) fx(c.dim, "sillage_noir", c.pos, { taille: 0.13 });
  if (++c.age > 60) return false;
  if (c.vel.y < 0 && plein(c.dim, c.pos)) { fx(c.dim, "etincelles", c.pos, { direction: { x: 0, y: 1, z: 0 } }); return false; }
  return true;
}

// ===================== PROJECTILES =====================
// Toute la trajectoire est calculée ici ; l'entité n'est qu'un visuel. Même si elle disparaît, l'explosion a lieu.
let shots = [];
const live = new Set();
function launch(p, kind, dir, view) {
  const dim = p.dimension, F = FLIGHT[kind], hand = !!F.bounce;
  const pos = hand ? depart(dim, p.getHeadLocation(), dir, 0.5) : add(p.getHeadLocation(), mul(dir, 0.9)); // collé à un mur, elle part devant le mur et pas dedans
  const entity = quiet(() => dim.spawnEntity(F.type, pos));
  if (entity) { live.add(entity.id); if (!hand) viser(entity, dir, undefined); }
  const o = { ...F, kind, entity, dim, pos, libre: hand ? { ...p.getHeadLocation() } : undefined, dir, vel: mul(dir, F.speed), owner: p, age: 0, target: undefined, boost: hand ? 1 : state(p).g?.boost ?? 1, ammo: hand ? 0 : state(p).g?.mods.b ?? 0 };
  if (hand) o.vel = add(o.vel, mul(p.getVelocity(), 0.6));
  if (kind === "missile") {
    const s = state(p);
    o.target = s.lock?.ready && s.lock.entity.isValid ? s.lock.entity : undefined;
    s.lock = null;
  }
  if (kind === "gl" && p.isSneaking) { // éclatement programmé : un peu après la distance visée
    const eye = p.getHeadLocation(), h = quiet(() => rayBloc(dim, eye, view, { maxDistance: 110, includePassableBlocks: false })), d = h ? len(sub(add(h.block.location, h.faceLocation), eye)) : 0;
    if (d > 8) {
      const to = add(add(eye, mul(view, d + 1.4)), { x: 0, y: 0.9, z: 0 }), gap = sub(to, o.pos), T = Math.max(4, Math.round(Math.hypot(gap.x, gap.z) / 1.75)), reach = (1 - 0.995 ** T) / 0.005; // l'arme relève le tir toute seule
      o.vel = { x: gap.x / reach, y: gap.y / T + (o.gravity * (T + 1)) / 2, z: gap.z / reach }; o.life = T; hud(p, (EN ? `§bAirburst set: §f${Math.round(d)} m` : `§bÉclatement programmé : §f${Math.round(d)} m`), 25); }
  }
  shots.push(o);
  if (kind === "rocket" || kind === "missile") {
    const back = add(p.getHeadLocation(), mul(view, -1.2));
    for (let i = 0; i < 3; i++) fx(dim, "souffle", back, { direction: mul(view, -1) });
  }
}
/** Bombe lâchée en plein vol (missile à fragmentation) */
function dropBomb(owner, dim, pos, vel, type = FLIGHT.gl.type, blast = "gl") {
  const F = FLIGHT.gl, entity = quiet(() => dim.spawnEntity(type, pos));
  if (entity) live.add(entity.id);
  shots.push({ ...F, life: 260, calm: true, kind: blast, entity, dim, pos, dir: norm(vel), vel, owner, age: 0, target: undefined, boost: 1.4 });
}
/** Obus de mortier : trajectoire calculée d'avance */
function lob(p, pos, vel, opt) {
  const entity = quiet(() => p.dimension.spawnEntity("arsenal:obus_vol", pos));
  if (entity) live.add(entity.id);
  const o = { ...FLIGHT.gl, calm: true, kind: "mortier", entity, dim: p.dimension, pos, dir: norm(vel), vel, owner: p, age: 0, target: undefined, boost: state(p).g?.boost ?? 1, ...opt };
  shots.push(o); return o;
}
/** Hauteur de neige, de tapis ou de feuilles mortes à cet endroit : l'objet se pose dessus, pas dedans */
function dessus(dim, w) {
  const b = quiet(() => dim.getBlock(w)); if (!b || b.isAir) return 0; const t = b.typeId, y = w.y - b.location.y;
  const h = /snow_layer/.test(t) ? (Number(quiet(() => b.permutation.getState("height")) ?? 0) + 1) / 8 : /carpet|leaf_litter|pale_moss|lily_pad|flowerbed|petals/.test(t) ? 0.07 : 0;
  return h > y ? h - y : 0;
}
/** Remplace l'entité en vol par une neuve : sans vitesse passée, le client l'affiche exactement là où elle est */
function neuve(dim, type, w, vieille) {
  if (vieille) { live.delete(vieille.id); quiet(() => vieille.remove()); }
  const e = quiet(() => dim.spawnEntity(type, w)); if (e) { live.add(e.id); quiet(() => e.clearVelocity()); } return e;
}
const prevenir = (e, pret) => { if (e?.typeId === "minecraft:player") { own(e, pret ? "alerte_critique" : "bip", pret ? 0.7 : 0.5, pret ? 1.3 : 0.8); if (pret) hud(e, (EN ? "§c§lMISSILE LOCKED ON YOU §r§7take cover" : "§c§lMISSILE VERROUILLÉ SUR TOI §r§7mets-toi à couvert"), 40); } };
/** Engins dont l'angle est envoyé à part : le jeu n'affiche jamais son angle par défaut, couché, en attendant le vrai */
const AXES = new Set(["avangard", "balistique", "brahmos", "dague", "dark_eagle", "iskander", "m51", "missile_tw", "noisetier", "ogive", "porteur", "sarmat", "scalp", "zircon", "missile_vol", "roquette_vol", "roquette_sol_vol", "intercepteur_haut", "obus_art", "roquette_art", "avion", "bombardier", "furtif", "reco", "drone", "drone_cam", "fpv", "bombe_vol", "bombe_lourde", "bombe_mop", "obus_vol"].map((n) => "arsenal:" + n)), axes = new Map();
/** Oriente un engin le long de sa route ; cap : le côté vers lequel il va basculer, tant qu'il monte tout droit */
function viser(e, d, cap) {
  if (!e) return; const q = axes.get(e.id) ?? { x: undefined, y: 0 }, y = Math.hypot(d.x, d.z) > 0.035 ? (Math.atan2(-d.x, d.z) * 180) / Math.PI : cap ? (Math.atan2(-cap.x, cap.z) * 180) / Math.PI : q.y, x = (-Math.asin(Math.max(-1, Math.min(1, d.y))) * 180) / Math.PI, r = Math.round(x * 10) / 10;
  quiet(() => e.setRotation({ x, y })); q.y = y;
  if (q.x !== r && AXES.has(e.typeId)) { q.x = r; quiet(() => e.setProperty("arsenal:pitch", r)); }
  if (axes.size > 300) axes.clear(); q.t = system.currentTick; axes.set(e.id, q);
}
/** L'angle de cet engin vient-il d'être envoyé par viser ? */
export const visee = (id) => (axes.get(id)?.t ?? -9) >= system.currentTick - 2 && axes.get(id).x !== undefined;
function follow(o) {
  if (o.bounce && o.rest) { // posée : on ne la pousse plus jamais
    if (o.pose && o.entity?.isValid) { if (o.age % 10 === 0) quiet(() => o.entity.teleport(o.pos)); return; }
    o.pose = true; o.pos = add(o.pos, { x: 0, y: -0.09, z: 0 }); o.haut = dessus(o.dim, o.pos); o.pos = add(o.pos, { x: 0, y: o.haut, z: 0 }); o.entity = neuve(o.dim, o.type, o.pos, o.entity); quiet(() => { o.entity?.setProperty("arsenal:vol", 0); o.entity?.setRotation({ x: 0, y: (o.age * 47) % 360 }); }); return;
  } else if (o.bounce && o.pose) { o.pose = false; quiet(() => o.entity?.setProperty("arsenal:vol", 1)); }
  const e = o.entity, ici = e && quiet(() => e.location);
  if (!ici) return;
  const gap = sub(o.pos, ici);
  // une grenade est replacée pile à chaque tick : poussée, elle continuerait sur sa lancée et s'enfoncerait à l'écran
  if (o.bounce) { if (len(gap) > 0.01) quiet(() => { e.clearVelocity(); e.teleport(o.pos, { keepVelocity: false }); }); }
  else if (len(gap) > 6) quiet(() => e.teleport(o.pos));
  else quiet(() => { e.clearVelocity(); e.applyImpulse(gap); });
  viser(e, norm(len(o.vel) > 0.01 ? o.vel : o.dir), o.cap);
}
function stepShot(o) {
  if (++o.age >= o.life) return detonate(o, o.pos);
  if (o.target?.isValid) {
    const goal = add(o.target.location, { x: 0, y: 0.8, z: 0 }), side = Math.hypot(goal.x - o.pos.x, goal.z - o.pos.z);
    if (o.over === undefined) o.over = !isAir(o.target) && side > 16; // cible au sol : attaque par le dessus
    if (o.over && side < 7) o.over = false;
    const want = norm(sub(o.over ? add(goal, { x: 0, y: Math.min(24, side * 0.75), z: 0 }) : goal, o.pos));
    o.dir = norm(add(mul(o.dir, 0.74), mul(want, 0.26)));
  }
  if (o.accel) { o.speed = Math.min(o.max, o.speed + o.accel); o.drop = (o.drop ?? 0) - o.gravity; o.vel = add(mul(o.dir, o.speed), { x: 0, y: o.drop, z: 0 }); }
  else if (!o.rest) o.vel = { x: o.vel.x * 0.995, y: o.vel.y - o.gravity, z: o.vel.z * 0.995 };
  const step = len(o.vel);
  if (step > 0.001 && !o.rest) {
    const d = norm(o.vel), hit = rayBloc(o.dim, o.pos, d, { maxDistance: step + (o.bounce ? 0.12 : 0), includePassableBlocks: false });
    const at = hit && add(hit.block.location, hit.faceLocation);
    if (!o.bounce) {
      if (!o.calm && hitAir(o.dim, o.pos, o.vel, 120, o.owner, 1.2)) return detonate(o, o.pos);
      const first = rayEntites(o.dim, o.pos, d, { maxDistance: Math.max(0.1, at ? len(sub(at, o.pos)) : step), excludeTypes: IGNORE })
        .filter((h) => h.entity.id !== quiet(() => o.owner?.id)).sort((a, b) => a.distance - b.distance)[0];
      if (first) return detonate(o, add(o.pos, mul(d, Math.max(0, first.distance - 0.2))));
      if (at) return detonate(o, add(at, mul(d, -0.3)));
      o.pos = add(o.pos, o.vel);
    } else if (at) {
      const n = NORMAL[hit.face], ax = axisOf(hit.face), fast = step;
      o.vel = mul(o.vel, 0.62); o.vel[ax] *= -0.55;
      o.pos = add(at, { x: n[0] * 0.13, y: n[1] * 0.13, z: n[2] * 0.13 });
      if (hit.face === "Up" && Math.abs(o.vel.y) < 0.09) { o.vel.y = 0; if (Math.hypot(o.vel.x, o.vel.z) < 0.07) { o.vel = { x: 0, y: 0, z: 0 }; o.rest = true; quiet(() => o.entity?.setProperty("arsenal:vol", 0)); } }
      if (fast > 0.18) sound(o.dim, "rebond", o.pos, Math.min(1, fast));
    } else {
      // une grenade qui touche quelqu'un retombe à ses pieds
      const qui = !o.tape && Math.hypot(o.vel.x, o.vel.z) > 0.2 ? rayEntites(o.dim, o.pos, d, { maxDistance: step, excludeTypes: IGNORE }).find((h) => h.entity.id !== quiet(() => o.owner?.id)) : undefined;
      if (qui) { o.tape = 1; o.pos = add(o.pos, mul(d, Math.max(0, qui.distance - 0.15))); o.vel = { x: o.vel.x * -0.14, y: Math.min(0, o.vel.y * 0.3), z: o.vel.z * -0.14 }; sound(o.dim, "rebond", o.pos, 0.6); } else o.pos = add(o.pos, o.vel);
    }
  }
  if (o.rest && o.age % 4 === 0 && !quiet(() => rayBloc(o.dim, o.pos, { x: 0, y: -1, z: 0 }, { maxDistance: 0.3 + (o.haut ?? 0), includePassableBlocks: false }))) { o.rest = false; o.haut = 0; }
  if (o.bounce && !o.pose) { ecarter(o); unstick(o); const v = Math.hypot(o.vel.x, o.vel.z) < 0.22 && Math.abs(o.vel.y) < 0.12 ? 2 : 1; if (!o.rest && o.sol !== v) { o.sol = v; quiet(() => o.entity?.setProperty("arsenal:vol", v)); } } // elle ralentit : elle tourne moins vite
  follow(o);
  if (o.accel) {
    fx(o.dim, "flamme", sub(o.pos, mul(norm(o.vel), 0.7)), { direction: mul(norm(o.vel), -1) });
    trainer(o, "trainee", 5, 1, false, 0.55);
    if (o.age % 16 === 1) sound(o.dim, "vol_roquette", o.pos, 2);
  }
  return true;
}
function detonate(o, pos) {
  if (o.entity) { live.delete(o.entity.id); quiet(() => o.entity.remove()); }
  explode(o.dim, pos, o.ammo === 2 && BLAST[o.kind] ? { ...BLAST[o.kind], fire: true } : o.kind, o.owner, o.boost);
  if (o.ammo === 1 && destruction()) for (let k = 1; k <= 3; k++) system.runTimeout(() => quiet(() => souffler(o.dim, add(pos, mul(norm(o.vel), k * 1.8)), 2, { breaksBlocks: true })), k * 2);
  if (o.ammo === 2) for (let i = 0; i < 26; i++) quiet(() => { const b = o.dim.getBlock(add(pos, { x: rnd(4), y: rnd(1.5), z: rnd(4) })); if (destruction() && b?.isAir && !b.below()?.isAir) b.setType("minecraft:fire"); });
  if (o.ammo === 2) for (const e of quiet(() => o.dim.getEntities({ location: pos, maxDistance: 5, excludeTypes: IGNORE })) ?? []) quiet(() => e.setOnFire(6, true));
  return false;
}

// ===================== GRENADE, C4, DÉTONATEUR =====================
const consume = (p, type) => { if (!illimite(p)) takeAmmo(p, type, 1); };
function throwGrenade(p, item = "arsenal:grenade", kind = "grenade") {
  const s = state(p);
  if (system.currentTick < s.next) return;
  if (kind === "grenade" && p.isSneaking && !s.cuire) { // dégoupillée, gardée en main
    s.next = system.currentTick + 6; s.cuire = system.currentTick; sound(p.dimension, "goupille", p.location, 1); const t0 = s.cuire;
    const run = boucle(() => { const a = system.currentTick - t0; if (!p.isValid || s.cuire !== t0) return system.clearRun(run); if (held(p)?.typeId !== item || a >= FLIGHT.grenade.life) { system.clearRun(run); s.cuire = 0; consume(p, item); explode(p.dimension, add(p.location, { x: 0, y: 1, z: 0 }), "grenade", p); return; } if (a % 10 === 0) { own(p, "bip", 0.6, 1 + a / 90); hud(p, (EN ? `§6Pin pulled §f${((FLIGHT.grenade.life - a) / 20).toFixed(1)} s §8- use to throw` : `§6Dégoupillée §f${((FLIGHT.grenade.life - a) / 20).toFixed(1)} s §8- utilise pour lancer`), 12); } }, 2); return;
  }
  const deja = kind === "grenade" && s.cuire ? system.currentTick - s.cuire : 0; s.cuire = 0;
  s.next = system.currentTick + 18;
  if (!deja) sound(p.dimension, "goupille", p.location, 1);
  gesture(p, 1);
  system.runTimeout(() => {
    if (!p.isValid || held(p)?.typeId !== item) return;
    consume(p, item);
    sound(p.dimension, "lancer", p.location, 1);
    launch(p, kind, norm(add(p.getViewDirection(), { x: 0, y: 0.14, z: 0 })), p.getViewDirection()); if (deja) shots[shots.length - 1].age = Math.min(FLIGHT.grenade.life - 4, deja + 6);
  }, 6);
}

/** Le C4 se lance et se colle : mur, sol, plafond ou créature. La liste est sauvegardée, l'entité n'est que le visuel. */
let charges = [];
/** @type {Map<string, any>} */
const packs = new Map();
const C4_TYPE = "arsenal:c4_colle", FACES = { Up: 1, Down: 2, North: 3, South: 4, West: 5, East: 6 };
const center = (c) => ({ x: c.x, y: c.y, z: c.z });
const save = () => quiet(() => garderMonde("arsenal:charges", JSON.stringify(charges.filter((c) => !c.fired).slice(-200).map(({ id, dim, x, y, z, f, o }) => ({ id, dim, x, y, z, f, o })))));
const nearC4 = (p, r) => charges.filter((c) => c.o === p.id && !c.fired && c.dim === p.dimension.id && len(sub(center(c), p.location)) < r);
const dropPack = (c) => { const e = packs.get(c.id); packs.delete(c.id); quiet(() => e?.remove()); };
function packAt(c) {
  let e = packs.get(c.id);
  if (e?.isValid) return e;
  const dim = monde(c.dim);
  e = quiet(() => dim.getEntities({ type: C4_TYPE, location: center(c), maxDistance: 0.4 }))?.find((x) => !live.has(x.id) && ![...packs.values()].some((y) => y?.id === x.id)) ?? quiet(() => dim.spawnEntity(C4_TYPE, center(c)));
  if (!e) return undefined;
  packs.set(c.id, e);
  quiet(() => { e.setRotation({ x: 0, y: 0 }); e.setProperty("arsenal:face", FACES[c.f] ?? 1); });
  return e;
}
function useC4(p) {
  const s = state(p);
  if (system.currentTick < s.next) return;
  s.next = system.currentTick + 12;
  if (p.isSneaking) { // accroupi : récupérer la charge la plus proche
    const c = nearC4(p, 5).sort((a, b) => len(sub(center(a), p.location)) - len(sub(center(b), p.location)))[0];
    if (c) {
      charges = charges.filter((x) => x !== c); dropPack(c); save();
      if (!illimite(p)) giveItem(p, "arsenal:c4", 1);
      sound(p.dimension, "tube_mis", p.location, 0.7); hud(p, (EN ? `§f${I_C4} Charge recovered` : `§f${I_C4} Charge récupérée`), 25);
      return;
    }
  }
  gesture(p, 1);
  system.runTimeout(() => {
    if (!p.isValid || held(p)?.typeId !== "arsenal:c4") return;
    consume(p, "arsenal:c4"); sound(p.dimension, "lancer", p.location, 1);
    const v = p.getViewDirection();
    hurl({ dim: p.dimension, owner: p, oid: p.id, pos: depart(p.dimension, p.getHeadLocation(), v, 0.5), vel: add(mul(norm(add(v, { x: 0, y: 0.1, z: 0 })), 0.95), mul(p.getVelocity(), 0.6)) });
  }, 5);
}
/** Charges en l'air */
let tossed = [];
function hurl(o) {
  o.age = 0; o.dir = norm(o.vel); o.entity = quiet(() => o.dim.spawnEntity(C4_TYPE, o.pos));
  if (o.entity) live.add(o.entity.id);
  tossed.push(o);
}
function stepToss(o) {
  if (++o.age > 200 || o.pos.y < -70) { if (o.entity) { live.delete(o.entity.id); quiet(() => o.entity.remove()); } return false; }
  o.vel = { x: o.vel.x * 0.99, y: o.vel.y - 0.05, z: o.vel.z * 0.99 };
  const step = len(o.vel), d = norm(o.vel), hit = rayBloc(o.dim, o.pos, d, { maxDistance: step + 0.05, includePassableBlocks: false });
  const reach = hit ? len(sub(add(hit.block.location, hit.faceLocation), o.pos)) : step;
  const body = rayEntites(o.dim, o.pos, d, { maxDistance: Math.max(0.1, reach), excludeTypes: IGNORE }).filter((h) => (o.age > 6 || h.entity.id !== o.oid) && h.entity.getComponent("minecraft:health")).sort((a, b) => a.distance - b.distance)[0];
  if (!hit && !body) { o.pos = add(o.pos, o.vel); quiet(() => { o.entity?.clearVelocity(); o.entity?.teleport(o.pos, { keepVelocity: false }); }); return true; }
  const n = hit && !body ? NORMAL[hit.face] : [0, 1, 0], at = body ? add(o.pos, mul(d, body.distance)) : add(add(hit.block.location, hit.faceLocation), { x: n[0] * 0.075, y: n[1] * 0.075, z: n[2] * 0.075 });
  /** @type {any} */
  const c = { id: newUid(), dim: o.dim.id, ...at, f: body ? "Up" : hit.face, o: o.oid, fired: false };
  if (body) { c.on = body.entity; c.off = sub(at, body.entity.location); }
  if (o.entity) { live.delete(o.entity.id); quiet(() => o.entity.remove()); o.entity = undefined; }
  if (!body && c.f === "Up") c.y += dessus(o.dim, center(c));
  charges.push(c); packAt(c); save();
  sound(o.dim, "tube_mis", at, 1.1, 1.2);
  system.runTimeout(() => { sound(o.dim, "armer", center(c), 1); fx(o.dim, "voyant", center(c)); }, 5);
  const total = charges.filter((x) => x.o === o.oid && !x.fired).length;
  quiet(() => o.owner?.isValid && !o.muet && hud(o.owner, (EN ? `§f${I_C4} §aCharges placed: ${total} §8- sneak + detonator: only the one you aim at` : `§f${I_C4} §a${total} charge${total > 1 ? "s" : ""} collée${total > 1 ? "s" : ""} §8- accroupi + détonateur : seulement celle que tu vises`), 45));
  return false;
}
/** Le bloc qui portait une charge a disparu, ou un bloc a été posé dessus : elle se décolle au lieu de flotter ou de rester prise dedans */
boucle(() => {
  for (const c of [...charges]) {
    if (c.fired || c.on || !NORMAL[c.f]) continue; const dim = monde(c.dim), q = center(c), n = NORMAL[c.f], v = { x: -n[0], y: -n[1], z: -n[2] }; if (!quiet(() => dim.getBlock(q))) continue;
    // on regarde le bloc qui la porte, sans rayon : tant qu'il est là, elle ne bouge pas
    const pris = plein(dim, q), mur = quiet(() => dim.getBlock(add(q, mul(v, 0.3)))); if (!pris && (!mur || !(mur.isAir || mur.isLiquid))) continue;
    let at = q; if (pris) { const libre = [n, [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => ({ x: Math.floor(q.x) + 0.5 + x, y: Math.floor(q.y) + 0.3 + y, z: Math.floor(q.z) + 0.5 + z })).find((o) => !plein(dim, o)); if (!libre) continue; at = libre; }
    charges = charges.filter((x) => x !== c); dropPack(c); hurl({ dim, owner: gens().find((p) => p.id === c.o), oid: c.o, pos: at, vel: { x: 0, y: -0.05, z: 0 }, muet: true });
  }
}, 10);
function blowCharge(c, delay) {
  c.fired = true;
  system.runTimeout(() => {
    const n = NORMAL[c.f] ?? [0, 1, 0], at = add(center(c), { x: n[0] * 0.3, y: n[1] * 0.3, z: n[2] * 0.3 });
    charges = charges.filter((x) => x !== c); dropPack(c); save();
    explode(monde(c.dim), at, "c4", gens().find((p) => p.id === c.o));
  }, delay);
}
function triggerC4(p) {
  const s = state(p);
  if (system.currentTick < s.next) return;
  s.next = system.currentTick + 12;
  sound(p.dimension, "detonateur", p.location, 1);
  gesture(p, 2);
  const mine = charges.filter((c) => c.o === p.id && !c.fired);
  let ready = mine.filter((c) => quiet(() => monde(c.dim).getBlock(center(c))));
  if (!ready.length) { hud(p, mine.length ? (EN ? `§7${I_C4} Charges out of range` : `§7${I_C4} Charges hors de portée`) : (EN ? `§7${I_C4} No charge placed` : `§7${I_C4} Aucune charge posée`), 25); return; }
  if (p.isSneaking) { // une seule : la plus proche du viseur
    const eye = p.getHeadLocation(), v = p.getViewDirection(), aimed = ready.filter((c) => c.dim === p.dimension.id).map((c) => ({ c, k: dot(norm(sub(center(c), eye)), v) })).sort((a, b) => b.k - a.k)[0];
    if (!aimed || aimed.k < 0.9) { hud(p, (EN ? `§7${I_C4} Aim at the charge to blow up` : `§7${I_C4} Vise la charge à faire sauter`), 30); return; }
    ready = [aimed.c];
  }
  hud(p, (EN ? `§c${I_C4} Detonating: ${ready.length}` : `§c${I_C4} Mise à feu : ${ready.length}`), 30);
  ready.forEach((c, i) => { sound(monde(c.dim), "bip", center(c), 2, 1.4); blowCharge(c, 7 + i * 3); });
}
function tendCharges(now) {
  for (const c of [...charges]) {
    if (c.fired || c.on) continue;
    const dim = monde(c.dim), n = NORMAL[c.f] ?? [0, 1, 0], wall = quiet(() => { const w = { x: Math.floor(c.x - n[0] * 0.2), y: Math.floor(c.y - n[1] * 0.2), z: Math.floor(c.z - n[2] * 0.2) }, b = dim.getBlock(w); return b?.isAir && c.f === "Up" ? dim.getBlock({ ...w, y: Math.floor(c.y - 0.6) }) : b; });
    if (!wall) continue; // zone non chargée
    if (wall.isAir) { release4(c, dim); continue; } // le support a disparu
    packAt(c);
    if (now % 20 === 0) fx(dim, "voyant", add(center(c), { x: n[0] * 0.15, y: n[1] * 0.15, z: n[2] * 0.15 })); if (now % 40 === 7) quiet(() => packs.get(c.id)?.teleport(center(c)));
    if (now % 40 === 0) sound(dim, "bip", center(c), 0.35);
  }
}
/** La charge se décroche et retombe */
function release4(c, dim) {
  charges = charges.filter((x) => x !== c); dropPack(c); save();
  hurl({ dim, owner: gens().find((p) => p.id === c.o), oid: c.o, pos: center(c), vel: { x: rnd(0.05), y: 0, z: rnd(0.05) } });
}
/** Charge collée à une créature : elle la suit, et tombe si elle meurt */
function rideCharges() {
  for (const c of [...charges]) {
    if (!c.on || c.fired) continue;
    const at = c.on.isValid ? quiet(() => add(c.on.location, c.off)) : undefined, dim = monde(c.dim);
    if (!at || (quiet(() => c.on.getComponent("minecraft:health")?.currentValue) ?? 0) <= 0) { release4(c, dim); continue; }
    Object.assign(c, at);
    const e = packs.get(c.id);
    if (e?.isValid) quiet(() => { const gap = sub(at, e.location); if (len(gap) > 4) e.teleport(at); else { e.clearVelocity(); e.applyImpulse(gap); } });
    if (system.currentTick % 40 === 0) sound(dim, "bip", at, 0.35);
  }
}

// ===================== TENUE, VISÉE, VERROUILLAGE =====================
/** Ce qui est net dans la lunette : la cible la plus proche du centre, sinon le décor. Sans ça, dépasser la cible d'un cheveu enverrait la vue sur la colline derrière */
function foyer(p, s, eye, v, mag, max, d, now) {
  const demi = Math.cos((Math.min(12, 42 / mag) * Math.PI) / 180);
  if (now >= (s.fouille ?? 0)) { s.fouille = now + 4; s.cone = (quiet(() => p.dimension.getEntities({ location: p.location, maxDistance: max, excludeTypes: IGNORE })) ?? []).filter((o) => o.id !== p.id && quiet(() => dot(norm(sub(add(o.location, { x: 0, y: 1, z: 0 }), eye)), v) > demi * 0.9995 && o.getComponent("minecraft:health"))).slice(0, 12); }
  let best, note = demi; for (const o of s.cone ?? []) quiet(() => { if (!o.isValid) return; const t = sub(add(o.location, { x: 0, y: 1, z: 0 }), eye), L = len(t), k = dot(t, v) / (L || 1); if (k > note && (!d || L < d + 14)) { note = k; best = L; } });
  if (best) { s.foc = best; s.focT = now; return best; }
  if (d && (!s.foc || d < s.foc * 1.12 || now - (s.focT ?? -99) > 9)) { s.foc = d; s.focT = now; }
  return d ? s.foc : undefined;
}
/** Minecraft limite le champ de vision à 30° (environ x2,5). Au-delà, la caméra avance le long de la ligne de visée. */
function optics(p, s, levels, now) {
  if (!levels) {
    if (s.far) quiet(() => p.camera.clear());
    if (s.optic) quiet(() => p.camera.setFov({ easeOptions: { easeTime: 0.12, easeType: EasingType.OutQuad } }));
    s.far = false; s.optic = ""; s.adv = 0; s.foc = undefined; s.cran = undefined; s.cone = undefined;
    return;
  }
  const cle = s.bino ? "bino" : s.pose, M = (s.crans ??= {}); if (!s.optic) { s.lv = M[cle] ?? (s.bino ? 0 : s.g?.cran ?? 0); s.cran = s.bino ? undefined : quiet(() => p.selectedSlotIndex); }
  s.lv = (((s.lv ?? 0) % levels.length) + levels.length) % levels.length; M[cle] = s.lv;
  const mag = levels[s.lv], eye = p.getHeadLocation(), v = p.getViewDirection(), max = Math.max(220, s.g?.levels ? s.g.range : 0);
  const b = quiet(() => rayBloc(p.dimension, eye, v, { maxDistance: max, includePassableBlocks: false }));
  let d = b ? len(sub(add(b.block.location, b.faceLocation), eye)) : 0, name = "";
  const mur = d, e = quiet(() => rayEntites(p.dimension, eye, v, { maxDistance: d || max, excludeTypes: IGNORE }))?.filter((h) => h.entity.id !== p.id).sort((a, c) => a.distance - c.distance)[0];
  if (e) { d = e.distance; name = e.entity.typeId; }
  s.range = d; s.seen = name; s.aimed = e?.entity;
  if (!s.optic || s.shownMag !== mag) { quiet(() => p.camera.setFov({ fov: 30, easeOptions: { easeTime: 0.12, easeType: EasingType.OutQuad } })); s.shownMag = mag; }
  s.optic = `x${mag}`;
  if (s.g?.levels) lead(p, s, s.g, now);
  if (mag <= 2.6) { if (s.far) { s.far = false; s.adv = 0; quiet(() => { p.camera.clear(); p.camera.setFov({ fov: 30 }); }); } return; }
  const net = foyer(p, s, eye, v, mag, max, mur, now), room = mur ? Math.max(0, mur - 1.5) : max * 0.9, want = Math.min(room, (net ?? 160) * (1 - 2.5 / mag));
  s.adv = Math.min(room, (s.adv ?? 0) + (want - (s.adv ?? 0)) * (mag > 10 ? 0.45 : 0.35));
  const first = !s.far; s.far = true;
  quiet(() => p.camera.setCamera("minecraft:free", { location: add(eye, mul(v, s.adv)), rotation: p.getRotation(), easeOptions: { easeTime: first ? 0.15 : 0.1, easeType: EasingType.Linear } }));
  if (first) quiet(() => p.camera.setFov({ fov: 30 }));
}
const nextZoom = (p, s) => { s.lv = (s.lv ?? 0) + 1; own(p, "zoom", 0.8); };
const manette = (p) => quiet(() => p.inputInfo.lastInputModeUsed) === InputMode.Gamepad;
/** Dans la lunette, la molette (ou L1 et R1 à la manette) règle le grossissement au lieu de changer d'arme */
function molette(p, s) {
  if (!s.optic || s.cran === undefined || !s.g?.levels || !p.isSneaking) return;
  const c = p.selectedSlotIndex; if (c === s.cran) return; const d = ((c - s.cran + 13) % 9) - 4; if (Math.abs(d) !== 1) { s.cran = undefined; return; } // une touche de chiffre plus loin : on change bien d'arme
  p.selectedSlotIndex = s.cran; const n = s.g.levels.length, v = Math.max(0, Math.min(n - 1, (s.lv ?? 0) + (d < 0 !== manette(p) ? 1 : -1))); if (v !== s.lv) { s.lv = v; own(p, "zoom", 0.8); }
}
/** Gilet et masque portés */
function outfit(p, s, now) {
  const chest = worn(p, EquipmentSlot.Chest)?.typeId ?? "", head = worn(p, EquipmentSlot.Head)?.typeId ?? "";
  if (s.worn !== undefined && s.worn !== chest + head && (VESTS[chest] || head === MASK)) own(p, "equiper", 0.9);
  s.worn = chest + head; s.masked = head === MASK;
  if (VESTS[chest]?.lourd && now % 40 < 5) quiet(() => p.addEffect("slowness", 60, { amplifier: 0, showParticles: false }));
  if (s.masked && now >= (s.breath ?? 0)) { s.breath = now + 72; own(p, "respiration", 0.45); }
}
const SLOT_ANIM = { o: "opt", c: "can", a: "acc", m: "cha", r: "rar", p: "peau" };
function posture(p, s, id, now) {
  const g = s.g;
  const name = GUNS[id] ? short(id) : "";
  if (name !== s.pose || (name && now >= (s.poseAt ?? 0))) {
    for (const [k, slot] of Object.entries(SLOT_ANIM)) signal(p, slot, g?.mods[k] ?? 0);
    if (!s.reload) signal(p, "recharge", 0);
    s.pose = name; s.poseAt = now + 200;
  }
  const zoom = name && p.isSneaking && !s.reload && now >= s.menu ? g.zoom : 0;
  if (id !== "arsenal:jumelles") s.bino = false;
  const lens = zoom && g.levels ? g.levels : s.bino ? [2.5, 5, 10] : undefined;
  if (lens || s.optic) optics(p, s, lens, now);
  if (s.bino && now % 4 === 0) hud(p, (EN ? `§f${s.optic} §8| §f${s.range ? Math.round(s.range) + " m" : "-- m"}${s.seen ? " §8| §6" + s.seen.replace(/^.*:/, "").replace(/_/g, " ") : ""}   §8attack: mark the target - sneak: zoom` : `§f${s.optic} §8| §f${s.range ? Math.round(s.range) + " m" : "-- m"}${s.seen ? " §8| §6" + s.seen.replace(/^.*:/, "").replace(/_/g, " ") : ""}   §8frapper : marquer la cible - accroupi : zoom`));
  if (s.bino && p.isSneaking && !s.sneak) nextZoom(p, s);
  s.sneak = p.isSneaking;
  if (now % 5 === 0) outfit(p, s, now);
  if (zoom !== s.zoom && (lens || g?.levels)) s.zoom = zoom;
  if (zoom !== s.zoom) {
    s.zoom = zoom;
    const easeOptions = { easeTime: id === "arsenal:sniper" ? 0.12 : 0.16, easeType: EasingType.OutQuad };
    quiet(() => p.camera.setFov(zoom ? { fov: zoom, easeOptions } : { easeOptions }));
  }
  const scope = s.fpv ? FPV_VIEW : s.vue ? CAM_VIEW : s.tourelle ? GUN_VIEW : zoom && g.scope ? g.scope : s.bino ? BINO_VIEW : s.masked && now >= s.menu ? MASK_VIEW : s.thermal && now >= s.menu ? HEAT_VIEW : "";
  if (scope !== s.scope) {
    s.scope = scope;
    const show = () => quiet(() => p.onScreenDisplay.setTitle(s.scope || "\uE4FF", { fadeInDuration: 0, stayDuration: s.scope ? 72000 : 1, fadeOutDuration: 0 }));
    if (scope) { if (scope !== MASK_VIEW && scope !== HEAT_VIEW && scope !== FPV_VIEW && scope !== CAM_VIEW && scope !== GUN_VIEW) own(p, "clic", 0.4, 1.5); system.runTimeout(show, 2); } else show();
  }
  if (g?.mods.a === 2 && !s.reload && now % 2 === 0) quiet(() => {
    const eye = p.getHeadLocation(), v = p.getViewDirection(), hit = rayBloc(p.dimension, eye, v, { maxDistance: 48, includePassableBlocks: false });
    if (hit) { const n = NORMAL[hit.face]; fx(p.dimension, "point_laser", add(add(hit.block.location, hit.faceLocation), { x: n[0] * 0.03, y: n[1] * 0.03, z: n[2] * 0.03 })); }
  });
  if (id !== "arsenal:lance_missiles" || !p.isSneaking || s.reload) { s.lock = null; return; }
  if (now % 2) return;
  const view = p.getViewDirection(), eye = p.getHeadLocation();
  let best, score = 0.985; // cône d'environ 10°
  for (const e of quiet(() => p.dimension.getEntities({ location: p.location, maxDistance: 140, excludeTypes: IGNORE })) ?? []) {
    if (e.id === p.id || (!isAir(e) && (!e.getComponent("minecraft:health") || len(sub(e.location, p.location)) > 96))) continue;
    const to = sub(add(e.location, { x: 0, y: 0.9, z: 0 }), eye), d = dot(norm(to), view);
    if (d > score && !smoky(p.dimension, eye, e.location) && !quiet(() => rayBloc(p.dimension, eye, norm(to), { maxDistance: Math.max(0.1, len(to) - 0.6), includePassableBlocks: false }))) { best = e; score = d; }
  }
  if (!best) { s.lock = null; return; }
  if (s.lock?.entity.id !== best.id) s.lock = { entity: best, since: now, ready: false };
  if (!s.lock.ready && now - s.lock.since >= 16) { s.lock.ready = true; own(p, "verrou", 1); prevenir(best, 1); }
  else if (!s.lock.ready && now % 4 === 0) { own(p, "bip", 0.6, 1.2); prevenir(best, 0); }
  if (now % 4 === 0) quiet(() => { const m = new MolangVariableMap(); m.setFloat("variable.pret", s.lock.ready ? 1 : 0); p.spawnParticle("arsenal:cible", add(best.location, { x: 0, y: 1, z: 0 }), m); });
}

/** Un objet indispensable : dans la barre du bas, même quand le sac est plein. L'objet qu'il remplace va dans une place libre, sinon à ses pieds */
export function imposer(p, id) {
  const c = container(p); if (!c) return; let ici; for (let k = 0; k < c.size; k++) if (c.getItem(k)?.typeId === id) { if (k < 9) return; ici = k; } const it = ici === undefined ? new ItemStack(id, 1) : c.getItem(ici); if (ici !== undefined) c.setItem(ici, undefined); const vide = [...Array(9).keys()].find((k) => !c.getItem(k)); if (vide !== undefined) { c.setItem(vide, it); return; }
  const GARDE = /emetteur|outil|guidage|fusil|smg|dmr|sniper|mitrail/; let k = 8; while (k > 0 && GARDE.test(c.getItem(k)?.typeId ?? "")) k--; const av = c.getItem(k); c.setItem(k, it); if (av) { const rest = c.addItem(av); if (rest) p.dimension.spawnItem(rest, p.location); }
}
export function giveKit(p, list = KIT) {
  const c = container(p);
  if (!c) return;
  for (const [id, n] of list) {
    const it = CLIPS[id] ? makeClip(String(id), CLIPS[id].size) : new ItemStack(String(id), Number(n));
    if (GUNS[id]) { const uid = newUid(); it.setDynamicProperty("uid", uid); p.setDynamicProperty("mag:" + uid, GUNS[id].mag); }
    const rest = c.addItem(it);
    if (rest) p.dimension.spawnItem(rest, p.location);
  }
}

// ===================== ÉTABLI =====================
const shown = new Set();
const PIECE = "arsenal:piece";
const bar = (v, max) => { const n = Math.max(0, Math.min(12, Math.round((v / max) * 12))); return `§a${"|".repeat(n)}§8${"|".repeat(12 - n)}`; };
function sheet(id, g) {
  const lines = [];
  if (g.dmg) lines.push((EN ? `§7Damage    ${bar(g.dmg * (g.pellets ?? 1), 45)} §f${(g.dmg * (g.pellets ?? 1)).toFixed(1)}` : `§7Dégâts    ${bar(g.dmg * (g.pellets ?? 1), 45)} §f${(g.dmg * (g.pellets ?? 1)).toFixed(1)}`));
  if (g.every > 0 && !g.projectile) lines.push((EN ? `§7Fire rate ${bar((20 / g.every) * (g.burst ?? 1), 40)} §f${Math.round((1200 / g.every) * (g.burst ?? 1))}/min` : `§7Cadence   ${bar((20 / g.every) * (g.burst ?? 1), 40)} §f${Math.round((1200 / g.every) * (g.burst ?? 1))}/min`));
  if (g.range) lines.push((EN ? `§7Range     ${bar(g.range, 300)} §f${Math.round(g.range)} m` : `§7Portée    ${bar(g.range, 300)} §f${Math.round(g.range)} m`));
  lines.push((EN ? `§7Stability ${bar(6 - Math.min(6, g.rec), 6)}` : `§7Stabilité ${bar(6 - Math.min(6, g.rec), 6)}`), (EN ? `§7Capacity  ${bar(Math.sqrt(g.mag), 21)} §f${g.mag}` : `§7Capacité  ${bar(Math.sqrt(g.mag), 21)} §f${g.mag}`), (EN ? `§7Reload    ${bar(150 - g.reload, 130)} §f${(g.reload / 20).toFixed(1)} s` : `§7Recharge  ${bar(150 - g.reload, 130)} §f${(g.reload / 20).toFixed(1)} s`));
  return lines.join("\n");
}
const canPay = (p, cost) => creative(p) || cost.every(([id, n]) => countAmmo(p, id) >= n);
const pay = (p, cost) => { if (!creative(p)) for (const [id, n] of cost) takeAmmo(p, id, n); };
const price = (p, cost) => cost.map(([id, n]) => { const have = creative(p) ? n : countAmmo(p, id); return `${have >= n ? "§2" : "§4"}${n} ${NAMES[id] ?? id}`; }).join("§8, ");
const ICONS = "textures/items/arsenal/";
async function ask(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; agir(p); return r && !r.canceled ? r.selection : undefined; }
/** Le joueur vient de faire quelque chose : en mission, c'est le seul moment où un texte peut lui répondre */
const agir = (p) => { /** @type {any} */ (state(p)).agit = system.currentTick; };
world.afterEvents.itemUse.subscribe(({ source }) => { if (source?.typeId === "minecraft:player") quiet(() => agir(source)); });
world.afterEvents.playerInteractWithBlock.subscribe(({ player }) => quiet(() => agir(player)));

/** Une peinture se choisit sur l'arme elle-même */
const iconeMod = (id, k, i) => (k === "p" ? `textures/items/arsenal/peau/${short(id)}_${i}` : `${ICONS}mod_${MODULES[k].icon}_${i}`);
async function bench(p, at, front) {
  const item = held(p), id = item?.typeId ?? "", gun = GUNS[id] ? id : "";
  const form = new ActionFormData().title((EN ? "Gunsmith's Bench" : "Établi d'armurier")), acts = [];
  if (gun) {
    const m = parseMods(item.getDynamicProperty("mods")), R = RARITY[m.r];
    form.body((EN ? `${R.c}§l${NAMES[id]}§r ${R.c}${R.n}

${sheet(id, tune(id, m))}

§7Weapon parts: §f${creative(p) ? "unlimited" : countAmmo(p, PIECE)}` : `${R.c}§l${NAMES[id]}§r ${R.c}${R.n}\n\n${sheet(id, tune(id, m))}\n\n§7Pièces d'arme : §f${creative(p) ? "illimitées" : countAmmo(p, PIECE)}`));
    for (const k of ["b", "o", "c", "a", "m", "p"]) {
      if (!SLOTS[id][k]?.length) continue;
      const cur = MODULES[k].list[m[k]];
      form.button((EN ? `${MODULES[k].label}\n§8${cur ? cur.n : "empty slot"}` : `${MODULES[k].label}\n§8${cur ? cur.n : "emplacement libre"}`), iconeMod(id, k, m[k] || SLOTS[id][k][0]));
      acts.push(() => pickModule(p, at, front, id, k));
    }
    if (m.r < 4) { const N = RARITY[m.r + 1]; form.button((EN ? `Upgrade: ${N.n}
§8damage x${N.k}` : `Améliorer : ${N.n}\n§8dégâts x${N.k}`), `${ICONS}rarete_${m.r + 1}`); acts.push(() => upgrade(p, at, front, id)); }
  } else form.body((EN ? "§7Hold a weapon to modify it, or craft your gear." : "§7Prends une arme en main pour la modifier, ou fabrique ton équipement."));
  for (const [k, c] of Object.entries(CRAFTS)) { form.button((EN ? `Craft: ${c.label}` : `Fabriquer : ${c.label}`), ICONS + c.icon); acts.push(() => craftList(p, at, front, k)); }
  const pick = await ask(p, form);
  if (pick !== undefined) await acts[pick]?.();
}
/** Changement de munition n'importe où : /arsenal:munition */
async function ammoMenu(p) {
  const id = held(p)?.typeId ?? "";
  if (!GUNS[id]) { hud(p, (EN ? "§cHold a weapon first" : "§cPrends d'abord une arme en main"), 40); return; }
  const m = parseMods(held(p).getDynamicProperty("mods")), L = /** @type {any[]} */ (MODULES.b.list), choices = [0, ...SLOTS[id].b], form = new ActionFormData().title((EN ? "Ammo" : "Munition")).body(`§7${NAMES[id]}`);
  for (const i of choices) form.button(i ? (EN ? `${L[i].n}${m.b === i ? " §2(loaded)" : ""}\n§8${L[i].d}` : `${L[i].n}${m.b === i ? " §2(chargée)" : ""}\n§8${L[i].d}`) : (EN ? `Standard${m.b ? "" : " §2(loaded)"}
§8No special effect` : `Standard${m.b ? "" : " §2(chargée)"}\n§8Aucun effet spécial`), i ? `${ICONS}mod_mun_${i}` : `${ICONS}balle_556`);
  const k = await ask(p, form);
  if (k === undefined || choices[k] === m.b) return;
  const cost = choices[k] ? [[PIECE, L[choices[k]].p]] : [];
  if (!canPay(p, cost)) { own(p, "etabli_erreur"); hud(p, (EN ? `§cYou need ${L[choices[k]].p} weapon parts` : `§cIl faut ${L[choices[k]].p} pièces d'arme`), 50); return; }
  const item = held(p);
  if (item?.typeId !== id) return;
  pay(p, cost);
  container(p).setItem(p.selectedSlotIndex, dress(item, { ...m, b: choices[k] }));
  sound(p.dimension, "armer", p.location, 1); hud(p, (EN ? `§aAmmo: §f${choices[k] ? L[choices[k]].n : "Standard"}` : `§aMunition : §f${choices[k] ? L[choices[k]].n : "Standard"}`), 40);
}
async function pickModule(p, at, front, id, k) {
  const item = held(p);
  if (item?.typeId !== id) return;
  const m = parseMods(item.getDynamicProperty("mods")), M = MODULES[k], choices = SLOTS[id][k];
  const form = new ActionFormData().title(M.label).body((EN ? `§7${NAMES[id]}
§8The replaced module gives back half of its parts.` : `§7${NAMES[id]}\n§8Le module remplacé rend la moitié de ses pièces.`));
  for (const i of choices) { const x = M.list[i], on = m[k] === i; form.button((EN ? `${x.n}${on ? " §2(fitted)" : ""}\n§8${on ? x.d : x.d + " - "}${on ? "" : price(p, [[PIECE, x.p]])}` : `${x.n}${on ? " §2(monté)" : ""}\n§8${on ? x.d : x.d + " - "}${on ? "" : price(p, [[PIECE, x.p]])}`), iconeMod(id, k, i)); }
  if (m[k]) form.button((EN ? "Remove the module" : "Retirer le module"), "textures/ui/cancel");
  form.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const pick = await ask(p, form);
  if (pick === undefined) return;
  const next = pick < choices.length ? choices[pick] : m[k] && pick === choices.length ? 0 : -1;
  if (next < 0 || next === m[k]) return bench(p, at, front);
  const cost = next ? [[PIECE, M.list[next].p]] : [];
  if (!canPay(p, cost)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cNot enough weapon parts" : "§cPas assez de pièces d'arme"), 40); return bench(p, at, front); }
  if (held(p)?.typeId !== id) return;
  pay(p, cost);
  if (m[k] && !creative(p)) giveItem(p, PIECE, Math.floor(M.list[m[k]].p / 2));
  await assemble(p, at, front, id, m, { ...m, [k]: next }, false);
}
async function upgrade(p, at, front, id) {
  const item = held(p), m = parseMods(item?.getDynamicProperty("mods")), N = RARITY[m.r + 1];
  if (item?.typeId !== id || !N) return;
  const cost = [[PIECE, N.p], N.x];
  const form = new ActionFormData().title((EN ? "Upgrade the weapon" : "Améliorer l'arme")).body((EN ? `${RARITY[m.r].c}${RARITY[m.r].n} §7becomes ${N.c}§l${N.n}§r

§7Before
${sheet(id, tune(id, m))}

§7After
${sheet(id, tune(id, { ...m, r: m.r + 1 }))}

§7Cost: ${price(p, cost)}` : `${RARITY[m.r].c}${RARITY[m.r].n} §7devient ${N.c}§l${N.n}§r\n\n§7Avant\n${sheet(id, tune(id, m))}\n\n§7Après\n${sheet(id, tune(id, { ...m, r: m.r + 1 }))}\n\n§7Coût : ${price(p, cost)}`))
    .button((EN ? "Upgrade" : "Améliorer"), `${ICONS}rarete_${m.r + 1}`).button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  if ((await ask(p, form)) !== 0) return bench(p, at, front);
  if (!canPay(p, cost)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cMaterials are missing" : "§cIl manque des matériaux"), 40); return bench(p, at, front); }
  if (held(p)?.typeId !== id) return;
  pay(p, cost);
  await assemble(p, at, front, id, m, { ...m, r: m.r + 1 }, true);
}
async function craftList(p, at, front, key) {
  const C = CRAFTS[key], form = new ActionFormData().title(C.label).body((EN ? `§7Weapon parts: §f${creative(p) ? "unlimited" : countAmmo(p, PIECE)}` : `§7Pièces d'arme : §f${creative(p) ? "illimitées" : countAmmo(p, PIECE)}`));
  for (const x of C.list) form.button(`${NAMES[x.id]}${x.n > 1 ? ` x${x.n}` : ""}\n${price(p, x.cost)}`, ICONS + short(x.id));
  form.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const pick = await ask(p, form);
  if (pick === undefined) return;
  const x = C.list[pick];
  if (!x) return bench(p, at, front);
  if (!canPay(p, x.cost)) { own(p, "etabli_erreur"); hud(p, (EN ? "§cMaterials are missing" : "§cIl manque des matériaux"), 40); }
  else {
    pay(p, x.cost);
    if (creative(p)) giveKit(p, [[x.id, Math.min(64, quiet(() => new ItemStack(x.id, 1).maxAmount) ?? 1)]]);
    else if (CLIPS[x.id]) { const rest = container(p)?.addItem(makeClip(x.id, 0)); if (rest) p.dimension.spawnItem(rest, p.location); } else giveItem(p, x.id, x.n);
    sound(p.dimension, "etabli_visser", at, 1); fx(p.dimension, "etincelles", add(at, { x: 0, y: 1.1, z: 0 }), { direction: { x: 0, y: 1, z: 0 } });
    hud(p, `§a+${x.n} ${NAMES[x.id]}`, 30);
  }
  return craftList(p, at, front, key);
}
const wait = (n) => new Promise((ok) => system.runTimeout(() => ok(undefined), n));
/** Assemblage filmé : l'arme apparaît au-dessus de l'établi, la pièce se visse, puis retour au menu */
async function assemble(p, at, front, id, before, after, up) {
  const slot = p.selectedSlotIndex, item = held(p), dim = p.dimension, s = state(p);
  if (item?.typeId !== id) return;
  container(p).setItem(slot, dress(item, after)); // enregistré tout de suite : rien n'est perdu si on quitte
  s.menu = system.currentTick + 100000;
  const top = add(at, { x: 0, y: 1.32, z: 0 }), yaw = (Math.atan2(-front.x, front.z) * 180) / Math.PI;
  const e = quiet(() => dim.spawnEntity("arsenal:expo", top));
  const set = (m) => quiet(() => { e.setProperty("arsenal:arme", EXPO[id]); for (const [k, v] of Object.entries(SLOT_ANIM)) e.setProperty("arsenal:" + v, m[k]); });
  if (e) { shown.add(e.id); set(before); quiet(() => e.setRotation({ x: 0, y: yaw })); }
  const eye = add(add(top, mul(front, 2.1)), { x: front.z * 0.7, y: 0.55, z: -front.x * 0.7 });
  quiet(() => p.camera.setCamera("minecraft:free", { location: eye, facingLocation: top, easeOptions: { easeTime: 0.45, easeType: EasingType.InOutQuad } }));
  sound(dim, "etabli_poser", at, 1);
  const pin = boucle(() => quiet(() => { if (len(sub(e.location, top)) > 0.05) e.teleport(top); }), 1);
  try {
    await wait(14);
    set(after);
    sound(dim, up ? "etabli_ameliorer" : "etabli_visser", at, 1);
    if (up) fx(dim, "aura", top, { couleur: [{ x: 1, y: 1, z: 1 }, { x: 0.38, y: 0.84, z: 0.33 }, { x: 0.25, y: 0.61, z: 1 }, { x: 0.73, y: 0.36, z: 1 }, { x: 1, y: 0.69, z: 0.16 }][after.r] });
    for (let i = 0; i < 6; i++) { await wait(4); fx(dim, "etincelles", add(top, { x: rnd(0.8), y: 0, z: rnd(0.3) }), { direction: { x: 0, y: 1, z: 0 } }); }
    sound(dim, "etabli_poser", at, 1, 1.15);
    await wait(up ? 26 : 12);
  } finally {
    system.clearRun(pin);
    if (e) { shown.delete(e.id); quiet(() => e.remove()); }
    if (p.isValid) quiet(() => p.camera.clear());
    s.menu = system.currentTick + 8; s.zoom = -1;
  }
  if (p.isValid && len(sub(p.location, at)) < 8) return bench(p, at, front);
}
const DIRS = { north: { x: 0, y: 0, z: -1 }, south: { x: 0, y: 0, z: 1 }, east: { x: 1, y: 0, z: 0 }, west: { x: -1, y: 0, z: 0 } };

// ===================== ÉVÉNEMENTS =====================
world.afterEvents.itemStartUse.subscribe(({ source, itemStack }) => { if (itemStack.typeId === "arsenal:jumelles") state(source).bino = true; else if (GUNS[itemStack.typeId]) trigger(source, itemStack.typeId); });
const stop = ({ source }) => { const s = states.get(source.id); if (s) s.bino = false; if (s?.firing) release(source, s); };
world.afterEvents.itemStopUse.subscribe(stop);
world.afterEvents.itemReleaseUse.subscribe(stop);
world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  const id = itemStack.typeId;
  if (CLIPS[id]) fillClips(source);
  else if (id === "arsenal:grenade") throwGrenade(source);
  else if (id === "arsenal:grenade_flash") throwGrenade(source, id, "flash");
  else if (id === "arsenal:grenade_lacrymo") throwGrenade(source, id, "lacrymo");
  else if (id === "arsenal:grenade_toxique") throwGrenade(source, id, "toxique");
  else if (id === "arsenal:grenade_fumigene") throwGrenade(source, id, "fumigene");
  else if (id === "arsenal:grenade_incendiaire") throwGrenade(source, id, "incendiaire");
  else if (id === "arsenal:c4") useC4(source);
  else if (id === "arsenal:detonateur") triggerC4(source);
});
/** Charge ennemie à portée : renvoie de quoi la désamorcer */
export function chercherC4(p, r) { const c = charges.find((x) => !x.fired && !x.on && x.o !== p.id && x.dim === p.dimension.id && len(sub(center(x), p.location)) < r && !friend(x.o, p.id)); return c ? () => { charges = charges.filter((x) => x !== c); dropPack(c); save(); } : undefined; }
/** Prévenus quand un gaz est lâché */
export const surGaz = /** @type {((dim: any, pos: any, kind: string) => void)[]} */ ([]);
export const chargesDe = (p) => charges.filter((c) => c.o === p.id && !c.fired).length;
world.afterEvents.playerSwingStart.subscribe(({ player, heldItemStack, swingSource }) => {
  const id = heldItemStack?.typeId, st = /** @type {any} */ (state(player));
  const C_ = st.console ?? st.vue ?? st.tourelle; if (C_) { if (swingSource !== EntitySwingSource.UseItem) C_.press = true; return; }
  if (st.fpv) { if (swingSource !== EntitySwingSource.UseItem) { if (st.fpv.cam) st.fpv.rentre = true; else detonateFpv(player); } return; }
  if (st.veh) { if (swingSource === EntitySwingSource.Attack || swingSource === EntitySwingSource.Mine) { if (st.veh.v.V.air && !st.veh.v.simple && quiet(() => player.inputInfo.lastInputModeUsed) === InputMode.Gamepad) st.veh.haut = true; else st.veh.clic = true; } return; }
  if (st.bino) return; if (st.optic) { if (system.currentTick >= (st.zoomAt ?? 0)) { st.zoomAt = system.currentTick + 5; nextZoom(player, st); } return; }
  if (id && GUNS[id] && (swingSource === EntitySwingSource.Attack || swingSource === EntitySwingSource.Mine)) startReload(player, id);
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => { states.delete(playerId); choices.delete(playerId); });
world.afterEvents.entityDie.subscribe(({ deadEntity }) => {
  const id = quiet(() => deadEntity.id);
  if (!id) return;
  wounds.delete(id);
  const s = states.get(id);
  if (s) { quiet(() => signal(/** @type {any} */ (deadEntity), "recharge", 0)); if (s.firing === "arsenal:minigun") silence(monde("overworld"), "minigun"); s.firing = null; s.reload = null; s.pose = ""; s.zoom = -1; s.scope = "?"; s.deaf = 0; s.bino = false; s.far = true; s.optic = "x"; s.worn = undefined; }
});
world.afterEvents.entityLoad.subscribe(({ entity }) => system.run(() => quiet(() => {
  if (!entity.isValid) return;
  if (entity.typeId === "arsenal:expo" && !shown.has(entity.id)) entity.remove();
  else if (entity.typeId === C4_TYPE && !live.has(entity.id) && !charges.some((c) => len(sub(center(c), entity.location)) < 0.6)) entity.remove();
  else if (FLYING.includes(entity.typeId) && !live.has(entity.id)) entity.remove(); // reste d'une partie précédente
})));
system.runTimeout(() => { charges = quiet(() => JSON.parse(lireMonde("arsenal:charges") ?? "[]")) ?? []; charges = charges.filter((c) => c.id); }, 1);

boucle(() => {
  const now = system.currentTick;
  for (const p of gens()) quiet(() => {
    const s = state(p); molette(p, s); const item = held(p), id = item?.typeId ?? "";
    if (s.inHand !== id) { if (s.inHand !== undefined && GUNS[id]) sound(p.dimension, /minigun|mitrailleuse|lance_|sniper|dmr|antim|mortier/.test(id) ? "degainer_lourd" : "degainer", p.location, 0.8); s.inHand = id; const A = RECHARGE[id]?.armer, vues = (s.sorties ??= new Set()); if (A && !vues.has(id)) { vues.add(id); for (const [t, n, v] of [[9, A, 0.9], [17, "gant", 0.5]]) system.runTimeout(() => { if (p.isValid && held(p)?.typeId === id && !s.reload && now >= s.lastShot) sound(p.dimension, n, p.location, v); }, t); } s.sortie = now; }
    refresh(p, s, item);
    posture(p, s, id, now);
    applyRecoil(p, s, now);
    if (s.bloom > 0 && now - s.lastShot > 3) s.bloom = Math.max(0, s.bloom - 0.15);
    if (s.reload) {
      if (id !== s.reload.id) cancelReload(p, s);
      else if (now >= s.reload.end) { const r = s.reload; s.reload = null; finishReload(p, r); }
      else {
        const done = Math.round(16 * (1 - (s.reload.end - now) / s.reload.total));
        hud(p, `§f${ICON[ammoType(G(p, id))]} §a${"|".repeat(done)}§8${"|".repeat(16 - done)}`);
      }
      return;
    }
    if (s.firing) { if (id !== s.firing) release(p, s); else fireLoop(p, s, now); }
    else if (GUNS[id] && now % 5 === 0) showAmmo(p, id);
  });
  bullets = bullets.filter((b) => { try { return stepBullet(b); } catch (e) { noter(e); return false; } });
  shots = shots.filter((o) => { try { return stepShot(o); } catch (e) { noter(e); if (o.entity) { live.delete(o.entity.id); quiet(() => o.entity.remove()); } return false; } }); // zone non chargée
  healWindow(now);
  comets = comets.filter((c) => { try { return stepComet(c); } catch (e) { noter(e); return false; } });
  tendClouds(now);
  tossed = tossed.filter((o) => { try { return stepToss(o); } catch (e) { noter(e); quiet(() => o.entity?.remove()); return false; } });
  rideCharges();
  if (now % 10 === 0) tendCharges(now);
}, 1);

system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg, blockComponentRegistry: blocks }) => {
  reg.registerCommand({ name: "arsenal:munition", description: "Change the ammo of the weapon in hand / Change la munition de l'arme en main", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.run(() => { ammoMenu(p).catch(() => { state(p).menu = 0; }); });
    return { status: CustomCommandStatus.Success };
  });
  blocks.registerCustomComponent("arsenal:etabli", {
    onPlayerInteract({ player, block, dimension }) {
      if (!player || system.currentTick < state(player).menu) return;
      const at = { x: block.location.x + 0.5, y: block.location.y, z: block.location.z + 0.5 };
      const dir = quiet(() => String(block.permutation.getState(/** @type {any} */ ("minecraft:cardinal_direction")))) ?? "north";
      sound(dimension, "etabli_ouvrir", at, 0.9);
      bench(player, at, DIRS[dir] ?? DIRS.north).catch(() => { state(player).menu = 0; });
    },
  });
  reg.registerCommand({ name: "arsenal:recul", description: "Recoil strength in % (0 = none, 100 = normal, 200 = violent) / Force du recul en % (0 = aucun, 100 = normal, 200 = violent)", permissionLevel: CommandPermissionLevel.GameDirectors,
    mandatoryParameters: [{ name: "pourcentage", type: CustomCommandParamType.Integer }] }, (_o, v) => {
    system.run(() => { const n = Math.max(0, Math.min(300, Number(v))); recoilSetting = n / 100; setWorld("recul", n); });
    return { status: CustomCommandStatus.Success, message: (EN ? `Recoil: ${v}%` : `Recul : ${v} %`) };
  });
  reg.registerCommand({ name: "arsenal:kit", description: "Gives every weapon and its ammo / Donne toutes les armes et leurs munitions", permissionLevel: CommandPermissionLevel.GameDirectors }, (origin) => {
    const p = origin.sourceEntity;
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.run(() => giveKit(/** @type {import("@minecraft/server").Player} */ (p)));
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:kit_equipement", description: "Gives grenades, C4, protection, binoculars and bench / Donne grenades, C4, protections, jumelles et établi", permissionLevel: CommandPermissionLevel.GameDirectors }, (origin) => {
    const p = origin.sourceEntity;
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.run(() => giveKit(/** @type {import("@minecraft/server").Player} */ (p), KIT_GEAR));
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:destruction", description: "Turns block breaking on or off / Active ou coupe la casse des blocs", permissionLevel: CommandPermissionLevel.GameDirectors,
    mandatoryParameters: [{ name: "active", type: CustomCommandParamType.Boolean }] }, (_o, active) => {
    system.run(() => setWorld("destruction", active));
    return { status: CustomCommandStatus.Success, message: (EN ? "Destruction: " : "Destruction : ") + (active ? (EN ? "on" : "activée") : (EN ? "off" : "coupée")) };
  });
});

const maskOn = (e) => worn(e, EquipmentSlot.Head)?.typeId === MASK;
/** Joueurs présents et vivants dans le monde ; un joueur sur l'écran de mort est laissé de côté */
let gT = -1; /** @type {import("@minecraft/server").Player[]} */ let gL = [];
export function gens() { if (gT !== system.currentTick) { gT = system.currentTick; gL = world.getAllPlayers(); } return gL.filter((p) => p.isValid); }
for (const s of [world.afterEvents.playerSpawn, world.afterEvents.playerJoin, world.afterEvents.playerLeave]) /** @type {any} */ (s).subscribe(() => { gT = -1; });
/** Une dimension ne change jamais : on la garde au lieu de la redemander des dizaines de fois par tick */
/** @type {Map<string, import("@minecraft/server").Dimension>} */
const mondes = new Map();
/** @param {string} id */
export function monde(id) { let d = mondes.get(id); if (!d) mondes.set(id, (d = world.getDimension(id))); return d; }
export { gesture, pour, viser, hurt, lob, slam, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, state, creative, countAmmo, takeAmmo, giveItem, ask, releaseGas as cloud, releaseGas as releaseGasSmall, follow, live, dropBomb, destruction, souffler, stun, wear, worn, maskOn, held };
