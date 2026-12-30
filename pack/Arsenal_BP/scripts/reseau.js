import { rayBloc } from "./rayons.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { gens, quiet, fx, own, rnd, sound, hud, state, creative, countAmmo, takeAmmo, giveItem, monde } from "./main.js";
import { bases, flat, flying, top, jammed, blockAt } from "./missiles.js";
import { friend } from "./radar.js";
import { alert } from "./alarmes.js";
import { hostile } from "./hostile.js";
import { confrere, jeu } from "./equipes.js";
const boucle = boucles("reseau");

// ===================== CÂBLES =====================
export const CABLE = "arsenal:cable", LINK = "arsenal:cable_pose", MAX = 64, PER = 8;
/** neuf : tick de la pose, casse : heure à laquelle un câble coupé se remet tout seul
 * @type {{ d: string, a: string, b: string, neuf?: number, casse?: number }[]} */
let cables = [];
/** @type {Map<string, any>} */
const seen = new Map();
const at = (b) => `${b.x},${b.y},${b.z}`, tag = (c) => c.d + c.a + ">" + c.b;
const keep = () => { stale = true; quiet(() => garderMonde("arsenal:cables", JSON.stringify(cables.slice(-400)))); };
const find = (d, k) => bases.find((b) => b.d === d && at(b) === k);
/** Longueur de câble à dépenser : une bobine pour 8 blocs */
export const cost = (a, b) => Math.max(1, Math.ceil(flat(a, b) / PER));
export const joined = (a, b) => cables.find((c) => c.d === a.d && ((c.a === at(a) && c.b === at(b)) || (c.a === at(b) && c.b === at(a))));
export function plug(a, b) { if (a === b || a.d !== b.d || joined(a, b)) return false; cables.push({ d: a.d, a: at(a), b: at(b), neuf: system.currentTick }); keep(); montrer(); return true; }
export function unplug(c) { cables = cables.filter((o) => o !== c); const e = seen.get(tag(c)); seen.delete(tag(c)); quiet(() => e?.remove()); keep(); }
/** Débranche une batterie retirée */
export function cut(b) { for (const c of cables.filter((o) => o.d === b.d && (o.a === at(b) || o.b === at(b)))) unplug(c); }

/** Batterie détruite : ses câbles cassent pour de vrai, les morceaux restent un moment au sol */
export function casser(b) { for (const c of cables.filter((o) => o.d === b.d && (o.a === at(b) || o.b === at(b)))) { rompre(c); cables = cables.filter((o) => o !== c); keep(); } }
/** Morceaux tombés, retirés quand le câble est remis ou au bout d'une minute
 * @type {{ e: any, k: string, fin: number, id: string }[]} */
let morceaux = [];
const debris = () => { const now = system.currentTick; morceaux = morceaux.filter((m) => { if (m.fin > now && m.e?.isValid) return true; quiet(() => m.e?.remove()); return false; }); };
/** Le câble claque, fouette et tombe en deux ; ses bouts crachent des étincelles quelques secondes */
function rompre(c) {
  const e = seen.get(tag(c)); seen.delete(tag(c)); if (!e?.isValid) return;
  const dim = e.dimension, p = e.location, D = quiet(() => ({ x: Number(e.getProperty("arsenal:dx")), y: Number(e.getProperty("arsenal:dy")), z: Number(e.getProperty("arsenal:dz")), a: Number(e.getProperty("arsenal:ha")), b: Number(e.getProperty("arsenal:hb")) })); if (!D) { quiet(() => e.remove()); return; }
  quiet(() => e.setProperty("arsenal:coupe", 1)); morceaux.push({ e, k: tag(c), fin: system.currentTick + 1200, id: e.id });
  const L = Math.max(0.1, Math.hypot(D.x, D.z)), u = { x: D.x / L, z: D.z / L }, m = { x: p.x + D.x / 2, y: p.y + D.y / 2, z: p.z + D.z / 2 }; sound(dim, "dechirure", m, 1.6, 1.5); sound(dim, "iem", m, 1.1, 1.4);
  for (let k = 0; k < 42; k++) if (Math.random() < 1 - k / 48) system.runTimeout(() => { // chaque bout, là où le modèle le fait tomber
    const cote = k % 2, H = cote ? D.b : D.a, w = Math.min(1, (k * 2) / 12), f = Math.max(0.12, (L * 0.515 - H) * 0.82), o = cote ? { x: p.x + D.x, y: p.y + D.y, z: p.z + D.z } : p, s = cote ? -1 : 1, q = { x: m.x + (o.x + u.x * f * s - m.x) * w, y: m.y + (o.y - Math.min(L * 0.515, H - 0.08) - m.y) * w + 0.1, z: m.z + (o.z + u.z * f * s - m.z) * w };
    fx(dim, "etincelles", q, { direction: { x: rnd(1), y: 1, z: rnd(1) } }); if (Math.random() < 0.4) { fx(dim, "lueur", q, { taille: 0.7 }); sound(dim, "impact_metal", q, 0.4, 2); }
  }, 2 + k * 2);
}
/** Une explosion près d'un câble le coupe : la batterie passe en radio. Il se remet seul au bout d'une minute et demie, ou à l'outil */
world.beforeEvents.explosion.subscribe((ev) => {
  const l = quiet(() => ev.getImpactedBlocks()), d = ev.dimension.id; if (!l?.length || !seen.size) return; const q = l[l.length >> 1].location, ici = { x: q.x + 0.5, y: q.y + 0.5, z: q.z + 0.5 };
  for (const c of cables) {
    const e = !c.casse && c.d === d && seen.get(tag(c)); if (!e || e.hot === undefined && !e.isValid) continue;
    const a = c.a.split(",").map(Number), b = c.b.split(",").map(Number), dx = b[0] - a[0], dz = b[2] - a[2], u = Math.max(0.12, Math.min(0.88, ((ici.x - a[0] - 0.5) * dx + (ici.z - a[2] - 0.5) * dz) / Math.max(1, dx * dx + dz * dz)));
    if (Math.hypot(a[0] + 0.5 + dx * u - ici.x, a[2] + 0.5 + dz * u - ici.z) > 3 || Math.abs(a[1] + 1 + (b[1] - a[1]) * u - ici.y) > 4) continue;
    c.casse = Date.now() + 90000; system.run(() => { rompre(c); keep(); });
  }
});
/** Remet les câbles coupés à portée ; renvoie combien */
export function renouer(d, p, r = 6) {
  let n = 0; for (const c of cables) { if (!c.casse || c.d !== d) continue; const a = c.a.split(",").map(Number), b = c.b.split(",").map(Number), dx = b[0] - a[0], dz = b[2] - a[2], u = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[2]) * dz) / Math.max(1, dx * dx + dz * dz))); if (Math.hypot(a[0] + dx * u - p.x, a[2] + dz * u - p.z) > r || Math.abs(a[1] + (b[1] - a[1]) * u - p.y) > 6) continue; c.casse = undefined; c.neuf = system.currentTick; n++; }
  if (n) { keep(); montrer(); } return n;
}

// ===================== RÉSEAUX =====================
let stale = true, stamp = -99, count = 0;
/** @type {Map<any, any>} */
let nets = new Map();
/** Réseau d'une batterie : { list, hub, radar } ; undefined si elle n'est pas câblée */
export function netOf(b) {
  const now = system.currentTick;
  if (stale || count !== bases.length || now - stamp > 40) {
    stale = false; stamp = now; count = bases.length; nets = new Map();
    const next = new Map(), byKey = new Map(bases.map((o) => [o.d + at(o), o]));
    for (const c of cables) { if (c.casse) continue; const x = byKey.get(c.d + c.a), y = byKey.get(c.d + c.b); if (!x || !y) continue; next.set(x, [...(next.get(x) ?? []), y]); next.set(y, [...(next.get(y) ?? []), x]); }
    for (const s of next.keys()) {
      if (nets.has(s)) continue;
      const N = { list: [s], hub: undefined, radar: false }; nets.set(s, N);
      for (let i = 0; i < N.list.length; i++) for (const o of next.get(N.list[i]) ?? []) if (!nets.has(o)) { nets.set(o, N); N.list.push(o); }
      N.hub = N.list.find((o) => o.k === "cc");
    }
    for (const N of new Set(nets.values())) N.radar = N.list.some((o) => o.k === "radar" && !jammed(o));
  }
  return nets.get(b);
}
/** Câblée à un centre de commande : résiste au brouillage, puise dans ses coffres */
export const commanded = (b) => netOf(b)?.hub;

// ===================== LIAISONS =====================
// Fibre : le câble, impossible à brouiller. Radio : automatique autour du centre, coupée par un brouilleur ennemi ou une IEM.
export const RADIO = 200;
export const NOISE = 220;
const LIEN$ = () => ({ fibre: (EN ? "§afiber" : "§afibre"), radio: "§6radio", coupee: (EN ? "§ccut" : "§ccoupée"), seule: (EN ? "§8standalone" : "§8autonome") });
export let LIEN = LIEN$(); bilingue(LIEN$, () => LIEN, (v) => { LIEN = v; });
/** Un engin ennemi qui brouille à proximité coupe les liaisons sans fil */
export const scrambled = (b) => flying.some((m) => m.ecm && m.phase !== "crash" && m.dim.id === b.d && hostile(b, m) && flat(m.pos, b) < NOISE);
/** @type {Map<any, any>} */
let ties = new Map();
let tied = -99, known = -1;
/** Liaison d'une batterie avec son centre : { t: fibre | radio | coupee | seule, hub } */
export function linkOf(b) {
  const now = system.currentTick;
  if (now - tied >= 10 || now < tied || known !== bases.length || stale) { tied = now; known = bases.length; ties = new Map(); }
  let v = ties.get(b);
  if (!v) ties.set(b, (v = tie(b)));
  return v;
}
function tie(b) {
  const N = netOf(b), out = (h) => jammed(b) || jammed(h);
  if (N?.hub && N.hub !== b) return { t: out(N.hub) ? "coupee" : "fibre", hub: N.hub };
  const hub = b.k === "cc" ? undefined : bases.filter((h) => h.k === "cc" && h.d === b.d && friend(h.o, b.o) && flat(h, b) <= RADIO).sort((x, y) => flat(x, b) - flat(y, b))[0];
  return hub ? { t: out(hub) || scrambled(b) || scrambled(hub) ? "coupee" : "radio", hub } : { t: "seule", hub: undefined };
}
/** Batteries rattachées à un centre ; sans « all », seulement celles qui reçoivent encore les ordres */
export const membersOf = (hub, all = false) => bases.filter((b) => b !== hub && b.d === hub.d && linkOf(b).hub === hub && (all || linkOf(b).t !== "coupee"));
/** Un ordre part du centre : une lueur court le long du câble */
export function pulse(b) {
  const L = linkOf(b), hub = L.hub;
  if (!hub || L.t === "coupee") return;
  const dim = monde(b.d), a = hook(hub, b), z = hook(b, hub);
  if (L.t === "radio" || (b.lot && b.lot === hub.lot && b.pit)) { fx(dim, "voyant", top(b, 2.4)); fx(dim, "voyant", top(hub, 3.4)); return; }
  for (let k = 0; k <= 12; k++) system.runTimeout(() => { const u = k / 12; fx(dim, "voyant", { x: a.x + (z.x - a.x) * u, y: a.y + (z.y - a.y) * u - Math.sin(u * 3.14) * 0.4, z: a.z + (z.z - a.z) * u }); }, k);
}
/** @type {Map<any, string>} */
const before = new Map();
boucle(() => { // liaison perdue ou rétablie : un seul message par centre
  const change = new Map();
  for (const b of bases) {
    if (b.k === "cc") continue;
    const L = linkOf(b), old = before.get(b); before.set(b, L.t);
    if (!L.hub || old === undefined || old === L.t || (old !== "coupee" && L.t !== "coupee") || old === "seule") continue;
    const k = L.hub, c = change.get(k) ?? [0, 0]; c[L.t === "coupee" ? 0 : 1]++; change.set(k, c);
  }
  for (const b of before.keys()) if (!bases.includes(b)) before.delete(b);
  for (const [hub, [off, on]] of change) for (const p of gens()) if (confrere(hub.o, p.id)) quiet(() => {
    if (off) { if (!jeu.b) p.sendMessage((EN ? `§6[NETWORK] §cLink lost with batteries: ${off}§7. Reason: ${jammed(hub) ? "center offline" : "jamming or EMP"}. They defend themselves.` : `§6[RÉSEAU] §cLiaison coupée avec ${off} batterie${off > 1 ? "s" : ""}§7 : ${jammed(hub) ? "centre hors service" : "brouillage ou IEM"}. Elles se défendent seules.`)); own(p, "bip", 0.6, 0.7); }
    if (on) { if (!jeu.b) p.sendMessage((EN ? `§6[NETWORK] §aLink restored with batteries: ${on}.` : `§6[RÉSEAU] §aLiaison rétablie avec ${on} batterie${on > 1 ? "s" : ""}.`)); own(p, "menu_ok", 0.5); }
  });
}, 20);

// ===================== POSE À LA MAIN =====================
export function wire(p, b) {
  const s = /** @type {any} */ (state(p)), from = s.wire && find(s.wire.d, s.wire.k);
  if (!from || from.d !== b.d) { s.wire = { d: b.d, k: at(b), t: system.currentTick }; sound(p.dimension, "tube_mis", top(b), 1); hud(p, (EN ? `§aCable attached §8- click the other battery (${MAX} blocks at most)` : `§aCâble accroché §8- clique sur l'autre batterie (${MAX} blocs au plus)`), 80); return; }
  s.wire = undefined;
  if (from === b) { hud(p, (EN ? "§7Cable detached" : "§7Câble décroché"), 30); own(p, "clic"); return; }
  const old = joined(from, b), n = cost(from, b);
  if (old) { unplug(old); if (!creative(p)) giveItem(p, CABLE, n); hud(p, (EN ? "§6Cable removed" : "§6Câble retiré"), 40); sound(p.dimension, "tube_verrou", top(b), 1); return; }
  if (flat(from, b) > MAX) { own(p, "etabli_erreur"); hud(p, (EN ? `§cToo far: ${Math.round(flat(from, b))} blocks §8(${MAX} at most)` : `§cTrop loin : ${Math.round(flat(from, b))} blocs §8(${MAX} au plus)`), 50); return; }
  if (!creative(p)) { if (countAmmo(p, CABLE) < n) { own(p, "etabli_erreur"); hud(p, (EN ? `§cYou need ${n} cable reels` : `§cIl faut ${n} bobines de câble`), 50); return; } takeAmmo(p, CABLE, n); }
  plug(from, b); fx(monde(b.d), "etincelles", top(from, from.k === "cc" ? 2.8 : 0.9), { direction: { x: 0, y: 1, z: 0 } });
  const N = netOf(b); hud(p, (EN ? `§aLinked §8- network of ${N?.list.length ?? 2} batteries${N?.hub ? ", command center connected" : ""}` : `§aRelié §8- réseau de ${N?.list.length ?? 2} batteries${N?.hub ? ", centre de commande connecté" : ""}`), 70);
}
/** Relie au centre toutes les batteries proches du même joueur ; renvoie [reliées, bobines manquantes] */
export function autoWire(p, hub) {
  let done = 0, lack = 0;
  for (const b of bases.filter((o) => o !== hub && o.d === hub.d && friend(hub.o, o.o) && flat(o, hub) <= MAX).sort((x, y) => flat(x, hub) - flat(y, hub))) {
    if (netOf(b) && netOf(b) === netOf(hub)) continue;
    const n = cost(hub, b);
    if (p && !creative(p)) { if (countAmmo(p, CABLE) < n) { lack += n; continue; } takeAmmo(p, CABLE, n); }
    plug(hub, b); done++;
  }
  return [done, lack];
}

// ===================== VISUEL =====================
/** Point d'accroche : bord du toit du centre, coffret latéral des autres machines */
function hook(b, to) {
  const d = Math.max(0.1, flat(b, to)), u = { x: (to.x - b.x) / d, z: (to.z - b.z) / d }, [h, r] = b.k === "cc" ? [2.75, 1.5] : [0.75, 1.05];
  return { x: b.x + 0.5 + u.x * r, y: b.y + h, z: b.z + 0.5 + u.z * r };
}
/** Hauteur au-dessus du sol, pour savoir jusqu'où pend un bout coupé */
const garde = (dim, q) => { const h = quiet(() => rayBloc(dim, { x: q.x, y: q.y, z: q.z }, { x: 0, y: -1, z: 0 }, { maxDistance: 14, includePassableBlocks: false })); return h ? Math.max(0.2, q.y - h.block.location.y - h.faceLocation.y) : 1.2; };
function montrer() {
  const now = system.currentTick;
  for (const c of cables) {
    const a = find(c.d, c.a), b = find(c.d, c.b);
    if (!a || !b) { unplug(c); continue; }
    if (c.casse) { if (Date.now() < c.casse) continue; c.casse = undefined; c.neuf = now; keep(); }
    let e = seen.get(tag(c));
    if (a.lot && a.lot === b.lot && (a.pit || b.pit || a.g === "silo" || b.g === "silo")) continue; // câblage enterré : invisible
    if (!e?.isValid) {
      if (!blockAt(a)) continue;
      const dim = monde(c.d), [s, t] = b.k === "cc" ? [b, a] : [a, b], p = hook(s, t), q = hook(t, s), neuf = c.neuf !== undefined && now - c.neuf < 40;
      for (const m of morceaux) if (m.k === tag(c)) m.fin = 0; debris();
      e = quiet(() => dim.spawnEntity(LINK, p));
      if (!e) continue;
      seen.set(tag(c), e); seen.delete(tag(c) + "#");
      quiet(() => { e.setRotation({ x: 0, y: 0 }); for (const k of ["x", "y", "z"]) e.setProperty("arsenal:d" + k, q[k] - p[k]); if (neuf) e.setProperty("arsenal:neuf", 1); e.setProperty("arsenal:ha", garde(dim, { ...p, y: p.y })); e.setProperty("arsenal:hb", garde(dim, { ...q, y: q.y })); });
      if (neuf) { // il se déroule derrière sa prise, puis se verrouille
        const d = Math.max(0.1, Math.hypot(q.x - p.x, q.z - p.z)), w = { x: (q.x - p.x) / d, z: (q.z - p.z) / d }; sound(dim, "lancer", p, 1.2, 0.8); sound(dim, "rotation", p, 0.7, 1.6); fx(dim, "souffle", p, { direction: { x: w.x, y: 0.3, z: w.z } });
        system.runTimeout(() => { if (!e.isValid) return; sound(dim, "tube_verrou", q, 2, 0.9); sound(dim, "tube_mis", q, 1.4, 1.1); for (let k = 0; k < 3; k++) fx(dim, "etincelles", q, { direction: { x: -w.x + rnd(0.8), y: 0.6, z: -w.z + rnd(0.8) } }); fx(dim, "lueur", q, { taille: 1.1 }); }, 23);
        system.runTimeout(() => { if (!e.isValid) return; sound(dim, "radar_bip", q, 1, 1.3); for (const o of [p, q]) fx(dim, "voyant", { ...o, y: o.y + 0.3 }); }, 30); system.runTimeout(() => quiet(() => e.setProperty("arsenal:neuf", 0)), 120);
      }
    }
    const hot = jammed(a) || jammed(b) ? 2 : alert(b) || alert(a) ? 1 : 0;
    if (e.hot !== hot && seen.get(tag(c) + "#") !== hot) { seen.set(tag(c) + "#", hot); quiet(() => e.setProperty("arsenal:etat", hot)); }
  }
  if (morceaux.length) debris();
}
boucle(() => {
  const now = system.currentTick; montrer();
  for (const p of gens()) {
    const s = /** @type {any} */ (state(p)), b = s.wire && find(s.wire.d, s.wire.k);
    if (!b) continue;
    if (now - s.wire.t > 1200 || !quiet(() => p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId === CABLE)) { s.wire = undefined; continue; }
    const d = Math.round(flat(b, p.location)); hud(p, (EN ? `§7Cable: ${d > MAX ? "§c" : "§f"}${d} §8/ ${MAX} blocks, ${Math.max(1, Math.ceil(d / PER))} reel${d > PER ? "s" : ""}` : `§7Câble : ${d > MAX ? "§c" : "§f"}${d} §8/ ${MAX} blocs, ${Math.max(1, Math.ceil(d / PER))} bobine${d > PER ? "s" : ""}`));
  }
}, 10);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === LINK && ![...seen.values()].some((e) => e?.id === entity.id) && !morceaux.some((m) => m.id === entity.id)) entity.remove(); }), 4));
system.runTimeout(() => { cables = quiet(() => JSON.parse(lireMonde("arsenal:cables") ?? "[]")) ?? []; for (const c of cables) c.neuf = undefined; stale = true; }, 2);

