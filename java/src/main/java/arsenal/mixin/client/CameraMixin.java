package arsenal.mixin.client;

import arsenal.client.Etat;
import net.minecraft.client.Camera;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.BlockGetter;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(Camera.class)
public abstract class CameraMixin {
    @Shadow private boolean detached; @Shadow protected abstract void setPosition(double x, double y, double z); @Shadow protected abstract void setRotation(float y, float x); @Shadow protected abstract void move(float a, float b, float c); @Shadow public abstract float getXRot(); @Shadow public abstract float getYRot();
    @Inject(method = "setup", at = @At("TAIL")) private void arsenal$vue(BlockGetter l, Entity e, boolean d, boolean m, float pt, CallbackInfo c) {
        if (Etat.avance()) { detached = true; setRotation(Etat.yaw(), Etat.pitch()); setPosition(Etat.x(), Etat.y(), Etat.z()); }
        float[] s = Etat.secousse(); if (s != null) { if (s[3] > 0) setRotation(getYRot() + s[0] * 2.4f, getXRot() + s[1] * 2.4f); else move(s[2] * .05f, s[0] * .1f, s[1] * .1f); }
    }
}
