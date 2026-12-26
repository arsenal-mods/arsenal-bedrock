package arsenal.mixin.client;

import arsenal.client.*;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.player.*;
import net.minecraft.client.renderer.*;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(ItemInHandRenderer.class)
public class MainsMixin {
    @Inject(method = "renderHandsWithItems", at = @At("HEAD"), cancellable = true) private void arsenal$loin(float pt, PoseStack ps, MultiBufferSource.BufferSource b, LocalPlayer p, int l, CallbackInfo c) { if (Etat.cam) c.cancel(); }
    @Inject(method = "renderArmWithItem", at = @At("HEAD"), cancellable = true) private void arsenal$arme(AbstractClientPlayer p, float pt, float x, InteractionHand h, float s, ItemStack i, float e, PoseStack ps, MultiBufferSource b, int l, CallbackInfo c) {
        ItemStack m = p.getMainHandItem(); if (Mains.aspect(m) == null) return; if (h == InteractionHand.MAIN_HAND) Mains.premiere(p, m, ps, b, l, pt); c.cancel();
    }
}
