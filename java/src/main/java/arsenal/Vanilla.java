package arsenal;

import com.google.gson.*;
import net.minecraft.core.*;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.*;
import java.util.*;

/** Correspondance entre les blocs de Bedrock et ceux de Java. */
public final class Vanilla {
    static final Map<String, String> VERS = new HashMap<>(), DEPUIS = new HashMap<>();
    static { String[] t = {"magma", "magma_block", "slime", "slime_block", "snow", "snow_block", "snow_layer", "snow", "portal", "nether_portal", "mob_spawner", "spawner", "bed", "red_bed", "undyed_shulker_box", "shulker_box", "azalea_leaves_flowered", "flowering_azalea_leaves", "dirt_with_roots", "rooted_dirt", "waxed_copper", "waxed_copper_block", "web", "cobweb", "brick_block", "bricks", "nether_brick", "nether_bricks", "noteblock", "note_block", "waterlily", "lily_pad", "reeds", "sugar_cane", "deadbush", "dead_bush", "yellow_flower", "dandelion", "red_flower", "poppy", "trip_wire", "tripwire", "golden_rail", "powered_rail", "stone_block_slab", "smooth_stone_slab", "wooden_button", "oak_button", "wooden_door", "oak_door", "trapdoor", "oak_trapdoor", "fence_gate", "oak_fence_gate", "grass_path", "dirt_path", "frame", "air", "sea_pickle", "sea_pickle", "end_bricks", "end_stone_bricks", "hardened_clay", "terracotta", "lit_pumpkin", "jack_o_lantern", "stonecutter_block", "stonecutter", "melon_block", "melon", "concrete_powder", "white_concrete_powder", "bamboo_sapling", "bamboo_sapling", "wall_sign", "oak_wall_sign", "standing_sign", "oak_sign", "unpowered_repeater", "repeater", "powered_repeater", "repeater", "bush", "short_grass"};
        for (int i = 0; i < t.length; i += 2) { VERS.put(t[i], t[i + 1]); if (!t[i].equals("bush") && !t[i + 1].equals("air")) DEPUIS.putIfAbsent(t[i + 1], t[i]); }
        for (String k : List.of("dandelion", "poppy", "red_bed", "repeater", "oak_button", "oak_door", "oak_trapdoor", "smooth_stone_slab")) DEPUIS.remove(k); }
    static final Direction[] D = {Direction.DOWN, Direction.UP, Direction.NORTH, Direction.SOUTH, Direction.WEST, Direction.EAST};
    static final Direction[] W = {Direction.EAST, Direction.WEST, Direction.SOUTH, Direction.NORTH};

    static Block bloc(String id) {
        if (id.startsWith("arsenal:")) return Registres.BLOCS.get(id);
        String n = id.substring(id.indexOf(':') + 1); if (n.startsWith("light_block")) return Blocks.LIGHT; if (n.equals("flowing_water")) return Blocks.WATER; if (n.equals("flowing_lava")) return Blocks.LAVA; if (n.startsWith("lit_") && !n.equals("lit_pumpkin")) n = n.substring(4);
        return BuiltInRegistries.BLOCK.getOptional(ResourceLocation.withDefaultNamespace(VERS.getOrDefault(n, n))).orElse(null);
    }
    static BlockState resout(String id, JsonObject st) {
        Block b = bloc(id); if (b == null) return null; BlockState s = b.defaultBlockState();
        if (b instanceof BlocArsenal a) { for (var e : st.entrySet()) { EtatProp p = a.prop(e.getKey()); String v = e.getValue().getAsString(); if (p != null && p.genre == 'n') v = Integer.toString(e.getValue().getAsInt()); if (p == null || !p.getPossibleValues().contains(v)) return null; s = s.setValue(p, v); } return s; }
        if (id.contains("light_block_")) s = s.setValue(BlockStateProperties.LEVEL, Integer.parseInt(id.substring(id.lastIndexOf('_') + 1))); if (id.startsWith("minecraft:lit_") && s.hasProperty(BlockStateProperties.LIT)) s = s.setValue(BlockStateProperties.LIT, true); if (id.contains("flowing_")) s = s.setValue(LiquidBlock.LEVEL, 1);
        for (var e : st.entrySet()) { String k = e.getKey(); JsonPrimitive v = e.getValue().getAsJsonPrimitive();
            if (k.startsWith("java:")) { Property<?> p = b.getStateDefinition().getProperty(k.substring(5)); if (p != null) s = met(s, p, v.getAsString()); continue; }
            switch (k) {
                case "weirdo_direction" -> s = s.trySetValue(BlockStateProperties.HORIZONTAL_FACING, W[v.getAsInt()]);
                case "upside_down_bit" -> s = s.trySetValue(BlockStateProperties.HALF, vrai(v) ? Half.TOP : Half.BOTTOM);
                case "minecraft:vertical_half" -> { if (s.hasProperty(BlockStateProperties.SLAB_TYPE)) s = s.setValue(BlockStateProperties.SLAB_TYPE, v.getAsString().equals("top") ? SlabType.TOP : SlabType.BOTTOM); }
                case "top_slot_bit" -> { if (s.hasProperty(BlockStateProperties.SLAB_TYPE)) s = s.setValue(BlockStateProperties.SLAB_TYPE, vrai(v) ? SlabType.TOP : SlabType.BOTTOM); }
                case "facing_direction" -> { Direction d = D[v.getAsInt() % 6]; if (s.hasProperty(BlockStateProperties.ATTACH_FACE)) { s = s.setValue(BlockStateProperties.ATTACH_FACE, d == Direction.UP ? AttachFace.FLOOR : d == Direction.DOWN ? AttachFace.CEILING : AttachFace.WALL); if (d.getAxis().isHorizontal()) s = s.setValue(BlockStateProperties.HORIZONTAL_FACING, d); } else if (s.hasProperty(BlockStateProperties.FACING)) s = s.setValue(BlockStateProperties.FACING, d); else if (d.getAxis().isHorizontal()) s = s.trySetValue(BlockStateProperties.HORIZONTAL_FACING, d); }
                case "minecraft:cardinal_direction" -> { Direction d = Direction.byName(v.getAsString()); if (d != null && d.getAxis().isHorizontal()) s = s.trySetValue(BlockStateProperties.HORIZONTAL_FACING, d); }
                case "pillar_axis" -> s = s.trySetValue(BlockStateProperties.AXIS, Direction.Axis.byName(v.getAsString()));
                case "hanging" -> s = s.trySetValue(BlockStateProperties.HANGING, vrai(v)); case "persistent_bit" -> s = s.trySetValue(BlockStateProperties.PERSISTENT, vrai(v)); case "height" -> s = s.trySetValue(BlockStateProperties.LAYERS, Math.min(8, v.getAsInt() + 1));
                case "liquid_depth" -> s = s.trySetValue(LiquidBlock.LEVEL, Math.min(15, v.getAsInt())); case "open_bit" -> s = s.trySetValue(BlockStateProperties.OPEN, vrai(v)); default -> {} } }
        return s;
    }
    private static boolean vrai(JsonPrimitive v) { return v.isBoolean() ? v.getAsBoolean() : v.isNumber() ? v.getAsInt() != 0 : v.getAsString().equals("true"); }
    private static <T extends Comparable<T>> BlockState met(BlockState s, Property<T> p, String v) { return p.getValue(v).map(x -> s.setValue(p, x)).orElse(s); }
    private static <T extends Comparable<T>> String nom(BlockState s, Property<T> p) { return p.getName(s.getValue(p)); }

    private static final Map<BlockState, String> TYPES = new IdentityHashMap<>();
    static String type(BlockState s) { return TYPES.computeIfAbsent(s, k -> { Block b = k.getBlock(); if (b instanceof BlocArsenal a) return a.id; if (k.isAir()) return "minecraft:air"; if (b == Blocks.WATER) return k.getFluidState().isSource() ? "minecraft:water" : "minecraft:flowing_water"; if (b == Blocks.LAVA) return k.getFluidState().isSource() ? "minecraft:lava" : "minecraft:flowing_lava"; if (b == Blocks.LIGHT) return "minecraft:light_block_" + k.getValue(BlockStateProperties.LEVEL);
        String n = BuiltInRegistries.BLOCK.getKey(b).getPath(); if ((b == Blocks.FURNACE || b == Blocks.BLAST_FURNACE || b == Blocks.SMOKER) && k.getValue(BlockStateProperties.LIT)) return "minecraft:lit_" + n; return BuiltInRegistries.BLOCK.getKey(b).getNamespace() + ":" + DEPUIS.getOrDefault(n, n); }); }
    static String etats(BlockState s) {
        JsonObject o = new JsonObject(); if (s.getBlock() instanceof BlocArsenal a) { for (EtatProp p : a.etats) { String v = s.getValue(p); if (p.genre == 'n') o.addProperty(p.bedrock, Integer.parseInt(v)); else if (p.genre == 'b') o.addProperty(p.bedrock, v.equals("true")); else o.addProperty(p.bedrock, v); } return o.toString(); }
        for (Property<?> p : s.getProperties()) o.addProperty("java:" + p.getName(), nom(s, p));
        if (s.hasProperty(BlockStateProperties.LAYERS)) o.addProperty("height", s.getValue(BlockStateProperties.LAYERS) - 1); if (s.hasProperty(BlockStateProperties.FACING)) o.addProperty("facing_direction", s.getValue(BlockStateProperties.FACING).get3DDataValue()); else if (s.getBlock() instanceof LadderBlock) o.addProperty("facing_direction", s.getValue(BlockStateProperties.HORIZONTAL_FACING).get3DDataValue());
        if (s.getBlock() instanceof LiquidBlock) o.addProperty("liquid_depth", s.getValue(LiquidBlock.LEVEL)); return o.toString();
    }
    static boolean solide(BlockState s) { return !s.isAir() && !(s.getBlock() instanceof LiquidBlock) && s.blocksMotion(); }
    static int drapeaux(BlockState s) { return (s.isAir() ? 1 : 0) | (s.getBlock() instanceof LiquidBlock ? 2 : 0) | (solide(s) ? 4 : 0) | (!s.getFluidState().isEmpty() && !(s.getBlock() instanceof LiquidBlock) ? 8 : 0); }
    static String creature(net.minecraft.world.entity.EntityType<?> t) { String n = net.minecraft.world.entity.EntityType.getKey(t).toString(); return switch (n) { case "minecraft:experience_orb" -> "minecraft:xp_orb"; case "minecraft:firework_rocket" -> "minecraft:fireworks_rocket"; case "minecraft:zombified_piglin" -> "minecraft:zombie_pigman"; case "minecraft:villager" -> "minecraft:villager_v2"; default -> n; }; }
    static String versCreature(String n) { return switch (n) { case "minecraft:xp_orb" -> "minecraft:experience_orb"; case "minecraft:fireworks_rocket" -> "minecraft:firework_rocket"; case "minecraft:zombie_pigman" -> "minecraft:zombified_piglin"; case "minecraft:villager_v2" -> "minecraft:villager"; default -> n; }; }
}
