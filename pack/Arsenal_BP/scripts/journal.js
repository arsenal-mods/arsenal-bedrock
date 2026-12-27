import { garderMonde, lireMonde } from "./memoire.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, quiet, own, hud, state, ask } from "./main.js";
import { bases, flying, flat, icon, jammed } from "./missiles.js";
import { friend, eta, linked } from "./radar.js";
import { KIND } from "./reglages.js";
import { FOE } from "./confort.js";
import { gain } from "./bataille.js";
import { hostile } from "./hostile.js";
import { serie } from "./etat.js";
import { jeu } from "./equipes.js";

// ===================== ENREGISTREUR DE COMBAT =====================
// Chaque attaque est suivie du premier engin au dernier impact, puis résumée dans un bilan qu'on relit quand on veut.
export const LOGGER = "arsenal:enregistreur";
const CALM = 200, KEPT = 10, LINES = 26, STORE = "arsenal:journal";
const BY$ = () => ({ dca: (EN ? "air defense" : "DCA"), ciws: "Gatling", filet: (EN ? "anti-drone net" : "filet anti-drones"), brouilleur: (EN ? "jammer" : "brouilleur"), joueur: (EN ? "player" : "joueur"), bouclier: (EN ? "shield" : "bouclier"), iem: (EN ? "pulse" : "impulsion"), laser: "laser", haut: (EN ? "high altitude" : "haute altitude"), derniere: (EN ? "last defense" : "dernière défense"), ondes: (EN ? "microwaves" : "micro-ondes"), autre: (EN ? "other" : "autre") });
export let BY = BY$(); bilingue(BY$, () => BY, (v) => { BY = v; });
/** @type {any[]} */
let past = [];
/** @type {any[]} */
let live = [];
/** Engin suivi -> { B, k, done } */
/** @type {Map<any, any>} */
const watch = new Map();
const sort = (m) => (m.warhead ? (EN ? "Warhead" : "Ogive") : m.obus ? m.F.n : m.rocket ? (EN ? "Rocket" : "Roquette") : m.plane ? m.M.n : m.M.hs ? m.M.n : (EN ? `${m.M.n.toLowerCase()} missile` : `Missile ${m.M.n.toLowerCase()}`));
const sec = (B) => Math.round((system.currentTick - B.t0) / 20);
const line = (B, t, once) => { if (once) { const l = B.log[B.log.length - 1]; if (l && l[2] === once) { l[3] = (l[3] ?? 1) + 1; return; } } if (B.log.length < LINES) B.log.push([sec(B), t, once]); };
/** Qui est visé : le propriétaire de la base la plus proche du point d'impact, sinon le joueur le plus proche */
function victim(m) {
  let best, low = 200;
  for (const b of bases) { if (b.d !== m.dim.id || !hostile(b, m)) continue; const d = flat(m.to, b); if (d < low) { low = d; best = { id: b.o, n: b.on }; } }
  if (best) return best;
  low = 150;
  for (const p of gens()) { if (p.dimension.id !== m.dim.id || p.id === m.oid) continue; const d = flat(m.to, p.location); if (d < low) { low = d; best = { id: p.id, n: p.name }; } }
  return best;
}
function follow(m) {
  const v = victim(m), key = m.dim.id + "|" + (v?.id ?? "vide " + m.oid), now = system.currentTick;
  let B = live.find((o) => o.key === key);
  if (!B) live.push((B = { key, when: Date.now(), t0: now, last: now, d: m.dim.id, x: Math.round(m.to.x), z: Math.round(m.to.z), v: v?.id, vn: v?.n ?? (EN ? "empty ground" : "terrain vide"), a: [], an: [], g: {}, by: {}, sam: 0, miss: 0, obus: 0, warn: undefined, lost: {}, log: [], ex: m.oid === FOE, start: bases.filter((b) => b.d === m.dim.id && b.o === v?.id && (b.k === "dca" || b.k === "ciws")).map((b) => [b.k, b.n, linked(b)]) }));
  if (!B.a.includes(m.oid)) { B.a.push(m.oid); B.an.push(m.oid === FOE ? (EN ? "Practice" : "Exercice") : m.owner?.isValid ? m.owner.name : m.on || (EN ? "unknown" : "inconnu")); }
  const k = sort(m), G = (B.g[k] ??= [0, 0, 0]); G[0]++; B.last = now;
  line(B, (EN ? `${k} incoming` : `${k} en approche`), "a" + k);
  watch.set(m, { B, k });
}
const of = (m) => { const w = watch.get(m); return w && !w.done ? w : undefined; };
/** Engin abattu ; by : clé de BY */
export function killed(m, by = "autre") {
  const w = of(m); if (!w) return;
  w.done = true; w.B.g[w.k][1]++; w.B.by[by] = (w.B.by[by] ?? 0) + 1; w.B.last = system.currentTick;
  if (w.B.v) { const n = gain(w.B.v, w.k === (EN ? "Kamikaze Drone" : "Drone kamikaze") || m.faux ? 1 : m.M?.hs ? 14 : 4); if (n && !friend(w.B.v, m.oid)) serie(w.B.v, undefined, n); }
  line(w.B, (EN ? `§a${w.k} shot down §8(${BY[by]})` : `§a${w.k} abattu §8(${BY[by]})`), "k" + w.k + by);
}
export const fired = (m) => { const w = of(m); if (w) { w.B.sam++; w.B.last = system.currentTick; } };
export const missed = (m) => { const w = of(m); if (w) { w.B.miss++; line(w.B, (EN ? `§6Interceptor missed: ${w.k.toLowerCase()}` : `§6Intercepteur raté sur ${w.k.toLowerCase()}`), "r" + w.k); } };
export const shell = (m) => { const w = of(m); if (w) w.B.obus++; };
export function seen(m) { const w = of(m); if (!w || m.told) return; m.told = true; const s = Math.round(eta(m)); w.B.warn = Math.min(w.B.warn ?? 999, s); line(w.B, (EN ? `§b${w.k} seen on radar, ${s} s before arrival` : `§b${w.k} vu au radar, ${s} s avant l'arrivée`), "v" + w.k); }
/** Batterie détruite */
export function lost(b) {
  const B = live.find((o) => o.d === b.d && o.v === b.o) ?? live.find((o) => o.d === b.d && flat(o, b) < 200); if (!B) return;
  const n = KIND[b.k]; B.lost[n] = (B.lost[n] ?? 0) + 1; B.last = system.currentTick; line(B, (EN ? `§c${b.name || n} destroyed at ${b.x} ${b.z}` : `§c${b.name || n} détruite en ${b.x} ${b.z}`));
}
/** Appelé à chaque tick : nouveaux engins, engins arrivés, fins de combat */
export function record() {
  const now = system.currentTick;
  for (const m of flying) if (!watch.has(m) && m.phase !== "crash" && !m.fpv) quiet(() => follow(m));
  if (!watch.size && !live.length) return;
  for (const [m, w] of watch) {
    if (flying.includes(m) && !(m.plane && !w.done && m.rem < -30 && m.phase !== "crash")) { if (!w.done) w.B.last = now; continue; }
    if (!flying.includes(m)) watch.delete(m);
    if (w.done) continue;
    w.done = true;
    if (m.phase === "crash" || m.lost || m.burst) { if (m.burst || m.lost) { w.B.g[w.k][3] = (w.B.g[w.k][3] ?? 0) + 1; } else w.B.g[w.k][0]--; continue; } // retiré, perdu, ou divisé en ogives
    w.B.g[w.k][2]++; w.B.last = now; line(w.B, (EN ? `§c${w.k} ${m.plane && m.plane !== "drone" ? "completed its mission" : "hit its target"}` : `§c${w.k} ${m.plane && m.plane !== "drone" ? "a rempli sa mission" : "a touché"}`), "t" + w.k);
  }
  if (now % 10) return;
  for (const B of live) if (now - B.last > CALM) quiet(() => close(B));
  live = live.filter((B) => now - B.last <= CALM);
}
const total = (B, i) => Object.values(B.g).reduce((n, G) => n + (G[i] ?? 0), 0);
function close(B) {
  for (const k of Object.keys(B.g)) if (B.g[k][0] <= 0) delete B.g[k];
  const n = total(B, 0); if (!n) return;
  B.dur = Math.round((B.last - B.t0) / 20); B.end = bases.filter((b) => b.d === B.d && b.o === B.v && b.k === "dca").reduce((s, b) => s + b.n, 0); B.vide = bases.filter((b) => b.d === B.d && b.o === B.v && b.k === "dca" && !b.n).length; B.iem = bases.some((b) => b.d === B.d && b.o === B.v && jammed(b));
  B.tip = advice(B); B.log = B.log.map(([t, x, , c]) => [t, c ? `${x} §7x${c}` : x]); delete B.key; delete B.t0; delete B.last; delete B.start;
  past = [B, ...past].slice(0, KEPT); keep();
  for (const p of gens()) {
    const def = B.v && friend(B.v, p.id), att = B.a.includes(p.id);
    if (!def && !att) continue;
    const down = total(B, 1), hit = total(B, 2);
    if (!jeu.b) quiet(() => p.sendMessage(B.ex ? (EN ? "§6[REPORT] §7Drill recorded: details in the combat recorder or the command center." : "§6[BILAN] §7Exercice enregistré : détail dans l'enregistreur de combat ou le centre de commande.") : (EN ? `§6[REPORT] §f${def ? "Attack over" : "Your strike is over"}: §a${down} stopped§f, §c${hit} got through§f${Object.keys(B.lost).length ? `, §c${Object.values(B.lost).reduce((a, b) => a + b, 0)} battery(ies) lost§f` : ""}. §8Details: combat recorder or command center.` : `§6[BILAN] §f${def ? "Attaque terminée" : "Ta frappe est terminée"} : §a${down} arrêté${down > 1 ? "s" : ""}§f, §c${hit} passé${hit > 1 ? "s" : ""}§f${Object.keys(B.lost).length ? `, §c${Object.values(B.lost).reduce((a, b) => a + b, 0)} batterie(s) perdue(s)§f` : ""}. §8Détail : enregistreur de combat ou centre de commande.`)));
    own(p, "menu_ok", 0.6);
  }
}
function keep() { let t = JSON.stringify(past); while (t.length > 60000 && past.length > 1) { past.pop(); t = JSON.stringify(past); } quiet(() => garderMonde(STORE, t)); }
/** Ce que le combat apprend sur la défense, du plus grave au moins grave */
function advice(B) {
  const out = [], dca = B.start.filter((s) => s[0] === "dca"), gun = B.start.filter((s) => s[0] === "ciws"), G = B.g, hit = (k) => (G[k]?.[2] ?? 0) > 0;
  if (!total(B, 2)) return [(EN ? "Nothing got through: your defenses hold at this level of attack." : "Rien n'est passé : la défense tient à ce niveau d'attaque.")];
  if (!dca.length && !gun.length) return [(EN ? "No air defense or Gatling near the target: the area was undefended." : "Aucune DCA ni Gatling près de la cible : la zone n'était pas défendue.")];
  if (B.vide) out.push((EN ? `${B.vide} air defenses out of ammo: add a chest of interceptors near the command center.` : `${B.vide} DCA à sec : ajoute un coffre d'intercepteurs près du centre de commande.`));
  if (dca.length && !dca.some((s) => s[2])) out.push((EN ? "No air defense linked to a radar: they only fire at 260 blocks instead of 600." : "Aucune DCA reliée à un radar : elles ne tirent qu'à 260 blocs au lieu de 600."));
  if (B.iem) out.push((EN ? "Batteries cut by an EMP: a cable to the center makes the cut three times shorter." : "Batteries coupées par une IEM : un câble vers le centre divise la coupure par trois."));
  if (hit((EN ? "Hazel" : "Noisetier"))) out.push((EN ? "Hazel: three linked air defenses have to hit it before it splits." : "Noisetier : il faut trois DCA reliées qui le touchent avant qu'il se divise."));
  if (hit((EN ? "Dagger" : "Dague")) || hit("Zircon")) out.push((EN ? "Hypersonic: a single air defense rarely hits it. Add more air defenses and fire salvos from the console." : "Hypersonique : une DCA seule le touche rarement. Multiplie les DCA et tire en salve depuis la console."));
  if (hit((EN ? "Kamikaze Drone" : "Drone kamikaze")) && gun.length < 3) out.push((EN ? "Drones: three or more Gatlings around the target, air defense saturates quickly." : "Drones : trois Gatling ou plus autour de la cible, la DCA sature vite."));
  if ((B.warn ?? 99) < 7) out.push((EN ? `Late detection (${B.warn} s): place a radar further out, on the side of the threat, on high ground.` : `Détection tardive (${B.warn} s) : place un radar plus loin, du côté de la menace, sur une hauteur.`));
  if (B.sam && B.miss / B.sam > 0.55) out.push((EN ? "Many interceptors missed: link the air defenses by cable, or switch to two interceptors per target." : "Beaucoup d'intercepteurs ratés : relie les DCA par câble, ou passe à deux intercepteurs par cible."));
  return out.length ? out.slice(0, 3) : [(EN ? "Defenses saturated: add batteries, or spread them around the base." : "Défense saturée : ajoute des batteries, ou répartis-les autour de la base.")];
}
const ago = (t) => { const s = (Date.now() - t) / 1000; return s < 90 ? (EN ? "just now" : "à l'instant") : s < 5400 ? (EN ? `${Math.round(s / 60)} min ago` : `il y a ${Math.round(s / 60)} min`) : s < 130000 ? (EN ? `${Math.round(s / 3600)} h ago` : `il y a ${Math.round(s / 3600)} h`) : (EN ? `${Math.round(s / 86400)} d ago` : `il y a ${Math.round(s / 86400)} j`); };
const mine = (p) => past.filter((B) => (B.v && friend(B.v, p.id)) || B.a.includes(p.id));
/** Texte d'un bilan */
export function report(B, p) {
  const n = total(B, 0) - total(B, 3), down = total(B, 1), pct = n > 0 ? Math.round((down / n) * 100) : 0, def = B.v && friend(B.v, p.id), good = def ? pct : 100 - pct, c = good >= 80 ? "§a" : good >= 50 ? "§6" : "§c";
  const L = [(EN ? `§7${def ? "Defense" : "Attack"} by §f${B.vn}§7, near §f${B.x} ${B.z}` : `§7${def ? "Défense" : "Attaque"} de §f${B.vn}§7, vers §f${B.x} ${B.z}`), (EN ? `§7Attacker: §f${B.an.join(", ")} §8- ${ago(B.when)}, lasted ${B.dur} s` : `§7Attaquant : §f${B.an.join(", ")} §8- ${ago(B.when)}, durée ${B.dur} s`), "", (EN ? `${c}§l${pct}% stopped§r §8(${down} of ${n})` : `${c}§l${pct} % arrêtés§r §8(${down} sur ${n})`), ""];
  for (const [k, G] of Object.entries(B.g)) L.push((EN ? `§f${k} §8x${G[0]}: §a${G[1]} shot down§8, §c${G[2]} got through${G[3] ? `§8, ${G[3]} split` : ""}` : `§f${k} §8x${G[0]} : §a${G[1]} abattu${G[1] > 1 ? "s" : ""}§8, §c${G[2]} passé${G[2] > 1 ? "s" : ""}${G[3] ? `§8, ${G[3]} divisé${G[3] > 1 ? "s" : ""}` : ""}`));
  if (down) L.push("", (EN ? `§7Shot down by: §f${Object.entries(B.by).map(([k, v]) => `${BY[k]} ${v}`).join(", ")}` : `§7Abattus par : §f${Object.entries(B.by).map(([k, v]) => `${BY[k]} ${v}`).join(", ")}`));
  L.push((EN ? `§7Interceptors fired: §f${B.sam}${B.sam ? ` §8(${B.miss} missed)` : ""}` : `§7Intercepteurs tirés : §f${B.sam}${B.sam ? ` §8(${B.miss} ratés)` : ""}`));
  if (B.obus) L.push((EN ? `§7Gatling rounds: §f${B.obus}` : `§7Obus de Gatling : §f${B.obus}`));
  if (def) L.push((EN ? `§7Detection: §f${B.warn === undefined ? "§cnone by radar" : `${B.warn} s before arrival, at the shortest`}` : `§7Détection : §f${B.warn === undefined ? "§caucune par radar" : `${B.warn} s avant l'arrivée, au plus court`}`), (EN ? `§7Interceptors left: §f${B.end}` : `§7Intercepteurs restants : §f${B.end}`));
  const P = Object.entries(B.lost); L.push((EN ? `§7Batteries lost: ${P.length ? "§c" + P.map(([k, v]) => `${k} x${v}`).join(", ") : "§anone"}` : `§7Batteries perdues : ${P.length ? "§c" + P.map(([k, v]) => `${k} x${v}`).join(", ") : "§aaucune"}`));
  if (def) L.push("", (EN ? "§6§lTo improve§r" : "§6§lÀ améliorer§r"), ...B.tip.map((t) => `§7- ${t}`));
  return L.join("\n");
}
export async function journalMenu(p, back) {
  const list = mine(p);
  if (live.length && !list.length) hud(p, (EN ? "§6Combat in progress: the report comes as soon as the sky is clear" : "§6Combat en cours : le bilan arrive dès que le ciel est calme"), 60);
  const f = new ActionFormData().title((EN ? "Combat log" : "Journal des combats")).body(list.length ? (EN ? `§7The last ${list.length} fights, most recent first.` : `§7Les ${list.length} derniers combats, le plus récent en premier.`) : (EN ? "§7No combat recorded yet.\n\nA report is created by itself after each attack received, each strike and each drill." : "§7Aucun combat enregistré pour l'instant.\n\nUn bilan est créé tout seul après chaque attaque reçue, chaque frappe et chaque exercice."));
  for (const B of list) { const def = B.v && friend(B.v, p.id), d = total(B, 1), n = total(B, 0) - total(B, 3); f.button((EN ? `${B.ex ? "Practice" : def ? "§4Attack received" : "§1Your strike"} §8${ago(B.when)}
§8${d} of ${n} stopped, near ${B.x} ${B.z}` : `${B.ex ? "Exercice" : def ? "§4Attaque reçue" : "§1Ta frappe"} §8${ago(B.when)}\n§8${d} arrêtés sur ${n}, vers ${B.x} ${B.z}`), icon(B.ex ? "arsenal:tablette" : def ? "arsenal:dca" : "arsenal:m_explosif")); }
  if (list.length) f.button((EN ? "Erase the log" : "Effacer le journal"), "textures/ui/cancel");
  f.button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (list[i]) return page(p, list[i], back);
  if (list.length && i === list.length) { past = past.filter((B) => !list.includes(B)); keep(); own(p, "menu_ok"); return; }
  return back?.();
}
async function page(p, B, back) {
  const i = await ask(p, new ActionFormData().title((EN ? "Combat report" : "Bilan de combat")).body(report(B, p)).button((EN ? "Minute-by-minute timeline" : "Déroulé minute par minute"), icon("arsenal:tablette")).button((EN ? "All reports" : "Tous les bilans"), icon("arsenal:manuel")).button((EN ? "Close" : "Fermer"), "textures/ui/cancel"));
  if (i === 0) { const k = await ask(p, new ActionFormData().title((EN ? "Timeline" : "Déroulé")).body(B.log.map(([t, x]) => `§8${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")} §f${x}`).join("\n")).button((EN ? "Back" : "Retour"), "textures/ui/arrow_left")); return k === 0 ? page(p, B, back) : undefined; }
  if (i === 1) return journalMenu(p, back);
}
/** L'objet ouvre directement le dernier bilan */
export function latest(p) { const B = mine(p)[0]; return B ? page(p, B) : journalMenu(p); }
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== LOGGER || system.currentTick < state(p).menu) return;
  own(p, "clic"); latest(p).catch(() => { state(p).menu = 0; });
});
system.runTimeout(() => { past = quiet(() => JSON.parse(lireMonde(STORE) ?? "[]")) ?? []; }, 2);
