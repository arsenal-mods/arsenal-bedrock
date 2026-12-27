import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, CommandPermissionLevel, CustomCommandStatus, GameMode, InputButton, InputPermissionCategory, ButtonState, HudElement, HudVisibility } from "@minecraft/server";
import { gens, quiet, own, hud, state, live, len, sub, monde } from "./main.js";
import { jeu } from "./equipes.js";
const boucle = boucles("corps");

// ===================== QUITTER SON CORPS =====================
// Le jeu n'affiche que le terrain proche du joueur. Pour regarder une caméra lointaine, il est emmené là-bas en spectateur,
// et un opérateur reste à sa place : s'il est touché, le joueur revient aussitôt. Tout est écrit d'avance, pour revenir même après une coupure.
const KEY = "arsenal:corps", TYPE = "arsenal:operateur";
/** @type {Map<string, any>} */
const out = new Map();
export const absent = (p) => out.get(p.id);
/** Où se trouve vraiment le joueur : son corps s'il est parti */
export const corps = (p) => out.get(p.id)?.loc ?? p.location;
export function quitter(p) {
  if (out.has(p.id)) return true;
  const mode = String(quiet(() => p.getGameMode()) ?? "Survival");
  if (mode === GameMode.Spectator) return false;
  const c = { d: p.dimension.id, loc: { ...p.location }, rot: p.getRotation(), mode, e: /** @type {any} */ (undefined) };
  if (!quiet(() => { p.setDynamicProperty(KEY, JSON.stringify({ d: c.d, loc: c.loc, rot: c.rot, mode })); return true; })) return false;
  if (!quiet(() => { p.setGameMode(GameMode.Spectator); return true; })) { quiet(() => p.setDynamicProperty(KEY, undefined)); return false; }
  out.set(p.id, c);
  c.e = quiet(() => p.dimension.spawnEntity(TYPE, c.loc));
  if (c.e) { live.add(c.e.id); quiet(() => { c.e.setRotation({ x: 0, y: c.rot.y }); c.e.nameTag = (EN ? `${p.name} §8(at the screens)` : `${p.name} §8(aux écrans)`); }); }
  return true;
}
/** Garde le joueur près de ce qu'il regarde, pour que le terrain s'affiche */
export function suivre(p, at, r = 10) {
  const c = out.get(p.id), d = r + 3, la = { x: at.x, y: at.y - d < -58 ? at.y + d : at.y - d, z: at.z }; // sous la caméra, jamais dedans : sinon on voit l'intérieur de sa propre tête, en transparence
  if (!c || len(sub(p.location, la)) <= r) return;
  c.tp = system.currentTick;
  quiet(() => p.teleport(la, { dimension: monde(c.d), rotation: p.getRotation(), checkForBlocks: false }));
}
/** @type {Map<string, number>} */
const films = new Map(), CACHES = [HudElement.PaperDoll, HudElement.Crosshair, HudElement.Hotbar, HudElement.Health, HudElement.Armor, HudElement.Hunger, HudElement.ProgressBar, HudElement.HorseHealth, HudElement.StatusEffects, HudElement.AirBubbles, HudElement.ItemText];
/** À appeler à chaque image d'une cinématique : l'affichage du jeu se cache, et revient de lui-même dès qu'elle s'arrête */
export function ecran(p) { if (!films.has(p.id)) quiet(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Hide, CACHES)); films.set(p.id, system.currentTick); }
boucle(() => { const now = system.currentTick; for (const [id, t] of films) if (now - t > 5) { films.delete(id); const p = gens().find((o) => o.id === id); if (p) quiet(() => p.onScreenDisplay.resetHudElementsVisibility()); } }, 4);
export function rentrer(p, why) {
  const c = out.get(p.id);
  if (!c) return;
  out.delete(p.id);
  if (c.e) { live.delete(c.e.id); quiet(() => c.e.remove()); }
  remettre(p, c);
  if (why) hud(p, why, 60);
}
function remettre(p, c) {
  quiet(() => p.teleport(c.loc, { dimension: monde(c.d), rotation: c.rot, checkForBlocks: false }));
  quiet(() => p.setGameMode(c.mode));
  quiet(() => p.addEffect("resistance", 30, { amplifier: 4, showParticles: false })); // le temps que l'image revienne
  quiet(() => p.setDynamicProperty(KEY, undefined));
}
/** Appelé par la caméra ouverte quand le corps est attaqué */
/** @type {Map<string, (why: string) => void>} */
export const rappel = new Map();
world.afterEvents.entityHurt.subscribe(({ hurtEntity, damage, damageSource }) => {
  if (hurtEntity.typeId !== TYPE || jeu.b?.phase === "fin") return;
  for (const [id, c] of out) {
    if (c.e?.id !== hurtEntity.id) continue;
    const p = gens().find((o) => o.id === id);
    if (!p) return;
    const back = rappel.get(id); if (back) back((EN ? "§4§lYOU ARE UNDER ATTACK" : "§4§lTU ES ATTAQUÉ")); else rentrer(p, (EN ? "§4§lYOU ARE UNDER ATTACK" : "§4§lTU ES ATTAQUÉ"));
    own(p, "bip", 1, 0.7);
    system.runTimeout(() => quiet(() => { p.removeEffect("resistance"); p.applyDamage(Math.min(damage, 12), damageSource?.damagingEntity?.isValid ? { cause: damageSource.cause, damagingEntity: damageSource.damagingEntity } : undefined); }), 2);
    return;
  }
});
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (!initialSpawn) return; films.delete(p.id); quiet(() => p.onScreenDisplay.resetHudElementsVisibility());
  const c = quiet(() => JSON.parse(String(p.getDynamicProperty(KEY) ?? "null")));
  if (c) { out.delete(p.id); system.runTimeout(() => { if (p.isValid) remettre(p, c); }, 10); }
});
world.beforeEvents.playerLeave.subscribe(({ player }) => { const c = out.get(player.id); out.delete(player.id); rappel.delete(player.id); if (c?.e) { const e = c.e; system.run(() => quiet(() => e.remove())); } });
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === TYPE && ![...out.values()].some((c) => c.e?.id === entity.id)) entity.remove(); }), 6));
// ===================== SORTIR D'UNE VUE =====================
// Debout, le jeu dit « accroupi ». En vol ou en spectateur, la même touche sert à descendre et il ne le dit plus : on lit donc aussi la touche et la descente.
/** @type {Map<string, number>} */
const appuis = new Map();
/** @type {Map<string, number>} */
const chutes = new Map();
world.afterEvents.playerButtonInput.subscribe(({ player, button, newButtonState }) => { if (button === InputButton.Sneak && newButtonState === ButtonState.Pressed) appuis.set(player.id, system.currentTick); });
world.beforeEvents.playerLeave.subscribe(({ player }) => { appuis.delete(player.id); chutes.delete(player.id); });
/** Veut-il sortir de cette vue ? Quatre façons, chacune suffit : un appui neuf sur s'accroupir, une bascule de l'état accroupi (touche en mode bascule, manette),
 * la descente en vol, ou reculer une demi-seconde quand la vue le permet. V garde la mémoire, t : ticks avant d'écouter */
export function veutSortir(V, p, t = 8, recul = false) {
  const now = system.currentTick, S = (V.sortie ??= { t: now, a: undefined, b: true, r: 0, n: 0 }), a = !!quiet(() => p.isSneaking), b = quiet(() => p.inputInfo.getButtonState(InputButton.Sneak)) === ButtonState.Pressed;
  if (now - S.t < t) { S.a = a; S.b = b; return false; }
  if ((appuis.get(p.id) ?? -99) > S.t + 3 || a !== S.a || (b && !S.b)) return true; S.b = b;
  const c = out.get(p.id), bas = !(c && now - (c.tp ?? -99) < 8) && !!quiet(() => p.isFlying && p.getVelocity().y < -0.12); S.n = bas ? S.n + 1 : 0; if (S.n > 2) return true;
  if (recul) { S.r = (quiet(() => p.inputInfo.getMovementVector())?.y ?? 0) < -0.6 ? S.r + 1 : 0; if (S.r > 11) return true; }
  return false;
}
/** Chaque vue y met de quoi se fermer. Sert à la commande de secours */
export const fermetures = /** @type {((p: any) => void)[]} */ ([]);
/** Rend tout au joueur, quoi qu'il se soit passé : corps, caméra, affichage, commandes */
export function liberer(p, why = (EN ? "§aYou are back in control" : "§aTu as repris la main")) {
  quiet(() => rappel.get(p.id)?.(" ")); for (const f of fermetures) quiet(() => f(p)); if (out.has(p.id)) rentrer(p); nettoyer(p);
  const s = /** @type {any} */ (state(p)); s.console = s.vue = s.tourelle = s.pilote = undefined; s.menu = system.currentTick + 10; s.zoom = -1; hud(p, why, 60);
}
function nettoyer(p) { quiet(() => p.camera.clear()); quiet(() => p.camera.setFov()); quiet(() => p.onScreenDisplay.resetHudElementsVisibility()); quiet(() => { for (const c of [InputPermissionCategory.LateralMovement, InputPermissionCategory.Camera]) p.inputPermissions.setPermissionCategory(c, true); p.setDynamicProperty("arsenal:console", undefined); }); }
/** @type {Map<string, number>} */
const occupes = new Map();
// l'ordre de rendre la caméra peut se perdre pendant un retour lointain : on le répète deux fois après chaque vue
boucle(() => { const now = system.currentTick; for (const p of gens()) { if (occupe(p)) { occupes.set(p.id, now); continue; } const t = occupes.get(p.id); if (t === undefined) continue; if (now - t > 30 || out.has(p.id)) { if (out.has(p.id) && now - t > 60 && !(jeu.b?.phase === "cine")) liberer(p); else if (!out.has(p.id)) occupes.delete(p.id); continue; } if (state(p).menu < now + 5000) nettoyer(p); } }, 10);
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => { reg.registerCommand({ name: "arsenal:quitter", description: "Force your way out of a camera, the radar or a turret / Sortir de force d'une caméra, du radar ou d'une tourelle", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (o) => { const p = /** @type {any} */ (o.sourceEntity); if (p?.typeId === "minecraft:player") system.run(() => liberer(p)); return { status: CustomCommandStatus.Success }; }); });
/** Le joueur appuie-t-il sur la touche s'accroupir, quel que soit son état ? */
export function descend(p) {
  if (quiet(() => p.isSneaking) || quiet(() => p.inputInfo.getButtonState(InputButton.Sneak)) === ButtonState.Pressed || system.currentTick - (appuis.get(p.id) ?? -99) <= 1) return true;
  const c = out.get(p.id), now = system.currentTick, bas = !(c && now - (c.tp ?? -99) < 8) && !!quiet(() => p.isFlying && p.getVelocity().y < -0.12); // juste après un déplacement forcé, la vitesse ne veut rien dire
  const n = bas ? (chutes.get(p.id) ?? 0) + 1 : 0; chutes.set(p.id, n); return n > 2;
}
export const occupe = (p) => { const s = /** @type {any} */ (state(p)); return !!(s.fpv || s.console || s.vue || s.tourelle || s.pilote); };
