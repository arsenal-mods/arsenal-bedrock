package arsenal.client;

import java.util.*;

/** Compile les formules Molang du pack une fois pour toutes. */
public final class Molang {
    public interface N { double v(Env e); }
    /** Ce que voit une formule : variables gardées d'une image à l'autre, propriétés, état de l'objet dessiné. */
    public static class Env {
        public double[] v = new double[0]; public double t, dt, corps, tete, cou, moi, vitesse, distance, marche, usage; public boolean premiere, accroupi, sprint, sol = true; public arsenal.Props.Def d; public float[] p; public String main = ""; public double vy;
        double lit(int i) { return i < v.length ? v[i] : Double.NaN; } void ecrit(int i, double x) { if (i >= v.length) { int n = v.length; v = Arrays.copyOf(v, Math.max(i + 8, VARS.size())); Arrays.fill(v, n, v.length, Double.NaN); } v[i] = x; }
        double prop(String n) { if (d == null) return 0; Integer i = d.rang.get(n); return i == null ? 0 : p[i]; }
    }
    static final Map<String, Integer> VARS = new HashMap<>(); private static final Map<String, N> CACHE = new HashMap<>(); private static final Random R = new Random();
    public static synchronized int var(String n) { return VARS.computeIfAbsent(n, k -> VARS.size()); }
    public static synchronized N de(String s) { N n = CACHE.get(s); if (n == null) CACHE.put(s, n = new Molang(s).tout()); return n; }
    public static N de(com.google.gson.JsonElement e) { var p = e.getAsJsonPrimitive(); if (p.isString()) return de(p.getAsString()); double x = p.isBoolean() ? (p.getAsBoolean() ? 1 : 0) : p.getAsDouble(); return new Const(x); }
    public record Const(double x) implements N { public double v(Env e) { return x; } }

    private final String s; private final List<String> t = new ArrayList<>(); private int p;
    private Molang(String s) { this.s = s; int i = 0, n = s.length(); while (i < n) { char c = s.charAt(i); if (Character.isWhitespace(c)) { i++; continue; } int j = i; if (Character.isDigit(c) || c == '.' && i + 1 < n && Character.isDigit(s.charAt(i + 1))) { while (j < n && (Character.isDigit(s.charAt(j)) || s.charAt(j) == '.')) j++; if (j < n && s.charAt(j) == 'f') { t.add(s.substring(i, j)); i = j + 1; continue; } } else if (Character.isLetter(c) || c == '_') while (j < n && (Character.isLetterOrDigit(s.charAt(j)) || s.charAt(j) == '_' || s.charAt(j) == '.')) j++; else if (c == '\'') { j++; while (s.charAt(j) != '\'') j++; j++; } else { String d = i + 1 < n ? s.substring(i, i + 2) : ""; j = Set.of("??", "&&", "||", "==", "!=", "<=", ">=", "->").contains(d) ? i + 2 : i + 1; } t.add(s.substring(i, j)); i = j; } }
    private String vu() { return p < t.size() ? t.get(p) : ""; } private String pris() { return p < t.size() ? t.get(p++) : ""; } private void veut(String x) { if (!pris().equals(x)) throw new IllegalArgumentException("Molang : " + x + " attendu dans " + s); }
    private N tout() { N n = suite(""); if (p < t.size()) throw new IllegalArgumentException("Molang : reste " + t.subList(p, t.size()) + " dans " + s); return n; }
    private N suite(String fin) { List<N> l = new ArrayList<>(); while (p < t.size() && !vu().equals(fin)) { if (vu().equals(";")) { p++; continue; } l.add(phrase()); } if (l.size() == 1) return l.get(0); N[] a = l.toArray(new N[0]); return e -> { double x = 0; for (N n : a) x = n.v(e); return x; }; }
    private N phrase() { if (p + 1 < t.size() && t.get(p + 1).equals("=") && (vu().startsWith("v.") || vu().startsWith("variable.") || vu().startsWith("t.") || vu().startsWith("temp."))) { int i = var(nomVar(pris())); p++; N n = phrase(); return e -> { double x = n.v(e); e.ecrit(i, x); return x; }; } if (vu().equals("return")) p++; return tern(); }
    private static String nomVar(String n) { n = n.toLowerCase(Locale.ROOT); return (n.startsWith("t.") || n.startsWith("temp.") ? "t." : "") + n.substring(n.indexOf('.') + 1); }
    private static double sur(double x) { return Double.isNaN(x) ? 0 : x; }
    private N tern() { N c = nul(); if (!vu().equals("?")) return c; p++; N a = bloc(); if (!vu().equals(":")) return e -> sur(c.v(e)) != 0 ? a.v(e) : 0; p++; N b = bloc(); return e -> sur(c.v(e)) != 0 ? a.v(e) : b.v(e); }
    private N bloc() { if (vu().equals("{")) { p++; N n = suite("}"); veut("}"); return n; } return tern(); }
    private N nul() { N a = ou(); if (!vu().equals("??")) return a; p++; N b = nul(); return e -> { double x = a.v(e); return Double.isNaN(x) ? b.v(e) : x; }; }
    private N ou() { N a = et(); while (vu().equals("||")) { p++; N l = a, r = et(); a = e -> sur(l.v(e)) != 0 || sur(r.v(e)) != 0 ? 1 : 0; } return a; }
    private N et() { N a = egal(); while (vu().equals("&&")) { p++; N l = a, r = egal(); a = e -> sur(l.v(e)) != 0 && sur(r.v(e)) != 0 ? 1 : 0; } return a; }
    private N egal() { N a = comp(); while (vu().equals("==") || vu().equals("!=")) { boolean q = pris().equals("=="); if (vu().startsWith("'")) { String x = pris(); N l = a; int h = x.substring(1, x.length() - 1).hashCode(); a = e -> l.v(e) == h == q ? 1 : 0; continue; } N l = a, r = comp(); a = e -> sur(l.v(e)) == sur(r.v(e)) == q ? 1 : 0; } return a; }
    private N comp() { N a = som(); for (; ; ) { String o = vu(); if (!o.equals("<") && !o.equals(">") && !o.equals("<=") && !o.equals(">=")) return a; p++; N l = a, r = som(); a = switch (o) { case "<" -> e -> l.v(e) < r.v(e) ? 1 : 0; case ">" -> e -> l.v(e) > r.v(e) ? 1 : 0; case "<=" -> e -> l.v(e) <= r.v(e) ? 1 : 0; default -> e -> l.v(e) >= r.v(e) ? 1 : 0; }; } }
    private N som() { N a = mul(); for (; ; ) { String o = vu(); if (!o.equals("+") && !o.equals("-")) return a; p++; N l = a, r = mul(); a = o.equals("+") ? e -> l.v(e) + r.v(e) : e -> l.v(e) - r.v(e); } }
    private N mul() { N a = un(); for (; ; ) { String o = vu(); if (!o.equals("*") && !o.equals("/")) return a; p++; N l = a, r = un(); a = o.equals("*") ? e -> l.v(e) * r.v(e) : e -> { double d = r.v(e); return d == 0 ? 0 : l.v(e) / d; }; } }
    private N un() { if (vu().equals("-")) { p++; N a = un(); if (a instanceof Const c) return new Const(-c.x); return e -> -a.v(e); } if (vu().equals("!")) { p++; N a = un(); return e -> sur(a.v(e)) != 0 ? 0 : 1; } if (vu().equals("+")) { p++; return un(); } return base(); }
    private N base() {
        String x = pris(); if (x.equals("(")) { N n = suite(")"); veut(")"); return n; } if (x.isEmpty()) throw new IllegalArgumentException("Molang : fin inattendue dans " + s); char c = x.charAt(0); if (Character.isDigit(c) || c == '.') return new Const(Double.parseDouble(x)); if (c == '\'') { double h = x.substring(1, x.length() - 1).hashCode(); return new Const(h); }
        String f = x.toLowerCase(Locale.ROOT); if (vu().equals("(")) { p++; List<N> a = new ArrayList<>(); List<String> b = new ArrayList<>(); while (!vu().equals(")")) { if (vu().equals(",")) { p++; continue; } b.add(vu().startsWith("'") ? vu().substring(1, vu().length() - 1) : null); a.add(tern()); } p++; return appel(f, a.toArray(new N[0]), b); }
        if (f.equals("this")) return e -> e.moi; if (f.equals("true")) return new Const(1); if (f.equals("false")) return new Const(0); if (f.startsWith("v.") || f.startsWith("variable.") || f.startsWith("t.") || f.startsWith("temp.")) { int i = var(nomVar(f)); return e -> e.lit(i); }
        return requete(f.substring(f.indexOf('.') + 1), new N[0], List.of());
    }
    private N appel(String f, N[] a, List<String> b) {
        if (!f.startsWith("math.")) return requete(f.substring(f.indexOf('.') + 1), a, b); N x = a.length > 0 ? a[0] : null, y = a.length > 1 ? a[1] : null, z = a.length > 2 ? a[2] : null; final double D = Math.PI / 180;
        return switch (f.substring(5)) {
            case "sin" -> e -> Math.sin(x.v(e) * D); case "cos" -> e -> Math.cos(x.v(e) * D); case "floor" -> e -> Math.floor(x.v(e)); case "ceil" -> e -> Math.ceil(x.v(e)); case "round" -> e -> Math.rint(x.v(e)); case "trunc" -> e -> { double q = x.v(e); return q < 0 ? Math.ceil(q) : Math.floor(q); };
            case "mod" -> e -> x.v(e) % y.v(e); case "abs" -> e -> Math.abs(x.v(e)); case "min" -> e -> Math.min(x.v(e), y.v(e)); case "max" -> e -> Math.max(x.v(e), y.v(e)); case "clamp" -> e -> Math.max(y.v(e), Math.min(z.v(e), x.v(e))); case "sqrt" -> e -> Math.sqrt(Math.max(0, x.v(e))); case "exp" -> e -> Math.exp(x.v(e)); case "pow" -> e -> Math.pow(x.v(e), y.v(e)); case "ln" -> e -> Math.log(x.v(e));
            case "atan" -> e -> Math.atan(x.v(e)) / D; case "atan2" -> e -> Math.atan2(x.v(e), y.v(e)) / D; case "asin" -> e -> Math.asin(x.v(e)) / D; case "acos" -> e -> Math.acos(x.v(e)) / D; case "pi" -> new Const(Math.PI); case "lerp" -> e -> { double q = x.v(e); return q + (y.v(e) - q) * z.v(e); }; case "inverse_lerp" -> e -> { double q = x.v(e), r = y.v(e); return (z.v(e) - q) / (r - q); };
            case "random" -> e -> { double q = x.v(e), r = y.v(e); return q + (r - q) * R.nextDouble(); }; case "random_integer" -> e -> { int q = (int) x.v(e), r = (int) y.v(e); return q + R.nextInt(Math.max(1, r - q + 1)); }; case "hermite_blend" -> e -> { double q = x.v(e); return 3 * q * q - 2 * q * q * q; };
            default -> { arsenal.Arsenal.LOG.warn("Molang : fonction inconnue {}", f); yield new Const(0); } };
    }
    private N requete(String q, N[] a, List<String> b) {
        return switch (q) {
            case "property" -> { String n = b.get(0); yield e -> e.prop(n); } case "life_time" -> e -> e.t; case "delta_time" -> e -> e.dt; case "body_y_rotation" -> e -> e.corps; case "target_x_rotation" -> e -> e.tete; case "target_y_rotation" -> e -> e.cou; case "is_first_person" -> e -> e.premiere ? 1 : 0; case "is_sneaking" -> e -> e.accroupi ? 1 : 0; case "is_sprinting" -> e -> e.sprint ? 1 : 0; case "is_on_ground" -> e -> e.sol ? 1 : 0;
            case "modified_move_speed" -> e -> e.vitesse; case "modified_distance_moved" -> e -> e.distance; case "walk_distance" -> e -> e.marche; case "vertical_speed" -> e -> e.vy; case "main_hand_item_use_duration" -> e -> e.usage; case "main_hand_item_max_duration" -> new Const(3600); case "is_alive", "frame_alpha" -> new Const(1);
            case "is_item_name_any" -> { Set<String> n = new HashSet<>(b.subList(1, b.size())); yield e -> n.contains(e.main) ? 1 : 0; } case "get_equipped_item_name" -> e -> e.main.substring(e.main.indexOf(':') + 1).hashCode(); case "camera_rotation" -> { N x = a[0]; yield e -> x.v(e) < .5 ? e.tete : e.corps + e.cou; } default -> new Const(0); };
    }
}
