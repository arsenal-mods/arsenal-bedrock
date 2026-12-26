package arsenal.mixin.client;

import arsenal.client.*;
import net.minecraft.client.DeltaTracker;
import net.minecraft.client.gui.*;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.*;

@Mixin(Gui.class)
public class InterfaceMixin {
    @Shadow private Component title; @Shadow private int titleTime;
    @Inject(method = "renderCameraOverlays", at = @At("TAIL")) private void arsenal$voile(GuiGraphics g, DeltaTracker t, CallbackInfo c) { if (title != null && titleTime > 0) Ecran.voile(g, title.getString()); }
    @Shadow private Component overlayMessageString; @Shadow private int overlayMessageTime;
    /** Bedrock coupe les longues lignes au-dessus de la barre d'objets ; Java les laisse sortir de l'écran. */
    @Inject(method = "renderOverlayMessage", at = @At("HEAD"), cancellable = true) private void arsenal$ligne(GuiGraphics g, DeltaTracker t, CallbackInfo c) {
        var f = net.minecraft.client.Minecraft.getInstance().font; if (overlayMessageString == null || overlayMessageTime <= 0) return; int max = Math.min(g.guiWidth() - 20, 340); String s = overlayMessageString.getString(); if (f.width(overlayMessageString) <= max && s.indexOf('\n') < 0) return; c.cancel(); int a = Math.min(255, (int) ((overlayMessageTime - t.getGameTimeDeltaPartialTick(false)) * 255 / 20)); if (a <= 8) return;
        var l = f.split(overlayMessageString, max); int y = g.guiHeight() - 68 - (l.size() - 1) * 10; for (var q : l) { g.drawString(f, q, (g.guiWidth() - f.width(q)) / 2, y, 0xFFFFFF | a << 24); y += 10; }
    }
    @Inject(method = "renderCrosshair", at = @At("HEAD"), cancellable = true) private void arsenal$mire(GuiGraphics g, DeltaTracker t, CallbackInfo c) { if (Etat.cache("Crosshair")) c.cancel(); }
    @Inject(method = "renderHotbarAndDecorations", at = @At("HEAD"), cancellable = true) private void arsenal$barre(GuiGraphics g, DeltaTracker t, CallbackInfo c) { if (Etat.cache("Hotbar")) c.cancel(); }
    @Inject(method = "renderEffects", at = @At("HEAD"), cancellable = true) private void arsenal$effets(GuiGraphics g, DeltaTracker t, CallbackInfo c) { if (Etat.cache("StatusEffects")) c.cancel(); }
}
