import { boucles } from "./erreurs.js";
import { system } from "@minecraft/server";
import { add, fx, len, mul, norm, quiet, report, rnd, shake, sound, sub, follow } from "./main.js";
import { bases, flat, tell, top, visual } from "./missiles.js";
import { muzzle, surCamion, tuyere } from "./hyper.js";
import { mount, partOf, put, thud } from "./machines.js";
import { plan } from "./trajet.js";
const boucle = boucles("depart");

// ===================== MISES À FEU =====================
// Trois départs : la rampe retient le missile moteur allumé puis le lâche, le silo et le camion géant le chassent à froid et il s'allume en l'air,
// le camion à deux tubes l'éjecte, le couche vers sa cible, et l'allume.
const TOUR = 6.2832, HAUT = { x: 0, y: 1, z: 0 };
export const genre = (b) => (b.g === "cam2" ? "tube" : b.g ? "silo" : "rampe");
/** Côté de la rampe, pour envoyer la fumée des deux côtés comme un déflecteur */
const cote = (b) => { const y = ((mount(b)?.face ?? 180) * Math.PI) / 180; return { x: Math.cos(y), y: 0, z: Math.sin(y) }; };
const rond = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * TOUR, i); };
/** Tout ce qui se voit et s'entend avant la mise à feu ; delay : ticks avant le départ */
export function preparer(b, dim, delay, still) {
  const G = genre(b), a = (t, f) => system.runTimeout(() => { if (still()) quiet(f); }, Math.max(1, delay - t)), pied = () => (b.g === "cam1" || b.g === "cam2" ? surCamion(b, b.g === "cam2" ? -6.6 : -9, 0, 0.2) : top(b, 0.5));
  if (G === "rampe") {
    a(55, () => { put(partOf(b), "etat", 1); sound(dim, "tube_verrou", top(b), 2.4, 0.8); const c = cote(b); for (const s of [-1, 1]) fx(dim, "etincelles", add(top(b, 4.4), mul(c, s * 0.8)), { direction: { x: c.x * s, y: 0.3, z: c.z * s } }); });
    a(45, () => sound(dim, "mat_ouvert", top(b), 3, 0.9));
    a(52, () => sound(dim, "vapeur", top(b), 2.2));
    for (let k = 0; k < 24; k++) a(57 - k * 2, () => { const c = cote(b), s = k % 2 ? 1 : -1; if (k % 2 === 0) fx(dim, "purge", add(top(b, 3.6), mul(c, s * 0.6)), { direction: { x: c.x * s, y: -0.35, z: c.z * s } }); fx(dim, "vapeur", add(top(b, 0.5 + Math.random() * 4), { x: rnd(1.4), y: 0, z: rnd(1.4) }), { direction: { x: rnd(1), y: -0.9, z: rnd(1) } }); });
    a(23, () => sound(dim, "thermite", top(b), 2.4, 1.2));
    for (let k = 0; k < 12; k++) a(23 - k, () => { const c = cote(b); for (const s of [-1, 1]) fx(dim, "etincelles", add(top(b, 0.55), mul(c, s * 1.5)), { direction: { x: -c.x * s, y: 0.35, z: -c.z * s } }); });
    // le moteur s'allume, la rampe retient le missile une demi-seconde
    a(12, () => { put(partOf(b), "etat", 2); fx(dim, "exp_flash", top(b, 0.4), { taille: 2.1 }); fx(dim, "exp_dome", top(b, 0.1), { taille: 0.7 }); tell(dim, top(b), 30, (o, q) => shake(o, 0.6 * (1 - q / 32), 1.1, "positional")); });
    for (let k = 0; k < 44; k++) system.runTimeout(() => quiet(() => {
      if (k < 12 && !still()) return;
      const c = cote(b), w = { x: -c.z, z: c.x }, plein = k < 34; if (k > 33 && k % 2) return;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) { const e = rnd(0.55); fx(dim, "lancement", add(top(b, 0.1), { x: c.x * s * 1.8 + w.x * e * 1.6, y: 0, z: c.z * s * 1.8 + w.z * e * 1.6 }), { direction: { x: c.x * s * 1.5 + w.x * e, y: 0.1 + Math.random() * 0.14, z: c.z * s * 1.5 + w.z * e } }); }
        if (plein) { const e = rnd(0.35); fx(dim, "gerbe_feu", add(top(b, 0.1), mul(c, s * 1.3)), { direction: { x: c.x * s + w.x * e, y: 0.1, z: c.z * s + w.z * e } }); fx(dim, "flamme_missile", add(top(b, 0.1), mul(c, s * 1.2)), { direction: { x: c.x * s * 1.4 + w.x * e, y: 0.06, z: c.z * s * 1.4 + w.z * e } }); }
      }
      if (k < 12) fx(dim, "lueur", top(b, 0.4), { taille: 4.6 });
    }), Math.max(1, delay - 12 + k));
  } else {
    const rig = b.g !== "silo";
    a(rig ? 108 : 58, () => { put(partOf(b), "etat", 1); if (b.g === "cam2") put(partOf(b), "caps", b.r2 ? 2 : 1); if (!rig) { sound(dim, "tube_verrou", top(b), 2.6, 0.75); sound(dim, "corne", top(b, 10), 2); return; }
      sound(dim, "servo", top(b), 2.6, 0.55); const L = b.g === "cam2" ? [-5.5, 2.1] : [-7.5, 4.2]; system.runTimeout(() => quiet(() => { for (const s of [-1.3, 1.3]) for (const v of L) { const w = surCamion(b, v, s, 0.1); thud(dim, w, 0.35); fx(dim, "purge", add(w, { x: 0, y: 0.4, z: 0 }), { direction: { x: rnd(1), y: 0.2, z: rnd(1) } }); } sound(dim, "mat_ouvert", top(b), 2.6, 0.6); }), 13); }); // les quatre béquilles touchent le sol
    if (rig) {
      for (const t of [92, 66, 44]) a(t, () => sound(dim, "monte_charge", pied(), 3, 0.8)); for (let k = 0; k < 14; k++) a(90 - k * 4, () => { const w = surCamion(b, -1, k % 2 ? 1.2 : -1.2, 1.6); fx(dim, "purge", w, { direction: { x: rnd(1), y: 0.3, z: rnd(1) } }); }); // le tube se dresse
      a(28, () => { sound(dim, "crash", pied(), 1.4, 1.7); sound(dim, "tube_verrou", pied(), 2.6, 0.75); thud(dim, pied(), 0.8); rond(14, (t) => fx(dim, "onde_sol", pied(), { direction: { x: Math.cos(t), y: 0.08, z: Math.sin(t) } })); });
    }
    else for (let k = 0; k < 20; k++) a(48 - k * 2, () => fx(dim, "vapeur", add(top(b, 8.4 + Math.random() * 1.5), { x: rnd(4), y: 0, z: rnd(4) }), { direction: { x: rnd(1), y: 0.9, z: rnd(1) } }));
    a(rig ? 6 : 7, () => { put(partOf(b), "etat", 2); if (rig) { sound(dim, "pistolet", top(b, 7), 1.6, 0.5); const m = muzzle(b); fx(dim, "etincelles", m, { direction: HAUT }); fx(dim, "souffle", m, { direction: HAUT }); } else sound(dim, "vapeur", top(b, 5), 3, 1.2); });
    if (!rig) for (let k = 0; k < 7; k++) a(7 - k, () => rond(5, (t) => fx(dim, "purge", add(top(b, 0.6), { x: Math.cos(t) * 1.2, y: 0, z: Math.sin(t) * 1.2 }), { direction: { x: Math.cos(t) * 0.4, y: 1, z: Math.sin(t) * 0.4 } })));
  }
}
/** L'instant du départ : le bruit, le souffle, et ce qui reste ensuite sur place */
export function lacher(b, dim, M) {
  const G = genre(b), go = M.go ?? "missile_depart", pied = G === "rampe" ? top(b, 0.5) : b.g === "silo" ? top(b, 9.4) : surCamion(b, b.g === "cam2" ? -6.6 : -9, 0, 0.2);
  if (G === "rampe") {
    sound(dim, "coquilles", top(b), 2.6, 0.8); for (let i = 0; i < 26; i++) { const t = Math.random() * TOUR; fx(dim, "souffle", add(top(b, 0.9 + Math.random() * 4), { x: Math.cos(t) * 0.7, y: 0, z: Math.sin(t) * 0.7 }), { direction: { x: Math.cos(t) * 0.4, y: -0.8, z: Math.sin(t) * 0.4 } }); } // la glace se détache
    fx(dim, "exp_braises", pied, { taille: 0.6 }); tell(dim, pied, 30, (o, d) => shake(o, 0.7 * (1 - d / 32), 1.8, "positional"));
  } else {
    sound(dim, "lance_grenades", pied, 4, 0.45); sound(dim, "hs_depart", pied, 1.6, 1.3); const n = b.g === "silo" ? 24 : 16;
    rond(n, (t) => fx(dim, "lancement", add(pied, { x: Math.cos(t) * 1.4, y: 0.1, z: Math.sin(t) * 1.4 }), { direction: { x: Math.cos(t), y: 0.12, z: Math.sin(t) } }));
    for (let k = 0; k < 12; k++) system.runTimeout(() => { for (let i = 0; i < 3; i++) fx(dim, "lancement", add(b.g === "silo" ? pied : muzzle(b), { x: rnd(1.6), y: 0, z: rnd(1.6) }), { direction: { x: rnd(0.8), y: 1, z: rnd(0.8) } }); }, k);
    tell(dim, pied, 26, (o, d) => shake(o, 0.45 * (1 - d / 28), 0.7, "positional"));
  }
  for (let k = 0; k < 16; k++) system.runTimeout(() => { fx(dim, "fumee_etage", add(pied, { x: rnd(4), y: 0.1, z: rnd(4) })); if (k % 2) fx(dim, "exp_braises", add(pied, { x: rnd(4), y: 0, z: rnd(4) }), { taille: 0.18 }); }, 34 + k * 5);
  return { go, pied };
}
/** Bruit et coup de feu à l'instant où le moteur prend */
export function gronder(dim, at, M) { const go = M.go ?? "missile_depart"; report(dim, at, go, M.go ? go + "_loin" : "missile_loin", 1.7, 340, undefined, "basse_enorme"); }
/** D'où part le missile : au fond du tube pour les camions */
export const bouche = (b) => (b.g === "cam1" || b.g === "cam2" ? add(muzzle(b), { x: 0, y: b.g === "cam2" ? -4.5 : -8.2, z: 0 }) : top(b, 2.08));

// ===================== PREMIERS INSTANTS DU VOL =====================
const EJECT = 22, FEU = 28;
/** Donne à un missile son départ */
export function profil(m, b) { const G = genre(b); m.prof = G; m.D = { allure, attente, ejecter }; m.pk = b.g === "cam1" ? 1.06 : 1; if (G === "tube") { m.froid = { t: 0, de: m.from }; } else if (G === "silo") m.gel = FEU; }
/** Ticks à ajouter au temps de vol affiché */
export const attente = (m) => (m.froid ? EJECT - m.froid.t : m.gel && m.age < m.gel ? m.gel - m.age : 0);
/** Vitesse de ce tick */
export function allure(m, top_) {
  const a = m.age;
  if (m.prof === "tube") return Math.min(top_, m.speed + (m.u < 0.4 ? 0.13 : 0.31)); // il accélère pour de bon une fois le virage pris
  if (m.prof === "silo") { if (a <= 21) return 2.63 * m.pk * Math.exp(-0.155 * a); if (a <= FEU) return Math.max(0.03, 0.1 - 0.012 * (a - 21)); if (a === FEU + 1) allumer(m); return Math.min(top_, m.speed + (a < 62 ? 0.026 : 0.055)); }
  return a < 22 ? 0.008 * a + 0.01 : Math.min(top_, m.speed + (a < 58 ? 0.0185 : 0.055));
}
function allumer(m) {
  const at = add(m.pos, mul(m.dir, -tuyere(m) - 0.4)); fx(m.dim, "exp_flash", at, { taille: 3.8 }); fx(m.dim, "exp_boule", at, { taille: 0.8 }); gronder(m.dim, at, m.M);
  rond(28, (t) => fx(m.dim, "onde_sol", add(at, { x: Math.cos(t), y: 0, z: Math.sin(t) }), { direction: { x: Math.cos(t), y: 0.02, z: Math.sin(t) } })); tell(m.dim, at, 40, (o, d) => shake(o, 0.9 * (1 - d / 42), 1.4, "positional"));
}
/** Camion à deux tubes : éjecté bien droit, tenu par ses petits jets, allumé. Renvoie faux quand le vol normal reprend */
export function ejecter(m, type, look) {
  const E = m.froid, t = ++E.t, h = 12.4 * (1 - Math.exp(-0.145 * t)) - 0.0045 * Math.max(0, t - 14) ** 2, w = m.way;
  const p = add(E.de, { x: 0, y: h, z: 0 }), d = { x: 0, y: 1, z: 0 }; m.vel = sub(p, m.pos); m.pos = p; m.dir = d; m.phase = "montee";
  if (!m.entity?.isValid) { m.entity = visual(m.dim, type, p, look, d, m.cap); }
  if (m.entity) follow(m);
  if (t < 10) for (let i = 0; i < 2; i++) fx(m.dim, "souffle", add(p, { x: rnd(0.5), y: -1.8, z: rnd(0.5) }), { direction: { x: rnd(0.4), y: -0.6, z: rnd(0.4) } });
  if (t > 8) { const s = t % 2 ? 1 : -1; fx(m.dim, "purge", add(p, { x: w.x * s * 0.3, y: -1, z: w.z * s * 0.3 }), { direction: { x: w.x * s, y: -0.2, z: w.z * s } }); if (t === 9 || t === 16) sound(m.dim, "vapeur", p, 2, 1.8); }
  if (t < EJECT) return true;
  m.froid = undefined; m.from = p; m.u = 0; m.speed = 0.3; m.couche = m.age; plan(m, m.arc); allumer(m); for (let i = 0; i < 14; i++) fx(m.dim, "gerbe_feu", add(p, mul(d, -1.8)), { direction: { x: rnd(0.4), y: -1, z: rnd(0.4) } });
  return true;
}
/** Un anneau de nuage quand le missile de la rampe prend de la hauteur */
export function nuage(m) { if (!m.prof || m.rondfait || m.pos.y - m.from.y < 26) return; m.rondfait = true; if (m.prof === "rampe") { rond(16, (t) => fx(m.dim, "anneau_nuage", m.pos, { direction: { x: Math.cos(t), y: 0, z: Math.sin(t) } })); } }
/** Y a-t-il déjà une flamme ? */
export const allume = (m) => !m.froid && !(m.gel && m.age <= m.gel);

// ===================== CAMIONS : LEVÉE DU TUBE =====================
/** Le serveur tient lui-même la course des béquilles et du tube : l'animation ne dépend plus de la mémoire du client, et un joueur qui arrive en cours de route la voit au bon endroit */
boucle(() => {
  for (const b of bases) {
    if (b.g !== "cam1" && b.g !== "cam2") continue; const s = partOf(b); if (!s) continue; const leve = (s.v.etat ?? 0) > 0, q = s.bq ?? 0, l = s.lvl ?? 0;
    if (leve ? q >= 1 && l >= 1 : !q && !l) { if (s.pose43 === undefined) { s.pose43 = 1; put(s, "bq", q); put(s, "lvl", l); } continue; }
    s.pose43 = 1; if (leve) { if (q < 1) s.bq = Math.min(1, q + 0.085); else s.lvl = Math.min(1, l + 0.0155); } else if (l > 0) s.lvl = Math.max(0, l - 0.0145); else s.bq = Math.max(0, q - 0.05);
    put(s, "bq", Math.round((s.bq ?? 0) * 1000) / 1000); put(s, "lvl", Math.round((s.lvl ?? 0) * 10000) / 10000);
  }
}, 1);
