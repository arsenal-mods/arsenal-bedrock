package arsenal.client;

import com.google.gson.*;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.minecraft.client.*;
import net.minecraft.client.gui.screens.*;
import net.minecraft.core.registries.Registries;
import net.minecraft.world.Difficulty;
import net.minecraft.world.level.*;
import net.minecraft.world.level.levelgen.*;
import net.minecraft.world.level.levelgen.presets.WorldPresets;
import java.nio.file.*;
import java.util.*;

/** Joue tout seul une suite d'ordres et prend des photos : seulement avec -Darsenal.essai=fichier. */
public final class Essai {
    private static List<String> ordres; private static volatile int i, attente, tours; private static boolean cree; private static String film = ""; private static int vues, reste; private static jdk.jfr.Recording rec;
    static void branche() { try { ordres = Files.readAllLines(Path.of(System.getProperty("arsenal.essai"))); } catch (java.io.IOException e) { throw new RuntimeException(e); } ClientTickEvents.END_CLIENT_TICK.register(Essai::tick); }
    private static void tick(Minecraft mc) {
        mc.options.pauseOnLostFocus = false; if (mc.level == null || mc.player == null) { if (!cree && mc.screen instanceof TitleScreen) { cree = true; attente = 60; String m = System.getProperty("arsenal.monde", ""); if (!m.isEmpty() && mc.getLevelSource().levelExists(m)) { mc.createWorldOpenFlows().openWorld(m, () -> {}); return; } String nom = m.isEmpty() ? "essai" + System.nanoTime() % 100000 : m; boolean plat = !Boolean.getBoolean("arsenal.relief"); LevelSettings s = new LevelSettings("essai", GameType.CREATIVE, false, Difficulty.NORMAL, true, new GameRules(), WorldDataConfiguration.DEFAULT); mc.createWorldOpenFlows().createFreshLevel(nom, s, new WorldOptions(5, true, false), r -> r.registryOrThrow(Registries.WORLD_PRESET).getHolderOrThrow(plat ? WorldPresets.FLAT : WorldPresets.NORMAL).value().createWorldDimensions(), mc.screen); } return; }
        if (reste > 0) { reste--; Screenshot.grab(new java.io.File(System.getProperty("arsenal.photos", ".")), String.format("%s_%04d.png", film, vues++), mc.getMainRenderTarget(), c -> {}); }
        if (attente > 0) { attente--; return; } if (i >= ordres.size()) return; String o = ordres.get(i++).trim(); if (o.isEmpty() || o.startsWith("#")) return; String[] w = o.split(" ", 2); String a = w.length > 1 ? w[1] : ""; arsenal.Arsenal.LOG.info("ESSAI {}", o);
        switch (w[0]) { case "attend" -> attente = Integer.parseInt(a); case "photo" -> Screenshot.grab(new java.io.File(System.getProperty("arsenal.photos", ".")), a + ".png", mc.getMainRenderTarget(), c -> {}); case "cmd" -> mc.player.connection.sendCommand(a); case "case" -> { mc.player.getInventory().selected = Integer.parseInt(a); }
            case "vue" -> { String[] v = a.split(" "); mc.player.setYRot(Float.parseFloat(v[0])); mc.player.setXRot(Float.parseFloat(v[1])); } case "gauche" -> { KeyMapping.click(mc.options.keyAttack.getDefaultKey()); } case "droite" -> KeyMapping.click(mc.options.keyUse.getDefaultKey()); case "tient" -> mc.options.keyUse.setDown(a.equals("1")); case "accroupi" -> mc.options.keyShift.setDown(a.equals("1")); case "avance" -> mc.options.keyUp.setDown(a.equals("1")); case "saute" -> mc.options.keyJump.setDown(a.equals("1"));
            case "vue3" -> mc.options.setCameraType(CameraType.values()[Integer.parseInt(a)]); case "menu" -> { if (mc.screen instanceof Menu m) { List<String> b = m.boutons(); int k = -1; if (a.matches("\\d+")) k = Integer.parseInt(a); else for (int j = 0; j < b.size(); j++) if (b.get(j).contains(a)) { k = j; break; } arsenal.Arsenal.LOG.info("ESSAI boutons {} -> {}", b, k); if (k >= 0) m.essai(Integer.toString(k)); } else arsenal.Arsenal.LOG.warn("ESSAI pas de menu, écran {}", mc.screen); }
            case "js" -> { var q = arsenal.Scripts.actif; attente = 100000; q.serveur.execute(() -> { arsenal.Arsenal.LOG.info("ESSAI js -> {}", q.evalue(a)); attente = 2; }); } case "jusqua" -> { var q = arsenal.Scripts.actif; int moi = i - 1; attente = 100000; q.serveur.execute(() -> { String r = q.evalue(a); if (!r.equals("true") && ++tours < 900) mc.execute(() -> { i = moi; attente = 8; }); else { attente = 2; tours = 0; arsenal.Arsenal.LOG.info("ESSAI jusqua -> {}", r); } }); } case "jfr" -> { try { if (a.equals("1")) { rec = new jdk.jfr.Recording(jdk.jfr.Configuration.getConfiguration("profile")); rec.start(); } else { rec.dump(Path.of(System.getProperty("arsenal.photos", "."), "mesures.jfr")); rec.close(); } } catch (Exception e) { arsenal.Arsenal.LOG.warn("jfr", e); } } case "film" -> { String[] f = a.split(" "); film = f[0]; vues = 0; reste = Integer.parseInt(f[1]); } case "gui" -> mc.options.hideGui = a.equals("0"); case "tout" -> { mc.smartCull = a.equals("0"); mc.levelRenderer.allChanged(); } case "chat" -> mc.gui.getChat().clearMessages(true); case "ferme" -> mc.setScreen(null); case "etat" -> arsenal.Arsenal.LOG.info("ESSAI etat pos {} hud '{}' fps {} scripts {} ms (pire {})", mc.player.position(), "", mc.getFps(), arsenal.Scripts.actif == null ? "?" : String.format("%.2f", arsenal.Scripts.actif.moyenne), arsenal.Scripts.actif == null ? "?" : String.format("%.1f", arsenal.Scripts.actif.pire)); case "fin" -> mc.stop(); default -> arsenal.Arsenal.LOG.warn("ordre inconnu {}", o); }
    }
}
