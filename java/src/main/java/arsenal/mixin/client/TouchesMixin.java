package arsenal.mixin.client;

import arsenal.client.Etat;
import net.minecraft.client.player.*;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(KeyboardInput.class)
public class TouchesMixin extends Input {
    @Inject(method = "tick", at = @At("TAIL")) private void arsenal$touches(boolean lent, float f, CallbackInfo c) {
        Etat.brutX = (left ? 1 : 0) - (right ? 1 : 0); Etat.brutY = (up ? 1 : 0) - (down ? 1 : 0); Etat.brutSaut = jumping; Etat.brutAcc = shiftKeyDown;
        boolean tout = Etat.libre(2); if (!tout || !Etat.libre(4)) leftImpulse = 0; if (!tout || forwardImpulse > 0 && !Etat.libre(9) || forwardImpulse < 0 && !Etat.libre(10)) forwardImpulse = 0; if (leftImpulse > 0 && !Etat.libre(11) || leftImpulse < 0 && !Etat.libre(12)) leftImpulse = 0; if (!tout || !Etat.libre(4)) { if (!tout || !Etat.libre(9)) up = false; if (!tout || !Etat.libre(10)) down = false; left = right = false; } if (!Etat.libre(6)) jumping = false; if (!Etat.libre(5)) shiftKeyDown = false;
    }
}
