import { boucles } from "./erreurs.js";
import { world, system } from "@minecraft/server";
import { beau, gens, quiet, live, monde } from "./main.js";
import { bases, flat, flying, jammed } from "./missiles.js";
import { contacts, friend, where } from "./radar.js";
import { FULL } from "./appui.js";
import { interceptors } from "./missiles.js";
import { loading } from "./machines.js";
import { local, neuf, salle, tousForts, vie } from "./forts.js";
import { etages, marche, RADAR as E_RADAR, SALLE, sante, SERVEURS, tour } from "./etages.js";
import { hidden } from "./hyper.js";
import { aveugle } from "./breche.js";
import { camsDe, image, repere, vivants } from "./cameras.js";
import { absent } from "./corps.js";
import { jeu } from "./equipes.js";
import { bouclierDe } from "./soutien.js";
import { hostile } from "./hostile.js";
import { PLANS } from "./plans.js";
import { alim, noir, surBatteries } from "./courant.js";
import { airDe } from "./air.js";
import { brule } from "./feu.js";
import { confine, dedans as dedansBase, recente } from "./zones.js";
import { cuves, niveau, percee, portesEtanches } from "./eau.js";
import { maxDer, maxHaut } from "./defenses.js";
import { defcon } from "./defcon.js";
import { decouverts } from "./cyber.js";
const boucle = boucles("mur");

// ===================== MUR D'ÉCRANS =====================
// Un grand écran, quatre petits, un radar, un tableau d'état et la table tactique. Tout est vivant dès que quelqu'un est dans la salle.
// Chaque écran est une seule pièce légère : le grand suit une caméra en direct, les petits sont de simples images.
const TYPES = ["arsenal:ecran_vif", "arsenal:cadre_vif", "arsenal:petits_ecrans", "arsenal:etat_vif", "arsenal:radar_vif", "arsenal:table_vif", "arsenal:holo_base", "arsenal:holo_petite", "arsenal:panneau_eau", "arsenal:panneau_def", "arsenal:panneau_dc", "arsenal:bandeau", "arsenal:ecran_pix", "arsenal:ecran_cadre", "arsenal:ecran_etat", "arsenal:radar_mural", "arsenal:holo", "arsenal:holo_vif"], Z = 13.4, LW = 18, LH = 10, PORTEE = 600;
/** @type {Map<string, any>} */
const murs = new Map();
/** @type {Map<string, number>} */
const presence = new Map();
export const salleOccupee = (F) => system.currentTick < (presence.get(F.id) ?? 0);
function poser(M, F, type, x, y, z, k) {
  const dim = monde(F.d), at = salle(F, x, y, z), old = quiet(() => dim.getEntities({ type, location: at, maxDistance: 0.35 })) ?? [];
  for (const e of old.slice(1)) quiet(() => e.remove());
  const e = old[0] ?? quiet(() => dim.spawnEntity(type, at)); if (!e) return undefined;
  quiet(() => { e.teleport(at); e.setRotation({ x: 0, y: 0 }); }); live.add(e.id); const o = { e, v: {} }; M.tout.push(o); void k; return o;
}
const put = (o, k, v) => { if (!o || o.v[k] === v) return; o.v[k] = v; quiet(() => o.e.setProperty("arsenal:" + k, v)); };
function allumer(F) {
  const M = { F, tout: /** @type {any[]} */ ([]), relief: 0, h: new Array(36).fill(0), born: system.currentTick, tour: 0, ecran: /** @type {any} */ ({}), r: /** @type {any[]} */ ([]) }, face = F.r;
  const c = poser(M, F, "arsenal:cadre_vif", 0, -13.3, Z - 0.02, 0); put(c, "taille", 190); put(c, "face", face); M.ecran.c = c; M.ecran.o = poser(M, F, "arsenal:ecran_vif", 0, -13.3, Z - 0.05, 0);
  put(poser(M, F, "arsenal:petits_ecrans", 0, -15.138, Z, 0), "face", face);
  M.etat = poser(M, F, "arsenal:etat_vif", 7.94, -12.3225, Z, 0); put(M.etat, "taille", 153); put(M.etat, "face", face);
  M.radar = poser(M, F, "arsenal:radar_vif", -7.94, -12.3225, Z, 0); put(M.radar, "taille", 82); put(M.radar, "face", face);
  M.table = poser(M, F, "arsenal:table_vif", 0, -17.03, 0, 0);
  if (recente(F)) {
    const T = tour(F); M.base = T ? poser(M, F, "arsenal:holo_base", 0, -18, -4, 0) : poser(M, F, "arsenal:holo_petite", -7.5, -18, 5.5, 0);
    M.pe = poser(M, F, "arsenal:panneau_eau", -11.32, -13.3, 6.4, 0); put(M.pe, "face", (face + 3) % 4); M.pd = poser(M, F, "arsenal:panneau_def", 11.32, -13.3, 6.4, 0); put(M.pd, "face", (face + 1) % 4); // murs de gauche et de droite
    M.bande = poser(M, F, "arsenal:bandeau", 0, -10.7, 8.6, 0); put(M.bande, "face", face); put(M.bande, "grand", T ? 1 : 0); if (T) { M.dc = poser(M, F, "arsenal:panneau_dc", 6.6, -12.6, -7.36, 0); put(M.dc, "face", (face + 2) % 4); }
  }
  murs.set(F.id, M); return M;
}
export function eteindre(F) { const M = murs.get(F.id); if (!M) return; murs.delete(F.id); for (const o of M.tout) { live.delete(o.e.id); quiet(() => o.e.remove()); } }
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && TYPES.includes(entity.typeId) && ![...murs.values()].some((M) => M.tout.some((o) => o.e.id === entity.id))) entity.remove(); }), 6));

// ===================== IMAGES =====================
/** Envoie une image terminée : huit points par propriété, trois bits chacun */
function afficher(E, F, px) {
  for (let k = 0; k < 23; k++) { let v = 0; for (let b = 0; b < 8; b++) { const n = k * 8 + b; if (n >= LW * LH) break; v += px[n] * 8 ** b; } if (k === 22) v += 190 * 4096 + F.r * 2097152; put(E.o, "i" + k, v); }
}
const VIDE = new Uint8Array(LW * LH);
/** Le grand écran suit l'action, ou la caméra choisie au pupitre */
function repartir(M, list, now) {
  const F = M.F, E = M.ecran, ok = marche(F, E_RADAR) && !aveugle(F) ? list.filter((c) => c.ok) : [], chaud = ok.filter((c) => c.foes > 0), choisi = ok.find((c) => c.id === F.ecran);
  if (now >= (M.change ?? 0) || !ok.includes(E.cam)) { const g = choisi ?? chaud[0] ?? ok[Math.floor(M.tour++ % Math.max(1, ok.length))]; if (g !== E.cam) E.gen = undefined; E.cam = g; M.change = now + (chaud.length ? 100 : 200); }
}
function cadrer(E, list) {
  const c = E.cam, o = E.c; if (!o) return;
  put(o, "etat", !c ? (list.length ? 1 : 2) : c.ok ? 0 : 1); if (c) put(o, "num", Math.min(99, list.indexOf(c) + 1));
  const l = c ? (c.vus ?? []).map((v) => ({ v, q: repere(E.pose?.id === c.id ? { ...c, yaw: E.pose.yaw, pitch: E.pose.pitch, pos: E.pose.pos } : c, v.at, LW, LH) })).filter((x) => x.q).slice(0, 8) : [];
  for (let i = 0; i < 8; i++) { const x = l[i]; put(o, "c" + i, x ? Math.max(0, Math.min(LW - 1, x.q.x)) + 32 * Math.max(0, Math.min(LH - 1, LH - 1 - x.q.y)) + 512 * (x.v.foe ? 1 : x.v.mob ? 3 : 2) : 0); }
}
/** Avance l'image en cours : quelques rayons par tick, une image par seconde et demie */
function peindre(M, n) {
  const E = M.ecran, F = M.F;
  if (!E.cam || !E.cam.ok) { if (E.noir !== true) { E.noir = true; afficher(E, F, VIDE); } E.gen = undefined; return; }
  E.noir = false; if (!E.gen) { E.prise = { ...E.cam, pos: { ...E.cam.pos } }; E.gen = image(E.prise, LW, LH); }
  for (; n > 0; n--) { const r = E.gen.next(); if (r.done) { E.gen = undefined; E.pose = E.prise; afficher(E, F, r.value); break; } }
}
/** Radar mural : seize échos au plus, les plus proches d'abord */
function balayer(M) {
  const F = M.F, l = []; if (marche(F, E_RADAR) && !aveugle(F)) for (const m of contacts(F.o, F.d)) { const w = where(m), d = flat(w, F); if (d < PORTEE) l.push({ w, d, t: !hostile(F, m) && friend(F.o, m.oid) ? 2 : m.plane ? 1 : m.M?.hs ? 4 : 0 }); }
  l.sort((a, b) => a.d - b.d); for (const s of interceptors()) if (l.length < 16 && s.dim.id === F.d && friend(F.o, s.b.o)) l.push({ w: s.pos, d: 0, t: 3 });
  for (let i = 0; i < 16; i++) { const c = l[i]; put(M.radar, "r" + i, c ? Math.max(0, Math.min(63, Math.round(((c.w.x - F.x) / PORTEE) * 31 + 31.5))) + 64 * Math.max(0, Math.min(63, Math.round(((F.z - c.w.z) / PORTEE) * 31 + 31.5))) + 4096 * (c.t + 1) : 0); }
}

// ===================== TABLEAU D'ÉTAT =====================
const pct = (/** @type {number} */ v) => Math.max(0, Math.min(100, Math.round(v)));
function tableau(M) {
  const F = M.F, o = M.etat, L = vie(F); if (!o) return;
  const Zb = bouclierDe(F), at = F.sv?.bouclier ?? 0; M.bou = Zb ? pct((Zb.pv / Zb.max) * 100) : pct(100 - ((at - Date.now()) / 90000) * 100);
  const part = (/** @type {string} */ k, /** @type {string} */ m, bon) => { const n = PLANS[F.t].mach.filter((/** @type {any} */ x) => x[0] === m).length; return n ? pct((bases.reduce((s, b) => s + (b.lot === F.id && b.k === k && !jammed(b) ? bon(b) : 0), 0) / n) * 100) : 0; };
  const foes = jeu.b ? jeu.b.eq.map((/** @type {any} */ e) => e.fort && e.fort !== F.id && tousForts().find((q) => q.id === e.fort)).filter(Boolean) : tousForts().filter((q) => q !== F && q.ok && !friend(F.o, q.o)), E = foes.sort((a, b) => sante(a) - sante(b))[0];
  put(o, "nous", pct(sante(F) * 100)); put(o, "co", pct(F.hp / 10)); put(o, "gat", part("ciws", "ciws", (b) => b.n / FULL.ciws)); put(o, "sil", part("lm", "silo", (b) => (b.m && !loading(b) ? 1 : 0))); put(o, "roq", part("lrm", "lrm", (b) => b.n / FULL.lrm)); put(o, "eux", E ? pct(sante(E) * 100) : 0);
  put(o, "etat", foes.some(aveugle) ? 4 : jeu.b?.phase === "prep" ? 3 : L?.in?.length ? 2 : L?.hot ? 1 : 0);
}

// ===================== HOLOGRAMME DE LA BASE ET PANNEAUX =====================
/** Étage où se voit chaque système piraté */
const LOGE = { cameras: 2, radar: 2, dca: 1, courant: 6, air: 7, ecrans: 4, portes: 0 };
/** Tout ce que la base sait d'elle-même, étage par étage */
function apercu(M, now) {
  const F = M.F, L = vie(F) ?? {}, T = tour(F), N = T ? 12 : 2, E = T ? etages(F) : [], A = airDe(F), nuit = noir(F), et = [0, 0], B = { feu: 0, eau: 0, gaz: 0, conf: 0, vir: 0, ami: 0, enn: 0 }, vus = decouverts(F);
  for (let i = 0; i < N; i++) {
    const coeur_ = i === N - 1, h = !T || coeur_ ? F.hp / 10 : E[i].h, e = coeur_ && F.hp <= 0 ? 2 : T && !coeur_ && !marche(F, i) ? 2 : nuit ? 3 : h <= 60 ? 1 : 0; et[Math.floor(i / 6)] += e * 4 ** (i % 6);
    const b = 2 ** i; if (brule(F, i)) B.feu += b; if (niveau(F, i) > 6) B.eau += b; if (A.g[i] > 8 || A.r[i] > 14) B.gaz += b; if (confine(F, i) || portesEtanches(F, i)) B.conf += b; if (vus.some(([k]) => (T ? /** @type {any} */ (LOGE)[k] ?? SERVEURS : 1) === i)) B.vir += b;
  }
  for (const { p, i } of dedansBase(F)) if (i >= 0 && i < N) { if (friend(F.o, p.id)) B.ami |= 2 ** i; else B.enn |= 2 ** i; }
  const h = M.base, C = cuves(F), dc = defcon(F), Zb = bouclierDe(F); put(h, "et0", et[0]); if (T) put(h, "et1", et[1]); for (const [k, v] of Object.entries(B)) put(h, k, v); put(h, "co", pct(F.hp / 10)); put(h, "dc", dc); put(h, "bouc", Zb && Zb.pv > 0 ? 1 : 0); put(h, "cua", pct(C[0])); put(h, "cub", pct(C[1]));
  put(M.bande, "dc", dc); put(M.dc, "dc", dc);
  const e = M.pe; put(e, "co", pct(F.hp / 10)); put(e, "bat", pct(F.bat ?? 100)); put(e, "cua", pct(C[0])); put(e, "cub", pct(C[1])); put(e, "eau", pct(F.eau ?? 100)); put(e, "gaz", pct(F.gx ?? 100));
  put(e, "etat", F.fus ? 7 : now < (L.jet ?? 0) ? 2 : F.scr > 0 ? 1 : aveugle(F) ? 6 : B.eau ? 3 : B.feu ? 4 : surBatteries(F) ? 5 : 0);
  const d = M.pd, dcas = bases.filter((b) => b.lot === F.id && b.k === "dca"), on = alim(F, "dca"), en = flying.filter((m) => m.phase !== "crash" && m.dim.id === F.d && hostile(F, m)).length;
  put(d, "ha", on ? pct(((F.ha ?? maxHaut(F)) / maxHaut(F)) * 100) : 0); put(d, "dca", on ? pct((dcas.reduce((s, b) => s + (jammed(b) ? 0 : b.n), 0) / Math.max(1, PLANS[F.t].mach.filter((/** @type {any} */ m) => m[0] === "dca").length * FULL.dca)) * 100) : 0); put(d, "las", alim(F, "laser") ? pct(F.jus ?? 100) : 0); put(d, "mo", alim(F, "laser") ? pct(L.mo ?? 100) : 0); put(d, "der", on ? pct(((F.hd ?? maxDer(F)) / maxDer(F)) * 100) : 0); put(d, "bou", M.bou ?? 0); put(d, "menace", Math.min(99, en)); put(d, "ev", L.ev && now < L.ev[1] ? L.ev[0] : 0);
}

// ===================== TABLE TACTIQUE =====================
const MAILLE = 24;
/** Relief autour de la base, une colonne tous les 24 blocs ; repris en continu, colonne par colonne */
function relief(M, n) {
  const F = M.F, dim = monde(F.d);
  for (let q = 0; q < n; q++) {
    const i = M.relief++ % 36, x = F.x + ((i % 6) - 2.5) * MAILLE, z = F.z + (Math.floor(i / 6) - 2.5) * MAILLE, y = quiet(() => dim.getTopmostBlock({ x: Math.floor(x), z: Math.floor(z) })?.location.y);
    if (y !== undefined) M.h[i] = Math.max(0, Math.min(15, Math.round((y - F.y) / 2.2 + 6)));
    if (i % 6 === 5) { let v = 0; for (let k = 0; k < 6; k++) v += M.h[i - 5 + k] * 16 ** k; put(M.table, "g" + Math.floor(i / 6), v); }
  }
}
function vif(M) {
  const F = M.F, f = [], a = [], n = [], add = (l, max, at) => { if (l.length >= max) return; const x = Math.round(((at.x - F.x) / (MAILLE * 3)) * 31.5 + 31.5), z = Math.round(((at.z - F.z) / (MAILLE * 3)) * 31.5 + 31.5); if (x < 0 || x > 63 || z < 0 || z > 63) return; l.push(x + 64 * z + 4096 * Math.max(1, Math.min(31, Math.round((at.y - F.y) / 4 + 7)))); };
  if (!aveugle(F)) for (const m of flying) if (m.dim.id === F.d && m.phase !== "crash" && m.pos && !hidden(m)) { const ami = !hostile(F, m) && friend(F.o, m.oid); if (ami) add(a, 6, m.pos); else if (vie(F)?.hot) add(f, 9, m.pos); }
  for (const s of interceptors()) if (s.dim.id === F.d && friend(F.o, s.b.o)) add(n, 5, s.pos);
  const vus = new Set((M.list ?? []).flatMap((/** @type {any} */ c) => (c.vus ?? []).filter((/** @type {any} */ v) => v.p && v.foe).map((/** @type {any} */ v) => v.p.id)));
  for (const p of gens()) if (p.dimension.id === F.d && !absent(p)) { if (friend(F.o, p.id)) { if (p.location.y > F.y - 2) add(a, 6, p.location); } else if (vus.has(p.id)) add(f, 9, p.location); }
  for (let i = 0; i < 9; i++) put(M.table, "f" + i, f[i] ?? 0); for (let i = 0; i < 6; i++) put(M.table, "a" + i, a[i] ?? 0); for (let i = 0; i < 5; i++) put(M.table, "n" + i, n[i] ?? 0);
}

// ===================== BOUCLE =====================
const dedans = (F, p) => { if (p.dimension.id !== F.d || absent(p)) return false; const l = local(F, p.location), s = PLANS[F.t].sa ?? [0, 0, 0], x = l.x - s[0], y = l.y - s[1], z = l.z - s[2]; return y < -9 && y > -20 && Math.abs(x) < 13 && z > -8 && z < 15; };
boucle(() => {
  const now = system.currentTick, all = tousForts();
  if (now % 10 === 0) for (const F of all) {
    if (!F.ok || !neuf(F)) continue;
    const l = marche(F, SALLE) && alim(F, "ecrans") ? gens().filter((p) => dedans(F, p)) : [];
    if (l.length) { presence.set(F.id, now + 200); if (!murs.has(F.id)) quiet(() => allumer(F)); }
    else if (murs.has(F.id) && now > (presence.get(F.id) ?? 0)) eteindre(F);
    if (l.length && (M => M && M.tout.some((/** @type {any} */ o) => !o.e.isValid))(murs.get(F.id))) eteindre(F); // un écran a disparu : tout est relancé
  }
  if (!murs.size) return;
  for (const M of [...murs.values()]) {
    if (!all.includes(M.F)) { eteindre(M.F); continue; }
    quiet(() => {
      const k = now % 10; if (!M.list || k === 3) { const list = camsDe(M.F.o, M.F.d); M.list = list; repartir(M, list, now); }
      if (now % 4 === 0 && M.list.length) { const c = M.list[Math.floor(now / 4) % M.list.length]; if (c.ok) { c.vus = vivants(c); c.foes = c.vus.filter((/** @type {any} */ v) => v.foe).length; } } // les contacts d'une caméra, chacune son tour
      if (k === 5) cadrer(M.ecran, M.list);
      peindre(M, beau() ? 12 : 7);
      if (k === 7) tableau(M); if (k === 2 && M.base) apercu(M, now);
      if (k === 8 || k === 4) balayer(M);
      if (now - M.born < 20) relief(M, 4); else if (now % 8 === 1) relief(M, 1); if (now % 3 === 0) vif(M);
    });
  }
}, 1);
/** Caméra affichée sur le grand écran, pour le pupitre */
export const surGrandEcran = (F) => murs.get(F.id)?.ecran.cam;
export function choisir(F, c) { F.ecran = c?.id; const M = murs.get(F.id); if (M) M.change = 0; }
