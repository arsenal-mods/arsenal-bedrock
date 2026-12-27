import { EN, VERSION } from "./langue.js";
import { world, system, CommandPermissionLevel, CustomCommandStatus } from "@minecraft/server";
import { ModalFormData } from "@minecraft/server-ui";
import { erreurs, charge } from "./erreurs.js";
import { gens, quiet, state, hud } from "./main.js";
import { jeu } from "./equipes.js";
import { tousForts } from "./forts.js";
import { bases, flying } from "./missiles.js";

// ===================== DIAGNOSTIC =====================
// /arsenal:diagnostic : tout ce qu'il faut pour comprendre un problème, dans un champ à copier.
/** @param {any} p */
export function rapport(p) {
  const B = jeu.b, T = jeu.t, C = charge(), l = erreurs(), i = quiet(() => p.clientSystemInfo);
  return [
    `Arsenal v${VERSION} ${EN ? "en" : "fr"}`, `${i?.platformType ?? "?"} ${i?.memoryTier ?? ""}`.trim(), `${gens().length} ${EN ? "player(s)" : "joueur(s)"}`,
    B ? `${EN ? "match" : "partie"} ${B.camp ? "camp" : B.opts?.type ?? ""} ${B.phase} ${B.ecoule ?? 0}s` : T ? `TNT Wars ${T.ph}` : EN ? "no match" : "pas de partie",
    `${tousForts().length} bases, ${bases.length} batteries, ${flying.length} ${EN ? "in flight" : "en vol"}`,
    C.tours === undefined ? "" : `${C.tours}/20 ${EN ? "ticks per second" : "tours par seconde"}${C.l.slice(0, 5).map((o) => `, ${o.nom} ${o.part}% (${o.pire} ms)`).join("")}`,
    l.length ? `${EN ? "errors" : "erreurs"} : ` + l.slice(0, 12).map((e) => `[${e.n}x] ${e.t}`).join(" ; ") : EN ? "no error" : "aucune erreur",
  ].filter(Boolean).join(" | ").replace(/§./g, "").slice(0, 3000);
}
/** @param {any} p */
export async function diagnostic(p) {
  const t = rapport(p), l = erreurs(); console.warn("[Arsenal] " + t); state(p).menu = system.currentTick + 100000;
  try {
    const F = new ModalFormData().title("Diagnostic");
    F.label(l.length ? (EN ? `§6${l.length} error(s) noted since the world was opened.` : `§6${l.length} erreur(s) notée(s) depuis l'ouverture du monde.`) : (EN ? "§aNo error since the world was opened." : "§aAucune erreur depuis l'ouverture du monde."));
    for (const e of l.slice(0, 6)) F.label(`§8[${e.n}x] §f${String(e.t).slice(0, 300)}`); // la case à copier ne défile pas : les erreurs sont aussi écrites en entier
    await F.textField(EN ? "Click in the box, Ctrl+A then Ctrl+C, and paste it in your report." : "Clique dans la case, Ctrl+A puis Ctrl+C, et colle le tout dans ton signalement.", "", { defaultValue: t })
      .submitButton(EN ? "Close" : "Fermer").show(p);
  } finally { if (p.isValid) state(p).menu = system.currentTick + 8; }
}
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => {
  reg.registerCommand({ name: "arsenal:diagnostic", description: "Show the latest errors, to copy into a report / Montrer les dernières erreurs, à copier dans un signalement", permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false }, (o) => {
    const p = /** @type {any} */ (o.sourceEntity); if (p?.typeId !== "minecraft:player") return { status: CustomCommandStatus.Failure };
    system.runTimeout(() => diagnostic(p).catch(() => hud(p, EN ? "§cClose the chat, then try again" : "§cFerme le chat, puis réessaie", 60)), 4); return { status: CustomCommandStatus.Success };
  });
});
