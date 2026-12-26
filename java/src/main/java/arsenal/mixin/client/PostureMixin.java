package arsenal.mixin.client;

import arsenal.client.Mains;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.world.entity.LivingEntity;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(HumanoidModel.class)
public class PostureMixin {
    @Inject(method = "setupAnim(Lnet/minecraft/world/entity/LivingEntity;FFFFF)V", at = @At("TAIL")) private void arsenal$tenue(LivingEntity e, float a, float b, float t, float y, float x, CallbackInfo c) { if (e instanceof AbstractClientPlayer p) Mains.posture(p, (HumanoidModel<?>) (Object) this, Math.max(0, Math.min(1, t - p.tickCount))); }
}
