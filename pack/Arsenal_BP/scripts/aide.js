import { world, system } from "@minecraft/server";
import { hud, own, quiet, state } from "./main.js";
import { MISSILES } from "./missiles.js";
import { jeu } from "./equipes.js";

// ===================== À QUOI ÇA SERT ? =====================
// Clic droit dans le vide avec un objet qui ne fait rien seul : une ligne dit où il sert. Jamais par-dessus un menu ou un autre message.
const AIDE = /** @type {Record<string, string>} */ ({
  brouilleur: "Brouilleur embarqué §8- §7clic droit sur une rampe, puis Contre-mesures", leurres: "Leurres §8- §7clic droit sur une rampe, puis Contre-mesures",
  cable: "Câble de liaison §8- §7touche un radar ou un poste, puis une batterie", cartouche_filtre: "Filtre à air §8- §7clic droit sur le bloc filtrant de ta base",
  intercepteur: "Intercepteur §8- §7clic droit sur une batterie de DCA", roquette_sol: "Roquette §8- §7clic droit sur un lance-roquettes multiple", obus_artillerie: "Obus §8- §7clic droit sur une pièce d'artillerie",
  balle_9mm: "Balles 9 mm §8- §7rechargent les chargeurs de pistolet et de SMG", balle_556: "Balles 5,56 §8- §7fusil d'assaut et minigun", balle_lourde: "Balles 7,62 §8- §7mitrailleuse, fusil semi-automatique et tourelle Gatling",
  balle_sniper: "Balles de précision §8- §7chargeur de sniper", balle_127: "Balles 12,7 §8- §7fusil antimatériel", cartouche: "Cartouches §8- §7fusil à pompe automatique",
  roquette: "Roquette antichar §8- §7garde-la sur toi, le lance-roquettes la prend tout seul", missile: "Missile guidé §8- §7garde-le sur toi, le lance-missiles le prend tout seul", grenade_40mm: "Grenades 40 mm §8- §7pour le lance-grenades", obus_mortier: "Obus de mortier §8- §7pour le mortier portable",
  carburant: "Carburant §8- §7remplit les réservoirs du lance-flammes", piece: "Pièce d'arme §8- §7établi d'armurier : fabriquer et modifier",
  gilet: "Gilet léger §8- §7à porter, emplacement du torse", gilet_lourd: "Gilet lourd §8- §7à porter : il arrête mieux, mais ralentit", masque: "Masque à gaz §8- §7à porter sur la tête : lacrymo, gaz de combat, air vicié", vision: "Lunettes thermiques §8- §7à porter sur la tête",
});
/** Où un missile se tire vraiment */
function rampe(id) {
  const v = MISSILES.findIndex((M) => M?.id === id); if (v < 1) return undefined; const M = MISSILES[v];
  return `${M.c}${M.n} §8- §7${[16, 17, 19, 20].includes(v) ? "trop gros pour une rampe : pose un §fSilo de lancement§7, puis clic droit dessus" : /zircon/.test(id) ? "clic droit sur son camion à deux tubes" : /noisetier/.test(id) ? "clic droit sur son camion géant ou un silo" : "clic droit sur une rampe ou un silo pour le charger"}`;
}
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const id = itemStack.typeId; if (!id.startsWith("arsenal:")) return;
  const court = id.slice(8), module = court.startsWith("module_") && jeu.b, t = module ? "Une base se déploie hors bataille" : AIDE[court] ?? rampe(id); if (!t) return;
  const s = /** @type {any} */ (state(p)), h = s.hudAt ?? -99, m = s.menu ?? 0, now = system.currentTick; if (now < (s.aide ?? 0) || now < m) return;
  s.aide = now + 30;
  system.runTimeout(() => quiet(() => { if (!p.isValid || (s.hudAt ?? -99) > h || (s.menu ?? 0) > system.currentTick || s.fpv || s.vue || s.console || s.tourelle) return; hud(p, `§f${t}`, 70); own(p, "clic", 0.5); }), 3);
});
