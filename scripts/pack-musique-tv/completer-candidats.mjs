// Pour les questions sans vidéo intégrable, cherche d'autres sources (versions « Topic », archives TV, reprises d'époque).
// Ajoute les nouveaux identifiants à data/pack-videos-candidats.json ; teste ensuite avec : IDS=<liste> npm run pack:integration
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFileSync, writeFileSync } from "node:fs";
import { CATALOGUE } from "./catalogue.mjs";

const run = promisify(execFile);
const f = new URL("../../data/pack-videos-candidats.json", import.meta.url);
const candidats = JSON.parse(readFileSync(f, "utf8"));
const integ = JSON.parse(readFileSync(new URL("../../data/pack-integration.json", import.meta.url), "utf8"));
const norm = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const SUSPECT = /\b(cover|karaoke|karaok|instrumental|remix|reaction|parody|parodie|tribute|hommage|tutorial|8d|slowed|nightcore|reprise|medley|mashup|lyrics)\b/i;

// QUESTIONS="1.1,1.5" limite la recherche à ces questions (sinon : toutes celles sans vidéo intégrable)
const voulues = process.env.QUESTIONS ? process.env.QUESTIONS.split(",") : null;
const manquantes = candidats.filter((q) => (voulues ? voulues.includes(`${q.m}.${q.n}`) : !q.candidats.some((v) => integ[v.id] === "ok")));
const connus = new Set(Object.keys(integ));
const nouveaux = [];
async function cherche(req) {
  const { stdout } = await run("yt-dlp", ["--skip-download", "--no-warnings", "--flat-playlist", "--print", "%(id)s\t%(title)s\t%(channel)s\t%(duration)s", `ytsearch10:${req}`], { timeout: 60000, maxBuffer: 4e6 }).catch(() => ({ stdout: "" }));
  return stdout.split("\n").filter(Boolean).map((l) => { const [id, titre, chaine, duree] = l.split("\t"); return { id, titre, chaine, duree: Number(duree) || 0 }; });
}
let k = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (k < manquantes.length) {
    const q = manquantes[k++];
    const item = CATALOGUE.find((c) => c.m === q.m && c.n === q.n);
    const gen = item.type.startsWith("generique");
    const requetes = gen
      ? [`${item.titre} générique`, `${item.titre} générique original`, `${item.titre} theme intro`, `${item.titre} générique INA`]
      : [`${item.artiste} ${item.titre}`, `${item.artiste} ${item.titre} audio`, `${item.artiste} ${item.titre} Topic`, `${item.artiste} ${item.titre} live télé`, `${item.artiste} ${item.titre} Archive INA`, `${item.artiste} ${item.titre} live`, `${item.artiste} ${item.titre} concert`, `${item.artiste} ${item.titre} TV performance`, `${item.artiste} ${item.titre} clip`];
    const mots = item.recherche.mots.map(norm);
    const vus = new Set(); const garde = [];
    for (const r of requetes) for (const v of await cherche(r)) {
      if (!v.id || vus.has(v.id) || connus.has(v.id)) continue; vus.add(v.id);
      const t = norm(`${v.titre}`);
      const [dmin, dmax] = item.recherche.duree;
      if (v.duree < dmin || v.duree > dmax || SUSPECT.test(v.titre)) continue;
      if (mots.filter((m) => t.includes(m)).length < Math.min(2, mots.length)) continue;
      garde.push(v);
    }
    const ajout = garde.slice(0, voulues ? 10 : 7);
    q.candidats.push(...ajout.map((v) => ({ ...v, vues: 0, integrable: null, source: "complement" })));
    nouveaux.push(...ajout.map((v) => v.id));
    console.log(`${q.m}.${q.n} +${ajout.length} (${gen ? "générique" : item.artiste + " - " + item.titre})`);
  }
}));
writeFileSync(f, JSON.stringify(candidats, null, 2));
writeFileSync("/tmp/claude-1000/nouveaux-ids.txt", [...new Set(nouveaux)].join(","));
console.log(`\n${manquantes.length} questions complétées, ${new Set(nouveaux).size} nouvelles vidéos à tester`);
