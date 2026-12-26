package arsenal.client;

import arsenal.*;
import com.google.gson.*;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.*;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.phys.Vec3;
import java.util.*;

/** Ce que le serveur a demandé au client : caméra, champ de vision, touches bloquées, propriétés des joueurs. */
public final class Etat {
    // ---------- propriétés des joueurs
    private static final Map<Integer, Props> JOUEURS = new HashMap<>(); private static final Map<Integer, Map<Integer, Float>> ATTENTE = new HashMap<>();
    static Props props(Player p) { return JOUEURS.computeIfAbsent(p.getId(), k -> new Props("minecraft:player")); }
    // ---------- caméra
    public static boolean cam; static double cx, cy, cz; static float cp, cyaw; private static double dx, dy, dz, ax, ay, az; private static float dp, dw, ap, aw; private static long deb; private static double dur; private static String ease = "Linear";
    static float fovA, fovD, fov; private static long fovDeb; private static double fovDur; private static String fovE = "Linear"; public static boolean fovActif;
    static final Set<Integer> INTERDIT = new HashSet<>(); static final Set<String> CACHE = new HashSet<>(); static float fr, fg, fb, fin, hold, fout; static long fdeb = -1;
    static float secF, secT; static boolean secR; static long secDeb; static final List<double[]> REPERES = new ArrayList<>();
    static double maint() { return System.nanoTime() / 1e9; }
    static double lisse(String e, double t) { t = Mth.clamp(t, 0, 1); if (t >= 1) return 1; return switch (e) { case "InQuad" -> t * t; case "OutQuad" -> 1 - (1 - t) * (1 - t); case "InOutQuad" -> t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; case "InCubic" -> t * t * t; case "OutCubic" -> 1 - Math.pow(1 - t, 3); case "InOutCubic" -> t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; case "InSine" -> 1 - Math.cos(t * Math.PI / 2); case "OutSine" -> Math.sin(t * Math.PI / 2); case "InOutSine" -> -(Math.cos(Math.PI * t) - 1) / 2; case "OutExpo" -> 1 - Math.pow(2, -10 * t); case "InExpo" -> Math.pow(2, 10 * t - 10); default -> t; }; }
    /** Place la caméra pour cette image ; vrai si elle est tenue par les scripts. */
    public static boolean avance() {
        if (!cam) return false; double k = dur <= 0 ? 1 : lisse(ease, (System.nanoTime() - deb) / 1e9 / dur); cx = dx + (ax - dx) * k; cy = dy + (ay - dy) * k; cz = dz + (az - dz) * k; cp = dp + (ap - dp) * (float) k; cyaw = dw + Mth.wrapDegrees(aw - dw) * (float) k; return true; }
    public static double x() { return cx; } public static double y() { return cy; } public static double z() { return cz; } public static float pitch() { return cp; } public static float yaw() { return cyaw; }
    public static float champ(float normal) { if (!fovActif && fovDur <= 0) return normal; double k = fovDur <= 0 ? 1 : lisse(fovE, (System.nanoTime() - fovDeb) / 1e9 / fovDur); float cible = fovActif ? fovA : normal, dep = fovD <= 0 ? normal : fovD; fov = (float) (dep + (cible - dep) * k); if (!fovActif && k >= 1) fovDur = 0; return fov; }
    public static double sensibilite() { return fovActif && fov > 1 ? Math.min(1, Math.tan(Math.toRadians(fov / 2)) / Math.tan(Math.toRadians(35))) : 1; }
    public static boolean libre(int c) { return !INTERDIT.contains(c); } public static boolean cache(String e) { return CACHE.contains(e); }
    public static float[] secousse() { if (secF <= 0) return null; double t = (System.nanoTime() - secDeb) / 1e9; if (t > secT) { secF = 0; return null; } double k = secF * (1 - t / secT), u = t * 38; return new float[]{(float) (Math.sin(u * 1.3) * k), (float) (Math.sin(u * 1.7 + 2) * k), (float) (Math.sin(u * 1.1 + 4) * k), secR ? 1 : 0}; }

    private static void camera(String j) {
        JsonObject o = JsonParser.parseString(j).getAsJsonObject(); String k = o.get("k").getAsString(); if (k.isEmpty()) { cam = false; return; } Minecraft mc = Minecraft.getInstance(); var c = mc.gameRenderer.getMainCamera(); Vec3 p = cam ? new Vec3(cx, cy, cz) : c.getPosition(); float P = cam ? cp : c.getXRot(), Y = cam ? cyaw : c.getYRot(); if (cam) avance(); if (cam) { p = new Vec3(cx, cy, cz); P = cp; Y = cyaw; }
        dx = p.x; dy = p.y; dz = p.z; dp = P; dw = Y; if (o.has("l")) { JsonArray l = o.getAsJsonArray("l"); ax = l.get(0).getAsDouble(); ay = l.get(1).getAsDouble(); az = l.get(2).getAsDouble(); } else { ax = dx; ay = dy; az = dz; } if (o.has("r")) { ap = o.getAsJsonArray("r").get(0).getAsFloat(); aw = o.getAsJsonArray("r").get(1).getAsFloat(); } else if (o.has("f")) { JsonArray f = o.getAsJsonArray("f"); double u = f.get(0).getAsDouble() - ax, v = f.get(1).getAsDouble() - ay, w = f.get(2).getAsDouble() - az; ap = (float) -Math.toDegrees(Math.atan2(v, Math.hypot(u, w))); aw = (float) Math.toDegrees(Math.atan2(-u, w)); } else { ap = dp; aw = dw; }
        dur = 0; ease = "Linear"; if (o.has("e")) { dur = o.getAsJsonArray("e").get(0).getAsDouble(); ease = o.getAsJsonArray("e").get(1).getAsString(); } deb = System.nanoTime(); cam = true; avance();
    }
    static void vide() { cam = false; fovActif = false; fovDur = 0; INTERDIT.clear(); CACHE.clear(); fdeb = -1; secF = 0; REPERES.clear(); JOUEURS.clear(); ENVS.clear(); ATTENTE.clear(); Particules.vide(); Sons.vide(); dernier = null; }

    static void recu(byte[] d) {
        FriendlyByteBuf m = Reseau.lit(d); Minecraft mc = Minecraft.getInstance();
        switch (m.readByte()) {
            case Reseau.PROPS -> { int id = m.readVarInt(), n = m.readVarInt(); Entity e = mc.level == null ? null : mc.level.getEntity(id); Props p = e instanceof EntiteArsenal x ? x.props : e instanceof Player q ? props(q) : null; Map<Integer, Float> v = new HashMap<>(); for (int i = 0; i < n; i++) v.put((int) m.readUnsignedByte(), m.readFloat()); if (p == null) ATTENTE.computeIfAbsent(id, k -> new HashMap<>()).putAll(v); else v.forEach((i, f) -> { if (i < p.v.length) p.v[i] = f; }); }
            case Reseau.SON -> Sons.joue(m.readUtf(), m.readDouble(), m.readDouble(), m.readDouble(), m.readFloat(), m.readFloat()); case Reseau.STOP -> Sons.stop(m.readUtf());
            case Reseau.PART -> { String id = m.readUtf(); double x = m.readDouble(), y = m.readDouble(), z = m.readDouble(); int n = m.readVarInt(); Map<String, Float> v = new HashMap<>(); for (int i = 0; i < n; i++) v.put(m.readUtf(), m.readFloat()); Particules.cree(id, x, y, z, v); }
            case Reseau.CAMERA -> camera(m.readUtf()); case Reseau.FONDU -> { fr = m.readFloat(); fg = m.readFloat(); fb = m.readFloat(); fin = m.readFloat(); hold = m.readFloat(); fout = m.readFloat(); fdeb = System.nanoTime(); }
            case Reseau.FOV -> { float f = m.readFloat(); double t = m.readFloat(); String e = m.readUtf(); float av = fov; boolean act = fovActif || fovDur > 0; fovD = act ? av : 0; fovA = f; fovActif = f > 0; fovDur = Math.max(t, 1e-3); fovE = e; fovDeb = System.nanoTime(); }
            case Reseau.HUD -> { int v = m.readByte(); JsonParser.parseString(m.readUtf()).getAsJsonArray().forEach(x -> { if (v == 0) CACHE.add(x.getAsString()); else CACHE.remove(x.getAsString()); }); } case Reseau.DROIT -> { int c = m.readByte(); if (m.readBoolean()) INTERDIT.remove(c); else INTERDIT.add(c); }
            case Reseau.MENU -> Menu.ouvre(m.readUtf(1 << 20)); case Reseau.FERME -> { if (mc.screen instanceof Menu) mc.screen.onClose(); } case Reseau.SECOUSSE -> { float f = m.readFloat(), t = m.readFloat(); boolean r = m.readBoolean(); if (f <= 0) secF = 0; else { double reste = secF <= 0 ? 0 : secF * Math.max(0, 1 - (System.nanoTime() - secDeb) / 1e9 / secT); if (f >= reste) { secF = f; secT = Math.max(.05f, t); secR = r; secDeb = System.nanoTime(); } } }
            case Reseau.REPERE -> { String j = m.readUtf(); if (j.isEmpty()) REPERES.clear(); else { JsonObject o = JsonParser.parseString(j).getAsJsonObject(); JsonArray c = o.getAsJsonArray("c"); REPERES.add(new double[]{o.get("x").getAsDouble(), o.get("y").getAsDouble(), o.get("z").getAsDouble(), c.get(0).getAsDouble(), c.get(1).getAsDouble(), c.get(2).getAsDouble()}); } } default -> {}
        }
    }
    static void apparait(Entity e) { Map<Integer, Float> v = ATTENTE.remove(e.getId()); if (v == null) return; Props p = e instanceof EntiteArsenal x ? x.props : e instanceof Player q ? props(q) : null; if (p != null) v.forEach((i, f) -> { if (i < p.v.length) p.v[i] = f; }); }

    // ---------- touches envoyées au serveur
    public static float brutX, brutY; public static boolean brutSaut, brutAcc; private static float[] dernier;
    static void envoie() { float[] n = {brutX, brutY, brutSaut ? 1 : 0, brutAcc ? 1 : 0}; if (Arrays.equals(n, dernier) || !ClientPlayNetworking.canSend(Reseau.Depuis.T)) return; dernier = n; ClientPlayNetworking.send(new Reseau.Depuis(Reseau.ecrit(Reseau.ENTREES, b -> { b.writeFloat(n[0]); b.writeFloat(n[1]); b.writeBoolean(n[2] > 0); b.writeBoolean(n[3] > 0); }))); }

    // ---------- formules d'un joueur
    private static final Map<String, Molang.Env> ENVS = new HashMap<>();
    static Molang.Env joueur(AbstractClientPlayer p, String role, boolean premiere, float pt) {
        Molang.Env v = ENVS.computeIfAbsent(p.getId() + role, k -> new Molang.Env()); double t = (p.tickCount + pt) / 20.; if (t != v.t) { v.dt = Math.max(0, Math.min(.25, t - v.t)); v.t = t; } Props q = props(p); v.d = q.d; v.p = q.v; v.premiere = premiere; v.accroupi = premiere ? p.isShiftKeyDown() || p.isCrouching() : p.isCrouching(); v.sprint = p.isSprinting(); v.sol = p.onGround(); v.vitesse = p.walkAnimation.speed(pt); v.distance = p.walkAnimation.position(pt); v.marche = Mth.lerp(pt, p.walkDistO, p.walkDist); v.vy = p.getDeltaMovement().y * 20;
        v.corps = Mth.rotLerp(pt, p.yBodyRotO, p.yBodyRot); v.cou = Mth.wrapDegrees(Mth.rotLerp(pt, p.yHeadRotO, p.yHeadRot) - v.corps); v.tete = Mth.lerp(pt, p.xRotO, p.getXRot()); v.main = BuiltInRegistries.ITEM.getKey(p.getMainHandItem().getItem()).toString(); v.usage = p.isUsingItem() ? p.getTicksUsingItem() / 20. : 0; return v;
    }
}
