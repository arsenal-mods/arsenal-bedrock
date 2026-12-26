import { PIECES } from "./pieces.js";
import { world, system, CommandPermissionLevel, CustomCommandStatus, GameMode, InputPermissionCategory } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { ask, countAmmo, giveItem, creative, gens, giveKit, held, hud, own, quiet, state, monde } from "./main.js";
import { COUL, equipeDe, jeu, palier } from "./equipes.js";
import { bases, save as saveBases } from "./missiles.js";
import { sauverForts, vie } from "./forts.js";
import { avancer, enPanne, etages, forme, sante, tour } from "./etages.js";
import { jauge, PV, soigner } from "./reacteur.js";
import { breche } from "./breche.js";
import { lever, ravitailler, toutPret } from "./soutien.js";
import { allumer, toutEteindre } from "./feu.js";
import { airDe } from "./air.js";
import { cyDe, oublierCyber, planter, VIRUS } from "./cyber.js";
import { defcon } from "./defcon.js";
import { texteCourant } from "./courant.js";
import { cameraMenu } from "./cameras.js";
import { absent, occupe, rentrer } from "./corps.js";
import { panneau } from "./menus.js";
import { livrer, poserOgive } from "./terrain.js";
import { noter, zones } from "./zones.js";
import { PLANS } from "./plans.js";
import { balises, BASE_OPTS, batailleMenu, de, dit, entrer, equiper, evenement, finir, fort, hote, lancer, minutes, mmss, nom, ordinateur, ranger, save, stat, tableau, tous, TYPES, voirFin } from "./bataille.js";
import { combler } from "./cratere.js";
import { remplirEau } from "./eau.js";
import { arbitrageTnt, menuTnt } from "./tntwars.js";
import { accueilOperateur, reglerArmes, reglerEquilibre, reglerEvenements, reglerMuts, reglerRythme, resume } from "./pupitre.js";
import { reglesChangees } from "./partie.js";
import { toutSouder } from "./reseaux.js";
import { EVENTS } from "./scenarios.js";

// ===================== CONSOLE D'OPÉRATEUR =====================
// Un seul objet pour préparer une partie, la lancer et la tenir. Réservé aux opérateurs du monde.
export const CONSOLE = "arsenal:console_operateur", DERNIERE = "arsenal:derniere";
const IA = ["facile", "normal", "difficile"], PALIERS = ["4 étages, puis 8, puis 12", "8 étages dès le début", "les 12 étages dès le début"];
const refuse = (p) => { if (hote(p)) return false; own(p, "etabli_erreur"); hud(p, "§cRéservé aux opérateurs du monde", 60); return true; };
async function formulaire(p, form) { state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; return !r || r.canceled || !r.formValues ? undefined : r.formValues.filter((/** @type {any} */ v) => v !== undefined && v !== null); }
const sur = async (p, titre, corps, oui) => (await ask(p, new ActionFormData().title(titre).body("§7" + corps).button("§4" + oui).button("Annuler", "textures/ui/cancel"))) === 0;
export async function operateurMenu(p, back) { if (refuse(p)) return; return jeu.t ? arbitrageTnt(p, back) : jeu.b ? arbitrage(p, back) : accueilOperateur(p, back); }

// ===================== LANCER =====================
/** q : noms des joueurs de chaque équipe ; o : réglages */
export function partir(p, q, o) {
  if (jeu.b || jeu.t) { hud(p, "§6Une partie est déjà en cours", 50); return false; } const l = gens(), eq = q.map((/** @type {string[]} */ t) => t.map((n) => l.find((x) => x.name === n)).filter((x) => x?.isValid));
  lancer(p, { ...o, vieux: false }, eq); const B = jeu.b; if (!B) return false; if (o.pal0) B.seuils = o.pal0 === 2 ? [0, 0] : [0, 480];
  B.arbitre = p.id; save(); if (!equipeDe(p.id)) arbitrer(p); if (!countAmmo(p, CONSOLE)) giveKit(p, [[CONSOLE, 1]]); return true;
}
/** L'opérateur hors des équipes vole, ne prend pas de dégâts et n'est visé par rien */
function arbitrer(p) { quiet(() => { if (p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); if (!creative(p)) p.setGameMode(GameMode.Creative); }); hud(p, "§6Tu es l'arbitre §8- console en main : l'état de chaque base s'affiche", 100); }

// ===================== PENDANT LA PARTIE =====================
async function arbitrage(p, back) {
  const B = jeu.b, again = () => operateurMenu(p, back); if (!B) return accueilOperateur(p, back); const joue = !!equipeDe(p.id), c = B.phase === "combat", prep = B.phase === "prep", fini = B.phase === "fin" || B.phase === "cine";
  const M = panneau(B.pause ? "Arbitrage : pause" : "Arbitrage", `${tableau()}\n\n§7${prep ? `Préparation : §f${mmss(B.reste)}` : c ? `Combat depuis §f${mmss(B.ecoule ?? 0)}${minutes(B) ? `§7, reste §f${mmss(B.reste)}` : "§7, sans limite"}\n§7Palier des missiles : §f${palier() * 4} étages` : B.phase === "pose" ? "Les bases se construisent" : B.phase === "cine" ? "Frappe orbitale" : "Partie terminée"}`, back);
  if (!fini) {
    M.rubrique("Partie"); if (c || prep) M.b(B.pause ? "§l§2Reprendre" : "§l§6Pause", B.pause ? "trois secondes de décompte, puis tout repart" : "joueurs, missiles, feux et virus figés sur place", "detonateur", () => { if (B.pause) reprendre(p); else pauser(p); }); if (prep) M.b("Commencer le combat", "dans quelques secondes", "m_explosif", () => { B.reste = 6; own(p, "menu_ok"); }).b("Une minute de plus", "pour se préparer", "manuel", () => { B.reste += 60; own(p, "menu_ok"); tous((q) => hud(q, "§aUne minute de préparation en plus", 60)); return again(); });
    M.b("Message à tous", "un grand texte au milieu de l'écran", "emetteur", () => message(p)); if (c || prep) M.b("Changer les règles", "armes, règles spéciales, rythme, équilibre, ordinateur", "etabli", () => reglesEnDirect(p, again));
    M.rubrique("Équipes"); for (const e of B.eq) { const F = fort(e); M.b(`${nom(e)} §8- §f${e.noms.join(", ")}${e.out ? " §4éliminée" : ""}`, F ? `${Math.round(sante(F) * 100)} %${tour(F) ? `, ${enPanne(F)} en panne` : ""}${Object.keys(F.cy?.s ?? {}).length ? `, ${Object.keys(F.cy.s).length} virus` : ""}` : "base en construction", ["", "module_defense", "module_attaque", "module_mixte", "module_ultime"][e.c], () => equipe(p, e, again)); }
    if (c) M.rubrique("Animer").b("Déclencher un événement", "largage, orage, prime, essaims, ogive", "caisson_minigun", () => evenements(p, again));
  }
  M.rubrique("Regarder").b("Caméras", joue ? "celles de ton camp" : "celles de toutes les bases", "camera", () => cameraMenu(p, again)).si(!joue, "Aller voir un joueur", "tu apparais juste à côté", "jumelles", () => allerVoir(p, again)).si(!joue, String(quiet(() => p.getGameMode())) === "Spectator" ? "Revenir en vol créatif" : "Passer à travers les murs", "mode spectateur, à la demande", "vision", () => { const s = String(quiet(() => p.getGameMode())) === "Spectator"; quiet(() => p.setGameMode(s ? GameMode.Creative : GameMode.Spectator)); hud(p, s ? "§aVol créatif" : "§aSpectateur §8- /arsenal:operateur pour rouvrir la console", 80); });
  if (!fini && c) M.rubrique("Finir").b("§6Déclarer un vainqueur", "la partie s'arrête sur ta décision", "enregistreur", () => vainqueur(p, again));
  M.b("§4Arrêter la partie", "personne ne gagne, les bases restent en place", "brouilleur", async () => { if (!(await sur(p, "Arrêter la partie ?", "Personne ne gagne. Les bases restent en place, le terrain autour se répare.", "Arrêter"))) return again(); dit(`§6[BATAILLE] §7Arrêtée par ${p.name}`); ranger(); combler(); }); return M.montrer(p);
}
async function message(p) { const r = await formulaire(p, new ModalFormData().title("Message à tous").textField("Texte", "ex. dernière minute avant l'assaut").submitButton("Envoyer")), t = String(r?.[0] ?? "").trim().slice(0, 90); if (!t) return; tous((q) => { own(q, "corne", 0.6); if (!occupe(q)) quiet(() => q.onScreenDisplay.setTitle(" ", { subtitle: "§6§l" + t, fadeInDuration: 6, stayDuration: 80, fadeOutDuration: 14 })); }); dit(`§6[ARBITRE] §f${t}`); }
/** Pendant la partie : les mêmes pages qu'avant de lancer, appliquées tout de suite */
async function reglesEnDirect(p, back) {
  const B = jeu.b; if (!B) return back(); const o = B.opts, avant = JSON.stringify([o.mut ?? [], o.sans ?? []]), again = () => { if (jeu.b !== B) return undefined; reglesChangees(B, JSON.parse(avant)); save(); return reglesEnDirect(p, back); }, R = resume(o, B.eq.length, B.eq.map((/** @type {any} */ e) => e.noms));
  return panneau("Règles en direct", "§7Chaque changement s'applique tout de suite, et tout le monde est prévenu.", back).b("Armes", R.armes, "m_lourd", () => reglerArmes(p, o, again)).b("Règles spéciales", R.muts, "m_multiple", () => reglerMuts(p, o, again)).b("Rythme", R.rythme, "detonateur", () => reglerRythme(p, o, again, true)).b("Équilibre", R.equilibre, "gilet_lourd", () => reglerEquilibre(p, o, B.eq.length, again)).b("Autres réglages", "usure, améliorations, paliers des missiles", "etabli", () => enDirect(p, again)).montrer(p);
}
async function enDirect(p, back) {
  const B = jeu.b, V = await formulaire(p, new ModalFormData().title("Autres réglages").toggle("Usure des étages", { defaultValue: B.opts.usure !== false }).toggle("Améliorations au choix", { defaultValue: !!B.opts.cartes }).dropdown("Les missiles percent", ["selon le temps", "4 étages", "8 étages", "les 12 étages"], { defaultValueIndex: B.pal ?? 0 }).submitButton("Appliquer"));
  if (!V || jeu.b !== B) return back(); Object.assign(B.opts, { usure: !!V[0], cartes: !!V[1] }); B.pal = Number(V[2]) || undefined; save(); own(p, "menu_ok"); dit(`§6[ARBITRE] §7Réglages modifiés par §f${p.name}`); return back();
}
async function equipe(p, e, back) {
  const F = fort(e), again = () => equipe(p, e, back); if (!F || !jeu.b) return back(); const C = cyDe(F), fait = (t) => { own(p, "menu_ok"); hud(p, `§a${t}`, 50); sauverForts(); save(); return again(); }, avertir = (t, c = "§a") => { for (const q of de(e)) { own(q, "menu_ok", 0.7); hud(q, `${c}Arbitre : ${t}`, 80); } dit(`§6[ARBITRE] ${nom(e)} §7: ${t}`); };
  const M = panneau(`Équipe ${COUL[e.c].n.toLowerCase()}`, `§7Joueur : §f${e.noms.join(", ")}\n§7Santé : ${jauge(sante(F), 22, COUL[e.c].c)} §f${Math.round(sante(F) * 100)} %   §7Réacteur : §f${Math.round(Math.max(0, F.hp) / 10)} %\n§7Courant : ${texteCourant(F)}   §7DEFCON §f${defcon(F)}\n§7Virus : ${Object.values(C.s).map((x) => `§5${VIRUS[x.v].n}`).join(", ") || "§aaucun"}${tour(F) ? `\n§7En panne : §f${etages(F).map((x, i) => (x.p && i < 11 ? `${i + 1}. ${zones(F)[i].n}` : "")).filter(Boolean).join(", ") || "rien"}` : ""}`, back);
  if (!e.out) {
    M.rubrique("Aider").b("Soutiens prêts", "plus aucun délai", "emetteur", () => { toutPret(F); avertir("tous les soutiens sont prêts"); return fait("Soutiens prêts"); }).b("Remplir les munitions", "silos, DCA, Gatling, roquettes", "intercepteur", () => { ravitailler(F); avertir("munitions remplies"); return fait("Munitions remplies"); });
    M.si(tour(F), "Réparer l'étage le plus abîmé", "remis en marche tout de suite", "outil", () => { let k = -1, pire = 99.9; etages(F).forEach((_, i) => { const v = forme(F, i); if (i < 11 && v < pire) { pire = v; k = i; } }); if (k < 0) return fait("Rien à réparer"); avancer(F, k, 1e7); avertir(`étage ${k + 1} réparé`); return fait(`Étage ${k + 1} réparé`); }).b("Remettre toute la base à neuf", "étages, réacteur, usure effacée", "etabli", async () => { if (!(await sur(p, "Tout remettre à neuf ?", `La base ${COUL[e.c].n.toLowerCase()} retrouve tous ses étages et son réacteur.`, "Remettre à neuf"))) return again(); toutSouder(F); if (tour(F)) etages(F).forEach((x, i) => { x.u = 0; if (i < 11) avancer(F, i, 1e7); }); F.uc = undefined; soigner(F, PV, PV); F.fix = true; F.vite = system.currentTick + 900; avertir("base remise à neuf"); return fait("Base remise à neuf"); });
    M.b("Éteindre feux, gaz et virus", "plus rien ne ronge la base", "extincteur", () => { toutEteindre(F); const A = airDe(F); for (const k of ["g", "f", "r"]) A[k] = A[k].map(() => 0); F.fil = 100; F.eau = 100; remplirEau(F); oublierCyber(F); avertir("feux, gaz et virus effacés"); return fait("Base assainie"); }).b("Offrir un bouclier", "vingt secondes", "emetteur", () => { lever(F, 20); avertir("bouclier offert"); return fait("Bouclier levé"); });
    M.si(!e.ia, "Soigner et rééquiper", "chaque joueur de l'équipe", "trousse", () => { for (const q of de(e)) { quiet(() => q.addEffect("instant_health", 1, { amplifier: 4, showParticles: false })); if (jeu.b.opts.equip) equiper(q, stat(q).t ?? 0); } return fait("Joueurs soignés et équipés"); }).si(!e.ia, "Ramener dans la base", "s'il est coincé ou perdu", "centre", () => { for (const q of de(e)) { if (absent(q)) rentrer(q); entrer(q, e, false); } return fait("Joueurs ramenés à la base"); });
    M.rubrique("Compliquer").b("Brèche", "quarante-cinq secondes sans défense aérienne", "grenade_flash", () => { breche(F, undefined, "l'opérateur", true); return fait("Brèche ouverte"); }).b("Panne de courant", "trente secondes sur batteries", "m_iem", () => { const L = vie(F); if (L) L.noir = system.currentTick + 600; noter(F, "Panne de courant", "§c"); return fait("Courant coupé trente secondes"); }).b("Départ de feu", "à un étage au hasard", "grenade_incendiaire", () => { const i = Math.floor(Math.random() * Math.min(11, zones(F).length)); allumer(F, i, 40, "incident"); return fait(`Feu ${tour(F) ? `à l'étage ${i + 1}` : "dans la base"}`); }).b("Virus", "au choix", "cle_virus", async () => { const N = panneau("Quel virus ?", "§7Il entre sans passer par le pare-feu.", again); for (const [k, V] of Object.entries(VIRUS)) if (k !== "espion") N.b(V.n, V.d, V.i, () => { planter(F, k, "arbitre", F.id, "l'opérateur"); return fait(`${V.n} installé`); }); return N.montrer(p); });
    M.rubrique("Composition").b("Changer de joueur", e.ia ? "confier cette base à un joueur" : "un autre joueur, ou l'ordinateur", "gilet", () => remplacer(p, e, again)).b("§4Éliminer cette équipe", "abandon ou triche", "m_nucleaire", async () => { if (!(await sur(p, "Éliminer cette équipe ?", `L'équipe ${COUL[e.c].n.toLowerCase()} est retirée de la partie. C'est définitif.`, "Éliminer"))) return again(); eliminerEquipe(e, p); });
  }
  return M.montrer(p);
}
function eliminerEquipe(e, p) { const B = jeu.b; if (!B || e.out || B.phase === "fin") return; e.out = true; e.banni = true; dit(`§6[ARBITRE] §7L'équipe ${nom(e)}§7 est éliminée par §f${p.name}`); if (B.final && [B.final.e, B.final.a].includes(e.c)) B.final = undefined; const r = B.eq.filter((/** @type {any} */ q) => !q.out); for (const q of de(e)) voirFin(q, e); balises(); save(); if (r.length <= 1) finir(r[0], "équipe adverse éliminée"); }
async function remplacer(p, e, back) {
  const l = gens(), libres = l.filter((q) => !e.ids.includes(q.id)), M = panneau(`Base ${COUL[e.c].n.toLowerCase()} : qui la tient ?`, "§7Un joueur qui tient déjà une autre base la laisse à l'ordinateur.", back);
  for (const q of libres) { const a = equipeDe(q.id); M.b(q.name, a ? `quitte l'équipe ${COUL[a.c].n.toLowerCase()}` : "libre", "gilet", () => { if (!q.isValid || !jeu.b) return back(); const B = jeu.b, F = fort(e), sortis = de(e); if (a) { const k = a.ids.indexOf(q.id); if (a.ids.length < 2) ordinateur(a); else { a.ids.splice(k, 1); a.noms.splice(k, 1); } } e.ia = false; e.releve = undefined; e.vide = 0; e.ids = [q.id]; e.noms = [q.name]; if (F) { F.o = q.id; F.on = q.name; for (const b of bases) if (b.lot === F.id) { b.o = q.id; b.on = q.name; } saveBases(); sauverForts(); } save(); dit(`§6[ARBITRE] §f${q.name}§7 prend la base ${nom(e)}`); for (const s of sortis) voirFin(s, e, true); if (B.phase === "prep" || B.phase === "combat") entrer(q, e, true); balises(); own(p, "menu_ok"); }); }
  M.si(!e.ia, "L'ordinateur", `niveau ${IA[jeu.b.opts.ia ?? 1]}`, "drone_kamikaze", () => { const s = de(e); ordinateur(e); save(); dit(`§6[ARBITRE] §7L'ordinateur prend la base ${nom(e)}`); for (const q of s) voirFin(q, e, true); balises(); own(p, "menu_ok"); }); return M.montrer(p);
}
/** L'arbitre donne la même pièce à tout le monde ; elle disparaît à la fin de la partie */
async function choixArtillerie(p, back) { const M = panneau("Quelle pièce ?", "§7Chaque joueur de la partie reçoit la même, avec 64 obus.", back); for (const [k, F] of Object.entries(PIECES)) M.b(F.n, `${F.p}, portée ${F.por}`, "art_" + k, () => { for (const q of gens()) if (equipeDe(q.id)) { giveItem(q, "arsenal:art_" + k, 1); giveItem(q, "arsenal:obus_artillerie", 64); } dit(`§6[ARBITRE] §7Artillerie pour tous : §f${F.n}`); own(p, "menu_ok"); }); return M.montrer(p); }
async function evenements(p, back) {
  const B = jeu.b, dim = monde(B.d), va = (t) => { evenement(B, dim, t); own(p, "menu_ok"); }; if (B.pause) { hud(p, "§6Reprends la partie d'abord", 50); return back(); }
  const M = panneau("Événements", "§7Tout le monde est prévenu, comme pour un événement normal.", back); M.rubrique("Tout de suite"); for (const [k, n, d, i] of EVENTS) M.b(n, d, i, () => va(k));
  M.b("Artillerie", "une pièce et des obus pour chaque joueur", "art_caesar", () => choixArtillerie(p, () => evenements(p, back))).b("Ogive au centre", "ramenée à pied, elle perce tous les étages", "m_nucleaire", () => { if (quiet(() => poserOgive(B))) { balises(); own(p, "menu_ok"); } else { own(p, "etabli_erreur"); hud(p, "§6Il y en a déjà une, ou le terrain n'est pas prêt", 60); } }).b("Livraison pour tous", "une caisse de munitions près de chaque base", "intercepteur", () => { for (const e of B.eq) { const F = fort(e); if (F && !e.out) quiet(() => livrer(F, B)); } balises(); own(p, "menu_ok"); });
  M.rubrique("Plus tard").b("Programmer des événements", (B.opts.prog ?? []).filter((/** @type {any} */ x) => x.m * 60 > (B.ecoule ?? 0)).length ? "voir ou changer ce qui est prévu" : "à la minute que tu veux", "manuel", () => reglerEvenements(p, B.opts, () => { save(); return evenements(p, back); }, Math.floor((B.ecoule ?? 0) / 60)));
  return M.montrer(p);
}
async function vainqueur(p, back) { const B = jeu.b, M = panneau("Qui gagne ?", `${tableau()}\n\n§7La partie s'arrête tout de suite, avec les récompenses et le bilan habituels.`, back); for (const e of B.eq) if (!e.out) M.b(`${nom(e)} §8- §f${e.noms.join(", ")}`, `${Math.round((fort(e) ? sante(fort(e)) : 0) * 100)} %`, "enregistreur", () => { if (jeu.b === B) finir(e, "décision de l'arbitre"); }); return M.b("Égalité", "personne ne gagne", "manuel", () => { if (jeu.b === B) finir(undefined, "décision de l'arbitre"); }).montrer(p); }
async function allerVoir(p, back) { const l = gens().filter((q) => q.id !== p.id), M = panneau("Aller voir", l.length ? "" : "§7Personne d'autre dans le monde.", back); for (const q of l) { const e = equipeDe(q.id); M.b(q.name, e ? `équipe ${COUL[e.c].n.toLowerCase()}` : "hors des équipes", "jumelles", () => { if (!q.isValid) return back(); quiet(() => p.teleport(q.location, { dimension: q.dimension })); own(p, "menu_ok"); }); } return M.montrer(p); }

// ===================== PAUSE =====================
function geler(p) { quiet(() => { p.setDynamicProperty("arsenal:gel", true); p.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, false); }); }
/** Rend le mouvement à un joueur, ou à tous */
export function degeler(p) { for (const q of p ? [p] : gens()) if (quiet(() => q.getDynamicProperty("arsenal:gel"))) quiet(() => { q.setDynamicProperty("arsenal:gel", undefined); q.inputPermissions.setPermissionCategory(InputPermissionCategory.Movement, true); }); }
/** Une fois par seconde pendant la pause */
export function tenirPause(B) { for (const p of gens()) { if (!equipeDe(p.id) || p.dimension.id !== B.d) continue; if (!p.getDynamicProperty("arsenal:gel")) geler(p); quiet(() => p.addEffect("resistance", 40, { amplifier: 4, showParticles: false })); if (!occupe(p) && system.currentTick >= state(p).menu && !hote(p)) hud(p, "§6§lPAUSE §r§7l'arbitre a arrêté la partie", 25); } }
function pauser(p) { const B = jeu.b; if (!B || B.pause) return; B.pause = 1; save(); tenirPause(B); tous((q) => { own(q, "fin_alerte", 0.7); quiet(() => q.onScreenDisplay.setTitle("§l§6PAUSE", { subtitle: `§7demandée par ${p.name}`, fadeInDuration: 4, stayDuration: 60, fadeOutDuration: 10 })); }); dit(`§6[ARBITRE] §7Pause demandée par §f${p.name}`); }
function reprendre(p) { const B = jeu.b; if (!B?.pause || B.rep) return; B.rep = 1; for (let k = 3; k >= 0; k--) system.runTimeout(() => { if (jeu.b !== B) return; if (k) { tous((q) => { own(q, "bip", 0.8); quiet(() => q.onScreenDisplay.setTitle(`§l§c${k}`, { fadeInDuration: 0, stayDuration: 16, fadeOutDuration: 4 })); }); return; } B.pause = undefined; B.rep = undefined; degeler(); save(); tous((q) => { own(q, "klaxon", 0.6); hud(q, "§aLa partie reprend", 50); }); }, (3 - k) * 20); void p; }

// ===================== L'OBJET =====================
const ouvrir = (p) => { if (system.currentTick < state(p).menu) return; own(p, "clic"); operateurMenu(p).catch(() => { state(p).menu = 0; }); };
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => { if (itemStack.typeId === CONSOLE) ouvrir(p); });
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => { reg.registerCommand({ name: "arsenal:operateur", description: "Ouvrir la console d'opérateur : lancer et gérer une partie", permissionLevel: CommandPermissionLevel.GameDirectors, cheatsRequired: false }, (origin) => { const p = /** @type {any} */ (origin.sourceEntity); if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure }; system.run(() => ouvrir(p)); return { status: CustomCommandStatus.Success }; }); });
/** Console en main : l'état de la partie en une ligne */
system.runInterval(() => { const B = jeu.b; if (!B || B.phase === "fin") return; for (const p of gens()) { if (system.currentTick < state(p).menu || occupe(p) || held(p)?.typeId !== CONSOLE || !hote(p)) continue; hud(p, `${B.pause ? "§6§lPAUSE§r " : ""}${B.eq.map((/** @type {any} */ e) => { const F = fort(e); return `${COUL[e.c].c}${COUL[e.c].n} §f${e.out ? "éliminé" : F ? Math.round(sante(F) * 100) + " %" : "..."}`; }).join(" §8| ")} §8| §7${B.phase === "prep" ? `préparation ${mmss(B.reste)}` : B.phase === "combat" ? mmss(B.ecoule ?? 0) : "mise en place"}`, 22); } }, 20);
