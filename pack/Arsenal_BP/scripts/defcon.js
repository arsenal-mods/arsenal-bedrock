import { EN, bilingue } from "./langue.js";
import { grand } from "./calme.js";
import { world, system } from "@minecraft/server";
import { fx, gens, hud, own, quiet, rnd, sound, state } from "./main.js";
import { flat } from "./missiles.js";
import { contacts, friend, threat } from "./radar.js";
import { neuf, pt, salle, sauverForts, tousForts, vie } from "./forts.js";
import { marche, RADAR, tour } from "./etages.js";
import { ticks } from "./trajet.js";
import { jeu, treve } from "./equipes.js";
import { occupe } from "./corps.js";
import { contre } from "./etat.js";
import { noir } from "./courant.js";
import { SECTEURS, dedans, equipe, noter, prevenir } from "./zones.js";
import { saborder } from "./fusion.js";
import { PLANS } from "./plans.js";
import { appeler } from "./soutien.js";
import { decouverts } from "./cyber.js";

// ===================== DEFCON =====================
// Cinq niveaux. En automatique, la base monte et redescend seule ; à la main, elle reste où on la met.
const DEFCON$ = () => ([null,
  { n: (EN ? "Maximum alert" : "Alerte maximale"), c: "§4", d: (EN ? "everything comes out, Gatlings also fire at intruders, shield as soon as it is ready. The base hardly repairs itself anymore" : "tout sort, les Gatling tirent aussi sur les intrus, bouclier dès qu'il est prêt. La base ne se répare presque plus"), son: "alarme_combat" },
  { n: (EN ? "High threat" : "Menace élevée"), c: "§c", d: (EN ? "all defenses permanently out, one more guided interceptor per air defense, faster rate of fire" : "toutes les défenses sorties en permanence, un intercepteur guidé de plus par DCA, cadence plus rapide"), son: "sirene" },
  { n: (EN ? "Preparation" : "Préparation"), c: "§6", d: (EN ? "defenses come out earlier, amber lighting, camera masts raised" : "les défenses sortent plus tôt, éclairage ambre, mâts caméra levés"), son: "corne" },
  { n: "Vigilance", c: "§e", d: (EN ? "closer watch: cameras out, every contact is reported" : "surveillance renforcée : caméras sorties, chaque contact est signalé"), son: "radar_alerte" },
  { n: "Normal", c: "§a", d: (EN ? "nothing sticks out, all is calm" : "rien ne dépasse, tout est au calme"), son: "fin_alerte" }]);
export let DEFCON = DEFCON$(); bilingue(DEFCON$, () => DEFCON, (v) => { DEFCON = v; });
/** Niveau en cours, de 5 à 1 */
export const defcon = (F) => (F && neuf(F) ? vie(F)?.dc ?? 5 : 5);
function auto(F, L, now) {
  if (treve()) return 4; if (now < (L.chaud ?? 0) || (F.hp > 0 && F.hp <= 250) || F.fus) return 1; const l = L.in ?? [], proche = l.some((m) => m.plane || ticks(m) < 200); if (proche || (L.men && L.hot)) return 2; if (L.hot || l.length) return 3;
  if (contre(F).length) return 3; if (jeu.b?.phase === "combat" || Object.keys(F.feu ?? {}).length || L.gazDehors || !(F.hp > 0) || decouverts(F).length) return 4; return now % 20 === 0 ? (L.loin = marche(F, RADAR) && contacts(F.o, F.d).some((m) => threat(F.o, F.d, m))) ? 4 : 5 : L.loin ? 4 : 5;
}
export function vivreDefcon(F, L, dim, now) {
  let n = F.dc ?? auto(F, L, now); if (F.dc === undefined && L.dc !== undefined && n > L.dc && now < (L.dcT ?? 0)) n = L.dc; // il redescend plus lentement qu'il ne monte
  if (n < (L.dc ?? 5) || F.dc !== undefined) L.dcT = now + 160; if (n !== L.dc) { const avant = L.dc; L.dc = n; if (avant !== undefined) annoncer(F, L, dim, n, avant); }
  if (n === 1 && now % 200 === 0 && !noir(F)) { sound(dim, "klaxon", salle(F, 0, -13, 0), 3, 0.8); if (F.dc === 1 && !F.sv?.bouclier) quiet(() => appeler(F, "bouclier")); }
  if (F.evac) evacuer(F, dim, now);
}
function annoncer(F, L, dim, n, avant) {
  const D = /** @type {any} */ (DEFCON[n]), pire = n < avant; L.dcT = system.currentTick + 160; if (F.dc !== undefined || n < 4 || avant < 4) noter(F, (EN ? `DEFCON ${n}: ${D.n.toLowerCase()}` : `DEFCON ${n} : ${D.n.toLowerCase()}`), D.c);
  for (const p of equipe(F)) { if (flat(p.location, F) > 160) continue; own(p, D.son, pire ? 0.6 : 0.4); if (F.dc !== undefined || n <= 2) { if (!occupe(p) && !(/** @type {any} */ (state(p))).scope) quiet(() => grand(p, " ", { subtitle: `${D.c}§lDEFCON ${n} §r§f${D.n.toLowerCase()}`, fadeInDuration: 3, stayDuration: 40, fadeOutDuration: 10 })); } else hud(p, `${D.c}§lDEFCON ${n} §r§f${D.n.toLowerCase()}`, 50); }
  if (pire && !noir(F)) for (const { p } of dedans(F)) for (let k = 0; k < 6; k++) { const a = k * 1.047; fx(dim, "voyant", { x: p.location.x + Math.cos(a) * 4, y: p.location.y + 2.4, z: p.location.z + Math.sin(a) * 4 }); }
}
/** Choisit un niveau ; undefined : automatique */
export function choisirDefcon(F, n) { F.dc = n; const L = vie(F); if (L) L.dcT = 0; sauverForts(); if (n === undefined) noter(F, (EN ? "DEFCON: automatic" : "DEFCON : automatique")); }
/** Bouton rouge : DEFCON 1, et un second appui rend la main */
export function alerteGenerale(p, F) { const on = F.dc !== 1; choisirDefcon(F, on ? 1 : undefined); noter(F, on ? (EN ? `General alert, by ${p.name}` : `Alerte générale, par ${p.name}`) : (EN ? `General alert over, by ${p.name}` : `Fin de l'alerte générale, par ${p.name}`), on ? "§4" : "§a"); own(p, "detonateur"); sound(p.dimension, on ? "sirene" : "fin_alerte", p.location, 4); prevenir(F, on ? (EN ? `§4§lGENERAL ALERT §r§f${p.name}` : `§4§lALERTE GÉNÉRALE §r§f${p.name}`) : (EN ? "§aGeneral alert over" : "§aFin de l'alerte générale"), undefined); }

// ===================== CONFINEMENT ET ENTRÉE =====================
const ENTREES$ = () => ([(EN ? "automatic" : "automatique"), (EN ? "open" : "ouverte"), (EN ? "locked" : "verrouillée")]);
export let ENTREES = ENTREES$(); bilingue(ENTREES$, () => ENTREES, (v) => { ENTREES = v; });
export function confiner(F, s, on) { const c = [...(F.conf ?? [0, 0, 0])]; c[s] = on ? 1 : 0; F.conf = c; sauverForts(); const n = tour(F) ? SECTEURS[s] : [(EN ? "Corridors" : "Couloirs"), (EN ? "Room and reactor" : "Salle et réacteur")][s] ?? ""; noter(F, (EN ? `${on ? "Containment" : "Containment lifted"} : ${n.toLowerCase()}` : `${on ? "Confinement" : "Fin du confinement"} : ${n.toLowerCase()}`), on ? "§6" : "§7"); prevenir(F, on ? (EN ? `§6§lSECTOR SEALED §r§f${n} §8- touch a door to get through` : `§6§lSECTEUR CONFINÉ §r§f${n} §8- touche une porte pour passer`) : (EN ? `§aSector reopened: ${n}` : `§aSecteur rouvert : ${n}`), on ? "tube_verrou" : "servo", 0.8, 120); }
export const nbSecteurs = (F) => (tour(F) ? 3 : 2);
export function reglerEntree(F, v) { F.entr = v; sauverForts(); noter(F, (EN ? `Entrance ${ENTREES[v]}` : `Entrée ${ENTREES[v]}`)); }

// ===================== ÉVACUATION =====================
export function lancerEvac(p, F, s, boum) { F.evac = { t: s, b: boum ? 1 : 0 }; F.evacN = system.currentTick; for (let k = 0; k < 3; k++) if (F.conf?.[k]) confiner(F, k, false); noter(F, boum ? (EN ? `Evacuation and scuttling, by ${p.name}` : `Évacuation et sabordage, par ${p.name}`) : (EN ? `Evacuation, by ${p.name}` : `Évacuation, par ${p.name}`), "§4"); prevenir(F, (EN ? `§4§lEVACUATION §r§f${s} seconds${boum ? ", the base is going to blow" : ""}` : `§4§lÉVACUATION §r§f${s} secondes${boum ? ", la base va sauter" : ""}`), "sirene", 1); }
export function annulerEvac(p, F) { F.evac = undefined; noter(F, (EN ? `Evacuation cancelled by ${p.name}` : `Évacuation annulée par ${p.name}`), "§a"); prevenir(F, (EN ? "§aEvacuation cancelled" : "§aÉvacuation annulée"), "fin_alerte"); }
function evacuer(F, dim, now) {
  if (now % 20) return; const E = F.evac, t = --E.t, l = dedans(F), pres = gens().filter((p) => p.dimension.id === F.d && friend(F.o, p.id) && flat(p.location, F) < 90);
  for (const p of pres) { const ici = l.some((o) => o.p.id === p.id); own(p, t < 10 ? "bip" : t % 3 === 0 ? "corne" : "radar_bip", t < 10 ? 0.8 : 0.5, t < 10 ? 1.3 : 0.9); if (!occupe(p)) quiet(() => grand(p, " ", { subtitle: (EN ? `§c§lEVACUATION §r§f${t} s${ici ? " §8- elevator, or stairs" : " §a- you are outside"}` : `§c§lÉVACUATION §r§f${t} s${ici ? " §8- ascenseur, ou escalier" : " §a- tu es dehors"}`), fadeInDuration: 0, stayDuration: 24, fadeOutDuration: 4 })); }
  if (!noir(F)) for (const { p } of l) fx(dim, "voyant", { x: p.location.x + rnd(6), y: p.location.y + 2.2, z: p.location.z + rnd(6) });
  if (t > 0) return; const b = E.b; F.evac = undefined; const reste = dedans(F).length; noter(F, reste ? (EN ? `Evacuation complete, ${reste} still inside` : `Évacuation terminée, ${reste} encore à l'intérieur`) : (EN ? "Evacuation complete, base empty" : "Évacuation terminée, base vide"), reste ? "§6" : "§a"); if (b && !jeu.b) { saborder(F); return; }
  F.entr = 2; for (let k = 0; k < nbSecteurs(F); k++) confiner(F, k, true); prevenir(F, (EN ? "§aEvacuation complete §8- base locked and sealed, reopen it from the Doors console" : "§aÉvacuation terminée §8- base verrouillée et confinée, à rouvrir depuis la console Portes"), "fin_alerte", 1); sauverForts();
}

// ===================== COMMUNICATIONS =====================
/** Annonces écrites, avec chacune son signal. Aucune voix */
const ANNONCES$ = () => ([[(EN ? "§4§lBATTLE STATIONS" : "§4§lAUX POSTES DE COMBAT"), "alarme_combat", "m_explosif"], [(EN ? "§6§lFALL BACK TO THE BASE" : "§6§lREPLI DANS LA BASE"), "corne", "centre"], [(EN ? "§c§lINTRUDER IN THE BASE" : "§c§lINTRUS DANS LA BASE"), "alerte_critique", "fusil_assaut"], [(EN ? "§6§lREINFORCEMENTS TO THE REACTOR" : "§6§lRENFORTS AU RÉACTEUR"), "alerte_critique", "outil"], [(EN ? "§b§lCEASE FIRE" : "§b§lCESSEZ LE FEU"), "fin_alerte", "detonateur"], [(EN ? "§a§lALL CLEAR" : "§a§lTOUT VA BIEN"), "menu_ok", "gilet"]]);
export let ANNONCES = ANNONCES$(); bilingue(ANNONCES$, () => ANNONCES, (v) => { ANNONCES = v; });
export function annonce(p, F, txt, son = "corne") { noter(F, `${p.name} : ${txt.replace(/§./g, "")}`, "§b"); for (const q of equipe(F)) { own(q, son, 0.8); quiet(() => grand(q, " ", { subtitle: `${txt} §r§8${p.name}`, fadeInDuration: 4, stayDuration: 70, fadeOutDuration: 12 })); quiet(() => q.sendMessage(`§b[${F.n.toUpperCase()}] §r${txt} §r§8- ${p.name}`)); } }
