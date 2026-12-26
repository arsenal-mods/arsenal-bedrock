import { EN } from "./langue.js";
import { world, system } from "@minecraft/server";
import { add, explode, fx, gens, hud, own, quiet, rnd, sound, monde } from "./main.js";
import { bases, flat, flying, interceptors, top } from "./missiles.js";
import { friend, sendPlane, shoot } from "./radar.js";
import { aimDir, lift, partOf } from "./machines.js";
import { DIRS } from "./forts.js";
import { bouche } from "./artillerie.js";
import { hostile } from "./hostile.js";
import { alim } from "./courant.js";
import { PLANS } from "./plans.js";
import { fiche } from "./pieces.js";

// ===================== FILETS ANTI-DRONES =====================
// Un grand filet sur mâts couvre toute la base, en panneaux de neuf blocs. Aucun bloc n'est posé : un missile, un obus, un intercepteur
// ou une balle le traverse sans le voir. Seuls les drones s'y prennent : par le toit ou par les côtés, qui descendent jusqu'au sol.
// Un drone kamikaze piloté s'y prend toujours en entrant, même celui du propriétaire : on peut donc essayer son filet tout seul.
// Devant tout ce que la base tire, le panneau concerné s'enroule avant le passage, puis se referme.
const PAS = 9, HAUTS = /** @type {Record<string, number>} */ ({ tour: 13 });
export const hauteur = (F) => HAUTS[String(F.t).replace(/^v\d+_/, "")] ?? 10;
/** @type {Map<string, any>} */
const grands = new Map();
export const oublier = (F) => { grands.delete(F.id); };
/** Repère de la base : côté x, avant z */
const chez = (F, p) => { const f = DIRS[F.r], dx = p.x - F.x - 0.5, dz = p.z - F.z - 0.5; return { x: f.x * dz - f.z * dx, z: f.x * dx + f.z * dz }; };
const cote = (F, x, z) => { const f = DIRS[F.r]; return { x: F.x + 0.5 + f.x * z - f.z * x, z: F.z + 0.5 + f.z * z + f.x * x }; };
/** Découpe la base en panneaux, et place un mât à chaque coin qui ne gêne rien */
function tracer(F, P, dim) {
  const N = Math.ceil((P.R - 4.5) / PAS), H = hauteur(F), l = [], pris = new Map(), gene = [...P.trappes.map(([x, z, r]) => [x, z, r + 1.7]), ...P.mats.map(([x, z]) => [x, z, 1.4]), ...P.leurres.map(([x, z]) => [x, z, 1.8]), ...P.cams.map(([x, z]) => [x, z, 1.2]), ...P.bornes.map(([x, z]) => [x, z, 1.1]), [P.entree[0], P.entree[1], 3.4]];
  for (let i = -N; i <= N; i++) for (let k = -N; k <= N; k++) if (Math.hypot(i, k) * PAS <= P.R + 2) {
    const c = cote(F, i * PAS, k * PAS), q = { i, k, x: i * PAS, z: k * PAS, at: { x: c.x, y: F.y + H, z: c.z }, pot: 0, trou: 0, ouv: 1, want: 0, choc: 0, mal: 0 };
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], n) => { // coins dans les axes du monde : ce sont ceux du modèle
      const w = { x: c.x + a * PAS / 2, z: c.z + b * PAS / 2 }, cle = `${Math.round(w.x * 2)},${Math.round(w.z * 2)}`, r = chez(F, w); if (pris.has(cle)) return;
      const libre = !gene.some(([x, z, d]) => Math.hypot(x - r.x, z - r.z) < d) && !(quiet(() => { for (let y = 1; y < H - 1; y += 2) { const b_ = dim.getBlock({ x: Math.floor(w.x), y: F.y + y, z: Math.floor(w.z) }); if (b_ && !b_.isAir && b_.typeId.startsWith("arsenal:")) return true; } return false; }));
      pris.set(cle, 1); if (libre) q.pot |= 1 << n;
    });
    l.push(q);
  }
  for (const q of l) { // bords extérieurs : là où il n'y a pas de voisin, un rideau descend jusqu'au sol
    q.cot = 0; [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b], n) => { const r = chez(F, { x: q.at.x + a * PAS, z: q.at.z + b * PAS }), i = Math.round(r.x / PAS), k = Math.round(r.z / PAS); if (!l.some((/** @type {any} */ o) => o.i === i && o.k === k)) q.cot |= 1 << n; });
  }
  return { l, H, t: system.currentTick };
}
/** Panneau au-dessus de ce point de la base */
const case_ = (G, r) => { const i = Math.round(r.x / PAS), k = Math.round(r.z / PAS); return G.l.find((q) => q.i === i && q.k === k); };
function ouvrir(G, r, now, n = 45, marge = 1.5) { for (const q of G.l) if (Math.abs(q.x - r.x) < PAS / 2 + marge && Math.abs(q.z - r.z) < PAS / 2 + marge) q.want = Math.max(q.want, now + n); }
/** Une ligne de tir coupe-t-elle le filet ? On ouvre là où elle passe */
function ligne(F, G, from, dir, now) { const h = F.y + G.H - from.y; if (h < 0 || dir.y < 0.05) return; const t = h / dir.y; if (t > 60) return; ouvrir(G, chez(F, { x: from.x + dir.x * t, z: from.z + dir.z * t }), now, 30, 1.2); }
/** Un coup abîme le filet */
function dechirer(q, n, dim) { const a = q.trou; q.trou = Math.min(3, q.trou + n); q.choc = (q.choc + 1) % 8; if (q.trou !== a) { q.mal = system.currentTick; sound(dim, "filet_dechire", q.at, 4); for (let i = 0; i < 6; i++) fx(dim, "opercule", add(q.at, { x: rnd(4), y: 0, z: rnd(4) }), { direction: { x: rnd(1), y: -0.4, z: rnd(1) } }); } }
/** Restes des anciens petits filets de fer, posés bloc par bloc au-dessus des trappes */
function vieux(F, P, dim, at) {
  if (F.fv) return; F.fv = 1; const l = P.filets.map((/** @type {number[]} */ f) => at(f[0], 5, f[1])); if (!l.every((/** @type {any} */ o) => quiet(() => dim.getBlock(o)))) { F.fv = undefined; return; }
  for (const c of l) { let vu = false; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) quiet(() => { const k = dim.getBlock({ x: c.x + a, y: c.y, z: c.z + b }); if (k?.typeId === "arsenal:filet") { k.setType("minecraft:air"); vu = true; } }); if (vu) for (const a of [-2, 2]) for (const b of [-2, 2]) for (let y = 1; y < 5; y++) quiet(() => { const k = dim.getBlock({ x: c.x + a, y: c.y - y, z: c.z + b }); if (k?.typeId === "minecraft:iron_bars") k.setType("minecraft:air"); }); }
}
/** Le camp de la base voit que son filet travaille */
function annonce(F, dim, n, now, G) { if (now - (G.dit ?? -99) < 8) return; G.dit = now; for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id) && Math.hypot(p.location.x - F.x, p.location.z - F.z) < 150) quiet(() => { hud(p, (EN ? `§aNet: drone stopped §8(${n} in total)` : `§aFilet : drone arrêté §8(${n} au total)`), 50); own(p, "menu_ok"); }); }
export function vivreFilets(F, L, dim, now, P, at, prop, set) {
  let G = grands.get(F.id); if (!G) { if (!quiet(() => dim.getBlock({ x: F.x, y: F.y, z: F.z }))) return; grands.set(F.id, (G = tracer(F, P, dim))); }
  if (now % 40 === 7) vieux(F, P, dim, at);
  const mort = F.hp <= 0, plie = F.filet === false, Y = F.y + G.H, pres = (m) => m.dim.id === F.d && flat(m.pos, F) < P.R + 8;
  if (now % 2 === 0) { // ce que la base va tirer
    for (const b of bases) {
      if (b.d !== F.d || Math.abs(b.x - F.x) > P.R + 6 || Math.abs(b.z - F.z) > P.R + 6 || b.y > Y || (b.k === "lm" || b.k === "art") && !b.busy) continue; const s = b.k === "lm" ? undefined : partOf(b);
      if (b.k === "lm") { if (b.busy) ouvrir(G, chez(F, top(b)), now, 60, 2.5); } // la rampe, le silo : tout droit
      else if (b.k === "art") { if (b.busy && fiche(b)) { const e = s?.v ?? {}, y = (((e.cap ?? 180) + (e.tour ?? 0)) * Math.PI) / 180, h = ((e.site ?? 0) * Math.PI) / 180, u = { x: -Math.sin(y) * Math.cos(h), y: Math.sin(h), z: Math.cos(y) * Math.cos(h) }; ligne(F, G, bouche(b), u, now); } }
      else if (s && (b.k === "dca" || b.k === "ciws" || b.k === "lrm") && (s.lock > 0 || b.busy || s.v.tir === 1) && (!b.pit || lift(b) > 1)) ligne(F, G, top(b, 1.8), aimDir(b), now);
    }
    if (L.canon?.haut) for (const [x, z, , i] of P.trappes) if (i === -2) ouvrir(G, { x, z }, now, 40, 4);
  }
  for (const s of interceptors()) { if (s.dim.id !== F.d || s.pos.y > Y + 1 || s.vel.y <= 0.02 || flat(s.pos, F) > P.R + 8) continue; const t = (Y - s.pos.y) / s.vel.y; if (t < 14) ouvrir(G, chez(F, { x: s.pos.x + s.vel.x * t, z: s.pos.z + s.vel.z * t }), now, 25, 1.2); }
  for (const m of flying) {
    if (!m.pos || !pres(m)) { if (m.hf !== undefined) m.hf = undefined; if (m.dn) m.dn = undefined; continue; } const h = m.pos.y - Y, avant_ = m.hf, v = m.vel ?? { x: 0, y: 0, z: 0 }; m.hf = h;
    if (m.phase === "crash") continue;
    if (m.plane === "drone") { // le toit et les quatre côtés : ce qui était dehors et se retrouve dedans touche une maille
      const q = case_(G, chez(F, m.pos)), dedans = !!q && h <= 0.5, etait = m.dn, haut = (avant_ ?? h) > 0.5; m.dn = q && dedans ? q : false;
      const kamikaze = m.fpv && !m.cam, pris = kamikaze || m.essai || hostile(F, m);
      if (!pris) { const t = Math.abs(v.y) > 0.02 ? -h / v.y : -1; if (t >= 0 && t < 16) ouvrir(G, chez(F, { x: m.pos.x + v.x * t, z: m.pos.z + v.z * t }), now, 25, 1.2); continue; }
      if (kamikaze && etait && h < 0 && v.y > 0.05 && friend(F.o, m.oid)) { const t = -h / v.y; if (t < 16) ouvrir(G, chez(F, { x: m.pos.x + v.x * t, z: m.pos.z + v.z * t }), now, 25, 1.2); } // le nôtre sort par le toit
      if (!dedans || etait !== false && etait !== undefined || etait === undefined && m.age < 3 || mort || plie || !q) continue;
      if (haut && q.ouv > 0.5 || Math.random() > [1, 0.6, 0.3, 0][q.trou]) { if (kamikaze) quiet(() => hud(m.owner, (EN ? "§6Got through a hole in the net!" : "§6Passé par un trou du filet !"), 40)); continue; }
      const c = haut ? { x: m.pos.x, y: Y + 0.5, z: m.pos.z } : { x: m.pos.x - v.x, y: m.pos.y - v.y, z: m.pos.z - v.z };
      explode(dim, c, { power: 0, radius: 3, dmg: 0, fire: false, size: 0.9, snd: "fpv_choc", blank: true }, undefined); dechirer(q, 1, dim); L.pris = (L.pris ?? 0) + 1; m.pris = true; annonce(F, dim, L.pris, now, G); shoot(m, "filet"); continue;
    }
    if (!hostile(F, m)) { const t = Math.abs(v.y) > 0.02 ? -h / v.y : -1; if (t >= 0 && t < 16) ouvrir(G, chez(F, { x: m.pos.x + v.x * t, z: m.pos.z + v.z * t }), now, 25, 1.2); continue; } // ce qui est à nous passe
    if (avant_ === undefined || !(avant_ > 0 && h <= 0.5)) continue; const q = case_(G, chez(F, m.pos)); if (!q || mort) continue; // seul le passage par le dessus compte
    if (q.ouv < 0.5 && (!m.plane || m.warhead)) dechirer(q, m.obus ? (Math.random() < 0.4 ? 1 : 0) : 2, dim); // un missile n'est pas arrêté : il passe, et le filet se déchire
  }
  // la réparation : vite au calme, lentement sous le feu, et jamais sans courant
  if (now % (L.hot ? 300 : 90) === 0 && !mort && alim(F, "bornes")) { const q = G.l.filter((/** @type {any} */ o) => o.trou && now - o.mal > (L.hot ? 500 : 160)).sort((/** @type {any} */ a, /** @type {any} */ b) => a.trou - b.trou)[0]; if (q) { q.trou--; sound(dim, "filet_treuil", q.at, 1.6, 1.15); } }
  G.l.forEach((/** @type {any} */ q, /** @type {number} */ n) => {
    const but = plie || mort && q.trou < 3 && false || q.want > now ? 1 : 0; if (mort && q.trou < 3 && now % 20 === n % 20 && Math.random() < 0.1) q.trou = 3;
    if (q.ouv !== but) { if (q.ouv === 0 || q.ouv === 1) if (now - (G.son ?? -99) > 12) { G.son = now; sound(dim, "filet_treuil", q.at, 2.6, but ? 1 : 0.9); } q.ouv = but ? Math.min(1, q.ouv + 0.13) : Math.max(0, q.ouv - 0.05); if (q.ouv < 0.02) q.ouv = 0; }
    const cle = (q.cle ??= "F" + n); if ((now + n * 3) % 20 === 0 || !q.la && (now + n) % 10 === 0) { prop(F, L, dim, cle, "arsenal:filet_haut", q.at); q.la = !!L.e?.[cle]?.isValid; }
    if (!q.la) return; const sig = Math.round(q.ouv * 100) + q.trou * 1000 + q.choc * 10000 + (plie ? 1e5 : 0); if (q.sig === sig && q.pp && q.pp === L.p?.[cle]) return; q.sig = sig; // rien n'a changé pour ce panneau
    set(L, cle, "ouv", Math.round(q.ouv * 100) / 100); set(L, cle, "trou", q.trou); set(L, cle, "choc", q.choc); set(L, cle, "pot", q.pot); set(L, cle, "cot", plie ? 0 : q.cot); set(L, cle, "bas", Math.min(20, G.H)); q.pp = L.p?.[cle];
  });
}
/** Un impact sur la base abîme les panneaux au-dessus */
export function soufflerFilets(F, at, n) { const G = grands.get(F.id); if (!G) return; const r = chez(F, at), dim = monde(F.d); for (const q of G.l) if (Math.hypot(q.x - r.x, q.z - r.z) < PAS * 0.55 && at.y < F.y + G.H + 6) dechirer(q, n, dim); }
/** Essai : des drones d'exercice, sans charge, arrivent par le haut et par les côtés ; la DCA les laisse au filet */
export function essayer(p, F) {
  const a0 = Math.random() * 6.283; for (let i = 0; i < 6; i++) system.runTimeout(() => quiet(() => {
    const a = a0 + i * 1.05, r = PLANS[F.t].R * 0.5, m = sendPlane(p, "drone", { cx: Math.round(F.x + Math.cos(a) * r), cy: F.y + 1, cz: Math.round(F.z + Math.sin(a) * r), exact: true }, { foe: "exercice", blank: true, mute: true, libre: true, v: 1, dir: { x: -Math.cos(a), y: 0, z: -Math.sin(a) } });
    if (m) { m.essai = true; m.heard = true; }
  }), i * 30);
}
export const etatFilets = (F) => { const G = grands.get(F.id); return G ? { n: G.l.length, bons: G.l.filter((/** @type {any} */ q) => q.trou < 2).length } : undefined; };
export const vusDe = (F) => gens().filter((p) => p.dimension.id === F.d).length;
