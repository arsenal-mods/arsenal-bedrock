import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { system } from "@minecraft/server";
import { add, fx, len, mul, norm, quiet, report, rnd, sound, sub, viser } from "./main.js";
import { flat, flying, visual, drop } from "./missiles.js";
import { level, shoot } from "./radar.js";
import { hidden } from "./hyper.js";
import { ticks } from "./trajet.js";
import { hostile } from "./hostile.js";
import { pt, vie } from "./forts.js";
import { marche, MUNITIONS, RADAR, tour } from "./etages.js";
import { alim, puissance } from "./courant.js";
import { defcon } from "./defcon.js";
import { infecte } from "./cyber.js";
import { noter, prevenir, recente } from "./zones.js";
import { PLANS } from "./plans.js";
import { trainer } from "./trainee.js";
import { COUL, equipeDe, jeu } from "./equipes.js";
const boucle = boucles("defenses");

// ===================== DÉFENSE EN COUCHES =====================
// De loin en près : alerte satellite au départ, intercepteurs haute altitude, DCA, laser lourd, micro-ondes contre les nuées, et une dernière charge à bout portant.
export const maxHaut = (F) => (tour(F) ? 4 : 2), maxDer = (F) => (tour(F) ? 8 : 4);
/** Événement affiché au mur : 1 départ, 2 tir haut, 3 intercepté, 4 laser, 5 micro-ondes, 6 dernière défense */
export const signal = (F, n) => { const L = vie(F); if (L) L.ev = [n, system.currentTick + 70]; };
/** @type {any[]} */
const hauts = [];
export const nbHauts = () => hauts.length;
const LOURDS = [8, 10, 15, 17, 18, 20];
const cible = (F, m) => !m.plane && !m.rocket && !m.fpv && !m.cam && m.phase !== "crash" && m.dim.id === F.d && m.pos && flat(m.to, F) < PLANS[F.t].R + 60 && hostile(F, m);
const sens = (a, b) => { const v = Math.atan2(b.x - a.x, b.z - a.z), k = Math.round((v / Math.PI) * 4 + 8) % 8; return [(EN ? "the south" : "le sud"), (EN ? "the southeast" : "le sud-est"), (EN ? "the east" : "l'est"), (EN ? "the northeast" : "le nord-est"), (EN ? "the north" : "le nord"), (EN ? "the northwest" : "le nord-ouest"), (EN ? "the west" : "l'ouest"), (EN ? "the southwest" : "le sud-ouest")][k]; };

/** L'équipe qui a tiré, quand il y a plus de deux camps */
const tireur = (m) => { const e = jeu.b?.eq.length > 2 && equipeDe(m.oid); return e ? ` ${COUL[e.c].c}${COUL[e.c].n.toLowerCase()}§f` : ""; };
export function vivreDefenses(F, L, dim, now) {
  if (!recente(F) || !(F.hp > 0 || (F.bat ?? 0) > 0)) return; F.ha ??= maxHaut(F); F.hd ??= maxDer(F); L.mo ??= 100;
  const guide = alim(F, "dca"), voit = alim(F, "radar") && marche(F, RADAR) && !infecte(F, "radar");
  if (now % 20 === 0 && marche(F, MUNITIONS) && puissance(F) > 0) { if (F.ha < maxHaut(F)) F.ha = Math.min(maxHaut(F), F.ha + 1 / 45); if (F.hd < maxDer(F)) F.hd = Math.min(maxDer(F), F.hd + 1 / 25); }
  if (now % 10 === 0 && alim(F, "laser")) L.mo = Math.min(100, L.mo + 4.2);
  if (now % 2 || !flying.length) return; const l = flying.filter((m) => cible(F, m));
  if (voit && now % 10 === 0) for (const m of l) {
    if (m.warhead || m.faux || m.age < 24) continue; m.vuPar ??= new Set(); if (m.vuPar.has(F.id)) continue; m.vuPar.add(F.id); const s = Math.round(ticks(m) / 20); if (s < 4) continue;
    signal(F, 1); noter(F, (EN ? `Launch detected: ${m.M.n}` : `Départ détecté : ${m.M.n}`), "§6"); prevenir(F, (EN ? `§6§lLAUNCH DETECTED §r§f${m.M.n}${tireur(m)}, from ${sens(F, m.from ?? m.pos)} §8- impact in ${s} s` : `§6§lDÉPART DÉTECTÉ §r§f${m.M.n}${tireur(m)}, depuis ${sens(F, m.from ?? m.pos)} §8- impact dans ${s} s`), "radar_alerte", 0.7);
  }
  if (guide && voit && now % 10 === 0 && F.ha >= 1 && F.haut !== false && now >= (L.haT ?? 0)) {
    const c = l.filter((m) => !m.warhead && (m.M.hs || LOURDS.includes(m.v)) && m.phase === "vol" && !hidden(m) && (m.haPar?.[F.id] ?? 0) < 2 && len(sub(m.pos, F)) < 430).map((m) => ({ m, t: ticks(m) })).filter((o) => o.t > 26 && o.t < 420).sort((a, b) => a.t - b.t)[0];
    if (c) { F.ha--; L.haT = now + 26; (c.m.haPar ??= {})[F.id] = (c.m.haPar[F.id] ?? 0) + 1; lancer(F, dim, c.m); }
  }
  if (guide && F.hd >= 1 && F.der !== false) for (const m of l) { if (F.hd < 1 || m.hkPar?.[F.id] || m.far || !(m.phase === "vol" || m.phase === "chute" || m.v === 30) || ticks(m) > 7 || flat(m.pos, F) > PLANS[F.t].R + 26 || m.pos.y < F.y) continue; (m.hkPar ??= {})[F.id] = 1; ultime(F, dim, m); }
  if (now % 10 === 0 && L.mo >= 100 && alim(F, "laser") && F.ondes !== false) { const d = flying.filter((m) => m.plane === "drone" && m.phase !== "crash" && m.dim.id === F.d && hostile(F, m) && len(sub(m.pos, F)) < 80); if (d.length >= 5) ondes(F, L, dim, d); }
}

// ===================== HAUTE ALTITUDE =====================
function lancer(F, dim, m) {
  const from = pt(F, 0, 2, 3), up = { x: 0, y: 1, z: 0 }; signal(F, 2); sound(dim, "trappe", from, 3, 1.2); report(dim, from, "dca_tir", "missile_loin", 2, 300); fx(dim, "gerbe_feu", from, { direction: up }); for (let i = 0; i < 12; i++) fx(dim, "lancement", from, { direction: { x: rnd(1), y: 0.3, z: rnd(1) } });
  hauts.push({ F, dim, m, pos: from, dir: up, speed: 0.9, age: 0, e: visual(dim, "arsenal:intercepteur_haut", from, undefined, up) });
}
const fini = (I) => { drop(I.e); hauts.splice(hauts.indexOf(I), 1); };
boucle(() => {
  for (const I of [...hauts]) { try {
    const { m, dim } = I; I.age++; if (!flying.includes(m) || m.phase === "crash" || I.age > 320) { fx(dim, "exp_fumee", I.pos, { taille: 0.8 }); sound(dim, "eclat_air", I.pos, 3); fini(I); continue; }
    I.speed = Math.min(8.5, I.speed * 1.09 + 0.05); const d = len(sub(m.pos, I.pos)), but = norm(sub(add(m.pos, mul(m.vel, Math.min(30, d / Math.max(2, I.speed)))), I.pos)), k = I.age < 14 ? 0.04 : 0.24; I.dir = norm(add(mul(I.dir, 1 - k), mul(but, k)));
    if (I.age > 14 && d < I.speed + 5) { arriver(I); fini(I); continue; }
    I.pos = add(I.pos, mul(I.dir, I.speed)); quiet(() => { I.e.clearVelocity(); I.e.teleport(I.pos); }); viser(I.e, I.dir, undefined); fx(dim, "flamme_missile", sub(I.pos, I.dir), { direction: mul(I.dir, -1) }); trainer({ dim, pos: I.pos, tp: I.tp, age: 99 }, "trainee_fine", 0, 1); I.tp = I.pos;
  } catch (e) { noter(e); fini(I); } }
}, 1);
function arriver(I) {
  const { m, dim, F } = I, ch = (m.M.hs ? 0.42 : 0.52) * [1.4, 1, 0.8][level()] * (defcon(F) <= 2 ? 1.15 : 1) * (m.ecm ? 0.7 : 1) * (m.flares > 0 ? 0.75 : 1);
  fx(dim, "exp_flash", m.pos, { taille: 3.4 }); fx(dim, "iem_onde", m.pos); report(dim, m.pos, "interception", "interception_loin", 1.8, 460);
  if (Math.random() >= ch) { fx(dim, "exp_fumee", m.pos, { taille: 1.4 }); return; }
  if (m.v === 13) { m.cracks ??= new Set(); m.cracks.add("h" + I.age); if (m.cracks.size < 2) return; }
  signal(F, 3); prevenir(F, (EN ? `§a§lINTERCEPTED AT ALTITUDE §r§f${m.M.n}` : `§a§lINTERCEPTÉ EN ALTITUDE §r§f${m.M.n}`), "menu_ok", 0.7); shoot(m, "haut");
}

// ===================== DERNIÈRE DÉFENSE =====================
function ultime(F, dim, m) {
  F.hd--; signal(F, 6); const ok = m.v !== 13 && Math.random() < (m.M.hs || m.v === 16 ? 0.2 : 0.38), w = add(m.pos, mul(norm(m.vel), 2)), base = pt(F, rnd(8), 1.2, rnd(8)); fx(dim, "exp_flash", base, { taille: 1.4 }); fx(dim, "gerbe_feu", base, { direction: norm(sub(w, base)) });
  for (let k = 0; k < 10; k++) fx(dim, "tracante", base, { direction: norm(add(norm(sub(w, base)), { x: rnd(0.07), y: rnd(0.07), z: rnd(0.07) })), vitesse: 220, duree: 0.25 }); sound(dim, "ciws_fin", base, 3, 1.4); report(dim, w, "eclat_air", "interception_loin", 1.6, 260); fx(dim, "exp_boule", w, { taille: 1.3 });
  if (ok) { signal(F, 3); shoot(m, "derniere"); prevenir(F, (EN ? "§a§lSTOPPED AT THE LAST MOMENT" : "§a§lARRÊTÉ AU DERNIER INSTANT"), "menu_ok", 0.7); }
}

// ===================== MICRO-ONDES =====================
function ondes(F, L, dim, d) {
  L.mo = 0; F.jus = Math.max(0, (F.jus ?? 100) - 20); signal(F, 5); const c = pt(F, 0, 5, 0); sound(dim, "iem", c, 4, 1.5); sound(dim, "brouille", c, 4, 0.6); for (let k = 0; k < 3; k++) system.runTimeout(() => fx(dim, "iem_onde", { ...c, y: c.y + k * 4 }), k * 4); let n = 0;
  for (const m of d.sort((a, b) => len(sub(a.pos, F)) - len(sub(b.pos, F))).slice(0, 12)) if (Math.random() < 0.5) { n++; system.runTimeout(() => { if (!flying.includes(m) || m.phase === "crash") return; fx(dim, "arc_em", m.pos); fx(dim, "etincelles_iem", m.pos, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }); m.hp = 0; shoot(m, "ondes"); }, 3 + n * 2); }
  if (n) prevenir(F, (EN ? `§d§lMICROWAVES §r§f${n} drone${n > 1 ? "s" : ""} fried` : `§d§lMICRO-ONDES §r§f${n} drone${n > 1 ? "s" : ""} grillé${n > 1 ? "s" : ""}`), "brouille_queue", 0.6);
}
export function rearmer(F) { F.ha = maxHaut(F); F.hd = maxDer(F); const L = vie(F); if (L) L.mo = 100; }
/** Une ligne par couche, pour les menus */
export const texteCouches = (F) => { const L = vie(F) ?? {}, g = alim(F, "dca"), z = (on, t) => (on ? t : (EN ? "§4no power" : "§4sans courant")); return (EN ? `§7High altitude: ${z(g, `§f${Math.floor(F.ha ?? maxHaut(F))} / ${maxHaut(F)}`)}
§7Heavy laser: ${z(alim(F, "laser"), `§f${Math.round(F.jus ?? 100)} %`)}
§7Microwaves: ${z(alim(F, "laser"), (L.mo ?? 100) >= 100 ? "§aready" : `§6${Math.round(L.mo)} %`)}
§7Last defense: ${z(g, `§f${Math.floor(F.hd ?? maxDer(F))} / ${maxDer(F)} charges`)}` : `§7Haute altitude : ${z(g, `§f${Math.floor(F.ha ?? maxHaut(F))} / ${maxHaut(F)}`)}\n§7Laser lourd : ${z(alim(F, "laser"), `§f${Math.round(F.jus ?? 100)} %`)}\n§7Micro-ondes : ${z(alim(F, "laser"), (L.mo ?? 100) >= 100 ? "§aprêtes" : `§6${Math.round(L.mo)} %`)}\n§7Dernière défense : ${z(g, `§f${Math.floor(F.hd ?? maxDer(F))} / ${maxDer(F)} charges`)}`); };
