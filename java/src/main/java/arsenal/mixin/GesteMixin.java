package arsenal.mixin;

import arsenal.Evenements;
import net.minecraft.network.protocol.game.ServerboundSwingPacket;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.ServerGamePacketListenerImpl;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(ServerGamePacketListenerImpl.class)
public class GesteMixin {
    @Shadow public ServerPlayer player;
    @Inject(method = "handleAnimate", at = @At("TAIL")) private void arsenal$geste(ServerboundSwingPacket p, CallbackInfo c) { Evenements.geste(player); }
}
