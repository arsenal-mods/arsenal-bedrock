package arsenal.client;

import arsenal.*;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.*;
import net.fabricmc.fabric.api.client.networking.v1.*;
import net.fabricmc.fabric.api.client.rendering.v1.*;
import net.minecraft.client.renderer.entity.player.PlayerRenderer;

public class ArsenalClient implements ClientModInitializer {
    public void onInitializeClient() {
        Registres.CREATURES.forEach((id, t) -> EntityRendererRegistry.register(t, c -> new RenduEntite(c, id))); BlocModele.branche();
        LivingEntityFeatureRendererRegistrationCallback.EVENT.register((t, r, h, c) -> { if (r instanceof PlayerRenderer p) h.register(new Mains.Portes(p)); });
        ClientPlayNetworking.registerGlobalReceiver(Reseau.Vers.T, (m, c) -> Etat.recu(m.d())); ClientPlayConnectionEvents.DISCONNECT.register((h, c) -> c.execute(Etat::vide)); ClientPlayConnectionEvents.JOIN.register((h, s, c) -> Etat.vide());
        ClientEntityEvents.ENTITY_LOAD.register((e, l) -> Etat.apparait(e)); ClientTickEvents.END_CLIENT_TICK.register(c -> { if (c.level != null && !c.isPaused()) Particules.tick(); if (c.player != null) Etat.envoie(); });
        WorldRenderEvents.AFTER_TRANSLUCENT.register(c -> Particules.dessine(c.camera(), c.tickCounter().getGameTimeDeltaPartialTick(false), c.positionMatrix(), c.lightmapTextureManager()));
        HudRenderCallback.EVENT.register((g, t) -> { if (!net.minecraft.client.Minecraft.getInstance().options.hideGui) Ecran.reperes(g); Ecran.fondu(g); });
        if (System.getProperty("arsenal.essai") != null) Essai.branche();
    }
}
