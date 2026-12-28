import { boucles } from "./erreurs.js";
import { EN, bilingue } from "./langue.js";
import { delai, feu, prete } from "./artillerie.js";
import { fiche } from "./pieces.js";
import { accueil } from "./menus.js";
import { assautMenu } from "./assaut.js";
import { tour } from "./etages.js";
import { confrere, enGuerre, jeu } from "./equipes.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, quiet, own, sound, hud, creative, ask, monde } from "./main.js";
import { MISSILES, bases, blockAt, dcaMenu, flat, guiding, icon, launcherMenu, lockName, jammed, launch, nuclear, rangeOf, save, top } from "./missiles.js";
import { command, friend, pickTarget, swarmMenu, airMenu } from "./radar.js";
import { FULL, menuOf, volley } from "./appui.js";
import { cfg, extras, inSector, KIND, restock, retours } from "./reglages.js";
import { charge, loading } from "./machines.js";
import { flightTime, duree } from "./trajet.js";
import { genre } from "./depart.js";
import { autoWire, cost, LIEN, linkOf, membersOf, netOf, pulse, RADIO } from "./reseau.js";
import { fortOf } from "./forts.js";
import { first, hot } from "./hyper.js";
import { swift } from "./trajet.js";
import { openConsole } from "./console.js";
import { soutienMenu } from "./soutien.js";
import { cameraMenu } from "./cameras.js";
import { journalMenu } from "./journal.js";
const boucle = boucles("centre");

// ===================== CENTRE DE COMMANDE =====================
const POST$ = () => ([{ n: (EN ? "Peace" : "Paix"), d: (EN ? "nobody fires" : "personne ne tire"), c: "§b" }, { n: (EN ? "Standby" : "Veille"), d: (EN ? "automatic defense against flying threats and monsters" : "défense automatique contre ce qui vole et les monstres"), c: "§a" }, { n: "Combat", d: (EN ? "Gatlings also fire at non-allied players, two interceptors per target" : "Gatling aussi sur les joueurs non alliés, deux intercepteurs par cible"), c: "§6" }]);
export let POST = POST$(); bilingue(POST$, () => POST, (v) => { POST = v; });
const members = (hub) => membersOf(hub);
/** Ce qui peut frapper ce point tout de suite */
function strikers(hub, t) {
  const l = members(hub).filter((b) => !b.busy && !jammed(b)), at = { x: t.cx, z: t.cz };
  return { lms: l.filter((b) => b.k === "lm" && b.m && (!hot(b) || nuclear()) && flat(at, b) <= rangeOf(b)), lrms: l.filter((b) => b.k === "lrm" && b.n && flat(at, b) >= 35 && flat(at, b) <= 900), arts: l.filter((b) => prete(b, at)) };
}
/** Tous les tirs partent décalés pour arriver ensemble */
export function volleyTogether(p, hub, t, lms, lrms, arts = []) {
  const at = { x: t.cx, z: t.cz }, shots = [...lms.map((b) => ({ b, T: loading(b) + (b.g ? 72 : 60) + Math.round(duree(flat(at, b), b.m, MISSILES[b.m], cfg(b, "arc"), genre(b))) })), ...lrms.map((b) => ({ b, T: 95 + Math.round(flightTime(flat(at, b), true)) }))], last = Math.max(0, ...shots.map((s) => s.T), ...arts.map((b) => delai(b, t) + 12)), ici = system.currentTick; for (const b of arts) { Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz }); feu(p, b, cfg(b, "md") === 4 ? 1 : cfg(b, "md"), 0, ici + last); }
  for (const { b, T } of shots) {
    Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz, exact: !t.typed });
    b.left = 0;
    system.runTimeout(() => { if (!bases.includes(b) || b.busy) return; pulse(b); if (b.k === "lm") launch(b, p, 60); else volley(p, b, Math.min(b.n, cfg(b, "nb"))); }, Math.max(1, last - T));
  }
  save();
  return Math.round(last / 20);
}
export async function strike(p, hub, back) {
  const t = await pickTarget(p, hub);
  if (!t) return back?.();
  const { lms, lrms, arts } = strikers(hub, t), nuke = lms.some(hot);
  if (!lms.length && !lrms.length && !arts.length) { own(p, "etabli_erreur"); hud(p, (EN ? "§cNo wired battery can reach this point" : "§cAucune batterie câblée ne peut atteindre ce point"), 60); return back?.(); }
  const f = new ActionFormData().title((EN ? "Coordinated attack" : "Attaque coordonnée")).body((EN ? `§7Target: §f${t.cx} ${t.cy ?? "ground"} ${t.cz} §8(${Math.round(flat({ x: t.cx, z: t.cz }, hub))} blocks)
§7Launchers in range: §f${lms.length}
§7Rocket launchers in range: §f${lrms.length}
§7Artillery in range: §f${arts.length}

§7Departures are staggered so that everything arrives together.${nuke ? "\n\n§4§lWarning: nuclear warhead in the salvo" : ""}` : `§7Cible : §f${t.cx} ${t.cy ?? "sol"} ${t.cz} §8(${Math.round(flat({ x: t.cx, z: t.cz }, hub))} blocs)\n§7Rampes à portée : §f${lms.length}\n§7Lance-roquettes à portée : §f${lrms.length}\n§7Artillerie à portée : §f${arts.length}\n\n§7Les départs sont décalés pour que tout arrive en même temps.${nuke ? "\n\n§4§lAttention : ogive nucléaire dans la salve" : ""}`)), acts = [];
  const put = (n, i, x) => { f.button(n, icon("arsenal:" + i)); acts.push(x); }, go = (a, b, c = []) => { const s = volleyTogether(p, hub, t, a, b, c); sound(monde(hub.d), "klaxon", top(hub, 3), 4); hud(p, (EN ? `§cCoordinated attack: impact in about §f${s} s` : `§cAttaque coordonnée : impact dans environ §f${s} s`), 90); };
  if ([lms, lrms, arts].filter((l) => l.length).length > 1) put((EN ? "§4Send everything" : "§4Tout envoyer"), "m_fragment", () => go(lms, lrms, arts));
  if (lms.length) put((EN ? `§4Missiles only
§8${lms.length} launchers` : `§4Missiles seulement\n§8${lms.length} rampes`), "m_explosif", () => go(lms, []));
  if (lrms.length) put((EN ? `§4Rockets only
§8${lrms.length} rocket launchers` : `§4Roquettes seulement\n§8${lrms.length} lance-roquettes`), "roquette_sol", () => go([], lrms));
  if (arts.length) put((EN ? `§4Artillery only
§8${arts.length} piece${arts.length > 1 ? "s" : ""}` : `§4Artillerie seulement\n§8${arts.length} pièce${arts.length > 1 ? "s" : ""}`), "obus_artillerie", () => go([], [], arts));
  put((EN ? "Cancel" : "Annuler"), "centre", () => back?.());
  const i = await ask(p, f);
  if (i !== undefined) return acts[i]();
}
export function posture(hub, v) {
  hub.po = v; for (const b of members(hub)) pulse(b);
  for (const b of members(hub)) if (b.k === "dca" || b.k === "ciws") { b.hold = v === 0; b.c ??= {}; if (b.k === "ciws") b.c.joueur = v === 2; else b.c.parc = v === 2 ? 2 : 1; }
  save();
}
const AMMO = { dca: "arsenal:intercepteur", ciws: "arsenal:balle_lourde", lrm: "arsenal:roquette_sol", art: "arsenal:obus_artillerie" };
/** Coffres à 3 blocs du centre : ils servent à toutes les batteries câblées */
function supply(hub) {
  if (jeu.b && hub.lot && fortOf(hub)?.q) return 0; // en bataille, la base vit sur ses réserves
  let n = 0;
  for (const b of netOf(hub)?.list ?? []) { // les munitions passent par le câble seulement
    if (b === hub || b.inf || b.busy || jammed(b) || loading(b) || !blockAt(b)) continue;
    if (b.k === "lm" && !b.m) { const M = MISSILES[first(b)]; if (M && restock(hub, M.id, 1)) { b.m = b.last = first(b); n++; charge(b); } continue; }
    const max = FULL[b.k];
    if (!max || b.n >= max) continue;
    const got = restock(hub, AMMO[b.k], max - b.n);
    if (got) { b.n += got; n++; charge(b, b.n - got); }
  }
  if (n) save();
  return n;
}
/** État d'une batterie en deux mots */
const word = (b) => (jammed(b) ? (EN ? "§boffline" : "§bhors service") : loading(b) ? (EN ? "§6reloading" : "§6recharge") : b.k === "lm" ? (b.busy ? (EN ? "§cfiring" : "§ctir") : b.m ? (EN ? "§aready" : "§aprête") : (EN ? "§cempty" : "§cvide")) : !b.n ? (EN ? "§cempty" : "§cvide") : b.k === "dca" && guiding(b) ? (EN ? "§cguiding " : "§cguide ") + guiding(b) + (EN ? " shot" : " tir") + (guiding(b) > 1 ? "s" : "") : b.busy ? (EN ? "§cfiring" : "§ctir") : b.hold ? (EN ? "§8waiting for orders" : "§8en attente d'ordre") : lockName(b) ? (EN ? "§6aiming at " : "§6vise ") + lockName(b).toLowerCase() : (EN ? "§aready" : "§aprête"));
const count = (l, k) => l.filter((b) => b.k === k);
export async function netMenu(p, hub, back = () => accueil(p, hub)) {
  const l = membersOf(hub, true).filter((b) => b.k !== "cc"), N = netOf(hub), again = () => netMenu(p, hub, back), free = bases.filter((b) => b !== hub && b.d === hub.d && friend(hub.o, b.o) && flat(b, hub) <= 64 && !(netOf(b) && netOf(b) === N));
  const form = new ActionFormData().title((EN ? "Batteries and network" : "Batteries et réseau")).body((EN ? `§afiber§7: by cable, impossible to jam, more accurate fire.
§6radio§7: automatic within ${RADIO} blocks, cut by a jammer or an EMP.
§ccut§7: the battery defends itself.` : `§afibre§7 : par câble, impossible à brouiller, tir plus précis.\n§6radio§7 : automatique à moins de ${RADIO} blocs, coupée par un brouilleur ou une IEM.\n§ccoupée§7 : la batterie se défend seule.`)), acts = [], put = (t, i, f) => { form.button(t, icon("arsenal:" + i)); acts.push(f); };
  if (free.length) { const n = free.reduce((s, b) => s + cost(hub, b), 0); put((EN ? `§2Switch to fiber
§8${free.length} within 64 blocks${creative(p) ? "" : `, ${n} reels`}` : `§2Passer en fibre\n§8${free.length} batterie${free.length > 1 ? "s" : ""} à moins de 64 blocs${creative(p) ? "" : `, ${n} bobines`}`), "cable", () => { const [k, lack] = autoWire(p, hub); if (hub.po !== undefined) posture(hub, hub.po); own(p, k ? "menu_ok" : "etabli_erreur"); hud(p, (EN ? `§a${k} linked${lack ? ` §6- ${lack} reels missing` : ""}` : `§a${k} reliée${k > 1 ? "s" : ""}${lack ? ` §6- il manque ${lack} bobines` : ""}`), 60); return again(); }); }
  put((EN ? "Reload the whole network\n§8from chests within 3 blocks of the center" : "Recharger tout le réseau\n§8avec les coffres à 3 blocs du centre"), "intercepteur", () => { const n = supply(hub); own(p, n ? "menu_ok" : "etabli_erreur"); hud(p, n ? (EN ? `§aBatteries reloaded: ${n}` : `§a${n} batterie${n > 1 ? "s" : ""} rechargée${n > 1 ? "s" : ""}`) : (EN ? "§6Nothing to load, or empty chests" : "§6Rien à charger, ou coffres vides"), 50); return again(); });
  for (const b of l) put((EN ? `${b.name || (b.k === "art" ? fiche(b)?.n : KIND[b.k])} §8${b.x} ${b.z} (${LIEN[linkOf(b).t]}§8)\n${b.k === "radar" ? (jammed(b) ? "§boffline" : "§aonline") : `${word(b)} §8${b.k === "lm" ? (b.m ? MISSILES[b.m].n : "") : `${b.n}/${FULL[b.k]}`}`}` : `${b.name || (b.k === "art" ? fiche(b)?.n : KIND[b.k])} §8${b.x} ${b.z} (${LIEN[linkOf(b).t]}§8)\n${b.k === "radar" ? (jammed(b) ? "§bhors service" : "§aen service") : `${word(b)} §8${b.k === "lm" ? (b.m ? MISSILES[b.m].n : "") : `${b.n}/${FULL[b.k]}`}`}`), b.k === "lm" ? "lanceur" : b.k === "art" ? b.g : b.k, () => (retours.set(p.id, { b, f: again }), b.k === "radar" ? command(p) : menuOf[b.k] ? menuOf[b.k](p, b) : b.k === "dca" ? dcaMenu(p, b) : launcherMenu(p, b)));
  extras(p, hub, (t, i, f) => { form.button(t, icon(i)); acts.push(f); }, again); form.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left"); acts.push(back);
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]?.();
}
/** Appelé par le radar quand un missile ennemi est détecté : riposte depuis le réseau câblé */
let calm = 0;
export function avenge(owner, dim, x, z) {
  const now = system.currentTick;
  if (now < calm) return;
  for (const hub of bases.filter((b) => b.k === "cc" && b.d === dim && confrere(owner, b.o) && !jammed(b) && cfg(b, "riposte"))) {
    const p = gens().find((o) => o.id === hub.o) ?? gens().find((o) => confrere(o.id, hub.o));
    if (!p) continue;
    const t = { cx: x, cz: z, exact: true }, lms = strikers(hub, t).lms.filter((b) => !hot(b) && inSector(b, { x, z })).slice(0, cfg(hub, "riposte_n"));
    if (!lms.length) continue;
    calm = now + 400; volleyTogether(p, hub, t, lms, []); sound(monde(hub.d), "klaxon", top(hub, 3), 5);
    quiet(() => p.sendMessage((EN ? `§6[CENTER] §fAutomatic retaliation: ${lms.length} missile${lms.length > 1 ? "s" : ""} to ${x} ${z}` : `§6[CENTRE] §fRiposte automatique : ${lms.length} missile${lms.length > 1 ? "s" : ""} vers ${x} ${z}`))); return;
  }
}
system.run(() => { menuOf.cc = accueil; });
boucle(() => { for (const b of bases) if (b.k === "cc" && !jammed(b) && cfg(b, "soute")) quiet(() => supply(b)); }, 100);

