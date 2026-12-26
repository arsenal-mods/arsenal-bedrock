package arsenal.client;

import arsenal.EntiteArsenal;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.culling.Frustum;
import net.minecraft.client.renderer.entity.*;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.phys.AABB;
import org.joml.*;
import java.util.*;

public final class RenduEntite extends EntityRenderer<EntiteArsenal> {
    private final Aspect a; private static final Map<EntiteArsenal, Molang.Env> ENVS = new WeakHashMap<>();
    public RenduEntite(EntityRendererProvider.Context c, String id) { super(c); a = Aspect.entite(id); shadowRadius = 0; }
    public ResourceLocation getTextureLocation(EntiteArsenal e) { return Dessin.brute("textures/entity/arsenal/coeur32"); }
    public boolean shouldRender(EntiteArsenal e, Frustum f, double x, double y, double z) { if (a == null) return false; double r = 2; for (var c : a.couches) for (String g : c.geos) { Modele m = Modele.de(g); if (m != null) r = java.lang.Math.max(r, m.rayon / 16 * 1.6 * (a.echelle instanceof Molang.Const k ? java.lang.Math.max(1, k.x()) : 5)); } return f.isVisible(AABB.ofSize(e.position(), 2 * r, 2 * r, 2 * r)); }
    protected boolean shouldShowName(EntiteArsenal e) { return false; }
    static Molang.Env env(EntiteArsenal e, float pt) { Molang.Env v = ENVS.computeIfAbsent(e, k -> new Molang.Env()); double t = (e.tickCount + pt) / 20.; v.dt = java.lang.Math.max(0, java.lang.Math.min(.25, t - v.t)); v.t = t; v.d = e.props.d; v.p = e.props.v; v.corps = Mth.rotLerp(pt, e.yRotO, e.getYRot()); v.tete = Mth.lerp(pt, e.xRotO, e.getXRot()); return v; }
    public void render(EntiteArsenal e, float yaw, float pt, PoseStack ps, MultiBufferSource b, int lum) {
        if (a == null) return; Molang.Env v = env(e, pt); a.prepare(v); float s = (float) a.echelle.v(v) / 16; ps.pushPose(); Matrix4f base = new Matrix4f().rotateY((float) java.lang.Math.toRadians(-v.corps)).scale(s, s, -s); Matrix4f[] os = null; Modele deja = null;
        for (Aspect.Couche c : a.couches) { if (c.si != null) { double x = c.si.v(v); if (Double.isNaN(x) || x == 0) continue; } Modele m = Modele.de(c.geo(v)); if (m == null) continue; if (m != deja) { os = m.pose(a.pose(v, m)); deja = m; } Dessin.couche(ps.last(), base, b, c, m, os, v, lum, OverlayTexture.NO_OVERLAY, c.tex(v)); }
        ps.popPose();
    }
}
