import { rayBloc } from "./rayons.js";
import { EN } from "./langue.js";
import { system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "./ecrans.js";
import { quiet, own, hud, state, creative, ask } from "./main.js";
import { icon, flat } from "./missiles.js";

// ===================== CARNET DE CIBLES =====================
const MAX = 12, RECENT = 4, bad = (v) => !Number.isFinite(v) || Math.abs(v) > 3e7;
const load = (p, k) => { const v = quiet(() => JSON.parse(String(p.getDynamicProperty("arsenal:" + k) ?? "[]"))); return Array.isArray(v) ? v : []; };
const store = (p, k, v) => quiet(() => p.setDynamicProperty("arsenal:" + k, JSON.stringify(v)));
export const saved = (p) => load(p, "reperes");
export const recent = (p) => load(p, "recentes");
/** Retient la cible choisie, la plus récente en tête */
export function remember(p, t) { store(p, "recentes", [{ d: p.dimension.id, x: t.cx, y: t.cy, z: t.cz }, ...recent(p).filter((o) => o.x !== t.cx || o.z !== t.cz)].slice(0, RECENT)); }
/** « 120 », « ~ » (ma position) ou « ~-50 » */
export function parse(text, here) {
  const t = String(text ?? "").trim().replace(",", ".");
  if (!t) return undefined;
  return Math.floor(t[0] === "~" ? here + (t.length > 1 ? Number(t.slice(1)) : 0) : Number(t));
}
/** Saisie d'un point ; un nom l'ajoute au carnet */
export async function askCoords(p, cur = /** @type {any} */ ({})) {
  const l = p.location, v = (n) => ({ defaultValue: n === undefined ? "" : String(n) }), ici = (/** @type {any} */ t, /** @type {number} */ d) => (String(t ?? "").trim() ? t : String(Math.floor(d))), s = state(p);
  const form = new ModalFormData().title((EN ? "Target coordinates" : "Coordonnées de la cible")).textField((EN ? "X  §8(~ = my position, ~50 = 50 blocks further)" : "X  §8(~ = ma position, ~50 = 50 blocs plus loin)"), String(Math.floor(l.x)), v(cur.x)).textField((EN ? "Y  §8(empty = ground level)" : "Y  §8(vide = surface du sol)"), "surface", v(cur.y)).textField("Z", String(Math.floor(l.z)), v(cur.z)).textField((EN ? "Name  §8(optional: saves the target in your notebook)" : "Nom  §8(facultatif : garde la cible dans ton carnet)"), (EN ? "Outpost" : "Avant-poste"), v(cur.n)).submitButton((EN ? "Confirm" : "Valider"));
  s.menu = system.currentTick + 100000;
  const r = await form.show(p).catch(() => undefined);
  s.menu = system.currentTick + 8;
  if (!r || r.canceled || !r.formValues) return undefined;
  const [a, b, c, name] = r.formValues, vide = !String(a ?? "").trim() && !String(c ?? "").trim(), x = vide ? undefined : parse(ici(a, l.x), l.x), y = parse(b, l.y), z = vide ? undefined : parse(ici(c, l.z), l.z), n = String(name ?? "").trim().slice(0, 20);
  if (x === undefined || z === undefined || bad(x) || bad(z) || (y !== undefined && bad(y))) { own(p, "etabli_erreur"); p.sendMessage(vide ? (EN ? "§6[ARSENAL] §fNo target: type X and Z §8(the greyed numbers are your own position)" : "§6[ARSENAL] §fAucune cible : écris X et Z §8(les nombres grisés sont ta propre position)") : (EN ? "§6[ARSENAL] §cInvalid coordinates §f: numbers only, for example 250 or ~50" : "§6[ARSENAL] §cCoordonnées invalides §f: des nombres seulement, par exemple 250 ou ~50")); return undefined; }
  if (n) keep(p, { n, d: cur.d ?? p.dimension.id, x, y, z }, cur.n);
  return { cx: x, cy: y, cz: z, typed: true, exact: true };
}
function keep(p, t, old) {
  const list = saved(p).filter((o) => o.n !== t.n && o.n !== old);
  if (list.length >= MAX) { hud(p, (EN ? `§6Notebook full §8(${MAX} targets)` : `§6Carnet plein §8(${MAX} cibles)`), 50); return; }
  store(p, "reperes", [...list, t]);
}
/** Gestion du carnet */
export async function targets(p) {
  const list = saved(p), form = new ActionFormData().title((EN ? "My targets" : "Mes cibles")).body(list.length ? (EN ? "§7Choose a target to edit or delete it." : "§7Choisis une cible pour la modifier ou la supprimer.") : (EN ? "§7Empty notebook. A target saved here shows up in every targeting menu." : "§7Carnet vide. Une cible gardée ici apparaît dans tous les menus de tir."));
  form.button((EN ? "Add a target" : "Ajouter une cible"), icon("arsenal:designateur"));
  for (const t of list) form.button((EN ? `${t.n}\n§8${t.x} ${t.y ?? "ground"} ${t.z}${t.d === p.dimension.id ? ` - ${Math.round(flat(t, p.location))} blocks` : " - other dimension"}` : `${t.n}\n§8${t.x} ${t.y ?? "sol"} ${t.z}${t.d === p.dimension.id ? ` - ${Math.round(flat(t, p.location))} blocs` : " - autre dimension"}`), icon("arsenal:m_explosif"));
  form.button((EN ? "Back" : "Retour"), "textures/ui/arrow_left");
  const i = await ask(p, form);
  if (i === undefined || i > list.length) return;
  if (i === 0) { await askCoords(p, { n: (EN ? `Target ${list.length + 1}` : `Cible ${list.length + 1}`) }); return targets(p); }
  const t = list[i - 1], k = await ask(p, new ActionFormData().title(t.n).body((EN ? `§7Position: §f${t.x} ${t.y ?? "ground"} ${t.z}` : `§7Position : §f${t.x} ${t.y ?? "sol"} ${t.z}`)).button((EN ? "Edit" : "Modifier")).button((EN ? "§4Delete" : "§4Supprimer")).button((EN ? "Back" : "Retour")));
  if (k === 0) await askCoords(p, t); else if (k === 1) { store(p, "reperes", list.filter((o) => o !== t)); own(p, "menu_ok"); }
  return targets(p);
}
/** Point regardé, en créatif seulement : en survie, c'est le rôle du désignateur */
export function looked(p) {
  if (!creative(p)) return undefined;
  const h = quiet(() => rayBloc(p.dimension, p.getHeadLocation(), p.getViewDirection(), { maxDistance: 300, includePassableBlocks: false }));
  return h && { cx: h.block.location.x, cy: h.block.location.y + 1, cz: h.block.location.z, exact: true };
}
