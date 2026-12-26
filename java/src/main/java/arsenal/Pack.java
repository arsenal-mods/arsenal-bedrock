package arsenal;

import com.google.gson.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

/** Lit les fichiers du pack Bedrock rangés dans le mod. */
public final class Pack {
    public static String texte(String n) {
        try (InputStream i = Pack.class.getResourceAsStream("/arsenal_pack/" + n)) {
            if (i == null) throw new FileNotFoundException(n);
            return new String(i.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) { throw new UncheckedIOException(e); }
    }
    public static JsonObject json(String n) { return JsonParser.parseString(texte(n)).getAsJsonObject(); }
    public static double num(JsonObject o, String k, double d) { JsonElement e = o == null ? null : o.get(k); return e != null && e.isJsonPrimitive() && e.getAsJsonPrimitive().isNumber() ? e.getAsDouble() : d; }
    public static final JsonObject OBJETS = json("objets.json"), BLOCS = json("blocs.json"), CREATURES = json("creatures.json"), SONS_BLOC = json("sons_bloc.json"), BUTIN = json("butin.json"), CATALOGUE = json("catalogue.json");
}
