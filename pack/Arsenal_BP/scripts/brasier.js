import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EasingType } from "@minecraft/server";
import { destruction, fx, gens, hud, live, own, quiet, report, rnd, shake, sound, state, world_, monde } from "./main.js";
import { flat } from "./missiles.js";
import { at, pt, sauverForts, vie } from "./forts.js";
import { endommager, percee, REACTEUR, tour } from "./etages.js";
import { coeur } from "./reacteur.js";
import { jeu } from "./equipes.js";
import { embraser } from "./feu.js";
import { irradier } from "./air.js";
import { absent, occupe, quitter, rentrer, suivre, ecran } from "./corps.js";
import { dedans, mortel, zones } from "./zones.js";
import { PLANS } from "./plans.js";
const boucle = boucles("brasier");

// ===================== L'EXPLOSION DU CŒUR =====================
// Le plasma s'effondre sur lui-même, une seconde de silence, puis tout part : l'éclair, la boule de feu qui remplit la salle, les ondes,
// le feu qui remonte étage par étage par l'escalier, et les colonnes de flammes qui sortent des trappes. Ensuite, toute la base brûle.
const IMPLOSE = 26, MONTE = 6, BLANC = { red: 1, green: 0.95, blue: 0.86 };
const dans = (F, r) => gens().filter((p) => p.dimension.id === F.d && flat(p.location, F) < r);
/** Boule de feu : une entité qui grossit, s'éclaircit puis s'éteint */
function boule(dim, w, grand) { const e = quiet(() => dim.spawnEntity("arsenal:deflagration", w)); if (!e) return; live.add(e.id); quiet(() => { if (grand) e.setProperty("arsenal:grand", 1); }); system.runTimeout(() => { live.delete(e.id); quiet(() => e.remove()); }, 58); }
/** casse : la salle est creusée ; mortelle : ceux du fond y restent ; feu : violence de l'incendie, 0 à 100 ; filme : caméra de cinéma dehors */
export function exploser(F, { casse = false, mortelle = false, feu = 100, filme = false, abime = 1 } = {}) {
  const L = vie(F), dim = monde(F.d), c = coeur(F), T = tour(F), P = PLANS[F.t], Z = T ? REACTEUR : 1, N = zones(F).length, plus = (t, f) => system.runTimeout(() => quiet(f), t), pres = dedans(F).some((q) => q.i >= Z - 1), secoue = (k, r = 130, d = 0.9) => { for (const p of dans(F, r)) quiet(() => shake(p, k * Math.max(0.15, 1 - flat(p.location, F) / (r * 1.1)), d, "positional")); };
  if (L) L.fusV = 100; F.ruine = 1; if (filme) filmer(F, mortelle ? Z - 4 : 99);
  // ---- 1. il s'effondre : tout est aspiré vers le cœur, les lumières meurent, le bruit descend
  if (L) L.noir = system.currentTick + 200; sound(dim, "rotation_fin", c, 6, 0.42); sound(dim, "iem", c, 5, 0.4); secoue(0.25, 60, 1.2);
  for (let k = 0; k < IMPLOSE - 4; k += 3) plus(k, () => { fx(dim, "coeur_aspire", c, { taille: 7 - k * 0.14, couleur: { x: 1, y: 0.7 - k * 0.012, z: 0.4 } }); fx(dim, "etincelles_iem", { x: c.x + rnd(5), y: c.y + rnd(3), z: c.z + rnd(5) }, { direction: { x: 0, y: 1, z: 0 } }); });
  // ---- 2. l'éclair et la boule de feu
  plus(IMPLOSE, () => {
    if (L) L.fusV = 101; boule(dim, c, false); report(dim, c, "nucleaire", "explosion_loin", 1.6, 460, undefined, "basse_enorme"); sound(dim, "crash", c, 6, 0.5); fx(dim, "exp_flash", c, { taille: 10 }); fx(dim, "coeur_feu", c, { taille: 3.4 }); fx(dim, "exp_dome", c, { taille: 3 }); for (const y of [-2.6, 0]) fx(dim, "coeur_onde", { ...c, y: c.y + y }, { taille: 5 }); fx(dim, "exp_etincelles", c, { taille: 1.6 }); fx(dim, "exp_braises", c, { taille: 1.4 });
    for (const p of dans(F, 110)) quiet(() => p.camera.fade({ fadeColor: BLANC, fadeTime: { fadeInTime: 0.02, holdTime: p.location.y < F.y - 3 ? 0.35 : 0.06, fadeOutTime: p.location.y < F.y - 3 ? 1.5 : 0.7 } })); secoue(2.4, 160, 2.2);
    if (casse && destruction()) percee(F, 9); for (const { p, i } of dedans(F)) if (mortel(p) && !absent(p)) { if (mortelle && i >= Z - 4) quiet(() => p.applyDamage(i >= Z - 1 ? 60 : 24, { cause: "entityExplosion" })); else if (i >= Z - 1) quiet(() => p.applyDamage(9, { cause: "entityExplosion" })); }
    embraser(F, Z, feu); if (T) irradier(F, Z, 100);
  });
  for (let k = 0; k < 16; k++) plus(IMPLOSE + 2 + k * 3, () => { if (!pres && !filme) return; const a = Math.random() * 6.283, r = 3 + Math.random() * 7, w = { x: c.x + Math.cos(a) * r, y: c.y - 2 + Math.random() * 5, z: c.z + Math.sin(a) * r }; fx(dim, "coeur_feu", w, { taille: 1.5 + Math.random() }); if (k % 3 === 0) fx(dim, "exp_debris", w, { taille: 1.3 }); if (k % 4 === 0) { sound(dim, "explosion_sourd", w, 5, 0.55 + Math.random() * 0.2); fx(dim, "exp_flash", w, { taille: 2.4 }); } });
  // ---- 3. le feu remonte, étage par étage
  const haut = IMPLOSE + 14 + N * MONTE;
  for (let i = Z - 1; i >= 0; i--) plus(IMPLOSE + 14 + (Z - i) * MONTE, () => {
    const E = zones(F)[i], cage = T ? pt(F, -14, E.s + 2, 0) : pt(F, 0, E.s + 3, 0), piece = T ? pt(F, 4, E.s + 2.2, 0) : cage, k = 1 - i / N; sound(dim, "explosion_sourd", cage, 6, 0.5 + (1 - k) * 0.4); for (const p of dedans(F)) if (Math.abs(p.i - i) < 2) shake(p.p, 1.2, 0.6, "positional");
    if (filme || dedans(F).some((q) => Math.abs(q.i - i) < 3)) { fx(dim, "colonne_feu", cage, { taille: 2.4 }); fx(dim, "coeur_feu", cage, { taille: 2 }); fx(dim, "coeur_feu", piece, { taille: 2.2 }); fx(dim, "exp_flash", piece, { taille: 3 }); fx(dim, "exp_debris", piece, { taille: 1.2 }); fx(dim, "coeur_onde", { ...piece, y: piece.y - 1.6 }, { taille: 3 }); }
    if (T && abime) endommager(F, i, (i > 7 ? 100 : i > 4 ? 60 : 30) * abime, undefined, (EN ? "Core explosion" : "Explosion du cœur"), i > 7 && casse ? [Math.round(5 + rnd(4)), Math.round(rnd(4))] : undefined); embraser(F, i, feu * (0.75 + k * 0.25)); irradier(F, i, Math.max(0, 85 - (Z - i) * 7) * abime);
  });
  // ---- 4. la surface : les trappes crachent, une seconde boule de feu, une onde sur le sol, puis des braises qui retombent
  const S = P.trappes.map((/** @type {number[]} */ q) => pt(F, q[0], 1.2, q[1])), M = T ? pt(F, 5, 5, 0) : pt(F, 0, 5, -11);
  plus(haut, () => { report(dim, M, "explosion", "explosion_loin", 1.8, 420, undefined, "basse_enorme"); boule(dim, M, true); fx(dim, "exp_flash", M, { taille: 14 }); fx(dim, "coeur_feu", M, { taille: 5.5 }); fx(dim, "coeur_onde", { ...M, y: F.y + 1.4 }, { taille: 14 }); secoue(2, 170, 2.4); for (let k = 0; k < 28; k++) { const a = k * 0.2244; fx(dim, "gerbe_terre", { x: M.x + Math.cos(a) * 9, y: F.y + 1, z: M.z + Math.sin(a) * 9 }); } if (destruction() && !jeu.b) prairie(F, dim); });
  for (let k = 0; k < 14; k++) plus(haut + 3 + k * 5, () => { const y = Math.min(20, k * 2.4), w = { x: M.x + rnd(3), y: M.y + y, z: M.z + rnd(3) }; fx(dim, "colonne_feu", { ...M, x: M.x + rnd(3), z: M.z + rnd(3), y: F.y + 2 }, { taille: 4.6 - k * 0.16 }); if (k < 8) fx(dim, "coeur_feu", w, { taille: 4.6 - k * 0.22 }); });
  S.forEach((w, i) => { const d = haut + 2 + Math.round(flat(w, M) * 0.5); for (let k = 0; k < 13; k++) plus(d + k * 5, () => { fx(dim, "colonne_feu", w, { taille: (k < 2 ? 3 : 2.1) - k * 0.1 }); if (k === 0) { fx(dim, "exp_flash", w, { taille: 4 }); fx(dim, "exp_debris", w, { taille: 1.6 }); fx(dim, "exp_braises", w, { taille: 1.3 }); if (i % 2 === 0) sound(dim, "explosion", w, 5, 0.75 + Math.random() * 0.3); } if (k % 4 === 1 && i % 3 === 0) sound(dim, "flammes", w, 4, 0.6); }); });
  for (let k = 0; k < 46; k++) plus(haut + 20 + k * 10, () => { for (const p of dans(F, 110)) if (p.location.y > F.y - 3) fx(dim, "cendre", { x: p.location.x + rnd(5), y: p.location.y + 7, z: p.location.z + rnd(5) }, { taille: 9 }); if (k % 5 === 0) secoue(0.3 * (1 - k / 46), 90, 0.8); });
  plus(haut + 60, () => { if (L) L.fusV = undefined; }); sauverForts(); return haut;
}
/** L'herbe au-dessus de la base brûle une minute et demie ; loin des bords, pour ne pas mettre le feu au voisinage */
function prairie(F, dim) {
  const R = PLANS[F.t].R - 6, pose = /** @type {any[]} */ ([]); for (let k = 0; k < 90 && pose.length < 44; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * R, l = at(F, Math.round(Math.cos(a) * r), 1, Math.round(Math.sin(a) * r)), b = quiet(() => dim.getBlock(l)), s = quiet(() => b?.below()); if (!b?.isAir || !s || s.isAir || s.isLiquid || /trappe|calage/.test(s.typeId)) continue; quiet(() => b.setType("minecraft:fire")); pose.push(l); }
  const h = boucle(() => { for (const l of pose) { const b = quiet(() => dim.getBlock(l)); if (b?.isAir) quiet(() => b.setType("minecraft:fire")); if (Math.random() < 0.35) fx(dim, "brasier", { x: l.x + 0.5, y: l.y + 0.2, z: l.z + 0.5 }, { taille: 0.9 + Math.random() * 0.8 }); } }, 20); system.runTimeout(() => { system.clearRun(h); for (const l of pose) quiet(() => { const b = dim.getBlock(l); if (b?.typeId === "minecraft:fire") b.setType("minecraft:air"); }); }, 1800);
}
/** Deux plans : dans la salle du cœur, puis dehors, autour de la base qui s'ouvre. Accroupi : on passe */
function filmer(F, danger) {
  if (world_("loin") === false) return; const dim = monde(F.d), T = tour(F), c = coeur(F), t0 = system.currentTick, bas = dedans(F), l = dans(F, 200).filter((p) => !absent(p) && !occupe(p) && !(/** @type {any} */ (state(p))).scope && !(mortel(p) && bas.some((q) => q.p.id === p.id && q.i >= danger))), N = zones(F).length, coupe_ = IMPLOSE + 8 + N * MONTE, fin = coupe_ + 150, NOIR = { red: 0, green: 0, blue: 0 };
  const vus = /** @type {any[]} */ ([]), lache = (p) => { const k = vus.indexOf(p); if (k < 0) return; vus.splice(k, 1); quiet(() => { if (!p.isValid) return; p.camera.fade({ fadeColor: NOIR, fadeTime: { fadeInTime: 0.05, holdTime: 0.25, fadeOutTime: 0.5 } }); p.camera.clear(); rentrer(p); state(p).menu = system.currentTick + 8; }); };
  for (const p of l) if (quiet(() => quitter(p))) { vus.push(p); state(p).menu = t0 + 100000; quiet(() => p.camera.fade({ fadeColor: NOIR, fadeTime: { fadeInTime: 0, holdTime: 0.15, fadeOutTime: 0.25 } })); } if (!vus.length) return;
  const M = { x: F.x + 0.5, y: F.y + 5, z: F.z + 0.5 }; let sol_ = F.y; const h = boucle(() => {
    const t = system.currentTick - t0; for (const p of [...vus]) if (!p.isValid || (t > 14 && p.isSneaking) || t > fin) { if (!p.isValid) vus.splice(vus.indexOf(p), 1); else lache(p); } if (!vus.length) { system.clearRun(h); return; }
    let cam, but; if (t < coupe_) { const u = t / coupe_; cam = T ? pt(F, -3.6 + u * 0.8, -83.4 + u * 1.4, -5.6 - u * 0.4) : pt(F, -3.6, -15.4 + u, -7.6 + u * 0.6); but = { x: c.x, y: c.y + 0.3, z: c.z }; }
    else { const u = (t - coupe_) / 150, a = 0.9 + u * 0.8, r = PLANS[F.t].R + 21 + u * 7; cam = { x: M.x + Math.cos(a) * r, y: 0, z: M.z + Math.sin(a) * r }; if (t % 5 === 0 || t === coupe_) sol_ = Math.max(F.y, quiet(() => dim.getTopmostBlock({ x: Math.floor(cam.x), z: Math.floor(cam.z) })?.location.y) ?? sol_); cam.y = sol_ + 13 + u * 5; but = M; if (t === coupe_) for (const p of vus) quiet(() => p.camera.fade({ fadeColor: NOIR, fadeTime: { fadeInTime: 0, holdTime: 0.08, fadeOutTime: 0.2 } })); }
    for (const p of vus) quiet(() => { suivre(p, cam, 5); ecran(p); p.camera.setCamera("minecraft:free", { location: cam, facingLocation: but, ...(t === coupe_ || t < 2 ? {} : { easeOptions: { easeTime: 0.12, easeType: EasingType.Linear } }) }); if (t === 16) hud(p, (EN ? "§7Sneak: skip" : "§7Accroupi : passer"), 40); });
  }, 1);
}
export const enBrasier = (F) => (F.bras ?? 0) > Date.now();
