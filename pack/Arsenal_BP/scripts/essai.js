import { world, system, EntitySwingSource, ItemStack } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { ask, creative, gens, hud, own, quiet, state } from "./main.js";
import { NAMES } from "./donnees.js";
import { icon } from "./missiles.js";
import { panneau } from "./menus.js";
import { jeu } from "./equipes.js";

// ===================== LA SALLE D'ESSAI =====================
// Chaque objet du mod, un par un, dans une seule case de la barre. Bon, ou à revoir : la liste finale tient sur une photo.
const CLE = "arsenal:essai", FAM = [["Armes à feu", /:(pistolet|smg|fusil_assaut|mitrailleuse|minigun|pompe_auto|sniper|dmr|antimateriel|lance_\w+|antidrone|mortier)$/], ["Explosifs et grenades", /:(c4|detonateur|mine|grenade\w*)$/], ["Drones et avions", /:(drone_\w+|avion_\w+|nuee_drones|fusee_camera|b_mop|brouilleur|leurres)$/], ["Missiles", /:m_\w+$/], ["Machines", /:(lanceur|dca|radar|ciws|lrm|centre|camion_\w+|guidage|telecommande_orbitale|cable|module_\w+|console_operateur|etabli)$/], ["Équipement", /:(gilet\w*|masque|vision|jumelles|designateur|trousse|outil|extincteur|tablette|emetteur|camera|cle_\w+|enregistreur|manuel|cartouche_filtre)$/]];
const rang = (r, id) => { const k = String(r).indexOf(id.replace("arsenal:", "")); return k < 0 ? 999 : k; };
const LISTE = () => FAM.flatMap(([f, r]) => Object.keys(NAMES).filter((id) => /** @type {RegExp} */ (r).test(id) && !/grenade_40mm/.test(id)).sort((a, b) => rang(r, a) - rang(r, b)).map((id) => ({ id, f: String(f), n: String(/** @type {any} */ (NAMES)[id]) })));
const DEFAUTS = ["On ne le voit pas, ou mal", "Trop petit ou trop grand", "Mal placé dans la main", "Le son", "L'effet ou l'explosion", "Trop fort", "Trop faible", "Difficile à utiliser", "Il ne marche pas", "Autre chose"];
const lire = (p) => quiet(() => JSON.parse(String(p.getDynamicProperty(CLE)))) ?? { i: 0, n: {} }, garder = (p, E) => quiet(() => p.setDynamicProperty(CLE, JSON.stringify(E)));
/** @type {Map<string, any>} */
const actifs = new Map();
const coffre = (p) => quiet(() => p.getComponent("minecraft:inventory")?.container);
function cible(p, A) {
  if (A.cow?.isValid) return; const v = p.getViewDirection(), l = Math.hypot(v.x, v.z) || 1, b = quiet(() => p.dimension.getTopmostBlock({ x: p.location.x + (v.x / l) * 14, z: p.location.z + (v.z / l) * 14 })); if (!b) return;
  A.cow = quiet(() => p.dimension.spawnEntity("minecraft:cow", { x: b.location.x + 0.5, y: b.location.y + 1, z: b.location.z + 0.5 })); quiet(() => { A.cow.nameTag = "§6Cible d'essai"; A.cow.addEffect("slowness", 20000, { amplifier: 10, showParticles: false }); });
}
function poser(p, A) { const L = LISTE(), o = L[A.i], c = coffre(p); if (!o || !c) return; quiet(() => c.setItem(A.slot, new ItemStack(o.id, 1))); quiet(() => { p.selectedSlotIndex = A.slot; }); own(p, "equiper", 0.8); cible(p, A); }
export function finEssai(p) { const A = actifs.get(p.id); if (!A) return; actifs.delete(p.id); quiet(() => coffre(p)?.setItem(A.slot, undefined)); quiet(() => A.cow?.remove()); }
function commencer(p, i) {
  if (jeu.b || jeu.t) { hud(p, "§6Termine d'abord la partie en cours", 60); return; } if (!creative(p)) { own(p, "etabli_erreur"); hud(p, "§6Passe en créatif : tout est alors gratuit et déjà chargé", 80); return; }
  const c = coffre(p); let slot = -1; for (let k = 0; c && k < 9; k++) if (!c.getItem(k)) { slot = k; break; } if (slot < 0) { own(p, "etabli_erreur"); hud(p, "§6Libère une case de ta barre : l'essai n'utilise que celle-là", 90); return; }
  const A = { i, slot, cow: undefined }; actifs.set(p.id, A); poser(p, A); p.sendMessage("§6[ESSAI] §7Essaie l'objet sur la cible, puis §faccroupi et frapper§7 pour donner ton avis.");
}
const suite = (p, A, d) => { const L = LISTE(), E = lire(p); A.i += d; if (A.i < 0) A.i = 0; E.i = A.i; garder(p, E); if (A.i >= L.length) { finEssai(p); return bilan(p); } poser(p, A); };
async function noter(p) {
  const A = actifs.get(p.id), L = LISTE(), o = A && L[A.i]; if (!o) return; const E = lire(p), i = await ask(p, new ActionFormData().title(`${A.i + 1} sur ${L.length}`).body(`§l${o.n}§r\n§7${o.f}`).button("§l§2Bon\n§8objet suivant", icon(o.id)).button("§l§6À revoir\n§8dire ce qui ne va pas", icon("arsenal:outil")).button("Passer sans avis", "textures/ui/arrow_right").button("Objet précédent", "textures/ui/arrow_left").button("Arrêter, je reprendrai plus tard", "textures/ui/cancel"));
  if (i === undefined || !actifs.has(p.id)) return; if (i === 0) { E.n[o.id] = "ok"; garder(p, E); own(p, "menu_ok"); return suite(p, A, 1); } if (i === 2) return suite(p, A, 1); if (i === 3) return suite(p, A, -1); if (i === 4) { finEssai(p); hud(p, "§7Essai mis en pause : manuel, Salle d'essai, pour reprendre", 80); return; }
  state(p).menu = system.currentTick + 100000; const r = await new ModalFormData().title(o.n).dropdown("Qu'est-ce qui ne va pas ?", DEFAUTS).textField("Un détail, si tu veux", "ex. il s'enfonce dans la neige").submitButton("Noter").show(p).catch(() => undefined); state(p).menu = system.currentTick + 8; if (!r || r.canceled || !r.formValues) return;
  const V = r.formValues.filter((v) => v !== undefined && v !== null); E.n[o.id] = DEFAUTS[Number(V[0])] + (String(V[1] ?? "").trim() ? ` : ${String(V[1]).trim().slice(0, 60)}` : ""); garder(p, E); own(p, "menu_ok"); return suite(p, A, 1);
}
async function bilan(p, back) {
  const E = lire(p), L = LISTE(), mal = L.filter((o) => E.n[o.id] && E.n[o.id] !== "ok"), bon = L.filter((o) => E.n[o.id] === "ok").length; const t = mal.length ? mal.map((o) => `§6${o.n}§r\n${E.n[o.id]}`).join("\n") : "§7Rien à revoir pour l'instant.";
  const i = await ask(p, new ActionFormData().title("Ma liste").body(`§a${bon} bons§r, §6${mal.length} à revoir§r, §7${L.length - bon - mal.length} pas encore essayés\n\n${t}\n\n§8Prends cet écran en photo et envoie-la.`).button("Écrire la liste dans le chat", icon("arsenal:manuel")).button(back ? "Retour" : "Fermer", "textures/ui/arrow_left")); if (i === 0) for (const o of mal) p.sendMessage(`§6${o.n}§7 : ${E.n[o.id]}`); else if (i === 1) return back?.();
}
export async function essaiMenu(p, back) {
  const E = lire(p), L = LISTE(), again = () => essaiMenu(p, back), M = panneau("Salle d'essai", `§7Les ${L.length} objets du mod défilent dans une seule case de ta barre, avec une cible devant toi. Pour chacun : bon, ou à revoir.\n\n§7Déjà notés : §f${Object.keys(E.n).length}`, back);
  M.b(E.i > 0 && E.i < L.length ? `§l§2Continuer§r §8au numéro ${E.i + 1}` : "§l§2Commencer", "en créatif, avec une case libre dans la barre", "fusil_assaut", () => commencer(p, E.i < L.length ? E.i : 0)); M.rubrique("Aller directement à"); for (const [f] of FAM) { const k = L.findIndex((o) => o.f === f); if (k >= 0) M.b(String(f), `${L.filter((o) => o.f === f).length} objets`, L[k].id.replace("arsenal:", ""), () => commencer(p, k)); }
  M.rubrique("Résultat").b("Voir ma liste", "à prendre en photo", "enregistreur", () => bilan(p, again)).b("Tout effacer", "repartir de zéro", "brouilleur", () => { garder(p, { i: 0, n: {} }); own(p, "menu_ok"); return again(); }); return M.montrer(p);
}
world.afterEvents.playerSwingStart.subscribe(({ player: p, swingSource }) => { if (!actifs.has(p.id) || !p.isSneaking || swingSource === EntitySwingSource.UseItem || system.currentTick < state(p).menu) return; state(p).menu = system.currentTick + 6; system.runTimeout(() => noter(p).catch(() => { state(p).menu = 0; }), 2); });
system.runInterval(() => { for (const p of gens()) { const A = actifs.get(p.id); if (!A) continue; const o = LISTE()[A.i]; if (jeu.b || jeu.t) { finEssai(p); continue; } if (o && system.currentTick >= state(p).menu && p.isSneaking) hud(p, `§6${A.i + 1} §f${o.n} §8- frappe pour donner ton avis`, 22); } }, 20);
world.beforeEvents.playerLeave.subscribe(({ player }) => { const id = player.id; system.run(() => { const A = actifs.get(id); actifs.delete(id); quiet(() => A?.cow?.remove()); }); });
