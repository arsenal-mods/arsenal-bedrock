package arsenal;

import com.google.gson.*;
import net.minecraft.nbt.CompoundTag;
import java.util.*;

/** Propriétés synchronisées d'une créature ou d'un joueur (toutes numériques dans ce pack). */
public final class Props {
    public static final class Def { public final Map<String, Integer> rang = new LinkedHashMap<>(); public final List<String> noms = new ArrayList<>(); float[] def, min, max; boolean[] entier; }
    private static final Map<String, Def> DEFS = new HashMap<>();
    public static synchronized Def def(String id) { return DEFS.computeIfAbsent(id, k -> { Def d = new Def(); JsonObject c = Pack.CREATURES.getAsJsonObject(k), p = c == null ? null : c.getAsJsonObject("description").getAsJsonObject("properties"); int n = p == null ? 0 : p.size(); d.def = new float[n]; d.min = new float[n]; d.max = new float[n]; d.entier = new boolean[n];
        if (p != null) for (var e : p.entrySet()) { JsonObject o = e.getValue().getAsJsonObject(); int i = d.noms.size(); d.rang.put(e.getKey(), i); d.noms.add(e.getKey()); d.entier[i] = o.get("type").getAsString().equals("int"); d.min[i] = o.getAsJsonArray("range").get(0).getAsFloat(); d.max[i] = o.getAsJsonArray("range").get(1).getAsFloat(); d.def[i] = o.get("default").getAsFloat(); } return d; }); }
    public final Def d; public final float[] v; public final BitSet change = new BitSet();
    public Props(String id) { d = def(id); v = d.def.clone(); }
    public String pose(String k, double x) { Integer i = d.rang.get(k); if (i == null) return "propriété inconnue"; if (d.entier[i] && x != Math.rint(x)) return "non entier"; if (x < d.min[i] || x > d.max[i]) return "hors limites"; float f = (float) x; if (v[i] != f) { v[i] = f; change.set(i); } return null; }
    public Double lis(String k) { Integer i = d.rang.get(k); return i == null ? null : (double) v[i]; }
    CompoundTag ecrit() { CompoundTag t = new CompoundTag(); for (int i = 0; i < v.length; i++) if (v[i] != d.def[i]) t.putFloat(d.noms.get(i), v[i]); return t; }
    void lit(CompoundTag t) { for (String k : t.getAllKeys()) { Integer i = d.rang.get(k); if (i != null) v[i] = t.getFloat(k); } }
}
