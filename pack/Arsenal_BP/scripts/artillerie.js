import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, shake, hud, countAmmo, takeAmmo, ask, explode, dropBomb, destruction, souffler, illimite, monde } from "./main.js";
import { flying, addFlying, bases, save, jammed, flat, top, visual, drop, tell, openArea, closeArea, ready, ground, icon, raze } from "./missiles.js";
import { friend, noterDepart, pickTarget } from "./radar.js";
import { charge, loading, partOf, thud } from "./machines.js";
import { frappe } from "./reacteur.js";
import { advance, blocked, corridor, dessous, lacher_, leave, perdu, plan, ticks, PITCH } from "./trajet.js";
import { cfg, extras, restock } from "./reglages.js";
import { confrere, jeu, treve } from "./equipes.js";
import { trainer } from "./trainee.js";
import { intrusDe } from "./hostile.js";
import { PIECES, fiche } from "./pieces.js";
import { bloque } from "./partie.js";
const boucle = boucles("artillerie");

// ===================== ARTILLERIE =====================
// Le bloc est posé au milieu de la pièce. Le serveur mène lui-même la mise en batterie, le pointage, le recul et le chargement :
// ce que l'on voit est donc toujours ce qui se passe vraiment.
export const MUN = "arsenal:obus_artillerie", PLEIN = 40, PRES = 30;
/** @type {Record<string, { n: string, i: string, d: string }>} */
const OBUS$ = () => ({
  explosif: { n: (EN ? "Explosive" : "Explosif"), i: "m_explosif", d: (EN ? "bursts on contact" : "éclate en touchant") },
  retard: { n: (EN ? "Armor-piercing" : "Perforant"), i: "m_bunker", d: (EN ? "digs in, then explodes" : "s'enfonce, puis explose") },
  fusant: { n: (EN ? "Airburst" : "Fusant"), i: "m_fragment", d: (EN ? "bursts in the air: nothing survives in the open" : "éclate en l'air : à découvert, rien ne tient") },
  eclairant: { n: (EN ? "Illumination" : "Éclairant"), i: "leurres", d: (EN ? "lights up the area for thirty seconds and marks enemies" : "éclaire trente secondes et signale les ennemis") },
  grappe: { n: (EN ? "Cluster" : "Sous-munitions"), i: "m_multiple", d: (EN ? "opens in the air, covers a wide area" : "s'ouvre en l'air, couvre une grande zone") },
  guide: { n: (EN ? "Guided" : "Guidé"), i: "guidage", d: (EN ? "lands right on the point, slower to load" : "tombe pile sur le point, plus long à charger") },
  incendiaire: { n: (EN ? "Incendiary" : "Incendiaire"), i: "m_incendiaire", d: (EN ? "sets the area on fire" : "met le feu à la zone") },
  thermo: { n: (EN ? "Thermobaric" : "Thermobarique"), i: "m_lourd", d: (EN ? "a fireball that sucks the air in" : "une boule de feu qui aspire l'air") },
});
let OBUS = OBUS$(); bilingue(OBUS$, () => OBUS, (v) => { OBUS = v; });
const MODES$ = () => ([[(EN ? "Ranging shot" : "Tir de réglage"), (EN ? "a single round: it corrects the next ones" : "un seul coup : il corrige les suivants")], [(EN ? "Salvo" : "Salve"), (EN ? "all rounds in a row" : "tous les coups à la suite")], [(EN ? "Simultaneous impact" : "Coups simultanés"), (EN ? "several shells, several arcs, one arrival" : "plusieurs obus, plusieurs hauteurs, une seule arrivée")], [(EN ? "Rolling barrage" : "Barrage roulant"), (EN ? "the impact moves forward eight blocks each round" : "l'impact avance de huit blocs à chaque coup")], [(EN ? "Harassment" : "Harcèlement"), (EN ? "a round now and then, until you stop it" : "un coup de temps en temps, jusqu'à l'arrêt")]]);
let MODES = MODES$(); bilingue(MODES$, () => MODES, (v) => { MODES = v; });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => ((a % 360) + 540) % 360 - 180, RAD = Math.PI / 180;
export const obusDe = (b) => { const F = fiche(b), o = cfg(b, "ob"); return F.o.includes(o) ? o : F.o[0]; };
export const nomPiece = (b) => fiche(b)?.n ?? (EN ? "Artillery" : "Artillerie");
export const portee = (b) => fiche(b)?.por ?? 0;
/** Une pièce prête à tirer sur ce point ? */
export const prete = (b, at) => b.k === "art" && b.n > 0 && !b.busy && !jammed(b) && flat(at, b) >= PRES && flat(at, b) <= portee(b);

// ===================== MOUVEMENTS =====================
/** @type {Map<any, any>} */
const etats = new Map();
const etat = (b) => { let e = etats.get(b); if (!e) { const f = b.cap ?? partOf(b)?.face ?? 180; etats.set(b, (e = { cap: f, dep: 0, tour: 0, site: repos(b), rec: 0, chg: 1, tubes: tubes(b), file: [], fin: 0, bruit: 0 })); } return e; };
const repos = (b) => (fiche(b).t === "c" ? 4 : 1), tubes = (b) => (fiche(b).gr ? Math.min(fiche(b).sal, b.n) : 0);
/** N'envoie que ce qui a bougé */
function pose(b) {
  const s = partOf(b), e = etat(b); if (!s) return;
  const p = (k, v) => { const q = Math.round(v * 100) / 100; if (s.v[k] !== q) { s.v[k] = q; quiet(() => s.e.setProperty("arsenal:" + k, q)); } };
  p("cap", wrap(e.cap)); p("dep", e.dep); p("tour", wrap(e.tour)); p("site", e.site); p("rec", e.rec); p("chg", e.chg); p("tubes", e.tubes);
}
const vers = (a, b, pas) => (Math.abs(b - a) <= pas ? b : a + Math.sign(b - a) * pas);
/** Avance un angle en douceur : il démarre et s'arrête sans à-coup */
function tourner(e, k, but, max, tour = false) { const d = tour ? wrap(but - e[k]) : but - e[k], v = "v_" + k; e[v] = vers(e[v] ?? 0, clamp(d * 0.22, -max, max), max / 7); if (Math.abs(d) < 0.12 && Math.abs(e[v]) < 0.12) { e[k] = tour ? wrap(but) : but; e[v] = 0; return true; } e[k] += Math.abs(e[v]) > Math.abs(d) ? d : e[v]; if (tour) e[k] = wrap(e[k]); return Math.abs(d) < 0.5; }
/** Point du monde : décalage dans l'axe du véhicule (avant), de côté, en hauteur */
const avant = (y) => ({ x: -Math.sin(y * RAD), y: 0, z: Math.cos(y * RAD) });
/** Bouche du canon, ou bout du tube i, dans la position actuelle */
export function bouche(b, i = 0) {
  const F = fiche(b), e = etat(b), f = avant(e.cap), t = avant(e.cap + e.tour), c = { x: t.z, y: 0, z: -t.x }, s = e.site * RAD, [Cy, Cz] = F.C, o = F.tb ? F.tb[Math.min(F.tb.length - 1, Math.floor((i * F.gr) / F.sal))] : [0, 0], L = F.L + 0.4;
  const g = add(top(b, 0), mul(f, -F.T)), q = add(g, mul(t, F.T - Cz + L * Math.cos(s) - o[1] * Math.sin(s))); return { x: q.x + c.x * o[0], y: q.y + Cy + L * Math.sin(s) + o[1] * Math.cos(s), z: q.z + c.z * o[0] };
}
/** Hausse et direction pour atteindre ce point ; angle : inclinaison voulue au départ */
function viser(b, to, angle) { const d = Math.max(1, flat(to, b)), r = d * 0.36; return { cap: Math.atan2(-(to.x - b.x - 0.5), to.z - b.z - 0.5) / RAD, site: Math.atan2(Math.min(330, r * Math.tan(angle * RAD)), r) / RAD }; }

// ===================== PRÉPARER UN TIR =====================
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.33;
/** Écart normal d'un coup : il grandit avec la distance, un tir de réglage le divise par deux */
function ecart(b, F, ob) { const d = flat({ x: b.cx, z: b.cz }, b); return ob === "guide" ? 0 : F.disp * (0.35 + 0.65 * Math.min(1, d / F.por)) * (b.rg === `${b.cx},${b.cz}` ? 0.5 : 1); }
const temps = (b, F, to, angle) => { const m = { rocket: true, prof: "obus", v: 1, M: { vit: F.v ?? 1.6 }, angle, from: top(b, 2), to: { ...to } }; plan(m, 1); m.u = 0.02; return Math.round(ticks(m)); };
/** Durée avant l'arrivée du premier coup, mise en batterie comprise */
export function delai(b, t) { const F = fiche(b), v = viser(b, { x: t.cx + 0.5, z: t.cz + 0.5 }, 43), e = etat(b), y = wrap(v.cap - e.cap - e.tour); return Math.round(Math.max(Math.abs(y) / 2, Math.abs(v.site - e.site)) + (1 - e.dep) * 45 + 22 + temps(b, F, { x: t.cx, y: t.cy ?? b.y, z: t.cz }, 43)); }
/** Lance un tir ; mode : voir MODES ; arrivee : tick où le premier coup doit tomber */
export function feu(p, b, mode = cfg(b, "md"), nb = 0, arrivee = 0) {
  const F = fiche(b), now = system.currentTick; if (!F || b.busy || !b.n || jammed(b) || !Number.isFinite(b.cx)) return false;
  if (treve()) { quiet(() => p?.isValid && hud(p, (EN ? "§6Preparation: firing is blocked until the battle starts" : "§6Préparation : les tirs sont bloqués jusqu'au début de la bataille"), 60)); return false; }
  if (bloque(b.o, "artillerie", p)) return false; const d = flat({ x: b.cx, z: b.cz }, b); if (d < PRES || d > F.por) return false;
  if (mode === 2 && F.mr < 2) mode = 1; const ob = obusDe(b), e = etat(b), dim = monde(b.d), n = mode === 0 || mode === 4 ? 1 : Math.min(b.n, nb || (mode === 2 ? F.mr : cfg(b, "nb") || F.sal)), w = norm({ x: b.cx + 0.5 - b.x, y: 0, z: b.cz + 0.5 - b.z }), S = ecart(b, F, ob), R = mode === 0 || ob === "guide" && mode !== 1 ? 0 : cfg(b, "ray"), A = PITCH[cfg(b, "arc")] ?? 43, L = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rnd(0.4), r = n > 1 && mode !== 3 ? Math.sqrt((i + 0.5) / n) * R : 0, s = mode === 0 ? S * 1.2 : S, av = mode === 3 ? i * 8 : 0, k = { x: Math.cos(a) * r + gauss() * s * 0.6, z: Math.sin(a) * r + gauss() * s * 0.6 }, l = gauss() * s * 0.55; // la portée varie plus que la direction
    L.push({ to: { x: b.cx + 0.5 + k.x + w.x * (av + l), y: b.cy, z: b.cz + 0.5 + k.z + w.z * (av + l) }, angle: mode === 2 ? 66 - (i * 40) / Math.max(1, n - 1) : A, ob, i, n, mode });
  }
  if (mode === 2) { const T = L.map((c) => temps(b, F, { ...c.to, y: c.to.y ?? b.y }, c.angle)); let t = 0; L.forEach((c, i) => { t = Math.max(i ? t + 15 : 0, T[0] - T[i]); c.t = t; }); } else L.forEach((c, i) => { c.t = i * F.cad * (ob === "guide" ? 1.6 : 1); });
  Object.assign(e, { file: L, t0: 0, p, on: true, lane: corridor(dim, top(b), { x: b.cx, y: 0, z: b.cz }), tard: arrivee ? arrivee - temps(b, F, { x: b.cx, y: b.cy ?? b.y, z: b.cz }, L[0].angle) : 0 }); e.lane.users += n - 1; b.busy = true; b.harc = mode === 4; save();
  quiet(() => p?.isValid && hud(p, (EN ? `§6${F.n} §7- ${MODES[mode][0].toLowerCase()}, ${n} round${n > 1 ? "s" : ""}` : `§6${F.n} §7- ${MODES[mode][0].toLowerCase()}, ${n} coup${n > 1 ? "s" : ""}`), 60)); return true;
}
export function cesser(b) { const e = etats.get(b); b.harc = false; if (!e?.on) return; for (let i = 0; i < e.file.length; i++) { const q = { lane: e.lane }; leave(q, 1); } e.file = []; arreter(b, e); }
function arreter(b, e) { e.on = false; e.lane = undefined; e.fin = system.currentTick + 170; b.busy = false; save(); if (!b.harc && b.left > 0) b.left = 0; }

// ===================== VIE D'UNE PIÈCE =====================
function vivre(b, now) {
  const F = fiche(b), e = etat(b), dim = monde(b.d), s = partOf(b);
  if (e.rec > 0) { e.rec = now - e.coup < 2 ? 1 : e.rec * 0.86; if (e.rec < 0.01) e.rec = 0; }
  if (e.chg < 1) { const a = e.chg; e.chg = Math.min(1, e.chg + 1 / e.duree); if (F.t === "c" && a < 0.3 && e.chg >= 0.3 && F.cad > 30) sound(dim, F.cal < 90 || !e.long ? "art_culasse_main" : "art_culasse", top(b, 1.6), 2.4, F.cal > 180 ? 0.8 : 1); }
  if (e.on) {
    const c = e.file[0]; if (!c || jammed(b) || !b.n) { while (e.file.length) { e.file.pop(); leave({ lane: e.lane }, 1); } arreter(b, e); pose(b); return; }
    if (loading(b) && !e.t0) { pose(b); return; }
    const v = viser(b, c.to, c.angle); let pret = true;
    if (s) {
      const y = wrap(v.cap - e.cap);
      if (Math.abs(y) > F.arc && (e.piv || Math.abs(y) > F.arc)) e.piv = true;
      if (e.piv) { // hors du débattement : la pièce relève ses bêches et se tourne tout entière
        pret = false; if (e.dep > 0) { if (e.dep === 1) sound(dim, "art_replie", top(b), 2.4); e.dep = Math.max(0, e.dep - 1 / 30); } else { if (now >= e.bruit) { e.bruit = now + 34; sound(dim, F.la > 1.5 && b.g !== "art_bertha" && b.g !== "art_m777" ? "art_moteur" : "art_tourelle", top(b), 2.6, F.la > 1.5 ? 1 : 0.6); } const vite = F.cal > 180 && F.t === "c" ? 1 : 1.7; if (now % 5 === 0) for (const z of [-1, 1]) fx(dim, "onde_sol", add(top(b, 0.1), mul(avant(e.cap), z * 3)), { direction: { x: rnd(1), y: 0.05, z: rnd(1) } }); if (tourner(e, "cap", v.cap, vite, true)) { e.piv = false; b.cap = Math.round(e.cap * 10) / 10; s.face = b.cap; save(); thud(dim, top(b, 0), 0.4); } }
      } else if (e.dep < 1) { pret = false; if (!e.dep) sound(dim, F.cal < 130 && F.t === "c" ? "art_culasse_main" : "art_deploie", top(b), 2.8); e.dep = Math.min(1, e.dep + 1 / 40); if (e.dep >= 0.93 && !e.pied) { e.pied = true; thud(dim, add(top(b, 0), mul(avant(e.cap), -F.ar + 0.6)), 0.8); } }
      else { const a = tourner(e, "tour", F.arc >= 180 ? wrap(v.cap - e.cap) : clamp(wrap(v.cap - e.cap), -F.arc, F.arc), 2.4, true), h = tourner(e, "site", v.site, 1.5); pret = a && h; if (!pret && now >= e.bruit && Math.abs(e.v_tour ?? 0) + Math.abs(e.v_site ?? 0) > 0.6) { e.bruit = now + 19; sound(dim, "art_tourelle", top(b, 1.5), 1.6, 0.95 + rnd(0.06)); } }
    }
    if (!e.t0 && pret) { if (now < e.tard) { pose(b); return; } e.t0 = now + (e.tard ? 0 : 8); }
    if (e.t0 && now >= e.t0 + c.t && (pret || now > e.t0 + c.t + 50) && now - (e.coup ?? -99) > 3) {
      if (c.t && now > e.t0 + c.t) e.t0 = now - c.t; // un coup en retard décale les suivants, il ne les tasse pas
      e.file.shift(); tirer(b, F, e, c, dim, now); if (!e.file.length) suite(b, e, now);
    }
    pose(b); return;
  }
  if (now > e.fin && (e.tour || e.site !== repos(b) || e.dep)) { const a = tourner(e, "tour", 0, 1.8, true), h = tourner(e, "site", repos(b), 1.1); if (a && h) { e.tour = 0; e.site = repos(b); if (e.dep === 1) sound(dim, "art_replie", top(b), 2); e.dep = Math.max(0, e.dep - 1 / 34); e.pied = false; } }
  if (F.gr && now % 10 === 0) { const t = loading(b) ? 0 : tubes(b); if (t !== e.tubes) { if (t > e.tubes) sound(dim, "tube_verrou", top(b, 2), 2.2); e.tubes = t; } }
  pose(b);
}
/** Après le dernier coup : harcèlement, salve suivante, ou repos */
function suite(b, e, now) {
  const p = e.p, encore = b.harc && b.n > 0; arreter(b, e); if (!encore) return;
  e.fin = now + 900; system.runTimeout(() => { if (b.harc && bases.includes(b) && !b.busy) { if (!feu(p, b, 4)) b.harc = false; } }, 70 + Math.floor(Math.random() * 170));
}
const vibre = (dim, at, k, r) => tell(dim, at, r, (o, d) => shake(o, k * (1 - d / (r + 2)), 0.45, "positional"));
/** Le départ du coup */
function tirer(b, F, e, c, dim, now) {
  const rang = F.gr ? F.sal - Math.min(F.sal, b.n) : 0, from = bouche(b, rang), gros = F.cal / 155, y = e.cap + e.tour, dir = norm({ x: -Math.sin(y * RAD) * Math.cos(e.site * RAD), y: Math.sin(e.site * RAD), z: Math.cos(y * RAD) * Math.cos(e.site * RAD) }), cote = { x: dir.z, y: 0, z: -dir.x };
  b.n--; b.tirs = (b.tirs ?? 0) + 1; e.coup = now; e.tubes = F.gr ? Math.max(0, Math.min(F.sal, b.n)) : 0; e.duree = Math.max(8, F.cad * 0.92); e.long = F.cad > 40; e.chg = F.t === "c" ? 0 : 1; e.rec = F.t === "c" ? 1 : 0.25;
  const loin = F.t === "c" ? (F.cal > 180 ? "art_loin_gros" : "art_loin") : F.sn === "art_orgue" ? "art_orgue_loin" : "art_roquette_loin"; report(dim, from, F.sn, loin, 1.7, 340, undefined, F.t === "c" ? (F.cal > 180 ? "basse_enorme" : "basse_lourd") : undefined);
  if (F.t === "c") { // éclair de bouche, jets de côté du frein, anneau d'air et poussière chassée du sol
    fx(dim, "exp_flash", from, { taille: 0.8 + gros * 0.9 }); fx(dim, "exp_boule", add(from, mul(dir, 0.8)), { taille: 0.22 + gros * 0.3 });
    for (let k = 0; k < 4; k++) fx(dim, "gerbe_feu", add(from, mul(dir, k * 0.4)), { direction: dir });
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) fx(dim, "flamme_missile", add(from, mul(dir, -0.5)), { direction: norm(add(mul(cote, s), mul(dir, -0.35))) });
    for (let k = 0; k < 14; k++) { const a = k * 0.449; fx(dim, "souffle", from, { direction: norm(add(mul(cote, Math.cos(a)), { x: 0, y: Math.sin(a), z: 0 })) }); fx(dim, "onde_sol", { x: from.x, y: top(b, 0.12).y, z: from.z }, { direction: { x: Math.cos(a), y: 0.06, z: Math.sin(a) } }); }
    for (let k = 0; k < 8; k++) fx(dim, "onde_sol", top(b, 0.1), { direction: { x: rnd(1), y: 0.05, z: rnd(1) } });
    if (F.cal > 60 && F.cad > 12) system.runTimeout(() => quiet(() => { if (F.cal < 135) fx(dim, "douille_grosse", bouche0(b), { direction: norm(add(mul(dir, -1), { x: rnd(0.3), y: 0.5, z: rnd(0.3) })) }); }), 9);
    vibre(dim, top(b), 0.55 + gros * 0.5, 16 + gros * 14);
  } else {
    const cul = add(from, mul(dir, -F.L)); for (let k = 0; k < 10; k++) fx(dim, k % 2 ? "onde_sol" : "souffle", cul, { direction: { x: -dir.x + rnd(0.5), y: -dir.y * 0.3 + rnd(0.2), z: -dir.z + rnd(0.5) } });
    for (let k = 0; k < 3; k++) { fx(dim, "flamme_missile", add(cul, mul(dir, -k * 0.5)), { direction: mul(dir, -1) }); fx(dim, "gerbe_feu", from, { direction: mul(dir, -1) }); }
    fx(dim, "exp_flash", from, { taille: 1.1 }); vibre(dim, from, 0.35 + gros * 0.2, 18);
  }
  const m = { rocket: true, obus: F.t === "c" ? 1 : 2, arme: (EN ? `Artillery (${F.n})` : `Artillerie (${F.n})`), gros: !!F.gros, prof: "obus", ob: c.ob, F, piece: b, mode: c.mode, dernier: c.i === c.n - 1, v: 1, M: { id: MUN, n: F.n, c: "§6", t: 1, range: F.por, gap: 0, dca: F.gros ? 0.5 : 0, vit: F.v ?? 1.6 }, dim, owner: e.p, oid: b.o, on: b.on, angle: c.angle, to: c.to, from, pos: from, dir, vel: mul(dir, 2), speed: F.t === "c" ? 5 : 1.4, phase: "montee", age: 0, beat: c.i * 7, lead: c.i % 4 === 0, hp: F.t === "c" ? 8 : F.gros ? 22 : 11, k: F.k * (jeu.b ? 0.55 : 1), perce: c.ob === "retard" ? (F.cal > 180 ? 3 : 1.6) : 0, mute: c.i > 0, chased: {}, known: {}, flares: 0, lane: e.lane, entity: undefined, area: undefined };
  plan(m, 1); m.entity = visual(dim, engin(m), from, undefined, dir); taille(m); addFlying(m); openArea(m); repere(b, m);
}
/** Culasse, pour la douille qui tombe */
function bouche0(b) { const F = fiche(b), e = etat(b), f = avant(e.cap), t = avant(e.cap + e.tour); return add(add(top(b, F.C[0]), mul(f, -F.T)), mul(t, F.T - F.C[1] - 0.8)); }
const engin = (m) => (m.obus === 1 ? "arsenal:obus_art" : "arsenal:roquette_art");
function taille(m) { if (m.entity && m.vu !== m.entity) { m.vu = m.entity; quiet(() => m.entity.setProperty("arsenal:taille", m.obus === 1 ? clamp(m.F.cal / 100, 0.8, 4) : m.F.vol ?? 1)); } }

// ===================== L'OBUS EN VOL =====================
let siffle = 0;
export function stepObus(m) {
  m.age++; const dim = m.dim;
  if (m.phase === "crash") { drop(m.entity); fx(dim, "exp_flash", m.pos, { taille: 0.7 }); fx(dim, "exp_boule", m.pos, { taille: 0.35 }); fx(dim, "eclat_air", m.pos); for (let i = 0; i < 6; i++) fx(dim, "etincelles", m.pos, { direction: { x: rnd(1), y: rnd(1), z: rnd(1) } }); sound(dim, "eclat_air", m.pos, 5); closeArea(m, 1); leave(m, 1); return false; } // touché en l'air : il éclate là, rien ne tombe
  const how = advance(m, engin(m)); taille(m);
  if (how === "loin") return true;
  const t = ticks(m);
  if (!m.warned && m.lead && t < 80) { m.warned = true; if (!m.mute) tell(dim, m.to, 90, (o) => { hud(o, (EN ? "§4§lARTILLERY FIRE §r§c- TAKE COVER" : "§4§lTIR D'ARTILLERIE §r§c- À COUVERT"), 50); own(o, "alerte_critique", 0.6); }); }
  if (m.to.y === undefined && m.age % 5 === 0 && ready(m)) m.to.y = (quiet(() => dim.getTopmostBlock({ x: Math.floor(m.to.x), z: Math.floor(m.to.z) })?.location.y) ?? 64) + 1;
  if (m.obus === 2) { const back = mul(m.dir, -1); fx(dim, "flamme", add(m.pos, mul(back, 1.6)), { direction: back }); if (m.age % (m.F.sal > 20 ? 4 : 2) === 0) trainer(m, "trainee_fine", 6, 0.35); } else if (m.age % 2 === 0) fx(dim, "lueur", m.pos, { taille: 0.45 + m.F.cal / 400 });
  if (!m.dive && m.u > 0.5 && t < 40) { m.dive = true; if (system.currentTick - siffle > 5) { siffle = system.currentTick; sound(dim, "art_sifflet", m.to, 5, m.F.cal > 180 ? 0.8 : 1); } }
  if (how === "arrive" && !blocked(m) && ready(m)) lacher_(m);
  const haut = { grappe: 26, fusant: 9, eclairant: 34 }[m.ob] ?? 0, hit = blocked(m), air = !hit && haut && m.u > 0.6 && t < 60 && dessous(m, haut);
  if (!hit && !air && (how !== "arrive" || m.libre)) { if (!m.libre || !perdu(m)) return true; drop(m.entity); closeArea(m, 1); leave(m, 1); return false; }
  drop(m.entity); const at = hit ? add(add(hit.block.location, hit.faceLocation), mul(m.dir, -0.4)) : m.pos; tomber(m, at, !!air); closeArea(m, 220); leave(m, 160); return false;
}
function tomber(m, at, air) {
  const dim = m.dim, F = m.F, o = m.owner?.isValid ? m.owner : undefined, G = F.cal / 155, ob = air || !{ grappe: 1, fusant: 1, eclairant: 1 }[m.ob] ? m.ob : "explosif";
  if (m.mode === 0) regler(m, at);
  if (ob === "eclairant") { eclairer(m, at); return; }
  frappe(m, at, "r");
  if (ob === "grappe") { fx(dim, "exp_flash", at, { taille: 1.4 }); report(dim, at, "explosion_grenade", "explosion_loin", 1.1, 200); const n = F.t === "r" ? 7 : 8; for (let i = 0; i < n; i++) { const a = i * (6.283 / n), r = 0.12 + Math.random() * 0.4; dropBomb(m.owner, dim, at, { x: m.vel.x * 0.2 + Math.cos(a) * r, y: -0.7, z: m.vel.z * 0.2 + Math.sin(a) * r }); } return; }
  if (ob === "fusant") { // éclatement en l'air : les éclats arrosent le sol, le terrain ne bouge presque pas
    explode(dim, at, { power: 1, radius: F.ra * 1.9, dmg: F.dg * 0.85, fire: false, size: 0.9 + G * 0.4, snd: "explosion" }, o); for (let i = 0; i < 16; i++) fx(dim, "etincelles", at, { direction: { x: rnd(1), y: -1, z: rnd(1) } });
    for (let i = 0; i < 9; i++) { const g = ground(m, at.x + rnd(F.ra), at.z + rnd(F.ra), at.y); if (g) system.runTimeout(() => { fx(dim, "gerbe_terre", g); }, 2 + (i % 4)); } return;
  }
  const hot = ob === "incendiaire" || ob === "thermo", K = { power: hot ? F.pw * 0.7 : F.pw, radius: F.ra, dmg: F.dg, fire: hot, size: 0.9 + G * 0.55, snd: F.cal > 180 && F.t === "c" ? "explosion_sourd" : "explosion" }, go = (q) => { explode(dim, q, K, o); for (let i = 0; i < 4 + G * 4; i++) fx(dim, "gerbe_terre", add(q, { x: rnd(1.5), y: 0, z: rnd(1.5) })); };
  if (ob === "retard") { const n = F.cal > 180 ? 4 : 2; sound(dim, "impact_pierre", at, 3, 0.6); thud(dim, at, G); for (let i = 1; i <= n; i++) if (destruction()) system.runTimeout(() => quiet(() => souffler(dim, add(at, mul(m.dir, i * 1.5)), 1.8 + G * 0.3, { breaksBlocks: true })), i * 2); system.runTimeout(() => go(add(at, mul(m.dir, n * 1.5 + 0.6))), n * 2 + 4); } else go(at);
  if (ob === "thermo") for (let k = 0; k < 3; k++) system.runTimeout(() => { fx(dim, "exp_boule", add(at, { x: rnd(3), y: 1 + k, z: rnd(3) }), { taille: 1.5 }); fx(dim, "exp_dome", at, { taille: 1 }); }, k * 3);
  if (hot) for (let i = 0; i < 9; i++) { const g = ground(m, at.x + rnd(7), at.z + rnd(7), at.y); if (!g) continue; fx(dim, "nappe", g); if (destruction()) quiet(() => { const f = dim.getBlock(g); if (f?.isAir) f.setType("minecraft:fire"); }); }
}
/** Le coup de réglage : on lit l'écart, et les suivants tombent deux fois plus près */
const COTES$ = () => ([(EN ? "south" : "sud"), (EN ? "southwest" : "sud-ouest"), (EN ? "west" : "ouest"), (EN ? "northwest" : "nord-ouest"), (EN ? "north" : "nord"), (EN ? "northeast" : "nord-est"), (EN ? "east" : "est"), (EN ? "southeast" : "sud-est")]);
let COTES = COTES$(); bilingue(COTES$, () => COTES, (v) => { COTES = v; });
function regler(m, at) {
  const b = m.piece, x = at.x - b.cx - 0.5, z = at.z - b.cz - 0.5, d = Math.round(Math.hypot(x, z)); b.rg = `${b.cx},${b.cz}`; save();
  quiet(() => m.owner?.isValid && hud(m.owner, (EN ? `§6RANGING §7${d < 3 ? "on target" : `off by §f${d} blocks§7 to the ${COTES[(Math.round(Math.atan2(-x, z) / (Math.PI / 4)) + 8) % 8]}`}§7. §aAim corrected, ready for the salvo` : `§6RÉGLAGE §7${d < 3 ? "au but" : `écart §f${d} blocs§7 vers le ${COTES[(Math.round(Math.atan2(-x, z) / (Math.PI / 4)) + 8) % 8]}`}§7. §aTir corrigé, prêt pour la salve`), 110)); quiet(() => m.owner?.isValid && own(m.owner, "verrou"));
}
/** Obus éclairant : un feu descend sous son parachute, le sol s'éclaire, les ennemis présents sont signalés */
function eclairer(m, at) {
  const dim = m.dim, L = []; sound(dim, "art_eclairant", at, 6); fx(dim, "exp_flash", at, { taille: 0.8 });
  for (let x = -24; x <= 24; x += 12) for (let z = -24; z <= 24; z += 12) { if (Math.hypot(x, z) > 30) continue; const g = ground(m, at.x + x, at.z + z, at.y); if (!g) continue; quiet(() => { const k = dim.getBlock({ x: Math.floor(g.x), y: Math.floor(g.y) + 2, z: Math.floor(g.z) }); if (k?.isAir) { k.setType("minecraft:light_block_14"); L.push(k.location); } }); }
  for (let k = 0; k < 300; k++) system.runTimeout(() => { const q = { x: at.x + Math.sin(k * 0.03) * 2 + k * 0.012, y: at.y - k * 0.085, z: at.z + Math.cos(k * 0.026) * 2 }; fx(dim, "leurre_feu", q, { direction: { x: 0, y: -0.15, z: 0 } }); fx(dim, "lueur", q, { taille: 3.2 }); if (k % 60 === 0) voir(); }, k * 2);
  const voir = () => { const l = gens().filter((o) => o.dimension.id === dim.id && flat(o.location, at) < 45 && intrusDe(m.oid, o)); if (l.length) for (const p of gens()) if (friend(m.oid, p.id)) hud(p, (EN ? `§e§lILLUMINATION §r§f${l.map((o) => `${o.name} ${Math.floor(o.location.x)} ${Math.floor(o.location.z)}`).slice(0, 3).join("§7, §f")}` : `§e§lÉCLAIRANT §r§f${l.map((o) => `${o.name} ${Math.floor(o.location.x)} ${Math.floor(o.location.z)}`).slice(0, 3).join("§7, §f")}`), 70); };
  system.runTimeout(() => { for (const l of L) quiet(() => { const k = dim.getBlock(l); if (k?.typeId.startsWith("minecraft:light_block")) k.setType("minecraft:air"); }); }, 610);
}

// ===================== CONTRE-BATTERIE =====================
/** @type {Map<string, any>} */
const vus = new Map();
const repere = (b, m) => { m.site = `${b.d}|${b.x},${b.y},${b.z}`; };
/** Un radar ennemi suit les obus et remonte à la pièce : trois coups suffisent, un seul pour les très gros calibres */
export function reperer(r, m) {
  if (!m.site || friend(r.o, m.oid)) return; const now = system.currentTick, k = r.o + m.site, v = vus.get(k) ?? { n: 0, dit: -9999 }; vus.set(k, v); if (vus.size > 80) vus.clear();
  if (++v.n < (m.F.cal > 180 && m.obus === 1 ? 1 : 3) || now - v.dit < 1200) return; v.dit = now; const b = m.piece, x = b.x, z = b.z; noterDepart(r.o, { ...m, from: { x, y: b.y, z } }, x, z, b.d);
  for (const p of gens()) if (p.dimension.id === b.d && friend(r.o, p.id)) { hud(p, (EN ? `§4§lCOUNTER-BATTERY §r§7${m.F.n} located at §f${x} ${z}` : `§4§lCONTRE-BATTERIE §r§7${m.F.n} repéré en §f${x} ${z}`), 90); own(p, "verrou", 0.7); if (!jeu.b) quiet(() => p.sendMessage((EN ? `§4[RADAR] §c${m.F.n} §7is firing from §f${x} ${z}§7. Saved in your targets as "Firing site".` : `§4[RADAR] §c${m.F.n} §7tire depuis §f${x} ${z}§7. C'est noté dans tes cibles : « Site de tir ».`))); }
  const l = bases.filter((o) => o.k === "art" && o.d === b.d && friend(o.o, r.o) && cfg(o, "cb") && !o.busy && prete(o, b)); for (const o of l.slice(0, 3)) { Object.assign(o, { cx: x, cy: b.y, cz: z }); feu(gens().find((p) => p.id === o.o), o, 1, Math.min(o.n, fiche(o).t === "r" ? Math.ceil(fiche(o).sal / 2) : 4)); }
}

// ===================== MENUS =====================
export async function artMenu(p, b) {
  const F = fiche(b); if (!F) return; const ob = obusDe(b), md = Math.min(cfg(b, "md"), 4), have = illimite(p) ? PLEIN : countAmmo(p, MUN), at = { x: b.cx, z: b.cz }, d = b.cx === undefined ? 0 : Math.round(flat(at, b)), bon = d >= PRES && d <= F.por, ok = bon && b.n > 0 && !b.busy && !jammed(b), e = etat(b), again = () => artMenu(p, b);
  const amis = b.cx === undefined ? [] : bases.filter((o) => o !== b && o.d === b.d && confrere(o.o, b.o) && prete(o, at)), nb = md === 0 || md === 4 ? 1 : Math.min(b.n, md === 2 ? F.mr : cfg(b, "nb") || F.sal);
  const etat_ = jammed(b) ? (EN ? "§bjammed by an EMP" : "§bbrouillée par une IEM") : b.harc ? (EN ? "§charassment under way" : "§charcèlement en cours") : b.busy ? (EN ? `§cfiring, ${e.file.length} left` : `§ctir en cours, encore ${e.file.length}`) : loading(b) ? (EN ? "§6reloading" : "§6rechargement") : b.n ? (EN ? "§aready" : "§aprête") : (EN ? "§cempty" : "§cvide");
  const f = new ActionFormData().title(b.name || F.n).body((EN ? `§8${F.p}
§7${F.d}

§7Status: ${etat_}
§7Ammo: ${b.n ? "§f" : "§c"}${b.n} §8/ ${PLEIN}
§7Target: ${b.cx === undefined ? "§8none" : `§f${b.cx} ${b.cz} §8(${d} blocks${d < PRES ? ", §ctoo close" : d > F.por ? ", §ctoo far" : `, spread ${Math.max(1, Math.round(ecart(b, F, ob)))}`}§8)`}
§7Range: §f${PRES} to ${F.por} blocks${b.rg && b.rg === `${b.cx},${b.cz}` ? "\n§aAim adjusted on this target: twice as accurate" : ""}` : `§8${F.p}\n§7${F.d}\n\n§7État : ${etat_}\n§7Munitions : ${b.n ? "§f" : "§c"}${b.n} §8/ ${PLEIN}\n§7Cible : ${b.cx === undefined ? "§8aucune" : `§f${b.cx} ${b.cz} §8(${d} blocs${d < PRES ? ", §ctrop près" : d > F.por ? ", §ctrop loin" : `, écart ${Math.max(1, Math.round(ecart(b, F, ob)))}`}§8)`}\n§7Portée : §f${PRES} à ${F.por} blocs${b.rg && b.rg === `${b.cx},${b.cz}` ? "\n§aTir réglé sur cette cible : deux fois plus précis" : ""}`)), acts = [], put = (t, i, g) => { f.button(t, icon("arsenal:" + i)); acts.push(g); };
  if (b.busy || b.harc) put((EN ? "§4Cease fire" : "§4Cesser le feu"), "detonateur", () => { cesser(b); own(p, "menu_ok"); return again(); });
  else if (ok) { put((EN ? `§4§lFIRE§r
§8${MODES[md][0].toLowerCase()}, ${nb} round${nb > 1 ? "s" : ""}, ${OBUS[ob].n.toLowerCase()}` : `§4§lFEU§r\n§8${MODES[md][0].toLowerCase()}, ${nb} coup${nb > 1 ? "s" : ""}, ${OBUS[ob].n.toLowerCase()}`), OBUS[ob].i, () => { feu(p, b); }); if (amis.length) put((EN ? `§4All my pieces together
§8${amis.length + 1} pieces, arriving at the same moment` : `§4Toutes mes pièces ensemble\n§8${amis.length + 1} pièces, arrivée au même instant`), "art_" + b.g.slice(4), () => ensemble(p, [b, ...amis], b)); }
  put((EN ? "Choose the target\n§8coordinates, notebook, designator, firing site" : "Choisir la cible\n§8coordonnées, carnet, désignateur, site de tir"), "designateur", async () => { const t = await pickTarget(p, b); if (t) { Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz }); save(); own(p, "bip"); } return again(); });
  if (F.o.length > 1) put((EN ? `Shell: §1${OBUS[ob].n}
§8${OBUS[ob].d}` : `Obus : §1${OBUS[ob].n}\n§8${OBUS[ob].d}`), OBUS[ob].i, () => choixObus(p, b, again));
  put((EN ? `Fire mode: §1${MODES[md][0]}
§8${MODES[md][1]}` : `Tir : §1${MODES[md][0]}\n§8${MODES[md][1]}`), "etabli", () => choixMode(p, b, again));
  put((EN ? `Automatic counter-battery: ${cfg(b, "cb") ? "§2yes" : "§4no"}
§8answers guns spotted by a radar` : `Contre-batterie seule : ${cfg(b, "cb") ? "§2oui" : "§4non"}\n§8répond aux canons qu'un radar repère`), "radar", () => { (b.c ??= {}).cb = !cfg(b, "cb"); save(); own(p, "menu_onglet"); return again(); });
  put((EN ? `Reload
§8${illimite(p) ? "unlimited" : have + " in stock"}` : `Recharger\n§8${illimite(p) ? "infini" : have + " en stock"}`), "obus_artillerie", () => { const n = Math.min(PLEIN - b.n, have); if (n > 0 && !b.busy) { if (!illimite(p)) takeAmmo(p, MUN, n); b.n += n; save(); charge(b, b.n - n); } else own(p, "etabli_erreur"); return again(); });
  extras(p, b, (t, i, g) => { f.button(t, icon(i)); acts.push(g); }, again);
  const i = await ask(p, f); if (i !== undefined) return acts[i]();
}
async function choixObus(p, b, back) {
  const F = fiche(b), f = new ActionFormData().title((EN ? "Shell" : "Obus")).body((EN ? "§7The same stock is used for all of them." : "§7Le même stock sert pour tous.")); for (const o of F.o) f.button((EN ? `${OBUS[o].n}${obusDe(b) === o ? " §2(chosen)" : ""}\n§8${OBUS[o].d}` : `${OBUS[o].n}${obusDe(b) === o ? " §2(choisi)" : ""}\n§8${OBUS[o].d}`), icon("arsenal:" + OBUS[o].i));
  f.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left"); const i = await ask(p, f); if (i === undefined) return; if (F.o[i]) { (b.c ??= {}).ob = F.o[i]; save(); own(p, "menu_ok"); } return back();
}
async function choixMode(p, b, back) {
  const F = fiche(b), L = MODES.map((m, i) => i).filter((i) => i !== 2 || F.mr > 1), f = new ActionFormData().title((EN ? "Fire mode" : "Façon de tirer")); for (const i of L) f.button((EN ? `${MODES[i][0]}${cfg(b, "md") === i ? " §2(chosen)" : ""}\n§8${i === 2 ? `${F.mr} shells, one arrival` : MODES[i][1]}` : `${MODES[i][0]}${cfg(b, "md") === i ? " §2(choisie)" : ""}\n§8${i === 2 ? `${F.mr} obus, une seule arrivée` : MODES[i][1]}`));
  f.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left"); const i = await ask(p, f); if (i === undefined) return; if (L[i] !== undefined) { (b.c ??= {}).md = L[i]; save(); own(p, "menu_ok"); } return back();
}
/** Plusieurs pièces sur la même cible : chacune part à son heure pour que tout tombe ensemble */
export function ensemble(p, l, t) {
  const T = l.map((b) => ({ b, d: delai(b, t) })), fin = system.currentTick + Math.max(...T.map((o) => o.d)) + 12; let n = 0;
  for (const { b } of T) { Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz }); if (feu(p, b, cfg(b, "md") === 4 ? 1 : cfg(b, "md"), 0, fin)) n++; }
  quiet(() => p.isValid && hud(p, (EN ? `§6${n} pieces §7- first impacts in §f${Math.round((fin - system.currentTick) / 20)} s` : `§6${n} pièces §7- premiers impacts dans §f${Math.round((fin - system.currentTick) / 20)} s`), 80)); return fin - system.currentTick;
}
/** Un clic avec le désignateur, ou l'ordre d'un centre de commande */
export function pointer(b, t) { Object.assign(b, { cx: t.cx ?? t.x, cy: t.cy ?? t.y, cz: t.cz ?? t.z }); save(); }

// ===================== BOUCLE =====================
boucle(() => {
  const now = system.currentTick; if (jeu.b?.pause) return;
  for (const b of bases) {
    if (b.k !== "art") continue; const e = etats.get(b);
    if (e && (e.on || e.rec || e.chg < 1 || e.dep || e.tour || e.site !== repos(b))) quiet(() => vivre(b, now)); else if (now % 10 === (b.x & 7)) quiet(() => vivre(b, now - (now % 10)));
  }
  if (now % 40 === 0) for (const b of [...etats.keys()]) if (!bases.includes(b)) { const e = etats.get(b); if (e.on) for (const _ of e.file) leave({ lane: e.lane }, 1); etats.delete(b); }
  if (now % 40 !== 20) return;
  for (const b of [...bases]) {
    if (b.k !== "art") continue; if (b.busy && !etats.get(b)?.on) { b.busy = false; b.harc = false; } // un tir interrompu par la fermeture du monde
    if (b.bat && !jeu.b) { raze(b); continue; } // prêtée pour une bataille finie
    if (cfg(b, "auto") && !b.busy && !jammed(b) && b.n < PLEIN * 0.7 && !loading(b)) { const g = restock(b, MUN, PLEIN - b.n); if (g) { b.n += g; save(); charge(b, b.n - g); } }
  }
}, 1);
/** Tout ce qui appartient à l'artillerie dans le ciel */
export const enVol = () => flying.filter((m) => m.obus).length;
export const PIECES_ = PIECES; export const loin_ = (a, b) => len(sub(a, b));
