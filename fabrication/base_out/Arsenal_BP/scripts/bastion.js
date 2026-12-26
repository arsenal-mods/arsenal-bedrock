import { world, system } from "@minecraft/server";
import { gens, add, norm, rnd, quiet, fx, sound, own, hud, explode, IGNORE } from "./main.js";
import { bases, flat, flying, icon, top } from "./missiles.js";
import { friend, shoot } from "./radar.js";
import { deviate, ticks } from "./trajet.js";
import { hidden } from "./hyper.js";
import { hoist, lift, thud } from "./machines.js";
import { smoke } from "./plus.js";
import { camById, regardee } from "./cameras.js";
import { neuf } from "./forts.js";
import { tenir } from "./reacteur.js";
import { salleOccupee } from "./mur.js";
import { tour, vivreEtages } from "./etages.js";
import { vivreCanon } from "./canon.js";
import { laser } from "./assaut.js";
import { discret, jeu } from "./equipes.js";
import { hostile, intrusDe, retour } from "./hostile.js";

// ===================== MÉCANISMES D'UNE BASE SOUTERRAINE =====================
// Au calme, rien ne dépasse. En alerte : trappes, monte-charge, filets, mâts brouilleurs, leurres, fumée, bornes.
const OPEN = 20, NET_Y = 5, ERA_ = { tour: 30, defense: 14, attaque: 14, mixte: 24, ultime: 48 }, ERA = new Proxy(/** @type {any} */ ({}), { get: (_, k) => ERA_[/** @type {"mixte"} */ (String(k).replace(/^v\d+_/, ""))] });
/** @type {Map<string, any>} */
const nets = new Map();
export const drop = (F) => { nets.delete(F.id); };
/** Entité fixe d'une base : retrouvée si elle existe, recréée sinon */
function prop(F, L, dim, key, type, at) {
  L.e ??= {};
  if (L.e[key]?.isValid) return L.e[key];
  const near = quiet(() => dim.getEntities({ type, location: at, maxDistance: 0.8 })) ?? [];
  for (const e of near.slice(1)) quiet(() => e.remove());
  const e = near[0] ?? quiet(() => dim.spawnEntity(type, at));
  if (!e) return undefined;
  quiet(() => { e.teleport(at); e.setRotation({ x: 0, y: 0 }); });
  L.e[key] = e; delete L.p?.[key]; return e;
}
function set(L, key, name, v) { L.p ??= {}; const k = (L.p[key] ??= {}); if (k[name] === v) return false; k[name] = v; quiet(() => L.e[key]?.setProperty("arsenal:" + name, v)); return true; }
const mid = (l, h = 0) => ({ x: l.x + 0.5, y: l.y + h, z: l.z + 0.5 });
/** Première mise en place : appelée à la fin du terrassement */
/** @param {any} F @param {any} [_dim] */
export function wake(F, _dim) { F.era = ERA[F.t] ?? 12; }
/** Retire tout ce qui appartient à la base avant le repli */
export function retire(F, dim) {
  for (const type of ["arsenal:equipier", "arsenal:organe", "arsenal:borne_tp", "arsenal:barriere", "arsenal:canon_em", "arsenal:camera_mat", "arsenal:reacteur", "arsenal:trappe", "arsenal:mat_brouilleur", "arsenal:leurre", "arsenal:leurre_radar"]) for (const e of quiet(() => dim.getEntities({ type, location: { x: F.x, y: F.y, z: F.z }, maxDistance: 100 })) ?? []) if (flat(e.location, F) < 44 && (Math.abs(e.location.y - F.y) < 3 || /reacteur|organe|borne_tp|barriere|canon_em|equipier/.test(type))) quiet(() => e.remove());
}

// ===================== DÉTECTION =====================
function look(F, L, dim, now, P) {
  let air = false, drone = false, moi = false; L.in = [];
  for (const b of bases) if (b.busy && (b.k === "lm" || b.k === "lrm") && b.d === F.d && b.lot !== F.id && b.cx !== undefined && flat({ x: b.cx, z: b.cz }, F) < P.R + 12 && flat(b, F) < 150 && (friend(F.o, b.o) ? !jeu.b : true)) air = true; // une rampe toute proche prépare un tir sur nous : on sort sans attendre
  for (const m of flying) {
    if (m.phase === "crash" || m.dim.id !== F.d || !hostile(F, m) || hidden(m) || discret(m, F)) continue; if (retour(F, m)) moi = true;
    const to = flat(m.to, F) < P.R + 70;
    if (m.plane) { if (flat(m.pos, F) < (to ? 330 : 150) || (m.fpv && flat(m.pos, F) < 90)) { air = true; if (m.plane === "drone") drone = true; L.in.push(m); } }
    else if (to && (m.warhead || ticks(m) < 280)) { air = true; L.in.push(m); }
  }
  if (now % 20 === 0) {
    L.men = gens().some((p) => p.dimension.id === F.d && intrusDe(F.o, p) && flat(p.location, F) < P.R + 14);
    L.mobs = (quiet(() => dim.getEntities({ location: { x: F.x, y: F.y + 2, z: F.z }, maxDistance: P.R + 12, families: ["monster"], excludeTypes: IGNORE })) ?? []).some((e) => e.location.y > F.y - 0.5);
  }
  L.drill = drills.get(F.id) ?? 0; const drill = now < L.drill;
  if (drone || drill) L.drone = now + 160;
  if (air || L.men || drill) { if (now > (L.al ?? 0)) alarm(F, L, dim, now, P, drill ? "exercice" : moi ? "ton propre tir revient sur toi" : air ? "engin en approche" : "intrus"); L.al = now + 200; }
  return now < (L.al ?? 0);
}
function alarm(F, L, dim, now, P, why) {
  const c = { x: F.x + 0.5, y: F.y + 2, z: F.z + 0.5 };
  for (let k = 0; k < 3; k++) system.runTimeout(() => sound(dim, "klaxon", c, 6, 0.8), k * 16);
  for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < P.R + 60) hud(p, `§4§lALERTE BASE §r§c- ${why}§7, les défenses sortent`, 80);
}

// ===================== TRAPPES ET MONTE-CHARGE =====================
function hatches(F, L, dim, now, P, at, perm, hotNow) {
  L.h ??= P.trappes.map(() => ({ s: 0, t: 0, shut: -1 }));
  P.trappes.forEach(([x, z, r, i], k) => {
    const H = L.h[k], l = at(x, 0, z), c = mid(l), key = "h" + k, e = prop(F, L, dim, key, "arsenal:trappe", c), b = i >= 0 ? bases.find((o) => o.lot === F.id && o.i === i) : undefined;
    if (!e) return;
    set(L, key, "grand", r > 1 ? 1 : 0); set(L, key, "livree", F.th); if (b?.pit) set(L, key, "fond", b.pit);
    let want;
    if (i === -2) want = !!L.canon?.haut; // puits du canon électromagnétique
    else if (i < 0) want = F.gate === 2 || now < (L.pirate?.[99] ?? 0) || gens().some((p) => p.dimension.id === F.d && (F.gate === 1 ? p.id === F.o : friend(F.o, p.id)) && flat(p.location, c) < (p.location.y < F.y ? 1.8 : 3.6) && p.location.y > F.y - 11 && p.location.y < F.y + 5);
    else if (!b) want = false;
    else if (b.pit) want = F.mode === 1 || (F.mode !== 2 && (hotNow || now < (b.want ?? 0) || b.busy || (b.k === "ciws" && L.mobs)));
    else { want = !!b.busy || now < (b.shut ?? 0); if (F.mode === 1) want = true; }
    const net = nets.get(F.id)?.get(k);
    if (want && net?.n) { net.want = 0; return; } // le filet se retire d'abord
    // s : 0 fermé, 1 s'ouvre, 2 ouvert, 3 se ferme
    if (H.s === 0) {
      seal(F, dim, at, x, z, r, true);
      if (want) { H.s = 1; H.t = now; set(L, key, "ouvert", 1); sound(dim, "trappe", mid(l, 1), 3); fx(dim, "purge", mid(l, 1), { direction: { x: 1, y: 0.2, z: 0 } }); fx(dim, "purge", mid(l, 1), { direction: { x: -1, y: 0.2, z: 0 } }); system.runTimeout(() => seal(F, dim, at, x, z, r, false, i === -1 ? perm("h") : undefined), 5); }
    } else if (H.s === 1) { if (now - H.t >= OPEN) H.s = 2; }
    else if (H.s === 2) {
      if (b?.pit) {
        const up = want, was = lift(b);
        if (up && was === 0) { set(L, key, "monte", 1); sound(dim, "monte_charge", mid(l), 3.4); }
        if (!up && was === b.pit) { set(L, key, "monte", 0); sound(dim, "monte_charge", mid(l), 3, 0.92); }
        const there = hoist(b, up);
        if (up && there && was !== b.pit) thud(dim, mid(l, 1), 1.1);
        if (!up && there) shut(H, L, key, now, dim, l);
      } else if (!want) { // personne ne doit rester coincé dans l'ouverture
        if (gens().some((p) => p.dimension.id === F.d && Math.abs(p.location.x - c.x) < r + 0.8 && Math.abs(p.location.z - c.z) < r + 0.8 && p.location.y > F.y - 2.2 && p.location.y < F.y + 1.4)) return;
        shut(H, L, key, now, dim, l);
      }
    } else if (now - H.t >= OPEN) { H.s = 0; thud(dim, mid(l, 1), 0.5); }
  });
}
function shut(H, L, key, now, dim, l) { H.s = 3; H.t = now; set(L, key, "ouvert", 0); sound(dim, "trappe", mid(l, 1), 2.6, 0.9); }
/** Bloc invisible mais solide sous les vantaux fermés */
function seal(F, dim, at, x, z, r, on, rung) {
  for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) quiet(() => { const b = dim.getBlock(at(x + a, 0, z + c)); if (!b) return; if (on) { if (b.typeId !== "arsenal:calage") b.setType("arsenal:calage"); } else if (rung && a === 0 && c === -1) b.setPermutation(rung); else b.setType("minecraft:air"); });
}

// ===================== FILETS ANTI-DRONES =====================
function canopy(F, L, dim, now, P, at) {
  let N = nets.get(F.id);
  if (!N) nets.set(F.id, (N = new Map()));
  P.trappes.forEach(([x, z, r], k) => {
    if (!P.filets.some((f) => f[0] === x && f[1] === z)) return;
    const o = N.get(k) ?? { n: 0, want: 0, holes: 0 }; N.set(k, o);
    o.at = mid(at(x, NET_Y, z)); o.want = now < (L.drone ?? 0) && F.mode !== 2 && L.h?.[k]?.s === 0 ? 1 : 0;
    if ((o.want && o.n >= 6 && !o.holes) || (!o.want && o.n <= 0)) return;
    const put = (a, y, c, id, from) => quiet(() => { const b = dim.getBlock(at(x + a, y, z + c)); if (b && (id === "minecraft:air" ? from.includes(b.typeId) : b.isAir)) b.setType(id); }), post = (y, id) => { for (const a of [-2, 2]) for (const c of [-2, 2]) put(a, y, c, id, ["minecraft:iron_bars"]); }, sheet = (id) => { for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) put(a, NET_Y, c, id, ["arsenal:filet"]); };
    if (o.want) { o.n = Math.min(6, o.n + 1); if (o.n <= 4) post(o.n, "minecraft:iron_bars"); else sheet("arsenal:filet"); o.holes = 0; if (o.n === 1) sound(dim, "tube_mis", o.at, 2); if (o.n === 5) { sound(dim, "tape", o.at, 2); fx(dim, "souffle", o.at, { direction: { x: 0, y: 1, z: 0 } }); } }
    else { if (o.n >= 5) sheet("minecraft:air"); else post(o.n, "minecraft:air"); o.n--; }
  });
}
/** Un drone qui touche un filet explose dehors et y laisse un trou */
function snag(F, dim) {
  const N = nets.get(F.id);
  if (!N) return;
  for (const m of flying) {
    if (m.plane !== "drone" || m.phase === "crash" || m.dim.id !== F.d || !hostile(F, m)) continue;
    for (const o of N.values()) {
      if (o.n < 5 || !o.at || flat(m.pos, o.at) > 3.4 || Math.abs(m.pos.y - o.at.y) > 2.6) continue;
      o.holes = 1; const q = { ...m.pos, y: o.at.y + 0.6 };
      for (let i = 0; i < 3; i++) quiet(() => { const b = dim.getBlock({ x: Math.floor(q.x + rnd(1)), y: Math.floor(o.at.y), z: Math.floor(q.z + rnd(1)) }); if (b?.typeId === "arsenal:filet") b.setType("minecraft:air"); });
      explode(dim, q, { power: 0, radius: 3, dmg: 0, fire: false, size: 0.9, snd: "fpv_choc", blank: true }, undefined); shoot(m, "filet"); break;
    }
  }
}

// ===================== BROUILLEURS, LEURRES, FUMÉE, BORNES =====================
function jam(F, L, dim, now, P, at) {
  const up = now < (L.drone ?? 0) && F.mode !== 2 ? 1 : F.mode === 1 ? 1 : 0;
  P.mats.forEach(([x, z], k) => { const l = at(x, 1, z), e = prop(F, L, dim, "m" + k, "arsenal:mat_brouilleur", mid(l)); if (e && set(L, "m" + k, "haut", up)) sound(dim, "servo", mid(l, 2), 2.4, 0.7); });
  if (up !== L.mast) { L.mast = up; L.mastAt = now; }
  if (!up || now - L.mastAt < 34 || now % 10) return;
  for (const m of flying) if (m.plane === "drone" && m.phase !== "crash" && !m.fibre && m.dim.id === F.d && hostile(F, m) && !discret(m, F) && flat(m.pos, F) < P.R + 30 && Math.random() < (m.cam ? 0.03 : 0.09)) { fx(dim, "etincelles_iem", m.pos, { direction: { x: 0, y: 1, z: 0 } }); sound(dim, "drone_brouille", m.pos, 3); shoot(m, "brouilleur"); }
}
function lures(F, L, dim, now, P, at, hotNow) {
  L.fake ??= P.leurres.map(() => 0);
  P.leurres.forEach(([x, z, kind], k) => {
    const l = at(x, 1, z), key = "l" + k, e = prop(F, L, dim, key, kind ? "arsenal:leurre_radar" : "arsenal:leurre", mid(l)), up = (hotNow || F.mode === 1) && F.mode !== 2 && now > L.fake[k] ? 1 : 0;
    if (e && set(L, key, "haut", up) && up) { sound(dim, "gaz", mid(l, 1), 1.4, 1.3); for (let i = 0; i < 6; i++) fx(dim, "purge", mid(l, 0.4), { direction: { x: Math.cos(i), y: 0.3, z: Math.sin(i) } }); }
  });
  for (const m of L.in ?? []) {
    if (m.plane || m.warhead || m.lured !== undefined || ticks(m) > 110 || ticks(m) < 24) continue;
    const free = P.leurres.map((_, k) => k).filter((k) => now > L.fake[k]);
    m.lured = false;
    if (!m.rocket) veil(F, L, dim, now, P, at);
    if (m.M?.hs || flat(m.to, F) > P.R + 4) continue; // trop rapide pour changer d'avis
    if (free.length && Math.random() < 0.4) { const k = free[Math.floor(Math.random() * free.length)], l = mid(at(P.leurres[k][0], 1, P.leurres[k][1])); m.lured = true; deviate(m, l.x, l.z); system.runTimeout(() => { L.fake[k] = system.currentTick + 2400; }, Math.round(ticks(m))); tellOwn(F, P, "§aUn missile a mordu au leurre"); }
    else if (Math.random() < 0.5) { const a = Math.random() * 6.283, r = 9 + Math.random() * 8; deviate(m, m.to.x + Math.cos(a) * r, m.to.z + Math.sin(a) * r); }
  }
}
const tellOwn = (F, P, t) => { for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < P.R + 60) hud(p, t, 50); };
/** Rideau de fumée : quatre pots autour du centre, au plus une fois toutes les 25 secondes */
function veil(F, L, dim, now, P, at) {
  if (now < (L.veil ?? 0)) return;
  L.veil = now + 500;
  for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571, l = mid(at(Math.round(Math.cos(a) * P.R * 0.55), 1, Math.round(Math.sin(a) * P.R * 0.55))); system.runTimeout(() => { sound(dim, "lance_grenades", l, 2); smoke(dim, l); }, i * 4); }
}
function posts(F, L, dim, now, P, at) {
  if (now % 4) return;
  const c = mid(at(P.entree[0], 1, P.entree[1])), foe = gens().some((p) => p.dimension.id === F.d && intrusDe(F.o, p) && flat(p.location, c) < 16 && Math.abs(p.location.y - c.y) < 10) || now < (L.drill ?? 0) || F.mode === 1, up = foe && F.mode !== 2;
  L.b ??= 0;
  if (up ? L.b >= 2 : L.b <= 0) return;
  const y = up ? L.b + 1 : L.b;
  for (const [x, z] of P.bornes) quiet(() => { const b = dim.getBlock(at(x, y, z)); if (b && (up ? b.isAir : b.typeId === "arsenal:borne")) b.setType(up ? "arsenal:borne" : "minecraft:air"); });
  L.b += up ? 1 : -1; sound(dim, "tube_verrou", c, 2, up ? 0.8 : 0.65);
}

// ===================== BLINDAGE RÉACTIF =====================
/** @type {any[]} */
let guarded = [];
world.beforeEvents.explosion.subscribe((ev) => {
  const list = quiet(() => ev.getImpactedBlocks());
  if (!list?.length) return;
  const l = list[0].location, F = guarded.find((o) => o.F.d === ev.dimension.id && o.F.era > 0 && Math.max(Math.abs(l.x - o.F.x), Math.abs(l.z - o.F.z)) <= o.R + 3 && l.y < o.F.y + 9 && l.y > o.F.y - 14)?.F;
  if (!F) return;
  F.era--; quiet(() => ev.setImpactedBlocks(list.filter(() => Math.random() < 0.28)));
  const dim = ev.dimension, at = { x: l.x + 0.5, y: Math.max(l.y, F.y) + 1, z: l.z + 0.5 };
  system.run(() => { fx(dim, "exp_flash", at, { taille: 1 }); for (let i = 0; i < 8; i++) fx(dim, "etincelles", at, { direction: norm({ x: rnd(1), y: 0.8, z: rnd(1) }) }); if (Math.random() < 0.5) sound(dim, "impact_metal", at, 3, 0.55); });
});

// ===================== VIE DE LA BASE =====================
export function tendBase(F, L, dim, now, P, at, perm, save) {
  if (!guarded.some((o) => o.F === F)) guarded = [...guarded.filter((o) => o.F.id !== F.id), { F, R: P.R }];
  if (now % 400 === 0 && (F.era ?? 0) < (ERA[F.t] ?? 12)) { F.era = (F.era ?? 0) + 1; if (now % 2000 === 0) save(); }
  if (now % 5 === 0 || L.hot === undefined) L.hot = look(F, L, dim, now, P);
  hatches(F, L, dim, now, P, at, perm, L.hot);
  snag(F, dim);
  if (now % 3 === 0) canopy(F, L, dim, now, P, at);
  jam(F, L, dim, now, P, at);
  if (now % 5 === 0) lures(F, L, dim, now, P, at, L.hot);
  posts(F, L, dim, now, P, at);
  if (tour(F)) { vivreEtages(F, L, dim, now, P, prop, set); vivreCanon(F, L, dim, now, P, prop, set); if (now % 3 === 0) laser(F, L, now); }
  if (neuf(F)) { tenir(F, L, dim, now, prop, set); if (now % 2 === 0) yeux(F, L, dim, now, P, at); }
  if (L.hot && now % 12 === 0) for (const [x, z, r] of P.trappes) for (const s of [-1, 1]) fx(dim, "voyant", mid(at(x + s * (r + 1), 1, z + s * (r + 1)), 0.2)); // feux rouges autour des trappes
}
/** Mâts caméra : ils sortent quand on les regarde, quand la salle est occupée ou en alerte, et suivent le regard */
function yeux(F, L, dim, now, P, at) {
  P.cams.forEach(([x, z], k) => {
    const id = `${F.id}:c${k}`, key = "c" + k, e = prop(F, L, dim, key, "arsenal:camera_mat", mid(at(x, 1, z))), c = camById(id), vue = regardee(id), hs = now < (L.camHS?.[k] ?? 0); if (!e || !c) return;
    if (!vue && c.yaw !== undefined && salleOccupee(F)) { c.yaw = c.home + Math.sin(now * 0.008 + k * 1.6) * 42; c.pitch = 8; } // ronde lente
    if (set(L, key, "haut", !hs && (vue || L.hot || salleOccupee(F) || F.mode === 1) ? 1 : 0)) sound(dim, "servo", mid(at(x, 1, z), 1), 1.6, 0.8);
    set(L, key, "vue", vue ? 1 : 0); const y = Math.round((((c.yaw + 180) % 360) + 360) % 360 - 180); set(L, key, "cap", y); set(L, key, "site", Math.round(-Math.max(-60, Math.min(60, c.pitch))));
    if (hs && now % 24 === 0) fx(dim, "etincelles", mid(at(x, 1, z), 0.4), { direction: { x: 0, y: 1, z: 0 } });
  });
}
/** Boutons propres à ces bases ; renvoie la liste des actions, dans l'ordre */
export function baseButtons(p, F, form, back, save) {
  const acts = [], put = (t, i, f) => { form.button(t, icon("arsenal:" + i)); acts.push(f); };
  put("§6Exercice d'alerte\n§8tout sort pendant 20 secondes", "dca", () => { drills.set(F.id, system.currentTick + 400); own(p, "menu_ok"); hud(p, "§6Exercice : monte à la surface pour regarder", 80); });
  put(`Machines de surface : ${["§2automatique", "§6tout sorti", "§8tout rentré"][F.mode ?? 0]}\n§8toucher pour changer`, "ciws", () => { F.mode = ((F.mode ?? 0) + 1) % 3; save(); own(p, "menu_onglet"); return back(); });
  put("Remonter à la surface\n§8ou redescendre dans la salle", "centre", () => { const down = p.location.y > F.y - 1, hub = bases.find((b) => b.lot === F.id && b.k === "cc"); quiet(() => p.teleport(down && hub ? add(top(hub, 0), { x: 3, y: 0, z: 0 }) : { x: F.x + 0.5, y: F.y + 1, z: F.z + 0.5 })); own(p, "trappe", 0.5); });
  return acts;
}
/** @type {Map<string, number>} */
export const drills = new Map();
