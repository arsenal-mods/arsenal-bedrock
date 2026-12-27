import { system } from "@minecraft/server";
// ===================== JOURNAL DES ERREURS =====================
// Une erreur ne doit jamais arrêter une partie, mais elle ne doit plus passer inaperçue : elle est notée ici, et /arsenal:diagnostic la montre.
/** Ce qui arrive tout le temps et n'est pas un défaut : zone pas chargée, joueur parti, créature disparue */
const NORMAL = /unloaded|not loaded|LocationIn|OutOfWorld|outside of the world|InvalidEntity|InvalidActor|is invalid|not valid|no longer valid|EntityIsInvalid|UnknownIdentifier|zone absente/i;
/** @type {Map<string, { t: string, n: number, a: number }>} */
const notes = new Map();
/** @param {any} e @param {string} [ou] */
export function noter(e, ou = "") {
  const m = String(e?.message ?? e).replace(/-?\d+\.\d+/g, "#");
  if (NORMAL.test(m) || NORMAL.test(String(e?.name ?? ""))) return;
  const l = String(e?.stack ?? "").split("\n").find((s) => /\.js:\d+/.test(s) && !/erreurs\.js/.test(s)) ?? "", c = `${ou ? ou + " : " : ""}${e?.name ?? "Erreur"} ${m} ${l.trim().replace(/^at /, "").replace(/\(?[^\s(]*\/([a-z0-9_]+\.js:\d+)[^)]*\)?/i, "$1")}`.slice(0, 260), o = notes.get(c);
  if (o) { o.n++; o.a = Date.now(); return; }
  if (notes.size >= 40) notes.delete(notes.keys().next().value);
  notes.set(c, { t: c, n: 1, a: Date.now() }); console.warn("[Arsenal] " + c);
}
export const erreurs = () => [...notes.values()].sort((a, b) => b.a - a.a);

// ===================== TÂCHES RÉGULIÈRES =====================
/** Temps passé dans les tâches de chaque fichier, sur les trente dernières secondes environ
 * @type {Map<string, { ms: number, avant: number, pire: number }>} */
const temps = new Map(); let depuis = Date.now(), duree = 0;
/** Remplace system.runInterval : une tâche qui échoue est notée, continue au tour suivant, et son temps est compté. @param {string} nom */
export const boucles = (nom) => {
  const T = { ms: 0, avant: 0, pire: 0 }; temps.set(nom, T);
  /** @param {() => void} f @param {number} [n] */
  return (f, n) => system.runInterval(() => { const t = Date.now(); try { f(); } catch (e) { noter(e, nom); } const d = Date.now() - t; if (d) { T.ms += d; if (d > T.pire) T.pire = d; } }, n);
};
system.runInterval(() => { const t = Date.now(); duree = t - depuis; depuis = t; for (const T of temps.values()) { T.avant = T.ms; T.ms = 0; } }, 600);
/** Les tâches les plus lourdes : part du temps en %, et leur pire tour en ms ; tours : ticks par seconde du monde */
export function charge() {
  if (!duree) return { tours: undefined, l: [] };
  return { tours: Math.min(20, Math.round((600000 / duree) * 10) / 10), l: [...temps].map(([nom, T]) => ({ nom, part: Math.round((T.avant / duree) * 1000) / 10, pire: T.pire })).filter((o) => o.part || o.pire > 5).sort((a, b) => b.part - a.part || b.pire - a.pire) };
}
