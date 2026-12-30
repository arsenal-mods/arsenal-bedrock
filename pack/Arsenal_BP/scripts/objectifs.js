import { EN } from "./langue.js";
import { world } from "@minecraft/server";
import { consigner, garderPays, paysDe, tir } from "./pays.js";
import { banque, montant, vente } from "./banque.js";
import { niveau } from "./niveau.js";
import { crier } from "./assaut_pays.js";
import { assautGagne } from "./diplomatie.js";
import { enPartie, pris } from "./territoire.js";
import { extrait, fabrique } from "./industrie.js";
import { marquer } from "./semaine.js";
import { world_ } from "./main.js";
// ===================== OBJECTIFS DU JOUR =====================
// Trois objectifs par pays et par jour réel, tirés au sort mais identiques pour tous les membres. La récompense va à la banque du pays.
const JOUR = 86400000;
/** clé, quantité de base, récompense de base, texte @type {() => [string, number, number, (n: number) => string][]} */
const LISTE = () => [["vente", 400, 250, (n) => (EN ? `Sell ${montant(n)} worth of goods at the market` : `Vendre pour ${montant(n)} au marché`)], ["claims", 3, 200, (n) => (EN ? `Claim ${n} squares` : `Revendiquer ${n} cases`)], ["monstres", 25, 220, (n) => (EN ? `Kill ${n} monsters` : `Éliminer ${n} monstres`)], ["petrole", 20, 260, (n) => (EN ? `Pump ${n} barrels of oil` : `Pomper ${n} barils de pétrole`)], ["metal", 18, 240, (n) => (EN ? `Extract ${n} tons of metal` : `Extraire ${n} tonnes de métal`)],
  ["usine", 2, 300, (n) => (EN ? `Complete ${n} factory orders` : `Terminer ${n} commandes à l'usine`)], ["missiles", 4, 280, (n) => (EN ? `Launch ${n} missiles` : `Tirer ${n} missiles`)], ["minerai", 60, 220, (n) => (EN ? `Mine ${n} ores` : `Miner ${n} minerais`)], ["assaut", 1, 900, (n) => (EN ? `Win ${n} assault` : `Gagner ${n} assaut`)], ["camp", 1, 500, (n) => (EN ? `Capture ${n} enemy camp` : `Prendre ${n} camp ennemi`)], ["evenement", 1, 600, (n) => (EN ? `Win ${n} event` : `Remporter ${n} événement`)], ["recolte", 80, 180, (n) => (EN ? `Harvest ${n} crops` : `Récolter ${n} plants`)]];
const jour = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / JOUR);
/** Les objectifs en cours, renouvelés à minuit @returns {{ k: string, n: number, f: number, or: number, ok?: boolean }[]} */
export function objectifs(P) {
  const d = jour(); if (P.ob?.d !== d) {
    const L = LISTE(), l = []; let h = Math.imul(P.i + 11, 2654435761) ^ Math.imul(d, 1597334677); const tirage = (n) => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) % n; };
    const possible = L.filter(([k]) => (k !== "assaut" || niveau(P) > 2) && (k !== "camp" || world_("camps") !== false) && (k !== "evenement" || Number(world_("evenements")) > 0) && (!/petrole|metal|usine/.test(k) || Object.keys(P.us ?? {}).length > 0)), m = 1 + niveau(P) * 0.15;
    while (l.length < 3 && possible.length) { const [q] = possible.splice(tirage(possible.length), 1), gros = q[1] < 6 ? q[1] : Math.round((q[1] * m) / 5) * 5; l.push({ k: q[0], n: gros, f: 0, or: Math.round((q[2] * m) / 10) * 10 }); } P.ob = { d, l }; garderPays();
  } return P.ob.l;
}
export const texte = (o) => LISTE().find((q) => q[0] === o.k)?.[3](o.n) ?? o.k;
export const finDuJour = () => { const t = Date.now() - new Date().getTimezoneOffset() * 60000; return Math.ceil((JOUR - (t % JOUR)) / 60000); };
export function avancer(P, k, n = 1) {
  if (!P) return; const o = objectifs(P).find((q) => q.k === k && !q.ok); if (!o) return; o.f = Math.min(o.n, Math.round((o.f + n) * 100) / 100);
  if (o.f >= o.n) { o.ok = true; let or = o.or; if (P.ob.l.every((q) => q.ok)) or += Math.round(P.ob.l.reduce((s, q) => s + q.or, 0) * 0.5); P.or = banque(P) + or; consigner(P, "objectif", o.k, or); marquer(P, "objectif"); crier([P.i], (EN ? "§aObjective complete: §f" : "§aObjectif atteint : §f") + texte(o) + ` §e+${montant(or)}`); }
  garderPays();
}
vente.suite = (P, n) => avancer(P, "vente", n); pris.suite = (P) => avancer(P, "claims"); extrait.suite = (P, g, n) => { if (g < 2) avancer(P, g ? "metal" : "petrole", n); }; fabrique.suite = (P) => avancer(P, "usine"); assautGagne.suite = (P) => { avancer(P, "assaut"); marquer(P, "assaut"); };
tir.objectif = (/** @type {string} */ o) => avancer(paysDe(o), "missiles");
const MONSTRE = /zombie|skeleton|creeper|spider|husk|drowned|stray|bogged|witch|enderman|slime|phantom|pillager|vindicator|ravager|blaze|ghast|piglin|hoglin|magma_cube|guardian|breeze|evoker|vex|silverfish|wither|warden/;
world.afterEvents.entityDie.subscribe(({ deadEntity: e, damageSource }) => { const k = damageSource?.damagingEntity; if (k?.typeId === "minecraft:player" && MONSTRE.test(e.typeId) && !enPartie(k.id)) avancer(paysDe(k.id), "monstres"); });
world.afterEvents.playerBreakBlock.subscribe(({ player: p, brokenBlockPermutation: b }) => { const t = b.type.id; if (/_ore$|ancient_debris/.test(t)) avancer(paysDe(p.id), "minerai"); else if (/wheat$|carrots$|potatoes$|beetroot$/.test(t) && Number(b.getState("growth") ?? 0) >= 7) avancer(paysDe(p.id), "recolte"); });
