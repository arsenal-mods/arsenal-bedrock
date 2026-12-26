package arsenal.mixin;

import arsenal.Evenements;
import it.unimi.dsi.fastutil.objects.ObjectArrayList;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.*;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import java.util.List;

@Mixin(Explosion.class)
public class ExplosionMixin {
    @Shadow @Final private Level level; @Shadow @Final private Entity source; @Shadow @Final private ObjectArrayList<BlockPos> toBlow;
    @Inject(method = "finalizeExplosion", at = @At("HEAD")) private void arsenal$blocs(boolean p, CallbackInfo c) { if (level instanceof ServerLevel l) { List<BlockPos> b = Evenements.explosion(l, source, List.copyOf(toBlow)); toBlow.clear(); toBlow.addAll(b); } }
}
