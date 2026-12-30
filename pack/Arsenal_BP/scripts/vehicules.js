import { rayBloc } from "./rayons.js";
import { depart, hauteurMarche, rouler, stick, voler } from "./conduite.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, InputMode, ItemStack } from "@minecraft/server";
import { ActionFormData, MENU } from "./ecrans.js";
import { add, ask, countAmmo, creative, explode, fx, gens, giveItem, hud, hurt, illimite, len, mul, norm, own, quiet, rnd, roquetteDe, shake, sound, state, sub, takeAmmo, tirDe, live, opt, report } from "./main.js";
import { addFlying, remove } from "./missiles.js";
import { friend } from "./radar.js";
import { shed } from "./epaves.js";
import { absent } from "./corps.js";
import { droit } from "./frontieres.js";
const boucle = boucles("vehicules");

// ===================== VÉHICULES PILOTABLES =====================
// Le script pousse le véhicule à chaque battement, avec du poids, de l'élan et de la glisse. Dans « Mes options », la conduite simple rend la main au jeu
// (comme un cheval, comme un ghast). Tout ce qui dure est écrit sur l'entité elle-même.
/** vmax : valeur du composant de déplacement ; arme : d'où part le tir (droite, haut, avant) et sa balle ; conso : réservoirs par battement à fond */
export const VEH = /** @type {Record<string, any>} */ ({
  "arsenal:veh_jeep": { cle: "jeep", pv: 170, blindage: 0.62, vmax: 0.36, monte: 0.035, conso: 0.0104, regard: 1.5, arme: { h: 2.65, a: -1.7, bout: 3.3, g: { dmg: 9, range: 160, speed: 34, spread: 0.7, bloom: 0, pj: 0.5, snd: "lourd", bass: "basse_lourd", rec: 0, side: 0, shake: 0.05 } } },
  "arsenal:veh_helico": { cle: "helico", air: true, pv: 220, blindage: 0.62, vmax: 0.085, monte: 0.03, conso: 0.0167, regard: 2, roquettes: 12, arme: { h: 0.5, a: 4.5, bout: 1.8, g: { dmg: 8, range: 180, speed: 36, spread: 0.9, bloom: 0, pj: 0.45, snd: "lourd", bass: "basse_leger", rec: 0, side: 0, shake: 0.05 } } },
  // la vedette flotte et porte un 12,7 à l'avant ; le bulldozer n'a pas d'arme, son tir lève et baisse la lame
  "arsenal:veh_vedette": { cle: "vedette", eau: true, nez: 5, pv: 210, blindage: 0.7, vmax: 0, monte: 0.03, conso: 0.0125, regard: 1.5, arme: { h: 2.18, a: 2.68, bout: 3.2, g: { dmg: 12, range: 190, speed: 38, spread: 0.65, bloom: 0, pj: 0.55, snd: "lourd", bass: "basse_lourd", rec: 0, side: 0, shake: 0.06 } } },
  "arsenal:veh_bulldozer": { cle: "bulldozer", lame: true, nez: 4, pv: 420, blindage: 0.4, vmax: 0.12, monte: 0.03, conso: 0.0125, regard: 1.5 },
});
const nomDe = (t) => (/jeep/.test(t) ? "Jeep" : /vedette/.test(t) ? (EN ? "Assault boat" : "Vedette") : /bulldozer/.test(t) ? "Bulldozer" : (EN ? "Helicopter" : "Hélicoptère"));
const MITRAILLE = 0, ROQUETTES = 1, RAFALE = 8;
/** Une fiche par véhicule chargé : o propriétaire, pv, ca carburant de 0 à 100, ro roquettes, pe peinture @type {Map<string, any>} */
const parc = new Map();
/** Le véhicule où chacun est assis @type {Map<string, any>} */
const assis = new Map();
export const vehiculeDe = (p) => assis.get(p.id);
const lire = (e) => quiet(() => JSON.parse(String(e.getDynamicProperty("arsenal:veh") ?? "{}"))) ?? {};
const garder = (v) => quiet(() => v.e.setDynamicProperty("arsenal:veh", JSON.stringify({ o: v.o, on: v.on, pv: Math.round(v.pv), ca: Math.round(v.ca * 10) / 10, ro: v.ro, pe: v.pe })));
export function fiche(e) {
  let v = parc.get(e.id); if (v) return v; const V = VEH[e.typeId]; if (!V) return undefined; const d = lire(e);
  v = { e, V, o: d.o, on: d.on, pv: d.pv ?? V.pv, ca: d.ca ?? 60, ro: d.ro ?? V.roquettes ?? 0, pe: d.pe ?? 0, gaz: 0, regime: 0, ch: 0, arme: MITRAILLE, rafale: 0, k: 0, yaw: quiet(() => e.getRotation().y) ?? 0, vit: 0, pos: { ...e.location }, p: {}, occ: new Set(), son: 0 };
  parc.set(e.id, v); mettre(v, "peau", v.pe); return v;
}
/** Une propriété n'est envoyée que si elle change */
const mettre = (v, k, n) => { n = Math.round(n); if (v.p[k] === n) return; v.p[k] = n; quiet(() => v.e.setProperty("arsenal:" + k, n)); };
const passagers = (v) => quiet(() => v.e.getComponent("minecraft:rideable")?.getRiders()) ?? [];
const angle = (a) => ((((a % 360) + 540) % 360) - 180);
const devant = (yaw) => ({ x: -Math.sin((yaw * Math.PI) / 180), y: 0, z: Math.cos((yaw * Math.PI) / 180) });
const dessous = (v, d) => quiet(() => rayBloc(v.e.dimension, add(v.e.location, { x: 0, y: 0.3, z: 0 }), { x: 0, y: -1, z: 0 }, { maxDistance: d, includePassableBlocks: false, includeLiquidBlocks: true }));
const permis = (v, p) => !v.o || friend(v.o, p.id);

// ---------- poser, ranger
export function poser(p, type, d = undefined) {
  const dim = p.dimension, eye = p.getHeadLocation(), h = quiet(() => rayBloc(dim, eye, p.getViewDirection(), { maxDistance: VEH[type].eau ? 14 : 8, includePassableBlocks: false, includeLiquidBlocks: !!VEH[type].eau })), V = VEH[type]; if (!h) { hud(p, V.eau ? (EN ? "§6Aim at the water, a few steps away" : "§6Vise l'eau, à quelques pas") : (EN ? "§6Aim at the ground, a few steps away" : "§6Vise le sol, à quelques pas"), 50); return undefined; }
  if (V.eau && !/water/.test(h.block.typeId)) { hud(p, EN ? "§6It goes in the water" : "§6Elle se met à l'eau", 50); own(p, "etabli_erreur", 0.6); return undefined; }
  if (V.eau) { // à la surface, et assez loin du bord pour que la coque passe
    const b = h.block.location; let y = b.y; while (y < b.y + 12 && /water/.test(quiet(() => dim.getBlock({ x: b.x, y: y + 1, z: b.z })?.typeId) ?? "")) y++; for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) for (const k of [0, 1]) { const q = quiet(() => dim.getBlock({ x: b.x + x, y: y + k, z: b.z + z })); if (q && !q.isAir && !q.isLiquid && !/lily|seagrass|kelp/.test(q.typeId)) { hud(p, EN ? "§6Too close to the bank: aim a little further out" : "§6Trop près du bord : vise un peu plus loin", 60); own(p, "etabli_erreur", 0.6); return undefined; } }
    return installer(p, type, dim, { x: b.x + 0.5, y: y + 0.48, z: b.z + 0.5 }, d);
  }
  // le sol peut être inégal : on se pose sur le point le plus haut de l'emprise, à deux blocs près
  const b = h.block.location, r = V.air || V.eau ? 2 : 1, haut = V.air ? 3 : 2, y0 = b.y + 1; let y = y0;
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const q = quiet(() => rayBloc(dim, { x: b.x + x + 0.5, y: y0 + 2.9, z: b.z + z + 0.5 }, { x: 0, y: -1, z: 0 }, { maxDistance: 5, includePassableBlocks: false, includeLiquidBlocks: true })); if (q) y = Math.max(y, q.block.location.y + 1); }
  const at = { x: b.x + 0.5, y, z: b.z + 0.5 }; let plein_ = y > y0 + 2;
  for (let x = -r; x <= r && !plein_; x++) for (let z = -r; z <= r; z++) if (quiet(() => rayBloc(dim, { x: b.x + x + 0.5, y: y + 0.05, z: b.z + z + 0.5 }, { x: 0, y: 1, z: 0 }, { maxDistance: haut, includePassableBlocks: false }))) { plein_ = true; break; }
  if (plein_) { hud(p, EN ? "§6Not enough room here" : "§6Pas assez de place ici", 50); own(p, "etabli_erreur", 0.6); return undefined; }
  return installer(p, type, dim, at, d);
}
function installer(p, type, dim, at, d) {
  const e = quiet(() => dim.spawnEntity(type, at)); if (!e) return undefined; const yaw = p.getRotation().y; quiet(() => e.setRotation({ x: 0, y: yaw }));
  quiet(() => e.setDynamicProperty("arsenal:veh", JSON.stringify({ ca: 60, ...d, o: p.id, on: p.name }))); const v = fiche(e); if (v) { v.yaw = yaw; garder(v); }
  sound(dim, "deploiement", at, 1, 1.2); for (let i = 0; i < 10; i++) fx(dim, "gerbe_terre", add(at, { x: rnd(1.6), y: 0.1, z: rnd(1.6) }));
  hud(p, EN ? "§fClick it to get in. §7Sneak + click: garage" : "§fClique dessus pour monter. §7Accroupi + clic : garage", 90); return v;
}
world.afterEvents.itemUse.subscribe(({ source: p, itemStack: it }) => {
  const t = it.typeId.replace("arsenal:", "arsenal:veh_"); if (!VEH[t] || system.currentTick < state(p).menu || assis.has(p.id) || absent(p)) return; const d = quiet(() => JSON.parse(String(it.getDynamicProperty("arsenal:veh") ?? "{}"))) ?? {};
  if (!poser(p, t, d)) return; if (!creative(p)) quiet(() => { const c = p.getComponent("minecraft:inventory").container; if (c.getItem(p.selectedSlotIndex)?.typeId === it.typeId) c.setItem(p.selectedSlotIndex, undefined); });
});
function ranger(p, v) {
  if (passagers(v).length) { hud(p, EN ? "§6Someone is inside" : "§6Quelqu'un est dedans", 40); return; } if (!v.e.isValid) return; const it = new ItemStack("arsenal:" + v.V.cle, 1); it.setDynamicProperty("arsenal:veh", JSON.stringify({ pv: Math.round(v.pv), ca: Math.round(v.ca), ro: v.ro, pe: v.pe }));
  it.setLore([(EN ? `§r§7Condition ${Math.round((v.pv / v.V.pv) * 100)} %, fuel ${Math.round(v.ca)} %` : `§r§7État ${Math.round((v.pv / v.V.pv) * 100)} %, carburant ${Math.round(v.ca)} %`)]);
  const c = quiet(() => p.getComponent("minecraft:inventory")?.container); if (!c?.emptySlotsCount) { hud(p, EN ? "§6Your inventory is full" : "§6Ton inventaire est plein", 40); return; } oublier(v); quiet(() => v.e.remove()); c.addItem(it); own(p, "equiper");
}
function oublier(v) { parc.delete(v.e.id); if (v.m) { v.m.done = true; remove(v.m); v.m = undefined; } for (const [id, q] of assis) if (q === v) { assis.delete(id); { const o = gens().find((g) => g.id === id); if (o) rendre(o); } /** @type {any} */ const s = quiet(() => state({ id })); if (s) s.veh = undefined; } }
export function reparerVehicule(v, n) { v.pv = Math.min(v.V.pv, v.pv + n); garder(v); }
const PEINT = () => (EN ? ["Forest", "Desert", "Arctic", "Night"] : ["Forêt", "Désert", "Arctique", "Nuit"]);
/** Un point sur l'état : ce qui manque, et le geste qui le règle */
async function garage(p, v) {
  const again = () => (v.e.isValid ? garage(p, v) : undefined), pc = Math.round((v.pv / v.V.pv) * 100), f = new ActionFormData().title("§l" + nomDe(v.e.typeId)).body([v.V.roquettes ? (EN ? `§7Rockets §f${v.ro}/${v.V.roquettes}` : `§7Roquettes §f${v.ro}/${v.V.roquettes}`) : "", v.on && v.o !== p.id ? (EN ? `§8Belongs to ${v.on}` : `§8Appartient à ${v.on}`) : ""].filter(Boolean).join("\n")), acts = [];
  const L = illimite(p), put = (t, d, i, fn) => { f.button(`${t}\n§r§8${d}`, i.includes("/") ? i : MENU + i); acts.push(fn); }; f.jauge(`${EN ? "§fCondition" : "§fÉtat"}  §7${pc} %`, pc / 100); f.jauge(`${EN ? "§fFuel" : "§fCarburant"}  §7${Math.round(v.ca)} %`, v.ca / 100, v.ca > 22 ? "b" : "r"); acts.push(() => { reparer(p, v); return again(); }, () => { plein(p, v); return again(); });
  if (v.ca < 99) put(EN ? "Refuel" : "Faire le plein", L ? (EN ? "free" : "gratuit") : (EN ? `1 fuel can = 25 %, you have ${countAmmo(p, "arsenal:carburant")}` : `1 carburant = 25 %, tu en as ${countAmmo(p, "arsenal:carburant")}`), "textures/items/arsenal/carburant", () => { plein(p, v); return again(); });
  if (pc < 100) put(EN ? "Repair" : "Réparer", L ? (EN ? "free" : "gratuit") : (EN ? `1 weapon part = 10 %, you have ${countAmmo(p, "arsenal:piece")}` : `1 pièce d'arme = 10 %, tu en as ${countAmmo(p, "arsenal:piece")}`), "textures/items/arsenal/outil", () => { reparer(p, v); return again(); });
  put(EN ? "Paint" : "Peinture", PEINT()[v.pe], `textures/items/arsenal/peau/${v.V.cle}_${v.pe}`, async () => { const g = new ActionFormData().title(EN ? "Paint" : "Peinture").body(""); for (const [i, n] of PEINT().entries()) g.button(v.pe === i ? `${n}\n§r§2${EN ? "current" : "actuelle"}` : n, `textures/items/arsenal/peau/${v.V.cle}_${i}`); g.button(EN ? "Back" : "Retour", "textures/ui/arrow_left"); const i = await ask(p, g); if (i !== undefined && i < 4 && v.e.isValid) { v.pe = i; mettre(v, "peau", i); garder(v); sound(v.e.dimension, "etabli_poser", v.e.location, 1); } return i === undefined ? undefined : again(); });
  put(EN ? "Pack away" : "Ranger", EN ? "back into your inventory" : "le remettre dans l'inventaire", "sortir", () => ranger(p, v));
  const i = await ask(p, f); if (i !== undefined && v.e.isValid) return acts[i]?.();
}
function plein(p, v) { const besoin = Math.ceil((100 - v.ca) / 25); if (besoin <= 0) { hud(p, EN ? "§aThe tank is full" : "§aLe réservoir est plein", 40); return; } const n = illimite(p) ? besoin : takeAmmo(p, "arsenal:carburant", besoin); if (!n) { hud(p, EN ? "§6No fuel on you" : "§6Pas de carburant sur toi", 40); own(p, "etabli_erreur", 0.6); return; } v.ca = Math.min(100, v.ca + n * 25); garder(v); sound(v.e.dimension, "remplir", v.e.location, 1.2); hud(p, EN ? `§fFuel §a${Math.round(v.ca)} %` : `§fCarburant §a${Math.round(v.ca)} %`, 40); }
function reparer(p, v) { const besoin = Math.ceil((1 - v.pv / v.V.pv) * 10); if (besoin <= 0) { hud(p, EN ? "§aAlready like new" : "§aDéjà comme neuf", 40); return; } const n = illimite(p) ? besoin : takeAmmo(p, "arsenal:piece", besoin); if (!n) { hud(p, EN ? "§6No weapon parts on you" : "§6Pas de pièces d'arme sur toi", 40); own(p, "etabli_erreur", 0.6); return; } v.pv = Math.min(v.V.pv, v.pv + (n * v.V.pv) / 10); garder(v); sound(v.e.dimension, "etabli_visser", v.e.location, 1.2); hud(p, EN ? `§fCondition §a${Math.round((v.pv / v.V.pv) * 100)} %` : `§fÉtat §a${Math.round((v.pv / v.V.pv) * 100)} %`, 40); }
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => {
  const { player: p, target: e, itemStack: it } = ev; if (!VEH[e.typeId]) return; const v = parc.get(e.id), id = it?.typeId;
  if (v && !permis(v, p)) { ev.cancel = true; system.run(() => { hud(p, EN ? `§cLocked: belongs to ${v.on ?? "?"}` : `§cVerrouillé : appartient à ${v.on ?? "?"}`, 40); own(p, "clic"); }); return; }
  if (!p.isSneaking && id !== "arsenal:carburant" && id !== "arsenal:outil") return; ev.cancel = true;
  system.run(() => { const w = quiet(() => fiche(e)); if (!w || system.currentTick < state(p).menu) return; if (id === "arsenal:carburant") plein(p, w); else if (id === "arsenal:outil") reparer(p, w); else { own(p, "clic"); garage(p, w).catch(() => { state(p).menu = 0; }); } });
});
// au volant, un clic tire : il ne casse pas le bloc devant soi
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (assis.get(ev.player.id)?.pilote === ev.player.id) ev.cancel = true; });
/** LB et RB, ou la molette : la case tenue ne bouge pas. RB tire à la manette ; LB, ou la molette, change d'arme ou klaxonne */
world.afterEvents.playerHotbarSelectedSlotChange.subscribe(({ player: p, newSlotSelected: n }) => {
  const v = assis.get(p.id); if (!v || v.pilote !== p.id) return; const i = mains.get(p.id); if (i === undefined) { if (v.V.roquettes) changer(p, v); return; } if (n === i) return; p.selectedSlotIndex = i;
  const droite = ((n - i + 13) % 9) - 4 > 0; if (manette(p) && droite) { const s = /** @type {any} */ (state(p)); if (s.veh) s.veh.clic = true; return; } if (v.V.roquettes) changer(p, v); else if (system.currentTick > (v.klax ?? 0)) { v.klax = system.currentTick + 16; sound(v.e.dimension, "klaxon", v.e.location, 1.2, 1.15); }
});
function changer(p, v) { v.arme = v.arme ? MITRAILLE : ROQUETTES; v.rafale = 0; own(p, "armer", 0.7); v.dit = 0; }

// ---------- les commandes en main
// Le jeu ne dit pas à un addon si une gâchette est enfoncée. Celle de gauche se lit quand même : on tient un objet qui s'utilise longtemps. L'objet
// qui était là part dans une case libre, et revient à la descente. Sans case libre, on pilote avec le saut et le regard.
const CMD = "arsenal:commandes", sac = (p) => quiet(() => p.getComponent("minecraft:inventory")?.container);
/** Case tenue par chaque pilote @type {Map<string, number>} */
const mains = new Map();
/** Gâchette gauche enfoncée @type {Set<string>} */
const gauche = new Set();
const manette = (p) => quiet(() => p.inputInfo.lastInputModeUsed) === InputMode.Gamepad;
function prendre(p) {
  const c = sac(p); if (!c) return false; const i = p.selectedSlotIndex; let j = -1; if (c.getItem(i)) { for (let k = 35; k >= 0; k--) if (k !== i && !c.getItem(k)) { j = k; break; } if (j < 0) return false; if (!quiet(() => { c.moveItem(i, j, c); return true; })) return false; }
  const it = new ItemStack(CMD, 1); quiet(() => { it.keepOnDeath = true; }); c.setItem(i, it); mains.set(p.id, i); quiet(() => p.setDynamicProperty("arsenal:main", `${i},${j}`)); return true;
}
function rendre(p) {
  mains.delete(p.id); gauche.delete(p.id); const c = sac(p), d = quiet(() => p.getDynamicProperty("arsenal:main")); if (!c) return; for (let k = 0; k < c.size; k++) if (c.getItem(k)?.typeId === CMD) c.setItem(k, undefined);
  if (d === undefined) return; const [i, j] = String(d).split(",").map(Number); if (j >= 0 && c.getItem(j) && !c.getItem(i)) quiet(() => c.moveItem(j, i, c)); quiet(() => p.setDynamicProperty("arsenal:main", undefined));
}
world.afterEvents.playerSpawn.subscribe(({ player }) => system.runTimeout(() => quiet(() => { if (player.isValid && !assis.has(player.id)) rendre(player); }), 10));
// filet de sécurité : plus de véhicule, plus de commandes (mort au volant, véhicule déchargé)
system.runInterval(() => { if (mains.size) for (const p of gens()) if (mains.has(p.id)) quiet(() => { if (!assis.has(p.id)) return rendre(p); const c = sac(p), i = mains.get(p.id) ?? 0; let n = 0; for (let k = 0; c && k < c.size; k++) if (c.getItem(k)?.typeId === CMD) { if (k === i) n++; else c.setItem(k, undefined); } if (c && !n && !c.getItem(i)) { const it = new ItemStack(CMD, 1); it.keepOnDeath = true; c.setItem(i, it); } }); }, 10);
world.afterEvents.itemStartUse.subscribe(({ source: p, itemStack }) => { const v = itemStack.typeId === CMD ? assis.get(p.id) : undefined; if (!v || system.currentTick - (v.monteT ?? 0) < 20) return; gauche.add(p.id); v.montT = 0; });
// les commandes ne se jettent pas : lâchées, elles disparaissent et reviennent en main
world.afterEvents.entitySpawn.subscribe(({ entity: e }) => { if (quiet(() => e.typeId) !== "minecraft:item" || quiet(() => e.getComponent("minecraft:item")?.itemStack.typeId) !== CMD) return; quiet(() => e.remove()); });
const lacher = ({ source }) => { gauche.delete(source.id); }; world.afterEvents.itemReleaseUse.subscribe(lacher); world.afterEvents.itemStopUse.subscribe(lacher);
// ---------- vivre
function monter(p, v) {
  assis.set(p.id, v); v.occ.add(p.id); v.rafale = 0; v.arme = MITRAILLE; own(p, "equiper", 0.6); const pil = passagers(v)[0]?.id === p.id; if (pil && !v.o) { v.o = p.id; v.on = p.name; garder(v); }
  if (!pil) { hud(p, EN ? "§fPassenger: your own weapons work from here" : "§fPassager : tes armes fonctionnent d'ici", 70); return; }
  v.conseil = system.currentTick + 170; v.simple = !v.V.eau && !v.V.lame && Number(opt(p, "conduite")) === 1; if (v.V.lame) { v.haute ??= true; mettre(v, "lame", v.haute ? 100 : 0); } v.vx = v.vz = v.vy = v.di = v.tr = v.ta = 0; v.montT = 0; v.monteT = system.currentTick; gauche.delete(p.id); quiet(() => v.e.triggerEvent(v.simple ? "arsenal:simple" : "arsenal:libre")); if (!v.simple && v.vit < 0.5) v.yaw = v.yaw0 = p.getRotation().y; v.c = depart(v.yaw); v.cmd = !v.simple && prendre(p);
}
function descendre(id, v) {
  v.occ.delete(id); assis.delete(id); if (v.e.isValid) garder(v); { const q = gens().find((o) => o.id === id); if (q) rendre(q); else { mains.delete(id); gauche.delete(id); } } const p = gens().find((q) => q.id === id); if (!p) return; const s = /** @type {any} */ (state(p)); s.veh = undefined; s.next = system.currentTick + 6;
  if (v.e.isValid && (!v.V.air || dessous(v, 4))) deposerACote(v, p);
  if (v.V.air && !dessous(v, 5)) { quiet(() => p.addEffect("slow_falling", 200, { showParticles: false })); hud(p, EN ? "§fParachute open" : "§fParachute ouvert", 40); own(p, "souffle", 0.7); }
}
/** Le premier endroit libre autour : gauche, droite, arrière, avant */
function deposerACote(v, p) {
  const f = devant(v.yaw), c = v.e.location, dim = v.e.dimension; for (const [a, b] of [[2.6, 0], [-2.6, 0], [0, -4.6], [0, 4.6], [3.2, -2], [-3.2, -2]]) for (const h of [0, 1, -1, -2]) {
    const x = c.x + f.z * a + f.x * b, z = c.z - f.x * a + f.z * b, y = Math.floor(c.y + 0.1) + h, q = (/** @type {number} */ k) => quiet(() => dim.getBlock({ x, y: y + k, z })), libre = (o) => o && (o.isAir || !quiet(() => rayBloc(dim, { x, y: o.location.y + 0.98, z }, { x: 0, y: -1, z: 0 }, { maxDistance: 1, includePassableBlocks: false })));
    if (libre(q(0)) && libre(q(1)) && !libre(q(-1))) { system.run(() => quiet(() => { if (p.isValid && !assis.has(p.id)) p.teleport({ x, y, z }); })); return; }
  }
}
function viserDe(v, p, W) {
  const yaw = v.yaw, f = devant(yaw), eye = p.getHeadLocation(), d = p.getViewDirection(), base = add(v.e.location, add(mul(f, W.a), { x: 0, y: W.h, z: 0 })), h = quiet(() => rayBloc(v.e.dimension, add(eye, mul(d, 3)), d, { maxDistance: 190, includePassableBlocks: false })), but = h ? add(h.block.location, h.faceLocation) : add(eye, mul(d, 190)), dir = norm(sub(but, base));
  return { base, dir, bouche: add(base, mul(dir, W.bout)) };
}
function armer(v, p, now) {
  const s = /** @type {any} */ (state(p)), V = v.V, W = V.arme, m = (s.veh ??= { v, t: now }), clic = m.clic && now - m.t > 12; m.clic = false; if (m.haut) { m.haut = false; v.montT = now + 34; } if (now < s.menu) { v.rafale = 0; return; } if (V.lame) { if (clic) lever(v, p); return; }
  if (v.arme === ROQUETTES && V.roquettes) {
    if (clic && now >= (v.pret ?? 0)) {
      if (v.ro <= 0) { const n = illimite(p) ? V.roquettes : takeAmmo(p, "arsenal:roquette", V.roquettes); if (n) { v.ro = n; v.pret = now + 90; sound(v.e.dimension, "recharge_lrm", v.e.location, 1); hud(p, EN ? "§6Loading rockets..." : "§6Chargement des roquettes...", 60); garder(v); } else { v.pret = now + 14; own(p, "clic"); hud(p, EN ? "§6No rockets on you" : "§6Pas de roquettes sur toi", 40); } return; }
      const { dir } = viserDe(v, p, { h: 1.2, a: 0, bout: 0 }), f = devant(v.yaw), cote = (v.ro % 2 ? 1 : -1) * 2.05, de = add(v.e.location, { x: -f.z * cote + f.x * 3.2, y: 1.2, z: f.x * cote + f.z * 3.2 }); v.ro--; v.pret = now + 6; roquetteDe(p, de, norm(add(dir, { x: rnd(0.012), y: rnd(0.012), z: rnd(0.012) }))); report(v.e.dimension, de, "roquette", "roquette_loin", 1, 260, p, "basse_lourd"); shake(p, 0.18, 0.2); if (v.ro === 0) garder(v);
    }
    return;
  }
  if (clic) v.rafale = RAFALE; v.ch = Math.max(0, v.ch - 0.9); if (v.brule && v.ch < 35) v.brule = false;
  if (!v.rafale || v.brule || now % 2) return; v.rafale--; v.ch += 5; if (v.ch >= 100) { v.brule = true; v.rafale = 0; hud(p, EN ? "§6Barrel too hot" : "§6Canon trop chaud", 50); sound(v.e.dimension, "vapeur", v.e.location, 0.7); return; }
  const { bouche, dir } = viserDe(v, p, W); v.k = (v.k + 1) % 8; mettre(v, "tir", v.k); tirDe(p, W.g, bouche, dir, [p.id, v.e.id, ...v.occ], v.k % 2 === 0); report(v.e.dimension, bouche, W.g.snd, W.g.snd + "_loin", 0.8, 240, p, W.g.bass); shake(p, 0.05, 0.1);
}
const jauge = (k, n = 8) => { const a = Math.max(0, Math.min(n, Math.ceil(k * n))); return `${k > 0.5 ? "§a" : k > 0.22 ? "§6" : "§c"}${"|".repeat(a)}§8${"|".repeat(n - a)}`; };
/** Les commandes, en deux temps, avec les mots de ce que le joueur a en main */
function conseil(v, p, now) {
  const M = manette(p), un = v.conseil - now > 85; if (!v.simple && !v.cmd && un) return EN ? "§6Free one inventory slot to use the triggers" : "§6Libère une case d'inventaire pour utiliser les gâchettes"; if (v.simple) return v.V.air ? (EN ? "§fJump: climb. Look down: descend. §7Sneak: get out" : "§fSaut : monter. Regarder en bas : descendre. §7S'accroupir : sortir") : (EN ? "§fDrive where you look. §7Sneak: get out" : "§fElle va où tu regardes. §7S'accroupir : sortir");
  if (v.V.air) return M ? (un ? (EN ? "§fRT: climb  LT: descend  Stick: fly and turn" : "§fRT : monter  LT : descendre  Stick : avancer et tourner") : (EN ? "§fRB: fire  LB: change weapon  A held: long climb  B: get out" : "§fRB : tirer  LB : changer d'arme  A maintenu : montée continue  B : sortir")) : (un ? (EN ? "§fSpace: climb  Right click held: descend  Keys: fly and turn" : "§fEspace : monter  Clic droit maintenu : descendre  Touches : avancer et tourner") : (EN ? "§fLeft click: fire  Wheel: change weapon  Shift: get out" : "§fClic gauche : tirer  Molette : changer d'arme  Maj : sortir"));
  if (v.V.eau) return M ? (un ? (EN ? "§fStick: forward, back, turn  LT: brake" : "§fStick : avancer, reculer, tourner  LT : freiner") : (EN ? "§fRT or RB: fire  LB: horn  B: get out" : "§fRT ou RB : tirer  LB : klaxon  B : sortir")) : (un ? (EN ? "§fKeys: forward, back, turn" : "§fTouches : avancer, reculer, tourner") : (EN ? "§fLeft click: fire  Wheel: horn  Shift: get out" : "§fClic gauche : tirer  Molette : klaxon  Maj : sortir"));
  if (v.V.lame) return M ? (EN ? "§fStick: drive, turns on the spot  RT: raise or lower the blade  B: get out" : "§fStick : avancer, tourner sur place  RT : lever ou baisser la lame  B : sortir") : (EN ? "§fKeys: drive, turns on the spot  Left click: raise or lower the blade" : "§fTouches : avancer, tourner sur place  Clic gauche : lever ou baisser la lame");
  return M ? (un ? (EN ? "§fStick: drive, brake, reverse  A held: handbrake" : "§fStick : avancer, freiner, reculer, braquer  A maintenu : frein à main") : (EN ? "§fRT or RB: fire  LT: brake  LB: horn  B: get out" : "§fRT ou RB : tirer  LT : freiner  LB : klaxon  B : sortir")) : (un ? (EN ? "§fKeys: drive, brake, reverse  Space: handbrake" : "§fTouches : avancer, freiner, reculer, braquer  Espace : frein à main") : (EN ? "§fLeft click: fire  Wheel: horn  Shift: get out" : "§fClic gauche : tirer  Molette : klaxon  Maj : sortir"));
}
function tableau(v, p, now, sol) {
  if (now < (v.dit ?? 0)) return; v.dit = now + 8; const V = v.V, vit = `§f${Math.round(Math.abs(v.vit) * 3.6)} km/h`, etat = `${EN ? "§7hull" : "§7état"} ${jauge(v.pv / V.pv)}`, ess = illimite(p) ? "" : `  ${EN ? "§7fuel" : "§7carburant"} ${jauge(v.ca / 100)}`;
  if (v.ca <= 0 && !illimite(p)) return hud(p, EN ? "§cOut of fuel. §7Get out and click with a fuel can" : "§cPanne sèche. §7Descends et clique avec un carburant", 12);
  if (V.air && !v.vol && v.pilote) return hud(p, EN ? `§fEngine start ${v.regime.toFixed(0)} %` : `§fDémarrage ${v.regime.toFixed(0)} %`, 12);
  if (now < (v.conseil ?? 0)) return hud(p, conseil(v, p, now), 12);
  const arme = V.lame ? (v.haute ? (EN ? "  §7blade up" : "  §7lame levée") : (EN ? "  §eblade down" : "  §elame baissée")) : V.roquettes ? (v.arme ? (EN ? `  §eRockets ${v.ro}` : `  §eRoquettes ${v.ro}`) : (EN ? "  §eGun" : "  §eCanon")) : "", alt = V.air ? `  §f${sol === undefined ? "+40" : Math.round(sol)} m` : "", chaud = v.arme === MITRAILLE && v.ch > 30 ? `  §6${EN ? "heat" : "chauffe"} ${Math.round(v.ch)} %` : "";
  hud(p, `${vit}${alt}  ${etat}${ess}${arme}${chaud}`, 12);
}
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
/** Un vrai choc se paie, un frôlement non */
function choc(v, now, seuil) {
  const k = v.c.choc; if (k < seuil || now < (v.chocT ?? 0)) return; v.chocT = now + 14; sound(v.e.dimension, "impact_metal", v.e.location, 1.6, 0.6); for (const p of gens()) if (v.occ.has(p.id)) shake(p, Math.min(0.7, k * 0.7), 0.3, "positional"); blesser(v, (k - seuil) * (v.V.air ? 60 : 34) + 2, true);
}
const appuie = (p) => quiet(() => String(p.inputInfo.getButtonState("Jump")) === "Pressed");
const JEEP = { max: 0.9, arriere: 0.28, accel: 0.028, accelArriere: 0.016, frein: 0.045, libre: 0.011, plein: 0.1, adherence: 0.55, mainAdherence: 0.05 }, GABARIT = { avant: 1.2, haut: 2.2, cote: 0.85 };
const HELICO = { max: 1.05, arriere: 0.4, accel: 0.026, accelArriere: 0.018, frein: 0.034, libre: 0.013, adherence: 0.3 };
const VEDETTE = { max: 1.0, arriere: 0.24, accel: 0.021, accelArriere: 0.012, frein: 0.03, libre: 0.009, plein: 0.22, adherence: 0.16, mainAdherence: 0.03 };
const ENGIN = { max: 0.27, arriere: 0.19, accel: 0.013, accelArriere: 0.011, frein: 0.04, libre: 0.025, plein: 0.02, adherence: 0.9, mainAdherence: 0.9 }, GABARIT_ENGIN = { avant: 1.35, haut: 3.4, cote: 1.1 };
/** Hauteur de la surface de l'eau sous la coque, ou rien */
function surface(dim, x, y, z) { for (let k = Math.floor(y) + 2; k >= Math.floor(y) - 2; k--) { const b = quiet(() => dim.getBlock({ x, y: k, z })); if (!b) return undefined; if (/water/.test(b.typeId) || quiet(() => b.isWaterlogged)) return k + 0.9; if (!b.isAir && !b.isLiquid && k <= Math.floor(y) - 1) return undefined; } return undefined; }
/** La vedette : elle flotte, déjauge avec la vitesse, dérape un peu et penche dans les virages */
function piloterVedette(v, p, mv, marche, now) {
  const e = v.e, dim = e.dimension, pos = e.location, c = v.c ?? (v.ta = v.tr = 0, v.c = depart(v.yaw)), q = p ? stick(mv) : { gaz: 0, virage: 0, cote: false }, eau = surface(dim, pos.x, pos.y, pos.z); if (p) { if (q.gaz > 0) gauche.delete(p.id); else if (gauche.has(p.id)) q.gaz = -1; if (q.cote && Math.abs(c.speed) < 0.2) q.gaz = 0.5; } if (!marche) q.gaz = 0;
  const L = eau === undefined ? { ...VEDETTE, max: 0.06, arriere: 0.06, libre: 0.08 } : { ...VEDETTE, max: VEDETTE.max * (v.pv < v.V.pv * 0.25 ? 0.6 : 1) }; v.di = (v.di ?? 0) + (q.virage - (v.di ?? 0)) * 0.16; if (Math.abs(v.di) < 0.01) v.di = 0; const vi = Math.abs(c.speed), y0 = c.yaw;
  quiet(() => { const w = e.getVelocity(), g = rouler(c, { gaz: q.gaz, virage: v.di * (4.6 - 1.7 * Math.min(1, vi)), main: !!p && appuie(p) }, w, true, () => 0, L), vise = eau === undefined ? -0.3 : borne((eau - 0.42 - pos.y) * 0.25, -0.2, 0.3); e.applyImpulse({ x: g.x, y: vise - w.y * 0.9, z: g.z }); e.setRotation({ x: 0, y: c.yaw }); });
  v.yaw = c.yaw; choc(v, now, 0.4); const k = Math.min(1, vi / VEDETTE.max), f = devant(v.yaw); v.ta += (-(k > 0.12 ? 3.2 + 3.4 * Math.min(1, q.gaz) * (1 - k) : 0) - v.ta) * 0.07; v.tr += (borne(angle(c.yaw - y0) * k * 4.6, -17, 17) - v.tr) * 0.1; v.gaz = Math.min(1, 0.15 + k * 0.85);
  if (eau !== undefined && k > 0.14 && now % 2 === 0) { const y = eau + 0.12, n = k > 0.6 ? 2 : 1; for (const s of [1, -1]) for (let i = 0; i < n; i++) { fx(dim, "eclaboussure", { x: pos.x - f.x * 4.2 + f.z * s * (0.6 + i * 0.5), y, z: pos.z - f.z * 4.2 - f.x * s * (0.6 + i * 0.5) }); if (k > 0.35) fx(dim, "eclaboussure", { x: pos.x + f.x * 1.6 + f.z * s * 1.7, y, z: pos.z + f.z * 1.6 - f.x * s * 1.7 }); } }
}
/** Ce que la lame ne prend pas : le socle, l'obsidienne, tout ce qui contient quelque chose, et ce qui vient du mod */
const DUR = /^arsenal:|bedrock|obsidian|barrier|command|structure|portal|spawner|vault|reinforced|chest|barrel|shulker|furnace|smoker|hopper|dispenser|dropper|beacon|water|lava|^minecraft:air$|anvil|enchanting|brewing|lectern|sign|bed$|banner|jukebox|crafter/, UTILE = /_ore$|ancient_debris|_log$|_wood$|_stem$|planks|raw_\w+_block/;
function lever(v, p) { v.haute = !v.haute; mettre(v, "lame", v.haute ? 100 : 0); sound(v.e.dimension, "servo", v.e.location, 1, 0.7); v.dit = system.currentTick + 30; hud(p, v.haute ? (EN ? "§fBlade up" : "§fLame levée") : (EN ? "§eBlade down: it clears everything ahead" : "§eLame baissée : elle dégage tout devant"), 30); }
/** Un passage de lame : cinq blocs de large, quatre de haut. Minerais et bois tombent au sol, terre et pierre sont évacuées */
function lamer(v, p, f, now) {
  const e = v.e, dim = e.dimension, pos = e.location, y0 = Math.floor(pos.y + 0.3); let n = 0, refus = false; const vus = new Set();
  for (const d of [1.9, 2.8, 3.7]) for (const c of [-2, -1, 0, 1, 2]) { const x = Math.floor(pos.x + f.x * d - f.z * c), z = Math.floor(pos.z + f.z * d + f.x * c), k = x + "," + z; if (vus.has(k)) continue; vus.add(k); if (droit(p, { x, y: y0, z }, dim.id) < 3) { refus = true; continue; }
    for (let y = y0 + 3; y >= y0; y--) { const b = quiet(() => dim.getBlock({ x, y, z })); if (!b || b.isAir || DUR.test(b.typeId)) continue; if (UTILE.test(b.typeId)) quiet(() => dim.runCommand(`setblock ${x} ${y} ${z} air destroy`)); else quiet(() => b.setType("minecraft:air")); if (n++ % 4 === 0) fx(dim, "gerbe_terre", { x: x + 0.5, y: y + 0.4, z: z + 0.5 }); } }
  if (refus && now > (v.dit2 ?? 0)) { v.dit2 = now + 60; v.dit = now + 40; hud(p, EN ? "§6The blade stops at another country's land" : "§6La lame s'arrête aux terres d'un autre pays", 40); }
  if (n && now > (v.brt ?? 0)) { v.brt = now + 9; sound(dim, "raclage", pos, 1, 0.7); shake(p, 0.06, 0.2, "positional"); } return n;
}
/** Le bulldozer : lent, il tourne sur place, et sa lame ouvre la route */
function piloterEngin(v, p, mv, marche, now) {
  const e = v.e, dim = e.dimension, pos = e.location, c = v.c, q = stick(mv), sol = !!quiet(() => e.isOnGround) || COINS.some(([x, z]) => !!quiet(() => rayBloc(dim, { x: pos.x + x, y: pos.y + 0.3, z: pos.z + z }, { x: 0, y: -1, z: 0 }, { maxDistance: 0.4, includePassableBlocks: false }))); if (q.gaz > 0) gauche.delete(p.id); else if (gauche.has(p.id)) q.gaz = -1; if (!marche) q.gaz = q.virage = 0;
  v.di = (v.di ?? 0) + (q.virage - (v.di ?? 0)) * 0.25; if (Math.abs(v.di) < 0.01) v.di = 0; c.yaw = angle(c.yaw + v.di * 2.6); const f0 = devant(c.yaw); if (!v.haute && q.gaz > 0 && now % 2 === 0 && lamer(v, p, f0, now)) v.creuse = now + 8; const L = { ...ENGIN, max: ENGIN.max * (now < (v.creuse ?? 0) ? 0.55 : 1) * (quiet(() => e.isInWater) ? 0.5 : 1) };
  quiet(() => { const g = rouler(c, { gaz: q.gaz, virage: 0, main: false }, e.getVelocity(), sol, (f, s) => (v.haute ? hauteurMarche((a, b, h) => bute(dim, pos.x + f.x * a - f.z * b, pos.y + 0.02 + h, pos.z + f.z * a + f.x * b), s, GABARIT_ENGIN) : 0), L); e.applyImpulse(g); e.setRotation({ x: 0, y: c.yaw }); });
  v.yaw = c.yaw; const w = quiet(() => e.getVelocity()) ?? { y: 0 }; v.ta += (borne((v.pente = (v.pente ?? 0) * 0.8 + borne(w.y, -0.5, 0.5) * 0.2) * -46, -14, 14) - v.ta) * 0.15; v.tr *= 0.9; v.gaz = Math.min(1, 0.25 + Math.abs(q.gaz) * 0.6 + (now < (v.creuse ?? 0) ? 0.15 : 0));
}
const COINS = [[0, 0], [1.1, 1.1], [1.1, -1.1], [-1.1, 1.1], [-1.1, -1.1]];
/** Un bloc sur lequel on bute : ni air, ni eau, ni herbe */
const bute = (dim, x, y, z) => { const b = quiet(() => dim.getBlock({ x, y, z })); if (!b || b.isAir || b.isLiquid) return false; const u = quiet(() => b.above()); if (u && !u.isAir && !u.isLiquid) return true; return !!quiet(() => rayBloc(dim, { x, y: b.location.y + 1.01, z }, { x: 0, y: -1, z: 0 }, { maxDistance: 1, includePassableBlocks: false, includeLiquidBlocks: false })); };
/** L'hélicoptère : le stick avance, recule et tourne ; RT ou A monte, LT descend ; tout lâcher, il reste là */
function piloterHelico(v, p, mv, sol, now) {
  const e = v.e, c = v.c; if (!v.vol) { c.voulu = undefined; c.speed = 0; v.vy = 0; v.ta *= 0.9; v.tr *= 0.9; quiet(() => e.setRotation({ x: 0, y: v.yaw })); return; }
  const au = sol !== undefined && sol < 0.35, q = stick(mv), saut = appuie(p), haut = saut || now < v.montT; if (haut) gauche.delete(p.id); const bas = gauche.has(p.id), panne = v.pv < v.V.pv * 0.25 ? 0.7 : 1;
  v.ry = (v.ry ?? 0) + (q.virage * (au ? 0 : 4.4) - (v.ry ?? 0)) * 0.22; if (Math.abs(v.ry) < 0.02) v.ry = 0; if (au) q.gaz = 0;
  const vise = haut ? 0.42 : bas ? (sol !== undefined && sol < 5 ? -0.18 : -0.42) : 0; v.vy += (vise - v.vy) * 0.16; if (Math.abs(v.vy) < 0.004) v.vy = 0; if (au && !haut) v.vy = Math.min(v.vy, 0);
  quiet(() => { const g = voler(c, { gaz: q.gaz, virage: v.ry }, e.getVelocity(), v.vy, { ...HELICO, max: HELICO.max * panne }); e.applyImpulse(g); e.setRotation({ x: 0, y: c.yaw }); }); v.yaw = c.yaw; choc(v, now, 0.45);
  const k = c.speed / HELICO.max; v.ta += (borne(q.gaz * 13 + k * 9, -14, 22) - v.ta) * 0.1; v.tr += ((v.ry / 4.4) * (10 + 16 * Math.abs(k)) - v.tr) * 0.12; v.di = v.ry / 4.4; v.gaz = Math.min(1, 0.35 + Math.abs(k) * 0.5 + (haut ? 0.3 : 0));
}
/** La jeep : une voiture. Avancer, reculer, braquer ; le frein à main la fait glisser */
function piloterJeep(v, p, mv, marche, now) {
  const e = v.e, dim = e.dimension, pos = e.location, c = v.c, q = stick(mv), main = appuie(p), sol = !!quiet(() => e.isOnGround) || COINS.some(([x, z]) => !!quiet(() => rayBloc(dim, { x: pos.x + x, y: pos.y + 0.3, z: pos.z + z }, { x: 0, y: -1, z: 0 }, { maxDistance: 0.4, includePassableBlocks: false })));
  if (q.gaz > 0) gauche.delete(p.id); else if (gauche.has(p.id)) q.gaz = -1; if (q.cote && Math.abs(c.speed) < 0.14 && !gauche.has(p.id)) q.gaz = 0.6; if (!marche) q.gaz = 0; const eau = quiet(() => e.isInWater) ? 0.35 : 1, L = { ...JEEP, max: JEEP.max * eau * (v.pv < v.V.pv * 0.25 ? 0.7 : 1), libre: main ? 0.026 : JEEP.libre };
  v.di = (v.di ?? 0) + (q.virage - (v.di ?? 0)) * 0.34; if (Math.abs(v.di) < 0.01) v.di = 0; const vi = Math.abs(c.speed), y0 = c.yaw;
  quiet(() => {
    const g = rouler(c, { gaz: q.gaz, virage: v.di * (6 - 2.6 * Math.min(1, vi / JEEP.max)) * (main ? 1.35 : 1), main }, e.getVelocity(), sol, (f, s) => hauteurMarche((a, b, h) => bute(dim, pos.x + f.x * a - f.z * b, pos.y + 0.02 + h, pos.z + f.z * a + f.x * b), s, GABARIT), L);
    e.applyImpulse(g); e.setRotation({ x: 0, y: c.yaw });
  }); v.yaw = c.yaw; choc(v, now, 0.4); const w = quiet(() => e.getVelocity()) ?? { x: 0, y: 0, z: 0 }, f = devant(v.yaw), lat = Math.abs(w.x * f.z - w.z * f.x);
  if (sol && lat > 0.16 && now % 2 === 0) { for (const k of [1, -1]) fx(dim, "gerbe_terre", { x: pos.x - f.x * 1.9 + f.z * k, y: pos.y + 0.1, z: pos.z - f.z * 1.9 - f.x * k }); if (now % 14 === 0) sound(dim, "raclage", pos, 0.5, 1.4); }
  v.tr += (borne(angle(c.yaw - y0) * vi * 1.5, -7, 7) - v.tr) * 0.18; v.ta += (borne((v.pente = (v.pente ?? 0) * 0.8 + borne(w.y, -0.5, 0.5) * 0.2) * -46, -16, 16) - v.ta) * 0.2; v.gaz = Math.min(1, 0.2 + vi);
}
function vivre(v, now) {
  const e = v.e, V = v.V, R = passagers(v), P = R.filter((q) => q?.typeId === "minecraft:player" && q.isValid), p = R[0]?.typeId === "minecraft:player" && R[0].isValid ? R[0] : undefined, dim = e.dimension;
  v.pilote = p?.id; for (const q of P) if (assis.get(q.id) !== v) monter(q, v); for (const id of [...v.occ]) if (!P.some((q) => q.id === id)) descendre(id, v);
  const pos = e.location, d = sub(pos, v.pos); v.pos = { ...pos }; const libre = !v.simple && !!v.pilote && !v.chute, yaw = libre && v.c ? v.yaw : quiet(() => e.getRotation().y) ?? v.yaw, dy = angle(yaw - (v.yaw0 ?? yaw)); v.yaw = v.yaw0 = yaw; const f = devant(yaw), av = len(d) > 6 ? 0 : (d.x * f.x + d.z * f.z) * 20; v.vit += (av - v.vit) * 0.35; v.dy = (v.dy ?? 0) * 0.7 + dy * 0.3;
  if (v.chute) return tomber(v, now); const L = p && illimite(p), marche = !!p && (L || v.ca > 0), mv = p ? quiet(() => p.inputInfo.getMovementVector()) ?? { x: 0, y: 0 } : { x: 0, y: 0 }, pousse = Math.hypot(mv.x, mv.y) > 0.1;
  let sol; if (V.air) { const h = dessous(v, 40); sol = h ? Math.max(0, pos.y - h.block.location.y - 1) : undefined; }
  // moteur
  if (V.air) {
    v.regime = Math.max(0, Math.min(100, v.regime + (marche ? 1.7 : -0.9))); const vol = v.regime >= 85 ? true : v.regime < 60 ? false : !!v.vol; if (vol !== !!v.vol) { v.vol = vol; if (vol) v.conseil = now + 170; if (v.simple) quiet(() => e.triggerEvent(vol ? "arsenal:decolle" : "arsenal:coupe")); }
    if (!v.vol && !(sol !== undefined && sol < 0.4)) quiet(() => { e.clearVelocity(); e.applyImpulse({ x: d.x * 0.6, y: -0.16 - 0.14 * (1 - v.regime / 100), z: d.z * 0.6 }); }); // sans pilote, il se repose tout seul en tournant
    if (v.regime > 45 && now % 5 === 0 && sol !== undefined && sol < 9) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 3; quiet(() => fx(dim, "onde_sol", { x: pos.x + Math.cos(a) * r, y: pos.y - sol + 0.15, z: pos.z + Math.sin(a) * r }, { direction: { x: Math.cos(a), y: 0.05, z: Math.sin(a) } })); }
  } else v.regime = p ? 100 : 0;
  if (V.eau) piloterVedette(v, p, mv, marche, now);
  else if (v.simple || !p) {
    const cible = marche && pousse && (!V.air || v.vol) ? (mv.y < -0.1 ? 0.45 : 1) : marche && V.air && v.vol ? 0.35 : 0; v.gaz += (cible - v.gaz) * (cible > v.gaz ? V.monte : 0.16);
    if (now % 2 === 0) { const w = V.vmax * v.gaz * (!V.air && quiet(() => e.isInWater) ? 0.35 : 1) * (v.pv < V.pv * 0.25 ? 0.7 : 1); if (Math.abs(w - (v.w ?? -1)) > 0.0015) { v.w = w; quiet(() => e.getComponent("minecraft:movement")?.setCurrentValue(w)); if (V.air) quiet(() => { const c = /** @type {any} */ (e.getComponent("minecraft:flying_speed")); if (c) c.value = w; }); } }
    v.ta = V.air ? Math.max(-9, Math.min(14, v.vit * 0.62)) : 0; v.tr = V.air ? Math.max(-20, Math.min(20, v.dy * 4)) : Math.max(-4.5, Math.min(4.5, v.dy * v.vit * 0.12)); v.di = Math.max(-1, Math.min(1, v.dy * 0.22));
  } else if (V.air) piloterHelico(v, p, mv, sol, now); else if (V.lame) piloterEngin(v, p, mv, marche, now); else piloterJeep(v, p, mv, marche, now);
  if (p && !L) { v.ca = Math.max(0, v.ca - V.conso * (0.15 + 0.85 * v.gaz)); if (v.ca === 0 && !v.sec) { v.sec = true; garder(v); } else if (v.ca > 0) v.sec = false; }
  // ce que l'on voit bouger
  if (now % 2 === 0) { mettre(v, "vit", Math.max(-200, Math.min(600, v.vit * 10))); mettre(v, "braq", (v.di ?? 0) * 30); mettre(v, "tang", (v.ta ?? 0) * 10); mettre(v, "rouli", (v.tr ?? 0) * 10); mettre(v, "regime", v.regime); if (p) { const r = p.getRotation(); mettre(v, "tou", Math.max(-120, Math.min(120, angle(r.y - yaw)))); mettre(v, "site", Math.max(V.air ? -10 : -40, Math.min(V.air ? 70 : 14, r.x))); } }
  if (now >= v.son && v.regime > 5) { v.son = now + (V.air ? 96 : 34); const k = Math.min(1, Math.abs(v.vit) / 14); if (V.air) sound(dim, "tu95", pos, 2.4 * Math.min(1, v.regime / 60), 1.35); else sound(dim, "art_moteur", pos, 0.9 + k * 0.7, V.lame ? 0.62 + v.gaz * 0.2 : V.eau ? 1.15 + k * 0.5 : 0.85 + k * 0.45); }
  if (!V.air && !V.eau && Math.abs(v.vit) > 7 && now % 3 === 0) fx(dim, "gerbe_terre", add(pos, { x: -f.x * 2.2 + rnd(0.7), y: 0.1, z: -f.z * 2.2 + rnd(0.7) }));
  if (v.pv < V.pv * 0.3 && now % 7 === 0) { fx(dim, "etincelles", add(pos, { x: rnd(0.8), y: 1.3, z: rnd(0.8) }), { direction: { x: rnd(0.5), y: 1, z: rnd(0.5) } }); if (v.pv < V.pv * 0.15) fx(dim, "epave_feu", add(pos, { x: f.x * 1.4, y: 1.2, z: f.z * 1.4 })); }
  if (p) { if (!V.air && Math.abs(v.vit) > 7) percuter(v, p, f, now); armer(v, p, now); tableau(v, p, now, sol); }
  if (V.air) ciel(v, p); if (now % 200 === 0 && p) garder(v);
}
/** La jeep bouscule ce qu'elle touche à pleine vitesse */
function percuter(v, p, f, now) {
  if (now % 2) return; const at = add(v.e.location, { x: f.x * (v.V.nez ?? 2.8), y: 0.8, z: f.z * (v.V.nez ?? 2.8) });
  for (const q of quiet(() => v.e.dimension.getEntities({ location: at, maxDistance: 2.9, excludeFamilies: ["inanimate", "vehicule_arsenal"] })) ?? []) { if (v.occ.has(q.id) || q.id === v.e.id || Math.hypot(q.location.x - at.x, q.location.z - at.z) > 1.8 || !q.getComponent("minecraft:health") || now < ((v.coup ??= {})[q.id] ?? 0)) continue; v.coup[q.id] = now + 20; hurt(q, Math.abs(v.vit) * 0.8, p, false); quiet(() => q.applyKnockback({ x: f.x * 1.6, z: f.z * 1.6 }, 0.5)); sound(v.e.dimension, "impact_metal", at, 1, 0.7); }
}
/** En l'air, l'hélicoptère est un appareil comme les autres : le radar le voit, la DCA ennemie peut l'abattre */
function ciel(v, p) {
  const haut = v.regime > 60 && !!p && !dessous(v, 3); if (haut && !v.m) {
    const M = { type: v.e.typeId, id: v.e.typeId, n: nomDe(v.e.typeId), speed: 0.8, hp: v.pv, size: 3.2, dca: 0.55, low: true }; v.m = { plane: "helico", habite: true, v: 1, k: 1, M, dim: v.e.dimension, owner: p, oid: v.o ?? p.id, on: p.name, pos: v.pos, from: v.pos, to: v.pos, home: v.pos, dir: devant(v.yaw), vel: { x: 0, y: 0, z: 0 }, rem: 70, phase: "vol", age: 0, hp: v.pv, size: 3.2, chased: {}, known: {}, flares: 0, ecm: false, spot: system.currentTick, entity: v.e, dedans: (id) => v.occ.has(id), pas: () => !!v.m && v.e.isValid, abattu: () => perdre(v) }; addFlying(v.m);
  } else if (!haut && v.m) { remove(v.m); v.m.done = true; v.m = undefined; }
  if (v.m) { const m = v.m; m.vel = sub(v.pos, m.pos); m.pos = { ...v.pos, y: v.pos.y + 1.9 }; m.to = m.pos; m.age++; if (m.hp < v.pv) { blesser(v, v.pv - m.hp, true); } if (v.m) m.hp = v.pv; }
}
function blesser(v, n, direct = false) {
  if (v.chute || !v.e.isValid) return; v.pv -= n * (direct ? 1 : v.V.blindage); v.dit = 0; const now = system.currentTick; if (now > (v.cri ?? 0)) { v.cri = now + 12; for (const p of gens()) if (v.occ.has(p.id)) { shake(p, 0.25, 0.25); own(p, "impact_metal", 0.8, 0.8); } } if (v.pv <= 0) perdre(v);
}
/** Plus de coque : la jeep explose, l'hélicoptère part en vrille et laisse le temps de sauter */
function perdre(v) {
  v.pv = 0; if (!v.V.air || dessous(v, 3)) return exploser(v); if (v.chute) return; v.chute = 1; if (v.m) { v.m.done = true; remove(v.m); v.m = undefined; } quiet(() => v.e.triggerEvent("arsenal:coupe"));
  sound(v.e.dimension, "avion_chute", v.e.location, 5); for (const p of gens()) if (v.occ.has(p.id)) { hud(p, EN ? "§c§lJUMP! §r§fsneak to get out" : "§c§lSAUTE ! §r§faccroupis-toi pour sortir", 60); own(p, "alerte_critique", 0.7); }
}
function tomber(v, now) {
  v.chute++; const a = v.yaw + 17; quiet(() => { v.e.setRotation({ x: 0, y: angle(a) }); v.e.clearVelocity(); v.e.applyImpulse({ x: Math.sin(v.chute * 0.3) * 0.12, y: -Math.min(1.1, 0.1 + v.chute * 0.014), z: Math.cos(v.chute * 0.3) * 0.12 }); });
  mettre(v, "rouli", 260); mettre(v, "tang", 180); mettre(v, "vit", 250); if (now % 2 === 0) { fx(v.e.dimension, "epave_feu", add(v.e.location, { x: rnd(0.8), y: 2.6, z: rnd(0.8) })); fx(v.e.dimension, "etincelles", add(v.e.location, { x: 0, y: 2, z: 0 }), { direction: { x: rnd(1), y: 1, z: rnd(1) } }); } if (dessous(v, 1.6) || v.chute > 400) exploser(v);
}
function exploser(v) {
  if (v.fini) return; v.fini = true; const dim = v.e.dimension, pos = { ...v.e.location, y: v.e.location.y + 1 }, vel = { x: 0, y: 0.4, z: 0 }; oublier(v); quiet(() => v.e.remove());
  explode(dim, pos, { power: 2.4, radius: 6, dmg: 26, fire: true, size: v.V.air ? 2.2 : 1.7, snd: "explosion" }, undefined); fx(dim, "coeur_feu", pos, { taille: 1.6 }); shed(dim, pos, vel, v.V.air ? 12 : 8, 0.6);
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource: s }) => {
  if (!VEH[e.typeId] || !e.isValid) return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const v = fiche(e), q = s?.damagingEntity; if (!v || (q && v.occ.has(q.id))) return;
  if (v.m && String(s?.cause) !== "entityAttack") return; if (q?.typeId === "minecraft:player" && damage < 6 && friend(v.o ?? q.id, q.id)) return; blesser(v, damage);
});
boucle(() => {
  const now = system.currentTick;
  if (now % 6 === 0) for (const p of gens()) { const e = quiet(() => p.getComponent("minecraft:riding")?.entityRidingOn); if (e && VEH[e.typeId]) fiche(e); }
  for (const v of [...parc.values()]) { if (!v.e.isValid) { oublier(v); continue; } const actif = v.pilote || v.occ.size || v.regime > 0 || v.chute || (v.V.air && !v.calme) || (v.V.eau && Math.abs(v.vit) > 0.4); if (!actif && now % 6) continue; vivre(v, now); if (v.V.air && !v.occ.size && v.regime <= 0) { const h = dessous(v, 1.2); v.calme = !!h; } else v.calme = false; }
}, 1);
world.afterEvents.entityLoad.subscribe(({ entity: e }) => { if (VEH[e.typeId]) system.runTimeout(() => quiet(() => { if (e.isValid) { live.add(e.id); fiche(e); } }), 4); });
world.beforeEvents.playerLeave.subscribe(({ player }) => { const v = assis.get(player.id); if (v) { v.occ.delete(player.id); assis.delete(player.id); } });
