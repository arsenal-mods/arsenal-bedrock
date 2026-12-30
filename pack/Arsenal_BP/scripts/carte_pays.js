import { EN } from "./langue.js";
import { EasingType, HudElement, HudVisibility, InputButton, ButtonState, InputPermissionCategory, MolangVariableMap, system, world } from "@minecraft/server";
import { gens, hud, live, opt, own, quiet, state } from "./main.js";
import { nomColore } from "./factions.js";
import { accesDe, consigner, garderPays, habitants, paysDe, peut, tousPays } from "./pays.js";
import { niveau } from "./niveau.js";
import { amisP, enGuerreP, lien } from "./diplomatie.js";
import { ceder, claims, claimsDe, voisin, enPartie, faible, MONDE, prendre, proprioCase, puissance, refusClaim, regles, rendre } from "./territoire.js";
import { RAISON } from "./frontieres.js";
import { assauts, crier } from "./assaut_pays.js";
import { tousForts } from "./forts.js";
import { absent, fermetures, occupe, veutSortir } from "./corps.js";
import { friend } from "./radar.js";
import { flying } from "./missiles.js";
import { gisement, nomGenre } from "./industrie.js";
import { banque, lireMontant, montant } from "./banque.js";
import { ask_, boutons } from "./factions_menu.js";
import { ModalFormData } from "./ecrans.js";
import { boucles, noter } from "./erreurs.js";
import { arreterVisite, avancer, couleurDe, enVisite, hauteurDe, TON, visiter, vu } from "./relief.js";
import { CARTE, LETTRES } from "./ecran_carte.js";
// ===================== CARTE DES PAYS =====================
// Une table posée très haut au-dessus du joueur et filmée par une caméra fixe. Le terrain, les frontières et les noms sont des particules
// que seul ce joueur voit. Il y a toujours une case choisie : on passe à sa voisine au clavier, au stick ou à la souris. Frapper la revendique ou la rend,
// sauter ouvre sa fiche avec tout ce qu'on peut y faire, sauter maintenu revendique en se déplaçant.
const boucle = boucles("carte");
const ECRAN = "arsenal:ecran_carte", D = 2.75, UP = 0.278, PORTE = 700;
const [GX, GY, GW, GH] = CARTE, PX = 0.75, COLS = GW / PX, ROWS = GH / PX; // 80 x 44 points
/** Unités de l'écran par chunk, selon l'échelle */
const PAS = [3, 1.5, 0.75];
const VIE = 6, TOUR = 100, GENS = 42; // secondes de vie d'un point, ticks entre deux passages, couches empilées
/** Couleurs des pays, dans l'ordre de TEINTES */
const RVB = [[88, 116, 186], [176, 70, 60], [88, 152, 84], [200, 174, 78], [176, 98, 152], [196, 122, 56], [84, 154, 160], [126, 86, 156]];
/** Jamais vu : une table nue */
const NU = [35, 36, 34], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
/** @type {Map<string, any>} */
const ouvertes = new Map();

export async function carteMenu(p, retour) {
  if (ouvertes.has(p.id)) return;
  const non = p.dimension.id !== MONDE ? (EN ? "§cThe map only covers the Overworld" : "§cLa carte ne couvre que le monde normal") : absent(p) || occupe(p) ? (EN ? "§cNot now" : "§cPas maintenant") : "";
  if (non) { own(p, "etabli_erreur"); hud(p, non, 60); return retour?.(); }
  const s = /** @type {any} */ (state(p)), dim = p.dimension, now = system.currentTick, l = p.location, roof = quiet(() => dim.getTopmostBlock({ x: Math.floor(l.x), z: Math.floor(l.z) })?.location.y) ?? l.y, max = quiet(() => dim.heightRange.max) ?? 320;
  const at = { x: Math.floor(l.x) + 0.5, y: Math.min(max - 5, Math.max(roof, l.y) + 18 + (ouvertes.size % 4) * 6), z: Math.floor(l.z) + 0.5 }, e = quiet(() => dim.spawnEntity(ECRAN, at));
  if (!e) { own(p, "etabli_erreur"); hud(p, EN ? "§cThe map cannot open here" : "§cLa carte ne peut pas s'ouvrir ici", 50); return; }
  live.add(e.id); quiet(() => e.setRotation({ x: 0, y: 0 }));
  const r = p.getRotation(), V = { p, id: p.id, dim, e, at, born: now, yaw: r.y, pitch: r.x, ax: 0, ay: 0, zoom: 0, cx: Math.floor(l.x) >> 4, cz: Math.floor(l.z) >> 4, s: [Math.floor(l.x) >> 4, Math.floor(l.z) >> 4], me: { ...l }, sent: {}, lum: 0.5 * clamp(opt(p, "carte") / 100, 0.4, 2), press: false, fiche: false, pause: false, vue: clamp(Number(quiet(() => p.getDynamicProperty("arsenal:vue"))) || 0, 0, 3), next: now + 8, main: quiet(() => p.selectedSlotIndex), gen: new Array(ROWS).fill(0), fait: new Array(ROWS).fill(-999), sale: new Set(), file: /** @type {number[]} */ ([]), attente: /** @type {number[][] | undefined} */ (undefined), marque: "", text: " " };
  ouvertes.set(p.id, V); s.console = V; s.menu = now + 100000; own(p, "zoom", 0.7);
  quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.02, blue: 0.03 }, fadeTime: { fadeInTime: 0.1, holdTime: 0.3, fadeOutTime: 0.35 } }));
  system.runTimeout(() => {
    if (ouvertes.get(p.id) !== V) return;
    quiet(() => p.camera.setCamera("minecraft:free", { location: { x: at.x, y: at.y - UP, z: at.z + D }, rotation: { x: 0, y: 180 } })); quiet(() => p.camera.setFov({ fov: 66 })); system.runTimeout(() => { if (ouvertes.get(p.id) === V) quiet(() => p.camera.setFov({ fov: 55, easeOptions: { easeTime: 0.45, easeType: EasingType.OutCubic } })); }, 3); // la carte se rapproche en s'ouvrant
    quiet(() => p.onScreenDisplay.setHudVisibility(HudVisibility.Hide, [HudElement.Crosshair, HudElement.Hotbar, HudElement.Health, HudElement.Armor, HudElement.Hunger, HudElement.ProgressBar, HudElement.AirBubbles, HudElement.HorseHealth, HudElement.PaperDoll, HudElement.StatusEffects]));
    quiet(() => { p.setDynamicProperty("arsenal:console", true); p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, false); }); redessiner(V);
  }, 3);
}
function fermer(p, why) {
  const V = ouvertes.get(p.id); if (!V) return; ouvertes.delete(p.id); if (!ouvertes.size) arreterVisite();
  quiet(() => { live.delete(V.e.id); V.e.remove(); }); if (!quiet(() => p.isValid)) return;
  const s = /** @type {any} */ (state(p)), now = system.currentTick; s.console = undefined; s.menu = now + 8; s.next = Math.max(s.next ?? 0, now + 10); s.zoom = -1; if (V.main !== undefined) quiet(() => { p.selectedSlotIndex = V.main; });
  quiet(() => p.camera.fade({ fadeColor: { red: 0.02, green: 0.02, blue: 0.03 }, fadeTime: { fadeInTime: 0.05, holdTime: 0.05, fadeOutTime: 0.3 } })); quiet(() => p.camera.clear()); quiet(() => p.camera.setFov()); quiet(() => p.onScreenDisplay.resetHudElementsVisibility());
  quiet(() => { p.inputPermissions.setPermissionCategory(InputPermissionCategory.LateralMovement, true); p.setDynamicProperty("arsenal:console", undefined); });
  own(p, "clic", 0.6); hud(p, why ?? " ", why ? 50 : 1);
}
const put = (V, k, v) => { if (V.sent[k] === v) return; V.sent[k] = v; quiet(() => V.e.setProperty("arsenal:" + k, v)); };

// ---------- de l'écran au monde
/** Chunk du coin nord-ouest de la carte */
const coin = (V) => ({ x: V.cx - Math.floor(GW / 2 / PAS[V.zoom]), z: V.cz - Math.floor(GH / 2 / PAS[V.zoom]) });
/** Position d'un bloc sur l'écran */
const place = (V, x, z) => { const c = coin(V), k = PAS[V.zoom]; return { x: GX + (x / 16 - c.x) * k, y: GY + GH - (z / 16 - c.z) * k }; };
const dedans = (q, m = 0) => q.x > GX + m && q.x < GX + GW - m && q.y > GY + m && q.y < GY + GH - m;
/** Plus de place devant : l'écran et la caméra changent d'endroit, tout repart à zéro */
function avancerEcran(V) {
  V.at = { ...V.at, x: V.at.x + (V.cote = -(V.cote ?? -8)) }; const at = V.at; V.gen.fill(0); quiet(() => V.e.teleport(at)); quiet(() => V.p.camera.setCamera("minecraft:free", { location: { x: at.x, y: at.y - UP, z: at.z + D }, rotation: { x: 0, y: 180 } })); redessiner(V);
}
function redessiner(V) { V.marque = ""; empreinte(V); for (let r = 0; r < ROWS; r++) V.sale.add(r); }

// ---------- dessin : une particule par trait de même couleur
function trait(V, nom, x, y, z, w, h, c, vie, i) {
  const m = new MolangVariableMap(); m.setFloat("variable.w", w / 32); m.setFloat("variable.h", h / 32); m.setFloat("variable.vie", vie); if (i !== undefined) m.setFloat("variable.i", i);
  m.setColorRGBA("variable.c", { red: c[0] / 255, green: c[1] / 255, blue: c[2] / 255, alpha: 1 }); V.p.spawnParticle(nom, { x: V.at.x + x / 16, y: V.at.y + y / 16, z: V.at.z + z / 16 }, m);
}
/** Une rangée refaite passe devant l'ancienne, qui vit encore quelques secondes */
const profondeur = (V, r) => 0.1 + V.gen[r] * 0.016;
/** Couleurs de la vue des relations : nous, amis, trêve, guerre, neutres */
const RELATIONS = [[78, 124, 190], [84, 150, 88], [196, 168, 74], [178, 62, 54], [138, 136, 128]];
const vif = (V, P) => { if (V.vue !== 2 || !V.moi) return RVB[P.c % 8]; const M = V.moi; return RELATIONS[P === M ? 0 : amisP(M.i, P.i) ? 1 : enGuerreP(M.i, P.i) ? 3 : lien(M.i, P.i)?.t === "treve" ? 2 : 4]; };
const EAU = [40, 56, 72], SOL = [112, 108, 96];
/** Un point du monde et ses voisins, même dans le chunk d'à côté : [couleur, hauteur], ou rien s'il n'a pas été vu */
function releve(cx, cz, i, j) { if (i < 0) { cx--; i = 3; } else if (i > 3) { cx++; i = 0; } if (j < 0) { cz--; j = 3; } else if (j > 3) { cz++; j = 0; } const t = vu(cx, cz); return t ? [couleurDe(t, i, j), hauteurDe(t, i, j)] : undefined; }
/** Couleur d'un point. Terrain : le sol ombré par la pente, l'eau claire au bord, teinté par le pays. Pays et relations : aplats sur un fond neutre */
function point(V, cx, cz, i, j, P, raye) {
  const lum = V.lum, t = releve(cx, cz, i, j); let c = NU, k = lum;
  if (t) {
    const n = releve(cx, cz, i, j - 1), o = releve(cx, cz, i - 1, j), eau = t[0] === 0;
    if (eau) { if ([n, o, releve(cx, cz, i + 1, j), releve(cx, cz, i, j + 1)].some((q) => q && q[0] !== 0)) k *= 1.22; else k *= 0.86; }
    else { const d = (n ? t[1] - n[1] : 0) + (o ? (t[1] - o[1]) * 0.6 : 0); k *= V.vue && V.vue < 3 ? (d > 6 ? 1.1 : d < -6 ? 0.88 : 1) : d > 6 ? 1.32 : d > 2.5 ? 1.18 : d > 1.2 ? 1.07 : d < -6 ? 0.62 : d < -2.5 ? 0.78 : d < -1.2 ? 0.92 : 1; }
    if (V.vue && V.vue < 3) c = (eau ? EAU : SOL).map((v) => Math.min(255, v * (P ? lum : k))); else { const b = TON[t[0]] ?? NU, g = b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11; c = b.map((v) => Math.min(255, (g + (v - g) * 0.7) * k)); }
  }
  if (P) { const q = vif(V, P), f = V.vue && V.vue < 3 ? (t?.[0] === 0 ? 0.55 : 0.74) : 0.36, e = V.vue && V.vue < 3 ? lum * 1.7 : Math.min(1.3, lum * 1.7); c = c.map((v, n) => v * (1 - f) + q[n] * f * e); if (raye) c = c.map((v) => v * 0.7); }
  return c;
}
function rangee(V, r) {
  const c = coin(V), k = PAS[V.zoom], parPoint = PX / k, y = GY + GH - (r + 0.5) * PX, zc = c.z + (r + 0.5) * parPoint, cz = Math.floor(zc), j = Math.floor((zc - cz) * 4), z = profondeur(V, r); let deb = 0, col, cle = -1;
  const vide = (fin) => { if (cle >= 0) trait(V, "arsenal:carte_case", GX + ((deb + fin) / 2) * PX, y, z, (fin - deb) * PX + 0.02, PX + 0.02, col, VIE); };
  const proprios = [];
  for (let n = 0; n < COLS; n++) {
    const xc = c.x + (n + 0.5) * parPoint, cx = Math.floor(xc), P = proprioCase(cx, cz), q = point(V, cx, cz, Math.floor((xc - cx) * 4), j, P, P && r % 3 === 0 && V.mous?.has(P.i)), s = (q[0] >> 3) * 1024 + (q[1] >> 3) * 32 + (q[2] >> 3); proprios.push([cx, P]);
    if (s !== cle) { vide(n); deb = n; cle = s; col = q; }
  }
  vide(COLS);
  // frontières : un trait vif sur le bord intérieur du pays
  const e = V.zoom === 2 ? 0.14 : 0.2, haut = Math.floor(zc - parPoint) !== cz, bas = Math.floor(zc + parPoint) !== cz;
  for (const [actif, dz, dy] of /** @type {[boolean, number, number][]} */ ([[haut, -1, PX / 2 - e / 2], [bas, 1, e / 2 - PX / 2]])) {
    if (!actif) continue; let d0 = -1, Pd; const clore = (n) => { if (d0 >= 0) trait(V, "arsenal:carte_case", GX + ((d0 + n) / 2) * PX, y + dy, z + 0.007, (n - d0) * PX, e, vif(V, Pd), VIE); d0 = -1; };
    for (let n = 0; n < COLS; n++) { const [cx, P] = proprios[n], b = P && proprioCase(cx, cz + dz) !== P; if (!b || P !== Pd) clore(n); if (b && d0 < 0) { d0 = n; Pd = P; } } clore(COLS);
  }
  for (let n = 0; n <= COLS; n++) { const g = proprios[n - 1]?.[1], d = proprios[n]?.[1]; if (g === d || (n && n < COLS && proprios[n - 1][0] === proprios[n][0])) continue; if (g && n < COLS) trait(V, "arsenal:carte_case", GX + n * PX - e / 2, y, z + 0.007, e, PX + 0.02, vif(V, g), VIE); if (d && n) trait(V, "arsenal:carte_case", GX + n * PX + e / 2, y, z + 0.007, e, PX + 0.02, vif(V, d), VIE); }
}
const icone = (V, x, y, i, t, c = [255, 255, 255], z = 0.82, vie = 0.7) => trait(V, "arsenal:carte_icone", x, y, z, t, t, c, vie, i);
const brut = (/** @type {string} */ t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Noms des pays au milieu de leurs terres, bases, capitales, joueurs, assauts */
function reperes(V, now) {
  const p = V.p, M = paysDe(V.id);
  for (const P of tousPays()) {
    const l = claimsDe(P.i).map((s) => s.split(",").map(Number)).filter(([x, z]) => dedans(place(V, x * 16 + 8, z * 16 + 8), 0.5)); if (!l.length) continue;
    const mx = l.reduce((s, q) => s + q[0], 0) / l.length, mz = l.reduce((s, q) => s + q[1], 0) / l.length, nom = brut(P.n), t = clamp((Math.sqrt(l.length) * PAS[V.zoom] * 1.5) / Math.max(4, nom.length), 1.25, 2.3), av = t * 0.75, large = av * nom.length; if (V.zoom === 2 && l.length < 3 && P !== M) continue; // de loin, les tout petits pays n'écrivent pas leur nom
    const q = place(V, mx * 16 + 8, mz * 16 + 8), x0 = clamp(q.x, GX + large / 2 + 0.3, GX + GW - large / 2 - 0.3) - large / 2 + av / 2, y = clamp(q.y, GY + 1, GY + GH - 1);
    // le nom se déplace quand le pays change : on laisse l'ancien s'effacer avant d'écrire le nouveau, sinon les deux se superposent
    const lieu = [nom, x0, y, t].join(), N = (V.noms ??= new Map()), vieux = N.get(P.i); N.set(P.i, lieu); if (vieux !== undefined && vieux !== lieu) continue;
    [...nom].forEach((ch, n) => { const k = LETTRES.indexOf(ch); if (k >= 0) icone(V, x0 + n * av, y, 13 + k, t, [222, 220, 210]); });
    if (P.ca) { const c = place(V, P.ca.x, P.ca.z); if (dedans(c, 0.6)) icone(V, c.x, c.y, 10, 1.3, [206, 204, 194]); }
  }
  for (const F of tousForts()) if (F.d === MONDE && !F.eqc && friend(F.o, V.id)) { const q = place(V, F.x, F.z); if (dedans(q, 0.6)) icone(V, q.x, q.y, 9, 1.2, [206, 204, 194]); }
  if (M) for (const o of gens()) if (o.id !== V.id && o.dimension.id === MONDE && paysDe(o.id) === M) { const q = place(V, o.location.x, o.location.z); if (dedans(q, 0.4)) icone(V, q.x, q.y, 12, 1.2, RVB[M.c % 8]); }
  for (const A of assauts()) if (A.z && M && (A.a === M.i || A.b === M.i)) { const q = place(V, A.z.x, A.z.z); if (dedans(q, 0.8)) icone(V, q.x, q.y, 11, now % 16 ? 1.5 : 1.95, [204, 76, 58], 0.85, 0.42); }
  const q = place(V, p.location.x, p.location.z); if (dedans(q, 0.5)) icone(V, q.x, q.y, 1 + (((Math.round((V.cap ?? 180) / 45) + 4) % 8) + 8) % 8, 1.35, [226, 224, 214], 0.86);
}
/** Gisements des chunks déjà vus ; un puits en service est plus grand */
function ressources(V) {
  if (V.zoom === 2) return; const c = coin(V), k = PAS[V.zoom]; for (let z = 0; z < GH / k; z++) for (let x = 0; x < GW / k; x++) { const g = gisement(c.x + x, c.z + z); if (g < 0 || !vu(c.x + x, c.z + z)) continue; const q = place(V, (c.x + x) * 16 + 8, (c.z + z) * 16 + 8), U = proprioCase(c.x + x, c.z + z)?.us?.[c.x + x + "," + (c.z + z)]; icone(V, q.x, q.y, 76 + g, Math.min(k * 0.8, U ? 2.2 : 1.7), U ? [240, 238, 228] : [[196, 176, 120], [170, 178, 186], [150, 200, 214]][g]); }
}
/** Ce qui change une image : claims et couleurs des pays */
const empreinte = (V) => { V.moi = paysDe(V.id); V.mous = new Set(tousPays().filter(faible).map((P) => P.i)); return tousPays().map((P) => `${P.i}:${V.vue ? vif(V, P).join() : P.c}:${V.mous.has(P.i) ? 1 : 0}:${claimsDe(P.i).join(" ")}`).join("|"); };

// ---------- ce qui bouge
/** Un cadre qui s'élargit et s'éteint sur une case : elle vient de changer de mains */
function onde(V, cx, cz, c, attente = 0) {
  const marque = V.cx + "," + V.cz + "," + V.zoom; for (let k = 0; k < 6; k++) system.runTimeout(() => {
    if (ouvertes.get(V.id) !== V || !V.p.isValid || V.cx + "," + V.cz + "," + V.zoom !== marque) return; const q = place(V, cx * 16 + 8, cz * 16 + 8), t = PAS[V.zoom] * (0.35 + k * 0.17), e = 0.3 - k * 0.035, f = 1.5 - k * 0.2, col = c.map((v) => Math.min(255, v * f)); if (!dedans(q, t / 2 + 0.2)) return;
    quiet(() => { for (const s of [-1, 1]) { trait(V, "arsenal:carte_case", q.x, q.y + (s * t) / 2, 0.8, t + e, e, col, 0.11); trait(V, "arsenal:carte_case", q.x + (s * t) / 2, q.y, 0.8, e, t, col, 0.11); } });
  }, attente + k * 2 + 1);
}
/** Compare les terres à la dernière image : seules les rangées touchées se refont, et chaque case prise s'anime, de proche en proche */
function changements(V) {
  const avant = V.terres, neuf = new Map(), l = []; for (const P of tousPays()) for (const s of claimsDe(P.i)) neuf.set(s, P); V.terres = neuf; if (!avant) return;
  for (const [s, P] of neuf) if (avant.get(s) !== P) l.push([s, vif(V, P)]); for (const s of avant.keys()) if (!neuf.has(s)) l.push([s, [150, 148, 138]]);
  const q = l.map(([s, c]) => { const [x, z] = s.split(",").map(Number); return { x, z, c, d: Math.hypot(x - V.s[0], z - V.s[1]) }; }).sort((a, b) => a.d - b.d); for (const [n, o] of q.slice(0, 30).entries()) onde(V, o.x, o.z, o.c, Math.min(24, n)); return q;
}
/** Les missiles de notre camp en vol : leur route, leur position et leur cible */
function missiles(V, now) {
  for (const m of flying) {
    if (!m.to || m.obus || m.rocket || m.fpv || m.cam || m.phase === "crash" || m.dim?.id !== MONDE || !(m.oid === V.id || friend(m.oid, V.id))) continue;
    const q = place(V, m.pos.x, m.pos.z), c = place(V, m.to.x, m.to.z), T = (V.routes ??= new Map()), d = T.get(m) ?? { x: m.pos.x, z: m.pos.z, a: 0 }; T.set(m, d);
    if (dedans(c, 0.9)) icone(V, c.x, c.y, 11, 1.25 + 0.25 * Math.sin(now * 0.4), [206, 84, 62], 0.84, 0.25);
    const dx = m.pos.x - d.x, dz = m.pos.z - d.z; if (Math.hypot(dx, dz) * PAS[V.zoom] > 6) { d.a = Math.round((Math.atan2(dx, -dz) * 4) / Math.PI); d.x = m.pos.x; d.z = m.pos.z; if (dedans(q, 0.3)) trait(V, "arsenal:carte_case", q.x, q.y, 0.805, 0.22, 0.22, [214, 132, 70], 3.5); }
    if (dedans(q, 0.6)) icone(V, q.x, q.y, 1 + ((d.a % 8) + 8) % 8, 1.2, [236, 156, 84], 0.87, 0.25);
  }
  if (V.routes) for (const m of V.routes.keys()) if (!flying.includes(m)) { V.routes.delete(m); if (m.phase !== "crash") onde(V, Math.floor(m.to.x) >> 4, Math.floor(m.to.z) >> 4, [222, 120, 60]); }
}

/** Quadrillage des chunks ; à la plus petite échelle il gênerait */
function grille(V) { const k = PAS[V.zoom]; if (V.zoom === 2) return; for (let x = k; x < GW; x += k) trait(V, "arsenal:carte_case", GX + x, GY + GH / 2, 0.79, 0.045, GH, [22, 23, 21], 0.95); for (let y = k; y < GH; y += k) trait(V, "arsenal:carte_case", GX + GW / 2, GY + GH - y, 0.79, GW, 0.045, [22, 23, 21], 0.95); }

// ---------- choisir une case
function aller(V, dx, dz) {
  if (!dx && !dz) return; V.s = [V.s[0] + dx, V.s[1] + dz]; V.confirme = undefined; own(V.p, "clic", 0.25, 1.3);
  const c = coin(V), k = PAS[V.zoom], l = GW / k, h = GH / k, m = V.zoom ? 3 : 2, x = V.s[0] - c.x, z = V.s[1] - c.z; let vx = 0, vz = 0;
  if (x < m) vx = -Math.floor(l * 0.4); else if (x >= l - m) vx = Math.floor(l * 0.4); if (z < m) vz = -Math.floor(h * 0.4); else if (z >= h - m) vz = Math.floor(h * 0.4);
  if (vx || vz) { V.cx += vx; V.cz += vz; redessiner(V); } // au bord, la carte défile d'un coup
  if (V.saut !== undefined) { if (!V.peint) { V.peint = true; const l = V.s; V.s = [l[0] - dx, l[1] - dz]; agir(V, true); V.s = l; } agir(V, true); }
}
function deplacer(V, now) {
  // clavier ou stick gauche : une case par appui, puis elle file si l'on maintient. À gauche, l'axe est positif
  const a = quiet(() => V.p.inputInfo.getMovementVector()) ?? { x: 0, y: 0 }, kx = a.x > 0.5 ? -1 : a.x < -0.5 ? 1 : 0, kz = a.y > 0.5 ? -1 : a.y < -0.5 ? 1 : 0, cle = kx + "," + kz;
  if (cle !== V.touche) { V.touche = cle; V.depuis = now; if (kx || kz) aller(V, kx, kz); } else if ((kx || kz) && now - V.depuis > 6 && (now - V.depuis) % 2 === 0) aller(V, kx, kz);
  // souris ou stick droit : le regard s'accumule, et chaque cran passe à la case voisine ; une main qui tremble ne bouge rien
  const r = V.p.getRotation(), dx = wrap(r.y - V.yaw), dy = r.x - V.pitch; V.yaw = r.y; V.pitch = r.x;
  if (Math.abs(r.x) > 60) { V.pitch = 0; quiet(() => V.p.teleport(V.p.location, { rotation: { x: 0, y: r.y } })); }
  if (Math.hypot(dx, dy) < 0.15) { if (now - V.vu > 6) V.ax = V.ay = 0; return; } V.vu = now;
  const droit = Math.abs(dx) > 2 * Math.abs(dy) ? [1, 0.3] : Math.abs(dy) > 2 * Math.abs(dx) ? [0.3, 1] : [1, 1], cran = [5, 3.2, 2][V.zoom] / Math.max(0.3, opt(V.p, "souris") / 100); V.ax += dx * droit[0]; V.ay += dy * droit[1];
  const nx = Math.trunc(V.ax / cran), nz = Math.trunc(V.ay / cran); V.ax -= nx * cran; V.ay -= nz * cran; aller(V, nx, nz);
}
const dire = (V, t, k = 50) => { V.note = [t, system.currentTick + k]; };
function zoomer(V, d) { const z = clamp(V.zoom + d, 0, 2); if (z === V.zoom) return; V.cx = V.s[0]; V.cz = V.s[1]; V.zoom = z; own(V.p, "zoom", 0.5); redessiner(V); }
/** Branchés par pays_menu.js, qui importe déjà ce module */
export const vers = /** @type {Record<string, (...a: any[]) => any>} */ ({ pays: async () => {}, diplomatie: async () => {}, resume: async () => {}, acces: async () => {}, voyager: () => {} });
/** Ce que ferait un clic sur la case choisie : [genre, texte] ; genre 0 rien, 1 possible, 2 refusé */
function choix(V) {
  const P = paysDe(V.id), [x, z] = V.s, Q = proprioCase(x, z);
  if (!P) return [0, EN ? "§fAttack§7: found your country   §fJump§7: details" : "§fFrapper§7 : fonder ton pays   §fSauter§7 : sa fiche"];
  if (!peut(P, V.id, "claim")) return [0, EN ? "§7Your rank cannot claim   §fJump§7: details" : "§7Ton grade ne revendique pas   §fSauter§7 : sa fiche"];
  if (Q === P) return [0, V.confirme ? (EN ? "§6Attack again to give it up" : "§6Frappe encore pour la rendre") : (EN ? "§fAttack§7: give it up   §fJump§7: details" : "§fFrapper§7 : la rendre   §fSauter§7 : sa fiche")];
  const non = refusClaim(P, x, z); return non ? [2, "§c" + RAISON(non).replace(/^./, (k) => k.toUpperCase()) + (EN ? "   §fJump§7: details" : "   §fSauter§7 : sa fiche")] : [1, EN ? "§fAttack§7: claim it   §fJump§7: details" : "§fFrapper§7 : la revendiquer   §fSauter§7 : sa fiche"];
}
function agir(V, prendreSeul = false) {
  const p = V.p, P = paysDe(V.id), [x, z] = V.s; if (!P) { if (prendreSeul) return; fermer(p); system.runTimeout(() => { if (p.isValid) vers.pays(p).catch(() => { state(p).menu = 0; }); }, 10); return; }
  if (!peut(P, V.id, "claim")) { if (!prendreSeul) own(p, "etabli_erreur", 0.5); return; } const Q = proprioCase(x, z);
  if (Q === P) { if (prendreSeul) return; if (!V.confirme) { V.confirme = true; return; } V.confirme = undefined; if (rendre(P, x, z)) own(p, "menu_ok", 0.7); return; }
  const non = prendre(P, x, z); if (non) { if (!prendreSeul) own(p, "etabli_erreur", 0.5); return; }
  own(p, "menu_ok", 0.7); if (Q) crier([P.i, Q.i], nomColore(P) + (EN ? `§f takes land from ${nomColore(Q)}§f at x ${x * 16}, z ${z * 16}` : `§f prend une terre à ${nomColore(Q)}§f en x ${x * 16}, z ${z * 16}`));
}
// ---------- la fiche d'une case
const VUES = () => (EN ? ["terrain", "countries", "relations", "resources"] : ["terrain", "pays", "relations", "ressources"]);
/** Ouvre un menu par-dessus la carte ; elle attend, puis reprend où elle en était */
async function ouvrirFiche(V) {
  if (V.pause) return; V.pause = true; V.peint = false; V.confirme = undefined; own(V.p, "clic");
  try { await ficheCase(V); } catch (e) { noter(e); } if (ouvertes.get(V.id) !== V || !V.p.isValid) return;
  const s = /** @type {any} */ (state(V.p)), r = V.p.getRotation(); s.menu = system.currentTick + 100000; V.pause = V.press = V.fiche = false; V.saut = V.touche = undefined; V.yaw = r.y; V.pitch = r.x; V.ax = V.ay = 0; V.next = system.currentTick + 6;
}
/** Revendique un carré autour de la case, en partant de ce qui touche déjà le territoire */
function carre(V, n) {
  const P = paysDe(V.id), [x, z] = V.s, l = []; if (!P || !peut(P, V.id, "claim")) return; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) l.push([x + a, z + b]); l.sort((u, v) => Math.hypot(u[0] - x, u[1] - z) - Math.hypot(v[0] - x, v[1] - z));
  let pris = 0, raison = "", encore = true; while (encore) { encore = false; for (let k = l.length - 1; k >= 0; k--) { const Q = proprioCase(l[k][0], l[k][1]); if (Q) { l.splice(k, 1); continue; } const non = prendre(P, l[k][0], l[k][1]); if (non) { if (non !== "loin" || !raison) raison = non; continue; } pris++; encore = true; l.splice(k, 1); } if (raison === "puissance") break; }
  if (pris) own(V.p, "menu_ok", 0.7); else own(V.p, "etabli_erreur", 0.5); dire(V, (pris ? (EN ? `§a${pris} claims added` : `§a${pris} claims ajoutés`) : (EN ? "§cNothing claimed" : "§cRien de revendiqué")) + (l.length && raison ? ` §7(${RAISON(raison)})` : ""), 70);
}
function montrer(V, x, z) { V.s = [x, z]; V.cx = x; V.cz = z; V.confirme = undefined; redessiner(V); }
/** La terre d'un pays la plus proche de son milieu */
function coeur(P) { const l = claimsDe(P.i).map((s) => s.split(",").map(Number)); if (!l.length) return undefined; const x = l.reduce((s, q) => s + q[0], 0) / l.length, z = l.reduce((s, q) => s + q[1], 0) / l.length; return l.sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0]; }
async function ficheCase(V) {
  const p = V.p, P = paysDe(V.id), [x, z] = V.s, Q = proprioCase(x, z), l = [], ici = () => ficheCase(V), A = Q && accesDe(Q, x + "," + z), non = P && Q !== P ? refusClaim(P, x, z) : "", ok = !!P && peut(P, V.id, "claim");
  const gi = vu(x, z) ? gisement(x, z) : -1, vente = Q?.vt?.[x + "," + z]; const en = Q ? habitants(Q) : [], ligne = gens().filter((q) => en.some((o) => o.id === q.id)).length, r = P && Q && P !== Q ? lien(P.i, Q.i)?.t : undefined, dist = Math.round(Math.hypot(x * 16 + 8 - p.location.x, z * 16 + 8 - p.location.z));
  const corps = (Q ? (Q.de ? `§o§7${Q.de}§r\n` : "") + (EN ? `§7Level §f${niveau(Q)}§7, claims §f${claims(Q.i)}§7, power §f${regles.illim ? "unlimited" : Math.floor(puissance(Q))}\n§7Members online §f${ligne}/${en.length}` : `§7Niveau §f${niveau(Q)}§7, claims §f${claims(Q.i)}§7, puissance §f${regles.illim ? "illimitée" : Math.floor(puissance(Q))}\n§7Membres en ligne §f${ligne}/${en.length}`) + (Q === P ? "" : r ? "\n" + { allie: EN ? "§aAllied with you" : "§aAllié avec vous", colonie: EN ? "§aBound to you by a colony" : "§aLié à vous par une colonie", treve: EN ? "§eIn truce with you" : "§eEn trêve avec vous", guerre: EN ? "§cAt war with you" : "§cEn guerre avec vous" }[r] : P ? (EN ? "\n§7Neutral" : "\n§7Neutre") : "") + (faible(Q) ? (EN ? "\n§6Weakened: its borders can be taken" : "\n§6Affaibli : ses bords peuvent être pris") : "") + (A ? (EN ? "\n§bSpecial access on this square" : "\n§bAccès particulier sur cette case") : "") : (EN ? "§7Nobody owns this land." : "§7Cette terre n'est à personne."))
    + (gi >= 0 ? (EN ? `\n§6${nomGenre(gi)} deposit` : `\n§6Gisement de ${nomGenre(gi)}`) + (Q?.us?.[x + "," + z] ? (EN ? "§7, tapped" : "§7, exploité") : "") : "") + (vente ? (EN ? `\n§eFor sale: ${montant(vente)}` : `\n§eÀ vendre : ${montant(vente)}`) : "") + `\n\n§8x ${x * 16}  z ${z * 16}, ${EN ? `${dist} blocks from you` : `à ${dist} blocs de toi`}` + (ok && non ? "\n§c" + RAISON(non).replace(/^./, (k) => k.toUpperCase()) : "");
  if (!P) l.push([EN ? "§lFound or join a country" : "§lFonder ou rejoindre un pays", "", () => { fermer(p); return vers.pays(p); }]);
  if (ok && Q !== P) { if (!non) l.push([EN ? "§l§2Claim this square" : "§l§2Revendiquer cette case", "", () => agir(V)]); if (!Q) l.push([EN ? "§2Claim 3 x 3" : "§2Revendiquer 3 x 3", EN ? "what is free around" : "ce qui est libre autour", () => carre(V, 1)], [EN ? "§2Claim 5 x 5" : "§2Revendiquer 5 x 5", "", () => carre(V, 2)]); }
  if (P && Q && Q !== P && vente && peut(P, V.id, "banque")) l.push([EN ? "§l§eBuy this land" : "§l§eAcheter cette terre", montant(vente) + (EN ? ", from the country bank" : ", avec la banque du pays"), () => {
    if (Q.vt?.[x + "," + z] !== vente || proprioCase(x, z) !== Q || !peut(P, V.id, "banque")) return ici(); const bas = banque(P) < vente, loin = claims(P.i) && !voisin(P, x, z), pu = !regles.illim && claims(P.i) + 1 > puissance(P);
    if (bas || loin || pu) { own(p, "etabli_erreur"); dire(V, "§c" + (bas ? (EN ? "The country bank can't pay" : "La banque du pays n'a pas de quoi payer") : RAISON(loin ? "loin" : "puissance").replace(/^./, (k) => k.toUpperCase())), 70); return; }
    P.or = banque(P) - vente; Q.or = banque(Q) + vente; delete Q.vt[x + "," + z]; ceder(Q, P, x, z); consigner(Q, "cede", P.n, x * 16, z * 16, vente); consigner(P, "achete", Q.n, x * 16, z * 16, vente); own(p, "menu_ok"); crier([P.i, Q.i], nomColore(P) + (EN ? `§f buys land from ${nomColore(Q)}§f for §e${montant(vente)}` : `§f achète une terre à ${nomColore(Q)}§f pour §e${montant(vente)}`)); }]);
  if (P && Q === P && gi >= 0) l.push([EN ? "§lDeposit and well" : "§lGisement et puits", nomGenre(gi), () => vers.puits(p, P, x, z, ici)]);
  if (P && Q === P && peut(P, V.id, "banque") && ok) l.push([vente ? (EN ? "Withdraw from sale" : "Retirer de la vente") : (EN ? "Sell this land" : "Vendre cette terre"), vente ? montant(vente) : (EN ? "to a neighbouring country" : "à un pays voisin"), async () => { if (vente) { delete P.vt[x + "," + z]; garderPays(); return ici(); } const f = await ask_(p, new ModalFormData().title(EN ? "Sell this land" : "Vendre cette terre").textField(EN ? "Price" : "Prix", "500").submitButton(EN ? "Put up for sale" : "Mettre en vente")), n = lireMontant(f?.formValues?.[0]); if (n && proprioCase(x, z) === P) { (P.vt ??= {})[x + "," + z] = n; garderPays(); own(p, "menu_ok"); } return ici(); }]);
  if (P && Q === P) { if (peut(P, V.id, "acces")) l.push([EN ? "§lAccess to this square" : "§lAccès à cette case", EN ? "let a player or a country build here" : "laisser un joueur ou un pays construire ici", () => vers.acces(p, P, x, z, ici)]); if (ok) l.push([EN ? "§cGive this square up" : "§cRendre cette case", "", () => { if (rendre(P, x, z)) own(p, "menu_ok", 0.7); }], [EN ? "§2Extend around, 5 x 5" : "§2Agrandir autour, 5 x 5", "", () => carre(V, 2)]); }
  if (Q && Q !== P) l.push([EN ? "§lCountry sheet" : "§lFiche du pays", P ? (EN ? "treaty, war, assault" : "traité, guerre, assaut") : "", () => (P ? vers.diplomatie(p, P, Q, ici) : vers.resume(p, Q, ici))]);
  l.push([EN ? "View" : "Vue", (EN ? "now: " : "en ce moment : ") + VUES()[V.vue], () => boutons(p, EN ? "View" : "Vue", "", VUES().map((n, k) => [k === V.vue ? "§2" + n : n, [EN ? "the land and its relief" : "le sol et son relief", EN ? "one flat colour each" : "un aplat par pays", EN ? "blue: you, green: friends, yellow: truce, red: war" : "bleu : vous, vert : amis, jaune : trêve, rouge : guerre", EN ? "deposits seen so far" : "les gisements des zones déjà vues"][k], () => { V.vue = k; quiet(() => p.setDynamicProperty("arsenal:vue", k)); V.moi = P; redessiner(V); }]), ici)]);
  const pays = tousPays().filter((R) => claims(R.i)); if (pays.length) l.push([EN ? "Find a country" : "Trouver un pays", "", () => boutons(p, EN ? "Find a country" : "Trouver un pays", "", pays.map((R) => [nomColore(R), `${claims(R.i)} claims`, () => { const c = coeur(R); if (c) montrer(V, c[0], c[1]); }]), ici)]);
  l.push([EN ? "Where I am" : "Là où je suis", "", () => montrer(V, Math.floor(p.location.x) >> 4, Math.floor(p.location.z) >> 4)]);
  if (P?.ca) l.push([EN ? "Go to the capital" : "Aller à la capitale", EN ? "stay still for 5 seconds" : "5 secondes sans bouger", () => { fermer(p); system.runTimeout(() => { if (p.isValid) vers.voyager(p, P, P.ca); }, 6); }]);
  return boutons(p, Q ? nomColore(Q) : (EN ? "Free land" : "Terre libre"), corps, l, undefined);
}
function legende(V, now, C) {
  if (V.note && now < V.note[1]) return V.note[0]; const P = paysDe(V.id), [x, z] = V.s, Q = proprioCase(x, z), t = P && Q && P !== Q ? lien(P.i, Q.i)?.t : undefined;
  const rel = !P || !Q || P === Q ? "" : enGuerreP(P.i, Q.i) ? (EN ? " §c(at war)" : " §c(en guerre)") : amisP(P.i, Q.i) ? (EN ? " §7(friendly)" : " §7(ami)") : t === "treve" ? (EN ? " §7(truce)" : " §7(trêve)") : "";
  const pui = P ? `   §8${EN ? "claims" : "claims"} §7${claims(P.i)}/${regles.illim ? "∞" : Math.floor(puissance(P))}` : "", aide = now - V.born < 160 ? (EN ? "§7move: choose   attack: claim   jump: details   wheel: zoom   sneak: leave" : "§7bouger : choisir   frapper : revendiquer   sauter : fiche   molette : zoom   accroupi : quitter") : C[1];
  return `${Q ? nomColore(Q) + rel + (Q !== P && faible(Q) ? (EN ? " §6weakened" : " §6affaibli") : "") : (EN ? "§fFree land" : "§fTerre libre")}   §8x ${x * 16}  z ${z * 16}${pui}\n${aide}`;
}
/** Un carré jamais vu près du centre : on va le relever, dans la vue de près et pas trop loin du joueur */
function chercher(V) {
  if (V.zoom || enVisite()) return; if (!V.attente) { const l = []; for (let x = -10; x < 10; x += 5) for (let z = -5; z < 6; z += 5) l.push([V.cx + x, V.cz + z]); V.attente = l.sort((a, b) => Math.hypot(a[0] + 2 - V.cx, a[1] + 2 - V.cz) - Math.hypot(b[0] + 2 - V.cx, b[1] + 2 - V.cz)); V.de = [V.cx, V.cz]; }
  if (V.de[0] !== V.cx || V.de[1] !== V.cz) { V.attente = undefined; return; }
  while (V.attente.length) { const [x, z] = V.attente[0]; let manque = false; for (let i = 0; i < 25 && !manque; i++) manque = !vu(x + (i % 5), z + Math.floor(i / 5)); if (manque && Math.hypot(x * 16 - V.me.x, z * 16 - V.me.z) < PORTE) { if (visiter(x, z)) V.attente.shift(); return; } V.attente.shift(); }
}
/** Un chunk vient d'être relevé : seules ses rangées sont à refaire */
function rangees(V, z0, z1) { const k = PAS[V.zoom], c = coin(V), l = []; for (let r = Math.max(0, Math.floor(((z0 - c.z) * k) / PX)); r <= Math.min(ROWS - 1, Math.ceil(((z1 + 1 - c.z) * k) / PX)); r++) l.push(r); return l; }
function toucher(V, z) { for (const r of rangees(V, z, z)) (V.vus ??= new Set()).add(r); }

function pas(V, now) {
  const p = V.p; if (!p.isValid || p.dimension.id !== MONDE || enPartie(V.id) || (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 1) <= 0) return fermer(p); if (!V.e.isValid) return fermer(p);
  if (now - V.born < 6) { const r = p.getRotation(); V.yaw = r.y; V.pitch = r.x; V.cap = r.y; V.vu = now; } else if (!V.pause) deplacer(V, now);
  if (V.pause) V.press = V.fiche = false; else if (veutSortir(V, p, 8)) return fermer(p);
  const cran = quiet(() => p.selectedSlotIndex) ?? 0; if (V.cran !== undefined && cran !== V.cran) zoomer(V, ((cran - V.cran + 13) % 9) - 4 < 0 ? -1 : 1); V.cran = cran;
  const saute = quiet(() => p.inputInfo.getButtonState(InputButton.Jump)) === ButtonState.Pressed && now - V.born > 10;
  if (saute) { V.saut ??= now; if (!V.peint && now - V.saut >= 7) { V.peint = true; agir(V, true); } } else { if (V.saut !== undefined && !V.peint) V.fiche = true; V.saut = undefined; V.peint = false; }
  if (V.press) { V.press = false; if (now >= V.next) { V.next = now + 4; agir(V); if (ouvertes.get(V.id) !== V) return; } }
  if (V.fiche) { V.fiche = false; if (now >= V.next) { V.next = now + 6; ouvrirFiche(V); } }
  const q = place(V, V.s[0] * 16 + 8, V.s[1] * 16 + 8), C = choix(V); put(V, "zoom", V.zoom); put(V, "sel", clamp(Math.round((q.x + 32) * 16), 0, 1023) + 1024 * clamp(Math.round((q.y + 18) * 16), 0, 1023)); put(V, "ton", C[0]);
  if (now - V.born < 5) return;
  if (now % 5 === 0) { const m = empreinte(V), g = `${V.vue}:${tousPays().map((P) => `${P.i}.${V.vue ? vif(V, P).join() : P.c}.${V.mous.has(P.i) ? 1 : 0}`).join()}`;
    if (V.marque !== m) { const l = changements(V); if (V.genre !== undefined && g !== V.genre) { for (let r = 0; r < ROWS; r++) V.sale.add(r); } else if (l) { for (const o of l) for (const r of rangees(V, o.z - 1, o.z + 1)) V.sale.add(r); } V.genre = g; V.marque = m; } }
  for (const [x, z] of avancer(3)) for (const W of ouvertes.values()) { void x; toucher(W, z); toucher(W, z + 1); }
  if (V.vus?.size && now - (V.verse ?? 0) > 36) { V.verse = now; for (const r of V.vus) V.sale.add(r); V.vus.clear(); }
  if (now % 10 === 0) chercher(V);
  // une rangée ne se refait qu'après huit ticks : ses couches restent ainsi toujours empilées dans l'ordre
  let n = 0; for (const r of [...V.sale].sort((a, b) => Math.abs(a - ROWS / 2) - Math.abs(b - ROWS / 2))) { if (n >= 6) break; if (now - (V.neuf?.[r] ?? -99) < 8) continue; if (V.gen[r] >= GENS) { avancerEcran(V); break; } V.sale.delete(r); (V.neuf ??= [])[r] = now; V.gen[r]++; V.fait[r] = now; rangee(V, r); n++; }
  for (let r = 0; r < ROWS && n < 8; r++) if (now - V.fait[r] >= TOUR) { V.fait[r] = now; V.gen[r] = 0; rangee(V, r); n++; }
  if (now % 4 === 0) missiles(V, now); if (now % 8 === 0) { if (V.vue === 3) ressources(V); reperes(V, now); } if (now % 16 === 0) grille(V); if (now % 3 === 0) { V.text = legende(V, now, C); hud(p, V.text, 8); }
}
boucle(() => { const now = system.currentTick; for (const V of [...ouvertes.values()]) { try { pas(V, now); } catch (e) { noter(e); fermer(V.p); } } }, 1);
system.run(() => { fermetures.push((p) => fermer(p)); });
world.beforeEvents.itemUse.subscribe((ev) => { const V = ouvertes.get(ev.source.id); if (V) { ev.cancel = true; V.fiche = true; } });
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => { const V = ouvertes.get(ev.player.id); if (V) { ev.cancel = true; if (ev.isFirstEvent) V.fiche = true; } });
world.beforeEvents.playerBreakBlock.subscribe((ev) => { if (ouvertes.has(ev.player.id)) ev.cancel = true; });
world.beforeEvents.playerLeave.subscribe(({ player }) => { const V = ouvertes.get(player.id); if (!V) return; ouvertes.delete(player.id); const e = V.e; system.run(() => { quiet(() => e.remove()); if (!ouvertes.size) arreterVisite(); }); });
world.afterEvents.entityHurt.subscribe(({ hurtEntity }) => { const V = ouvertes.get(hurtEntity.id); if (V) dire(V, EN ? "§4§lYOU ARE UNDER ATTACK §r§c- sneak: leave the map" : "§4§lTU ES ATTAQUÉ §r§c- accroupi : quitter la carte", 40); });
world.afterEvents.entityLoad.subscribe(({ entity }) => system.runTimeout(() => quiet(() => { if (entity.isValid && entity.typeId === ECRAN && ![...ouvertes.values()].some((V) => V.e.id === entity.id)) entity.remove(); }), 4));

/** Trace au sol les limites de territoire à moins de quatre chunks */
export function frontieres(p, tours = 20) {
  const cx = Math.floor(p.location.x) >> 4, cz = Math.floor(p.location.z) >> 4, l = /** @type {number[][]} */ ([]);
  for (let x = cx - 4; x <= cx + 4; x++) for (let z = cz - 4; z <= cz + 4; z++) for (const [a, b] of [[1, 0], [0, 1]]) if (proprioCase(x, z) !== proprioCase(x + a, z + b)) for (let k = 0; k <= 16; k += 2) l.push(a ? [x * 16 + 16, z * 16 + k] : [x * 16 + k, z * 16 + 16]);
  if (!l.length) { hud(p, EN ? "§7No border around here" : "§7Aucune frontière par ici", 50); return; }
  const haut = l.map(() => /** @type {number | undefined} */ (undefined));
  for (let t = 0; t < tours; t++) system.runTimeout(() => { if (!p.isValid || p.dimension.id !== MONDE) return; for (let i = t % 2; i < l.length; i += 2) quiet(() => { const [x, z] = l[i], y = (haut[i] ??= p.dimension.getTopmostBlock({ x, z })?.location.y); if (y !== undefined) p.spawnParticle("arsenal:voyant", { x, y: y + 1.4, z }); }); }, t * 20 + 1);
}
