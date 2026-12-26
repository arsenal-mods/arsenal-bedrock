package arsenal.client;

import com.google.gson.*;
import java.util.*;

/** Animation Bedrock. */
public final class Anim {
    private interface Voie { void v(Molang.Env e, double t, double[] r); }
    private static final class Piste { String os; int genre; Voie v; }
    private final List<Piste> pistes = new ArrayList<>(); private final Molang.N temps; private final double duree;
    private static final Map<String, Anim> TOUTES = new HashMap<>(); private static JsonObject src;
    public static Anim de(String id) { return TOUTES.computeIfAbsent(id, k -> { if (src == null) src = arsenal.Pack.json("animations.json"); JsonObject a = src.getAsJsonObject(k); return a == null ? null : new Anim(a); }); }
    private Anim(JsonObject a) {
        temps = a.has("anim_time_update") ? Molang.de(a.get("anim_time_update")) : null; duree = arsenal.Pack.num(a, "animation_length", 0);
        if (a.has("bones")) for (var b : a.getAsJsonObject("bones").entrySet()) for (var c : b.getValue().getAsJsonObject().entrySet()) { int g = switch (c.getKey()) { case "position" -> 0; case "rotation" -> 3; case "scale" -> 6; default -> -1; }; if (g < 0) continue; Piste p = new Piste(); p.os = b.getKey().toLowerCase(Locale.ROOT); p.genre = g; p.v = voie(c.getValue()); pistes.add(p); }
    }
    private static Voie voie(JsonElement e) {
        if (e.isJsonPrimitive()) { Molang.N n = Molang.de(e); return (v, t, r) -> r[0] = r[1] = r[2] = n.v(v); } if (e.isJsonArray()) { Molang.N[] n = trois(e.getAsJsonArray()); return (v, t, r) -> { r[0] = n[0].v(v); r[1] = n[1].v(v); r[2] = n[2].v(v); }; }
        JsonObject o = e.getAsJsonObject(); List<Map.Entry<String, JsonElement>> l = new ArrayList<>(o.entrySet()); l.sort(Comparator.comparingDouble(x -> Double.parseDouble(x.getKey()))); int n = l.size(); double[] T = new double[n]; Molang.N[][] K = new Molang.N[n][]; boolean[] doux = new boolean[n];
        for (int i = 0; i < n; i++) { T[i] = Double.parseDouble(l.get(i).getKey()); JsonElement x = l.get(i).getValue(); if (x.isJsonObject()) { doux[i] = x.getAsJsonObject().has("lerp_mode") && x.getAsJsonObject().get("lerp_mode").getAsString().equals("catmullrom"); x = x.getAsJsonObject().has("post") ? x.getAsJsonObject().get("post") : x.getAsJsonObject().get("pre"); } K[i] = trois(x.isJsonArray() ? x.getAsJsonArray() : memes(x)); }
        return (v, t, r) -> { if (t <= T[0] || n == 1) { for (int k = 0; k < 3; k++) r[k] = K[0][k].v(v); return; } if (t >= T[n - 1]) { for (int k = 0; k < 3; k++) r[k] = K[n - 1][k].v(v); return; } int i = Arrays.binarySearch(T, t); if (i < 0) i = -i - 2; double f = (t - T[i]) / (T[i + 1] - T[i]);
            for (int k = 0; k < 3; k++) { double a = K[i][k].v(v), b = K[i + 1][k].v(v); if (doux[i] || doux[i + 1]) { double z = K[Math.max(0, i - 1)][k].v(v), c = K[Math.min(n - 1, i + 2)][k].v(v); r[k] = .5 * (2 * a + (b - z) * f + (2 * z - 5 * a + 4 * b - c) * f * f + (3 * a - z - 3 * b + c) * f * f * f); } else r[k] = a + (b - a) * f; } };
    }
    private static JsonArray memes(JsonElement e) { JsonArray a = new JsonArray(); for (int i = 0; i < 3; i++) a.add(e); return a; }
    private static Molang.N[] trois(JsonArray a) { return new Molang.N[]{Molang.de(a.get(0)), Molang.de(a.get(1)), Molang.de(a.get(2))}; }
    public void joue(Molang.Env e, double poids, Modele m, Modele.Pose p) { double t = temps == null ? e.t : temps.v(e); if (duree > 0) t = Math.max(0, Math.min(duree, t)); double[] r = new double[3];
        for (Piste q : pistes) { Integer i = m.rang.get(q.os); if (i == null) continue; float[] o = p.os(i); q.v.v(e, t, r); for (int k = 0; k < 3; k++) { double x = Double.isFinite(r[k]) ? r[k] : q.genre == 6 ? 1 : 0; if (q.genre == 6) o[6 + k] *= (float) (1 + (x - 1) * poids); else o[q.genre + k] += (float) (x * poids); } } }
    /** Valeurs brutes d'un os, pour poser un modèle qui n'est pas du pack (le joueur). */
    public void brut(Molang.Env e, String os, int genre, double[] moi, double[] r) { for (Piste q : pistes) if (q.os.equals(os) && q.genre == genre) { double[] z = new double[3]; for (int k = 0; k < 3; k++) { e.moi = moi[k]; q.v.v(e, 0, z); r[k] += z[k]; } e.moi = 0; } }
}
