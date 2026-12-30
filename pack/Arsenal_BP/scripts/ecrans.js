import { EN } from "./langue.js";
import { ActionFormData as Boutons, ModalFormData as Saisie } from "@minecraft/server-ui";
// ===================== HABILLAGE DES MENUS =====================
// Mêmes classes que celles du jeu, avec une marque invisible dans le titre et les boutons : le pack de ressources (ui/server_form.json, fabriqué
// par fabrication/menus66.py) dessine alors notre écran. Sans la marque, c'est le menu du jeu : « /arsenal:menus » permet d'y revenir.
const ONGLETS = "§0§1", SIMPLE = "§0§2", M = { onglet: "§0§a§r", ouvert: "§0§b§r", gauche: "§0§c§r", droite: "§0§d§r", ligne: "§0§e§r", retour: "§0§f§r", tuiles: ["§0§g§r", "§0§h§r", "§0§i§r"], jauge: "§0§k§r" };
/** Un bouton avec cette icône revient en arrière : il se range en haut à droite */
const FLECHE = "textures/ui/arrow_left";
export const MENU = "textures/ui/arsenal/menu/i_";
/** Réglage du joueur, branché par confort.js @type {{ non: (p: any) => boolean }} */
export const classique = { non: () => false };
/** Les menus d'origine sont écrits pour des boutons clairs : sur fond sombre, les teintes foncées s'éclaircissent */
const CLAIR = /** @type {Record<string, string>} */ ({ 0: "f", 1: "9", 2: "a", 3: "b", 4: "c", 5: "d", 8: "7" });
const clair = (/** @type {string} */ t) => t.replace(/§([0-5]|8)/g, (_, c) => "§" + CLAIR[c]);
/** @param {any} t @param {string} [avant] */
const habille = (t, avant = "") => (typeof t === "string" ? avant + clair(t) : { rawtext: [{ text: avant || " " }, ...(t.rawtext ?? [t]).map((/** @type {any} */ q) => (q.text === undefined ? q : { ...q, text: clair(q.text) }))] });
const court = (/** @type {any} */ t, n) => typeof t === "string" && t.split("\n").every((l) => l.replace(/§./g, "").length <= n);
export class ActionFormData {
  constructor() { this.t = /** @type {any} */ (""); this.c = /** @type {any} */ (""); this.b = /** @type {{ t: any, i?: string, r?: boolean, h?: boolean, d?: boolean, tu?: boolean, ja?: string, k?: number }[]} */ ([]); this.o = /** @type {{ n: string, i: string, ouvert: boolean }[]} */ ([]); }
  title(/** @type {any} */ t) { this.t = t; return this; }
  body(/** @type {any} */ t) { this.c = t; return this; }
  button(/** @type {any} */ t, /** @type {string | undefined} */ i = undefined, /** demi-largeur, à placer en premier */ d = false) { this.b.push({ t, i, r: i === FLECHE, d }); return this; }
  /** Un chiffre à retenir : « valeur » en grand, son nom dessous ; à placer avant les boutons */
  tuile(/** @type {string} */ v, /** @type {string} */ n, /** @type {string} */ i) { this.b.push({ t: `§f${v}\n§r§8${n}`, i: MENU + i, tu: true }); return this; }
  /** Une barre qui se remplit, k de 0 à 1 ; c : v vert, o orange, r rouge, b bleu, ou choisi d'après le niveau */
  jauge(/** @type {string} */ t, /** @type {number} */ k, c = "") { const q = Math.max(0, Math.min(1, k || 0)); this.b.push({ t, ja: `jauge_${c || (q > 0.5 ? "v" : q > 0.22 ? "o" : "r")}${q > 0 ? Math.max(1, Math.round(q * 20)) : 0}`, k: q }); return this; }
  header(/** @type {any} */ t) { this.b.push({ t, h: true }); return this; }
  /** Onglets de gauche ; ils suivent les boutons dans la réponse */
  onglets(/** @type {{ n: string, i: string, ouvert: boolean }[]} */ l) { this.o = l; return this; }
  async show(/** @type {any} */ p) {
    const f = new Boutons(); if (!this.b.length && !this.o.length) { this.b.push({ t: EN ? "Close" : "Fermer", r: true }); return this.show(p).then((r) => ({ ...r, canceled: true, selection: undefined })); } // le jeu refuse un menu sans bouton
    if (classique.non(p)) { f.title(this.t).body(this.c); for (const q of this.b) if (q.h) f.header(q.t); else if (q.ja) f.button(`${q.t}  §2${Math.round((q.k ?? 0) * 100)} %`); else if (q.i) f.button(q.t, q.i); else f.button(q.t); for (const q of this.o) f.button(q.n, MENU + q.i); return f.show(p); }
    let kt = 0; const D = this.b.filter((q) => q.d), l = this.b.filter((q) => !q.r && !q.d && !q.tu && !q.ja), deux = l.length > 1 && !l.some((q) => q.h) && l.every((q) => court(q.t, this.o.length ? 19 : 18)); let k = 0, kd = 0;
    f.title(habille(this.t, (this.o.length ? ONGLETS : SIMPLE) + "§r")).body(this.c === "" || this.c === undefined ? " " : typeof this.c === "string" ? clair(this.c) : habille(this.c));
    for (const q of this.b) { if (q.h) { f.header(habille(q.t, M.ligne)); continue; } if (q.tu) { f.button(habille(q.t, M.tuiles[kt++ % 3]), /** @type {string} */ (q.i)); continue; } if (q.ja) { f.button(habille(q.t, M.jauge), MENU + q.ja); continue; } const seul = deux && l.length % 2 && q === l[l.length - 1], m = q.r ? M.retour : q.d ? (D.length % 2 && q === D[D.length - 1] ? M.ligne : kd++ % 2 ? M.droite : M.gauche) : deux && !seul ? (k++ % 2 ? M.droite : M.gauche) : M.ligne; if (q.i && !q.r) f.button(habille(q.t, m), q.i); else f.button(habille(q.t, m)); }
    for (const q of this.o) f.button((q.ouvert ? M.ouvert : M.onglet) + q.n, MENU + q.i);
    return f.show(p);
  }
}
export class ModalFormData {
  constructor() { this.f = new Saisie(); this.t = /** @type {any} */ (""); }
  title(/** @type {any} */ t) { this.t = t; return this; }
  submitButton(/** @type {any} */ t) { this.f.submitButton(t); return this; }
  textField(/** @type {any} */ a, /** @type {any} */ b, /** @type {any} */ o = undefined) { if (o === undefined) this.f.textField(a, b); else this.f.textField(a, b, o); return this; }
  dropdown(/** @type {any} */ a, /** @type {any} */ b, /** @type {any} */ o = undefined) { if (o === undefined) this.f.dropdown(a, b); else this.f.dropdown(a, b, o); return this; }
  slider(/** @type {any} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {any} */ o = undefined) { if (o === undefined) this.f.slider(a, b, c); else this.f.slider(a, b, c, o); return this; }
  toggle(/** @type {any} */ a, /** @type {any} */ o = undefined) { if (o === undefined) this.f.toggle(a); else this.f.toggle(a, o); return this; }
  header(/** @type {any} */ t) { this.f.header(t); return this; }
  label(/** @type {any} */ t) { this.f.label(t); return this; }
  divider() { this.f.divider(); return this; }
  show(/** @type {any} */ p) { this.f.title(classique.non(p) ? this.t : habille(this.t, SIMPLE + "§r")); return this.f.show(p); }
}
