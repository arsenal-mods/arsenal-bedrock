import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, MolangVariableMap } from "@minecraft/server";
import { add, chargesDe, chercherC4, fx, gens, gesture, hud, mul, norm, own, quiet, sound, state, sub, len, monde } from "./main.js";
import { bases, flat, flying } from "./missiles.js";
import { enLigne, equipeDe, jeu } from "./equipes.js";
import { PLANS } from "./plans.js";
import { fort } from "./bataille.js";
import { espionner } from "./ligne.js";
import { friend } from "./radar.js";
import { absent } from "./corps.js";
const boucle = boucles("retouches");

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;

// ===================== PETITES RETOUCHES, OBJET PAR OBJET =====================
// Chaque objet dangereux laisse une chance à celui d'en face : un reflet, un point rouge, une ligne au sol, un grondement.
const enMain = (p) => quiet(() => p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId) ?? "";
const eclat = (q, w, id, k = 1) => quiet(() => { const m = new MolangVariableMap(); m.setFloat("variable.taille", k); q.spawnParticle("arsenal:" + id, w, m); });
/** @type {Map<string, number>} */
const fouille = new Map();
boucle(() => {
  const now = system.currentTick, J = gens();
  for (const p of J) quiet(() => {
    const s = /** @type {any} */ (state(p)), id = enMain(p), eye = p.getHeadLocation(), v = p.getViewDirection();
    // la lunette d'un tireur brille pour celui qu'il vise
    if (s.optic && !absent(p)) for (const q of J) { if (q === p || q.dimension.id !== p.dimension.id || friend(p.id, q.id)) continue; const d = sub(q.getHeadLocation(), eye), L = len(d); if (L > 22 && L < 220 && dot(norm(d), v) > 0.985) eclat(q, add(eye, mul(v, 0.6)), "lueur", 0.7); }
    // point laser : le module d'arme et le désignateur se voient
    if ((s.g?.mods?.a === 2 && !s.optic) || id === "arsenal:designateur") { const h = rayBloc(p.dimension, eye, v, { maxDistance: id === "arsenal:designateur" ? 90 : 34, includePassableBlocks: false }); if (h) fx(p.dimension, "voyant", add(add(h.block.location, h.faceLocation), mul(v, -0.06))); }
    if (id === "arsenal:detonateur" && now % 20 < 5) { const n = chargesDe(p); hud(p, n ? (EN ? `§fCharges placed: ${n} §8- sneak: only the one you aim at` : `§f${n} charge${n > 1 ? "s" : ""} posée${n > 1 ? "s" : ""} §8- accroupi : seulement celle que tu vises`) : (EN ? "§7No charge placed" : "§7Aucune charge posée"), 24); }
    // désamorcer une charge ennemie avec l'outil
    if (id === "arsenal:outil" && now % 10 < 5) { const c = chercherC4(p, 3.2); if (c) { s.desam = (s.desam ?? 0) + 1; sound(p.dimension, "etabli_visser", p.location, 0.9); hud(p, (EN ? `§6Defusing ${"■".repeat(Math.min(6, s.desam))}§8${"□".repeat(Math.max(0, 6 - s.desam))}` : `§6Désamorçage ${"■".repeat(Math.min(6, s.desam))}§8${"□".repeat(Math.max(0, 6 - s.desam))}`), 14); if (s.desam >= 6) { s.desam = 0; c(); own(p, "menu_ok"); hud(p, (EN ? "§aCharge defused" : "§aCharge désamorcée"), 50); } } else s.desam = 0; }
  });
  for (const m of flying) {
    if (!m.plane || m.phase === "crash" || !m.to || !m.vel || !m.pos) continue; const d = flat(m.pos, m.to), v = Math.hypot(m.vel.x, m.vel.z) || 1, eta = d / v;
    if (m.plane === "attaque" && eta < 48 && eta > 6 && !m.traceSol) { m.traceSol = true; const u = { x: m.vel.x / v, z: m.vel.z / v }; for (let r = 0; r < 5; r++) system.runTimeout(() => quiet(() => { for (let k = -9; k <= 9; k += 1.5) { const x = m.to.x + u.x * k, z = m.to.z + u.z * k, b = m.dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) }); if (b) fx(m.dim, "voyant", { x, y: b.location.y + 1.15, z }); } }), r * 6); for (const p of J) if (p.dimension.id === m.dim.id && flat(p.location, m.to) < 24 && !friend(p.id, m.oid)) { own(p, "alerte_critique", 0.8); hud(p, (EN ? "§c§lAIRCRAFT PASS §r§7leave the red line" : "§c§lPASSAGE D'AVION §r§7quitte la ligne rouge"), 40); } }
    if (m.plane === "furtif" && eta < 170 && !m.gronde) { m.gronde = true; for (const p of J) if (p.dimension.id === m.dim.id && flat(p.location, m.to) < 120 && !friend(p.id, m.oid)) { own(p, "souffle", 1, 0.45); system.runTimeout(() => own(p, "souffle", 1, 0.4), 24); hud(p, (EN ? "§8A low rumble, very high up..." : "§8Un grondement sourd, très haut..."), 60); } }
    // une caméra volante au-dessus de leur base finit par trouver quelque chose
    if (m.cam && enLigne() && jeu.b.phase === "combat") { const a = equipeDe(m.oid); if (a) for (const e of jeu.b.eq) { const F = e !== a && !e.out && fort(e); if (!F || flat(m.pos, F) > PLANS[F.t].R + 14) continue; const k = a.c + ":" + e.c, n = (fouille.get(k) ?? 0) + 1; fouille.set(k, n); if (n === 14) espionner(a, F, (EN ? "Camera:" : "Caméra :")); if (n > 90) fouille.set(k, 0); } }
  }
  // un silo qui vient de tirer reste rouge : un indice pour l'ennemi
  if (enLigne() && now % 20 < 5) for (const e of jeu.b.eq) { const F = fort(e); if (!F || (e.tirT ?? -99) < jeu.b.ecoule - 14) continue; const l = bases.filter((b) => b.lot === F.id && b.k === "lm").slice(0, 4); for (const b of l) fx(monde(F.d), "lueur", { x: b.x + 0.5, y: F.y + 1.4, z: b.z + 0.5 }, { taille: 1.6 }); }
}, 5);

// ===================== UN GESTE POUR CHAQUE OBJET =====================
// Les armes, les grenades, le C4, la trousse et l'outil ont déjà le leur
const DEJA = /:(grenade|c4$|trousse$|outil$|detonateur$|pistolet|smg|fusil_assaut|mitrailleuse|minigun|pompe_auto|sniper|dmr|antimateriel|lance_|antidrone|mortier)/;
const agir = (p, id) => { if (!id.startsWith("arsenal:") || DEJA.test(id)) return; const s = /** @type {any} */ (state(p)), now = system.currentTick; if (now < (s.gesteT ?? 0)) return; s.gesteT = now + 14; gesture(p, 1); };
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => quiet(() => agir(p, itemStack.typeId)));
world.afterEvents.playerPlaceBlock.subscribe(({ player: p, block }) => quiet(() => agir(p, block.typeId)));
