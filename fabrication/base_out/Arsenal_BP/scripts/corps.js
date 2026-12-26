import { world, system, GameMode, InputButton, ButtonState } from "@minecraft/server";
import { gens, quiet, own, hud, state, live, len, sub } from "./main.js";
import { jeu } from "./equipes.js";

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
  if (c.e) { live.add(c.e.id); quiet(() => { c.e.setRotation({ x: 0, y: c.rot.y }); c.e.nameTag = `${p.name} §8(aux écrans)`; }); }
  return true;
}
/** Garde le joueur près de ce qu'il regarde, pour que le terrain s'affiche */
export function suivre(p, at, r = 10) {
  const c = out.get(p.id);
  if (c && len(sub(p.location, at)) > r) c.tp = system.currentTick;
  if (c && len(sub(p.location, at)) > r) quiet(() => p.teleport({ x: at.x, y: at.y - 1.6, z: at.z }, { dimension: world.getDimension(c.d), rotation: p.getRotation(), checkForBlocks: false }));
}
export function rentrer(p, why) {
  const c = out.get(p.id);
  if (!c) return;
  out.delete(p.id);
  if (c.e) { live.delete(c.e.id); quiet(() => c.e.remove()); }
  remettre(p, c);
  if (why) hud(p, why, 60);
}
function remettre(p, c) {
  quiet(() => p.teleport(c.loc, { dimension: world.getDimension(c.d), rotation: c.rot, checkForBlocks: false }));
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
    const back = rappel.get(id); if (back) back("§4§lTU ES ATTAQUÉ"); else rentrer(p, "§4§lTU ES ATTAQUÉ");
    own(p, "bip", 1, 0.7);
    system.runTimeout(() => quiet(() => { p.removeEffect("resistance"); p.applyDamage(Math.min(damage, 12), damageSource?.damagingEntity?.isValid ? { cause: damageSource.cause, damagingEntity: damageSource.damagingEntity } : undefined); }), 2);
    return;
  }
});
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (!initialSpawn) return;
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
/** Le joueur appuie-t-il sur la touche s'accroupir, quel que soit son état ? */
export function descend(p) {
  if (quiet(() => p.isSneaking) || quiet(() => p.inputInfo.getButtonState(InputButton.Sneak)) === ButtonState.Pressed || system.currentTick - (appuis.get(p.id) ?? -99) <= 1) return true;
  const c = out.get(p.id), now = system.currentTick, bas = !(c && now - (c.tp ?? -99) < 8) && !!quiet(() => p.isFlying && p.getVelocity().y < -0.12); // juste après un déplacement forcé, la vitesse ne veut rien dire
  const n = bas ? (chutes.get(p.id) ?? 0) + 1 : 0; chutes.set(p.id, n); return n > 2;
}
export const occupe = (p) => { const s = /** @type {any} */ (state(p)); return !!(s.fpv || s.console || s.vue || s.tourelle || s.pilote); };
