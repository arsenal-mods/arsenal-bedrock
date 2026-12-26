package arsenal.client;

import com.google.gson.*;
import org.joml.*;
import java.util.*;

/** Géométrie Bedrock : des os et des faces, dans le repère du fichier. */
public final class Modele {
    public static final class Os { public String nom; public int parent = -1; public float px, py, pz, rx, ry, rz; public float[] f = new float[0]; public String[] mat; }
    /** Par face : 4 sommets de x y z u v, puis la normale : 23 nombres. */
    public static final int PAS = 23;
    public final Os[] os; public final Map<String, Integer> rang = new HashMap<>(); public final float tw, th; public final String id; public float rayon, haut;
    private static final Map<String, Modele> TOUS = new HashMap<>(); private static JsonObject src;
    private final boolean bloc;
    /** Même géométrie, mais avec le sens d'image des blocs. */
    public static synchronized Modele deBloc(String id) { return TOUS.computeIfAbsent("bloc:" + id, k -> { if (src == null) src = arsenal.Pack.json("geometries.json"); JsonObject g = src.getAsJsonObject(id); return g == null ? null : new Modele(id, g, true); }); }
    public static synchronized Modele de(String id) { return TOUS.computeIfAbsent(id, k -> { if (src == null) src = arsenal.Pack.json("geometries.json"); JsonObject g = src.getAsJsonObject(k); if (g == null) { arsenal.Arsenal.LOG.warn("modèle absent {}", k); return null; } return new Modele(k, g, false); }); }
    static final Map<String, float[][]> FACES = Map.of("up", new float[][]{{0, 1, 0}, {0, 1, 0}, {1, 1, 0}, {1, 1, 1}, {0, 1, 1}}, "down", new float[][]{{0, -1, 0}, {0, 0, 1}, {1, 0, 1}, {1, 0, 0}, {0, 0, 0}}, "north", new float[][]{{0, 0, -1}, {1, 1, 0}, {0, 1, 0}, {0, 0, 0}, {1, 0, 0}}, "south", new float[][]{{0, 0, 1}, {0, 1, 1}, {1, 1, 1}, {1, 0, 1}, {0, 0, 1}}, "west", new float[][]{{-1, 0, 0}, {0, 1, 0}, {0, 1, 1}, {0, 0, 1}, {0, 0, 0}}, "east", new float[][]{{1, 0, 0}, {1, 1, 1}, {1, 1, 0}, {1, 0, 0}, {1, 0, 1}});
    static float[] v3(JsonElement e, float d) { if (e == null) return new float[]{d, d, d}; JsonArray a = e.getAsJsonArray(); return new float[]{a.get(0).getAsFloat(), a.get(1).getAsFloat(), a.get(2).getAsFloat()}; }
    /** Rotation du fichier : x et z à l'envers, y à l'endroit, dans l'ordre z y x. */
    public static Matrix4f tourne(Matrix4f m, float x, float y, float z) { return m.rotateZYX((float) java.lang.Math.toRadians(-z), (float) java.lang.Math.toRadians(y), (float) java.lang.Math.toRadians(-x)); }

    Modele(String id, JsonObject g, boolean bloc) {
        this.id = id; this.bloc = bloc; JsonObject d = g.getAsJsonObject("description"); tw = d.get("texture_width").getAsFloat(); th = d.get("texture_height").getAsFloat(); List<JsonObject> l = new ArrayList<>(); g.getAsJsonArray("bones").forEach(b -> l.add(b.getAsJsonObject()));
        List<JsonObject> o = new ArrayList<>(); Set<String> faits = new HashSet<>(), tous = new HashSet<>(); l.forEach(b -> tous.add(b.get("name").getAsString().toLowerCase(Locale.ROOT))); while (o.size() < l.size()) { int n = o.size(); for (JsonObject b : l) { String k = b.get("name").getAsString().toLowerCase(Locale.ROOT), p = b.has("parent") ? b.get("parent").getAsString().toLowerCase(Locale.ROOT) : null; if (!faits.contains(k) && (p == null || faits.contains(p) || !tous.contains(p))) { faits.add(k); o.add(b); } } if (o.size() == n) break; }
        os = new Os[o.size()]; for (int i = 0; i < os.length; i++) { JsonObject b = o.get(i); Os q = os[i] = new Os(); q.nom = b.get("name").getAsString().toLowerCase(Locale.ROOT); rang.put(q.nom, i); if (b.has("parent")) q.parent = rang.getOrDefault(b.get("parent").getAsString().toLowerCase(Locale.ROOT), -1); float[] p = v3(b.get("pivot"), 0), r = v3(b.get("rotation"), 0); q.px = p[0]; q.py = p[1]; q.pz = p[2]; q.rx = r[0]; q.ry = r[1]; q.rz = r[2]; if (b.has("cubes")) faces(q, b.getAsJsonArray("cubes")); }
        for (Os q : os) for (int i = 0; i < q.f.length; i += PAS) for (int k = 0; k < 4; k++) { float x = q.f[i + k * 5], y = q.f[i + k * 5 + 1], z = q.f[i + k * 5 + 2]; rayon = java.lang.Math.max(rayon, (float) java.lang.Math.sqrt(x * x + y * y + z * z)); haut = java.lang.Math.max(haut, y); }
    }
    private void faces(Os q, JsonArray cubes) {
        List<float[]> l = new ArrayList<>(); List<String> m = new ArrayList<>(); for (JsonElement ce : cubes) { JsonObject c = ce.getAsJsonObject(); float[] o = v3(c.get("origin"), 0), s = v3(c.get("size"), 0); float inf = c.has("inflate") ? c.get("inflate").getAsFloat() : 0; for (int k = 0; k < 3; k++) { o[k] -= inf; s[k] += 2 * inf; }
            Matrix4f R = null; if (c.has("rotation")) { float[] r = v3(c.get("rotation"), 0), p = c.has("pivot") ? v3(c.get("pivot"), 0) : new float[]{o[0] + s[0] / 2, o[1] + s[1] / 2, o[2] + s[2] / 2}; R = tourne(new Matrix4f().translate(p[0], p[1], p[2]), r[0], r[1], r[2]).translate(-p[0], -p[1], -p[2]); }
            for (var e : c.getAsJsonObject("uv").entrySet()) { float[][] F = FACES.get(e.getKey()); if (F == null) continue; JsonObject u = e.getValue().getAsJsonObject(); JsonArray a = u.getAsJsonArray("uv"), t = u.getAsJsonArray("uv_size"); float U = a.get(0).getAsFloat(), V = a.get(1).getAsFloat(), W = t.get(0).getAsFloat(), H = t.get(1).getAsFloat(); float[][] T = {{U, V}, {U + W, V}, {U + W, V + H}, {U, V + H}}; int[] ord = bloc ? new int[]{0, 1, 2, 3} : e.getKey().equals("up") || e.getKey().equals("down") ? new int[]{3, 2, 1, 0} : new int[]{1, 0, 3, 2};
                float[] f = new float[PAS]; Vector3f v = new Vector3f(); for (int k = 0; k < 4; k++) { v.set(F[k + 1][0] * s[0] + o[0], F[k + 1][1] * s[1] + o[1], F[k + 1][2] * s[2] + o[2]); if (R != null) R.transformPosition(v); f[k * 5] = v.x; f[k * 5 + 1] = v.y; f[k * 5 + 2] = v.z; f[k * 5 + 3] = T[ord[k]][0] / tw; f[k * 5 + 4] = T[ord[k]][1] / th; } v.set(F[0]); if (R != null) R.transformDirection(v); f[20] = v.x; f[21] = v.y; f[22] = v.z; l.add(f); m.add(u.has("material_instance") ? u.get("material_instance").getAsString() : e.getKey()); } }
        q.f = new float[l.size() * PAS]; for (int i = 0; i < l.size(); i++) System.arraycopy(l.get(i), 0, q.f, i * PAS, PAS); q.mat = m.toArray(new String[0]);
    }
    /** Matrice de chaque os pour une pose donnée ; nul si l'os est réduit à rien. */
    public Matrix4f[] pose(Pose p) {
        Matrix4f[] m = new Matrix4f[os.length]; for (int i = 0; i < os.length; i++) { Os o = os[i]; if (o.parent >= 0 && m[o.parent] == null) continue; float[] q = p == null ? null : p.v[i]; Matrix4f a = o.parent >= 0 ? new Matrix4f(m[o.parent]) : new Matrix4f(); if (q == null) { if (o.rx != 0 || o.ry != 0 || o.rz != 0) { a.translate(o.px, o.py, o.pz); tourne(a, o.rx, o.ry, o.rz); a.translate(-o.px, -o.py, -o.pz); } }
            else { if (java.lang.Math.abs(q[6]) < 1e-4 && java.lang.Math.abs(q[7]) < 1e-4 || java.lang.Math.abs(q[6]) < 1e-4 && java.lang.Math.abs(q[8]) < 1e-4 || java.lang.Math.abs(q[7]) < 1e-4 && java.lang.Math.abs(q[8]) < 1e-4) continue; a.translate(o.px + q[0], o.py + q[1], o.pz + q[2]); tourne(a, o.rx + q[3], o.ry + q[4], o.rz + q[5]); a.scale(q[6], q[7], q[8]); a.translate(-o.px, -o.py, -o.pz); } m[i] = a; } return m;
    }
    public static final class Pose { public final float[][] v; public Pose(int n) { v = new float[n][]; } float[] os(int i) { if (v[i] == null) { v[i] = new float[9]; v[i][6] = v[i][7] = v[i][8] = 1; } return v[i]; } }
}
