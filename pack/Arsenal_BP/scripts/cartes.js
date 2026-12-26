import { EN, bilingue } from "./langue.js";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, quiet, own, hud, state, ask } from "./main.js";
import { flat, icon, bases } from "./missiles.js";
import { friend } from "./radar.js";
import { COUL, equipeDe, jeu } from "./equipes.js";
import { sauverForts, tousForts } from "./forts.js";
import { ravitailler, SOUTIENS, toutPret } from "./soutien.js";
import { enPanne, sante, tour } from "./etages.js";
import { occupe } from "./corps.js";
import { PLANS } from "./plans.js";
import { system } from "@minecraft/server";

// ===================== AMÉLIORATIONS AU CHOIX =====================
// Toutes les quatre minutes, chaque équipe choisit une carte sur trois. Elle dure jusqu'à la fin de la partie.
export const RYTHME = 240;
const CARTES$ = () => ([
  { k: "salve", n: (EN ? "Quick loaders" : "Chargeurs rapides"), d: (EN ? "launchers and air defense reload a third faster" : "les rampes et la DCA se rechargent un tiers plus vite"), i: "lanceur" },
  { k: "atelier", n: (EN ? "Repair teams" : "Équipes de réparation"), d: (EN ? "floors are repaired a third faster" : "les étages se réparent un tiers plus vite"), i: "outil", t: true },
  { k: "beton", n: (EN ? "Reinforced concrete" : "Béton armé"), d: (EN ? "your floors take 18% less damage" : "tes étages encaissent 18 % de mieux"), i: "module_defense", t: true },
  { k: "viseur", n: (EN ? "Refined guidance" : "Guidage affiné"), d: (EN ? "your air defense hits more often" : "ta DCA touche plus souvent"), i: "dca" },
  { k: "laser", n: (EN ? "Overcharged lasers" : "Lasers suralimentés"), d: (EN ? "anti-drone lasers recharge almost twice as fast" : "les lasers antidrones rechargent presque deux fois plus vite"), i: "ciws" },
  { k: "ogives", n: (EN ? "Reinforced warheads" : "Ogives renforcées"), d: (EN ? "your missiles hit 15% harder" : "tes missiles frappent 15 % plus fort"), i: "m_lourd" },
  { k: "rabais", n: (EN ? "Priority link" : "Liaison prioritaire"), d: (EN ? "all support comes back a quarter faster" : "tous les soutiens reviennent un quart plus vite"), i: "emetteur" },
  { k: "leurre", n: (EN ? "Polished decoys" : "Leurres soignés"), d: (EN ? "your fake missiles hardly flicker on radar anymore" : "tes faux missiles ne tremblent presque plus au radar"), i: "leurres" },
  { k: "stock", n: (EN ? "Hidden reserve" : "Réserve cachée"), d: (EN ? "right now: silos, air defense and rockets full" : "tout de suite : silos, DCA et roquettes pleins"), i: "intercepteur", f: (F) => ravitailler(F), re: true },
  { k: "prime", n: (EN ? "Reinforcements" : "Renforts"), d: (EN ? "right now: all your support is ready" : "tout de suite : tous tes soutiens sont prêts"), i: "caisson_minigun", f: (F) => toutPret(F), re: true },
]);
export let CARTES = CARTES$(); bilingue(CARTES$, () => CARTES, (v) => { CARTES = v; });
const laBase = (e) => tousForts().find((F) => F.id === e.fort);
function tirage(F) { const l = CARTES.filter((c) => (c.re || !F.carte?.[c.k]) && (!c.t || tour(F))), r = []; while (r.length < 3 && l.length) r.push(l.splice(Math.floor(Math.random() * l.length), 1)[0].k); return r; }
export function prendreCarte(F, k, qui) { const c = CARTES.find((o) => o.k === k); if (!c) return; F.main = undefined; (F.carte ??= {})[k] = 1; c.f?.(F); sauverForts(); for (const p of gens()) if (friend(F.o, p.id)) { own(p, "menu_ok"); hud(p, (EN ? `§6Upgrade: §f${c.n} §8- ${c.d}${qui ? ` (${qui})` : ""}` : `§6Amélioration : §f${c.n} §8- ${c.d}${qui ? ` (${qui})` : ""}`), 90); } }
export async function carteMenu(p, F, back) { const l = F.main; if (!l) return back?.(); const f = new ActionFormData().title((EN ? "Upgrade" : "Amélioration")).body((EN ? "§7Only one of the three, until the end of the match." : "§7Une seule des trois, jusqu'à la fin de la partie.")), C = l.map((/** @type {string} */ k) => CARTES.find((o) => o.k === k)); for (const c of C) f.button(`§l§2${c.n}§r\n§8${c.d}`, icon("arsenal:" + c.i)); f.button((EN ? "Later\n§8Command Radio in hand to come back" : "Plus tard\n§8émetteur en main pour y revenir"), "textures/ui/cancel"); const i = await ask(p, f); if (i === undefined || i >= C.length) return i === undefined ? undefined : back?.(); if (F.main === l) prendreCarte(F, l[i], jeu.b && equipeDe(p.id)?.ids.length > 1 ? p.name : ""); }
/** Une fois par seconde, pour chaque équipe */
export function tenirCartes(B, e, F) {
  if (B.opts.cartes === false) return; if (B.ecoule > 0 && B.ecoule % RYTHME === 0 && !F.main) { F.main = tirage(F); F.mainT = B.ecoule; if (e.ia) { prendreCarte(F, F.main[Math.floor(Math.random() * F.main.length)]); return; } for (const p of gens()) if (e.ids.includes(p.id)) { own(p, "etabli_ameliorer", 0.8); hud(p, (EN ? "§6§lUPGRADE §r§7choose one out of three §8- Command Radio in hand" : "§6§lAMÉLIORATION §r§7choisis-en une sur trois §8- émetteur en main"), 100); } }
  if (!F.main || e.ia) return; if (B.ecoule - F.mainT > 150) { prendreCarte(F, F.main[0], (EN ? "chosen automatically" : "choisie d'office")); return; }
  // le choix s'ouvre tout seul si le joueur est tranquille dans sa base
  if ((B.ecoule - F.mainT) % 12 !== 3) return; for (const p of gens()) { const s = /** @type {any} */ (state(p)); if (!e.ids.includes(p.id) || s.vuCarte === F.mainT || occupe(p) || s.scope || s.firing || system.currentTick < s.menu || p.dimension.id !== F.d || flat(p.location, F) > PLANS[F.t].R || p.location.y > F.y - 3) continue; const v = p.getVelocity(); if (Math.hypot(v.x, v.z) > 0.06) continue; s.vuCarte = F.mainT; carteMenu(p, F).catch(() => { state(p).menu = 0; }); return; }
}

// ===================== BILAN DU DUEL =====================
const n_ = (v) => Math.round(v ?? 0);
export function bilanTexte(B, gagnant, motif) {
  const l = B.eq.map((/** @type {any} */ e) => { const F = laBase(e), S = Object.entries(B.st).filter(([id]) => e.ids.includes(id)).map(([, s]) => s), som = (k) => S.reduce((a, s) => a + (s[k] ?? 0), 0); return (EN ? `${COUL[e.c].c}§l${COUL[e.c].n}§r ${e === gagnant ? "§6victory" : ""}
§7Base: §f${F ? Math.round((e.out ? 0 : sante(F)) * 100) : 0}%${F && tour(F) && !e.out ? `§7, floors down: §f${enPanne(F)}` : ""}
§7Interceptions: §f${n_(e.inter)}§7, best streak: §f${n_(e.best)}
§7Floors knocked out: §f${n_(e.perce)}§7, reactor hit: §f${n_(som("r") / 10)}%
§7Kills: §f${som("k")}§7, deaths: §f${som("d")}${som("pil") ? `
§7Interceptions by hand: §f${som("pil")}` : ""}${som("col") + som("ogi") ? `
§7Crates brought back: §f${som("col")}§7, warheads: §f${som("ogi")}` : ""}` : `${COUL[e.c].c}§l${COUL[e.c].n}§r ${e === gagnant ? "§6victoire" : ""}\n§7Base : §f${F ? Math.round((e.out ? 0 : sante(F)) * 100) : 0} %${F && tour(F) && !e.out ? `§7, étages en panne : §f${enPanne(F)}` : ""}\n§7Interceptions : §f${n_(e.inter)}§7, meilleure série : §f${n_(e.best)}\n§7Étages mis en panne : §f${n_(e.perce)}§7, réacteur touché : §f${n_(som("r") / 10)} %\n§7Éliminations : §f${som("k")}§7, morts : §f${som("d")}${som("pil") ? `\n§7Interceptions à la main : §f${som("pil")}` : ""}${som("col") + som("ogi") ? `\n§7Caisses rapportées : §f${som("col")}§7, ogives : §f${som("ogi")}` : ""}`); });
  const t = B.ecoule ?? 0; return (EN ? `§7${motif}, after §f${Math.floor(t / 60)} min ${t % 60} s

${l.join("\n\n")}${B.coup ? `

§6Hardest hit: §f${B.coup.qui}§7, ${B.coup.quoi}` : ""}` : `§7${motif}, après §f${Math.floor(t / 60)} min ${t % 60} s\n\n${l.join("\n\n")}${B.coup ? `\n\n§6Coup le plus dur : §f${B.coup.qui}§7, ${B.coup.quoi}` : ""}`);
}
export function bilan(B, texte, sauf) { for (const p of gens()) if (equipeDe(p.id) && p.id !== sauf) quiet(() => { ask(p, new ActionFormData().title((EN ? "Duel report" : "Bilan du duel")).body(texte).button((EN ? "Close" : "Fermer"), "textures/ui/cancel")); }); void B; }
