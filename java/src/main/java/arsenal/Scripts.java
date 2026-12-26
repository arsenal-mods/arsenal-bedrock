package arsenal;

import com.google.gson.*;
import net.minecraft.server.MinecraftServer;
import org.mozilla.javascript.*;

/** Fait tourner les scripts du pack dans Rhino, sur le fil du serveur. */
public final class Scripts {
    public static Scripts actif;
    public final MinecraftServer serveur; final Context cx; final ScriptableObject g; final Pont pont; private Scriptable J; public long cout; public double moyenne, pire;
    static { ContextFactory.initGlobal(new ContextFactory() { protected boolean hasFeature(Context c, int f) { return f != Context.FEATURE_ENABLE_JAVA_MAP_ACCESS && super.hasFeature(c, f); } }); }
    static String marque(String m) { return m; }

    Scripts(MinecraftServer s) {
        serveur = s; long t = System.nanoTime(); cx = Context.enter(); cx.setOptimizationLevel(9); cx.setLanguageVersion(Context.VERSION_ES6); cx.setGeneratingDebug(false); g = cx.initSafeStandardObjects(); pont = new Pont(this); ScriptableObject.putProperty(g, "H", pont.objet()); ScriptableObject.putProperty(g, "Proxy", mandataire());
        actif = this; execute("base.js", Pack.texte("base.js"));
        for (JsonElement e : JsonParser.parseString(Pack.texte("js/liste.json")).getAsJsonArray()) execute(e.getAsString(), Pack.texte("js/" + e.getAsString()));
        cx.processMicrotasks(); J = (Scriptable) ScriptableObject.getProperty(g, "__J"); Arsenal.LOG.info("Scripts chargés en {} ms", (System.nanoTime() - t) / 1000000);
    }
    /** Proxy minimal (lecture, écriture, présence) : Rhino 1.7 n'en a pas. */
    private BaseFunction mandataire() {
        return new BaseFunction() { public Scriptable construct(Context c, Scriptable sc, Object[] a) { Scriptable but = (Scriptable) a[0], m = (Scriptable) a[1]; ScriptableObject o = new NativeObject() {
            public Object get(String n, Scriptable d) { Object f = ScriptableObject.getProperty(m, "get"); return f instanceof Function q ? q.call(cx, g, m, new Object[]{but, n, this}) : ScriptableObject.getProperty(but, n); }
            public boolean has(String n, Scriptable d) { Object f = ScriptableObject.getProperty(m, "has"); return !(f instanceof Function q) || Context.toBoolean(q.call(cx, g, m, new Object[]{but, n})); }
            public void put(String n, Scriptable d, Object v) { Object f = ScriptableObject.getProperty(m, "set"); if (f instanceof Function q) q.call(cx, g, m, new Object[]{but, n, v, this}); else ScriptableObject.putProperty(but, n, v); } };
            o.setParentScope(g); o.setPrototype(ScriptableObject.getObjectPrototype(g)); return o; } public Object call(Context c, Scriptable s, Scriptable t, Object[] a) { return construct(c, s, a); } };
    }
    private void execute(String n, String src) { Script s = cx.compileString(src, n, 1, null); s.exec(cx, g); }
    /** Appelle une fonction de __J ; toute erreur est notée sans faire tomber le serveur. */
    public Object appel(String f, Object... a) {
        if (Thread.currentThread() != serveur.getRunningThread()) { Arsenal.LOG.warn("appel {} hors du fil du serveur", f); return null; }
        long t = System.nanoTime();
        try { for (int i = 0; i < a.length; i++) if (a[i] == null) a[i] = null; Object r = ((Function) ScriptableObject.getProperty(J, f)).call(cx, g, J, a); cx.processMicrotasks(); return r == Undefined.instance ? null : r; }
        catch (RhinoException e) { Arsenal.LOG.error("Script {} : {}\n{}", f, e.getMessage(), e.getScriptStackTrace()); return null; }
        catch (RuntimeException e) { Arsenal.LOG.error("Script {}", f, e); return null; }
        finally { cout += System.nanoTime() - t; }
    }
    /** Pour les essais : évalue une ligne de JavaScript. */
    public String evalue(String src) { try { Object r = cx.evaluateString(g, src, "essai", 1, null); cx.processMicrotasks(); return Context.toString(r); } catch (RhinoException e) { return "ERREUR " + e.getMessage() + " " + e.getScriptStackTrace(); } }
    void tick() { cout = 0; appel("tick"); double ms = cout / 1e6; moyenne = moyenne * .99 + ms * .01; pire = Math.max(pire * .995, ms); }
    void microtaches() { cx.processMicrotasks(); }
    void ferme() { actif = null; try { Context.exit(); } catch (RuntimeException e) { Arsenal.LOG.warn("fermeture", e); } }
}
