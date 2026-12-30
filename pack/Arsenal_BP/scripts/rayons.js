// ===================== RAYONS =====================
// Minecraft coupe « maxDistance » à un nombre entier et le compte en distance de Manhattan : un rayon de 0,8 bloc ne voit rien, et un rayon en
// biais s'arrête trop tôt. Tout ce qui avance de moins d'un bloc par tick traversait donc le sol. On demande plus loin, puis on garde
// seulement ce qui est à la vraie distance. Aucun autre fichier n'appelle directement le rayon du jeu.
const LOIN = 48; // au-delà, un bloc d'écart ne change rien et un rayon plus long coûterait pour rien
const LIQUIDES = ["minecraft:water", "minecraft:flowing_water", "minecraft:lava", "minecraft:flowing_lava"];
const portee = (/** @type {number} */ d) => (d > LOIN ? Math.ceil(d) : Math.ceil(d * 1.75) + 1);
/** @param {import("@minecraft/server").Dimension} dim @param {import("@minecraft/server").Vector3} o @param {import("@minecraft/server").Vector3} d @param {import("@minecraft/server").BlockRaycastOptions} [q] */
export function rayBloc(dim, o, d, q) {
  // le jeu ne voit pas l'eau quand on lui dit d'ignorer ce qui se traverse : on la cherche à part, et on garde le plus proche des deux
  if (q?.includeLiquidBlocks && q.includePassableBlocks === false) {
    const a = rayBloc(dim, o, d, { ...q, includeLiquidBlocks: false }), b = rayBloc(dim, o, d, { ...q, includePassableBlocks: true, includeTypes: LIQUIDES }); if (!a || !b) return a ?? b;
    const loin = (/** @type {import("@minecraft/server").BlockRaycastHit} */ h) => Math.hypot(h.block.location.x + h.faceLocation.x - o.x, h.block.location.y + h.faceLocation.y - o.y, h.block.location.z + h.faceLocation.z - o.z); return loin(b) < loin(a) ? b : a;
  }
  const max = q?.maxDistance; if (max === undefined) return dim.getBlockFromRay(o, d, q);
  const h = dim.getBlockFromRay(o, d, { ...q, maxDistance: portee(max) }); if (!h) return undefined;
  const b = h.block.location, f = h.faceLocation; return Math.hypot(b.x + f.x - o.x, b.y + f.y - o.y, b.z + f.z - o.z) <= max + 0.001 ? h : undefined;
}
/** @param {import("@minecraft/server").Dimension} dim @param {import("@minecraft/server").Vector3} o @param {import("@minecraft/server").Vector3} d @param {import("@minecraft/server").EntityRaycastOptions} [q] */
export function rayEntites(dim, o, d, q) {
  const max = q?.maxDistance; if (max === undefined) return dim.getEntitiesFromRay(o, d, q);
  return dim.getEntitiesFromRay(o, d, { ...q, maxDistance: portee(max) }).filter((h) => h.distance <= max + 0.001);
}
