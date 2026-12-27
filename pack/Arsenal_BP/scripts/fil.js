import { boucles } from "./erreurs.js";
import { EN } from "./langue.js";
import { world, system, DisplaySlotId, MolangVariableMap, ObjectiveSortOrder } from "@minecraft/server";
import { gens, quiet } from "./main.js";
import { jeu } from "./equipes.js";
import { drop, visual } from "./missiles.js";
import { local, pt } from "./forts.js";
import { etageDe } from "./etages.js";
import { PLANS } from "./plans.js";
import { sol } from "./bataille.js";
import { live, monde } from "./main.js";
const boucle = boucles("fil");

// ===================== LE FIL =====================
// Une ligne en haut de l'écran : le prochain geste, rien d'autre. Un rayon doré : l'endroit où le faire.
/** @type {Map<string, any>} */
const fils = new Map();
const NOM = "arsenal_consigne", DROITE = { on: false };
/** Où afficher la ligne : en haut, ou sur le côté si le bandeau ne convient pas */
export const cote = (v) => { if (DROITE.on !== v) { DROITE.on = v; effacerFil(); } };
/** texte : la consigne ; k : barre, de 0 à 1 */
export function consigne(p, texte, k = 1) {
  texte = texte.replace(/(?:,| :)? \d+ s(?![a-zé])/, ""); // le temps se lit sur la barre : la phrase ne clignote pas à chaque seconde
  const f = fils.get(p.id) ?? {}; fils.set(p.id, f); f.p = p; f.k = Math.max(0.01, Math.min(1, k)); if (f.txt === texte) return; f.txt = texte; f.neuf = true;
}
export function effacerFil() { for (const f of fils.values()) if (f.e) drop(f.e); fils.clear(); quiet(() => { const o = world.scoreboard.getObjective(NOM); if (o) world.scoreboard.removeObjective(o); }); }
function vivre() {
  if (!fils.size) return; if (!jeu.b?.camp) { effacerFil(); return; }
  for (const [id, f] of fils) {
    const p = f.p; if (!quiet(() => p.isValid)) { if (f.e) drop(f.e); fils.delete(id); continue; }
    if (DROITE.on) { if (f.neuf) { f.neuf = false; quiet(() => { const S = world.scoreboard, v = S.getObjective(NOM); if (v) S.removeObjective(v); const o = S.addObjective(NOM, `§l§6${f.txt}`); o.setScore((EN ? "§7Progress, %" : "§7Avancement, %"), Math.round(f.k * 100)); S.setObjectiveAtDisplaySlot(DisplaySlotId.Sidebar, { objective: o, sortOrder: ObjectiveSortOrder.Descending }); }); } else quiet(() => world.scoreboard.getObjective(NOM)?.setScore((EN ? "§7Progress, %" : "§7Avancement, %"), Math.round(f.k * 100))); continue; }
    const l = p.location, w = { x: l.x, y: Math.min(312, l.y + 14), z: l.z }, dim = p.dimension; // au-dessus du joueur, invisible : seul son nom compte
    const voisin = [...fils.values()].find((g) => g !== f && g.e?.isValid && g.txt === f.txt && quiet(() => g.p.dimension.id === dim.id && Math.hypot(g.p.location.x - l.x, g.p.location.z - l.z) < 40)); if (voisin) { if (f.e) { drop(f.e); f.e = undefined; } f.neuf = true; continue; }
    if (f.neuf || !f.e?.isValid) { if (f.e) drop(f.e); f.e = visual(dim, "arsenal:consigne", w); if (!f.e) continue; quiet(() => { f.e.nameTag = f.txt; }); f.neuf = false; f.v = undefined; } else quiet(() => f.e.teleport(w));
    const v = Math.max(1, Math.round(f.k * 100)); if (v !== f.v) { f.v = v; quiet(() => f.e.getComponent("minecraft:health")?.setCurrentValue(v)); }
  }
}
/** Rayon et chevron dorés, pour ce joueur seulement */
export function montrer(p, w, petit = false) {
  const l = p.location, dx = w.x - l.x, dz = w.z - l.z, d = Math.hypot(dx, dz); let q = w; if (d > 54) { const x = l.x + (dx / d) * 50, z = l.z + (dz / d) * 50, s = sol(p.dimension, x, z); q = { x, y: s ? s.y + 1 : l.y, z }; }
  const V = new MolangVariableMap(); V.setFloat("variable.taille", petit ? 0.34 : Math.max(0.5, Math.min(2.2, 0.35 + Math.min(d, 54) / 26))); V.setFloat("variable.haut", petit ? 1.5 : Math.min(d, 54) > 14 ? 15 : 4);
  quiet(() => p.spawnParticle("arsenal:guide", { x: q.x, y: q.y + (petit ? 1.9 : 2.6 + Math.min(d, 54) / 22), z: q.z }, V)); if (!petit) quiet(() => p.spawnParticle("arsenal:rayon_guide", { x: q.x, y: q.y, z: q.z }, V));
}
/** Étage où se trouve le joueur dans cette base, ou -1 s'il est dehors ; un vallon plus bas que la base reste dehors */
export const sousTerre = (B, p) => { const q = local(B, p.location); return Math.abs(q.x) < 24 && Math.abs(q.z) < 15 && q.y < -3 ? etageDe(B, q.y) : -1; };
/** Le prochain endroit où aller, et le geste à faire en chemin. c : { et } étage de sa base, { w } point dehors, { G, et } étage de la base ennemie */
export function prochain(F, p, c) {
  if (!c) return {}; const dansF = (B) => sousTerre(B, p), i = dansF(F), P = PLANS[F.t].et;
  if (c.G) { const G = c.G, E = PLANS[G.t].et, k = dansF(G), porte = pt(G, -20, 1, 0); if (k < 0) return { w: porte, t: Math.hypot(p.location.x - porte.x, p.location.z - porte.z) < 7 ? (EN ? "Force the door with the tool, then go down" : "Force la porte à l'outil, puis descends") : (EN ? "Get into their bunker" : "Entre dans leur bunker") }; if (k !== c.et) return { w: pt(G, -12, E[k].b[1], 0), t: (EN ? `Stairs: ${k < c.et ? "go down" : "go up"} to floor ${c.et + 1}` : `Escalier : ${k < c.et ? "descends" : "remonte"} à l'étage ${c.et + 1}`), dedans: true }; return { w: c.w ?? pt(G, ...E[c.et].o), dedans: true, la: true }; }
  if (c.et !== undefined) { if (i < 0) return { w: pt(F, -20, 1, 3), t: (EN ? "Go back into your base, through the blue pad" : "Rentre dans ta base, par la borne bleue") }; if (i !== c.et) return { w: pt(F, ...P[i].b), t: (EN ? `Blue pad: choose floor ${c.et + 1}` : `Borne bleue : choisis l'étage ${c.et + 1}`), dedans: true }; return { w: c.w ?? pt(F, ...P[c.et].o), dedans: true, la: true }; }
  if (i >= 0) return { w: pt(F, ...P[i].b), t: (EN ? "Blue pad: choose Surface" : "Borne bleue : choisis Surface"), dedans: true }; return { w: c.w, la: true };
}
boucle(() => quiet(vivre), 6);
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === "arsenal:consigne" && !live.has(entity.id)) entity.remove(); }), 6));
export const filDe = (p) => fils.get(p.id)?.txt;
