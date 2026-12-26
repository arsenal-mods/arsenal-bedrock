import { world, system } from "@minecraft/server";
import { jeu } from "./equipes.js";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { add, quiet, fx, own, sound, hud, state, ask, creative, monde } from "./main.js";
import { bases, save, top, icon } from "./missiles.js";
import { ARCS, ARCS_M } from "./trajet.js";
import { partOf, put } from "./machines.js";

// ===================== RÉGLAGES DES BATTERIES =====================
export const KIND = { cc: "Centre de commande", lm: "Batterie de missiles", dca: "DCA", radar: "Radar", ciws: "Tourelle Gatling", lrm: "Lance-roquettes", art: "Artillerie" };
export const DESIGNS = ["Origine", "Blindé"], LIVREES = ["Olive", "Désert", "Arctique", "Nuit"];
export const FUSEES = ["À l'impact", "Aérienne (10 blocs au-dessus)", "Retardée (s'enfonce)"], ALARMES = ["Sirène", "Alarme de combat", "Corne", "Aucune"];
export const PRIO = ["Automatique", "La plus proche", "La plus dangereuse", "La plus rapide"], SECTEURS = ["Tout autour", "Nord", "Est", "Sud", "Ouest"];
export const FORMES = ["Cercle", "Ligne", "Croix", "Carré"], OGIVES = ["Explosive", "Incendiaire", "Fumigène", "Sous-munitions"], CADENCES = ["Rapide", "Normale", "Économe"], RAFALES = ["Continue", "Courtes"];
const DEF = {
  lm: { arc: 1, fusee: 0, charge: 100, ecart: 0, delai: 3, serie: 1, auto: false },
  dca: { portee: 600, alt: 0, avion: true, drone: true, missile: true, roquette: true, prio: 0, parc: 1, reserve: 0, cadence: 1, secteur: 0, auto: false },
  ciws: { portee: 150, sol: 40, avion: true, drone: true, missile: true, roquette: true, joueur: false, prio: 0, rafale: 0, secteur: 0, auto: false },
  lrm: { arc: 1, fusee: 0, forme: 0, rayon: 4, nb: 12, pause: 6, ogive: 0, serie: 1, auto: false },
  art: { md: 1, ob: "", arc: 1, ray: 6, nb: 0, cb: false, auto: false },
  cc: { soute: true, riposte: false, riposte_n: 2 },
  radar: { alarme: 0, volume: 7, seuil: 500, fin: true },
};
/** Réglage d'une batterie, ou sa valeur d'origine */
export const cfg = (b, k) => b.c?.[k] ?? DEF[b.k]?.[k];
const T = (k, label) => ({ t: "oui", k, label }), S = (k, label, a, b, step = 1) => ({ t: "curseur", k, label, a, b, step }), L = (k, label, list) => ({ t: "liste", k, label, list }), H = (label) => ({ t: "titre", label });
const COMMON = [H("Confort"), T("auto", "Ravitaillement automatique par un coffre posé à côté")];
const PAGES = {
  lm: [H("Trajectoire"), L("arc", "Courbe", ARCS_M), S("ecart", "Dispersion (blocs)", 0, 30), H("Ogive"), L("fusee", "Mise à feu", FUSEES), S("charge", "Charge (%) : plus lourd, moins loin", 50, 150, 10), H("Séquence"), S("delai", "Compte à rebours (s)", 3, 20), S("serie", "Tirs à la suite (avec un coffre)", 1, 5), ...COMMON],
  dca: [H("Zone défendue"), S("portee", "Portée d'engagement (blocs)", 50, 600, 25), S("alt", "Altitude minimale au-dessus du sol", 0, 60, 5), L("secteur", "Secteur surveillé", SECTEURS), H("Cibles"), T("missile", "Missiles"), T("roquette", "Roquettes"), T("avion", "Avions"), T("drone", "Drones"), T("+air", "Créatures volantes"), T("+all", "Mes tirs qui visent ailleurs (entraînement)"), H("Tir"), L("prio", "Priorité", PRIO), S("parc", "Intercepteurs par cible", 1, 4), L("cadence", "Cadence", CADENCES), S("reserve", "Réserve gardée pour les missiles", 0, 12), T("+fc", "Feu concentré : toutes sur la même menace"), T("+hold", "Tir bloqué"), ...COMMON],
  ciws: [H("Zone défendue"), S("portee", "Portée en l'air (blocs)", 30, 150, 10), S("sol", "Portée au sol (blocs)", 0, 48, 4), L("secteur", "Secteur surveillé", SECTEURS), H("Cibles"), T("missile", "Missiles"), T("roquette", "Roquettes"), T("avion", "Avions"), T("drone", "Drones"), T("+air", "Monstres au sol"), T("joueur", "Joueurs non alliés"), T("+all", "Mes tirs qui visent ailleurs (entraînement)"), H("Tir"), L("prio", "Priorité", PRIO), L("rafale", "Rafales", RAFALES), T("+hold", "Tir bloqué"), ...COMMON],
  lrm: [H("Zone battue"), L("forme", "Motif", FORMES), S("rayon", "Taille du motif (blocs)", 0, 40), S("nb", "Roquettes par salve", 1, 12), S("pause", "Intervalle entre deux tirs (ticks)", 2, 30), H("Roquettes"), L("ogive", "Ogive", OGIVES), L("fusee", "Mise à feu", FUSEES), L("arc", "Courbe", ARCS), S("serie", "Salves à la suite (avec un coffre)", 1, 5), ...COMMON],
  art: [H("Zone battue"), S("ray", "Étendue du tir (blocs)", 0, 60, 2), S("nb", "Coups par salve (0 : ceux de la pièce)", 0, 40), L("arc", "Courbe", ARCS), H("Riposte"), T("cb", "Contre-batterie seule, quand un radar repère un canon"), ...COMMON],
  cc: [H("Réseau"), T("soute", "Distribuer les munitions des coffres à 3 blocs du centre"), H("Riposte"), T("riposte", "Riposter seul aux tirs de missiles ennemis (jamais nucléaire)"), S("riposte_n", "Missiles par riposte", 1, 6)],
  radar: [H("Alarme"), L("alarme", "Signal", ALARMES), S("volume", "Volume", 1, 10), S("seuil", "Alerter si l'impact est à moins de (blocs)", 50, 1500, 50), T("fin", "Signal de fin d'alerte"), H("Détection"), T("+all", "Mes tirs qui visent ailleurs comptent comme ennemis")],
};
const read = (b, k) => (k[0] === "+" ? !!b[k.slice(1)] : cfg(b, k));
export async function settings(p, b) {
  const F = PAGES[b.k], form = new ModalFormData().title(`Réglages : ${b.name || KIND[b.k]}`);
  form.textField("Nom", KIND[b.k], { defaultValue: b.name ?? "" });
  for (const f of F) {
    if (f.t === "titre") form.header(f.label);
    else if (f.t === "oui") form.toggle(f.label, { defaultValue: !!read(b, f.k) });
    else if (f.t === "liste") form.dropdown(f.label, f.list, { defaultValueIndex: Number(read(b, f.k)) || 0 });
    else form.slider(f.label, f.a, f.b, { valueStep: f.step, defaultValue: Math.max(f.a, Math.min(f.b, Number(read(b, f.k)))) });
  }
  form.submitButton("Enregistrer");
  state(p).menu = system.currentTick + 100000;
  const r = await form.show(p).catch(() => undefined);
  state(p).menu = system.currentTick + 8;
  if (!r || r.canceled || !r.formValues) return false;
  const V = r.formValues.filter((v) => v !== undefined && v !== null), G = F.filter((f) => f.t !== "titre"); // les titres renvoient une valeur vide
  if (V.length !== G.length + 1) { hud(p, "§cRéglages non enregistrés", 40); return false; }
  b.name = String(V[0]).trim().slice(0, 24) || undefined;
  G.forEach((f, i) => {
    const v = f.t === "oui" ? !!V[i + 1] : Number(V[i + 1]);
    if (f.k[0] === "+") b[f.k.slice(1)] = v;
    else { b.c ??= {}; if (v === DEF[b.k][f.k]) delete b.c[f.k]; else b.c[f.k] = v; }
  });
  save(); own(p, "menu_ok"); hud(p, "§aRéglages enregistrés", 30);
  return true;
}
/** Allure : modèle et peinture, visibles tout de suite */
export async function look(p, b) {
  const form = new ActionFormData().title("Design").body(`§7Modèle : §f${DESIGNS[b.ds ?? 0]}\n§7Peinture : §f${LIVREES[b.lv ?? 0]}`);
  form.button(`Modèle : ${DESIGNS[1 - (b.ds ?? 0)]}\n§8${(b.ds ?? 0) ? "le modèle d'origine, détaillé" : "blindé, sur vérins"}`, icon({ lm: "arsenal:lanceur", cc: "arsenal:centre" }[b.k] ?? "arsenal:" + b.k));
  LIVREES.forEach((n, i) => form.button(`${n}${(b.lv ?? 0) === i ? " §2(actuelle)" : ""}`, "textures/items/arsenal/livree_" + i));
  form.button("Appliquer ce design à toutes mes batteries", icon("arsenal:tablette")); form.button("Retour");
  const i = await ask(p, form);
  if (i === undefined || i === 6) return;
  if (i === 0) b.ds = 1 - (b.ds ?? 0); else if (i < 5) b.lv = i - 1; else for (const o of bases) if (o.o === b.o && o.k !== "art") { o.ds = b.ds ?? 0; o.lv = b.lv ?? 0; dressUp(o); }
  dressUp(b); save(); sound(monde(b.d), "etabli_visser", top(b), 1.5);
  for (let k = 0; k < 14; k++) fx(monde(b.d), "vapeur", add(top(b, 0.6 + Math.random() * 1.6), { x: Math.random() * 2 - 1, y: 0, z: Math.random() * 2 - 1 }), { direction: { x: Math.random() - 0.5, y: 0.3, z: Math.random() - 0.5 } });
  return look(p, b);
}
export function dressUp(b) { if (b.k === "art") return; const s = partOf(b); put(s, "design", b.ds ?? 0); put(s, "livree", b.lv ?? 0); }
const KEEP = ["c", "ds", "lv", "all", "air", "fc", "cm"];
async function reuse(p, b) {
  const more = bases.filter((o) => o !== b && o.k === b.k && o.o === b.o).length, mem = "arsenal:modele_" + b.k, has = !!p.getDynamicProperty(mem), form = new ActionFormData().title("Réutiliser ces réglages").body(`§7Type : §f${KIND[b.k]}`), acts = [], put_ = (t, i, f) => { form.button(t, i); acts.push(f); };
  if (more) put_(`Copier sur mes autres batteries\n§8${more} du même type`, icon("arsenal:tablette"), () => spread(p, b));
  put_("Utiliser pour les prochaines\n§8chaque nouvelle batterie posée sera réglée comme celle-ci", icon("arsenal:etabli"), () => { p.setDynamicProperty(mem, JSON.stringify(Object.fromEntries(KEEP.filter((k) => b[k] !== undefined).map((k) => [k, b[k]])))); own(p, "menu_ok"); hud(p, "§aRetenu pour les prochaines batteries", 50); });
  if (has) put_("Oublier ce modèle\n§8les prochaines auront les réglages d'origine", "textures/ui/cancel", () => { p.setDynamicProperty(mem, undefined); own(p, "menu_ok"); });
  put_("Remettre d'origine\n§8seulement cette batterie", "textures/ui/refresh_light", () => { b.c = undefined; b.all = b.air = true; b.fc = b.hold = false; b.cm = 0; save(); own(p, "menu_ok"); hud(p, "§aRéglages d'origine", 40); });
  put_("Retour", "textures/ui/arrow_left", () => {});
  const i = await ask(p, form);
  if (i !== undefined) acts[i]();
}
/** Recopie les réglages sur les autres batteries du même type */
export function spread(p, b) {
  const list = bases.filter((o) => o !== b && o.k === b.k && o.o === b.o);
  for (const o of list) { o.c = b.c ? { ...b.c } : undefined; for (const k of ["all", "air", "fc", "hold"]) o[k] = b[k]; }
  save(); own(p, "menu_ok"); hud(p, `§aRéglages copiés sur ${list.length} batterie${list.length > 1 ? "s" : ""}`, 50);
}
/** Boutons communs à tous les menus */
/** Par quel menu une batterie a été ouverte : son bouton Retour y ramène */
export const retours = /** @type {Map<string, { b: any, f: () => any }>} */ (new Map());
export function extras(p, b, put_, back, dedans = false) { const r = /** @type {any} */ (retours.get(p.id)); put_(`Avancé\n§8réglages, design, copie${creative(p) && b.k !== "radar" && b.k !== "cc" ? `, munitions infinies : ${b.inf ? "oui" : "non"}` : ""}`, "arsenal:detonateur", () => advanced(p, b, back)); if (b.k !== "cc" && !dedans) put_(r?.b === b ? "Retour" : "Fermer", "textures/ui/" + (r?.b === b ? "arrow_left" : "cancel"), () => (r?.b === b ? r.f() : undefined)); }
async function advanced(p, b, up) {
  const form = new ActionFormData().title(`Avancé : ${b.name || KIND[b.k]}`), acts = [], back = () => advanced(p, b, up), put_ = (t, i, f) => { form.button(t, icon(i)); acts.push(f); };
  put_("Réglages\n§8cibles, tir, trajectoire, alarmes...", "arsenal:detonateur", async () => { await settings(p, b); return back(); });
  if (b.k !== "art") put_(`Design\n§8${DESIGNS[b.ds ?? 0]}, ${LIVREES[b.lv ?? 0].toLowerCase()}`, "arsenal:etabli", async () => { await look(p, b); return back(); });
  if (creative(p) && b.k !== "radar" && b.k !== "cc") put_(`Munitions infinies : ${b.inf ? "§2oui" : "§4non"}\n§8se recharge toute seule`, "arsenal:caisson_minigun", () => { b.inf = !b.inf; if (b.inf && b.m) b.last = b.m; save(); own(p, "menu_onglet"); return back(); });
  put_("Copier ou remettre à zéro\n§8réglages, design, prochaines batteries", "arsenal:tablette", async () => { await reuse(p, b); return back(); });
  form.button("Retour", "textures/ui/arrow_left"); acts.push(() => up());
  const i = await ask(p, form);
  if (i !== undefined) return acts[i]();
}

// ===================== RAVITAILLEMENT =====================
/** Prend des munitions dans un coffre ou un tonneau à 3 blocs au plus */
export function restock(b, id, wanted) {
  if (jeu.b && b.lot) return 0; // en bataille, tout se recharge seul
  const dim = monde(b.d); let got = 0;
  for (let x = -3; x <= 3 && got < wanted; x++) for (let z = -3; z <= 3 && got < wanted; z++) for (let y = -1; y <= 1 && got < wanted; y++) {
    if (!x && !z) continue;
    const c = quiet(() => dim.getBlock({ x: b.x + x, y: b.y + y, z: b.z + z })?.getComponent("minecraft:inventory")?.container);
    if (!c) continue;
    for (let i = 0; i < c.size && got < wanted; i++) { const it = c.getItem(i); if (it?.typeId !== id) continue; const n = Math.min(it.amount, wanted - got); got += n; if (it.amount === n) c.setItem(i, undefined); else { it.amount -= n; c.setItem(i, it); } }
  }
  return got;
}
/** La cible est-elle dans le secteur surveillé ? */
export function inSector(b, at) {
  const s = cfg(b, "secteur");
  if (!s) return true;
  const a = [0, [0, -1], [1, 0], [0, 1], [-1, 0]][s], x = at.x - b.x, z = at.z - b.z;
  return (x * a[0] + z * a[1]) / (Math.hypot(x, z) || 1) > 0.6;
}
export const sort = (m) => (m.plane === "drone" ? "drone" : m.plane ? "avion" : m.rocket ? "roquette" : "missile");
