import { diagnostic } from "./diagnostic.js";
import { boucles } from "./erreurs.js";
import { EN, VERSION, bilingue, choisie, choisir, parle, parler, venait } from "./langue.js";
import { FULL } from "./appui.js";
import { ART, fiche } from "./pieces.js";
import { world, system, ItemStack, BlockPermutation, CommandPermissionLevel, CustomCommandStatus, EquipmentSlot } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "./ecrans.js";
import { gens, quiet, own, hud, state, creative, countAmmo, held, ask, opt, setOpt, OPT, world_, setWorld, WORLD, giveKit, setRecoil } from "./main.js";
import { CRAFTS, NAMES } from "./donnees.js";
import { bases, flying, addFlying, flat, top, icon, jammed, install, raze, MISSILES, openArea, stopAll, lockName } from "./missiles.js";
import { allyMenu, command, sendPlane, sendSwarm, linked, TABLET } from "./radar.js";
import { KIND } from "./reglages.js";
import { corridor, plan } from "./trajet.js";
import { manual } from "./manuel.js";
import { etape } from "./pas.js";
import { targets } from "./cibles.js";
import { commanded, netOf } from "./reseau.js";
import { deployMenu, fortOf, fortsOf, pack, TYPES } from "./forts.js";
import { PLANS as FORTS } from "./plans.js";
import { chef, jeu } from "./equipes.js";
import { batailleMenu, hote } from "./bataille.js";
import { cameraMenu } from "./cameras.js";
import { panneau } from "./menus.js";
import { factionMenu } from "./factions_menu.js";
import { paysMenu, reglesPays } from "./pays_menu.js";
import { invitationsPays, paysDe } from "./pays.js";
import { carteMenu } from "./carte_pays.js";
import "./frontieres.js";
import "./commandes.js";
import { classique } from "./ecrans.js";
import { factionDe, invitations, nomColore } from "./factions.js";
import { essaiMenu } from "./orbite.js";
import { operateurMenu } from "./operateur.js";
const boucle = boucles("confort");

const boss = (p) => quiet(() => p.commandPermissionLevel >= CommandPermissionLevel.GameDirectors) || (creative(p) && gens().length === 1);
const safe = (p, f) => f().catch(() => { state(p).menu = 0; });
/** Formulaire à réglages : renvoie les valeurs, ou rien si le joueur ferme */
async function fields(p, form) {
  state(p).menu = system.currentTick + 100000;
  const r = await form.show(p).catch(() => undefined);
  state(p).menu = system.currentTick + 8;
  return !r || r.canceled || !r.formValues ? undefined : r.formValues.filter((v) => v !== undefined && v !== null);
}
function menu(title, body = "") {
  const form = new ActionFormData().title(title).body(body), acts = [];
  return { put(t, i, f) { form.button(t, i.includes("/") ? i : icon("arsenal:" + i)); acts.push(f); }, async show(p) { const i = await ask(p, form); return i === undefined ? undefined : acts[i]?.(); } };
}
const BACK = "textures/ui/arrow_left";

// ===================== MENU GÉNÉRAL =====================
export async function home(p) {
  const c = creative(p), again = () => home(p), M = panneau("Arsenal", c ? (EN ? "§7Creative mode: everything is available here, no crafting." : "§7Mode créatif : tout est disponible ici, sans fabrication.") : (EN ? "§7Battle, settings and help." : "§7Bataille, réglages et aide."));
  { const e = etape(p); if (e) M.b(EN ? `§l§6First steps ${e.n}/${e.sur}` : `§l§6Premiers pas ${e.n}/${e.sur}`, e.t, "manuel", () => manual(p)); }
  M.rubrique((EN ? "Play" : "Jouer")).b((EN ? "§l§4Battle between bases" : "§l§4Bataille entre bases"), (EN ? "two to four teams, or against the computer" : "deux à quatre équipes, ou contre l'ordinateur"), "emetteur", () => batailleMenu(p)).si(hote(p), (EN ? "§6Operator console" : "§6Console d'opérateur"), jeu.b || jeu.t ? (EN ? "manage the current match" : "gérer la partie en cours") : (EN ? "battle with two or three teams, TNT Wars" : "bataille à deux ou à trois, TNT Wars"), "console_operateur", () => operateurMenu(p, () => home(p))).si(c || countAmmo(p, TABLET), (EN ? "Command post" : "Poste de commandement"), (EN ? "radar, attack, defense, base" : "radar, attaque, défense, base"), "tablette", () => command(p));
  if (c) { M.rubrique((EN ? "Creative" : "Créatif")).b((EN ? "Catalog" : "Catalogue"), (EN ? "take an item, already loaded" : "prendre un objet, déjà chargé"), "fusil_assaut", () => catalogue(p)).b((EN ? "Full loadouts" : "Équipements complets"), (EN ? "a complete outfit in one click" : "une tenue en un clic"), "gilet", () => outfits(p)).b((EN ? "Build a base" : "Construire une base"), (EN ? "it digs itself in front of you" : "elle se creuse devant toi"), "module_tour", () => baseMenu(p)).b((EN ? "Attack drill" : "Exercice d'attaque"), (EN ? "test your defenses" : "teste tes défenses"), "drone_kamikaze", () => drillMenu(p)).b((EN ? "Try the orbital strike" : "Essayer la frappe orbitale"), (EN ? "wherever you like, the terrain comes back after" : "où tu veux, le terrain revient après"), "telecommande_orbitale", () => essaiMenu(p, again)); if (flying.length) M.b((EN ? "§4Stop everything" : "§4Tout arrêter"), (EN ? `in flight: ${flying.length}` : `${flying.length} engin${flying.length > 1 ? "s" : ""} en vol`), "brouilleur", () => { const n = stopAll(); drill = undefined; own(p, "menu_ok"); hud(p, (EN ? `§aRemoved from the sky: ${n}` : `§a${n} engin${n > 1 ? "s" : ""} retiré${n > 1 ? "s" : ""}`), 50); }); }
  if (!c && !countAmmo(p, TABLET)) M.b((EN ? "Cameras" : "Caméras"), (EN ? "watch the surroundings and the enemy" : "regarder les alentours et l'ennemi"), "camera", () => cameraMenu(p, again));
  M.rubrique((EN ? "You and your allies" : "Toi et tes alliés")).b("§lFaction", factionDe(p.id) ? nomColore(factionDe(p.id)) : invitations(p.id).length ? (EN ? "§2you are invited" : "§2tu as une invitation") : (EN ? "share your bases with friends" : "partager tes bases avec des amis"), "emetteur", () => factionMenu(p, again)).b((EN ? "§lCountry" : "§lPays"), paysDe(p.id) ? nomColore(paysDe(p.id)) : factionDe(p.id)?.chef === p.id && invitationsPays(factionDe(p.id)).length ? (EN ? "§2your faction is invited" : "§2ta faction a une invitation") : (EN ? "several factions, one shared chest" : "plusieurs factions, un coffre commun"), "module_mixte", () => paysMenu(p, again)).b((EN ? "Territory map" : "Carte des territoires"), (EN ? "who owns what around you" : "qui possède quoi autour de toi"), "tablette", () => carteMenu(p, again)).b((EN ? "Allies" : "Alliés"), (EN ? "they see your radar and are not targeted" : "voient ton radar, ne sont pas visés"), "designateur", () => allyMenu(p, again)).b((EN ? "My targets" : "Mes cibles"), (EN ? "name, edit, delete" : "nommer, modifier, supprimer"), "jumelles", async () => { await targets(p); return home(p); }).b((EN ? "Langue : passer en français" : "Language: switch to English"), (EN ? "for everyone in this world" : "for everyone in this world / pour tout le monde"), "manuel", () => langueMenu(p, again)).b("Diagnostic", (EN ? "report a problem: errors, load" : "signaler un problème : erreurs, charge"), "outil", async () => { await diagnostic(p); return home(p); }).b((EN ? "My options" : "Mes options"), (EN ? "sound, recoil, display" : "son, recul, affichage"), "detonateur", async () => { await myOptions(p); return home(p); }).si(boss(p), (EN ? "Countries: world rules" : "Pays : règles du monde"), (EN ? "claim limits, protections" : "limite des claims, protections"), "console_operateur", () => reglesPays(p, again)).si(boss(p), (EN ? "World options" : "Options du monde"), (EN ? "damage, explosions, effects" : "dégâts, explosions, effets"), "m_nucleaire", async () => { await worldOptions(p); return home(p); }).b((EN ? "Help" : "Aide"), (EN ? "which weapon for which situation" : "quelle arme pour quelle situation"), "manuel", () => manual(p));
  return M.montrer(p);
}
/** Français ou anglais, pour tout le monde dans ce monde */
async function langueMenu(p, retour) {
  if (!hote(p)) { hud(p, EN ? "§cOnly the host can change the language" : "§cSeul l'hôte peut changer la langue", 60); return; }
  if (jeu.b || jeu.t) { hud(p, EN ? "§cFinish the match first, then change the language" : "§cTermine d'abord la partie, puis change la langue", 70); return; }
  const F = () => new ActionFormData().title("Français / English").body("§7La langue de ce monde. Elle se change ensuite dans /arsenal:langue.\n\n§7The language of this world. You can change it later with /arsenal:langue.\n").button("§lFrançais").button("§lEnglish");
  for (let k = 0; k < 40 && p.isValid; k++) {
    const r = await F().show(p);
    if (r.cancelationReason === "UserBusy") { await system.waitTicks(20); continue; }
    if (r.selection === undefined) return;
    choisir(r.selection === 1); own(p, "menu_ok"); hud(p, EN ? "§aThe mod is now in English" : "§aLe mod est en français", 50);
    return retour?.();
  }
}
async function myOptions(p) {
  const F = Object.entries(OPT), form = new ModalFormData().title((EN ? "My options" : "Mes options"));
  for (const [k, o] of F) {
    if (o.head) form.header(o.head);
    if (o.list) form.dropdown(o.n, o.list, { defaultValueIndex: opt(p, k) }); else if (o.max) form.slider(o.n, 0, o.max, { valueStep: 10, defaultValue: opt(p, k) }); else form.toggle(o.n, { defaultValue: opt(p, k) });
  }
  const V = await fields(p, form.submitButton((EN ? "Save" : "Enregistrer")));
  if (V?.length !== F.length) return;
  setOpt(p, Object.fromEntries(F.map(([k], i) => [k, V[i]]))); own(p, "menu_ok"); hud(p, (EN ? "§aOptions saved" : "§aOptions enregistrées"), 30);
}
async function worldOptions(p) {
  const F = Object.entries(WORLD), form = new ModalFormData().title((EN ? "World options" : "Options du monde"));
  for (const [k, o] of F) { if (o.list) form.dropdown(o.n, o.list, { defaultValueIndex: Number(world_(k)) || 0 }); else if (o.max) form.slider(o.n, o.min ?? 0, o.max, { valueStep: 10, defaultValue: Math.max(o.min ?? 0, Math.min(o.max, Math.round(world_(k) / 10) * 10)) }); else form.toggle(o.n, { defaultValue: world_(k) }); }
  const V = await fields(p, form.submitButton((EN ? "Save" : "Enregistrer")));
  if (V?.length !== F.length) return;
  F.forEach(([k], i) => setWorld(k, V[i])); setRecoil(); own(p, "menu_ok"); hud(p, (EN ? "§aWorld options saved" : "§aOptions du monde enregistrées"), 30);
}

// ===================== CATALOGUE ET TENUES (CRÉATIF) =====================
const MACHINES = ["emetteur", "camera", "fusee_camera", "drone_camera", "outil", "extincteur", "cartouche_filtre", "cle_virus", "cle_antivirus", "console_operateur", "telecommande_orbitale", "jeep", "helico", "vedette", "bulldozer", "chantier", "foreuse", "generatrice", "raffinerie", "presse", "export", "camion_zircon", "camion_lourd", "camion_iskander", "camion_conteneur", "camion_yars", "silo", ...Object.values(ART), "obus_artillerie", "centre", "cable", "module_tour", "module_defense", "module_attaque", "module_mixte", "module_ultime", "radar", "lanceur", "dca", "ciws", "lrm", "etabli", "avion_porteur"].map((id) => ({ id: "arsenal:" + id }));
const most = (id) => quiet(() => new ItemStack(id, 1).maxAmount) ?? 1;
async function catalogue(p) {
  const m = menu((EN ? "Catalog" : "Catalogue"), (EN ? "§7Each click adds the item to your inventory." : "§7Chaque clic ajoute l'objet à ton inventaire."));
  m.put((EN ? "Vehicles and batteries" : "Véhicules et batteries"), "radar", () => shelf(p, (EN ? "Vehicles and batteries" : "Véhicules et batteries"), MACHINES));
  for (const c of Object.values(CRAFTS)) { const list = c.list.filter((x) => !MACHINES.some((o) => o.id === x.id)); m.put(c.label.replace(/^./, (x) => x.toUpperCase()).replace((EN ? " and batteries" : " et batteries"), (EN ? ", aircraft and drones" : ", avions et drones")), c.icon, () => shelf(p, c.label, list)); }
  m.put((EN ? "Clear my Arsenal items\n§8keeps the rest of your inventory" : "Vider mes objets Arsenal\n§8garde le reste de l'inventaire"), "textures/ui/cancel", async () => { const n = clearArsenal(p); hud(p, (EN ? `§aSlots cleared: ${n}` : `§a${n} emplacement${n > 1 ? "s" : ""} vidé${n > 1 ? "s" : ""}`), 40); own(p, "menu_ok"); return catalogue(p); });
  m.put((EN ? "Back" : "Retour"), BACK, () => home(p));
  return m.show(p);
}
async function shelf(p, title, list) {
  const m = menu(title.replace(/^./, (x) => x.toUpperCase()));
  m.put((EN ? "Back" : "Retour"), BACK, () => catalogue(p));
  for (const x of list) m.put(`${NAMES[x.id] ?? x.id}`, x.id.slice(8), async () => {
    if (!creative(p)) return;
    const n = Math.min(64, most(x.id)); giveKit(p, [[x.id, n]]); own(p, "menu_ok"); hud(p, `§a+${n} ${NAMES[x.id] ?? ""}`, 30);
    return shelf(p, title, list);
  });
  return m.show(p);
}
function clearArsenal(p) {
  const c = p.getComponent("minecraft:inventory")?.container; let n = 0;
  if (c) for (let i = 0; i < c.size; i++) if (c.getItem(i)?.typeId.startsWith("arsenal:")) { c.setItem(i, undefined); n++; }
  return n;
}
const OUTFITS$ = () => ([
  { n: (EN ? "Soldier" : "Soldat"), i: "fusil_assaut", d: (EN ? "assault rifle, pistol, grenades, medkits" : "assaut, pistolet, grenades, soins"), wear: ["gilet"], list: [["fusil_assaut", 1], ["pistolet", 1], ["grenade", 16], ["grenade_fumigene", 16], ["trousse", 8]] },
  { n: (EN ? "Marksman" : "Tireur d'élite"), i: "sniper", d: (EN ? "sniper, anti-materiel, binoculars" : "précision, antimatériel, jumelles"), wear: ["gilet"], list: [["sniper", 1], ["antimateriel", 1], ["pistolet", 1], ["jumelles", 1], ["designateur", 1]] },
  { n: (EN ? "Close assault" : "Assaut rapproché"), i: "pompe_auto", d: (EN ? "shotgun, SMG, flamethrower, flashbangs" : "pompe, PM, lance-flammes, aveuglantes"), wear: ["gilet_lourd", "masque"], list: [["pompe_auto", 1], ["smg", 1], ["lance_flammes", 1], ["grenade_flash", 16], ["trousse", 8]] },
  { n: (EN ? "Demolition" : "Démolition"), i: "c4", d: (EN ? "C4, rocket launcher, mines, thermite" : "C4, lance-roquettes, mines, thermite"), wear: ["gilet_lourd"], list: [["lance_roquettes", 1], ["c4", 16], ["detonateur", 1], ["mine", 16], ["grenade_incendiaire", 16]] },
  { n: (EN ? "Anti-air" : "Défense anti-aérienne"), i: "lance_missiles", d: (EN ? "guided missile, anti-drone, tablet" : "missile guidé, anti-drone, tablette"), wear: ["gilet"], list: [["lance_missiles", 1], ["antidrone", 1], ["mitrailleuse", 1], ["tablette", 1], ["jumelles", 1]] },
  { n: (EN ? "Drone pilot" : "Pilote de drones"), i: "drone_fpv", d: (EN ? "camera drone, FPV, probes, designator" : "drone caméra, FPV, sondes, désignateur"), wear: ["gilet", "vision"], list: [["drone_fpv", 4], ["drone_camera", 2], ["fusee_camera", 2], ["designateur", 1], ["tablette", 1], ["smg", 1]] },
]);
export let OUTFITS = OUTFITS$(); bilingue(OUTFITS$, () => OUTFITS, (v) => { OUTFITS = v; });
async function outfits(p) {
  const m = menu((EN ? "Full loadouts" : "Équipements complets"), (EN ? "§7Your current Arsenal items are replaced, the rest of your inventory stays as it is." : "§7Tes objets Arsenal actuels sont remplacés, le reste de ton inventaire ne bouge pas."));
  for (const o of OUTFITS) m.put(`${o.n}\n§8${o.d}`, o.i, () => {
    if (!creative(p)) return;
    clearArsenal(p); giveKit(p, o.list.map(([id, n]) => ["arsenal:" + id, Math.min(Number(n), most("arsenal:" + id))]));
    const eq = quiet(() => p.getComponent("minecraft:equippable"));
    for (const w of o.wear) { const slot = w.startsWith("gilet") ? EquipmentSlot.Chest : EquipmentSlot.Head; if (!eq || quiet(() => eq.getEquipment(slot))) { giveKit(p, [["arsenal:" + w, 1]]); continue; } quiet(() => eq.setEquipment(slot, new ItemStack("arsenal:" + w, 1))); }
    own(p, "equiper"); hud(p, (EN ? `§aLoadout: §f${o.n}` : `§aTenue : §f${o.n}`), 50);
  });
  m.put((EN ? "Back" : "Retour"), BACK, () => home(p));
  return m.show(p);
}

// ===================== BASE PRÊTE À L'EMPLOI (CRÉATIF) =====================
// x : vers la droite, z : devant ; le centre est à 16 blocs du joueur
const PLANS$ = () => ([
  { n: (EN ? "Air defense" : "Défense aérienne"), d: (EN ? "1 radar, 3 air defense, 2 Gatling" : "1 radar, 3 DCA, 2 Gatling"), i: "dca", list: [["radar", 0, 0], ["dca", -9, 4], ["dca", 9, 4], ["dca", 0, 10], ["ciws", -6, -5], ["ciws", 6, -5]] },
  { n: (EN ? "Strike base" : "Base de frappe"), d: (EN ? "1 radar, 4 launchers, 2 rocket artillery" : "1 radar, 4 rampes, 2 lance-roquettes"), i: "lanceur", list: [["radar", 0, 0], ["lanceur", -9, 6], ["lanceur", -3, 8], ["lanceur", 3, 8], ["lanceur", 9, 6], ["lrm", -7, -4], ["lrm", 7, -4]] },
  { n: (EN ? "Full base" : "Base complète"), d: (EN ? "1 radar, 3 air defense, 2 Gatling, 3 launchers, 1 rocket artillery" : "1 radar, 3 DCA, 2 Gatling, 3 rampes, 1 lance-roquettes"), i: "radar", list: [["radar", 0, 0], ["dca", -12, 0], ["dca", 12, 0], ["dca", 0, 13], ["ciws", -7, -7], ["ciws", 7, -7], ["lanceur", -6, 7], ["lanceur", 0, 7], ["lanceur", 6, 7], ["lrm", -12, 8]] },
]);
let PLANS = PLANS$(); bilingue(PLANS$, () => PLANS, (v) => { PLANS = v; });
const SOFT = /leaves|_log|_wood|short_grass|tall_grass|fern|snow_layer|vine|flower|bush|mushroom|sapling|bamboo/;
/** Premier bloc solide sous les arbres et les herbes */
function floor(dim, x, z) {
  let b = quiet(() => dim.getTopmostBlock({ x, z }));
  for (let i = 0; b && i < 40 && (b.isAir || SOFT.test(b.typeId)); i++) b = quiet(() => b.below());
  return b && !b.isAir && !b.isLiquid && !SOFT.test(b.typeId) ? b : undefined;
}
async function baseMenu(p) {
  const lots = new Map(); for (const b of bases) if (b.lot && b.o === p.id && !fortOf(b)) lots.set(b.lot, (lots.get(b.lot) ?? 0) + 1);
  const m = menu((EN ? "Ready-made base" : "Base prête à l'emploi"), (EN ? "§7The first five build a real base: walls, doors, command center and cables. The others only place batteries on the ground." : "§7Les cinq premières construisent une vraie base : murs, portes, centre de commande et câbles. Les autres posent seulement des batteries sur le terrain."));
  for (const t of TYPES) m.put((EN ? `§l${FORTS[t].n}
§r§8${FORTS[t].R * 2 + 1} x ${FORTS[t].R * 2 + 1}, automatic construction` : `§l${FORTS[t].n}\n§r§8${FORTS[t].R * 2 + 1} x ${FORTS[t].R * 2 + 1}, construction automatique`), "module_" + t, () => deployMenu(p, t));
  for (const F of fortsOf(p)) m.put((EN ? `§4Fold: ${F.n}
§8near ${F.x} ${F.z}` : `§4Replier : ${F.n}\n§8vers ${F.x} ${F.z}`), "textures/ui/cancel", () => pack(p, F));
  for (const P of PLANS) m.put((EN ? `Batteries only: ${P.n.replace("Base ", "").toLowerCase()}
§8${P.d}` : `Batteries seules : ${P.n.replace("Base ", "").toLowerCase()}\n§8${P.d}`), P.i, () => build(p, P));
  for (const [lot, n] of lots) { const b = bases.find((o) => o.lot === lot); m.put((EN ? `§4Remove a base
§8${n} batteries, near ${b.x} ${b.z}` : `§4Retirer une base\n§8${n} batteries, vers ${b.x} ${b.z}`), "textures/ui/cancel", () => { for (const o of bases.filter((x) => x.lot === lot)) raze(o); own(p, "menu_ok"); hud(p, (EN ? "§aBase removed" : "§aBase retirée"), 40); }); }
  m.put((EN ? "Back" : "Retour"), BACK, () => home(p));
  return m.show(p);
}
function build(p, P) {
  if (!creative(p)) return;
  const v = p.getViewDirection(), [f, name] = Math.abs(v.x) > Math.abs(v.z) ? (v.x > 0 ? [{ x: 1, z: 0 }, "east"] : [{ x: -1, z: 0 }, "west"]) : v.z > 0 ? [{ x: 0, z: 1 }, "south"] : [{ x: 0, z: -1 }, "north"];
  const o = p.location, lot = "L" + Date.now().toString(36), dim = p.dimension; let done = 0, miss = 0;
  P.list.forEach(([id, x, z], i) => system.runTimeout(() => {
    const at = { x: Math.floor(o.x + f.x * (16 + z) - f.z * x), z: Math.floor(o.z + f.z * (16 + z) + f.x * x) }, b = floor(dim, at.x, at.z), l = b && { x: at.x, y: b.location.y + 1, z: at.z }, spot = l && quiet(() => dim.getBlock(l));
    const ok = spot && !bases.some((q) => q.d === dim.id && Math.abs(q.y - l.y) < 3 && Math.max(Math.abs(q.x - l.x), Math.abs(q.z - l.z)) < 3) && quiet(() => { spot.setPermutation(BlockPermutation.resolve(/** @type {any} */ ("arsenal:" + id), /** @type {any} */ ({ "minecraft:cardinal_direction": name }))); return true; });
    if (ok) { install(spot, p, lot, "arsenal:" + id); done++; } else miss++;
    if (i === P.list.length - 1) hud(p, done ? (EN ? `§a${P.n}: ${done} batteries placed${miss ? ` §6(${miss} without room: water, void or a battery too close)` : ""}` : `§a${P.n} : ${done} batteries posées${miss ? ` §6(${miss} sans place : eau, vide ou batterie trop proche)` : ""}`) : (EN ? "§cNo room here: try more open ground" : "§cAucune place ici : essaie un terrain plus dégagé"), 90);
  }, i * 7));
}

// ===================== EXERCICE (CRÉATIF) =====================
export const FOE = "exercice";
let drill;
const THREATS$ = () => (["Missiles", (EN ? "Bombers" : "Bombardiers"), (EN ? "Drone swarm" : "Nuée de drones"), (EN ? "Mixed assault" : "Assaut mixte"), (EN ? "Dagger (hypersonic)" : "Dague (hypersonique)"), (EN ? "Zircon (hypersonic)" : "Zircon (hypersonique)"), (EN ? "Hazel (hypersonic)" : "Noisetier (hypersonique)"), (EN ? "All-out assault, with hypersonics" : "Assaut total, avec hypersoniques"), (EN ? "SCALP (stealth cruise)" : "SCALP (croisière furtif)"), "Iskander", (EN ? "Avangard (glider)" : "Avangard (planeur)"), (EN ? "Sarmat (ten warheads)" : "Sarmat (dix ogives)"), (EN ? "Stealth bomber" : "Bombardier furtif"), (EN ? "BrahMos (sea-skimming)" : "BrahMos (au ras du sol)"), (EN ? "Dark Eagle (hypersonic)" : "Dark Eagle (hypersonique)"), (EN ? "M51 (six warheads)" : "M51 (six ogives)"), (EN ? "Yars (four warheads)" : "Yars (quatre ogives)"), (EN ? "Kalibr (final sprint)" : "Kalibr (bond final)"), (EN ? "NSM (small and agile)" : "NSM (petit et agile)"), (EN ? "Tomahawk (trail of bomblets)" : "Tomahawk (chapelet de bombes)"), (EN ? "Burevestnik (contaminates)" : "Bourevestnik (contamine)")]);
let THREATS = THREATS$(); bilingue(THREATS$, () => THREATS, (v) => { THREATS = v; });
const HS = { 4: 11, 5: 12, 6: 13, 8: 14, 9: 15, 10: 16, 11: 17, 13: 18, 14: 19, 15: 20, 16: 21, 17: 22, 18: 23, 19: 24, 20: 25 };
async function drillMenu(p) {
  const near = bases.filter((b) => b.d === p.dimension.id && chef(p, b.o) && b.k === "radar").sort((a, b) => flat(a, p.location) - flat(b, p.location))[0], close = near && flat(near, p.location) < 400;
  const V = await fields(p, new ModalFormData().title((EN ? "Attack drill" : "Exercice d'attaque"))
    .dropdown((EN ? "Threat" : "Menace"), THREATS, { defaultValueIndex: 3 }).slider((EN ? "Intensity" : "Intensité"), 1, 5, { valueStep: 1, defaultValue: 2 }).dropdown((EN ? "Target" : "Cible"), close ? [(EN ? "My radar" : "Mon radar"), (EN ? "My position" : "Ma position")] : [(EN ? "My position" : "Ma position")], { defaultValueIndex: 0 })
    .toggle((EN ? "Blank rounds: no damage, no broken blocks" : "À blanc : aucun dégât, aucun bloc cassé"), { defaultValue: true }).submitButton((EN ? "Start the drill" : "Lancer l'exercice")));
  if (!V) return home(p);
  if (drill) { hud(p, (EN ? "§6A drill is already running" : "§6Un exercice est déjà en cours"), 50); return; }
  const [kind, k, where, blank] = [Number(V[0]), Number(V[1]), Number(V[2]), !!V[3]], c = close && where === 0 ? near : p.location;
  attack(p, { x: Math.floor(c.x), z: Math.floor(c.z) }, kind, k, blank);
}
/** Vagues venues d'une direction au hasard ; « exercice » n'est l'allié de personne, donc tout le monde se défend */
export function attack(p, c, kind, k, blank) {
  const name = THREATS[kind].toLowerCase();
  const d = (drill = { p, list: /** @type {any[]} */ ([]), left: 0, down: /** @type {Set<any>} */ (new Set()), blank, start: system.currentTick }), base = Math.random() * 6.283;
  const at = (r) => ({ cx: c.x + Math.round((Math.random() - 0.5) * r), cz: c.z + Math.round((Math.random() - 0.5) * r), exact: true }), way = (s = 0.7) => { const a = base + (Math.random() - 0.5) * s; return { x: Math.cos(a), y: 0, z: Math.sin(a) }; };
  const wave = (t, f) => { d.left++; system.runTimeout(() => { if (drill !== d || !p.isValid) return; const n = flying.length; quiet(f); d.left--; d.list.push(...flying.slice(n)); }, t); }, o = (dir) => ({ foe: FOE, blank, dir });
  if (HS[kind]) for (let i = 0; i < (kind === 6 ? Math.ceil(k / 2) : k); i++) wave(20 + i * (kind === 6 ? 160 : 40), () => missile(p.dimension, at(8), way(), blank, HS[kind]));
  if (kind === 7) { for (let i = 0; i < k; i++) wave(90 + i * 50, () => missile(p.dimension, at(8), way(), blank, i % 2 ? 12 : 11)); if (k > 2) wave(260, () => missile(p.dimension, at(4), way(), blank, 13)); kind = 3; }
  if (kind === 0 || kind === 3) for (let i = 0; i < (kind ? k : k * 2); i++) wave(20 + i * 24, () => missile(p.dimension, at(10), way(), blank));
  if (kind === 1 || kind === 3) for (let i = 0; i < (kind === 1 ? k : Math.ceil(k / 2)); i++) wave(60 + i * 50, () => sendPlane(p, "bombardier", at(8), { ...o(way()), v: 1, flares: i % 2 ? 2 : 0 }));
  if (kind === 12) for (let i = 0; i < Math.ceil(k / 2); i++) wave(40 + i * 90, () => sendPlane(p, "furtif", at(5), { ...o(way()), v: 30, flares: 2 }));
  if (kind === 2 || kind === 3) wave(kind === 2 ? 20 : 180, () => sendSwarm(p, at(4), { ...o(way()), v: 1 }, kind === 2 ? k * 8 : k * 5));
  own(p, "verrou"); hud(p, (EN ? `§6Drill: ${name}, intensity ${k}${blank ? " §8(blank)" : " §c(live)"}` : `§6Exercice : ${name}, intensité ${k}${blank ? " §8(à blanc)" : " §c(réel)"}`), 90);
}
/** Missile venu d'un attaquant sans joueur ; from : son vrai point de départ, s'il en a un */
export function missile(dim, t, dir, blank, v = 1, o = FOE, on = FOE, from_ = /** @type {any} */ (undefined)) {
  const far = v === 1 ? 700 : 1400, M = MISSILES[v], to = { x: t.cx + 0.5, y: undefined, z: t.cz + 0.5 }, from = from_ ?? { x: to.x - dir.x * far, y: 70, z: to.z - dir.z * far };
  const m = { v, M, dim, owner: undefined, oid: o, on, blank, to, from, pos: from, dir: { x: 0, y: 1, z: 0 }, vel: { x: 0, y: 1, z: 0 }, phase: from_ ? "montee" : "croisiere", age: from_ ? 0 : 20, dist: far, speed: 2, k: 1, fuse: 0, entity: undefined, area: undefined, chased: {}, known: {}, flares: 0, ecm: false };
  m.lane = corridor(dim, from, to); plan(m, 1); addFlying(m); openArea(m); return m;
}
boucle(() => {
  const d = drill;
  if (!d) return;
  for (const m of d.list) if (m.phase === "crash") d.down.add(m);
  if (d.left > 0 || system.currentTick < d.start + 60 || d.list.some((m) => flying.includes(m) && m.phase !== "crash")) return;
  drill = undefined;
  const n = d.list.length, k = d.down.size;
  if (!n || !d.p.isValid) return;
  if (!(d.p.isValid)) return; quiet(() => d.p.sendMessage((EN ? `§6[DRILL] §fOver: §a${k} shot down§f out of ${n}, §${n > k ? "c" : "a"}${n - k} got through§f.` : `§6[EXERCICE] §fTerminé : §a${k} abattu${k > 1 ? "s" : ""}§f sur ${n}, §${n > k ? "c" : "a"}${n - k} passé${n - k > 1 ? "s" : ""}§f.`))); own(d.p, "menu_ok");
  hud(d.p, (EN ? `§6Drill over: §a${k} §fof ${n} shot down` : `§6Exercice terminé : §a${k} §fsur ${n} abattus`), 100);
}, 5);

// ===================== ÉTAT D'UNE BATTERIE, EN LA REGARDANT =====================
export function status(b) {
  const now = jammed(b) ? (EN ? "§bjammed" : "§bbrouillée") : b.busy ? (EN ? "§6firing" : "§6tir en cours") : b.hold ? (EN ? "§cfire blocked" : "§ctir bloqué") : b.k === "lm" ? (b.m ? (EN ? "§aready" : "§aprête") : (EN ? "§cempty" : "§cvide")) : b.k === "radar" || b.k === "cc" ? (EN ? "§aonline" : "§aen service") : b.n ? (b.k === "dca" && lockName(b) ? (EN ? "§6aiming at: " : "§6vise : ") + lockName(b) : (EN ? "§aon standby" : "§aen veille")) : (EN ? "§cempty" : "§cvide");
  const load = b.k === "cc" ? (EN ? ` §8| §f${(netOf(b)?.list.length ?? 1) - 1} wired batteries` : ` §8| §f${(netOf(b)?.list.length ?? 1) - 1} batteries câblées`) : b.k === "radar" ? "" : b.k === "lm" ? (b.m ? ` §8| §f${MISSILES[b.m].n}` : "") : ` §8| ${b.n ? "§f" : "§c"}${b.n}§8/${FULL[b.k]}`;
  return (EN ? `§f${b.name || (b.k === "art" ? fiche(b)?.n : KIND[b.k])}${load}${b.inf ? " §8(unlimited)" : ""} §8| ${now}${commanded(b) && b.k !== "cc" ? " §8| §bwired" : b.k === "dca" || b.k === "ciws" ? (linked(b) ? " §8| §alinked" : " §8| no radar") : ""}${(b.k === "lm" || b.k === "lrm" || b.k === "art") && b.cx !== undefined ? ` §8| target ${b.cx} ${b.cz}` : ""}` : `§f${b.name || (b.k === "art" ? fiche(b)?.n : KIND[b.k])}${load}${b.inf ? " §8(infini)" : ""} §8| ${now}${commanded(b) && b.k !== "cc" ? " §8| §bcâblée" : b.k === "dca" || b.k === "ciws" ? (linked(b) ? " §8| §areliée" : " §8| sans radar") : ""}${(b.k === "lm" || b.k === "lrm" || b.k === "art") && b.cx !== undefined ? ` §8| cible ${b.cx} ${b.cz}` : ""}`);
}
const QUIET = /^arsenal:(tablette|jumelles|drone_fpv)$/;
boucle(() => {
  if (!bases.length) return;
  for (const p of gens()) quiet(() => {
    const s = /** @type {any} */ (state(p)), id = held(p)?.typeId ?? "";
    if (!opt(p, "statut") || system.currentTick < s.menu || s.fpv || s.g || QUIET.test(id)) return;
    const near = bases.filter((b) => b.d === p.dimension.id && Math.abs(b.y - p.location.y) < 7 && flat(top(b), p.location) < 9);
    if (!near.length) return;
    const l = p.getBlockFromViewDirection({ maxDistance: 7 })?.block.location, b = l && near.find((o) => Math.max(Math.abs(o.x - l.x), Math.abs(o.z - l.z)) <= 1 && l.y >= o.y - 1 && l.y <= o.y + 3);
    if (b) hud(p, status(b));
  });
}, 8);

// ===================== ACCÈS =====================
classique.non = (p) => !opt(p, "menus");
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => {
  // secours : si l'habillage gêne (autre pack de menus, petit écran), une commande suffit pour retrouver les menus du jeu
  reg.registerCommand({ name: "arsenal:menus", description: "Arsenal menus or game menus / Menus de l'Arsenal ou menus du jeu", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.run(() => safe(p, async () => { setOpt(p, { ...Object.fromEntries(Object.keys(OPT).map((k) => [k, opt(p, k)])), menus: !opt(p, "menus") }); hud(p, opt(p, "menus") ? (EN ? "§aArsenal menus" : "§aMenus de l'Arsenal") : (EN ? "§aGame menus" : "§aMenus du jeu"), 50); }));
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:langue", description: "Français / English", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => safe(p, () => langueMenu(p)), 4);
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:faction", description: "Your faction: share your bases / Ta faction : partager tes bases", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => safe(p, () => factionMenu(p)), 4);
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:carte", description: "Territory map / Carte des territoires", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => safe(p, () => carteMenu(p)), 4);
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:pays", description: "Your country and its chest / Ton pays et son coffre", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => safe(p, () => paysMenu(p)), 4);
    return { status: CustomCommandStatus.Success };
  });
  reg.registerCommand({ name: "arsenal:menu", description: "Help, options, targets, and catalog in creative / Aide, options, cibles, et catalogue en créatif", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (origin) => {
    const p = /** @type {any} */ (origin.sourceEntity);
    if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => safe(p, () => home(p)), 4); // le temps que le chat se ferme
    return { status: CustomCommandStatus.Success };
  });
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId === "arsenal:manuel" && system.currentTick >= state(p).menu) safe(p, () => home(p)); });
let annonce = false, demande = false;
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (!initialSpawn) return;
  system.runTimeout(() => (async () => {
    if (!p.isValid) return;
    // personne n'a encore choisi : la langue de son Minecraft, puis la question à l'hôte, une seule fois
    if (choisie() === undefined && !demande && !jeu.b && !jeu.t && hote(p)) { demande = true; parler(parle(p)); await langueMenu(p); if (choisie() === undefined) choisir(EN); }
    else if (choisie() === undefined && !demande && !jeu.b && !jeu.t) parler(parle(p)); // serveur sans opérateur connecté : on suit le premier joueur
    if (!p.isValid) return;
    if (!annonce && venait !== undefined && venait !== VERSION) {
      annonce = true;
      if (venait < VERSION) p.sendMessage(EN ? `§6[ARSENAL] §aUpdated to v${VERSION}${venait ? ` (was v${venait})` : ""}. §7Bases, batteries and campaign are kept.` : `§6[ARSENAL] §aMis à jour en v${VERSION}${venait ? ` (avant : v${venait})` : ""}. §7Bases, batteries et campagne sont gardées.`);
      else p.sendMessage(EN ? `§6[ARSENAL] §cThis world was last played with v${venait}, and you are running v${VERSION}. §7Install the newer version again to avoid problems.` : `§6[ARSENAL] §cCe monde a été joué avec la v${venait}, et tu utilises la v${VERSION}. §7Réinstalle la plus récente pour éviter les problèmes.`);
    }
    if (p.getDynamicProperty("arsenal:accueil")) return;
    p.setDynamicProperty("arsenal:accueil", true);
    p.sendMessage((EN ? "§6[ARSENAL] §7Type §f/arsenal:menu §7or use the §fArsenal Manual §7for help, your options and, in creative, the catalog." : "§6[ARSENAL] §7Tape §f/arsenal:menu §7ou utilise le §fManuel de l'Arsenal §7pour l'aide, tes options et, en créatif, le catalogue."));
  })().catch((e) => console.warn("[Arsenal] accueil : " + e)), 60);
});
