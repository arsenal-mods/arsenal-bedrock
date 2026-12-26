import { EN, bilingue } from "./langue.js";
import { world, system } from "@minecraft/server";
import { hud, own, quiet, state } from "./main.js";
import { MISSILES } from "./missiles.js";
import { jeu } from "./equipes.js";

// ===================== À QUOI ÇA SERT ? =====================
// Clic droit dans le vide avec un objet qui ne fait rien seul : une ligne dit où il sert. Jamais par-dessus un menu ou un autre message.
const AIDE$ = () => (/** @type {Record<string, string>} */ ({
  brouilleur: (EN ? "Jamming Pod §8- §7right-click a launcher, then Countermeasures" : "Brouilleur embarqué §8- §7clic droit sur une rampe, puis Contre-mesures"), leurres: (EN ? "Decoys §8- §7right-click a launcher, then Countermeasures" : "Leurres §8- §7clic droit sur une rampe, puis Contre-mesures"),
  cable: (EN ? "Link Cable §8- §7touch a radar or a station, then a battery" : "Câble de liaison §8- §7touche un radar ou un poste, puis une batterie"), cartouche_filtre: (EN ? "Air Filter §8- §7right-click the filter block in your base" : "Filtre à air §8- §7clic droit sur le bloc filtrant de ta base"),
  intercepteur: (EN ? "Interceptor §8- §7right-click an air defense battery" : "Intercepteur §8- §7clic droit sur une batterie de DCA"), roquette_sol: (EN ? "Rocket §8- §7right-click a rocket artillery launcher" : "Roquette §8- §7clic droit sur un lance-roquettes multiple"), obus_artillerie: (EN ? "Shells §8- §7right-click an artillery piece" : "Obus §8- §7clic droit sur une pièce d'artillerie"),
  balle_9mm: (EN ? "9mm rounds §8- §7refill pistol and SMG magazines" : "Balles 9 mm §8- §7rechargent les chargeurs de pistolet et de SMG"), balle_556: (EN ? "5.56 rounds §8- §7assault rifle and minigun" : "Balles 5,56 §8- §7fusil d'assaut et minigun"), balle_lourde: (EN ? "7.62 rounds §8- §7machine gun, marksman rifle and Gatling turret" : "Balles 7,62 §8- §7mitrailleuse, fusil semi-automatique et tourelle Gatling"),
  balle_sniper: (EN ? "Sniper rounds §8- §7sniper magazine" : "Balles de précision §8- §7chargeur de sniper"), balle_127: (EN ? ".50 rounds §8- §7anti-materiel rifle" : "Balles 12,7 §8- §7fusil antimatériel"), cartouche: (EN ? "Shells §8- §7auto shotgun" : "Cartouches §8- §7fusil à pompe automatique"),
  roquette: (EN ? "Anti-tank rocket §8- §7keep it on you, the rocket launcher loads it by itself" : "Roquette antichar §8- §7garde-la sur toi, le lance-roquettes la prend tout seul"), missile: (EN ? "Guided missile §8- §7keep it on you, the missile launcher loads it by itself" : "Missile guidé §8- §7garde-le sur toi, le lance-missiles le prend tout seul"), grenade_40mm: (EN ? "40mm grenades §8- §7for the grenade launcher" : "Grenades 40 mm §8- §7pour le lance-grenades"), obus_mortier: (EN ? "Mortar shell §8- §7for the handheld mortar" : "Obus de mortier §8- §7pour le mortier portable"),
  carburant: (EN ? "Fuel §8- §7refills flamethrower tanks" : "Carburant §8- §7remplit les réservoirs du lance-flammes"), piece: (EN ? "Weapon part §8- §7gunsmith's bench: craft and modify" : "Pièce d'arme §8- §7établi d'armurier : fabriquer et modifier"),
  gilet: (EN ? "Light vest §8- §7wear it in the chest slot" : "Gilet léger §8- §7à porter, emplacement du torse"), gilet_lourd: (EN ? "Heavy vest §8- §7wear it: stops more, but slows you down" : "Gilet lourd §8- §7à porter : il arrête mieux, mais ralentit"), masque: (EN ? "Gas mask §8- §7wear it on your head: tear gas, combat gas, foul air" : "Masque à gaz §8- §7à porter sur la tête : lacrymo, gaz de combat, air vicié"), vision: (EN ? "Thermal goggles §8- §7wear them on your head" : "Lunettes thermiques §8- §7à porter sur la tête"),
}));
let AIDE = AIDE$(); bilingue(AIDE$, () => AIDE, (v) => { AIDE = v; });
/** Où un missile se tire vraiment */
function rampe(id) {
  const v = MISSILES.findIndex((M) => M?.id === id); if (v < 1) return undefined; const M = MISSILES[v];
  return (EN ? `${M.c}${M.n} §8- §7${[16, 17, 19, 20].includes(v) ? "too big for a launcher: place a §fLaunch Silo§7, then right-click it" : /zircon/.test(id) ? "right-click its twin-tube truck" : /noisetier/.test(id) ? "right-click its heavy truck or a silo" : "right-click a launcher or a silo to load it"}` : `${M.c}${M.n} §8- §7${[16, 17, 19, 20].includes(v) ? "trop gros pour une rampe : pose un §fSilo de lancement§7, puis clic droit dessus" : /zircon/.test(id) ? "clic droit sur son camion à deux tubes" : /noisetier/.test(id) ? "clic droit sur son camion géant ou un silo" : "clic droit sur une rampe ou un silo pour le charger"}`);
}
world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  const id = itemStack.typeId; if (!id.startsWith("arsenal:")) return;
  const court = id.slice(8), module = court.startsWith("module_") && jeu.b, t = module ? (EN ? "Bases can only be deployed outside a battle" : "Une base se déploie hors bataille") : AIDE[court] ?? rampe(id); if (!t) return;
  const s = /** @type {any} */ (state(p)), h = s.hudAt ?? -99, m = s.menu ?? 0, now = system.currentTick; if (now < (s.aide ?? 0) || now < m) return;
  s.aide = now + 30;
  system.runTimeout(() => quiet(() => { if (!p.isValid || (s.hudAt ?? -99) > h || (s.menu ?? 0) > system.currentTick || s.fpv || s.vue || s.console || s.tourelle) return; hud(p, `§f${t}`, 70); own(p, "clic", 0.5); }), 3);
});
