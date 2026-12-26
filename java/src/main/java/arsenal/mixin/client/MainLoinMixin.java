package arsenal.mixin.client;

import arsenal.client.Mains;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.*;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.item.*;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(ItemInHandLayer.class)
public abstract class MainLoinMixin<T extends LivingEntity, M extends EntityModel<T> & ArmedModel> extends RenderLayer<T, M> {
    private MainLoinMixin(RenderLayerParent<T, M> p) { super(p); }
    @Inject(method = "renderArmWithItem", at = @At("HEAD"), cancellable = true) private void arsenal$arme(LivingEntity e, ItemStack i, ItemDisplayContext d, HumanoidArm a, PoseStack ps, MultiBufferSource b, int l, CallbackInfo c) {
        if (!(e instanceof AbstractClientPlayer p) || Mains.aspect(p.getMainHandItem()) == null) return; if (i == p.getMainHandItem()) { ps.pushPose(); getParentModel().translateToHand(HumanoidArm.RIGHT, ps); Mains.troisieme(p, i, ps, b, l, Minecraft.getInstance().getTimer().getGameTimeDeltaPartialTick(true)); ps.popPose(); } c.cancel();
    }
}
