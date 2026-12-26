import { EN } from "./langue.js";
import { world, system, EntityDamageCause } from "@minecraft/server";
import { fx, hud, own, quiet, rnd, sound, state, monde } from "./main.js";
import { fortEn, local, pt, sauverForts, vie } from "./forts.js";
import { COURANT, MUNITIONS, quandEtage, REACTEUR, tour } from "./etages.js";
import { coeur, soigner } from "./reacteur.js";
import { jeu, simple } from "./equipes.js";
import { assecher, chutes, clapoter, couler, toutSecher } from "./nappes.js";
import { alim, puissance } from "./courant.js";
import { attaquer, brule } from "./feu.js";
import { confine, dedans, libres, mortel, nomZone, noter, prevenir, zones } from "./zones.js";
import { PLANS } from "./plans.js";

// ===================== L'EAU DE LA BASE =====================
// Des cuves entourent le réacteur, réparties sur deux circuits. Si le cœur rompt, elles se vident dessus toutes seules, par gravité : même sans courant.
// Deux circuits pleins suffisent, un seul ne fait que gagner du temps. L'eau peut aussi venir d'une conduite crevée et noyer un étage.
export const fond = (F) => (tour(F) ? REACTEUR : 1);
export const aCuves = (F) => !!PLANS[F.t]?.cuves;
export function cuves(F) { F.ck ??= [0, 0]; return (F.cu ??= [100, 100]); }
export const niveau = (F, i) => F.ino?.[i] ?? 0;
/** Cuves d'un circuit : trois de chaque côté dans la grande base, une dans les petites */
const duCircuit = (F, j) => PLANS[F.t].cuves.filter((/** @type {any[]} */ c, /** @type {number} */ i) => (c[5] ?? i) === j);
/** Vitres d'un circuit, étage par étage */
const cases = (F, j, k) => { const l = []; for (const [cx, y, cz, r] of duCircuit(F, j)) for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) l.push(pt(F, x, y + k, z)); return l; };
/** Les cuves sont indestructibles : aucune arme ne les perce */
export const percee = (_F, _L, _j) => false;
/** Met les vitres au niveau de l'eau */
function vitres(F, L, dim, j, force) {
  const H = PLANS[F.t].cuves[j][4], v = (cuves(F)[j] * H) / 100, M = ((L.cn ??= [])[j] ??= []);
  for (let k = 0; k < H; k++) { const e = v >= k + 0.95 ? 2 : v > k + 0.15 ? 1 : 0; if (M[k] === e && !force) continue; let vu = true; for (const l of cases(F, j, k)) quiet(() => { const b = dim.getBlock(l); if (!b) { vu = false; return; } if (b.typeId === "arsenal:cuve" && b.permutation.getState(/** @type {any} */ ("arsenal:eau")) !== e) b.setPermutation(b.permutation.withState(/** @type {any} */ ("arsenal:eau"), e)); }); if (vu) M[k] = e; }
}
const monter = (F, i, n) => { F.ino ??= {}; F.ino[i] = Math.min(100, (F.ino[i] ?? 0) + n); };
const clapot = (dim, w, v = 1, h = 1) => quiet(() => dim.playSound("bucket.empty_water", w, { volume: v, pitch: h }));
const CIRCUIT = (F, k) => (tour(F) ? (k > 1 ? (EN ? "six tanks" : "six cuves") : (EN ? "three tanks" : "trois cuves")) : k > 1 ? (EN ? "two tanks" : "deux cuves") : (EN ? "one tank" : "une cuve"));

// ===================== NOYAGE AUTOMATIQUE =====================
/** Une seconde de noyage pendant la fusion : ce que les cuves apportent, sur huit nécessaires */
export function noyageAuto(F) {
  const L = vie(F); if (!L || !aCuves(F) || F.noy === 0) return 0; const C = cuves(F), dim = monde(F.d); let n = 0;
  for (const j of [0, 1]) { if (C[j] <= 0 || percee(F, L, j)) continue; C[j] = Math.max(0, C[j] - 5); n += 0.45; monter(F, fond(F), 2.4); }
  if (n) { if (!L.noie) { L.noie = 1; const k = n > 0.5 ? 2 : 1; noter(F, (EN ? `Automatic flooding: ${CIRCUIT(F, k)} onto the core` : `Noyage automatique : ${CIRCUIT(F, k)} sur le cœur`), "§b"); prevenir(F, k > 1 ? (EN ? `§b§lAUTOMATIC FLOODING §r§f${CIRCUIT(F, 2)} are emptying onto the core` : `§b§lNOYAGE AUTOMATIQUE §r§f${CIRCUIT(F, 2)} se vident sur le cœur`) : (EN ? `§b§lAUTOMATIC FLOODING §r§6only ${CIRCUIT(F, 1)}: you have to help with the tool` : `§b§lNOYAGE AUTOMATIQUE §r§6${CIRCUIT(F, 1)} seulement : il faut aider avec l'outil`), "sirene", 0.8); } L.jet = system.currentTick + 26; chutes(F, dim, true); arroser(F, dim); } else if (L.noie === 1) { L.noie = 2; prevenir(F, (EN ? "§6§lTANKS EMPTY §r§ffinish with the tool, or evacuate" : "§6§lCUVES VIDES §r§ffinis à l'outil, ou évacue"), "alerte_critique", 0.9); }
  return n;
}
/** Le bruit et la vapeur de l'eau sur le cœur */
function arroser(F, dim) {
  const c = coeur(F); clapot(dim, c, 4, 0.6); sound(dim, "vapeur", c, 4, 0.7); for (let k = 0; k < 20; k += 2) system.runTimeout(() => { for (let q = 0; q < 3; q++) { const a = Math.random() * 6.283; fx(dim, q ? "vapeur" : "purge", { x: c.x + Math.cos(a) * 1.8, y: c.y - 1.6 + Math.random() * 2, z: c.z + Math.sin(a) * 1.8 }, { direction: { x: Math.cos(a) * 0.5, y: 1, z: Math.sin(a) * 0.5 } }); } }, k);
}
/** Le cœur chauffe sans être rompu : une injection, une seule fois par remplissage */
function injecter(F, L, dim, now) {
  const C = cuves(F), bonnes = [0, 1].filter((j) => !percee(F, L, j) && C[j] >= 45); if (!bonnes.length) return false;
  for (const j of bonnes) C[j] -= 45; L.froid = now + 200 * bonnes.length; L.jet = now + 70; chutes(F, dim, true); monter(F, fond(F), 11 * bonnes.length); soigner(F, 20 * bonnes.length); for (const k of [0, 22, 44]) system.runTimeout(() => arroser(F, dim), k);
  noter(F, (EN ? "Emergency injection on the core" : "Injection de secours sur le cœur"), "§b"); prevenir(F, (EN ? `§b§lEMERGENCY INJECTION §r§fthe core takes half damage, ${10 * bonnes.length} s` : `§b§lINJECTION DE SECOURS §r§fle cœur encaisse moitié moins, ${10 * bonnes.length} s`), "vapeur", 0.9); return true;
}
/** Ce que le cœur encaisse vraiment, entre l'arrêt d'urgence et l'eau froide */
export const amorti = (F) => (F.scr > 0 ? 0.35 : 1) * (system.currentTick < (vie(F)?.froid ?? 0) ? 0.55 : 1);

// ===================== ARRÊT D'URGENCE =====================
export const ARRET = 90, REPOS = 300;
/** Raison du refus, ou undefined si c'est fait */
export function arretUrgence(F, qui) {
  if (!(F.hp > 0)) return (EN ? "The core has already ruptured" : "Le cœur est déjà rompu"); if (F.scr > 0) return (EN ? "Already shut down" : "Déjà à l'arrêt"); if (F.scrA > 0) return (EN ? `Rods being raised, ${Math.ceil(F.scrA)} s left` : `Barres en cours de remontée, encore ${Math.ceil(F.scrA)} s`); if ((F.bat ?? 100) < 30) return (EN ? "Batteries too low: the base would go dark" : "Batteries trop basses : la base serait dans le noir");
  F.scr = ARRET; const c = coeur(F), dim = monde(F.d); sound(dim, "tube_verrou", c, 5, 0.5); sound(dim, "rotation_fin", c, 5, 0.5); for (let k = 0; k < 6; k++) system.runTimeout(() => { sound(dim, "impact_metal", c, 3, 0.6 - k * 0.04); fx(dim, "etincelles_iem", c, { direction: { x: rnd(1), y: 1, z: rnd(1) } }); }, k * 4);
  noter(F, (EN ? `Emergency reactor shutdown${qui ? `, by ${qui}` : ""}` : `Arrêt d'urgence du réacteur${qui ? `, par ${qui}` : ""}`), "§b"); prevenir(F, (EN ? `§b§lEMERGENCY SHUTDOWN §r§f${ARRET} s on batteries, the core takes three times less damage` : `§b§lARRÊT D'URGENCE §r§f${ARRET} s sur batteries, le cœur encaisse trois fois moins`), "corne", 0.9); sauverForts(); return undefined;
}
export function redemarrer(F, force) { if (!(F.scr > 0)) return; F.scr = 0; F.scrA = REPOS; noter(F, force ? (EN ? "Batteries empty: the reactor restarts by itself" : "Batteries vides : le réacteur redémarre seul") : (EN ? "Reactor restarted after the emergency shutdown" : "Réacteur relancé après l'arrêt d'urgence"), "§a"); prevenir(F, (EN ? "§a§lREACTOR RESTARTED" : "§a§lRÉACTEUR RELANCÉ"), "deploiement_radar", 0.8); sauverForts(); }

// ===================== INONDATIONS =====================
export const portesEtanches = (F, i) => F.por !== 0 && niveau(F, i) > 30;
/** Une conduite crève : elle coule tant qu'on ne la soude pas, ou que la vanne ne s'est pas fermée */
export function crever(F, i, w) {
  const l = libres(F, i); if (simple(F) || !aCuves(F) || !l.length || F.fui?.[i]) return; const c = w ? l.reduce((a, b) => (Math.hypot(b[0] - w[0], b[2] - w[1]) < Math.hypot(a[0] - w[0], a[2] - w[1]) ? b : a)) : l[Math.floor(Math.random() * l.length)];
  F.fui ??= {}; F.fui[i] = { t: 45, x: c[0], y: c[1], z: c[2] }; noter(F, (EN ? `Burst pipe, ${nomZone(F, i)}` : `Conduite crevée, ${nomZone(F, i)}`), "§9"); prevenir(F, (EN ? `§9§lBURST PIPE §r§f${nomZone(F, i)} §8- weld it with the tool` : `§9§lCONDUITE CREVÉE §r§f${nomZone(F, i)} §8- à souder avec l'outil`), "alerte_critique", 0.7);
}
system.run(() => quandEtage.push((F, i, d, _q, quoi) => { if (i < REACTEUR && d >= 24 && quoi !== (EN ? "Fire" : "Incendie") && quoi !== (EN ? "Core explosion" : "Explosion du cœur") && Math.random() < 0.3) crever(F, i); }));
/** Outil près d'une fuite ; vrai si le coup a servi */
export function colmater(p, F, spark) {
  const L = vie(F); if (!L || !aCuves(F)) return false;
  for (const [k, o] of Object.entries(F.fui ?? {})) { const w = pt(F, o.x, o.y, o.z); if (Math.hypot(w.x - p.location.x, w.z - p.location.z) > 5 || Math.abs(w.y - p.location.y) > 3) continue; o.t -= 9; spark(); if (o.t <= 0) { delete F.fui[k]; noter(F, (EN ? `Pipe welded by ${p.name}, ${nomZone(F, Number(k))}` : `Conduite soudée par ${p.name}, ${nomZone(F, Number(k))}`), "§a"); own(p, "menu_ok"); hud(p, (EN ? "§aPipe welded §8- the pumps are draining the floor" : "§aConduite soudée §8- les pompes vident l'étage"), 50); } else hud(p, (EN ? `§9Welding the pipe §f${Math.round((1 - o.t / 45) * 100)}%` : `§9Soudure de la conduite §f${Math.round((1 - o.t / 45) * 100)} %`), 20); return true; }
  return false;
}
/** Une explosion près d'une cuve : elle sonne, et c'est tout */
export function heurter(_F, _pos, _power) {}
/** Même la pioche n'y peut rien */
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (ev.block.typeId !== "arsenal:cuve") return; const l = ev.block.location, d = ev.dimension.id, p = ev.player; if (!fortEn(d, l)) return; ev.cancel = true; system.run(() => { own(p, "impact_metal", 0.8, 1.3); hud(p, (EN ? "§7Armored tank §8- indestructible, aim at the core" : "§7Cuve blindée §8- indestructible, vise le cœur"), 40); }); });

// ===================== UNE FOIS PAR SECONDE =====================
export function vivreEau(F, L, dim, now) {
  if (!aCuves(F)) return; const C = cuves(F), Z = fond(F), l = dedans(F), pompe = alim(F, "eau"), T = tour(F);
  for (const j of [0, 1]) {
    if (!F.fus && pompe && C[j] < 100) C[j] = Math.min(100, C[j] + (jeu.b ? 0.09 : 0.22)); // en bataille, une vingtaine de minutes pour se remplir : les cuves ne sauvent pas le cœur deux fois de suite
    vitres(F, L, dim, j, now % 200 < 20);
  }
  if (!F.fus && L.noie) L.noie = 0;
  if (F.noy !== 0 && F.hp > 0 && F.hp < 300 && !(F.scr > 0) && now > (L.froid ?? 0) + 40) injecter(F, L, dim, now);
  if (F.scr > 0) { F.scr--; if (!(F.hp > 0)) F.scr = 0; else if (F.scr <= 0) { F.scr = 0.01; redemarrer(F); } else if ((F.bat ?? 0) < 3) redemarrer(F, true); } else if (F.scrA > 0) F.scrA--;
  if (jeu.b && String(F.o).startsWith("ia:") && F.hp > 0 && F.hp < 180 && (F.bat ?? 100) > 70 && !(F.scr > 0) && !(F.scrA > 0)) arretUrgence(F);
  // --- conduites crevées
  for (const [k, o] of Object.entries(F.fui ?? {})) {
    const i = Number(k); o.t -= confine(F, i) ? 3 : 1; monter(F, i, 1.6); if (o.t <= 0) { delete F.fui[k]; noter(F, (EN ? `Valve closed, ${nomZone(F, i)}` : `Vanne fermée, ${nomZone(F, i)}`), "§7"); continue; }
      }
  // --- niveaux : pompes, puis débordement vers l'étage du dessous
  for (const k of Object.keys(F.ino ?? {})) {
    const i = Number(k); let v = F.ino[i] - (pompe ? 1.1 : 0.1); if (T && i < REACTEUR && v > 25 && !portesEtanches(F, i) && !confine(F, i)) { v -= 0.5; monter(F, i + 1, 0.4); }
    if (v > 18 && brule(F, i) > 0) attaquer(F, i, 14);
    const av = L.inoV?.[i] ?? 0; (L.inoV ??= {})[i] = v; if (av < 30 && v >= 30) { noter(F, (EN ? `Flooding, ${nomZone(F, i)}` : `Inondation, ${nomZone(F, i)}`), "§9"); prevenir(F, (EN ? `§9§lFLOODING §r§f${nomZone(F, i)}${F.por !== 0 && T && i < REACTEUR ? " §8- watertight doors closed" : ""}` : `§9§lINONDATION §r§f${nomZone(F, i)}${F.por !== 0 && T && i < REACTEUR ? " §8- portes étanches fermées" : ""}`), "sirene", 0.6); }
    if (T && i < REACTEUR) { F.nox ??= {}; if (v > 55 && !F.nox[i]) { F.nox[i] = 1; noter(F, (EN ? `Machine flooded, ${nomZone(F, i)}` : `Équipement noyé, ${nomZone(F, i)}`), "§c"); prevenir(F, (EN ? `§9§lMACHINE FLOODED §r§c${nomZone(F, i)} §8- it will restart once the water is pumped out` : `§9§lÉQUIPEMENT NOYÉ §r§c${nomZone(F, i)} §8- il repartira une fois l'eau pompée`), "alarme_combat", 0.7); sound(dim, "iem", pt(F, zones(F)[i].o[0], zones(F)[i].o[1] + 1, zones(F)[i].o[2]), 2, 0.8); } else if (F.nox[i] && v < 35) { delete F.nox[i]; noter(F, (EN ? `Machine running again, ${nomZone(F, i)}` : `Équipement remis en marche, ${nomZone(F, i)}`), "§a"); prevenir(F, (EN ? `§aMachine running again, ${nomZone(F, i)}` : `§aÉquipement remis en marche, ${nomZone(F, i)}`), "servo", 0.6); } }
    if (v <= 0) { delete F.ino[i]; delete L.inoV[i]; } else F.ino[i] = v;
  }
  couler(F, L, dim); clapoter(F, dim); if (F.cas && now > (L.jet ?? 0)) chutes(F, dim, false);
  if (now % 80 < 20) assecher(F, L, dim, (/** @type {number} */ i) => { noter(F, (EN ? `Water seeping in, ${nomZone(F, i)}: the pump is drying it` : `Eau infiltrée, ${nomZone(F, i)} : la pompe assèche`), "§9"); prevenir(F, (EN ? `§9Water seeping in, ${nomZone(F, i)} §8- the pump is drying it` : `§9Eau infiltrée, ${nomZone(F, i)} §8- la pompe assèche`), "alerte_critique", 0.4); });
  // --- l'eau conduit le courant : dans la salle électrique, tant que le réacteur alimente, elle tue
  if (T && puissance(F) > 0 && niveau(F, COURANT) > 6) for (const { p, i } of l) if (i === COURANT && quiet(() => p.isInWater)) { hud(p, (EN ? "§e§lTHE WATER IS ELECTRIFIED §r§fget out, or cut the power" : "§e§lL'EAU EST SOUS TENSION §r§fsors, ou coupe le courant"), 24); own(p, "brouille", 0.8); fx(dim, "arc_em", { ...p.location, y: p.location.y + 0.6 }); if (mortel(p)) quiet(() => p.applyDamage(4, { cause: EntityDamageCause.lightning })); }
  if (T) gazInerte(F, L, dim, l);
}

// ===================== GAZ EXTINCTEUR DU DÉPÔT DE MUNITIONS =====================
function gazInerte(F, L, dim, l) {
  F.gx ??= 100; const i = MUNITIONS, ici = l.filter((o) => o.i === i);
  if (L.gt > 0) {
    L.gt--; const reste = L.gt - 8, c = pt(F, zones(F)[i].o[0], zones(F)[i].s + 2, zones(F)[i].o[2]);
    if (reste > 0) { sound(dim, "klaxon", c, 3, 1.2); for (const { p } of ici) hud(p, (EN ? `§f§lEXTINGUISHING GAS IN ${reste} s §r§cleave the floor` : `§f§lGAZ EXTINCTEUR DANS ${reste} s §r§csors de l'étage`), 22); return; }
    if (reste === 0) { sound(dim, "vapeur", c, 5, 0.6); noter(F, (EN ? "Extinguishing gas released in the ammo depot" : "Gaz extincteur lâché dans les munitions"), "§f"); } for (let k = 0; k < 14; k++) { const q = libres(F, i)[Math.floor(Math.random() * libres(F, i).length)]; if (q) fx(dim, k % 3 ? "purge" : "vapeur", pt(F, q[0], q[1] + 2.4, q[2]), { direction: { x: rnd(0.4), y: -1, z: rnd(0.4) } }); } if (brule(F, i) > 0) attaquer(F, i, 40);
    for (const { p } of ici) { hud(p, (EN ? "§f§lNO OXYGEN §r§cthe mask won't help, get out" : "§f§lPLUS D'OXYGÈNE §r§cle masque n'y peut rien, sors"), 22); quiet(() => p.addEffect("blindness", 40, { showParticles: false })); if (mortel(p)) quiet(() => p.applyDamage(3, { cause: EntityDamageCause.suffocation })); } return;
  }
  if (F.gx < 100) F.gx = Math.min(100, F.gx + 0.15); if (F.gaz !== 0 && brule(F, i) >= 18 && F.gx >= 50) { F.gx -= 50; L.gt = 13; prevenir(F, (EN ? "§f§lEXTINGUISHING GAS §r§fammo depot, in 5 seconds" : "§f§lGAZ EXTINCTEUR §r§fdépôt de munitions, dans 5 secondes"), "alerte_critique", 0.8); }
}

/** Tout remettre à neuf, au début d'une bataille */
export function remplirEau(F) { F.cu = [100, 100]; F.ck = [0, 0]; F.ino = {}; F.fui = {}; F.nox = {}; F.gx = 100; F.scr = 0; F.scrA = 0; const L = vie(F); if (L) { L.froid = 0; L.noie = 0; L.gt = 0; L.cn = []; } toutSecher(F); }
export const inondes = (F) => Object.entries(F.ino ?? {}).filter(([, v]) => v > 6).map(([i, v]) => ({ i: Number(i), v }));
