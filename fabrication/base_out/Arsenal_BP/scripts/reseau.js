import { world, system } from "@minecraft/server";
import { gens, quiet, fx, own, sound, hud, state, creative, countAmmo, takeAmmo, giveItem } from "./main.js";
import { bases, flat, flying, top, jammed, blockAt } from "./missiles.js";
import { friend } from "./radar.js";
import { alert } from "./alarmes.js";
import { hostile } from "./hostile.js";

// ===================== CÂBLES =====================
export const CABLE = "arsenal:cable", LINK = "arsenal:cable_pose", MAX = 64, PER = 8;
/** @type {{ d: string, a: string, b: string }[]} */
let cables = [];
/** @type {Map<string, any>} */
const seen = new Map();
const at = (b) => `${b.x},${b.y},${b.z}`, tag = (c) => c.d + c.a + ">" + c.b;
const keep = () => { stale = true; quiet(() => world.setDynamicProperty("arsenal:cables", JSON.stringify(cables.slice(-400)))); };
const find = (d, k) => bases.find((b) => b.d === d && at(b) === k);
/** Longueur de câble à dépenser : une bobine pour 8 blocs */
export const cost = (a, b) => Math.max(1, Math.ceil(flat(a, b) / PER));
export const joined = (a, b) => cables.find((c) => c.d === a.d && ((c.a === at(a) && c.b === at(b)) || (c.a === at(b) && c.b === at(a))));
export function plug(a, b) { if (a === b || a.d !== b.d || joined(a, b)) return false; cables.push({ d: a.d, a: at(a), b: at(b) }); keep(); return true; }
export function unplug(c) { cables = cables.filter((o) => o !== c); const e = seen.get(tag(c)); seen.delete(tag(c)); quiet(() => e?.remove()); keep(); }
/** Débranche une batterie retirée */
export function cut(b) { for (const c of cables.filter((o) => o.d === b.d && (o.a === at(b) || o.b === at(b)))) unplug(c); }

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
    for (const c of cables) { const x = byKey.get(c.d + c.a), y = byKey.get(c.d + c.b); if (!x || !y) continue; next.set(x, [...(next.get(x) ?? []), y]); next.set(y, [...(next.get(y) ?? []), x]); }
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
export const RADIO = 200, NOISE = 220, LIEN = { fibre: "§afibre", radio: "§6radio", coupee: "§ccoupée", seule: "§8autonome" };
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
  const dim = world.getDimension(b.d), a = hook(hub, b), z = hook(b, hub);
  if (L.t === "radio" || (b.lot && b.lot === hub.lot && b.pit)) { fx(dim, "voyant", top(b, 2.4)); fx(dim, "voyant", top(hub, 3.4)); return; }
  for (let k = 0; k <= 12; k++) system.runTimeout(() => { const u = k / 12; fx(dim, "voyant", { x: a.x + (z.x - a.x) * u, y: a.y + (z.y - a.y) * u - Math.sin(u * 3.14) * 0.4, z: a.z + (z.z - a.z) * u }); }, k);
}
/** @type {Map<any, string>} */
const before = new Map();
system.runInterval(() => { // liaison perdue ou rétablie : un seul message par centre
  const change = new Map();
  for (const b of bases) {
    if (b.k === "cc") continue;
    const L = linkOf(b), old = before.get(b); before.set(b, L.t);
    if (!L.hub || old === undefined || old === L.t || (old !== "coupee" && L.t !== "coupee") || old === "seule") continue;
    const k = L.hub, c = change.get(k) ?? [0, 0]; c[L.t === "coupee" ? 0 : 1]++; change.set(k, c);
  }
  for (const b of before.keys()) if (!bases.includes(b)) before.delete(b);
  for (const [hub, [off, on]] of change) for (const p of gens()) if (p.id === hub.o) quiet(() => {
    if (off) { p.sendMessage(`§6[RÉSEAU] §cLiaison coupée avec ${off} batterie${off > 1 ? "s" : ""}§7 : ${jammed(hub) ? "centre hors service" : "brouillage ou IEM"}. Elles se défendent seules.`); own(p, "bip", 0.6, 0.7); }
    if (on) { p.sendMessage(`§6[RÉSEAU] §aLiaison rétablie avec ${on} batterie${on > 1 ? "s" : ""}.`); own(p, "menu_ok", 0.5); }
  });
}, 20);

// ===================== POSE À LA MAIN =====================
export function wire(p, b) {
  const s = /** @type {any} */ (state(p)), from = s.wire && find(s.wire.d, s.wire.k);
  if (!from || from.d !== b.d) { s.wire = { d: b.d, k: at(b), t: system.currentTick }; sound(p.dimension, "tube_mis", top(b), 1); hud(p, `§aCâble accroché §8- clique sur l'autre batterie (${MAX} blocs au plus)`, 80); return; }
  s.wire = undefined;
  if (from === b) { hud(p, "§7Câble décroché", 30); own(p, "clic"); return; }
  const old = joined(from, b), n = cost(from, b);
  if (old) { unplug(old); if (!creative(p)) giveItem(p, CABLE, n); hud(p, "§6Câble retiré", 40); sound(p.dimension, "tube_verrou", top(b), 1); return; }
  if (flat(from, b) > MAX) { own(p, "etabli_erreur"); hud(p, `§cTrop loin : ${Math.round(flat(from, b))} blocs §8(${MAX} au plus)`, 50); return; }
  if (!creative(p)) { if (countAmmo(p, CABLE) < n) { own(p, "etabli_erreur"); hud(p, `§cIl faut ${n} bobines de câble`, 50); return; } takeAmmo(p, CABLE, n); }
  plug(from, b); spark(from); spark(b);
  const N = netOf(b); hud(p, `§aRelié §8- réseau de ${N?.list.length ?? 2} batteries${N?.hub ? ", centre de commande connecté" : ""}`, 70);
}
const spark = (b) => { const dim = world.getDimension(b.d); sound(dim, "tube_verrou", top(b), 1.6); fx(dim, "etincelles", top(b, b.k === "cc" ? 2.8 : 0.9), { direction: { x: 0, y: 1, z: 0 } }); };
/** Relie au centre toutes les batteries proches du même joueur ; renvoie [reliées, bobines manquantes] */
export function autoWire(p, hub) {
  let done = 0, lack = 0;
  for (const b of bases.filter((o) => o !== hub && o.d === hub.d && friend(hub.o, o.o) && flat(o, hub) <= MAX).sort((x, y) => flat(x, hub) - flat(y, hub))) {
    if (netOf(b) && netOf(b) === netOf(hub)) continue;
    const n = cost(hub, b);
    if (p && !creative(p)) { if (countAmmo(p, CABLE) < n) { lack += n; continue; } takeAmmo(p, CABLE, n); }
    plug(hub, b); spark(b); done++;
  }
  return [done, lack];
}

// ===================== VISUEL =====================
/** Point d'accroche : bord du toit du centre, coffret latéral des autres machines */
function hook(b, to) {
  const d = Math.max(0.1, flat(b, to)), u = { x: (to.x - b.x) / d, z: (to.z - b.z) / d }, [h, r] = b.k === "cc" ? [2.75, 1.5] : [0.75, 1.05];
  return { x: b.x + 0.5 + u.x * r, y: b.y + h, z: b.z + 0.5 + u.z * r };
}
system.runInterval(() => {
  const now = system.currentTick;
  for (const c of cables) {
    const a = find(c.d, c.a), b = find(c.d, c.b);
    if (!a || !b) { unplug(c); continue; }
    let e = seen.get(tag(c));
    if (a.lot && a.lot === b.lot && (a.pit || b.pit || a.g === "silo" || b.g === "silo")) continue; // câblage enterré : invisible
    if (!e?.isValid) {
      if (!blockAt(a)) continue;
      const dim = world.getDimension(c.d), [s, t] = b.k === "cc" ? [b, a] : [a, b], p = hook(s, t), q = hook(t, s);
      e = quiet(() => dim.spawnEntity(LINK, p));
      if (!e) continue;
      seen.set(tag(c), e);
      quiet(() => { e.setRotation({ x: 0, y: 0 }); for (const k of ["x", "y", "z"]) e.setProperty("arsenal:d" + k, q[k] - p[k]); });
    }
    const hot = jammed(a) || jammed(b) ? 2 : alert(b) || alert(a) ? 1 : 0;
    if (e.hot !== hot && seen.get(tag(c) + "#") !== hot) { seen.set(tag(c) + "#", hot); quiet(() => e.setProperty("arsenal:etat", hot)); }
  }
  for (const p of gens()) {
    const s = /** @type {any} */ (state(p)), b = s.wire && find(s.wire.d, s.wire.k);
    if (!b) continue;
    if (now - s.wire.t > 1200 || !quiet(() => p.getComponent("minecraft:inventory")?.container?.getItem(p.selectedSlotIndex)?.typeId === CABLE)) { s.wire = undefined; continue; }
    const d = Math.round(flat(b, p.location)); hud(p, `§7Câble : ${d > MAX ? "§c" : "§f"}${d} §8/ ${MAX} blocs, ${Math.max(1, Math.ceil(d / PER))} bobine${d > PER ? "s" : ""}`);
  }
}, 10);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === LINK && ![...seen.values()].some((e) => e?.id === entity.id)) entity.remove(); }), 4));
system.runTimeout(() => { cables = quiet(() => JSON.parse(String(world.getDynamicProperty("arsenal:cables") ?? "[]"))) ?? []; stale = true; }, 2);

