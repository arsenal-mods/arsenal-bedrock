package arsenal.client;

import com.google.gson.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.sounds.*;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.*;
import net.minecraft.util.*;
import net.minecraft.world.phys.Vec3;
import java.util.*;

/** Sons avec les distances de Bedrock : plein volume jusqu'à "min", silence à "max". */
public final class Sons {
    private static final JsonObject S = arsenal.Pack.json("sons.json"); private static final Map<String, String> JEU = Map.of("bucket.empty_water", "item.bucket.empty", "dig.grass", "block.grass.break", "dig.wood", "block.wood.break", "fire.fire", "block.fire.ambient", "liquid.water", "block.water.ambient", "random.break", "entity.item.break", "random.fizz", "block.fire.extinguish", "random.glass", "block.glass.break", "random.splash", "entity.generic.splash", "random.explode", "entity.generic.explode"); private static final List<Son> EN_COURS = new ArrayList<>();
    static final class Son extends AbstractTickableSoundInstance { final String nom; final double min, max; final float v0; final boolean suit; Son(String nom, ResourceLocation r, double min, double max, Vec3 p, float v, float h) { super(SoundEvent.createVariableRangeEvent(r), SoundSource.PLAYERS, RandomSource.create()); this.nom = nom; this.min = min; this.max = Math.max(max, 1) * Math.max(1, Math.min(4, v)); v0 = Math.min(1, v); pitch = h; suit = p == null; attenuation = Attenuation.NONE; relative = suit; if (p != null) { x = p.x; y = p.y; z = p.z; } regle(); }
        private void regle() { if (suit) { volume = v0; return; } double d = Minecraft.getInstance().gameRenderer.getMainCamera().getPosition().distanceTo(new Vec3(x, y, z)); volume = (float) (v0 * Mth.clamp(1 - (d - min) / Math.max(.1, max - min), 0, 1)); } public void tick() { regle(); } public boolean canStartSilent() { return true; } void fin() { stop(); } }
    static void joue(String k, double x, double y, double z, float v, float h) { Minecraft mc = Minecraft.getInstance(); if (mc.level == null) return; JsonObject o = S.getAsJsonObject(k); ResourceLocation r = o != null ? ResourceLocation.fromNamespaceAndPath("arsenal", k.replaceFirst("^arsenal\\.", "")) : JEU.containsKey(k) ? ResourceLocation.withDefaultNamespace(JEU.get(k)) : null; if (r == null) return; Vec3 p = Double.isNaN(x) ? null : new Vec3(x, y, z); double max = o == null ? 16 : o.get("max").getAsDouble(), min = o == null ? 0 : o.get("min").getAsDouble(); if (p != null && mc.gameRenderer.getMainCamera().getPosition().distanceTo(p) > max * Math.max(1, Math.min(4, v)) + 4) return; Son s = new Son(k, r, min, max, p, v, Mth.clamp(h, .5f, 2f)); EN_COURS.removeIf(q -> !mc.getSoundManager().isActive(q)); EN_COURS.add(s); mc.getSoundManager().play(s); }
    static void stop(String k) { for (Son s : List.copyOf(EN_COURS)) if (k.isEmpty() || s.nom.equals(k)) { s.fin(); Minecraft.getInstance().getSoundManager().stop(s); EN_COURS.remove(s); } }
    static void vide() { stop(""); }
}
