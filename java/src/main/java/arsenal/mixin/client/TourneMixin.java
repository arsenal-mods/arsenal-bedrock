package arsenal.mixin.client;

import arsenal.client.Etat;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.world.entity.Entity;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(Entity.class)
public abstract class TourneMixin {
    @Shadow public abstract void turn(double y, double x); @Unique private boolean arsenal$dedans;
    @Inject(method = "turn", at = @At("HEAD"), cancellable = true) private void arsenal$tourne(double y, double x, CallbackInfo c) { if (arsenal$dedans || !((Object) this instanceof LocalPlayer)) return; if (!Etat.libre(1)) { c.cancel(); return; } double s = Etat.sensibilite(); if (s < 1) { c.cancel(); arsenal$dedans = true; try { turn(y * s, x * s); } finally { arsenal$dedans = false; } } }
}
