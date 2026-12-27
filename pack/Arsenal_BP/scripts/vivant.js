import { boucles, noter } from "./erreurs.js";
import { world, system } from "@minecraft/server";
import { gens, quiet, visee } from "./main.js";
import { POSES } from "./poses.js";
const boucle = boucles("vivant");

// ===================== POSES ENVOYÉES PAR LE SERVEUR =====================
// Le jeu ne sait pas garder une valeur d'une image à l'autre de façon sûre : les tourelles restaient à plat et les tubes couchés.
// Tout mouvement qui dépend du passé est donc calculé ici, vingt fois par seconde, et envoyé tout fait.
const LOIN = 140, PRES = 56;
/** @type {Map<string, any>} */
const suivis = new Map();
POSES["arsenal:camp_mat"] ??= POSES["arsenal:mat_brouilleur"]; POSES["arsenal:camp_radar"] ??= POSES["arsenal:antenne"]; // les mêmes modèles, mais destructibles, pour la campagne
const TYPES = new Set(Object.keys(POSES));
/** Une valeur de cet objet vient de changer : son mouvement se calcule tout de suite. Un objet prévenu ainsi n'est plus relu qu'une fois par seconde au repos */
export function reveil(e) { const s = suivis.get(e?.id); if (s) { s.calme = 0; s.r = 20; s.lu = false; } }
function suivre(e, neuf) {
  if (!e?.isValid || !TYPES.has(e.typeId) || suivis.has(e.id)) return;
  suivis.set(e.id, { e, id: e.id, K: POSES[e.typeId], P: {}, V: {}, d: {}, n: neuf ? 0 : 400, calme: 0, pose: neuf, loin: false, k: suivis.size % 20, r: 4 });
}
function lire(s) { for (const p of s.K.p) s.P[p] = Number(s.e.getProperty("arsenal:" + p)); }
/** Une image de calcul ; renvoie vrai si quelque chose a bougé */
function envoyer(s) {
  let bouge = false;
  for (const v of s.K.v) { let x = s.V[v]; if (typeof x === "boolean") x = x ? 1 : 0; if (!Number.isFinite(x)) { x = 0; if (s.V[v] !== undefined) s.V[v] = undefined; } x = Math.round(x * 1000) / 1000; if (s.d[v] === undefined || Math.abs(s.d[v] - x) > 0.004) { s.d[v] = x; s.e.setProperty("arsenal:p_" + v, Math.max(-99999, Math.min(99999, x))); bouge = true; } }
  return bouge;
}
/** Un objet que l'on retrouve : il reprend directement sa pose finale, sans rejouer ses mouvements */
function caler(s) { lire(s); s.V = {}; for (let i = 0; i < 90; i++) s.K.f(s.P, s.V, 14 + i * 0.05, 0.05); s.d = {}; envoyer(s); s.pose = true; }
export function vivre(s, now) {
  const K = s.K; s.n++;
  if (K.rx && !visee(s.id)) { const x = Math.round(Math.max(-90, Math.min(90, s.e.getRotation().x)) * 10) / 10; if (s.rx !== x) { s.rx = x; s.e.setProperty("arsenal:pitch", x); } }
  if (!K.v.length) return;
  if (!s.pose) caler(s);
  if (s.calme > 30 && (now + s.k) % s.r) return; // au repos, on ne regarde que de temps en temps
  if (s.r < 20 || !s.lu || (now + s.k) % 20 === 0) { lire(s); s.lu = true; } // prévenu de chaque changement : inutile de relire entre-temps
  let change = false; for (const p of K.p) if (s.P[p] !== s["q_" + p]) { s["q_" + p] = s.P[p]; change = true; }
  const pas = s.calme > 30 && !change ? s.r : 1; for (let i = 0; i < pas; i++) K.f(s.P, s.V, (s.n - pas + i + 1) * 0.05, 0.05);
  s.calme = envoyer(s) || change ? 0 : s.calme + pas;
}
world.afterEvents.entitySpawn.subscribe(({ entity }) => quiet(() => suivre(entity, true)));
world.afterEvents.entityLoad.subscribe(({ entity }) => quiet(() => suivre(entity, false)));
boucle(() => {
  const now = system.currentTick;
  if (now % 100 === 1) for (const d of new Set(gens().map((p) => p.dimension))) for (const e of quiet(() => d.getEntities({ families: ["arsenal"] })) ?? []) quiet(() => suivre(e, false));
  if (now % 10 === 0) { const l = gens().map((p) => ({ d: p.dimension.id, l: p.location })); for (const s of suivis.values()) quiet(() => { const a = s.e.location, d = s.e.dimension.id; let m = 1e9; for (const p of l) if (p.d === d) m = Math.min(m, Math.hypot(a.x - p.l.x, a.y - p.l.y, a.z - p.l.z)); const loin = m > LOIN; if (s.loin && !loin) s.pose = false; s.loin = loin; s.moitie = m > PRES; }); }
  for (const s of suivis.values()) {
    if (now % 20 === s.k && !s.e.isValid) { suivis.delete(s.id); continue; }
    if (!s.K.rx) { if (s.loin) continue; if (s.calme > 30 && s.pose && (now + s.k) % s.r) { s.n++; continue; } } // personne ne le voit, ou rien ne bouge
    try { vivre(s, now); } catch (e) { noter(e); if (!quiet(() => s.e.isValid)) suivis.delete(s.id); }
  }
}, 1);
export const nombre = () => suivis.size;
