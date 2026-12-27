import { boucles, noter } from "./erreurs.js";
import { EN } from "./langue.js";
import { vise } from "./etat.js";
import { tousForts } from "./forts.js";
import { jeu } from "./equipes.js";
import { world, system, HudElement, HudVisibility, InputButton, ButtonState, InputPermissionCategory } from "@minecraft/server";
import { quiet, own, hud, state, len, live, opt } from "./main.js";
import { bases, channels, flat, flying, guiding, interceptors, jammed, odds, orders_, reachOf, save } from "./missiles.js";
import { contacts, eta, friend, label, linked, threat, where } from "./radar.js";
import { linkOf, pulse } from "./reseau.js";
import { loading } from "./machines.js";
import { latest } from "./journal.js";
import { ECRAN } from "./ecran.js";
import { chef } from "./equipes.js";
import { hostile } from "./hostile.js";
import { veutSortir, fermetures } from "./corps.js";
import { FULL } from "./appui.js";
const boucle = boucles("console");

// ===================== CONSOLE RADAR =====================
// Un vrai écran, placé très haut au-dessus du joueur et filmé par une caméra fixe. Le regard déplace le curseur, frapper clique.
export const SCREEN = "arsenal:ecran_radar";
const [SX, SY, SR] = ECRAN.scope, SLOTS = ECRAN.cases, REACH = [250, 500, 1000, 2000], SWEEP = 48, D = 2.75, UP = 0.278, HALF_W = 31.4, HALF_H = 17.4;
const T = { missile: 1, avion: 2, ami: 3, sam: 4, hyper: 5, dca: 6, occupee: 7 };
/** @type {Map<string, any>} */
const open = new Map();
const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mine = (p) => bases.filter((b) => b.k === "dca" && b.d === p.dimension.id && chef(p, b.o));
/** Ouvre la console, centrée sur la base donnée, ou la plus proche, ou le joueur */
export function openConsole(p, from) {
  if (open.has(p.id)) return;
  const s = /** @type {any} */ (state(p)), dim = p.dimension, now = system.currentTick;
  if (s.fpv) return;
  const post = from ?? bases.filter((b) => (b.k === "cc" || b.k === "radar") && b.d === dim.id && friend(b.o, p.id)).sort((a, b) => flat(a, p.location) - flat(b, p.location))[0];
  const roof = quiet(() => dim.getTopmostBlock({ x: Math.floor(p.location.x), z: Math.floor(p.location.z) })?.location.y) ?? p.location.y, max = quiet(() => dim.heightRange.max) ?? 320;
  const at = { x: Math.floor(p.location.x) + 0.5 + open.size * 12, y: Math.min(max - 5, Math.max(roof, p.location.y) + 14), z: Math.floor(p.location.z) + 0.5 }, e = quiet(() => dim.spawnEntity(SCREEN, at));
  if (!e) { own(p, "etabli_erreur"); hud(p, (EN ? "§cConsole unavailable here" : "§cConsole indisponible ici"), 50); return; }
  live.add(e.id); quiet(() => e.setRotation({ x: 0, y: 0 }));
  const r = p.getRotation(), far = contacts(p.id, dim.id).filter((m) => threat(p.id, dim.id, m)).map((m) => flat(where(m), post ? { x: post.x, z: post.z } : p.location));
  const C = { p, pid: p.id, dim, d: dim.id, e, at, post, me: { ...p.location }, x: SX, y: 0, yaw: r.y, pitch: r.x, zoom: far.length ? clamp(REACH.findIndex((v) => v > Math.min(...far)), 0, 3) : 2, slots: new Map(), plots: new Map(), sent: {}, lock: undefined, over: undefined, btn: 0, born: now, press: false, next: now + 6, jump: true, sneak: true, main: quiet(() => p.selectedSlotIndex) };
  if (far.length && Math.min(...far) > 2000) C.zoom = 3;
  open.set(p.id, C); s.console = C; s.menu = now + 100000;
  own(p, "deploiement_radar", 0.35, 1.5);
  quiet(() => p.camera.fade({ fadeColor: { red: 0.01, green: 0.03, blue: 0.02 }, fadeTime: { fadeInTime: 0.1, holdTime: 0.3, fadeOutTime: 0.35 } }));
  system.runTimeout(() => {
    if (open.get(p.id) !== C) return;
    quiet(() => p.camera.setCamera("minecraft:free", { location: { x: at.x, y: at.y - UP, z: at.z + D }, rotation: { x: 0, y: 180 } }));
    quiet(() => p.camera.setFov({ fov: 55 }));
    quiet(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Hide, [HudElement.Crosshair, HudElement.Hotbar, HudElement.Health, HudElement.Armor, HudElement.Hunger, HudElement.ProgressBar, HudElement.AirBubbles, HudElement.HorseHealth, HudElement.PaperDoll, HudElement.StatusEffects]));
    quiet(() => { p.setDynamicProperty("arsenal:console", true); p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, false); });
  }, 3);
}
export function closeConsole(p, why) {
  const C = open.get(p.id); if (!C) return;
  open.delete(p.id);
  quiet(() => { live.delete(C.e.id); C.e.remove(); });
  if (!quiet(() => p.isValid)) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick; s.console = undefined; s.menu = now + 8; if (C.main !== undefined) quiet(() => { p.selectedSlotIndex = C.main; }); s.next = Math.max(s.next ?? 0, now + 10); s.zoom = -1;
  quiet(() => p.camera.clear()); quiet(() => p.camera.setFov());
  quiet(() => p.onScreenDisplay.resetHudElementsVisibility());
  quiet(() => { p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, true); p.setDynamicProperty("arsenal:console", undefined); });
  own(p, "clic", 0.6); hud(p, why ?? " ", why ? 50 : 1);
}
const put = (C, k, v) => { if (C.sent[k] === v) return; C.sent[k] = v; quiet(() => C.e.setProperty("arsenal:" + k, v)); };
/** Position sur l'écran, en unités du modèle ; undefined si c'est hors du cercle */
function spot(C, at) {
  const o = C.post ?? C.me, k = SR / REACH[C.zoom], x = (at.x - o.x) * k, y = -(at.z - o.z) * k;
  return Math.hypot(x, y) > SR * 0.985 ? undefined : { x: SX + x, y: SY + y };
}
const heading = (v) => ((Math.round((Math.atan2(v.x, -v.z) * 180) / Math.PI / 22.5) % 16) + 16) % 16;

// ===================== IMAGE RADAR =====================
/** Le radar tourne : un écho n'est rafraîchi qu'au passage du faisceau ; la cible verrouillée est suivie en continu */
export function image(C, now) {
  const pid = C.pid, beam = (((now - C.born) * 360) / SWEEP) % 360, o = C.post ?? C.me, list = contacts(pid, C.d), shown = [];
  for (const m of C.plots.keys()) if (!list.includes(m)) C.plots.delete(m);
  for (const m of list) {
    const w = where(m), a = ((Math.atan2(w.x - o.x, -(w.z - o.z)) * 180) / Math.PI + 360) % 360, passed = (beam - a + 360) % 360 < 360 / SWEEP + 0.01, P = C.plots.get(m);
    if (P && m.faux && now % 6 === 0) { P.x += (Math.random() - 0.5) * REACH[C.zoom] * (m.net_ ? 0.004 : 0.016); P.z += (Math.random() - 0.5) * REACH[C.zoom] * (m.net_ ? 0.004 : 0.016); } // un leurre tremble sur l'écran
    if (!P && !passed && m !== C.lock && now - C.born > 4) continue;
    if (!P || passed || m === C.lock) { const blur = m.ecm && m !== C.lock ? REACH[C.zoom] * 0.03 : m.faux ? REACH[C.zoom] * (m.net_ ? 0.006 : 0.022) : 0; C.plots.set(m, { x: w.x + (Math.random() - 0.5) * blur, z: w.z + (Math.random() - 0.5) * blur, dir: heading(m.vel), t: now }); }
  }
  if (C.lock && (!flying.includes(C.lock) || C.lock.phase === "crash")) { const m = C.lock; C.lock = undefined; if (C.p) own(C.p, m.phase === "crash" ? "elimine" : "bip", 0.8); C.note = [m.phase === "crash" ? (EN ? `§a§lTARGET DESTROYED §r§7${label(m)}` : `§a§lCIBLE DÉTRUITE §r§7${label(m)}`) : (EN ? `§c${label(m)}: target lost` : `§c${label(m)} : cible perdue`), now + 50]; }
  const bad = (m) => threat(pid, C.d, m), rank = (m) => (m === C.lock ? -1e6 : bad(m) ? eta(m) + (marque(C, m) ? 5e4 : C.post && !hostile(C.post, m) ? 3e4 : 0) : 1e5 + eta(m));
  for (const [m, P] of [...C.plots].sort((a, b) => rank(a[0]) - rank(b[0]))) { const q = spot(C, P); if (q) shown.push({ key: m, ...q, dir: P.dir, t: !bad(m) || marque(C, m) ? T.ami : m.plane ? T.avion : m.M?.hs ? T.hyper : T.missile, m }); }
  for (const s of interceptors()) if (s.dim.id === C.d && friend(s.b.o, pid)) { const q = spot(C, s.pos); if (q) shown.push({ key: s, ...q, dir: heading(s.vel), t: T.sam }); }
  const sites = bases.filter((b) => b.k === "dca" && b.d === C.d && friend(b.o, pid)).map((b) => { const q = spot(C, b); return q && { key: b, ...q, dir: 0, t: b.n && !jammed(b) && !loading(b) && guiding(b) < channels(b) ? T.dca : T.occupee, b }; }).filter(Boolean);
  const all = [...shown.slice(0, SLOTS - Math.min(8, sites.length)), ...sites.slice(0, 8)];
  const keys = new Set(all.map((s) => s.key));
  for (const [k, i] of C.slots) if (!keys.has(k)) { C.slots.delete(k); put(C, "c" + i, 0); }
  const used = new Set(C.slots.values()); let free = 0;
  for (const s of all) {
    let i = C.slots.get(s.key);
    if (i === undefined) { while (used.has(free)) free++; i = free; used.add(i); C.slots.set(s.key, i); }
    s.i = i;
    const x = clamp(Math.round(((s.x - SX) / SR) * 64) + 64, 0, 127), y = clamp(Math.round(((s.y - SY) / SR) * 64) + 64, 0, 127);
    put(C, "c" + i, x + 128 * y + 16384 * s.dir + 262144 * s.t);
    if (s.key === C.lock) C.lockAt = 16384 + x + 128 * y;
  }
  if (!C.lock || !keys.has(C.lock)) C.lockAt = 0;
  put(C, "verrou", C.lockAt);
  C.shown = all; C.bad = list.filter(bad);
}

// ===================== CURSEUR ET CLICS =====================
function cursor(C) {
  const r = C.p.getRotation();
  // petit geste : précis ; grand geste : le curseur accélère. Le réglage est dans les options du joueur
  const dx = wrap(r.y - C.yaw), dy = r.x - C.pitch, pas = (0.24 + 0.34 * Math.min(1, Math.hypot(dx, dy) / 16)) * Math.max(0.2, opt(C.p, "souris") / 100);
  C.x = clamp(C.x + dx * pas, -HALF_W, HALF_W); C.y = clamp(C.y - dy * pas, -HALF_H, HALF_H); C.yaw = r.y; C.pitch = r.x;
  if (Math.abs(r.x) > 60) { C.pitch = 0; quiet(() => C.p.teleport(C.p.location, { rotation: { x: 0, y: r.y } })); } // la tête butait en haut et en bas : on la recentre sans bouger le curseur
  // le curseur se colle à l'écho le plus proche
  let low = 2.7; C.over = undefined;
  for (const s of C.shown ?? []) { if (s.t === T.sam) continue; const d = Math.hypot(s.x - C.x, s.y - C.y) + (s.m ? 0 : 0.8); if (d < low) { low = d; C.over = s; } }
  C.btn = ECRAN.boutons.findIndex((/** @type {any[]} */ [, x, y, w, h]) => C.x >= x - 0.3 && C.x <= x + w + 0.3 && C.y >= y - 0.3 && C.y <= y + h + 0.3) + 1;
  const x = C.over ? C.over.x : C.x, y = C.over ? C.over.y : C.y;
  put(C, "cur", clamp(Math.round((x + 32) * 16), 0, 1023) + 1024 * clamp(Math.round((y + 18) * 16), 0, 1023));
}
/** Meilleure batterie pour cette cible : à portée d'abord, puis les chances de toucher, puis la plus proche */
export function best(p, m, skip = []) {
  return mine(p).filter((b) => b.n && !jammed(b) && linkOf(b).t !== "coupee" && !skip.includes(b) && !(orders_.has(b) && orders_.get(b).m !== m)).map((b) => { const d = flat(where(m), b), out = Math.max(0, d - reachOf(b)); return { b, s: odds(b, m, Math.min(d, reachOf(b))) * 100 - out - d / 60 - (guiding(b) >= channels(b) ? 60 : 0) - (loading(b) ? 40 : 0) }; }).sort((x, y) => y.s - x.s)[0]?.b;
}
export function shootAt(p, m, n) {
  const used = [];
  for (let i = 0; i < n; i++) {
    const b = best(p, m, used.length < mine(p).length ? used : []);
    if (!b) break;
    const o = orders_.get(b); orders_.set(b, { m, n: Math.min(b.n, (o?.n ?? 0) + 1), end: system.currentTick + 700 }); used.push(b); pulse(b);
  }
  return used;
}
/** Leurre désigné : les DCA de la base ne gaspillent plus rien dessus */
const lotDe = (C) => tousForts().find((F) => F.d === C.d && friend(F.o, C.pid) && (!C.post || !C.post.lot || C.post.lot === F.id))?.id, marque = (C, m) => !!m.ignore?.has(lotDe(C));
function designer(C, m) {
  const lot = lotDe(C); if (!lot || (m.plane && m.plane !== "drone")) { own(C.p, "etabli_erreur", 0.5); return; } m.ignore ??= new Set(); if (m.ignore.has(lot)) { m.ignore.delete(lot); C.note = [(EN ? "§6No longer a decoy: your air defense can fire" : "§6Ce n'est plus un leurre : ta DCA peut tirer"), system.currentTick + 50]; own(C.p, "clic"); return; }
  m.ignore.add(lot); if (C.lock === m) C.lock = undefined; C.note = [(EN ? "§eDECOY §7: your air defense ignores it" : "§eLEURRE §7: ta DCA l'ignore"), system.currentTick + 50]; own(C.p, "menu_onglet"); if (m.faux && !m.juste) { m.juste = true; const s = jeu.b?.st[C.pid]; if (s) s.leu = (s.leu ?? 0) + 1; }
}
function fire(C, n) {
  const p = C.p, m = C.lock, say = (t, k = 60) => { C.note = [t, system.currentTick + k]; };
  if (!m) { own(p, "etabli_erreur", 0.6); say((EN ? "§6Click a target first" : "§6Clique d'abord sur une cible")); return; }
  if (!threat(p.id, C.d, m)) { own(p, "etabli_erreur", 0.6); say((EN ? "§aFriendly craft: fire refused" : "§aEngin ami : tir refusé")); return; }
  const list = shootAt(p, m, n);
  if (!list.length) { own(p, "etabli_erreur", 0.6); const all = mine(p); say(!all.length ? (EN ? "§cYou have no air defense in this dimension" : "§cTu n'as aucune DCA dans cette dimension") : all.every((b) => !b.n) ? (EN ? "§cAll your air defenses are empty" : "§cToutes tes DCA sont vides") : all.some((b) => jammed(b) || linkOf(b).t === "coupee") ? (EN ? "§cLink lost with your air defenses" : "§cLiaison coupée avec tes DCA") : (EN ? "§6All your air defenses are already busy" : "§6Toutes tes DCA sont déjà engagées")); return; }
  own(p, "menu_ok"); const b = list[0], out = flat(where(m), b) > reachOf(b);
  say((EN ? `§c§lFIRE ORDERED §r§f${list.length > 1 ? `${list.length} batteries` : b.name || `Air defense ${b.x} ${b.z}`}${out ? " §8- will launch as soon as it is in range" : ""}` : `§c§lTIR ORDONNÉ §r§f${list.length > 1 ? `${list.length} batteries` : b.name || `DCA ${b.x} ${b.z}`}${out ? " §8- partira dès l'entrée à portée" : ""}`), 50);
  if (!m.rwr2) { m.rwr2 = true; quiet(() => m.owner?.isValid && m.oid !== p.id && hud(m.owner, (EN ? `§6Your ${label(m).toLowerCase()} is being tracked by a fire-control radar` : `§6Ton ${label(m).toLowerCase()} est accroché par un radar de tir`), 50)); }
}
function click(C) {
  const p = C.p, k = C.btn ? ECRAN.boutons[C.btn - 1][0] : "";
  if (k === "feu") return fire(C, 1);
  if (k === "salve") return fire(C, 2);
  if (k === "plus" || k === "moins") { C.zoom = clamp(C.zoom + (k === "plus" ? 1 : -1), 0, 3); own(p, "zoom", 0.6); return; }
  if (k === "mode") { const l = mine(p), v = !l.some((b) => b.hold); for (const b of l) { b.hold = v; pulse(b); } save(); own(p, "detonateur"); C.note = [!l.length ? (EN ? "§6No air defense to command" : "§6Aucune DCA à commander") : v ? (EN ? "§6MANUAL §7: your air defenses only fire on your order" : "§6MANUEL §7: tes DCA ne tirent que sur ton ordre") : (EN ? "§aAUTOMATIC §7: your air defenses fire on their own" : "§aAUTOMATIQUE §7: tes DCA tirent seules"), system.currentTick + 60]; return; }
  if (k === "quitter") return closeConsole(p);
  if (k === "bilan") { closeConsole(p); system.runTimeout(() => latest(p).catch(() => { state(p).menu = 0; }), 10); return; }
  const s = C.over;
  if (s?.m) { if (C.lock === s.m) return fire(C, 1); C.lock = s.m; C.note = undefined; own(p, "verrou"); return; }
  if (s?.b) { own(p, "clic"); return; }
  if (C.lock) { C.lock = undefined; own(p, "clic"); }
}
/** Cible suivante, par urgence */
function cycle(C) { const l = (C.shown ?? []).filter((s) => s.m && s.t !== T.ami).map((s) => s.m).sort((a, b) => eta(a) - eta(b)); if (!l.length) { own(C.p, "clic", 0.5); return; } C.note = undefined; C.lock = l[(l.indexOf(C.lock) + 1) % l.length]; own(C.p, "verrou"); }

// ===================== TEXTE SOUS L'ÉCRAN =====================
function caption(C, now) {
  if (C.note && now < C.note[1]) return C.note[0];
  const m = C.lock ?? C.over?.m;
  if (m) {
    const o = C.post ?? C.p.location, w = where(m), bad = threat(C.p.id, C.d, m), b = bad && best(C.p, m), going = interceptors().filter((s) => s.m === m && !s.lure).length, pc = b ? Math.round(odds(b, m) * 100) : 0;
    const n = C.slots.get(m), ailleurs = bad && !!C.post && !hostile(C.post, m), head = `${n === undefined ? "" : `§8${n + 1}. `}${bad ? "§c" : "§a"}§l${label(m)}§r §f${Math.round(flat(w, o))} m §8| §falt. ${Math.round(w.y)} §8| §f${Math.round(len(m.vel) * 72)} km/h §8| §f${Math.max(0, Math.round(eta(m)))} s`;
    if (!bad) return head + (EN ? "\n§aFriendly craft" : "\n§aEngin ami"); if (marque(C, m)) return head + (EN ? "\n§eMarked as a decoy: your air defense ignores it §8- use: undo" : "\n§eMarqué comme leurre : ta DCA l'ignore §8- utiliser : annuler");
    if (going) return head + (EN ? `
§6${going} interceptor${going > 1 ? "s" : ""} on the way §8- attack: fire again` : `\n§6${going} intercepteur${going > 1 ? "s" : ""} en route §8- frapper : encore un tir`);
    if ([...orders_.values()].some((x) => x.m === m)) return head + (EN ? "\n§6Fire ordered, the battery is turning" : "\n§6Tir ordonné, la batterie s'oriente");
    if (!b) return head + (EN ? "\n§cNo air defense available" : "\n§cAucune DCA disponible");
    return head + (EN ? `
${ailleurs ? "§8aimed at another base §8- " : ""}§7${C.lock === m ? "Attack: fire" : "Attack: lock on"} §8- §7${b.name || "Air defense"} at ${Math.round(flat(w, b))} m, §f${m.v === 13 && !m.plane ? `${m.cracks?.size ?? 0}/3 hits` : pc + " %"}${flat(w, b) > reachOf(b) ? " §8(out of range)" : ""}${vise(C.pid, m)}${m.faux && !m.net_ ? " §8| §ethe echo flickers" : ""}` : `\n${ailleurs ? "§8vise une autre base §8- " : ""}§7${C.lock === m ? "Frapper : tirer" : "Frapper : verrouiller"} §8- §7${b.name || "DCA"} à ${Math.round(flat(w, b))} m, §f${m.v === 13 && !m.plane ? `${m.cracks?.size ?? 0}/3 touches` : pc + " %"}${flat(w, b) > reachOf(b) ? " §8(hors de portée)" : ""}${vise(C.pid, m)}${m.faux && !m.net_ ? " §8| §el'écho tremble" : ""}`);
  }
  if (C.over?.b) { const b = C.over.b; return (EN ? `§9§l${b.name || "Air defense"}§r §f${b.n}§8/${FULL.dca} §8| ${linked(b) ? "§aradar" : "§6no radar"} §8| §fguiding ${guiding(b)}/${channels(b)}${jammed(b) ? " §8| §boffline" : b.hold ? " §8| §6waiting for orders" : ""}` : `§9§l${b.name || "DCA"}§r §f${b.n}§8/${FULL.dca} §8| ${linked(b) ? "§aradar" : "§6sans radar"} §8| §fguide ${guiding(b)}/${channels(b)}${jammed(b) ? " §8| §bhors service" : b.hold ? " §8| §6attend tes ordres" : ""}`); }
  return (EN ? `${C.bad?.length ? `§cThreats: ${C.bad.length}` : "§aClear sky"} §8- §fleft-click§7: select then fire, §fjump§7: next target, §fscroll§7: scale, §fright-click§7 (item in hand): decoy, §fSneak or walk back§7: leave` : `${C.bad?.length ? `§c${C.bad.length} menace${C.bad.length > 1 ? "s" : ""}` : "§aCiel dégagé"} §8- §fclic gauche§7 : choisir puis tirer, §fsauter§7 : cible suivante, §fmolette§7 : échelle, §fclic droit§7 (objet en main) : leurre, §fMaj ou reculer§7 : quitter`);
}
function step(C, now) {
  const p = C.p;
  if (!p.isValid || p.dimension.id !== C.d || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 1) <= 0) { closeConsole(p); return; }
  if (!C.e.isValid) { closeConsole(p, (EN ? "§cConsole offline" : "§cConsole coupée")); return; }
  if (now - C.born < 5) { const r = p.getRotation(); C.yaw = r.y; C.pitch = r.x; }
  image(C, now); cursor(C);
  const down = (b) => quiet(() => p.inputInfo.getButtonState(b)) === ButtonState.Pressed, jump = down(InputButton.Jump);
  if (veutSortir(C, p, 8, true)) { closeConsole(p); return; }
  if (jump && !C.jump) cycle(C);
  const cran = quiet(() => p.selectedSlotIndex) ?? 0; if (C.cran !== undefined && cran !== C.cran) { const d = ((cran - C.cran + 13) % 9) - 4, z = clamp(C.zoom + (d < 0 ? 1 : -1), 0, 3); if (z !== C.zoom) { C.zoom = z; own(p, "zoom", 0.6); } } C.cran = cran; // molette : échelle
  C.jump = jump;
  if (C.use) { C.use = false; const m = C.over?.m ?? C.lock; if (C.btn || !m) C.press = true; else if (now >= C.next && threat(p.id, C.d, m)) { C.next = now + 6; designer(C, m); } }
  if (C.press) { C.press = false; if (now >= C.next) { C.next = now + 5; click(C); if (!open.has(p.id)) return; } }
  if (now % 40 === 20 && (Math.abs(p.location.x - C.me.x) > 1.5 || Math.abs(p.location.z - C.me.z) > 1.5)) C.me = { ...p.location };
  const alarm = (C.bad?.length ?? 0) > 0, tie = !C.post ? 2 : mine(p).some((b) => linkOf(b).t === "fibre") ? 0 : mine(p).some((b) => linkOf(b).t === "radio") ? 1 : 2;
  put(C, "etat", C.zoom + 4 * (mine(p).some((b) => b.hold) ? 1 : 0) + 8 * C.btn + 64 * (alarm ? 1 : 0) + 128 * tie);
  if ((now - C.born) % SWEEP === 0) own(p, alarm ? "bip" : "radar_bip", 0.3);
  if (now % 3 === 0) { C.text = caption(C, now); hud(p, C.text, 8); }
}
boucle(() => { const now = system.currentTick; for (const C of [...open.values()]) { try { step(C, now); } catch (e) { noter(e); closeConsole(C.p); } } }, 1);
system.run(() => { fermetures.push((p) => closeConsole(p)); });
// tant que la console est ouverte, le bras du joueur ne fait rien d'autre
world.beforeEvents.itemUse.subscribe((ev) => { const C = open.get(ev.source.id); if (C) { ev.cancel = true; C.use = true; } });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { const C = open.get(ev.player.id); if (C) { ev.cancel = true; if (ev.isFirstEvent) C.use = true; } });
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (open.has(ev.player.id)) ev.cancel = true; });
world.beforeEvents.playerLeave.subscribe(({ player }) => { const C = open.get(player.id); if (!C) return; open.delete(player.id); const e = C.e; system.run(() => quiet(() => e.remove())); });
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => { if (initialSpawn && player.getDynamicProperty("arsenal:console")) quiet(() => { player.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, true); player.setDynamicProperty("arsenal:console", undefined); }); }); // parti en pleine console : ses commandes reviennent
world.afterEvents.entityHurt.subscribe(({ hurtEntity }) => { const C = open.get(hurtEntity.id); if (C) C.note = [(EN ? "§4§lYOU ARE UNDER ATTACK §r§c- sneak: leave the console" : "§4§lTU ES ATTAQUÉ §r§c- accroupi : quitter la console"), system.currentTick + 40]; });
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === SCREEN && ![...open.values()].some((C) => C.e.id === entity.id)) entity.remove(); }), 4));
