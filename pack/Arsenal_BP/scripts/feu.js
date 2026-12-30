import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system } from "@minecraft/server";
import { illimite, monde } from "./main.js";
import { fx, gens, hud, own, quiet, rnd, sound, state, held, creative } from "./main.js";
import { flat } from "./missiles.js";
import { friend } from "./radar.js";
import { fortEn, neuf, pt, sauverForts, vie } from "./forts.js";
import { ATELIER, endommager, marche, MUNITIONS, REACTEUR, tour } from "./etages.js";
import { blesser } from "./reacteur.js";
import { alim } from "./courant.js";
import { fumer } from "./air.js";
import { poste } from "./equipage.js";
import { simple, treve } from "./equipes.js";
import { confine, dedans, libres, nomZone, noter, prevenir, zoneDe, zones } from "./zones.js";
import { coupe } from "./reseaux.js";
const boucle = boucles("feu");

// ===================== INCENDIES =====================
// Un feu prend quelque part, grandit, enfume, abîme la zone, puis passe à la zone voisine. On l'arrose, on l'étouffe, ou on l'éteint à l'extincteur.
export const EXT = "arsenal:extincteur";
/** Vraies flammes par étage : un feu ordinaire, puis l'incendie général là où quelqu'un le voit */
const FLAMMES = 14, BRASIER = 64;
export const feux = (F) => (F.feu ??= {});
export const brule = (F, i) => F.feu?.[i]?.v ?? 0;
/** Fait prendre ou grossir un feu ; w : point du plan [x, z] */
export function allumer(F, i, n, quoi, w) {
  if (!neuf(F) || i < 0 || i >= zones(F).length || treve()) return; if (simple(F)) { if (quoi === "propagation") return; n = Math.min(n, 34 - brule(F, i)); if (n <= 0) return; } const L = libres(F, i); if (!L.length) return; let o = feux(F)[i];
  if (!o) { const c = w ? L.reduce((a, b) => (Math.hypot(b[0] - w[0], b[2] - w[1]) < Math.hypot(a[0] - w[0], a[2] - w[1]) ? b : a)) : L[Math.floor(Math.random() * L.length)]; o = F.feu[i] = { v: 0, x: c[0], y: c[1], z: c[2], t: 0 }; noter(F, (EN ? `Fire started, ${nomZone(F, i)}${quoi ? ` (${quoi.toLowerCase()})` : ""}` : `Départ de feu, ${nomZone(F, i)}${quoi ? ` (${quoi.toLowerCase()})` : ""}`), "§6"); prevenir(F, (EN ? `§6§lFIRE STARTED §r§f${nomZone(F, i)}` : `§6§lDÉPART DE FEU §r§f${nomZone(F, i)}`), "alerte_critique"); }
  o.v = Math.min(100, o.v + n);
}
/** Toute la base brûle : le feu prend d'un coup à cet étage, sans message, et tient cinq minutes */
export function embraser(F, i, n) {
  if (!neuf(F) || treve()) return; const L = libres(F, i); if (!L.length) return; F.bras = Date.now() + 300000; const c = L[Math.floor(Math.random() * L.length)], o = (feux(F)[i] ??= { v: 0, x: c[0], y: c[1], z: c[2], t: 0 }); o.v = Math.min(100, Math.max(o.v, n)); o.t = 0; o.b = 1;
}
/** Une flamme posée par une arme dans une base */
export function flamber(dim, pos, n, quoi) { const F = fortEn(dim.id, pos); if (!F?.ok || !neuf(F)) return; const i = zoneDe(F, pos); if (i < 0) return; const f = local_(F, pos); allumer(F, i, n, quoi, [f.x, f.z]); }
const local_ = (F, l) => { const a = pt(F, 0, 0, 0), b = pt(F, 1, 0, 0), c = pt(F, 0, 0, 1), dx = l.x - a.x, dz = l.z - a.z; return { x: dx * (b.x - a.x) + dz * (b.z - a.z), z: dx * (c.x - a.x) + dz * (c.z - a.z) }; };
const oter = (dim, l) => quiet(() => { const b = dim.getBlock(l); if (b?.typeId === "minecraft:fire") b.setType("minecraft:air"); });
/** Vraies flammes au sol, de plus en plus loin du départ ; on ne touche qu'aux blocs que l'on a posés */
function flammes(F, L, dim, i, o, pres) {
  const P = ((L.flam ??= {})[i] ??= []), veut = Math.round((o.v / 100) * (o.b && pres ? BRASIER : FLAMMES)); while (P.length > veut) oter(dim, P.shift());
  if (P.length < veut) { const r = o.b ? 40 : 2 + o.v * 0.09, l = libres(F, i).filter((c) => Math.hypot(c[0] - o.x, c[2] - o.z) < r); for (let k = 0; k < (o.b && pres ? 16 : 3) && P.length < veut && l.length; k++) { const c = l[Math.floor(Math.random() * l.length)], w = pt(F, c[0], c[1], c[2]), b = quiet(() => dim.getBlock(w)); if (b?.isAir && !P.some((q) => q.x === b.location.x && q.y === b.location.y && q.z === b.location.z)) { quiet(() => b.setType("minecraft:fire")); P.push({ ...b.location }); } } }
  for (const q of P) { const b = quiet(() => dim.getBlock(q)); if (b?.isAir && Math.random() < 0.6) quiet(() => b.setType("minecraft:fire")); }
}
/** Une fois par seconde */
export function vivreFeu(F, L, dim) {
  const E = F.feu; if (F.eau === undefined) F.eau = 100; if (!E || !Object.keys(E).length) { if (F.eau < 100) F.eau = Math.min(100, F.eau + (alim(F, "eau") ? 0.4 : 0.1)); L.arrose = false; return; }
  const l = dedans(F), pompes = alim(F, "eau") && !F.seche && (!tour(F) || marche(F, ATELIER)); L.arrose = false;
  for (const k of Object.keys(E)) {
    const i = Number(k), o = E[k]; o.t++; const etouffe = confine(F, i) && F.vent === 1, hommes = tour(F) ? poste(F, 1) : 0;
    let d = etouffe ? -1.6 : 1 + o.v * 0.008; if (tour(F) && i === MUNITIONS) d *= 1.5; if (hommes && o.v < 70 && (!o.b || o.t > 150)) d -= 0.9 * hommes;
    if (pompes && !coupe(F, i, "e") && F.eau > 0 && o.t > 9) { d -= 3.4; F.eau = Math.max(0, F.eau - 1.3); L.arrose = true; for (let q = 0; q < 7; q++) { const c = libres(F, i)[Math.floor(Math.random() * libres(F, i).length)]; if (c) fx(dim, "vapeur", pt(F, c[0], c[1] + 2.6, c[2]), { direction: { x: 0, y: -1, z: 0 } }); } sound(dim, "vapeur", pt(F, o.x, o.y + 2, o.z), 1.2, 1.4); if (o.t === 10) prevenir(F, (EN ? `§bAutomatic sprinklers, ${nomZone(F, i)}` : `§bArrosage automatique, ${nomZone(F, i)}`), "gaz", 0.4); if (F.eau <= 0) { noter(F, (EN ? "Water reserve empty" : "Réserve d'eau vide"), "§6"); prevenir(F, (EN ? "§6§lWATER RESERVE EMPTY §r§fonly the extinguishers are left" : "§6§lRÉSERVE D'EAU VIDE §r§fil reste les extincteurs"), "etabli_erreur"); } }
    if (o.t > (o.b ? 260 : 420)) d = Math.min(d, -0.7); // plus rien à brûler : il meurt de lui-même
    if (simple(F) && !o.b) d = -1.6; o.v = Math.min(100, o.v + d); const c = pt(F, o.x, o.y, o.z);
    if (o.v <= 0) { eteindre(F, L, dim, i); noter(F, (EN ? `Fire out, ${nomZone(F, i)}` : `Feu éteint, ${nomZone(F, i)}`), "§a"); if (!o.b) prevenir(F, (EN ? `§aFire out, ${nomZone(F, i)}` : `§aFeu éteint, ${nomZone(F, i)}`), "menu_ok", 0.6); else if (!Object.keys(E).length) prevenir(F, (EN ? "§aThe fire is out everywhere" : "§aL'incendie est éteint partout"), "fin_alerte", 0.7); continue; }
    const pres = l.some((q) => Math.abs(q.i - i) < 2); flammes(F, L, dim, i, o, pres); fumer(F, i, 0.35 + o.v * 0.024);
    if (o.b && l.some((q) => q.i === i)) { const P = L.flam[i]; for (let q = 0; q < 14; q++) system.runTimeout(() => { const f = P[Math.floor(Math.random() * P.length)]; if (f) fx(dim, "brasier", { x: f.x + 0.5, y: f.y + 0.1, z: f.z + 0.5 }, { taille: 1 + Math.random() * (0.4 + o.v / 90) }); }, Math.floor((q * 20) / 14)); if (o.t % 2 === 0) fx(dim, "cendre", pt(F, tour(F) ? 5 : 0, zones(F)[i].s + 3, tour(F) ? 0 : -4), { taille: 7 }); if (Math.random() < 0.25) { const f = P[Math.floor(Math.random() * P.length)]; if (f) { fx(dim, "coeur_feu", { x: f.x + 0.5, y: f.y + 1, z: f.z + 0.5 }, { taille: 0.8 }); sound(dim, "explosion_sourd", f, 1.4, 1.1); } } }
    if (pres) { sound(dim, "flammes", c, 0.8 + o.v * 0.02, 0.75); for (let q = 0; q < 2 + o.v / 18; q++) { const w = { x: c.x + rnd(o.v * 0.12), y: c.y, z: c.z + rnd(o.v * 0.12) }; fx(dim, "braise_vol", w); if (q % 2) fx(dim, "fumee_etage", { ...w, y: w.y + 1.6 }); } if (o.v > 45 && Math.random() < 0.3) fx(dim, "exp_boule", { x: c.x + rnd(4), y: c.y + 0.6, z: c.z + rnd(4) }, { taille: 0.5 }); }
    // ce que le feu abîme
    if (simple(F)) continue; if (tour(F) && i < REACTEUR) { if (o.t % 5 === 0) endommager(F, i, (o.v / 100) * (o.b ? 1.3 : 3.4), undefined, (EN ? "Fire" : "Incendie")); } else if (o.t % 5 === 0 && F.hp > 140) blesser(F, o.v * 0.12, undefined, (EN ? "Fire" : "Incendie"));
    if (tour(F) && i === MUNITIONS && o.v > 82 && Date.now() > (F.depot ?? 0)) { o.cuit = (o.cuit ?? 0) + 1; if (o.cuit === 3) { prevenir(F, (EN ? "§4§lTHE AMMO IS HEATING UP §r§cleave floor 6" : "§4§lLES MUNITIONS CHAUFFENT §r§cquittez l'étage 6"), "alarme_combat"); noter(F, (EN ? "Ammo overheating" : "Munitions en surchauffe"), "§c"); } if (o.cuit >= 14) { o.cuit = 0; F.depot = Date.now() + 600000; sauter(F, dim, i, c); } } else o.cuit = 0;
    if (o.v > 62 && o.t > 25 && !etouffe && Math.random() < 0.028) { const j = i + (Math.random() < 0.65 ? -1 : 1); if (j >= 0 && j < zones(F).length && !E[j] && !confine(F, i) && !confine(F, j)) allumer(F, j, 14, "propagation"); }
  }
}
/** Le dépôt explose : les étages voisins trinquent */
function sauter(F, dim, i, c) {
  noter(F, (EN ? "The ammo depot exploded" : "Le dépôt de munitions a explosé"), "§4"); prevenir(F, (EN ? "§4§lTHE AMMO DEPOT EXPLODED" : "§4§lLE DÉPÔT DE MUNITIONS A EXPLOSÉ"), "explosion", 0.9);
  for (let k = 0; k < 9; k++) system.runTimeout(() => { const w = { x: c.x + rnd(9), y: c.y + 1, z: c.z + rnd(9) }; fx(dim, "exp_flash", w, { taille: 2.4 }); fx(dim, "exp_boule", w, { taille: 1.5 }); fx(dim, "exp_debris", w, { taille: 1 }); sound(dim, k % 3 ? "explosion_grenade" : "explosion_sourd", w, 4, 0.7 + Math.random() * 0.3); }, k * 4);
  for (const { p, i: j } of dedans(F)) if (Math.abs(j - i) < 2) quiet(() => p.applyDamage(j === i ? 26 : 8));
  endommager(F, i, 100, undefined, (EN ? "Depot explosion" : "Explosion du dépôt")); for (const j of [i - 1, i + 1]) endommager(F, j, 45, undefined, (EN ? "Depot explosion" : "Explosion du dépôt")); allumer(F, i + 1, 25, (EN ? "depot explosion" : "explosion du dépôt"));
}
/** Retire un feu et ses flammes */
export function eteindre(F, L, dim, i) { if (F.feu) delete F.feu[i]; for (const q of L?.flam?.[i] ?? []) oter(dim, q); if (L?.flam) delete L.flam[i]; }
export function toutEteindre(F) { const L = vie(F), dim = monde(F.d); for (const i of Object.keys(L?.flam ?? {})) eteindre(F, L, dim, i); F.feu = {}; }
/** Baisse un feu, à la main ou par le menu */
export function attaquer(F, i, n) { const o = F.feu?.[i]; if (!o) return -1; o.v -= n; if (o.v <= 0) { eteindre(F, vie(F), monde(F.d), i); noter(F, (EN ? `Fire out, ${nomZone(F, i)}` : `Feu éteint, ${nomZone(F, i)}`), "§a"); sauverForts(); return 0; } return o.v; }

// ===================== EXTINCTEUR =====================
const CHARGE = 260;
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId !== EXT) return; const s = /** @type {any} */ (state(p)), now = system.currentTick; if (now < s.menu) return; const neuf_ = now >= (s.extFin ?? 0); s.extFin = now + 12; if (neuf_) jet(p, s); });
function jet(p, s) {
  let k = 0; const h = boucle(() => {
    const now = system.currentTick; if (!p.isValid || now >= s.extFin || held(p)?.typeId !== EXT) { system.clearRun(h); if (p.isValid) sound(p.dimension, "vapeur", p.location, 0.6, 0.8); return; }
    const reste = Number(quiet(() => p.getDynamicProperty("arsenal:ext")) ?? CHARGE); if (reste <= 0 && !illimite(p)) { if (k++ % 10 === 0) { own(p, "clic"); hud(p, (EN ? "§6Extinguisher empty §8- it refills by itself in a base, near water" : "§6Extincteur vide §8- il se remplit seul dans une base, près de l'eau"), 30); } return; }
    if (!illimite(p)) quiet(() => p.setDynamicProperty("arsenal:ext", reste - 1)); const e = p.getHeadLocation(), v = p.getViewDirection(), dim = p.dimension, d = { x: e.x + v.x * 0.7, y: e.y - 0.35 + v.y * 0.7, z: e.z + v.z * 0.7 };
    for (let q = 0; q < 3; q++) fx(dim, q ? "purge" : "souffle", d, { direction: { x: v.x + rnd(0.24), y: v.y + rnd(0.2), z: v.z + rnd(0.24) } }); if (k % 7 === 0) sound(dim, "gaz", d, 0.9, 1.5); if (++k % 5) return;
    const hit = quiet(() => rayBloc(dim, e, v, { maxDistance: 8, includePassableBlocks: true })), c = hit ? hit.block.location : { x: Math.floor(e.x + v.x * 6), y: Math.floor(e.y + v.y * 6), z: Math.floor(e.z + v.z * 6) }; let n = 0;
    for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) for (let z = -2; z <= 2; z++) quiet(() => { const b = dim.getBlock({ x: c.x + x, y: c.y + y, z: c.z + z }); if (b?.typeId === "minecraft:fire") { b.setType("minecraft:air"); n++; } });
    for (const q of quiet(() => dim.getEntities({ location: c, maxDistance: 3 })) ?? []) quiet(() => q.extinguishFire(false));
    const F = fortEn(dim.id, p.location), i = F ? zoneDe(F, p.location) : -1, o = F && i >= 0 ? F.feu?.[i] : undefined; if (!o) { if (n) hud(p, (EN ? "§bFlames out" : "§bFlammes éteintes"), 15); return; }
    const w = pt(F, o.x, o.y, o.z), pres = n > 0 || Math.hypot(c.x - w.x, c.z - w.z) < 3 + o.v * 0.1; if (!pres) { hud(p, (EN ? `§6The fire is ${Math.round(Math.hypot(p.location.x - w.x, p.location.z - w.z))} blocks away §8- ${Math.round(o.v)}%` : `§6Le foyer est à ${Math.round(Math.hypot(p.location.x - w.x, p.location.z - w.z))} blocs §8- feu ${Math.round(o.v)} %`), 15); return; }
    const r = attaquer(F, i, 2.6); hud(p, r > 0 ? (EN ? `§bYou are putting out the fire §f${Math.round(r)}%` : `§bTu éteins le feu §f${Math.round(r)} %`) : (EN ? "§a§lFIRE OUT" : "§a§lFEU ÉTEINT"), 20); if (r <= 0) { own(p, "menu_ok"); prevenir(F, (EN ? `§aFire put out by ${p.name}, ${nomZone(F, i)}` : `§aFeu éteint par ${p.name}, ${nomZone(F, i)}`)); }
  }, 1);
}
// l'extincteur se remplit seul dans une base amie, hors du feu
boucle(() => { for (const p of gens()) { const r = quiet(() => p.getDynamicProperty("arsenal:ext")); if (typeof r !== "number" || r >= CHARGE || system.currentTick < ((/** @type {any} */ (state(p))).extFin ?? 0) + 60) continue; const F = fortEn(p.dimension.id, p.location); if (F && friend(F.o, p.id)) quiet(() => p.setDynamicProperty("arsenal:ext", Math.min(CHARGE, r + 10))); } }, 40);
