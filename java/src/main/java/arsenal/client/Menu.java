package arsenal.client;

import arsenal.*;
import com.google.gson.*;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.*;
import net.minecraft.client.gui.components.*;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.*;
import java.util.*;

/** Menus des scripts, dessinés comme ceux de Bedrock : cadre sombre, gros boutons clairs, liste qui défile. */
public final class Menu extends Screen {
    private final JsonObject f; private final String genre; private boolean repondu; private final List<Ligne> l = new ArrayList<>(); private double defile; private int X, Y, W, H, haut; private boolean tire;
    private Ligne prise; private Ligne ouverte;
    static void ouvre(String j) { Minecraft mc = Minecraft.getInstance(); if (mc.screen != null) { envoie("occupe"); return; } mc.setScreen(new Menu(JsonParser.parseString(j).getAsJsonObject())); }
    private static void envoie(String r) { if (ClientPlayNetworking.canSend(Reseau.Depuis.T)) ClientPlayNetworking.send(new Reseau.Depuis(Reseau.ecrit(Reseau.REPONSE, b -> { b.writeBoolean(r != null); if (r != null) b.writeUtf(r, 1 << 17); }))); }
    private Menu(JsonObject f) { super(Texte.de(f.get("t").getAsString())); this.f = f; genre = f.get("k").getAsString(); }
    public boolean isPauseScreen() { return false; }

    private static final class Ligne { String t; List<FormattedCharSequence> txt = new ArrayList<>(); ResourceLocation ic; int y, h, rang; JsonObject o; double val; boolean coche; int choix; EditBox champ; }
    protected void init() {
        boolean modal = genre.equals("modal"); W = Math.min(width - 16, modal ? 270 : 250); H = Math.min(height - 16, genre.equals("message") ? 170 : 236); X = (width - W) / 2; Y = (height - H) / 2; Map<Integer, Ligne> vieux = new HashMap<>(); for (Ligne q : l) vieux.put(l.indexOf(q), q); l.clear(); int y = 0, r = 0, large = W - 26;
        if (f.has("x") && !f.get("x").getAsString().isEmpty()) { Ligne q = new Ligne(); q.t = "l"; for (String s : f.get("x").getAsString().split("\n", -1)) lignes(q, s, large); q.h = q.txt.size() * 10 + 8; q.y = y; y += q.h; l.add(q); }
        for (JsonElement e : f.getAsJsonArray("e")) { JsonObject o = e.getAsJsonObject(); Ligne q = new Ligne(); q.o = o; q.t = o.get("t").getAsString(); q.rang = q.t.equals("b") ? r++ : -1; String lab = o.has("l") ? o.get("l").getAsString() : "";
            switch (q.t) { case "b" -> { String i = o.has("i") && !o.get("i").isJsonNull() ? o.get("i").getAsString() : null; if (i != null) { q.ic = icone(i); } for (String s : lab.split("\n", -1)) lignes(q, s, large - (q.ic != null ? 34 : 8)); q.h = Math.max(q.ic != null ? 30 : 22, q.txt.size() * 10 + 10) + 2; }
                case "d" -> q.h = 7; case "h" -> { lignes(q, "§l" + lab, large); q.h = q.txt.size() * 10 + 8; } case "l" -> { for (String s : lab.split("\n", -1)) lignes(q, s, large); q.h = q.txt.size() * 10 + 6; }
                default -> { for (String s : lab.split("\n", -1)) lignes(q, s, q.t.equals("tog") ? large - 34 : large); switch (q.t) { case "tog" -> { q.coche = o.get("v").getAsBoolean(); q.h = Math.max(20, q.txt.size() * 10 + 8); } case "sl" -> { q.val = o.get("v").getAsDouble(); q.h = q.txt.size() * 10 + 22; } case "dd" -> { q.choix = o.get("v").getAsInt(); q.h = q.txt.size() * 10 + 28; } default -> { q.h = q.txt.size() * 10 + 28; q.champ = new EditBox(font, 0, 0, large, 18, Component.empty()); q.champ.setMaxLength(200); q.champ.setHint(Component.literal(Texte.nu(o.get("h").getAsString()))); q.champ.setValue(o.get("v").getAsString()); } } Ligne v = vieux.get(l.size()); if (v != null && v.o == o) { q.coche = v.coche; q.val = v.val; q.choix = v.choix; if (q.champ != null && v.champ != null) q.champ.setValue(v.champ.getValue()); } } }
            q.y = y; y += q.h; l.add(q); }
        if (modal) { Ligne q = new Ligne(); q.t = "envoi"; lignes(q, f.has("s") ? f.get("s").getAsString() : "Valider", large); q.h = 26; q.y = y; y += q.h; l.add(q); } haut = y; defile = Mth.clamp(defile, 0, Math.max(0, haut - vueH()));
    }
    private void lignes(Ligne q, String s, int w) { if (!"b".equals(q.t)) s = s.replace("§8", "§7"); if (s.isEmpty()) { q.txt.add(FormattedCharSequence.EMPTY); return; } q.txt.addAll(font.split(Texte.de(s), w)); }
    private static ResourceLocation icone(String i) { ResourceLocation r = ResourceLocation.fromNamespaceAndPath("arsenal", i.replaceAll("[^a-z0-9/._-]", "_") + ".png"); if (Minecraft.getInstance().getResourceManager().getResource(r).isPresent()) return r; String n = switch (i.substring(i.lastIndexOf('/') + 1)) { case "arrow_left" -> "fleche_g"; case "arrow_right" -> "fleche_d"; case "up_arrow" -> "fleche_h"; case "cancel" -> "croix"; case "refresh_light" -> "tour"; default -> null; }; return n == null ? null : ResourceLocation.fromNamespaceAndPath("arsenal", "textures/ui/java/" + n + ".png"); }
    private int vueY() { return Y + 22; } private int vueH() { return H - 28; }

    public void renderBackground(GuiGraphics g, int mx, int my, float pt) { g.fill(0, 0, width, height, 0x70000000); }
    public void render(GuiGraphics g, int mx, int my, float pt) {
        super.render(g, mx, my, pt); g.fill(X - 2, Y - 2, X + W + 2, Y + H + 2, 0xFF1E1E1F); g.fill(X, Y, X + W, Y + H, 0xFF48494A); g.fill(X, Y, X + W, Y + 18, 0xFFC6C6C6); g.fill(X, Y + 18, X + W, Y + 19, 0xFF1E1E1F); g.drawString(font, title, X + (W - font.width(title)) / 2, Y + 5, 0x1E1E1F, false); boolean cx = mx >= X + W - 16 && mx < X + W && my >= Y && my < Y + 18; g.drawString(font, "x", X + W - 11, Y + 4, cx ? 0xC02020 : 0x404040, false);
        int vy = vueY(), vh = vueH(); g.fill(X + 4, vy - 1, X + W - 4, vy + vh + 1, 0xFF313233); g.enableScissor(X + 4, vy, X + W - 4, vy + vh); boolean dans = my >= vy && my < vy + vh && ouverte == null; int x = X + 9, w = W - 26;
        for (Ligne q : l) { int y = vy + q.y - (int) defile + 2; if (y > vy + vh || y + q.h < vy) continue; boolean sur = dans && mx >= x && mx < x + w && my >= y && my < y + q.h - 2;
            switch (q.t) { case "b", "envoi" -> { bouton(g, x, y, w, q.h - 2, sur, q.t.equals("envoi")); int tx = x + 4; if (q.ic != null) { g.blit(q.ic, x + 5, y + (q.h - 2 - 24) / 2, 24, 24, 0, 0, 1, 1, 1, 1); tx = x + 33; } int ty = y + (q.h - 2 - q.txt.size() * 10) / 2 + 1; for (FormattedCharSequence s : q.txt) { int lx = q.ic == null ? x + (w - font.width(s)) / 2 : tx; g.drawString(font, s, lx, ty, q.t.equals("envoi") ? 0xFFFFFF : 0x2A2A2C, q.t.equals("envoi")); ty += 10; } }
                case "d" -> g.fill(x, y + 2, x + w, y + 3, 0xFF5A5B5C); default -> { int ty = y + 2; for (FormattedCharSequence s : q.txt) { g.drawString(font, s, x, ty + (q.t.equals("tog") ? 3 : 0), 0xFFFFFF); ty += 10; }
                    if (q.t.equals("tog")) { int bx = x + w - 28; g.fill(bx, y + 2, bx + 28, y + 16, 0xFF1E1E1F); g.fill(bx + 1, y + 3, bx + 27, y + 15, q.coche ? 0xFF3C8527 : 0xFF8C8D90); int k = q.coche ? bx + 14 : bx + 1; g.fill(k, y + 2, k + 13, y + 16, 0xFF1E1E1F); g.fill(k + 1, y + 3, k + 12, y + 15, sur ? 0xFFFFFFFF : 0xFFD0D1D4); }
                    else if (q.t.equals("sl")) { double a = q.o.get("a").getAsDouble(), b = q.o.get("b").getAsDouble(), k = (q.val - a) / (b - a); g.fill(x, ty + 5, x + w - 34, ty + 9, 0xFF1E1E1F); g.fill(x + 1, ty + 6, x + 1 + (int) ((w - 36) * k), ty + 8, 0xFF3C8527); int kx = x + (int) ((w - 44) * k); g.fill(kx, ty, kx + 10, ty + 14, 0xFF1E1E1F); g.fill(kx + 1, ty + 1, kx + 9, ty + 13, sur || prise == q ? 0xFFFFFFFF : 0xFFD0D1D4); String v = nombre(q.val); g.drawString(font, v, x + w - font.width(v), ty + 3, 0xFFFFFF); }
                    else if (q.t.equals("dd")) { bouton(g, x, ty + 1, w, 18, sur && my >= ty, false); var t = Texte.de(q.o.getAsJsonArray("i").get(q.choix).getAsString()); g.drawString(font, font.split(t, w - 20).stream().findFirst().orElse(FormattedCharSequence.EMPTY), x + 6, ty + 6, 0x2A2A2C, false); g.drawString(font, "▼", x + w - 13, ty + 6, 0x2A2A2C, false); }
                    else if (q.champ != null) { q.champ.setX(x); q.champ.setY(ty + 1); q.champ.render(g, mx, my, pt); } } } }
        g.disableScissor(); if (haut > vh) { int bh = Math.max(14, vh * vh / haut), by = vy + (int) ((vh - bh) * defile / (haut - vh)); g.fill(X + W - 11, vy, X + W - 6, vy + vh, 0xFF1E1E1F); g.fill(X + W - 10, by, X + W - 7, by + bh, 0xFFC6C6C6); }
        if (ouverte != null) { int[] b = liste(); g.pose().pushPose(); g.pose().translate(0, 0, 200); g.fill(b[0] - 1, b[1] - 1, b[0] + b[2] + 1, b[1] + b[3] + 1, 0xFF1E1E1F); g.enableScissor(b[0], b[1], b[0] + b[2], b[1] + b[3]); JsonArray a = ouverte.o.getAsJsonArray("i"); for (int i = 0; i < a.size(); i++) { int y = b[1] + i * 14 - (int) dl; boolean s = mx >= b[0] && mx < b[0] + b[2] && my >= y && my < y + 14 && my >= b[1] && my < b[1] + b[3]; g.fill(b[0], y, b[0] + b[2], y + 14, s ? 0xFF3C8527 : i == ouverte.choix ? 0xFFFFFFFF : 0xFFD0D1D4); g.drawString(font, Texte.de(a.get(i).getAsString()), b[0] + 5, y + 3, s ? 0xFFFFFF : 0x2A2A2C, false); } g.disableScissor(); g.pose().popPose(); }
    }
    private double dl; private int[] liste() { int n = ouverte.o.getAsJsonArray("i").size(), h = Math.min(n * 14, Math.min(154, height - 20)), y = vueY() + ouverte.y - (int) defile + 2 + 2 + ouverte.txt.size() * 10 + 19; if (y + h > height - 6) y = Math.max(6, height - 6 - h); return new int[]{X + 9, y, W - 26, h}; }
    private static void bouton(GuiGraphics g, int x, int y, int w, int h, boolean sur, boolean vert) { g.fill(x, y, x + w, y + h, 0xFF1E1E1F); int c = vert ? sur ? 0xFF4EA334 : 0xFF3C8527 : sur ? 0xFFE8E9EC : 0xFFD0D1D4, o = vert ? 0xFF1D4D13 : 0xFF58585A, k = vert ? 0xFF639D52 : 0xFFECEDEE; g.fill(x + 1, y + 1, x + w - 1, y + h - 1, c); g.fill(x + 1, y + 1, x + w - 1, y + 2, k); g.fill(x + 1, y + h - 3, x + w - 1, y + h - 1, o); }
    private static String nombre(double v) { return v == Math.rint(v) ? Long.toString((long) v) : String.format(Locale.ROOT, "%.2f", v).replaceAll("0+$", ""); }

    public boolean mouseClicked(double mx, double my, int b) {
        if (ouverte != null) { int[] q = liste(); if (mx >= q[0] && mx < q[0] + q[2] && my >= q[1] && my < q[1] + q[3]) { ouverte.choix = Mth.clamp((int) ((my - q[1] + dl) / 14), 0, ouverte.o.getAsJsonArray("i").size() - 1); clic(); } ouverte = null; return true; }
        if (mx >= X + W - 16 && mx < X + W && my >= Y && my < Y + 18) { onClose(); return true; } int vy = vueY(), vh = vueH(); if (mx >= X + W - 13 && mx < X + W - 4 && my >= vy && my < vy + vh) { tire = true; return true; } if (my < vy || my >= vy + vh) return false; int x = X + 9, w = W - 26;
        for (Ligne q : l) if (q.champ != null) q.champ.setFocused(false); for (Ligne q : l) { int y = vy + q.y - (int) defile + 2; if (mx < x || mx >= x + w || my < y || my >= y + q.h - 2) continue; switch (q.t) { case "b" -> { clic(); repond(Integer.toString(q.rang)); return true; } case "envoi" -> { clic(); repond(valeurs()); return true; } case "tog" -> { q.coche = !q.coche; clic(); return true; } case "sl" -> { prise = q; glisse(mx); return true; } case "dd" -> { ouverte = q; dl = Math.max(0, q.choix * 14 - 56); int n = q.o.getAsJsonArray("i").size() * 14; dl = Mth.clamp(dl, 0, Math.max(0, n - liste()[3])); clic(); return true; } case "text" -> { q.champ.setFocused(true); q.champ.mouseClicked(mx, my, b); setFocused(q.champ); return true; } default -> {} } } return false;
    }
    private void glisse(double mx) { double a = prise.o.get("a").getAsDouble(), b = prise.o.get("b").getAsDouble(), s = prise.o.get("s").getAsDouble(), k = Mth.clamp((mx - X - 14) / (W - 26 - 44), 0, 1); prise.val = Mth.clamp(a + Math.rint(k * (b - a) / s) * s, a, b); }
    public boolean mouseDragged(double mx, double my, int b, double dx, double dy) { if (prise != null) { glisse(mx); return true; } if (tire) { int vh = vueH(), bh = Math.max(14, vh * vh / Math.max(1, haut)); defile = Mth.clamp(defile + dy * (haut - vh) / Math.max(1, vh - bh), 0, Math.max(0, haut - vh)); return true; } return super.mouseDragged(mx, my, b, dx, dy); }
    public boolean mouseReleased(double mx, double my, int b) { prise = null; tire = false; return super.mouseReleased(mx, my, b); }
    public boolean mouseScrolled(double mx, double my, double h, double v) { if (ouverte != null) { dl = Mth.clamp(dl - v * 14, 0, Math.max(0, ouverte.o.getAsJsonArray("i").size() * 14 - liste()[3])); return true; } defile = Mth.clamp(defile - v * 24, 0, Math.max(0, haut - vueH())); return true; }
    public boolean keyPressed(int k, int s, int m) { for (Ligne q : l) if (q.champ != null && q.champ.isFocused() && k != 256 && q.champ.keyPressed(k, s, m)) return true; return super.keyPressed(k, s, m); }
    public boolean charTyped(char c, int m) { for (Ligne q : l) if (q.champ != null && q.champ.isFocused()) return q.champ.charTyped(c, m); return super.charTyped(c, m); }
    private String valeurs() { JsonArray a = new JsonArray(); for (Ligne q : l) { if (q.o == null) continue; switch (q.t) { case "tog" -> a.add(q.coche); case "sl" -> a.add(q.val); case "dd" -> a.add(q.choix); case "text" -> a.add(q.champ.getValue()); default -> a.add(JsonNull.INSTANCE); } } return a.toString(); }
    private static void clic() { Minecraft.getInstance().getSoundManager().play(net.minecraft.client.resources.sounds.SimpleSoundInstance.forUI(net.minecraft.sounds.SoundEvents.UI_BUTTON_CLICK, 1)); }
    private void repond(String r) { if (repondu) return; repondu = true; envoie(r); if (minecraft.screen == this) minecraft.setScreen(null); }
    /** Choix fait par les essais automatiques. */
    public void essai(String r) { repond(r); } public List<String> boutons() { List<String> r = new ArrayList<>(); f.getAsJsonArray("e").forEach(e -> { if (e.getAsJsonObject().get("t").getAsString().equals("b")) r.add(Texte.nu(e.getAsJsonObject().get("l").getAsString())); }); return r; }
    public void removed() { if (!repondu) { repondu = true; envoie(null); } }
}
