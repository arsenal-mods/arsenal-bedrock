import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { BlockTypes, BlockVolume, StructureAnimationMode, StructureRotation, StructureSaveMode, system, world } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { ask, creative, gens, held, hud, own, quiet, state } from "./main.js";
import { absent } from "./corps.js";
import { droit } from "./frontieres.js";
import { enPartie } from "./territoire.js";
const boucle = boucles("chantier");
// ===================== OUTIL DE CHANTIER =====================
// Deux clics choisissent une zone, puis un menu : copier, coller, tourner, remplir, vider, et revenir en arrière. Réservé au mode créatif, et
// jamais sur les terres d'un pays où l'on n'a pas le droit de construire.
const OUTIL = "arsenal:chantier", COTE = 48, RETOURS = 6;
/** a, b : coins ; copie : taille de ce qui est copié ; tour : quarts de tour ; l : ce qu'il y avait avant, pour annuler @type {Map<string, any>} */
const etats = new Map(); const de = (p) => { let s = etats.get(p.id); if (!s) etats.set(p.id, (s = { tour: 0, l: [], n: 0 })); return s; };
const cle = (p, k) => `arsenal:ch_${String(p.id).replace(/\D/g, "")}_${k}`;
const zone = (a, b) => ({ min: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), z: Math.max(a.z, b.z) } });
const taille = (Z) => ({ x: Z.max.x - Z.min.x + 1, y: Z.max.y - Z.min.y + 1, z: Z.max.z - Z.min.z + 1 });
const non = (p, t) => { hud(p, "§6" + t, 70); own(p, "etabli_erreur", 0.6); };
/** Peut-on bâtir partout dans la zone ? On regarde chaque case de 16 blocs */
function permis(p, Z) { const d = p.dimension.id; for (let x = Z.min.x; ; x = Math.min(Z.max.x, x + 16)) { for (let z = Z.min.z; ; z = Math.min(Z.max.z, z + 16)) { if (droit(p, { x, y: Z.min.y, z }, d) < 3) return false; if (z >= Z.max.z) break; } if (x >= Z.max.x) break; } return true; }
/** Garde la zone telle qu'elle est, pour pouvoir revenir */
function retenir(p, s, Z) { const k = cle(p, "avant" + (s.n++ % RETOURS)); quiet(() => world.structureManager.delete(k)); const ok = quiet(() => { world.structureManager.createFromWorld(k, p.dimension, Z.min, Z.max, { includeEntities: false, saveMode: StructureSaveMode.Memory }); return true; }); if (!ok) return false; s.l = s.l.filter((q) => q.k !== k); s.l.push({ k, at: Z.min, d: p.dimension.id }); if (s.l.length > RETOURS) s.l.shift(); return true; }
function pret(p, Z) { if (!creative(p)) { non(p, EN ? "Creative mode only" : "Seulement en mode créatif"); return false; } if (enPartie(p.id)) { non(p, EN ? "Not during a match" : "Pas pendant une partie"); return false; } if (!permis(p, Z)) { non(p, EN ? "Part of it is on another country's land" : "Une partie est sur les terres d'un autre pays"); return false; } return true; }
const vise = (p) => quiet(() => rayBloc(p.dimension, p.getHeadLocation(), p.getViewDirection(), { maxDistance: 48, includePassableBlocks: false }));
/** Là où se posera la copie : le coin le plus proche, sur la face visée */
function cible(p, s) { const h = vise(p); if (!h || !s.copie) return undefined; const T = s.tour % 2 ? { x: s.copie.z, y: s.copie.y, z: s.copie.x } : s.copie, b = h.block.location, haut = h.face === "Up" ? 1 : 0, v = p.getViewDirection(), min = { x: b.x - (v.x < 0 ? T.x - 1 : 0), y: b.y + haut, z: b.z - (v.z < 0 ? T.z - 1 : 0) }; return { min, max: { x: min.x + T.x - 1, y: min.y + T.y - 1, z: min.z + T.z - 1 } }; }
function coller(p, s) {
  const Z = cible(p, s); if (!Z) return non(p, EN ? "Aim at a block" : "Vise un bloc"); if (!pret(p, Z)) return; if (!retenir(p, s, Z)) return non(p, EN ? "Too far, or the area is not loaded" : "Trop loin, ou zone pas chargée");
  const ok = quiet(() => { world.structureManager.place(cle(p, "copie"), p.dimension, Z.min, { rotation: [StructureRotation.None, StructureRotation.Rotate90, StructureRotation.Rotate180, StructureRotation.Rotate270][s.tour], includeEntities: false, animationMode: StructureAnimationMode.Layers, animationSeconds: Math.min(3, taille(Z).y * 0.12) }); return true; });
  if (ok) { own(p, "deploiement", 0.8); hud(p, EN ? "§aPasted. §7Click again to paste elsewhere, sneak + click: menu" : "§aCollé. §7Clique encore pour coller ailleurs, accroupi + clic : menu", 80); } else non(p, EN ? "Could not paste here" : "Impossible de coller ici");
}
function annuler(p, s) { const q = s.l.pop(); if (!q) return non(p, EN ? "Nothing to undo" : "Rien à annuler"); const ok = q.d === p.dimension.id && quiet(() => { world.structureManager.place(q.k, p.dimension, q.at, { includeEntities: false }); world.structureManager.delete(q.k); return true; }); if (ok) { own(p, "menu_ok"); hud(p, EN ? "§aUndone" : "§aAnnulé", 40); } else { s.l.push(q); non(p, EN ? "Go back near the place first" : "Reviens d'abord près de l'endroit"); } }
function remplir(p, s, type) { const Z = zone(s.a, s.b); if (!pret(p, Z)) return; if (!retenir(p, s, Z)) return non(p, EN ? "Too far, or the area is not loaded" : "Trop loin, ou zone pas chargée"); let ok = true; for (let y = Z.min.y; y <= Z.max.y && ok; y += 8) ok = !!quiet(() => { p.dimension.fillBlocks(new BlockVolume({ ...Z.min, y }, { ...Z.max, y: Math.min(Z.max.y, y + 7) }), type); return true; }); if (ok) own(p, "menu_ok"); else non(p, EN ? "Only part of it could be done" : "Une partie seulement a pu être faite"); }
async function menu(p) {
  const s = de(p), Z = s.a && s.b ? zone(s.a, s.b) : undefined, T = Z && taille(Z), acts = [], f = new ActionFormData().title(EN ? "Site planner" : "Outil de chantier"), put = (t, d, i, fn) => { f.button(`${t}\n§r§8${d}`, i); acts.push(fn); }, I = "textures/ui/arsenal/menu/i_";
  f.body(T ? (EN ? `§7Area §f${T.x} x ${T.y} x ${T.z}§7, ${T.x * T.y * T.z} blocks` : `§7Zone §f${T.x} x ${T.y} x ${T.z}§7, ${T.x * T.y * T.z} blocs`) : s.copie ? (EN ? `§7Copy ready: §f${s.copie.x} x ${s.copie.y} x ${s.copie.z}` : `§7Copie prête : §f${s.copie.x} x ${s.copie.y} x ${s.copie.z}`) : (EN ? "§7Click two blocks: the two opposite corners of the area." : "§7Clique sur deux blocs : les deux coins opposés de la zone."));
  if (Z) {
    put(EN ? "Copy" : "Copier", EN ? "then click where you want it" : "puis clique où tu la veux", I + "copier", () => { const ok = quiet(() => { const k = cle(p, "copie"); quiet(() => world.structureManager.delete(k)); world.structureManager.createFromWorld(k, p.dimension, Z.min, Z.max, { includeEntities: false, saveMode: StructureSaveMode.Memory }); return true; }); if (!ok) return non(p, EN ? "Too far, or the area is not loaded" : "Trop loin, ou zone pas chargée"); s.copie = T; s.tour = 0; s.a = s.b = undefined; own(p, "menu_ok"); hud(p, EN ? "§aCopied. §7Aim and click to paste" : "§aCopié. §7Vise et clique pour coller", 80); });
    const b = barre(p); for (const t of b.slice(0, 4)) put(EN ? "Fill" : "Remplir", t.replace(/^\w+:/, "").replace(/_/g, " "), I + "remplir", () => remplir(p, s, t));
    put(EN ? "Clear" : "Vider", EN ? "everything becomes air" : "tout devient de l'air", I + "vider", () => remplir(p, s, "minecraft:air")); put(EN ? "New area" : "Nouvelle zone", EN ? "choose the corners again" : "choisir d'autres coins", "textures/ui/arsenal/menu/i_frontiere", () => { s.a = s.b = undefined; });
  }
  if (s.copie) { put(EN ? "Turn the copy" : "Tourner la copie", `${s.tour * 90}°`, I + "tourner", () => { s.tour = (s.tour + 1) % 4; own(p, "clic"); return menu(p); }); put(EN ? "Drop the copy" : "Oublier la copie", "", I + "sortir", () => { quiet(() => world.structureManager.delete(cle(p, "copie"))); s.copie = undefined; }); }
  if (s.l.length) put(EN ? "Undo" : "Annuler", EN ? `${s.l.length} step${s.l.length > 1 ? "s" : ""} back` : `${s.l.length} retour${s.l.length > 1 ? "s" : ""} possible${s.l.length > 1 ? "s" : ""}`, I + "historique", () => annuler(p, s));
  const i = await ask(p, f); if (i !== undefined) return acts[i]?.();
}
/** Les blocs de la barre rapide, sans doublon */
function barre(p) { const c = quiet(() => p.getComponent("minecraft:inventory")?.container), l = []; for (let i = 0; c && i < 9; i++) { const t = c.getItem(i)?.typeId; if (t && !l.includes(t) && !t.startsWith("arsenal:") && BLOCS(t)) l.push(t); } return l; }
const BLOCS = (t) => !!BlockTypes.get(t);
world.afterEvents.itemUse.subscribe(({ source: p, itemStack: it }) => {
  if (it.typeId !== OUTIL || system.currentTick < state(p).menu || absent(p)) return; const s = de(p); if (!creative(p)) return non(p, EN ? "Creative mode only" : "Seulement en mode créatif"); if (p.isSneaking) { own(p, "clic"); menu(p).catch(() => { state(p).menu = 0; }); return; } if (s.copie) return coller(p, s);
  const h = vise(p); if (!h) return non(p, EN ? "Aim at a block" : "Vise un bloc"); const l = { ...h.block.location }; if (!s.a || s.b) { s.a = l; s.b = undefined; own(p, "clic"); hud(p, EN ? "§fFirst corner. §7Now click the opposite one" : "§fPremier coin. §7Clique maintenant le coin opposé", 70); return; }
  const T = taille(zone(s.a, l)); if (Math.max(T.x, T.y, T.z) > COTE) return non(p, EN ? `Too large: ${COTE} blocks at most on each side` : `Trop grand : ${COTE} blocs au plus de chaque côté`); s.b = l; own(p, "menu_ok"); menu(p).catch(() => { state(p).menu = 0; });
});
/** Le contour de la zone, ou de la copie là où elle se poserait */
boucle(() => {
  for (const p of gens()) { const s = etats.get(p.id); if (!s || quiet(() => held(p)?.typeId) !== OUTIL) continue; const v = !s.a ? undefined : s.b ?? quiet(() => vise(p)?.block.location), Z = s.copie ? cible(p, s) : s.a && v ? zone(s.a, v) : undefined; if (!Z) continue;
    const A = Z.min, B = { x: Z.max.x + 1, y: Z.max.y + 1, z: Z.max.z + 1 }, L = [B.x - A.x, B.y - A.y, B.z - A.z], pas = Math.max(1, Math.ceil((L[0] + L[1] + L[2]) / 22)), pt = (x, y, z) => quiet(() => p.spawnParticle("arsenal:voyant", { x, y, z })); if (Math.max(...L) > COTE + 16) continue;
    for (const y of [A.y, B.y]) for (const z of [A.z, B.z]) for (let x = A.x; x <= B.x; x += pas) pt(x, y, z); for (const y of [A.y, B.y]) for (const x of [A.x, B.x]) for (let z = A.z; z <= B.z; z += pas) pt(x, y, z); for (const x of [A.x, B.x]) for (const z of [A.z, B.z]) for (let y = A.y; y <= B.y; y += pas) pt(x, y, z); }
}, 8);
world.beforeEvents.playerLeave.subscribe(({ player }) => { const id = player.id, s = etats.get(id); etats.delete(id); if (!s) return; const n = String(id).replace(/\D/g, ""); system.run(() => { for (const k of ["copie", ...Array.from({ length: RETOURS }, (_, i) => "avant" + i)]) quiet(() => world.structureManager.delete(`arsenal:ch_${n}_${k}`)); }); });
