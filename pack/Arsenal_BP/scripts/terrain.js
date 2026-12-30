import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { gens, add, rnd, quiet, fx, sound, own, hud, state, live, giveKit, monde } from "./main.js";
import { flat, visual, drop } from "./missiles.js";
import { friend } from "./radar.js";
import { COUL, equipeDe, jeu, lies } from "./equipes.js";
import { fortEn, pt, sauverForts, tousForts } from "./forts.js";
import { sol as solide } from "./bataille.js";
import { tour } from "./etages.js";
import { absent, occupe } from "./corps.js";
import { ravitailler, toutPret } from "./soutien.js";
import { jauge } from "./reacteur.js";
import { PLANS } from "./plans.js";
import { marquer } from "./partie.js";
const boucle = boucles("terrain");

// ===================== DEHORS : TRACES, LIVRAISONS, OGIVE, PARACHUTE =====================
/** Vrai sol, sous les arbres */
const sol = (dim, x, z) => { const s = solide(dim, x, z); return s && { location: { y: s.y }, eau: s.eau }; };
/** Endroit dégagé : ni arbre au-dessus, ni eau, ni machine */
const degage = (dim, x, z) => { const s = solide(dim, x, z), t = quiet(() => dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })); return !!s && !s.eau && !!t && t.location.y === s.y && !t.typeId.startsWith("arsenal:"); };
/** Premier endroit dégagé parmi des propositions ; à défaut le premier hors de l'eau, sinon le premier */
function choisir(dim, n, proposer) { let sec, un; for (let i = 0; i < n; i++) { const q = proposer(i); un ??= q; if (degage(dim, q.x, q.z)) return q; if (!sec && solide(dim, q.x, q.z)?.eau === false) sec = q; } return sec ?? un; }
const vivant = (p) => p.isValid && !absent(p) && /survival|adventure|creative/i.test(String(p.getGameMode()));
/** @type {any[]} */
let traces = [];
/** Un cratère fume et rougeoie pendant trois minutes */
export function trace(dim, at, force = 1) { if (jeu.b?.phase !== "combat") return; if (traces.some((o) => flat(o, at) < 5)) return; traces.push({ dim, x: at.x, y: at.y, z: at.z, k: force, fin: system.currentTick + 3600 }); if (traces.length > 26) traces.shift(); }
boucle(() => {
  if (!traces.length) return; const now = system.currentTick; traces = traces.filter((o) => o.fin > now && jeu.b);
  for (const o of traces) { const r = (o.fin - now) / 3600; if (Math.random() > 0.2 + r * 0.5) continue; if (!gens().some((p) => p.dimension.id === o.dim.id && flat(p.location, o) < 170)) continue; const w = { x: o.x + rnd(4), y: o.y + 0.4, z: o.z + rnd(4) }; fx(o.dim, r > 0.55 && o.k > 1 ? "colonne_noire" : "fumee_etage", w); if (r > 0.35 && Math.random() < 0.4) fx(o.dim, "braise_vol", w); }
}, 14);

// ---- munitions livrées dehors, une caisse par base
/** @type {any[]} */
let colis = [];
const retirer = (C) => { drop(C.e); colis = colis.filter((o) => o !== C); };
export function livrer(F, B) {
  const dim = monde(F.d), { x, z, r } = choisir(dim, 24, () => { const a = Math.atan2(B.c.z - F.z, B.c.x - F.x) + rnd(1.5), r = PLANS[F.t].R + 20 + Math.random() * 20; return { x: Math.round(F.x + Math.cos(a) * r), z: Math.round(F.z + Math.sin(a) * r), r }; }), s = sol(dim, x, z); if (!s) return false;
  const y = s.location.y + 1, C = { F: F.id, d: F.d, x, z, sol: y, y: Math.min(300, y + 60), e: visual(dim, "arsenal:largage", { x: x + 0.5, y: Math.min(300, y + 60), z: z + 0.5 }), t: 0, h: 0 }; colis.push(C);
  for (const p of gens()) { const m = equipeDe(p.id); if (m?.fort === F.id) { own(p, "jet_loin", 0.6); hud(p, (EN ? `§6§lAMMO DELIVERED §r§7${Math.round(r)} blocks from your base: 8 interceptors, 2 missiles, 3 decoys` : `§6§lMUNITIONS LIVRÉES §r§7à ${Math.round(r)} blocs de ta base : 8 intercepteurs, 2 missiles, 3 leurres`), 100); } else if (m) hud(p, (EN ? "§7An ammo crate is falling near an enemy base: it can be stolen" : "§7Une caisse de munitions tombe près d'une base ennemie : elle se vole"), 80); } return true;
}
function vieColis(C, now) {
  const dim = monde(C.d); C.t++; if (C.y > C.sol) { C.y = Math.max(C.sol, C.y - 0.38); quiet(() => { C.e?.clearVelocity(); C.e?.teleport({ x: C.x + 0.5, y: C.y, z: C.z + 0.5 }); }); if (C.y <= C.sol) { quiet(() => C.e?.setProperty("arsenal:chute", 0)); sound(dim, "crash", { x: C.x, y: C.sol, z: C.z }, 2.4); } return; }
  if (now % 5) return; if (now % 20 === 0) for (let i = 0; i < 6; i++) fx(dim, "voyant", { x: C.x + 0.5, y: C.sol + 2 + i * 1.5, z: C.z + 0.5 }); const on = gens().filter((p) => p.dimension.id === C.d && flat(p.location, { x: C.x + 0.5, z: C.z + 0.5 }) < 2.8 && Math.abs(p.location.y - C.sol) < 3 && vivant(p) && equipeDe(p.id)); if (C.t > 4200) return retirer(C);
  if (!on.length) { C.h = Math.max(0, C.h - 1); return; } if (++C.h < 7) { for (const p of on) { hud(p, (EN ? `§6Opening ${jauge(C.h / 7, 12, "§6")}` : `§6Ouverture ${jauge(C.h / 7, 12, "§6")}`), 12); own(p, "clic", 0.4); } return; }
  const p = on[0], e = equipeDe(p.id), G = tousForts().find((o) => o.id === e.fort), vol = e.fort !== C.F; retirer(C); if (G) ravitailler(G); own(p, "equiper"); const s = jeu.b?.st[p.id]; if (s) s.col = (s.col ?? 0) + 1; for (const q of gens()) { const m = equipeDe(q.id); if (m === e) hud(q, (EN ? "§aBatteries and silos refilled" : "§aBatteries et silos remplis"), 70); else if (m?.fort === C.F && vol) { hud(q, (EN ? `§c${p.name} stole your ammo` : `§c${p.name} a volé tes munitions`), 80); own(q, "bip", 0.8, 0.7); } }
}

// ---- l'ogive au centre : à rapporter chez soi, à pied, repéré par tous
/** @type {any} */
let ogive;
export const porteur = () => ogive?.p;
/** L'ordinateur ramasse l'ogive que personne ne garde */
export function ramasserIA(e) { if (!ogive || ogive.p) return false; const F = tousForts().find((o) => o.id === e.fort); if (!F) return false; drop(ogive.e); ogive = undefined; F.ogive = 1; sauverForts(); return true; }
export function poserOgive(B) {
  if (ogive) return false; const dim = monde(B.d), q = choisir(dim, 60, (i) => ({ x: Math.round(B.c.x + Math.cos(i * 2.4) * Math.sqrt(i) * 2.2), z: Math.round(B.c.z + Math.sin(i * 2.4) * Math.sqrt(i) * 2.2) })), s = sol(dim, q.x, q.z); if (!s) return false; const w = { x: q.x + 0.5, y: s.location.y + 1, z: q.z + 0.5 }; ogive = { d: B.d, w, e: visual(dim, "arsenal:charge", w), t: 0 };
  for (const p of gens()) if (equipeDe(p.id)) { own(p, "corne", 0.7); hud(p, (EN ? "§6§lHEAVY WARHEAD IN THE CENTER §r§7bring it to your base: your next salvo will pierce all twelve floors" : "§6§lOGIVE LOURDE AU CENTRE §r§7rapporte-la à ta base : ta prochaine salve percera les douze étages"), 120); } return true;
}
function lacherOgive() { const O = ogive, p = O.p; O.p = undefined; quiet(() => p?.removeEffect("slowness")); const dim = monde(O.d), y = sol(dim, O.w.x, O.w.z)?.location.y; O.w = { x: O.w.x, y: O.w.y > (y ?? 0) + 3 ? O.w.y : Math.max(O.w.y, (y ?? O.w.y - 1) + 1), z: O.w.z }; quiet(() => { O.e.setProperty("arsenal:porte", 0); O.e.teleport(O.w); }); for (const q of gens()) if (equipeDe(q.id)) hud(q, (EN ? "§6The warhead is on the ground" : "§6L'ogive est à terre"), 60); }
function vieOgive(now) {
  const O = ogive, B = jeu.b; if (!O) return; if (!B || B.phase === "fin") { drop(O.e); ogive = undefined; return; } if (B.phase !== "combat") return; const dim = monde(O.d); O.t++; if (!O.e?.isValid) { O.e = visual(dim, "arsenal:charge", O.w); if (!O.e) return; if (O.p) quiet(() => O.e.setProperty("arsenal:porte", 1)); }
  if (now % 20 === 0) for (const p of gens()) if (p.dimension.id === O.d && equipeDe(p.id) && p !== O.p) quiet(() => p.spawnParticle("arsenal:cible", add(O.w, { x: 0, y: 1.2, z: 0 })));
  if (!O.p) { if (now % 5) return; const p = gens().find((q) => q.dimension.id === O.d && Math.hypot(q.location.x - O.w.x, q.location.y - O.w.y, q.location.z - O.w.z) < 1.8 && vivant(q) && equipeDe(q.id) && !occupe(q)); if (!p) return; O.p = p; quiet(() => O.e.setProperty("arsenal:porte", 1)); own(p, "equiper"); for (const q of gens()) { const m = equipeDe(q.id); if (m) hud(q, q === p ? (EN ? "§6You are carrying the warhead §7- bring it to your base, on foot" : "§6Tu portes l'ogive §7- rapporte-la à ta base, à pied") : lies(q.id, p.id) ? (EN ? `§a${p.name} is carrying the warhead, cover them` : `§a${p.name} porte l'ogive, couvre-le`) : (EN ? `§c${p.name} is carrying the warhead: stop them` : `§c${p.name} porte l'ogive : arrête-le`), 90); } return; }
  const p = O.p; if (!vivant(p) || p.dimension.id !== O.d || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) <= 0 || occupe(p)) return lacherOgive(); const v = p.getViewDirection(), f = Math.hypot(v.x, v.z) || 1; O.w = { ...p.location }; quiet(() => O.e.teleport({ x: p.location.x - (v.x / f) * 0.62, y: p.location.y + 0.55, z: p.location.z - (v.z / f) * 0.62 }, { rotation: { x: 0, y: p.getRotation().y } })); if (now % 20 === 0) quiet(() => p.addEffect("slowness", 30, { amplifier: 0, showParticles: false }));
  const F = fortEn(p.dimension.id, p.location, 3), e = equipeDe(p.id); if (now % 30 === 0) hud(p, (EN ? "§6Warhead on your back §8- bring it inside your base's walls" : "§6Ogive sur le dos §8- ramène-la dans l'enceinte de ta base"), 40); if (!F || e?.fort !== F.id) return; drop(O.e); ogive = undefined; quiet(() => p.removeEffect("slowness")); F.ogive = 1; toutPret(F); sauverForts(); const s = B.st[p.id]; if (s) s.ogi = (s.ogi ?? 0) + 1; marquer(e, "ogives");
  for (const q of gens()) { const m = equipeDe(q.id); if (!m) continue; own(q, m === e ? "elimine" : "alarme_combat", 0.8); hud(q, m === e ? (EN ? "§a§lHEAVY WARHEAD ON BOARD §r§7your next salvo pierces everything" : "§a§lOGIVE LOURDE À BORD §r§7ta prochaine salve perce tout") : (EN ? `§4§lWARHEAD DELIVERED §r§cto the ${COUL[e.c].n.toLowerCase()} base: their next missile pierces everything` : `§4§lOGIVE LIVRÉE §r§cà la base ${COUL[e.c].n.toLowerCase()} : leur prochain missile perce tout`), 110); }
}

// ---- parachute
/** @type {Map<string, any>} */
const sauts = new Map();
/** Largue un joueur au-dessus des environs de la base visée */
export function parachuter(p, t) {
  if (!p?.isValid || sauts.has(p.id)) return; const dim = p.dimension, a = Math.random() * 6.283, G = tousForts().find((o) => o.d === dim.id && !friend(o.o, p.id) && flat(o, { x: t.cx, z: t.cz }) < PLANS[o.t].R + 34), r = G ? PLANS[G.t].R + 34 : 12, x = t.ici ? t.cx + 0.5 : (G?.x ?? t.cx) + 0.5 + Math.cos(a) * r, z = t.ici ? t.cz + 0.5 : (G?.z ?? t.cz) + 0.5 + Math.sin(a) * r, o_ = t.vise ?? { x: t.cx, z: t.cz }, s = /** @type {any} */ (state(p)); s.menu = system.currentTick + 30; own(p, "jet", 0.8, 0.8); quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.3, holdTime: 0.7, fadeOutTime: 0.5 } }));
  system.runTimeout(() => { if (!p.isValid) return; const y = Math.min(312, (sol(dim, x, z)?.location.y ?? 70) + 96); quiet(() => { p.addEffect("slow_falling", 30, { showParticles: false }); p.teleport({ x, y, z }, { dimension: dim, facingLocation: { x: o_.x, y: y - 60, z: o_.z } }); }); own(p, "tu95_loin", 0.8); sauts.set(p.id, { p, t: system.currentTick, e: undefined }); hud(p, (EN ? "§6Free fall §8- the parachute opens by itself" : "§6Chute libre §8- la voile s'ouvre toute seule"), 60); }, 9);
}
boucle(() => {
  const now = system.currentTick; for (const C of [...colis]) quiet(() => (jeu.b ? jeu.b.phase === "combat" && !jeu.b.pause && vieColis(C, now) : retirer(C))); quiet(() => vieOgive(now));
  for (const [id, S] of sauts) { const p = S.p, k = now - S.t, fin = () => { sauts.delete(id); if (S.e) { live.delete(S.e.id); quiet(() => S.e.remove()); } quiet(() => { p.addEffect("slow_falling", 24, { showParticles: false }); p.addEffect("resistance", 30, { amplifier: 4, showParticles: false }); }); }; // la voile se détache une fois au sol, jamais avant if (!p.isValid || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) <= 0) { fin(); continue; }
    const h = quiet(() => rayBloc(p.dimension, p.location, { x: 0, y: -1, z: 0 }, { maxDistance: 120, includePassableBlocks: false, includeLiquidBlocks: true })), haut = h ? p.location.y - h.block.location.y - 1 : 120; if (k > 12 && (p.isOnGround || haut < 0.4 || p.isInWater)) { fin(); sound(p.dimension, "impact_terre", p.location, 1.4); continue; }
    if (!S.e && (haut < 58 || k > 50)) { S.e = quiet(() => p.dimension.spawnEntity("arsenal:voile", p.location)); if (S.e) live.add(S.e.id); sound(p.dimension, "souffle", p.location, 1.6, 0.8); } if (S.e) { quiet(() => S.e.teleport(p.location, { rotation: { x: 0, y: p.getRotation().y } })); if (k % 10 === 0) quiet(() => p.addEffect("slow_falling", 20, { showParticles: false })); } else if (k % 5 === 0) fx(p.dimension, "vapeur", add(p.location, { x: 0, y: 2, z: 0 }), { direction: { x: 0, y: 1, z: 0 } }); if (k > 900) fin(); }
}, 1);
world.afterEvents.entityDie.subscribe(({ deadEntity }) => { if (ogive?.p && ogive.p.id === deadEntity.id) lacherOgive(); });
world.beforeEvents.playerLeave.subscribe(({ player }) => { if (ogive?.p?.id === player.id) system.run(() => { if (ogive) { ogive.p = undefined; quiet(() => ogive.e.setProperty("arsenal:porte", 0)); } }); const S = sauts.get(player.id); if (S) { sauts.delete(player.id); system.run(() => quiet(() => S.e?.remove())); } });
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && (entity.typeId === "arsenal:charge" || entity.typeId === "arsenal:voile") && !live.has(entity.id)) entity.remove(); }), 6));
/** Repères des objets dehors, pour la barre du haut */
export const reperes = () => [...colis.map((C) => ({ x: C.x, y: C.sol, z: C.z, k: "colis", F: C.F })), ...(ogive ? [{ ...ogive.w, k: "ogive" }] : [])];
export const caisses = () => colis;
/** Tout enlever, à la fin d'une bataille */
export function nettoyer() { for (const C of [...colis]) retirer(C); if (ogive) { drop(ogive.e); quiet(() => ogive.p?.removeEffect("slowness")); ogive = undefined; } traces = []; }
