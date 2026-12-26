package arsenal.client;

import com.mojang.blaze3d.platform.NativeImage;
import com.mojang.blaze3d.vertex.*;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.*;
import net.minecraft.client.renderer.texture.*;
import net.minecraft.resources.ResourceLocation;
import org.joml.*;
import java.util.*;

/** Envoie les faces d'un modèle à Minecraft, matière par matière. */
public final class Dessin {
    private static final Map<String, ResourceLocation> TEX = new HashMap<>();
    static ResourceLocation brute(String t) { return ResourceLocation.fromNamespaceAndPath("arsenal", t + ".png"); }
    /** Trois versions d'une texture : c = coupée à moitié comme sur Bedrock, o = pleine, e = part lumineuse (d'autant plus forte que l'alpha est faible). */
    static ResourceLocation tex(String t, char g) {
        return TEX.computeIfAbsent(g + t, k -> { Minecraft mc = Minecraft.getInstance(); ResourceLocation r = ResourceLocation.fromNamespaceAndPath("arsenal", "derive/" + g + "/" + t); try (var in = mc.getResourceManager().open(brute(t))) { NativeImage im = NativeImage.read(in); for (int y = 0; y < im.getHeight(); y++) for (int x = 0; x < im.getWidth(); x++) { int p = im.getPixelRGBA(x, y), a = p >>> 24; a = g == 'c' ? (a >= 128 ? 255 : 0) : g == 'o' ? (a >= 8 ? 255 : 0) : a >= 8 ? 255 - a : 0; im.setPixelRGBA(x, y, p & 0xFFFFFF | a << 24); } DynamicTexture d = new DynamicTexture(im); mc.getTextureManager().register(r, d); return r; } catch (java.io.IOException e) { arsenal.Arsenal.LOG.warn("texture absente {}", t); return brute(t); } });
    }
    static void vide() { TEX.clear(); }
    static void couche(PoseStack.Pose ps, Matrix4f base, MultiBufferSource b, Aspect.Couche c, Modele m, Matrix4f[] os, Molang.Env e, int lum, int over, String t) {
        Object[] r = c.regles(m); Molang.N[] vis = (Molang.N[]) r[0]; int[] mat = (int[]) r[1]; VertexConsumer[] v = new VertexConsumer[4]; Matrix4f M = new Matrix4f(); Matrix3f N = new Matrix3f(); Vector3f p = new Vector3f();
        for (int passe = 0; passe < 4; passe++) { for (int i = 0; i < m.os.length; i++) { Modele.Os o = m.os[i]; if (o.f.length == 0 || os[i] == null) continue; int k = mat[i]; if (passe == 0 && k != Aspect.COUPE || passe == 1 && k != Aspect.LUEUR || passe == 2 && k != Aspect.LUEUR || passe == 3 && k != Aspect.VOILE) continue; if (vis[i] != null) { double x = vis[i].v(e); if (Double.isNaN(x) || x == 0) continue; }
            if (v[passe] == null) v[passe] = b.getBuffer(passe == 0 ? RenderType.entityCutoutNoCull(tex(t, 'c')) : passe == 1 ? RenderType.entityCutoutNoCull(tex(t, 'o')) : passe == 2 ? RenderType.entityTranslucentEmissive(tex(t, 'e')) : RenderType.entityTranslucent(brute(t)));
            M.set(ps.pose()).mul(base).mul(os[i]); M.normal(N); faces(o.f, M, N, v[passe], passe == 2 ? 0xF000F0 : lum, over, p); } if (v[passe] != null && passe != 1) v[passe] = null; }
    }
    static void faces(float[] f, Matrix4f M, Matrix3f N, VertexConsumer v, int lum, int over, Vector3f p) {
        for (int i = 0; i < f.length; i += Modele.PAS) { p.set(f[i + 20], f[i + 21], f[i + 22]).mul(N).normalize(); float nx = p.x, ny = p.y, nz = p.z; for (int k = 0; k < 4; k++) { int j = i + k * 5; p.set(f[j], f[j + 1], f[j + 2]).mulPosition(M); v.addVertex(p.x, p.y, p.z, -1, f[j + 3], f[j + 4], over, lum, nx, ny, nz); } }
    }
}
