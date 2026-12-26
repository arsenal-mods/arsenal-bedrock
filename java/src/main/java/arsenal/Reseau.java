package arsenal;

import io.netty.buffer.Unpooled;
import net.fabricmc.fabric.api.networking.v1.*;
import net.minecraft.network.*;
import net.minecraft.network.codec.*;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.*;
import net.minecraft.world.entity.Entity;
import java.util.function.Consumer;

/** Un seul message dans chaque sens : un octet pour le sujet, puis les données. */
public final class Reseau {
    public static final byte PROPS = 1, SON = 2, STOP = 3, PART = 4, CAMERA = 5, FONDU = 6, FOV = 7, HUD = 8, DROIT = 9, MENU = 10, SECOUSSE = 11, REPERE = 12, FERME = 13, ANIM = 14, TITRE = 15;
    public static final byte ENTREES = 1, REPONSE = 2, PRET = 3;
    public record Vers(byte[] d) implements CustomPacketPayload { public static final Type<Vers> T = new Type<>(ResourceLocation.parse("arsenal:v")); static final StreamCodec<RegistryFriendlyByteBuf, Vers> C = StreamCodec.of((b, m) -> b.writeByteArray(m.d), b -> new Vers(b.readByteArray(1 << 20))); public Type<Vers> type() { return T; } }
    public record Depuis(byte[] d) implements CustomPacketPayload { public static final Type<Depuis> T = new Type<>(ResourceLocation.parse("arsenal:d")); static final StreamCodec<RegistryFriendlyByteBuf, Depuis> C = StreamCodec.of((b, m) -> b.writeByteArray(m.d), b -> new Depuis(b.readByteArray(1 << 18))); public Type<Depuis> type() { return T; } }
    static void enregistre() { PayloadTypeRegistry.playS2C().register(Vers.T, Vers.C); PayloadTypeRegistry.playC2S().register(Depuis.T, Depuis.C); ServerPlayNetworking.registerGlobalReceiver(Depuis.T, (m, c) -> Evenements.recu(c.player(), lit(m.d))); }
    public static FriendlyByteBuf lit(byte[] d) { return new FriendlyByteBuf(Unpooled.wrappedBuffer(d)); }
    public static byte[] ecrit(int op, Consumer<FriendlyByteBuf> f) { FriendlyByteBuf b = new FriendlyByteBuf(Unpooled.buffer()); b.writeByte(op); f.accept(b); byte[] r = new byte[b.readableBytes()]; b.readBytes(r); b.release(); return r; }
    static void a(ServerPlayer p, int op, Consumer<FriendlyByteBuf> f) { if (p.connection != null && !(p instanceof net.fabricmc.fabric.api.entity.FakePlayer)) ServerPlayNetworking.send(p, new Vers(ecrit(op, f))); }
    static void autour(ServerLevel l, double x, double y, double z, double r, int op, Consumer<FriendlyByteBuf> f) { Vers m = null; for (ServerPlayer p : l.players()) if (p.distanceToSqr(x, y, z) < r * r) { if (m == null) m = new Vers(ecrit(op, f)); if (p.connection != null && !(p instanceof net.fabricmc.fabric.api.entity.FakePlayer)) ServerPlayNetworking.send(p, m); } }
    static Consumer<FriendlyByteBuf> props(int id, Props p, boolean tout) { return b -> { b.writeVarInt(id); int n = tout ? p.v.length : p.change.cardinality(); b.writeVarInt(n); if (tout) for (int i = 0; i < p.v.length; i++) { b.writeByte(i); b.writeFloat(p.v[i]); } else for (int i = p.change.nextSetBit(0); i >= 0; i = p.change.nextSetBit(i + 1)) { b.writeByte(i); b.writeFloat(p.v[i]); } }; }
    static void suivi(Entity e, Props p) { Vers m = new Vers(ecrit(PROPS, props(e.getId(), p, false))); for (ServerPlayer q : PlayerLookup.tracking(e)) ServerPlayNetworking.send(q, m); if (e instanceof ServerPlayer q && !(q instanceof net.fabricmc.fabric.api.entity.FakePlayer)) ServerPlayNetworking.send(q, m); p.change.clear(); }
}
