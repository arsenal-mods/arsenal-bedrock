package arsenal.client;

import com.google.gson.*;
import java.util.*;
import java.util.regex.Pattern;

/** Description d'une créature ou d'un objet tenu : formules, animations et contrôleurs de rendu. */
public final class Aspect {
    public final Molang.N[] avant; public final Molang.N echelle; private final List<Anim> anims = new ArrayList<>(); private final List<Molang.N> poids = new ArrayList<>(); public final List<Couche> couches = new ArrayList<>(); public final JsonObject d;
    private static JsonObject RC; private static final Map<String, Aspect> ENT = new HashMap<>(), ATT = new HashMap<>(); private static JsonObject E, A;
    public static synchronized Aspect entite(String id) { if (E == null) E = arsenal.Pack.json("entites.json"); return ENT.computeIfAbsent(id, k -> E.has(k) ? new Aspect(E.getAsJsonObject(k)) : null); }
    public static synchronized Aspect tenu(String id) { if (A == null) A = arsenal.Pack.json("attachables.json"); return ATT.computeIfAbsent(id, k -> A.has(k) ? new Aspect(A.getAsJsonObject(k)) : null); }
    public static final int COUPE = 0, LUEUR = 1, VOILE = 2;
    public static final class Couche { public Molang.N si; Molang.N ig, it; public String[] geos, texs; private final List<Map.Entry<Pattern, String>> mats = new ArrayList<>(); private final List<Map.Entry<Pattern, Molang.N>> vis = new ArrayList<>(); private final Map<String, Object[]> parModele = new HashMap<>();
        public String geo(Molang.Env e) { return geos.length == 1 ? geos[0] : geos[Math.floorMod((int) (ig == null ? 0 : ig.v(e)), geos.length)]; } public String tex(Molang.Env e) { return texs.length == 1 ? texs[0] : texs[Math.floorMod((int) (it == null ? 0 : it.v(e)), texs.length)]; }
        /** Par os : visibilité et matière, la dernière règle qui correspond l'emporte. */
        public synchronized Object[] regles(Modele m) { return parModele.computeIfAbsent(m.id, k -> { Molang.N[] v = new Molang.N[m.os.length]; int[] a = new int[m.os.length]; for (int i = 0; i < v.length; i++) { for (var r : vis) if (r.getKey().matcher(m.os[i].nom).matches()) v[i] = r.getValue(); String q = null; for (var r : mats) if (r.getKey().matcher(m.os[i].nom).matches()) q = r.getValue(); a[i] = q == null ? COUPE : q.contains("emissive") ? LUEUR : q.contains("blend") ? VOILE : COUPE; } return new Object[]{v, a}; }); } }
    private static Pattern motif(String s) { return Pattern.compile(Pattern.quote(s.toLowerCase(Locale.ROOT)).replace("*", "\\E.*\\Q")); }
    private Aspect(JsonObject d) {
        this.d = d; if (RC == null) RC = arsenal.Pack.json("controleurs.json"); JsonObject s = d.has("scripts") ? d.getAsJsonObject("scripts") : new JsonObject(), an = d.has("animations") ? d.getAsJsonObject("animations") : new JsonObject(); List<Molang.N> l = new ArrayList<>(); if (s.has("pre_animation")) for (JsonElement e : s.getAsJsonArray("pre_animation")) l.add(Molang.de(e)); avant = l.toArray(new Molang.N[0]); echelle = s.has("scale") ? Molang.de(s.get("scale")) : new Molang.Const(1);
        if (s.has("animate")) for (JsonElement e : s.getAsJsonArray("animate")) { if (e.isJsonPrimitive()) ajoute(an, e.getAsString(), null); else for (var x : e.getAsJsonObject().entrySet()) ajoute(an, x.getKey(), Molang.de(x.getValue())); }
        for (JsonElement e : d.getAsJsonArray("render_controllers")) { if (e.isJsonPrimitive()) couches.add(couche(e.getAsString(), null)); else for (var x : e.getAsJsonObject().entrySet()) couches.add(couche(x.getKey(), Molang.de(x.getValue()))); }
        couches.removeIf(Objects::isNull);
    }
    private void ajoute(JsonObject an, String k, Molang.N p) { if (!an.has(k)) return; Anim a = Anim.de(an.get(k).getAsString()); if (a != null) { anims.add(a); poids.add(p); } }
    private static JsonElement sans(JsonObject o, String k) { for (var e : o.entrySet()) if (e.getKey().equalsIgnoreCase(k)) return e.getValue(); return null; }
    private Couche couche(String n, Molang.N si) {
        JsonObject r = RC.getAsJsonObject(n); if (r == null) return null; Couche c = new Couche(); c.si = si; JsonObject arr = r.has("arrays") ? r.getAsJsonObject("arrays") : new JsonObject(); String g = r.get("geometry").getAsString(), t = r.getAsJsonArray("textures").get(0).getAsString();
        Molang.N[] q = new Molang.N[1]; c.geos = choix(g, arr, "geometries", "geometry", q); c.ig = q[0]; q[0] = null; c.texs = choix(t, arr, "textures", "textures", q); c.it = q[0];
        for (JsonElement e : r.getAsJsonArray("materials")) for (var x : e.getAsJsonObject().entrySet()) { String m = x.getValue().getAsString(); JsonElement v = sans(d.getAsJsonObject("materials"), m.substring(m.indexOf('.') + 1)); c.mats.add(Map.entry(motif(x.getKey()), v == null ? "entity_alphatest" : v.getAsString())); }
        if (r.has("part_visibility")) for (JsonElement e : r.getAsJsonArray("part_visibility")) for (var x : e.getAsJsonObject().entrySet()) c.vis.add(Map.entry(motif(x.getKey()), Molang.de(x.getValue()))); return c;
    }
    private String[] choix(String e, JsonObject arr, String table, String champ, Molang.N[] idx) {
        JsonObject o = d.getAsJsonObject(champ); if (!e.toLowerCase(Locale.ROOT).startsWith("array.")) return new String[]{sans(o, e.substring(e.indexOf('.') + 1)).getAsString()}; int i = e.indexOf('['); idx[0] = Molang.de(e.substring(i + 1, e.lastIndexOf(']'))); JsonArray a = sans(arr.getAsJsonObject(table), e.substring(0, i)).getAsJsonArray(); String[] r = new String[a.size()]; for (int k = 0; k < r.length; k++) { String z = a.get(k).getAsString(); r[k] = sans(o, z.substring(z.indexOf('.') + 1)).getAsString(); } return r;
    }
    public void prepare(Molang.Env e) { for (Molang.N n : avant) n.v(e); }
    public Modele.Pose pose(Molang.Env e, Modele m) { Modele.Pose p = new Modele.Pose(m.os.length); for (int i = 0; i < anims.size(); i++) { double w = poids.get(i) == null ? 1 : poids.get(i).v(e); if (Double.isNaN(w) || w == 0) continue; anims.get(i).joue(e, w, m, p); } return p; }
}
