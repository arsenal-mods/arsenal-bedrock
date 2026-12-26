import { system } from "@minecraft/server";

// ===================== LE CALME =====================
// Pendant une mission, une seule chose parle : la consigne. Les alarmes se taisent, les bruits de machines se font rares,
// et un texte n'apparaît en bas que si le joueur vient de faire un geste. Partout ailleurs dans le mod, rien ne change.
export const calme = { on: false, force: false };
/** Ce qui est dit ici passe toujours */
export function vrai(f) { const v = calme.force; calme.force = true; try { return f(); } finally { calme.force = v; } }
/** Un grand titre, sauf pendant une mission */
export const grand = (p, a, o) => { if (!calme.on || calme.force) p.onScreenDisplay.setTitle(a, o); };
/** Jamais pendant une mission : tout ce qui bipe, klaxonne ou hurle */
const JAMAIS = /^(klaxon|approche|approche_fin|radar_bip|radar_alerte|sirene|sirene_loin|corne|alerte_critique|alarme_combat|fin_alerte|geiger|verrou|respiration|impact_metal|brouille_queue|bip)$/;
/** Bruits de machines : de près seulement, et de temps en temps */
const MACHINE = /^(trappe|monte_charge|tube_verrou|tube_mis|chargement_missile|recharge_|etabli_visser|vapeur|deploiement|servo|radar_tour|mat_ouvert)/;
/** Battements entre deux fois le même bruit */
const RARE = /** @type {[RegExp, number][]} */ ([[/^(explosion_loin|nucleaire_loin)$/, 16], [/^(ciws_tir|lrm_tir|roquette_loin|roquette_sol|minigun_loin)/, 34], [/^(interception|eclat_air|explosion_sourd|explosion_grenade)/, 14], [/^(vol_|souffle|passage|missile_|avion_chute|helice|flammes)/, 26]]);
/** @type {Map<string, any>} */
const oreilles = new Map();
const oreille = (id) => { let o = oreilles.get(id); if (!o) oreilles.set(id, (o = { n: {}, t: 0, c: 0, zircon: -99 })); return o; };
/** Le Zircon passe : pendant quatre secondes, presque tout le reste se tait. Vaut dans tout le mod */
export const effacer = (id) => { oreille(id).zircon = system.currentTick + 76; };
/** Ce joueur doit-il entendre ce bruit ? d : distance, monde : bruit placé dans le monde */
export function laisse(p, nom, d = 0, monde = false) {
  const n = nom.replace("arsenal.", ""), o = oreille(p.id), now = system.currentTick; if (calme.force || /^hs_/.test(n)) return true;
  if (now < o.zircon && monde && d > 12 && !/^(explosion|nucleaire|basse_)/.test(n)) return false; if (!calme.on) return true;
  if (JAMAIS.test(n) && !(monde && n === "bip" && d < 14)) return false; if (MACHINE.test(n)) { if (d > 16 || now < (o.n.machine ?? 0)) return false; o.n.machine = now + 70; return true; }
  if (!monde) return true; const r = RARE.find(([x]) => x.test(n)); if (r) { if (now < (o.n[n] ?? 0)) return false; o.n[n] = now + r[1]; }
  if (now - o.t > 10) { o.t = now; o.c = 0; } return ++o.c <= 5; // jamais plus de cinq bruits lointains par demi-seconde
}
