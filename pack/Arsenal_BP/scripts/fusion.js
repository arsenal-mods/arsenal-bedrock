import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { creative, fx, gens, held, hud, own, quiet, report, rnd, shake, sound, state, destruction, monde } from "./main.js";
import { bases, flat, save as saveBases } from "./missiles.js";
import { friend } from "./radar.js";
import { fortEn, neuf, pt, sauverForts, vie } from "./forts.js";
import { ATELIER, COURANT, endommager, percee, REACTEUR, tour } from "./etages.js";
import { blesser, coeur, soigner, socle } from "./reacteur.js";
import { arrete, enGuerre, jeu, treve } from "./equipes.js";
import { allumer } from "./feu.js";
import { irradier } from "./air.js";
import { dedans, equipe, mortel, noter, prevenir, zones } from "./zones.js";
import { noyageAuto } from "./eau.js";
import { exploser } from "./brasier.js";
const boucle = boucles("fusion");

// ===================== LE CŒUR À LA PIOCHE =====================
// Le bloc du réacteur se mine, mais ne disparaît pas : chaque minage complet lui arrache un morceau.
const COUPS = { wooden: 26, golden: 34, stone: 38, copper: 44, iron: 54, diamond: 74, netherite: 92 };
const coupDe = (id) => { const m = /^minecraft:(\w+?)_pickaxe$/.exec(id ?? ""); return m ? COUPS[m[1]] ?? 40 : /_(axe|shovel|sword|hoe)$/.test(id ?? "") ? 9 : 4; };
world.beforeEvents.playerBreakBlock.subscribe((ev) => {
  if (ev.block.typeId !== "arsenal:reacteur") return; ev.cancel = true; const p = ev.player, l = { ...ev.block.location }, d = ev.dimension?.id ?? p.dimension.id, id = ev.itemStack?.typeId;
  system.run(() => { const F = fortEn(d, l); if (F?.ok && neuf(F)) entailler(p, F, coupDe(id) * (creative(p) ? 2 : 1), /pickaxe/.test(id ?? "")); });
});
function entailler(p, F, n, pioche) {
  const dim = p.dimension, c = coeur(F), v = Math.atan2(p.location.z - c.z, p.location.x - c.x), w = { x: c.x + Math.cos(v) * 0.9, y: c.y - 1.6 + Math.random() * 0.8, z: c.z + Math.sin(v) * 0.9 };
  if (treve()) { hud(p, (EN ? "§6Not before the battle starts" : "§6Pas avant le début de la bataille"), 40); return; } if (!(F.hp > 0)) { hud(p, (EN ? "§7The core has already ruptured" : "§7Le cœur est déjà rompu"), 40); return; }
  if (friend(F.o, p.id) && (jeu.b || p.id !== F.o)) { hud(p, (EN ? "§6This is the core of your base" : "§6C'est le cœur de ta base"), 40); return; }
  if (!pioche) hud(p, (EN ? "§7You need a pickaxe, or explosives" : "§7Il faut une pioche, ou des explosifs"), 40);
  for (let k = 0; k < 10; k++) fx(dim, k % 3 ? "etincelles" : "etincelles_iem", w, { direction: { x: Math.cos(v) + rnd(1), y: 0.5 + rnd(0.6), z: Math.sin(v) + rnd(1) } }); fx(dim, "exp_flash", w, { taille: 0.6 }); fx(dim, "purge", w, { direction: { x: Math.cos(v), y: 0.3, z: Math.sin(v) } }); sound(dim, "impact_metal", w, 2.4, 0.55); sound(dim, "dechirure", w, 1, 0.8); quiet(() => shake(p, 0.4, 0.3, "positional"));
  if (tour(F)) irradier(F, REACTEUR, n * 0.09); else irradier(F, 1, n * 0.05); const a = F.hp; blesser(F, n, p.id, (EN ? "Pickaxe" : "Pioche")); if (a > F.hp) hud(p, (EN ? `§6Reactor core: §f${Math.max(0, Math.round(F.hp / 10))}%` : `§6Cœur du réacteur : §f${Math.max(0, Math.round(F.hp / 10))} %`), 40);
}

// ===================== RUPTURE DU CŒUR =====================
const DELAI = 60, NOYER = 8;
/** Le réacteur vient de tomber à zéro */
export function rompre(F, quoi) {
  const L = vie(F), dim = monde(F.d), c = coeur(F), Z = tour(F) ? REACTEUR : 1; if (!L || L.rompu) return; L.rompu = true;
  noter(F, (EN ? `The core gave way (${quoi.toLowerCase()})` : `Le cœur a cédé (${quoi.toLowerCase()})`), "§4"); report(dim, c, "explosion", "explosion_loin", 1.8, 260, undefined, "basse_enorme"); sound(dim, "iem", c, 5, 0.5); fx(dim, "exp_flash", c, { taille: 4 }); for (let k = 0; k < 24; k++) fx(dim, "etincelles_iem", c, { direction: { x: rnd(1), y: rnd(1), z: rnd(1) } });
  F.bat = Math.min(F.bat ?? 100, 45); irradier(F, Z, 100); irradier(F, Z - 1, 55); if (tour(F)) irradier(F, Z - 2, 25);
  if (jeu.b) { exploser(F, { feu: 85, abime: 0 }); arcs(F, dim, 70); prevenir(F, (EN ? "§4§lTHE CORE EXPLODED §r§cthe base is burning, no more power" : "§4§lLE CŒUR A EXPLOSÉ §r§cla base brûle, plus de courant"), "sirene", 0.9); return; }
  allumer(F, Z, 45, (EN ? "core ruptured" : "cœur rompu")); if (tour(F)) { allumer(F, COURANT, 30, "surtension"); allumer(F, Math.floor(Math.random() * 6), 22, "surtension"); allumer(F, ATELIER + 1 + Math.floor(Math.random() * 3), 22, "surtension"); }
  secouer(F, 1.2); arcs(F, dim, 70);
  if (F.scr > 0) { F.scr = 0; prevenir(F, (EN ? "§b§lCORE RUPTURED COLD §r§fthe rods were down: no meltdown" : "§b§lCŒUR ROMPU À FROID §r§fles barres étaient baissées : pas de fusion"), "fin_alerte", 0.9); noter(F, (EN ? "Core ruptured cold: no meltdown" : "Cœur rompu à froid : pas de fusion"), "§b"); return; }
  F.fus = { t: DELAI, n: 0 }; sauverForts(); for (const p of proches(F)) quiet(() => p.onScreenDisplay.setTitle((EN ? "§4§lTHE CORE HAS RUPTURED" : "§4§lLE CŒUR EST ROMPU"), { subtitle: (EN ? `§cexplosion in ${DELAI} seconds` : `§cexplosion dans ${DELAI} secondes`), fadeInDuration: 3, stayDuration: 70, fadeOutDuration: 12 })); prevenir(F, (EN ? "§4§lCORE MELTDOWN §r§cflood it with the tool, on site, or evacuate" : "§4§lFUSION DU CŒUR §r§cnoie-le avec l'outil, sur place, ou évacue"), "sirene", 1);
}
const proches = (F) => gens().filter((p) => p.dimension.id === F.d && flat(p.location, F) < 90);
function secouer(F, k) { for (const p of proches(F)) quiet(() => shake(p, k * (1 - flat(p.location, F) / 120), 1.2, "positional")); }
/** Arcs électriques et jets de vapeur dans toute la base, là où il y a quelqu'un */
function arcs(F, dim, s) { let n = 0; const h = boucle(() => { if (++n > s * 2 || (F.hp > 0 && !F.fus)) { system.clearRun(h); return; } for (const { p } of dedans(F).slice(0, 4)) { const a = Math.random() * 6.283, r = 3 + Math.random() * 6, w = { x: p.location.x + Math.cos(a) * r, y: p.location.y + 0.4 + Math.random() * 2.4, z: p.location.z + Math.sin(a) * r }; if (n % 3 === 0) fx(dim, "purge", w, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }); if (Math.random() < 0.5) { fx(dim, "etincelles_iem", w, { direction: { x: 0, y: 1, z: 0 } }); fx(dim, "arc_em", w); sound(dim, "brouille_queue", w, 0.7, 1.3); } if (n % 16 === 0) quiet(() => shake(p, 0.25, 0.6, "positional")); } }, 10); }
/** Une fois par seconde, tant que le cœur menace */
export function vivreFusion(F, L, dim) {
  if (F.hp > 0) { L.rompu = false; if (F.fus) F.fus = undefined; return; } const M = F.fus; if (!M) { if (Math.random() < 0.5) irradier(F, tour(F) ? REACTEUR : 1, 0.6); return; } if (jeu.b) { F.fus = undefined; return; }
  L.rompu = true; const c = coeur(F), t = --M.t, eau = noyageAuto(F); M.n = Math.max(0, (M.n ?? 0) + eau - 0.34); if (M.n >= NOYER) { noyer(undefined, F, 0); return; } irradier(F, tour(F) ? REACTEUR : 1, 3); fx(dim, "exp_flash", c, { taille: 1.4 + (DELAI - t) * 0.03 }); fx(dim, "coeur_onde", { ...c, y: c.y - 2.4 }, { taille: 1 + (DELAI - t) * 0.04 }); if (t < 25) fx(dim, "coeur_aspire", c, { taille: 4, couleur: { x: 1, y: 0.6, z: 0.3 } }); if (t < 20 && t % 2 === 0) fx(dim, "coeur_feu", { x: c.x + rnd(3), y: c.y + rnd(2), z: c.z + rnd(3) }, { taille: 0.7 }); for (let k = 0; k < 4; k++) fx(dim, "etincelles_iem", c, { direction: { x: rnd(1), y: rnd(1), z: rnd(1) } });
  sound(dim, t < 15 ? "alerte_critique" : "klaxon", c, 5, 0.7 + (DELAI - t) * 0.008); if (t % (t < 15 ? 1 : 4) === 0) for (const p of proches(F)) own(p, t < 15 ? "bip" : "sirene", t < 15 ? 0.8 : 0.35, t < 15 ? 1.4 : 1);
  if (t % 5 === 0 || t < 15) for (const p of proches(F)) { hud(p, (EN ? `§4§lCORE MELTDOWN §r§f${t} s §8- ${eau ? `the tanks are flooding it, ${Math.round((M.n / NOYER) * 100)}%` : "flood it with the tool, or get out"}` : `§4§lFUSION DU CŒUR §r§f${t} s §8- ${eau ? `les cuves le noient, ${Math.round((M.n / NOYER) * 100)} %` : "noie-le avec l'outil, ou sors"}`), 22); if (t < 15) quiet(() => shake(p, 0.2 + (15 - t) * 0.03, 0.6, "positional")); }
  if (t <= 0) sauter(F, dim);
}
/** L'outil, ou la console, noie le cœur : huit secondes de travail */
export function noyer(p, F, n = 0.5) {
  const M = F.fus; if (!M) return false; M.n = (M.n ?? 0) + n + 0.17; const dim = monde(F.d), c = coeur(F); for (let k = 0; k < 5; k++) fx(dim, "purge", { x: c.x + rnd(1.6), y: c.y - 1 + rnd(1), z: c.z + rnd(1.6) }, { direction: { x: rnd(1), y: 0.8, z: rnd(1) } }); sound(dim, "vapeur", c, 2, 0.8);
  if (M.n < NOYER) { if (p) hud(p, (EN ? `§bYou are flooding the core §f${Math.round((M.n / NOYER) * 100)}% §8- explosion in ${M.t} s` : `§bTu noies le cœur §f${Math.round((M.n / NOYER) * 100)} % §8- explosion dans ${M.t} s`), 20); return true; }
  F.fus = undefined; noter(F, (EN ? `Core flooded${p ? ` by ${p.name}` : ""}: explosion avoided` : `Cœur noyé${p ? ` par ${p.name}` : ""} : l'explosion est évitée`), "§a"); prevenir(F, (EN ? "§a§lCORE FLOODED §r§fexplosion avoided, the reactor still needs repairs" : "§a§lCŒUR NOYÉ §r§fl'explosion est évitée, il reste à réparer le réacteur"), "fin_alerte", 1); for (let k = 0; k < 40; k++) system.runTimeout(() => fx(dim, "vapeur", { x: c.x + rnd(5), y: c.y - 2 + Math.random() * 4, z: c.z + rnd(5) }, { direction: { x: rnd(0.4), y: 1, z: rnd(0.4) } }), k); sauverForts(); return true;
}
/** Tout le fond de la base part avec le cœur, et le reste prend feu */
function sauter(F, dim) {
  const c = coeur(F); void dim; void c; F.fus = undefined; noter(F, (EN ? "The core exploded" : "Le cœur a explosé"), "§4"); F.bat = 0; F.fil = Math.min(F.fil ?? 100, 20); const T = Date.now() + 45000; for (const b of bases) if (b.lot === F.id && (b.emp ?? 0) < T) b.emp = T; saveBases();
  const t = exploser(F, { casse: true, mortelle: true, feu: 100, filme: true }); system.runTimeout(() => prevenir(F, (EN ? "§4§lTHE CORE EXPLODED §r§cthe whole base is burning" : "§4§lLE CŒUR A EXPLOSÉ §r§ctoute la base brûle"), "alarme_combat", 1), t + 40); sauverForts();
}
/** Remise en route seule, longtemps après, une fois que rien ne brûle */
export function relance(F, L) { if (F.fus || Object.keys(F.feu ?? {}).length || arrete(F)) return; L.attente = (L.attente ?? 0) + 1; if (L.attente > 360) { L.attente = 0; L.rompu = false; soigner(F, 60); noter(F, (EN ? "Reactor restarted at 6%" : "Réacteur redémarré à 6 %"), "§a"); } }
/** Mise à feu volontaire, à la fin d'une évacuation */
export function saborder(F) { if (jeu.b || !(F.hp > 0)) return; const L = vie(F); if (L) L.rompu = false; F.hp = 0; rompre(F, (EN ? "Scuttling" : "Sabordage")); if (F.fus) F.fus.t = 10; }
