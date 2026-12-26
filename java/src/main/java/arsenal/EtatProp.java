package arsenal;

import net.minecraft.world.level.block.state.properties.Property;
import java.util.*;

/** Un état de bloc Bedrock : nombre, vrai/faux ou texte. */
public final class EtatProp extends Property<String> {
    public final String bedrock; public final char genre; private final List<String> valeurs;
    public EtatProp(String bedrock, char genre, List<String> v) { super(bedrock.substring(bedrock.indexOf(':') + 1), String.class); this.bedrock = bedrock; this.genre = genre; valeurs = List.copyOf(v); }
    public Collection<String> getPossibleValues() { return valeurs; }
    public String getName(String v) { return v; }
    public Optional<String> getValue(String s) { return valeurs.contains(s) ? Optional.of(s) : Optional.empty(); }
    public boolean equals(Object o) { return this == o || o instanceof EtatProp p && p.bedrock.equals(bedrock) && p.valeurs.equals(valeurs); }
    public int generateHashCode() { return 31 * bedrock.hashCode() + valeurs.hashCode(); }
}
