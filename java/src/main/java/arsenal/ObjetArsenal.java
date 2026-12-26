package arsenal;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.*;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.*;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

/** Un objet du pack. Son comportement est dans les scripts. */
public class ObjetArsenal extends Item implements Equipable {
    public final boolean maintien; public final EquipmentSlot port; public final float vitesse; public final boolean pasDeCasse;
    public ObjetArsenal(Properties p, boolean maintien, float vitesse, EquipmentSlot port, boolean pasDeCasse) { super(p); this.maintien = maintien; this.vitesse = vitesse; this.port = port; this.pasDeCasse = pasDeCasse; }
    public EquipmentSlot getEquipmentSlot() { return port == null ? EquipmentSlot.MAINHAND : port; }
    public InteractionResultHolder<ItemStack> use(Level l, Player p, InteractionHand h) {
        ItemStack s = p.getItemInHand(h);
        if (port != null) return swapWithEquipmentSlot(this, l, p, h);
        if (!maintien) return InteractionResultHolder.pass(s);
        p.startUsingItem(h); if (p instanceof ServerPlayer q) Evenements.debut(q, s); return InteractionResultHolder.consume(s);
    }
    public int getUseDuration(ItemStack s, LivingEntity e) { return maintien ? 72000 : 0; }
    public UseAnim getUseAnimation(ItemStack s) { return UseAnim.NONE; }
    public boolean canAttackBlock(BlockState s, Level l, BlockPos b, Player p) { return !(pasDeCasse && p.isCreative()); }

    /** Objet qui pose un bloc. */
    public static class Poseur extends BlockItem {
        public Poseur(Block b, Properties p) { super(b, p); }
        public String getDescriptionId() { return getOrCreateDescriptionId(); }
        protected boolean placeBlock(BlockPlaceContext c, BlockState s) { boolean ok = super.placeBlock(c, s); if (ok && c.getPlayer() instanceof ServerPlayer p) Evenements.pose(p, c.getClickedPos()); return ok; }
    }
}
