import { world, system, EasingType, GameMode, DisplaySlotId, ObjectiveSortOrder, WeatherType, LocationWaypoint, WaypointTexture, ItemStack, EquipmentSlot } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { gens, add, quiet, fx, sound, own, report, hud, state, ask, live, creative, countAmmo, explode, giveKit, shake, rnd, GUNS, CLIPS, world_ } from "./main.js";
import { bases, flat, flying, jammed, icon, save as saveBases, stopAll, tell, visual, drop } from "./missiles.js";
import { friend, sendPlane, sendSwarm } from "./radar.js";
import { COUL, equipeDe, jeu, lies, palier } from "./equipes.js";
import { abandonner, begin, garnir, local, marquerEquipe, neuf, pt, refuse, replier, sauverForts, tousForts, vie, working } from "./forts.js";
import { coeur, jauge, PV, quandBlesse, soigner } from "./reacteur.js";
import { appeler, bouclierDe, crediter, lever, maBase, ravitailler, retard, soutienMenu } from "./soutien.js";
import { avancer, enPanne, etageDe, etages, HANGAR, marche, nomEtage, quandEtage, reveil, sante, tour } from "./etages.js";
import { intendance, remplir } from "./quota.js";
import { lancerAssaut, tenirSalve } from "./assaut.js";
import { enChoix, oublier, reboucher, reprendreFrappe, suites, sursis } from "./orbite.js";
import { combler, enReparation, ouvrirCarnet } from "./cratere.js";
import { intrusDe } from "./hostile.js";
import { livrer, nettoyer, porteur, poserOgive, reperes } from "./terrain.js";
import { equipageMenu } from "./equipage.js";
import { bilan, bilanTexte, carteMenu, tenirCartes } from "./cartes.js";
import { appliquerRegle, debutVagues, ECLAIR, record, regle, tenirEclair, tenirVagues } from "./vagues.js";
import { coup, gros, prevu } from "./etat.js";
import { absent, occupe, quitter, rappel, rentrer, suivre } from "./corps.js";
import { cameraMenu } from "./cameras.js";
import { home, missile, OUTFITS } from "./confort.js";
import { PLANS } from "./plans.js";

// ===================== BATAILLE ENTRE BASES =====================
// Chaque équipe reçoit une base et doit détruire le réacteur de l'autre. Relais, largages et soutiens permettent de revenir dans la partie.
const STORE = "arsenal:bataille", RADIO = "arsenal:emetteur", TYPES = ["mixte", "defense", "attaque", "ultime", "tour"], CHOIX = [4, 0, 1, 2, 3], DIST = [180, 240, 320, 420], DUREES = [15, 25, 40, 0], SOLDE = [40, 80, 160];
const joueurs = gens;
const save = () => quiet(() => world.setDynamicProperty(STORE, jeu.b ? JSON.stringify(jeu.b) : undefined));
const fort = (e) => tousForts().find((F) => F.id === e.fort);
const de = (e) => joueurs().filter((p) => e.ids.includes(p.id));
const nom = (e) => `${COUL[e.c].c}${COUL[e.c].n}§r`;
const tous = (f) => { const B = jeu.b; for (const p of joueurs()) if (!B || p.dimension.id === B.d || equipeDe(p.id)) quiet(() => f(p)); };
const dit = (t) => tous((p) => p.sendMessage(t));
/** Grand titre, sauf pour ceux qui ont un viseur ou une caméra à l'écran */
function titre(p, a, b = "", t = 60) { const s = /** @type {any} */ (state(p)); if (s.scope) { hud(p, `${a} §r${b}`, t); return; } quiet(() => p.onScreenDisplay.setTitle(a, { subtitle: b, fadeInDuration: 6, stayDuration: t, fadeOutDuration: 12 })); }

// ===================== MENU =====================
export async function batailleMenu(p) {
  const B = jeu.b;
  if (B) return enCours(p);
  const vieux = tousForts().filter((F) => F.ok && neuf(F) && F.d === p.dimension.id), f = new ActionFormData().title("Bataille entre bases").body("§7Chaque équipe a une base souterraine de douze étages. Perce-les un à un, jusqu'au §créacteur§7, puis guide la frappe orbitale.\n\n§f- Tes missiles§7 percent 4 étages, puis 8 après 5 minutes, puis les 12.\n§f- Chaque étage touché§7 tombe en panne : radar, munitions, courant...\n§f- Dehors§7 : relais, munitions, ogive au centre.\n§f- L'équipe en retard§7 gagne plus et paie moins.")
    .button("§l§2Nouvelle bataille§r\n§8les bases se construisent toutes seules", icon("arsenal:module_ultime")).button(`Avec les bases déjà posées\n§8${vieux.length} trouvée${vieux.length > 1 ? "s" : ""} ici`, icon("arsenal:module_mixte")).button("Seul contre l'ordinateur\n§8base de douze étages, 25 minutes", icon("arsenal:drone_kamikaze")).button("§l§4Vagues§r\n§8tous ensemble contre le ciel" + (record() ? `, record : ${record()}` : ""), icon("arsenal:m_multiple")).button("§l§6Partie éclair§r\n§810 minutes, petites bases, une règle au hasard", icon("arsenal:grenade_flash")).button("Comment jouer", icon("arsenal:manuel")).button("Retour", "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (i === 6) return home(p);
  if (i === 5) { await ask(p, new ActionFormData().title("Comment jouer").body(REGLES).button("Compris", "textures/ui/arrow_left")); return batailleMenu(p); }
  if (!hote(p)) { own(p, "etabli_erreur"); hud(p, "§cSeul un opérateur, ou un joueur en créatif, peut lancer une bataille", 80); return; }
  if (p.dimension.id !== "minecraft:overworld") { own(p, "etabli_erreur"); hud(p, "§cLa bataille se joue dans le monde normal", 60); return; }
  if (i === 2) return lancer(p, { ...BASE_OPTS }, [[p], []]);
  if (i === 3) return lancer(p, { ...BASE_OPTS, dist: 0, duree: 3, solde: 2, relais: false, ev: false, mode: "vagues" }, [joueurs().filter((q) => q.dimension.id === p.dimension.id)]);
  if (i === 4) { const l = joueurs().filter((q) => q.dimension.id === p.dimension.id); return lancer(p, { ...BASE_OPTS, type: 0, dist: 0, prep: 1, minutes: 10, mode: "eclair" }, l.length > 1 ? [l.filter((_, k) => k % 2 === 0), l.filter((_, k) => k % 2)] : [l, []]); }
  if (i === 1 && vieux.length < 2) { own(p, "etabli_erreur"); hud(p, "§cIl faut au moins deux bases de cette version, à des endroits différents", 80); return; }
  return reglages(p, i === 1);
}
const hote = (p) => creative(p) || joueurs().length === 1 || quiet(() => Number(p.commandPermissionLevel) >= 1) || jeu.b?.hote === p.id;
const BASE_OPTS = { type: 4, dist: 1, prep: 2, duree: 1, solde: 1, relais: true, ev: true, equip: true, survie: true, jour: true, ia: 1, vieux: false, quota: true, cartes: true };
/** Durée du combat en minutes ; 0 : sans limite */
const minutes = (B) => B.opts.minutes ?? DUREES[B.opts.duree];
const REGLES = `§l1. Préparation§r
Les bases se construisent et chacun apparaît dans la sienne, équipé. Aucun tir possible. Les bornes bleues mènent d'un étage à l'autre.

§l2. Les douze étages§r
Chaque étage a un équipement. Touché deux ou trois fois, il tombe en panne : plus de radar, plus de recharge, plus de courant... Répare-le sur place avec l'outil. Les missiles percent 4 étages, 8 après 5 minutes, les 12 après 12 minutes.

§l3. Attaquer§r
Pupitre Attaque : étage visé, trajectoire, leurres, départ immédiat ou dans 60 secondes. Le canon électromagnétique coupe leurs défenses trente secondes. Un commando peut saboter le radar, les munitions, le courant ou le réacteur. Des explosifs collés au réacteur lui prennent au plus la moitié de sa vie, puis il se verrouille deux minutes.

§l4. Se défendre§r
96 intercepteurs, 24 missiles et 24 leurres par tranche de dix minutes, puis des caisses tombent dehors. À la console radar, un écho qui tremble est un leurre : utilise-le pour que ta DCA l'ignore.

§l5. La frappe orbitale§r
Réacteur ennemi détruit : pose l'antenne de guidage dehors, à moins de 70 blocs de leur base, et protège-la 60 secondes. S'ils la détruisent, leur réacteur repart à 20 %.

§l6. Fin§r
Victoire par frappe orbitale, ou base la plus solide à la fin du temps. Les deux dernières minutes sont en mort subite.`;
async function formulaire(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; return !r || r.canceled || !r.formValues ? undefined : r.formValues.filter((/** @type {any} */ v) => v !== undefined && v !== null); }
async function reglages(p, vieux) {
  const n = joueurs().length, V = await formulaire(p, new ModalFormData().title("Nouvelle bataille")
    .dropdown("Équipes", ["2 équipes", "3 équipes", "4 équipes"], { defaultValueIndex: 0 })
    .dropdown("Base de chaque équipe", CHOIX.map((t) => PLANS[TYPES[t]].n), { defaultValueIndex: 0 })
    .dropdown("Distance entre les bases", DIST.map((d) => `${d} blocs`), { defaultValueIndex: 1 })
    .slider("Préparation (minutes)", 1, 10, { valueStep: 1, defaultValue: 3 })
    .dropdown("Durée du combat", DUREES.map((d) => (d ? `${d} minutes` : "sans limite")), { defaultValueIndex: 1 })
    .dropdown("Crédits de départ", ["Peu", "Normal", "Beaucoup"], { defaultValueIndex: 1 })
    .toggle("Réserves limitées : 96 intercepteurs, 24 missiles, 24 leurres par 10 minutes", { defaultValue: true }).toggle("Améliorations au choix toutes les 4 minutes", { defaultValue: true }).toggle("Relais à capturer", { defaultValue: true }).toggle("Événements : largages, orages, primes, ogive au centre", { defaultValue: true })
    .toggle("Équiper les joueurs (rien n'est retiré de l'inventaire)", { defaultValue: true }).toggle("Mettre tout le monde en survie", { defaultValue: true }).toggle("Plein jour et beau temps, sans monstres", { defaultValue: true })
    .dropdown("Équipe sans joueur : tenue par l'ordinateur", ["Facile", "Normal", "Difficile"], { defaultValueIndex: 1 }).submitButton("Choisir les équipes"));
  if (!V) return batailleMenu(p);
  const o = { type: CHOIX[Number(V[1])], dist: Number(V[2]), prep: Number(V[3]), duree: Number(V[4]), solde: Number(V[5]), quota: !!V[6], cartes: !!V[7], relais: !!V[8], ev: !!V[9], equip: !!V[10], survie: !!V[11], jour: !!V[12], ia: Number(V[13]), vieux }, k = Number(V[0]) + 2;
  const qui = joueurs(), noms = [...Array.from({ length: k }, (_, i) => COUL[i + 1].n), "Spectateur"], g = new ModalFormData().title("Composition des équipes");
  qui.forEach((q, i) => g.dropdown(q.name, noms, { defaultValueIndex: n === 1 ? 0 : i % k }));
  const W = await formulaire(p, g.submitButton("§lLANCER LA BATAILLE"));
  if (!W) return batailleMenu(p);
  const eq = Array.from({ length: k }, () => /** @type {any[]} */ ([])); qui.forEach((q, i) => { if (q.isValid && Number(W[i]) < k) eq[Number(W[i])].push(q); });
  if (eq.every((l) => !l.length)) { hud(p, "§cIl faut au moins un joueur dans une équipe", 60); return; }
  return lancer(p, o, eq);
}
async function enCours(p) {
  const B = jeu.b, e = equipeDe(p.id), F = e && fort(e), f = new ActionFormData().title("Bataille en cours").body(`${tableau()}\n\n§7${B.phase === "cine" ? "Frappe orbitale" : B.phase === "combat" ? (minutes(B) ? `Temps restant : §f${mmss(B.reste)}` : "Sans limite de temps") : B.phase === "prep" ? `Préparation : §f${mmss(B.reste)}` : "Mise en place"}${F ? `\n§7Tes crédits : §f${Math.floor(F.cr)}` : ""}`), acts = [], put = (t, i, x) => { f.button(t, icon("arsenal:" + i)); acts.push(x); };
  if (F?.main) put("§l§eAMÉLIORATION À CHOISIR§r\n§8une carte sur trois", "piece", () => carteMenu(p, F, () => enCours(p)));
  if (F) put("§l§6Soutiens§r\n§8bouclier, frappes, ravitaillement", "emetteur", () => soutienMenu(p, F, () => enCours(p)));
  if (e) put("Changer de tenue\n§8dans ta base, l'équipement est complété", "gilet", () => tenue(p, e));
  if (F && tour(F)) put("Équipage\n§8trois hommes, un poste chacun", "outil", () => equipageMenu(p, F, () => enCours(p)));
  if (e && B.phase !== "pose" && B.phase !== "cine" && porteur() !== p) put("Revenir à la base\n§8dix secondes sans bouger", "module_defense", () => rappelBase(p, e));
  if (!e) put("Regarder les caméras\n§8celles de toutes les équipes", "camera", () => cameraMenu(p, () => enCours(p)));
  if (!e) put("Rejoindre la bataille\n§8l'équipe la moins nombreuse", "designateur", () => rejoindre(p));
  if (B.phase === "prep" && hote(p)) put("§2Commencer tout de suite", "detonateur", () => { B.reste = 6; hud(p, "§aDépart dans quelques secondes", 40); });
  put("Comment jouer", "manuel", async () => { await ask(p, new ActionFormData().title("Comment jouer").body(REGLES).button("Compris", "textures/ui/arrow_left")); return enCours(p); });
  if (e && B.phase !== "cine") put("Quitter la bataille\n§8l'ordinateur prend ta base", "drone_recon", () => quitterBataille(p, e));
  if (hote(p)) put("§4Arrêter la bataille", "brouilleur", async () => { const i = await ask(p, new ActionFormData().title("Arrêter la bataille").body("§7Personne ne gagne. Les bases restent en place.").button("§4Arrêter").button("Continuer à jouer")); if (i === 0) { dit("§6[BATAILLE] §7Arrêtée par " + p.name); ranger(); combler(); } });
  const i = await ask(p, f); if (i !== undefined) return acts[i]?.();
}
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
function tableau() { return jeu.b.eq.map((/** @type {any} */ e) => { const F = fort(e), v = F ? (e.out ? 0 : sante(F)) : 1; return `${nom(e)} ${jauge(v, 20, COUL[e.c].c)} §f${Math.round(v * 100)} %${e.ia ? " §8(ordinateur)" : ""}${F && tour(F) && !e.out ? ` §7réacteur ${Math.round(Math.max(0, F.hp) / 10)} %, ${enPanne(F)} étage${enPanne(F) > 1 ? "s" : ""} en panne` : ""}\n§8${e.noms.join(", ")}`; }).join("\n"); }

// ===================== MISE EN PLACE =====================
/** Remplace un joueur absent, ou l'ordinateur, pour construire et tirer */
export const fantome = (id, name, dim, at) => /** @type {any} */ ({ id, name, dimension: dim, location: at, isValid: false, isSneaking: false, typeId: "arsenal:fantome", commandPermissionLevel: 0, getGameMode: () => "Survival", getDynamicProperty: () => undefined, setDynamicProperty() {}, getComponent: () => undefined, getViewDirection: () => ({ x: 0, y: 0, z: 1 }), getRotation: () => ({ x: 0, y: 0 }), getHeadLocation: () => at, playSound() {}, sendMessage() {}, onScreenDisplay: { setActionBar() {}, setTitle() {} }, camera: {}, spawnParticle() {} });
function zone(id, dim, x, z, r) { quiet(() => world.tickingAreaManager.removeTickingArea(id)); return quiet(() => { world.tickingAreaManager.createTickingArea(id, { dimension: dim, from: { x: x - r, y: -64, z: z - r }, to: { x: x + r, y: 319, z: z + r } }).catch(() => {}); return true; }); }
const SOFT = /leaves|_log|_wood|short_grass|tall_grass|fern|snow_layer|vine|flower|bush|mushroom|sapling|bamboo|cactus|sugar_cane|dandelion|poppy|tulip|orchid|allium|daisy|lily/;
/** Hauteur du terrain naturel ; négatif si c'est de l'eau */
export function sol(dim, x, z) { let b = quiet(() => dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })); for (let i = 0; b && i < 40 && (b.isAir || SOFT.test(b.typeId)); i++) b = quiet(() => b.below()); return b ? { y: b.location.y, eau: !!b.isLiquid } : undefined; }
const DIR4 = [{ x: 0, z: 1 }, { x: -1, z: 0 }, { x: 0, z: -1 }, { x: 1, z: 0 }];
function lancer(p, opts, eq) {
  if (jeu.b) return; if (enReparation()) { own(p, "etabli_erreur"); hud(p, "§6Le terrain de la dernière bataille se remet en état : réessaie dans quelques secondes", 80); return; }
  const dim = p.dimension, c = { x: Math.floor(p.location.x), z: Math.floor(p.location.z) }, v = p.getViewDirection(), a0 = Math.atan2(v.z, v.x), n = eq.length, vieux = opts.vieux ? tousForts().filter((F) => F.ok && neuf(F) && F.d === dim.id && !working(F)) : [];
  if (opts.vieux && vieux.length < n) { own(p, "etabli_erreur"); hud(p, `§cIl faut ${n} bases, il y en a ${vieux.length}`, 70); return; }
  const bas = sol(dim, c.x, c.z)?.y ?? p.location.y, fond = quiet(() => dim.heightRange.min) ?? -64;
  const creux = 4 - PLANS[TYPES[opts.type]].bas; if (!opts.vieux && bas - fond < creux) { own(p, "etabli_erreur"); hud(p, `§cLe sol est trop près du fond du monde §8- il faut ${creux} blocs de profondeur`, 140); p.sendMessage(`§6[BATAILLE] §7Cette base descend à ${creux - 4} blocs sous terre, et le fond du monde n'est qu'à ${Math.max(0, Math.round(bas - fond))} blocs ici. Lance la bataille dans un monde normal, sur un terrain au-dessus du niveau ${fond + creux}, ou choisis une petite base.`); return; }
  if (opts.vieux && opts.mode === "eclair" && n > vieux.length) return;
  const G = quiet(() => world.gameRules), avant = { inv: G?.keepInventory, mob: G?.doMobSpawning, pvp: G?.pvp, imm: G?.doImmediateRespawn, jour: G?.doDayLightCycle, heure: quiet(() => world.getTimeOfDay()) };
  const B = jeu.b = { phase: "pose", hote: p.id, d: dim.id, c, opts, reste: 0, avant, st: {}, regle: opts.mode === "eclair" ? ECLAIR[Math.floor(Math.random() * ECLAIR.length)].k : undefined, seuils: opts.minutes ? [150, 330] : [300, 720], zones: /** @type {any[]} */ ([]), k: 1 / (1 + 0.2 * (Math.max(1, ...eq.map((l) => l.length)) - 1)), ev: 0, orage: 0, prime: 0,
    eq: eq.map((l, i) => ({ c: i + 1, ids: l.length ? l.map((q) => q.id) : ["ia:" + (i + 1)], noms: l.length ? l.map((q) => q.name) : ["Ordinateur"], ia: !l.length, fort: undefined, rempart: false, x: 0, z: 0 })) };
  for (const F of vieux) { const e = B.eq.find((/** @type {any} */ q) => !q.fort && q.ids.includes(F.o)); if (e) e.fort = F.id; }
  for (const e of B.eq) if (opts.vieux && !e.fort) e.fort = vieux.find((F) => !B.eq.some((/** @type {any} */ q) => q.fort === F.id))?.id;
  if (opts.vieux) { const l = B.eq.map(fort); B.c = { x: Math.round(l.reduce((s, F) => s + F.x, 0) / n), z: Math.round(l.reduce((s, F) => s + F.z, 0) / n) }; }
  save(); ouvrirCarnet(B.d); own(p, "verrou"); dit("§6[BATAILLE] §f" + B.eq.map((/** @type {any} */ e) => `${nom(e)} §7(${e.noms.join(", ")})`).join(" §8contre ") + "§7. Mise en place...");
  tous((q) => titre(q, "§l§6BATAILLE", "§7les bases se préparent", 70));
  B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => {
    if (e.fort) { const F = fort(e); reprendre(F, e); zone("bat_" + i, dim, F.x, F.z, PLANS[F.t].R + 4); return; }
    const a = a0 + (i * 6.2832) / n, R = PLANS[TYPES[opts.type]].R; e.x = Math.round(c.x + (Math.cos(a) * DIST[opts.dist]) / 2); e.z = Math.round(c.z + (Math.sin(a) * DIST[opts.dist]) / 2); e.r = DIR4.map((d, k) => [d.x * Math.cos(a) + d.z * Math.sin(a), k]).sort((x, y) => y[0] - x[0])[0][1];
    zone("bat_" + i, dim, e.x, e.z, R + 22); e.t = 0;
  });
  zone("bat_c", dim, B.c.x, B.c.z, 40);
}
/** Une base existante passe à l'équipe */
function reprendre(F, e) {
  if (!F.plein) F.av ??= { o: F.o, on: F.on, th: F.th }; // base d'un joueur : elle lui revient après
  if (F.puits) reboucher(F); F.et = F.sab = F.carte = F.main = F.prog = F.ogive = F.q = undefined; F.vide = false; F.eqc = e.c; if (tour(F)) marquerEquipe(F); for (const M of F.eqp ?? []) { M.mort = 0; M.pv = 24; }
  F.o = e.ids[0]; F.on = e.noms[0]; F.th = COUL[e.c].th; F.hp = PV; F.sv = {}; F.en ??= 0; F.gate = 0; F.mode = 0; F.fix = true; F.skip = []; F.gone = [];
  for (const b of bases) if (b.lot === F.id) { b.o = F.o; b.on = F.on; b.emp = 0; b.wear = 0; } sauverForts(); saveBases();
}
/** Cherche le meilleur terrain autour du point voulu, puis lance le chantier */
function implanter(e, i) {
  const B = jeu.b; if (!B) return;
  const dim = world.getDimension(B.d), t = TYPES[B.opts.type], R = PLANS[t].R, pas = Math.floor(R / 2); e.t++;
  if (![[0, 0], [R + 14, R + 14], [-R - 14, -R - 14], [R + 14, -R - 14], [-R - 14, R + 14]].every(([x, z]) => quiet(() => dim.getBlock({ x: e.x + x, y: 64, z: e.z + z })))) {
    if (e.t === 3) for (const p of de(e)) quiet(() => { p.addEffect("slow_falling", 400, { showParticles: false }); p.addEffect("resistance", 400, { amplifier: 4, showParticles: false }); p.teleport({ x: e.x + 0.5, y: 150, z: e.z + 0.5 }, { dimension: dim }); }); // le terrain se charge plus vite autour d'un joueur
    if (e.t > 45) { zone("bat_" + i, dim, e.x, e.z, R + 22); e.t = 0; e.essais = (e.essais ?? 0) + 1; if (e.essais > 7) { dit("§c[BATAILLE] Le terrain ne se charge pas : rapproche-toi et relance avec une distance plus courte."); ranger(); } }
    return;
  }
  const L = [];
  for (const dx of [0, -14, 14]) for (const dz of [0, -14, 14]) {
    const h = []; let eau = 0; for (let x = -R; x <= R; x += pas) for (let z = -R; z <= R; z += pas) { const s = sol(dim, e.x + dx + x, e.z + dz + z); if (!s) { h.push(999); continue; } h.push(s.y); if (s.eau) eau++; }
    const o = [...h].sort((a, b) => a - b), y = o[Math.floor(o.length / 2)]; L.push({ x: e.x + dx, z: e.z + dz, y, note: o[o.length - 1] - o[0] + eau * 4 + (Math.abs(dx) + Math.abs(dz)) * 0.05 });
  }
  L.sort((a, b) => a.note - b.note); let last = ""; const n = e.essais ?? 0;
  if (n < 4 && L[0].note > [11, 16, 22, 30][n]) { // terrain trop accidenté, ou dans l'eau : on regarde un peu plus loin, sans se rapprocher des autres
    e.meilleur = !e.meilleur || L[0].note < e.meilleur.note ? { x: L[0].x, z: L[0].z, note: L[0].note } : e.meilleur; e.essais = n + 1; e.ox ??= e.x; e.oz ??= e.z;
    const a = Math.atan2(e.oz - B.c.z, e.ox - B.c.x) + [0.28, -0.28, 0.5, -0.5][n], d = Math.hypot(e.ox - B.c.x, e.oz - B.c.z) * [1.05, 1.05, 1.15, 1.15][n]; if (n < 3) { e.x = Math.round(B.c.x + Math.cos(a) * d); e.z = Math.round(B.c.z + Math.sin(a) * d); } else { e.x = e.meilleur.x; e.z = e.meilleur.z; }
    e.t = 0; zone("bat_" + i, dim, e.x, e.z, R + 22); return;
  }
  for (const s of L) {
    const g = fantome(e.ids[0], e.noms[0], dim, { x: s.x + 0.5, y: s.y + 1, z: s.z + 0.5 }), F0 = { t, eqc: e.c, th: COUL[e.c].th, r: e.r, d: B.d, x: s.x, y: s.y, z: s.z }, why = refuse(g, F0);
    if (why) { last = why; continue; }
    const F = begin(g, F0, undefined, true); if (!F) { last = "terrain non mémorisé"; continue; }
    F.plein = true; F.inf = false; F.cr = SOLDE[B.opts.solde]; e.fort = F.id; const w = pt(F, 0, 1, -R - 7), wy = sol(dim, w.x, w.z)?.y ?? s.y; sauverForts(); save();
    zone("bat_" + i, dim, F.x, F.z, R + 4);
    for (const p of de(e)) quiet(() => { p.teleport({ x: w.x, y: wy + 1.2, z: w.z }, { dimension: dim, facingLocation: { x: F.x, y: F.y + 2, z: F.z } }); p.addEffect("resistance", 200, { amplifier: 4, showParticles: false }); hud(p, "§aTa base se construit devant toi", 100); });
    return;
  }
  e.x += Math.round(rnd(30)); e.z += Math.round(rnd(30)); e.t = 0; e.essais = (e.essais ?? 0) + 1; zone("bat_" + i, dim, e.x, e.z, R + 22);
  if (e.essais > 9) { dit(`§c[BATAILLE] Pas de place pour la base ${COUL[e.c].n} : ${last}. Essaie ailleurs.`); ranger(); }
}
function preparer() {
  const B = jeu.b, dim = world.getDimension(B.d); B.phase = "prep"; B.reste = B.opts.prep * 60;
  quiet(() => { const G = world.gameRules; G.keepInventory = true; G.doMobSpawning = false; G.pvp = true; G.doImmediateRespawn = true; if (B.opts.jour) { G.doDayLightCycle = false; world.setTimeOfDay(3000); dim.setWeather(WeatherType.Clear); } });
  for (const e of B.eq) {
    const F = fort(e); if (!F) continue; F.hp = PV; F.cr = SOLDE[B.opts.solde]; F.sv = {}; F.ecran = undefined; e.rempart = false; F.et = F.sab = F.carte = F.main = F.prog = F.ogive = F.q = F.adv = F.canonT = undefined; F.eqc = e.c; F.jus = 100; remplir(F); if (B.opts.vieux) garnir(F, dim);
    for (const b of bases) if (b.lot === F.id && (b.k === "ciws" || b.k === "dca")) { b.hold = false; b.all = false; b.c = { ...(b.c ?? {}), ...(b.k === "ciws" ? { joueur: true, sol: 28 } : B.opts.quota === false ? {} : { drone: false }) }; } // les intercepteurs sont comptés : les drones sont pour les Gatling et les lasers
    for (const p of de(e)) entrer(p, e, true);
  }
  appliquerRegle(B, dim); saveBases(); sauverForts();
  if (B.opts.relais && B.eq.length > 1) { const l = B.eq.length === 2 ? [0, -1, 1] : [0], A = fort(B.eq[0]), C = fort(B.eq[1]), dx = C.x - A.x, dz = C.z - A.z, L = Math.hypot(dx, dz) || 1, w = Math.max(50, Math.min(110, L * 0.32)); B.zones = l.map((k, i) => ({ x: Math.round(B.c.x - (dz / L) * w * k), z: Math.round(B.c.z + (dx / L) * w * k), n: ["Relais central", "Relais ouest", "Relais est"][i], e: 0, j: 0, p: 0 })); }
  B.ev = 100; save(); balises(); const R_ = regle(); tous((p) => { titre(p, R_ ? `§l§6${R_.n.toUpperCase()}` : "§l§bPRÉPARATION", R_ ? `§7${R_.d}` : `§7${B.opts.prep} minute${B.opts.prep > 1 ? "s" : ""} pour s'organiser`, 90); own(p, "klaxon", 0.7); });
  dit("§6[BATAILLE] §7Préparation : va en salle de contrôle (étage 5 dans la grande base), regarde les pupitres. §fÉmetteur§7 en main : soutiens et tenue.");
}
/** Place un joueur dans sa base, équipé */
function entrer(p, e, premier) {
  const B = jeu.b, F = fort(e); if (!F) return; if (e.out) return voirFin(p, e); if (absent(p)) rentrer(p);
  if (B.opts.survie) quiet(() => { if (premier || p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); if (p.getGameMode() !== GameMode.Survival) p.setGameMode(GameMode.Survival); });
  if (premier) quiet(() => { if (p.getDynamicProperty("arsenal:reveil") === undefined) { const s = p.getSpawnPoint(); p.setDynamicProperty("arsenal:reveil", s ? JSON.stringify({ d: s.dimension.id, x: s.x, y: s.y, z: s.z }) : "non"); } });
  const V = reveil(F), w = pt(F, V.x + rnd(0.8), V.y, V.z + rnd(1.2)); if (V.dehors) hud(p, "§6Dortoir en panne : tu reviens par la surface", 70); quiet(() => { p.teleport(w, { dimension: world.getDimension(F.d), facingLocation: pt(F, V.fx, V.y + 1.6, V.fz) }); p.setSpawnPoint({ dimension: world.getDimension(F.d), x: Math.floor(w.x), y: Math.floor(w.y), z: Math.floor(w.z) }); });
  quiet(() => { p.addEffect("resistance", 100, { amplifier: 4, showParticles: false }); p.addEffect("instant_health", 1, { amplifier: 4, showParticles: false }); p.addEffect("saturation", 40, { showParticles: false }); });
  if (B.opts.equip) equiper(p, /** @type {any} */ (B.st[p.id])?.t ?? 0, premier || marche(F, HANGAR)); if (!premier && !marche(F, HANGAR)) hud(p, "§6Armurerie fermée : tu repars avec ton arme, sans explosifs §8- répare l'étage 4", 90);
}
const BASE_KIT = [[RADIO, 1], ["arsenal:tablette", 1], ["arsenal:outil", 1], ["arsenal:jumelles", 1], ["arsenal:trousse", 4], ["arsenal:piece", 16], ["arsenal:camera", 2], ["arsenal:c4", 4], ["arsenal:detonateur", 1]];
/** Complète l'équipement sans rien retirer ; armurerie fermée : l'arme, ses munitions et les outils seulement */
function equiper(p, k, tout = true) {
  const O = OUTFITS[k] ?? OUTFITS[0], c = quiet(() => p.getComponent("minecraft:inventory")?.container); if (!c) return;
  const l = /** @type {any[][]} */ ([...O.list.map(([id, n]) => ["arsenal:" + id, n]), ...BASE_KIT].filter(([id]) => tout || GUNS[String(id)] || /emetteur|tablette|outil|jumelles/.test(String(id))));
  for (const [id] of [...l]) { const g = GUNS[String(id)]; if (!g) continue; if (g.clip) { l.push([g.clip, 3]); const m = CLIPS[g.clip]?.ammo; if (m) l.push([m, Math.min(192, g.mag * 5)]); } else if (g.ammo) l.push([g.ammo, g.mag > 1 ? 24 : 6]); }
  for (const [id, n] of l) { const need = Number(n) - countAmmo(p, String(id)); if (need <= 0) continue; const max = quiet(() => new ItemStack(String(id), 1).maxAmount) ?? 1; for (let q = need; q > 0; q -= max) { if (quiet(() => c.emptySlotsCount) === 0) break; quiet(() => giveKit(p, [[String(id), Math.min(max, q)]])); } }
  const eq = quiet(() => p.getComponent("minecraft:equippable")); for (const w of O.wear) { const slot = w.startsWith("gilet") ? EquipmentSlot.Chest : EquipmentSlot.Head; if (eq && !quiet(() => eq.getEquipment(slot))) quiet(() => eq.setEquipment(slot, new ItemStack("arsenal:" + w, 1))); }
}
async function tenue(p, e) {
  const F = fort(e); if (!F || flat(p.location, F) > PLANS[F.t].R + 4) { own(p, "etabli_erreur"); hud(p, "§6Il faut être dans ta base pour te rééquiper", 50); return; }
  if (!marche(F, HANGAR)) { own(p, "etabli_erreur"); hud(p, "§cArmurerie fermée §7- répare l'étage 4", 60); return; }
  const f = new ActionFormData().title("Tenue").body("§7L'équipement manquant est ajouté, le reste ne bouge pas. Tu réapparaîtras avec cette tenue."); for (const O of OUTFITS) f.button(`${O.n}\n§8${O.d}`, icon("arsenal:" + O.i));
  const i = await ask(p, f); if (i === undefined) return; stat(p).t = i; equiper(p, i); own(p, "equiper"); hud(p, `§aTenue : ${OUTFITS[i].n}`, 40);
}
function rappelBase(p, e) {
  const at = { ...p.location }; let n = 10; hud(p, "§6Retour à la base dans 10 s, ne bouge pas", 25);
  const run = system.runInterval(() => { if (!p.isValid || !jeu.b || flat(p.location, at) > 1.2) { system.clearRun(run); if (p.isValid) hud(p, "§cRetour annulé", 30); return; } n--; own(p, "radar_bip", 0.4); if (n > 0) { hud(p, `§6Retour à la base dans ${n} s`, 25); return; } system.clearRun(run); entrer(p, e, false); }, 20);
}
/** Équipe tenue par l'ordinateur depuis le début, et pas seulement pendant une absence */
const machine = (e) => e.ia && !e.releve;
function rejoindre(p) {
  const B = jeu.b, e = [...B.eq].filter((q) => !q.out && ((fort(q)?.hp ?? 0) > 0 || B.phase === "pose")).sort((a, b) => (machine(a) ? 0 : a.ids.length) - (machine(b) ? 0 : b.ids.length))[0]; if (!e) { hud(p, "§6Aucune équipe ne peut t'accueillir maintenant", 60); return; }
  if (machine(e)) { const F = fort(e); e.ia = false; e.ids = [p.id, ...e.ids.filter((/** @type {string} */ i) => i.startsWith("ia:"))]; e.noms = [p.name]; if (F) { const old = F.o; F.o = p.id; F.on = p.name; for (const b of bases) if (b.o === old) { b.o = p.id; b.on = p.name; } saveBases(); sauverForts(); } } else { e.ids.push(p.id); e.noms.push(p.name); e.ia = false; e.releve = undefined; e.vide = 0; }
  save(); dit(`§6[BATAILLE] §f${p.name}§7 rejoint l'équipe ${nom(e)}`); if (B.phase === "prep" || B.phase === "combat") entrer(p, e, true); balises();
}
/** L'ordinateur prend la place d'une équipe */
function ordinateur(e) {
  const F = fort(e), id = "ia:" + e.c; e.ia = true; e.releve = undefined; e.vide = 0; e.ids = [id]; e.noms = ["Ordinateur"]; if (F) { F.o = id; F.on = "Ordinateur"; for (const b of bases) if (b.lot === F.id) { b.o = id; b.on = "Ordinateur"; } saveBases(); sauverForts(); }
}
async function quitterBataille(p, e) {
  const seul = joueurs().filter((q) => equipeDe(q.id)).length < 2, i = await ask(p, new ActionFormData().title("Quitter la bataille").body(seul ? "§7Tu es le dernier joueur : la bataille s'arrêtera." : "§7L'ordinateur prend ta base et la partie continue. Tu pourras revenir par le même menu.").button("Quitter, et rentrer chez moi", icon("arsenal:module_defense")).button("Quitter, et regarder la fin\n§8tu voles librement", icon("arsenal:camera")).button("Rester", "textures/ui/cancel"));
  const B = jeu.b; if (i === undefined || i > 1 || !B || B.phase === "cine" || equipeDe(p.id) !== e) return; if (seul) { dit("§6[BATAILLE] §7Arrêtée : plus aucun joueur"); ranger(); return; }
  if (porteur() === p) quiet(() => p.removeEffect("slowness")); const k = e.ids.indexOf(p.id); if (e.ids.length < 2) ordinateur(e); else { e.ids.splice(k, 1); e.noms.splice(k, 1); const F = fort(e); if (F && F.o === p.id) { F.o = e.ids[0]; F.on = e.noms[0]; for (const b of bases) if (b.lot === F.id) { b.o = F.o; b.on = F.on; } saveBases(); sauverForts(); } }
  save(); dit(`§6[BATAILLE] §f${p.name}§7 quitte l'équipe ${nom(e)}`); quiet(() => p.locatorBar.removeAllWaypoints()); if (absent(p)) rentrer(p);
  if (i === 1) { voirFin(p, e, true); return; } const l = { ...p.location }; rendre(p); const s = quiet(() => p.getSpawnPoint()), u = Math.atan2(l.z - B.c.z, l.x - B.c.x), x = B.c.x + Math.cos(u) * (DIST[B.opts.dist] / 2 + 130), z = B.c.z + Math.sin(u) * (DIST[B.opts.dist] / 2 + 130);
  quiet(() => { if (s) p.teleport({ x: s.x + 0.5, y: s.y + 0.6, z: s.z + 0.5 }, { dimension: s.dimension }); else { p.addEffect("slow_falling", 400, { showParticles: false }); p.teleport({ x, y: 160, z }, { dimension: world.getDimension(B.d) }); } });
}
/** Hors jeu : le joueur vole librement au-dessus du champ de bataille jusqu'à la fin */
function voirFin(p, e, choix = false) {
  const F = fort(e), B = jeu.b; if (!B || !p?.isValid) return; if (absent(p)) rentrer(p);
  quiet(() => { if (p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); p.setGameMode(GameMode.Spectator); });
  const c = F ?? { x: B.c.x, y: 80, z: B.c.z }; quiet(() => p.teleport({ x: c.x + 0.5, y: c.y + 26, z: c.z + 0.5 }, { dimension: world.getDimension(B.d) })); if (!choix) titre(p, "§l§4TON ÉQUIPE EST ÉLIMINÉE", "§7tu voles librement jusqu'à la fin de la partie", 90);
}
/** Joueurs partis : au bout d'une minute, l'ordinateur tient leur base ; il la rend à leur retour */
function presences(B) {
  if (joueurs().filter((p) => equipeDe(p.id)).length < 1) return; for (const e of B.eq) {
    if (e.out || machine(e)) continue; const la = de(e).length > 0; if (la) { e.vide = 0; if (e.releve) { e.releve = undefined; e.ia = false; save(); dit(`§6[BATAILLE] §f${de(e)[0].name}§7 est de retour et reprend la base ${nom(e)}`); } continue; }
    e.vide = (e.vide ?? 0) + 1; if (e.vide === 60 && !e.releve) { e.releve = true; e.ia = true; save(); dit(`§6[BATAILLE] §7Plus personne dans l'équipe ${nom(e)}§7 : l'ordinateur tient sa base en attendant`); }
  }
}
const stat = (p) => (jeu.b.st[p.id] ??= { n: p.name, k: 0, d: 0, r: 0, c: 0, t: 0 });

// ===================== COMBAT =====================
function combattre() { const B = jeu.b; B.phase = "combat"; B.reste = minutes(B) * 60; B.ecoule = 0; if (B.opts.mode === "vagues") debutVagues(B); save(); tous((p) => { titre(p, "§l§cAU COMBAT", B.opts.mode === "vagues" ? "§7tiens le plus de vagues possible" : TYPES[B.opts.type] === "tour" ? "§7perce leurs douze étages jusqu'au réacteur" : "§7détruis le réacteur ennemi", 70); own(p, "alarme_combat", 0.9); }); }
quandBlesse.push((F, n, qui, quoi) => {
  const B = jeu.b; if (!B || B.phase !== "combat") return;
  const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id); if (!e) return;
  const a = qui && equipeDe(qui); if (a && a !== e) { const G = fort(a); if (G) crediter(G, n * 0.16 * (B.prime === e.c ? 2 : 1)); const p = joueurs().find((o) => o.id === qui); if (p) { stat(p).r += n; coup(p, n / 6, `réacteur ${COUL[e.c].n.toLowerCase()} touché, ${Math.round(n / 10)} %`); if (n > 60 && F.hp > 0) gros(p, F, pt(F, 5, 0, 0)); if (n > 8) { hud(p, `§aRéacteur ${COUL[e.c].n.toLowerCase()} touché : -${Math.round(n / 10)} %`, 50); own(p, "elimine", 0.8); } } }
  if (F.hp <= 250 && F.hp > 0 && !e.rempart) rempart(F, e);
  if (F.hp <= 0) eliminer(F, e, qui, quoi);
});
system.run(() => {
quandEtage.push((F, i, n, qui, quoi, casse) => {
  const B = jeu.b; if (!B || B.phase !== "combat") return; const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id), a = qui && equipeDe(qui); if (!e || !a || a === e) return;
  const G = fort(a), p = joueurs().find((o) => o.id === qui); if (G) crediter(G, n * 0.13 * (B.prime === e.c ? 2 : 1) + (casse ? 16 : 0)); if (casse) { a.perce = (a.perce ?? 0) + 1; dit(`§6[BATAILLE] §fÉtage ${i + 1} ${nom(e)} §7en panne : ${nomEtage(F, i).toLowerCase()} §8(${String(quoi).toLowerCase()})`); }
  if (!p) return; const s = stat(p); if (casse) s.et = (s.et ?? 0) + 1; coup(p, n * (casse ? 1.5 : 1), `étage ${i + 1} ${COUL[e.c].n.toLowerCase()} touché, ${nomEtage(F, i).toLowerCase()}${casse ? ", en panne" : ""}`); hud(p, casse ? `§a§lÉTAGE ${i + 1} EN PANNE §r§7${nomEtage(F, i)} §8- §6+${Math.round(n * 0.13 + 16)} crédits` : `§aÉtage ${i + 1} touché §7${nomEtage(F, i)} §8- §f-${Math.round(n)} %`, 60); own(p, "elimine", casse ? 1 : 0.6); if (casse) gros(p, F, pt(F, 5, 0, 0));
});
suites.frappe = (F, e, a) => { const B = jeu.b; if (!B) return; e.out = true; a.ecrase = true; dit(`§6[BATAILLE] §fLa base ${nom(e)} §fest rayée de la carte par la frappe orbitale de l'équipe ${nom(a)}`); const reste = B.eq.filter((/** @type {any} */ q) => !q.out); balises(); if (reste.length <= 1) finir(reste[0], "victoire écrasante"); else { for (const p of de(e)) voirFin(p, e); save(); } };
suites.sauver = () => { save(); };
suites.reprise = (F, e) => { e.rempart = true; dit(`§6[BATAILLE] §fLe réacteur ${nom(e)} §frepart à 20 %`); save(); };
});
/** Une seule fois par équipe : de quoi renverser la partie */
function rempart(F, e) {
  const B = jeu.b; e.rempart = true; e.elan = (B.ecoule ?? 0) + 90; lever(F, 20, 650); ravitailler(F); crediter(F, 90); F.vite = system.currentTick + 900; save();
  tous((p) => { const ami = friend(F.o, p.id); titre(p, ami ? "§l§6DERNIER REMPART" : `§l${COUL[e.c].c}DERNIER REMPART`, ami ? "§7bouclier, munitions, crédits doublés 90 secondes" : `§7la base ${COUL[e.c].n.toLowerCase()} joue sa dernière carte`, 80); own(p, "corne", 0.8); });
}
function eliminer(F, e, qui, quoi) {
  const B = jeu.b; if (e.out) return; const p = joueurs().find((o) => o.id === qui); if (sursis(F, e, qui, quoi)) { if (p) stat(p).c++; save(); return; } if (B.final?.f === F.id) B.final = undefined; if (B.file) B.file = B.file.filter((/** @type {any} */ o) => o.f !== F.id); e.out = true; if (p) stat(p).c++;
  dit(`§6[BATAILLE] §fLe réacteur ${nom(e)} §fest détruit${p ? ` par §f${p.name}` : ""} §8(${String(quoi).toLowerCase()})`); fusion(F, e);
  const reste = B.eq.filter((/** @type {any} */ q) => !q.out); if (reste.length <= 1) system.runTimeout(() => { if (jeu.b === B) film(F); }, 1); if (reste.length <= 1) finir(reste[0], B.vague ? `base perdue à la vague ${B.vague.n}` : "réacteur détruit"); else { system.runTimeout(() => { if (jeu.b === B) for (const q of de(e)) voirFin(q, e); }, 30); save(); }
}
const ASTUCES_TOUR = ["Bornes bleues : monte dessus pour changer d'étage, tant que la centrale marche", "Un étage en panne se répare sur place, outil en main, près du trou ou de l'équipement", "Pupitre Attaque : choisis l'étage visé, la trajectoire, et le départ dans 60 secondes", "Console radar : un écho qui tremble est un leurre. Utiliser dessus : ta DCA l'ignore", "Pupitre Tourelles : intercepteur piloté, tu le guides toi-même jusqu'à la cible", "Canon électromagnétique : trente secondes sans défense chez l'ennemi, garde tes missiles pour ce moment", "Une caisse tombe dehors toutes les quatre minutes : intercepteurs, missiles et leurres", "L'ogive au centre perce les douze étages : ramène-la à pied, tout le monde te voit", "Étage 7, centrale électrique : sans elle, plus de lumière, de bornes ni de barrières", "Équipage : émetteur en main, trois hommes, un poste chacun"];
const ASTUCES = ["La salle de contrôle est en bas : chaque pupitre a un rôle, regarde-le pour lire lequel", "Pupitre Radar : clique toi-même sur un missile, l'intercepteur touche deux fois plus souvent", "Pupitre Tourelles : prends une Gatling en main, sauter pour tirer", "Émetteur en main : soutiens de la base, et tenue de combat", "Pose tes deux caméras dehors : elles s'affichent sur le mur d'écrans", "Drone caméra : va voir la base ennemie dès maintenant, sauter marque une cible", "Réacteur : clique dessus pour orienter l'énergie de la base", "Mines dans le couloir du réacteur : le commando adverse passera par là", "Relais : reste dans l'anneau pour le prendre, il rapporte des crédits", "Pupitre Attaque : l'attaque coordonnée fait tout arriver en même temps", "Outil de réparation : réacteur, batteries, murs, et portes ennemies", "Fumigène : les Gatling ne te voient plus"];
/** Tout le monde assiste à la fin : la caméra tourne autour de la base qui saute, puis chacun retrouve son corps */
function film(F, sec = 17) {
  const B = jeu.b, dim = world.getDimension(F.d), c = { x: F.x + 0.5, y: F.y + 3, z: F.z + 0.5 }, t0 = system.currentTick; if (world_("loin") === false) return;
  const l = joueurs().filter((p) => p.dimension.id === F.d && equipeDe(p.id)); let sol_ = F.y;
  for (const p of l) { quiet(() => rappel.get(p.id)?.(" ")); if (absent(p)) rentrer(p); state(p).menu = t0 + 100000; quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.3, holdTime: 1.1, fadeOutTime: 0.8 } })); }
  const vus_ = /** @type {any[]} */ ([]), fini = () => { system.clearRun(run); for (const p of l) quiet(() => { if (!p.isValid) return; p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.5, fadeOutTime: 0.6 } }); p.camera.clear(); rentrer(p); state(p).menu = system.currentTick + 8; }); };
  system.runTimeout(() => { for (const p of l) if (p.isValid && quitter(p)) vus_.push(p); else state(p).menu = 0; }, 7);
  const run = system.runInterval(() => {
    const t = system.currentTick - t0; if (t > sec * 20 || jeu.b !== B) return fini(); if (t < 8) return;
    const a = t * 0.0065 + 0.8, r = 44 - Math.min(8, t * 0.03), at = { x: c.x + Math.cos(a) * r, y: 0, z: c.z + Math.sin(a) * r }; if (t % 5 === 0) sol_ = Math.max(F.y, sol(dim, at.x, at.z)?.y ?? sol_); at.y = sol_ + 17 - Math.min(5, t * 0.015);
    for (const p of vus_) quiet(() => { if (!p.isValid) return; suivre(p, at, 5); p.camera.setCamera("minecraft:free", { location: at, facingLocation: c, easeOptions: { easeTime: 0.15, easeType: EasingType.Linear } }); });
  }, 1);
}
/** Le réacteur s'emballe : tout saute, du fond vers la surface */
function fusion(F, e) {
  const dim = world.getDimension(F.d), R = PLANS[F.t].R, c = coeur(F), prof = tour(F) ? 78 : 16;
  for (let k = 0; k < 6; k++) system.runTimeout(() => { sound(dim, "alerte_critique", pt(F, 0, 2, 0), 8, 0.7 + k * 0.08); fx(dim, "exp_flash", c, { taille: 1 + k * 0.4 }); tell(dim, F, 140, (p, d) => shake(p, 0.4 * (1 - d / 150) + k * 0.05, 0.7, "positional")); }, k * 14);
  for (let k = 0; k < 26; k++) system.runTimeout(() => { const a = Math.random() * 6.283, r = Math.random() * R * 0.8, y = -prof + (k / 26) * (prof + 2), at = { x: F.x + Math.cos(a) * r, y: F.y + y, z: F.z + Math.sin(a) * r }; explode(dim, k ? at : c, { power: 6, radius: 9, dmg: 60, fire: k % 4 === 0, size: k % 3 ? 1.2 : 2, snd: k % 3 ? "explosion_sourd" : "explosion" }, undefined); }, 84 + k * 4);
  system.runTimeout(() => {
    const at = { x: F.x + 0.5, y: F.y + 2, z: F.z + 0.5 }; report(dim, at, "nucleaire", "nucleaire", 2, 500); fx(dim, "exp_flash", at, { taille: 5 });
    for (let t = 0; t < 60; t++) system.runTimeout(() => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + t, r = t * 1.4; fx(dim, "nuke_souffle", add(at, { x: Math.cos(a) * r, y: 1, z: Math.sin(a) * r }), { direction: { x: Math.cos(a), y: 0.1, z: Math.sin(a) } }); } if (t % 2 === 0) fx(dim, "nuke_colonne", add(at, { x: rnd(4), y: t * 0.5, z: rnd(4) })); }, t);
    tell(dim, at, 260, (p, d) => { shake(p, 1.6 * (1 - d / 280), 3, "positional"); quiet(() => p.camera.fade({ fadeColor: { red: 1, green: 0.95, blue: 0.85 }, fadeTime: { fadeInTime: 0.03, holdTime: 0.3, fadeOutTime: 1.2 } })); });
  }, 196);
  void e;
}
function finir(e, motif) {
  const B = jeu.b; if (B.phase === "fin") return; B.phase = "fin"; B.reste = 999; B.final = undefined; B.file = undefined; save(); const V_ = !!B.vague;
  system.runTimeout(() => {
    if (jeu.b !== B) return; tous((p) => { const m = equipeDe(p.id); titre(p, V_ ? "§l§6PARTIE TERMINÉE" : e ? (m === e ? (e.ecrase ? "§l§aVICTOIRE ÉCRASANTE" : "§l§aVICTOIRE") : m ? "§l§cDÉFAITE" : `§lVICTOIRE ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}`) : e ? (m === e ? "§l§aVICTOIRE" : m ? "§l§cDÉFAITE" : `§lVICTOIRE ${COUL[e.c].c}${COUL[e.c].n.toUpperCase()}`) : "§l§6ÉGALITÉ", `§7${motif}${V_ ? `, record : ${record()}` : ""}`, 120); own(p, e && m === e ? "elimine" : "fin_alerte"); });
    if (e) { const F = fort(e), dim = world.getDimension(B.d); if (F) for (let k = 0; k < 40; k++) system.runTimeout(() => { const a = Math.random() * 6.283, at = { x: F.x + Math.cos(a) * 14, y: F.y + 14 + Math.random() * 16, z: F.z + Math.sin(a) * 14 }; fx(dim, "exp_flash", at, { taille: 1 }); for (let i = 0; i < 10; i++) fx(dim, "etincelles", at, { direction: { x: rnd(1), y: rnd(1), z: rnd(1) } }); sound(dim, "explosion_grenade", at, 3, 1.3); }, k * 7); }
    const l = Object.values(B.st).sort((a, b) => b.r + b.k * 40 - (a.r + a.k * 40)); dit(`§6§l[BATAILLE] ${V_ ? "Vagues" : e ? `Victoire ${COUL[e.c].c}${COUL[e.c].n}` : "Égalité"}§r §7- ${motif}\n${tableau()}\n\n${l.map((s, i) => `${i ? "§f" : "§6★ "}${s.n}§7 : ${s.k} élimination${s.k > 1 ? "s" : ""}, ${s.d} mort${s.d > 1 ? "s" : ""}, ${Math.round(s.r / 10)} % de réacteur`).join("\n")}`);
    system.runTimeout(() => { if (jeu.b === B) apres(B, bilanTexte(B, e, `${V_ ? "" : e ? `Victoire ${COUL[e.c].n.toLowerCase()}, ` : "Égalité, "}${motif}`)).catch(() => ranger()); }, e?.ecrase ? 150 : 260);
  }, motif === "réacteur détruit" || V_ ? 230 : 10);
}
async function apres(B, texte) {
  const ids = B.eq.map((/** @type {any} */ e) => e.fort), eq = B.eq.map((/** @type {any} */ e) => [...e.ids]), opts = B.opts, h = B.hote, p = joueurs().find((o) => o.id === h) ?? joueurs()[0]; bilan(B, texte, p?.id); const trous = tousForts().filter((F) => ids.includes(F.id) && F.puits); for (const F of trous) if (p) enChoix.add(F.id); ranger(); if (!p) { combler(); return; }
  if (trous.length) { const k = await ask(p, new ActionFormData().title("Le puits de la frappe").body(`${texte}\n\n§7La frappe a laissé un puits de 80 blocs, les étages coupés net.`).button("§2Reboucher\n§8la base est reconstruite", icon("arsenal:outil")).button("§6Garder le puits\n§8la base devient une ruine à explorer", icon("arsenal:m_bunker"))); texte = ""; for (const F of trous) { enChoix.delete(F.id); if (!F.puits || !tousForts().includes(F)) continue; if (k === 1) { oublier(F); abandonner(F); } } }
  const i = await ask(p, new ActionFormData().title("Bataille terminée").body(`${texte ? texte + "\n\n" : ""}§7Que faire des bases ? Les cratères autour se rebouchent dans tous les cas, sauf pour une revanche.`).button("§2Revanche\n§8mêmes équipes, bases réparées", icon("arsenal:module_ultime")).button("Replier les bases\n§8le terrain redevient comme avant", icon("arsenal:module_defense")).button("Les laisser en place", "textures/ui/cancel"));
  const l = tousForts().filter((F) => ids.includes(F.id)); if (i !== 0) combler();
  if (i === 0) { if (l.length < eq.length) { lancer(p, { ...opts, vieux: false }, eq.map((/** @type {string[]} */ e) => joueurs().filter((q) => e.includes(q.id)))); return; } for (const F of l) { F.fix = true; F.hp = PV; } system.runTimeout(() => lancer(p, { ...opts, vieux: true }, eq.map((/** @type {string[]} */ e) => joueurs().filter((q) => e.includes(q.id)))), 20); }
  if (i === 1) l.forEach((F, k) => { zone("bat_" + k, world.getDimension(F.d), F.x, F.z, PLANS[F.t].R + 4); system.runTimeout(() => replier(F, p), 40 + k * 10); system.runTimeout(() => quiet(() => world.tickingAreaManager.removeTickingArea("bat_" + k)), 1600); });
}
/** Rend au joueur son mode de jeu et son lit */
function rendre(p) {
  quiet(() => { const m = p.getDynamicProperty("arsenal:mode"); if (m !== undefined) { p.setGameMode(/** @type {any} */ (m)); p.setDynamicProperty("arsenal:mode", undefined); } });
  quiet(() => { const s = p.getDynamicProperty("arsenal:reveil"); if (s === undefined) return; p.setDynamicProperty("arsenal:reveil", undefined); const o = s === "non" ? undefined : JSON.parse(String(s)); p.setSpawnPoint(o ? { dimension: world.getDimension(o.d), x: o.x, y: o.y, z: o.z } : undefined); });
}
/** Remet le monde comme avant */
function ranger() {
  const B = jeu.b; if (!B) return; jeu.b = undefined; save(); stopAll(); nettoyer();
  quiet(() => { const G = world.gameRules, a = B.avant ?? {}; if (a.inv !== undefined) G.keepInventory = a.inv; if (a.mob !== undefined) G.doMobSpawning = a.mob; if (a.pvp !== undefined) G.pvp = a.pvp; if (a.imm !== undefined) G.doImmediateRespawn = a.imm; if (B.opts.jour && a.jour !== undefined) { G.doDayLightCycle = a.jour; if (a.heure !== undefined) world.setTimeOfDay(a.heure); } });
  if (B.orage) quiet(() => world.getDimension(B.d).setWeather(WeatherType.Clear));
  for (const p of joueurs()) { if (absent(p)) rentrer(p); rendre(p); quiet(() => p.locatorBar.removeAllWaypoints()); }
  quiet(() => { const o = world.scoreboard.getObjective("arsenal_bat"); if (o) world.scoreboard.removeObjective(o); }); lignes = new Map();
  for (const z of B.zones) { const v = vus.get(z.x + "," + z.z); if (v) { live.delete(v.e.id); quiet(() => v.e.remove()); vus.delete(z.x + "," + z.z); } } if (caisse) { drop(caisse.e); caisse = undefined; }
  B.eq.forEach((/** @type {any} */ _, /** @type {number} */ i) => { const F = fort(B.eq[i]); if (!F || !working(F)) quiet(() => world.tickingAreaManager.removeTickingArea("bat_" + i)); }); quiet(() => world.tickingAreaManager.removeTickingArea("bat_c"));
  for (const F of tousForts()) if (B.eq.some((/** @type {any} */ e) => e.fort === F.id)) {
    F.plein = false; if (F.hp <= 300) F.hp = 300; F.q = F.carte = F.main = F.prog = F.ogive = F.adv = undefined; for (const b of bases) if (b.lot === F.id) { b.faux = 0; b.regle = undefined; } const h = F.av ?? (String(F.o).startsWith("ia:") ? { o: B.hote, on: joueurs().find((p) => p.id === B.hote)?.name ?? "Hôte", th: F.th } : undefined); F.av = undefined;
    if (h) { F.o = h.o; F.on = h.on; F.th = h.th; for (const b of bases) if (b.lot === F.id) { b.o = h.o; b.on = h.on; } }
  }
  sauverForts(); saveBases();
}

// ===================== RELAIS =====================
/** @type {Map<string, any>} */
const vus = new Map();
function relais(B, dim) {
  for (const z of B.zones) {
    const k = z.x + "," + z.z, near = joueurs().filter((p) => p.dimension.id === B.d && flat(p.location, z) < 90); let v = vus.get(k);
    if (!v && near.length) { const s = sol(dim, z.x, z.z); if (s) { z.y = s.y + 1; const at = { x: z.x + 0.5, y: z.y, z: z.z + 0.5 }, old = quiet(() => dim.getEntities({ type: "arsenal:relais", location: at, maxDistance: 2 })) ?? [], e = old[0] ?? quiet(() => dim.spawnEntity("arsenal:relais", at)); for (const o of old.slice(1)) quiet(() => o.remove()); if (e) { live.add(e.id); quiet(() => { e.teleport(at); e.setRotation({ x: 0, y: 0 }); }); vus.set(k, (v = { e })); } } }
    if (v && !v.e.isValid) { live.delete(v.e.id); vus.delete(k); v = undefined; }
    const on = near.filter((p) => flat(p.location, { x: z.x + 0.5, z: z.z + 0.5 }) < 5.4 && Math.abs(p.location.y - (z.y ?? p.location.y)) < 5 && !absent(p) && /survival|adventure|creative/i.test(String(p.getGameMode()))), eq = [...new Set(on.map((p) => equipeDe(p.id)).filter(Boolean))];
    if (B.phase === "combat" && eq.length === 1 && eq[0].c !== z.e) {
      if (z.p !== eq[0].c) { z.p = eq[0].c; z.j = 0; }
      z.j = Math.min(24, z.j + 2 * Math.min(2, on.length)); for (const p of on) { hud(p, `§f${z.n} ${jauge(z.j / 24, 16, COUL[z.p].c)}`, 25); own(p, "radar_bip", 0.5, 0.8 + z.j / 40); }
      if (z.j >= 24) { const perd = z.e; z.e = z.p; z.j = 0; const e = eq[0], F = fort(e); if (F) crediter(F, 15); dit(`§6[RELAIS] §f${z.n}§7 pris par ${nom(e)}`); for (const p of on) own(p, "menu_ok"); for (const p of joueurs()) if (perd && equipeDe(p.id)?.c === perd) { own(p, "bip"); hud(p, `§c${z.n} perdu`, 50); } balises(); save(); }
    } else if (eq.length > 1) { for (const p of on) hud(p, `§6${z.n} disputé`, 25); } else if (z.j > 0) z.j = Math.max(0, z.j - 1);
    if (v) quiet(() => { v.e.setProperty("arsenal:equipe", z.e); v.e.setProperty("arsenal:prise", z.p || z.e); v.e.setProperty("arsenal:jauge", z.j); });
    if (z.e && B.reste % 3 === 0) { const E = B.eq.find((/** @type {any} */ q) => q.c === z.e), F = E && fort(E); if (F && F.hp > 0) for (const q of joueurs()) if (q.dimension.id === B.d && flat(q.location, z) < 45 && !absent(q) && lies(q.id, F.o) === false) for (const a of de(E)) quiet(() => a.spawnParticle("arsenal:cible", add(q.location, { x: 0, y: 1, z: 0 }))); } // le relais dénonce les ennemis proches
  }
}
/** Repères sur la barre du haut */
function balises() {
  const B = jeu.b; if (!B) return; const dim = quiet(() => world.getDimension(B.d)); if (!dim) return;
  const tex = (/** @type {any} */ t) => ({ textureBoundsList: [{ lowerBound: 0, texture: t }] }), W = (p, x, y, z, t, c) => quiet(() => p.locatorBar.addWaypoint(new LocationWaypoint({ dimension: dim, x, y, z }, tex(t), COUL[c].rgb)));
  for (const p of joueurs()) { if (p.dimension.id !== B.d) continue; quiet(() => p.locatorBar.removeAllWaypoints()); for (const e of B.eq) { const F = fort(e); if (F && !e.out) W(p, F.x, F.y + 2, F.z, WaypointTexture.Square, e.c); } for (const z of B.zones) W(p, z.x, z.y ?? 70, z.z, WaypointTexture.Circle, z.e); if (caisse) W(p, caisse.x, caisse.sol, caisse.z, WaypointTexture.SmallStar, 4); for (const o of reperes()) W(p, o.x, o.y, o.z, o.k === "ogive" ? WaypointTexture.Square : WaypointTexture.SmallStar, o.k === "ogive" ? 4 : B.eq.find((/** @type {any} */ q) => q.fort === o.F)?.c ?? 0); }
}

// ===================== ÉVÉNEMENTS =====================
/** @type {any} */
let caisse;
function largage(B, dim) {
  const a = Math.random() * 6.283, r = 10 + Math.random() * 28, x = Math.round(B.c.x + Math.cos(a) * r), z = Math.round(B.c.z + Math.sin(a) * r), s = sol(dim, x, z); if (!s || caisse) return false;
  const at = { x: x + 0.5, y: Math.min(300, s.y + 70), z: z + 0.5 }; caisse = { x, z, sol: s.y + 1, y: at.y, e: visual(dim, "arsenal:largage", at), t: 0, h: 0 };
  tous((p) => { own(p, "jet_loin", 0.7); hud(p, "§6§lLARGAGE §r§7au centre : 60 crédits et des armes lourdes", 90); }); dit(`§6[LARGAGE] §7Une caisse tombe vers §f${x} ${z}§7. Reste deux secondes à côté pour l'ouvrir.`); balises(); return true;
}
function vieCaisse() {
  const C = caisse, B = jeu.b; if (!C || !B) return; const dim = world.getDimension(B.d); C.t++;
  if (C.y > C.sol) { C.y = Math.max(C.sol, C.y - 0.42); quiet(() => { C.e?.clearVelocity(); C.e?.teleport({ x: C.x + 0.5, y: C.y, z: C.z + 0.5 }); }); if (C.y <= C.sol) { quiet(() => C.e?.setProperty("arsenal:chute", 0)); sound(dim, "crash", { x: C.x, y: C.sol, z: C.z }, 3); for (let i = 0; i < 16; i++) fx(dim, "onde_sol", { x: C.x + 0.5, y: C.sol + 0.2, z: C.z + 0.5 }, { direction: { x: Math.cos(i * 0.4), y: 0.1, z: Math.sin(i * 0.4) } }); } return; }
  if (C.t % 5) return; if (C.t % 20 === 0) for (let i = 0; i < 8; i++) fx(dim, "voyant", { x: C.x + 0.5, y: C.sol + 2 + i * 1.6, z: C.z + 0.5 });
  const on = joueurs().filter((p) => p.dimension.id === B.d && flat(p.location, { x: C.x + 0.5, z: C.z + 0.5 }) < 2.8 && Math.abs(p.location.y - C.sol) < 3 && !absent(p) && equipeDe(p.id));
  if (!on.length) { C.h = Math.max(0, C.h - 1); if (C.t > 3600) { drop(C.e); caisse = undefined; balises(); } return; }
  if (++C.h < 9) { for (const p of on) { hud(p, `§6Ouverture ${jauge(C.h / 9, 12, "§6")}`, 12); own(p, "clic", 0.4); } return; }
  const p = on[0], e = equipeDe(p.id), F = fort(e); drop(C.e); caisse = undefined; if (F) crediter(F, 60); giveKit(p, [["arsenal:roquette", 4], ["arsenal:c4", 4], ["arsenal:trousse", 4], ["arsenal:piece", 16], ["arsenal:grenade", 6], ...(countAmmo(p, "arsenal:lance_roquettes") ? [] : [["arsenal:lance_roquettes", 1]])]); own(p, "equiper"); dit(`§6[LARGAGE] §7Récupéré par ${nom(e)} §7: +60 crédits`); balises();
}
function evenement(B, dim) {
  const e = B.eq.filter((/** @type {any} */ q) => !q.out), l = [["l", 5], ["o", 2], ["p", 2], ["d", 2]], n = l.reduce((s, x) => s + Number(x[1]), 0); let k = Math.random() * n, t = "l"; for (const [c, w] of l) { k -= Number(w); if (k <= 0) { t = String(c); break; } }
  if (t === "l") { if (largage(B, dim)) return; t = "o"; } if (t === "o" && B.regle === "orage") t = "p"; // l'orage permanent ne doit pas être remplacé par un court
  if (t === "o") { B.orage = Date.now() + 60000; quiet(() => dim.setWeather(WeatherType.Thunder, 1200)); tous((p) => { titre(p, "§l§9ORAGE MAGNÉTIQUE", "§7radars presque aveugles pendant une minute", 60); own(p, "iem", 0.5); }); return; }
  if (t === "p") { const m = [...e].sort((a, b) => fort(b).hp - fort(a).hp)[0]; B.prime = m.c; B.primeFin = (B.ecoule ?? 0) + 90; tous((p) => { titre(p, "§l§6PRIME", `§7frapper la base ${COUL[m.c].n.toLowerCase()} rapporte le double pendant 90 secondes`, 70); own(p, "corne", 0.6); }); return; }
  for (const q of e) { const F = fort(q), l = e.filter((/** @type {any} */ o) => o !== q), foe = l[Math.floor(Math.random() * l.length)]; if (F && foe) { const G = fort(foe), who = de(q)[0]; essaim(F, G, who, 8); } } tous((p) => { titre(p, "§l§eESSAIMS", "§7chaque base lance huit drones", 60); own(p, "verrou"); });
}
function essaim(F, G, p, n) {
  const dim = world.getDimension(F.d), g = p ?? fantome(F.o, F.on, dim, pt(F, 0, 4, 0)), t = { cx: Math.round(G.x + rnd(6)), cz: Math.round(G.z + rnd(6)), exact: true };
  return sendSwarm(g, /** @type {any} */ (t), /** @type {any} */ ({ v: 1, ...(p ? {} : { foe: F.o }) }), n);
}

// ===================== ORDINATEUR =====================
/** Qui attaquer : souvent le plus solide, parfois au hasard, jamais toujours le même */
function proie(e, B) { const l = B.eq.filter((/** @type {any} */ q) => q !== e && !q.out && fort(q)?.hp > 0); if (!l.length) return undefined; if (l.length > 1 && Math.random() < 0.45) return fort([...l].sort((a, b) => sante(fort(b)) - sante(fort(a)))[0]); return fort(l[Math.floor(Math.random() * l.length)]); }
function penser(e, B) {
  const F = fort(e), L = F && vie(F); if (!F || F.hp <= 0) return; const dim = world.getDimension(F.d), dur = B.opts.ia, now = B.ecoule, T = tour(F), g = fantome(F.o, F.on, dim, pt(F, 0, 4, 0));
  if (L?.in?.length >= [4, 3, 2][dur] && !bouclierDe(F)) appeler(F, L.in.length > 8 ? "iem" : "bouclier"); if (sante(F) < 0.6 && now % 40 === 0) appeler(F, "reparer"); if (now % 90 === 0) appeler(F, "munitions");
  if (T) { // il répare un étage à la fois, et reconnaît une partie des leurres
    let k = -1, pire = 99; etages(F).forEach((/** @type {any} */ o, /** @type {number} */ i) => { const v = o.p ? -50 + o.r * 40 : o.h; if (i < 11 && v < pire) { pire = v; k = i; } }); if (k >= 0) avancer(F, k, (etages(F)[k].p ? 1 : 0.5) * [1.5, 3, 5][dur]); if (F.hp < 700 && !B.subite && now % 6 === 0) soigner(F, 1 + dur, 700);
  }
  for (const m of flying) if (m.faux && !m.juge && m.dim.id === F.d && !friend(F.o, m.oid) && flat(m.to, F) < PLANS[F.t].R + 10 && flat(m.pos, F) < 260) { m.juge = true; if (Math.random() < [0.03, 0.18, 0.44][dur]) (m.ignore ??= new Set()).add(F.id); }
  e.pris ??= [150, 90, 55][dur]; // ses équipes au sol prennent les relais que personne ne garde
  if (now >= e.pris) { e.pris = now + [140, 95, 60][dur]; const z = B.zones.find((/** @type {any} */ q) => q.e !== e.c && !joueurs().some((p) => p.dimension.id === B.d && flat(p.location, q) < 30 && !absent(p))); if (z) { z.e = e.c; z.p = z.j = 0; dit(`§6[RELAIS] §f${z.n}§7 pris par ${nom(e)}`); balises(); } }
  e.next ??= [45, 26, 16][dur]; const gele = () => !!B.final && [B.final.e, B.final.a].includes(e.c); if (now < e.next || gele()) return;
  const G = proie(e, B); if (!G) return; F.adv = G.id; const R = PLANS[G.t].R, k = Math.min(1, now / 900) * 0.6 + dur * 0.2, at = (r = 0.6) => ({ cx: Math.round(G.x + rnd(R * r)), cz: Math.round(G.z + rnd(R * r)), exact: true }), d = Math.random();
  e.next = now + Math.round([62, 40, 23][dur] * (1.15 - 0.35 * k) * (0.8 + Math.random() * 0.4));
  const vise = () => { // une salve se concentre : d'abord ce qui gêne l'ennemi, puis le réacteur dès qu'il est à portée
    if (!tour(G) || dur === 0 || Math.random() < 0.15) return -1; const t = palier(); if (t === 3 && Math.random() < 0.55) return 11; const l = [1, 2, 0, 1, 5, 6, 4, 2, 8, 9].filter((i) => i < t * 4 && !etages(G)[i].p); return l.length ? l[Math.floor(Math.random() * l.length)] : -1; };
  const salve = () => { // les vraies rampes de sa base, avec ses réserves
    const l_ = bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !jammed(b)), n = l_.filter((b) => !b.faux).length; if (l_.length) lancerAssaut(g, F, G, { etage: vise(), tra: Math.floor(Math.random() * (dur ? 4 : 2)), n: n ? Math.max(1, Math.round(n * (0.6 + Math.random() * 0.45))) : 0, roq: Math.random() < 0.35 + dur * 0.15 }); else e.next = now + 12; };
  const pretes = bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !jammed(b)).length;
  if (F.cr > 150 && now > B.seuils[0] && Math.random() < 0.3 + dur * 0.15) { const l = (now > B.seuils[1] ? ["dague", "zircon", "orbital", "noisetier"] : ["orbital"]).sort(() => Math.random() - 0.5); if (l.some((x) => !appeler(F, x, undefined, at(0.35)))) return; }
  if (pretes >= [2, 4, 4][dur] || d < 0.12) { if (T && dur && now > 240 && Math.random() < 0.3 && !appeler(F, "canon")) { system.runTimeout(() => { if (jeu.b === B && !gele()) quiet(salve); }, 330); return; } if (dur && Math.random() < 0.18) appeler(F, "fauxm"); salve(); }
  else if (d < 0.76) quiet(() => essaim(F, G, undefined, 6 + Math.round(k * 12))); else if (d < 0.9) quiet(() => sendPlane(g, Math.random() < 0.5 ? "attaque" : "bombardier", at(0.4), { foe: F.o, v: Math.random() < 0.5 ? 1 : 7, flares: dur })); else if (now > 420 && k > 0.35) { if (appeler(F, Math.random() < 0.5 ? "dague" : "zircon", undefined, at(0.3))) salve(); } else salve();
}

// ===================== TABLEAU DES SCORES =====================
/** @type {Map<string, string>} */
let lignes = new Map();
function scores(B) {
  quiet(() => {
    const S = world.scoreboard, o = S.getObjective("arsenal_bat") ?? S.addObjective("arsenal_bat", "§l§6 BATAILLE "), put = (k, n, v) => { const old = lignes.get(k); if (old && old !== n) quiet(() => o.removeParticipant(old)); lignes.set(k, n); o.setScore(n, v); };
    S.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: o, sortOrder: ObjectiveSortOrder.Descending });
    for (const e of B.eq) { const F = fort(e), n = B.zones.filter((/** @type {any} */ z) => z.e === e.c).length; put("e" + e.c, `${COUL[e.c].c}${COUL[e.c].n}${n ? ` §7${"●".repeat(n)}` : ""}`, e.out ? 0 : Math.max(1, Math.round((F ? sante(F) : 1) * 100))); }
    if (B.vague) put("t", "§6Vague", B.vague.n); else if (minutes(B) || B.phase === "prep") put("t", B.phase === "prep" ? "§7Préparation, minutes" : "§7Minutes restantes", Math.max(0, Math.ceil(B.reste / 60)));
  });
}

// ===================== BOUCLE =====================
let tic = 0;
system.runInterval(() => { if (jeu.b && caisse) quiet(vieCaisse); }, 1);
system.runInterval(() => {
  const B = jeu.b; if (!B) return; tic++; const dim = quiet(() => world.getDimension(B.d)); if (!dim) return;
  if (B.phase === "pose") {
    B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => { if (!e.fort) implanter(e, i); }); if (jeu.b !== B) return;
    if (B.eq.every((/** @type {any} */ e) => e.fort && fort(e)?.ok && !working(fort(e)))) preparer(); return;
  }
  if (B.phase === "fin" || B.phase === "cine") return;
  if (B.eq.some((/** @type {any} */ e) => !fort(e))) { dit("§c[BATAILLE] Une base a disparu, la bataille est annulée."); ranger(); return; }
  if (!joueurs().some((p) => equipeDe(p.id))) return; // tout le monde est parti : en pause
  const antenne = B.phase === "combat" && !!B.final; // pendant l'antenne, seul le temps limite s'arrête : les autres équipes continuent
  if (!antenne) { if (B.phase === "prep" || minutes(B)) B.reste--; else B.reste = (B.reste + 1) % 6000; } if (B.phase === "combat") quiet(() => presences(B));
  relais(B, dim); if (tic % 5 === 0) save(); scores(B);
  if (B.opts.jour && tic % 10 === 1) for (const F of B.eq.map(fort)) if (F) for (const e of quiet(() => dim.getEntities({ families: ["monster"], location: { x: F.x, y: F.y, z: F.z }, maxDistance: 110 })) ?? []) quiet(() => { if (!e.nameTag) e.remove(); }); // aucune créature ne vient gêner la bataille
  if (B.phase === "prep" && B.reste % 9 === 4 && B.reste > 12) { const t = (TYPES[B.opts.type] === "tour" ? ASTUCES_TOUR : ASTUCES)[(B.astuce = ((B.astuce ?? -1) + 1) % (TYPES[B.opts.type] === "tour" ? ASTUCES_TOUR : ASTUCES).length)]; for (const p of joueurs()) if (equipeDe(p.id) && !occupe(p) && system.currentTick >= state(p).menu) hud(p, `§6Astuce §8- §f${t}`, 110); }
  if (B.phase === "prep") {
    if ([60, 30, 10].includes(B.reste)) tous((p) => { hud(p, `§bCombat dans ${B.reste} s`, 50); own(p, "bip", 0.7); }); if (B.reste <= 5 && B.reste > 0) tous((p) => { titre(p, `§l§c${B.reste}`, "", 14); own(p, "klaxon", 0.5); });
    for (const p of joueurs()) { const e = equipeDe(p.id); if (!e || p.dimension.id !== B.d || absent(p)) continue; for (const o of B.eq) { const F = o !== e && fort(o); if (F && flat(p.location, F) < PLANS[F.t].R + 30) { entrer(p, e, false); hud(p, "§6Pas avant le début du combat", 60); } } }
    if (B.reste <= 0) combattre(); return;
  }
  B.ecoule = (B.ecoule ?? 0) + 1;
  for (const e of B.eq) { const F = fort(e); if (e.out || !F || F.hp <= 0) continue; const n = B.zones.filter((/** @type {any} */ z) => z.e === e.c).length; quiet(() => intendance(F, B)); quiet(() => tenirCartes(B, e, F)); quiet(() => tenirSalve(F, B)); quiet(() => intrus(F, e, B.ecoule)); if (B.vague) quiet(() => tenirVagues(B, F, dim)); else if ((B.ecoule + e.c * 23) % 230 === 120) quiet(() => { if (livrer(F, B)) balises(); }); crediter(F, (0.8 + n * 0.35) * (B.regle === "riche" ? 3 : 1) * (1 + retard(F) * 0.7) * (B.ecoule < (e.elan ?? 0) ? 2 : 1)); if (e.ia) quiet(() => penser(e, B)); }
  if (B.regle) quiet(() => tenirEclair(B, dim, fantome)); if (!B.vague && TYPES[B.opts.type] === "tour") paliers(B, dim);
  if (B.prime && B.ecoule > B.primeFin) B.prime = 0; if (B.orage && Date.now() > B.orage) { B.orage = 0; quiet(() => dim.setWeather(WeatherType.Clear)); }
  if (B.opts.ev && !antenne && B.ecoule >= B.ev) { B.ev = B.ecoule + 130 + Math.round(Math.random() * 70); quiet(() => evenement(B, dim)); }
  if (minutes(B) && !antenne) {
    if (B.reste === 120 && minutes(B) >= 10) { B.subite = true; for (const e of B.eq) { const F = fort(e); if (F && !e.out) remplir(F, 0.6); } tous((p) => { titre(p, "§l§4MORT SUBITE", "§7munitions doublées, blindages affaiblis, plus de réparation du réacteur", 90); own(p, "alarme_combat", 0.9); }); }
    if ([600, 300, 60, 30].includes(B.reste)) tous((p) => { hud(p, `§6Encore ${B.reste >= 60 ? B.reste / 60 + " minute" + (B.reste > 60 ? "s" : "") : B.reste + " secondes"}`, 60); own(p, "corne", 0.5); });
    if (B.reste <= 0) { const l = B.eq.filter((/** @type {any} */ e) => !e.out).sort((/** @type {any} */ a, /** @type {any} */ b) => sante(fort(b)) - sante(fort(a))); finir(l.length > 1 && Math.abs(sante(fort(l[0])) - sante(fort(l[1]))) < 0.005 ? undefined : l[0], "temps écoulé"); }
  }
}, 20);
 /** Les missiles gagnent en profondeur ; une ogive lourde tombe au centre */
function paliers(B, dim) {
  const [a, b] = B.seuils; if (B.ecoule === a || B.ecoule === b) { const n = B.ecoule === a ? 2 : 3; tous((p) => { titre(p, `§l§6PALIER ${n}`, `§7les missiles percent maintenant ${n === 2 ? "huit" : "les douze"} étages`, 80); own(p, "corne", 0.7); }); }
  if (B.opts.ev && B.ecoule > 200 && B.ecoule % 300 === 240) quiet(() => { if (poserOgive(B)) balises(); }); void dim;
}
const PIECES = [[(l) => l.y > -4, "à la trappe d'entrée"], [(l) => l.y > -10, "au niveau haut"], [(l) => l.z < -6.5, "dans la salle du réacteur"], [(l) => l.x < -5 && l.z < 4, "dans l'armurerie"], [(l) => l.x > 5 && l.z < 4, "dans le dortoir"], [() => true, "dans la salle de contrôle"]];
/** Un ennemi sous terre : la base donne sa position à toute l'équipe */
function intrus(F, e, now) {
  for (const p of joueurs()) {
    if (p.dimension.id !== F.d || lies(p.id, F.o) !== false || absent(p) || !intrusDe(F.o, p) || p.location.y > F.y - 1 || flat(p.location, F) > PLANS[F.t].R) continue;
    const ou = tour(F) ? (/** @type {number} */ i) => (i < 0 ? "à la surface" : `étage ${i + 1}, ${nomEtage(F, i).toLowerCase()}`) : undefined, lieu = ou ? ou(etageDe(F, local(F, p.location).y)) : PIECES.find(([f]) => /** @type {any} */ (f)(local(F, p.location)))?.[1], neuf_ = now > (e.alerte ?? 0); if (now < (e.redit ?? 0)) return;
    e.redit = now + 7; e.alerte = now + 30; for (const a of de(e)) { if (absent(a) && lieu === PIECES[2][1]) quiet(() => own(a, "bip")); hud(a, `§4§lINTRUS §r§c${lieu}`, 60); own(a, "alerte_critique", neuf_ ? 0.9 : 0.35); } return;
  }
}
/** Interceptions et éliminations rapportent des crédits */
export function gain(o, n) { if (jeu.b?.regle === "riche") n *= 3; const B = jeu.b; if (B?.phase !== "combat") return 0; const e = equipeDe(o), F = e && fort(e); if (!F) return 0; crediter(F, n); return n; }
world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
  const B = jeu.b; if (!B || deadEntity.typeId !== "minecraft:player") return; const p = /** @type {any} */ (deadEntity), k = /** @type {any} */ (damageSource?.damagingEntity), e = equipeDe(p.id); if (!e) return;
  quiet(() => { stat(p).d++; if (k?.typeId === "minecraft:player" && k.id !== p.id && lies(k.id, p.id) === false) { stat(k).k++; gain(k.id, 8); own(k, "elimine"); hud(k, `§a${p.name} éliminé §8(+8 crédits)`, 40); } });
});
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => quiet(() => { if (!p.isValid) return; const e = equipeDe(p.id); if (e?.out) voirFin(p, e); else if (e && jeu.b.opts.survie && !absent(p)) { if (p.getGameMode() !== GameMode.Survival) p.setGameMode(GameMode.Survival); } else if (!e) rendre(p); }), 50);
  const B = jeu.b; if (!B) return;
  const e = equipeDe(p.id);
  if (!e) { if (initialSpawn) system.runTimeout(() => quiet(() => { p.sendMessage("§6[BATAILLE] §7Une bataille est en cours. Manuel ou émetteur en main, puis « Bataille entre bases » pour la rejoindre."); if (B.opts.equip && !countAmmo(p, RADIO)) giveKit(p, [[RADIO, 1]]); }), 60); return; }
  system.runTimeout(() => { if (jeu.b === B && p.isValid && (B.phase === "prep" || B.phase === "combat")) { if (initialSpawn) balises(); else { entrer(p, e, false); if (B.phase === "combat") hud(p, "§7De retour à la base §8- émetteur : tenue et soutiens", 70); } } }, initialSpawn ? 60 : 4);
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== RADIO || system.currentTick < state(p).menu) return; own(p, "clic");
  (jeu.b ? enCours(p) : maBase(p) ? soutienMenu(p) : batailleMenu(p)).catch(() => { state(p).menu = 0; });
});
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && ((entity.typeId === "arsenal:relais" && !jeu.b) || (entity.typeId === "arsenal:largage" && caisse?.e?.id !== entity.id))) entity.remove(); }), 8));
system.runTimeout(() => {
  const B = quiet(() => JSON.parse(String(world.getDynamicProperty(STORE) ?? "null"))); if (!B) return; B.seuils ??= [300, 720]; B.st ??= {}; jeu.b = B; if (B.phase === "fin") { ranger(); return; }
  B.eq.forEach((/** @type {any} */ e, /** @type {number} */ i) => { const F = fort(e); if (F) zone("bat_" + i, world.getDimension(B.d), F.x, F.z, PLANS[F.t].R + 4); }); zone("bat_c", world.getDimension(B.d), B.c.x, B.c.z, 40); if (B.phase === "cine" && B.final) B.final.ph = 2; else if (B.phase === "cine") B.phase = "combat"; reprendreFrappe(); // le monde a été rouvert en pleine bataille
}, 8);
