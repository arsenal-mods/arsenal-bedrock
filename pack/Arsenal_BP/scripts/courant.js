import { world, system } from "@minecraft/server";
import { fx, quiet, rnd, sound } from "./main.js";
import { simple } from "./equipes.js";
import { bases } from "./missiles.js";
import { neuf, pt, vie } from "./forts.js";
import { COURANT, marche, tour } from "./etages.js";
import { bouclierDe } from "./soutien.js";
import { eteindre } from "./mur.js";
import { coeur } from "./reacteur.js";
import { PLANS } from "./plans.js";
import { equipe, noter, prevenir } from "./zones.js";
import { coupes, infecte } from "./cyber.js";

// ===================== RÉSEAU ÉLECTRIQUE =====================
// Le réacteur donne jusqu'à 100. Tout ce qui tourne en demande une part. Quand il faiblit, ce qui compte le moins est coupé d'abord ;
// quand il s'arrête, des batteries de secours tiennent l'essentiel deux minutes et demie, puis c'est le noir.
/** c : part de courant demandée */
export const CHARGES = {
  portes: { n: "Portes", c: 3, d: "sans elles : ouverture à la main, lente", i: "detonateur" }, lum: { n: "Éclairage", c: 5, d: "sans lui : une lampe rouge sur quatre", i: "vision" },
  radar: { n: "Radar", c: 10, d: "sans lui : aveugle, plus d'alerte précoce", i: "radar" }, dca: { n: "Guidage des tourelles", c: 13, d: "sans lui : DCA, Gatling et roquettes muettes", i: "dca" },
  monte: { n: "Monte-charges et rampes", c: 10, d: "sans eux : rien ne sort du sol, aucun tir de missile", i: "lanceur" }, air: { n: "Ventilation", c: 8, d: "sans elle : ni filtre ni extraction des gaz", i: "masque" },
  eau: { n: "Pompes à incendie", c: 4, d: "sans elles : l'arrosage automatique ne part pas", i: "extincteur" }, ecrans: { n: "Écrans, pupitres et caméras", c: 6, d: "sans eux : salle de contrôle éteinte", i: "camera" },
  bornes: { n: "Ascenseurs", c: 5, d: "sans eux : il reste les escaliers", i: "centre" }, laser: { n: "Lasers et micro-ondes", c: 8, d: "sans eux : les nuées passent", i: "antidrone" }, bouclier: { n: "Bouclier", c: 16, d: "", i: "emetteur" }, canon: { n: "Canon électromagnétique", c: 12, d: "", i: "m_iem" },
};
const ORDRE = Object.keys(CHARGES), TETE = [[], ["dca", "radar", "monte", "laser"], ["radar", "ecrans"], ["air", "eau", "lum"], ["bouclier", "radar"]], SECOURS = ["lum", "radar", "dca", "monte", "portes"], AUTONOMIE = 150;
const etat = (F) => vie(F)?.cour;
/** Ce poste a-t-il du courant ? Toujours vrai pour les anciennes bases et les batteries posées à la main */
export const alim = (F, k) => { if (!F || !neuf(F)) return true; if (k === "bornes" && simple(F)) return true; // en campagne, l'ascenseur de sa base marche toujours : c'est lui qui mène au rayon doré
  const C = etat(F); return !C || C.on.has(k); };
/** Courant fourni par le réacteur, de 0 à 100 */
export const puissance = (F) => (!F || !neuf(F) ? 100 : etat(F)?.p ?? 100);
export const surBatteries = (F) => !!etat(F)?.secours;
/** Vrai si la base est vraiment dans le noir */
export const noir = (F) => { const C = etat(F); return !!C && !C.on.size; };
export const besoinTotal = (F) => ORDRE.reduce((s, k) => s + (F.coupe?.[k] ? 0 : CHARGES[k].c), 0);
function calculer(F, L, now) {
  if (simple(F)) { const ok = F.hp > 0 && marche(F, COURANT), nuit = now < (L.noir ?? 0), on = new Set(ok ? ORDRE : SECOURS); if (nuit) { on.delete("lum"); on.delete("ecrans"); } F.bat = 100; return { p: ok ? 100 : 0, on, secours: !ok }; } // en campagne : centrale en marche, tout marche
  const p = F.hp > 0 && !F.fus && !(F.scr > 0) && marche(F, COURANT) && now >= (L.noir ?? 0) ? Math.max(12, Math.min(100, Math.round(F.hp / 7)) - (infecte(F, "courant") ? 35 : 0)) : 0, on = new Set(), hors = coupes(F);
  if (!p) { const s = (F.bat ?? 100) > 0; if (s) for (const k of SECOURS) if (!F.coupe?.[k] && !hors.includes(k)) on.add(k); return { p, on, secours: s }; }
  let reste = p; for (const k of [...TETE[F.en ?? 0], ...ORDRE]) { if (on.has(k) || F.coupe?.[k] || hors.includes(k) || CHARGES[k].c > reste) continue; on.add(k); reste -= CHARGES[k].c; }
  return { p, on, secours: false, reste };
}
/** Deux fois par seconde */
export function vivreCourant(F, L, dim, now) {
  const C = calculer(F, L, now), nu = now < (L.br ?? 0); if (nu) for (const k of ["radar", "dca"]) C.on.delete(k); // brèche : radar et guidage muets
  const avant = L.cour, sig = [...C.on].sort().join() + (C.secours ? "s" : "") + (C.p ? "" : "0"); L.cour = C; F.bat = Math.max(0, Math.min(100, (F.bat ?? 100) + (C.p >= 40 ? 0.2 : C.p ? 0 : -50 / AUTONOMIE)));
  // chaque batterie de tir dépend d'un poste : sans courant, elle ne répond plus
  const t = Date.now() + 1500; for (const b of bases) if (b.lot === F.id) { const k = b.k === "radar" ? "radar" : b.k === "lm" ? "monte" : b.k === "cc" ? "ecrans" : "dca"; if (!C.on.has(k) && (b.emp ?? 0) < t) b.emp = t; }
  if (!C.on.has("bouclier")) { const Z = bouclierDe(F); if (Z) Z.pv = 0; } if (!C.on.has("ecrans")) eteindre(F);
  if (!avant || sig === L.sig || nu !== !!L.nu) { L.sig = sig; if (nu !== !!L.nu) { L.nu = nu; if (!nu) prevenir(F, "§a§lDÉFENSE RÉTABLIE", "deploiement_radar", 0.7); } return; }
  L.sig = sig; const perdus = [...avant.on].filter((k) => !C.on.has(k)).map((k) => CHARGES[k].n.toLowerCase()), rendus = [...C.on].filter((k) => !avant.on.has(k)).map((k) => CHARGES[k].n.toLowerCase()), c = coeur(F);
  if (!C.p && avant.p) { noter(F, C.secours ? "Plus de courant : batteries de secours" : "Coupure générale", "§c"); prevenir(F, C.secours ? `§4§lPLUS DE COURANT §r§6batteries de secours, ${Math.round((F.bat * AUTONOMIE) / 100)} s §8- radar, tourelles, rampes et portes seulement` : "§4§lNOIR TOTAL §r§cplus rien ne répond", "iem"); claquer(F, dim, 8); }
  else if (!C.p && avant.secours && !C.secours) { noter(F, "Batteries de secours vides : noir total", "§4"); prevenir(F, "§4§lNOIR TOTAL §r§cbatteries de secours vides, plus rien ne répond", "alarme_combat"); claquer(F, dim, 10); sound(dim, "rotation_fin", c, 4, 0.5); }
  else if (C.p && !avant.p) { noter(F, "Courant rétabli", "§a"); prevenir(F, `§a§lCOURANT RÉTABLI${C.on.size < ORDRE.length ? ` §r§6en partie, réacteur à ${Math.round(F.hp / 10)} %` : ""}`, "deploiement_radar"); }
  else if (perdus.length) { noter(F, `Délestage : ${perdus.join(", ")}`, "§6"); prevenir(F, `§6§lDÉLESTAGE §r§fcoupé : ${perdus.join(", ")} §8- réacteur à ${Math.round(F.hp / 10)} %`, "tube_verrou"); claquer(F, dim, 2); }
  else if (rendus.length) prevenir(F, `§aDe nouveau alimenté : ${rendus.join(", ")}`, "servo", 0.5);
}
/** Relais qui sautent dans toute la base */
function claquer(F, dim, n) { const E = tour(F) ? PLANS[F.t].et : []; for (let k = 0; k < n; k++) system.runTimeout(() => { const e = E[Math.floor(Math.random() * E.length)], w = e ? pt(F, e.o[0] + rnd(6), e.o[1] + 2, e.o[2] + rnd(6)) : pt(F, rnd(8), -16, rnd(8)); fx(dim, "etincelles", w, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }); sound(dim, "tube_verrou", w, 2, 0.6 + Math.random() * 0.3); }, k * 5); }
/** Coupe ou remet un poste à la main */
export function basculer(F, k) { F.coupe ??= {}; if (F.coupe[k]) delete F.coupe[k]; else F.coupe[k] = 1; const L = vie(F); if (L) L.cour = calculer(F, L, system.currentTick); }
export const texteCourant = (F) => { const C = etat(F); return !C ? "§8inconnu" : C.p ? `§f${C.p} §8/ 100${C.on.size < ORDRE.length ? " §6délestage" : ""}` : C.secours ? `§6batteries, ${Math.round((F.bat * AUTONOMIE) / 100)} s` : "§4noir total"; };
