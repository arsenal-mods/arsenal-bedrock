import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { blindage } from "./chefs.js";
import { coeurPris } from "./prise.js";
import { soufflerFilets } from "./filets.js";
import { world, system } from "@minecraft/server";
import { arracherPetit } from "./breche.js";
import { ActionFormData } from "./ecrans.js";
import { gens, quiet, fx, sound, own, hud, state, ask, shake, creative, norm, rnd, held, takeAmmo, countAmmo, monde } from "./main.js";
import { bases, flat, icon, jammed, save as saveBases, top } from "./missiles.js";
import { friend } from "./radar.js";
import { arrete, chef, enGuerre, jeu, regles, treve } from "./equipes.js";
import { fortEn, fortOf, neuf, pt, sauverForts, tousForts, vie } from "./forts.js";
import { fendre, perforant } from "./blindage.js";
import { signaler } from "./radar.js";
import { renouer } from "./reseau.js";
import { abimer } from "./forts.js";
import { percer, reparerEtage, resistance, saboter, secouer, tour } from "./etages.js";
import { PLANS } from "./plans.js";
import { noyer, rompre } from "./fusion.js";
import { gazer, irradier, user } from "./air.js";
import { allumer } from "./feu.js";
import { bouclierDe } from "./soutien.js";
import { noter, prevenir } from "./zones.js";
import { lift } from "./machines.js";
import { amorti, colmater, heurter } from "./eau.js";
import { debrancher, rebrancher } from "./reseaux.js";
const boucle = boucles("reacteur");

// ===================== RÉACTEUR =====================
// Le cœur de chaque base. Les frappes en surface l'ébranlent, un sabotage dans sa salle lui fait très mal.
export const PV = 1000;
const ENERGIE$ = () => ([{ n: (EN ? "Balanced" : "Équilibrée"), d: (EN ? "nothing in particular" : "rien de particulier"), i: "centre" }, { n: (EN ? "Defense" : "Défense"), d: (EN ? "more accurate Gatlings, each air defense guides one more shot" : "Gatling plus précises, chaque DCA guide un tir de plus"), i: "dca" }, { n: "Radar", d: (EN ? "sees further and lower on the horizon" : "voit plus loin et plus bas sur l'horizon"), i: "radar" }, { n: (EN ? "Repair" : "Réparation"), d: (EN ? "walls and reactor repaired three times faster" : "murs et réacteur réparés trois fois plus vite"), i: "outil" }, { n: (EN ? "Shield" : "Bouclier"), d: (EN ? "longer, and ready much sooner" : "plus long, et prêt bien plus tôt"), i: "emetteur" }]);
export let ENERGIE = ENERGIE$(); bilingue(ENERGIE$, () => ENERGIE, (v) => { ENERGIE = v; });
/** Dégâts au réacteur d'un impact en surface, par type d'ogive */
const CHOC = { 1: 46, 2: 24, 3: 10, 4: 28, 5: 80, 6: 0, 7: 62, 8: 330, 9: 62, 10: 20, 11: 80, 12: 88, 13: 120, 14: 95, 15: 120, 16: 160, 17: 33, 18: 100, 19: 118, 20: 40, 21: 46, 22: 104, 23: 74, 24: 84, 25: 118, 30: 238, r: 5, orb: 150 };
/** @type {((F: any, n: number, qui: string | undefined, quoi: string) => void)[]} */
export const quandBlesse = [];
const pc = (F, x, y, z) => { const c = PLANS[F.t].co ?? [0, 0, 0]; return pt(F, x + c[0], y + c[1], z + c[2]); };
/** Jusqu'où le réacteur peut être réparé : moins haut en bataille, et encore moins à chaque passage sous le quart */
export const maxCoeur = (F) => (enGuerre() ? 700 - 100 * Math.min(3, F.uc ?? 0) : PV);
export const coeur = (F) => pc(F, 0, -15.2, -11);
/** Réglage d'énergie de la base d'une batterie : 0 à 4 */
export const energie = (b) => { const F = b.lot && fortOf(b); return F && F.hp > 0 ? F.en ?? 0 : 0; };
/** Impact d'un engin ; at : point touché */
export function frappe(m, at, type = m.v) {
  if (m.blank) return;
  if (type === 6 && !m.rocket) { for (const F of tousForts()) if (neuf(F) && F.ok && F.d === m.dim.id && flat(at, F) <= PLANS[F.t].R + 14 && !(friend(F.o, m.oid) && (jeu.b || m.oid !== F.o))) griller(F); return; }
  const n = CHOC[type]; if (!n) return;
  for (const F of tousForts()) {
    if (!neuf(F) || !F.ok || F.d !== m.dim.id || (friend(F.o, m.oid) && (jeu.b || m.oid !== F.o))) continue; // un tir à soi, hors bataille, fait de vrais dégâts
    const R = PLANS[F.t].R, f = flat(at, F), k = f <= R ? 1 - (0.45 * f) / R : f < R + 6 ? 0.25 : 0;
    if (!k || at.y < F.y + PLANS[F.t].bas - 2 || at.y > F.y + 60) continue; if (at.y < F.y - 3) puits.push({ x: at.x, z: at.z, t: system.currentTick + 40 }); // tombé par un trou déjà ouvert : les dégâts sont comptés ici, pas une seconde fois par le souffle
    const r = perforant(type, m) * Math.sqrt(Math.min(1.6, m.k ?? 1)); if (r) system.runTimeout(() => fendre(m.dim, at, r), 4);
    if (!m.obus || Math.random() < 0.5) soufflerFilets(F, at, m.obus || m.plane === "drone" ? 1 : 2); abimer(F); signaler(F, m);
    if (type === 4) for (const b of bases) if (b.lot === F.id && (b.k === "dca" || b.k === "ciws") && lift(b) > 1 && Math.random() < 0.6) { b.emp = Math.max(b.emp ?? 0, Date.now() + 15000); fx(m.dim, "etincelles", top(b, 1.5), { direction: { x: 0, y: 1, z: 0 } }); } // les éclats crèvent radars et câbles de ce qui est sorti
    if (tour(F)) { percer(F, m, at, type, k); continue; } // douze étages : la charge descend jusqu'à celui qu'elle vise
    blesser(F, n * k * Math.min(1.6, m.k ?? 1) * (m.plane === "drone" ? 0.42 : 1) * ((F.era ?? 0) > 0 ? 0.7 : 1), m.oid, m.plane ? m.M.n : m.rocket ? m.arme ?? (EN ? "Rocket" : "Roquette") : m.M?.n ?? (m.v === 30 ? (EN ? "13-ton bomb" : "Bombe de 13 tonnes") : (EN ? "Bomb" : "Bombe")));
    if (type === 3) { user(F, 40 * k, (EN ? "corrosive gas" : "gaz corrosif")); gazer(F, 0, 35 * k); } else if (type === 2 || type === 7 || type === 8) allumer(F, 0, (type === 2 ? 50 : 32) * k, "impact"); if (type === 8) for (const j of [0, 1]) irradier(F, j, 50);
  }
}
/** Impulsion sur la base : le réacteur s'arrête trente secondes, les batteries de secours prennent le relais, le bouclier tombe */
export function griller(F) { const L = vie(F); if (!L) return; L.noir = system.currentTick + 600; F.bat = Math.max(0, (F.bat ?? 100) - 25); const Z = bouclierDe(F); if (Z) Z.pv = 0; noter(F, (EN ? "Electromagnetic pulse: reactor cut for 30 s" : "Impulsion électromagnétique : réacteur coupé 30 s"), "§b"); prevenir(F, (EN ? "§b§lEMP §r§7reactor cut for 30 seconds, the base runs on its batteries" : "§b§lIEM §r§7réacteur coupé 30 secondes, la base tient sur ses batteries"), "alarme_combat"); }
/** Points d'impact récents à l'intérieur d'une base @type {{ x: number, z: number, t: number }[]} */
let puits = [];
/** Explosion quelconque : seule compte celle qui a lieu dans la salle du réacteur */
export function secousse(dim, pos, power, src) {
  if (puits.length) { puits = puits.filter((q) => q.t > system.currentTick); if (puits.some((q) => Math.hypot(q.x - pos.x, q.z - pos.z) < 12)) return; }
  for (const F of tousForts()) {
    if (!neuf(F) || !F.ok || F.d !== dim.id || flat(pos, F) > 26 || pos.y > F.y - (tour(F) ? 3 : 9) || pos.y < F.y + PLANS[F.t].bas - 2) continue;
    if (tour(F)) secouer(F, pos, power, src); heurter(F, pos, power);
    const c = coeur(F), d = Math.hypot(pos.x - c.x, pos.y - c.y, pos.z - c.z);
    if (d < 8.5) blesser(F, power * power * 6.2 * (1 - d / 9.5), src?.id, (EN ? "Explosives" : "Explosifs"));
  }
}
export function blesser(F, n, qui, quoi) {
  if (coeurPris(F, n)) return; if (!tour(F)) n *= blindage(F);
  if (regles.blinde(F)) { if (n > 20 && qui && !friend(F.o, qui)) for (const p of gens()) if (p.id === qui) hud(p, (EN ? "§6The reactor is protected: first destroy the three hidden organs" : "§6Son réacteur est protégé : détruis d'abord ses trois organes cachés"), 70); return; }
  if (!(F.hp > 0) || n < 0.5 || treve() || (qui && friend(F.o, qui) && (jeu.b || qui !== F.o))) return;
  n *= regles.facteur(F, qui) * (jeu.b?.k ?? 1) * amorti(F) * (jeu.b?.prime && jeu.b.prime === F.eqc ? 1.3 : 1); // plus on est nombreux, plus les réacteurs tiennent
  const was = F.hp; F.hp = Math.max(0, F.hp - n); const L = vie(F); if (L) L.choc = ((L.choc ?? 0) + 1) % 16;
  for (const f of quandBlesse) quiet(() => f(F, was - F.hp, qui, quoi));
  const seuil = [750, 500, 250, 100].find((s) => was > s && F.hp <= s); if (enGuerre() && jeu.b.opts.usure !== false && was > 250 && F.hp <= 250) F.uc = (F.uc ?? 0) + 1; // le cœur aussi s'use
  for (const p of gens()) {
    if (p.dimension.id !== F.d || !friend(F.o, p.id)) continue;
    if (flat(p.location, F) < 40) shake(p, Math.min(1, 0.15 + n / 120), 0.5, "positional");
    if (seuil) { own(p, "alarme_combat", 0.7); hud(p, (EN ? `§4§lREACTOR AT ${Math.round(F.hp / 10)}%§r §7- ${quoi.toLowerCase()}` : `§4§lRÉACTEUR À ${Math.round(F.hp / 10)} %§r §7- ${quoi.toLowerCase()}`), 70); } else if (n > 12) hud(p, (EN ? `§cReactor hit: ${Math.round(F.hp / 10)}% §8(${quoi.toLowerCase()})` : `§cRéacteur touché : ${Math.round(F.hp / 10)} % §8(${quoi.toLowerCase()})`), 35);
  }
  if (was > 0 && F.hp <= 0) system.run(() => rompre(F, quoi));
  sauverForts();
}
export function soigner(F, n, max = PV) { if (F.hp >= max) return 0; const g = Math.min(n, max - F.hp), off = F.hp <= 0; F.hp += g; if (off) { for (const b of bases) if (b.lot === F.id) b.emp = 0; saveBases(); } sauverForts(); return g; }
/** Ce qui entoure le cœur : battements, arcs, course lumineuse au sol, arrêt d'urgence et redémarrage. at : son pied */
const etincelle = (dim, c) => (k) => { const a = Math.floor(Math.random() * 6) * 1.047 + 0.3, q = { x: c.x + Math.cos(a) * 1.15, y: c.y + rnd(2.4), z: c.z + Math.sin(a) * 1.15 }; fx(dim, "etincelles_iem", q, { direction: { x: 0, y: 1, z: 0 } }); if (k > 1) fx(dim, "arc_em", q); fx(dim, "lueur", q, { taille: 0.5 + Math.random() * 0.4 }); };
/** Pied du réacteur d'une base */
export const socle = (F) => pc(F, 0, -17.94, -11);
/** Premier démarrage, pendant la construction */
export function eveiller(dim, at) { const c = { x: at.x, y: at.y + 2.94, z: at.z }; transition({ etR: 0 }, dim, system.currentTick, at, c, 3, 0, etincelle(dim, c)); }
function vivre(L, dim, now, at, etat) {
  const c = { x: at.x, y: at.y + 2.94, z: at.z }, gens_ = gens().filter((p) => p.dimension.id === dim.id && Math.hypot(p.location.x - c.x, p.location.y - c.y, p.location.z - c.z) < 30), avant = L.etR; L.etR = etat;
  const arc = etincelle(dim, c);
  if (avant !== undefined && avant !== etat) transition(L, dim, now, at, c, avant, etat, arc);
  if (!gens_.length || etat === 3 || now < (L.calmeR ?? 0)) return;
  if (now % 3 === 0) for (const k of [0, 3.1416]) { const a = ((now / 3) % 20) * 0.31416 + k; fx(dim, "voyant", { x: at.x + Math.cos(a) * 1.75, y: at.y + 0.12, z: at.z + Math.sin(a) * 1.75 }); }
  if (now % [46, 9, 3][etat] === 0) arc(etat);
  if (now % [48, 18, 10][etat] === 0) sound(dim, "basse_lourd", c, [0.35, 0.5, 0.7][etat], [0.8, 0.98, 1.16][etat]);
  if (etat === 2 && now % 5 === 0) { const a = Math.random() * 6.283; fx(dim, "purge", { x: at.x + Math.cos(a) * 1.4, y: at.y + 0.6 + Math.random() * 5, z: at.z + Math.sin(a) * 1.4 }, { direction: { x: Math.cos(a), y: 0.3, z: Math.sin(a) } }); }
  if (etat === 2 && now % 10 === 0) for (const p of gens_) if (Math.hypot(p.location.x - c.x, p.location.z - c.z) < 14) shake(p, 0.12, 0.4, "positional");
}
function transition(L, dim, now, at, c, avant, etat, arc) {
  const a = (t, f) => system.runTimeout(() => { if (L.etR === etat) quiet(f); }, t), trembler = (k) => { for (const p of gens()) if (p.dimension.id === dim.id && Math.hypot(p.location.x - c.x, p.location.y - c.y, p.location.z - c.z) < 30) shake(p, k, 0.5, "positional"); };
  if (etat === 3) { // les six barres tombent une à une, le cœur se débat puis claque
    sound(dim, "alerte_critique", c, 2); sound(dim, "tube_verrou", c, 2, 0.8);
    for (let o = 0; o < 6; o++) a(9 + Math.round(o * 2.6), () => { const t = [0, 2, 4, 1, 3, 5][o] * 1.047 + 0.52; trembler(0.2); sound(dim, "impact_metal", c, 1.8, 0.5); fx(dim, "etincelles", { x: at.x + Math.cos(t) * 0.5, y: at.y + 5.1, z: at.z + Math.sin(t) * 0.5 }, { direction: { x: Math.cos(t), y: 0.3, z: Math.sin(t) } }); });
    for (let k = 0; k < 15; k++) a(1 + k * 2, () => arc(2));
    a(30, () => { trembler(0.7); sound(dim, "basse_enorme", c, 2); sound(dim, "souffle", c, 2); fx(dim, "exp_flash", c, { taille: 1.6 }); for (let i = 0; i < 16; i++) { const t = i * 0.3927; fx(dim, "onde_sol", { x: c.x + Math.cos(t) * 0.5, y: c.y, z: c.z + Math.sin(t) * 0.5 }, { direction: { x: Math.cos(t), y: 0, z: Math.sin(t) } }); } });
    a(34, () => sound(dim, "rotation_fin", c, 2, 0.5)); for (let k = 0; k < 12; k++) a(36 + k * 9, () => fx(dim, "vapeur", { x: at.x + rnd(2.4), y: at.y + 0.4 + Math.random() * 3, z: at.z + rnd(2.4) }, { direction: { x: rnd(1), y: 0.6, z: rnd(1) } }));
  } else if (avant === 3) { // les barres remontent, il tousse trois fois, puis prend
    L.calmeR = now + 86; sound(dim, "monte_charge", c, 2, 1.2);
    for (const [t, k] of [[44, 0.6], [59, 0.8], [71, 1]]) a(t, () => { fx(dim, "exp_flash", c, { taille: 0.5 * k }); sound(dim, "iem", c, 0.8 * k, 1.2); for (let i = 0; i < 4; i++) arc(2); }); for (let k = 0; k < 10; k++) a(42 + k * 4, () => arc(1));
    a(84, () => { trembler(0.6); fx(dim, "exp_flash", c, { taille: 2 }); sound(dim, "interception", c, 1.2, 0.6); sound(dim, "rotation", c, 2, 0.6); for (let i = 0; i < 10; i++) arc(2); });
  } else if (etat > avant) { trembler(etat === 2 ? 0.8 : 0.5); sound(dim, etat === 2 ? "crash" : "crash_loin", c, etat === 2 ? 1.4 : 2, etat === 2 ? 0.7 : 1); for (let i = 0; i < etat * 4; i++) arc(2); fx(dim, "etincelles", { x: at.x + 0.6, y: at.y + 5.4, z: at.z }, { direction: { x: 0.3, y: -1, z: 0 } }); }
}
/** Vie du réacteur : l'entité, son bourdonnement, la panne */
export function tenir(F, L, dim, now, prop, set) {
  const at = pc(F, 0, -17.94, -11);
  if (tour(F) && L.voit && !L.voit(at.y - F.y) && !F.fus && L.fusV === undefined) { const o = L.e?.coeur; if (o?.isValid) quiet(() => o.remove()); if (L.e) delete L.e.coeur; if (L.p) delete L.p.coeur; return; } // personne en bas : le réacteur n'est pas dessiné
  const e = prop(F, L, dim, "coeur", "arsenal:reacteur", at);
  if (F.hp === undefined) { F.hp = PV; F.en ??= 0; }
  if (e) { set(L, "coeur", "fus", F.hp > 0 ? 0 : L.fusV ?? (F.fus ? Math.round(Math.max(1, Math.min(96, 96 - F.fus.t * 1.55))) : F.ruine ? 101 : 0)); set(L, "coeur", "grand", tour(F) ? 1 : 0); set(L, "coeur", "face", F.r); set(L, "coeur", "theme", F.th); set(L, "coeur", "etat", F.hp <= 0 || L.eteint ? 3 : F.hp <= 250 ? 2 : F.hp <= 600 ? 1 : 0); set(L, "coeur", "choc", L.choc ?? 0); }
  if (e && L.eteint === undefined) vivre(L, dim, now, at, F.hp <= 0 ? 3 : F.hp <= 250 ? 2 : F.hp <= 600 ? 1 : 0);
  if (now % 60 === 0 && F.hp > 0) sound(dim, "radar_tour", at, 0.9, F.hp <= 250 ? 0.8 : 0.5);
  if (e && now % 10 === 0 && (F.hp > 0 || F.fus || L.fusV)) { const u = F.fus || L.fusV ? { x: 1, y: 0.62, z: 0.34 } : F.hp <= 250 ? { x: 1, y: 0.32, z: 0.22 } : [{ x: 0.35, y: 0.85, z: 1 }, { x: 0.5, y: 1, z: 0.8 }, { x: 1, y: 0.76, z: 0.34 }, { x: 1, y: 0.34, z: 0.24 }][F.th] ?? { x: 0.4, y: 0.85, z: 1 }; for (const k of [3.2, 7]) fx(dim, "coeur_lueur", { x: at.x, y: at.y + 3, z: at.z }, { taille: k * (F.fus ? 1.4 : 1), couleur: u }); }
  if (F.hp > 0 && F.ruine) F.ruine = undefined;
  if (F.hp > 0 && F.hp <= 250 && now % 30 === 0) { fx(dim, "purge", { ...at, y: at.y + 1 }, { direction: norm({ x: rnd(1), y: 0.3, z: rnd(1) }) }); }
  if (F.hp <= 600 && now % 14 === 0) fx(dim, "etincelles", { x: at.x + rnd(1.4), y: at.y + 1 + Math.random() * 4, z: at.z + rnd(1.4) }, { direction: { x: rnd(1), y: 0.6, z: rnd(1) } });
  if (F.hp > 0 && F.hp < maxCoeur(F) && now % 200 === 0 && F.en === 3) soigner(F, 4, Math.min(700, maxCoeur(F)));
}
export const jauge = (v, n = 20, on = "§a", off = "§8") => on + "|".repeat(Math.round(v * n)) + off + "|".repeat(n - Math.round(v * n));
export async function reacteurMenu(p, F, back) {
  const v = Math.max(0, F.hp ?? PV) / PV, f = new ActionFormData().title((EN ? "Reactor" : "Réacteur")).body((EN ? `§7Status: ${jauge(v, 30, v > 0.6 ? "§a" : v > 0.25 ? "§6" : "§c")} §f${Math.round(v * 100)}%
§7Energy: §f${ENERGIE[F.en ?? 0].n} §8- ${ENERGIE[F.en ?? 0].d}

§7Surface strikes shake it. A charge placed in this room does ten times more damage: guard the door and the ventilation duct.

§7To repair: §frepair tool§7 in hand, use it near the reactor.` : `§7État : ${jauge(v, 30, v > 0.6 ? "§a" : v > 0.25 ? "§6" : "§c")} §f${Math.round(v * 100)} %\n§7Énergie : §f${ENERGIE[F.en ?? 0].n} §8- ${ENERGIE[F.en ?? 0].d}\n\n§7Les frappes en surface l'ébranlent. Une charge posée dans cette salle lui fait dix fois plus de mal : garde la porte et la gaine de ventilation.\n\n§7Réparer : §foutil de réparation§7 en main, utilise-le près du réacteur.`));
  ENERGIE.forEach((e, i) => f.button((EN ? `${(F.en ?? 0) === i ? "§2" : ""}${e.n}${(F.en ?? 0) === i ? " (current)" : ""}\n§8${e.d}` : `${(F.en ?? 0) === i ? "§2" : ""}${e.n}${(F.en ?? 0) === i ? " (actuelle)" : ""}\n§8${e.d}`), icon("arsenal:" + e.i)));
  f.button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (i < 5) { F.en = i; sauverForts(); own(p, "detonateur"); const dim = monde(F.d); sound(dim, "servo", coeur(F), 3, 0.6); const L = vie(F); if (L) L.choc = ((L.choc ?? 0) + 1) % 16; hud(p, (EN ? `§aEnergy: ${ENERGIE[i].n.toLowerCase()} §8- ${ENERGIE[i].d}` : `§aÉnergie : ${ENERGIE[i].n.toLowerCase()} §8- ${ENERGIE[i].d}`), 60); return; }
  return back?.();
}
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => {
  r.registerCustomComponent("arsenal:reacteur", { onPlayerInteract({ player: p, block }) {
    if (!p || system.currentTick < state(p).menu || held(p)?.typeId === OUTIL) return;
    const F = fortEn(block.dimension.id, block.location); if (!F) return;
    if (!chef(p, F.o) && !(creative(p) && !jeu.b)) { hud(p, (EN ? "§cEnemy reactor §8- pickaxe, C4, rockets, grenades: everything damages it" : "§cRéacteur ennemi §8- pioche, C4, roquettes, grenades : tout l'entame"), 50); return; }
    reacteurMenu(p, F).catch(() => { state(p).menu = 0; });
  } });
});

// ===================== OUTIL DE RÉPARATION =====================
export const OUTIL = "arsenal:outil";
/** L'outil appuie contre le métal tant que tu insistes : il vibre, crache des étincelles, puis se dégage d'un coup sec */
function travailler(p, at, v) {
  const s = /** @type {any} */ (state(p)), dim = p.dimension; s.outilAt = at; s.outilDir = v; const suite = (s.outilFin ?? 0) > system.currentTick; s.outilFin = system.currentTick + 14;
  if (suite) return;
  s.effort = 0; quiet(() => p.setProperty("arsenal:geste", 1)); let k = 0;
  const h = boucle(() => {
    const q = s.outilAt, d = s.outilDir, fini = !p.isValid || system.currentTick >= s.outilFin || held(p)?.typeId !== OUTIL;
    if (!fini) { fx(dim, "etincelles", q, { direction: { x: -d.x + rnd(0.9), y: 0.2 + rnd(0.6), z: -d.z + rnd(0.9) } }); if (k % 2 === 0) fx(dim, "lueur", q, { taille: 0.22 + Math.random() * 0.16 }); if (++k % 5 === 0) fx(dim, "vapeur", q, { direction: { x: -d.x * 0.3, y: 1, z: -d.z * 0.3 } }); return; }
    system.clearRun(h); s.outilFin = 0; if (!p.isValid) return; quiet(() => p.setProperty("arsenal:geste", 0)); sound(dim, "tube_verrou", q, 0.7, 1.2); fx(dim, "lueur", q, { taille: 0.7 });
  }, 1);
}
/** Un coup d'outil par demi-seconde : réacteur, batteries abîmées ou détruites, murs, et portes ennemies */
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== OUTIL) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick;
  if (now < s.menu || now < (s.outil ?? 0)) return;
  s.outil = now + 9;
  const dim = p.dimension, eye = p.getHeadLocation(), v = p.getViewDirection(), hit = quiet(() => rayBloc(dim, eye, v, { maxDistance: 5, includePassableBlocks: false })), at = hit ? { x: hit.block.location.x + hit.faceLocation.x, y: hit.block.location.y + hit.faceLocation.y, z: hit.block.location.z + hit.faceLocation.z } : { x: eye.x + v.x * 2, y: eye.y + v.y * 2, z: eye.z + v.z * 2 };
  const spark = () => { travailler(p, at, v); sound(dim, "etabli_visser", at, 1.2, 1 + Math.min(0.4, ((s.effort = (s.effort ?? 0) + 1) - 1) * 0.05)); };
  const F = fortEn(dim.id, p.location), mine = F && friend(F.o, p.id);
  if (F && !mine) { if (tour(F) && debrancher(p, F, spark, now)) return; if (tour(F) && saboter(p, F, at, spark, now)) return; if (arracherPetit(p, F, now, spark)) return; return pirater(p, F, at, spark, now); }
  if (F && neuf(F) && colmater(p, F, spark)) return;
  if (F && tour(F) && rebrancher(p, F, spark)) return;
  if (F && tour(F) && F.hp > 0 && reparerEtage(p, F, spark)) return;
  if (F && neuf(F)) {
    const c = coeur(F);
    if (Math.hypot(c.x - p.location.x, c.z - p.location.z) < 4.2 && Math.abs(p.location.y - c.y + 2.8) < 3) {
      if (F.fus) { spark(); noyer(p, F); return; }
      if (jeu.b?.subite) { hud(p, (EN ? "§4Sudden death: the reactor can no longer be repaired" : "§4Mort subite : le réacteur ne se répare plus"), 40); own(p, "etabli_erreur", 0.6); return; }
      if (arrete(F)) { hud(p, (EN ? "§4Reactor offline §7- it will only restart if you destroy the enemy antenna" : "§4Réacteur à l'arrêt §7- il ne repartira que si vous détruisez l'antenne ennemie"), 50); own(p, "etabli_erreur", 0.6); return; }
      const max = maxCoeur(F);
      if (F.hp >= max) { hud(p, enGuerre() ? (EN ? `§6Cannot repair beyond ${max / 10}% during a battle` : `§6Impossible de réparer au-delà de ${max / 10} % pendant une bataille`) : (EN ? "§aReactor in perfect condition" : "§aRéacteur en parfait état"), 30); own(p, "clic", 0.5); return; }
      soigner(F, (F.en === 3 ? 4 : 2.4) * (enGuerre() ? 0.45 : 1), max); spark(); hud(p, (EN ? `§aReactor: ${Math.round(F.hp / 10)}%` : `§aRéacteur : ${Math.round(F.hp / 10)} %`), 20); return;
    }
  }
  const b = bases.filter((o) => o.d === dim.id && friend(o.o, p.id) && Math.hypot(top(o).x - p.location.x, top(o, 0).y - p.location.y, top(o).z - p.location.z) < 5).sort((a, c) => flat(a, p.location) - flat(c, p.location))[0];
  if (b && ((b.wear ?? 0) > 0 || jammed(b))) { b.wear = Math.max(0, (b.wear ?? 0) - 0.5); if (jammed(b)) b.emp = Math.max(0, (b.emp ?? 0) - 9000); saveBases(); spark(); hud(p, b.wear || jammed(b) ? (EN ? `§6Repairing... §8${jammed(b) ? Math.ceil((b.emp - Date.now()) / 1000) + " s of jamming" : `${b.wear} / 4 damage`}` : `§6Réparation... §8${jammed(b) ? Math.ceil((b.emp - Date.now()) / 1000) + " s de brouillage" : `${b.wear} / 4 dégâts`}`) : (EN ? "§aBattery back in working order" : "§aBatterie remise en état"), 20); return; }
  if (renouer(dim.id, p.location)) { spark(); own(p, "menu_ok", 0.7); hud(p, (EN ? "§aCable welded back" : "§aCâble ressoudé"), 40); return; }
  if (F) { F.vite = now + 60; spark(); hud(p, (EN ? "§aWalls around you being repaired" : "§aMurs en réparation autour de toi"), 20); const L = vie(F); if (L?.dead?.size && now % 3 === 0) for (const [i, t] of L.dead) { L.dead.set(i, t - 60); break; } return; }
  hud(p, (EN ? "§7Repair tool: use it in a base or near a damaged battery" : "§7Outil de réparation : à utiliser dans une base ou près d'une batterie abîmée"), 40);
});
/** Sur une porte ennemie : six secondes de piratage, bruyant, et elle s'ouvre douze secondes */
function pirater(p, F, at, spark, now) {
  const L = vie(F); if (!L) return;
  let k = PLANS[F.t].portes.findIndex(([x0, x1, y0, y1, z0, z1]) => { const c = pt(F, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return Math.abs(c.y - p.location.y - 1) < 3 && Math.hypot(c.x - p.location.x, c.z - p.location.z) < (tour(F) ? 2.7 : 4.4); });
  const T = PLANS[F.t].trappes.find((q) => q[3] < 0), e = T && pt(F, T[0], 1, T[1]);
  if (k < 0 && e && Math.abs(e.y - p.location.y) < 4 && flat(e, p.location) < 5) k = 99; // la trappe d'entrée, en surface
  if (k < 0) { hud(p, (EN ? "§7Get close to a door or the entrance hatch to hack it" : "§7Approche-toi d'une porte ou de la trappe d'entrée pour la pirater"), 40); return; }
  const N = resistance(F, k), H = (L.hack ??= {}); const h = H[k] && now - H[k].t < 40 ? H[k] : (H[k] = { n: 0, t: now }); h.n++; h.t = now; spark(); sound(p.dimension, "radar_bip", at, 1.4, 1.2 + h.n * 0.05);
  hud(p, (EN ? `§6Hacking ${jauge(Math.min(1, h.n / N), 12, "§6")}` : `§6Piratage ${jauge(Math.min(1, h.n / N), 12, "§6")}`), 20);
  if (h.n === 3) for (const o of gens()) if (friend(F.o, o.id)) { own(o, "alerte_critique", 0.6); hud(o, (EN ? "§4§lINTRUSION §r§ca door is being hacked" : "§4§lINTRUSION §r§cune porte est en train d'être piratée"), 70); }
  if (h.n >= N) { H[k] = undefined; (L.pirate ??= {})[k] = now + 240; own(p, "menu_ok"); hud(p, (EN ? "§aDoor open, twelve seconds" : "§aPorte ouverte, douze secondes"), 50); }
}
