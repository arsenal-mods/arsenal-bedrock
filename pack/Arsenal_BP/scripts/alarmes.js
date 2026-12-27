import { boucles } from "./erreurs.js";
import { world, system } from "@minecraft/server";
import { gens, own, sound, state, monde } from "./main.js";
import { bases, flying, jammed, flat, top } from "./missiles.js";
import { friend, eta, sees } from "./radar.js";
import { hostile } from "./hostile.js";
import { cfg } from "./reglages.js";
import { terre } from "./etat.js";
import { jeu } from "./equipes.js";
const boucle = boucles("alarmes");

// ===================== ALARMES =====================
const SIGNAL = [["sirene", 150], ["alarme_combat", 50], ["corne", 92]];
/** @type {Map<any, any>} */
const posts = new Map();
boucle(() => {
  const now = system.currentTick;
  if (!flying.length && !posts.size) return;
  for (const b of bases) {
    if (b.k !== "radar" || jammed(b)) continue;
    let first, t = 1e9;
    const near = cfg(b, "seuil");
    for (const m of flying) { if (m.phase === "crash" || !hostile(b, m) || flat(m.to, b) > near || !sees(b, m)) continue; const e = eta(m); if (m.plane && m.rem < -8) continue; if (e < t) { t = e; first = m; } }
    let s = posts.get(b);
    if (!first) {
      if (s && now - s.last > 70) { posts.delete(b); if (cfg(b, "fin") && cfg(b, "alarme") < 3) sound(monde(b.d), "fin_alerte", top(b, 2), cfg(b, "volume"), 1); }
      continue;
    }
    if (!s) posts.set(b, (s = { last: now, next: 0, beep: 0 }));
    s.last = now;
    const kind = SIGNAL[cfg(b, "alarme")];
    if (kind && now >= s.next) { s.next = now + Number(kind[1]); sound(monde(b.d), String(kind[0]), top(b, 2), cfg(b, "volume"), 1); }
    if (t > 12 && now >= s.beep) { s.beep = now + 60; crew(b, (p) => { if (flat(p.location, first.to) < 140) own(p, "radar_alerte", 0.5); }); }
  }
}, 4);
const crew = (b, f) => { for (const p of gens()) if (p.dimension.id === b.d && friend(b.o, p.id)) f(p); };
/** Un radar du propriétaire est-il en alerte ? (voyants rouges) */
export const alert = (b) => { for (const [r] of posts) if (r === b || (r.d === b.d && friend(r.o, b.o) && flat(r, b) < 600)) return true; return false; };

/** Compte à rebours sonore pour qui se trouve sous la menace : la cadence suit le temps restant, puis son continu */
boucle(() => {
  if (!flying.length) return;
  const now = system.currentTick;
  for (const p of gens()) {
    const s = /** @type {any} */ (state(p));
    if (now < (s.bipAt ?? 0) || s.fpv) continue;
    let t = 99;
    for (const m of flying) {
      if (m.phase === "crash" || m.fpv || m.mute || m.dim.id !== p.dimension.id || flat(m.to, p.location) > 130 || (m.plane && (friend(p.id, m.oid) || m.phase === "approche" || m.rem < 0))) continue;
      t = Math.min(t, eta(m));
    }
    if (t > 9) continue;
    if (t < 0.9) { own(p, "approche_fin", jeu.b && terre(p) ? 0.18 : 0.55); s.bipAt = now + 24; } else { own(p, "approche", jeu.b && terre(p) ? 0.12 : 0.5); s.bipAt = now + Math.max(2, Math.round(t * 2.1)); }
  }
}, 1);
