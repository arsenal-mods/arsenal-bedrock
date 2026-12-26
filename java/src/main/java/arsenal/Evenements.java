package arsenal;

import com.google.gson.*;
import com.mojang.brigadier.*;
import com.mojang.brigadier.arguments.*;
import com.mojang.brigadier.builder.*;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.entity.event.v1.*;
import net.fabricmc.fabric.api.event.lifecycle.v1.*;
import net.fabricmc.fabric.api.event.player.*;
import net.fabricmc.fabric.api.networking.v1.*;
import net.minecraft.commands.*;
import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.server.level.*;
import net.minecraft.world.BossEvent;
import net.minecraft.tags.DamageTypeTags;
import net.minecraft.world.*;
import net.minecraft.world.damagesource.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.*;
import org.mozilla.javascript.*;
import java.util.*;

/** Relie ce qui se passe dans Minecraft aux événements que les scripts écoutent. */
public final class Evenements {
    static final class Etat { float x, y; boolean saut, accroupi, tient; final Props props = new Props("minecraft:player"); String nom = ""; Vec3 avant, v = Vec3.ZERO; Function menu; int clic = -100, usage = -100; ItemStack arme = ItemStack.EMPTY; boolean bouton(String b, ServerPlayer p) { return b.equals("Jump") ? saut : accroupi || p.isShiftKeyDown(); } }
    private static final Map<UUID, Etat> ETATS = new HashMap<>(); static String causeForcee; static boolean enExplosion, creation; private static final List<Runnable> FILE = new ArrayList<>(); static final Set<Entity> SALES = Collections.newSetFromMap(new IdentityHashMap<>());
    static Etat entrees(ServerPlayer p) { return ETATS.computeIfAbsent(p.getUUID(), k -> new Etat()); }
    static Props props(Entity e) { if (e instanceof EntiteArsenal x) { SALES.add(e); return x.props; } if (e instanceof ServerPlayer p) { SALES.add(e); return entrees(p).props; } return null; }
    static String nom(ServerPlayer p) { Etat e = entrees(p); return e.nom.isEmpty() ? p.getGameProfile().getName() : e.nom; }
    static void nomme(ServerPlayer p, String t) { entrees(p).nom = t; p.setCustomName(t.isEmpty() || t.equals(p.getGameProfile().getName()) ? null : Texte.de(t)); p.setCustomNameVisible(!t.isEmpty()); }
    static Vec3 vitesse(ServerPlayer p) { return entrees(p).v; }
    private static Scripts S() { return Scripts.actif; } private static Object js(Entity e) { return e == null ? null : S().pont.js(e); }
    private static void apres(Runnable r) { synchronized (FILE) { FILE.add(r); } }
    static Object pile(ItemStack s) { return new Pont.P(s.copy()); }

    static void blesse(Entity e, float a, String c, Entity par) { if (S() == null) return; apres(() -> S().appel("blesse", js(e), (double) a, c, par == null ? null : js(par))); }
    static void mort(Entity e, String c, Entity par) { if (S() == null) return; apres(() -> S().appel("mort", js(e), c, par == null ? null : js(par))); }
    static void debut(ServerPlayer p, ItemStack s) { if (S() == null) return; Etat e = entrees(p); e.tient = true; e.arme = s.copy(); S().appel("debut", js(p), pile(s)); }
    static void fin(ServerPlayer p) { Etat e = entrees(p); if (!e.tient) return; e.tient = false; if (S() != null) S().appel("fin", js(p), pile(e.arme)); }
    static void pose(ServerPlayer p, BlockPos b) { if (S() == null) return; ServerLevel l = p.serverLevel(); apres(() -> { S().appel("posePar", S().pont.niveau(l), b.getX(), b.getY(), b.getZ()); S().appel("pose", js(p), S().pont.niveau(l), b.getX(), b.getY(), b.getZ()); }); }
    public static void geste(ServerPlayer p) { if (S() == null) return; Etat e = entrees(p); int t = S().serveur.getTickCount(); S().appel("geste", js(p), t - e.usage <= 1 ? "UseItem" : t - e.clic <= 1 ? "Interact" : "Attack"); }
    /** Explosion venue du jeu lui-même (TNT, creeper) : même événement que sur Bedrock. */
    public static List<BlockPos> explosion(ServerLevel l, Entity par, List<BlockPos> b) { if (S() == null || Thread.currentThread() != S().serveur.getRunningThread()) return b; Object[] c = new Object[b.size() * 3]; int k = 0; for (BlockPos p : b) { c[k++] = p.getX(); c[k++] = p.getY(); c[k++] = p.getZ(); } Object r = S().appel("explosion", S().pont.niveau(l), par == null ? null : js(par), S().pont.tab(c)); if (!(r instanceof NativeArray n)) return List.of(); List<BlockPos> q = new ArrayList<>(); for (int i = 0; i + 2 < n.getLength(); i += 3) q.add(new BlockPos(Pont.i(n.get(i)), Pont.i(n.get(i + 1)), Pont.i(n.get(i + 2)))); return q; }

    static String cause(DamageSource s) {
        if (causeForcee != null) return causeForcee; if (s == null) return "none"; if (s.is(DamageTypeTags.IS_EXPLOSION)) return s.getEntity() != null ? "entityExplosion" : "blockExplosion"; if (s.is(DamageTypes.FALL)) return "fall"; if (s.is(DamageTypes.LAVA)) return "lava"; if (s.is(DamageTypes.IN_FIRE)) return "fire"; if (s.is(DamageTypes.ON_FIRE)) return "fireTick"; if (s.is(DamageTypes.DROWN)) return "drowning"; if (s.is(DamageTypes.IN_WALL)) return "suffocation"; if (s.is(DamageTypes.FELL_OUT_OF_WORLD) || s.is(DamageTypes.GENERIC_KILL)) return "void"; if (s.is(DamageTypes.STARVE)) return "starve"; if (s.is(DamageTypes.LIGHTNING_BOLT)) return "lightning"; if (s.is(DamageTypes.MAGIC) || s.is(DamageTypes.INDIRECT_MAGIC)) return "magic"; if (s.is(DamageTypes.WITHER)) return "wither"; if (s.is(DamageTypeTags.IS_PROJECTILE)) return "projectile"; return s.getEntity() != null ? "entityAttack" : "none";
    }

    static boolean menu(ServerPlayer p, String j, Function f) { Etat e = entrees(p); if (e.menu != null) { Function a = e.menu; e.menu = null; repond(a, null); } e.menu = f; Reseau.a(p, Reseau.MENU, m -> m.writeUtf(j, 1 << 20)); return true; }
    private static void repond(Function f, String r) { Scripts s = S(); if (s == null || f == null) return; try { f.call(s.cx, s.g, s.g, new Object[]{r}); s.microtaches(); } catch (RhinoException x) { Arsenal.LOG.error("menu : {}\n{}", x.getMessage(), x.getScriptStackTrace()); } }

    static void recu(ServerPlayer p, FriendlyByteBuf m) {
        if (S() == null) return; Etat e = entrees(p);
        switch (m.readByte()) {
            case Reseau.ENTREES -> { e.x = m.readFloat(); e.y = m.readFloat(); boolean s = m.readBoolean(), a = m.readBoolean(); if (s != e.saut) { e.saut = s; S().appel("bouton", js(p), "Jump", s); } if (a != e.accroupi) { e.accroupi = a; S().appel("bouton", js(p), "Sneak", a); } }
            case Reseau.REPONSE -> { boolean o = m.readBoolean(); String r = o ? m.readUtf(1 << 17) : null; Function f = e.menu; e.menu = null; if (r != null && !r.equals("occupe") && !valide(r)) r = null; repond(f, r); } default -> {} }
    }
    private static boolean valide(String r) { try { JsonElement e = JsonParser.parseString(r); return e.isJsonPrimitive() && e.getAsJsonPrimitive().isNumber() || e.isJsonArray(); } catch (JsonParseException x) { return false; } }

    private static final Map<EntiteArsenal, ServerBossEvent> BOSS = new HashMap<>();
    /** Barre de boss des créatures qui en ont une (la consigne des missions). */
    private static void boss(net.minecraft.server.MinecraftServer s) {
        BOSS.entrySet().removeIf(e -> { if (e.getKey().isRemoved()) { e.getValue().removeAllPlayers(); return true; } return false; }); if (S() == null) return;
        for (Entity e : S().pont.boss) { if (!(e instanceof EntiteArsenal x) || x.isRemoved()) continue; String n = S().pont.nomBrut(x); ServerBossEvent b = BOSS.computeIfAbsent(x, k -> new ServerBossEvent(net.minecraft.network.chat.Component.empty(), BossEvent.BossBarColor.PINK, BossEvent.BossBarOverlay.PROGRESS)); b.setName(Texte.de(n.isEmpty() ? " " : n)); b.setProgress(x.pvMax > 0 ? Math.max(0, Math.min(1, x.pv / x.pvMax)) : 1); double r = x.boss; for (ServerPlayer p : s.getPlayerList().getPlayers()) { boolean d = p.level() == x.level() && p.distanceToSqr(x) < r * r; if (d) b.addPlayer(p); else b.removePlayer(p); } }
        S().pont.boss.removeIf(Entity::isRemoved);
    }
    static void branche() {
        ServerLifecycleEvents.SERVER_STARTED.register(s -> { ETATS.clear(); SALES.clear(); synchronized (FILE) { FILE.clear(); } try { Scripts q = new Scripts(s); q.appel("demarre"); commandes(s.getCommands().getDispatcher(), q); q.appel("pret"); for (ServerLevel l : s.getAllLevels()) for (Entity e : l.getAllEntities()) if (e instanceof EntiteArsenal) apres(() -> S().appel("charge", js(e))); } catch (RuntimeException x) { Arsenal.LOG.error("Les scripts d'Arsenal n'ont pas démarré", x); Scripts.actif = null; } });
        ServerLifecycleEvents.SERVER_STOPPED.register(s -> { if (S() != null) S().ferme(); });
        CommandRegistrationCallback.EVENT.register((d, r, e) -> { if (S() != null) commandes(d, S()); });
        ServerTickEvents.START_SERVER_TICK.register(s -> { if (S() == null) return; for (ServerPlayer p : s.getPlayerList().getPlayers()) { Etat e = entrees(p); Vec3 q = p.position(); if (e.avant != null) e.v = q.distanceToSqr(e.avant) < 100 ? q.subtract(e.avant) : Vec3.ZERO; e.avant = q; if (e.tient && !p.isUsingItem()) fin(p); }
            List<Runnable> f; synchronized (FILE) { f = new ArrayList<>(FILE); FILE.clear(); } for (Runnable r : f) r.run(); S().tick(); });
        ServerTickEvents.END_SERVER_TICK.register(s -> { boss(s); for (Entity e : SALES) { Props p = e instanceof EntiteArsenal x ? x.props : e instanceof ServerPlayer q ? entrees(q).props : null; if (p != null && !p.change.isEmpty() && !e.isRemoved()) Reseau.suivi(e, p); } SALES.clear(); });
        ServerEntityEvents.ENTITY_LOAD.register((e, l) -> { if (S() == null || e instanceof Player) return; boolean c = creation; if (e instanceof EntiteArsenal && !c && e.tickCount == 0 && !Arsenal.neuve(e)) apres(() -> { if (!e.isRemoved()) S().appel("charge", js(e)); }); else apres(() -> { if (!e.isRemoved()) S().appel("apparait", js(e)); }); });
        ServerEntityEvents.ENTITY_UNLOAD.register((e, l) -> { if (S() != null && !(e instanceof Player) && Thread.currentThread() == S().serveur.getRunningThread()) S().pont.oublie(e); });
        EntityTrackingEvents.START_TRACKING.register((e, p) -> { Props q = e instanceof EntiteArsenal x ? x.props : e instanceof ServerPlayer o ? entrees(o).props : null; if (q != null && q.v.length > 0) Reseau.a(p, Reseau.PROPS, Reseau.props(e.getId(), q, true)); });
        ServerPlayConnectionEvents.JOIN.register((h, q, s) -> { ServerPlayer p = h.player; entrees(p).avant = null; if (S() == null) return; apres(() -> { S().appel("arrive", js(p)); }); Arsenal.apres(() -> { if (S() != null && !p.hasDisconnected()) S().appel("nait", js(p), true); }, 10); });
        ServerPlayConnectionEvents.DISCONNECT.register((h, s) -> { ServerPlayer p = h.player; Runnable r = () -> { if (S() == null) return; S().appel("part", js(p)); S().appel("parti", p.getUUID().toString(), p.getGameProfile().getName()); S().pont.oublie(p); ETATS.remove(p.getUUID()); }; if (S() != null && Thread.currentThread() != s.getRunningThread()) s.execute(r); else r.run(); });
        ServerPlayerEvents.AFTER_RESPAWN.register((o, n, v) -> { if (S() == null) return; js(n); entrees(n).avant = null; Props q = entrees(n).props; for (int i = 0; i < q.v.length; i++) q.change.set(i); SALES.add(n); apres(() -> S().appel("nait", js(n), false)); });
        ServerEntityWorldChangeEvents.AFTER_PLAYER_CHANGE_WORLD.register((p, a, b) -> { if (S() != null) js(p); });
        ServerLivingEntityEvents.AFTER_DAMAGE.register((e, s, b, d, k) -> { if (d > 0) blesse(e, d, cause(s), s.getEntity()); });
        ServerLivingEntityEvents.AFTER_DEATH.register((e, s) -> { mort(e, cause(s), s.getEntity()); });
        PlayerBlockBreakEvents.BEFORE.register((l, p, b, s, q) -> !(p instanceof ServerPlayer o) || S() == null || !Boolean.TRUE.equals(S().appel("casseAvant", js(o), S().pont.niveau(o.serverLevel()), b.getX(), b.getY(), b.getZ())));
        PlayerBlockBreakEvents.AFTER.register((l, p, b, s, q) -> { if (p instanceof ServerPlayer o && S() != null) { int i = Block.getId(s); apres(() -> S().appel("casse", js(o), S().pont.niveau(o.serverLevel()), b.getX(), b.getY(), b.getZ(), i)); } });
        UseItemCallback.EVENT.register((p, l, h) -> { ItemStack s = p.getItemInHand(h); if (h == InteractionHand.MAIN_HAND && p instanceof ServerPlayer o && S() != null && !o.isSpectator()) { entrees(o).usage = S().serveur.getTickCount(); if (Boolean.TRUE.equals(S().appel("utilise", js(o), pile(s)))) return InteractionResultHolder.fail(s); } return InteractionResultHolder.pass(p.getItemInHand(h)); });
        UseBlockCallback.EVENT.register((p, l, h, r) -> { if (h != InteractionHand.MAIN_HAND || p.isSpectator()) return InteractionResult.PASS; BlockPos b = r.getBlockPos(); BlockState q = l.getBlockState(b);
            if (!(p instanceof ServerPlayer o)) return q.getBlock() instanceof BlocArsenal k && k.composant != null && !p.isSecondaryUseActive() ? InteractionResult.SUCCESS : InteractionResult.PASS; if (S() == null) return InteractionResult.PASS;
            Etat e = entrees(o); int t = S().serveur.getTickCount(); boolean prem = t - e.clic > 6; e.clic = t; Vec3 f = r.getLocation(); Object v = S().appel("clic", js(o), S().pont.niveau(o.serverLevel()), b.getX(), b.getY(), b.getZ(), r.getDirection().get3DDataValue(), f.x - b.getX(), f.y - b.getY(), f.z - b.getZ(), prem); int k = v == null ? 0 : Pont.i(v); return k == 1 ? InteractionResult.FAIL : k == 2 ? InteractionResult.SUCCESS : InteractionResult.PASS; });
    }

    // ---------- commandes /arsenal:...
    private static void commandes(CommandDispatcher<CommandSourceStack> d, Scripts s) {
        List<JsonObject> l = s.pont.commandes; for (int i = 0; i < l.size(); i++) { JsonObject o = l.get(i); int n = i; int perm = (int) Pack.num(o, "permissionLevel", 0); JsonArray m = o.has("mandatoryParameters") ? o.getAsJsonArray("mandatoryParameters") : new JsonArray(), f = o.has("optionalParameters") ? o.getAsJsonArray("optionalParameters") : new JsonArray();
            var b = Commands.literal(o.get("name").getAsString()).requires(c -> perm == 0 || c.hasPermission(2) || c.getPlayer() != null && c.getServer().isSingleplayerOwner(c.getPlayer().getGameProfile())); List<JsonObject> p = new ArrayList<>(); m.forEach(x -> p.add(x.getAsJsonObject())); f.forEach(x -> p.add(x.getAsJsonObject()));
            ArgumentBuilder<CommandSourceStack, ?> suite = null; for (int k = p.size(); k >= 0; k--) { int K = k; ArgumentBuilder<CommandSourceStack, ?> a = k == 0 ? b : Commands.argument(p.get(k - 1).get("name").getAsString(), type(p.get(k - 1).get("type").getAsString())); if (k >= m.size()) a.executes(c -> lance(s, n, p.subList(0, K), c)); if (suite != null) a.then(suite); suite = a; }
            d.register(b); }
    }
    private static ArgumentType<?> type(String t) { return switch (t) { case "Boolean" -> BoolArgumentType.bool(); case "Integer" -> IntegerArgumentType.integer(); case "Float" -> DoubleArgumentType.doubleArg(); default -> StringArgumentType.string(); }; }
    private static int lance(Scripts s, int n, List<JsonObject> p, com.mojang.brigadier.context.CommandContext<CommandSourceStack> c) {
        JsonArray a = new JsonArray(); for (JsonObject o : p) { Object v = c.getArgument(o.get("name").getAsString(), Object.class); if (v instanceof Boolean b) a.add(b); else if (v instanceof Number x) a.add(x); else a.add(v.toString()); }
        Object r = s.appel("commande", n, c.getSource().getPlayer() == null ? null : js(c.getSource().getPlayer()), a.toString()); if (r != null && !r.toString().isEmpty()) c.getSource().sendSuccess(() -> Texte.de(r.toString()), false); return 1;
    }
}
