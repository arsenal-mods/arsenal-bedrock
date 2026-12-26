package arsenal;

import net.minecraft.network.chat.*;

/** Texte avec codes § de Bedrock : la couleur n'y annule ni le gras ni l'italique, contrairement à Java. */
public final class Texte {
    private static final String CLES = "0123456789abcdefghijmnpqstuv";
    private static final int[] COUL = {0x000000, 0x0000AA, 0x00AA00, 0x00AAAA, 0xAA0000, 0xAA00AA, 0xFFAA00, 0xC6C6C6, 0x555555, 0x5555FF, 0x55FF55, 0x55FFFF, 0xFF5555, 0xFF55FF, 0xFFFF55, 0xFFFFFF, 0xDDD605, 0xE3D4D1, 0xCECACA, 0x443A3B, 0x971607, 0xB4684D, 0xDEB12D, 0x47A036, 0x2CBAA8, 0x21497B, 0x9A5CC6, 0xEB7114};
    public static MutableComponent de(String s) {
        MutableComponent r = Component.empty(); if (s == null) return r; Style st = Style.EMPTY; StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) { char c = s.charAt(i);
            if (c == '§' && i + 1 < s.length()) { if (b.length() > 0) { r.append(Component.literal(b.toString()).setStyle(st)); b.setLength(0); } char k = Character.toLowerCase(s.charAt(++i)); int n = CLES.indexOf(k);
                if (n >= 0) st = st.withColor(COUL[n]); else if (k == 'l') st = st.withBold(true); else if (k == 'o') st = st.withItalic(true); else if (k == 'k') st = st.withObfuscated(true); else if (k == 'r') st = Style.EMPTY; }
            else b.append(c); }
        if (b.length() > 0) r.append(Component.literal(b.toString()).setStyle(st)); return r;
    }
    public static String nu(String s) { return s == null ? "" : s.replaceAll("§.", ""); }
}
