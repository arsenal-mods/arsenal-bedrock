import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { illimite, surGaz, monde } from "./main.js";
import { fx, gens, giveKit, hud, nuages, own, quiet, rnd, shake, sound, state, takeAmmo, countAmmo, creative, held, usure } from "./main.js";
import { retombees } from "./missiles.js";
import { friend } from "./radar.js";
import { at, fortEn, neuf, pt, sauverForts, vie } from "./forts.js";
import { SALLE, marche, tour } from "./etages.js";
import { alim } from "./courant.js";
import { PLANS } from "./plans.js";
import { confine, dedans, mortel, nomZone, noter, prevenir, recente, zones } from "./zones.js";
import { infecte } from "./cyber.js";
import { jeu, simple } from "./equipes.js";
import { coupe } from "./reseaux.js";

// ===================== VENTILATION =====================
// Deux prises d'air dehors, une armoire à filtres, des bouches dans chaque pièce. Un gaz posé près d'une prise use les filtres ;
// quand ils sont percés, la ventilation l'envoie elle-même dans toute la base.
export const CARTOUCHE = "arsenal:cartouche_filtre";
const VENTS$ = () => ([(EN ? "filtered" : "filtrée"), (EN ? "closed circuit" : "circuit fermé"), "extraction"]);
export let VENTS = VENTS$(); bilingue(VENTS$, () => VENTS, (v) => { VENTS = v; });
const zero = (F) => zones(F).map(() => 0);
/** g : gaz, f : fumée, r : radiations, de 0 à 100 par zone */
export const airDe = (F) => { const A = (F.air ??= { g: zero(F), f: zero(F), r: zero(F) }); return A; };
/** La fumée n'existe plus : un feu brûle, il n'aveugle pas */
export function fumer(_F, _i, _n) {}
export function irradier(F, i, n) { if (simple(F) || i < 0 || i >= zones(F).length) return; const A = airDe(F); A.r[i] = Math.min(100, (A.r[i] ?? 0) + n); }
export function gazer(F, i, n) { if (simple(F) || i < 0 || i >= zones(F).length) return; const A = airDe(F); A.g[i] = Math.min(100, (A.g[i] ?? 0) + n); }
/** Prises d'air encore debout, en coordonnées du monde */
const prises = (F, dim) => (PLANS[F.t].prises ?? []).map(([x, z]) => at(F, x, 1, z)).map((l) => ({ l, ok: quiet(() => dim.getBlock(l)?.typeId === "arsenal:prise_air") ?? true }));
/** Une explosion près d'une prise ou de l'armoire abîme les filtres */
export function user(F, n, quoi) { if (!neuf(F) || simple(F)) return; const a = F.fil ?? 100; F.fil = Math.max(0, a - n); if (a >= 30 && F.fil < 30) { noter(F, (EN ? `Air filters worn${quoi ? ` (${quoi})` : ""}: ${Math.round(F.fil)}%` : `Filtres à air abîmés${quoi ? ` (${quoi})` : ""} : ${Math.round(F.fil)} %`), "§6"); prevenir(F, (EN ? `§6§lAIR FILTERS WORN §r§f${Math.round(F.fil)}% §8- put a new cartridge in on floor 8` : `§6§lFILTRES À AIR ABÎMÉS §r§f${Math.round(F.fil)} % §8- une cartouche neuve à l'étage 8`), "etabli_erreur"); } if (a > 0 && F.fil <= 0) { noter(F, (EN ? "Air filters breached" : "Filtres à air percés"), "§c"); prevenir(F, (EN ? "§4§lFILTERS BREACHED §r§coutside air is coming straight in" : "§4§lFILTRES PERCÉS §r§cl'air de dehors entre tel quel"), "alerte_critique"); } }
/** Une fois par seconde */
export function vivreAir(F, L, dim, now) {
  const A = airDe(F), N = zones(F).length, P = prises(F, dim), mot = alim(F, "air"), pir = !!infecte(F, "air"); let mode = pir ? 0 : F.vent ?? 0; if (pir) for (let i = 0; i < N; i++) if (!confine(F, i) && A.g[i] < 42) A.g[i] += 1.6; // la ventilation piratée renvoie la fumée au lieu de la sortir
  if (F.fil === undefined) F.fil = 100;
  // ---- ce qu'il y a devant les prises d'air
  let g = 0, r = 0; for (const { l } of P) { const q = { x: l.x + 0.5, y: l.y + 0.5, z: l.z + 0.5 }; g += nuages(dim, q, 9); r += retombees(dim, q); } g = Math.min(100, g); r = Math.min(100, r); L.gazDehors = g; L.radDehors = r;
  if ((g > 0 || r > 0) && now > (L.gazT ?? 0)) { noter(F, r > g ? (EN ? "Radiation at the air intakes" : "Radiations devant les prises d'air") : (EN ? "Toxic gas at the air intakes" : "Gaz toxique devant les prises d'air"), "§6"); prevenir(F, (EN ? `§2§l${r > g ? "RADIATION" : "TOXIC GAS"} OUTSIDE §r§ffilters at ${Math.round(F.fil)}%${mode === 1 ? ", closed circuit" : " §8- Air console: closed circuit"}` : `§2§l${r > g ? "RADIATIONS" : "GAZ TOXIQUE"} DEHORS §r§ffiltres à ${Math.round(F.fil)} %${mode === 1 ? ", circuit fermé" : " §8- console Air : circuit fermé"}`), "alarme_combat"); } if (g > 0 || r > 0) L.gazT = now + 200;
  if (F.vauto && mot && !pir && marche(F, SALLE)) { const f = Math.max(...A.f); mode = g + r > 0 && F.fil < 25 ? 1 : f > 25 && g + r === 0 ? 2 : g + r > 0 && mode === 1 && F.fil < 25 ? 1 : 0; if (mode !== (F.vent ?? 0)) { F.vent = mode; noter(F, (EN ? `Automatic ventilation: ${VENTS[mode]}` : `Ventilation automatique : ${VENTS[mode]}`)); } }
  // ---- ce qui entre
  const souffle = mode === 1 ? 0 : (mot ? (mode === 2 ? 1.5 : 1) : 0.3) * (P.length ? 1 : 0), dehors = Math.max(g, r) * souffle;
  if (dehors > 0) {
    const eff = pir ? 0 : mot || F.fil > 0 ? Math.min(1, F.fil / 45) : 0; user(F, dehors * 0.026, (EN ? "gas" : "gaz")); const passe = 1 - eff;
    if (passe > 0.02) { for (let i = 0; i < N; i++) if (!confine(F, i)) { A.g[i] = Math.min(100, A.g[i] + g * souffle * passe * 0.055); A.r[i] = Math.min(100, A.r[i] + r * souffle * passe * 0.04); } if (now > (L.entreT ?? 0)) { noter(F, (EN ? "Gas is coming in through the vents" : "Du gaz entre par la ventilation"), "§c"); prevenir(F, (EN ? "§4§lGAS IN THE VENTS §r§cmask on, or closed circuit" : "§4§lLE GAZ ENTRE PAR LA VENTILATION §r§cmasque, ou circuit fermé"), "sirene", 0.7); } L.entreT = now + 200; }
  }
  // ---- ce qui sort, et ce qui passe d'un étage à l'autre par les gaines
  const moyenne = A.f.reduce((s, v) => s + v, 0) / N, sale = L.usT ?? 0; void sale;
  for (let i = 0; i < N; i++) {
    const c = confine(F, i) || coupe(F, i, "a"), vide = c ? 0.12 : !mot ? 0.22 : mode === 2 ? 4.2 : mode === 1 ? 0.5 : 1.5;
    A.g[i] = Math.max(0, A.g[i] - vide * (dehors > 0 && mode !== 1 ? 0.35 : 1)); A.f[i] = Math.max(0, A.f[i] - vide * 0.9); A.r[i] = Math.max(0, A.r[i] - vide * 0.16 - 0.05);
    if (mot && !c && mode !== 2) { A.f[i] += (moyenne - A.f[i]) * 0.02; const v = A.r[i]; if (v > 25 && i > 0 && !confine(F, i - 1)) { A.r[i - 1] = Math.min(100, A.r[i - 1] + v * 0.006); } }
  }
  if (now % 100 < 20) for (const k of ["g", "f", "r"]) A[k] = A[k].map((v) => Math.round(v * 10) / 10);
  // ---- ce que ressentent ceux qui sont dedans
  const l = dedans(F); if (!l.length) return; const vus = new Set();
  for (const { p, i } of l) {
    vus.add(i); const s = /** @type {any} */ (state(p)), G = A.g[i], f = A.f[i], R = A.r[i], masque = !!s.masked, chair = mortel(p); if (G < 8 && f < 28 && R < 12) continue;
    if (masque) { if (!jeu.b && now % 60 < 20 && (G > 8 || R > 12)) usure(p, 1); if (R > 12) own(p, "geiger", 0.35); if (!jeu.b || now % 200 < 20) hud(p, (EN ? `§aMask: foul air §8- ${G > 8 ? `gas ${Math.round(G)}% ` : ""}${f > 28 ? `smoke ${Math.round(f)}% ` : ""}${R > 12 ? `radiation ${Math.round(R)}%` : ""}` : `§aMasque : air vicié §8- ${G > 8 ? `gaz ${Math.round(G)} % ` : ""}${f > 28 ? `fumée ${Math.round(f)} % ` : ""}${R > 12 ? `radiations ${Math.round(R)} %` : ""}`), 21); continue; }
    if (G > 8 || f > 45) { if (now >= (s.cough ?? 0)) { s.cough = now + 34 + Math.random() * 26; sound(dim, "toux", p.location, 1); quiet(() => shake(p, 0.3, 0.3, "positional")); } }
    if (R > 12) own(p, "geiger", 0.7); if (!chair) continue; if (f > 60) quiet(() => p.addEffect("blindness", 45, { showParticles: false })); if (G > 25) quiet(() => p.addEffect("nausea", 120, { showParticles: false }));
    const d = (G > 8 ? 1 + G / 32 : 0) + (f > 45 ? (f - 35) / 30 : 0) + (R > 12 ? 0.6 + R / 34 : 0); if (d >= 1 || (d > 0.2 && now % 60 < 20)) quiet(() => p.applyDamage(Math.max(1, Math.round(d)), { cause: "magic" })); if (!jeu.b || now >= (/** @type {any} */ (state(p)).gazDit ?? 0)) { /** @type {any} */ (state(p)).gazDit = now + 160; hud(p, (EN ? `${G > 8 ? `§2§lGAS ${Math.round(G)}% ` : ""}${f > 28 ? `§8§lSMOKE ${Math.round(f)}% ` : ""}${R > 12 ? `§e§lRADIATION ${Math.round(R)}% ` : ""}§r§fput on a gas mask or get out` : `${G > 8 ? `§2§lGAZ ${Math.round(G)} % ` : ""}${f > 28 ? `§8§lFUMÉE ${Math.round(f)} % ` : ""}${R > 12 ? `§e§lRADIATIONS ${Math.round(R)} % ` : ""}§r§fmets un masque à gaz ou sors`), 60); }
  }
  if (tour(F) && F.eqp) for (const M of F.eqp) { const H = L.hommes?.[F.eqp.indexOf(M)]; if (M.mort || !H || H.i < 0) continue; const d = Math.max(0, A.g[H.i] - 40) * 0.012 + Math.max(0, A.f[H.i] - 70) * 0.02 + Math.max(0, A.r[H.i] - 45) * 0.01; if (d) M.pv -= d; if (M.pv <= 0) { M.mort = Date.now() + 60000; H.fin = now + 60; quiet(() => { H.e.setProperty("arsenal:mort", 1); H.e.nameTag = ""; }); noter(F, (EN ? `${M.n} suffocated, ${nomZone(F, H.i)}` : `${M.n} asphyxié, ${nomZone(F, H.i)}`), "§c"); prevenir(F, (EN ? `§c${M.n} collapsed, ${nomZone(F, H.i)}` : `§c${M.n} s'est effondré, ${nomZone(F, H.i)}`), "alerte_critique"); } }
  // ---- ce que crachent les bouches
  for (const [i, x, y, z] of PLANS[F.t].bouches ?? []) { if (!vus.has(i) || confine(F, i) || coupe(F, i, "a")) continue; const w = pt(F, x, y - 0.15, z), G = A.g[i], f = A.f[i];
    if (G > 6) for (let k = 0; k < 2 + G / 22; k++) fx(dim, "gaz", { x: w.x + rnd(1.4), y: w.y - 0.2 - Math.random() * 0.9, z: w.z + rnd(1.4) }, { couleur: { x: 0.52, y: 0.72, z: 0.2 } }); if (G > 6 && now % 40 < 20) { fx(dim, "jet_gaz", { ...w, y: w.y - 0.3 }, { couleur: { x: 0.52, y: 0.72, z: 0.2 } }); sound(dim, "gaz", w, 0.8, 0.8); }
    if (f > 12) for (let k = 0; k < f / 34; k++) fx(dim, "fumee_etage", { x: w.x + rnd(3), y: w.y - 0.6 - Math.random() * 1.2, z: w.z + rnd(3) }); if (mot && mode === 2 && now % 40 < 20) fx(dim, "purge", w, { direction: { x: 0, y: 1, z: 0 } }); else if (mot && G < 6 && f < 12 && now % 60 < 20) fx(dim, "vapeur", w, { direction: { x: 0, y: -1, z: 0 } }); }
  if (mot && now % 100 < 20) for (const { p, i } of l) { const b = (PLANS[F.t].bouches ?? []).find((q) => q[0] === i); if (b) quiet(() => p.playSound("arsenal.souffle", { location: pt(F, b[1], b[2], b[3]), volume: 0.1, pitch: 0.55 })); }
}
export function regler(F, m) { F.vent = m; sauverForts(); noter(F, (EN ? `Ventilation: ${VENTS[m]}` : `Ventilation : ${VENTS[m]}`)); }
/** Change la cartouche ; renvoie un texte d'erreur, ou rien */
export function changerFiltre(p, F) { if ((F.fil ?? 100) >= 99) return (EN ? "The filters are already new" : "Les filtres sont déjà neufs"); if (!illimite(p) && countAmmo(p, CARTOUCHE) < 1) return (EN ? "You need an air filter cartridge" : "Il faut une cartouche de filtre à air"); if (!illimite(p)) takeAmmo(p, CARTOUCHE, 1); F.fil = 100; sauverForts(); noter(F, (EN ? `New filters, fitted by ${p.name}` : `Filtres neufs, posés par ${p.name}`), "§a"); sound(p.dimension, "tube_mis", p.location, 1.4, 0.8); system.runTimeout(() => quiet(() => sound(p.dimension, "tube_verrou", p.location, 1.4)), 9); return undefined; }
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => { r.registerCustomComponent("arsenal:filtre", { onPlayerInteract({ player: p, block }) {
  if (!p || system.currentTick < state(p).menu) return; const F = fortEn(block.dimension.id, block.location); if (!F) return; if (!friend(F.o, p.id)) { hud(p, (EN ? "§cEnemy filters §8- an explosion on this floor breaches them" : "§cFiltres ennemis §8- une explosion à cet étage les perce"), 50); return; }
  if (held(p)?.typeId === CARTOUCHE || illimite(p)) { const e = changerFiltre(p, F); own(p, e ? "clic" : "menu_ok"); hud(p, e ? `§7${e} §8(${Math.round(F.fil ?? 100)} %)` : (EN ? "§aNew filters" : "§aFiltres neufs"), 50); return; } hud(p, (EN ? `§fAir filters: ${F.fil > 45 ? "§a" : F.fil > 0 ? "§6" : "§4"}${Math.round(F.fil ?? 100)}% §8- hold a cartridge to replace them` : `§fFiltres à air : ${F.fil > 45 ? "§a" : F.fil > 0 ? "§6" : "§4"}${Math.round(F.fil ?? 100)} % §8- une cartouche en main pour les changer`), 50); own(p, "clic");
} }); });
// une prise d'air ou l'armoire touchée par une explosion
world.beforeEvents.explosion.subscribe((ev) => { const l = quiet(() => ev.getImpactedBlocks()); if (!l?.length) return; const q = l[l.length >> 1].location, d = ev.dimension.id; system.run(() => { const F = fortEn(d, q, 3); if (!F?.ok || !recente(F)) return; const dim = monde(d); for (const { l: w } of prises(F, dim)) { const r = Math.hypot(w.x - q.x, w.y - q.y, w.z - q.z); if (r < 7) user(F, 34 * (1 - r / 9), (EN ? "explosion near an air intake" : "explosion près d'une prise d'air")); } }); });

/** Un gaz toxique lâché dans une base part dans la ventilation : le masque et les filtres comptent */
system.run(() => { surGaz.push((dim, pos, kind) => { if (kind !== "toxique") return; const F = fortEn(dim.id, pos); if (!F) return; const y = pos.y - F.y, E = PLANS[F.t].et; if (!E || y > -4) return; const i = E.findIndex((/** @type {any} */ e) => y >= e.s - 0.5); if (i >= 0) { gazer(F, i, 38); gazer(F, i + 1, 16); if (i) gazer(F, i - 1, 16); } }); });
