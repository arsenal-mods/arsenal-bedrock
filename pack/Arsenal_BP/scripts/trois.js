import { routine } from "./ligne.js";
import { world, system, GameMode } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { add, ask, explode, fx, gens, giveKit, hud, len, live, mul, norm, own, quiet, report, rnd, sound, state, sub, monde } from "./main.js";
import { COUL, equipeDe, jeu, palier, regles } from "./equipes.js";
import { drop, flat, flying, icon, visual } from "./missiles.js";
import { sendPlane } from "./radar.js";
import { pt, fortEn, sauverForts, vie } from "./forts.js";
import { endommager, etages, sante, tour } from "./etages.js";
import { PV, soigner } from "./reacteur.js";
import { lever, ravitailler, toutPret } from "./soutien.js";
import { reboucher } from "./orbite.js";
import { toutEteindre } from "./feu.js";
import { airDe } from "./air.js";
import { remplirEau } from "./eau.js";
import { oublierCyber } from "./cyber.js";
import { rearmer } from "./defenses.js";
import { attenteRaid, breche, porteNoyau, raid } from "./breche.js";
import { faisceau } from "./canon.js";
import { noter } from "./zones.js";
import { absent, occupe, rentrer } from "./corps.js";
import { PLANS } from "./plans.js";
import { balises, de, dit, equiper, essaim, fort, nom, save, sol, stat, tableau, titre, tous, zone } from "./bataille.js";
import { debutMontee, montee } from "./moments.js";
import { coefDegats } from "./partie.js";
import { toutSouder } from "./reseaux.js";

// ===================== À TROIS =====================
// Le premier éliminé ne regarde plus les autres jouer : il devient rebelle. Deux bases peuvent signer un pacte, et le trahir. Et cinq variantes changent la partie.
export const VARIANTES = [
  { k: "", n: "Classique", d: "la partie habituelle" }, { k: "ligne", n: "Ligne de feu", d: "un train blindé entre les bases, et trois organes vitaux cachés dans chacune" }, { k: "canon", n: "Canon commun", d: "au centre, un canon géant tire pour celui qui le tient" }, { k: "patate", n: "Patate chaude", d: "une bombe au centre : à déposer chez un autre avant la fin du décompte" },
  { k: "cible", n: "Cible secrète", d: "chacun a une proie, à trois seulement", trois: true }, { k: "froide", n: "Guerre froide", d: "le premier qui tire surprend sa cible, mais tout le monde le punit" }, { k: "blackout", n: "Blackout", d: "nuit, orage, radars presque aveugles, raids deux fois plus fréquents" }];
const V_ = () => jeu.b?.opts.v ?? "", variante = () => VARIANTES.find((v) => v.k === V_()), debout = (B) => B.eq.filter((/** @type {any} */ e) => !e.out), eqDe = (c) => jeu.b?.eq.find((/** @type {any} */ e) => e.c === c), eqF = (F) => jeu.b?.eq.find((/** @type {any} */ e) => e.fort === F?.id), fortPv = (e) => { const F = fort(e); return F ? sante(F) : 0; };
const vivant = (p) => p.isValid && /survival|adventure|creative/i.test(String(quiet(() => p.getGameMode()))) && !absent(p) && (quiet(() => p.getComponent("minecraft:health")?.currentValue) ?? 0) > 0, minutes = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")}` : `${s} s`);
const fort_ = (B, sauf) => [...debout(B)].filter((e) => e !== sauf).sort((a, b) => fortPv(b) - fortPv(a))[0];

// ===================== LE REBELLE =====================
export const rebelle = (p) => { const e = jeu.b?.phase === "combat" && equipeDe(p.id); return e && e.out && e.reb ? e : undefined; };
const REB = [["raidR", "Capsule de raid", "vole un noyau : rapporté au camp, il relance ta base", "outil", 60], ["nuee", "Essaim de drones", "huit drones sur la base de ton choix", "nuee_drones", 75], ["avion", "Avion d'attaque", "un passage sur la base de ton choix", "m_multiple", 90]];
/** Cherche un coin de surface derrière son ancienne base, puis y installe le camp */
function camper(B, e, dim) {
  const F = fort(e); if (!F || e.banni || B.opts.rebelle === false || debout(B).length < 2) return; e.mort ??= B.ecoule; if (B.ecoule - e.mort < 14 || B.final?.f === F.id) return; const i = B.eq.indexOf(e), R = PLANS[F.t].R;
  void i; const a0 = Math.atan2(F.z - B.c.z, F.x - B.c.x), k = (e.rk ??= 0), a = [0, 0.5, -0.5, 1, -1, 1.6, -1.6][k % 7], r = R + [36, 44, 30][Math.floor(k / 7) % 3], x = Math.round(F.x + Math.cos(a0 + a) * r), z = Math.round(F.z + Math.sin(a0 + a) * r);
  if (!e.rz) { e.rz = B.ecoule; zone("bat_r" + e.c, dim, x, z, 8); return; } const s = sol(dim, x, z), t = sol(dim, x + 3, z + 3), u = sol(dim, x - 3, z - 3), tard = k > 20;
  if (!s || !t || !u) { if (e.ia && B.ecoule - e.mort > 40) e.reb = { x: x + 0.5, y: F.y + 1, z: z + 0.5, t: {} }; else { if (B.ecoule - e.rz > 8) { e.rz = 0; if (!tard || k % 2) e.rk++; } return; } } else if (!tard && (s.eau || Math.abs(t.y - s.y) > 2 || Math.abs(u.y - s.y) > 2)) { e.rk++; e.rz = 0; return; } else e.reb = { x: x + 0.5, y: s.y + 1, z: z + 0.5, t: {} };
  save(); dit(`§6[REBELLES] §7L'équipe ${nom(e)} §7n'a plus de base, mais elle continue à pied`); for (const p of de(e)) auCamp(p, e, true);
}
/** Place le joueur au camp ; faux s'il n'y a pas de camp */
export function auCamp(p, e, premier = false) {
  const B = jeu.b; if (!B || !e.reb || B.phase !== "combat") return false; if (absent(p)) rentrer(p); const w = { x: e.reb.x + rnd(1.6), y: e.reb.y + 0.2, z: e.reb.z + 2 }, F = fort(e);
  quiet(() => { if (p.getDynamicProperty("arsenal:mode") === undefined) p.setDynamicProperty("arsenal:mode", String(p.getGameMode())); p.setGameMode(GameMode.Survival); }); quiet(() => { p.teleport(w, { dimension: monde(B.d), facingLocation: { x: B.c.x, y: w.y + 1, z: B.c.z } }); p.setSpawnPoint({ dimension: monde(B.d), x: Math.floor(w.x), y: Math.floor(e.reb.y), z: Math.floor(w.z) }); p.addEffect("resistance", 100, { amplifier: 4, showParticles: false }); p.addEffect("instant_health", 1, { amplifier: 4, showParticles: false }); p.addEffect("saturation", 40, { showParticles: false }); });
  if (B.opts.equip) equiper(p, stat(p).t ?? 0); void F; if (premier) { titre(p, "§l§6TU ES REBELLE", e.rena ? "§7gêne ceux qui restent" : "§7vole un noyau et rapporte-le ici : ta base repart", 110); own(p, "corne", 0.9); p.sendMessage(`§6[REBELLES] §7Émetteur en main : §fcapsule de raid§7, §fessaim§7, §favion d'attaque§7.${e.rena ? "" : " Un noyau volé et rapporté à ce camp relance ta base, une seule fois."}`); } return true;
}
/** Le noyau est rapporté au camp : la base repart, une fois par partie */
export function renaitre(e, p) {
  const B = jeu.b, F = fort(e); if (!B || !F || e.rena || !e.out) return false; const dim = monde(B.d), L = vie(F); e.rena = true; e.out = false; e.rempart = true; e.mort = e.rz = undefined; drop(camps.get(e.c)); camps.delete(e.c); e.reb = undefined; e.rk = 0; quiet(() => world.tickingAreaManager.removeTickingArea("bat_r" + e.c)); if (B.final?.f === F.id) B.final = undefined; if (B.file) B.file = B.file.filter((/** @type {any} */ o) => o.f !== F.id);
  if (F.puits) quiet(() => reboucher(F)); toutEteindre(F); const A = airDe(F); for (const k of ["g", "f", "r"]) quiet(() => { A[k] = A[k].map(() => 0); }); F.fil = 100; toutSouder(F); oublierCyber(F); remplirEau(F); if (tour(F)) for (const o of etages(F)) Object.assign(o, { h: 60, p: 0, r: 0, t: null }); F.fus = undefined; F.ruine = undefined; if (L) { L.rompu = false; L.fusV = undefined; L.noir = 0; } F.hp = 0; soigner(F, PV * 0.4, PV * 0.4); F.fix = true; F.vite = system.currentTick + 900; rearmer(F); ravitailler(F); toutPret(F); lever(F, 30, 800); sauverForts(); save(); balises();
  tous((q) => { const m = equipeDe(q.id); titre(q, m === e ? "§l§aTA BASE REPART" : `§l${COUL[e.c].c}${COUL[e.c].n.toUpperCase()} REVIENT`, m === e ? "§7réacteur à 40 %, bouclier trente secondes" : "§7un noyau volé a relancé son réacteur", 100); own(q, m === e ? "elimine" : "alarme_combat", 0.9); }); dit(`§6[REBELLES] §fLa base ${nom(e)} §frepart grâce au noyau rapporté par ${p.name}`); noter(F, "Base relancée par un noyau volé", "§a"); fx(dim, "exp_flash", { x: F.x, y: F.y + 3, z: F.z }, { taille: 4 });
  for (const q of de(e)) system.runTimeout(() => { if (jeu.b === B && q.isValid && !e.out) regles.entrer(q, e); }, 60); return true;
}
async function choisir(p, titre_, l) { if (l.length < 2) return l[0]; const f = new ActionFormData().title(titre_); for (const e of l) f.button(`Base ${COUL[e.c].c}${COUL[e.c].n}§r\n§8${Math.round(fortPv(e) * 100)} %`, icon("arsenal:designateur")); const i = await ask(p, f); return i === undefined ? undefined : l[i]; }
export async function menuRebelle(p, e) {
  const B = jeu.b, F = fort(e); if (!B || !F) return; const reste = (/** @type {any[]} */ r) => (r[0] === "raidR" ? attenteRaid(F) : Math.max(0, Math.ceil(((e.reb.t[r[0]] ?? 0) - Date.now()) / 1000))), f = new ActionFormData().title("Camp rebelle").body(`${tableau()}\n\n§7${e.rena ? "Ta base est déjà repartie une fois : il te reste à gêner les autres." : "Vole le noyau d'une base et rapporte-le à ton camp : ton réacteur repart à 40 %, une seule fois."}`);
  for (const r of REB) { const w = reste(r); f.button(`${w ? "§4" : "§l§2"}${r[1]}§r §8${w ? `dans ${w} s` : "prêt"}\n§8${r[2]}`, icon("arsenal:" + r[3])); } f.button("Revenir au camp", icon("arsenal:module_defense")).button("Fermer", "textures/ui/cancel"); const i = await ask(p, f); if (i === undefined || i > 3 || jeu.b !== B || !e.out || !e.reb) return;
  if (i === 3) { if (porteNoyau(p)) { hud(p, "§6Avec le noyau, il faut rentrer à pied", 60); return; } auCamp(p, e); return; } const r = REB[i], w = reste(r); if (w) { own(p, "etabli_erreur"); hud(p, `§cEncore ${w} s`, 40); return; }
  const G = await choisir(p, r[1], debout(B)); if (!G || jeu.b !== B || !e.reb || G.out) return; const H = fort(G); if (!H) return; if (i === 0) { const why = raid(p, F, H); if (why) { own(p, "etabli_erreur"); hud(p, "§c" + why, 60); } else F.raidT = Date.now() + 60000; return; }
  e.reb.t[r[0]] = Date.now() + Number(r[4]) * 1000; save(); if (i === 1) essaim(F, H, p, 8); else sendPlane(p, "attaque", /** @type {any} */ ({ cx: Math.round(H.x + rnd(8)), cz: Math.round(H.z + rnd(8)), exact: true }), { flares: 1 });
}
/** Entités des camps : une caisse, et le nom de l'équipe */
const camps = /** @type {Map<number, any>} */ (new Map());
function tenirCamp(B, e, dim) {
  if (!e.reb) return camper(B, e, dim); let o = camps.get(e.c); if (!o?.isValid && gens().some((p) => p.dimension.id === B.d && flat(p.location, e.reb) < 70)) { o = visual(dim, "arsenal:largage", { x: e.reb.x, y: e.reb.y, z: e.reb.z }); if (o) { camps.set(e.c, o); quiet(() => { o.setProperty("arsenal:chute", 0); o.nameTag = `${COUL[e.c].c}Camp rebelle`; }); } }
  if (B.ecoule % 2 === 0 && o?.isValid) for (let i = 0; i < 6; i++) fx(dim, "voyant", { x: e.reb.x, y: e.reb.y + 2 + i * 1.5, z: e.reb.z }); if (!e.ia) return;
  e.rn ??= B.ecoule + 40; if (B.ecoule < e.rn) return; e.rn = B.ecoule + [110, 85, 65][B.opts.ia ?? 1]; const G = Math.random() < 0.65 ? fort_(B) : debout(B)[Math.floor(Math.random() * debout(B).length)], F = fort(e), H = G && fort(G); if (F && H) quiet(() => essaim(F, H, undefined, 7));
}

// ===================== LES PACTES =====================
export const pacteEntre = (a, b) => { const P = jeu.b?.pacte; return !!P && !!a && !!b && a !== b && [P.a, P.b].includes(a.c) && [P.a, P.b].includes(b.c); };
const possible = (B) => B.eq.length > 2 && debout(B).length > 2 && B.opts.pactes !== false && B.phase === "combat";
function signer(a, b) { const B = jeu.b; B.pacte = { a: a.c, b: b.c, t: B.ecoule, fin: B.ecoule + 180 }; B.offre = undefined; save(); dit(`§b[PACTE] §f${nom(a)} §7et ${nom(b)} §7signent un pacte de trois minutes`); tous((p) => { const m = equipeDe(p.id), l = m === a ? b : m === b ? a : undefined; if (!m) return; own(p, l ? "menu_ok" : "corne", 0.9); titre(p, l ? "§l§bPACTE SIGNÉ" : "§l§6PACTE CONTRE TOI", l ? `§7avec ${COUL[l.c].n.toLowerCase()} : dégâts divisés par quatre entre vous` : `§7${COUL[a.c].n.toLowerCase()} et ${COUL[b.c].n.toLowerCase()}, pendant trois minutes`, 80); }); }
function trahir(a) {
  const B = jeu.b, P = B?.pacte; if (!P) return; const b = eqDe(P.a === a.c ? P.b : P.a), F = b && fort(b); B.pacte = undefined; B.trahi = B.ecoule + 240; a.traitre = B.ecoule + 240; B.prime = a.c; B.primeFin = B.ecoule + 90; save(); dit(`§4[TRAHISON] §f${nom(a)} §7trahit ${nom(b)}`);
  if (F) breche(F, fort(a), `trahison de l'équipe ${COUL[a.c].n.toLowerCase()}`, true); system.runTimeout(() => tous((p) => { const m = equipeDe(p.id); if (m && m !== b) { titre(p, "§l§4TRAHISON", m === a ? "§7leur défense est aveugle 45 secondes, mais tu encaisses un tiers de plus" : `§7${COUL[a.c].n.toLowerCase()} trahit ${COUL[b.c].n.toLowerCase()} et encaisse un tiers de plus`, 80); own(p, "alarme_combat", 0.8); } }), 4);
}
/** Ce que répond l'ordinateur : il s'allie surtout contre le plus fort */
const accepte = (B, moi, autre) => { if ((autre.traitre ?? 0) > B.ecoule) return false; const f = fort_(B); return f !== moi && f !== autre ? Math.random() < 0.85 : f === autre ? false : Math.random() < 0.4; };
function proposer(a, b, p) {
  const B = jeu.b; if (!possible(B) || B.pacte || B.offre) return "Pas maintenant"; if ((B.trahi ?? 0) > B.ecoule) return "La confiance est rompue : attends quelques minutes"; B.offre = { a: a.c, b: b.c, fin: B.ecoule + 45 }; save(); if (b.ia) { system.runTimeout(() => { if (jeu.b !== B || B.offre?.b !== b.c || B.offre?.a !== a.c) return; if (accepte(B, b, a)) signer(a, b); else { B.offre = undefined; for (const q of de(a)) { own(q, "etabli_erreur"); hud(q, `§6${COUL[b.c].n} refuse le pacte`, 70); } } }, 50); return undefined; }
  for (const q of de(b)) { own(q, "corne", 0.8); hud(q, `§b§lPACTE PROPOSÉ §r§7par ${nom(a)} §8- émetteur, Diplomatie, 45 s`, 160); q.sendMessage(`§b[PACTE] §7L'équipe ${nom(a)} §7propose un pacte de trois minutes. §fÉmetteur§7, puis Diplomatie, pour accepter.`); } void p; return undefined;
}
export const diplomatie = () => { const B = jeu.b; return !!B && (possible(B) || !!B.pacte); };
export async function menuPacte(p, back) {
  const B = jeu.b, e = B && equipeDe(p.id); if (!B || !e || e.out) return back?.(); const P = B.pacte, moi = P && [P.a, P.b].includes(e.c), O = B.offre, f = new ActionFormData().title("Diplomatie").body(`§7Un pacte dure trois minutes : les dégâts entre les deux alliés sont divisés par quatre, et leurs silos se rechargent plus vite. Un seul pacte à la fois.\n\n§7Trahir ouvre une brèche chez l'allié, mais le traître encaisse un tiers de dégâts en plus pendant 90 secondes, et plus personne ne signe pendant quatre minutes.\n\n${P ? `§bPacte en cours : ${nom(eqDe(P.a))} §7et ${nom(eqDe(P.b))}§7, encore ${minutes(P.fin - B.ecoule)}` : O ? `§6Proposition de ${nom(eqDe(O.a))} §6à ${nom(eqDe(O.b))}` : (B.trahi ?? 0) > B.ecoule ? `§4Confiance rompue, encore ${minutes(B.trahi - B.ecoule)}` : "§7Aucun pacte en cours"}`), l = /** @type {any[]} */ ([]);
  const put = (t, i, x) => { f.button(t, i.includes("/") ? i : icon("arsenal:" + i)); l.push(x); }; if (moi) put("§4Trahir\n§8brèche chez l'allié, prime sur ta tête", "m_nucleaire", () => trahir(e)); if (O?.b === e.c) { put(`§2Accepter le pacte ${COUL[O.a].n.toLowerCase()}`, "piece", () => { if (B.offre === O && possible(B) && !B.pacte) signer(eqDe(O.a), e); }); put("Refuser", "brouilleur", () => { if (B.offre === O) { B.offre = undefined; for (const q of de(eqDe(O.a))) hud(q, `§6${COUL[e.c].n} refuse le pacte`, 60); } }); }
  if (!P && !O && possible(B)) for (const o of debout(B)) if (o !== e) put(`Proposer un pacte à ${COUL[o.c].c}${COUL[o.c].n}§r\n§8${o.noms.join(", ")}`, "emetteur", () => { const w = proposer(e, o, p); own(p, w ? "etabli_erreur" : "menu_ok"); hud(p, w ? "§c" + w : "§aProposition envoyée", 50); }); put("Retour", "textures/ui/arrow_left", () => back?.()); const i = await ask(p, f); if (i !== undefined && jeu.b === B) return l[i]?.();
}
function vivrePactes(B) {
  if (B.offre && B.ecoule > B.offre.fin) B.offre = undefined; const P = B.pacte;
  if (P) { const a = eqDe(P.a), b = eqDe(P.b); if (debout(B).length < 3 || a.out || b.out) { B.pacte = undefined; dit("§b[PACTE] §7Il n'a plus de raison d'être : chacun pour soi"); return; } if (P.fin - B.ecoule === 20) for (const p of [...de(a), ...de(b)]) { own(p, "bip"); hud(p, "§6Ton pacte se termine dans 20 secondes", 70); } if (B.ecoule >= P.fin) { B.pacte = undefined; dit("§b[PACTE] §7Le pacte est terminé"); for (const p of [...de(a), ...de(b)]) own(p, "corne", 0.7); return; } for (const [x, y] of [[a, b], [b, a]]) if (x.ia && B.ecoule - P.t > 70 && fortPv(y) < 0.4 && Math.random() < 0.012) { trahir(x); x.next = B.ecoule + 3; return; } return; }
  if (!possible(B) || B.offre || (B.trahi ?? 0) > B.ecoule || B.ecoule < 150 || B.ecoule % 50 !== 0 || Math.random() > 0.4) return; const f = fort_(B), l = debout(B).filter((/** @type {any} */ e) => e !== f), a = l.find((/** @type {any} */ e) => e.ia), b = l.find((/** @type {any} */ e) => e !== a); if (a && b && fortPv(f) - fortPv(b) > 0.06) proposer(a, b);
}

// ===================== LES VARIANTES =====================
const place = (B, dim, n) => { for (let i = 0; i < 40; i++) { const x = Math.round(B.c.x + Math.cos(i * 2.4 + n) * Math.sqrt(i) * 2.4), z = Math.round(B.c.z + Math.sin(i * 2.4 + n) * Math.sqrt(i) * 2.4), l = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([a, b]) => /** @type {any} */ (sol(dim, x + a, z + b))); if (l.every((s) => s && !s.eau) && Math.max(...l.map((s) => s.y)) - Math.min(...l.map((s) => s.y)) < 3) return { x: x + 0.5, y: Math.max(...l.map((s) => s.y)) + 1, z: z + 0.5 }; } const s = sol(dim, B.c.x, B.c.z); return s ? { x: B.c.x + 0.5, y: s.y + 1, z: B.c.z + 0.5 } : undefined; };
/** @type {any} */
let objet;
const poser = (dim, t, w) => { if (!objet?.isValid || objet.typeId !== t) { for (const o of quiet(() => dim.getEntities({ type: t, location: w, maxDistance: 8 })) ?? []) quiet(() => { live.delete(o.id); o.remove(); }); objet = visual(dim, t, w); } return objet; };
const CADENCE = 45;
/** Le canon du centre : on le prend en restant à côté, puis il tire tout seul */
function vivreCanonCommun(B, dim) {
  const C = (B.can ??= { c: 0, j: 0, p: 0, t: 0, w: undefined, libre: 0 }); if (!C.w) { C.w = place(B, dim, 1); if (!C.w) return; save(); } const e = poser(dim, "arsenal:canon_em", C.w); if (!e) return; quiet(() => { if (len(sub(e.location, C.w)) > 0.05) e.teleport(C.w); });
  const on = gens().filter((p) => p.dimension.id === B.d && equipeDe(p.id) && flat(p.location, C.w) < 6.5 && Math.abs(p.location.y - C.w.y) < 6 && vivant(p)), eq = [...new Set(on.map((p) => equipeDe(p.id)))];
  if (eq.length === 1 && eq[0].c !== C.c) { if (C.p !== eq[0].c) { C.p = eq[0].c; C.j = 0; } C.j++; for (const p of on) { hud(p, `§6Canon commun §f${"|".repeat(C.j)}§8${"|".repeat(Math.max(0, 8 - C.j))}`, 25); own(p, "servo", 0.5, 0.8 + C.j / 20); } if (C.j >= 8) prendre(B, C, eq[0], dim); } else if (eq.length > 1) for (const p of on) hud(p, "§6Canon disputé", 25); else if (!eq.length) C.j = 0;
  if (!on.length && ++C.libre > 70) { C.libre = 0; const l = debout(B).filter((/** @type {any} */ q) => q.ia && q.c !== C.c); if (l.length) prendre(B, C, l[Math.floor(Math.random() * l.length)], dim); } if (on.length) C.libre = 0;
  const a = C.c && eqDe(C.c); if (!a) { quiet(() => e.setProperty("arsenal:etat", 0)); return; } if (--C.t > 0) { if (C.t === 6) { const G = viseur(B, a, C); if (G) { C.G = G.c; const F = fort(G), u = norm(sub({ x: F.x, y: F.y + 22, z: F.z }, C.w)); C.u = u; quiet(() => { e.setProperty("arsenal:cap", Math.round((Math.atan2(-u.x, u.z) * 180) / Math.PI)); e.setProperty("arsenal:site", Math.max(4, Math.round((Math.asin(u.y) * 180) / Math.PI) + 5)); e.setProperty("arsenal:etat", 1); }); sound(dim, "radar_tour", C.w, 6, 0.5); for (const p of de(G)) { own(p, "alerte_critique", 0.8); hud(p, "§6§lLE CANON COMMUN TE VISE", 80); } } } if (C.t === 3) quiet(() => e.setProperty("arsenal:etat", 2)); return; }
  C.t = CADENCE; const G = eqDe(C.G), F = G && !G.out && fort(G); if (!F || !C.u) { quiet(() => e.setProperty("arsenal:etat", 0)); return; } quiet(() => e.setProperty("arsenal:etat", 3)); system.runTimeout(() => quiet(() => e.setProperty("arsenal:etat", 0)), 50); const nez = add(add(C.w, { x: 0, y: 4.2, z: 0 }), mul(C.u, 11.5)); faisceau(dim, nez, add(nez, mul(C.u, 240)), 3.4, 0, 10); fx(dim, "exp_flash", nez, { taille: 4 }); report(dim, nez, "antimat", "antimat_loin", 2, 420, undefined, "basse_enorme");
  system.runTimeout(() => { if (jeu.b !== B || G.out) return; const w = { x: F.x + rnd(10), y: F.y + 2, z: F.z + rnd(10) }; explode(dim, w, { power: 5, radius: 9, dmg: 40, fire: false, size: 2.2, snd: "explosion" }, undefined); if (tour(F)) for (let k = 0; k < 2; k++) endommager(F, Math.floor(Math.random() * Math.min(11, palier() * 4)), 42, a.ids[0], "Canon commun"); else F.hp > 0 && endommager(F, 11, 14, a.ids[0], "Canon commun"); for (const p of de(a)) hud(p, `§aCanon commun : base ${COUL[G.c].n.toLowerCase()} touchée`, 60); }, 8);
}
const viseur = (B, a, C) => { const l = debout(B).filter((/** @type {any} */ q) => q !== a && !pacteEntre(q, a)), c = l.find((/** @type {any} */ q) => q.c === C.but); return c ?? [...l].sort((x, y) => fortPv(y) - fortPv(x))[0]; };
function prendre(B, C, e, dim) { C.c = e.c; C.j = 0; C.t = 14; C.but = undefined; save(); sound(dim, "verrou", C.w, 5); dit(`§6[CANON] §7Le canon commun passe à l'équipe ${nom(e)}`); for (const p of gens()) { const m = equipeDe(p.id); if (m) { own(p, m === e ? "menu_ok" : "corne", 0.8); hud(p, m === e ? "§a§lCANON À TOI §r§7il tire toutes les 45 s §8- émetteur : choisir la cible" : `§6Le canon commun est à l'équipe ${COUL[e.c].n.toLowerCase()}`, 100); } } }
export const canonDe = (p) => { const C = jeu.b?.can, e = equipeDe(p.id); return V_() === "canon" && C && e && C.c === e.c; };
export async function menuCanon(p) { const B = jeu.b, e = equipeDe(p.id), C = B?.can; if (!C || !e) return; const G = await choisir(p, "Cible du canon commun", debout(B).filter((/** @type {any} */ q) => q !== e)); if (G && C.c === e.c) { C.but = G.c; own(p, "menu_ok"); hud(p, `§aLe canon visera la base ${COUL[G.c].n.toLowerCase()}`, 60); } }

/** La bombe : 100 secondes pour qu'elle ne soit plus chez toi */
const MECHE = 100;
function vivrePatate(B, dim, now) {
  let P = B.pat; if (!P) { B.patT ??= 45; if ((B.ecoule ?? 0) < B.patT) return; const w = place(B, dim, 4); if (!w) { B.patT = B.ecoule + 10; return; } P = B.pat = { w, t: MECHE, n: 0, k: 0 }; save(); tous((p) => { titre(p, "§l§cBOMBE AU CENTRE", `§7${MECHE} secondes : porte-la chez un autre, accroupi pour la poser`, 80); own(p, "alarme_combat", 0.7); }); }
  const e = poser(dim, "arsenal:charge", P.w); if (!e) return; const p = P.p && gens().find((q) => q.id === P.p);
  if (P.p) { if (!p || !vivant(p) || p.dimension.id !== B.d || occupe(p)) { lacher(dim, P, p); return; } const v = p.getViewDirection(), f = Math.hypot(v.x, v.z) || 1; P.w = { ...p.location }; quiet(() => { e.setProperty("arsenal:porte", 1); e.teleport({ x: p.location.x - (v.x / f) * 0.62, y: p.location.y + 0.55, z: p.location.z - (v.z / f) * 0.62 }, { rotation: { x: 0, y: p.getRotation().y } }); }); if (p.isSneaking && P.n++ > 6) { lacher(dim, P, p); P.libre = now + 40; } if (!p.isSneaking) P.n = 0; }
  else if (now % 4 === 0 && now > (P.libre ?? 0)) { const q = gens().find((o) => o.dimension.id === B.d && equipeDe(o.id) && vivant(o) && !occupe(o) && len(sub(o.location, P.w)) < 1.9 && !porteNoyau(o)); if (q) { P.p = q.id; P.der = q.id; P.k = P.na = 0; P.n = 0; own(q, "equiper"); quiet(() => q.addEffect("speed", 100, { showParticles: false })); hud(q, "§c§lTU PORTES LA BOMBE §r§7dépose-la chez un autre : accroupis-toi", 90); } }
  if (now % 20) return; P.t--; const chez = fortEn(B.d, P.w, 7), c = chez && eqF(chez); if (P.t <= 20 || P.t % 5 === 0) sound(dim, "bip", P.w, 3, 1 + (MECHE - P.t) / 90); for (const q of gens()) if (q.dimension.id === B.d && equipeDe(q.id)) { if (q.id !== P.p) quiet(() => q.spawnParticle("arsenal:cible", add(P.w, { x: 0, y: 1.2, z: 0 }))); if (P.t % 10 === 0 || P.t <= 10) hud(q, `§c§lBOMBE ${P.t} s §r§7${P.p ? `portée par ${gens().find((o) => o.id === P.p)?.name}` : c ? (c === equipeDe(q.id) ? "§cCHEZ TOI : sors-la" : `dans la base ${COUL[c.c].n.toLowerCase()}`) : "au sol"}`, 25); }
  if (P.t <= 0) { const w = P.w; B.pat = undefined; B.patT = B.ecoule + 75; drop(objet); objet = undefined; quiet(() => p?.removeEffect("slowness")); save(); explode(dim, w, { power: 8, radius: 14, dmg: 80, fire: true, size: 3.6, snd: "explosion" }, undefined); for (let k = 0; k < 4; k++) fx(dim, "coeur_feu", add(w, { x: rnd(5), y: 1 + rnd(2), z: rnd(5) }), { taille: 3 }); fx(dim, "coeur_onde", w, { taille: 7 }); report(dim, w, "nucleaire", "nucleaire", 1.4, 400); if (chez && c && !c.out) { const qui = P.der && equipeDe(P.der) !== c ? P.der : P.ia !== c.c ? "ia:" + P.ia : undefined, l = [0, 1, 2, 3].sort(() => Math.random() - 0.5); if (tour(chez)) { for (const i of l) endommager(chez, i, 72, qui, "Bombe"); endommager(chez, 11, 22, qui, "Bombe"); } else endommager(chez, 11, 34, qui, "Bombe"); dit(`§c[BOMBE] §7Elle a sauté dans la base ${nom(c)}`); } else dit("§c[BOMBE] §7Elle a sauté dans le vide"); return; }
  // l'ordinateur la renvoie aussi : ses hommes la portent chez un autre
  if (P.p || (P.na ?? 0) >= 3) return; P.k++; const l = debout(B), ia = c ? (c.ia ? c : undefined) : l.filter((/** @type {any} */ q) => q.ia)[Math.floor(Math.random() * l.filter((/** @type {any} */ q) => q.ia).length)]; if (!ia || P.k < (c ? 16 : 26) || P.t < 14 || Math.random() > 0.2 + (B.opts.ia ?? 1) * 0.1) return; const G = l.filter((/** @type {any} */ q) => q !== ia && !pacteEntre(q, ia))[Math.floor(Math.random() * l.filter((/** @type {any} */ q) => q !== ia && !pacteEntre(q, ia)).length)], F = G && fort(G); if (!F) return; const w = pt(F, 3, 1, -PLANS[F.t].R - 3), s = sol(dim, w.x, w.z); if (!s) return;
  P.w = { x: w.x, y: s.y + 1, z: w.z }; P.k = 0; P.ia = ia.c; P.der = undefined; P.na = (P.na ?? 0) + 1; quiet(() => e.teleport(P.w)); dit(`§c[BOMBE] §7${nom(ia)} §7la dépose chez ${nom(G)}`); for (const q of de(G)) { own(q, "alarme_combat"); titre(q, "§l§4BOMBE CHEZ TOI", `§c${P.t} secondes pour la sortir, près de l'entrée`, 70); }
}
function lacher(dim, P, p) { P.p = undefined; P.n = 0; quiet(() => p?.removeEffect("speed")); const s = sol(dim, P.w.x, P.w.z); P.w = { x: P.w.x, y: s && P.w.y < s.y + 1 && P.w.y > s.y - 3 ? s.y + 1 : P.w.y, z: P.w.z }; quiet(() => { objet?.setProperty("arsenal:porte", 0); objet?.teleport(P.w); }); if (p?.isValid) hud(p, "§6Bombe posée", 40); }

/** Cible secrète : chacun chasse un autre, en rond */
function distribuer(B) { const l = [...debout(B)].sort(() => Math.random() - 0.5); B.cib = {}; l.forEach((e, i) => { B.cib[e.c] = l[(i + 1) % l.length].c; }); save(); for (const e of l) for (const p of de(e)) { const G = eqDe(B.cib[e.c]); titre(p, `§l§6TA CIBLE : ${COUL[G.c].c}${COUL[G.c].n.toUpperCase()}`, "§7tes coups y font moitié plus mal, et moitié moins ailleurs", 100); own(p, "verrou"); p.sendMessage(`§6[CIBLE SECRÈTE] §7Ta cible : ${nom(G)}§7. Quelqu'un d'autre t'a peut-être comme cible.`); } }

/** Guerre froide : le premier tir décide de tout */
function declarer(B, a, G) {
  if (!B.froid) return; B.froid = undefined; B.guerre = B.ecoule; if (!a) { dit("§6[GUERRE FROIDE] §7La tension est trop forte : la guerre éclate"); for (const e of debout(B)) { const F = fort(e); if (F) toutPret(F); } tous((p) => { titre(p, "§l§cC'EST LA GUERRE", "§7tous les soutiens sont prêts", 80); own(p, "alarme_combat", 0.9); }); save(); return; }
  G ??= debout(B).find((/** @type {any} */ q) => q !== a); const F = G && fort(G); B.prime = a.c; B.primeFin = B.ecoule + 120; dit(`§6[GUERRE FROIDE] §f${nom(a)} §7a tiré le premier sur ${nom(G)}`); if (F) breche(F, fort(a), "attaque surprise", true); for (const e of debout(B)) if (e !== a && e !== G) { const H = fort(e); if (H) { lever(H, 25); toutPret(H); } } if (F) toutPret(F);
  system.runTimeout(() => tous((p) => { const m = equipeDe(p.id); if (m && m !== G) { titre(p, "§l§cC'EST LA GUERRE", m === a ? "§7ta cible est aveugle 45 secondes, mais tu encaisses un tiers de plus pendant 2 minutes" : `§7${COUL[a.c].n.toLowerCase()} a tiré le premier : frappe-le, il encaisse un tiers de plus`, 90); own(p, "alarme_combat", 0.9); } }), 4); save();
}
function vivreFroid(B) {
  if (!B.froid) return; for (const m of flying) { if (m.faux || m.cam || m.age < 4 || m.dim?.id !== B.d) continue; const a = equipeDe(m.oid); if (!a || a.out) continue; const G = debout(B).filter((/** @type {any} */ q) => q !== a).sort((/** @type {any} */ x, /** @type {any} */ y) => flat(fort(x), m.to) - flat(fort(y), m.to))[0]; if (!G || flat(fort(G), m.to) > 90) continue; declarer(B, a, G); return; }
  if (B.ecoule % 30 === 0) tous((p) => { if (equipeDe(p.id) && !occupe(p)) hud(p, `§b§lGUERRE FROIDE §r§7personne n'a tiré §8- ${minutes(Math.max(0, 300 - B.ecoule))} au plus`, 60); }); if (B.ecoule >= 300) { declarer(B); return; }
  for (const e of debout(B)) if (e.ia && B.ecoule > 110 && Math.random() < 0.002 + (B.opts.ia ?? 1) * 0.0016) { const l = debout(B).filter((/** @type {any} */ q) => q !== e), G = l[Math.floor(Math.random() * l.length)]; declarer(B, e, G); const F = fort(e); if (F) F.adv = fort(G)?.id; e.next = B.ecoule; return; }
}

// ===================== BRANCHEMENTS =====================
/** Combien ce coup compte : pacte et cible secrète */
/** Ligne de feu : après la perte d'un organe, les cloisons se verrouillent ; et la base qui a perdu le plus d'organes encaisse un peu moins */
function rempart(F, B) {
  const e = eqF(F); if (!e?.vit) return 1; const n = (/** @type {any} */ q) => q.vit.filter((/** @type {number} */ i) => fort(q)?.et?.[i]?.p).length, moi = n(e), l = debout(B).filter((/** @type {any} */ q) => q !== e && q.vit).map(n), autre = l.length ? Math.min(...l) : moi;
  return ((e.clos ?? 0) > (B.ecoule ?? 0) ? 0.35 : 1) * (1 - 0.14 * Math.max(0, Math.min(2, moi - autre)));
}
export function facteur(F, qui) { const B = jeu.b; if (!B || B.phase !== "combat") return 1; const m = montee(B) * coefDegats(F) * (B.opts.v === "ligne" ? 0.45 * rempart(F, B) : 1); if (!qui) return m; const e = eqF(F), a = equipeDe(qui); if (!e || !a || a === e) return m; return m * (B.opts.v === "ligne" ? routine(a, 2) : 1) * ((a.perf ?? 0) > (B.ecoule ?? 0) ? 1.5 : 1) * (pacteEntre(a, e) ? 0.25 : 1) * (B.cib && debout(B).length > 2 && !a.out ? (B.cib[a.c] === e.c ? 1.5 : 0.5) : 1); }
/** Qui l'ordinateur attaque : jamais son allié, et sa cible secrète d'abord */
export function filtrer(e, l) { const s = l.filter((/** @type {any} */ q) => !pacteEntre(q, e)), c = jeu.b?.cib?.[e.c], G = c && l.find((/** @type {any} */ q) => q.c === c); return G && l.length > 1 && Math.random() < 0.75 ? [G] : s.length ? s : l; }
export function debut(B, dim) {
  if (B.opts.v === "hasard") { const l = VARIANTES.filter((v) => v.k && v.k !== "ligne" && (!v.trois || B.eq.length > 2)); B.opts = { ...B.opts, v: l[Math.floor(Math.random() * l.length)].k }; } if (B.opts.v === "cible" && B.eq.length < 3) B.opts = { ...B.opts, v: "" };
  const v = variante(); if (v?.k) { dit(`§6[VARIANTE] §f${v.n}§7 : ${v.d}`); system.runTimeout(() => tous((p) => { if (equipeDe(p.id)) titre(p, `§l§6${v.n.toUpperCase()}`, `§7${v.d}`, 110); }), 110); } if (B.eq.length > 2 && B.opts.pactes !== false) system.runTimeout(() => dit("§6[À TROIS] §7Émetteur, puis §fDiplomatie§7 : signer un pacte de trois minutes, ou le trahir. Et si ta base tombe, tu continues en rebelle."), 260);
  if (B.opts.v === "blackout") { quiet(() => { world.gameRules.doDayLightCycle = false; world.setTimeOfDay(17000); }); B.orage = Date.now() + 9e8; quiet(() => dim.setWeather("Thunder", 1000000)); for (const e of B.eq) for (const p of de(e)) quiet(() => giveKit(p, [["arsenal:vision", 1]])); }
}
export function combat(B) { if (V_() === "cible") distribuer(B); if (V_() === "froide") { B.froid = 1; tous((p) => { titre(p, "§l§bGUERRE FROIDE", "§7tout est permis, mais le premier qui tire en paiera le prix", 100); own(p, "corne", 0.8); }); } save(); }
export function seconde(B, dim) {
  if (B.ecoule === debutMontee(B) && B.opts.usure !== false) { dit("§6[BATAILLE] §7À partir de maintenant, tous les dégâts montent peu à peu"); tous((p) => { titre(p, "§l§6LES DÉGÂTS MONTENT", "§7chaque minute, tout frappe un peu plus fort", 70); own(p, "corne", 0.7); }); }
  for (const e of B.eq) if (e.out && B.eq.length > 2) quiet(() => tenirCamp(B, e, dim)); quiet(() => vivrePactes(B)); const v = V_(); if (v === "canon") quiet(() => vivreCanonCommun(B, dim)); if (v === "froide") quiet(() => vivreFroid(B));
  if (v === "cible" && B.cib) { const mort = B.eq.find((/** @type {any} */ e) => e.out && Object.values(B.cib).includes(e.c)); if (mort && debout(B).length > 2) distribuer(B); else if (mort) B.cib = undefined; }
}
export function fermerTrois() { if (objet) drop(objet); objet = undefined; for (const o of camps.values()) drop(o); camps.clear(); for (let c = 1; c < 5; c++) quiet(() => world.tickingAreaManager.removeTickingArea("bat_r" + c)); }

system.runInterval(() => { const B = jeu.b; if (!B || B.phase !== "combat" || B.pause || B.opts.v !== "patate") return; const dim = quiet(() => monde(B.d)); if (dim) quiet(() => vivrePatate(B, dim, system.currentTick)); }, 1);
