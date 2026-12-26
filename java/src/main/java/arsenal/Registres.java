package arsenal;

import com.google.gson.*;
import net.fabricmc.fabric.api.itemgroup.v1.FabricItemGroup;
import net.minecraft.core.*;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.*;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.ai.attributes.*;
import net.minecraft.world.item.*;
import net.minecraft.world.item.component.ItemAttributeModifiers;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.material.*;
import java.util.*;

public final class Registres {
    public static final Map<String, BlocArsenal> BLOCS = new LinkedHashMap<>(); public static final Map<String, Item> OBJETS = new LinkedHashMap<>(); public static final Map<String, EntityType<EntiteArsenal>> CREATURES = new LinkedHashMap<>();
    static ResourceLocation rl(String s) { return ResourceLocation.parse(s); }
    static SoundType son(String s) { return switch (s) { case "metal" -> SoundType.METAL; case "cloth" -> SoundType.WOOL; case "glass" -> SoundType.GLASS; case "wood" -> SoundType.WOOD; case "gravel" -> SoundType.GRAVEL; case "copper" -> SoundType.COPPER; case "netherite" -> SoundType.NETHERITE_BLOCK; case "iron" -> SoundType.METAL; default -> SoundType.STONE; }; }
    static MapColor carte(String h) { int c = Integer.parseInt(h.substring(1), 16), r = c >> 16, g = c >> 8 & 255, b = c & 255, d = 1 << 30; MapColor m = MapColor.METAL; for (int i = 1; i < 62; i++) { MapColor k = MapColor.byId(i); int q = k.col, e = sq((q >> 16) - r) + sq((q >> 8 & 255) - g) + sq((q & 255) - b); if (e < d) { d = e; m = k; } } return m; }
    static int sq(int a) { return a * a; }

    static void enregistre() {
        for (var e : Pack.BLOCS.entrySet()) { String id = e.getKey(); JsonObject d = e.getValue().getAsJsonObject(), c = d.getAsJsonObject("components");
            var p = net.minecraft.world.level.block.state.BlockBehaviour.Properties.of().sound(son(Pack.SONS_BLOC.has(id) ? Pack.SONS_BLOC.get(id).getAsString() : "stone")).dynamicShape();
            JsonElement m = c.get("minecraft:destructible_by_mining"); p.destroyTime(m == null ? 1.5f : m.isJsonPrimitive() ? (m.getAsBoolean() ? 0 : -1) : (float) Pack.num(m.getAsJsonObject(), "seconds_to_destroy", 0) / 1.5f);
            JsonElement x = c.get("minecraft:destructible_by_explosion"); p.explosionResistance(x == null || x.isJsonPrimitive() ? (x != null && !x.getAsBoolean() ? 3600000f : 0f) : (float) Pack.num(x.getAsJsonObject(), "explosion_resistance", 0));
            if (c.has("minecraft:map_color")) p.mapColor(carte(c.get("minecraft:map_color").isJsonPrimitive() ? c.get("minecraft:map_color").getAsString() : "#808080"));
            JsonElement g = c.get("minecraft:geometry"); boolean cube = g != null && g.isJsonPrimitive() && g.getAsString().equals("minecraft:geometry.full_block"), tr = false; for (var q : c.getAsJsonObject("minecraft:material_instances").entrySet()) { var r = q.getValue().getAsJsonObject().get("render_method"); if (r != null && !r.getAsString().equals("opaque")) tr = true; }
            if (!cube || tr) p.noOcclusion(); JsonElement cb = c.get("minecraft:collision_box"); if (cb != null && cb.isJsonPrimitive() && !cb.getAsBoolean()) p.noCollission();
            p.lightLevel(s -> s.getBlock() instanceof BlocArsenal b ? (int) Pack.num(b.composants(s), "minecraft:light_emission", 0) : 0); p.pushReaction(PushReaction.BLOCK); p.isValidSpawn((a, b, f, t) -> false); if (!cube) { p.isViewBlocking((a, b, f) -> false); p.isSuffocating((a, b, f) -> false); }
            BlocArsenal b = BlocArsenal.cree(id, d, p); BLOCS.put(id, Registry.register(BuiltInRegistries.BLOCK, rl(id), b)); }
        for (var e : Pack.OBJETS.entrySet()) { String id = e.getKey(); JsonObject c = e.getValue().getAsJsonObject().getAsJsonObject("components"); Item.Properties p = new Item.Properties();
            JsonElement ms = c.get("minecraft:max_stack_size"); int max = ms == null ? 64 : ms.isJsonPrimitive() ? ms.getAsInt() : ms.getAsJsonObject().get("value").getAsInt(); Item i;
            JsonObject bp = c.getAsJsonObject("minecraft:block_placer");
            if (bp != null) i = new ObjetArsenal.Poseur(BLOCS.get(bp.get("block").getAsString()), p.stacksTo(max));
            else { EquipmentSlot s = null; if (c.has("minecraft:durability")) p.durability(c.getAsJsonObject("minecraft:durability").get("max_durability").getAsInt()); else p.stacksTo(max);
                if (c.has("minecraft:wearable")) { JsonObject w = c.getAsJsonObject("minecraft:wearable"); s = switch (w.get("slot").getAsString()) { case "slot.armor.head" -> EquipmentSlot.HEAD; case "slot.armor.legs" -> EquipmentSlot.LEGS; case "slot.armor.feet" -> EquipmentSlot.FEET; default -> EquipmentSlot.CHEST; };
                    p.attributes(ItemAttributeModifiers.builder().add(Attributes.ARMOR, new AttributeModifier(rl("arsenal:armure_" + s.getName()), Pack.num(w, "protection", 0), AttributeModifier.Operation.ADD_VALUE), EquipmentSlotGroup.bySlot(s)).build()); }
                JsonObject u = c.getAsJsonObject("minecraft:use_modifiers"); i = new ObjetArsenal(p, u != null, u == null ? 1 : (float) Pack.num(u, "movement_modifier", 1), s, c.has("minecraft:can_destroy_in_creative") && !c.get("minecraft:can_destroy_in_creative").getAsBoolean()); }
            OBJETS.put(id, Registry.register(BuiltInRegistries.ITEM, rl(id), i)); if (i instanceof BlockItem b) b.registerBlocks(Item.BY_BLOCK, b); }
        for (var e : Pack.CREATURES.entrySet()) { String id = e.getKey(); if (!id.startsWith("arsenal:")) continue; JsonObject c = e.getValue().getAsJsonObject().getAsJsonObject("components"); JsonObject b = c.getAsJsonObject("minecraft:collision_box"); float w = (float) Pack.num(b, "width", .1), h = (float) Pack.num(b, "height", .1);
            JsonObject t = c.getAsJsonObject("minecraft:custom_hit_test"); if (t != null) for (JsonElement q : t.getAsJsonArray("hitboxes")) { w = Math.max(w, (float) Pack.num(q.getAsJsonObject(), "width", 0)); h = Math.max(h, (float) Pack.num(q.getAsJsonObject(), "height", 0)); }
            CREATURES.put(id, Registry.register(BuiltInRegistries.ENTITY_TYPE, rl(id), EntityType.Builder.<EntiteArsenal>of(EntiteArsenal::new, MobCategory.MISC).sized(w, h).clientTrackingRange(32).updateInterval(1).fireImmune().build(id))); }
        Registry.register(BuiltInRegistries.CREATIVE_MODE_TAB, rl("arsenal:objets"), FabricItemGroup.builder().icon(() -> new ItemStack(OBJETS.get("arsenal:fusil_assaut"))).title(Component.translatable("itemGroup.arsenal.objets")).displayItems((q, o) -> ordre().forEach(o::accept)).build());
    }
    /** Ordre du menu créatif de Bedrock, puis le reste. */
    static List<Item> ordre() {
        LinkedHashSet<Item> l = new LinkedHashSet<>(); try { for (JsonElement c : Pack.CATALOGUE.getAsJsonObject("minecraft:crafting_items_catalog").getAsJsonArray("categories")) for (JsonElement g : c.getAsJsonObject().getAsJsonArray("groups")) for (JsonElement i : g.getAsJsonObject().getAsJsonArray("items")) { Item q = OBJETS.get(i.isJsonPrimitive() ? i.getAsString() : i.getAsJsonObject().get("name").getAsString()); if (q != null) l.add(q); } } catch (RuntimeException e) { Arsenal.LOG.warn("catalogue", e); }
        l.addAll(OBJETS.values()); return new ArrayList<>(l);
    }
}
