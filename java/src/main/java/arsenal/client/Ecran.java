package arsenal.client;

import net.minecraft.client.*;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import java.util.Map;

/** Ce qui se pose par-dessus la vue : lunettes, fondus, repères. */
public final class Ecran {
    private static final Map<Character, String> VOILES = Map.of('\uE4F0', "lunette_sniper", '\uE4F1', "lunette_x4", '\uE4F2', "masque", '\uE4F3', "jumelles", '\uE4F4', "fpv", '\uE4F5', "vision", '\uE4F6', "camera", '\uE4F7', "tourelle");
    public static void voile(GuiGraphics g, String titre) { if (titre == null) return; for (var e : VOILES.entrySet()) if (titre.indexOf(e.getKey()) >= 0) { int h = g.guiHeight(), w = h * 3, x = (g.guiWidth() - w) / 2; com.mojang.blaze3d.systems.RenderSystem.enableBlend(); g.blit(ResourceLocation.fromNamespaceAndPath("arsenal", "textures/ui/arsenal/" + e.getValue() + ".png"), x, 0, w, h, 0, 0, 1, 1, 1, 1); if (x > 0) { g.fill(0, 0, x, h, 0xFF000000); g.fill(x + w, 0, g.guiWidth(), h, 0xFF000000); } } }
    static void fondu(GuiGraphics g) { if (Etat.fdeb < 0) return; double t = (System.nanoTime() - Etat.fdeb) / 1e9, a; if (t < Etat.fin) a = t / Math.max(1e-3, Etat.fin); else if (t < Etat.fin + Etat.hold) a = 1; else if (t < Etat.fin + Etat.hold + Etat.fout) a = 1 - (t - Etat.fin - Etat.hold) / Math.max(1e-3, Etat.fout); else { Etat.fdeb = -1; return; } g.fill(0, 0, g.guiWidth(), g.guiHeight(), (int) (a * 255) << 24 | (int) (Etat.fr * 255) << 16 | (int) (Etat.fg * 255) << 8 | (int) (Etat.fb * 255)); }
    static void reperes(GuiGraphics g) { if (Etat.REPERES.isEmpty() || Etat.cam) return; Camera c = Minecraft.getInstance().gameRenderer.getMainCamera(); int w = 182, x0 = (g.guiWidth() - w) / 2, y = g.guiHeight() - 29; g.fill(x0, y, x0 + w, y + 5, 0x90000000); for (double[] r : Etat.REPERES) { double dx = r[0] - c.getPosition().x, dz = r[2] - c.getPosition().z; float a = Mth.wrapDegrees((float) Math.toDegrees(Math.atan2(-dx, dz)) - c.getYRot()); if (Math.abs(a) > 60) continue; int x = x0 + w / 2 + (int) (a / 60 * (w / 2 - 4)), k = 0xFF000000 | (int) (r[3] * 255) << 16 | (int) (r[4] * 255) << 8 | (int) (r[5] * 255); g.fill(x - 3, y - 1, x + 4, y + 6, 0xFF000000); g.fill(x - 2, y, x + 3, y + 5, k); } }
}
