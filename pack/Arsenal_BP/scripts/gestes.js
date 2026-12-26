import { system } from "@minecraft/server";
import { held, hud, own, quiet, rnd } from "./main.js";
import { bases, flat, flying, jammed, save as saveBases } from "./missiles.js";
import { sendSwarm } from "./radar.js";
import { avancer, etages, nomEtage, sante } from "./etages.js";
import { appeler } from "./soutien.js";
import { lancerAssaut, salveMulti } from "./assaut.js";
import { avance } from "./troupes.js";
import { vrai } from "./calme.js";

// ===================== LES GESTES =====================
// Ce que l'émetteur propose pendant une mission : un bouton, une action, une réponse. Et les lignes que le bandeau du haut en tire.
export const OUTIL = "arsenal:outil";
const DUREE = [700, 1200, 1800];
/** Une réponse courte à un geste du joueur */
export const repond = (p, t, bien = true) => vrai(() => { own(p, bien ? "menu_ok" : "etabli_erreur", 0.7); hud(p, t, 70); });
export const pretes = (F) => bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !b.faux && !jammed(b)).length;
/** Un de nos tirs est-il en route vers ce point ? */
export const enRoute = (X, w, r = 30) => flying.some((m) => m.phase !== "crash" && !m.cam && m.to && X.B.eq[0].ids.includes(m.oid) && flat(m.to, w) < r) || bases.some((b) => b.lot === X.F.id && b.k === "lm" && b.busy);
export function tirer(X, p, T, n = 2) {
  const w = avance(T, 11), [k, s] = salveMulti(p, X.F, [w], n); if (!k) { repond(p, "§6Tes silos rechargent, réessaie dans quelques secondes", false); return; } repond(p, `§a${k} missile${k > 1 ? "s" : ""} en route : impact dans ${s} s`);
}
export function attaquer(X, p, G, et = -1, n = 6) { if (!pretes(X.F)) { repond(p, "§6Tes silos rechargent, réessaie dans quelques secondes", false); return; } const [k, s] = lancerAssaut(p, X.F, G, { etage: et, tra: 1, n, roq: et < 0, leurres: true }); repond(p, k ? `§a${k} missile${k > 1 ? "s" : ""} en route : impact dans ${s} s` : "§6Rien n'est prêt à tirer", !!k); }
/** Des drones sur un ou plusieurs points */
export function nuee(X, p, l, n) {
  const J = X.J, now = X.B.ecoule; if (now < (J.nueeT ?? 0)) { repond(p, `§6Drones prêts dans ${J.nueeT - now} s`, false); return; } J.nueeT = now + 25; for (const w of l) quiet(() => sendSwarm(p, /** @type {any} */ ({ cx: Math.round(w.x), cy: undefined, cz: Math.round(w.z), exact: true }), /** @type {any} */ ({ v: 1 }), n)); repond(p, `§a${l.length * n} drones en route`);
}
export function bouclier(X, p) { const e = appeler(X.F, "bouclier", p); repond(p, e ? "§6" + e : "§aBouclier levé", !e); }
/** Le Patient croit à une faute : DCA muette douze secondes, bouclier levé */
export function piege(X, p) {
  const J = X.J, now = X.B.ecoule; if (now < (J.piegeT ?? 0)) { repond(p, `§6Attends encore ${J.piegeT - now} s : il se méfie`, false); return; } const e = appeler(X.F, "bouclier", p); if (e) { repond(p, "§6" + e, false); return; } J.piegeT = now + 60;
  const l = bases.filter((b) => b.lot === X.F.id && b.k === "dca"); for (const b of l) b.hold = true; saveBases(); repond(p, "§aDCA muette, bouclier levé : laisse-le tirer"); system.runTimeout(() => { for (const b of l) b.hold = false; saveBases(); }, 240);
}
/** Le joueur a-t-il l'outil en main ? */
export const outille = (p) => held(p)?.typeId === OUTIL;
/** Met un objet dans la main, en l'échangeant avec ce qui s'y trouve */
export function enMain(p, id) { quiet(() => { const c = p.getComponent("minecraft:inventory").container, i = p.selectedSlotIndex; if (c.getItem(i)?.typeId === id) return; for (let k = 0; k < c.size; k++) if (c.getItem(k)?.typeId === id) { if (k < 9) p.selectedSlotIndex = k; else c.swapItems(k, i, c); return; } }); }
const casse = (F, i) => !!etages(F)[i].p || (F.sab?.[i] ?? 0) > Date.now();
export const avancement = (F, i) => { const e = etages(F)[i]; return e.p ? Math.min(0.99, (e.r ?? 0) / DUREE[i >> 2]) : e.h / 100; };
export const vueReparer = (F, i, p) => ({ l: outille(p) ? `Répare : clique sur l'équipement (${nomEtage(F, i).toLowerCase()})` : "Prends l'outil de réparation dans ta main", c: { et: i }, k: avancement(F, i) });
/** L'étage à réparer soi-même : courant, radar, rampes ou munitions. L'équipage s'occupe seul du reste, en une minute */
export function urgence(F) { return [6, 2, 1, 5].find((i) => casse(F, i)); }
export function equipageSeul(X) { const F = X.F; if (F) for (const i of [0, 3, 4, 7, 8, 9, 10]) if (casse(F, i)) { if (F.sab?.[i]) F.sab[i] = 0; quiet(() => avancer(F, i, DUREE[i >> 2] / 45)); break; } }
/** L'équipe de réparation : on la demande depuis l'émetteur, elle remet un étage en marche en une douzaine de secondes */
export const equipePrete = (X) => X.B.ecoule >= (X.J.repT ?? 0);
export function faireReparer(X, p) {
  const F = X.F, now = X.B.ecoule, i = urgence(F) ?? etages(F).reduce((/** @type {any} */ k, /** @type {any} */ e, /** @type {number} */ n) => (n < 11 && e.h < 85 && (k === undefined || e.h < etages(F)[k].h) ? n : k), undefined);
  if (now < (X.J.repT ?? 0)) { repond(p, `§6L'équipe revient dans ${X.J.repT - now} s`, false); return; } if (i === undefined) { repond(p, "§aRien à réparer"); return; }
  X.J.repT = now + 30; repond(p, `§aL'équipe part à l'étage ${i + 1} : ${nomEtage(F, i).toLowerCase()}`); let r = 0;
  if (F.sab?.[i]) F.sab[i] = 0; const id = system.runInterval(() => { r++; const e = etages(F)[i]; if (!e || r > 48 || X.B.phase !== "combat" || (!e.p && e.h >= 99)) return system.clearRun(id); quiet(() => avancer(F, i, DUREE[i >> 2] / 46)); }, 5);
}
/** Réparer : par l'équipe si elle est libre, sinon de ses mains */
export const vueSoin = (X, p, i) => (equipePrete(X) && !outille(p) ? { l: "Émetteur en main : « Faire réparer »", k: avancement(X.F, i) } : vueReparer(X.F, i, p));
export const actReparer = (X, p) => { const i = urgence(X.F), w = (X.J.repT ?? 0) - X.B.ecoule; return ["Faire réparer", w > 0 ? `l'équipe revient dans ${w} s` : i === undefined ? "aucun étage en panne" : `étage ${i + 1}, ${nomEtage(X.F, i).toLowerCase()}`, "outil", () => faireReparer(X, p)]; };
/** La ligne d'un duel contre une base : tirer si c'est le moment, sinon réparer, sinon attendre */
export function vueDuel(X, p, e, G, o = {}) {
  const now = X.B.ecoule, brute = (e.style ?? e.chef) === "brute" && !o.libre, k = sante(G), n = pretes(X.F), i = urgence(X.F), base = o.nom ?? "Attaquer sa base";
  if (enRoute(X, G, 26) && !(e.fen && n >= 3) && i === undefined) return { l: "Tes missiles sont en route", k };
  if (e.fen && n) return { l: `Sans défense ${Math.max(0, e.fen - now)} s : « ${base} »`, k: Math.max(0, e.fen - now) / 25, or: 1 };
  if (i !== undefined) return vueSoin(X, p, i);
  if (brute && (e.salv || (e.cyT ?? 1e9) - now <= 7)) return { l: "Sa grosse salve arrive : tiens bon", k };
  if (n >= 4) return { l: brute ? "Garde tes missiles : frappe juste après sa salve" : o.l ?? `Émetteur en main : « ${base} »`, k }; return { l: "Tes silos rechargent, encore un instant", k: n / 6 };
}
export const actDuel = (X, p, G, nom = "Attaquer sa base") => [[nom, pretes(X.F) ? `${pretes(X.F)} missiles prêts` : "tes silos rechargent", "m_lourd", () => attaquer(X, p, G)], ["Envoyer des drones", "ils occupent sa défense", "nuee_drones", () => nuee(X, p, [{ x: G.x + rnd(6), z: G.z + rnd(6) }], 12)], actReparer(X, p), ["Lever le bouclier", "à garder pour ses grosses salves", "emetteur", () => bouclier(X, p)]];

