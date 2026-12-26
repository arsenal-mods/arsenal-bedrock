package arsenal.client;

import arsenal.ObjetArsenal;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.minecraft.client.model.*;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ItemStack;
import org.joml.*;
import java.util.*;

/** Armes et objets tenus : mêmes repères que le client Bedrock, relevés pour les versions précédentes du pack. */
public final class Mains {
    public static Aspect aspect(ItemStack s) { return s.isEmpty() ? null : Aspect.tenu(BuiltInRegistries.ITEM.getKey(s.getItem()).toString()); }
    private static Matrix4f r(float x, float y, float z) { return new Matrix4f().rotateZYX((float) java.lang.Math.toRadians(z), (float) java.lang.Math.toRadians(y), (float) java.lang.Math.toRadians(x)); }
    /** Fichier -> yeux : (-x) puis bras de la première personne, puis repère de la caméra. */
    private static final Matrix4f PREMIERE = new Matrix4f().scale(-1 / 16f, 1 / 16f, -1 / 16f).translate(0, -24, 0).translate(5 - 13.5f, 22 - 10, 12).mul(r(-95, 45, 115)).translate(6 - 5, -9 - 22, -1).scale(-1, 1, 1);
    /** Fichier -> épaule droite du modèle Java. */
    private static final Matrix4f TROISIEME = new Matrix4f().scale(-1 / 16f, -1 / 16f, 1 / 16f).translate(6 - 5, -9 - 22, -1).scale(-1, 1, 1);
    private static void dessine(AbstractClientPlayer p, Aspect a, boolean premiere, Matrix4f base, PoseStack ps, MultiBufferSource b, int lum, float pt) {
        Molang.Env v = Etat.joueur(p, premiere ? ":1" : ":3", premiere, pt); a.prepare(v); Matrix4f[] os = null; Modele deja = null;
        for (Aspect.Couche c : a.couches) { if (c.si != null) { double x = c.si.v(v); if (Double.isNaN(x) || x == 0) continue; } Modele m = Modele.de(c.geo(v)); if (m == null) continue; if (m != deja) { os = m.pose(a.pose(v, m)); deja = m; } Dessin.couche(ps.last(), base, b, c, m, os, v, lum, OverlayTexture.NO_OVERLAY, c.tex(v)); }
    }
    public static void premiere(AbstractClientPlayer p, ItemStack s, PoseStack ps, MultiBufferSource b, int lum, float pt) { Aspect a = aspect(s); if (a != null) dessine(p, a, true, PREMIERE, ps, b, lum, pt); }
    public static void troisieme(AbstractClientPlayer p, ItemStack s, PoseStack ps, MultiBufferSource b, int lum, float pt) { Aspect a = aspect(s); if (a != null) dessine(p, a, false, TROISIEME, ps, b, lum, pt); }

    // ---------- posture du joueur armé
    private static final Anim TENUE = Anim.de("animation.arsenal.joueur.tenue"); private static Molang.N[] avant;
    private static Molang.N[] avant() { if (avant == null) { List<Molang.N> l = new ArrayList<>(); l.add(Molang.de("v.tps=q.delta_time>0.0?math.min(q.delta_time,0.1):0.0;")); for (var e : arsenal.Pack.json("entites.json").getAsJsonObject("minecraft:player").getAsJsonObject("scripts").getAsJsonArray("pre_animation")) if (e.getAsString().contains("v.ar")) l.add(Molang.de(e.getAsString())); avant = l.toArray(new Molang.N[0]); } return avant; }
    private static final int ARP = Molang.var("ar_p"), VU = Molang.var("vu_t");
    public static void posture(AbstractClientPlayer p, HumanoidModel<?> m, float pt) {
        if (TENUE == null) return; Molang.Env v = Etat.joueur(p, ":corps", false, pt); if (v.lit(VU) != v.t) { v.ecrit(VU, v.t); for (Molang.N n : avant()) n.v(v); } if (!(v.lit(ARP) > 0)) return; os(v, "rightarm", m.rightArm); os(v, "leftarm", m.leftArm); os(v, "body", m.body); m.rightArm.x = -5; m.rightArm.z = 0;
    }
    private static void os(Molang.Env v, String n, net.minecraft.client.model.geom.ModelPart q) { double[] r = new double[3], z = {java.lang.Math.toDegrees(q.xRot), java.lang.Math.toDegrees(q.yRot), java.lang.Math.toDegrees(q.zRot)}, t = new double[3]; TENUE.brut(v, n, 3, z, r); q.xRot += (float) java.lang.Math.toRadians(r[0]); q.yRot += (float) java.lang.Math.toRadians(r[1]); q.zRot += (float) java.lang.Math.toRadians(r[2]); TENUE.brut(v, n, 0, new double[3], t); q.x += (float) t[0]; q.y -= (float) t[1]; q.z += (float) t[2]; }

    /** Gilets, masque et lunettes portés. */
    public static final class Portes extends RenderLayer<AbstractClientPlayer, PlayerModel<AbstractClientPlayer>> {
        public Portes(RenderLayerParent<AbstractClientPlayer, PlayerModel<AbstractClientPlayer>> p) { super(p); }
        public void render(PoseStack ps, MultiBufferSource b, int lum, AbstractClientPlayer p, float a, float s, float pt, float t, float y, float x) {
            for (EquipmentSlot e : List.of(EquipmentSlot.HEAD, EquipmentSlot.CHEST)) { ItemStack i = p.getItemBySlot(e); if (!(i.getItem() instanceof ObjetArsenal)) continue; Aspect q = aspect(i); if (q == null) continue; Molang.Env v = Etat.joueur(p, ":port", false, pt); for (Aspect.Couche c : q.couches) { Modele m = Modele.de(c.geo(v)); if (m == null) continue; var os = new Matrix4f[m.os.length];
                for (String part : List.of("body", "head")) { Arrays.fill(os, null); for (int k = 0; k < os.length; k++) { boolean tete = false; for (int z = k; z >= 0; z = m.os[z].parent) if (m.os[z].nom.equals("head")) tete = true; if (tete == part.equals("head")) os[k] = new Matrix4f(); } ps.pushPose(); (part.equals("head") ? getParentModel().head : getParentModel().body).translateAndRotate(ps); Dessin.couche(ps.last(), new Matrix4f().scale(1 / 16f, -1 / 16f, 1 / 16f).translate(0, -24, 0), b, c, m, os, v, lum, OverlayTexture.NO_OVERLAY, c.tex(v)); ps.popPose(); } } }
        }
    }
}
