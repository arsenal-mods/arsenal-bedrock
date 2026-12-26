import { world, system } from "@minecraft/server";
import { gens, quiet, live } from "./main.js";
import { bases, flat, flying, jammed } from "./missiles.js";
import { friend } from "./radar.js";
import { FULL } from "./appui.js";
import { image as tracerRadar } from "./console.js";
import { interceptors } from "./missiles.js";
import { loading } from "./machines.js";
import { local, neuf, salle, tousForts, vie } from "./forts.js";
import { marche, RADAR as E_RADAR, SALLE, SERVEURS } from "./etages.js";
import { points, remains } from "./trajet.js";
import { camsDe, cap, image, regardee, repere, vivants } from "./cameras.js";
import { absent } from "./corps.js";
import { jeu } from "./equipes.js";
import { bouclierDe } from "./soutien.js";
import { hostile } from "./hostile.js";
import { PLANS } from "./plans.js";

// ===================== MUR D'ÉCRANS =====================
// Un grand écran, quatre petits, un radar, un tableau d'état et la table tactique. Tout est vivant dès que quelqu'un est dans la salle.
const TYPES = ["arsenal:ecran_pix", "arsenal:ecran_cadre", "arsenal:ecran_etat", "arsenal:radar_mural", "arsenal:holo", "arsenal:holo_vif"], Z = 13.4, RAYONS = 84;
/** @type {Map<string, any>} */
const murs = new Map();
/** @type {Map<string, number>} */
const presence = new Map();
export const salleOccupee = (F) => system.currentTick < (presence.get(F.id) ?? 0);
const PETITS = [-9.45, -6.75, 6.75, 9.45];
function poser(M, F, type, x, y, z, k) {
  const dim = world.getDimension(F.d), at = salle(F, x, y, z), old = quiet(() => dim.getEntities({ type, location: at, maxDistance: 0.35 })) ?? [];
  for (const e of old.slice(1)) quiet(() => e.remove());
  const e = old[0] ?? quiet(() => dim.spawnEntity(type, at)); if (!e) return undefined;
  quiet(() => { e.teleport(at); e.setRotation({ x: 0, y: 0 }); }); live.add(e.id); const o = { e, v: {} }; M.tout.push(o); void k; return o;
}
const put = (o, k, v) => { if (!o || o.v[k] === v) return; o.v[k] = v; quiet(() => o.e.setProperty("arsenal:" + k, v)); };
function allumer(F) {
  const M = { F, tout: /** @type {any[]} */ ([]), ecrans: /** @type {any[]} */ ([]), relief: 0, h: new Array(144).fill(0), slots: new Map(), born: system.currentTick, tour: 0 }, face = F.r;
  const cadre = (x, y, taille, w, h) => { const c = poser(M, F, "arsenal:ecran_cadre", x, y, Z - 0.02, 0); if (c) { put(c, "taille", taille); put(c, "face", face); } return { c, w, h, dalles: /** @type {any[]} */ ([]), cam: undefined, gen: undefined }; };
  const G = cadre(0, -13.3, 70, 42, 24); // quatre dalles pour le grand écran
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) G.dalles.push({ o: poser(M, F, "arsenal:ecran_pix", (i ? 1 : -1) * 2.297, -13.3 + (j ? -1 : 1) * 1.3125, Z - 0.05, 0), i, j, t: 35 });
  M.ecrans.push(G);
  for (const x of PETITS) { const S = cadre(x, -15.15, 20, 21, 12); S.dalles.push({ o: poser(M, F, "arsenal:ecran_pix", x, -15.15, Z - 0.05, 0), i: 0, j: 0, t: 20 }); M.ecrans.push(S); }
  M.etat = poser(M, F, "arsenal:ecran_etat", 8.1, -12.25, Z, 0); put(M.etat, "taille", 27); put(M.etat, "face", face);
  const r = poser(M, F, "arsenal:radar_mural", -8.1, -12.25, Z, 0), hub = bases.find((b) => b.lot === F.id && b.k === "cc") ?? { x: F.x, y: F.y, z: F.z, k: "cc" };
  if (r) { put(r, "cap", [180, -90, 0, 90][face]); M.radar = { pid: F.o, d: F.d, e: r.e, post: hub, me: { x: F.x, y: F.y, z: F.z }, zoom: 1, slots: new Map(), plots: new Map(), sent: {}, born: system.currentTick, lock: undefined, shown: [] }; }
  M.holo = poser(M, F, "arsenal:holo", 0, -17.03, 0, 0); M.vif = poser(M, F, "arsenal:holo_vif", 0, -17.03, 0, 0);
  murs.set(F.id, M); return M;
}
export function eteindre(F) { const M = murs.get(F.id); if (!M) return; murs.delete(F.id); for (const o of M.tout) { live.delete(o.e.id); quiet(() => o.e.remove()); } }
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && TYPES.includes(entity.typeId) && ![...murs.values()].some((M) => M.tout.some((o) => o.e.id === entity.id))) entity.remove(); }), 6));

// ===================== IMAGES =====================
/** Envoie une image terminée aux dalles : huit points par propriété, trois bits chacun */
function afficher(E, F, px) {
  for (const D of E.dalles) {
    const ox = D.i * 21, oy = D.j * 12;
    for (let k = 0; k < 32; k++) {
      let v = 0;
      for (let b = 0; b < 8; b++) { const n = k * 8 + b; if (n >= 252) break; v += px[(oy + Math.floor(n / 21)) * E.w + ox + (n % 21)] * 8 ** b; }
      if (k === 31) v += D.t * 4096 + F.r * 524288;
      put(D.o, "i" + k, v);
    }
  }
}
const VIDE = new Uint8Array(42 * 24);
/** Choix des caméras : le grand écran suit l'action, ou la caméra choisie au pupitre */
function repartir(M, list, now) {
  const F = M.F, ok = marche(F, E_RADAR) ? list.filter((c) => c.ok) : [], chaud = ok.filter((c) => c.foes > 0), choisi = ok.find((c) => c.id === F.ecran);
  if (now >= (M.change ?? 0) || !ok.includes(M.ecrans[0].cam)) { const g = choisi ?? chaud[0] ?? ok[Math.floor(M.tour++ % Math.max(1, ok.length))]; if (g !== M.ecrans[0].cam) M.ecrans[0].gen = undefined; M.ecrans[0].cam = g; M.change = now + (chaud.length ? 100 : 200); }
  const rest = ok.filter((c) => c !== M.ecrans[0].cam).sort((a, b) => (b.foes > 0 ? 1 : 0) - (a.foes > 0 ? 1 : 0)).slice(0, 4), more = list.filter((c) => !c.ok).slice(0, 4 - rest.length), l = [...rest, ...more];
  for (let k = 0; k < 4; k++) { const E = M.ecrans[k + 1], c = l.includes(E.cam) ? E.cam : l.find((o) => !M.ecrans.some((x) => x.cam === o)); if (E.cam !== c) E.gen = undefined; E.cam = c; }
}
function cadrer(M, E, list) {
  const c = E.cam, o = E.c; if (!o) return;
  put(o, "etat", !c ? 2 : c.ok ? 0 : 1); if (!c) return;
  put(o, "num", list.indexOf(c) + 1); put(o, "cap", (Math.round((c.yaw + 180) / 45) + 16) % 8); put(o, "actif", regardee(c.id) ? 1 : 0); put(o, "mvt", c.foes > 0 ? 1 : 0);
  const l = (c.vus ?? []).map((v) => ({ v, q: repere(E.pose?.id === c.id ? { ...c, yaw: E.pose.yaw, pitch: E.pose.pitch, pos: E.pose.pos } : c, v.at, 42, 24) })).filter((x) => x.q).slice(0, 10);
  for (let i = 0; i < 10; i++) { const x = l[i]; put(o, "c" + i, x ? Math.max(0, Math.min(41, x.q.x)) + 64 * Math.max(0, Math.min(23, 23 - x.q.y)) + 2048 * (x.q.z < 9 ? 3 : x.q.z < 22 ? 2 : x.q.z < 50 ? 1 : 0) + 8192 * (x.v.foe ? 1 : x.v.mob ? 3 : 2) : 0); }
}
/** Avance les images en cours, sans dépasser le budget de rayons du tick */
function peindre(M, now, budget) {
  const F = M.F, part = [0.6, 0.1, 0.1, 0.1, 0.1];
  M.ecrans.forEach((E, k) => {
    if (!E.cam || !E.cam.ok) { if (E.noir !== true) { E.noir = true; afficher(E, F, VIDE); } E.gen = undefined; return; }
    E.noir = false; if (!E.gen) { E.prise = { ...E.cam, pos: { ...E.cam.pos } }; E.gen = image(E.prise, E.w, E.h); }
    for (let n = Math.ceil(budget * part[k]); n > 0; n--) { const r = E.gen.next(); if (r.done) { E.gen = undefined; E.pose = E.prise; afficher(E, F, r.value); break; } }
  });
}

// ===================== TABLEAU D'ÉTAT =====================
const ORDRE = ["dca", "ciws", "lm", "lrm", "radar"];
function tableau(M, now) {
  const F = M.F, o = M.etat, L = vie(F); if (!o) return;
  put(o, "b0", Math.max(0, Math.min(100, Math.round(F.hp / 10)))); const Zb = bouclierDe(F), at = F.sv?.bouclier ?? 0; put(o, "b1", Zb ? Math.max(0, Math.round((Zb.pv / Zb.max) * 100)) : Math.max(0, Math.min(100, 100 - Math.round(((at - Date.now()) / 90000) * 100))));
  ORDRE.forEach((k, r) => {
    const want = PLANS[F.t].mach.map((m, i) => [m, i]).filter(([m]) => ({ dca: "dca", ciws: "ciws", lm: "silo", lrm: "lrm", radar: "radar" })[k] === m[0]).map(([, i]) => i); let v = 0;
    want.slice(0, 8).forEach((i, n) => { const b = bases.find((q) => q.lot === F.id && q.i === i); v += (!b ? 3 : jammed(b) || loading(b) || (b.wear ?? 0) > 1 || (k === "lm" ? !b.m : FULL[k] && b.n < FULL[k] * 0.15) ? 2 : 1) * 4 ** n; });
    put(o, "p" + r, v);
  });
  const B = jeu.b, foes = B ? B.eq.filter((/** @type {any} */ e) => e.fort !== F.id && e.fort) : []; let ec = 0;
  for (let i = 0; i < 3; i++) { const e = foes[i], E = e && tousForts().find((q) => q.id === e.fort); ec += (E ? e.c : 0) * 8 ** i; put(o, "b" + (i + 2), E ? Math.max(0, Math.round(E.hp / 10)) : 0); }
  put(o, "ec", ec); put(o, "temps", B ? Math.max(0, Math.min(5999, Math.round(B.reste ?? 0))) : 0); put(o, "cred", Math.floor(F.cr ?? 0));
  put(o, "etat", B?.phase === "prep" ? 3 : L?.in?.length ? 2 : L?.hot ? 1 : 0);
}

// ===================== TABLE TACTIQUE =====================
const MAILLE = 12;
/** Relief autour de la base, une colonne tous les 12 blocs ; repris en continu, colonne par colonne */
function relief(M, n) {
  const F = M.F, dim = world.getDimension(F.d);
  for (let q = 0; q < n; q++) {
    const i = M.relief++ % 144, x = F.x + ((i % 12) - 5.5) * MAILLE, z = F.z + (Math.floor(i / 12) - 5.5) * MAILLE, y = quiet(() => dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })?.location.y);
    if (y !== undefined) M.h[i] = Math.max(0, Math.min(15, Math.round((y - F.y) / 2.2 + 6)));
    if (i % 6 === 5) { let v = 0; for (let k = 0; k < 6; k++) v += M.h[i - 5 + k] * 16 ** k; put(M.holo, "g" + Math.floor(i / 6), v); }
  }
}
function vif(M) {
  const F = M.F, l = [], add = (at, t) => { const x = Math.round(((at.x - F.x) / (MAILLE * 6)) * 31.5 + 31.5), z = Math.round(((at.z - F.z) / (MAILLE * 6)) * 31.5 + 31.5); if (x < 0 || x > 63 || z < 0 || z > 63) return; l.push(x + 64 * z + 4096 * Math.max(0, Math.min(31, Math.round((at.y - F.y) / 4 + 7))) + 131072 * t); };
  for (const m of flying) if (l.length < 11 && m.dim.id === F.d && m.phase !== "crash" && m.pos && (!hostile(F, m) || (L_ => L_?.hot)(vie(F)))) add(m.pos, !hostile(F, m) && friend(F.o, m.oid) ? 3 : m.plane ? 2 : 1);
  for (const s of interceptors()) if (l.length < 13 && s.dim.id === F.d && friend(F.o, s.b.o)) add(s.pos, 4);
  const vus = new Set(M.ecrans.flatMap((/** @type {any} */ E) => (E.cam?.vus ?? []).filter((/** @type {any} */ v) => v.p && v.foe).map((/** @type {any} */ v) => v.p.id)));
  for (const p of gens()) if (l.length < 19 && p.dimension.id === F.d && !absent(p)) { const ami = friend(F.o, p.id); if (ami ? p.location.y > F.y - 2 : vus.has(p.id)) add(p.location, ami ? 5 : 6); }
  add({ x: F.x, y: F.y, z: F.z }, 7);
  if (marche(F, SERVEURS)) for (const m of flying) { // les arcs à venir, en pointillé, jusqu'au point d'impact
    if (l.length > 28 || m.plane || m.phase === "crash" || !m.P || m.dim.id !== F.d || remains(m) < 6) continue; const ami = friend(F.o, m.oid) && !hostile(F, m); if (!ami && !vie(F)?.hot) continue;
    for (const q of points(m, ami ? 3 : 5)) if (l.length < 31) add(q, ami ? 9 : 8);
  }
  for (let i = 0; i < 31; i++) put(M.vif, "v" + i, l[i] ?? 0);
}

// ===================== BOUCLE =====================
const dedans = (F, p) => { if (p.dimension.id !== F.d || absent(p)) return false; const l = local(F, p.location), s = PLANS[F.t].sa ?? [0, 0, 0], x = l.x - s[0], y = l.y - s[1], z = l.z - s[2]; return y < -9 && y > -20 && Math.abs(x) < 13 && z > -8 && z < 15; };
system.runInterval(() => {
  const now = system.currentTick, all = tousForts();
  if (now % 10 === 0) for (const F of all) {
    if (!F.ok || !neuf(F)) continue;
    const l = marche(F, SALLE) ? gens().filter((p) => dedans(F, p)) : [];
    if (l.length) { presence.set(F.id, now + 200); if (!murs.has(F.id)) quiet(() => allumer(F)); }
    else if (murs.has(F.id) && now > (presence.get(F.id) ?? 0)) eteindre(F);
    if (l.length && (M => M && M.tout.some((/** @type {any} */ o) => !o.e.isValid))(murs.get(F.id))) eteindre(F); // un écran a disparu : tout est relancé
  }
  if (!murs.size) return;
  const budget = Math.floor(RAYONS / murs.size);
  for (const M of [...murs.values()]) {
    if (!all.includes(M.F)) { eteindre(M.F); continue; }
    quiet(() => {
      const list = camsDe(M.F.o, M.F.d); M.list = list;
      const k = now % 10; // un contact par caméra, chacune son tour
      if (list.length) { const c = list[Math.floor(now / 2) % list.length]; if (now % 2 === 0 && c.ok) { c.vus = vivants(c); c.foes = c.vus.filter((/** @type {any} */ v) => v.foe).length; } }
      if (k === 3) repartir(M, list, now);
      if (k === 5) for (const E of M.ecrans) cadrer(M, E, list);
      peindre(M, now, budget);
      if (now % 10 === 7) tableau(M, now);
      if (M.radar) { if (now % 40 === 0) { const far = (M.radar.bad ?? []).map((/** @type {any} */ m) => flat(m.pos, M.F)); M.radar.zoom = far.length ? (Math.min(...far) < 230 ? 0 : Math.min(...far) < 470 ? 1 : 2) : 1; } tracerRadar(M.radar, now); quiet(() => M.radar.e.setProperty("arsenal:etat", M.radar.zoom + 64 * (M.radar.bad?.length ? 1 : 0) + 512)); }
      relief(M, now - M.born < 40 ? 6 : 1); if (now % 2) vif(M);
    });
  }
}, 1);
/** Caméra affichée sur le grand écran, pour le pupitre */
export const surGrandEcran = (F) => murs.get(F.id)?.ecrans[0].cam;
export function choisir(F, c) { F.ecran = c?.id; const M = murs.get(F.id); if (M) M.change = 0; }
