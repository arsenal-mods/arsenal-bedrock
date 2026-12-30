import { rayBloc } from "./rayons.js";
import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, EntityDamageCause, WeatherType } from "@minecraft/server";
import { add, fx, gens, hud, len, norm, own, quiet, rnd, sound, sub, monde } from "./main.js";
import { bases, drop, flat, flying, install, save as saveBases, visual } from "./missiles.js";
import { friend, sendPlane } from "./radar.js";
import { COUL, equipeDe, jeu } from "./equipes.js";
import { pt, sauverForts, tousForts, vie } from "./forts.js";
import { COURANT, quandEtage, SALLE, sante, tour } from "./etages.js";
import { blesser } from "./reacteur.js";
import { puissance } from "./courant.js";
import { trancher } from "./reseaux.js";
import { dedans } from "./zones.js";
import { ravitailler, toutPret } from "./soutien.js";
import { fauxMissiles } from "./assaut.js";
import { feu } from "./artillerie.js";
import { missile } from "./confort.js";
import { poserOgive, ramasserIA } from "./terrain.js";
import { absent, occupe } from "./corps.js";
import { PLANS } from "./plans.js";
import { balises, de, dit, essaim, evenement, fantome, finir, fort, nom, save, sol, stat, titre, tous, voirFin, zone } from "./bataille.js";
import { ACTES, ARMES, BUTS, MUTS, RYTHMES } from "./scenarios.js";
const boucle = boucles("partie");

// ===================== LES RÈGLES D'UNE PARTIE =====================
// Tout ce que la tablette d'opérateur peut régler est appliqué ici, au même endroit pour les joueurs et pour l'ordinateur.
const OFF = new Set(["missiles", "lourds", "orbital", "avions", "drones", "artillerie", "roquettes"]), LOURD = new Set(["dague", "zircon", "scalp", "avangard", "brahmos", "aigle", "m51", "sarmat", "noisetier"]);
/** Famille d'un missile : classique, ou lourd à partir du nucléaire */
export const famille = (v) => (v >= 8 ? "lourds" : "missiles");
/** Famille d'un soutien ; rien s'il n'attaque pas */
export const familleSoutien = (k) => (LOURD.has(k) ? "lourds" : k === "orbital" || k === "canon" ? "orbital" : k === "bombardier" || k === "furtif" ? "avions" : k === "drones" ? "drones" : k === "parachute" ? "raid" : k === "bouclier" ? "bouclier" : "");
const O = () => jeu.b?.opts ?? {}, equipe = (q) => (typeof q === "string" ? equipeDe(q) : jeu.b?.eq.find((/** @type {any} */ e) => e.fort === q?.id));
export const but = () => O().but ?? "coeur";
/** Une règle spéciale est-elle active ? */
export const mut = (k) => !!jeu.b && (!!O().mut?.includes(k) || jeu.b.roul === k);
const debout = (B) => B.eq.filter((/** @type {any} */ e) => !e.out);
export const acte = (B) => { const t = B.ecoule ?? 0, s = B.seuils ?? [180, 420]; return t < s[0] ? 0 : t < s[1] ? 1 : 2; };
/** Cette famille est-elle exclue pour tout le monde en ce moment ? */
export function exclu(cat) { const B = jeu.b; return !!B && (!!O().sans?.includes(cat) || (!!O().esc && ACTES[acte(B)].sans.includes(cat))); }
/** Sans aucun missile dans la partie, les autres armes doivent pouvoir gagner seules : plus de force, plus de profondeur, et une part qui échappe à la défense */
export const seule = () => !!jeu.b && !O().esc && exclu("missiles") && exclu("lourds");
export const forceSeule = (m) => (!seule() ? 1 : m.obus ? 7 : m.plane === "drone" ? 3 : m.plane || m.v === 30 ? 1.5 : 1.7);
export const passe = (m) => (m.echappe ??= seule() && Math.random() < (m.obus ? 0.45 : m.plane === "drone" ? 0.22 : m.plane ? 0.3 : 0.45));
/** Pourquoi cette équipe ne peut pas employer cette famille d'armes maintenant ; vide si elle peut. qui : identifiant de joueur, ou base */
export function interdit(qui, cat) {
  const B = jeu.b; if (!B || !cat || B.phase !== "combat") return ""; const e = equipe(qui); if (!e) return "";
  if (O().sans?.includes(cat)) return (EN ? `${ARMES[cat].n}: forbidden in this match` : `${ARMES[cat].n} : interdit dans cette partie`);
  if (O().esc && ACTES[acte(B)].sans.includes(cat)) return (EN ? `${ARMES[cat].n}: not before act ${ACTES.findIndex((a, i) => i > acte(B) && !a.sans.includes(cat)) + 1}` : `${ARMES[cat].n} : pas avant l'acte ${ACTES.findIndex((a, i) => i > acte(B) && !a.sans.includes(cat)) + 1}`);
  if (!OFF.has(cat)) return "";
  if ((B.paix ?? 0) > (B.ecoule ?? 0)) return (EN ? `Ceasefire, ${B.paix - (B.ecoule ?? 0)} s left` : `Cessez-le-feu, encore ${B.paix - (B.ecoule ?? 0)} s`);
  if (but() === "siege" && e.c !== B.ass) return (EN ? "You are under siege: hold on, or go and sabotage their base" : "Tu es assiégé : tiens bon, ou va saboter leur base");
  if (B.tt && B.tt.c !== e.c) return (EN ? `It is the ${COUL[B.tt.c].n.toLowerCase()} team's turn, ${B.tt.t} s left` : `C'est au tour de l'équipe ${COUL[B.tt.c].n.toLowerCase()}, encore ${B.tt.t} s`);
  if (e.stock !== undefined && (cat === "missiles" || cat === "lourds") && e.stock <= 0) return (EN ? "No missile left in reserve" : "Plus un seul missile en réserve");
  return "";
}
/** Même chose, en prévenant le joueur ; vrai si c'est refusé */
export function bloque(qui, cat, p) { const w = interdit(qui, cat); if (w && p?.isValid) quiet(() => { own(p, "etabli_erreur"); hud(p, "§c" + w, 60); }); return !!w; }
/** Un vrai missile est parti : la réserve baisse */
export function consommer(qui) { const e = equipe(qui); if (e?.stock > 0) { e.stock--; if ([20, 10, 5, 0].includes(e.stock)) for (const p of de(e)) hud(p, e.stock ? (EN ? `§6Only ${e.stock} missiles left` : `§6Plus que ${e.stock} missiles`) : (EN ? "§4Missile reserve empty" : "§4Réserve de missiles vide"), 70); } }

// ===================== ÉQUILIBRE ET RYTHME =====================
const niveau = (F) => Math.max(-2, Math.min(2, Number(O().av?.[(equipe(F)?.c ?? 1) - 1]) || 0));
/** Dégâts encaissés par une base : avantage de l'équipe, puis règles spéciales */
export const coefDegats = (F) => (jeu.b ? [1.6, 1.28, 1, 0.78, 0.6][niveau(F) + 2] * (mut("geant") ? 1.6 : 1) * (mut("blinde") ? 0.6 : 1) : 1);
/** Vitesse de recharge d'une base */
export const cadence = (F) => (jeu.b ? RYTHMES[O().ryt ?? 1].k * [0.7, 0.85, 1, 1.2, 1.45][niveau(F) + 2] : 1);

// ===================== LES BUTS DE PARTIE =====================
/** Un point pour une équipe : ogive rapportée, noyau volé */
export function marquer(e, quoi) {
  const B = jeu.b; if (!B || !e || B.phase !== "combat") return; e[quoi] = (e[quoi] ?? 0) + 1; if (but() === "points") { points(e, 60); return; }
  if (but() !== quoi) return; dit((EN ? `§6[OBJECTIVE] ${nom(e)} §7: §f${e[quoi]} §7of ${O().cible} ${BUTS[quoi].u}` : `§6[OBJECTIF] ${nom(e)} §7: §f${e[quoi]} §7sur ${O().cible} ${BUTS[quoi].u}`)); save(); if (e[quoi] >= O().cible) finir(e, BUTS[quoi].fin);
}
function points(e, n) { const B = jeu.b; e.pts = (e.pts ?? 0) + n; if (e.pts >= O().cible && B.phase === "combat") finir(e, BUTS.points.fin); }
/** Appelé en campagne quand un noyau est rapporté */
export const quandNoyau = /** @type {((e: any, G: any) => void)[]} */ ([]);
/** Un noyau rapporté : il compte pour l'objectif, et coûte quinze missiles à l'assiégeant */
export function noyauVole(e, G) { marquer(e, "noyaux"); if (jeu.b?.camp) for (const f of quandNoyau) quiet(() => f(e, G)); const a = but() === "siege" && equipe(G); if (a && a.c === jeu.b?.ass && a.stock > 0) { a.stock = Math.max(0, a.stock - 15); dit((EN ? `§6[SIEGE] §7Sabotage successful: the besieger loses §ffifteen missiles§7, ${a.stock} left` : `§6[SIÈGE] §7Sabotage réussi : l'assiégeant perd §fquinze missiles§7, il lui en reste ${a.stock}`)); save(); } }
/** Une équipe perd autrement que par son réacteur */
export function sortir(e, motif, a) {
  const B = jeu.b; if (!B || e.out || B.phase !== "combat") return; e.out = true; e.banni = true; if (B.final && [B.final.e, B.final.a].includes(e.c)) B.final = undefined; dit((EN ? `§6[BATTLE] §fThe ${nom(e)} §fteam is beaten: ${motif}` : `§6[BATAILLE] §fL'équipe ${nom(e)} §fest battue : ${motif}`)); posthume(e); const r = debout(B); balises(); save();
  if (r.length <= 1) finir(r[0] ?? a, motif); else for (const p of de(e)) voirFin(p, e);
}
const enVol = (e) => flying.some((m) => m.phase !== "crash" && !m.plane && e.ids.includes(m.oid)) || bases.some((b) => b.busy && (b.k === "lm" || b.k === "lrm") && e.ids.includes(b.o));
const alerte = (F, t, son = "alarme_combat") => { for (const p of gens()) if (p.dimension.id === F.d && friend(F.o, p.id)) { hud(p, t, 60); own(p, son, 0.7); } };
function suivreBut(B, dim) {
  const k = but(), n = O().cible;
  if (k === "points") for (const z of B.zones ?? []) { const e = z.e && B.eq.find((/** @type {any} */ q) => q.c === z.e); if (e && !e.out) points(e, 1); if (B.phase !== "combat") return; }
  if (k === "etages") for (const e of debout(B)) if ((e.perce ?? 0) >= n) { finir(e, BUTS.etages.fin); return; }
  if (k === "ogives" && B.ecoule > 12 && B.ecoule % 5 === 0) { if (poserOgive(B)) { balises(); B.ogT = B.ecoule; } else if (B.ecoule - (B.ogT ?? 0) > [120, 85, 60][O().ia ?? 1] && !gens().some((p) => p.dimension.id === B.d && equipeDe(p.id) && flat(p.location, B.c) < 45 && !absent(p))) { const l = debout(B).filter((/** @type {any} */ e) => e.ia), e = l[Math.floor(Math.random() * l.length)]; if (e && ramasserIA(e)) { B.ogT = B.ecoule; dit((EN ? `§6[WARHEAD] §7A raider from the ${nom(e)} §7team brought it home` : `§6[OGIVE] §7Un commando de l'équipe ${nom(e)} §7l'a rapportée`)); marquer(e, "ogives"); } } }
  if (k === "noir") for (const e of debout(B)) { const F = fort(e); if (!F || F.hp <= 0 || puissance(F) > 0) continue; e.noir = (e.noir ?? 0) + 1; if (e.noir === Math.round(n / 3) || e.noir === Math.round((n * 2) / 3) || n - e.noir === 10) { dit((EN ? `§6[OBJECTIVE] §7The ${nom(e)} §7base has been in the dark for §f${e.noir} s§7 in total, out of ${n}` : `§6[OBJECTIF] §7La base ${nom(e)} §7est dans le noir depuis §f${e.noir} s§7 en tout, sur ${n}`)); alerte(F, (EN ? `§4§lRESTORE THE POWER §r§c${n - e.noir} s more and you lose` : `§4§lRÉTABLIS LE COURANT §r§cencore ${n - e.noir} s et c'est perdu`)); } if (e.noir >= n) { sortir(e, BUTS.noir.fin); return; } }
  if (k === "poste") for (const e of debout(B)) { const F = fort(e); if (F && F.hp > 0) prise(B, e, F, n); if (B.phase !== "combat") return; }
  if (k === "siege") { const a = B.eq.find((/** @type {any} */ e) => e.c === B.ass); if (a && (a.stock ?? 0) <= 0 && !enVol(a)) { B.calme = (B.calme ?? 0) + 1; if (B.calme > 6) finir(debout(B).filter((/** @type {any} */ e) => e !== a).sort((/** @type {any} */ x, /** @type {any} */ y) => sante(fort(y)) - sante(fort(x)))[0], (EN ? "the siege is repelled" : "le siège est repoussé")); } else B.calme = 0; return; }
  if (O().stock && debout(B).every((/** @type {any} */ e) => (e.stock ?? 0) <= 0 && !enVol(e))) { B.calme = (B.calme ?? 0) + 1; if (B.calme === 1) tous((p) => hud(p, (EN ? "§6No missile left anywhere: the strongest base wins" : "§6Plus un missile nulle part : la base la plus solide gagne"), 100)); if (B.calme > 8) { const l = debout(B).sort((/** @type {any} */ x, /** @type {any} */ y) => sante(fort(y)) - sante(fort(x))); finir(l.length > 1 && Math.abs(sante(fort(l[0])) - sante(fort(l[1]))) < 0.005 ? undefined : l[0], (EN ? "reserves exhausted, the strongest base wins" : "réserves épuisées, la base la plus solide l'emporte")); } } else if (O().stock) B.calme = 0;
  if (O().stock) { // une base à sec, l'autre qui garde ses missiles : elle a cinq minutes pour s'en servir, sinon on compare les bases
    const l = debout(B), vides = l.filter((/** @type {any} */ e) => (e.stock ?? 0) <= 0), reste = l.reduce((/** @type {number} */ n, /** @type {any} */ e) => n + Math.max(0, e.stock ?? 0), 0);
    if (!vides.length || vides.length === l.length || reste !== B.garde) { B.garde = reste; B.gardeT = B.ecoule; } else { const w = 300 - (B.ecoule - B.gardeT); if (w === 180 || w === 60) tous((p) => hud(p, (EN ? `§6Only one side still has missiles §8- ${w / 60} min to fire, then the bases are compared` : `§6Il reste des missiles d'un seul côté §8- ${w / 60} min pour tirer, puis on compare les bases`), 100)); if (w <= 0) { const o = l.sort((/** @type {any} */ x, /** @type {any} */ y) => sante(fort(y)) - sante(fort(x))); finir(Math.abs(sante(fort(o[0])) - sante(fort(o[1]))) < 0.005 ? undefined : o[0], (EN ? "nobody is firing anymore, the strongest base wins" : "plus personne ne tire, la base la plus solide l'emporte")); } }
  }
  void dim;
}
/** Zone de la salle de commandement : étage 5 de la grande base, étage du bas dans les petites */
const salle = (F) => (tour(F) ? SALLE : 1);
function prise(B, e, F, n) {
  const z = salle(F), l = dedans(F).filter((q) => q.i === z && !occupe(q.p) && /survival|adventure|creative/i.test(String(quiet(() => q.p.getGameMode())))), eux = [...new Set([...l.map((q) => equipeDe(q.p.id)).filter((x) => x && x !== e), ...commandos.filter((c) => c.F === F.id && c.pose && c.l.some((s) => s.pv > 0)).map((c) => B.eq.find((/** @type {any} */ x) => x.c === c.c))])], nous = l.some((q) => equipeDe(q.p.id) === e), C = (e.capt ??= { c: 0, n: 0 });
  if (!eux.length) { if (C.n > 0) C.n = Math.max(0, C.n - 0.5); return; } if (nous || eux.length > 1) { for (const q of l) hud(q.p, (EN ? "§6Command room contested" : "§6Salle de commandement disputée"), 25); return; }
  const a = eux[0]; if (C.c !== a.c) { C.c = a.c; C.n = 0; } C.n++; if (C.n === 1 || C.n % 5 === 0) alerte(F, (EN ? `§4§lTHEY ARE TAKING YOUR COMMAND ROOM §r§c${tour(F) ? "floor 5" : "at the bottom"}, ${Math.ceil(n - C.n)} s left` : `§4§lILS PRENNENT TA SALLE DE COMMANDEMENT §r§c${tour(F) ? "étage 5" : "au fond"}, encore ${Math.ceil(n - C.n)} s`), "alerte_critique"); for (const q of l) { hud(q.p, (EN ? `§6Taking the room §f${"|".repeat(Math.round((C.n / n) * 20))}§8${"|".repeat(Math.max(0, 20 - Math.round((C.n / n) * 20)))}` : `§6Prise de la salle §f${"|".repeat(Math.round((C.n / n) * 20))}§8${"|".repeat(Math.max(0, 20 - Math.round((C.n / n) * 20)))}`), 25); own(q.p, "radar_bip", 0.5, 0.8 + C.n / n); }
  if (C.n >= n) sortir(e, (EN ? `${BUTS.poste.fin} by the ${COUL[a.c].n.toLowerCase()} team` : `${BUTS.poste.fin} par l'équipe ${COUL[a.c].n.toLowerCase()}`), a);
}
/** Où en est chaque équipe : texte court pour les menus et le tableau de droite */
export function avancee(e) {
  const k = but(), n = O().cible, B = jeu.b; if (!B) return "";
  if (k === "siege") return e.c === B.ass ? (EN ? `${e.stock ?? 0} missiles left` : `${e.stock ?? 0} missiles restants`) : (EN ? "besieged" : "assiégé"); const s = O().stock ? `, ${e.stock ?? 0} missiles` : "";
  return (k === "points" ? `${Math.min(n, e.pts ?? 0)} / ${n} points` : k === "etages" ? (EN ? `${e.perce ?? 0} / ${n} floors` : `${e.perce ?? 0} / ${n} étages`) : k === "ogives" || k === "noyaux" ? `${e[k] ?? 0} / ${n} ${BUTS[k].u}` : k === "noir" ? (EN ? `${e.noir ?? 0} / ${n} s in the dark` : `${e.noir ?? 0} / ${n} s dans le noir`) : k === "poste" ? (EN ? `room taken at ${Math.round(((e.capt?.n ?? 0) / n) * 100)}%` : `salle prise à ${Math.round(((e.capt?.n ?? 0) / n) * 100)} %`) : "") + s;
}
/** Nombre à afficher sur le tableau de droite ; rien pour le but classique */
export const score = (e) => { const k = but(); return k === "points" ? e.pts ?? 0 : k === "etages" ? e.perce ?? 0 : k === "ogives" || k === "noyaux" ? e[k] ?? 0 : k === "noir" ? Math.max(0, (O().cible ?? 0) - (e.noir ?? 0)) : k === "siege" && e.c === jeu.b?.ass ? e.stock ?? 0 : O().stock ? e.stock ?? 0 : undefined; };
export const uniteScore = () => { const k = but(); return k === "points" ? "Points" : k === "etages" ? (EN ? "Floors pierced" : "Étages percés") : k === "ogives" ? (EN ? "Warheads" : "Ogives") : k === "noyaux" ? (EN ? "Power cells" : "Noyaux") : k === "noir" ? (EN ? "Seconds of power" : "Secondes de courant") : k === "siege" || O().stock ? "Missiles" : ""; };

// ===================== COMMANDOS DE L'ORDINATEUR =====================
// Trois hommes entrent dans la base, tirent, et font ce que ferait un joueur : voler le noyau, tenir la salle, saboter.
/** @type {any[]} */
let commandos = [];
export const commandosDans = (F) => commandos.filter((c) => c.F === F.id && c.pose).length;
/** Posés ou en route */
export const commandosPour = (F) => commandos.filter((c) => c.F === F.id && !c.garde && !c.fin).length;
/** Une équipe envoyée par la campagne. i : étage, n : hommes, delai : secondes, garde : reste sur place, nom : pour un homme à part */
export function envoyerCommando(F, c, o) { commandos.push({ c, F: F.id, i: o.i, t: 0, pose: false, l: [], fait: 0, dl: o.delai ?? 30, nb: o.n ?? 3, pvh: o.pv, garde: !!o.garde, nom: o.nom, muet: !!o.muet }); if (!o.muet) alerte(F, (EN ? `§6§lINTRUDER INCOMING §r§7floor ${tour(F) ? o.i + 1 : "at the bottom"}, in ${o.delai ?? 30} s` : `§6§lINTRUS EN APPROCHE §r§7étage ${tour(F) ? o.i + 1 : "du bas"}, dans ${o.delai ?? 30} s`), "corne"); }
/** Appelé quand un commando est éliminé (vrai) ou a réussi son sabotage (faux) */
export const quandCommando = /** @type {((C: any, mort: boolean) => void)[]} */ ([]);
export const retirerCommandos = (F) => { for (const C of commandos) if (C.F === F.id) for (const s of C.l) drop(s.e); commandos = commandos.filter((C) => C.F !== F.id); };
/** Le chef d'un commando, s'il est encore debout */
export const chefCommando = (nom) => { for (const C of commandos) if (C.nom === nom && C.pose && C.l[0]?.pv > 0) return { C, s: C.l[0] }; return undefined; };
function envoyer(B, e, F) {
  const veut = but() === "poste" ? salle(F) : but() === "noyaux" || but() === "noir" ? (tour(F) ? COURANT : 1) : tour(F) ? [2, SALLE, COURANT, 7][Math.floor(Math.random() * 4)] : 1;
  commandos.push({ c: e.c, F: F.id, i: veut, t: 0, pose: false, l: [], fait: 0 }); alerte(F, (EN ? `§6§l${COUL[e.c].n.toUpperCase()} RAIDER INCOMING §r§7he gets in within thirty seconds, floor ${tour(F) ? veut + 1 : "at the bottom"}` : `§6§lCOMMANDO ${COUL[e.c].n.toUpperCase()} EN APPROCHE §r§7il entrera dans trente secondes, étage ${tour(F) ? veut + 1 : "du bas"}`), "corne");
}
export function vivreCommandos(B, dim) {
  commandos = commandos.filter((C) => {
    const F = tousForts().find((o) => o.id === C.F), e = B.eq.find((/** @type {any} */ q) => q.c === C.c) ?? (B.camp ? { c: C.c, ids: [], noms: [(EN ? "Raider" : "Commando")] } : undefined), D = B.eq.find((/** @type {any} */ q) => q.fort === C.F); if (!F || !e || !D || D.out || F.hp <= 0) { for (const s of C.l) drop(s.e); return false; } C.t++;
    const o = tour(F) ? PLANS[F.t].et[C.i].o : [0, PLANS[F.t].bas + 1, 2], coin = [[1.8, 1.4], [-1.8, 1.2], [0.4, 2.8], [-0.6, -1.6], [2.4, -1.2]]; if (C.t < (C.dl ?? 30)) return true;
    if (!C.pose) { C.pose = true; C.t = 30; const n = Math.min(5, C.nb ?? 2 + (O().ia ?? 1 ? 1 : 0)); for (let k = 0; k < n; k++) C.l.push({ nom: k ? undefined : C.nom, pv: (k ? undefined : C.pvh) ?? [16, 22, 28][O().ia ?? 1], w: pt(F, o[0] + coin[k][0], o[1], o[2] + coin[k][1]), n: k, e: undefined }); if (!C.muet) alerte(F, (EN ? `§4§lRAIDER IN THE BASE §r§cfloor ${tour(F) ? C.i + 1 : "at the bottom"}: eliminate him` : `§4§lCOMMANDO DANS LA BASE §r§cétage ${tour(F) ? C.i + 1 : "du bas"} : élimine-le`)); }
    const J = gens().filter((p) => p.dimension.id === B.d && equipeDe(p.id) && equipeDe(p.id) !== e && !absent(p) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0);
    for (const s of C.l) {
      if (s.pv <= 0) { if (s.e && ++s.mort > 2) { drop(s.e); s.e = undefined; } continue; } const but_ = J.map((p) => ({ p, d: len(sub(p.location, s.w)) })).sort((x, y) => x.d - y.d)[0]; if (!but_ || but_.d > 60) { if (s.e) { drop(s.e); s.e = undefined; } continue; }
      if (!s.e?.isValid) { s.e = visual(dim, "arsenal:escorte", s.w); quiet(() => { s.e?.setProperty("arsenal:equipe", C.c); if (s.e) s.e.nameTag = (EN ? `${COUL[C.c].c}${s.nom ?? (C.garde ? "Guard" : "Raider")}` : `${COUL[C.c].c}${s.nom ?? (C.garde ? "Garde" : "Commando")}`); }); }
      if (but_.d < 22 && ++s.n % 2 === 0) { const a = add(s.w, { x: 0, y: 1.45, z: 0 }), b = add(but_.p.location, { x: 0, y: 1.1, z: 0 }), u = norm(sub(b, a)); if (!quiet(() => rayBloc(dim, a, u, { maxDistance: Math.max(0.5, but_.d - 0.6), includePassableBlocks: false }))) { quiet(() => s.e?.setProperty("arsenal:tir", (s.n >> 1) % 8)); for (let i = 0; i < 3; i++) system.runTimeout(() => quiet(() => fx(dim, "tracante", a, { direction: norm(add(u, { x: rnd(0.04), y: rnd(0.03), z: rnd(0.04) })), vitesse: 160, duree: but_.d / 160 })), i * 2); sound(dim, "assaut", a, 2.4, 1); if (Math.random() < [0.25, 0.4, 0.52][O().ia ?? 1] * (but_.p.isSneaking ? 0.7 : 1)) quiet(() => but_.p.applyDamage(3, { cause: EntityDamageCause.entityAttack, damagingEntity: s.e })); } }
    }
    if (!C.l.some((s) => s.pv > 0)) { if (!C.fin) { C.fin = C.t; if (!C.muet) dit((EN ? `§6[RAIDER] §7The one from the ${nom(e)} §7team is eliminated` : `§6[COMMANDO] §7Celui de l'équipe ${nom(e)} §7est éliminé`)); for (const f of quandCommando) quiet(() => f(C, true)); } if (C.t - C.fin < 4) return true; for (const s of C.l) drop(s.e); return false; }
    if (C.garde) return true; if (but() === "poste" && C.i === salle(F)) { if (C.t > 30 + O().cible * 2 + 20) { for (const s of C.l) drop(s.e); return false; } return true; } // ils tiennent la salle, le compte se fait comme pour un joueur
    if (C.t === 45) alerte(F, (EN ? `§4The raider is sabotaging floor ${tour(F) ? C.i + 1 : "at the bottom"}: fifteen seconds left` : `§4Le commando sabote l'étage ${tour(F) ? C.i + 1 : "du bas"} : encore quinze secondes`)); if (C.t < 60) return true;
    for (const s of C.l) drop(s.e); if (but() === "noyaux") { dit((EN ? `§6[RAID] §7The ${nom(e)} §7team stole a power cell from ${nom(D)}` : `§6[RAID] §7L'équipe ${nom(e)} §7a volé un noyau ${nom(D)}`)); blesser(F, 200, fort(e)?.o, (EN ? "Power cell stolen" : "Noyau volé")); marquer(e, "noyaux"); }
    else { (F.sab ??= {})[C.i] = Date.now() + 60000; for (let k = 0; k < 3; k++) quiet(() => trancher(F, C.i, ["c", "a", "e"][k], undefined, "commando")); sauverForts(); for (const f of quandEtage) quiet(() => f(F, C.i, 45, fort(e)?.o, "Sabotage", false)); alerte(F, (EN ? `§4Floor ${tour(F) ? C.i + 1 : "at the bottom"} sabotaged for one minute` : `§4Étage ${tour(F) ? C.i + 1 : "du bas"} saboté pour une minute`)); blesser(F, 60, fort(e)?.o, "Sabotage"); } for (const f of quandCommando) quiet(() => f(C, false)); return false;
  });
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource }) => {
  if (e.typeId !== "arsenal:escorte" || !commandos.length || !e.isValid) return; let S, C; for (const c of commandos) { const s = c.l.find((/** @type {any} */ x) => x.e?.id === e.id); if (s) { S = s; C = c; } } if (!S || S.pv <= 0) return;
  quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const p = /** @type {any} */ (damageSource?.damagingEntity); if (p && equipeDe(p.id)?.c === C.c) return; S.pv -= damage; if (S.pv > 0) return; S.mort = 0; quiet(() => { e.setProperty("arsenal:mort", 1); e.nameTag = ""; }); if (p?.typeId === "minecraft:player") { own(p, "elimine", 0.8); hud(p, (EN ? "§aRaider eliminated" : "§aCommando éliminé"), 40); quiet(() => stat(p).k++); }
});

// ===================== L'ORDINATEUR S'ADAPTE AUX RÈGLES =====================
function ia(B, dim) {
  if (B.camp?.calme) return;
  for (const e of debout(B)) {
    if (!e.ia) continue; const F = fort(e), dur = O().ia ?? 1, now = B.ecoule; if (!F || F.hp <= 0) continue; const l = debout(B).filter((/** @type {any} */ q) => q !== e), G_ = l[Math.floor(Math.random() * l.length)], G = G_ && fort(G_); if (!G) continue; const g = fantome(F.o, F.on, dim, pt(F, 0, 4, 0)), t = () => ({ cx: Math.round(G.x + rnd(10)), cz: Math.round(G.z + rnd(10)), exact: true });
    if (B.froid) continue;
    if (now >= (e.artT ??= 12) && !interdit(F, "artillerie")) { e.artT = now + [16, 11, 8][dur]; const P = bases.filter((o) => o.k === "art" && o.o === F.o && o.n > 0 && !o.busy), b = P[Math.floor(Math.random() * P.length)]; if (b) { const w = t(); Object.assign(b, { cx: w.cx, cz: w.cz, cy: undefined }); quiet(() => feu(g, b, 1, 2 + dur)); } } if (B.camp) continue; // en campagne, le commandant décide du reste
    if ((exclu("missiles") || but() === "siege") && now >= (e.altT ??= 14)) { e.altT = now + Math.round([44, 32, 22][dur] / Math.sqrt(cadence(F))); const c = ["drones", "avions"].filter((k) => !interdit(F, k)), k = c[Math.floor(Math.random() * c.length)]; if (k === "drones") quiet(() => essaim(F, G, undefined, 6 + dur * 3)); else if (k === "avions") quiet(() => sendPlane(g, Math.random() < 0.6 ? "attaque" : "bombardier", t(), { foe: F.o, v: Math.random() < 0.5 ? 1 : 7, flares: dur })); }
    if (!O().sans?.includes("raid") && (["poste", "noyaux", "noir"].includes(but()) || O().commando || (but() === "siege" && e.c !== B.ass)) && now >= (e.comT ??= [140, 105, 80][dur]) && !commandos.some((c) => c.c === e.c)) { e.comT = now + [170, 125, 90][dur]; if (de(G_).length) envoyer(B, e, G); else if (now > 180 && Math.random() < [0.25, 0.4, 0.55][dur]) sansTemoin(B, e, G_, G); }
  }
}
/** Deux ordinateurs entre eux : le raid se joue aux dés, personne n'est là pour le voir */
function sansTemoin(B, e, d, G) { if (but() === "poste") { if (Math.random() < 0.35) sortir(d, (EN ? `${BUTS.poste.fin} by the ${COUL[e.c].n.toLowerCase()} team` : `${BUTS.poste.fin} par l'équipe ${COUL[e.c].n.toLowerCase()}`), e); } else { if (tour(G)) (G.sab ??= {})[COURANT] = Date.now() + 40000; blesser(G, 90, fort(e)?.o, "Sabotage"); if (but() === "noyaux") marquer(e, "noyaux"); } }

// ===================== TOURS, ACTES, ROULETTE =====================
function tourSuivant(B) { const l = debout(B); if (!l.length) return; const i = l.findIndex((/** @type {any} */ e) => e.c === B.tt?.c), e = l[(i + 1) % l.length]; B.tt = { c: e.c, t: O().tour }; if (e.ia) e.next = B.ecoule + 2; tous((p) => { const m = equipeDe(p.id) === e; if (equipeDe(p.id)) { titre(p, m ? (EN ? "§l§aYOUR TURN TO FIRE" : "§l§aÀ TOI DE TIRER") : (EN ? `§l${COUL[e.c].c}TURN: ${COUL[e.c].n.toUpperCase()}` : `§l${COUL[e.c].c}TOUR ${COUL[e.c].n.toUpperCase()}`), m ? (EN ? `§7${O().tour} seconds, then it is the other side's turn` : `§7${O().tour} secondes, puis c'est à l'autre`) : (EN ? "§7repair, reload, get your defenses ready" : "§7répare, recharge, prépare ta défense"), 40); own(p, m ? "corne" : "bip", 0.7); } }); }
export function entree(B, k, on, dim) { // ce qu'une règle change au moment où elle s'allume ou s'éteint
  if (k === "orage") { B.orage = on ? Date.now() + 9e12 : 1; quiet(() => dim.setWeather(on ? WeatherType.Thunder : WeatherType.Clear, on ? 1000000 : 6000)); }
  if (k === "nuit") quiet(() => world.setTimeOfDay(on ? 17000 : 3000));
}
function roulette(B, dim) {
  if (!O().roul || B.ecoule % 150 !== 20) return; const l = Object.keys(MUTS).filter((k) => k !== B.roul && k !== "fragile" && !O().mut?.includes(k)), k = l[Math.floor(Math.random() * l.length)], v = B.roul; B.roul = k; if (v) entree(B, v, false, dim); entree(B, k, true, dim);
  tous((p) => { titre(p, `§l§6${MUTS[k].n.toUpperCase()}`, `§7${MUTS[k].d}`, 90); own(p, "corne", 0.8); }); dit(`§6[ROULETTE] §f${MUTS[k].n}§7 : ${MUTS[k].d}`);
}
/** Un étage percé profite à celui qui l'a percé */
system.run(() => { quandEtage.push((F, _i, _n, qui, _q, casse) => {
  const B = jeu.b; if (!casse || !B || B.phase !== "combat") return; const a = qui && equipeDe(qui), e = equipe(F); if (!a || a === e) return; if (but() === "points") points(a, 15); if (mut("butin")) { const A = fort(a); if (A) { ravitailler(A); toutPret(A); for (const p of de(a)) hud(p, (EN ? "§aLoot: full ammo and support ready" : "§aButin : munitions pleines et soutiens prêts"), 60); } }
}); });
/** Dernier souffle : la base battue vide ses silos sur les autres */
export function posthume(e) { if (!mut("souffle")) return; const B = jeu.b, F = fort(e), l = debout(B).filter((/** @type {any} */ q) => q !== e), dim = monde(B.d); if (!F || !l.length) return; tous((p) => hud(p, (EN ? `§4§lLAST BREATH §r§7the ${COUL[e.c].n.toLowerCase()} base empties its silos` : `§4§lDERNIER SOUFFLE §r§7la base ${COUL[e.c].n.toLowerCase()} vide ses silos`), 90)); for (let k = 0; k < 8; k++) system.runTimeout(() => { if (jeu.b !== B) return; const G = fort(l[k % l.length]); if (!G) return; const u = norm({ x: G.x - F.x, y: 0, z: G.z - F.z }); quiet(() => missile(dim, /** @type {any} */ ({ cx: Math.round(G.x + rnd(12)), cy: undefined, cz: Math.round(G.z + rnd(12)), exact: true }), u, false, k % 3 === 2 ? 15 : 1, "souffle", (EN ? "Last breath" : "Dernier souffle"))); }, 10 + k * 9); }
/** Règle « leurres » : une salve part toujours avec de faux échos */
export function salvePartie(F) { if (mut("leurres")) system.runTimeout(() => quiet(() => fauxMissiles(F)), 20); }

// ===================== PIÈCES D'ARTILLERIE POSÉES D'OFFICE =====================
export function poserPieces(B, dim) {
  if (!O().pieces && !O().piecesEq) return; const K = ["art_caesar", "art_pzh2000", "art_himars", "art_grad"];
  for (const [i, e] of B.eq.entries()) { const F = fort(e), n = Number(O().piecesEq?.[i] ?? O().pieces) || 0; if (!F || !n) continue; const R = PLANS[F.t].R; zone("bat_" + i, dim, F.x, F.z, R + 26); let k = 0, essai = 0; const h = boucle(() => {
    if (jeu.b !== B || k >= n || essai > 60) { system.clearRun(h); saveBases(); return; } const a = essai++ * 0.75 + k, r = R + 13 + (essai % 3) * 3, x = Math.round(F.x + Math.cos(a) * r), z = Math.round(F.z + Math.sin(a) * r), s = sol(dim, x, z), T = [[7, 0], [-7, 0], [0, 7], [0, -7]].map(([u, v]) => sol(dim, x + u, z + v)); if (!s || s.eau || T.some((q) => !q || q.eau || Math.abs(q.y - s.y) > 1) || bases.some((b) => b.d === B.d && Math.abs(b.x - x) + Math.abs(b.z - z) < 13)) return;
    const bl = quiet(() => dim.getBlock({ x, y: s.y + 1, z })); if (!bl || !(bl.isAir || /grass|fern|flower|snow_layer|bush/.test(bl.typeId))) return; const id = "arsenal:" + K[k % K.length], p = de(e)[0] ?? fantome(F.o, F.on, dim, pt(F, 0, 4, 0)); quiet(() => { bl.setType(id); const b = install(bl, p, undefined, id, F.o, F.on); Object.assign(b, { bat: 1, inf: false, n: 40 }); k++; }); }, 3); }
}
export const recharger = (B) => { for (const b of bases) if (b.k === "art" && b.bat && b.d === B.d && equipeDe(b.o) && b.n < 24) b.n = 40; };

// ===================== ÉVÉNEMENTS EN PLUS =====================
export const EXTRA = ["t", "r", "n", "f", "s", "m"];
/** Renvoie vrai si l'événement est l'un des nouveaux */
export function evenementPlus(B, dim, t) {
  const F_ = debout(B).map(fort).filter(Boolean), dire = (a, b, son = "corne") => tous((p) => { titre(p, a, b, 70); own(p, son, 0.7); });
  if (t === "t") { B.paix = B.ecoule + 40; dire((EN ? "§l§bCEASEFIRE" : "§l§bCESSEZ-LE-FEU"), (EN ? "§7forty seconds without a shot: repair and prepare your salvo" : "§7quarante secondes sans un tir : répare et prépare ta salve")); return true; }
  if (t === "r") { for (const F of F_) { ravitailler(F); toutPret(F); } dire((EN ? "§l§aREINFORCEMENTS" : "§l§aRENFORTS"), (EN ? "§7full ammo and support ready for everyone" : "§7munitions pleines et soutiens prêts pour tout le monde")); return true; }
  if (t === "n") { for (const F of F_) { couperCourant(F, 25); } dire((EN ? "§l§4GENERAL BLACKOUT" : "§l§4PANNE GÉNÉRALE"), (EN ? "§7every base on batteries, twenty-five seconds" : "§7toutes les bases sur batteries, vingt-cinq secondes"), "iem"); return true; }
  if (t === "f") { for (const F of F_) quiet(() => fauxMissiles(F)); dire((EN ? "§l§6GHOST ECHOES" : "§l§6ÉCHOS FANTÔMES"), (EN ? "§7fake missiles on every radar" : "§7de faux missiles sur tous les radars"), "radar_bip"); return true; }
  if (t === "s") { B.vus = B.ecoule + 30; dire((EN ? "§l§eEVERYONE IS SPOTTED" : "§l§eTOUT LE MONDE EST REPÉRÉ"), (EN ? "§7thirty seconds, everyone sees the others through walls" : "§7trente secondes, chacun voit les autres à travers les murs")); return true; }
  if (t === "m") { dire((EN ? "§l§cMISSILE RAIN" : "§l§cPLUIE DE MISSILES"), (EN ? "§7every base is targeted: shoot them down" : "§7chaque base est visée : à toi de les abattre"), "alarme_combat"); F_.forEach((F, i) => { for (let k = 0; k < 5; k++) system.runTimeout(() => { if (jeu.b !== B) return; const a = Math.random() * 6.283; quiet(() => missile(dim, /** @type {any} */ ({ cx: Math.round(F.x + rnd(14)), cy: undefined, cz: Math.round(F.z + rnd(14)), exact: true }), { x: Math.cos(a), y: 0, z: Math.sin(a) }, false, 1, "pluie", (EN ? "Missile rain" : "Pluie de missiles"))); }, 20 + i * 5 + k * 26); }); return true; }
  return false;
}
const couperCourant = (F, s) => { const L = vie(F); if (L) L.noir = Math.max(L.noir ?? 0, system.currentTick + s * 20); };
/** Écart entre deux événements automatiques, selon le réglage */
export const pasEvenement = () => [1, 1.8, 1, 0.55, 0.28][O().freq ?? 2];

// ===================== DÉBUT, BOUCLE ET FIN =====================
/** Au début de la préparation */
export function debutPartie(B, dim) {
  const o = B.opts; for (const e of B.eq) { e.pts = e.perce = e.ogives = e.noyaux = e.noir = 0; e.capt = e.stock = undefined; e.artT = e.altT = e.comT = undefined; }
  B.ass = o.but === "siege" ? ((o._ass ?? 0) % B.eq.length) + 1 : undefined; if (o.but === "siege") { const a = B.eq[B.ass - 1]; a.stock = o.cible; } else if (o.stock) for (const e of B.eq) e.stock = o.stock;
  if (o.but === "points" && !o.relais) o.relais = true; if (mut("fragile")) for (const e of B.eq) { const F = fort(e); if (F) F.hp = 500; } for (const k of o.mut ?? []) entree(B, k, true, dim); const F_ = B.eq.map(fort).filter(Boolean), r = RYTHMES[o.ryt ?? 1].k; if (r !== 1 && !o.minutes && !o.pal0) B.seuils = B.seuils.map((/** @type {number} */ s) => Math.round(s / Math.sqrt(r)));
  void F_; poserPieces(B, dim); commandos = [];
}
export function debutCombat(B) { if (O().tour) { B.tt = undefined; tourSuivant(B); } if (O().esc) annonceActe(B); if (O().but === "siege") tous((p) => { const e = equipeDe(p.id); if (e) system.runTimeout(() => titre(p, e.c === B.ass ? (EN ? "§l§cYOU ARE THE BESIEGER" : "§l§cTU ASSIÈGES") : (EN ? "§l§bYOU ARE UNDER SIEGE" : "§l§bTU ES ASSIÉGÉ"), e.c === B.ass ? (EN ? `§7${O().cible} missiles to destroy their reactor` : `§7${O().cible} missiles pour détruire leur réacteur`) : (EN ? "§7hold until their last missile" : "§7tiens jusqu'à leur dernier missile"), 100), 80); }); }
function annonceActe(B) { const A = ACTES[acte(B)]; tous((p) => { titre(p, `§l§6${A.n.toUpperCase()}`, `§7${A.d}`, 90); own(p, "corne", 0.8); }); dit((EN ? `§6[ESCALATION] §f${A.n}§7: ${A.d}` : `§6[ESCALADE] §f${A.n}§7 : ${A.d}`)); }
/** Une fois par seconde, en combat */
export function seconder(B, dim) {
  const o = B.opts; if (o.esc && B.ecoule > 1 && B.seuils.includes(B.ecoule)) annonceActe(B); if (B.tt) { if (--B.tt.t <= 0) tourSuivant(B); else if (B.tt.t <= 3) for (const p of gens()) if (equipeDe(p.id)?.c === B.tt.c) own(p, "bip", 0.6); }
  roulette(B, dim); if (B.ecoule % 30 === 0) recharger(B); for (const x of o.prog ?? []) if (B.ecoule === x.m * 60) quiet(() => evenement(B, dim, x.k));
  if (o.sans?.includes("dca")) for (const e of B.eq) { const F = fort(e); if (!F) continue; F.laser = F.ondes = F.der = F.haut = false; for (const b of bases) if (b.lot === F.id && (b.k === "dca" || b.k === "ciws")) b.hold = true; }
  if ((mut("vus") || (B.vus ?? 0) > B.ecoule) && B.ecoule % 2 === 0) { const l = gens().filter((p) => p.dimension.id === B.d && equipeDe(p.id) && !absent(p)); for (const p of l) for (const q of l) if (equipeDe(p.id) !== equipeDe(q.id)) quiet(() => p.spawnParticle("arsenal:cible", add(q.location, { x: 0, y: 1, z: 0 }))); }
  if (mut("nuit") && B.ecoule % 60 === 0) quiet(() => world.setTimeOfDay(17000)); quiet(() => vivreCommandos(B, dim)); if (!B.guide) quiet(() => ia(B, dim)); if (B.phase === "combat") quiet(() => suivreBut(B, dim));
}
/** Règles changées par l'opérateur en pleine partie : mises en route et arrêts, annoncés à tous */
export function reglesChangees(B, avant) {
  const dim = monde(B.d), [m0, s0] = avant, m1 = B.opts.mut ?? [], s1 = B.opts.sans ?? [], n = (l) => l.join(", ").toLowerCase(), on = m1.filter((/** @type {string} */ k) => !m0.includes(k)), off = m0.filter((/** @type {string} */ k) => !m1.includes(k)), non = s1.filter((/** @type {string} */ k) => !s0.includes(k)), oui = s0.filter((/** @type {string} */ k) => !s1.includes(k));
  if (but() === "siege") for (const l of [s1]) { const i = l.indexOf("missiles"); if (i >= 0) { l.splice(i, 1); const j = non.indexOf("missiles"); if (j >= 0) non.splice(j, 1); dit((EN ? "§6[REFEREE] §7A siege is played with missiles: they stay allowed" : "§6[ARBITRE] §7Un siège se joue avec des missiles : ils restent permis")); } }
  for (const k of on) entree(B, k, true, dim); for (const k of off) entree(B, k, false, dim); if (oui.includes("dca")) rendreDefenses(B); if (B.opts.cyber === false && !s1.includes("cyber")) s1.push("cyber"); if (B.opts.ev) B.ev = Math.min(B.ev ?? 0, (B.ecoule ?? 0) + Math.round(130 * pasEvenement())); if (B.opts.tour ? !B.tt && B.phase === "combat" : B.tt) { B.tt = undefined; if (B.opts.tour) tourSuivant(B); } if (!B.opts.roul) B.roul = undefined;
  if (B.opts.stock) for (const e of B.eq) e.stock ??= B.opts.stock; else if (but() !== "siege") for (const e of B.eq) e.stock = undefined;
  const t = [on.length && (EN ? `§aadded: §f${n(on.map((/** @type {string} */ k) => MUTS[k].n))}` : `§aen plus : §f${n(on.map((/** @type {string} */ k) => MUTS[k].n))}`), off.length && (EN ? `§cover: §f${n(off.map((/** @type {string} */ k) => MUTS[k].n))}` : `§cterminé : §f${n(off.map((/** @type {string} */ k) => MUTS[k].n))}`), non.length && (EN ? `§cforbidden: §f${n(non.map((/** @type {string} */ k) => ARMES[k].n))}` : `§cinterdit : §f${n(non.map((/** @type {string} */ k) => ARMES[k].n))}`), oui.length && (EN ? `§aallowed again: §f${n(oui.map((/** @type {string} */ k) => ARMES[k].n))}` : `§ade nouveau permis : §f${n(oui.map((/** @type {string} */ k) => ARMES[k].n))}`)].filter(Boolean); dit((EN ? `§6[REFEREE] §7Rules changed ${t.length ? `§8- ${t.join("§7, ")}` : ""}` : `§6[ARBITRE] §7Règles modifiées ${t.length ? `§8- ${t.join("§7, ")}` : ""}`)); tous((p) => own(p, "corne", 0.6));
}
const rendreDefenses = (B) => { for (const e of B.eq) { const F = tousForts().find((f) => f.id === e.fort); if (!F) continue; F.laser = F.ondes = F.der = F.haut = undefined; for (const b of bases) if (b.lot === F.id && (b.k === "dca" || b.k === "ciws")) b.hold = false; } };
/** Fin de partie, quelle qu'en soit la raison : on rend les réglages des bases */
export function fermerPartie(B) { for (const C of commandos) for (const s of C.l) drop(s.e); commandos = []; if (B?.opts.sans?.includes("dca")) rendreDefenses(B); }

// ===================== MANCHES =====================
/** Note le gagnant de la manche ; renvoie l'annonce, ou rien si la partie n'a pas de manches */
export function noterManche(B, e) { const o = B.opts; if (!(o.man > 1)) return ""; const V = (o._v ??= B.eq.map(() => 0)); if (e) V[e.c - 1]++; o._n = (o._n ?? 1) + 1; return (EN ? `Rounds: ${B.eq.map((/** @type {any} */ q) => `${COUL[q.c].n} ${V[q.c - 1]}`).join(", ")} §8(${o.man} to win)` : `Manches : ${B.eq.map((/** @type {any} */ q) => `${COUL[q.c].n} ${V[q.c - 1]}`).join(", ")} §8(${o.man} pour gagner)`); }
/** Reste-t-il une manche à jouer ? */
export const encore = (B) => { const o = B.opts; return o.man > 1 && Math.max(...(o._v ?? [0])) < o.man && (o._n ?? 1) <= o.man * B.eq.length; };
/** Réglages de la manche suivante */
export function mancheSuivante(B) { const o = { ...B.opts, prep: 1, _v: [...(B.opts._v ?? [])], _n: B.opts._n }; if (o.but === "siege") o._ass = (o._ass ?? 0) + 1; return o; }
