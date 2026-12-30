// Les essais lancés à chaque envoi sur GitHub. Échec si un objet ne remplit pas sa fonction ou si un script plante.
import { spawnSync } from "node:child_process"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ici = path.dirname(fileURLToPath(import.meta.url)); let mal = 0;
for (const [l, t, ...r] of [["foA"], ["foB"], ["foC", "m", "1", "5"], ["foC", "a", "0", "4"], ["tete53"], ["prise51", "prise", "4", "1", "900"], ["retour55"], ["film55"], ["faction56"],["pays57"],["pays58"],["carte61"],["pays63"],["pays66"],["engins66"],["vehicules67"],["aventure67"],["machines68"],["engins71"],["explosifs63"],["ascenseur56"], ["langue54"]].flatMap((x) => x[0] === "langue54" ? [["fr_FR", ...x], ["en_US", ...x]] : [["fr", ...x], ["en", ...x]])) {
  const d = Date.now(), p = spawnSync(process.execPath, [path.join(ici, "lancer.mjs"), t, ...r], { env: { ...process.env, LANGUE: t === "langue54" ? "?" : l, LOCALE: l }, encoding: "utf8", maxBuffer: 1 << 28 }), s = p.stdout + p.stderr;
  const rate = s.split("\n").filter((l) => /^NON /.test(l) || /TypeError|ReferenceError|SyntaxError/.test(l)), perdu = t === "prise51" && !/gagné=true/.test(s), ok = p.status === 0 && !rate.length && !perdu; mal += ok ? 0 : 1;
  console.log(ok ? "réussi " : "ÉCHEC  ", [l, t, ...r].join(" ").padEnd(28), ((Date.now() - d) / 1000).toFixed(0) + " s", s.match(/BILAN \S+/)?.[0] ?? ""); if (!ok) console.log([...rate, ...s.split("\n").slice(-12)].join("\n").slice(0, 3000));
}
process.exit(mal ? 1 : 0);
