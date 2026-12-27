import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { grand } from "./calme.js";
import { world, system, ButtonState, EasingType, InputButton } from "@minecraft/server";
import { gens, quiet, own, hud, state, opt, add } from "./main.js";
import { flat, flying } from "./missiles.js";
import { friend } from "./radar.js";
import { discret, equipeDe, jeu } from "./equipes.js";
import { ticks } from "./trajet.js";
import { hidden } from "./hyper.js";
import { absent, descend, occupe, quitter, rentrer, suivre } from "./corps.js";
import { fortEn, tousForts } from "./forts.js";
import { etageDuJoueur, marche, nomEtage, RADAR, SERVEURS, tour, viser } from "./etages.js";
import { PLANS } from "./plans.js";
import { hostile } from "./hostile.js";
import { alim, surBatteries } from "./courant.js";
const boucle = boucles("etat");

/** Ce joueur est-il sous terre, dans sa propre base ? Les alertes de surface ne le concernent pas */
export const terre = (p) => { const F = fortEn(p.dimension.id, p.location); return !!F && friend(F.o, p.id) && p.location.y < F.y - 3; };
// ===================== NIVEAUX D'ALERTE =====================
/** 0 calme, 1 veille (quelque chose vient), 2 attaque, 3 plus de courant */
export function niveau(F, L, now) {
  const e = tour(F) && F.et ? F.et.reduce((/** @type {number} */ s, /** @type {any} */ x) => s + x.h, 0) : 0; if (F.hp < (L.vuPv ?? F.hp) - 3 || e < (L.vuEt ?? e) - 3 || (L.in ?? []).some((/** @type {any} */ m) => m.plane || ticks(m) < 200)) L.chaud = now + 170; L.vuPv = F.hp; L.vuEt = e;
  if (!alim(F, "lum") || surBatteries(F) || now < (L.noir ?? 0)) return 3; const d = L.dc ?? 5; return d <= 1 || F.evac || F.fus ? 2 : d <= 3 ? 1 : 0;
}
/** Missiles ennemis en route vers cette base */
export const contre = (F) => flying.filter((m) => !m.plane && !m.rocket && m.phase !== "crash" && m.dim.id === F.d && hostile(F, m) && flat(m.to, F) < PLANS[F.t].R + 8);

// ===================== POINT D'IMPACT ET COMPTE À REBOURS =====================
/** Étage qu'un missile va toucher, si les serveurs et le radar le calculent encore ; -1 sinon */
export function prevu(F, m) { if (!tour(F) || (m.blank && !m.faux) || !marche(F, SERVEURS) || !marche(F, RADAR) || hidden(m)) return -1; return (m.cible ??= viser(F, m)); }
/** Texte pour la console : ce que vise l'engin suivi */
export function vise(pid, m) { const F = tousForts().find((o) => o.d === m.dim.id && friend(o.o, pid) && flat(m.to, o) < PLANS[o.t].R + 8); if (!F) return ""; const i = prevu(F, m); return i < 0 ? "" : (EN ? ` §8| §6aiming at floor ${i + 1}, ${nomEtage(F, i).toLowerCase()}` : ` §8| §6vise l'étage ${i + 1}, ${nomEtage(F, i).toLowerCase()}`); }
boucle(() => {
  if (!flying.length) return;
  for (const F of tousForts()) {
    if (!F.ok || !jeu.b) continue; const l = contre(F).filter((m) => !m.far && !hidden(m) && !m.warhead).map((m) => ({ m, s: Math.ceil(ticks(m) / 20) })).sort((a, b) => a.s - b.s)[0]; if (!l || l.s > 5 || l.s < 1 || l.m.dit === l.s) continue; l.m.dit = l.s; const i = prevu(F, l.m);
    for (const p of gens()) { if (p.dimension.id !== F.d || !friend(F.o, p.id) || flat(p.location, F) > PLANS[F.t].R + 30) continue; own(p, "bip", 0.5, 0.9 + (5 - l.s) * 0.14); if (/** @type {any} */ (state(p)).scope || occupe(p)) continue; quiet(() => grand(p, " ", { subtitle: (EN ? `§c§lIMPACT IN ${l.s}${i < 0 ? "" : `§r §7floor ${i + 1}, ${nomEtage(F, i).toLowerCase()}`}` : `§c§lIMPACT DANS ${l.s}${i < 0 ? "" : `§r §7étage ${i + 1}, ${nomEtage(F, i).toLowerCase()}`}`), fadeInDuration: 0, stayDuration: 22, fadeOutDuration: 4 })); }
  }
}, 2);

// ===================== CHIFFRES DE COMBAT =====================
const stats = (p) => { const B = jeu.b; if (!B) return undefined; const s = (B.st[p.id] ??= { n: p.name, k: 0, d: 0, r: 0, c: 0, t: 0 }); return s; };
/** Ajoute à une statistique du joueur */
export function compte(p, k, n = 1) { const s = p && stats(p); if (s) s[k] = (s[k] ?? 0) + n; return s; }
/** Une interception de l'équipe de o : la série en cours */
export function serie(o, qui, gain) {
  const B = jeu.b, e = B && equipeDe(o); if (!e) return; const now = system.currentTick; e.serie = now - (e.serieT ?? -999) < 240 ? (e.serie ?? 0) + 1 : 1; e.serieT = now; e.inter = (e.inter ?? 0) + 1; if ((e.best ?? 0) < e.serie) e.best = e.serie; if (qui) compte(qui, "i");
  for (const p of gens()) if (e.ids.includes(p.id) && !occupe(p)) hud(p, (EN ? `§a+1 interception${e.serie > 1 ? ` §8| §fstreak ${e.serie}` : ""}` : `§a+1 interception${e.serie > 1 ? ` §8| §fsérie ${e.serie}` : ""}`), 30);
}
/** Retient le coup le plus dur de la partie */
export function coup(p, n, quoi) { const B = jeu.b; if (!B || !p) return; if (n > (B.coup?.n ?? 0)) B.coup = { n: Math.round(n), quoi, qui: p.name ?? p }; }

// ===================== PLAN CAMÉRA SUR LES GROS COUPS =====================
/** @type {Map<string, any>} */
const plans = new Map();
/** Deux secondes de vue extérieure pour le tireur, s'il est tranquille dans sa base */
export function gros(p, F, at) {
  if (!p?.isValid || plans.has(p.id) || !opt(p, "plans") || p.dimension.id !== F.d) return; const s = /** @type {any} */ (state(p)), now = system.currentTick, chez = fortEn(p.dimension.id, p.location);
  if (occupe(p) || absent(p) || s.scope || s.firing || now < s.menu || now < (s.grosT ?? 0) || !chez || !friend(chez.o, p.id) || p.location.y > chez.y - 3 || Math.hypot(p.getVelocity().x, p.getVelocity().z) > 0.05) return;
  if (tour(chez) && etageDuJoueur(chez, p) < 0) return; s.grosT = now + 300; if (!quitter(p)) return; s.menu = now + 100000;
  const a = Math.random() * 6.283, c = { x: at.x, y: F.y + 4, z: at.z }; plans.set(p.id, { p, c, a, t: now }); quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.1, holdTime: 0.25, fadeOutTime: 0.25 } }));
}
boucle(() => {
  const now = system.currentTick;
  for (const [id, V] of plans) {
    const t = now - V.t, p = V.p; if (!p.isValid) { plans.delete(id); continue; }
    if (t > 62 || (t > 8 && (descend(p) || quiet(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed))) { plans.delete(id); quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0, blue: 0 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.25, fadeOutTime: 0.3 } })); quiet(() => p.camera.clear()); rentrer(p); state(p).menu = now + 6; continue; }
    const r = 46 - t * 0.12, a = V.a + t * 0.004, at = add(V.c, { x: Math.cos(a) * r, y: 20, z: Math.sin(a) * r }); suivre(p, at, 5);
    quiet(() => p.camera.setCamera("minecraft:free", { location: at, facingLocation: V.c, easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } })); if (t === 8) hud(p, (EN ? "§aDirect hit §8- sneak or jump: skip" : "§aCoup au but §8- accroupi ou saut : passer"), 50);
  }
}, 1);
