package arsenal;

import com.google.gson.*;
import net.minecraft.core.*;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.*;
import net.minecraft.nbt.*;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.*;
import net.minecraft.network.protocol.game.*;
import net.minecraft.resources.*;
import net.minecraft.server.level.*;
import net.minecraft.sounds.*;
import net.minecraft.util.Mth;
import net.minecraft.world.*;
import net.minecraft.world.damagesource.*;
import net.minecraft.world.effect.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Enemy;
import net.minecraft.world.entity.player.*;
import net.minecraft.world.item.*;
import net.minecraft.world.item.component.*;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.*;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.phys.*;
import net.minecraft.world.phys.shapes.*;
import net.minecraft.world.scores.*;
import net.minecraft.world.scores.criteria.ObjectiveCriteria;
import org.mozilla.javascript.*;
import org.mozilla.javascript.Context;
import java.nio.file.*;
import java.util.*;

/** H : tout ce que les scripts demandent à Minecraft Java. */
public final class Pont {
    interface Fn { Object a(Object[] a); }
    /** Objet Java confié aux scripts, qui ne peuvent que le rendre. */
    static final class P extends ScriptableObject { Object o; P(Object o) { this.o = o; } public String getClassName() { return "Poignee"; } }
    private final Scripts S; private final ScriptableObject h; private final Map<UUID, Scriptable> js = new HashMap<>(); private final Map<ServerLevel, P> niveaux = new IdentityHashMap<>(); final Donnees dyn;
    final List<JsonObject> commandes = new ArrayList<>();
    Pont(Scripts s) { S = s; h = new NativeObject(); h.setParentScope(s.g); dyn = s.serveur.overworld() == null ? new Donnees() : s.serveur.overworld().getDataStorage().computeIfAbsent(new net.minecraft.world.level.saveddata.SavedData.Factory<>(Donnees::new, Donnees::lit, null), "arsenal_scripts"); monde(); blocs(); objets(); entites(); joueurs(); divers(); }
    ScriptableObject objet() { return h; }
    private void f(String n, Fn k) { ScriptableObject.putProperty(h, n, new BaseFunction() { public Object call(Context c, Scriptable s, Scriptable t, Object[] a) { try { return k.a(a); } catch (RhinoException e) { throw e; } catch (RuntimeException e) { throw ScriptRuntime.constructError("Error", n + " : " + e.getMessage()); } } public String getFunctionName() { return n; } }); }
    // ---------- conversions
    static double d(Object o) { return o instanceof Number n ? n.doubleValue() : o instanceof Boolean b ? (b ? 1 : 0) : o == null || o == Undefined.instance ? 0 : Context.toNumber(o); }
    static int i(Object o) { return o instanceof Integer n ? n : (int) d(o); }
    static boolean b(Object o) { return o instanceof Boolean x ? x : Context.toBoolean(o); }
    static String s(Object o) { return o == null || o == Undefined.instance ? null : o.toString(); }
    @SuppressWarnings("unchecked") static <T> T p(Object o) { return o instanceof P q ? (T) q.o : null; }
    Object tab(Object... v) { return S.cx.newArray(S.g, v); }
    static Set<String> noms(Object o) { if (!(o instanceof NativeArray a)) return null; Set<String> r = new HashSet<>(); for (Object x : a) r.add(x.toString()); return r; }
    ServerLevel niv(Object o) { return p(o); }
    P niveau(ServerLevel l) { return niveaux.computeIfAbsent(l, P::new); }
    static ResourceLocation rl(String s) { return ResourceLocation.parse(s); }

    // ---------- entités vues par les scripts
    public Scriptable js(Entity e) {
        if (e == null) return null; Scriptable s = js.get(e.getUUID());
        if (s != null) { P h = (P) ScriptableObject.getProperty(s, "h"); if (h.o != e) { h.o = e; ScriptableObject.putProperty(s, "dead", false); } return s; }
        s = (Scriptable) S.appel("entite", new P(e), Vanilla.creature(e.getType()), e.getUUID().toString()); if (s != null) js.put(e.getUUID(), s); if (e instanceof EntiteArsenal x && x.boss > 0) boss.add(e); return s;
    }
    final Set<Entity> boss = new HashSet<>(); String nomBrut(Entity e) { return nomsBruts.getOrDefault(e.getUUID(), ""); }
    void oublie(Entity e) { nomsBruts.remove(e.getUUID()); if (js.remove(e.getUUID()) != null) S.appel("oublie", e.getUUID().toString()); }
    Scriptable connu(Entity e) { return js.get(e.getUUID()); }
    static boolean valide(Entity e) { return e != null && (e instanceof ServerPlayer p ? !p.hasDisconnected() : !e.isRemoved()); }

    // ---------- blocs chargés
    private ServerLevel dl; private long dk; private LevelChunk dc; private int dt = -1;
    LevelChunk chunk(ServerLevel l, int x, int z) { long k = ChunkPos.asLong(x >> 4, z >> 4); int t = S.serveur.getTickCount(); if (l == dl && k == dk && dt == t && dc != null) return dc; LevelChunk c = l.getChunkSource().getChunkNow(x >> 4, z >> 4); dl = l; dk = k; dc = c; dt = t; return c; }
    BlockState etat(ServerLevel l, int x, int y, int z) { if (y < l.getMinBuildHeight() || y >= l.getMaxBuildHeight()) return Blocks.AIR.defaultBlockState(); LevelChunk c = chunk(l, x, z); if (c == null) return null; LevelChunkSection q = c.getSection(c.getSectionIndex(y)); return q.hasOnlyAir() ? Blocks.AIR.defaultBlockState() : q.getBlockState(x & 15, y & 15, z & 15); }
    private static boolean liant(BlockState s) { Block b = s.getBlock(); return b instanceof IronBarsBlock || b instanceof FenceBlock || b instanceof WallBlock || b instanceof StairBlock; }
    boolean pose(ServerLevel l, int x, int y, int z, BlockState s) {
        if (chunk(l, x, z) == null || y < l.getMinBuildHeight() || y >= l.getMaxBuildHeight()) return false; BlockPos p = new BlockPos(x, y, z); if (liant(s)) s = Block.updateFromNeighbourShapes(s, l, p); BlockState a = l.getBlockState(p); if (a == s) return true;
        boolean liq = !s.getFluidState().isEmpty() || !a.getFluidState().isEmpty(); l.setBlock(p, s, liq || s.getBlock() instanceof BaseFireBlock ? 3 : liant(a) || liant(s) ? 3 : 2 | 16); return true;
    }

    private void monde() {
        f("log", a -> { Arsenal.LOG.info("{}", s(a[0])); return null; }); f("err", a -> { Arsenal.erreur(s(a[0])); return null; }); f("now", a -> System.nanoTime() / 1e6);
        f("dim", a -> { ServerLevel l = S.serveur.getLevel(ResourceKey.create(Registries.DIMENSION, rl(s(a[0]).replace("minecraft:nether", "minecraft:the_nether")))); return l == null ? null : niveau(l); }); f("dimNom", a -> niv(a[0]).dimension().location().toString().replace("the_nether", "nether"));
        f("bas", a -> niv(a[0]).getMinBuildHeight()); f("haut", a -> niv(a[0]).getMaxBuildHeight());
        f("joueurs", a -> { List<Object> l = new ArrayList<>(); for (ServerPlayer p : S.serveur.getPlayerList().getPlayers()) if (!p.hasDisconnected()) l.add(js(p)); return tab(l.toArray()); });
        f("parId", a -> { try { UUID u = UUID.fromString(s(a[0])); for (ServerLevel l : S.serveur.getAllLevels()) { Entity e = l.getEntity(u); if (e != null) return js(e); } } catch (IllegalArgumentException e) { return null; } return null; });
        f("heure", a -> (double) (S.serveur.overworld().getDayTime() % 24000)); f("setHeure", a -> { ServerLevel l = S.serveur.overworld(); l.setDayTime(l.getDayTime() / 24000 * 24000 + (long) d(a[0])); return null; }); f("jour", a -> (double) (S.serveur.overworld().getDayTime() / 24000));
        f("spawnMonde", a -> { BlockPos p = S.serveur.overworld().getSharedSpawnPos(); return tab(p.getX(), p.getY(), p.getZ()); });
        f("meteo", a -> { ServerLevel l = niv(a[0]); int t = Math.max(1, i(a[2])); if (i(a[2]) == 0) t = 6000 + l.random.nextInt(6000); switch (s(a[1])) { case "Clear" -> l.setWeatherParameters(t, 0, false, false); case "Rain" -> l.setWeatherParameters(0, t, true, false); default -> l.setWeatherParameters(0, t, true, true); } return null; }); f("quelleMeteo", a -> niv(a[0]).isThundering() ? "Thunder" : niv(a[0]).isRaining() ? "Rain" : "Clear");
        f("regle", a -> regle(s(a[0]), null)); f("setRegle", a -> regle(s(a[0]), a[1]));
        // valeurs gardées par les scripts
        f("dyn", a -> { Tag t = tiroir(a[0]).get(s(a[1])); return t instanceof StringTag q ? q.getAsString() : t instanceof NumericTag n ? (t instanceof ByteTag ? (Object) (n.getAsByte() != 0) : (Object) n.getAsDouble()) : null; });
        f("setDyn", a -> { CompoundTag c = tiroir(a[0]); String k = s(a[1]); Object v = a[2]; if (v == null || v == Undefined.instance) c.remove(k); else if (v instanceof Boolean q) c.putBoolean(k, q); else if (v instanceof Number n) c.putDouble(k, n.doubleValue()); else c.putString(k, v.toString()); dyn.setDirty(); return null; });
        f("dynIds", a -> { JsonArray l = new JsonArray(); tiroir(a[0]).getAllKeys().forEach(l::add); return l.toString(); });
        // zones gardées chargées
        f("zone", a -> { ServerLevel l = niv(a[1]); int x = i(a[2]), z = i(a[3]), X = i(a[4]), Z = i(a[5]); List<ChunkPos> c = new ArrayList<>(); for (int u = x; u <= X; u++) for (int v = z; v <= Z; v++) c.add(new ChunkPos(u, v)); zones.put(s(a[0]), new Zone(l, c)); for (ChunkPos q : c) l.getChunkSource().addRegionTicket(TICKET, q, 2, s(a[0])); return null; });
        f("zonePrete", a -> { Zone z = zones.get(s(a[0])); if (z == null) return true; for (ChunkPos q : z.c) if (z.l.getChunkSource().getChunkNow(q.x, q.z) == null) return false; return true; });
        f("sansZone", a -> { Zone z = zones.remove(s(a[0])); if (z != null) for (ChunkPos q : z.c) z.l.getChunkSource().removeRegionTicket(TICKET, q, 2, s(a[0])); return null; });
        // tableau des scores
        f("objectif", a -> { Scoreboard b = S.serveur.getScoreboard(); Objective o = b.getObjective(s(a[0])); int m = i(a[2]); if (m == 1) { if (o != null) return false; b.addObjective(s(a[0]), ObjectiveCriteria.DUMMY, Texte.de(s(a[1])), ObjectiveCriteria.RenderType.INTEGER, true, null); return true; } if (m == 2) { if (o == null) return false; b.removeObjective(o); return true; } return o != null; });
        f("score", a -> { Scoreboard b = S.serveur.getScoreboard(); Objective o = b.getObjective(s(a[0])); if (o == null) return null; var q = b.getOrCreatePlayerScore(ScoreHolder.forNameOnly(s(a[1])), o); q.set(i(a[2])); q.display(Texte.de(s(a[1]))); return null; });
        f("lisScore", a -> { Scoreboard b = S.serveur.getScoreboard(); Objective o = b.getObjective(s(a[0])); if (o == null) return null; var q = b.getPlayerScoreInfo(ScoreHolder.forNameOnly(s(a[1])), o); return q == null ? null : q.value(); });
        f("sansScore", a -> { Scoreboard b = S.serveur.getScoreboard(); Objective o = b.getObjective(s(a[0])); if (o != null) b.resetSinglePlayerScore(ScoreHolder.forNameOnly(s(a[1])), o); return o != null; });
        f("scores", a -> { Scoreboard b = S.serveur.getScoreboard(); Objective o = b.getObjective(s(a[0])); JsonArray l = new JsonArray(); if (o != null) for (PlayerScoreEntry e : b.listPlayerScores(o)) l.add(e.owner()); return l.toString(); });
        f("affiche", a -> { Scoreboard b = S.serveur.getScoreboard(); DisplaySlot q = switch (s(a[0])) { case "BelowName" -> DisplaySlot.BELOW_NAME; case "List" -> DisplaySlot.LIST; default -> DisplaySlot.SIDEBAR; }; Objective o = a[1] == null ? null : b.getObjective(s(a[1])); if (o != null) o.setNumberFormat(null); b.setDisplayObjective(q, o); return null; });
    }
    record Zone(ServerLevel l, List<ChunkPos> c) {} private final Map<String, Zone> zones = new HashMap<>(); static final TicketType<String> TICKET = TicketType.create("arsenal", Comparator.<String>naturalOrder());
    private CompoundTag tiroir(Object o) { Entity e = o == null ? null : p(o); if (e instanceof EntiteArsenal x) return x.dyn; String k = e == null ? "monde" : e.getUUID().toString(); if (!dyn.t.contains(k)) dyn.t.put(k, new CompoundTag()); return dyn.t.getCompound(k); }
    private Object regle(String k, Object v) {
        GameRules r = S.serveur.getGameRules(); GameRules.Key<GameRules.BooleanValue> b = switch (k) { case "doDayLightCycle" -> GameRules.RULE_DAYLIGHT; case "doMobSpawning" -> GameRules.RULE_DOMOBSPAWNING; case "doTileDrops" -> GameRules.RULE_DOBLOCKDROPS; case "doMobLoot" -> GameRules.RULE_DOMOBLOOT; case "doEntityDrops" -> GameRules.RULE_DOENTITYDROPS; case "doWeatherCycle" -> GameRules.RULE_WEATHER_CYCLE; case "doFireTick" -> GameRules.RULE_DOFIRETICK; case "keepInventory" -> GameRules.RULE_KEEPINVENTORY; case "mobGriefing" -> GameRules.RULE_MOBGRIEFING; case "fallDamage" -> GameRules.RULE_FALL_DAMAGE; case "fireDamage" -> GameRules.RULE_FIRE_DAMAGE; case "drowningDamage" -> GameRules.RULE_DROWNING_DAMAGE; case "freezeDamage" -> GameRules.RULE_FREEZE_DAMAGE; case "naturalRegeneration" -> GameRules.RULE_NATURAL_REGENERATION; case "doImmediateRespawn" -> GameRules.RULE_DO_IMMEDIATE_RESPAWN; case "doInsomnia" -> GameRules.RULE_DOINSOMNIA; case "showDeathMessages" -> GameRules.RULE_SHOWDEATHMESSAGES; case "sendCommandFeedback" -> GameRules.RULE_SENDCOMMANDFEEDBACK; case "commandBlockOutput" -> GameRules.RULE_COMMANDBLOCKOUTPUT; default -> null; };
        if (k.equals("pvp")) { if (v != null) S.serveur.setPvpAllowed(b(v)); return S.serveur.isPvpAllowed(); } if (k.equals("playersSleepingPercentage")) { if (v != null) r.getRule(GameRules.RULE_PLAYERS_SLEEPING_PERCENTAGE).set(i(v), S.serveur); return r.getInt(GameRules.RULE_PLAYERS_SLEEPING_PERCENTAGE); } if (k.equals("randomTickSpeed")) { if (v != null) r.getRule(GameRules.RULE_RANDOMTICKING).set(i(v), S.serveur); return r.getInt(GameRules.RULE_RANDOMTICKING); }
        if (b == null) return true; if (v != null) r.getRule(b).set(b(v), S.serveur); return r.getBoolean(b);
    }

    private void blocs() {
        f("block", a -> { BlockState s = etat(niv(a[0]), i(a[1]), i(a[2]), i(a[3])); return s == null ? -1 : Block.getId(s); }); f("charge", a -> chunk(niv(a[0]), i(a[1]), i(a[2])) != null); f("desc", a -> { BlockState s = Block.stateById(i(a[0])); return tab(Vanilla.type(s), Vanilla.etats(s), Vanilla.drapeaux(s)); });
        f("resolve", a -> { BlockState s = Vanilla.resout(s(a[0]), JsonParser.parseString(s(a[1])).getAsJsonObject()); return s == null ? -1 : Block.getId(s); }); f("hasBlock", a -> Vanilla.bloc(s(a[0])) != null); f("setBlock", a -> pose(niv(a[0]), i(a[1]), i(a[2]), i(a[3]), Block.stateById(i(a[4]))));
        f("composant", a -> composant(etat(niv(a[0]), i(a[1]), i(a[2]), i(a[3])))); f("composantDe", a -> composant(Block.stateById(i(a[0]))));
        f("sommet", a -> { ServerLevel l = niv(a[0]); int x = i(a[1]), z = i(a[2]); LevelChunk c = chunk(l, x, z); if (c == null) return -99999; int y = Math.min(i(a[3]), c.getHeight(Heightmap.Types.WORLD_SURFACE, x & 15, z & 15)); for (; y >= l.getMinBuildHeight(); y--) { BlockState s = etat(l, x, y, z); if (s.isAir()) continue; if (Vanilla.solide(s) || s.getBlock() instanceof LiquidBlock || s.getBlock() instanceof LeavesBlock) return y; } return -99999; });
        f("rayon", a -> { Object[] r = rayon(niv(a[0]), d(a[1]), d(a[2]), d(a[3]), d(a[4]), d(a[5]), d(a[6]), d(a[7]), b(a[8]), b(a[9])); return r == null ? null : tab(r); });
        f("remplit", a -> { ServerLevel l = niv(a[0]); int[] v = boite(a); if (!libre(l, v)) return -1; BlockState s = Block.stateById(i(a[7])); Set<String> inc = noms(a[8]), exc = noms(a[9]); int n = 0; for (int x = v[0]; x <= v[3]; x++) for (int z = v[2]; z <= v[5]; z++) for (int y = v[1]; y <= v[4]; y++) { if (inc != null || exc != null) { String t = Vanilla.type(etat(l, x, y, z)); if (inc != null && !inc.contains(t) || exc != null && exc.contains(t)) continue; } if (pose(l, x, y, z, s)) n++; } return n; });
        f("cherche", a -> { ServerLevel l = niv(a[0]); int[] v = boite(a); if (!libre(l, v)) return null; Set<String> inc = noms(a[7]), exc = noms(a[8]); List<Object> r = new ArrayList<>(); for (int x = v[0]; x <= v[3]; x++) for (int z = v[2]; z <= v[5]; z++) for (int y = v[1]; y <= v[4]; y++) { String t = Vanilla.type(etat(l, x, y, z)); if (inc != null && !inc.contains(t) || exc != null && exc.contains(t)) continue; r.add(x); r.add(y); r.add(z); } return tab(r.toArray()); });
        f("blockInv", a -> { ServerLevel l = niv(a[0]); if (chunk(l, i(a[1]), i(a[3])) == null) return null; BlockPos p = new BlockPos(i(a[1]), i(a[2]), i(a[3])); BlockState s = l.getBlockState(p); if (s.getBlock() instanceof ChestBlock c) { Container q = ChestBlock.getContainer(c, s, l, p, true); return q == null ? null : new P(q); } return l.getBlockEntity(p) instanceof Container c ? new P(c) : null; });
        f("explose", a -> explose(niv(a[0]), d(a[1]), d(a[2]), d(a[3]), (float) d(a[4]), b(a[5]), b(a[6]), b(a[7]), p(a[8])));
        f("copie", a -> copie(s(a[0]), niv(a[1]), new int[]{i(a[2]), i(a[3]), i(a[4]), i(a[5]), i(a[6]), i(a[7])}, b(a[8]))); f("colle", a -> colle(s(a[0]), niv(a[1]), i(a[2]), i(a[3]), i(a[4]))); f("aCopie", a -> copies.containsKey(s(a[0])) || Files.exists(fichier(s(a[0]))));
        f("sansCopie", a -> { boolean k = copies.remove(s(a[0])) != null; try { k |= Files.deleteIfExists(fichier(s(a[0]))); } catch (java.io.IOException e) { Arsenal.LOG.warn("structure", e); } return k; });
        f("copies", a -> { JsonArray l = new JsonArray(); Set<String> q = new TreeSet<>(copies.keySet()); try (var z = Files.list(dossier())) { z.forEach(x -> q.add(x.getFileName().toString().replace(".nbt", "").replaceFirst("\\.", ":"))); } catch (java.io.IOException e) { /* pas encore de dossier */ } q.forEach(l::add); return l.toString(); });
    }
    static String composant(BlockState s) { return s != null && s.getBlock() instanceof BlocArsenal b ? b.composant : null; }
    private static int[] boite(Object[] a) { int[] v = new int[6]; for (int k = 0; k < 3; k++) { int p = Mth.floor(d(a[1 + k])), q = Mth.floor(d(a[4 + k])); v[k] = Math.min(p, q); v[k + 3] = Math.max(p, q); } return v; }
    private boolean libre(ServerLevel l, int[] v) { for (int x = v[0] >> 4; x <= v[3] >> 4; x++) for (int z = v[2] >> 4; z <= v[5] >> 4; z++) if (l.getChunkSource().getChunkNow(x, z) == null) return false; return true; }

    /** Rayon bloc par bloc ; s'arrête sans rien trouver au bord des terrains non chargés. */
    Object[] rayon(ServerLevel l, double ox, double oy, double oz, double dx, double dy, double dz, double L, boolean liq, boolean pas) {
        double n = Math.sqrt(dx * dx + dy * dy + dz * dz); if (!(n > 0)) return null; dx /= n; dy /= n; dz /= n; double[] o = {ox, oy, oz}, D = {dx, dy, dz}, dt = new double[3], tm = new double[3]; int[] c = new int[3], st = new int[3];
        for (int a = 0; a < 3; a++) { c[a] = Mth.floor(o[a]); st[a] = D[a] > 0 ? 1 : D[a] < 0 ? -1 : 0; dt[a] = D[a] != 0 ? Math.abs(1 / D[a]) : 1e30; tm[a] = D[a] > 0 ? (c[a] + 1 - o[a]) * dt[a] : D[a] < 0 ? (o[a] - c[a]) * dt[a] : 1e30; }
        double t = 0; int ax = 1; Vec3 A = new Vec3(ox, oy, oz), B = A.add(dx * L, dy * L, dz * L); BlockPos.MutableBlockPos m = new BlockPos.MutableBlockPos();
        for (int k = 0; k < 6000; k++) {
            if (c[1] >= l.getMinBuildHeight() && c[1] < l.getMaxBuildHeight()) { BlockState s = etat(l, c[0], c[1], c[2]); if (s == null) return null;
                if (!s.isAir()) { if (s.getBlock() instanceof LiquidBlock) { if (liq) return new Object[]{c[0], c[1], c[2], face(ax, st[ax], t), ox + dx * t, oy + dy * t, oz + dz * t}; }
                    else { m.set(c[0], c[1], c[2]); VoxelShape v = s.getCollisionShape(l, m); if (v.isEmpty() && pas) v = s.getShape(l, m); if (!v.isEmpty()) { if (Block.isShapeFullBlock(v)) return new Object[]{c[0], c[1], c[2], face(ax, st[ax], t), ox + dx * t, oy + dy * t, oz + dz * t}; BlockHitResult r = v.clip(A, B, m); if (r != null) return new Object[]{c[0], c[1], c[2], r.getDirection().get3DDataValue(), r.getLocation().x, r.getLocation().y, r.getLocation().z}; } else if (liq && !s.getFluidState().isEmpty()) return new Object[]{c[0], c[1], c[2], face(ax, st[ax], t), ox + dx * t, oy + dy * t, oz + dz * t}; } } }
            else if (c[1] < l.getMinBuildHeight() && dy <= 0 || c[1] >= l.getMaxBuildHeight() && dy >= 0) return null; else if (chunk(l, c[0], c[2]) == null) return null;
            ax = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; t = tm[ax]; if (t > L) return null; c[ax] += st[ax]; tm[ax] += dt[ax]; }
        return null;
    }
    private static int face(int ax, int st, double t) { if (t == 0) return 1; return ax == 0 ? (st > 0 ? 4 : 5) : ax == 1 ? (st > 0 ? 0 : 1) : st > 0 ? 2 : 3; }

    private void entites() {
        f("ok", a -> valide(p(a[0]))); f("ex", a -> e(a).getX()); f("ey", a -> e(a).getY()); f("ez", a -> e(a).getZ()); f("edim", a -> niveau((ServerLevel) e(a).level())); f("nom", a -> { Entity e = e(a); if (e instanceof ServerPlayer q) return Evenements.nom(q); Component c = e.getCustomName(); String b = nomsBruts.get(e.getUUID()); return b != null ? b : c == null ? "" : c.getString(); });
        f("nommer", a -> { Entity e = e(a); String t = s(a[1]); if (e instanceof ServerPlayer q) { Evenements.nomme(q, t); return null; } if (t.isEmpty()) nomsBruts.remove(e.getUUID()); else nomsBruts.put(e.getUUID(), t); e.setCustomName(t.isEmpty() ? null : Texte.de(t)); e.setCustomNameVisible(false); return null; });
        f("sneak", a -> e(a).isShiftKeyDown()); f("setSneak", a -> { e(a).setShiftKeyDown(b(a[1])); return null; }); f("sol", a -> e(a).onGround()); f("eau", a -> e(a).isInWater()); f("sprint", a -> e(a).isSprinting()); f("nage", a -> e(a).isSwimming()); f("chute", a -> (double) e(a).fallDistance); f("grimpe", a -> e(a) instanceof LivingEntity l && l.onClimbable()); f("dort", a -> e(a) instanceof LivingEntity l && l.isSleeping());
        f("cible", a -> e(a) instanceof Mob m && m.getTarget() != null ? js(m.getTarget()) : null); f("retire", a -> { e(a).discard(); js.remove(e(a).getUUID()); return null; }); f("tue", a -> { e(a).kill(); return null; });
        f("vel", a -> { Entity e = e(a); Vec3 v = new Vec3(d(a[1]), d(a[2]), d(a[3])); e.setDeltaMovement(b(a[4]) ? v : e.getDeltaMovement().add(v)); if (e instanceof ServerPlayer) e.hurtMarked = true; else e.hasImpulse = true; return null; }); f("getVel", a -> { Entity e = e(a); Vec3 v = e instanceof ServerPlayer q ? Evenements.vitesse(q) : e.getDeltaMovement(); return tab(v.x, v.y, v.z); });
        f("recul", a -> { Entity e = e(a); Vec3 v = e.getDeltaMovement(); e.setDeltaMovement(v.x * .5 + d(a[1]), v.y * .5 + d(a[3]), v.z * .5 + d(a[2])); e.hurtMarked = true; return null; });
        f("tourne", a -> { Entity e = e(a); float x = (float) d(a[1]), y = (float) d(a[2]); if (e instanceof ServerPlayer q) q.connection.teleport(q.getX(), q.getY(), q.getZ(), y, x); else { e.setYRot(y); e.setXRot(x); e.setYHeadRot(y); } return null; }); f("pitch", a -> (double) e(a).getXRot()); f("yaw", a -> (double) Mth.wrapDegrees(e(a).getYRot())); f("yeux", a -> e(a) instanceof ServerPlayer q ? (double) q.getEyeHeight() : (double) e(a).getEyeHeight());
        f("setProp", a -> { Props q = Evenements.props(e(a)); return q == null ? "sans propriétés" : q.pose(s(a[1]), d(a[2])); }); f("getProp", a -> { Props q = Evenements.props(e(a)); return q == null ? null : q.lis(s(a[1])); });
        f("tp", a -> tp(e(a), niv(a[1]), d(a[2]), d(a[3]), d(a[4]), d(a[5]), d(a[6]), b(a[7]))); f("feu", a -> { e(a).setRemainingFireTicks(i(a[1])); return null; });
        f("effet", a -> { if (!(e(a) instanceof LivingEntity l)) return null; Holder<MobEffect> m = effet(s(a[1])); if (m == null) throw new IllegalArgumentException("effet inconnu " + a[1]); int t = i(a[2]); if (m.value().isInstantenous()) t = 1; l.addEffect(new MobEffectInstance(m, t, i(a[3]), false, b(a[4]), b(a[4]))); return null; }); f("sansEffet", a -> e(a) instanceof LivingEntity l && effet(s(a[1])) != null && l.removeEffect(effet(s(a[1]))));
        f("lisEffet", a -> { if (!(e(a) instanceof LivingEntity l) || effet(s(a[1])) == null) return null; MobEffectInstance m = l.getEffect(effet(s(a[1]))); return m == null ? null : tab(m.getDuration(), m.getAmplifier()); });
        f("pv", a -> e(a) instanceof LivingEntity l ? (double) l.getHealth() : e(a) instanceof EntiteArsenal x ? (double) x.pv : 0d); f("pvMax", a -> e(a) instanceof LivingEntity l ? (double) l.getMaxHealth() : e(a) instanceof EntiteArsenal x ? (double) x.pvMax : 0d); f("setPv", a -> { float v = (float) d(a[1]); if (e(a) instanceof LivingEntity l) { if (v <= 0) l.kill(); else l.setHealth(v); } else if (e(a) instanceof EntiteArsenal x) { x.pv = Math.min(v, x.pvMax); if (x.pv <= 0) x.blesse(null, 1, "none", null); } return null; }); f("vivant", a -> e(a) instanceof LivingEntity);
        f("famille", a -> familles(e(a)).contains(s(a[1]))); f("familles", a -> { JsonArray l = new JsonArray(); familles(e(a)).forEach(l::add); return l.toString(); }); f("tag", a -> { Entity e = e(a); String t = s(a[1]); return switch (i(a[2])) { case 1 -> e.addTag(t); case 2 -> e.removeTag(t); default -> e.getTags().contains(t); }; }); f("anime", a -> null);
        f("monte", a -> { Entity r = p(a[0]), v = p(a[1]); return r.startRiding(v, true); }); f("vide", a -> { e(a).ejectPassengers(); return null; }); f("passagers", a -> tab(e(a).getPassengers().stream().map(this::js).toArray()));
        f("degats", a -> degats(e(a), (float) d(a[1]), s(a[2]), p(a[3])));
        f("cree", a -> { ServerLevel l = niv(a[0]); double x = d(a[2]), y = d(a[3]), z = d(a[4]); if (chunk(l, Mth.floor(x), Mth.floor(z)) == null) return null; EntityType<?> t = BuiltInRegistries.ENTITY_TYPE.getOptional(rl(Vanilla.versCreature(s(a[1])))).orElse(null); if (t == null) return null; Entity e = t.create(l); if (e == null) return null; e.moveTo(x, y, z, 0, 0); if (e instanceof Mob m) m.finalizeSpawn(l, l.getCurrentDifficultyAt(e.blockPosition()), MobSpawnType.COMMAND, null); Arsenal.NEUVES.add(e); if (!l.addFreshEntity(e)) return null; return js(e); });
        f("creeItem", a -> { ServerLevel l = niv(a[0]); ItemStack q = p(a[1]); ItemEntity e = new ItemEntity(l, d(a[2]), d(a[3]), d(a[4]), q.copy()); e.setDefaultPickUpDelay(); l.addFreshEntity(e); return js(e); }); f("itemEnt", a -> e(a) instanceof ItemEntity x ? defait(x.getItem()) : null);
        f("entites", a -> entites(a)); f("entRayon", a -> entRayon(a));
        f("part", a -> { ServerLevel l = a[0] == null ? null : niv(a[0]); ServerPlayer q = p(a[1]); String k = s(a[2]); double x = d(a[3]), y = d(a[4]), z = d(a[5]); String v = s(a[6]); var c = part(k, x, y, z, v); if (q != null) Reseau.a(q, Reseau.PART, c); else { if (chunk(l, Mth.floor(x), Mth.floor(z)) == null) return null; Reseau.autour(l, x, y, z, 512, Reseau.PART, c); } return null; });
        f("son", a -> { ServerLevel l = a[0] == null ? null : niv(a[0]); ServerPlayer q = p(a[1]); String k = s(a[2]); double x = d(a[3]), y = d(a[4]), z = d(a[5]); float v = (float) d(a[6]), h = (float) d(a[7]); java.util.function.Consumer<FriendlyByteBuf> c = m -> { m.writeUtf(k); m.writeDouble(x); m.writeDouble(y); m.writeDouble(z); m.writeFloat(v); m.writeFloat(h); }; if (q != null) Reseau.a(q, Reseau.SON, c); else Reseau.autour(l, x, y, z, Math.max(16, portee(k) * Math.max(1, v)) + 8, Reseau.SON, c); return null; });
    }
    private static final JsonObject SONS = Pack.json("sons.json"); static double portee(String k) { JsonObject o = SONS.getAsJsonObject(k); return o == null ? 16 : o.get("max").getAsDouble(); }
    private static java.util.function.Consumer<FriendlyByteBuf> part(String k, double x, double y, double z, String v) { return m -> { m.writeUtf(k); m.writeDouble(x); m.writeDouble(y); m.writeDouble(z); JsonObject o = v == null ? new JsonObject() : JsonParser.parseString(v).getAsJsonObject(); m.writeVarInt(o.size()); for (var e : o.entrySet()) { m.writeUtf(e.getKey()); m.writeFloat(e.getValue().getAsFloat()); } }; }
    private static Entity e(Object[] a) { return p(a[0]); }
    static Holder<MobEffect> effet(String n) { n = switch (n) { case "village_hero" -> "hero_of_the_village"; case "fatal_poison" -> "poison"; default -> n; }; return BuiltInRegistries.MOB_EFFECT.getHolder(ResourceLocation.withDefaultNamespace(n)).orElse(null); }
    private final Map<UUID, String> nomsBruts = new HashMap<>();
    static Set<String> familles(Entity e) { if (e instanceof EntiteArsenal) { Set<String> r = new LinkedHashSet<>(); JsonObject o = Pack.CREATURES.getAsJsonObject(EntityType.getKey(e.getType()).toString()).getAsJsonObject("components").getAsJsonObject("minecraft:type_family"); if (o != null) o.getAsJsonArray("family").forEach(x -> r.add(x.getAsString())); return r; } if (e instanceof Player) return Set.of("player"); Set<String> r = new LinkedHashSet<>(); if (e instanceof Mob) r.add("mob"); if (e instanceof Enemy) r.add("monster"); if (e instanceof LivingEntity) r.add(EntityType.getKey(e.getType()).getPath()); else r.add("inanimate"); return r; }
    boolean tp(Entity e, ServerLevel l, double x, double y, double z, double rx, double ry, boolean garde) {
        if (e instanceof ServerPlayer p) { if (p.isRemoved() || p.isDeadOrDying()) return true; boolean r = !Double.isNaN(rx); if (p.level() != l) p.teleportTo(l, x, y, z, r ? (float) ry : p.getYRot(), r ? (float) rx : p.getXRot()); else if (r) p.connection.teleport(x, y, z, (float) ry, (float) rx); else p.connection.teleport(x, y, z, p.getYRot(), p.getXRot(), EnumSet.of(RelativeMovement.X_ROT, RelativeMovement.Y_ROT)); if (!garde) { p.setDeltaMovement(Vec3.ZERO); p.hurtMarked = true; } p.fallDistance = 0; return true; }
        if (chunk(l, Mth.floor(x), Mth.floor(z)) == null) return false; if (e.level() != l) return false; e.setPos(x, y, z); if (!Double.isNaN(rx)) { e.setYRot((float) ry); e.setXRot((float) rx); e.setYHeadRot((float) ry); } if (!garde) e.setDeltaMovement(Vec3.ZERO); e.fallDistance = 0; return true;
    }
    static final ResourceKey<DamageType> TIR = ResourceKey.create(Registries.DAMAGE_TYPE, rl("arsenal:arme")), EXPLO = ResourceKey.create(Registries.DAMAGE_TYPE, rl("arsenal:explosion")), DIVERS = ResourceKey.create(Registries.DAMAGE_TYPE, rl("arsenal:divers")), MAGIE = ResourceKey.create(Registries.DAMAGE_TYPE, rl("arsenal:gaz"));
    boolean degats(Entity e, float v, String cause, Entity par) {
        DamageSources q = e.damageSources(); ResourceKey<DamageType> k = switch (cause) { case "entityExplosion", "blockExplosion" -> EXPLO; case "entityAttack", "projectile" -> TIR; case "magic", "wither" -> MAGIE; default -> DIVERS; };
        DamageSource s = switch (cause) { case "fire" -> q.inFire(); case "fireTick" -> q.onFire(); case "lava" -> q.lava(); case "void" -> q.fellOutOfWorld(); case "lightning" -> q.lightningBolt(); case "suffocation" -> q.inWall(); case "fall" -> q.fall(); case "drowning" -> q.drown(); default -> new DamageSource(e.level().registryAccess().registryOrThrow(Registries.DAMAGE_TYPE).getHolderOrThrow(k), par, par); };
        if (e instanceof EntiteArsenal x) return x.blesse(s, v, cause, par); if (e instanceof ServerPlayer p && (p.isCreative() || p.isSpectator())) return false; Evenements.causeForcee = cause; try { return e.hurt(s, v); } finally { Evenements.causeForcee = null; }
    }
    private Object entites(Object[] a) {
        ServerLevel l = niv(a[0]); String type = s(a[1]); boolean loc = b(a[2]); double x = d(a[3]), y = d(a[4]), z = d(a[5]), max = d(a[6]), min = d(a[7]); Set<String> fam = noms(a[8]), xf = noms(a[9]), xt = noms(a[10]); int pres = i(a[11]); List<Entity> r = new ArrayList<>();
        Iterable<? extends Entity> src; if ("minecraft:player".equals(type)) src = l.players(); else if (loc && max >= 0 && max <= 96) src = l.getEntities((Entity) null, new AABB(x - max - 1, y - max - 1, z - max - 1, x + max + 1, y + max + 1, z + max + 1), q -> true); else src = l.getAllEntities();
        for (Entity e : src) { if (e == null || !valide(e) || e instanceof LivingEntity v && v.isDeadOrDying() || e instanceof EntiteArsenal q && q.mort) continue; if (type != null && !Vanilla.creature(e.getType()).equals(type)) continue; if (xt != null && xt.contains(Vanilla.creature(e.getType()))) continue; if (loc) { double k = Math.sqrt(e.distanceToSqr(x, y, z)); if (max >= 0 && k > max || min >= 0 && k < min) continue; } if (fam != null || xf != null) { Set<String> q = familles(e); if (fam != null && !q.containsAll(fam)) continue; if (xf != null && !Collections.disjoint(q, xf)) continue; } r.add(e); }
        if (loc) r.sort(Comparator.comparingDouble(e -> e.distanceToSqr(x, y, z))); if (pres > 0 && r.size() > pres) r = r.subList(0, pres); Object[] o = new Object[r.size()]; for (int k = 0; k < o.length; k++) o[k] = js(r.get(k)); return tab(o);
    }
    private Object entRayon(Object[] a) {
        ServerLevel l = niv(a[0]); Vec3 A = new Vec3(d(a[1]), d(a[2]), d(a[3])), D = new Vec3(d(a[4]), d(a[5]), d(a[6])).normalize(); double L = d(a[7]); if (!b(a[8])) { Object[] h = rayon(l, A.x, A.y, A.z, D.x, D.y, D.z, L, false, false); if (h != null) L = Math.min(L, A.distanceTo(new Vec3((Double) h[4], (Double) h[5], (Double) h[6]))); }
        String type = s(a[9]); Set<String> xt = noms(a[10]); Entity sauf = p(a[11]); Vec3 B = A.add(D.scale(L)); record T(Entity e, double d) {} List<T> r = new ArrayList<>();
        for (Entity e : l.getEntities((Entity) null, new AABB(A, B).inflate(4), q -> valide(q) && q != sauf)) { if (e instanceof LivingEntity v && v.isDeadOrDying()) continue; String t = Vanilla.creature(e.getType()); if (type != null && !type.equals(t) || xt != null && xt.contains(t)) continue; AABB k = e.getBoundingBox().inflate(e instanceof EntiteArsenal ? .05 : .1); double q; if (k.contains(A)) q = 0; else { var h = k.clip(A, B); if (h.isEmpty()) continue; q = h.get().distanceTo(A); } r.add(new T(e, q)); }
        r.sort(Comparator.comparingDouble(T::d)); Object[] o = new Object[r.size() * 2]; for (int k = 0; k < r.size(); k++) { o[2 * k] = js(r.get(k).e); o[2 * k + 1] = r.get(k).d; } return tab(o);
    }

    /** Explosion façon Bedrock : les scripts peuvent l'annuler ou en choisir les blocs avant qu'elle n'agisse. */
    boolean explose(ServerLevel l, double x, double y, double z, float r, boolean feu, boolean casse, boolean sousEau, Entity par) {
        List<Object> c = new ArrayList<>(); BlockState ici = etat(l, Mth.floor(x), Mth.floor(y), Mth.floor(z)); if (ici == null) return false; boolean eau = !ici.getFluidState().isEmpty();
        if (casse && (!eau || sousEau)) { Set<BlockPos> t = new LinkedHashSet<>(); for (int i = 0; i < 16; i++) for (int j = 0; j < 16; j++) for (int k = 0; k < 16; k++) { if (i != 0 && i != 15 && j != 0 && j != 15 && k != 0 && k != 15) continue; double dx = i / 15. * 2 - 1, dy = j / 15. * 2 - 1, dz = k / 15. * 2 - 1, n = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= n; dy /= n; dz /= n; float f = r * (.7f + l.random.nextFloat() * .6f); double X = x, Y = y, Z = z;
                for (; f > 0; f -= .22500001f) { int bx = Mth.floor(X), by = Mth.floor(Y), bz = Mth.floor(Z); BlockState s = etat(l, bx, by, bz); if (s == null) break; if (!s.isAir()) { float q = Math.max(s.getBlock().getExplosionResistance(), sousEau ? 0 : s.getFluidState().getExplosionResistance()); if (sousEau && s.getBlock() instanceof LiquidBlock) q = 0; f -= (q + .3f) * .3f; if (f > 0 && !(s.getBlock() instanceof LiquidBlock)) t.add(new BlockPos(bx, by, bz)); } X += dx * .3; Y += dy * .3; Z += dz * .3; } }
            for (BlockPos p : t) { c.add(p.getX()); c.add(p.getY()); c.add(p.getZ()); } }
        Object q = S.appel("explosion", niveau(l), par == null ? null : js(par), tab(c.toArray())); if (!(q instanceof NativeArray n)) return false; Evenements.enExplosion = true;
        try { double R = r * 2; Vec3 o = new Vec3(x, y, z); for (Entity e : l.getEntities(par, new AABB(x - R - 1, y - R - 1, z - R - 1, x + R + 1, y + R + 1, z + R + 1))) { if (e instanceof EntiteArsenal || e instanceof ServerPlayer p && p.isSpectator()) continue; double d = Math.sqrt(e.distanceToSqr(o)) / R; if (d > 1) continue; Vec3 v = new Vec3(e.getX() - x, e.getEyeY() - y, e.getZ() - z); if (v.length() == 0) continue; v = v.normalize(); double k = (1 - d) * Explosion.getSeenPercent(o, e); degats(e, (float) ((k * k + k) / 2 * 7 * R + 1), "entityExplosion", par); e.setDeltaMovement(e.getDeltaMovement().add(v.scale(k))); if (e instanceof ServerPlayer) e.hurtMarked = true; } }
        finally { Evenements.enExplosion = false; }
        boolean butin = l.getGameRules().getBoolean(GameRules.RULE_DOBLOCKDROPS); int N = (int) n.getLength(); List<BlockPos> casses = new ArrayList<>(); for (int k = 0; k + 2 < N; k += 3) { BlockPos p = new BlockPos(i(n.get(k)), i(n.get(k + 1)), i(n.get(k + 2))); BlockState s = etat(l, p.getX(), p.getY(), p.getZ()); if (s == null || s.isAir()) continue; if (butin && l.random.nextFloat() < 1 / Math.max(1, r)) Block.dropResources(s, l, p, l.getBlockEntity(p)); if (s.getBlock() instanceof TntBlock) { l.removeBlock(p, false); TntBlock.explode(l, p); continue; } l.setBlock(p, Blocks.AIR.defaultBlockState(), 3); casses.add(p); }
        if (feu) for (BlockPos p : casses) if (l.random.nextInt(3) == 0 && l.getBlockState(p).isAir() && l.getBlockState(p.below()).isSolidRender(l, p.below())) l.setBlockAndUpdate(p, BaseFireBlock.getState(l, p));
        l.playSound(null, x, y, z, SoundEvents.GENERIC_EXPLODE.value(), SoundSource.BLOCKS, 4, (1 + (l.random.nextFloat() - l.random.nextFloat()) * .2f) * .7f); l.sendParticles(r >= 2 ? net.minecraft.core.particles.ParticleTypes.EXPLOSION_EMITTER : net.minecraft.core.particles.ParticleTypes.EXPLOSION, x, y, z, 1, 0, 0, 0, 0); return true;
    }

    // ---------- morceaux de monde copiés
    record Copie(int[] t, BlockState[] b, Map<Integer, CompoundTag> e) {} private final Map<String, Copie> copies = new HashMap<>();
    private Path dossier() { return S.serveur.getWorldPath(net.minecraft.world.level.storage.LevelResource.ROOT).resolve("arsenal_structures"); } private Path fichier(String id) { return dossier().resolve(id.replace(':', '.').replaceAll("[^A-Za-z0-9._-]", "_") + ".nbt"); }
    private String copie(String id, ServerLevel l, int[] v, boolean garde) {
        if (copies.containsKey(id) || Files.exists(fichier(id))) return "existe déjà"; if (!libre(l, v)) return "terrain non chargé"; int w = v[3] - v[0] + 1, h = v[4] - v[1] + 1, p = v[5] - v[2] + 1; BlockState[] b = new BlockState[w * h * p]; Map<Integer, CompoundTag> be = new HashMap<>(); int k = 0;
        for (int x = v[0]; x <= v[3]; x++) for (int z = v[2]; z <= v[5]; z++) for (int y = v[1]; y <= v[4]; y++, k++) { b[k] = etat(l, x, y, z); if (b[k].hasBlockEntity()) { BlockEntity q = l.getBlockEntity(new BlockPos(x, y, z)); if (q != null) be.put(k, q.saveWithoutMetadata(l.registryAccess())); } }
        Copie c = new Copie(new int[]{w, h, p}, b, be); copies.put(id, c); if (garde) try { Files.createDirectories(dossier()); NbtIo.writeCompressed(nbt(c), fichier(id)); } catch (java.io.IOException e) { Arsenal.LOG.error("structure {}", id, e); } return null;
    }
    private static CompoundTag nbt(Copie c) { CompoundTag t = new CompoundTag(); t.putIntArray("t", c.t); Map<BlockState, Integer> m = new LinkedHashMap<>(); int[] r = new int[c.b.length]; for (int k = 0; k < r.length; k++) r[k] = m.computeIfAbsent(c.b[k], q -> m.size()); ListTag l = new ListTag(); m.keySet().forEach(s -> l.add(NbtUtils.writeBlockState(s))); t.put("p", l); t.putIntArray("b", r); CompoundTag e = new CompoundTag(); c.e.forEach((k, v) -> e.put(k.toString(), v)); t.put("e", e); return t; }
    private Copie lisCopie(String id) { Copie c = copies.get(id); if (c != null) return c; try { if (!Files.exists(fichier(id))) return null; CompoundTag t = NbtIo.readCompressed(fichier(id), NbtAccounter.unlimitedHeap()); var g = S.serveur.registryAccess().lookupOrThrow(Registries.BLOCK); ListTag l = t.getList("p", 10); BlockState[] q = new BlockState[l.size()]; for (int k = 0; k < q.length; k++) q[k] = NbtUtils.readBlockState(g, l.getCompound(k)); int[] r = t.getIntArray("b"); BlockState[] b = new BlockState[r.length]; for (int k = 0; k < r.length; k++) b[k] = q[r[k]]; Map<Integer, CompoundTag> e = new HashMap<>(); CompoundTag z = t.getCompound("e"); for (String k : z.getAllKeys()) e.put(Integer.parseInt(k), z.getCompound(k)); c = new Copie(t.getIntArray("t"), b, e); copies.put(id, c); return c; } catch (java.io.IOException e) { Arsenal.LOG.error("structure {}", id, e); return null; } }
    private String colle(String id, ServerLevel l, int x, int y, int z) {
        Copie c = lisCopie(id); if (c == null) return "absente " + id; if (!libre(l, new int[]{x, y, z, x + c.t[0] - 1, y + c.t[1] - 1, z + c.t[2] - 1})) return "terrain non chargé"; int k = 0; for (int u = 0; u < c.t[0]; u++) for (int w = 0; w < c.t[2]; w++) for (int v = 0; v < c.t[1]; v++, k++) { BlockPos p = new BlockPos(x + u, y + v, z + w); if (l.isOutsideBuildHeight(p)) continue; if (l.getBlockState(p) != c.b[k]) { if (l.getBlockEntity(p) instanceof Clearable q) q.clearContent(); l.setBlock(p, c.b[k], 2 | 16); } CompoundTag t = c.e.get(k); if (t != null) { BlockEntity q = l.getBlockEntity(p); if (q != null) { q.loadWithComponents(t, l.registryAccess()); q.setChanged(); } } } return null;
    }

    // ---------- objets et inventaires
    private void objets() {
        f("maxStack", a -> { Item i = objet(s(a[0])); return i == null ? -1 : i.getDefaultMaxStackSize(); }); f("maxDamage", a -> { Item i = objet(s(a[0])); return i == null ? 0 : i.components().getOrDefault(DataComponents.MAX_DAMAGE, 0); });
        f("stack", a -> { ItemStack r = p(a[6]), q; Item i = objet(s(a[0])); if (i == null) return null; q = r != null && r.getItem() == i ? r.copyWithCount(i(a[1])) : new ItemStack(i, i(a[1])); String n = s(a[2]), l = s(a[3]), y = s(a[4]); if (n != null && !n.isEmpty()) q.set(DataComponents.CUSTOM_NAME, Component.empty().withStyle(t -> t.withItalic(false)).append(Texte.de(n))); else q.remove(DataComponents.CUSTOM_NAME);
            if (l != null) { List<Component> k = new ArrayList<>(); JsonParser.parseString(l).getAsJsonArray().forEach(e -> k.add(Component.empty().withStyle(t -> t.withItalic(false)).append(Texte.de(e.getAsString())))); q.set(DataComponents.LORE, new ItemLore(k)); } boolean v = y == null || y.equals("{}"); CompoundTag t = q.getOrDefault(DataComponents.CUSTOM_DATA, CustomData.EMPTY).copyTag(); if (v) t.remove("dyn"); else t.putString("dyn", y); if (n != null) t.putString("nom", n); else t.remove("nom"); if (l != null) t.putString("lore", l); if (t.isEmpty()) q.remove(DataComponents.CUSTOM_DATA); else q.set(DataComponents.CUSTOM_DATA, CustomData.of(t)); if (q.isDamageableItem()) q.setDamageValue(i(a[5])); return new P(q); });
        f("unstack", a -> defait(p(a[0]))); f("inv", a -> { Entity e = p(a[0]); return e instanceof ServerPlayer q ? new P(new Sac(q)) : e instanceof Container c ? new P(c) : null; });
        f("invSize", a -> this.<Container>c(a).getContainerSize()); f("invGet", a -> defait(this.c(a).getItem(i(a[1])))); f("invSet", a -> { Container c = c(a); ItemStack q = p(a[2]); c.setItem(i(a[1]), q == null ? ItemStack.EMPTY : q.copy()); c.setChanged(); return null; });
        f("equip", a -> { LivingEntity e = p(a[0]); return defait(e.getItemBySlot(case_(s(a[1])))); }); f("setEquip", a -> { LivingEntity e = p(a[0]); ItemStack q = p(a[2]); e.setItemSlot(case_(s(a[1])), q == null ? ItemStack.EMPTY : q.copy()); return null; });
    }
    /** Les 36 cases du joueur, barre d'abord, comme sur Bedrock. */
    record Sac(ServerPlayer p) implements Container { public int getContainerSize() { return 36; } public boolean isEmpty() { return false; } public ItemStack getItem(int i) { return p.getInventory().getItem(i); } public ItemStack removeItem(int i, int n) { return p.getInventory().removeItem(i, n); } public ItemStack removeItemNoUpdate(int i) { return p.getInventory().removeItemNoUpdate(i); } public void setItem(int i, ItemStack s) { p.getInventory().setItem(i, s); } public void setChanged() { p.getInventory().setChanged(); } public boolean stillValid(Player q) { return true; } public void clearContent() { for (int i = 0; i < 36; i++) p.getInventory().setItem(i, ItemStack.EMPTY); } }
    private <T extends Container> Container c(Object[] a) { return p(a[0]); }
    static EquipmentSlot case_(String s) { return switch (s) { case "Head" -> EquipmentSlot.HEAD; case "Chest" -> EquipmentSlot.CHEST; case "Legs" -> EquipmentSlot.LEGS; case "Feet" -> EquipmentSlot.FEET; case "Offhand" -> EquipmentSlot.OFFHAND; default -> EquipmentSlot.MAINHAND; }; }
    static Item objet(String id) { Item i = Registres.OBJETS.get(id); if (i != null) return i; if (id.startsWith("arsenal:")) return null; Item q = BuiltInRegistries.ITEM.getOptional(rl(id)).orElse(null); if (q != null) return q; Block b = Vanilla.bloc(id); return b == null || b.asItem() == Items.AIR ? null : b.asItem(); }
    Object defait(ItemStack q) {
        if (q == null || q.isEmpty()) return null; CompoundTag t = q.getOrDefault(DataComponents.CUSTOM_DATA, CustomData.EMPTY).copyTag(); String n = t.contains("nom") ? t.getString("nom") : q.has(DataComponents.CUSTOM_NAME) ? q.getHoverName().getString() : null; String id = BuiltInRegistries.ITEM.getKey(q.getItem()).toString();
        return tab(id, q.getCount(), n, t.contains("lore") ? t.getString("lore") : null, t.contains("dyn") ? t.getString("dyn") : null, q.getDamageValue(), new P(q.copy()));
    }

    private void joueurs() {
        f("pseudo", a -> j(a).getGameProfile().getName()); f("barre", a -> { j(a).connection.send(new ClientboundSetActionBarTextPacket(Texte.de(s(a[1])))); return null; });
        f("titre", a -> { var c = j(a).connection; int fi = i(a[3]), st = i(a[4]), fo = i(a[5]); if (fi >= 0) c.send(new ClientboundSetTitlesAnimationPacket(fi, st, fo)); String t = s(a[1]), u = s(a[2]); if (t != null) { c.send(new ClientboundSetSubtitleTextPacket(Texte.de(u == null ? "" : u))); c.send(new ClientboundSetTitleTextPacket(Texte.de(t))); } else if (u != null) c.send(new ClientboundSetSubtitleTextPacket(Texte.de(u))); return null; });
        f("hud", a -> { Reseau.a(j(a), Reseau.HUD, m -> { m.writeByte(i(a[1])); m.writeUtf(s(a[2])); }); return null; }); f("camera", a -> { Reseau.a(j(a), Reseau.CAMERA, m -> m.writeUtf(s(a[1]))); return null; }); f("fondu", a -> { Reseau.a(j(a), Reseau.FONDU, m -> { for (int k = 1; k < 7; k++) m.writeFloat((float) d(a[k])); }); return null; }); f("fov", a -> { Reseau.a(j(a), Reseau.FOV, m -> { m.writeFloat((float) d(a[1])); m.writeFloat((float) d(a[2])); m.writeUtf(s(a[3])); }); return null; });
        f("bouton", a -> Evenements.entrees(j(a)).bouton(s(a[1]), j(a))); f("fleches", a -> { var q = Evenements.entrees(j(a)); return tab((double) q.x, (double) q.y); }); f("droit", a -> { Reseau.a(j(a), Reseau.DROIT, m -> { m.writeByte(i(a[1])); m.writeBoolean(b(a[2])); }); return null; }); f("repere", a -> { Reseau.a(j(a), Reseau.REPERE, m -> m.writeUtf(s(a[1]))); return null; });
        f("langue", a -> j(a).clientInformation().language());
        f("caseMain", a -> j(a).getInventory().selected); f("setCase", a -> { int k = Mth.clamp(i(a[1]), 0, 8); j(a).getInventory().selected = k; j(a).connection.send(new ClientboundSetCarriedItemPacket(k)); return null; }); f("niveau", a -> S.serveur.getProfilePermissions(j(a).getGameProfile()) >= 2 || S.serveur.isSingleplayerOwner(j(a).getGameProfile()) ? 2 : 0); f("vole", a -> j(a).getAbilities().flying); f("plane", a -> j(a).isFallFlying());
        f("mode", a -> { String n = j(a).gameMode.getGameModeForPlayer().getName(); return Character.toUpperCase(n.charAt(0)) + n.substring(1); }); f("setMode", a -> { j(a).setGameMode(GameType.byName(s(a[1]).toLowerCase(Locale.ROOT))); return null; }); f("dire", a -> { j(a).sendSystemMessage(Texte.de(s(a[1]))); return null; });
        f("spawn_", a -> { if (a[1] == null) j(a).setRespawnPosition(Level.OVERWORLD, null, 0, false, false); else j(a).setRespawnPosition(niv(a[1]).dimension(), new BlockPos(i(a[2]), i(a[3]), i(a[4])), 0, true, false); return null; }); f("getSpawn", a -> { BlockPos p = j(a).getRespawnPosition(); ServerLevel l = S.serveur.getLevel(j(a).getRespawnDimension()); return p == null || l == null ? null : tab(niveau(l), p.getX(), p.getY(), p.getZ()); });
        f("menu", a -> Evenements.menu(j(a), s(a[1]), (Function) a[2])); f("fermeMenus", a -> { Reseau.a(j(a), Reseau.FERME, m -> {}); return null; });
    }
    private static ServerPlayer j(Object[] a) { return p(a[0]); }

    private void divers() {
        f("traduit", a -> Component.translatable(s(a[0])).getString()); f("commandeNom", a -> { commandes.add(JsonParser.parseString(s(a[1])).getAsJsonObject()); return null; });
        f("commande", a -> { Entity e = p(a[0]); String c = s(a[1]); String[] w = c.trim().split("\\s+"); List<ServerPlayer> q = w.length > 1 && w[1].equals("@a") || w.length > 2 && w[2].equals("@a") ? S.serveur.getPlayerList().getPlayers() : e instanceof ServerPlayer p ? List.of(p) : S.serveur.getPlayerList().getPlayers();
            switch (w[0]) { case "stopsound" -> { String n = w.length > 2 ? w[2] : ""; q.forEach(p -> Reseau.a(p, Reseau.STOP, m -> m.writeUtf(n))); }
                case "camerashake" -> { if (w[1].equals("stop")) q.forEach(p -> Reseau.a(p, Reseau.SECOUSSE, m -> { m.writeFloat(0); m.writeFloat(0); m.writeBoolean(false); })); else { float f = w.length > 3 ? Float.parseFloat(w[3]) : .5f, t = w.length > 4 ? Float.parseFloat(w[4]) : 1; boolean r = w.length > 5 && w[5].startsWith("rot"); q.forEach(p -> Reseau.a(p, Reseau.SECOUSSE, m -> { m.writeFloat(f); m.writeFloat(t); m.writeBoolean(r); })); } }
                case "fog", "playanimation", "hud" -> {} default -> { var src = (e == null ? S.serveur.createCommandSourceStack() : e.createCommandSourceStack()).withPermission(4).withSuppressedOutput(); S.serveur.getCommands().performPrefixedCommand(src, c); } } return null; });
    }
    /** Valeurs gardées avec le monde. */
    static final class Donnees extends net.minecraft.world.level.saveddata.SavedData { final CompoundTag t = new CompoundTag(); static Donnees lit(CompoundTag c, HolderLookup.Provider p) { Donnees d = new Donnees(); d.t.merge(c.getCompound("d")); return d; } public CompoundTag save(CompoundTag c, HolderLookup.Provider p) { c.put("d", t); return c; } }
}
