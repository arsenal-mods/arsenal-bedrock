import { world, system } from "@minecraft/server";
import { gens, add, mul, norm, sub, len, rnd, quiet, fx, sound, own, report, hud, shake, live } from "./main.js";
import { bases, flat, save as saveBases, tell, top } from "./missiles.js";
import { friend } from "./radar.js";
import { equipeDe, jeu, treve } from "./equipes.js";
import { pt, sauverForts, tousForts, vie } from "./forts.js";
import { crediter } from "./soutien.js";
import { CANON, marche, tour } from "./etages.js";
import { PLANS } from "./plans.js";

// ===================== CANON ÉLECTROMAGNÉTIQUE =====================
// Il dort au onzième étage, monte par son puits, charge ses bobines et coupe les défenses ennemies pendant trente secondes.
const SEC = 20, COUPURE = 30000, FOND = -74.9;
/** Faisceau entre deux points ; type 0 rouge, 1 bleu */
export function faisceau(dim, a, b, epais, type, vie) {
  const e = quiet(() => dim.spawnEntity("arsenal:faisceau", a)); if (!e) return undefined; live.add(e.id); regler(e, a, b, epais, type); if (vie) system.runTimeout(() => { quiet(() => e.setProperty("arsenal:fin", 1)); system.runTimeout(() => { live.delete(e.id); quiet(() => e.remove()); }, 8); }, vie); return e;
}
export function regler(e, a, b, epais, type) {
  const d = sub(b, a), L = len(d) || 1, u = mul(d, 1 / L); quiet(() => { e.teleport(a); e.setRotation({ x: 0, y: 0 }); e.setProperty("arsenal:type", type); e.setProperty("arsenal:epais", Math.round(epais * 10)); e.setProperty("arsenal:long", Math.min(6000, Math.round(L * 10))); e.setProperty("arsenal:cap", Math.round((Math.atan2(-u.x, u.z) * 1800) / Math.PI)); e.setProperty("arsenal:site", Math.round((Math.asin(u.y) * 1800) / Math.PI)); });
}
/** Lance le tir ; texte d'erreur, ou rien */
export function tirerCanon(F, G, p) {
  const L = vie(F); if (!tour(F)) return "Il faut une base de douze étages"; if (treve()) return "Pas avant le début de la bataille"; if (!marche(F, CANON)) return "Le canon est en panne, étage 11"; if (!L || L.canon) return "Le canon est déjà en route"; if (!G) return "Aucune base ennemie à viser";
  L.canon = { t: system.currentTick, G: G.id, p: p?.id, haut: true, etat: 0, y: FOND, qui: p?.name ?? F.on }; F.canonT = 1; sauverForts(); const dim = world.getDimension(F.d); sound(dim, "monte_charge", pt(F, 0, -40, -14), 6, 0.8);
  for (const q of gens()) if (friend(F.o, q.id)) { own(q, "klaxon", 0.6); hud(q, "§b§lCANON ÉLECTROMAGNÉTIQUE §r§7il monte à la surface", 90); } return undefined;
}
/** Les défenses de cette base s'éteignent */
function impulsion(F, G, o) {
  const dim = world.getDimension(G.d), c = { x: G.x + 0.5, y: G.y + 2, z: G.z + 0.5 }; report(dim, c, "iem", "iem", 2, 420); fx(dim, "exp_flash", c, { taille: 4 }); for (let k = 0; k < 4; k++) system.runTimeout(() => fx(dim, "onde_em", { ...c, y: G.y + 1.4 }, { taille: 16 + k * 7 }), k * 5);
  const l = bases.filter((b) => b.lot === G.id && ["dca", "ciws", "lrm"].includes(b.k)); for (const b of l) b.emp = Math.max(b.emp ?? 0, Date.now() + COUPURE); saveBases();
  for (let k = 0; k < COUPURE / 50; k += 7) system.runTimeout(() => { for (const b of l) if (bases.includes(b) && Math.random() < 0.6) { const at = top(b, 1.2); fx(dim, "arc_em", at, { taille: 1.6 }); if (Math.random() < 0.12) sound(dim, "brouille", at, 1, 1.4); } }, k);
  tell(dim, G, 160, (p, d) => { shake(p, 0.8 * (1 - d / 180), 0.9, "positional"); quiet(() => p.camera.fade({ fadeColor: { red: 0.6, green: 0.85, blue: 1 }, fadeTime: { fadeInTime: 0.02, holdTime: 0.08, fadeOutTime: 0.7 } })); });
  for (const p of gens()) { if (friend(G.o, p.id)) { own(p, "alarme_combat", 0.9); hud(p, "§4§lDÉFENSES COUPÉES §r§cDCA, Gatling et roquettes, trente secondes", 110); } else if (friend(o, p.id)) { own(p, "elimine", 0.8); hud(p, "§a§lDÉFENSES ENNEMIES COUPÉES §r§7trente secondes : envoie tout", 110); } }
}
export function vivreCanon(F, L, dim, now, P, prop, set) {
  const C = L.canon, e = C?.e?.isValid ? C.e : prop(F, L, dim, "canon", "arsenal:canon_em", pt(F, 0, C ? C.y : FOND, -14)); if (!e) return; if (C) C.e = e;
  if (!C && !L.canonNet) { L.canonNet = 1; for (const o of quiet(() => dim.getEntities({ type: "arsenal:canon_em", location: pt(F, 0, FOND / 2, -14), maxDistance: 60 })) ?? []) if (o.id !== e.id && flat(o.location, pt(F, 0, 0, -14)) < 3) quiet(() => o.remove()); // monde fermé pendant un tir : le canon resté dehors disparaît
    if (F.canonT) { F.canonT = undefined; crediter(F, 80); for (const q of gens()) if (friend(F.o, q.id)) hud(q, "§6Le tir de canon interrompu a été remboursé", 80); } }
  if (now % 20 === 0) set(L, "canon", "hs", marche(F, CANON) ? 0 : 1);
  if (!C) { set(L, "canon", "etat", 0); return; }
  const G = tousForts().find((o) => o.id === C.G), t = now - C.t, place = () => quiet(() => { e.clearVelocity(); e.teleport(pt(F, 0, C.y, -14)); e.setRotation({ x: 0, y: 0 }); });
  if (C.etat === 0) { if (t > 22) { C.y = Math.min(1.02, C.y + 0.92); place(); } if (now % 12 === 0) sound(dim, "servo", pt(F, 0, C.y, -14), 2, 0.6); if (C.y >= 1) { C.etat = 1; C.t2 = now; sound(dim, "mat_ouvert", pt(F, 0, 2, -14), 4, 0.7); } return; }
  if (!G || F.hp <= 0) { C.etat = 4; C.t2 = now; }
  if (C.etat === 1) { // il bascule vers la base ennemie
    const w = pt(F, 0, 5, -14), u = norm(sub({ x: G.x, y: G.y + 20, z: G.z }, w)); C.dir = u; set(L, "canon", "cap", Math.round((Math.atan2(-u.x, u.z) * 180) / Math.PI)); set(L, "canon", "site", Math.max(4, Math.round((Math.asin(u.y) * 180) / Math.PI) + 6)); set(L, "canon", "etat", 1);
    if (now - C.t2 > 44) { C.etat = 2; C.t2 = now; set(L, "canon", "etat", 2); sound(dim, "radar_tour", w, 6, 0.5); for (const p of gens()) if (friend(G.o, p.id)) { own(p, "alerte_critique", 0.9); hud(p, "§b§lCANON ENNEMI EN CHARGE §r§7tes défenses vont tomber dans 3 s", 70); } } return; }
  if (C.etat === 2) {
    const k = (now - C.t2) / 64, w = pt(F, 0, 5.2, -14); if (now % 3 === 0) fx(dim, "arc_em", add(w, mul(C.dir, 2 + Math.random() * 9)), { taille: 0.9 + k }); if (now % 10 === 0) sound(dim, "bip", w, 2.5, 0.6 + k * 1.2);
    if (k < 1) return; C.etat = 3; C.t2 = now; set(L, "canon", "etat", 3); const nez = add(w, mul(C.dir, 11.5)), loin = add(nez, mul(C.dir, 240)); faisceau(dim, nez, loin, 3.4, 1, 9); fx(dim, "exp_flash", nez, { taille: 4 }); fx(dim, "onde_em", pt(F, 0, 1.4, -14), { taille: 9 }); report(dim, nez, "antimat", "antimat_loin", 2, 420, undefined, "basse_enorme"); report(dim, nez, "iem", "iem", 1.6, 300);
    for (let i = 0; i < 14; i++) fx(dim, "onde_sol", pt(F, Math.cos(i * 0.45) * 3, 1.2, -14 + Math.sin(i * 0.45) * 3), { direction: { x: Math.cos(i * 0.45), y: 0.1, z: Math.sin(i * 0.45) } }); tell(dim, nez, 60, (p, d) => shake(p, 1.1 * (1 - d / 64), 0.8, "positional")); F.canonT = undefined; sauverForts(); system.runTimeout(() => impulsion(F, G, F.o), Math.round(flat(F, G) / 40) + 2); return;
  }
  if (C.etat === 3) { if (now - C.t2 > 60) { C.etat = 4; C.t2 = now; set(L, "canon", "etat", 0); } return; }
  if (now - C.t2 < 46) return; C.y = Math.max(FOND, C.y - 0.92); place(); if (C.y <= -8) C.haut = false; if (C.y <= FOND) L.canon = undefined;
}
/** Bases ennemies encore debout, dans l'ordre du tour : après moi, l'équipe suivante */
export function adversaires(F) {
  const B = jeu.b; if (!B) return tousForts().filter((o) => o !== F && o.d === F.d && !o.puits && !friend(F.o, o.o)).sort((a, b) => flat(a, F) - flat(b, F));
  const moi = B.eq.findIndex((/** @type {any} */ e) => e.fort === F.id), n = B.eq.length; return B.eq.map((/** @type {any} */ e, /** @type {number} */ i) => ({ e, k: (i - moi + n) % n })).filter((/** @type {any} */ o) => o.k && !o.e.out).sort((/** @type {any} */ a, /** @type {any} */ b) => a.k - b.k).map((/** @type {any} */ o) => tousForts().find((G) => G.id === o.e.fort)).filter((/** @type {any} */ G) => G && G.hp > 0);
}
/** Cible du canon et des ruses : celle choisie au menu, sinon la première */
export const cibleCanon = (F) => { const l = adversaires(F); return l.find((/** @type {any} */ G) => G.id === F.adv) ?? l[0]; };
/** Passe à l'adversaire suivant */
export function autreCible(F) { const l = adversaires(F); if (l.length) F.adv = l[(l.indexOf(cibleCanon(F)) + 1) % l.length].id; return cibleCanon(F); }
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === "arsenal:faisceau" && !live.has(entity.id)) entity.remove(); }), 4));
