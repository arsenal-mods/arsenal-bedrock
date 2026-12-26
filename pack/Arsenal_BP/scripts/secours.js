import { world, system } from "@minecraft/server";
import { gens, quiet, setWorld, world_ } from "./main.js";

// ===================== FIN DES MOUVEMENTS DE SECOURS =====================
// Avant la v51, un second modèle déjà penché pouvait remplacer l'animation. Les deux s'ajoutaient : tubes et canons partaient de travers.
// Les animations suffisent. Un monde qui avait choisi le secours est remis d'aplomb une fois, tout seul.
const droit = (e) => { if (e?.isValid && e.typeId.startsWith("arsenal:") && Math.abs(e.getRotation().y) > 0.5 && (e.getProperty("arsenal:cap") !== undefined || e.getProperty("arsenal:p_y") !== undefined || e.getProperty("arsenal:face") !== undefined)) e.setRotation({ x: 0, y: 0 }); };
let ancien = false;
system.runTimeout(() => { if (world_("secours") !== true) return; ancien = true; setWorld("secours", false); for (const d of new Set(gens().map((p) => p.dimension))) for (const e of quiet(() => d.getEntities({ families: ["arsenal"] })) ?? []) quiet(() => droit(e)); }, 60);
world.afterEvents.entityLoad.subscribe(({ entity }) => { if (ancien) quiet(() => droit(entity)); });
