import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "./ecrans.js";
import { gens, quiet, fx, sound, own, hud, ask, live, rnd, report, monde } from "./main.js";
import { flat, flying, icon } from "./missiles.js";
import { friend } from "./radar.js";
import { camp, local, pt, sauverForts, tousForts, vie } from "./forts.js";
import { avancer, COURANT, etages, forme, grille, marche, nomEtage, RADAR, RAMPES, SALLE, SERVEURS, tour } from "./etages.js";
import { absent } from "./corps.js";
import { PLANS } from "./plans.js";
import { jeu, treve } from "./equipes.js";
import { hostile, intrusDe } from "./hostile.js";
const boucle = boucles("equipage");

// ===================== ÉQUIPAGE =====================
// Trois hommes par grande base. Chacun tient un poste ; ils meurent, et reviennent au bout d'une minute.
const METIERS$ = () => ([{ n: (EN ? "Launchers" : "Rampes"), d: (EN ? "reloads missiles and air defense faster" : "recharge plus vite les missiles et la DCA"), i: "lanceur" }, { n: (EN ? "Repair" : "Réparation"), d: (EN ? "goes and repairs damaged floors by himself" : "va réparer seul les étages abîmés"), i: "outil" }, { n: "Radar", d: (EN ? "spots some of the decoys, more accurate air defense" : "repère une partie des leurres, DCA plus précise"), i: "radar" }, { n: (EN ? "Guard" : "Garde"), d: (EN ? "shoots intruders inside the base" : "tire sur les intrus dans la base"), i: "fusil_assaut" }, { n: (EN ? "Technician" : "Informaticien"), d: (EN ? "spots and cleans viruses twice as fast" : "repère et nettoie les virus deux fois plus vite"), i: "tablette" }]);
export let METIERS = METIERS$(); bilingue(METIERS$, () => METIERS, (v) => { METIERS = v; });
const NOMS = ["Morel", "Lenoir", "Vasseur", "Colin", "Roche", "Perrin", "Garnier", "Blanc"], PV = 24, RETOUR = 60000;
/** Membres de l'équipage, créés avec la base */
export const equipage = (F) => (F.eqp ??= [0, 1, 2].map((m) => ({ m, n: NOMS[Math.floor(Math.random() * NOMS.length)], pv: PV, mort: 0 })));
/** Combien d'hommes vivants à ce poste */
export const poste = (F, m) => (tour(F) && F.eqp ? F.eqp.filter((/** @type {any} */ o) => o.m === m && !o.mort).length : 0);
/** @type {Map<string, Map<number, number[][]>>} */
const libres = new Map(), cle = (x, y, z) => x + 32 + (z + 32) * 64 + (y + 100) * 4096;
/** Cases où l'on peut marcher, autour de l'équipement d'un étage */
function cases(F, i) {
  let P = libres.get(F.t); if (!P) libres.set(F.t, (P = new Map())); let l = P.get(i); if (l) return l; l = []; const g = grille(F), E = PLANS[F.t].et[i], y = E.b[1], ok = (x, z) => { const s = g.get(cle(x, y - 1, z)), a = g.get(cle(x, y, z)), b = g.get(cle(x, y + 1, z)); return s !== undefined && s !== "A" && (a === "A" || a === undefined) && (b === "A" || b === undefined); };
  for (let x = E.o[0] - 6; x <= E.o[0] + 6; x++) for (let z = E.o[2] - 6; z <= E.o[2] + 6; z++) if (x > E.x0 + 1 && x < 15 && Math.abs(z) < 9 && ok(x, z) && Math.hypot(x - E.o[0], z - E.o[2]) > 1.4) l.push([x, z]); P.set(i, l); return l;
}
const droit = (F, i, a, b) => { const l = cases(F, i), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let k = 0; k <= n; k++) { const x = Math.round(a[0] + ((b[0] - a[0]) * k) / (n || 1)), z = Math.round(a[1] + ((b[1] - a[1]) * k) / (n || 1)); if (!l.some((q) => q[0] === x && q[1] === z)) return false; } return true; };
/** Étage où cet homme doit aller */
function mission(F, M, L) {
  if (M.m === 1) { const E = etages(F); let k = -1, pire = 99.5; E.forEach((_, i) => { const v = forme(F, i); if (i < 11 && v < pire) { pire = v; k = i; } }); return k < 0 ? SALLE : k; }
  if (M.m === 3) { if (L.cible?.isValid) { const q = local(F, L.cible.location), k = PLANS[F.t].et.findIndex((/** @type {any} */ e) => Math.abs(q.y - e.b[1]) < 4); if (k >= 0) return k; } return SALLE; } return [RAMPES, SALLE, RADAR, SALLE, SERVEURS][M.m];
}
/** Tous les deux ticks pour la marche, toutes les secondes pour le travail */
export function vivreEquipage(F, L, now) {
  const dim = monde(F.d), T = Date.now(), Q = (L.hommes ??= []), P = PLANS[F.t], pres = gens().some((p) => p.dimension.id === F.d && flat(p.location, F) < 46);
  if (now % 20 === 0) L.cible = gens().find((p) => p.dimension.id === F.d && !absent(p) && intrusDe(F.o, p) && flat(p.location, F) < P.R && p.location.y < F.y - 3);
  equipage(F).forEach((/** @type {any} */ M, /** @type {number} */ k) => {
    const H = (Q[k] ??= { i: -1, x: 0, z: 0, t: 0 }); if (M.mort) { if (H.e) { if (now > H.fin) { live.delete(H.e.id); quiet(() => H.e.remove()); H.e = undefined; } } if (T > M.mort) { M.mort = 0; M.pv = PV; H.i = -1; for (const p of gens()) if (friend(F.o, p.id)) hud(p, (EN ? `§a${M.n} is back §8- ${METIERS[M.m].n.toLowerCase()}` : `§a${M.n} est de retour §8- ${METIERS[M.m].n.toLowerCase()}`), 50); } return; }
    if (now % 20 === 0) travailler(F, M, H, L, dim); if (!pres) { if (H.e) { live.delete(H.e.id); quiet(() => H.e.remove()); H.e = undefined; } return; }
    const but = now % 20 === 0 || H.i < 0 ? mission(F, M, L) : H.but; H.but = but; const l = cases(F, but), y = P.et[but].b[1];
    if (H.i !== but) { if (H.i >= 0 && now < (H.tp ?? 0)) return; const b = P.et[but].b, q = l.length ? l.reduce((a, c) => (Math.hypot(c[0] - b[0], c[1] - b[2]) < Math.hypot(a[0] - b[0], a[1] - b[2]) ? c : a)) : [P.et[but].o[0] + 2, P.et[but].o[2]]; if (H.i >= 0 && marche(F, COURANT)) { sound(dim, "monte_charge", pt(F, H.x, P.et[H.i].b[1], H.z), 0.7, 1.25); sound(dim, "monte_charge", pt(F, q[0], y, q[1]), 0.7, 1.35); } H.i = but; H.x = q[0]; H.z = q[1]; H.va = undefined; H.tp = now + 120; }
    if (!H.e?.isValid) { const w = pt(F, H.x, y, H.z); H.e = quiet(() => dim.spawnEntity("arsenal:equipier", w)); if (!H.e) return; live.add(H.e.id); H.s = {}; quiet(() => { H.e.nameTag = `§f${M.n} §8${METIERS[M.m].n.toLowerCase()}`; H.e.setProperty("arsenal:equipe", camp(F)); }); H.F = F.id; H.k = k; H.nom = M.m; } if (H.nom !== M.m) { H.nom = M.m; quiet(() => { H.e.nameTag = `§f${M.n} §8${METIERS[M.m].n.toLowerCase()}`; }); }
    const pose = (n, v) => { if (H.s[n] !== v) { H.s[n] = v; quiet(() => H.e.setProperty("arsenal:" + n, v)); } }; if (!H.va && now > H.t) { const o = P.et[but].o, c = l.length ? l[Math.floor(Math.random() * l.length)] : undefined; if (c && droit(F, but, [Math.round(H.x), Math.round(H.z)], c)) H.va = c; H.t = now + 60 + Math.random() * 120; void o; }
    let cap; if (H.va) { const dx = H.va[0] - H.x, dz = H.va[1] - H.z, d = Math.hypot(dx, dz); if (d < 0.25) { H.va = undefined; H.t = now + 80 + Math.random() * 160; } else { const s = Math.min(d, 0.2); H.x += (dx / d) * s; H.z += (dz / d) * s; cap = [H.x + dx, H.z + dz]; } } pose("marche", H.va ? 1 : 0); pose("travail", H.va ? 0 : 1); if (!H.va) { const o = P.et[but].o; cap = L.cible?.isValid && M.m === 3 ? [local(F, L.cible.location).x, local(F, L.cible.location).z] : [o[0], o[2]]; }
    const w = pt(F, H.x, y, H.z), f = cap && pt(F, cap[0], y, cap[1]), ici = `${w.x} ${w.y} ${w.z} ${f?.x} ${f?.z}`; if (H.ici === ici && H.ie === H.e && now % 20) return; H.ici = ici; H.ie = H.e; quiet(() => H.e.teleport(w, f ? { rotation: { x: 0, y: (Math.atan2(-(f.x - w.x), f.z - w.z) * 180) / Math.PI } } : undefined));
  });
}
function travailler(F, M, H, L, dim) {
  if (M.m === 2 && jeu.b && marche(F, RADAR)) for (const m of flying) { // chacun donne son avis une fois sur chaque faux missile
    if (!m.faux || m.phase === "crash" || m.dim.id !== F.d || !hostile(F, m) || m.ignore?.has(F.id) || flat(m.pos, F) > 420) continue; const k = F.id + M.n; if (m.avis?.has(k)) continue; (m.avis ??= new Set()).add(k); if (Math.random() > (m.net_ ? 0.16 : 0.35)) continue;
    (m.ignore ??= new Set()).add(F.id); for (const p of gens()) if (friend(F.o, p.id)) { own(p, "menu_onglet", 0.4); hud(p, (EN ? `§e${M.n} recognized a decoy §8- the air defense ignores it` : `§e${M.n} a reconnu un leurre §8- la DCA l'ignore`), 40); }
  }
  if (M.m === 1 && H.i >= 0) { const e = etages(F)[H.i]; if (H.i < 11 && (e.p || forme(F, H.i) < 99.9)) { avancer(F, H.i, e.p ? 3.5 : 2); if (H.e?.isValid && Math.random() < 0.7) { fx(dim, "etincelles", pt(F, H.x, PLANS[F.t].et[H.i].b[1] + 1.1, H.z), { direction: { x: rnd(1), y: 0.6, z: rnd(1) } }); sound(dim, "etabli_visser", pt(F, H.x, PLANS[F.t].et[H.i].b[1] + 1, H.z), 0.7); } } }
  if (M.m === 3 && L.cible?.isValid && H.e?.isValid && !treve()) { const a = { x: H.e.location.x, y: H.e.location.y + 1.45, z: H.e.location.z }, b = { x: L.cible.location.x, y: L.cible.location.y + 1.1, z: L.cible.location.z }, d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), u = { x: (b.x - a.x) / d, y: (b.y - a.y) / d, z: (b.z - a.z) / d }; if (d < 22 && !quiet(() => rayBloc(dim, a, u, { maxDistance: d - 0.6, includePassableBlocks: false }))) for (let k = 0; k < 4; k++) system.runTimeout(() => { fx(dim, "tracante", a, { direction: u, vitesse: 150, duree: d / 150 }); report(dim, a, "smg", "smg_loin", 0.6, 60); if (Math.random() < 0.55) quiet(() => L.cible.applyDamage(3)); }, k * 3); }
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId !== "arsenal:equipier") return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const p = /** @type {any} */ (damageSource?.damagingEntity);
  for (const F of tousForts()) { const L = vie(F), k = L?.hommes?.findIndex((/** @type {any} */ h) => h.e?.id === e.id) ?? -1; if (k < 0) continue; const M = F.eqp[k], H = L.hommes[k]; if (M.mort || (p && friend(F.o, p.id))) return; M.pv -= damage; if (M.pv > 0) return; M.mort = Date.now() + RETOUR; H.fin = system.currentTick + 60; quiet(() => { e.setProperty("arsenal:mort", 1); e.nameTag = ""; });
    for (const q of gens()) if (friend(F.o, q.id)) { own(q, "alerte_critique", 0.6); hud(q, (EN ? `§c${M.n} is down §8- floor ${H.i + 1}, ${nomEtage(F, Math.max(0, H.i)).toLowerCase()}, back in one minute` : `§c${M.n} est tombé §8- étage ${H.i + 1}, ${nomEtage(F, Math.max(0, H.i)).toLowerCase()}, retour dans une minute`), 80); } if (p?.typeId === "minecraft:player") { hud(p, (EN ? `§aEnemy crewman eliminated §8- ${METIERS[M.m].n.toLowerCase()}` : `§aÉquipier ennemi éliminé §8- ${METIERS[M.m].n.toLowerCase()}`), 50); own(p, "elimine", 0.8);  } return; }
});
export async function equipageMenu(p, F, back) {
  const l = equipage(F), f = new ActionFormData().title((EN ? "Crew" : "Équipage")).body((EN ? "§7Three men work in your base. Tap a name to give him another post." : "§7Trois hommes travaillent dans ta base. Touche un nom pour lui donner un autre poste.")); l.forEach((/** @type {any} */ M) => f.button((EN ? `§l${M.n}§r : ${M.mort ? `§4down, ${Math.ceil((M.mort - Date.now()) / 1000)} s` : `§2${METIERS[M.m].n}`}\n§8${METIERS[M.m].d}` : `§l${M.n}§r : ${M.mort ? `§4à terre, ${Math.ceil((M.mort - Date.now()) / 1000)} s` : `§2${METIERS[M.m].n}`}\n§8${METIERS[M.m].d}`), icon("arsenal:" + METIERS[M.m].i))); f.button(back ? (EN ? "Back" : "Retour") : (EN ? "Close" : "Fermer"), "textures/ui/arrow_left");
  const i = await ask(p, f); if (i === undefined) return; if (i >= l.length) return back?.(); l[i].m = (l[i].m + 1) % METIERS.length; sauverForts(); own(p, "menu_onglet"); return equipageMenu(p, F, back);
}
/** Avant un repli ou la fin : ils quittent la base */
export function congedier(F) { const L = vie(F); for (const H of L?.hommes ?? []) if (H.e) { live.delete(H.e.id); quiet(() => H.e.remove()); H.e = undefined; } }
boucle(() => { const now = system.currentTick; for (const F of tousForts()) { if (!F.ok || F.puits || !tour(F) || F.hp <= 0) { if (F.puits) congedier(F); continue; } const L = vie(F); if (L?.la) quiet(() => vivreEquipage(F, L, now)); } }, 2);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === "arsenal:equipier" && !live.has(entity.id)) entity.remove(); }), 6));
