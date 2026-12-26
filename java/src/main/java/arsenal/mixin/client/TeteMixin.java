package arsenal.mixin.client;

import arsenal.ObjetArsenal;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.layers.CustomHeadLayer;
import net.minecraft.world.entity.*;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(CustomHeadLayer.class)
public class TeteMixin {
    @Inject(method = "render(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;ILnet/minecraft/world/entity/LivingEntity;FFFFFF)V", at = @At("HEAD"), cancellable = true) private void arsenal$tete(PoseStack ps, MultiBufferSource b, int l, LivingEntity e, float a, float f, float g, float h, float i, float j, CallbackInfo c) { if (e.getItemBySlot(EquipmentSlot.HEAD).getItem() instanceof ObjetArsenal) c.cancel(); }
}
