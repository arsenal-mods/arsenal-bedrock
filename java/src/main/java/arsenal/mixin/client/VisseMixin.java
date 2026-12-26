package arsenal.mixin.client;

import arsenal.ObjetArsenal;
import net.minecraft.client.player.LocalPlayer;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

/** Tenir la gâchette ne ralentit pas le joueur, comme sur Bedrock. */
@Mixin(LocalPlayer.class)
public class VisseMixin {
    @Redirect(method = "aiStep", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/player/LocalPlayer;isUsingItem()Z")) private boolean arsenal$marche(LocalPlayer p) { return p.isUsingItem() && !(p.getUseItem().getItem() instanceof ObjetArsenal); }
}
