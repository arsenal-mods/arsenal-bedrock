import sys; sys.path.insert(0,'/opt/arsenal/fabrication')
from pb33 import F
f=F('main.js')
# ---- durée des duels : facteur appliqué seulement contre un joueur
for k,v in(('pistolet','.67'),('smg','.7'),('fusil_assaut','.52'),('mitrailleuse','.46'),('minigun','.24'),('dmr','.43')):
    i=f.t.index(f'"arsenal:{k}":',f.t.index('export const GUNS')); j=f.t.index('dmg:',i); f.t=f.t[:j]+f'pj: {v}, '+f.t[j:]
f.r('clip: "arsenal:chargeur_smg", mag: 40, every: 1, pj: .7, dmg: 3.5, range: 64,','clip: "arsenal:chargeur_smg", mag: 40, every: 1, pj: .7, dmg: 3.5, range: 46, court: true, mobile: true,')
f.r('pj: .46, dmg: 10, range: 140, speed: 34, spread: 1.5,','pj: .46, dmg: 10, range: 140, speed: 34, appui: true, spread: 3.4,')
f.r('loop: 160, tail: 1, rec: 0.3','loop: 160, chauffe: 110, tail: 1, rec: 0.3')
f.r('hurt(e, g.dmg * b.power * fall * (head ? 2.2 : legs ? 0.7 : 1), b.owner, head, g.ap);','hurt(e, g.dmg * b.power * fall * (head ? 2.2 : legs ? 0.7 : 1) * (e.typeId === "minecraft:player" ? (g.pj ?? 1) / (jeu.b || jeu.t ? g.rare ?? 1 : 1) : 1), b.owner, head, g.ap);')
f.r('fall = gone < g.range / 3 ? 1 : Math.max(0.4,','fall = gone < g.range / 3 ? 1 : Math.max(g.court ? 0.15 : 0.4,')
f.r('''  if (g.dmg) g.dmg *= k;''','''  if (g.dmg) g.dmg *= k;
  g.rare = k; // en partie, une arme rare ne tape pas plus fort sur un joueur''')
# chaque pièce a son défaut
f.r('if (m.c === 1) { g.quiet = true; g.range *= 0.85; }','if (m.c === 1) { g.quiet = true; g.range *= 0.85; }\n  if (m.c === 2 && g.dmg) g.range *= 0.92; if (m.c === 3) g.hipK *= 1.35; if (m.a === 1) g.reload = Math.round(g.reload * 1.1);')
f.r('if (m.b === 1 && !g.projectile) { g.pierce','if (m.b === 1 && !g.projectile) { g.dmg *= 0.9; g.pierce')
f.r('if (m.b === 3) { g.he = true; g.dmg *= 0.85; }','if (m.b === 3) { g.he = true; g.dmg *= 0.7; }')
f.r('if (m.m === 1) g.mag = Math.round(g.mag * 1.5);','if (m.m === 1) { g.mag = Math.round(g.mag * 1.5); g.reload = Math.round(g.reload * 1.25); }')
f.r('if (m.m === 2) g.reload = Math.round(g.reload * 0.7);','if (m.m === 2) { g.reload = Math.round(g.reload * 0.7); if (g.mag > 9) g.mag = Math.round(g.mag * 0.9); }')
for a,b in(('d: "Recul -40 %"','d: "Recul -40 %, portée -8 %"'),('d: "Portée +35 %, dégâts +8 %"','d: "Portée +35 %, dégâts +8 %, moins précis à la hanche"'),('d: "Recul -30 %, dispersion -15 %"','d: "Recul -30 %, dispersion -15 %, rechargement +10 %"'),('d: "Tir à la hanche deux fois plus précis"','d: "Tir à la hanche deux fois plus précis, mais le point rouge se voit"'),('d: "+50 % de munitions"','d: "+50 % de munitions, rechargement +25 %"'),('d: "Rechargement 30 % plus court"','d: "Rechargement 30 % plus court, 10 % de balles en moins"'),('moitié moins arrêtée par les gilets"','moitié moins arrêtée par les gilets, dégâts -10 %"'),('d: "Petite explosion à chaque impact"','d: "Petite explosion à chaque impact, dégâts -30 %"')): f.r(a,b)
# tir : appui, mouvement, recul appris, chauffe
f.r('* (moving && !aim ? 1.35 : 1)','* (g.appui && aim && !moving ? 0.55 : 1) * (moving && !aim && !g.mobile ? 1.35 : 1)')
f.r('s.ry += rnd(2) * g.side * calm;','s.ry += (id === "arsenal:fusil_assaut" ? Math.sin(s.n * 0.55) * 0.8 + rnd(0.25) : rnd(2)) * g.side * calm; // le fusil d\'assaut suit toujours le même dessin')
f.r('''  const id = s.firing, g = G(p, id);
  if (now < s.next) return;''','''  const id = s.firing, g = G(p, id);
  if (now < s.next) return;
  if (g.chauffe) { s.chaud = Math.max(0, (s.chaud ?? 0) - Math.max(0, now - (s.chaudT ?? now) - 1) * 0.8) + 1; s.chaudT = now; if (now % 8 === 0) quiet(() => p.addEffect("slowness", 14, { amplifier: 1, showParticles: false })); if (s.chaud > g.chauffe) { release(p, s); s.next = now + 50; s.chaud = g.chauffe * 0.35; s.chaudT = now + 50; sound(p.dimension, "vapeur", p.location, 1.2); hud(p, "§6Canons brûlants : deux secondes et demie de repos", 50); return; } }''')
# verrouillage : la cible l'entend aussi
f.r('own(p, "verrou", 1); }\n','own(p, "verrou", 1); prevenir(best, 1); }\n')
f.r('else if (!s.lock.ready && now % 4 === 0) own(p, "bip", 0.6, 1.2);','else if (!s.lock.ready && now % 4 === 0) { own(p, "bip", 0.6, 1.2); prevenir(best, 0); }')
# antimatériel : trait visible de tous ; laser et désignateur visibles
f.r('''  const m = muzzle(p, view, 1.9);
  fx(dim, "fumee_canon", m, { direction: view });''','''  const m = muzzle(p, view, 1.9);
  fx(dim, "fumee_canon", m, { direction: view });
  if (g.heavy) for (let i = 2; i < 22; i++) fx(dim, "sillage_feu", add(p.getHeadLocation(), mul(view, i * 5)), { direction: view });''')
# ---- grenades et C4 : ce qui vole est remplacé à l'arrêt par un objet neuf, immobile, que l'écran ne peut plus faire descendre
f.r('''function follow(o) {''','''/** Hauteur de neige, de tapis ou de feuilles mortes à cet endroit : l'objet se pose dessus, pas dedans */
function dessus(dim, w) {
  const b = quiet(() => dim.getBlock(w)); if (!b || b.isAir) return 0; const t = b.typeId, y = w.y - b.location.y;
  const h = /snow_layer/.test(t) ? (Number(quiet(() => b.permutation.getState("height")) ?? 0) + 1) / 8 : /carpet|leaf_litter|pale_moss|lily_pad|flowerbed|petals/.test(t) ? 0.07 : 0;
  return h > y ? h - y : 0;
}
/** Remplace l'entité en vol par une neuve : sans vitesse passée, le client l'affiche exactement là où elle est */
function neuve(dim, type, w, vieille) {
  if (vieille) { live.delete(vieille.id); quiet(() => vieille.remove()); }
  const e = quiet(() => dim.spawnEntity(type, w)); if (e) { live.add(e.id); quiet(() => e.clearVelocity()); } return e;
}
const prevenir = (e, pret) => { if (e?.typeId === "minecraft:player") { own(e, pret ? "alerte_critique" : "bip", pret ? 0.7 : 0.5, pret ? 1.3 : 0.8); if (pret) hud(e, "§c§lMISSILE VERROUILLÉ SUR TOI §r§7mets-toi à couvert", 40); } };
function follow(o) {
  if (o.rest) { // posée : on ne la pousse plus jamais
    if (o.pose && o.entity?.isValid) { if (o.age % 10 === 0) quiet(() => o.entity.teleport(o.pos)); return; }
    o.pose = true; o.pos = add(o.pos, { x: 0, y: dessus(o.dim, o.pos), z: 0 }); o.entity = neuve(o.dim, o.type, o.pos, o.entity); quiet(() => { o.entity?.setProperty("arsenal:vol", 0); o.entity?.setRotation({ x: 0, y: (o.age * 47) % 360 }); }); return;
  } else if (o.pose) { o.pose = false; quiet(() => o.entity?.setProperty("arsenal:vol", 1)); }''')
f.r('o.pos = add(o.pos, o.vel); follow(o); return true; }\n  const n','o.pos = add(o.pos, o.vel); quiet(() => { o.entity?.clearVelocity(); o.entity?.teleport(o.pos, { keepVelocity: false }); }); return true; }\n  const n')
f.r('''  if (o.entity) { live.delete(o.entity.id); if (o.entity.isValid) { packs.set(c.id, o.entity); quiet(() => { o.entity.clearVelocity(); o.entity.teleport(center(c), { rotation: { x: 0, y: 0 } }); o.entity.setProperty("arsenal:face", FACES[c.f] ?? 1); }); } }
''','''  if (o.entity) { live.delete(o.entity.id); quiet(() => o.entity.remove()); o.entity = undefined; }
  if (!body && c.f === "Up") c.y += dessus(o.dim, center(c));
''')
f.r('if (now % 20 === 0) fx(dim, "voyant", center(c));','if (now % 20 === 0) fx(dim, "voyant", add(center(c), { x: n[0] * 0.15, y: n[1] * 0.15, z: n[2] * 0.15 })); if (now % 40 === 7) quiet(() => packs.get(c.id)?.teleport(center(c)));')
f.r('?.find((x) => ![...packs.values()].some((y) => y?.id === x.id)) ??','?.find((x) => !live.has(x.id) && ![...packs.values()].some((y) => y?.id === x.id)) ??')
f.r('wall = quiet(() => dim.getBlock({ x: Math.floor(c.x - n[0] * 0.2), y: Math.floor(c.y - n[1] * 0.2), z: Math.floor(c.z - n[2] * 0.2) }))','wall = quiet(() => { const w = { x: Math.floor(c.x - n[0] * 0.2), y: Math.floor(c.y - n[1] * 0.2), z: Math.floor(c.z - n[2] * 0.2) }, b = dim.getBlock(w); return b?.isAir && c.f === "Up" ? dim.getBlock({ ...w, y: Math.floor(c.y - 0.6) }) : b; })')
# grenade à main : dégoupiller en étant accroupi, puis choisir l'instant
f.r('''  if (system.currentTick < s.next) return;
  s.next = system.currentTick + 18;
  sound(p.dimension, "goupille", p.location, 1);''','''  if (system.currentTick < s.next) return;
  if (kind === "grenade" && p.isSneaking && !s.cuire) { // dégoupillée, gardée en main
    s.next = system.currentTick + 6; s.cuire = system.currentTick; sound(p.dimension, "goupille", p.location, 1); const t0 = s.cuire;
    const run = system.runInterval(() => { const a = system.currentTick - t0; if (!p.isValid || s.cuire !== t0) return system.clearRun(run); if (held(p)?.typeId !== item || a >= FLIGHT.grenade.life) { system.clearRun(run); s.cuire = 0; consume(p, item); explode(p.dimension, add(p.location, { x: 0, y: 1, z: 0 }), "grenade", p); return; } if (a % 10 === 0) { own(p, "bip", 0.6, 1 + a / 90); hud(p, `§6Dégoupillée §f${((FLIGHT.grenade.life - a) / 20).toFixed(1)} s §8- utilise pour lancer`, 12); } }, 2); return;
  }
  const deja = kind === "grenade" && s.cuire ? system.currentTick - s.cuire : 0; s.cuire = 0;
  s.next = system.currentTick + 18;
  if (!deja) sound(p.dimension, "goupille", p.location, 1);''')
f.r('launch(p, kind, norm(add(p.getViewDirection(), { x: 0, y: 0.14, z: 0 })), p.getViewDirection());','launch(p, kind, norm(add(p.getViewDirection(), { x: 0, y: 0.14, z: 0 })), p.getViewDirection()); if (deja) shots[shots.length - 1].age = Math.min(FLIGHT.grenade.life - 4, deja + 6);')
# lacrymogène : fait sortir, sans jamais tuer
f.r('else if (id === "arsenal:detonateur") triggerC4(source);\n});','else if (id === "arsenal:detonateur") triggerC4(source);\n});\nexport const chargesDe = (p) => charges.filter((c) => c.o === p.id && !c.fired).length;')
f.w()
print([l for l in open('/opt/arsenal/fabrication/src/main.js').read().split('\n') if 'equipes.js' in l][:2])
f=F('plus.js')
f.r('    if (m.off || now < (m.arm ?? 0)','    if (jeu.b && !m.off && now >= (m.arm ?? 0) && now % 12 < 4) for (const q of gens()) if (q.dimension.id === m.d && q.id !== m.o && !friend(m.o, q.id) && len(sub(q.location, m)) < 4.2) own(q, "bip", 0.9, 1.6); // un bip à trois blocs : une chance de s\'arrêter\n    if (m.off || now < (m.arm ?? 0)')
f.r('s.next = now + 52;','s.next = now + 62;')
f.w()
