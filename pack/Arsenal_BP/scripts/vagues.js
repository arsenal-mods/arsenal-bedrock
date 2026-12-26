import { EN, bilingue } from "./langue.js";
import { world, system, WeatherType } from "@minecraft/server";
import { gens, quiet, own, hud, state, rnd } from "./main.js";
import { bases, flat, flying, save as saveBases } from "./missiles.js";
import { sendPlane, sendSwarm } from "./radar.js";
import { missile } from "./confort.js";
import { equipeDe, jeu } from "./equipes.js";
import { charge } from "./machines.js";
import { tour } from "./etages.js";
import { ravitailler, toutPret } from "./soutien.js";
import { pt, tousForts } from "./forts.js";
import { mut } from "./partie.js";

// ===================== VAGUES : SEUL OU À DEUX CONTRE LE CIEL =====================
export const VAGUE = "ia:vagues", RECORD = "arsenal:record_vagues", PAUSE = 25;
const titre = (p, a, b, t = 60) => { if (/** @type {any} */ (state(p)).scope) { hud(p, `${a} §r${b}`, t); return; } quiet(() => p.onScreenDisplay.setTitle(a, { subtitle: b, fadeInDuration: 5, stayDuration: t, fadeOutDuration: 10 })); };
const joueurs = () => gens().filter((p) => equipeDe(p.id));
export const record = () => Number(quiet(() => world.getDynamicProperty(RECORD)) ?? 0);
/** Composition de la vague n */
export function composer(n, k = 1) {
  const l = /** @type {any[]} */ ([]), add = (t, q, o = {}) => { for (let i = 0; i < q; i++) l.push({ t, ...o }); }, m = (n < 4 ? [1, 2, 1] : n < 8 ? [4, 5, 1] : [7, 9, 5, 10, 15, 14, 18]), R = (a) => Math.round(a * k);
  for (let i = 0; i < R(2 + n * 0.9); i++) l.push({ t: "m", v: m[Math.floor(Math.random() * m.length)] }); if (n >= 3) add("m", R(1 + n * 0.45), { v: m[0], faux: 1 }); if (n >= 2 && n % 2 === 0) add("d", 1, { n: R(5 + n * 1.3) }); if (n >= 4 && n % 3 === 1) add("a", 1 + Math.floor(n / 7), { k: n % 2 ? "attaque" : "bombardier" }); if (n >= 9 && n % 4 === 1) add("m", 1 + Math.floor(n / 14), { v: 11 }); if (n >= 11 && n % 4 === 3) add("m", 1, { v: [16, 17, 19, 20][Math.floor(n / 4) % 4] }); if (n >= 7 && n % 5 === 2) add("a", 1, { k: "furtif" }); if (n % 10 === 0) add("m", 1, { v: 13 }); return l.sort(() => Math.random() - 0.5);
}
export function debutVagues(B) { B.vague = { n: 0, ph: "pause", t: 20 }; }
/** Une fois par seconde */
export function tenirVagues(B, F, dim) {
  const V = B.vague; if (!V || F.hp <= 0) return; B.pal = V.n < 4 ? 1 : V.n < 8 ? 2 : 3; const g = /** @type {any} */ ({ id: VAGUE, name: (EN ? "Wave" : "Vague"), dimension: dim, location: pt(F, 0, 4, 0), isValid: false, getViewDirection: () => ({ x: 0, y: 0, z: 1 }) });
  if (V.ph === "pause") { V.t--; if (V.t > 0) { if (V.t <= 5 || V.t % 5 === 0) for (const p of joueurs()) { hud(p, (EN ? `§6Wave ${V.n + 1} in ${V.t} s §8- repair, reload, place your crew` : `§6Vague ${V.n + 1} dans ${V.t} s §8- répare, recharge, place ton équipage`), 25); if (V.t <= 3) own(p, "bip", 0.6); } return; } V.n++; V.ph = "assaut"; V.l = composer(V.n, 1 + 0.3 * (joueurs().length - 1)); V.i = 0; V.t = 0; V.cap = Math.random() * 6.283; for (const p of joueurs()) { titre(p, (EN ? `§l§cWAVE ${V.n}` : `§l§cVAGUE ${V.n}`), V.n % 10 === 0 ? (EN ? "§4a Hazel is on its way" : "§4un Noisetier est en route") : (EN ? `§7${V.l.length} attacks` : `§7${V.l.length} attaques`)); own(p, "alarme_combat", 0.7); } return; }
  V.t++; const pas = Math.max(1, 4 - Math.floor(V.n / 5)); if (V.i < V.l.length && V.t % pas === 0) { const o = V.l[V.i++], a = V.cap + rnd(V.n > 5 ? 3.2 : 1.4), dir = { x: Math.cos(a), y: 0, z: Math.sin(a) }, c = tour(F) ? pt(F, 5 + rnd(14), 0, rnd(12)) : pt(F, rnd(26), 0, rnd(26)), t = { cx: Math.round(c.x), cy: undefined, cz: Math.round(c.z), exact: true };
    quiet(() => { if (o.t === "m") { const m = missile(dim, /** @type {any} */ (t), dir, !!o.faux, o.v, VAGUE, (EN ? "Wave" : "Vague")); if (o.faux && m) /** @type {any} */ (m).faux = true; } else if (o.t === "d") sendSwarm(g, /** @type {any} */ (t), /** @type {any} */ ({ v: 1, foe: VAGUE, dir }), o.n); else sendPlane(g, o.k, t, { foe: VAGUE, v: o.k === "attaque" ? 0 : o.k === "furtif" ? 18 : 7, dir, flares: V.n > 8 ? 2 : 0 }); }); }
  if (V.i < V.l.length || (V.t < 200 && flying.some((m) => m.oid === VAGUE && m.phase !== "crash" && !(m.plane && m.rem < -20)))) return; V.ph = "pause"; V.t = PAUSE; toutPret(F); ravitailler(F); const r = record(); if (V.n > r) quiet(() => world.setDynamicProperty(RECORD, V.n));
  for (const p of joueurs()) { titre(p, (EN ? "§l§aWAVE REPELLED" : "§l§aVAGUE REPOUSSÉE"), V.n > r ? (EN ? `§6new record: ${V.n}` : `§6nouveau record : ${V.n}`) : (EN ? "§7batteries full, support ready" : "§7batteries pleines, soutiens prêts")); own(p, "elimine"); }
}

// ===================== PARTIES ÉCLAIR =====================
const ECLAIR$ = () => ([
  { k: "hyper", n: (EN ? "Hypersonic" : "Hypersonique"), d: (EN ? "launchers only fire very fast missiles" : "les rampes ne tirent que des missiles très rapides") }, { k: "riche", n: (EN ? "Open arsenal" : "Arsenal ouvert"), d: (EN ? "all support comes back three times faster" : "tous les soutiens reviennent trois fois plus vite") }, { k: "fragile", n: (EN ? "Fragile reactors" : "Réacteurs fragiles"), d: (EN ? "both reactors start at 50%" : "les deux réacteurs partent à 50 %") },
  { k: "essaims", n: (EN ? "Swarms" : "Essaims"), d: (EN ? "each base launches ten drones every 45 seconds" : "chaque base lance dix drones toutes les 45 secondes") }, { k: "orage", n: (EN ? "Magnetic storm" : "Orage magnétique"), d: (EN ? "radars almost blind for the whole match" : "radars presque aveugles toute la partie") }, { k: "orbital", n: (EN ? "Open sky" : "Ciel ouvert"), d: (EN ? "the orbital strike costs three times less and comes back fast" : "le tir orbital coûte trois fois moins cher et revient vite") },
]);
export let ECLAIR = ECLAIR$(); bilingue(ECLAIR$, () => ECLAIR, (v) => { ECLAIR = v; });
export const regle = () => ECLAIR.find((r) => r.k === jeu.b?.regle);
/** Au début de la préparation */
export function appliquerRegle(B, dim) {
  const ids = B.eq.map((/** @type {any} */ e) => e.fort), F_ = tousForts().filter((F) => ids.includes(F.id)); for (const b of bases) if (ids.includes(b.lot)) b.regle = undefined; if (!B.regle && !mut("hyper")) return;
  if (B.regle === "hyper" || mut("hyper")) for (const b of bases) if (ids.includes(b.lot) && b.k === "lm") { b.regle = "hyper"; if (b.m) { b.m = b.last = 9; charge(b); } } if (B.regle === "fragile") for (const F of F_) F.hp = 500; if (B.regle === "orage") { B.orage = Date.now() + 9e8; quiet(() => dim.setWeather(WeatherType.Thunder, 24000)); } saveBases();
}
export function tenirEclair(B, dim, fantome) {
  if ((B.regle !== "essaims" && !mut("essaims")) || B.ecoule % 45 !== 20) return; const l = B.eq.filter((/** @type {any} */ e) => !e.out); for (const e of l) { const F = tousForts().find((o) => o.id === e.fort), q = l.filter((/** @type {any} */ o) => o !== e), G = q.length && tousForts().find((o) => o.id === q[Math.floor(Math.random() * q.length)].fort); if (!F || !G) continue; const p = gens().find((o) => e.ids.includes(o.id)); quiet(() => sendSwarm(p ?? fantome(F.o, F.on, dim, pt(F, 0, 4, 0)), /** @type {any} */ ({ cx: Math.round(G.x + rnd(8)), cz: Math.round(G.z + rnd(8)), exact: true }), /** @type {any} */ ({ v: 1, ...(p ? {} : { foe: F.o }) }), 10)); }
}
