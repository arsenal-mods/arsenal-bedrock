import { garderMonde, lireMonde } from "./memoire.js";
import { EN, bilingue } from "./langue.js";
import { system, world } from "@minecraft/server";
import { own, quiet } from "./main.js";
import { equipeDe, jeu } from "./equipes.js";
import { bases, flat, flying } from "./missiles.js";
import { PLANS } from "./plans.js";
import { pt } from "./forts.js";
import { etages, marche, nomEtage, quandEtage } from "./etages.js";
import { sousTerre } from "./fil.js";
import { appeler, bouclierDe, ravitailler, toutPret } from "./soutien.js";
import { parachuter } from "./terrain.js";
import { film, finir, fusion } from "./bataille.js";
import { CHEF, effondrer, peupler, renforts, vivreDedans } from "./infiltration.js";
import { absent } from "./corps.js";
import { debout, groupe, vider } from "./troupes.js";
import { annonce, central, lancerHors, perdre } from "./campagne.js";
import { attaquer, enRoute, nuee, outille, pretes, repond } from "./gestes.js";
import { equiper, n3, orbite, pl } from "./missions.js";
import { panneau } from "./menus.js";

// ===================== LA PRISE DE LA BASE =====================
// Un mode à part : toi, tu attaques ; la base d'en face ne fait que se défendre. D'abord on ouvre la brèche de loin, puis on saute dessus, on descend douze étages et on fait sauter le cœur.
const STORE = "arsenal:prise", CIBLES = [0, 1], COEUR = 11, DEMOLI = 240;
const lire = () => quiet(() => JSON.parse(lireMonde(STORE) ?? "null")) ?? {};
const ecrire = (o) => quiet(() => garderMonde(STORE, JSON.stringify(o)));
const NIV$ = () => ([(EN ? "Easy" : "Facile"), "Normal", (EN ? "Hard" : "Difficile")]);
let NIV = NIV$(); bilingue(NIV$, () => NIV, (v) => { NIV = v; });
const VIES = [0, 8, 4];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const bouche = (X, i) => !etages(X.G)[i].p, nom = (X, i) => nomEtage(X.G, i).toLowerCase();
const palier = (X, i) => { const w = pt(X.G, -12, PLANS[X.G.t].et[i].b[1], 0); return { x: Math.floor(w.x), y: Math.floor(w.y), z: Math.floor(w.z) }; };
/** Reprise à ce point après une mort */
function reprise(X, w, dit) { X.J.depot = w; for (const p of X.P) quiet(() => p.setSpawnPoint({ dimension: X.dim, x: Math.floor(w.x), y: Math.floor(w.y ?? 80), z: Math.floor(w.z) })); if (dit) central(dit); }
/** Un verrou à couper, étage par étage */
const verrou = (q) => ({
  aide: (EN ? "The enemy elevator is blocked, take the stairs. On the floor shown, keep the tool in hand and click eleven times on the machine at the end of the golden beam: it opens the rest. Guards hold the floors. If you die, you start again from the last lock you cut." : "L'ascenseur ennemi est bloqué, prends l'escalier. À l'étage indiqué, garde l'outil en main et clique onze fois sur l'équipement au bout du rayon doré : ça ouvre la suite. Des gardes tiennent les étages. Si tu meurs, tu repars du dernier verrou coupé."),
  vue: (X, p) => { const i = X.J.cle[q], S = X.J.sabo ?? {}; return S[i] ? { l: "" } : largue(X, p) ?? { l: outille(p) ? (EN ? `Sabotage: click here with the tool (${nom(X, i)})` : `Sabote : clique ici avec l'outil (${nom(X, i)})`) : (EN ? "Take the tool in your hand" : "Prends l'outil dans ta main"), c: { G: X.G, et: i }, k: q / 3 + (sousTerre(X.G, p) + 1) / 36 }; },
  act: (X, p) => sauter(X, p), sec: (X) => { vivreDedans(X); renforts(X); return !!(X.J.sabo ?? {})[X.J.cle[q]]; },
  fin: (X) => { reprise(X, palier(X, X.J.cle[q])); annonce((EN ? "§l§aLOCK CUT" : "§l§aVERROU COUPÉ"), q ? (EN ? "§7the core is no longer protected" : "§7le cœur n'est plus protégé") : (EN ? "§7you restart from here if you fall" : "§7tu repars d'ici si tu tombes"), "bien"); },
});
/** Trop loin de la base : on saute d'abord */
const largue = (X, p) => (flat(p.location, X.G) > 130 && !p.isFalling ? { l: (EN ? "Command Radio in hand: \"Jump onto their base\"" : "Émetteur en main : « Sauter sur leur base »"), k: 0.05, or: 1 } : undefined);
const sauter = (X, p) => (flat(p.location, X.G) > 130 ? [[(EN ? "Jump onto their base" : "Sauter sur leur base"), (EN ? "a plane drops you right next to it" : "un avion te largue juste à côté"), "avion_porteur", () => { const L = X.J.pl.saut; repond(p, (EN ? "§aHang on: drop in one second" : "§aAccroche-toi : largage dans une seconde")); parachuter(p, /** @type {any} */ ({ cx: L.x, cz: L.z, exact: true, ici: true, vise: { x: X.G.x, z: X.G.z } })); }]] : []);
const taux = (X) => CIBLES.reduce((s, i) => s + (X.J.n["e" + i] ? 100 : 100 - Math.max(0, etages(X.G)[i].h)), 0) / 200;
/** @type {any} */
const PRISE$ = () => ({ k: "prise", hors: true, ch: 0, n: (EN ? "Base raid" : "Prise de la base"), i: "module_tour", r: (EN ? "attack, break in, destroy the reactor" : "attaquer, entrer, détruire le réacteur"), eq: [{ ty: 4, chef: "garnison", ec: 210, a: 0, av: [-2, -1, 0] }], soi: 2,
  d: "", plan: [], but: (EN ? "the enemy reactor destroyed." : "le réacteur ennemi détruit."), fin: (EN ? "the reactor blew up" : "le réacteur a sauté"), conseil: (EN ? "Launch your missiles when its shield falls. Inside, advance floor by floor, and shoot before going down: guards are waiting near the machines." : "Lance tes missiles quand son bouclier tombe. Dedans, avance étage par étage, et tire avant de descendre : les gardes t'attendent près des équipements."), apres: "",
  o: { cyber: false, piecesSoi: 2 }, lieux: (X) => [{ k: "saut", de: X.G, a: 3.1416 + Math.atan2(X.G.z - X.F.z, X.G.x - X.F.x), d: 74, garde: 1 }], plans: (X) => [orbite(X.G, (EN ? "THEIR BASE" : "LEUR BASE"), (EN ? "it won't fire at you, it defends itself" : "elle ne tirera pas sur toi, elle se défend"), { r: 46, h: 20, a: 1 })],
  prep: (X) => { X.J.fragile = 1.5; },
  combat: (X) => {
    const { G, J } = X; J.cle = [4 + Math.floor(Math.random() * 2), 7 + Math.floor(Math.random() * 3)]; J.morts = 0; J.vies = VIES[J.niv ?? 0] || undefined; for (const b of bases) if (b.lot === G.id && b.k === "ciws") b.c = { ...(b.c ?? {}), joueur: false };
    const R = PLANS[X.F.t].R, w = pt(X.F, 0, 1, -R - 4); for (const p of X.P) { quiet(() => p.teleport({ x: w.x, y: X.F.y + 1.2, z: w.z }, { facingLocation: { x: G.x, y: G.y + 8, z: G.z } })); quiet(() => equiper(p, [["arsenal:c4", 6], ["arsenal:detonateur", 1], ["arsenal:grenade", 6], ["arsenal:trousse", 4], ["arsenal:vision", 1]])); } reprise(X, { x: w.x, y: X.F.y + 1, z: w.z });
  },
  retour: (X) => { if (X.J.vies !== undefined && X.J.vies > 0) central((EN ? `${pl(X.J.vies, "life")} left.` : `Encore ${pl(X.J.vies, "vie")}.`)); },
  etapes: [
    { aide: (EN ? "Take out the Command Radio. \"Fire at their defenses\" sends your missiles at the entrance, then at the launchers and air defense. \"Keep their air defense busy\" sends drones just before: your missiles get through better. When their shield is up, wait for it to fall, it doesn't last long." : "Prends l'émetteur. « Tirer sur leurs défenses » envoie tes missiles sur l'entrée, puis sur les rampes et la DCA. « Occuper leur DCA » envoie des drones juste avant : tes missiles passent mieux. Quand leur bouclier est levé, attends qu'il tombe, il ne dure pas longtemps."),
      deb: (X) => { toutPret(X.F); ravitailler(X.F); },
      vue: (X) => { const k = taux(X), n = pretes(X.F); if (bouclierDe(X.G)) return { l: (EN ? "Their shield is up: wait for it to fall" : "Leur bouclier est levé : attends qu'il tombe"), k }; if (X.J.n.tir && enRoute(X, X.G, 30)) return { l: (EN ? "Your missiles are on the way" : "Tes missiles sont en route"), k }; if (n < 3) return { l: (EN ? "Your silos are reloading, one more moment" : "Tes silos rechargent, encore un instant"), k: n / 6 }; return X.B.ecoule >= (X.J.nueeT ?? 0) && X.J.n.tir ? { l: (EN ? "Command Radio in hand: \"Keep their air defense busy\"" : "Émetteur en main : « Occuper leur DCA »"), k } : { l: (EN ? "Command Radio in hand: \"Fire at their defenses\"" : "Émetteur en main : « Tirer sur leurs défenses »"), k, or: 1 }; },
      act: (X, p) => [[(EN ? "Fire at their defenses" : "Tirer sur leurs défenses"), (EN ? `${pretes(X.F)} missiles ready, defenses at ${Math.round((1 - taux(X)) * 100)}%` : `${pretes(X.F)} missiles prêts, défenses à ${Math.round((1 - taux(X)) * 100)} %`), "m_lourd", () => { X.J.n.tir = 1; attaquer(X, p, X.G, CIBLES.find((i) => !X.J.n["e" + i]) ?? 0); }], [(EN ? "Keep their air defense busy" : "Occuper leur DCA"), (EN ? "sixteen drones, just before your missiles" : "seize drones, juste avant tes missiles"), "nuee_drones", () => { X.J.n.tir = 0; nuee(X, p, [{ x: X.G.x, z: X.G.z }], 16); }], [(EN ? "Bomber" : "Bombardier"), (EN ? "a heavy bomb on the entrance" : "une bombe lourde sur l'entrée"), "avion_bombardier", () => { const e = appeler(X.F, "bombardier", p, /** @type {any} */ ({ cx: X.G.x, cy: undefined, cz: X.G.z, exact: true })); repond(p, e ? "§6" + e : (EN ? "§aBomber on the way" : "§aBombardier en route"), !e); }]],
      sec: (X) => { for (const i of CIBLES) if (!X.J.n["e" + i] && !bouche(X, i)) { X.J.n["e" + i] = 1; annonce(i ? (EN ? "§l§aAIR DEFENSE AND LAUNCHERS OUT" : "§l§aDCA ET RAMPES HORS JEU") : (EN ? "§l§aENTRANCE TORN OPEN" : "§l§aENTRÉE ÉVENTRÉE"), CIBLES.every((q) => X.J.n["e" + q]) ? (EN ? "§7the way is clear" : "§7la voie est libre") : (EN ? "§7one more salvo on the other floor" : "§7encore une salve sur l'autre étage"), "bien"); } return CIBLES.every((i) => X.J.n["e" + i]); },
      fin: (X) => { const { G, J } = X, R = PLANS[G.t].R; for (const i of CIBLES) { etages(G)[i].p = 1; etages(G)[i].r = 0; } J.ouvert = 1; reprise(X, { ...J.pl.saut }); for (let k = 0; k < n3(X, [1, 2, 3]); k++) { const a = 1 + k * 2.094, x = G.x + Math.cos(a) * (R + 14), z = G.z + Math.sin(a) * (R + 14); groupe(2, x, z, n3(X, [1, 2, 3]), { k: "garde", x, z, r: 14 }); } for (let i = 1; i < CHEF; i++) peupler(X, i, i === 2 || J.cle.includes(i) ? n3(X, [2, 3, 4]) : n3(X, [1, 1, 2])); } },
    verrou(0), verrou(1),
    { aide: (EN ? "Their commander holds the second-to-last floor, and he has the key to the core. He takes a lot of hits: aim for the head, use the crates for cover, and grenades when he stops moving." : "Leur commandant tient l'avant-dernier étage, et il a la clé du cœur. Il encaisse beaucoup : vise la tête, sers-toi des caisses pour t'abriter, et des grenades quand il ne bouge plus."),
      deb: (X) => { X.J.n.chef = peupler(X, CHEF, n3(X, [2, 3, 4]), { chef: true }); },
      vue: (X, p) => { const c = leChef(X); return largue(X, p) ?? { l: (EN ? "Eliminate their commander" : "Élimine leur commandant"), c: { G: X.G, et: CHEF, w: c ? { x: c.x, y: c.y, z: c.z } : undefined }, k: c ? 1 - c.pv / (c.max ?? c.pv) : 1 }; },
      act: (X, p) => sauter(X, p), sec: (X) => { vivreDedans(X); renforts(X); return !leChef(X); }, fin: (X) => { reprise(X, palier(X, CHEF)); annonce((EN ? "§l§aCOMMANDER ELIMINATED" : "§l§aCOMMANDANT ÉLIMINÉ"), (EN ? "§7the core is open, one floor below" : "§7le cœur est ouvert, un étage plus bas"), "bien"); } },
    { aide: (EN ? "Go down to the last floor. The core is at the end of the golden beam: stay next to it, your charges plant themselves. Its last guards arrive at the same time. You can also blow it up yourself, with C4 or a rocket launcher." : "Descends au dernier étage. Le cœur est au bout du rayon doré : reste à côté, tes charges se posent toutes seules. Ses derniers gardes arrivent au même moment. Tu peux aussi le faire sauter toi-même, au C4 ou au lance-roquettes."),
      vue: (X, p) => largue(X, p) ?? { l: pres(X, p) ? (EN ? "Stay near the core: you are planting the charges" : "Reste près du cœur : tu poses les charges") : (EN ? "Get close to the reactor core" : "Approche-toi du cœur du réacteur"), c: { G: X.G, et: COEUR }, k: pres(X, p) || X.J.n.pose ? pose(X) : sousTerre(X.G, p) / 11, or: pres(X, p) ? 1 : 0 }, act: (X, p) => sauter(X, p),
      sec: (X) => { vivreDedans(X); const n = X.J.n, ici = X.P.filter((p) => pres(X, p)); if (ici.length && !n.garde) { n.garde = 1; annonce((EN ? "§l§6THEY ARE DEFENDING THE CORE" : "§l§6ILS DÉFENDENT LE CŒUR"), (EN ? "§7hold while you plant" : "§7tiens pendant la pose"), "danger"); peupler(X, COEUR, n3(X, [2, 3, 4]), { loin: ici[0], k: "assaut", eveil: true }); } if (ici.length) { n.pose = (n.pose ?? 0) + 1; for (const p of ici) own(p, "etabli_visser", 0.5); } else if (n.pose > 0) n.pose = Math.max(0, n.pose - 0.25); return pose(X) >= 1; } },
    { aide: (EN ? "The reactor is about to blow. Take the stairs back up and get away. If you are still inside, the base is destroyed anyway, but you go with it." : "Le réacteur va sauter. Remonte par l'escalier et éloigne-toi. Si tu es encore dedans, la base est détruite quand même, mais tu y restes."),
      deb: (X) => { X.J.boumT = n3(X, [200, 170, 140]); X.J.vies = undefined; vider(); annonce((EN ? "§l§6CHARGES PLANTED" : "§l§6CHARGES POSÉES"), (EN ? "§7get out of there" : "§7sors de là"), "danger"); reprise(X, { ...X.J.pl.saut }); for (const p of X.P) quiet(() => p.addEffect("speed", X.J.boumT * 20, { amplifier: 1, showParticles: false })); },
      vue: (X, p) => { const s = Math.max(0, X.J.boumT - X.t); return sousTerre(X.G, p) >= 0 ? { l: (EN ? "Stairs: go back to the surface" : "Escalier : remonte à la surface"), k: s / X.J.boumT, brut: pt(X.G, -12, Math.max(-7, p.location.y - X.G.y), 0) } : { l: dehors(X, p) ? (EN ? "Watch their base blow up" : "Regarde leur base sauter") : (EN ? "Get away from their base" : "Éloigne-toi de leur base"), k: s / X.J.boumT, c: dehors(X, p) ? undefined : { w: X.J.pl.saut } }; },
      sec: (X) => { const J = X.J; if (!J.boum) effondrer(X); if (J.boum || (X.t < J.boumT && !X.P.every((p) => absent(p) || dehors(X, p)))) return false; J.boum = 1; J.sortis = X.P.filter((p) => dehors(X, p)).length; X.B.eq[1].out = true; fusion(X.G, X.B.eq[1]); system.runTimeout(() => { if (jeu.b === X.B) film(X.G); }, 2); system.runTimeout(() => { if (jeu.b === X.B) finir(X.B.eq[0], (EN ? "their reactor blew up" : "leur réacteur a sauté")); }, 210); return false; } }],
  /** Le meilleur temps par niveau, et le bilan */
  bilan: (X, gagne) => { const J = X.J; if (!gagne) return; const o = lire(), k = "t" + (X.B.opts.ia ?? 1), t = J.tot ?? 0; J.record = !o[k] || t < o[k]; if (J.record) o[k] = t; ecrire(o); PRISE.apres = (EN ? `§7Time: §f${mmss(t)}${J.record ? " §a(your record)" : ` §7(record: ${mmss(o[k])})`}
§7Deaths: §f${J.morts ?? 0}
§7${J.sortis ? "You were outside when it all blew up." : "The base blew up with you inside."}` : `§7Temps : §f${mmss(t)}${J.record ? " §a(ton record)" : ` §7(record : ${mmss(o[k])})`}\n§7Morts : §f${J.morts ?? 0}\n§7${J.sortis ? "Tu étais dehors quand tout a sauté." : "La base a sauté avec toi dedans."}`); },
});
export let PRISE = PRISE$(); bilingue(PRISE$, () => PRISE, (v) => { PRISE = v; });
const leChef = (X) => debout(X.J.n.chef).find((/** @type {any} */ s) => s.gros);
const coeurDe = (X) => pt(X.G, ...PLANS[X.G.t].et[COEUR].o);
const pres = (X, p) => { const c = coeurDe(X); return !absent(p) && sousTerre(X.G, p) === COEUR && Math.hypot(p.location.x - c.x, p.location.z - c.z) < 7; };
const pose = (X) => Math.min(1, Math.max((X.J.n.pose ?? 0) / n3(X, [8, 11, 15]), (X.J.coeur ?? 0) / DEMOLI));
const dehors = (X, p) => sousTerre(X.G, p) < 0 && flat(p.location, X.G) > PLANS[X.G.t].R + 14;

// ===================== CE QUE LA BASE SAIT FAIRE =====================
/** La garnison ne tire jamais sur toi de loin : elle lève son bouclier quand une salve approche, et relance ce qui est en panne */
export function garnison(e, B, F, G, now, dur) {
  const J = B.camp; if (J.ouvert) return; const l = flying.filter((m) => !m.faux && m.phase !== "crash" && m.plane !== "drone" && !m.cam && m.to && B.eq[0].ids.includes(m.oid) && flat(m.to, F) < 34 && m.pos && flat(m.pos, F) < 150).length;
  if (l >= 3 && now >= (e.bcT ?? 0) && marche(F, 8)) { e.bcN = (e.bcN ?? 0) + 1; e.bcT = now + [110, 80, 58][dur]; if (e.bcN > 1) appeler(F, "bouclier"); } // la première salve passe toujours
}
/** Tirs de surface : quatre étages au plus. Le cœur ne se prend que de l'intérieur */
export const limite = (F) => (jeu.b?.camp?.k === "prise" && jeu.b.eq[1]?.fort === F.id ? 3 : undefined);
/** Cet étage porte-t-il un verrou à couper ? */
export const clef = (F, i) => { const B = jeu.b, J = B?.camp; return J?.k === "prise" && B.eq[1]?.fort === F.id && !!J.cle?.includes(i); };
/** Dégâts au cœur ennemi : comptés à part, seulement une fois arrivé en bas */
export function coeurPris(F, n) { const B = jeu.b, J = B?.camp; if (J?.k !== "prise" || B.eq[1]?.fort !== F.id) return false; if (J.et === 4) J.coeur = (J.coeur ?? 0) + n; return true; }
const C_ = () => jeu.b?.phase === "combat" && jeu.b.camp?.k === "prise" && jeu.b.camp;
system.run(() => {
  quandEtage.push((F, i, _n, qui, quoi) => { const J = C_(), B = jeu.b; if (!J || quoi !== "Sabotage" || F.id !== B.eq[1]?.fort || equipeDe(qui) !== B.eq[0] || !J.cle?.includes(i) || i !== J.cle[J.et - 1]) return; (J.sabo ??= {})[i] = 1; });
});
world.afterEvents.entityDie.subscribe(({ deadEntity: p }) => { const J = C_(); if (!J || p.typeId !== "minecraft:player" || equipeDe(p.id) !== jeu.b.eq[0]) return; J.morts = (J.morts ?? 0) + 1; if (J.vies === undefined) return; J.vies--; if (J.vies <= 0) system.runTimeout(() => perdre((EN ? "nobody left to break in" : "plus personne pour entrer")), 20); });

// ===================== LE MENU =====================
export async function priseMenu(p, back) {
  const o = lire(), n = o.niv ?? 1, v = o.vies ?? 0, again = () => priseMenu(p, back), rec = o["t" + n];
  const M = panneau((EN ? "Base raid" : "Prise de la base"), (EN ? `§fYou attack, the base in front of you defends itself. It never fires at yours.

§61.§7 Open the breach with your missiles, drones and guns.
§62.§7 Parachute onto it and force the entrance.
§63.§7 Go down, cut two locks, eliminate their commander.
§64.§7 Plant your charges on the core, and get out.${rec ? `

§7Record on ${NIV[n].toLowerCase()}: §f${mmss(rec)}` : ""}` : `§fTu attaques, la base d'en face se défend. Elle ne tire jamais sur la tienne.\n\n§61.§7 Ouvre la brèche avec tes missiles, tes drones et tes canons.\n§62.§7 Saute dessus en parachute et force l'entrée.\n§63.§7 Descends, coupe deux verrous, élimine leur commandant.\n§64.§7 Pose tes charges sur le cœur, et sors.${rec ? `\n\n§7Record en ${NIV[n].toLowerCase()} : §f${mmss(rec)}` : ""}`), back);
  M.b((EN ? "§l§2START THE ASSAULT" : "§l§2LANCER L'ASSAUT"), (EN ? "every player present attacks together" : "tous les joueurs présents attaquent ensemble"), "module_tour", () => lancerHors(p, PRISE, { dif: n, niv: v }));
  M.b((EN ? `Level: ${NIV[n]}` : `Niveau : ${NIV[n]}`), (EN ? "tap to change" : "toucher pour changer"), "etabli", () => { o.niv = (n + 1) % 3; ecrire(o); own(p, "menu_onglet"); return again(); });
  return M.b((EN ? `Lives: ${VIES[v] ? `${VIES[v]} for the whole team` : "unlimited"}` : `Vies : ${VIES[v] ? `${VIES[v]} pour toute l'équipe` : "illimitées"}`), (EN ? "tap to change" : "toucher pour changer"), "trousse", () => { o.vies = (v + 1) % 3; ecrire(o); own(p, "menu_onglet"); return again(); }).montrer(p);
}

