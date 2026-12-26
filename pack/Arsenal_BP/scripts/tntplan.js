// ===================== TNT WARS : LES FORTERESSES =====================
// Une forteresse est posée sur un rocher suspendu. z = +8 : le front, tourné vers le centre. Deux niveaux, un pont de tir à ciel ouvert, un toit.
/** Blocs du plan ; « K » et « G » dépendent de l'équipe */
export const LEG = /** @type {Record<string, string>} */ ({ R: "minecraft:stone", r: "minecraft:andesite", u: "minecraft:cobbled_deepslate", D: "minecraft:stone_bricks", C: "minecraft:gray_concrete", c: "minecraft:light_gray_concrete", P: "minecraft:polished_andesite", T: "minecraft:deepslate_tiles", L: "minecraft:sea_lantern", B: "minecraft:iron_bars", Y: "minecraft:yellow_concrete", N: "minecraft:black_concrete", W: "minecraft:spruce_planks", O: "minecraft:obsidian", g: "minecraft:grass_block", m: "minecraft:moss_block", f: "minecraft:azalea_leaves", a: "minecraft:azalea_leaves_flowered", b: "minecraft:deepslate_bricks", d: "minecraft:polished_deepslate", o: "minecraft:waxed_copper", s: "minecraft:smooth_stone_slab", l: "minecraft:lantern", M: "minecraft:amethyst_block", Q: "minecraft:quartz_block" });
/** Équipe : béton, verre teinté, laine */
export const EQUIPE = /** @type {Record<string, string>} */ ({ K: "concrete", V: "stained_glass", w: "wool" });
export const TEINTE = ["white", "blue", "red", "lime", "yellow"];
/** Générateurs, canons, rampe, retour en jeu, en coordonnées de la forteresse */
export const GENES = [[-9, 2, -4], [0, 2, -5], [9, 2, -4]], CANONS = [[-7, 6, 5], [7, 6, 5], [0, 11, -1]], RAMPE = [0, 11, -5], REVEIL = [0, 6, -4];
const bruit = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Rocher : large en haut, déchiqueté en dessous. a, b : demi-axes ; h : profondeur */
function rocher(q, a, b, h) { for (let y = -1; y >= -h; y--) { const s = Math.sqrt(Math.max(0, 1 - Math.pow((-y - 1) / h, 1.35))), A = a * s + 0.4, B = b * s + 0.4; for (let x = -Math.ceil(a) - 1; x <= a + 1; x++) for (let z = -Math.ceil(b) - 1; z <= b + 1; z++) { const n = bruit(Math.floor(x / 2), 0, Math.floor(z / 2)) * 0.5 + bruit(x, 3, z) * 0.2; if ((x / A) ** 2 + (z / B) ** 2 < 1 - n * (y < -1 ? 0.55 : 0.12)) q.set(`${x},${y},${z}`, y === -1 ? (n > 0.42 ? "m" : "g") : y < -h * 0.55 ? (bruit(x, y, z) < 0.8 ? "u" : "R") : bruit(Math.floor(x / 3), y, Math.floor(z / 3)) < 0.34 ? "r" : "R"); } } }
/** @type {any[] | undefined} */
let F_;
/** Plan de la forteresse : [x, y, z, lettre], du bas vers le haut. « H » et « h » : échelles contre les murs de côté */
export function forteresse() {
  if (F_) return F_; const q = /** @type {Map<string, string>} */ (new Map()), s = (x, y, z, c) => (c === "." ? q.delete(`${x},${y},${z}`) : q.set(`${x},${y},${z}`, c)), boite = (x0, x1, y0, y1, z0, z1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) s(x, y, z, typeof c === "function" ? c(x, y, z) : c); };
  rocher(q, 18, 13.5, 16); boite(-13, 13, -1, -1, -8, 8, "b"); boite(-13, 13, 0, 0, -8, 9, (x, _y, z) => (Math.abs(x) === 13 || Math.abs(z) >= 8 ? "d" : (x + z) % 2 ? "D" : "P"));
  // buissons au bord du rocher, cristaux et lueur sous la forteresse
  for (const [k, c] of [...q]) { const [x, y, z] = k.split(",").map(Number); if (y !== -1 || (c !== "g" && c !== "m") || (Math.abs(x) < 15 && Math.abs(z) < 11) || !q.has(`${x + 1},-1,${z}`) || !q.has(`${x - 1},-1,${z}`)) continue; const n = bruit(x, 9, z); if (n < 0.16 && Math.abs(x) > 3) { s(x, 0, z, n < 0.05 ? "a" : "f"); if (n < 0.05) s(x, 1, z, "f"); } }
  for (const [x, z, h] of [[-6, 2, 4], [5, -3, 5], [0, 4, 3], [9, 2, 2], [-10, -2, 2]]) for (let y = 0; y < 26; y++) if (q.has(`${x},${-y},${z}`) && !q.has(`${x},${-y - 1},${z}`)) { for (let k = 1; k <= h; k++) s(x, -y - k, z, k === 1 ? "L" : "V"); if (h > 3) { s(x + 1, -y - 1, z, "V"); s(x, -y - 1, z + 1, "V"); s(x + 1, -y - 2, z, "V"); } break; }
  // murs du bas : pierre taillée, bande de l'équipe, pilastres sombres, meurtrières de verre teinté
  const coin = (x, z) => (Math.abs(x) === 13 && Math.abs(z) === 8), pil = (x, z) => (Math.abs(z) === 8 ? (x + 60) % 6 === 1 || (x + 60) % 6 === 5 : (z + 60) % 6 === 3), mur = (x, y, z) => (coin(x, z) || pil(x, z) ? "d" : y === 5 ? "K" : y === 1 ? "b" : y === 3 && Math.abs(z) === 8 && (x + 60) % 6 === 3 ? "V" : y === 4 ? "P" : bruit(x, y, z) < 0.18 ? "r" : "D");
  for (let y = 1; y <= 5; y++) { for (let x = -13; x <= 13; x++) { s(x, y, -8, mur(x, y, -8)); s(x, y, 8, mur(x, y, 8)); if (y < 5) s(x, y, 7, "b"); } for (let z = -8; z <= 8; z++) for (const x of [-13, 13]) s(x, y, z, mur(x, y, z)); }
  boite(-1, 1, 1, 3, 7, 8, "."); for (const x of [-2, 2]) { boite(x, x, 1, 4, 8, 8, "d"); s(x, 5, 9, "o"); boite(x, x, 1, 4, 9, 9, "K"); } boite(-1, 1, 5, 5, 9, 9, "o"); // la porte, au bout du pont
  for (const x of [-5, 5]) for (let z = -7; z <= 6; z++) for (let y = 1; y <= 4; y++) if (!(y < 4 && z >= 1 && z <= 3)) s(x, y, z, y === 4 ? "d" : y === 1 ? "b" : "c"); // trois pièces
  for (const [x, , z] of GENES) { boite(x - 1, x + 1, 1, 1, z - 1, z + 1, "d"); boite(x - 2, x + 2, 1, 4, z + 3, z + 3, "b"); s(x, 3, z + 3, "V"); for (const a of [-2, 2]) boite(x + a, x + a, 1, 4, z + 2, z + 3, "d"); s(x, 2, z, "G"); s(x, 4, z, "L"); boite(x - 2, x + 2, 1, 3, -7, -7, (a, y) => (y === 2 ? "K" : "b")); }
  // plancher du pont de tir
  boite(-12, 12, 5, 5, -7, 7, (x, _y, z) => ((x + 60) % 6 === 3 && (z + 60) % 6 === 0 ? "L" : Math.abs(x) === 12 || Math.abs(z) === 7 ? "d" : bruit(x, 5, z) < 0.2 ? "r" : "D"));
  for (const [x, , z] of CANONS.slice(0, 2)) boite(x - 2, x + 2, 5, 5, z - 2, z + 2, (a, _y, b) => (Math.max(Math.abs(a - x), Math.abs(b - z)) === 2 ? ((a + b) % 2 ? "Y" : "N") : "d"));
  // parapet du front : merlons coiffés de dalles
  for (let x = -13; x <= 13; x++) { s(x, 6, 8, coin(x, 8) ? "d" : "b"); if (((x + 60) % 4 < 2 && Math.abs(Math.abs(x) - 7) > 1) || Math.abs(x) === 13) { s(x, 7, 8, "D"); s(x, 8, 8, "s"); } }
  for (let z = -8; z <= 8; z++) for (const x of [-13, 13]) for (let y = 6; y <= (z <= 2 ? 9 : 7); y++) s(x, y, z, y === 9 ? "K" : (z + 60) % 5 === 0 ? "d" : y === 7 && z <= 2 && (z + 60) % 5 === 2 ? "V" : "D"); for (let x = -13; x <= 13; x++) for (let y = 6; y <= 9; y++) { s(x, y, -8, y === 9 ? "K" : (x + 60) % 5 === 0 ? "d" : y === 7 && (x + 60) % 5 === 2 ? "V" : "D"); if (Math.abs(x) < 13 && !(Math.abs(x) < 3 && y < 9) && !(Math.abs(Math.abs(x) - 8) < 2 && y > 6 && y < 9)) s(x, y, 2, y === 9 ? "K" : Math.abs(x) === 3 || Math.abs(x) === 12 ? "d" : "D"); }
  for (const x of [-8, 8, 0]) s(x, 9, -3, "l"); // lanternes sous le toit
  // tentures de l'équipe, de part et d'autre de la porte
  for (const x of [-10, -9, 9, 10]) for (let y = 2; y <= 4; y++) s(x, y, 9, "w");
  // toit, rampe de missile, crénelage
  boite(-13, 13, 10, 10, -8, 2, (x, _y, z) => (Math.abs(x) === 13 || z === -8 || z === 2 ? "d" : (x + 60) % 6 === 3 && z === -3 ? "L" : bruit(x, 10, z) < 0.2 ? "r" : "D")); for (let x = -13; x <= 13; x++) for (let z = -8; z <= 2; z++) if ((Math.abs(x) === 13 || z === -8 || z === 2) && (x + z + 60) % 3 < 2) s(x, 11, z, (x + z + 60) % 3 ? "D" : "K");
  boite(-2, 2, 10, 10, -7, -3, (x, _y, z) => ((x + z + 20) % 2 ? "Y" : "N")); boite(-1, 1, 10, 10, -6, -4, "d");
  // deux tours d'angle à flèche de cuivre
  for (const x of [-12, 12]) { const a = x < 0 ? -13 : 12, b = x < 0 ? -12 : 13; boite(a, b, 11, 15, -8, -7, (_x, y) => (y === 13 ? "K" : y === 11 ? "b" : "D")); boite(a - 1, b + 1, 16, 16, -9, -6, "d"); for (const [u, v] of [[a - 1, -9], [b + 1, -9], [a - 1, -6], [b + 1, -6]]) s(u, 17, v, "L"); boite(a, b, 17, 18, -8, -7, "o"); s(x < 0 ? -13 : 13, 19, -8, "o"); s(x < 0 ? -13 : 13, 20, -8, "V"); }
  for (const x of [-12, 12]) for (let y = 1; y <= 10; y++) s(x, y, -1, x < 0 ? "H" : "h"); // échelles
  F_ = [...q].map(([k, c]) => { const [x, y, z] = k.split(",").map(Number); return [x, y, z, c]; }).sort((a, b) => Number(a[1]) - Number(b[1]) || Number(a[2]) - Number(b[2]) || Number(a[0]) - Number(b[0])); return F_;
}
/** L'îlot du milieu : une petite place ronde, quatre murets pour s'abriter, des buissons au bord */
export function ilot() {
  const q = /** @type {Map<string, string>} */ (new Map()); rocher(q, 10, 10, 9); for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(x, z); if (d < 8.3) { q.set(`${x},0,${z}`, d > 7.2 ? "d" : d < 1.5 ? "L" : d < 2.6 ? ((x + z) % 2 ? "Y" : "N") : d < 4.6 && d > 3.6 ? "Q" : (x + z) % 2 ? "D" : "P"); q.set(`${x},-1,${z}`, "R"); } else if (q.has(`${x},-1,${z}`) && bruit(x, 4, z) < 0.35) q.set(`${x},0,${z}`, bruit(x, 5, z) < 0.3 ? "a" : "f"); }
  for (const [a, b] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) for (const [x, z] of [[0, 0], [Math.sign(a) * -1, 0], [0, Math.sign(b) * -1]]) { for (let y = 1; y <= 2; y++) q.set(`${a + x},${y},${b + z}`, y === 1 ? "b" : "D"); if (!x && !z) q.set(`${a},3,${b}`, "o"); else q.set(`${a + x},3,${b + z}`, "s"); }
  for (const [x, z] of [[2, 1], [-3, -2], [1, -4]]) for (let y = 0; y < 14; y++) if (q.has(`${x},${-y},${z}`) && !q.has(`${x},${-y - 1},${z}`)) { q.set(`${x},${-y - 1},${z}`, "M"); q.set(`${x},${-y - 2},${z}`, "M"); break; }
  return [...q].map(([k, c]) => { const [x, y, z] = k.split(",").map(Number); return [x, y, z, c]; }).sort((a, b) => Number(a[1]) - Number(b[1]) || Number(a[2]) - Number(b[2]) || Number(a[0]) - Number(b[0]));
}
