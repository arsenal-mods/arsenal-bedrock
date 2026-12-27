import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EasingType, GameMode } from "@minecraft/server";
import { add, explode, fx, gens, hud, len, live, mul, norm, own, quiet, report, rnd, shake, sound, state, sub, world_, viser, monde } from "./main.js";
import { COUL, enLigne, equipeDe, jeu } from "./equipes.js";
import { bases, drop, flat, visual } from "./missiles.js";
import { at, sauverForts } from "./forts.js";
import { etages, nomEtage, quandEtage, tour } from "./etages.js";
import { quandBlesse } from "./reacteur.js";
import { lever, ravitailler, toutPret } from "./soutien.js";
import { absent, occupe, quitter, rentrer, suivre, ecran } from "./corps.js";
import { rappel } from "./corps.js";
import { de, dit, essaim, fort, nom, save, sol, stat, titre, tous, zone } from "./bataille.js";
const boucle = boucles("moments");

// ===================== LES MOMENTS FORTS =====================
// Un départ rapide, un convoi à prendre, une dernière salve quand le réacteur lâche, des dégâts qui montent, et le film des plus beaux coups.
const debout = (B) => B.eq.filter((/** @type {any} */ e) => !e.out), joueur = (id) => gens().find((p) => p.id === id), barre = (k, n = 10, a = "§a", b = "§8") => { const v = Math.max(0, Math.min(n, Math.round(k * n))); return a + "■".repeat(v) + b + "□".repeat(n - v); };

/** Début du combat : tout est prêt, et on dit quoi faire */
export function ouverture(B) {
  for (const e of debout(B)) { const F = fort(e); if (F) toutPret(F); } if (B.froid) return;
  system.runTimeout(() => { if (jeu.b === B) for (const p of gens()) { const e = equipeDe(p.id); if (e && !e.ia && !occupe(p)) { own(p, "menu_ok"); hud(p, enLigne() ? (EN ? "§a§lTRAIN, DEFENSE OR STRIKE? §r§7take the train outside, or look for their three organs" : "§a§lTRAIN, DÉFENSE OU FRAPPE ? §r§7prends le train dehors, ou cherche ses trois organes") : (EN ? "§a§lYOUR SILOS ARE READY §r§7Command Radio, then Support: fire now" : "§a§lTES SILOS SONT PRÊTS §r§7émetteur, puis Soutiens : tire maintenant"), 140); } } }, 90);
}
/** Passé six ou huit minutes, chaque coup compte de plus en plus : jamais de limite de temps, mais une vraie fin */
export const debutMontee = (B) => (B.eq.length > 2 ? 360 : 480);
export const montee = (B) => (!B || B.opts.usure === false ? 1 : 1 + Math.min(1.2, Math.max(0, ((B.ecoule ?? 0) - debutMontee(B)) / 60) * (B.eq.length > 2 ? 0.11 : 0.07)) + (B.eq.length > 2 ? 0.25 * B.eq.filter((/** @type {any} */ e) => e.out).length : 0));

// ===================== CE QU'ON RESSENT =====================
/** Un coup au but : son net qui monte quand on enchaîne, petite secousse, et l'état de l'étage touché */
function touche(F, i, n, qui, quoi, casse) {
  const B = jeu.b; if (!B || B.phase !== "combat") return; const e = B.eq.find((/** @type {any} */ q) => q.fort === F.id), a = qui && equipeDe(qui); if (!e || !a || a === e) return; garder(B, F, i, n * (casse ? 1.6 : 1), qui, quoi, a); const N = B.final; if (N?.bar > 0 && a.c === N.e) N.mal = (N.mal ?? 0) + n;
  const p = joueur(qui); if (!p) return; const s = /** @type {any} */ (state(p)), now = system.currentTick; s.chaine = now - (s.chaineT ?? -999) < 240 ? Math.min(8, (s.chaine ?? 0) + 1) : 0; s.chaineT = now; if (absent(p)) return;
  own(p, "impact_metal", casse ? 0.9 : 0.55, 0.85 + s.chaine * 0.09); shake(p, casse ? 0.34 : 0.14, casse ? 0.35 : 0.18, "rotational"); if (casse) system.runTimeout(() => own(p, "explosion_sourd", 0.6, 0.8), 5);
  const h = i >= 0 ? (etages(F)[i]?.h ?? 0) / 100 : Math.max(0, F.hp) / 1000; hud(p, (EN ? `${casse ? "§a§lDESTROYED" : "§a§lHIT"} §r${COUL[e.c].c}${COUL[e.c].n} §f${i >= 0 ? `floor ${i + 1}, ${nomEtage(F, i).toLowerCase()}` : "reactor"} ${barre(h, 10, h > 0.5 ? "§a" : h > 0.2 ? "§6" : "§c")}${s.chaine > 0 ? ` §6x${s.chaine + 1}` : ""}` : `${casse ? "§a§lDÉTRUIT" : "§a§lTOUCHÉ"} §r${COUL[e.c].c}${COUL[e.c].n} §f${i >= 0 ? `étage ${i + 1}, ${nomEtage(F, i).toLowerCase()}` : "réacteur"} ${barre(h, 10, h > 0.5 ? "§a" : h > 0.2 ? "§6" : "§c")}${s.chaine > 0 ? ` §6x${s.chaine + 1}` : ""}`), 70);
}
/** Les plus beaux coups de la partie, pour le film de la fin */
function garder(B, F, i, n, qui, quoi, a) { if (!(n > 9)) return; const l = (B.beaux ??= []), t = B.ecoule ?? 0, o = l.find((/** @type {any} */ q) => q.f === F.id && t - q.t < 12); if (o) { o.n += n * 0.6; if (i >= 0 && n > (o.m ?? 0)) { o.i = i; o.m = n; o.quoi = quoi; } return; } l.push({ f: F.id, i, n, m: n, qui: joueur(qui)?.name ?? (EN ? "the computer" : "l'ordinateur"), c: a.c, quoi: String(quoi ?? "tir"), t }); l.sort((/** @type {any} */ x, /** @type {any} */ y) => y.n - x.n); l.length = Math.min(l.length, 5); }
system.run(() => { quandEtage.push((F, i, n, qui, quoi, casse) => touche(F, i, n, qui, quoi, casse)); quandBlesse.push((F, n, qui, quoi) => { if (n > 4) touche(F, -1, n / 10, qui, quoi, false); }); });

// ===================== LE BAROUD D'HONNEUR =====================
const BAROUD = 45, SEUIL = 85;
/** Le réacteur lâche pour la première fois : quarante-cinq secondes, tous les silos prêts, une dernière salve */
export function baroud(F, e, N) {
  const B = jeu.b; if (e.baroud || B.vague || B.opts.mode !== undefined) return; e.baroud = true; N.bar = BAROUD; N.mal = 0; F.hp = 1; for (const b of bases) if (b.lot === F.id) b.emp = 0; toutPret(F); ravitailler(F); sauverForts(); save();
  system.runTimeout(() => { if (jeu.b !== B) return; for (const p of gens()) { const m = equipeDe(p.id); if (!m) continue; titre(p, m === e ? (EN ? "§l§6FINAL SALVO" : "§l§6BAROUD D'HONNEUR") : (EN ? `§l${COUL[e.c].c}FINAL SALVO` : `§l${COUL[e.c].c}BAROUD D'HONNEUR`), m === e ? (EN ? "§7all your silos are ready: 45 seconds to hit hard and survive" : "§7tous tes silos sont prêts : 45 secondes pour frapper fort et survivre") : (EN ? `§7${COUL[e.c].n.toLowerCase()} fires everything it has left, hold for 45 seconds` : `§7${COUL[e.c].n.toLowerCase()} tire tout ce qui lui reste, tiens 45 secondes`), 90); own(p, "corne", 1, 0.8); } }, 40); dit((EN ? `§6[FINAL SALVO] §fThe ${nom(e)} §freactor is failing§7: one last 45-second salvo can still save it` : `§6[BAROUD] §fLe réacteur ${nom(e)} §flâche§7 : une dernière salve de 45 secondes peut encore la sauver`));
}
/** Chaque seconde du baroud ; vrai tant qu'il dure. « gagne » relance le réacteur */
export function vivreBaroud(F, e, N, gagne) {
  if (!(N.bar > 0)) return false; const B = jeu.b; N.bar--; F.hp = 1; const k = Math.min(1, (N.mal ?? 0) / SEUIL);
  for (const p of gens()) { const m = equipeDe(p.id); if (!m || p.dimension.id !== B.d) continue; if (m === e) { hud(p, (EN ? `§6§lFINAL SALVO ${N.bar} s §r§7damage ${barre(k, 14, "§6")} §7fill the bar to survive` : `§6§lBAROUD ${N.bar} s §r§7dégâts ${barre(k, 14, "§6")} §7remplis la barre pour survivre`), 25); own(p, "bip", 0.4, N.bar < 10 ? 1.5 : 1); } else if (N.bar % 3 === 0) hud(p, (EN ? `§6Final salvo, ${COUL[e.c].n.toLowerCase()}: ${N.bar} s §8- §7defend yourself` : `§6Baroud ${COUL[e.c].n.toLowerCase()} : ${N.bar} s §8- §7défends-toi`), 50); }
  if (e.ia && N.bar % 11 === 5) { const l = debout(B).filter((/** @type {any} */ q) => q !== e), G = l[Math.floor(Math.random() * l.length)], H = G && fort(G); if (H) { quiet(() => essaim(F, H, undefined, 6 + 3 * (B.opts.ia ?? 1))); e.next = B.ecoule; } }
  if ((N.mal ?? 0) >= SEUIL) { N.bar = 0; F.hp = 0; gagne((EN ? "the last salvo hit home" : "la dernière salve a porté")); return true; }
  if (N.bar <= 0) { F.hp = 0; save(); for (const p of gens()) { const m = equipeDe(p.id); if (m) hud(p, m === e ? (EN ? "§4The salvo was not enough: stop them from placing the antenna" : "§4La salve n'a pas suffi : empêche-les de poser l'antenne") : (EN ? "§aThe final salvo is over: finish them" : "§aLe baroud est passé : à toi de finir"), 80); } } return true;
}

// ===================== LE CONVOI =====================
// Un camion traverse la carte. Rester à côté le détourne vers ta base ; arrivé, il livre des charges perforantes et répare. Les autres peuvent le reprendre, ou le détruire.
const PV_C = 260, PRISE = 5, VITE = 0.19;
/** @type {any} */
let camion;
export function convoi(B, dim) {
  if (B.conv || debout(B).length < 2) return false; const R = 86, libre = (/** @type {number} */ q) => Math.min(...debout(B).flatMap((/** @type {any} */ e) => { const G = fort(e); return G ? [1, -1].map((s) => Math.hypot(B.c.x + s * Math.cos(q) * R - G.x, B.c.z + s * Math.sin(q) * R - G.z)) : []; })), g0 = Math.random() * 6.283, a = Array.from({ length: 16 }, (_, i) => g0 + i * 0.3927).sort((u, v) => libre(v) - libre(u))[Math.floor(Math.random() * 2)], A = { x: B.c.x + Math.cos(a) * R, z: B.c.z + Math.sin(a) * R }, s = sol(dim, A.x, A.z) ?? sol(dim, B.c.x + Math.cos(a) * 34, B.c.z + Math.sin(a) * 34); if (!s) return false;
  B.conv = { x: A.x, y: s.y + 1, z: A.z, bx: B.c.x - Math.cos(a) * R, bz: B.c.z - Math.sin(a) * R, pv: PV_C, c: 0, p: 0, j: 0, t: 0 }; save(); zone("bat_cv", dim, A.x, A.z, 14);
  dit((EN ? "§e[CONVOY] §7An armored truck is crossing the map. Stay next to it for five seconds to divert it to your base: piercing charges and repairs" : "§e[CONVOI] §7Un camion blindé traverse la carte. Reste cinq secondes à côté pour le détourner vers ta base : charges perforantes et réparations")); tous((p) => { titre(p, (EN ? "§l§eCONVOY" : "§l§eCONVOI"), (EN ? "§7divert it to your base, or destroy it" : "§7détourne-le vers ta base, ou détruis-le"), 80); own(p, "corne", 0.8, 1.2); }); return true;
}
const finConvoi = (B) => { B.conv = undefined; if (camion) drop(camion); camion = undefined; quiet(() => world.tickingAreaManager.removeTickingArea("bat_cv")); save(); };
/** Vingt fois par seconde : il roule, suit le relief, contourne les bases */
function rouler() {
  const B = jeu.b, C = B?.conv; if (!C) { if (camion) { drop(camion); camion = undefined; } return; } if (B.phase !== "combat") { if (B.phase === "fin") finConvoi(B); return; } if (B.pause) return; const dim = monde(B.d), now = system.currentTick; C.t++;
  const m = C.c && B.eq.find((/** @type {any} */ e) => e.c === C.c), F = m && !m.out && fort(m), but = F ? { x: F.x, z: F.z } : { x: C.bx, z: C.bz }; if (C.c && !F) { C.c = 0; return; } let dx = but.x - C.x, dz = but.z - C.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  for (const e of B.eq) { const G = fort(e); if (!G || G === F) continue; const vx = C.x - G.x, vz = C.z - G.z, r = Math.hypot(vx, vz) || 1; if (r < 34) { const k = (34 - r) / 14, s = dx * -vz + dz * vx > 0 ? 1 : -1; dx += (vx / r) * k + ((-vz * s) / r) * 0.9; dz += (vz / r) * k + ((vx * s) / r) * 0.9; } } const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
  C.ux = (C.ux ?? dx) * 0.93 + dx * 0.07; C.uz = (C.uz ?? dz) * 0.93 + dz * 0.07; const arret = C.h > now ? 0 : 1; C.x += C.ux * VITE * arret; C.z += C.uz * VITE * arret;
  if (C.t % 4 === 0) { const s = sol(dim, C.x + C.ux * 2, C.z + C.uz * 2); if (s) C.yb = s.y + 1; } C.yb ??= C.y; C.y += Math.max(-0.3, Math.min(0.3, (C.yb - C.y) * 0.16)); if (C.t % 100 === 0) zone("bat_cv", dim, C.x, C.z, 14);
  const w = { x: C.x, y: C.y, z: C.z }, yaw = (Math.atan2(-C.ux, C.uz) * 180) / Math.PI; if (!camion?.isValid) { for (const e of quiet(() => dim.getEntities({ type: "arsenal:convoi" })) ?? []) quiet(() => { live.delete(e.id); e.remove(); }); camion = visual(dim, "arsenal:convoi", w); } quiet(() => camion?.teleport(w, { rotation: { x: 0, y: yaw } })); if (C.t % 3 === 0) fx(dim, "gerbe_terre", add(w, { x: -C.ux * 4 + rnd(2), y: 0.2, z: -C.uz * 4 + rnd(2) })); if (C.t % 24 === 0) sound(dim, "monte_charge", w, 2, 0.62);
  if (F && d < 24) return livrer(B, m, F, dim, w); if (!C.c && d < 6) { dit((EN ? "§e[CONVOY] §7The truck has left the map" : "§e[CONVOI] §7Le camion a quitté la carte")); return finConvoi(B); } if (now % 20) return; seconde(B, C, dim, w);
}
function seconde(B, C, dim, w) {
  const on = gens().filter((p) => p.dimension.id === B.d && equipeDe(p.id) && !absent(p) && len(sub(p.location, w)) < 7 && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0 && String(quiet(() => p.getGameMode())) !== "Spectator" && !equipeDe(p.id).out), eq = [...new Set(on.map((p) => equipeDe(p.id)))]; quiet(() => camion?.setProperty("arsenal:etat", C.c ? 1 : C.pv < 90 ? 2 : 0));
  if (eq.length === 1 && eq[0].c !== C.c) { C.j = C.p === eq[0].c ? C.j + 1 : 1; C.p = eq[0].c; for (const p of on) { hud(p, (EN ? `§eConvoy §f${barre(C.j / PRISE, PRISE, "§e")}` : `§eConvoi §f${barre(C.j / PRISE, PRISE, "§e")}`), 25); own(p, "servo", 0.5, 0.8 + C.j / 12); } if (C.j >= PRISE) prendre(B, C, eq[0], dim, w); } else if (eq.length > 1) for (const p of on) hud(p, (EN ? "§6Convoy contested" : "§6Convoi disputé"), 25); else if (!on.length) { C.j = 0; const l = debout(B).filter((/** @type {any} */ e) => e.ia && e.c !== C.c); if (l.length && C.t > 500 && Math.random() < (C.c ? 0.006 : 0.03) * (1 + (B.opts.ia ?? 1))) prendre(B, C, l[Math.floor(Math.random() * l.length)], dim, w); }
  if (C.t % 340 < 20) for (const p of gens()) if (p.dimension.id === B.d && equipeDe(p.id) && !occupe(p)) hud(p, (EN ? `§eConvoy ${C.c ? `§7held by ${COUL[C.c].c}${COUL[C.c].n}` : "§7no owner"} §8- §f${Math.round(flat(p.location, w))} m §8| §7armor ${Math.round((C.pv / PV_C) * 100)}%` : `§eConvoi ${C.c ? `§7aux mains de ${COUL[C.c].c}${COUL[C.c].n}` : "§7sans maître"} §8- §f${Math.round(flat(p.location, w))} m §8| §7blindage ${Math.round((C.pv / PV_C) * 100)} %`), 45); for (let i = 0; i < 5; i++) fx(dim, "voyant", add(w, { x: 0, y: 4.5 + i * 1.8, z: 0 }));
}
function prendre(B, C, e, dim, w) { C.c = e.c; C.j = 0; C.h = system.currentTick + 30; save(); sound(dim, "verrou", w, 5); dit((EN ? `§e[CONVOY] §7Diverted by ${nom(e)}` : `§e[CONVOI] §7Détourné par ${nom(e)}`)); for (const p of gens()) { const m = equipeDe(p.id); if (m) { own(p, m === e ? "menu_ok" : "alerte_critique", 0.7); hud(p, m === e ? (EN ? "§a§lTHE CONVOY IS YOURS §r§7escort it to your base" : "§a§lCONVOI À TOI §r§7escorte-le jusqu'à ta base") : (EN ? `§e${COUL[e.c].n} is taking the convoy home §8- §7take it back or destroy it` : `§e${COUL[e.c].n} ramène le convoi §8- §7reprends-le ou détruis-le`), 90); } } }
function livrer(B, e, F, dim, w) {
  finConvoi(B); e.perf = (B.ecoule ?? 0) + 75; toutPret(F); lever(F, 8, 300); if (tour(F)) for (const o of etages(F)) if (!o.p) o.h = Math.min(100, o.h + 20); sauverForts(); save(); fx(dim, "exp_flash", w, { taille: 2 }); for (const p of de(e)) { const s = stat(p); s.cv = (s.cv ?? 0) + 1; }
  dit((EN ? `§e[CONVOY] §7Delivered to ${nom(e)}§7: damage up by half for 75 seconds, floors repaired by 20%` : `§e[CONVOI] §7Livré à ${nom(e)}§7 : dégâts moitié plus forts pendant 75 secondes, étages réparés de 20 %`)); for (const p of gens()) { const m = equipeDe(p.id); if (m) { titre(p, m === e ? (EN ? "§l§aCONVOY DELIVERED" : "§l§aCONVOI LIVRÉ") : (EN ? `§l§e${COUL[e.c].n.toUpperCase()} HAS THE CONVOY` : `§l§e${COUL[e.c].n.toUpperCase()} A LE CONVOI`), m === e ? (EN ? "§7piercing charges for 75 seconds: fire everything" : "§7charges perforantes 75 secondes : tire tout") : (EN ? "§7its hits do half as much damage again for 75 seconds" : "§7ses coups font moitié plus mal pendant 75 secondes"), 80); own(p, m === e ? "elimine" : "alarme_combat", 0.8); } }
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId !== "arsenal:convoi") return; if (!e.isValid) return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const B = jeu.b, C = B?.conv, p = /** @type {any} */ (damageSource?.damagingEntity); if (!C || (p && C.c && equipeDe(p.id)?.c === C.c)) return; C.pv -= Math.min(70, damage); fx(e.dimension, "etincelles", add(e.location, { x: rnd(2), y: 1.6, z: rnd(2) }), { direction: { x: rnd(1), y: 0.7, z: rnd(1) } }); if (p?.typeId === "minecraft:player") hud(p, (EN ? `§eConvoy ${barre(C.pv / PV_C, 12, "§c")}` : `§eConvoi ${barre(C.pv / PV_C, 12, "§c")}`), 25);
  if (C.pv <= 0) { const dim = e.dimension, w = { ...e.location }; finConvoi(B); explode(dim, add(w, { x: 0, y: 1, z: 0 }), { power: 5, radius: 10, dmg: 40, fire: true, size: 2.6, snd: "explosion" }, undefined); fx(dim, "coeur_feu", w, { taille: 2.4 }); dit((EN ? `§e[CONVOY] §7Destroyed${p?.typeId === "minecraft:player" ? ` by §f${p.name}` : ""}, nobody gets the cargo` : `§e[CONVOI] §7Détruit${p?.typeId === "minecraft:player" ? ` par §f${p.name}` : ""}, personne n'aura la cargaison`)); }
});
boucle(() => quiet(rouler), 1);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === "arsenal:convoi" && entity.id !== camion?.id && !live.has(entity.id)) entity.remove(); }), 6));

// ===================== LE FILM DE LA FIN =====================
const PLAN_ = 92;
/** Rejoue au ralenti les trois plus beaux coups ; renvoie la durée en battements */
export function meilleurs(B) {
  const l = [...(B.beaux ?? [])].slice(0, 3).reverse(), vus = /** @type {any[]} */ ([]), dim = monde(B.d); if (!l.length || world_("loin") === false) return 0; const qui = gens().filter((p) => p.dimension.id === B.d && equipeDe(p.id)); if (!qui.length) return 0;
  const noir = (p, h) => quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.15, holdTime: h, fadeOutTime: 0.35 } })); for (const p of qui) { quiet(() => rappel.get(p.id)?.(" ")); if (absent(p)) rentrer(p); state(p).menu = system.currentTick + 100000; noir(p, 0.5); } system.runTimeout(() => { for (const p of qui) if (p.isValid && (String(quiet(() => p.getGameMode())) === GameMode.Spectator || quitter(p))) vus.push(p); else state(p).menu = 0; }, 5);
  const t0 = system.currentTick; /** @type {any} */ let P; const fini = () => { system.clearRun(run); if (P?.e) drop(P.e); for (const p of qui) quiet(() => { if (!p.isValid) return; noir(p, 0.3); p.camera.clear(); if (absent(p)) rentrer(p); state(p).menu = system.currentTick + 8; }); };
  const run = boucle(() => {
    const t = system.currentTick - t0 - 8, k = Math.floor(t / PLAN_), u = t % PLAN_; if (t < 0) return; if (k >= l.length || jeu.b !== B) return fini(); const o = l[k];
    if (u === 0) { const F = B.eq.map((/** @type {any} */ e) => fort(e)).find((/** @type {any} */ G) => G?.id === o.f); if (!F) return; const a = Math.random() * 6.283, c = at(F, 5, 0, 0), s = sol(dim, c.x, c.z), but = { x: c.x + 0.5, y: Math.max(F.y - 3, Math.min(F.y + 2, s?.y ?? F.y)) + 1, z: c.z + 0.5 }, dir = norm({ x: Math.cos(a), y: -1.5, z: Math.sin(a) }); if (P?.e) drop(P.e); P = { but, dir, a: a + 1.9, e: visual(dim, "arsenal:missile_tw", sub(but, mul(dir, 62)), undefined, dir) }; for (const p of vus) { noir(p, 0.12); titre(p, `§l${COUL[o.c].c}N° ${l.length - k}  ${o.qui.toUpperCase()}`, (EN ? `§f${o.quoi}§7${o.i >= 0 ? `, floor ${o.i + 1}, ${nomEtage(F, o.i).toLowerCase()}` : ", reactor"} §8- §7at ${Math.floor(o.t / 60)} min ${o.t % 60} s` : `§f${o.quoi}§7${o.i >= 0 ? `, étage ${o.i + 1}, ${nomEtage(F, o.i).toLowerCase()}` : ", réacteur"} §8- §7à ${Math.floor(o.t / 60)} min ${o.t % 60} s`), 62); own(p, "verrou", 0.7, 0.7); } }
    if (!P) return; const vol = 52, x = Math.min(1, u / vol), pos = sub(P.but, mul(P.dir, 62 * (1 - x))), A = P.a + u * 0.0045, r = 30 - u * 0.05, cam = { x: P.but.x + Math.cos(A) * r, y: P.but.y + 13, z: P.but.z + Math.sin(A) * r }, vise = u < vol ? { x: P.but.x * 0.6 + pos.x * 0.4, y: P.but.y * 0.62 + pos.y * 0.38, z: P.but.z * 0.6 + pos.z * 0.4 } : P.but;
    if (u < vol) { quiet(() => P.e?.teleport(pos)); viser(P.e, P.dir, undefined); fx(dim, "flamme_missile", sub(pos, mul(P.dir, 2)), { direction: mul(P.dir, -1) }); if (u % 2 === 0) fx(dim, "sillage_feu", sub(pos, mul(P.dir, 2.4)), { direction: mul(P.dir, -1) }); if (u % 7 === 0) for (const p of vus) own(p, "souffle", 0.25, 0.5); }
    if (u === vol) { if (P.e) drop(P.e); P.e = undefined; fx(dim, "exp_flash", P.but, { taille: 6 }); fx(dim, "coeur_feu", P.but, { taille: 3.4 }); fx(dim, "coeur_onde", P.but, { taille: 8 }); fx(dim, "exp_debris", P.but, { taille: 2 }); for (let i = 0; i < 14; i++) fx(dim, "etincelles", P.but, { direction: { x: rnd(1), y: 0.5 + Math.random(), z: rnd(1) } }); report(dim, P.but, "explosion", "explosion_loin", 1.8, 260, undefined, "basse_enorme"); for (const p of vus) shake(p, 0.7, 0.6, "positional"); }
    for (const p of vus) quiet(() => { if (!p.isValid) return; suivre(p, cam, 5); ecran(p); p.camera.setCamera("minecraft:free", { location: cam, facingLocation: vise, ...(u < 2 ? {} : { easeOptions: { easeTime: 0.12, easeType: EasingType.Linear } }) }); });
  }, 1); return l.length * PLAN_ + 30;
}
/** Un titre pour chacun, quand il y a de quoi */
export function palmares(B) { const S = Object.values(B.st), l = [], meilleur = (f, t, u) => { const o = [...S].sort((a, b) => f(b) - f(a))[0]; if (o && f(o) > 0) l.push(`§6★ ${t}§7 : §f${o.n}§7, ${u(f(o))}`); }; meilleur((s) => s.et ?? 0, (EN ? "Wrecker" : "Démolisseur"), (n) => (EN ? `${n} floor${n > 1 ? "s" : ""} knocked out` : `${n} étage${n > 1 ? "s" : ""} en panne`)); meilleur((s) => s.tr ?? 0, (EN ? "Station master" : "Chef de gare"), (n) => (EN ? `${n} train${n > 1 ? "s" : ""} brought to the enemy` : `${n} train${n > 1 ? "s" : ""} amené${n > 1 ? "s" : ""} chez l'ennemi`)); meilleur((s) => s.i ?? 0, (EN ? "Human shield" : "Bouclier humain"), (n) => `${n} interception${n > 1 ? "s" : ""}`); meilleur((s) => s.k ?? 0, (EN ? "Shooter" : "Tireur"), (n) => (EN ? `${n} kill${n > 1 ? "s" : ""}` : `${n} élimination${n > 1 ? "s" : ""}`)); meilleur((s) => s.vol ?? 0, (EN ? "Cell thief" : "Voleur de noyau"), (n) => (EN ? `${n} power cell${n > 1 ? "x" : ""}` : `${n} noyau${n > 1 ? "x" : ""}`)); meilleur((s) => s.cv ?? 0, (EN ? "Trucker" : "Routier"), (n) => (EN ? `${n} convoy${n > 1 ? "s" : ""} delivered` : `${n} convoi${n > 1 ? "s" : ""} livré${n > 1 ? "s" : ""}`)); if (l.length) dit(l.join("\n")); }
export function fermerMoments() { if (camion) drop(camion); camion = undefined; quiet(() => world.tickingAreaManager.removeTickingArea("bat_cv")); }
