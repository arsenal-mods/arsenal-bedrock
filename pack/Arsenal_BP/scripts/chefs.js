import { calme, vrai } from "./calme.js";
import { garnison as garde_ } from "./prise.js";
import { system } from "@minecraft/server";
import { gens, hud, monde, own, quiet, rnd } from "./main.js";
import { bases, flying, jammed } from "./missiles.js";
import { friend, sendPlane } from "./radar.js";
import { equipeDe, jeu, treve } from "./equipes.js";
import { pt } from "./forts.js";
import { etages, sante, tour } from "./etages.js";
import { appeler, ravitailler, toutPret } from "./soutien.js";
import { eteindreChez, fausseAlerte, fauxMissiles, lancerAssaut } from "./assaut.js";
import { pirateIA } from "./cyber.js";
import { entretien, essaim, fantome, fort } from "./bataille.js";
import { commandosDans, envoyerCommando, famille } from "./partie.js";

// ===================== LES COMMANDANTS ENNEMIS =====================
// Chacun joue d'une façon que l'on finit par reconnaître, et chacun a une faiblesse. Le Maréchal, lui, a tout vu.
export const CHEFS = /** @type {Record<string, any>} */ ({
  brute: { n: "Général Volk", s: "la Brute", i: "m_lourd", d: "Il vide tous ses silos d'un coup, puis il recharge.", f: "Juste après sa salve, il n'a plus ni missile ni DCA pendant vingt-cinq secondes : c'est là qu'il faut frapper." },
  ruse: { n: "Le Renard", s: "le roi des leurres", i: "leurres", d: "Ses salves sont presque toutes fausses. Presque.", f: "Au radar, un leurre tremble, un vrai missile vole droit. Garde tes intercepteurs pour le vrai." },
  patient: { n: "Colonel Sével", s: "le Patient", i: "jumelles", d: "Il ne tire presque jamais. Il attend que ta DCA soit vide ou bloquée.", f: "Il croit toujours que tu as fait une faute. Bloque ta DCA exprès, lève ton bouclier : il gâche ses gros missiles dessus." },
  ombre: { n: "L'Ombre", s: "le saboteur", i: "cle_virus", d: "Pas de missiles : des virus, des coupures, et des hommes déjà chez toi.", f: "Ses hommes sont sur le terrain, pas dans sa base." },
  marechal: { n: "Maréchal Orlan", s: "il t'observe depuis le début", i: "m_nucleaire", d: "Il emprunte les méthodes des autres, et la tienne.", f: "Il pare ton arme préférée. Surprends-le avec une autre." },
});
const nomme = (k) => `§c[${CHEFS[k]?.n.toUpperCase() ?? "ENNEMI"}]`;
/** Une phrase du commandant : du texte, jamais de voix */
export function parle(k, t) { const B = jeu.b, now = system.currentTick; if (B?.camp) { if (now - (B.camp.motT ?? -9999) < 500 && now > (B.camp.motT ?? 0)) return; B.camp.motT = now; } for (const p of gens()) if (!B || equipeDe(p.id)) { p.sendMessage(`${nomme(k)} §7« ${t} »`); own(p, "radar_bip", 0.5, 0.6); } }
const cible = (B) => B.eq[0], dire = (t, son, h = 1) => { if (calme.on) return; for (const p of gens()) if (equipeDe(p.id) === cible(jeu.b)) { hud(p, t, 80); if (son) own(p, son, 0.8, h); } };
const une = (l) => l[Math.floor(Math.random() * l.length)];
/** Son arme préférée : ce que le joueur a le plus utilisé dans toute la campagne */
export const NOMS_ARMES = /** @type {Record<string, string>} */ ({ missiles: "les missiles", lourds: "les gros missiles", avions: "les avions", drones: "les drones", artillerie: "l'artillerie" });
export const genreDe = (m) => (m.obus ? "artillerie" : m.plane ? (m.plane === "drone" ? "drones" : "avions") : m.rocket ? "missiles" : famille(m.v ?? 1));
export const preferee = (hab) => { const l = Object.entries(hab ?? {}).filter(([k]) => NOMS_ARMES[k]).sort((a, b) => b[1] - a[1])[0]; return l && l[1] > 3 ? l[0] : "missiles"; };
/** Le Maréchal encaisse mieux l'arme préférée du joueur */
export const parade = (F, m) => { const C = jeu.b?.camp; return C?.parade && F.eqc === 2 && equipeDe(m.oid)?.c === 1 && genreDe(m) === C.parade ? 0.6 : 1; };

/** En campagne, la base du joueur encaisse mieux, et chaque panne de plus la protège un peu : on se relève toujours d'un mauvais moment */
export const blindage = (F) => { const B = jeu.b; if (!B?.camp) return 1; const deux = B.eq.length > 2; if (B.eq[0].fort !== F.id) return B.opts.but === "siege" ? 1 : [1.7, 1.35, 1.05][B.opts.ia ?? 1] * (deux ? 1.7 : 1) * (B.camp.fragile ?? 1); return [0.42, 0.6, 0.85][B.opts.ia ?? 1] * (deux ? 0.75 : 1) * 0.88 ** etages(F).filter((/** @type {any} */ e) => e.p).length; };

// ===================== CE QU'ILS SAVENT FAIRE =====================
const g_ = (F) => fantome(F.o, F.on, monde(F.d), pt(F, 0, 4, 0)), vers = (G, r = 8) => ({ cx: Math.round(G.x + rnd(r)), cz: Math.round(G.z + rnd(r)), exact: true });
const pretes = (F) => bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !jammed(b)).length;
const salve = (F, G, n, o = {}) => quiet(() => lancerAssaut(g_(F), F, G, { etage: -1, tra: Math.floor(Math.random() * 4), n, roq: false, leurres: false, ...o }));
const avion = (F, G, k, v, fl = 1) => quiet(() => sendPlane(g_(F), k, vers(G, 14), { foe: F.o, v, flares: fl }));
/** L'étage le plus abîmé qui marche encore, à portée des missiles */
const faible = (G) => { if (!tour(G)) return -1; let k = -1, v = 101; etages(G).forEach((/** @type {any} */ e, /** @type {number} */ i) => { if (i < 11 && !e.p && e.h < v) { v = e.h; k = i; } }); return v < 100 ? k : une([1, 2, 5, 6]); };
/** Sa défense se tait : tant de secondes sans DCA ni Gatling */
function fenetre(F, e, now, s) { e.fen = now + s; for (const b of bases) if (b.lot === F.id && (b.k === "dca" || b.k === "ciws")) { b.hold = true; if (b.k === "dca") b.n = 0; } F.laser = F.haut = F.ondes = F.der = false; }
function finFenetre(F, e) { e.fen = undefined; for (const b of bases) if (b.lot === F.id && (b.k === "dca" || b.k === "ciws")) { b.hold = false; if (b.k === "dca") b.n = 16; } F.laser = F.haut = F.ondes = F.der = undefined; }
/** La défense du joueur est-elle hors jeu ? Bloquée exprès, vide, aveugle : le Patient ne fait pas la différence */
const baisse = (G) => { const l = bases.filter((b) => b.lot === G.id && b.k === "dca"); return !l.length || l.every((b) => b.hold || b.n < 2 || jammed(b)); };

const STYLES = /** @type {Record<string, (e: any, B: any, F: any, G: any, now: number, dur: number) => void>} */ ({
  garnison: (e, B, F, G, now, dur) => garde_(e, B, F, G, now, dur),
  brute(e, B, F, G, now, dur) {
    const rage = sante(F) < 0.4 && F.hp > 0, T = [46, 38, 31][dur] * (rage ? 0.75 : 1); e.cyT ??= now + 14;
    if (e.fen) { if (now === e.fen - 5) dire("§6Sa défense revient dans cinq secondes", "bip"); if (now >= e.fen) { finFenetre(F, e); e.cyT = now + T - 25 > now ? now + Math.round(T - 25) : now + 8; } return; }
    if (now === e.cyT - 7) { dire("§6§lSES SILOS S'OUVRENT TOUS §r§7il va tout tirer", "corne", 0.8); if (Math.random() < 0.55) parle("brute", une(["Tout. Maintenant.", "Ouvrez les silos. Tous.", "Je n'économise pas, moi.", "Finissons-en."])); }
    if (now < e.cyT) { if (now % 17 === 5) quiet(() => essaim(F, G, undefined, 4 + dur * 2)); return; }
    if (!e.salv) { e.salv = now; ravitailler(F); salve(F, G, 6, { roq: true }); if (rage) appeler(F, "brahmos", undefined, vers(G, 5)); return; }
    if (now === e.salv + 5) quiet(() => essaim(F, G, undefined, 7 + dur * 3)); if (now === e.salv + 7) avion(F, G, "bombardier", 7);
    if (now >= e.salv + 12) { e.salv = undefined; fenetre(F, e, now, 25); vrai(() => { for (const p of gens()) if (equipeDe(p.id)?.c === 1) own(p, "menu_ok", 0.9); }); dire("§a§lFENÊTRE : 25 SECONDES §r§7plus de DCA, plus de missiles", "menu_ok"); }
  },
  ruse(e, B, F, G, now, dur) {
    e.cyT ??= now + 12; const d = e.leurres ?? [6, 8, 10][dur];
    if (now === e.cyT) { e.tour = (e.tour ?? 0) + 1; fauxMissiles(F, G, d); if (e.tour % 3 === 1) parle("ruse", une(["Lequel est le vrai ? Moi, je sais.", "Compte bien. J'en ai oublié un.", "Ton radar te ment. Pas moi.", "Tire donc, tu en as plein, des intercepteurs."])); system.runTimeout(() => { if (jeu.b === B && F.hp > 0) salve(F, G, [1, 2, 2][dur], { etage: une([1, 2, 5, 6]) }); }, 30 + Math.floor(Math.random() * 90)); }
    if (now === e.cyT + 11 && e.tour % 2) (Math.random() < 0.5 ? fausseAlerte : eteindreChez)(F, G); if (now === e.cyT + 17) quiet(() => essaim(F, G, undefined, 6 + dur * 2)); if (now > e.cyT + 20) e.cyT = now + [22, 16, 11][dur]; if (now % 95 === 60 && B.opts.cyber !== false) quiet(() => pirateIA(F, G, 0));
  },
  patient(e, B, F, G, now, dur) {
    const lent = e.doux ? 2.2 : 1; e.cyT ??= now + [40, 32, 26][dur];
    const noir = tour(G) && !!etages(G)[2].p, neuf = noir && !e.noirV; e.noirV = noir; // un radar en panne ne compte qu'une fois
    if (now >= (e.coupT ?? 0) && (baisse(G) || neuf) && now > 20) { e.coupT = now + Math.round([60, 48, 38][dur] * lent); e.cyT = now + 30; parle("patient", une(["Vous avez cligné des yeux.", "Voilà. J'attendais ça.", "Votre défense est en panne. La mienne, jamais.", "Une seule faute suffit."])); dire("§4§lIL A VU UNE FAUTE §r§cgros missiles en route", "alerte_critique"); if (now >= B.seuils[0]) toutPret(F); system.runTimeout(() => { if (jeu.b !== B || F.hp <= 0) return; salve(F, G, 4, { etage: faible(G) }); if (now >= B.seuils[0] && !e.doux) quiet(() => appeler(F, une(now >= B.seuils[1] ? ["brahmos", "scalp", "dague"] : ["brahmos"]), undefined, vers(G, 5))); }, 40); return; }
    if (now < e.cyT) return; e.cyT = now + Math.round([30, 24, 19][dur] * lent); salve(F, G, [1, 2, 3][dur], { etage: faible(G) }); if (now % 3 === 0) parle("patient", une(["Rien ne presse.", "Je compte vos intercepteurs.", "Je vous écoute respirer.", "Continuez. Vous vous fatiguez très bien tout seul."]));
  },
  ombre(e, B, F, G, now, dur) {
    e.cyT ??= now + 15; if (now < e.cyT) return; e.cyT = now + [44, 34, 26][dur]; e.tour = (e.tour ?? 0) + 1;
    if (e.tour % 2 && !commandosDans(G)) { envoyerCommando(G, 2, { i: une([2, 4, 5, 6, 8]), n: 2 + (dur ? 1 : 0), delai: 14 }); parle("ombre", une(["Vous n'êtes pas seul.", "Ils ont vos plans.", "Écoutez bien les portes."])); }
    else { quiet(() => pirateIA(F, G, dur)); eteindreChez(F, G); } if (now % 2) quiet(() => essaim(F, G, undefined, 5 + dur * 2));
  },
  /** L'arme préférée du joueur, retournée contre lui */
  miroir(e, B, F, G, now, dur) {
    e.cyT ??= now + 10; if (now < e.cyT) return; e.cyT = now + [26, 20, 15][dur]; const k = B.camp.parade ?? "missiles";
    if (k === "drones") quiet(() => essaim(F, G, undefined, 12 + dur * 5)); else if (k === "avions") { avion(F, G, "attaque", 1); system.runTimeout(() => { if (jeu.b === B) avion(F, G, now > 300 ? "furtif" : "bombardier", now > 300 ? 30 : 7, 2); }, 50); } else if (k === "artillerie") { quiet(() => essaim(F, G, undefined, 6)); salve(F, G, 0, { roq: true }); }
    else if (k === "lourds") { toutPret(F); quiet(() => appeler(F, une(["dague", "zircon", "scalp", "brahmos"]), undefined, vers(G, 5))); } else salve(F, G, 3 + dur, { etage: faible(G) });
  },
});
/** Une fois par seconde, pour chaque base ennemie de la campagne */
export function penserChef(e, B) {
  const F = fort(e), G = fort(cible(B)); if (!F || F.hp <= 0 || !G || treve()) return; entretien(e, B); if (B.camp.calme || e.calme || G.hp <= 0) return; if (B.final && [B.final.e, B.final.a].includes(e.c) && !(B.final.bar > 0)) return; F.adv = G.id;
  const s = e.style ?? e.chef ?? "brute", now = B.ecoule; if (e.sty !== s) { if (e.fen) finFenetre(F, e); e.sty = s; e.cyT = e.salv = undefined; } STYLES[s]?.(e, B, F, G, now, B.opts.ia ?? 1);
}
/** Compte ce que le joueur tire : le Maréchal s'en servira */
const vus = new WeakSet();
export function noterHabitudes(B, hab) { for (const m of flying) { if (vus.has(m) || m.faux || m.plane === "recon" || m.cam) continue; vus.add(m); if (!friend(cible(B).ids[0], m.oid)) continue; const k = genreDe(m); hab[k] = Math.round(((hab[k] ?? 0) + ({ drones: 0.25, artillerie: 0.3, avions: 1.4, lourds: 1.5 }[k] ?? 1)) * 100) / 100; } }
