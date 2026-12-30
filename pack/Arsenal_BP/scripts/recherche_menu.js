import { EN } from "./langue.js";
import { own } from "./main.js";
import { nomColore } from "./factions.js";
import { confirmer } from "./factions_menu.js";
import { page } from "./ecrans_pays.js";
import { cadre, compter, garderPays, payer, paysDe, recherche } from "./pays.js";
import { crier } from "./assaut_pays.js";
import { niveau } from "./niveau.js";
// ===================== RECHERCHE =====================
// Cinq domaines, trois paliers. On paie avec le coffre du pays.
const boutons = page("recherche");
/** @type {[string, number][][]} */
export const PRIX = [[["minecraft:iron_ingot", 64], ["minecraft:gold_ingot", 16]], [["minecraft:iron_ingot", 128], ["minecraft:gold_ingot", 48], ["minecraft:diamond", 12]], [["minecraft:gold_ingot", 96], ["minecraft:diamond", 40], ["minecraft:netherite_ingot", 2]]];
export const DOMAINES = () => [["gen", EN ? "Government" : "Gouvernement", EN ? "+15 maximum power per member" : "+15 de puissance maximale par membre"], ["mil", EN ? "Army" : "Armée", EN ? "assaults: +10% points in the zone, +1 claim won" : "assauts : +10 % de points dans la zone, +1 claim gagné"], ["def", EN ? "Defense" : "Défense", EN ? "during an assault, 20% more of your blocks resist explosions" : "pendant un assaut, 20 % de blocs en plus résistent aux explosions"], ["log", EN ? "Logistics" : "Logistique", EN ? "+9 slots in the country chest" : "+9 places dans le coffre du pays"], ["ter", EN ? "Industry" : "Industrie", EN ? "faster mining on your land" : "minage plus rapide sur vos terres"]];
const NOM = () => /** @type {Record<string, string>} */ ({ "minecraft:iron_ingot": EN ? "iron ingots" : "lingots de fer", "minecraft:gold_ingot": EN ? "gold ingots" : "lingots d'or", "minecraft:diamond": EN ? "diamonds" : "diamants", "minecraft:netherite_ingot": EN ? "netherite ingots" : "lingots de netherite" });
export function chercher(P, k, nom) { const n = recherche(P, k); if (n >= 3 || !payer(P, PRIX[n], nom)) return false; (P.re ??= {})[k] = n + 1; garderPays(); return true; }
export async function rechercheMenu(p, P, back = undefined) {
  const ici = () => rechercheMenu(p, P, back), ok = cadre(P, p.id);
  const l = DOMAINES().map(([k, n, d]) => { const r = recherche(P, k); return [`${n} §8${r}/3`, r >= 3 ? (EN ? "§2complete" : "§2terminé") : d, async () => {
    if (r >= 3) return ici(); if (!ok) { own(p, "etabli_erreur"); return ici(); }
    const prix = PRIX[r], manque = prix.some(([t, q]) => compter(P, t) < q), txt = prix.map(([t, q]) => `${compter(P, t) >= q ? "§a" : "§c"}${q} ${NOM()[t]} §8(${EN ? "in the chest" : "au coffre"} : ${compter(P, t)})`).join("\n");
    if (manque) return boutons(p, n, `§7${d}\n\n${txt}\n\n§c${EN ? "Deposit what is missing in the country chest." : "Dépose ce qui manque dans le coffre du pays."}`, [], ici);
    if (await confirmer(p, n, `§7${d}\n\n${txt}`, EN ? "§2Research" : "§2Rechercher")) { if (paysDe(p.id) === P && cadre(P, p.id) && recherche(P, k) === r && chercher(P, k, p.name)) crier([P.i], (EN ? "Research complete: §b" : "Recherche terminée : §b") + `${n} ${r + 1}`); else own(p, "etabli_erreur"); }
    return ici(); }]; });
  return boutons(p, EN ? "Research" : "Recherche", `${nomColore(P)} §7- ${EN ? "level" : "niveau"} §f${niveau(P)}\n\n§7${EN ? "Paid from the country chest, by faction leaders and officers." : "Payée avec le coffre du pays, par les chefs de faction et les officiers."}`, l, back);
}
