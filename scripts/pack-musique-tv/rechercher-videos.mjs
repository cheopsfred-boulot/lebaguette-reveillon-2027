// Cherche de vraies vidéos YouTube pour chaque question du catalogue (métadonnées seulement, rien n'est téléchargé).
// 1) yt-dlp --flat-playlist ytsearchN:<requête>   2) filtre titre + durée   3) oEmbed : la vidéo existe et l'intégration est autorisée.
// Sortie : data/pack-videos-candidats.json (jusqu'à 3 candidats vérifiés par question). Aucun identifiant n'est inventé.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFileSync, mkdirSync } from "node:fs";
import { CATALOGUE } from "./catalogue.mjs";

const run = promisify(execFile);
const norm = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9' -]/g, " ");
const SUSPECT = /\b(cover|karaoke|karaok|instrumental|remix|reaction|reaction|parody|parodie|lyrics|paroles|piano|guitar tutorial|tutorial|8d|slowed|nightcore|live at|en concert|reprise)\b/i;
const OFFICIEL = /(vevo|official|officiel|ina|topic|records|music|universal|sony|warner|emi|tf1|france t|m6|canal)/i;

async function cherche(requete) {
  const { stdout } = await run("yt-dlp", ["--skip-download", "--no-warnings", "--flat-playlist", "--print", "%(id)s\t%(title)s\t%(channel)s\t%(duration)s\t%(view_count)s", `ytsearch10:${requete}`], { timeout: 60000, maxBuffer: 4e6 }).catch(() => ({ stdout: "" }));
  return stdout.split("\n").filter(Boolean).map((l) => { const [id, titre, chaine, duree, vues] = l.split("\t"); return { id, titre, chaine, duree: Number(duree) || 0, vues: Number(vues) || 0 }; });
}

async function oembed(id) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`, { signal: AbortSignal.timeout(15000) });
    if (r.status === 200) { const j = await r.json(); return { ok: true, titre: j.title, auteur: j.author_name }; }
    return { ok: false, statut: r.status };
  } catch (e) { return { ok: false, statut: "reseau" }; }
}

async function traite(item) {
  const r = item.recherche;
  const brut = await cherche(r.q);
  const mots = r.mots.map(norm);
  let candidats = brut.filter((v) => v.id && v.duree >= r.duree[0] && v.duree <= r.duree[1] && mots.some((m) => norm(`${v.titre} ${v.chaine}`).includes(m)) && mots.filter((m) => norm(v.titre).includes(m)).length >= Math.min(2, mots.length));
  candidats = candidats.filter((v) => !SUSPECT.test(v.titre));
  candidats.sort((a, b) => Number(OFFICIEL.test(b.chaine)) - Number(OFFICIEL.test(a.chaine)) || b.vues - a.vues);
  const verifies = [];
  for (const v of candidats.slice(0, 6)) {
    const o = await oembed(v.id);
    if (o.ok) verifies.push({ id: v.id, titre: v.titre, chaine: v.chaine, duree: v.duree, vues: v.vues, integrable: true });
    if (verifies.length >= 3) break;
  }
  return { m: item.m, n: item.n, requete: r.q, vus: brut.length, candidats: verifies };
}

const file = CATALOGUE.filter((i) => i.recherche);
const sortie = [];
let k = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (k < file.length) {
    const item = file[k++];
    const res = await traite(item);
    sortie.push(res);
    console.log(`${res.m}.${res.n} ${res.candidats.length ? "OK " + res.candidats[0].id + " | " + res.candidats[0].titre.slice(0, 60) : "AUCUN"}`);
  }
}));
sortie.sort((a, b) => a.m - b.m || a.n - b.n);
mkdirSync(new URL("../../data/", import.meta.url), { recursive: true });
writeFileSync(new URL("../../data/pack-videos-candidats.json", import.meta.url), JSON.stringify(sortie, null, 2));
console.log(`\n${sortie.filter((s) => s.candidats.length).length}/${sortie.length} questions avec au moins une vidéo vérifiée`);
