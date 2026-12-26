package arsenal.mixin.client;

import arsenal.client.Etat;
import net.minecraft.client.*;
import net.minecraft.client.renderer.GameRenderer;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(GameRenderer.class)
public class VueMixin {
    @Inject(method = "getFov", at = @At("RETURN"), cancellable = true) private void arsenal$champ(Camera c, float pt, boolean regle, CallbackInfoReturnable<Double> r) { if (regle) r.setReturnValue((double) Etat.champ((float) (double) r.getReturnValue())); }
}
