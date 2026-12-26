package arsenal;

import com.google.gson.*;
import net.minecraft.nbt.*;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.*;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.*;
import java.util.*;

/** Toute créature du pack : elle ne fait rien seule, les scripts la déplacent et changent ses propriétés. */
public class EntiteArsenal extends Entity {
    public final Props props; public float pv, pvMax; public final boolean blessable; public final CompoundTag dyn = new CompoundTag(); public boolean mort; public final double boss;
    private int pas; private double cx, cy, cz; private float cr, cp; public double[] trace;
    public EntiteArsenal(EntityType<?> t, Level l) {
        super(t, l); String id = EntityType.getKey(t).toString(); props = new Props(id); JsonObject c = Pack.CREATURES.getAsJsonObject(id).getAsJsonObject("components"), h = c.getAsJsonObject("minecraft:health");
        pvMax = h == null ? 0 : (float) Pack.num(h, "max", Pack.num(h, "value", 1)); pv = h == null ? 0 : (float) Pack.num(h, "value", pvMax);
        JsonObject d = c.getAsJsonObject("minecraft:damage_sensor"); boolean b = true; if (d != null) { JsonElement x = d.get("triggers"); if (x.isJsonArray()) x = x.getAsJsonArray().get(0); x = x.getAsJsonObject().get("deals_damage"); if (x != null && (x.getAsString().equals("no") || x.getAsString().equals("false"))) b = false; } blessable = b && h != null;
        boss = c.has("minecraft:boss") ? Pack.num(c.getAsJsonObject("minecraft:boss"), "hud_range", 55) : 0;
        noPhysics = true; setNoGravity(true); noCulling = true;
    }
    protected void defineSynchedData(SynchedEntityData.Builder b) {}
    protected void readAdditionalSaveData(CompoundTag t) { if (t.contains("pv")) pv = t.getFloat("pv"); props.lit(t.getCompound("props")); dyn.merge(t.getCompound("dyn")); }
    protected void addAdditionalSaveData(CompoundTag t) { t.putFloat("pv", pv); t.put("props", props.ecrit()); t.put("dyn", dyn.copy()); }
    public void tick() {
        xo = getX(); yo = getY(); zo = getZ(); yRotO = getYRot(); xRotO = getXRot(); tickCount++;
        if (level().isClientSide) { if (pas > 0) { double k = 1. / pas; setPos(getX() + (cx - getX()) * k, getY() + (cy - getY()) * k, getZ() + (cz - getZ()) * k); setYRot(yRotO + net.minecraft.util.Mth.wrapDegrees(cr - yRotO) * (float) k); setXRot(xRotO + net.minecraft.util.Mth.wrapDegrees(cp - xRotO) * (float) k); pas--; } }
        else { Vec3 v = getDeltaMovement(); if (v.lengthSqr() > 1e-8) { setPos(getX() + v.x, getY() + v.y, getZ() + v.z); setDeltaMovement(v.scale(.98)); } }
        if (tickCount % 5 == 0) for (Entity p : getPassengers()) if (p.isRemoved()) p.stopRiding();
    }
    public void lerpTo(double x, double y, double z, float yr, float xr, int n) { double d = distanceToSqr(x, y, z); if (d > 4096) { setPos(x, y, z); setYRot(yr); setXRot(xr); pas = 0; return; } cx = x; cy = y; cz = z; cr = yr; cp = xr; pas = 2; }
    public double lerpTargetX() { return pas > 0 ? cx : getX(); } public double lerpTargetY() { return pas > 0 ? cy : getY(); } public double lerpTargetZ() { return pas > 0 ? cz : getZ(); } public float lerpTargetXRot() { return pas > 0 ? cp : getXRot(); } public float lerpTargetYRot() { return pas > 0 ? cr : getYRot(); }
    public boolean hurt(DamageSource s, float a) { return !level().isClientSide && blesse(s, a, Evenements.cause(s), s.getEntity()); }
    public boolean blesse(DamageSource s, float a, String cause, Entity par) {
        if (!blessable || mort || isRemoved() || a <= 0) return false; pv -= a; Evenements.blesse(this, a, cause, par);
        if (pv <= 0) { mort = true; Evenements.mort(this, cause, par); Arsenal.apres(() -> { if (!isRemoved()) discard(); }, 20); } return true;
    }
    public void kill() { if (blessable) blesse(null, 1e6f, "none", null); else discard(); }
    public boolean isPickable() { return blessable && getBbWidth() > .15f; }
    public boolean isPushable() { return false; } public boolean isAttackable() { return blessable; } protected boolean canRide(Entity e) { return true; } public boolean ignoreExplosion(net.minecraft.world.level.Explosion e) { return true; }
    public boolean shouldRenderAtSqrDistance(double d) { return d < 512 * 512; } public boolean shouldBeSaved() { return !mort && super.shouldBeSaved(); } public boolean isOnFire() { return false; }
    protected MovementEmission getMovementEmission() { return MovementEmission.NONE; }
}
