#!/usr/bin/env node
// Lance un essai du mod dans un faux serveur Bedrock, sans Minecraft.
//   node simulateur/lancer.mjs foA            un essai
//   node simulateur/lancer.mjs prise51 prise 4 1 900   avec ses réglages
// Les scripts sont ceux de pack/Arsenal_BP/scripts. Trois fichiers de données viennent du dépôt public Mojang/bedrock-samples.
import fs from "node:fs"; import path from "node:path"; import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const ici = path.dirname(fileURLToPath(import.meta.url)), racine = path.dirname(ici), essais = path.join(ici, "essais"), reference = path.join(ici, "reference");
const [nom, ...reglages] = process.argv.slice(2);
if (!nom) { console.log("Essais disponibles :", fs.readdirSync(essais).filter((f) => f.endsWith(".mjs")).map((f) => f.slice(0, -4)).join(" ")); process.exit(0); }
const SOURCE = "https://raw.githubusercontent.com/Mojang/bedrock-samples/main/";
const donnees = { "mojang-blocks.json": "metadata/vanilladata_modules/mojang-blocks.json", "mojang-items.json": "metadata/vanilladata_modules/mojang-items.json", "sound_definitions.json": "resource_pack/sounds/sound_definitions.json" };
fs.mkdirSync(reference, { recursive: true });
for (const [f, u] of Object.entries(donnees)) {
  const la = path.join(reference, f); if (fs.existsSync(la)) continue;
  let r; for (let k = 0; k < 6; k++) { r = await fetch(SOURCE + u).catch((e) => ({ ok: false, status: e.message })); if (r.ok) break; await new Promise((f) => setTimeout(f, 2000 * (k + 1))); } // le site répond parfois 503 pendant quelques secondes
  if (!r.ok) { console.error(`Impossible de télécharger ${u} (${r.status})`); process.exit(2); }
  fs.writeFileSync(la, Buffer.from(await r.arrayBuffer()));
}
// les scripts, avec un mouchard sur les erreurs avalées
const src = path.join(essais, "src"); fs.rmSync(src, { recursive: true, force: true }); fs.mkdirSync(src, { recursive: true }); fs.writeFileSync(path.join(src, "package.json"), '{"type":"module"}');
const scripts = path.join(racine, process.env.PACK ?? "pack", "Arsenal_BP", "scripts");
for (const f of fs.readdirSync(scripts)) if (f.endsWith(".js")) fs.writeFileSync(path.join(src, f), fs.readFileSync(path.join(scripts, f), "utf8").replaceAll("catch {", "catch (E__) { globalThis.ERR?.(E__);"));
fs.cpSync(path.join(ici, "faux-minecraft"), path.join(essais, "node_modules", "@minecraft"), { recursive: true });
const r = spawnSync(process.execPath, [path.join(essais, nom.replace(/\.mjs$/, "") + ".mjs"), ...reglages], { stdio: "inherit", cwd: essais, env: { ...process.env, OUT: process.env.OUT ?? path.join(racine, "pack"), REF: reference } });
process.exit(r.status ?? 1);
