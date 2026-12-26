package arsenal.client;

import arsenal.*;
import com.google.gson.*;
import net.fabricmc.fabric.api.blockrenderlayer.v1.BlockRenderLayerMap;
import net.fabricmc.fabric.api.client.model.loading.v1.*;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.block.model.*;
import net.minecraft.client.renderer.texture.*;
import net.minecraft.client.resources.model.*;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.RandomSource;
import net.minecraft.world.level.block.state.BlockState;
import org.joml.*;
import java.util.*;
import java.util.function.Function;

/** Dessine les blocs du pack à partir de leur géométrie Bedrock. */
public final class BlocModele implements UnbakedModel {
    private static final JsonObject TERRAIN = Pack.json("terrain.json"); private final BlocArsenal b; private final BlockState s;
    private BlocModele(BlocArsenal b, BlockState s) { this.b = b; this.s = s; }
    static void branche() {
        ModelLoadingPlugin.register(c -> Registres.BLOCS.values().forEach(b -> c.registerBlockStateResolver(b, r -> { for (BlockState s : b.getStateDefinition().getPossibleStates()) r.setModel(s, new BlocModele(b, s)); })));
        Registres.BLOCS.values().forEach(b -> { if (b.melange()) BlockRenderLayerMap.INSTANCE.putBlock(b, RenderType.translucent()); else if (b.transparent()) BlockRenderLayerMap.INSTANCE.putBlock(b, RenderType.cutout()); });
    }
    public Collection<ResourceLocation> getDependencies() { return List.of(); } public void resolveParents(Function<ResourceLocation, UnbakedModel> f) {}
    private static JsonObject matiere(JsonObject m, String k) { JsonElement e = m.get(k); if (e != null && e.isJsonPrimitive()) return matiere(m, e.getAsString()); return e == null ? m.getAsJsonObject("*") : e.getAsJsonObject(); }
    public BakedModel bake(ModelBaker k, Function<Material, TextureAtlasSprite> sp, ModelState st) {
        JsonObject c = b.composants(s), mats = c.getAsJsonObject("minecraft:material_instances"); Map<Direction, List<BakedQuad>> q = new EnumMap<>(Direction.class); List<BakedQuad> libres = new ArrayList<>(); boolean ao = false; Matrix4f R = new Matrix4f().translate(.5f, 0, .5f);
        JsonObject t = c.getAsJsonObject("minecraft:transformation"); if (t != null) { R.translate(0, .5f, 0); if (t.has("translation")) { float[] v = Modele.v3(t.get("translation"), 0); R.translate(v[0], v[1], v[2]); } if (t.has("rotation")) { float[] v = Modele.v3(t.get("rotation"), 0); R.rotateY((float) java.lang.Math.toRadians(v[1])).rotateX((float) java.lang.Math.toRadians(v[0])).rotateZ((float) java.lang.Math.toRadians(v[2])); } if (t.has("scale")) { float[] v = Modele.v3(t.get("scale"), 1); R.scale(v[0], v[1], v[2]); } R.translate(0, -.5f, 0); } R.scale(1 / 16f);
        JsonElement g = c.get("minecraft:geometry"); String id = g.isJsonPrimitive() ? g.getAsString() : g.getAsJsonObject().get("identifier").getAsString(); JsonObject vis = g.isJsonPrimitive() ? null : g.getAsJsonObject().getAsJsonObject("bone_visibility"); boolean plein = id.equals("minecraft:geometry.full_block"); TextureAtlasSprite base = image(sp, mats.getAsJsonObject("*"));
        List<float[]> F = new ArrayList<>(); List<String> M = new ArrayList<>();
        if (plein) for (var e : Modele.FACES.entrySet()) { float[] f = new float[Modele.PAS]; float[][] T = {{0, 0}, {1, 0}, {1, 1}, {0, 1}}; for (int i = 0; i < 4; i++) { f[i * 5] = e.getValue()[i + 1][0] * 16 - 8; f[i * 5 + 1] = e.getValue()[i + 1][1] * 16; f[i * 5 + 2] = e.getValue()[i + 1][2] * 16 - 8; f[i * 5 + 3] = T[i][0]; f[i * 5 + 4] = T[i][1]; } System.arraycopy(e.getValue()[0], 0, f, 20, 3); F.add(f); M.add(e.getKey()); }
        else { Modele m = Modele.deBloc(id); if (m != null) { Matrix4f[] os = m.pose(null); Vector3f p = new Vector3f(); for (int i = 0; i < m.os.length; i++) { Modele.Os o = m.os[i]; if (vis != null) { String n = o.nom, cond = null; for (var e : vis.entrySet()) if (e.getKey().equalsIgnoreCase(n)) cond = e.getValue().isJsonPrimitive() && e.getValue().getAsJsonPrimitive().isBoolean() ? e.getValue().getAsString() : e.getValue().getAsString(); if (cond != null && !vrai(cond)) continue; }
            for (int j = 0; j < o.f.length; j += Modele.PAS) { float[] f = Arrays.copyOfRange(o.f, j, j + Modele.PAS); for (int a = 0; a < 4; a++) { p.set(f[a * 5], f[a * 5 + 1], f[a * 5 + 2]); os[i].transformPosition(p); f[a * 5] = p.x; f[a * 5 + 1] = p.y; f[a * 5 + 2] = p.z; } p.set(f[20], f[21], f[22]); os[i].transformDirection(p); f[20] = p.x; f[21] = p.y; f[22] = p.z; F.add(f); M.add(o.mat[j / Modele.PAS]); } } } }
        Vector3f p = new Vector3f(); for (int i = 0; i < F.size(); i++) { float[] f = F.get(i); JsonObject m = matiere(mats, M.get(i)); if (m == null) continue; TextureAtlasSprite im = image(sp, m); boolean ombre = !m.has("face_dimming") || m.get("face_dimming").getAsBoolean(); ao |= !m.has("ambient_occlusion") || !m.get("ambient_occlusion").getAsJsonPrimitive().isBoolean() || m.get("ambient_occlusion").getAsBoolean(); p.set(f[20], f[21], f[22]); R.transformDirection(p).normalize(); Direction d = Direction.getNearest(p.x, p.y, p.z); boolean deux = m.has("render_method") && !m.get("render_method").getAsString().equals("opaque") && !plein;
            for (int sens = 0; sens < (deux ? 2 : 1); sens++) { int[] v = new int[32]; int nx = (int) (p.x * 127) & 255, ny = (int) (p.y * 127) & 255, nz = (int) (p.z * 127) & 255; for (int a = 0; a < 4; a++) { int z = (sens == 0 ? 3 - a : a) * 5; Vector3f w = R.transformPosition(f[z], f[z + 1], f[z + 2], new Vector3f()); int o = a * 8; v[o] = Float.floatToRawIntBits(w.x); v[o + 1] = Float.floatToRawIntBits(w.y); v[o + 2] = Float.floatToRawIntBits(w.z); v[o + 3] = -1; v[o + 4] = Float.floatToRawIntBits(im.getU(bord(f[z + 3]))); v[o + 5] = Float.floatToRawIntBits(im.getV(bord(f[z + 4]))); v[o + 6] = 0; v[o + 7] = nx | ny << 8 | nz << 16; } BakedQuad u = new BakedQuad(v, -1, d, im, ombre); if (plein) q.computeIfAbsent(d, x -> new ArrayList<>()).add(u); else libres.add(u); } }
        return new Cuit(q, libres, ao, base);
    }
    private static float bord(float x) { return java.lang.Math.max(0, java.lang.Math.min(1, x)); }
    private boolean vrai(String c) { var m = java.util.regex.Pattern.compile("q\\.block_state\\('([^']+)'\\)(?:\\s*==\\s*'?([^' ]+)'?)?").matcher(c); if (!m.find()) return c.equals("true"); EtatProp p = b.prop(m.group(1)); return p != null && s.getValue(p).equals(m.group(2) == null ? "true" : m.group(2)); }
    private static TextureAtlasSprite image(Function<Material, TextureAtlasSprite> f, JsonObject m) { JsonElement t = TERRAIN.get(m.get("texture").getAsString()); return f.apply(new Material(TextureAtlas.LOCATION_BLOCKS, ResourceLocation.fromNamespaceAndPath("arsenal", t == null ? "blocks/arsenal/absent" : t.getAsString().replaceFirst("^textures/", "")))); }
    private record Cuit(Map<Direction, List<BakedQuad>> f, List<BakedQuad> l, boolean ao, TextureAtlasSprite p) implements BakedModel {
        public List<BakedQuad> getQuads(BlockState s, Direction d, RandomSource r) { return d == null ? l : f.getOrDefault(d, List.of()); } public boolean useAmbientOcclusion() { return ao; } public boolean isGui3d() { return true; } public boolean usesBlockLight() { return true; } public boolean isCustomRenderer() { return false; } public TextureAtlasSprite getParticleIcon() { return p; } public ItemTransforms getTransforms() { return ItemTransforms.NO_TRANSFORMS; } public ItemOverrides getOverrides() { return ItemOverrides.EMPTY; }
    }
}
