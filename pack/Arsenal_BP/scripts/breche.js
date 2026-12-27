import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { grand } from "./calme.js";
import { world, system } from "@minecraft/server";
import { add, gens, giveKit, hud, own, quiet, state } from "./main.js";
import { flat } from "./missiles.js";
import { friend } from "./radar.js";
import { COUL, enGuerre, equipeDe, jeu, treve } from "./equipes.js";
import { fortEn, pt, sauverForts, tousForts, vie } from "./forts.js";
import { COURANT, quandEtage, RADAR, tour } from "./etages.js";
import { blesser, coeur } from "./reacteur.js";
import { adversaires, cibleCanon } from "./canon.js";
import { parachuter } from "./terrain.js";
import { noter } from "./zones.js";
import { absent, occupe } from "./corps.js";
import { PLANS } from "./plans.js";
import { renaitre } from "./trois.js";
import { interdit, noyauVole } from "./partie.js";
const boucle = boucles("breche");

// ===================== LA BRÈCHE =====================
// Couper le radar ou le courant de l'ennemi, par un missile, un virus ou un sabotage, ouvre une brèche :
// quarante-cinq secondes sans DCA, ni Gatling, ni radar. Tout le monde est prévenu. Ensuite, deux minutes et demie de répit.
const DUREE = 900, REPIT = 150000;
/** Défense aveugle en ce moment ? */
export const aveugle = (F) => system.currentTick < (vie(F)?.br ?? 0);
export const resteBreche = (F) => Math.max(0, Math.ceil(((vie(F)?.br ?? 0) - system.currentTick) / 20));
const equipe = (F) => jeu.b?.eq.find((/** @type {any} */ e) => e.fort === F?.id);
const nomDe = (F) => { const e = equipe(F); return e ? `${COUL[e.c].c}${COUL[e.c].n}§r` : `§f${F.on}§r`; };
/** Annonce à toute la partie : un titre court, un son, et rien d'autre */
function annoncer(F, a, b, son, h = 1) { for (const p of gens()) if (p.dimension.id === F.d && (!jeu.b || equipeDe(p.id))) { own(p, son, 0.8, h); if (/** @type {any} */ (state(p)).scope || occupe(p)) hud(p, `${a} §r${b}`, 90); else quiet(() => grand(p, a, { subtitle: b, fadeInDuration: 4, stayDuration: 50, fadeOutDuration: 10 })); } }
export function breche(F, G, quoi, force = false) {
  const L = F && vie(F), B = jeu.b; if (!L || !(F.hp > 0) || (!force && (B?.phase !== "combat" || Date.now() < (F.brT ?? 0)))) return false;
  L.br = system.currentTick + DUREE; F.brT = Date.now() + REPIT; const n = nomDe(F);
  for (const p of gens()) { if (p.dimension.id !== F.d || (B && !equipeDe(p.id))) continue; const ami = friend(F.o, p.id); own(p, ami ? "alarme_combat" : "corne", 0.9); const a = ami ? (EN ? "§l§4BREACH AT HOME" : "§l§4BRÈCHE CHEZ NOUS") : (EN ? "§l§6BREACH" : "§l§6BRÈCHE"), b = ami ? (EN ? "§cno defenses, 45 seconds" : "§cplus de défense, 45 secondes") : (EN ? `§7the ${n} §7base is blind for 45 seconds: strike` : `§7la base ${n} §7est aveugle 45 secondes : frappe`); if (/** @type {any} */ (state(p)).scope || occupe(p)) hud(p, `${a} §r${b}`, 100); else quiet(() => grand(p, a, { subtitle: b, fadeInDuration: 4, stayDuration: 60, fadeOutDuration: 10 })); }
  noter(F, (EN ? `Breach: ${quoi}` : `Brèche : ${quoi}`), "§4"); if (G && G !== F) noter(G, (EN ? `Breach opened: ${quoi}` : `Brèche ouverte : ${quoi}`), "§a");
  for (const e of B?.eq ?? []) if (e.ia && e.fort !== F.id && !e.out) { e.next = Math.min(e.next ?? 1e9, (B.ecoule ?? 0) + 4); const A = tousForts().find((o) => o.id === e.fort); if (A) A.adv = F.id; } // l'ordinateur saute sur l'occasion
  return true;
}
system.run(() => { quandEtage.push((F, i, _n, qui, quoi, casse) => {
  if (i !== RADAR && i !== COURANT) return; if (!casse && quoi !== "Sabotage") return;
  const e = qui && equipeDe(qui); breche(F, e && tousForts().find((o) => o.id === e.fort), (EN ? `${i === RADAR ? "radar cut" : "power cut"}, ${String(quoi).toLowerCase()}` : `${i === RADAR ? "radar coupé" : "courant coupé"}, ${String(quoi).toLowerCase()}`));
}); });

// ===================== LES TROIS SITES DEHORS =====================
const SITES$ = () => ({
  oeil: { n: (EN ? "Observatory" : "Observatoire"), d: (EN ? "you see their players and the state of their air defense" : "tu vois leurs joueurs et l'état de leur DCA") },
  depot: { n: (EN ? "Depot" : "Dépôt"), d: (EN ? "your silos and air defense reload 40% faster" : "tes silos et ta DCA se rechargent 40 % plus vite") },
  brouil: { n: (EN ? "Jamming station" : "Station de brouillage"), d: (EN ? "their air defense hits a quarter less often" : "leur DCA touche un quart de moins") },
});
export let SITES = SITES$(); bilingue(SITES$, () => SITES, (v) => { SITES = v; });
/** Cette base tient-elle ce site ? */
export const tient = (F, k) => { const e = equipe(F); return !!e && !!jeu.b.zones?.some((/** @type {any} */ z) => z.k === k && z.e === e.c); };
/** Un adversaire tient-il la station de brouillage ? */
export const gene = (F) => { const e = equipe(F); return !!e && !!jeu.b.zones?.some((/** @type {any} */ z) => z.k === "brouil" && z.e && z.e !== e.c); };
export function placerSites(B, F_) {
  const n = F_.length, K = Object.keys(SITES), A = F_[0], C = F_[1], a0 = Math.atan2(A.z - B.c.z, A.x - B.c.x), L = Math.hypot(C.x - A.x, C.z - A.z) || 1, w = Math.max(50, Math.min(110, L * 0.32));
  return K.map((k, i) => { const u = n === 2 ? a0 + 1.5708 : a0 + 3.1416 / n + (i * 6.2832) / 3, r = n === 2 ? w * [0, -1, 1][i] : w * 0.8; return { k, x: Math.round(B.c.x + Math.cos(u) * r), z: Math.round(B.c.z + Math.sin(u) * r), n: SITES[k].n, e: 0, j: 0, p: 0 }; });
}

// ===================== LE RAID =====================
// Une capsule te dépose près de leur base. Descends à la centrale, arrache le noyau de secours, et rentre chez toi avec.
const DELAI = 75000, VOL = 250;
/** @type {Map<string, any>} */
const porteurs = new Map();
export const porteNoyau = (p) => porteurs.get(p.id);
export const attenteRaid = (F) => Math.max(0, Math.ceil(((F.raidT ?? 0) - Date.now()) / 1000));
/** Lance le raid ; renvoie la raison du refus, ou rien */
export function raid(p, F, G = cibleCanon(F) ?? adversaires(F)[0]) {
  if (!G) return (EN ? "No enemy base" : "Aucune base ennemie"); if (treve()) return (EN ? "Wait for the battle to start" : "Attends le début de la bataille"); { const w_ = interdit(p.id, "raid"); if (w_) return w_; } if (porteNoyau(p)) return (EN ? "First bring home the power cell you are carrying" : "Ramène d'abord le noyau que tu portes"); if (absent(p) || occupe(p)) return (EN ? "Not possible right now" : "Impossible maintenant"); const w = attenteRaid(F); if (w && jeu.b) return (EN ? `Next pod in ${w} s` : `Prochaine capsule dans ${w} s`);
  F.raidT = Date.now() + (jeu.b?.opts.v === "blackout" ? DELAI / 2 : DELAI); sauverForts(); if (jeu.b) giveKit(p, [["arsenal:grenade_fumigene", 4], ["arsenal:c4", 2]]);
  const R = PLANS[G.t].R, at = pt(G, tour(G) ? -20 : 0, 0, -R - 32); parachuter(p, { cx: Math.round(at.x), cz: Math.round(at.z), exact: true, ici: true, vise: { x: G.x, z: G.z } }); quiet(() => p.addEffect("speed", 700, { amplifier: 0, showParticles: false }));
  system.runTimeout(() => { if (p.isValid) hud(p, tour(G) ? (EN ? "§6§lRAID §r§fpower plant, floor 7: rip out the power cell with the tool, then walk home" : "§6§lRAID §r§fcentrale, étage 7 : arrache le noyau à l'outil, puis rentre à pied") : (EN ? "§6§lRAID §r§freactor: rip out the power cell with the tool, then walk home" : "§6§lRAID §r§fréacteur : arrache le noyau à l'outil, puis rentre à pied"), 160); }, 100); return undefined;
}
/** Ce joueur peut-il prendre le noyau de cette base maintenant ? */
export const volable = (p, G) => jeu.b?.phase === "combat" && !porteurs.has(p.id) && Date.now() >= (G.noyT ?? 0) && !!equipeDe(p.id);
/** Le noyau est arraché : appelé par l'outil, au bout du sabotage */
export function arracher(p, G) {
  if (!volable(p, G)) return; G.noyT = Date.now() + 200000; porteurs.set(p.id, { p, G, t: 0 });
  annoncer(G, (EN ? "§l§6POWER CELL STOLEN" : "§l§6NOYAU VOLÉ"), (EN ? `§f${p.name} §7is running from the ${nomDe(G)} base` : `§f${p.name} §7s'enfuit de la base ${nomDe(G)}`), "alarme_combat"); noter(G, (EN ? `Power cell stolen by ${p.name}` : `Noyau volé par ${p.name}`), "§4");
}
/** Dans une petite base, le noyau se prend directement sur le réacteur */
export function arracherPetit(p, F, now, spark) {
  if (tour(F) || !enGuerre() || Math.hypot(coeur(F).x - p.location.x, coeur(F).z - p.location.z) > 4.6 || Math.abs(coeur(F).y - p.location.y) > 5) return false; const L = vie(F), S = L.arr && now - L.arr.t < 40 ? L.arr : (L.arr = { n: 0, t: now });
  S.n++; S.t = now; spark(); hud(p, (EN ? `§6Power cell §f${"|".repeat(S.n)}§8${"|".repeat(Math.max(0, 11 - S.n))}` : `§6Noyau §f${"|".repeat(S.n)}§8${"|".repeat(Math.max(0, 11 - S.n))}`), 20); if (S.n >= 11) { L.arr = undefined; arracher(p, F); } return true;
}
const perdre = (p, V, t) => { porteurs.delete(p.id); annoncer(V.G, (EN ? "§l§7POWER CELL LOST" : "§l§7NOYAU PERDU"), t, "fin_alerte"); };
world.afterEvents.entityDie.subscribe(({ deadEntity: p }) => { const V = porteurs.get(p.id); if (V) perdre(V.p, V, (EN ? `§7it goes back to the ${nomDe(V.G)} base` : `§7il retourne dans la base ${nomDe(V.G)}`)); });
world.beforeEvents.playerLeave.subscribe(({ player }) => { porteurs.delete(player.id); });
boucle(() => {
  const B = jeu.b; if (!B) { porteurs.clear(); return; } if (B.phase !== "combat" || B.pause) return;
  for (const [, V] of porteurs) {
    const { p, G } = V, e = p.isValid && equipeDe(p.id), F = e && tousForts().find((o) => o.id === e.fort); if (!e || !F || !(G.hp > 0)) { porteurs.delete(p.id); continue; } V.t++;
    for (const q of gens()) if (q.id !== p.id && friend(G.o, q.id) && q.dimension.id === p.dimension.id) quiet(() => q.spawnParticle("arsenal:cible", add(p.location, { x: 0, y: 1, z: 0 }))); // les volés voient le voleur
    if (V.t % 3 === 0) hud(p, (EN ? `§6Power cell on your back §8- §f${e.out && e.reb ? "bring it back to the camp" : "go home"}, ${Math.round(flat(p.location, e.out && e.reb ? e.reb : F))} blocks` : `§6Noyau sur le dos §8- §f${e.out && e.reb ? "rapporte-le au camp" : "rentre chez toi"}, ${Math.round(flat(p.location, e.out && e.reb ? e.reb : F))} blocs`), 30);
    if (V.t > 420) { perdre(p, V, (EN ? "§7it cooled down on the way" : "§7il s'est refroidi en route")); continue; }
    if (e.out ? !e.reb || flat(p.location, e.reb) > 6 : fortEn(p.dimension.id, p.location, 3) !== F) continue;
    porteurs.delete(p.id); annoncer(G, (EN ? "§l§6RAID SUCCESSFUL" : "§l§6RAID RÉUSSI"), (EN ? `§7the ${nomDe(G)} §7reactor loses a quarter of its strength` : `§7le réacteur ${nomDe(G)} §7perd un quart de sa force`), "elimine"); const s = B.st[p.id]; if (s) s.raid = (s.raid ?? 0) + 1; blesser(G, VOL, p.id, (EN ? "Power cell stolen" : "Noyau volé")); { const s = jeu.b?.st[p.id]; if (s) s.vol = (s.vol ?? 0) + 1; } noyauVole(e, G); if (e.out) renaitre(e, p);
  }
}, 20);
/** L'observatoire : toutes les trois secondes, les ennemis apparaissent à travers les murs */
boucle(() => {
  const B = jeu.b; if (B?.phase !== "combat" || B.pause) return; const z = B.zones?.find((/** @type {any} */ o) => o.k === "oeil" && o.e), e = z && B.eq.find((/** @type {any} */ o) => o.c === z.e); if (!e) return;
  const moi = gens().filter((p) => e.ids.includes(p.id) && !absent(p)), eux = gens().filter((p) => p.dimension.id === B.d && equipeDe(p.id) && !e.ids.includes(p.id)); for (const p of moi) for (const q of eux) quiet(() => p.spawnParticle("arsenal:cible", add(q.location, { x: 0, y: 1, z: 0 })));
}, 12);
