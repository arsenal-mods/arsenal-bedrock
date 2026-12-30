import { rayBloc } from "./rayons.js";
import { boucles, noter } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { world, system, EasingType, InputButton, ButtonState } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "./ecrans.js";
import { gens, add, sub, mul, len, norm, rnd, quiet, fx, sound, own, report, hud, state, ask, viser, monde } from "./main.js";
import { MISSILES, bases, drop, flat, flying, icon, jammed, launch, save as saveBases, top, visual, addFlying, openArea } from "./missiles.js";
import { cfg } from "./reglages.js";
import { friend, label, shoot } from "./radar.js";
import { volley } from "./appui.js";
import { attaquer } from "./menus.js";
import { loading, partOf, aim } from "./machines.js";
import { corridor, flightTime, plan, swift, duree } from "./trajet.js";
import { genre } from "./depart.js";
import { COUL, discret, enGuerre, enLigne, equipeDe, jeu, palier, treve } from "./equipes.js";
import { pt, sauverForts, tousForts, vie } from "./forts.js";
import { CANON, COURANT, etages, marche, tour } from "./etages.js";
import { appeler, SOUTIENS } from "./soutien.js";
import { autreCible, cibleCanon, faisceau } from "./canon.js";
import { absent, fermetures, veutSortir, occupe, quitter, rappel, rentrer, suivre } from "./corps.js";
import { trainer } from "./trainee.js";
import { hostile } from "./hostile.js";
import { alim } from "./courant.js";
import { PLANS } from "./plans.js";
import { piratageMenu } from "./cyber.js";
import { signal } from "./defenses.js";
import { etiquette, noterTir } from "./ligne.js";
import { bloque, interdit, salvePartie } from "./partie.js";
const boucle = boucles("assaut");

// ===================== PRÉPARER UNE SALVE =====================
const TRAJETS$ = () => ([(EN ? "Normal" : "Normale"), (EN ? "Plunging: falls straight down" : "Plongeante : tombe à la verticale"), (EN ? "Sea-skimming: radar sees it very late" : "Rasante : vue très tard au radar"), (EN ? "From the side: the air defense has to turn" : "Par le côté : la DCA doit pivoter")]);
export let TRAJETS = TRAJETS$(); bilingue(TRAJETS$, () => TRAJETS, (v) => { TRAJETS = v; });
export const ARC = [1, 2, 3, 4];
const rampes = (F) => bases.filter((b) => b.lot === F.id && b.k === "lm" && b.m && !b.busy && !jammed(b));
const nomBase = (G) => { const e = jeu.b?.eq.find((/** @type {any} */ q) => q.fort === G.id); return e ? `${COUL[e.c].c}${COUL[e.c].n}§r` : G.n; };
export const ennemis = (F) => { const B = jeu.b; if (!B) return []; return B.eq.filter((/** @type {any} */ e) => e.fort && e.fort !== F.id && !e.out).map((/** @type {any} */ e) => tousForts().find((o) => o.id === e.fort)).filter((/** @type {any} */ G) => G && G.hp > 0); };
/** Tous les tirs partent décalés pour arriver ensemble. o : etage (-1 au hasard), tra, n vrais missiles, leurres (oui sauf false), roq ; renvoie [missiles, secondes, leurres] */
export function lancerAssaut(p, F, G, o) {
  if (bloque(F, "missiles", p) && interdit(F, "lourds")) return [0, 0, 0]; salvePartie(F);
  const R = PLANS[G.t].R, toutes = rampes(F).sort(() => Math.random() - 0.5), vraies = toutes.filter((b) => !b.faux).slice(0, o.n ?? 99), faux = o.leurres === false ? [] : toutes.filter((b) => b.faux), l = [...faux, ...vraies], but = (r) => { const w = tour(G) ? pt(G, 5 + rnd(r * 2), 0, rnd(r * 1.6)) : pt(G, rnd(R), 0, rnd(R)); return { cx: Math.floor(w.x), cy: undefined, cz: Math.floor(w.z), exact: true }; };
  const lrms = o.roq ? bases.filter((b) => b.lot === F.id && b.k === "lrm" && b.n && !b.busy && !jammed(b) && flat(b, G) >= 35) : [];
  const shots = [...l.map((b) => ({ b, T: loading(b) + (b.g ? 72 : 60) + Math.round(duree(flat(G, b), b.m, MISSILES[b.m], cfg(b, "arc"), genre(b))) })), ...lrms.map((b) => ({ b, T: 95 + Math.round(flightTime(flat(G, b), true)) }))], fin = Math.max(0, ...shots.map((s) => s.T)); if (!shots.length) return [0, 0, 0]; F.adv = G.id; noterTir(F);
  let og = !!F.ogive; for (const { b, T } of shots) {
    Object.assign(b, but(8)); b.left = 0; if (b.k === "lm") { b.vise = o.etage >= 0 ? o.etage : undefined; b.tra = ARC[o.tra ?? 0]; if (og && !b.faux) { og = false; F.ogive = 0; b.og = 1; } }
    system.runTimeout(() => { if (!bases.includes(b) || b.busy) return; if (b.k === "lm") launch(b, p, 60); else volley(p, b, Math.min(b.n, 12)); }, Math.max(1, fin - T));
  } saveBases(); sound(monde(F.d), "klaxon", pt(F, 0, 3, 0), 5); return [vraies.length, Math.round(fin / 20), faux.length * 3];
}
/** Plusieurs cibles, une seule arrivée : chaque silo part au moment qu'il faut. Renvoie le nombre de missiles et l'attente en secondes */
export function salveMulti(p, F, cibles, max = Math.max(cibles.length * 2, 6)) {
  const l = rampes(F).filter((b) => !b.faux).slice(0, max); if (!l.length || !cibles.length || bloque(F, "missiles", p)) return [0, 0];
  const S = l.map((b, i) => { const c = cibles[i % cibles.length], t = { x: c.x, z: c.z }; return { b, t, T: loading(b) + (b.g ? 72 : 60) + Math.round(duree(flat(t, b), b.m, MISSILES[b.m], cfg(b, "arc"), genre(b))) }; }), fin = Math.max(...S.map((s) => s.T));
  for (const { b, t, T } of S) { Object.assign(b, { cx: Math.floor(t.x + rnd(2)), cy: undefined, cz: Math.floor(t.z + rnd(2)), left: 0, vise: undefined }); system.runTimeout(() => { if (bases.includes(b) && !b.busy) launch(b, p, 60); }, Math.max(1, fin - T)); } saveBases(); sound(monde(F.d), "klaxon", pt(F, 0, 3, 0), 5); return [l.length, Math.round(fin / 20)];
}
/** Une fois par seconde : la salve programmée part toute seule */
export function tenirSalve(F, B) {
  const S = F.prog; if (!S) return; const G = tousForts().find((o) => o.id === S.g), reste = S.t - B.ecoule, amis = gens().filter((p) => friend(F.o, p.id));
  if (!G || G.hp <= 0 || !marche(F, CANON)) { F.prog = undefined; for (const p of amis) hud(p, (EN ? "§cScheduled salvo cancelled" : "§cSalve programmée annulée"), 60); return; } if ([30, 10, 5].includes(reste)) for (const p of amis) { hud(p, (EN ? `§6Salvo scheduled in ${reste} s` : `§6Salve programmée dans ${reste} s`), 40); own(p, "bip", 0.6); } if (reste > 0) return;
  F.prog = undefined; const p = gens().find((q) => q.id === S.p) ?? amis[0]; if (!p) return; const [n, s, x] = lancerAssaut(p, F, G, S.o); for (const q of amis) { own(q, "alarme_combat", 0.7); hud(q, n + x ? (EN ? `§c§lSCHEDULED SALVO §r§7${contenu(n, x)}, impact in ${s} s` : `§c§lSALVE PROGRAMMÉE §r§7${contenu(n, x)}, impact dans ${s} s`) : (EN ? "§cScheduled salvo: no launcher ready" : "§cSalve programmée : aucune rampe prête"), 90); }
}
const contenu = (n, x) => [n ? `${n} missile${n > 1 ? "s" : ""}` : "", x ? (EN ? `${x} decoys` : `${x} leurres`) : ""].filter(Boolean).join((EN ? " and " : " et "));
async function reglerSalve(p, F, G, hub) {
  const l = rampes(F), f = l.filter((b) => b.faux).length, vrais = l.length - f; if (!l.length) { own(p, "etabli_erreur"); hud(p, (EN ? "§6No launcher ready: they reload by themselves, about 25 seconds" : "§6Aucune rampe prête : elles se rechargent seules, environ 25 secondes"), 70); return; }
  const E = tour(G) ? PLANS[G.t].et : [], max = 4 * Math.min(3, F.ogive ? 3 : palier()), A = F.att ?? {}, prog = marche(F, CANON);
  const form = new ModalFormData().title((EN ? `Attack: ${nomBase(G)} base` : `Attaquer : base ${nomBase(G)}`)).dropdown((EN ? "Target floor" : "Étage visé"), [(EN ? "Random, usually deep" : "Au hasard, plutôt en profondeur"), ...E.slice(0, max).map((/** @type {any} */ e, /** @type {number} */ i) => (enLigne() && i < 11 ? etiquette(equipeDe(p.id), G, i, e.n) : `${i + 1}. ${e.n}`))], { defaultValueIndex: Math.min(A.e ?? 0, E.length ? max : 0) }).dropdown((EN ? "Trajectory" : "Trajectoire"), TRAJETS, { defaultValueIndex: A.t ?? 0 })
    .slider(vrais ? (EN ? `Real missiles to fire (${vrais} ready)` : `Vrais missiles à tirer (${vrais} prêt${vrais > 1 ? "s" : ""})`) : (EN ? "§6No real missile ready, only decoys" : "§6Aucun vrai missile prêt, seulement des leurres"), 0, Math.max(1, vrais), { valueStep: 1, defaultValue: vrais }).toggle(f ? (EN ? `Add the decoys (${f * 3} fake missiles ready)` : `Ajouter les leurres (${f * 3} faux missiles prêts)`) : (EN ? "Add the decoys §8(none ready)" : "Ajouter les leurres §8(aucun de prêt)"), { defaultValue: A.f ?? true }).toggle((EN ? "Add the rocket launchers" : "Ajouter les lance-roquettes"), { defaultValue: A.r ?? true }).dropdown((EN ? "Departure" : "Départ"), prog ? [(EN ? "Right now" : "Tout de suite"), (EN ? "In 60 seconds: scheduled salvo" : "Dans 60 secondes : salve programmée")] : [(EN ? "Right now" : "Tout de suite")], { defaultValueIndex: 0 }).submitButton((EN ? "§lLAUNCH" : "§lLANCER"));
  state(p).menu = system.currentTick + 100000; const r = await form.show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; if (!r || r.canceled || !r.formValues) return assautMenu(p, F, hub);
  const V = r.formValues.filter((v) => v !== undefined && v !== null), o = { etage: Number(V[0]) - 1, tra: Number(V[1]), n: Number(V[2]), leurres: !!V[3], roq: !!V[4] }; F.att = { e: Number(V[0]), t: o.tra, f: o.leurres, r: o.roq }; if (treve()) { hud(p, (EN ? "§6Not before the battle starts" : "§6Pas avant le début de la bataille"), 50); return; }
  if (Number(V[5]) === 1) { F.prog = { t: (jeu.b?.ecoule ?? 0) + 60, g: G.id, p: p.id, o }; own(p, "verrou"); hud(p, (EN ? "§aSalvo scheduled: leaves in 60 s §8- keep them busy until then" : "§aSalve programmée : départ dans 60 s §8- occupe-les d'ici là"), 90); return; }
  const [n, s, x] = lancerAssaut(p, F, G, o); own(p, s ? "menu_ok" : "etabli_erreur"); hud(p, s ? (EN ? `§c${contenu(n, x) || "Rockets"} being prepared, impact in about §f${s} s` : `§c${contenu(n, x) || "Roquettes"} en préparation, impact dans environ §f${s} s`) : (EN ? "§6Nothing to fire with these settings" : "§6Rien à tirer avec ces réglages"), 90);
}
/** Poste d'attaque de la grande base, pendant une bataille */
export async function assautMenu(p, F, hub) {
  const l = rampes(F), t = palier(), B = jeu.b, s = B?.seuils ?? [180, 420], suite = t < 3 && B ? Math.max(0, s[t - 1] - (B.ecoule ?? 0)) : 0, f = new ActionFormData().title((EN ? "Attack" : "Attaque")), acts = /** @type {any[]} */ ([]), put = (x, i, a) => { f.button(x, icon("arsenal:" + i)); acts.push(a); }, cc = SOUTIENS.find((o) => o.k === "canon");
  f.body((EN ? `§7Tier §f${t}§7: your missiles pierce down to floor §f${t * 4}${suite ? `
§7Next tier in §f${Math.floor(suite / 60)}:${String(suite % 60).padStart(2, "0")}` : ""}
§7Launchers ready: §f${l.length}${F.ogive ? "\n§6Heavy warhead on board: your next salvo pierces everything" : ""}` : `§7Palier §f${t}§7 : tes missiles percent jusqu'à l'étage §f${t * 4}${suite ? `\n§7Palier suivant dans §f${Math.floor(suite / 60)}:${String(suite % 60).padStart(2, "0")}` : ""}\n§7Rampes prêtes : §f${l.length}${F.ogive ? "\n§6Ogive lourde à bord : ta prochaine salve perce tout" : ""}`));
  for (const G of ennemis(F)) put((EN ? `§l§4Attack the ${nomBase(G)} base
§8floor, trajectory, decoys, departure` : `§l§4Attaquer la base ${nomBase(G)}\n§8étage, trajectoire, leurres, départ`), "m_lourd", () => reglerSalve(p, F, G, hub));
  if (F.prog) put((EN ? `§6Cancel the scheduled salvo
§8leaves in ${Math.max(0, F.prog.t - (B?.ecoule ?? 0))} s` : `§6Annuler la salve programmée\n§8départ dans ${Math.max(0, F.prog.t - (B?.ecoule ?? 0))} s`), "detonateur", () => { F.prog = undefined; own(p, "menu_onglet"); return assautMenu(p, F, hub); });
  if (ennemis(F).length > 1) put((EN ? `Cannon and tricks against: ${nomBase(cibleCanon(F))} base
§8tap to change opponent` : `Canon et ruses contre : base ${nomBase(cibleCanon(F))}\n§8toucher pour changer d'adversaire`), "designateur", () => { autreCible(F); sauverForts(); own(p, "menu_onglet"); return assautMenu(p, F, hub); });
  if (cc) put((EN ? `§1Electromagnetic cannon
§8shuts down enemy defenses for 30 seconds` : `§1Canon électromagnétique\n§8coupe la défense ennemie, 30 secondes`), "m_iem", () => { const e = appeler(F, "canon", p); if (e) { own(p, "etabli_erreur"); hud(p, "§c" + e, 60); return assautMenu(p, F, hub); } });
  put((EN ? "§5Hacking§r\n§8viruses, enemy cameras" : "§5Piratage§r\n§8virus, caméras ennemies"), "cle_virus", () => piratageMenu(p, F, () => assautMenu(p, F, hub)));
  put((EN ? "Tricks\n§8fake missiles, lights, false alarm" : "Ruses\n§8faux missiles, lumières, fausse alerte"), "brouilleur", () => ruses(p, F, hub));
  put((EN ? `Decoy launchers: §2${F.nl ?? 0}§r
§8each fires three fake missiles` : `Rampes de leurres : §2${F.nl ?? 0}§r\n§8chacune tire trois faux missiles`), "leurres", () => { F.nl = ((F.nl ?? 0) + 1) % 4; sauverForts(); own(p, "menu_onglet"); return assautMenu(p, F, hub); });
  if (hub) put((EN ? "Aircraft, drones and other strikes" : "Avions, drones et autres tirs"), "avion_attaque", () => attaquer(p, hub, () => assautMenu(p, F, hub), true)); f.button((EN ? "Close" : "Fermer"), "textures/ui/cancel"); const i = await ask(p, f); if (i !== undefined) return acts[i]?.();
}

// ===================== RUSES =====================
export const RUSES = ["fauxm", "noir", "fausse"];
async function ruses(p, F, hub) {
  const l = RUSES.map((k) => SOUTIENS.find((o) => o.k === k)).filter(Boolean), f = new ActionFormData().title((EN ? "Tricks" : "Ruses")).body((EN ? `§7None of this breaks anything: it deceives.
${ennemis(F).length > 1 ? `§7Against: ${nomBase(cibleCanon(F))} base
` : ""}` : `§7Rien de tout ça ne casse quoi que ce soit : ça trompe.\n${ennemis(F).length > 1 ? `§7Contre : base ${nomBase(cibleCanon(F))}\n` : ""}`)); for (const o of l) f.button((EN ? `§2${(o).n}\n§8${(o).d}` : `§2${/** @type {any} */ (o).n}\n§8${/** @type {any} */ (o).d}`), icon("arsenal:" + /** @type {any} */ (o).i)); f.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const i = await ask(p, f); if (i === undefined) return; const o = /** @type {any} */ (l[i]); if (!o) return assautMenu(p, F, hub); const e = appeler(F, o.k, p); if (e) { own(p, "etabli_erreur"); hud(p, "§c" + e, 60); return ruses(p, F, hub); } own(p, "menu_ok"); hud(p, (EN ? `§a${o.n}: here we go` : `§a${o.n} : c'est parti`), 50);
}
const proie = (F) => cibleCanon(F);
const chez = (G) => gens().filter((p) => friend(G.o, p.id));
/** Échos sans missile : ils déclenchent alarmes et intercepteurs, puis s'effacent */
export function fauxMissiles(F, G = proie(F), n = 6) {
  if (!G) return; const dim = monde(F.d); for (let i = 0; i < n; i++) system.runTimeout(() => { const from = pt(F, rnd(20), 30, rnd(20)), to = { x: G.x + rnd(24), y: G.y + 1, z: G.z + rnd(24) }, M = MISSILES[1], m = { v: 1, M, dim, owner: undefined, oid: F.o, on: F.on, blank: true, spectre: true, faux: true, to, from, pos: from, dir: { x: 0, y: 1, z: 0 }, vel: { x: 0, y: 1, z: 0 }, phase: "vol", age: 20, dist: 1, speed: 1.6, k: 1, fuse: 0, entity: undefined, area: undefined, chased: {}, known: {}, flares: 0, ecm: false }; m.lane = corridor(dim, from, to); plan(m, 1); addFlying(m); openArea(m); }, i * 9);
}
export function eteindreChez(F, G = proie(F)) { if (!G) return; const L = vie(G); if (L) L.noir = system.currentTick + 400; for (const p of chez(G)) { own(p, "iem", 0.8, 0.7); hud(p, (EN ? "§4§lPOWER CUT §r§ctwenty seconds in the dark" : "§4§lCOUPURE DE COURANT §r§cvingt secondes dans le noir"), 70); } }
export function fausseAlerte(F, G = proie(F)) { if (!G) return; const i = 1 + Math.floor(Math.random() * 12), L = vie(G); if (L) L.al = system.currentTick + 240; for (let k = 0; k < 3; k++) system.runTimeout(() => { for (const p of chez(G)) { own(p, "alerte_critique", 0.8); hud(p, (EN ? `§4§lINTRUDER §r§cbarrier on floor ${i}` : `§4§lINTRUS §r§cbarrière de l'étage ${i}`), 60); } }, k * 60); }

// ===================== LASER ANTIDRONE =====================
/** Chaque Gatling porte un laser : il brûle les drones proches, mais tire sur l'énergie du réacteur */
export function laser(F, L, now) {
  F.jus = Math.min(100, (F.jus ?? 100) + (F.carte?.laser ? 0.9 : 0.5)); if (F.laser === false || F.jus < 12 || F.hp <= 0 || !alim(F, "laser")) return;
  const dim = monde(F.d), l = flying.filter((m) => m.plane === "drone" && m.entity && m.phase !== "crash" && m.dim.id === F.d && hostile(F, m) && !discret(m, F) && flat(m.pos, F) < 72); const pris = new Set(); if (F.lourd !== false) lourd(F, dim, pris); if (!l.length) return;
  for (const b of bases) { if (b.lot !== F.id || b.k !== "ciws" || jammed(b) || F.jus < 6 || pris.has(b)) continue; const g = top(b, 1.9), m = l.filter((o) => !pris.has(o) && len(sub(o.pos, g)) < 68).sort((x, y) => len(sub(x.pos, g)) - len(sub(y.pos, g)))[0]; if (!m || quiet(() => rayBloc(dim, g, norm(sub(m.pos, g)), { maxDistance: Math.max(1, len(sub(m.pos, g)) - 1.5), includePassableBlocks: false }))) continue;
    pris.add(m); aim(b, m.pos, true); faisceau(dim, g, m.pos, 0.55, 0, 7); sound(dim, "brouille", g, 1.6, 1.8); fx(dim, "etincelles", m.pos, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }); fx(dim, "lueur", m.pos, { taille: 1.4 }); m.hp -= 14; F.jus -= 5; if (m.hp <= 0) shoot(m, "laser"); }
}

/** Laser lourd : deux tourelles au plus chauffent un missile ou une roquette jusqu'à ce que la coque cède */
function lourd(F, dim, pris) {
  if (F.jus < 22) return; const l = flying.filter((m) => !m.plane && !(m.obus && !m.gros) && !m.M?.hs && m.phase === "vol" && !m.far && m.dim.id === F.d && hostile(F, m) && flat(m.to, F) < PLANS[F.t].R + 20 && len(sub(m.pos, F)) < 92 && m.pos.y > F.y + 3); let n = 0;
  for (const m of l.sort((x, y) => (y.cuit ?? 0) - (x.cuit ?? 0) || len(sub(x.pos, F)) - len(sub(y.pos, F)))) {
    if (n > 1 || F.jus < 12) return; const b = bases.filter((o) => o.lot === F.id && o.k === "ciws" && !jammed(o) && !pris.has(o)).sort((x, y) => len(sub(top(x), m.pos)) - len(sub(top(y), m.pos)))[0]; if (!b) return; const g = top(b, 1.9), d = len(sub(m.pos, g)); if (quiet(() => rayBloc(dim, g, norm(sub(m.pos, g)), { maxDistance: Math.max(1, d - 1.5), includePassableBlocks: false }))) continue;
    n++; pris.add(b); F.jus -= m.rocket ? 2.5 : 4; m.cuit = (m.cuit ?? 0) + 1; m.tient ??= (m.rocket ? 3 : 8) + Math.random() * (m.rocket ? 3 : 7); faisceau(dim, g, m.pos, 0.75, 0, 7); sound(dim, "brouille", g, 1.8, 1.2); fx(dim, "etincelles", m.pos, { direction: { x: rnd(1), y: 0.4, z: rnd(1) } }); fx(dim, "lueur", m.pos, { taille: 1.8 }); signal(F, 4); if (m.cuit >= m.tient) shoot(m, "laser");
  }
}

// ===================== INTERCEPTEUR PILOTÉ =====================
/** @type {Map<string, any>} */
const pilotes = new Map();
export function piloter(p, F) {
  if (occupe(p)) return; const b = bases.filter((o) => o.lot === F.id && o.k === "dca" && o.n > 0 && !jammed(o)).sort((x, y) => y.n - x.n)[0], s = /** @type {any} */ (state(p)), now = system.currentTick; if (treve()) { hud(p, (EN ? "§6Not before the battle starts" : "§6Pas avant le début de la bataille"), 40); return; }
  if (!b) { own(p, "etabli_erreur"); hud(p, (EN ? "§cNo air defense ready to fire" : "§cAucune DCA prête à tirer"), 50); return; } const dim = monde(F.d), from = top(b, 3), u = { x: 0, y: 1, z: 0 }; b.n--; saveBases(); if (!quitter(p)) return;
  const I = { p, F, dim, pos: from, dir: u, speed: 1.2, age: 0, e: visual(dim, "arsenal:missile_vol", from, undefined, u), sneak: true, jump: true, tp: from }; pilotes.set(p.id, I); s.pilote = I; s.menu = now + 100000; rappel.set(p.id, (w) => rendre(p, w));
  quiet(() => p.teleport(from, { dimension: dim, rotation: { x: -50, y: p.getRotation().y } })); report(dim, from, "dca_tir", "roquette_loin", 1.6, 240); quiet(() => p.camera.fade({ fadeColor: { red: 0, green: 0.02, blue: 0.02 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.35, fadeOutTime: 0.25 } })); quiet(() => p.camera.setFov({ fov: 75 }));
}
function rendre(p, why) { const I = pilotes.get(p.id); if (!I) return; pilotes.delete(p.id); rappel.delete(p.id); drop(I.e); if (!quiet(() => p.isValid)) return; const s = /** @type {any} */ (state(p)); s.pilote = undefined; quiet(() => p.camera.fade({ fadeColor: { red: 0.6, green: 0.65, blue: 0.65 }, fadeTime: { fadeInTime: 0, holdTime: 0.25, fadeOutTime: 0.35 } })); quiet(() => p.camera.clear()); quiet(() => p.camera.setFov()); rentrer(p); s.menu = system.currentTick + 8; s.next = system.currentTick + 12; own(p, "fpv_statique", 0.6); hud(p, why ?? " ", why ? 70 : 1); }
function boum(I) { report(I.dim, I.pos, "interception", "interception_loin", 1.4, 380); fx(I.dim, "exp_flash", I.pos, { taille: 2.4 }); fx(I.dim, "exp_boule", I.pos, { taille: 1.2 }); trainer({ dim: I.dim, pos: I.pos, tp: I.tp }, "trainee_fine", 0, 0.5, true); }
boucle(() => { for (const I of [...pilotes.values()]) { try { voler(I); } catch (e) { noter(e); rendre(I.p); } } }, 1);
function voler(I) {
  const p = I.p; if (!p.isValid || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 1) <= 0) return rendre(p); const t = ++I.age, v = p.getViewDirection(), l = flying.filter((m) => m.phase !== "crash" && m.pos && m.dim.id === I.dim.id && (!friend(I.F.o, m.oid) || hostile(I.F, m)) && !m.far && !m.cam).map((m) => ({ m, d: len(sub(m.pos, I.pos)) })).sort((a, b) => a.d - b.d);
  I.speed = Math.min(3.1, I.speed + 0.07); let but = t < 12 ? norm(add(mul(v, 0.35), { x: 0, y: 1, z: 0 })) : v; const pres = l.find((o) => o.d < 70 && dotn(v, sub(o.m.pos, I.pos)) > 0.975); if (pres && t > 12) but = norm(add(mul(v, 0.55), mul(norm(sub(add(pres.m.pos, mul(pres.m.vel, pres.d / I.speed)), I.pos)), 0.45))); // un peu d'aide quand on vise presque juste
  I.dir = norm(add(mul(I.dir, 0.72), mul(but, 0.28))); const pas = mul(I.dir, I.speed), mur = t > 10 ? quiet(() => rayBloc(I.dim, I.pos, I.dir, { maxDistance: I.speed + 0.5, includePassableBlocks: false })) : undefined, de = I.pos; I.pos = add(I.pos, pas); I.vel = pas;
  const cible = l.find((o) => segment(de, I.pos, o.m.pos) < o.m.size + 2.6 || o.d < 4.5); if (cible) { const n = label(cible.m).toLowerCase(); if (cible.m.v === 13 && !cible.m.plane) { cible.m.cracks ??= new Set(); cible.m.cracks.add("m" + t); if (cible.m.cracks.size >= 2) shoot(cible.m, "joueur"); } else { cible.m.hp = 0; shoot(cible.m, "joueur"); } boum(I); own(p, "elimine"); if (jeu.b?.st[p.id]) jeu.b.st[p.id].pil = (jeu.b.st[p.id].pil ?? 0) + 1; return rendre(p, (EN ? `§a§lHIT §r§7${n} destroyed in flight` : `§a§lTOUCHÉ §r§7${n} détruit en vol`)); }
  const saut = quiet(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed; if (saut && !I.jump && t > 14) { boum(I); return rendre(p, (EN ? "§6Interceptor destroyed" : "§6Intercepteur détruit")); } I.jump = saut; if (mur || t > 260 || I.pos.y > 316) { boum(I); return rendre(p, mur ? (EN ? "§cHit the terrain" : "§cPercuté le terrain") : (EN ? "§cOut of fuel" : "§cPlus de carburant")); } if (veutSortir(I, p, 14)) { boum(I); return rendre(p, (EN ? "§7Interceptor abandoned" : "§7Intercepteur abandonné")); }
  quiet(() => { I.e.clearVelocity(); I.e.teleport(I.pos); }); viser(I.e, I.dir, undefined); fx(I.dim, "flamme", sub(I.pos, I.dir), { direction: mul(I.dir, -1) }); if (t % 3 === 0) trainer(/** @type {any} */ (I), "trainee_fine", 5, 0.5);
  suivre(p, I.pos, 10); quiet(() => p.camera.setCamera("minecraft:free", { location: add(sub(I.pos, mul(I.dir, 6)), { x: 0, y: 1.6, z: 0 }), rotation: p.getRotation(), easeOptions: { easeTime: 0.1, easeType: EasingType.Linear } })); if (t % 16 === 1) own(p, "vol_roquette", 0.35, 0.8);
  if (t % 2 === 0) for (const o of l.slice(0, 6)) quiet(() => p.spawnParticle("arsenal:cible", o.m.pos)); if (t % 3 === 0) hud(p, (EN ? `${l[0] ? `§c${label(l[0].m)} §f${Math.round(l[0].d)} m` : "§7no target"} §8| §ffuel ${Math.round((1 - t / 260) * 100)}%
§8look to steer, brush past the target - jump: detonate - sneak: leave` : `${l[0] ? `§c${label(l[0].m)} §f${Math.round(l[0].d)} m` : "§7aucune cible"} §8| §fcarburant ${Math.round((1 - t / 260) * 100)} %\n§8regarde pour diriger, frôle la cible - sauter : exploser - accroupi : quitter`), 5); return undefined;
}
system.run(() => { fermetures.push((p) => rendre(p)); });
const dotn = (a, b) => { const u = norm(b); return a.x * u.x + a.y * u.y + a.z * u.z; };
/** Distance d'un point à un segment */
function segment(a, b, q) { const u = sub(b, a), L = u.x * u.x + u.y * u.y + u.z * u.z || 1, w = sub(q, a), k = Math.max(0, Math.min(1, (w.x * u.x + w.y * u.y + w.z * u.z) / L)); return len(sub(q, add(a, mul(u, k)))); }
