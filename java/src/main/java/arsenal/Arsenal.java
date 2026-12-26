package arsenal;

import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.minecraft.world.entity.Entity;
import org.slf4j.*;
import java.util.*;

public class Arsenal implements ModInitializer {
    public static final Logger LOG = LoggerFactory.getLogger("Arsenal");
    private record Plus(int quand, Runnable f) {} private static final List<Plus> PLUS = new ArrayList<>(); private static int temps; private static final Map<String, Integer> ERREURS = new LinkedHashMap<>(); static final Set<Entity> NEUVES = Collections.newSetFromMap(new WeakHashMap<>());
    static void apres(Runnable f, int n) { PLUS.add(new Plus(temps + n, f)); }
    static boolean neuve(Entity e) { return NEUVES.remove(e); }
    static void erreur(String m) { int n = ERREURS.merge(m, 1, Integer::sum); if (n == 1 || n == 100 || n % 5000 == 0) LOG.error("[{}x] {}", n, m); }
    public void onInitialize() {
        Registres.enregistre(); Reseau.enregistre(); Evenements.branche();
        ServerTickEvents.END_SERVER_TICK.register(s -> { temps++; for (Plus p : List.copyOf(PLUS)) if (p.quand <= temps) { PLUS.remove(p); p.f.run(); } });
        LOG.info("Arsenal : {} blocs, {} objets, {} créatures", Registres.BLOCS.size(), Registres.OBJETS.size(), Registres.CREATURES.size());
    }
}
