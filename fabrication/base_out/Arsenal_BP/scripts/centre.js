import { assautMenu } from "./assaut.js";
import { tour } from "./etages.js";
import { enGuerre, jeu } from "./equipes.js";
import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, quiet, own, sound, hud, creative, ask } from "./main.js";
import { MISSILES, bases, blockAt, dcaMenu, flat, guiding, icon, launcherMenu, lockName, jammed, launch, nuclear, rangeOf, save, top } from "./missiles.js";
import { command, friend, pickTarget, swarmMenu, airMenu } from "./radar.js";
import { FULL, menuOf, volley } from "./appui.js";
import { cfg, extras, inSector, KIND, restock } from "./reglages.js";
import { charge, loading } from "./machines.js";
import { flightTime } from "./trajet.js";
import { autoWire, cost, LIEN, linkOf, membersOf, netOf, pulse, RADIO } from "./reseau.js";
import { fortMenu, fortOf, mod, neuf } from "./forts.js";
import { first, hot } from "./hyper.js";
import { swift } from "./trajet.js";
import { openConsole } from "./console.js";
import { soutienMenu } from "./soutien.js";
import { cameraMenu } from "./cameras.js";
import { journalMenu } from "./journal.js";

// ===================== CENTRE DE COMMANDE =====================
const POST = [{ n: "Paix", d: "personne ne tire", c: "§b" }, { n: "Veille", d: "défense automatique contre ce qui vole et les monstres", c: "§a" }, { n: "Combat", d: "Gatling aussi sur les joueurs non alliés, deux intercepteurs par cible", c: "§6" }];
const members = (hub) => membersOf(hub);
/** Ce qui peut frapper ce point tout de suite */
function strikers(hub, t) {
  const l = members(hub).filter((b) => !b.busy && !jammed(b)), at = { x: t.cx, z: t.cz };
  return { lms: l.filter((b) => b.k === "lm" && b.m && (!hot(b) || nuclear()) && flat(at, b) <= rangeOf(b)), lrms: l.filter((b) => b.k === "lrm" && b.n && flat(at, b) >= 35 && flat(at, b) <= 900) };
}
/** Tous les tirs partent décalés pour arriver ensemble */
export function volleyTogether(p, hub, t, lms, lrms) {
  const at = { x: t.cx, z: t.cz }, shots = [...lms.map((b) => ({ b, T: loading(b) + (b.g ? 72 : 60) + Math.round(flightTime(flat(at, b), false, swift(MISSILES[b.m]))) })), ...lrms.map((b) => ({ b, T: 95 + Math.round(flightTime(flat(at, b), true)) }))], last = Math.max(0, ...shots.map((s) => s.T));
  for (const { b, T } of shots) {
    Object.assign(b, { cx: t.cx, cy: t.cy, cz: t.cz, exact: !t.typed });
    b.left = 0;
    system.runTimeout(() => { if (!bases.includes(b) || b.busy) return; pulse(b); if (b.k === "lm") launch(b, p, 60); else volley(p, b, Math.min(b.n, cfg(b, "nb"))); }, Math.max(1, last - T));
  }
  save();
  return Math.round(last / 20);
}
async function strike(p, hub) {
  const t = await pickTarget(p, hub);
  if (!t) return centreMenu(p, hub);
  const { lms, lrms } = strikers(hub, t), nuke = lms.some(hot);
  if (!lms.length && !lrms.length) { own(p, "etabli_erreur"); hud(p, "§cAucune batterie câblée ne peut atteindre ce point", 60); return centreMenu(p, hub); }
  const f = new ActionFormData().title("Attaque coordonnée").body(`§7Cible : §f${t.cx} ${t.cy ?? "sol"} ${t.cz} §8(${Math.round(flat({ x: t.cx, z: t.cz }, hub))} blocs)\n§7Rampes à portée : §f${lms.length}\n§7Lance-roquettes à portée : §f${lrms.length}\n\n§7Les départs sont décalés pour que tout arrive en même temps.${nuke ? "\n\n§4§lAttention : ogive nucléaire dans la salve" : ""}`), acts = [];
  const put = (n, i, x) => { f.button(n, icon("arsenal:" + i)); acts.push(x); }, go = (a, b) => { const s = volleyTogether(p, hub, t, a, b); sound(world.getDimension(hub.d), "klaxon", top(hub, 3), 4); hud(p, `§cAttaque coordonnée : impact dans environ §f${s} s`, 90); };
  if (lms.length && lrms.length) put("§4Tout envoyer", "m_fragment", () => go(lms, lrms));
  if (lms.length) put(`§4Missiles seulement\n§8${lms.length} rampes`, "m_explosif", () => go(lms, []));
  if (lrms.length) put(`§4Roquettes seulement\n§8${lrms.length} lance-roquettes`, "roquette_sol", () => go([], lrms));
  put("Annuler", "centre", () => centreMenu(p, hub));
  const i = await ask(p, f);
  if (i !== undefined) return acts[i]();
}
function posture(hub, v) {
  hub.po = v; for (const b of members(hub)) pulse(b);
  for (const b of members(hub)) if (b.k === "dca" || b.k === "ciws") { b.hold = v === 0; b.c ??= {}; if (b.k === "ciws") b.c.joueur = v === 2; else b.c.parc = v === 2 ? 2 : 1; }
  save();
}
const AMMO = { dca: "arsenal:intercepteur", ciws: "arsenal:balle_lourde", lrm: "arsenal:roquette_sol" };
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
const word = (b) => (jammed(b) ? "§bhors service" : loading(b) ? "§6recharge" : b.k === "lm" ? (b.busy ? "§ctir" : b.m ? "§aprête" : "§cvide") : !b.n ? "§cvide" : b.k === "dca" && guiding(b) ? "§cguide " + guiding(b) + " tir" + (guiding(b) > 1 ? "s" : "") : b.busy ? "§ctir" : b.hold ? "§8en attente d'ordre" : lockName(b) ? "§6vise " + lockName(b).toLowerCase() : "§aprête");
const count = (l, k) => l.filter((b) => b.k === k);
export async function centreMenu(p, hub) {
  const l = membersOf(hub, true), sum = (k) => count(l, k).reduce((n, b) => n + b.n, 0), P = POST[hub.po ?? 1], ties = (t) => l.filter((b) => linkOf(b).t === t).length, radar = netOf(hub)?.radar || count(l, "radar").some((b) => linkOf(b).t !== "coupee"), fort = fortOf(hub), back = () => centreMenu(p, hub), bad = ties("coupee");
  const form = new ActionFormData().title(hub.name || "Centre de commande").body(
    `§7Liaisons : §f${l.length} batterie${l.length > 1 ? "s" : ""} §8(§a${ties("fibre")} fibre§8, §6${ties("radio")} radio${bad ? `§8, §c${bad} coupée${bad > 1 ? "s" : ""}` : ""}§8)\n§7Radar : ${radar ? "§aimage partagée à tout le réseau" : "§6aucun"}\n§7Posture : ${P.c}${P.n} §8- ${P.d}\n\n§7DCA §f${count(l, "dca").length} §8(${sum("dca")} intercepteurs)§7, Gatling §f${count(l, "ciws").length}§7, rampes §f${count(l, "lm").filter((b) => b.m).length}§8/${count(l, "lm").length}§7, roquettes §f${sum("lrm")}\n§7Destructions : §f${l.reduce((n, b) => n + (b.kills ?? 0), 0)}`);
  const acts = [], put = (t, i, f) => { form.button(t, icon("arsenal:" + i)); acts.push(f); };
  put("§l§2CONSOLE RADAR§r\n§8clique sur une cible pour l'intercepter", "radar", () => openConsole(p, hub));
  if (fort && neuf(fort)) put("§l§6SOUTIENS§r\n§8bouclier, impulsion, frappes spéciales", "emetteur", () => soutienMenu(p, fort, back));
  put(`Posture : ${P.n}\n§8toucher pour passer à : ${POST[((hub.po ?? 1) + 1) % 3].n}`, "dca", () => { posture(hub, ((hub.po ?? 1) + 1) % 3); own(p, "menu_onglet"); return back(); });
  put("Attaque\n§8coordonnée, aérienne, drones, riposte", "m_fragment", () => attackMenu(p, hub));
  put(`Réseau\n§8état des batteries, câbles, munitions`, "cable", () => netMenu(p, hub));
  if (fort) put(`${fort.n}\n§8alerte, mécanismes, portes, peinture, repli`, "module_" + mod(fort.t), () => fortMenu(p, fort, back));
  put("Caméras\n§8bases, dômes, sondes", "camera", () => cameraMenu(p, back));
  put("Journal des combats\n§8bilan de chaque attaque", "enregistreur", () => journalMenu(p, back));
  extras(p, hub, (t, i, f) => { form.button(t, icon(i)); acts.push(f); }, back);
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]?.();
}
export async function attackMenu(p, hub, tout = false) {
  const F_ = fortOf(hub); if (!tout && F_ && enGuerre() && jeu.b.eq.length > 1) return assautMenu(p, F_, hub); void tour;
  const l = members(hub), again = () => attackMenu(p, hub, tout), form = new ActionFormData().title("Attaque"), acts = [], put = (t, i, f) => { form.button(t, icon("arsenal:" + i)); acts.push(f); };
  if (count(l, "lm").length + count(l, "lrm").length) put("§4Attaque coordonnée\n§8tout arrive en même temps", "m_fragment", () => strike(p, hub));
  put("Frappe aérienne\n§8avions, bombardier, drones", "avion_attaque", () => airMenu(p)); put("Nuée de drones", "nuee_drones", () => swarmMenu(p));
  put(`Riposte automatique : ${cfg(hub, "riposte") ? "§2oui" : "§4non"}\n§8renvoie des missiles sur le site de tir ennemi`, "m_lourd", () => { hub.c ??= {}; hub.c.riposte = !cfg(hub, "riposte"); save(); own(p, "menu_onglet"); return again(); });
  put("Retour", "centre", () => centreMenu(p, hub));
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]?.();
}
export async function netMenu(p, hub) {
  const l = membersOf(hub, true).filter((b) => b.k !== "cc"), N = netOf(hub), again = () => netMenu(p, hub), free = bases.filter((b) => b !== hub && b.d === hub.d && friend(hub.o, b.o) && flat(b, hub) <= 64 && !(netOf(b) && netOf(b) === N));
  const form = new ActionFormData().title("Réseau").body(`§afibre§7 : par câble, impossible à brouiller, tir plus précis.\n§6radio§7 : automatique à moins de ${RADIO} blocs, coupée par un brouilleur ou une IEM.\n§ccoupée§7 : la batterie se défend seule.`), acts = [], put = (t, i, f) => { form.button(t, icon("arsenal:" + i)); acts.push(f); };
  if (free.length) { const n = free.reduce((s, b) => s + cost(hub, b), 0); put(`§2Passer en fibre\n§8${free.length} batterie${free.length > 1 ? "s" : ""} à moins de 64 blocs${creative(p) ? "" : `, ${n} bobines`}`, "cable", () => { const [k, lack] = autoWire(p, hub); if (hub.po !== undefined) posture(hub, hub.po); own(p, k ? "menu_ok" : "etabli_erreur"); hud(p, `§a${k} reliée${k > 1 ? "s" : ""}${lack ? ` §6- il manque ${lack} bobines` : ""}`, 60); return again(); }); }
  put("Recharger tout le réseau\n§8avec les coffres à 3 blocs du centre", "intercepteur", () => { const n = supply(hub); own(p, n ? "menu_ok" : "etabli_erreur"); hud(p, n ? `§a${n} batterie${n > 1 ? "s" : ""} rechargée${n > 1 ? "s" : ""}` : "§6Rien à charger, ou coffres vides", 50); return again(); });
  for (const b of l) put(`${b.name || KIND[b.k]} §8${b.x} ${b.z} (${LIEN[linkOf(b).t]}§8)\n${b.k === "radar" ? (jammed(b) ? "§bhors service" : "§aen service") : `${word(b)} §8${b.k === "lm" ? (b.m ? MISSILES[b.m].n : "") : `${b.n}/${FULL[b.k]}`}`}`, b.k === "lm" ? "lanceur" : b.k, () => (b.k === "radar" ? command(p) : menuOf[b.k] ? menuOf[b.k](p, b) : b.k === "dca" ? dcaMenu(p, b) : launcherMenu(p, b)));
  put("Retour", "centre", () => centreMenu(p, hub));
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]?.();
}
/** Appelé par le radar quand un missile ennemi est détecté : riposte depuis le réseau câblé */
let calm = 0;
export function avenge(owner, dim, x, z) {
  const now = system.currentTick;
  if (now < calm) return;
  for (const hub of bases.filter((b) => b.k === "cc" && b.d === dim && b.o === owner && !jammed(b) && cfg(b, "riposte"))) {
    const p = gens().find((o) => o.id === owner);
    if (!p) return;
    const t = { cx: x, cz: z, exact: true }, lms = strikers(hub, t).lms.filter((b) => !hot(b) && inSector(b, { x, z })).slice(0, cfg(hub, "riposte_n"));
    if (!lms.length) continue;
    calm = now + 400; volleyTogether(p, hub, t, lms, []); sound(world.getDimension(hub.d), "klaxon", top(hub, 3), 5);
    quiet(() => p.sendMessage(`§6[CENTRE] §fRiposte automatique : ${lms.length} missile${lms.length > 1 ? "s" : ""} vers ${x} ${z}`)); return;
  }
}
system.run(() => { menuOf.cc = centreMenu; });
system.runInterval(() => { for (const b of bases) if (b.k === "cc" && !jammed(b) && cfg(b, "soute")) quiet(() => supply(b)); }, 100);

