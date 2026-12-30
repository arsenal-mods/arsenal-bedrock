import { rayBloc } from "./rayons.js";
import { world, system } from "@minecraft/server";
import { EN } from "./langue.js";
import { ActionFormData, MENU } from "./ecrans.js";
import { ask, creative, explode, fx, gens, giveItem, held, hud, live, monde, own, quiet, rnd, sound, state } from "./main.js";
import { deposer, garderPays, paysDe, peut, tousPays } from "./pays.js";
import { banque, montant } from "./banque.js";
import { MONDE, proprio } from "./territoire.js";
import { niveau } from "./niveau.js";
import { garderMonde, lireMonde } from "./memoire.js";
import { crier } from "./assaut_pays.js";
import { extrait, gisement, nomGenre, plafond, reserve } from "./industrie.js";
import { sanctionne } from "./conseil.js";
import { nomColore } from "./factions.js";
import { absent } from "./corps.js";
import { boucles } from "./erreurs.js";
import { TAILLE } from "./machines_taille.js";
// ===================== MACHINES À POSER =====================
// On les pose soi-même sur les terres du pays ; elles travaillent tant qu'un membre est connecté. Toutes puisent et versent dans les mêmes réserves :
// la foreuse remplit, la raffinerie, la presse et le quai transforment, la génératrice double la vitesse de ce qui l'entoure.
const boucle = boucles("machines"), PV = 100, NIVEAUX = 3, PORTEE = 32, TOUR = 5;
/** @typedef {{ k: string, x: number, y: number, z: number, r: number, n: number, pv: number, w: number, s?: number, off?: number, g?: number }} Machine */
/** prend : [réserve, quantité] par minute de travail ; prix : pour passer au niveau suivant */
export const SORTES = /** @type {Record<string, { prix: number, prend?: [number, number], objet?: string, lot?: number, or?: number }>} */ ({
  foreuse: { prix: 400 }, generatrice: { prix: 500, prend: [0, 0.2] }, raffinerie: { prix: 600, prend: [0, 1], objet: "arsenal:carburant", lot: 4 }, presse: { prix: 600, prend: [1, 1], objet: "arsenal:balle_556", lot: 32 }, export: { prix: 800, prend: [1, 2], or: 45 },
});
export const nomMachine = (k) => ({ foreuse: EN ? "Mining drill" : "Foreuse", generatrice: EN ? "Generator" : "Génératrice", raffinerie: EN ? "Refinery" : "Raffinerie", presse: EN ? "Ammo press" : "Presse à munitions", export: EN ? "Export dock" : "Quai d'export" })[k] ?? k;
const role = (k, M = undefined) => ({ foreuse: M && gisement(M.x >> 4, M.z >> 4) >= 0 ? (EN ? `drills ${nomGenre(gisement(M.x >> 4, M.z >> 4))}, on a deposit` : `extrait du ${nomGenre(gisement(M.x >> 4, M.z >> 4))}, sur un gisement`) : (EN ? "drills metal, and more on a deposit" : "extrait du métal, et bien plus sur un gisement"), generatrice: EN ? `machines within ${PORTEE} blocks work twice as fast` : `les machines à moins de ${PORTEE} blocs vont deux fois plus vite`, raffinerie: EN ? "turns oil into fuel, for the country chest" : "change le pétrole en carburant, pour le coffre du pays", presse: EN ? "turns metal into 5.56 rounds, for the country chest" : "change le métal en balles 5,56, pour le coffre du pays", export: EN ? "sells metal: the money goes to the country bank" : "vend du métal : l'argent va à la banque du pays" })[k];
export const machinesDe = (P) => /** @type {Record<string, Machine>} */ (P.mx ??= {});
export const permises = (P) => Math.min(14, 3 + Math.floor(niveau(P) / 2));
/** @type {Map<string, any>} */
const vues = new Map();
const type = (k) => "arsenal:mach_" + k, cle = (P, i) => P.i + "|" + i;
/** Entité vers [pays, numéro, machine] */
function trouver(e) { const id = String(quiet(() => e.getDynamicProperty("arsenal:machine")) ?? ""), [a, i] = id.split("|"), P = tousPays().find((q) => q.i === Number(a)), M = P?.mx?.[i]; return P && M ? { P, i, M, id } : undefined; }
const alimentee = (P, M) => M.k !== "generatrice" && Object.values(machinesDe(P)).some((g) => g.k === "generatrice" && !g.off && g.pv > 0 && reserve(P, 0) >= 1 && Math.hypot(g.x - M.x, g.z - M.z) <= PORTEE && Math.abs(g.y - M.y) < 12);
/** Pourquoi elle attend, ou "" si elle travaille */
export function arret(P, M) {
  if (M.pv <= 0) return EN ? "destroyed: repair it" : "détruite : répare-la"; if (M.off) return EN ? "switched off" : "éteinte"; const S = SORTES[M.k]; if (S.prend && reserve(P, S.prend[0]) < S.prend[1]) return EN ? `no ${nomGenre(S.prend[0])} left in the reserves` : `plus de ${nomGenre(S.prend[0])} dans les réserves`;
  if (M.k === "foreuse") { const g = Math.max(0, gisement(M.x >> 4, M.z >> 4)), q = gisement(M.x >> 4, M.z >> 4) < 0 ? 1 : g; if ((P.st?.[q] ?? 0) >= plafond(P)) return EN ? `the ${nomGenre(q)} reserve is full` : `la réserve de ${nomGenre(q)} est pleine`; } if (M.k === "export" && sanctionne(P.i)) return EN ? "your country is under embargo" : "votre pays est sous embargo";
  if ((M.s ?? 0) >= 64 * 4) return EN ? "the country chest is full" : "le coffre du pays est plein"; return "";
}
const vitesse = (P, M) => M.n * (alimentee(P, M) ? 2 : 1);
/** Ce qu'elle rapporte en dix minutes, en clair */
export function rendement(P, M) {
  const v = vitesse(P, M), S = SORTES[M.k], g = gisement(M.x >> 4, M.z >> 4); if (M.k === "foreuse") return `+${Math.round((g < 0 ? 4 : [8, 8, 3][g]) * v * 10) / 10} ${nomGenre(g < 0 ? 1 : g)}`; if (M.k === "generatrice") return EN ? "double speed" : "vitesse doublée"; return S.or ? `+${montant(S.or * v * 10)}` : `+${(S.lot ?? 0) * v * 10} ${M.k === "raffinerie" ? (EN ? "fuel" : "carburant") : (EN ? "rounds" : "balles")}`;
}
// ---------- la place qu'elle prend
/** Demi-emprise, une fois tournée */
export const emprise = (/** @type {string} */ k, /** @type {number} */ r) => { const T = TAILLE[k]; return Math.abs(Math.round(r / 90)) % 2 ? { x: T.rz, z: T.rx, h: T.h } : { x: T.rx, z: T.rz, h: T.h }; };
/** Là où elle se poserait : au point visé, mais jamais sur celui qui la pose */
function emplacement(p, k) {
  const dim = p.dimension, eye = p.getHeadLocation(), v = p.getViewDirection(), h = quiet(() => rayBloc(dim, eye, v, { maxDistance: 26, includePassableBlocks: false })); if (!h) return undefined; const r = ((Math.round((p.getRotation().y + 180) / 90) * 90 + 540) % 360) - 180, R = emprise(k, r), b = h.block.location, l = Math.hypot(v.x, v.z) || 1, f = { x: v.x / l, z: v.z / l };
  let x = b.x + 0.5, z = b.z + 0.5; const recul = Math.max(R.x, R.z) + 2.2, d = (x - p.location.x) * f.x + (z - p.location.z) * f.z; if (d < recul) { x = Math.floor(p.location.x + f.x * recul) + 0.5; z = Math.floor(p.location.z + f.z * recul) + 0.5; } return { x, y: b.y + 1, z, r };
}
const NATUREL = /grass|dirt|podzol|mycelium|mud$|sand$|gravel|clay|^minecraft:(stone|granite|diorite|andesite|deepslate|tuff|calcite|snow|snow_layer|powder_snow|ice|packed_ice|netherrack|terracotta)$|_terracotta$|leaves|_log$|sapling|flower|tulip|poppy|dandelion|orchid|allium|bluet|daisy|cornflower|lily|fern|bush|vine|mushroom|cactus|sugar_cane|kelp|bamboo|melon$|pumpkin$|_ore$|moss|azalea|petals|leaf_litter/;
/** Aplanit : la terre et les arbres partent, les trous se comblent. Une construction ou un trou trop profond l'arrête, sans rien toucher */
function terrasser(dim, M, k) {
  const R = emprise(k, M.r), oter = [], combler = []; for (let a = -R.x; a <= R.x; a++) for (let b = -R.z; b <= R.z; b++) {
    const x = Math.floor(M.x) + a, z = Math.floor(M.z) + b; for (let h = 0; h <= R.h; h++) { const q = quiet(() => dim.getBlock({ x, y: M.y + h, z })); if (!q) return EN ? "Too far away: come closer" : "Trop loin : approche-toi"; if (q.isAir || q.isLiquid) { if (q.isLiquid) oter.push(q); continue; } if (!NATUREL.test(q.typeId)) return EN ? "Something is built here" : "Il y a une construction à cet endroit"; oter.push(q); }
    let n = 0; for (; n < 5; n++) { const q = quiet(() => dim.getBlock({ x, y: M.y - 1 - n, z })); if (!q) return EN ? "Too far away: come closer" : "Trop loin : approche-toi"; if (!q.isAir && !q.isLiquid && !/^minecraft:(short_grass|tall_grass|fern|large_fern|snow_layer|deadbush)$|leaves|flower/.test(q.typeId)) break; combler.push(q); } if (n >= 5) return EN ? "The ground is too uneven here" : "Le terrain est trop creux ici";
  }
  for (const q of oter) quiet(() => q.setType("minecraft:air")); for (const q of combler) quiet(() => q.setType(q.location.y === M.y - 1 ? "minecraft:grass_block" : "minecraft:dirt")); return "";
}
/** Les blocs invisibles qui la rendent solide, dans le monde @returns {{ x: number, y: number, z: number }[]} */
const appuis = (M) => { const l = [], c = TAILLE[M.k].c, t = ((Math.round(M.r / 90) % 4) + 4) % 4, X = Math.floor(M.x), Z = Math.floor(M.z); for (let i = 0; i < c.length; i += 3) { const a = c.charCodeAt(i) - 109, b = c.charCodeAt(i + 2) - 109, [x, z] = t === 0 ? [a, b] : t === 1 ? [-b, a] : t === 2 ? [-a, -b] : [b, -a]; l.push({ x: X + x, y: M.y + Number(c[i + 1]), z: Z + z }); } return l; };
const APPUI = "arsenal:appui";
/** Blocs à enlever dès que leur zone est chargée @type {{ x: number, y: number, z: number }[]} */
let restes = []; system.runTimeout(() => { restes = quiet(() => JSON.parse(lireMonde("arsenal:appuis") ?? "[]")) ?? []; }, 2);
const liberer = (M) => { restes.push(...appuis(M)); nettoyer(); };
function nettoyer() { if (!restes.length) return; const dim = monde(MONDE), n = restes.length; restes = restes.filter((l) => { const b = quiet(() => dim.getBlock(l)); if (!b) return true; if (b.typeId === APPUI) quiet(() => b.setType("minecraft:air")); return false; }); if (restes.length !== n || n < 400) garderMonde("arsenal:appuis", JSON.stringify(restes)); }
function solidifier(M) { const dim = monde(MONDE); for (const l of appuis(M)) quiet(() => { const b = dim.getBlock(l); if (b && (b.isAir || b.isLiquid)) b.setType(APPUI); }); }
/** En main, son emprise se dessine au sol */
boucle(() => {
  for (const p of gens()) { const k = quiet(() => held(p)?.typeId.replace("arsenal:", "")) ?? ""; if (!SORTES[k] || p.dimension.id !== MONDE || absent(p)) continue; const M = emplacement(p, k); if (!M) continue; const R = emprise(k, M.r), pt = (x, z) => quiet(() => p.spawnParticle("arsenal:voyant", { x, y: M.y + 0.15, z })), X = R.x + 0.5, Z = R.z + 0.5; for (let a = -X; a <= X; a++) { pt(M.x + a, M.z - Z); pt(M.x + a, M.z + Z); } for (let b = -Z + 1; b < Z; b++) { pt(M.x - X, M.z + b); pt(M.x + X, M.z + b); } }
}, 10);
// ---------- poser
world.afterEvents.itemUse.subscribe(({ source: p, itemStack: it }) => {
  const k = it.typeId.replace("arsenal:", ""), S = SORTES[k]; if (!S || system.currentTick < state(p).menu || absent(p)) return; const non = (t) => { hud(p, "§6" + t, 70); own(p, "etabli_erreur", 0.6); }, P = paysDe(p.id);
  if (!P) return non(EN ? "Found or join a country first: type /pays" : "Fonde ou rejoins d'abord un pays : tape /pays"); if (p.dimension.id !== MONDE) return non(EN ? "Only in the Overworld" : "Seulement dans le monde normal"); if (!peut(P, p.id, "batir")) return non(EN ? "Your rank does not allow it" : "Ton grade ne le permet pas"); if (Object.keys(machinesDe(P)).length >= permises(P)) return non(EN ? `Limit reached: ${permises(P)} machines at this country level` : `Limite atteinte : ${permises(P)} machines à ce niveau de pays`);
  const at = emplacement(p, k); if (!at) return non(EN ? "Aim at the ground where you want it" : "Vise le sol, là où tu la veux"); const dim = p.dimension, { x, y, z, r } = at, R = emprise(k, r);
  for (const a of [-R.x, 0, R.x]) for (const b of [-R.z, 0, R.z]) if (proprio(x + a, z + b) !== P) return non(EN ? `It takes ${2 * R.x + 1} by ${2 * R.z + 1} blocks, all on your country's land` : `Elle prend ${2 * R.x + 1} blocs sur ${2 * R.z + 1}, tous sur les terres de ton pays`);
  if (Object.values(machinesDe(P)).some((q) => { const Q = emprise(q.k, q.r); return Math.abs(q.x - x) <= Q.x + R.x + 1 && Math.abs(q.z - z) <= Q.z + R.z + 1 && Math.abs(q.y - y) < 12; })) return non(EN ? "Too close to another machine" : "Trop près d'une autre machine"); const gene = terrasser(dim, at, k); if (gene) return non(gene);
  P.mn = (P.mn ?? 0) + 1; const M = { k, x, y, z, r, n: 1, pv: PV, w: 0, g: 1 }; machinesDe(P)[P.mn] = M; garderPays(); montrer(P, String(P.mn)); if (!creative(p)) quiet(() => { const c = p.getComponent("minecraft:inventory").container, q = c.getItem(p.selectedSlotIndex); if (q?.typeId === it.typeId) { if (q.amount > 1) { q.amount--; c.setItem(p.selectedSlotIndex, q); } else c.setItem(p.selectedSlotIndex, undefined); } });
  sound(dim, "deploiement", { x, y, z }, 1.2); for (let i = 0; i < 24; i++) fx(dim, "gerbe_terre", { x: x + rnd(R.x + 0.5), y: y + 0.1, z: z + rnd(R.z + 0.5) }); const a = arret(P, M); hud(p, `§a${nomMachine(k)} §f${a ? "§6" + a : rendement(P, M) + (EN ? " every 10 min" : " en 10 min")}§7, ${EN ? "click it to manage it" : "clique dessus pour la gérer"}`, 90);
});
// ---------- ce que l'on voit
function montrer(P, i) {
  const M = machinesDe(P)[i], id = cle(P, i), dim = monde(MONDE), at = { x: M.x, y: M.y, z: M.z }; let e = vues.get(id);
  if (!quiet(() => e?.isValid)) { if (!quiet(() => dim.getBlock(at))) return; e = quiet(() => dim.getEntities({ type: type(M.k), location: at, maxDistance: 3 }))?.find((q) => q.getDynamicProperty("arsenal:machine") === id); if (!e) { e = quiet(() => dim.spawnEntity(type(M.k), at)); quiet(() => { e.setDynamicProperty("arsenal:machine", id); e.setRotation({ x: 0, y: M.r }); }); } if (!e) return; live.add(e.id); vues.set(id, e); solidifier(M); } else if (tour % 6 === 0) solidifier(M);
  const marche = actifs.has(P.i) && !arret(P, M), etat = M.pv <= 0 ? 2 : marche ? 1 : 0, v = Math.min(6, vitesse(P, M)); quiet(() => { if (e.getProperty("arsenal:etat") !== etat) e.setProperty("arsenal:etat", etat); if (e.getProperty("arsenal:regime") !== v) e.setProperty("arsenal:regime", v); });
}
function retirer(id) { const e = vues.get(id); vues.delete(id); if (e) { live.delete(e.id); quiet(() => e.remove()); } }
const BRUIT = /** @type {Record<string, [string, number, number]>} */ ({ foreuse: ["raclage", 0.5, 0.7], generatrice: ["art_moteur", 0.6, 1.1], raffinerie: ["vapeur", 0.3, 0.8], presse: ["etabli_visser", 0.6, 0.6], export: ["servo", 0.5, 0.8] });
// ---------- travailler
const actifs = new Set(); let tour = 0;
function travailler(P, i, M) {
  if (arret(P, M)) return false; const v = vitesse(P, M), S = SORTES[M.k], st = (P.st ??= [0, 0, 0]), dt = TOUR / 60;
  if (M.k === "foreuse") { const g = gisement(M.x >> 4, M.z >> 4), q = g < 0 ? 1 : g, n = ((g < 0 ? 4 : [8, 8, 3][g]) / 10) * v * dt; st[q] = Math.min(plafond(P), Math.round((st[q] + n) * 1000) / 1000); if (tour % 6 === 0) extrait.suite(P, q, n * 6); return true; }
  if (M.k === "generatrice") { st[0] = Math.max(0, Math.round((st[0] - 0.2 * M.n * dt) * 1000) / 1000); return true; }
  M.w += v * dt; while (M.w >= 1 && S.prend && reserve(P, S.prend[0]) >= S.prend[1]) { M.w--; st[S.prend[0]] -= S.prend[1]; if (S.or) { P.or = banque(P) + S.or; P.pib = (P.pib ?? 0) + S.or; } else M.s = (M.s ?? 0) + (S.lot ?? 0); }
  if (S.objet && (M.s ?? 0) >= Math.min(64, (S.lot ?? 1) * 4)) { const n = deposer(P, { t: S.objet, a: Math.min(64, M.s ?? 0) }, 64, nomMachine(M.k)); M.s = (M.s ?? 0) - (n || 0); } return true;
}
boucle(() => {
  tour++; nettoyer(); actifs.clear(); for (const p of gens()) { const P = paysDe(p.id); if (P) actifs.add(P.i); }
  for (const P of tousPays()) {
    if (!P.mx) continue; let change = false; for (const i of Object.keys(P.mx)) {
      const M = P.mx[i]; if (proprio(M.x, M.z) !== P) { delete P.mx[i]; retirer(cle(P, i)); liberer(M); change = true; continue; }
      if (!M.g) { // posée avant la v72, quand elles étaient petites : elle rentre au coffre
        if (deposer(P, { t: "arsenal:" + M.k, a: 1 }, 16, nomMachine(M.k))) { delete P.mx[i]; retirer(cle(P, i)); P.or = banque(P) + SORTES[M.k].prix * (M.n > 1 ? (M.n * (M.n + 1)) / 2 - 1 : 0); change = true; crier([P.i], EN ? `§e${nomMachine(M.k)}: machines are now life-size. It is back in the country chest, place it again` : `§e${nomMachine(M.k)} : les machines sont maintenant à taille réelle. Elle est revenue au coffre du pays, repose-la`); } continue; } if (actifs.has(P.i) && travailler(P, i, M)) change = true;
      const la = gens().filter((p) => p.dimension.id === MONDE && Math.hypot(p.location.x - M.x, p.location.z - M.z) < 110); if (la.length) montrer(P, i);
      if (!arret(P, M) && actifs.has(P.i) && la.some((p) => Math.hypot(p.location.x - M.x, p.location.y - M.y, p.location.z - M.z) < 24)) { const [n, k, h] = BRUIT[M.k]; if ((tour + Number(i)) % 2 === 0) sound(monde(MONDE), n, M, k, h); if (M.k === "foreuse") for (let q = 0; q < 7; q++) fx(monde(MONDE), "gerbe_terre", { x: M.x + rnd(0.9), y: M.y + 0.3, z: M.z + rnd(0.9) }); }
    } if (change && tour % 6 === 0) garderPays();
  }
}, 100);
// une machine abîmée s'arrête ; détruite, elle se répare
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource: s }) => {
  if (!e.typeId.startsWith("arsenal:mach_") || !e.isValid) return; quiet(() => e.getComponent("minecraft:health")?.resetToMaxValue()); const T = trouver(e); if (!T || T.M.pv <= 0) return; const q = s?.damagingEntity; if (q?.typeId === "minecraft:player" && paysDe(q.id) === T.P && damage < 20) return;
  T.M.pv = Math.max(0, T.M.pv - damage); if (T.M.pv > 0) return; garderPays(); montrer(T.P, T.i); const l = e.location; fx(e.dimension, "exp_boule", { ...l, y: l.y + 2.5 }, { taille: 2 }); fx(e.dimension, "exp_debris", { ...l, y: l.y + 2 }, { taille: 1.6 }); sound(e.dimension, "explosion_grenade", l, 3); crier([T.P.i], `§c${nomMachine(T.M.k)} ${EN ? "destroyed at" : "détruite en"} ${Math.round(l.x)}, ${Math.round(l.z)}`);
});
// ---------- gérer
const prixReparer = (M) => Math.ceil(((PV - M.pv) / PV) * SORTES[M.k].prix * 0.4), prixAmeliorer = (M) => SORTES[M.k].prix * (M.n + 1);
world.beforeEvents.playerInteractWithEntity.subscribe((ev) => { const { player: p, target: e } = ev; if (!e.typeId.startsWith("arsenal:mach_")) return; ev.cancel = true; system.run(() => { if (system.currentTick < state(p).menu) return; const T = trouver(e); if (!T) return; if (paysDe(p.id) !== T.P) { hud(p, `§f${nomMachine(T.M.k)} §7${EN ? "of" : "de"} ${nomColore(T.P)}`, 40); return; } own(p, "clic"); machineMenu(p, T.P, T.i).catch(() => { state(p).menu = 0; }); }); });
export async function machineMenu(p, P, i, back = undefined) {
  const M = P.mx?.[i]; if (!M) return back?.(); const ici = () => machineMenu(p, P, i, back), S = SORTES[M.k], a = arret(P, M), f = new ActionFormData().title(nomMachine(M.k)), acts = [], ok = peut(P, p.id, "batir"), sous = peut(P, p.id, "banque"), put = (t, d, ic, fn) => { f.button(`${t}\n§r§8${d}`, MENU + ic); acts.push(fn); };
  f.body(`§7${role(M.k, M).replace(/^./, (c) => c.toUpperCase())}.` + (a ? `\n§6${EN ? "Waiting" : "À l'arrêt"} : §f${a}` : "")); const reparer = () => (M.pv < PV ? paye(prixReparer(M), () => { M.pv = PV; }) : ici()), monter = () => (M.n < NIVEAUX ? paye(prixAmeliorer(M), () => { M.n++; }) : ici());
  f.tuile(a ? "§6" + (EN ? "Stopped" : "Arrêtée") : M.k === "generatrice" ? "x2" : rendement(P, M).split(" ")[0], a ? (EN ? "see above" : "voir au-dessus") : M.k === "generatrice" ? (EN ? "nearby machines" : "machines autour") : `${rendement(P, M).split(" ").slice(1).join(" ") || "$"} / 10 min`, "usine").tuile(`${M.n}§7/${NIVEAUX}`, EN ? "Level" : "Niveau", "niveau").tuile(M.k === "generatrice" ? (EN ? "Oil" : "Pétrole") : alimentee(P, M) ? "§ax2" : "§7x1", M.k === "generatrice" ? (EN ? "burns it" : "elle en brûle") : (EN ? "power" : "courant"), "puissance").jauge(`${EN ? "§fCondition" : "§fÉtat"}  §7${Math.round((M.pv / PV) * 100)} %`, M.pv / PV); acts.push(ici, monter, ici, reparer);
  /** @type {(n: number, fait: () => void) => any} */
  const paye = (n, fait) => { if (!sous) { hud(p, EN ? "§6Your rank can't spend the country's money" : "§6Ton grade ne peut pas dépenser l'argent du pays", 50); return ici(); } if (banque(P) < n) { own(p, "etabli_erreur"); quiet(() => p.sendMessage(EN ? `§6[COUNTRY] §cThe country bank needs ${montant(n)}` : `§6[PAYS] §cIl faut ${montant(n)} dans la banque du pays`)); return ici(); } P.or = banque(P) - n; fait(); garderPays(); montrer(P, i); own(p, "etabli_ameliorer"); return ici(); };
  if (M.pv < PV) put(EN ? "§lRepair" : "§lRéparer", montant(prixReparer(M)), "gouverner", () => paye(prixReparer(M), () => { M.pv = PV; }));
  if (M.n < NIVEAUX) put(EN ? "§lUpgrade" : "§lAméliorer", `${montant(prixAmeliorer(M))}, ${EN ? "faster" : "plus rapide"}`, "ajouter", () => paye(prixAmeliorer(M), () => { M.n++; }));
  if (ok) { put(M.off ? (EN ? "Switch on" : "Allumer") : (EN ? "Switch off" : "Éteindre"), M.off ? (EN ? "it starts working again" : "elle se remet au travail") : (EN ? "to save the reserves" : "pour garder les réserves"), "usine", () => { if (M.off) delete M.off; else M.off = 1; garderPays(); montrer(P, i); own(p, "menu_ok"); return ici(); }); put(EN ? "Pick up" : "Ramasser", M.n > 1 ? (EN ? "§4its upgrades are lost" : "§4ses améliorations sont perdues") : (EN ? "back into your inventory" : "la remettre dans l'inventaire"), "sortir", () => { if (P.mx?.[i] !== M) return; if (M.s && S.objet) deposer(P, { t: S.objet, a: Math.min(64, M.s) }, 64, nomMachine(M.k)); delete P.mx[i]; garderPays(); retirer(cle(P, i)); liberer(M); giveItem(p, "arsenal:" + M.k, 1); own(p, "equiper"); return back?.(); }); }
  if (back) { f.button(EN ? "Back" : "Retour", "textures/ui/arrow_left"); acts.push(back); } const j = await ask(p, f); return j === undefined ? undefined : acts[j]?.();
}
world.afterEvents.entityLoad.subscribe(({ entity: e }) => { if (e.typeId.startsWith("arsenal:mach_")) system.runTimeout(() => quiet(() => { if (!e.isValid) return; const T = trouver(e), a = T && vues.get(T.id); if (!T || (a?.isValid && a.id !== e.id)) return e.remove(); live.add(e.id); vues.set(T.id, e); }), 7); });
