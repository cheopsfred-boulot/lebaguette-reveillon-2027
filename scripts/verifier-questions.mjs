// Vérifie le format de toutes les banques de questions : npm run verifier
// Copie lib/**/*.ts sans les types (Node 24) dans un dossier temporaire, puis exécute valider().
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const racine = new URL("../lib/", import.meta.url).pathname;
const sortie = mkdtempSync(join(tmpdir(), "verif-questions-"));
const parcourir = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? parcourir(join(d, e.name)) : e.name.endsWith(".ts") ? [join(d, e.name)] : []));
for (const f of parcourir(racine)) {
  const code = stripTypeScriptTypes(readFileSync(f, "utf8"), { mode: "strip" }).replace(/(from\s+")(\.[^"]+)(")/g, "$1$2.mjs$3");
  const cible = join(sortie, relative(racine, f).replace(/\.ts$/, ".mjs"));
  mkdirSync(dirname(cible), { recursive: true });
  writeFileSync(cible, code);
}
const { BANQUES, valider } = await import(pathToFileURL(join(sortie, "questions.mjs")).href);
let problemes = 0;
for (const b of BANQUES) {
  const e = valider(b);
  problemes += e.length;
  const compte = {};
  for (const q of b.questions) compte[q.cat] = (compte[q.cat] ?? 0) + 1;
  console.log(`${e.length ? "ERREUR" : "OK    "} ${b.id} : ${b.questions.length} questions${b.questions.length === 0 ? " (vide : « bientôt disponible »)" : ""}`);
  for (const [c, n] of Object.entries(compte)) console.log(`         ${String(n).padStart(3)}  ${c}`);
  for (const m of e) console.log(`   - ${m}`);
}
rmSync(sortie, { recursive: true, force: true });
console.log(problemes ? `\n${problemes} problème(s) à corriger` : "\nTous les quiz sont valides");
process.exit(problemes ? 1 : 0);
