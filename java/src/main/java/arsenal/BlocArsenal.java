package arsenal;

import com.google.gson.*;
import net.minecraft.core.*;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.*;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.*;
import net.minecraft.world.level.storage.loot.LootParams;
import net.minecraft.world.phys.shapes.*;
import java.util.*;

/** Un bloc du pack, entièrement décrit par son fichier Bedrock. */
public class BlocArsenal extends Block {
    static List<EtatProp> enCours; static JsonObject defCours;
    public final String id; public final JsonObject comps; public final JsonArray perms; public final List<EtatProp> etats; public final String composant;
    private final Map<BlockState, JsonObject> fusion = new HashMap<>(); private final Map<BlockState, VoxelShape[]> formes = new HashMap<>();

    static BlocArsenal cree(String id, JsonObject d, Properties p) {
        JsonObject q = d.getAsJsonObject("description"); List<EtatProp> l = new ArrayList<>();
        if (q.has("states")) for (var e : q.getAsJsonObject("states").entrySet()) {
            JsonArray a = e.getValue().getAsJsonArray(); JsonPrimitive v = a.get(0).getAsJsonPrimitive(); List<String> s = new ArrayList<>(); a.forEach(x -> s.add(x.getAsString()));
            l.add(new EtatProp(e.getKey(), v.isNumber() ? 'n' : v.isBoolean() ? 'b' : 's', s));
        }
        if (q.has("traits")) { JsonObject t = q.getAsJsonObject("traits");
            if (t.has("minecraft:placement_direction")) l.add(new EtatProp("minecraft:cardinal_direction", 's', List.of("south", "north", "east", "west")));
            if (t.has("minecraft:placement_position")) l.add(new EtatProp("minecraft:block_face", 's', List.of("up", "down", "north", "south", "east", "west"))); }
        enCours = l; defCours = d; try { return new BlocArsenal(id, d, l, p); } finally { enCours = null; }
    }
    private BlocArsenal(String id, JsonObject d, List<EtatProp> l, Properties p) {
        super(p); this.id = id; etats = l; comps = d.getAsJsonObject("components"); perms = d.has("permutations") ? d.getAsJsonArray("permutations") : new JsonArray();
        String c = null; for (String k : comps.keySet()) if (k.startsWith("arsenal:")) c = k; composant = c;
        BlockState s = stateDefinition.any(); for (EtatProp e : l) s = s.setValue(e, e.getPossibleValues().iterator().next()); registerDefaultState(s);
    }
    protected void createBlockStateDefinition(StateDefinition.Builder<Block, BlockState> b) { for (EtatProp p : enCours) b.add(p); }

    /** Composants du bloc une fois appliquées les permutations qui correspondent à son état. */
    public synchronized JsonObject composants(BlockState s) {
        if (fusion == null) return calcule(s, defCours.getAsJsonObject("components"), defCours.has("permutations") ? defCours.getAsJsonArray("permutations") : new JsonArray(), enCours); return fusion.computeIfAbsent(s, k -> calcule(k, comps, perms, etats));
    }
    private static JsonObject calcule(BlockState k, JsonObject comps, JsonArray perms, List<EtatProp> etats) { JsonObject o = comps.deepCopy(); for (JsonElement e : perms) { JsonObject p = e.getAsJsonObject(); if (vrai(p.get("condition").getAsString(), k, etats)) for (var c : p.getAsJsonObject("components").entrySet()) o.add(c.getKey(), c.getValue()); } return o; }
    private static boolean vrai(String c, BlockState s, List<EtatProp> etats) {
        for (String t : c.split("&&")) { var m = java.util.regex.Pattern.compile("q\\.block_state\\('([^']+)'\\)\\s*==\\s*'?([^' ]+)'?").matcher(t.trim()); if (!m.find()) return false; EtatProp p = null; for (EtatProp q : etats) if (q.bedrock.equals(m.group(1))) p = q; if (p == null || !s.getValue(p).equals(m.group(2))) return false; }
        return true;
    }
    public EtatProp prop(String n) { for (EtatProp p : etats) if (p.bedrock.equals(n)) return p; return null; }

    private static VoxelShape boite(JsonElement e, int quart) {
        if (e == null || e.isJsonPrimitive() && e.getAsBoolean()) return Shapes.block(); if (e.isJsonPrimitive()) return Shapes.empty();
        JsonArray o = e.getAsJsonObject().getAsJsonArray("origin"), t = e.getAsJsonObject().getAsJsonArray("size");
        double x = o.get(0).getAsDouble(), y = o.get(1).getAsDouble(), z = o.get(2).getAsDouble(), X = x + t.get(0).getAsDouble(), Y = y + t.get(1).getAsDouble(), Z = z + t.get(2).getAsDouble();
        for (int i = 0; i < quart; i++) { double a = z, b = Z, c = -X, d = -x; x = a; X = b; z = c; Z = d; }
        return Block.box(x + 8, y, z + 8, X + 8, Y, Z + 8);
    }
    private synchronized VoxelShape[] formes(BlockState s) {
        return formes.computeIfAbsent(s, k -> { JsonObject c = composants(k); int q = 0; if (c.has("minecraft:transformation") && c.getAsJsonObject("minecraft:transformation").has("rotation")) q = Math.floorMod(Math.round(c.getAsJsonObject("minecraft:transformation").getAsJsonArray("rotation").get(1).getAsFloat() / 90), 4);
            return new VoxelShape[]{boite(c.get("minecraft:collision_box"), q), boite(c.get("minecraft:selection_box"), q)}; });
    }
    protected VoxelShape getCollisionShape(BlockState s, BlockGetter g, BlockPos p, CollisionContext c) { return formes(s)[0]; }
    protected VoxelShape getShape(BlockState s, BlockGetter g, BlockPos p, CollisionContext c) { VoxelShape v = formes(s)[1]; return v.isEmpty() ? formes(s)[0] : v; }
    protected VoxelShape getOcclusionShape(BlockState s, BlockGetter g, BlockPos p) { return plein() ? Shapes.block() : Shapes.empty(); }
    public boolean plein() { JsonElement g = comps.get("minecraft:geometry"); return g != null && g.isJsonPrimitive() && g.getAsString().equals("minecraft:geometry.full_block") && !transparent(); }
    public boolean transparent() { for (var m : comps.getAsJsonObject("minecraft:material_instances").entrySet()) { JsonElement r = m.getValue().getAsJsonObject().get("render_method"); if (r != null && !r.getAsString().equals("opaque")) return true; } return false; }
    public boolean melange() { for (var m : comps.getAsJsonObject("minecraft:material_instances").entrySet()) { JsonElement r = m.getValue().getAsJsonObject().get("render_method"); if (r != null && r.getAsString().equals("blend")) return true; } return false; }
    protected boolean propagatesSkylightDown(BlockState s, BlockGetter g, BlockPos p) { return !plein(); }
    protected int getLightBlock(BlockState s, BlockGetter g, BlockPos p) { return (int) Pack.num(comps, "minecraft:light_dampening", plein() ? 15 : 0); }
    protected float getShadeBrightness(BlockState s, BlockGetter g, BlockPos p) { return plein() ? .2f : 1f; }
    protected boolean skipRendering(BlockState s, BlockState o, Direction d) { return transparent() && o.is(this) && comps.get("minecraft:geometry").isJsonPrimitive() && comps.get("minecraft:geometry").getAsString().equals("minecraft:geometry.full_block"); }

    public BlockState getStateForPlacement(BlockPlaceContext c) {
        BlockState s = defaultBlockState(); EtatProp p = prop("minecraft:cardinal_direction"); if (p != null) s = s.setValue(p, c.getHorizontalDirection().getOpposite().getName());
        p = prop("minecraft:block_face"); if (p != null) s = s.setValue(p, c.getClickedFace().getName()); return s;
    }
    protected List<ItemStack> getDrops(BlockState s, LootParams.Builder b) {
        JsonElement t = comps.get("minecraft:loot"); List<ItemStack> l = new ArrayList<>();
        if (t == null) { if (asItem() != Items.AIR) l.add(new ItemStack(asItem())); return l; }
        JsonObject o = Pack.BUTIN.getAsJsonObject(t.getAsString()); if (o != null) for (JsonElement q : o.getAsJsonArray("pools")) for (JsonElement e : q.getAsJsonObject().getAsJsonArray("entries")) { Item i = Registres.OBJETS.get(e.getAsJsonObject().get("name").getAsString()); if (i != null) l.add(new ItemStack(i)); }
        return l;
    }
    protected void onPlace(BlockState s, Level l, BlockPos p, BlockState o, boolean m) { super.onPlace(s, l, p, o, m); }
}
