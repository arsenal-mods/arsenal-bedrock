import { boucles, noter } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EasingType } from "@minecraft/server";
import { add, explode, fx, gens, hud, len, mul, norm, own, quiet, report, rnd, shake, sound, state, sub, viser } from "./main.js";
import { enLigne, equipeDe, jeu } from "./equipes.js";
import { drop, flat, flying, visual } from "./missiles.js";
import { remove } from "./missiles.js";
import { pt } from "./forts.js";
import { percer, tour } from "./etages.js";
import { absent, occupe, quitter, rappel, rentrer, suivre } from "./corps.js";
import { PLANS } from "./plans.js";
import { fort, titre } from "./bataille.js";
import { remonterTir } from "./ligne.js";
const boucle = boucles("face");

// ===================== LE FACE-À-FACE =====================
// Un gros missile arrive : l'attaquant prend les commandes, le défenseur saute dans la tourelle. Quatre secondes, chacun regarde à gauche ou à droite.
const DUREE = 84, PV = 13, LARGE = 24, VM = 0.056, VT = 0.044, LARGEUR = 0.17;
/** @type {any} */
let D;
/** @type {any} */
let I;
const libre = (p) => p?.isValid && !occupe(p) && !absent(p) && system.currentTick >= state(p).menu && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0;
const lourd = (m) => !m.plane && !m.rocket && !m.faux && m.phase !== "crash" && ((m.M?.t ?? 0) >= 3 || m.v === 5);
/** Propose le duel à ceux qui peuvent le jouer, une seconde avant */
function proposer() {
  const B = jeu.b; if (!enLigne() || B.phase !== "combat" || B.pause || D || I || B.ecoule < (B.faceT ?? 12)) return;
  for (const m of flying) {
    if (!lourd(m) || m.vuFace || m.dim.id !== B.d || !m.to || !m.vel) continue; const e = B.eq.find((/** @type {any} */ q) => { const F = fort(q); return F && !q.out && tour(F) && flat(m.to, F) < PLANS[F.t].R + 6; }), a = equipeDe(m.oid); if (!e || !a || a === e) continue; const F = fort(e), v = len(m.vel) || 1, eta = len(sub({ x: F.x, y: F.y, z: F.z }, m.pos)) / v; if (eta > 130 || eta < 46) continue; m.vuFace = true;
    const A = a.ia ? undefined : gens().find((p) => p.id === m.oid && libre(p)) ?? gens().find((p) => equipeDe(p.id) === a && libre(p)), G = e.ia ? undefined : gens().find((p) => equipeDe(p.id) === e && libre(p) && p.dimension.id === B.d && flat(p.location, F) < PLANS[F.t].R + 8), robotA = a.ia, robotG = e.ia && e.lieu === 1; if (!A && !G) continue; if (!G && !robotG) continue; if (!A && !robotA && !G) continue;
    I = { m, a, e, F, A, G, t: 34, okA: false, okG: false, sA: !!A?.isSneaking, sG: !!G?.isSneaking }; for (const [p, x] of [[A, (EN ? "guide your missile yourself" : "guider ton missile toi-même")], [G, (EN ? "jump into the turret" : "sauter dans la tourelle")]]) if (p) { own(p, "verrou", 1); hud(p, (EN ? `§e§lFACE-OFF §r§fsneak §7to ${x}` : `§e§lFACE-À-FACE §r§faccroupis-toi §7pour ${x}`), 40); } return;
  }
}
function inviter() {
  const { m, A, G } = I; if (!flying.includes(m) || m.phase === "crash" || !jeu.b) { I = undefined; return; } for (const [p, k, s] of [[A, "okA", "sA"], [G, "okG", "sG"]]) if (p?.isValid) { if (!p.isSneaking) I[s] = false; else if (!I[s] && !I[k]) { I[k] = true; own(p, "menu_ok"); hud(p, (EN ? "§aGet ready: look left or right" : "§aPrépare-toi : regarde à gauche ou à droite"), 30); } }
  if (--I.t > 0 && !((!A || I.okA) && (!G || I.okG))) return; const o = I; I = undefined; if (o.okA || o.okG) commencer(o);
}
function commencer(o) {
  const { m, a, e, F } = o, B = jeu.b, dim = m.dim, c = pt(F, 4, 3, 0), h = norm({ x: F.x - m.pos.x, y: 0, z: F.z - m.pos.z }), u = norm({ x: h.x, y: -0.42, z: h.z }), r = { x: -h.z, y: 0, z: h.x }; B.faceT = B.ecoule + 30; remove(m);
  D = { m, a, e, F, dim, c, u, r, t: 0, xm: 0, xt: 0, pv: PV, A: o.okA ? o.A : undefined, G: o.okG ? o.G : undefined, hist: [], butM: rnd(1), butT: 0, chg: 0, ent: visual(dim, "arsenal:missile_vol", add(c, mul(u, -118)), undefined, u) }; const now = system.currentTick;
  for (const k of ["A", "G"]) { const p = D[k]; if (!p) continue; if (!quitter(p)) { D[k] = undefined; continue; } const s = /** @type {any} */ (state(p)); s.pilote = D; s.menu = now + 100000; D["y" + k] = p.getRotation().y; rappel.set(p.id, () => quitterDuel(p)); quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.2, fadeOutTime: 0.25 } })); titre(p, k === "A" ? (EN ? "§l§cGUIDE THE MISSILE" : "§l§cGUIDE LE MISSILE") : (EN ? "§l§bSHOOT IT DOWN" : "§l§bABATS-LE"), (EN ? "§7look left or right" : "§7regarde à gauche ou à droite"), 26); } if (!D.A && !D.G) finir(!e.ia, true);
}
function quitterDuel(p) { if (!p) return; rappel.delete(p.id); if (!quiet(() => p.isValid)) return; const s = /** @type {any} */ (state(p)); s.pilote = undefined; quiet(() => p.camera.clear()); rentrer(p); s.menu = system.currentTick + 8; if (D) { if (D.A === p) D.A = undefined; if (D.G === p) D.G = undefined; } }
const borne = (x) => Math.max(-1, Math.min(1, x)), vers = (x, but, v) => x + Math.max(-v, Math.min(v, but - x)), tourne = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const lieu = (k, x) => add(add(D.c, mul(D.u, -118 * (1 - k))), mul(D.r, x * LARGE * (1 - k * 0.72)));
function avancer() {
  const B = jeu.b; if (!B || B.phase === "fin") { finir(false, true); return; } if (B.pause) return; const { dim } = D, k = ++D.t / DUREE;
  if (--D.chg <= 0) { D.chg = 9 + Math.random() * 13; D.butM = D.butM > 0 ? -0.35 - Math.random() * 0.65 : 0.35 + Math.random() * 0.65; } D.hist.push(D.xm); const retard = D.hist[Math.max(0, D.hist.length - [16, 11, 7][B.opts.ia ?? 1])];
  D.xm = vers(D.xm, D.A ? borne(tourne(D.A.getRotation().y - D.yA) / 28) : D.butM, D.A ? VM : VM * 0.86); D.xt = vers(D.xt, D.G ? borne(-tourne(D.G.getRotation().y - D.yG) / 28) : retard, D.G ? VT : VT * 0.84); const w = lieu(k, D.xm), v = lieu(k, D.xt), nez = add(D.c, { x: 0, y: 2.4, z: 0 }), touche = Math.abs(D.xm - D.xt) < LARGEUR && D.t > 10;
  quiet(() => { D.ent?.clearVelocity(); D.ent?.teleport(w); }); viser(D.ent, { x: D.u.x * 0.92, y: -0.39, z: D.u.z * 0.92 }, undefined); fx(dim, "flamme_missile", sub(w, D.u), { direction: mul(D.u, -1) }); if (D.t % 2 === 0 && D.t > 8) { fx(dim, "tracante", nez, { direction: norm(sub(v, nez)), vitesse: 170, duree: Math.min(0.7, len(sub(v, nez)) / 170) }); if (D.t % 6 === 0) sound(dim, "minigun_loin", nez, 5, 1.1); }
  if (touche) { D.pv--; fx(dim, "etincelles", w, { direction: { x: rnd(1), y: 0.6, z: rnd(1) } }); for (const p of [D.A, D.G]) if (p && D.t % 2) own(p, "impact_metal", 0.7, 1 + (PV - D.pv) / 20); }
  const jauge = `${"■".repeat(Math.max(0, D.pv))}§8${"□".repeat(Math.max(0, PV - D.pv))}`; if (D.A) { quiet(() => suivre(D.A, w, 10)); quiet(() => D.A.camera.setCamera("minecraft:free", { location: add(sub(w, mul(D.u, 9)), { x: 0, y: 3.2, z: 0 }), facingLocation: add(D.c, mul(D.r, D.xm * 4)), easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } })); if (D.t % 3 === 0) hud(D.A, (EN ? `§cArmor ${jauge}
§8look left or right to dodge the shells` : `§cBlindage ${jauge}\n§8regarde à gauche ou à droite pour échapper aux obus`), 6); if (touche) shake(D.A, 0.3, 0.12, "rotational"); }
  if (D.G) { quiet(() => suivre(D.G, D.c, 10)); quiet(() => D.G.camera.setCamera("minecraft:free", { location: add(D.c, { x: 0, y: 5, z: 0 }), facingLocation: v, easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } })); quiet(() => D.G.spawnParticle("arsenal:cible", v)); if (D.t % 3 === 0) hud(D.G, (EN ? `${touche ? "§a§lYOU ARE HITTING IT" : "§7follow it"} §r§c${jauge}
§8look left or right to aim` : `${touche ? "§a§lTU LE TOUCHES" : "§7suis-le"} §r§c${jauge}\n§8regarde à gauche ou à droite pour viser`), 6); shake(D.G, 0.1, 0.1, "rotational"); }
  if (D.pv <= 0) finir(false); else if (D.t >= DUREE) finir(true);
}
function finir(passe, muet = false) {
  const o = D; D = undefined; if (!o) return; const { dim, F, m } = o, k = Math.min(1, o.t / DUREE); drop(o.ent); const A = o.A, G = o.G, w = add(add(o.c, mul(o.u, -118 * (1 - k))), mul(o.r, o.xm * LARGE * (1 - k * 0.72)));
  if (passe) { report(dim, o.c, "explosion", "explosion_loin", 2, 420, undefined, "basse_enorme"); explode(dim, o.c, { power: 5, radius: 9, dmg: 40, fire: false, size: 2.4, snd: "explosion" }, undefined); quiet(() => percer(F, { ...m, cible: undefined }, o.c, m.v, 1.3)); } else { report(dim, w, "interception", "interception_loin", 1.8, 420); fx(dim, "exp_flash", w, { taille: 3 }); fx(dim, "exp_boule", w, { taille: 1.8 }); if (!muet) quiet(() => remonterTir(F, m)); }
  system.runTimeout(() => { for (const p of [A, G]) if (p) quitterDuel(p); if (muet) return; for (const p of [A, G]) if (p?.isValid) { const gagne = (p === A) === passe; titre(p, gagne ? (EN ? "§l§aWON" : "§l§aGAGNÉ") : (EN ? "§l§cLOST" : "§l§cPERDU"), passe ? (EN ? "§7the missile got through, extra damage" : "§7le missile est passé, dégâts renforcés") : (EN ? "§7the missile is shot down" : "§7le missile est abattu"), 46); own(p, gagne ? "elimine" : "etabli_erreur"); } }, 14);
}
export const enDuel = () => D;
boucle(() => { try { if (D) avancer(); else if (I) inviter(); else if (system.currentTick % 4 === 0) proposer(); } catch (e) { noter(e); quiet(() => finir(false, true)); D = I = undefined; } }, 1);
void world;
