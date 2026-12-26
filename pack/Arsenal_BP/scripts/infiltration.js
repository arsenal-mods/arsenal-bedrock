import { EN, bilingue } from "./langue.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { fx, gens, hud, own, quiet, rnd, shake, sound } from "./main.js";
import { jeu } from "./equipes.js";
import { flat } from "./missiles.js";
import { PLANS } from "./plans.js";
import { at, permDe, pt, vie } from "./forts.js";
import { nomEtage } from "./etages.js";
import { sousTerre } from "./fil.js";
import { libres } from "./zones.js";
import { embraser } from "./feu.js";
import { absent } from "./corps.js";
import { alerter, debout, soldat } from "./troupes.js";
import { equiper, n3 } from "./missions.js";
import { annonce } from "./campagne.js";
import { vrai } from "./calme.js";

// ===================== L'INTÉRIEUR D'UNE BASE ENNEMIE =====================
// Une fois dedans, chaque étage vit : des gardes qui patrouillent et se mettent à couvert, un éclairage d'alerte, des caisses pour s'abriter,
// des secousses, des néons qui lâchent, et sur cinq étages quelque chose à prendre ou à couper. Un seul texte à la fois, jamais d'alarme en boucle.
export const FUITE = 5, CHEF = 10;
const J_ = () => { const B = jeu.b; return B?.phase === "combat" && B.camp?.k === "prise" ? B.camp : undefined; };
const etat = (J) => (J.inf ??= { vu: {}, ok: {}, deco: 0 });
const chez = (F) => { const J = J_(); return J?.inf && jeu.b.eq[1]?.fort === F.id ? J : undefined; };
/** Plus de lumière à cet étage ? */
export const sombre = (i) => !!J_()?.inf?.noir && i >= 7 && i <= 10;
/** Caméras coupées : ils te repèrent de moins loin. Dans le noir aussi */
export const discretion = (i) => (J_()?.inf?.ok?.[2] ? 0.62 : 1) * (sombre(i) ? 0.55 : 1);
/** Couleur des plafonniers : 0 blanc, 1 ambre, 2 rouge, 3 presque tout éteint. Rien si cette base n'est pas prise d'assaut */
export function lueur(F, i) {
  const J = chez(F); if (!J) return undefined; if (J.et >= FUITE) return (Math.floor(system.currentTick / 90) + i) % 3 ? 2 : 3;
  if (sombre(i)) return 3; return i < 4 ? 2 : i === 11 ? 0 : 1;
}

// ---- les gardes
/** @returns {{ porte: [number, number], o: [number, number] }} */
const bords = (E) => ({ porte: [E.x0 + 1.5, 0], o: [E.o[0], E.o[2]] });
/** Des gardes à cet étage. o.loin : hors de vue de ce joueur ; o.k : « assaut » pour foncer sur lui */
export function peupler(X, i, n, o = {}) {
  const { G, J } = X, E = PLANS[G.t].et[i], L = libres(G, i).filter(([x]) => x > E.x0 + 3), deja = (J.tr ?? []).filter((/** @type {any} */ s) => s.et === i && s.pv > 0), pris = /** @type {any[]} */ ([]); if (!L.length) return 0;
  J.grp = (J.grp ?? 0) + 1; const g = J.grp, vers = o.loin ? o.loin.location : undefined;
  for (let k = 0; k < n; k++) {
    let best, note = -1; for (let t = 0; t < 14; t++) { const [x, y, z] = L[Math.floor(Math.random() * L.length)], w = pt(G, x, y, z), d = Math.min(9, ...[...deja, ...pris].map((s) => Math.hypot(s.x - w.x, s.z - w.z))), m = d + (vers ? Math.min(18, Math.hypot(vers.x - w.x, vers.z - w.z)) : Math.random() * 6); if (m > note) { note = m; best = w; } }
    if (!best) continue; const chef = o.chef && !k, s = soldat(2, best.x, best.z, o.k === "assaut" && vers ? { k: "assaut", x: vers.x, z: vers.z } : { k: "garde", x: best.x, z: best.z, r: 6 }, { y: best.y, et: i, g, n: chef ? (EN ? "Commander" : "Commandant") : (EN ? "Guard" : "Garde"), gros: chef ? 1 : undefined, pv: chef ? n3(X, [80, 120, 160]) : undefined });
    if (s) pris.push(s);
  }
  if (o.eveil && vers) system.runTimeout(() => alerter(g, 2, vers), 12); return g;
}
const gardesA = (i) => debout().filter((/** @type {any} */ s) => s.et === i);
/** Ceux d'en haut descendent, par un ou deux, tant que tu es dedans. Jamais plus de quatre à la fois à ton étage */
export function renforts(X) {
  const n = X.J.n, p = X.P.find((q) => !absent(q) && sousTerre(X.G, q) >= 1); if (!p) return; n.rf = (n.rf ?? n3(X, [50, 38, 28])) - 1; if (n.rf > 0) return; n.rf = n3(X, [70, 50, 36]);
  const i = sousTerre(X.G, p); if (gardesA(i).length >= 4) return; peupler(X, i, n3(X, [1, 1, 2]), { loin: p, k: "assaut", eveil: true }); sound(X.dim, "tube_verrou", pt(X.G, -12, PLANS[X.G.t].et[i].b[1], 0), 2, 0.7);
}

// ---- le décor : de quoi s'abriter
/** [largeur en x, largeur en z, blocs [x, y, z, lettre du plan]] */
const MOTIFS = [
  [1, 3, [[0, 0, 0, "C"], [0, 0, 1, "C"], [0, 0, 2, "C"], [0, 1, 1, "C"]]],
  [2, 2, [[0, 0, 0, "C"], [1, 0, 0, "C"], [0, 0, 1, "C"], [1, 0, 1, "C"], [0, 1, 0, "C"], [1, 1, 1, "C"]]],
  [1, 2, [[0, 0, 0, "C"], [0, 0, 1, "C"]]],
  [2, 1, [[0, 0, 0, "1"], [1, 0, 0, "1"], [0, 1, 0, "1"], [1, 1, 0, "1"]]],
  [1, 3, [[0, 0, 0, "8"], [0, 0, 1, "8"], [0, 0, 2, "8"], [0, 1, 0, "8"], [0, 1, 1, "8"], [0, 1, 2, "8"]]],
  [3, 1, [[0, 0, 0, "C"], [1, 0, 0, "C"], [2, 0, 0, "C"], [2, 1, 0, "C"]]],
];
const versSegment = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
function meubler(X, i) {
  const { G, J, dim } = X, E = PLANS[G.t].et[i], L = libres(G, i), S = new Set(L.map(([x, , z]) => x + "," + z)), { porte, o } = bords(E), poses = /** @type {number[][]} */ ([]), hommes = (J.tr ?? []).filter((/** @type {any} */ s) => s.et === i);
  for (let essai = 0; essai < 140 && poses.length < 7; essai++) {
    const [x, y, z] = L[Math.floor(Math.random() * L.length)], [a, b, l] = /** @type {any} */ (MOTIFS[Math.floor(Math.random() * MOTIFS.length)]), cx = x + (a - 1) / 2, cz = z + (b - 1) / 2; if (x < E.x0 + 4) continue;
    if (versSegment(cx, cz, porte, o) < 2.6 || Math.hypot(cx - o[0], cz - o[1]) < 4 || poses.some(([u, v]) => Math.hypot(u - cx, v - cz) < 6)) continue;
    let libre = true; for (let u = -1; u <= a && libre; u++) for (let v = -1; v <= b; v++) if (!S.has(x + u + "," + (z + v))) { libre = false; break; } if (!libre) continue;
    const c = pt(G, cx, y, cz); if (hommes.some((/** @type {any} */ s) => Math.hypot(s.x - c.x, s.z - c.z) < 3) || gens().some((p) => p.dimension.id === G.d && Math.abs(p.location.y - c.y) < 5 && flat(p.location, c) < 5)) continue;
    poses.push([cx, cz]); for (const [u, h, v, t] of l) quiet(() => { const q = dim.getBlock(at(G, x + u, y + h, z + v)); if (q?.isAir) q.setPermutation(permDe(G, t)); });
  }
}

// ---- cinq étages où il y a quelque chose à faire, sans jamais y être obligé
/** @type {Record<number, { l: string, f: (X: any, p: any) => void }>} */
const BONUS$ = () => ({
  2: { l: (EN ? "Radar room: cut their cameras, they will spot you from less far" : "Salle radar : coupe leurs caméras, ils te verront de moins loin"), f: (X) => annonce((EN ? "§l§aCAMERAS CUT" : "§l§aCAMÉRAS COUPÉES"), (EN ? "§7they spot you from less far" : "§7ils te repèrent de moins loin"), "bien") },
  3: { l: (EN ? "Armory: come and restock on ammo" : "Armurerie : viens te resservir en munitions"), f: (X) => { for (const p of X.P) if (!absent(p)) quiet(() => equiper(p, [["arsenal:c4", 6], ["arsenal:grenade", 8], ["arsenal:grenade_flash", 4], ["arsenal:lance_roquettes", 1], ["arsenal:roquette", 4]])); annonce((EN ? "§l§aARMORY LOOTED" : "§l§aARMURERIE PILLÉE"), (EN ? "§7C4, grenades and rocket launcher" : "§7C4, grenades et lance-roquettes"), "bien"); } },
  5: { l: (EN ? "Ammo: plant a charge, their reinforcements will be blocked" : "Munitions : pose une charge, leurs renforts seront bloqués"), f: (X) => { X.J.n.rf = Math.max(X.J.n.rf ?? 0, 0) + 150; annonce((EN ? "§l§aCHARGE PLANTED" : "§l§aCHARGE POSÉE"), (EN ? "§7ten seconds, then no more reinforcements" : "§7dix secondes, puis plus de renforts"), "bien"); const w = pt(X.G, ...PLANS[X.G.t].et[5].o); system.runTimeout(() => { if (!J_()) return; for (const p of X.P) if (p.isValid) { shake(p, 0.9, 1.2, "positional"); if (sousTerre(X.G, p) >= 0) neons(X, p, sousTerre(X.G, p), 5); } souffle(X.dim, w, 3.2, 14); quiet(() => embraser(X.G, 5, 1)); }, 200); } },
  6: { l: (EN ? "Power plant: cut the power, the lower floors will go dark" : "Centrale : coupe le courant, les étages du bas seront dans le noir"), f: (X) => { X.J.inf.noir = 1; for (const p of X.P) if (p.isValid && sousTerre(X.G, p) >= 0) neons(X, p, sousTerre(X.G, p), 6); sound(X.dim, "iem", pt(X.G, ...PLANS[X.G.t].et[6].o), 3, 0.6); annonce((EN ? "§l§aPOWER CUT" : "§l§aCOURANT COUPÉ"), (EN ? "§7they can't see down there anymore: put your goggles on" : "§7en bas ils n'y voient plus : mets tes lunettes"), "bien"); } },
  7: { l: (EN ? "Bunks: a medicine cabinet" : "Dortoir : une armoire à pharmacie"), f: (X) => { for (const p of X.P) if (!absent(p)) quiet(() => { const c = p.getComponent("minecraft:health"); c.setCurrentValue(c.effectiveMax); equiper(p, [["arsenal:trousse", 6]]); }); annonce((EN ? "§l§aHEALED" : "§l§aSOIGNÉ"), (EN ? "§7and medkits for later" : "§7et des trousses pour la suite"), "bien"); } },
});
let BONUS = BONUS$(); bilingue(BONUS$, () => BONUS, (v) => { BONUS = v; });
const dire = (p, t, d = 80) => vrai(() => hud(p, t, d));
/** Une explosion pour l'image et le bruit ; force : dégâts tout près */
function souffle(dim, w, taille, force) {
  fx(dim, "exp_flash", w, { taille }); fx(dim, "exp_boule", w, { taille: taille * 0.5 }); fx(dim, "exp_debris", w, { taille: 0.8 }); fx(dim, "exp_etincelles", w, { taille: 0.8 }); sound(dim, "explosion", w, 3, 0.8 + Math.random() * 0.2);
  for (const p of gens()) if (p.dimension.id === dim.id) { const d = Math.hypot(p.location.x - w.x, p.location.y - w.y, p.location.z - w.z); if (d < 26) shake(p, 0.6 * (1 - d / 28), 0.6, "positional"); if (d < 3.4) quiet(() => p.applyDamage(force, { cause: EntityDamageCause.entityExplosion })); }
}
/** Quelques plafonniers autour du joueur sautent, puis reviennent */
function neons(X, p, i, n) {
  const l = vie(X.G)?.lampes?.[i]; if (!l?.length) return; const w = p.location, dim = X.dim, pres = l.map((/** @type {any} */ q) => at(X.G, q[0], q[1], q[2])).filter((/** @type {any} */ c) => Math.hypot(c.x - w.x, c.z - w.z) < 11).sort(() => Math.random() - 0.5).slice(0, n);
  for (const c of pres) quiet(() => {
    const b = dim.getBlock(c); if (!/plafond_/.test(b?.typeId ?? "")) return; const P = b.permutation, off = permDe(X.G, "q"), met = (/** @type {any} */ q) => quiet(() => { const k = dim.getBlock(c); if (/arsenal:plafond/.test(k?.typeId ?? "")) k.setPermutation(q); });
    met(off); const d = 2 + Math.floor(Math.random() * 4); for (const [t, q] of [[d, P], [d + 3, off], [d + 7 + Math.floor(Math.random() * 8), P]]) system.runTimeout(() => met(q), Number(t)); if (Math.random() < 0.6) fx(dim, "etincelles", { x: c.x + 0.5, y: c.y - 0.1, z: c.z + 0.5 }, { direction: { x: rnd(0.6), y: -1, z: rnd(0.6) } });
  });
}
/** Une vraie teinte dans la pièce : le jeu n'a pas de lumière colorée, un halo sous les plafonniers proches la donne */
const TEINTE = [undefined, { x: 1, y: 0.62, z: 0.2 }, { x: 1, y: 0.16, z: 0.1 }, { x: 0.85, y: 0.1, z: 0.08 }];
function halos(X, p, i) {
  const c = TEINTE[lueur(X.G, i) ?? 0], l = vie(X.G)?.lampes?.[i], w = p.location; if (!c || !l?.length) return;
  for (const q of l.map((/** @type {any} */ q) => at(X.G, q[0], q[1], q[2])).filter((/** @type {any} */ k) => Math.hypot(k.x - w.x, k.z - w.z) < 15 && !/plafond$/.test(quiet(() => X.dim.getBlock(k)?.typeId) ?? "")).sort((/** @type {any} */ a, /** @type {any} */ b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z)).slice(0, 7)) for (const t of [0, 10]) system.runTimeout(() => fx(X.dim, "coeur_lueur", { x: q.x + 0.5, y: q.y - 0.45, z: q.z + 0.5 }, { taille: 2.6, couleur: c }), t);
}
/** La base encaisse encore des coups : poussière du plafond, câbles qui crachent, néons qui lâchent */
function ambiance(X, p, i) {
  const r = Math.random(), w = p.location, y = X.G.y + PLANS[X.G.t].et[i].s + PLANS[X.G.t].et[i].h + 0.8;
  if (r < 0.09) { sound(X.dim, "crash_loin", { x: w.x + rnd(16), y: y + 6, z: w.z + rnd(16) }, 2.4, 0.55 + Math.random() * 0.2); shake(p, 0.22, 0.6, "positional"); for (let k = 0; k < 7; k++) fx(X.dim, "souffle", { x: w.x + rnd(9), y, z: w.z + rnd(9) }, { direction: { x: 0, y: -0.7, z: 0 } }); neons(X, p, i, 3); sound(X.dim, "gravats", { x: w.x + rnd(6), y, z: w.z + rnd(6) }, 1.2, 1.2); }
  else if (r < 0.2) neons(X, p, i, 2);
  else if (r < 0.27) { const c = { x: w.x + rnd(10), y: y - 0.2, z: w.z + rnd(10) }; for (let k = 0; k < 3; k++) system.runTimeout(() => fx(X.dim, "etincelles", c, { direction: { x: rnd(0.8), y: -1, z: rnd(0.8) } }), k * 5); sound(X.dim, "iem", c, 0.5, 1.9); }
}
/** Une fois par seconde, tant que quelqu'un peut entrer */
export function vivreDedans(X) {
  const { G, J } = X, I = etat(J), E = PLANS[G.t].et; if (I.deco < 11 && quiet(() => X.dim.getBlock(at(G, 0, E[I.deco].s, 0)))) meubler(X, I.deco++);
  for (const p of X.P) {
    if (absent(p)) continue; const i = sousTerre(G, p); if (i < 0) continue; const b = BONUS[i];
    if (!I.vu[i]) { I.vu[i] = 1; if (!Object.keys(I.vu).some((k) => Number(k) !== i)) { vrai(() => own(p, "sirene", 0.7)); annonce((EN ? "§l§cALARM IN THE BASE" : "§l§cALERTE DANS LA BASE"), (EN ? "§7they know you are here" : "§7ils savent que tu es là"), "danger"); } else dire(p, b ? (EN ? `§6Floor ${i + 1} §f${b.l}` : `§6Étage ${i + 1} §f${b.l}`) : (EN ? `§6Floor ${i + 1} §7${nomEtage(G, i).toLowerCase()}` : `§6Étage ${i + 1} §7${nomEtage(G, i).toLowerCase()}`), b ? 110 : 50); }
    halos(X, p, i); if (Math.random() < 0.9) ambiance(X, p, i); if (!b || I.ok[i]) continue; const w = pt(G, ...E[i].o); fx(X.dim, "lueur", { x: w.x, y: w.y + 1.6, z: w.z }, { taille: 0.9 });
    if (flat(p.location, w) < 3.6) { I.n = I.ici === i ? (I.n ?? 0) + 1 : 1; I.ici = i; own(p, "etabli_visser", 0.6); dire(p, `§6${"■".repeat(I.n * 4)}§8${"□".repeat(Math.max(0, 12 - I.n * 4))}`, 24); if (I.n >= 3) { I.ok[i] = 1; I.n = 0; b.f(X, p); } } else if (I.ici === i) I.n = 0;
  }
}
/** Le réacteur va lâcher : les étages sautent derrière toi, de bas en haut */
export function effondrer(X) {
  const { G, J } = X, I = etat(J), u = Math.min(1, X.t / Math.max(1, J.boumT)); 
  for (const p of X.P) {
    if (absent(p)) continue; const i = sousTerre(G, p); if (i < 0) continue; if (i < 11 && !(I.feu ??= {})[i + 1]) { I.feu[i + 1] = 1; quiet(() => embraser(G, i + 1, 1)); }
    halos(X, p, i); ambiance(X, p, i); if (Math.random() > 0.3 + u * 0.4) continue; const w = p.location, L = libres(G, i).filter(([x]) => x > PLANS[G.t].et[i].x0 + 1), c = L.length ? L[Math.floor(Math.random() * L.length)] : undefined; if (!c) continue; const q = pt(G, c[0], c[1] + 0.8, c[2]); if (Math.hypot(q.x - w.x, q.z - w.z) < 3) continue;
    for (let k = 0; k < 4; k++) fx(X.dim, "etincelles", q, { direction: { x: rnd(1), y: 1, z: rnd(1) } }); system.runTimeout(() => { if (J_()) { souffle(X.dim, q, 1.8, 6); if (p.isValid) neons(X, p, i, 4); } }, 14);
  }
}
void world;
