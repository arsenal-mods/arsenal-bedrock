import { EN } from "./langue.js";
import { world, system } from "@minecraft/server";
import { hud, own, quiet, monde } from "./main.js";
import { regarder } from "./cameras.js";
import { alim } from "./courant.js";
import { pt } from "./forts.js";

// ===================== VUE SATELLITE =====================
// Une caméra à la verticale, au-dessus de la base. On la déplace avec les touches de marche, la molette change l'altitude.
export function satelliteVue(p, F) {
  if (!alim(F, "ecrans")) { own(p, "etabli_erreur"); hud(p, (EN ? "§cScreens without power" : "§cÉcrans sans courant"), 50); return; } const c = pt(F, 0, 0, 0), dim = monde(F.d), max = quiet(() => dim.heightRange.max) ?? 320, y = Math.min(max - 4, F.y + 90);
  system.runTimeout(() => regarder(p, { id: "sat:" + p.id, k: "sat", d: F.d, o: F.o, n: "Satellite", pos: { x: c.x, y, z: c.z }, sol: F.y, yaw: 180, home: 180, pitch: 88, ok: true, centre: c, haut: 90 }), 2);
}
