import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { grand } from "./calme.js";
import { world, system } from "@minecraft/server";
import { ask, countAmmo, creative, fx, gens, hud, own, quiet, rnd, sound, state, takeAmmo } from "./main.js";
import { ActionFormData } from "@minecraft/server-ui";
import { flat } from "./missiles.js";
import { friend } from "./radar.js";
import { fortEn, neuf, pt, salle, sauverForts, tousForts, vie } from "./forts.js";
import { marche, SERVEURS, tour } from "./etages.js";
import { alim } from "./courant.js";
import { adversaires, autreCible, cibleCanon } from "./canon.js";
import { fauxMissiles } from "./assaut.js";
import { cameraMenu, pirater } from "./cameras.js";
import { breche } from "./breche.js";
import { ravitailler } from "./soutien.js";
import { poste } from "./equipage.js";
import { COUL, jeu, simple, treve } from "./equipes.js";
import { jauge } from "./reacteur.js";
import { absent, occupe } from "./corps.js";
import { panneau } from "./menus.js";
import { equipe, noter, prevenir } from "./zones.js";
const boucle = boucles("cyber");

// ===================== GUERRE INFORMATIQUE =====================
// Chaque base a un pare-feu et un antivirus. On attaque un système à la fois, à distance ou avec une clé plantée sur place.
/** co : ce que l'isolement coupe pendant qu'il dure */
const SYSTEMES$ = () => ({
  cameras: { n: (EN ? "Cameras" : "Caméras"), i: "camera", co: [], v: "aveugle" }, radar: { n: "Radar", i: "radar", co: ["radar"], v: "fantomes" }, dca: { n: (EN ? "Turret guidance" : "Guidage des tourelles"), i: "dca", co: ["dca"], v: "parasite" }, courant: { n: (EN ? "Power grid" : "Réseau électrique"), i: "detonateur", co: ["bouclier", "laser", "canon", "bornes"], v: "surcharge" },
  portes: { n: (EN ? "Doors" : "Portes"), i: "centre", co: ["portes"], v: "verrou" }, air: { n: "Ventilation", i: "masque", co: ["air"], v: "etouffeur" }, ecrans: { n: (EN ? "Consoles" : "Pupitres"), i: "tablette", co: ["ecrans"], v: "rancon" },
});
export let SYSTEMES = SYSTEMES$(); bilingue(SYSTEMES$, () => SYSTEMES, (v) => { SYSTEMES = v; });
const VIRUS$ = () => ({
  espion: { n: (EN ? "Spy" : "Espion"), s: "cameras", d: (EN ? "you see and turn all their cameras, without them knowing" : "tu vois et tu orientes toutes leurs caméras, sans qu'ils le sachent"), i: "camera" },
  aveugle: { n: (EN ? "Blinder" : "Aveugleur"), s: "cameras", d: (EN ? "their cameras and wall of screens go blank" : "leurs caméras et leur mur d'écrans n'affichent plus rien"), i: "grenade_flash" },
  fantomes: { n: (EN ? "Ghosts" : "Fantômes"), s: "radar", d: (EN ? "fake missiles on their radar: their air defense fires at nothing" : "de faux missiles sur leur radar : leur DCA tire dans le vide"), i: "leurres" },
  parasite: { n: "Parasite", s: "dca", d: (EN ? "their interceptors hit half as often" : "leurs intercepteurs touchent deux fois moins"), i: "intercepteur" },
  surcharge: { n: (EN ? "Overload" : "Surcharge"), s: "courant", d: (EN ? "eats a third of their power: no more shield or cannon" : "mange un tiers de leur courant : plus de bouclier ni de canon"), i: "m_iem" },
  verrou: { n: (EN ? "Lock" : "Verrou"), s: "portes", d: (EN ? "their doors open for you, and no longer for them" : "leurs portes s'ouvrent pour toi, et plus pour eux"), i: "centre" },
  etouffeur: { n: (EN ? "Choker" : "Étouffeur"), s: "air", d: (EN ? "the air turns toxic on their floors, filters are useless" : "l'air devient toxique dans leurs étages, les filtres ne servent plus"), i: "grenade_fumigene" },
  rancon: { n: (EN ? "Ransom" : "Rançon"), s: "ecrans", d: (EN ? "consoles blocked: they clean it up, or give you a full reload" : "pupitres bloqués : ils nettoient, ou ils te cèdent un rechargement complet"), i: "piece" },
  ver: { n: (EN ? "Worm" : "Ver"), s: "", p: 45, d: (EN ? "copies itself to another system every 45 seconds" : "se recopie sur un autre système toutes les 45 secondes"), i: "nuee_drones" },
});
export let VIRUS = VIRUS$(); bilingue(VIRUS$, () => VIRUS, (v) => { VIRUS = v; });
export const CLE = "arsenal:cle_virus", SOIN = "arsenal:cle_antivirus";
const VOIT = [0, 0.03, 0.06, 0.11];
const NETTOIE = [0, 1.1, 1.9, 3.2];
const ISOLE = 25;
const REDEMARRE = 15;
const RESEAU = ["cameras", "radar", "ecrans"];
const NIVEAUX$ = () => ([(EN ? "none" : "aucun"), (EN ? "basic" : "de base"), (EN ? "reinforced" : "renforcé"), (EN ? "military" : "militaire")]);
let NIVEAUX = NIVEAUX$(); bilingue(NIVEAUX$, () => NIVEAUX, (v) => { NIVEAUX = v; });
/** pf : pare-feu, av : niveau de l'antivirus, s : systèmes infectés, iso : systèmes isolés (secondes), reb : redémarrage en cours */
export const cyDe = (F) => (F.cy ??= { pf: 100, av: 1, s: {}, iso: {}, reb: 0 });
export const cyberOn = () => !jeu.b || jeu.b.opts.cyber !== false;
/** Virus actif sur ce système ; v : seulement celui-là */
export function infecte(F, s, v) { const x = F?.cy?.s?.[s]; return x && !(x.inc > 0) && (!v || x.v === v) ? x : undefined; }
export const isole = (F, s) => (F?.cy?.iso?.[s] ?? 0) > 0 || ((F?.cy?.reb ?? 0) > 0 && RESEAU.includes(s));
/** Postes électriques coupés par un isolement ou un redémarrage */
export function coupes(F) { const C = F?.cy; if (!C) return []; const l = C.reb > 0 ? ["radar", "ecrans"] : []; for (const s of Object.keys(C.iso ?? {})) if (C.iso[s] > 0) l.push(...(SYSTEMES[s]?.co ?? [])); return l; }
/** Une porte de cette base s'ouvre-t-elle pour ce joueur ? Un verrou inverse les rôles */
export function passe(F, p) { const x = infecte(F, "portes"); return x ? friend(x.o, p.id) : friend(F.o, p.id); }
/** Ce camp voit-il par les caméras de cette base ? */
export const espionne = (lot, id) => { const F = tousForts().find((o) => o.id === lot), x = infecte(F, "cameras", "espion"); return !!x && friend(x.o, id); };
export const camerasOk = (lot) => { const F = tousForts().find((o) => o.id === lot); return !F?.cy || (!infecte(F, "cameras", "aveugle") && !isole(F, "cameras")); };
export const decouverts = (F) => Object.entries(F?.cy?.s ?? {}).filter(([, x]) => /** @type {any} */ (x).vu);
/** Intrusions en cours contre cette base */
const assaillants = (F) => tousForts().filter((G) => G.cyA?.g === F.id);
const campDe = (o) => gens().filter((p) => friend(o, p.id)), baseDe = (id) => tousForts().find((o) => o.id === id), nomDe = (F) => { const e = jeu.b?.eq.find((/** @type {any} */ q) => q.fort === F?.id); return e ? `${COUL[e.c].c}${COUL[e.c].n}§r` : `§f${F?.on ?? "?"}§r`; };
const sousTitre = (F, a, t) => { for (const p of equipe(F)) if (!occupe(p) && !(/** @type {any} */ (state(p))).scope) quiet(() => grand(p, a, { subtitle: t, fadeInDuration: 3, stayDuration: 50, fadeOutDuration: 10 })); };
const libre = (p) => !!p && creative(p) && !jeu.b;
/** Une amélioration par minute et par sorte ; renvoie les secondes restantes, ou 0 si c'est fait */
const patience = (p, F, k) => { if (libre(p)) return 0; const w = Math.ceil(((F.pat?.[k] ?? 0) - Date.now()) / 1000); if (w > 0) return w; (F.pat ??= {})[k] = Date.now() + 60000; return 0; };
/** Base visée : l'adversaire choisi ; hors bataille et sans ennemi, sa propre base, pour s'entraîner */
export const cibleCyber = (F, p) => cibleCanon(F) ?? (libre(p) ? F : undefined);

// ===================== ATTAQUER =====================
/** Lance une intrusion à distance ; renvoie un texte d'erreur, ou rien si c'est parti */
export function lancerCyber(F, v, G, p) {
  if (!cyberOn()) return (EN ? "Hacking is disabled for this match" : "Le piratage est coupé pour cette partie"); if (treve()) return (EN ? "Preparation: wait for the battle to start" : "Préparation : attends le début de la bataille"); if (!G || G.puits) return (EN ? "No base to hack" : "Aucune base à pirater"); if (!(F.hp > 0)) return (EN ? "Reactor offline: no network" : "Réacteur à l'arrêt : plus de réseau"); if (!alim(F, "ecrans") || isole(F, "ecrans")) return (EN ? "Your consoles are down" : "Tes pupitres sont coupés");
  if (F.cyA) return (EN ? "An intrusion is already running" : "Une intrusion est déjà en cours"); const w = Math.ceil(((F.cyT ?? 0) - Date.now()) / 1000); if (w > 0 && !libre(p)) return (EN ? `${w} s before the next intrusion` : `Encore ${w} s avant la prochaine intrusion`);
  F.cyA = { v, g: G.id, p: 0, par: p?.name ?? F.on, vu: 0, k: 0 }; sauverForts(); noter(F, (EN ? `Intrusion started: ${VIRUS[v].n}` : `Intrusion lancée : ${VIRUS[v].n}`), "§5"); return undefined;
}
const duree = (F, G) => (14 + Math.max(0, cyDe(G).pf) * 0.36) * (marche(F, SERVEURS) ? 1 : 1.8);
function avancerIntrusion(F) {
  const A = F.cyA, G = baseDe(A.g); if (!G || !(F.hp > 0) || (G !== F && !(G.hp > 0)) || !cyberOn()) { F.cyA = undefined; return; } if (!alim(F, "ecrans") || cyDe(G).reb > 0) { rompreLiaison(F, cyDe(G).reb > 0 ? (EN ? "their network restarted" : "leur réseau a redémarré") : (EN ? "your consoles are down" : "tes pupitres sont coupés")); return; }
  A.p = Math.min(100, A.p + 100 / duree(F, G)); const C = cyDe(G), q = Math.floor(A.p / 25);
  if (q > A.k && A.p < 100) { A.k = q; for (const p of campDe(F.o)) if (!occupe(p)) { own(p, "radar_bip", 0.4, 0.8 + q * 0.15); hud(p, (EN ? `§5Intrusion ${jauge(A.p / 100, 14, "§5")} §f${Math.round(A.p)}% §8- ${VIRUS[A.v].n}` : `§5Intrusion ${jauge(A.p / 100, 14, "§5")} §f${Math.round(A.p)} % §8- ${VIRUS[A.v].n}`), 45); } }
  if (!A.vu && Math.random() < VOIT[C.av] * veille(G)) { A.vu = 1; noter(G, (EN ? "Cyber intrusion spotted" : "Intrusion informatique repérée"), "§5"); prevenir(G, (EN ? "§5§lCYBER INTRUSION §r§fsomeone is forcing your firewall §8- Antivirus console: cut the link" : "§5§lINTRUSION INFORMATIQUE §r§fquelqu'un force ton pare-feu §8- console Antivirus : couper la liaison"), "alerte_critique", 0.7); sousTitre(G, "§5INTRUSION", (EN ? "§fsomeone is forcing your firewall" : "§fquelqu'un force ton pare-feu")); }
  if (A.p < 100) return; F.cyA = undefined; F.cyT = Date.now() + 25000; planter(G, A.v, G === F ? "essai:" + F.id : F.o, F.id, A.par, true); for (const p of campDe(F.o)) { own(p, "verrou", 0.8); hud(p, (EN ? `§5§l${VIRUS[A.v].n.toUpperCase()} IN PLACE §r§7${VIRUS[A.v].d}` : `§5§l${VIRUS[A.v].n.toUpperCase()} EN PLACE §r§7${VIRUS[A.v].d}`), 100); } noter(F, (EN ? `${VIRUS[A.v].n} installed in the enemy base` : `${VIRUS[A.v].n} installé chez l'ennemi`), "§5"); sauverForts();
}
function rompreLiaison(F, quoi) { if (!F.cyA) return; F.cyA = undefined; F.cyT = Date.now() + 25000; for (const p of campDe(F.o)) { own(p, "etabli_erreur", 0.7); hud(p, (EN ? `§cIntrusion cut: ${quoi}` : `§cIntrusion coupée : ${quoi}`), 70); } noter(F, (EN ? `Intrusion cut: ${quoi}` : `Intrusion coupée : ${quoi}`)); }
/** Installe un virus. loin : par le réseau, ce qui use le pare-feu */
export function planter(G, v, o, ob, par, loin = false, copie = false) {
  const C = cyDe(G), sains = Object.keys(SYSTEMES).filter((s) => !C.s[s] && !(C.iso[s] > 0)); let k = v, ver = copie ? 1 : 0; if (v === "ver") { ver = 1; k = SYSTEMES[sains[Math.floor(Math.random() * sains.length)] ?? "ecrans"].v; }
  const s = VIRUS[k].s; C.s[s] = { v: k, o, ob, n: par, inc: loin ? 5 : 2, vu: 0, net: 0, t: 0, ...(ver ? { ver } : {}), ...(loin ? {} : { main: 1 }) }; if (loin) C.pf = Math.max(0, C.pf - 35); delete C.iso[s]; sauverForts(); if (["radar", "dca", "courant"].includes(s) && ob !== G.id) breche(G, baseDe(ob), (EN ? `${VIRUS[k].n} virus` : `virus ${VIRUS[k].n}`)); return s;
}
/** Le virus se réveille */
function reveiller(F, s, x, dim) {
  const c = salle(F, 0, -16, 6); if (s === "cameras" && x.v === "aveugle") sound(dim, "fpv_statique", c, 2); etincelles(F, dim, 5); sound(dim, "brouille", c, 1.6, 0.8);
  if (x.v === "rancon") prevenir(F, (EN ? "§5§lCONSOLES BLOCKED §r§fgive in, or clean up" : "§5§lPUPITRES BLOQUÉS §r§fcéder, ou nettoyer"), "etabli_erreur"); if (x.v === "verrou") prevenir(F, (EN ? "§5The doors no longer respond §8- touch them to force them" : "§5Les portes ne répondent plus §8- touche-les pour forcer"), "tube_verrou"); if (x.v === "surcharge") sound(dim, "iem", c, 1.4, 1.3);
}
function etincelles(F, dim, n) { if (!gens().some((p) => p.dimension.id === F.d && flat(p.location, F) < 40)) return; for (let k = 0; k < n; k++) system.runTimeout(() => { const w = salle(F, -10 + Math.random() * 18, -17 + (tour(F) ? 0 : 0), 7 + Math.random() * 3); fx(dim, k % 2 ? "etincelles_iem" : "etincelles", w, { direction: { x: rnd(0.6), y: 0.8, z: rnd(0.6) } }); }, k * 4); }

// ===================== DÉFENDRE =====================
/** Vigilance de l'antivirus : étage des serveurs, courant, et un informaticien au poste */
const veille = (F) => (!alim(F, "ecrans") ? 0 : marche(F, SERVEURS) ? 1 : 0.3) * (1 + poste(F, 4));
/** Une fois par seconde */
export function vivreCyber(F, L, dim, now) {
  if (F.cyA) avancerIntrusion(F); const C = F.cy; if (!C) return; if (!cyberOn()) { F.cy = undefined; return; }
  if (C.reb > 0 && --C.reb === 0) prevenir(F, (EN ? "§aNetwork restarted, everything is clean" : "§aRéseau redémarré, tout est propre"), "deploiement_radar"); for (const s of Object.keys(C.iso)) if (--C.iso[s] <= 0) { delete C.iso[s]; prevenir(F, (EN ? `§a${SYSTEMES[s].n}: reconnected` : `§a${SYSTEMES[s].n} : reconnecté`), "servo", 0.5); }
  if (C.pf < 100 && alim(F, "ecrans")) C.pf = Math.min(100, C.pf + 0.25); const v = veille(F), ia = String(F.o).startsWith("ia:") ? [1, 2.6, 5][jeu.b?.opts.ia ?? 1] : 0;
  for (const s of Object.keys(C.s)) {
    const x = C.s[s]; if (x.inc > 0) { if (--x.inc <= 0) reveiller(F, s, x, dim); continue; } x.t++; if (x.tr > 0) x.tr--;
    if (!x.vu) { if (Math.random() < VOIT[C.av] * v * (x.main ? 0.5 : 1)) detecter(F, s); } else if ((x.net += NETTOIE[C.av] * v + ia) >= 100) { nettoyer(F, s, (EN ? "the antivirus" : "l'antivirus")); continue; }
    if (x.v === "fantomes" && x.t % 24 === 2) { const A = baseDe(x.ob); quiet(() => fauxMissiles(!A || A === F ? { ...F, id: "essai", o: x.o, on: "Virus", x: F.x + 170, z: F.z + 40 } : A, F, 3)); }
    if (x.ver && x.t % 45 === 44 && Object.keys(C.s).length < 5) { const l = Object.keys(SYSTEMES).filter((q) => !C.s[q] && !(C.iso[q] > 0)); if (l.length) planter(F, SYSTEMES[l[Math.floor(Math.random() * l.length)]].v, x.o, x.ob, x.n, false, true); }
  }
  if (now % 100 < 20 && Object.values(C.s).some((x) => !(x.inc > 0) && x.v !== "espion")) etincelles(F, dim, 2);
  if (now % 400 < 20) sauverForts();
}
export function detecter(F, s) {
  const x = cyDe(F).s[s]; if (!x || x.vu) return false; x.vu = 1; x.tr = 45; x.net = 0; noter(F, (EN ? `Virus detected: ${VIRUS[x.v].n}, ${SYSTEMES[s].n.toLowerCase()}${x.main ? " (key planted on site)" : ""}` : `Virus détecté : ${VIRUS[x.v].n}, ${SYSTEMES[s].n.toLowerCase()}${x.main ? " (clé plantée sur place)" : ""}`), "§5");
  prevenir(F, (EN ? `§5§lVIRUS DETECTED §r§f${VIRUS[x.v].n} §7on: ${SYSTEMES[s].n.toLowerCase()} §8- Antivirus console` : `§5§lVIRUS DÉTECTÉ §r§f${VIRUS[x.v].n} §7sur : ${SYSTEMES[s].n.toLowerCase()} §8- console Antivirus`), "alerte_critique", 0.8); sousTitre(F, "§5VIRUS", `§f${VIRUS[x.v].n}, ${SYSTEMES[s].n.toLowerCase()}`); return true;
}
export function nettoyer(F, s, par) { const C = cyDe(F), x = C.s[s]; if (!x) return; delete C.s[s]; sauverForts(); noter(F, (EN ? `${VIRUS[x.v].n} virus removed by ${par}` : `Virus ${VIRUS[x.v].n} éliminé par ${par}`), "§a"); prevenir(F, (EN ? `§a${VIRUS[x.v].n} virus removed §8- ${SYSTEMES[s].n.toLowerCase()}` : `§aVirus ${VIRUS[x.v].n} éliminé §8- ${SYSTEMES[s].n.toLowerCase()}`), "menu_ok"); if (x.ob !== F.id) for (const p of campDe(x.o)) hud(p, (EN ? `§6Your ${VIRUS[x.v].n} virus was removed` : `§6Ton virus ${VIRUS[x.v].n} a été éliminé`), 60); }
/** Coupe le système vingt-cinq secondes : le virus meurt, mais le système aussi pendant ce temps */
export function isoler(F, s) { const C = cyDe(F), x = C.s[s]; if (x) nettoyer(F, s, (EN ? "isolation" : "isolement")); C.iso[s] = ISOLE; sauverForts(); prevenir(F, (EN ? `§6${SYSTEMES[s].n}: isolated for ${ISOLE} seconds` : `§6${SYSTEMES[s].n} : isolé ${ISOLE} secondes`), "tube_verrou"); }
export function redemarrer(F, p) {
  const C = cyDe(F), w = Math.ceil(((C.rebT ?? 0) - Date.now()) / 1000); if (w > 0 && !libre(p)) return (EN ? `${w} s before you can do it again` : `Encore ${w} s avant de pouvoir recommencer`); const n = Object.keys(C.s).length; C.s = {}; C.iso = {}; C.reb = REDEMARRE; C.rebT = Date.now() + 120000; C.pf = Math.max(C.pf, 60);
  noter(F, (EN ? `Network restarted by ${p?.name ?? "the base"}: ${n} virus erased` : `Réseau redémarré par ${p?.name ?? "la base"} : ${n} virus effacé${n > 1 ? "s" : ""}`), "§6"); prevenir(F, (EN ? `§6§lNETWORK RESTART §r§fradar, cameras and consoles down for ${REDEMARRE} seconds` : `§6§lREDÉMARRAGE DU RÉSEAU §r§fradar, caméras et pupitres coupés ${REDEMARRE} secondes`), "iem"); sauverForts(); return undefined;
}
export function couperLiaison(F, p) { const l = assaillants(F); if (!l.length) return (EN ? "No intrusion running" : "Aucune intrusion en cours"); const C = cyDe(F); for (const G of l) rompreLiaison(G, (EN ? "they cut the link" : "ils ont coupé la liaison")); C.reb = Math.max(C.reb, 6); C.pf = Math.min(150, C.pf + 15); noter(F, (EN ? `Link cut by ${p?.name ?? "the base"}: intrusion repelled` : `Liaison coupée par ${p?.name ?? "la base"} : intrusion repoussée`), "§a"); prevenir(F, (EN ? "§aIntrusion repelled §8- radar, cameras and consoles down for 6 seconds" : "§aIntrusion repoussée §8- radar, caméras et pupitres coupés 6 secondes"), "menu_ok"); return undefined; }
/** On suit le virus jusqu'à celui qui l'a envoyé, et on s'installe dans ses caméras */
export function remonter(F, s, p) {
  const x = cyDe(F).s[s], G = x && baseDe(x.ob); if (!x?.vu || !(x.tr > 0)) return (EN ? "The trail is cold: more than forty-five seconds after detection" : "La trace est froide : quarante-cinq secondes après la détection"); if (!G || G === F) return (EN ? "This trail leads nowhere" : "Cette trace ne mène nulle part"); x.tr = 0;
  const C = cyDe(G); C.pf = Math.max(0, C.pf - 40); planter(G, "espion", F.o, F.id, p?.name ?? F.on); noter(F, (EN ? `Trail traced back to the ${nomDe(G).replace(/§./g, "")} base` : `Trace remontée jusqu'à la base ${nomDe(G).replace(/§./g, "")}`), "§a"); noter(G, (EN ? "Someone traced you back" : "On a remonté ta trace"), "§c");
  for (const q of campDe(F.o)) { own(q, "verrou"); hud(q, (EN ? `§aTraced back: §f${nomDe(G)} base §7- you see through their cameras, their firewall is breached` : `§aTrace remontée : §fbase ${nomDe(G)} §7- tu vois par leurs caméras, leur pare-feu est percé`), 100); } for (const q of campDe(G.o)) { own(q, "brouille_queue", 0.6); hud(q, (EN ? "§cThey traced you back: firewall breached" : "§cIls ont remonté ta trace : pare-feu percé"), 80); } return undefined;
}
/** Un geste qui prend du temps, sans bouger */
export function geste(p, sec, texte, fini, rate) { const a = { ...p.location }, n = sec * 5; let k = 0; const run = boucle(() => { if (!p.isValid || absent(p) || Math.hypot(p.location.x - a.x, p.location.y - a.y, p.location.z - a.z) > 1.4) { system.clearRun(run); if (p.isValid) { own(p, "etabli_erreur", 0.6); hud(p, (EN ? "§cInterrupted: don't move" : "§cInterrompu : ne bouge pas"), 40); } rate?.(); return; } k++; if (k % 3 === 0) own(p, "clic", 0.35, 0.8 + (k / n) * 0.6); hud(p, `${texte} ${jauge(k / n, 18, "§5")} §f${Math.round((k / n) * 100)} %`, 8); if (k >= n) { system.clearRun(run); fini(); } }, 4); }
const sur = (p, F) => { if (flat(p.location, F) < 46) return true; own(p, "etabli_erreur"); hud(p, (EN ? "§cYou have to be in the base" : "§cIl faut être dans la base"), 40); return false; };
function analyser(p, F) { if (!sur(p, F)) return; geste(p, 8, (EN ? "§5Scan" : "§5Analyse"), () => { let n = 0; for (const s of Object.keys(cyDe(F).s)) if (detecter(F, s)) n++; const t = decouverts(F).length; own(p, t ? "alerte_critique" : "menu_ok", 0.6); hud(p, n ? (EN ? `§5Viruses found: ${n}` : `§5${n} virus trouvé${n > 1 ? "s" : ""}`) : t ? (EN ? "§6Nothing new, there are still viruses to clean" : "§6Rien de nouveau, il reste des virus à nettoyer") : (EN ? "§aNo virus" : "§aAucun virus"), 70); }); }

// ===================== CONSOLES =====================
const etat = (F, s) => { const C = cyDe(F), x = C.s[s]; return C.iso[s] > 0 ? (EN ? `§6isolated, ${C.iso[s]} s` : `§6isolé, ${C.iso[s]} s`) : x?.vu ? (EN ? `§5${VIRUS[x.v].n}, cleaned at ${Math.round(x.net)}%` : `§5${VIRUS[x.v].n}, nettoyé à ${Math.round(x.net)} %`) : (EN ? "§ahealthy" : "§asain"); };
export async function antivirusMenu(p, F, back) {
  const C = cyDe(F), again = () => antivirusMenu(p, F, back), l = decouverts(F), I = assaillants(F).filter((G) => G.cyA.vu), v = veille(F), non = (t) => { own(p, "etabli_erreur"); hud(p, "§c" + t, 60); return again(); };
  const M = panneau((EN ? "Antivirus and firewall" : "Antivirus et pare-feu"), (EN ? `§7Firewall: ${jauge(Math.min(1, C.pf / 100), 20, C.pf > 60 ? "§a" : C.pf > 25 ? "§6" : "§c")} §f${Math.round(C.pf)}%
§7Antivirus: §f${NIVEAUX[C.av]}${!v ? " §4offline" : v < 1 ? " §6slowed, server floor down" : ""}${poste(F, 4) ? " §8(technician at the post)" : ""}${C.reb > 0 ? `
§6Restarting: ${C.reb} s` : ""}

${Object.keys(SYSTEMES).map((s) => `§7${SYSTEMES[s].n} : ${etat(F, s)}`).join("\n")}

§8A quiet virus shows as healthy until it is spotted. Crackling screens, strange echoes? Run a scan.` : `§7Pare-feu : ${jauge(Math.min(1, C.pf / 100), 20, C.pf > 60 ? "§a" : C.pf > 25 ? "§6" : "§c")} §f${Math.round(C.pf)} %\n§7Antivirus : §f${NIVEAUX[C.av]}${!v ? " §4à l'arrêt" : v < 1 ? " §6ralenti, étage des serveurs en panne" : ""}${poste(F, 4) ? " §8(informaticien au poste)" : ""}${C.reb > 0 ? `\n§6Redémarrage : ${C.reb} s` : ""}\n\n${Object.keys(SYSTEMES).map((s) => `§7${SYSTEMES[s].n} : ${etat(F, s)}`).join("\n")}\n\n§8Un virus discret reste marqué sain tant qu'il n'est pas repéré. Des écrans qui grésillent, des échos étranges ? Lance une analyse.`), back);
  if (I.length) M.rubrique((EN ? "Emergency" : "Urgence")).b((EN ? "§4§lCut the link" : "§4§lCouper la liaison"), (EN ? "stops the intrusion; radar, cameras and consoles down for 6 seconds" : "arrête l'intrusion ; radar, caméras et pupitres coupés 6 secondes"), "detonateur", () => { const e = couperLiaison(F, p); if (e) return non(e); own(p, "menu_ok"); });
  if (l.length) { M.rubrique((EN ? "Viruses found" : "Virus trouvés")); for (const [s, x] of l) M.b(`§5${VIRUS[/** @type {any} */ (x).v].n}§r : ${SYSTEMES[s].n}`, (EN ? "clean, isolate, trace back" : "nettoyer, isoler, remonter la trace"), SYSTEMES[s].i, () => virusMenu(p, F, s, again)); }
  M.rubrique((EN ? "Act" : "Agir")).b((EN ? "Full scan" : "Analyse complète"), (EN ? "eight seconds without moving: reveals every hidden virus" : "huit secondes sans bouger : révèle tous les virus cachés"), "jumelles", () => analyser(p, F)).b((EN ? "§6Restart the network" : "§6Redémarrer le réseau"), (EN ? `erases everything, but radar, cameras and consoles are down for ${REDEMARRE} seconds` : `efface tout, mais radar, caméras et pupitres coupés ${REDEMARRE} secondes`), "centre", () => { const e = redemarrer(F, p); if (e) return non(e); });
  M.rubrique((EN ? "Upgrade" : "Améliorer")).si(C.pf < 150, (EN ? "Reinforce the firewall" : "Renforcer le pare-feu"), (EN ? "+60%, up to 150, once per minute" : "+60 %, jusqu'à 150, une fois par minute"), "gilet_lourd", () => { const w = patience(p, F, "pf"); if (w) return non((EN ? `${w} s left` : `Encore ${w} s`)); C.pf = Math.min(150, C.pf + 60); sauverForts(); own(p, "menu_ok"); return again(); }).si(C.av < 3, (EN ? `Antivirus: ${NIVEAUX[C.av + 1]}` : `Antivirus ${NIVEAUX[C.av + 1]}`), (EN ? "spots and cleans faster, one level per minute" : "repère et nettoie plus vite, un niveau par minute"), "etabli", () => { const w = patience(p, F, "av"); if (w) return non((EN ? `${w} s left` : `Encore ${w} s`)); C.av++; sauverForts(); own(p, "menu_ok"); noter(F, (EN ? `Antivirus: ${NIVEAUX[C.av]}` : `Antivirus ${NIVEAUX[C.av]}`), "§a"); return again(); });
  return M.montrer(p);
}
async function virusMenu(p, F, s, back) {
  const x = cyDe(F).s[s]; if (!x) return back(); const V = VIRUS[x.v], G = baseDe(x.ob), non = (t) => { own(p, "etabli_erreur"); hud(p, "§c" + t, 60); return virusMenu(p, F, s, back); };
  return panneau(V.n, (EN ? `§7System: §f${SYSTEMES[s].n}
§7Effect, for the enemy: §f${V.d}
§7Came in: §f${x.main ? "through a key, on site" : "through the network"}${x.ver ? "\n§5It is a worm: it copies itself every 45 seconds" : ""}
§7Automatic cleaning: ${jauge(x.net / 100, 18, "§a")} §f${Math.round(x.net)}%` : `§7Système : §f${SYSTEMES[s].n}\n§7Effet, pour l'ennemi : §f${V.d}\n§7Arrivé : §f${x.main ? "par une clé, sur place" : "par le réseau"}${x.ver ? "\n§5C'est un ver : il se recopie toutes les 45 secondes" : ""}\n§7Nettoyage automatique : ${jauge(x.net / 100, 18, "§a")} §f${Math.round(x.net)} %`), back)
    .b((EN ? "§2Clean now" : "§2Nettoyer maintenant"), (EN ? "six seconds without moving" : "six secondes sans bouger"), "outil", () => { if (!sur(p, F)) return; geste(p, 6, (EN ? "§5Cleaning" : "§5Nettoyage"), () => nettoyer(F, s, p.name)); })
    .b((EN ? "§6Isolate this system" : "§6Isoler ce système"), (EN ? `the virus dies at once, but the system is down for ${ISOLE} seconds` : `le virus meurt tout de suite, mais le système est coupé ${ISOLE} secondes`), SYSTEMES[s].i, () => { isoler(F, s); return back(); })
    .si(x.tr > 0 && !!G && G !== F, (EN ? "§5Trace back" : "§5Remonter la trace"), (EN ? `${x.tr} s left: you see through their cameras, their firewall is breached` : `encore ${x.tr} s : tu vois par leurs caméras, leur pare-feu est percé`), "designateur", () => { const e = remonter(F, s, p); if (e) return non(e); return back(); })
    .si(x.v === "rancon", (EN ? "Give in" : "Céder"), (EN ? "everything works again, but their silos and air defense fill up at once" : "tout repart, mais leurs silos et leur DCA se remplissent d'un coup"), "piece", () => { const e = payerRancon(F, p); if (e) return non(e); return back(); }).montrer(p);
}
function payerRancon(F, p) { const x = cyDe(F).s.ecrans; if (x?.v !== "rancon") return (EN ? "No more ransom" : "Plus de rançon"); const G = baseDe(x.ob); if (G && G !== F) { ravitailler(G); for (const q of campDe(G.o)) { own(q, "menu_ok"); hud(q, (EN ? "§a§lTHEY GAVE IN §r§6silos and air defense full" : "§a§lILS ONT CÉDÉ §r§6silos et DCA pleins"), 70); } } nettoyer(F, "ecrans", (EN ? "the ransom paid" : "la rançon cédée")); return undefined; }
/** Pupitre bloqué par une rançon */
export async function rancon(p, F) { const f = new ActionFormData().title((EN ? "§5CONSOLE BLOCKED" : "§5PUPITRE BLOQUÉ")).body((EN ? `§5Your screens belong to us.

§fGive in, and everything goes back to normal: their silos and air defense fill up at once.

§8The Antivirus console still works: cleaning costs nothing.` : `§5Vos écrans sont à nous.\n\n§fCède, et tout redevient normal : leurs silos et leur DCA se remplissent d'un coup.\n\n§8La console Antivirus, elle, marche encore : nettoyer ne coûte rien.`)).button((EN ? "Give in" : "Céder"), "textures/items/arsenal/piece").button((EN ? "§2Open the antivirus" : "§2Ouvrir l'antivirus"), "textures/items/arsenal/cle_antivirus").button((EN ? "Close" : "Fermer"), "textures/ui/cancel"), i = await ask(p, f); if (i === 0) { const e = payerRancon(F, p); if (e) { own(p, "etabli_erreur"); hud(p, "§c" + e, 60); } return; } if (i === 1) return antivirusMenu(p, F); }
export async function piratageMenu(p, F, back) {
  const G = cibleCyber(F, p), again = () => piratageMenu(p, F, back), A = F.cyA, l = adversaires(F), C = G && cyDe(G), w = Math.max(0, Math.ceil(((F.cyT ?? 0) - Date.now()) / 1000)), oeil = !!G && G !== F && espionne(G.id, p.id), pf = C ? C.pf : 0, non = (t) => { own(p, "etabli_erreur"); hud(p, "§c" + t, 60); return again(); };
  const M = panneau((EN ? "Hacking" : "Piratage"), (EN ? `${G ? `§7Target: ${G === F ? "§6your own base, for practice" : `${nomDe(G)} base`}
§7Their firewall: ${pf > 70 ? "§asolid" : pf > 30 ? "§6weak" : "§cbreached"} §8- about ${Math.round(duree(F, G))} s to get in
` : "§7No enemy base in sight.\n"}${A ? `

§5Intrusion running: §f${VIRUS[A.v].n} ${jauge(A.p / 100, 16, "§5")} ${Math.round(A.p)}%${A.vu ? " §cspotted" : ""}` : w && !libre(p) ? `
§6Next intrusion in ${w} s` : ""}${marche(F, SERVEURS) ? "" : "\n§6Your server floor is down: intrusion almost twice as slow"}

§8Each intrusion wears down their firewall: the next one goes faster. A rigged key, planted on their consoles or server racks, bypasses the firewall.` : `${G ? `§7Cible : ${G === F ? "§6ta propre base, pour essayer" : `base ${nomDe(G)}`}\n§7Leur pare-feu : ${pf > 70 ? "§asolide" : pf > 30 ? "§6fragile" : "§cpercé"} §8- environ ${Math.round(duree(F, G))} s pour entrer\n` : "§7Aucune base ennemie en vue.\n"}${A ? `\n\n§5Intrusion en cours : §f${VIRUS[A.v].n} ${jauge(A.p / 100, 16, "§5")} ${Math.round(A.p)} %${A.vu ? " §crepérée" : ""}` : w && !libre(p) ? `\n§6Prochaine intrusion dans ${w} s` : ""}${marche(F, SERVEURS) ? "" : "\n§6Ton étage des serveurs est en panne : intrusion presque deux fois plus lente"}\n\n§8Chaque intrusion use leur pare-feu : la suivante ira plus vite. Une clé piégée, plantée sur leurs pupitres ou leurs baies, passe le pare-feu.`), back);
  if (oeil) M.b((EN ? "§5§lSee through their cameras" : "§5§lVoir par leurs caméras"), (EN ? "they are in your list, marked as hacked" : "elles sont dans ta liste, marquées piratées"), "camera", () => cameraMenu(p, again)); if (A) M.b((EN ? "Abort the intrusion" : "Abandonner l'intrusion"), undefined, "textures/ui/cancel", () => { rompreLiaison(F, (EN ? "aborted" : "abandonnée")); return again(); }); if (l.length > 1) M.b((EN ? `Target: ${nomDe(G)} base` : `Cible : base ${nomDe(G)}`), (EN ? "tap to change opponent" : "toucher pour changer d'adversaire"), "designateur", () => { autreCible(F); sauverForts(); own(p, "menu_onglet"); return again(); });
  if (G && !A) { let r = ""; for (const [k, V] of Object.entries(VIRUS)) { const t = V.s ? SYSTEMES[V.s].n : (EN ? "Random" : "Au hasard"); if (t !== r) { r = t; M.rubrique(t); } const x = V.s && C.s[V.s]; M.b((EN ? `§5${V.n}§r${x && x.v === k && friend(x.o, p.id) ? " §2already in place" : ""}` : `§5${V.n}§r${x && x.v === k && friend(x.o, p.id) ? " §2déjà en place" : ""}`), V.d, V.i, () => { const e = lancerCyber(F, k, G, p); if (e) return non(e); own(p, "verrou"); hud(p, (EN ? `§5Intrusion started: ${V.n}, about ${Math.round(duree(F, G))} s` : `§5Intrusion lancée : ${V.n}, environ ${Math.round(duree(F, G))} s`), 70); return again(); }); } }
  return M.montrer(p);
}

// ===================== LES CLÉS =====================
const chargee = (p) => { const v = String(quiet(() => p.getDynamicProperty("arsenal:cle")) ?? "espion"); return VIRUS[v] ? v : "espion"; };
async function cleMenu(p) { const c = chargee(p), M = panneau((EN ? "Rigged Key" : "Clé piégée"), (EN ? `§7Loaded with: §5${VIRUS[c].n}

§7Use it on an enemy console, server rack or camera: three seconds without moving, and the firewall is useless.` : `§7Chargée avec : §5${VIRUS[c].n}\n\n§7Utilise-la sur un pupitre, une baie de serveurs ou une caméra de l'ennemi : trois secondes sans bouger, et le pare-feu ne sert à rien.`)); for (const [k, V] of Object.entries(VIRUS)) M.b((EN ? `${k === c ? "§2" : ""}${V.n}${k === c ? " (loaded)" : ""}` : `${k === c ? "§2" : ""}${V.n}${k === c ? " (chargé)" : ""}`), V.d, V.i, () => { p.setDynamicProperty("arsenal:cle", k); own(p, "menu_ok"); hud(p, (EN ? `§5Key loaded: ${V.n}` : `§5Clé chargée : ${V.n}`), 50); }); return M.montrer(p); }
const PRISES = /^arsenal:(pupitre|pupitre_cyber|baie|centre|alerte|table_holo)$/, occupes = new Set();
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const { player: p, block, itemStack } = ev; if (itemStack?.typeId !== CLE || !(PRISES.test(block.typeId) || block.typeId === "arsenal:camera")) return; ev.cancel = true; if (!ev.isFirstEvent || occupes.has(p.id)) return; const l = { ...block.location }, d = block.dimension.id, dome = block.typeId === "arsenal:camera";
  system.run(() => {
    if (!cyberOn()) { hud(p, (EN ? "§cHacking is disabled for this match" : "§cLe piratage est coupé pour cette partie"), 50); return; } if (treve()) { hud(p, (EN ? "§6Not before the battle starts" : "§6Pas avant le début de la bataille"), 40); return; }
    const F = fortEn(d, l); if (!dome && (!F || !neuf(F))) { hud(p, (EN ? "§7You need a console or a server rack in a base" : "§7Il faut un pupitre ou une baie dans une base"), 40); return; } if (F && friend(F.o, p.id) && !libre(p)) { hud(p, (EN ? "§6This is your base" : "§6C'est ta base"), 40); return; }
    occupes.add(p.id); own(p, "etabli_visser", 0.8); geste(p, 3, dome ? (EN ? "§5Hacking the camera" : "§5Piratage de la caméra") : `§5${VIRUS[chargee(p)].n}`, () => {
      occupes.delete(p.id); if (!creative(p)) takeAmmo(p, CLE, 1); own(p, "verrou"); if (dome) { pirater(undefined, p.id, 12000, `${d}|${l.x},${l.y},${l.z}`); hud(p, (EN ? "§5Camera hacked, ten minutes §8- it is in your camera list" : "§5Caméra piratée, dix minutes §8- elle est dans ta liste de caméras"), 90); return; }
      const v = chargee(p), mien = tousForts().find((o) => friend(o.o, p.id) && o !== F); planter(F, v, friend(F.o, p.id) ? "essai:" + F.id : p.id, mien?.id ?? F.id, p.name); hud(p, (EN ? `§5§l${VIRUS[v].n.toUpperCase()} IN PLACE §r§7${VIRUS[v].d}` : `§5§l${VIRUS[v].n.toUpperCase()} EN PLACE §r§7${VIRUS[v].d}`), 100);
    }, () => occupes.delete(p.id));
  });
});
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (system.currentTick < state(p).menu || occupes.has(p.id)) return;
  if (itemStack.typeId === CLE) { cleMenu(p).catch(() => { state(p).menu = 0; }); return; } if (itemStack.typeId !== SOIN) return;
  const F = fortEn(p.dimension.id, p.location); if (!F || !friend(F.o, p.id)) { own(p, "etabli_erreur"); hud(p, (EN ? "§6To be used in your base" : "§6À utiliser dans ta base"), 50); return; } const n = Object.keys(cyDe(F).s).length; if (!n && cyDe(F).pf >= 100) { hud(p, (EN ? "§aNo virus, firewall intact: keep it" : "§aAucun virus, pare-feu intact : garde-la"), 50); return; }
  occupes.add(p.id); geste(p, 3, (EN ? "§aAntivirus Key" : "§aClé antivirus"), () => { occupes.delete(p.id); if (!creative(p) && countAmmo(p, SOIN) < 1) return; if (!creative(p)) takeAmmo(p, SOIN, 1); const C = cyDe(F); for (const s of Object.keys(C.s)) nettoyer(F, s, (EN ? `${p.name}'s key` : `la clé de ${p.name}`)); C.pf = Math.max(100, C.pf); sauverForts(); own(p, "elimine"); hud(p, (EN ? "§aEverything is clean, firewall like new" : "§aTout est propre, pare-feu remis à neuf"), 80); }, () => occupes.delete(p.id));
});

// ===================== PUPITRES =====================
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => { r.registerCustomComponent("arsenal:pupitre_cyber", { onPlayerInteract({ player: p, block }) {
  if (!p || system.currentTick < state(p).menu || occupe(p) || occupes.has(p.id)) return; const F = fortEn(block.dimension.id, block.location), att = Number(quiet(() => block.permutation.getState(/** @type {any} */ ("arsenal:cote"))) ?? 0) === 1; own(p, "clic"); if (!F || !neuf(F)) { hud(p, (EN ? "§7This console works inside a base" : "§7Ce pupitre fonctionne dans une base"), 40); return; }
  if (!friend(F.o, p.id)) { own(p, "etabli_erreur", 0.6); hud(p, (EN ? "§cConsole locked by the enemy §8- a rigged key plugs into it" : "§cPoste verrouillé par l'ennemi §8- une clé piégée s'y branche"), 50); return; } if (!alim(F, "ecrans")) { own(p, "etabli_erreur", 0.6); hud(p, cyDe(F).reb > 0 ? (EN ? `§6Restarting, ${cyDe(F).reb} s left` : `§6Redémarrage, encore ${cyDe(F).reb} s`) : (EN ? "§cConsole without power" : "§cPupitre sans courant"), 50); return; }
  Promise.resolve(att ? piratageMenu(p, F) : antivirusMenu(p, F)).catch(() => { state(p).menu = 0; });
} }); });
/** L'ordinateur choisit un virus selon ce qui lui sert */
export function pirateIA(F, G, dur) { if (simple(G)) return "rien"; const l = ["parasite", "surcharge", "fantomes", "aveugle", "etouffeur", ...(dur ? ["parasite", "surcharge", "ver"] : [])].filter((v) => !cyDe(G).s[VIRUS[v].s]); return l.length ? lancerCyber(F, l[Math.floor(Math.random() * l.length)], G) : "rien"; }
export function oublierCyber(F) { F.pat = undefined; F.cy = undefined; F.cyA = undefined; F.cyT = 0; }
