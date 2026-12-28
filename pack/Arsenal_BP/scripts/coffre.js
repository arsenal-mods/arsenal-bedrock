import { EnchantmentType, ItemStack } from "@minecraft/server";
// ===================== OBJETS DU COFFRE DE PAYS =====================
// Un objet est décrit en texte pour être gardé dans le monde, puis refabriqué. Ce qui ne peut pas l'être à l'identique est refusé :
// mieux vaut un refus qu'une armure sans ses ornements ou une boîte vidée.
const REFUS = /shulker_box|bundle|potion|book|map|banner|shield|crossbow|compass|firework|goat_horn|stew|_bed$|:bed$|skull|_head$|spawn_egg|bucket_of|(cod|salmon|pufferfish|tropical_fish|axolotl|tadpole)_bucket|_(helmet|chestplate|leggings|boots)$/;
/** Sans case multiple, seuls ces objets du jeu n'ont rien de caché */
const SIMPLES = /_(sword|pickaxe|axe|shovel|hoe|spear|minecart|boat|raft)$|:(bow|trident|mace|shears|flint_and_steel|fishing_rod|elytra|brush|totem_of_undying|saddle|spyglass|minecart|bucket|water_bucket|lava_bucket|milk_bucket|powder_snow_bucket|music_disc_\w+|carrot_on_a_stick|warped_fungus_on_a_stick|cake)$/;
/** @param {ItemStack} it @returns {{ t: string, a: number, [k: string]: any } | undefined} */
export function decrire(it) {
  const id = it.typeId; if (!id.startsWith("arsenal:") && REFUS.test(id)) return undefined;
  if (String(it.lockMode ?? "none") !== "none") return undefined;
  if (it.maxAmount <= 1 && !id.startsWith("arsenal:") && !SIMPLES.test(id)) return undefined;
  try {
    /** @type {{ t: string, a: number, [k: string]: any }} */ const d = { t: id, a: it.amount };
    if (it.nameTag) d.n = it.nameTag;
    const l = it.getLore(); if (l?.length) d.l = l;
    if (it.keepOnDeath) d.k = 1;
    const u = it.getComponent("minecraft:durability")?.damage; if (u) d.d = u;
    const e = it.getComponent("minecraft:enchantable")?.getEnchantments() ?? []; if (e.length) d.e = e.map((q) => [q.type.id, q.level]);
    const v = it.getDynamicPropertyIds().map((k) => [k, it.getDynamicProperty(k)]); if (v.length) d.v = v;
    const casse = it.getCanDestroy(), pose = it.getCanPlaceOn(); if (casse.length) d.x = casse; if (pose.length) d.o = pose;
    const r = fabriquer(d, it.amount);
    return it.maxAmount > 1 && !r.isStackableWith(it) ? undefined : d; // deux piles identiques s'empilent : la copie est fidèle
  } catch { return undefined; }
}
/** @param {any} d @param {number} n */
export function fabriquer(d, n) {
  const it = new ItemStack(d.t, n);
  if (d.n) it.nameTag = d.n;
  if (d.l) it.setLore(d.l);
  if (d.k) it.keepOnDeath = true;
  if (d.d) { const c = it.getComponent("minecraft:durability"); if (c) c.damage = d.d; }
  if (d.e) { const c = it.getComponent("minecraft:enchantable"); if (!c) throw new Error("enchantement"); for (const [type, level] of d.e) c.addEnchantment({ type: new EnchantmentType(type), level }); }
  if (d.v) for (const [k, v] of d.v) it.setDynamicProperty(k, v);
  if (d.x) it.setCanDestroy(d.x);
  if (d.o) it.setCanPlaceOn(d.o);
  return it;
}
