import { world, system } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { gens, quiet, fx, sound, own, hud, state, ask, shake, creative, norm, rnd, held, takeAmmo, countAmmo } from "./main.js";
import { bases, flat, icon, jammed, save as saveBases, top } from "./missiles.js";
import { friend } from "./radar.js";
import { arrete, chef, enGuerre, jeu, treve } from "./equipes.js";
import { fortEn, fortOf, neuf, pt, sauverForts, tousForts, vie } from "./forts.js";
import { fendre, perforant } from "./blindage.js";
import { signaler } from "./radar.js";
import { abimer } from "./forts.js";
import { percer, reparerEtage, resistance, saboter, secouer, tour } from "./etages.js";
import { PLANS } from "./plans.js";

// ===================== RÉACTEUR =====================
// Le cœur de chaque base. Les frappes en surface l'ébranlent, un sabotage dans sa salle lui fait très mal.
export const PV = 1000, ENERGIE = [{ n: "Équilibrée", d: "rien de particulier", i: "centre" }, { n: "Défense", d: "Gatling plus précises, chaque DCA guide un tir de plus", i: "dca" }, { n: "Radar", d: "voit plus loin et plus bas sur l'horizon", i: "radar" }, { n: "Réparation", d: "murs et réacteur réparés trois fois plus vite", i: "outil" }, { n: "Bouclier", d: "plus long, et prêt bien plus tôt", i: "emetteur" }];
/** Dégâts au réacteur d'un impact en surface, par type d'ogive */
const CHOC = { 1: 28, 2: 16, 3: 6, 4: 20, 5: 72, 6: 0, 7: 62, 8: 330, 9: 62, 10: 15, 11: 105, 12: 125, 13: 175, r: 5, orb: 150 };
/** @type {((F: any, n: number, qui: string | undefined, quoi: string) => void)[]} */
export const quandBlesse = [];
const pc = (F, x, y, z) => { const c = PLANS[F.t].co ?? [0, 0, 0]; return pt(F, x + c[0], y + c[1], z + c[2]); };
export const coeur = (F) => pc(F, 0, -15.2, -11);
/** Réglage d'énergie de la base d'une batterie : 0 à 4 */
export const energie = (b) => { const F = b.lot && fortOf(b); return F && F.hp > 0 ? F.en ?? 0 : 0; };
/** Impact d'un engin ; at : point touché */
export function frappe(m, at, type = m.v) {
  if (m.blank) return;
  const n = CHOC[type]; if (!n) return;
  for (const F of tousForts()) {
    if (!neuf(F) || !F.ok || F.d !== m.dim.id || (friend(F.o, m.oid) && (jeu.b || m.oid !== F.o))) continue; // un tir à soi, hors bataille, fait de vrais dégâts
    const R = PLANS[F.t].R, f = flat(at, F), k = f <= R ? 1 - (0.45 * f) / R : f < R + 6 ? 0.25 : 0;
    if (!k || at.y < F.y - 22 || at.y > F.y + 60) continue;
    const r = perforant(type, m) * Math.sqrt(Math.min(1.6, m.k ?? 1)); if (r) system.runTimeout(() => fendre(m.dim, at, r), 4);
    abimer(F); signaler(F, m);
    if (tour(F)) { percer(F, m, at, type, k); continue; } // douze étages : la charge descend jusqu'à celui qu'elle vise
    blesser(F, n * k * Math.min(1.6, m.k ?? 1) * (m.plane === "drone" ? 0.42 : 1) * ((F.era ?? 0) > 0 ? 0.7 : 1), m.oid, m.plane ? m.M.n : m.rocket ? "Roquette" : m.M?.n ?? "Bombe");
  }
}
/** Explosion quelconque : seule compte celle qui a lieu dans la salle du réacteur */
export function secousse(dim, pos, power, src) {
  for (const F of tousForts()) {
    if (!neuf(F) || !F.ok || F.d !== dim.id || flat(pos, F) > 26 || pos.y > F.y - (tour(F) ? 3 : 9) || pos.y < F.y + PLANS[F.t].bas - 2) continue;
    if (tour(F)) secouer(F, pos, power, src);
    const c = coeur(F), d = Math.hypot(pos.x - c.x, pos.y - c.y, pos.z - c.z);
    if (d < 7.5) blesser(F, verrou(F, power * power * 3.4 * (1 - d / 10), src), src?.id, "Sabotage");
  }
}
/** En bataille, le cœur se verrouille quand des explosifs lui ont pris la moitié de sa vie : il faut revenir, ou tenir deux minutes */
const RAID = 2400;
function verrou(F, n, src) {
  if (!jeu.b) return n; const L = vie(F), now = system.currentTick; if (!L) return n; const R = L.raid && now - L.raid.t < RAID ? L.raid : (L.raid = { t: now, n: 0 }), reste = PV / 2 - R.n, pris = Math.max(0, Math.min(n, reste)); R.n += pris;
  if (n >= reste && src?.typeId === "minecraft:player" && now > (R.dit ?? 0)) { R.dit = now + 60; hud(src, `§6§lRÉACTEUR VERROUILLÉ §r§7plus de dégâts par explosif pendant ${Math.ceil((RAID - now + R.t) / 20)} s`, 80); }
  return pris;
}
export function blesser(F, n, qui, quoi) {
  if (!(F.hp > 0) || n < 0.5 || treve() || (qui && friend(F.o, qui) && (jeu.b || qui !== F.o))) return;
  n *= jeu.b?.k ?? 1; // plus on est nombreux, plus les réacteurs tiennent
  const was = F.hp; F.hp = Math.max(0, F.hp - n); const L = vie(F); if (L) L.choc = ((L.choc ?? 0) + 1) % 16;
  for (const f of quandBlesse) quiet(() => f(F, was - F.hp, qui, quoi));
  const seuil = [750, 500, 250, 100].find((s) => was > s && F.hp <= s);
  for (const p of gens()) {
    if (p.dimension.id !== F.d || !friend(F.o, p.id)) continue;
    if (flat(p.location, F) < 40) shake(p, Math.min(1, 0.15 + n / 120), 0.5, "positional");
    if (seuil) { own(p, "alarme_combat", 0.7); hud(p, `§4§lRÉACTEUR À ${Math.round(F.hp / 10)} %§r §7- ${quoi.toLowerCase()}`, 70); } else if (n > 12) hud(p, `§cRéacteur touché : ${Math.round(F.hp / 10)} % §8(${quoi.toLowerCase()})`, 35);
  }
  if (F.hp <= 0 && !enGuerre()) panne(F);
  sauverForts();
}
function panne(F) {
  for (const p of gens()) if (friend(F.o, p.id)) quiet(() => p.sendMessage("§4[RÉACTEUR] §cArrêt d'urgence : toutes les batteries de la base sont coupées. Répare-le avec l'outil de réparation."));
  const dim = world.getDimension(F.d), c = coeur(F); sound(dim, "iem", c, 4, 0.6); fx(dim, "exp_flash", c, { taille: 2 });
}
export function soigner(F, n, max = PV) { if (F.hp >= max) return 0; const g = Math.min(n, max - F.hp), off = F.hp <= 0; F.hp += g; if (off) { for (const b of bases) if (b.lot === F.id) b.emp = 0; saveBases(); } sauverForts(); return g; }
/** Vie du réacteur : l'entité, son bourdonnement, la panne */
export function tenir(F, L, dim, now, prop, set) {
  const at = pc(F, 0, -17.94, -11), e = prop(F, L, dim, "coeur", "arsenal:reacteur", at);
  if (F.hp === undefined) { F.hp = PV; F.en ??= 0; F.cr ??= 60; }
  if (e) { set(L, "coeur", "theme", F.th); set(L, "coeur", "etat", F.hp <= 0 ? 3 : F.hp <= 250 ? 2 : F.hp <= 600 ? 1 : 0); set(L, "coeur", "choc", L.choc ?? 0); }
  if (now % 60 === 0 && F.hp > 0) sound(dim, "radar_tour", at, 0.9, F.hp <= 250 ? 0.8 : 0.5);
  if (F.hp > 0 && F.hp <= 250 && now % 30 === 0) { sound(dim, "klaxon", at, 1.6, 0.7); fx(dim, "purge", { ...at, y: at.y + 1 }, { direction: norm({ x: rnd(1), y: 0.3, z: rnd(1) }) }); }
  if (F.hp <= 600 && now % 14 === 0) fx(dim, "etincelles", { x: at.x + rnd(1.4), y: at.y + 1 + Math.random() * 4, z: at.z + rnd(1.4) }, { direction: { x: rnd(1), y: 0.6, z: rnd(1) } });
  if (F.hp <= 0 && !jeu.b && now % 100 === 0) { for (const b of bases) if (b.lot === F.id) b.emp = Date.now() + 8000; } // plus de courant
  if (F.hp > 0 && F.hp < 700 && now % 200 === 0 && F.en === 3) soigner(F, 4, 700);
}
export const jauge = (v, n = 20, on = "§a", off = "§8") => on + "|".repeat(Math.round(v * n)) + off + "|".repeat(n - Math.round(v * n));
export async function reacteurMenu(p, F, back) {
  const v = Math.max(0, F.hp ?? PV) / PV, f = new ActionFormData().title("Réacteur").body(`§7État : ${jauge(v, 30, v > 0.6 ? "§a" : v > 0.25 ? "§6" : "§c")} §f${Math.round(v * 100)} %\n§7Énergie : §f${ENERGIE[F.en ?? 0].n} §8- ${ENERGIE[F.en ?? 0].d}\n\n§7Les frappes en surface l'ébranlent. Une charge posée dans cette salle lui fait dix fois plus de mal : garde la porte et la gaine de ventilation.\n\n§7Réparer : §foutil de réparation§7 en main, utilise-le près du réacteur.`);
  ENERGIE.forEach((e, i) => f.button(`${(F.en ?? 0) === i ? "§2" : ""}${e.n}${(F.en ?? 0) === i ? " (actuelle)" : ""}\n§8${e.d}`, icon("arsenal:" + e.i)));
  f.button(back ? "Retour" : "Fermer", "textures/ui/arrow_left");
  const i = await ask(p, f);
  if (i === undefined) return;
  if (i < 5) { F.en = i; sauverForts(); own(p, "detonateur"); const dim = world.getDimension(F.d); sound(dim, "servo", coeur(F), 3, 0.6); const L = vie(F); if (L) L.choc = ((L.choc ?? 0) + 1) % 16; hud(p, `§aÉnergie : ${ENERGIE[i].n.toLowerCase()} §8- ${ENERGIE[i].d}`, 60); return; }
  return back?.();
}
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: r }) => {
  r.registerCustomComponent("arsenal:reacteur", { onPlayerInteract({ player: p, block }) {
    if (!p || system.currentTick < state(p).menu || held(p)?.typeId === OUTIL) return;
    const F = fortEn(block.dimension.id, block.location); if (!F) return;
    if (!chef(p, F.o) && !(creative(p) && !jeu.b)) { hud(p, "§cRéacteur ennemi §8- C4, roquettes, grenades : tout l'abîme", 50); return; }
    reacteurMenu(p, F).catch(() => { state(p).menu = 0; });
  } });
});

// ===================== OUTIL DE RÉPARATION =====================
export const OUTIL = "arsenal:outil";
/** Un coup d'outil par demi-seconde : réacteur, batteries abîmées ou détruites, murs, et portes ennemies */
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId !== OUTIL) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick;
  if (now < s.menu || now < (s.outil ?? 0)) return;
  s.outil = now + 9;
  const dim = p.dimension, eye = p.getHeadLocation(), v = p.getViewDirection(), hit = quiet(() => dim.getBlockFromRay(eye, v, { maxDistance: 5, includePassableBlocks: false })), at = hit ? { x: hit.block.location.x + hit.faceLocation.x, y: hit.block.location.y + hit.faceLocation.y, z: hit.block.location.z + hit.faceLocation.z } : { x: eye.x + v.x * 2, y: eye.y + v.y * 2, z: eye.z + v.z * 2 };
  const spark = () => { for (let i = 0; i < 3; i++) fx(dim, "etincelles", at, { direction: { x: -v.x + rnd(0.6), y: 0.5, z: -v.z + rnd(0.6) } }); sound(dim, "etabli_visser", at, 1.2, 1.1); };
  const F = fortEn(dim.id, p.location), mine = F && friend(F.o, p.id);
  if (F && !mine) { if (tour(F) && saboter(p, F, at, spark, now)) return; return pirater(p, F, at, spark, now); }
  if (F && tour(F) && F.hp > 0 && reparerEtage(p, F, spark)) return;
  if (F && neuf(F)) {
    const c = coeur(F);
    if (Math.hypot(c.x - p.location.x, c.z - p.location.z) < 4.2 && Math.abs(p.location.y - c.y + 2.8) < 3) {
      if (jeu.b?.subite) { hud(p, "§4Mort subite : le réacteur ne se répare plus", 40); own(p, "etabli_erreur", 0.6); return; }
      if (arrete(F)) { hud(p, "§4Réacteur à l'arrêt §7- il ne repartira que si vous détruisez l'antenne ennemie", 50); own(p, "etabli_erreur", 0.6); return; }
      const max = enGuerre() ? 700 : PV;
      if (F.hp >= max) { hud(p, enGuerre() ? "§6Impossible de réparer au-delà de 70 % pendant une bataille" : "§aRéacteur en parfait état", 30); own(p, "clic", 0.5); return; }
      if (enGuerre() && !creative(p) && countAmmo(p, "arsenal:piece") < 1) { hud(p, "§cIl faut des pièces d'arme pour réparer le réacteur", 40); own(p, "etabli_erreur", 0.6); return; }
      if (enGuerre() && !creative(p)) takeAmmo(p, "arsenal:piece", 1);
      soigner(F, F.en === 3 ? 9 : 5, max); spark(); hud(p, `§aRéacteur : ${Math.round(F.hp / 10)} %`, 20); return;
    }
  }
  const b = bases.filter((o) => o.d === dim.id && friend(o.o, p.id) && Math.hypot(top(o).x - p.location.x, top(o, 0).y - p.location.y, top(o).z - p.location.z) < 5).sort((a, c) => flat(a, p.location) - flat(c, p.location))[0];
  if (b && ((b.wear ?? 0) > 0 || jammed(b))) { b.wear = Math.max(0, (b.wear ?? 0) - 0.5); if (jammed(b)) b.emp = Math.max(0, (b.emp ?? 0) - 9000); saveBases(); spark(); hud(p, b.wear || jammed(b) ? `§6Réparation... §8${jammed(b) ? Math.ceil((b.emp - Date.now()) / 1000) + " s de brouillage" : `${b.wear} / 4 dégâts`}` : "§aBatterie remise en état", 20); return; }
  if (F) { F.vite = now + 60; spark(); hud(p, "§aMurs en réparation autour de toi", 20); const L = vie(F); if (L?.dead?.size && now % 3 === 0) for (const [i, t] of L.dead) { L.dead.set(i, t - 60); break; } return; }
  hud(p, "§7Outil de réparation : à utiliser dans une base ou près d'une batterie abîmée", 40);
});
/** Sur une porte ennemie : six secondes de piratage, bruyant, et elle s'ouvre douze secondes */
function pirater(p, F, at, spark, now) {
  const L = vie(F); if (!L) return;
  let k = PLANS[F.t].portes.findIndex(([x0, x1, y0, y1, z0, z1]) => { const c = pt(F, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return Math.abs(c.y - p.location.y - 1) < 3 && Math.hypot(c.x - p.location.x, c.z - p.location.z) < (tour(F) ? 2.7 : 4.4); });
  const T = PLANS[F.t].trappes.find((q) => q[3] < 0), e = T && pt(F, T[0], 1, T[1]);
  if (k < 0 && e && Math.abs(e.y - p.location.y) < 4 && flat(e, p.location) < 5) k = 99; // la trappe d'entrée, en surface
  if (k < 0) { hud(p, "§7Approche-toi d'une porte ou de la trappe d'entrée pour la pirater", 40); return; }
  const N = resistance(F, k), H = (L.hack ??= {}); const h = H[k] && now - H[k].t < 40 ? H[k] : (H[k] = { n: 0, t: now }); h.n++; h.t = now; spark(); sound(p.dimension, "radar_bip", at, 1.4, 1.2 + h.n * 0.05);
  hud(p, `§6Piratage ${jauge(Math.min(1, h.n / N), 12, "§6")}`, 20);
  if (h.n === 3) for (const o of gens()) if (friend(F.o, o.id)) { own(o, "alerte_critique", 0.6); hud(o, "§4§lINTRUSION §r§cune porte est en train d'être piratée", 70); }
  if (h.n >= N) { H[k] = undefined; (L.pirate ??= {})[k] = now + 240; own(p, "menu_ok"); hud(p, "§aPorte ouverte, douze secondes", 50); }
}
