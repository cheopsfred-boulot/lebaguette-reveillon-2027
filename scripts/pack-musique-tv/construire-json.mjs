// Construit data/reveillon-2027.json à partir du catalogue + des vidéos choisies.
// - Chaque identifiant vidéo vient d'une recherche YouTube réelle (jamais inventé) et est revérifié ici par oEmbed.
// - Durées : issues de la recherche YouTube (yt-dlp --flat-playlist). L'extraction complète (zone estimée) est bloquée par YouTube sans connexion : on ne l'utilise pas.
// - Début d'extrait : 45 s pour une chanson (zone du premier refrain, à confirmer à l'oreille), 0 pour un générique.
// - Les plages ne sont PAS écoutées : statut « plage-estimee » tant qu'un humain ne les a pas validées.
const DUREES_SUPPL = { mGeIKt4n1F8: 217, vkiyW0vqat8: 613, "68ugkg9RePc": 220 }; // trouvées par recherche ciblée (hors candidats.json)
const DUREES = Object.fromEntries(JSON.parse(readFileSync(new URL("../../data/pack-videos-candidats.json", import.meta.url), "utf8")).flatMap((q) => q.candidats.map((c) => [c.id, c.duree])).concat(Object.entries(DUREES_SUPPL)));
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";
import { CATALOGUE, MANCHES } from "./catalogue.mjs";

const run = promisify(execFile);
// "m.n": identifiant vidéo retenu parmi les candidats (data/pack-videos-candidats.json) dont l'intégration a été testée « ok » dans un vrai lecteur (data/pack-integration.json).
// null = aucune vidéo lisible trouvée : la question de secours devient la question jouée (texte seul).
const CHOIX = {
  "1.1": null, "1.2": "VNemDFJqu9s", "1.3": "VDe-i6l4-NU", "1.4": null, "1.5": null, "1.6": "djV11Xbc914", "1.7": null, "1.8": null, "1.9": "1zWlnzFXcKY", "1.10": "5RaxWDDo8As",
  "2.1": null, "2.2": null, "2.3": "jBZUq-_e7SM", "2.4": null, "2.5": "-E2g8Bekonc", "2.6": "DZyuQnH4hqM", "2.7": "zE-1ZMAJCBs", "2.8": null, "2.9": "VVB6FI8QTFg", "2.10": "68ugkg9RePc",
  "3.1": null, "3.2": "tfYHXJlbCS4", "3.3": "2Ndra-1Pwug", "3.4": null, "3.5": null, "3.6": "o_fHjgjvT1Q", "3.7": "ecB8n37QN4g", "3.8": null, "3.9": "JCddJ4msdb4", "3.10": "ZgSHnszghxw",
  "4.1": "d8IcmtNolXI", "4.2": "35xM48FAW3w", "4.3": "xIaXl7SqkBw", "4.4": "jNQKHzXP14Y", "4.5": "_-tUoCjOjk4", "4.6": "d59B_7Vunck", "4.7": "NkixXpLinMw", "4.8": "OHuuZfVvbIg", "4.9": "uEobMNGI2pU", "4.10": "qRG6dOYN9sA",
  "5.1": "KUBnnrvTC2o", "5.2": "234a0963oVw", "5.3": "0x7X4BqvBC4", "5.4": "4wVZp158lDY", "5.5": "jfVBrpIhH60", "5.6": "7dtDD3D4A7E", "5.7": "bUid0DTU9_Y", "5.8": "5qImKhY_9zo", "5.9": "bSpTq65qMwk", "5.10": "37koP5HRnMo",
};
const LONGUEUR_EXTRAIT = { chanson: 15, generique: 14 };
const LETTRES = ["a", "b", "c", "d"];

const INTEGRATION = JSON.parse(readFileSync(new URL("../../data/pack-integration.json", import.meta.url), "utf8"));
const INFOS = Object.fromEntries(JSON.parse(readFileSync(new URL("../../data/pack-videos-candidats.json", import.meta.url), "utf8")).flatMap((q) => q.candidats.map((c) => [c.id, c])));
const verifier = (id) => (INTEGRATION[id] === "ok" ? { ok: true, titre: INFOS[id]?.titre ?? "", auteur: INFOS[id]?.chaine ?? "" } : { ok: false, statut: INTEGRATION[id] ?? "non testé" });

function debutChanson(duree) {
  const L = LONGUEUR_EXTRAIT.chanson;
  return { debut: Math.min(45, Math.max(0, duree - L - 10)), source: "defaut-45s" };
}

const items = CATALOGUE.map((c) => ({ ...c, cle: `${c.m}.${c.n}` }));
const media = items.filter((i) => i.recherche);
const meta = new Map(); let k = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (k < media.length) { const i = media[k++]; const id = CHOIX[i.cle]; if (!id) { meta.set(i.cle, { erreur: "aucune video lisible" }); continue; } meta.set(i.cle, { id, o: verifier(id), duree: DUREES[id] ?? 0 }); } }));

const questions = items.map((i) => {
  const base = {
    id: `rm-${i.m}-${String(i.n).padStart(2, "0")}`,
    manche: i.m, categorie: i.categorie, annee: i.annee, difficulte: i.difficulte, type: i.type, intitule: i.intitule,
    reponses: i.reponses.map((t, x) => ({ id: LETTRES[x], texte: t })), bonne: LETTRES[i.bonne], explication: i.explication, artiste: i.artiste, titre: i.titre,
    dureeReponse: 20,
  };
  if (!i.recherche) return { ...base, urlYoutube: null, videoId: null, debut: null, fin: null, statutVerification: "texte-seul", questionSecours: null };
  const m = meta.get(i.cle);
  const secours = { intitule: i.secours.intitule, reponses: i.secours.reponses.map((t, x) => ({ id: LETTRES[x], texte: t })), bonne: LETTRES[i.secours.bonne] };
  if (!m || !m.o?.ok) return { ...base, type: "culture-secours", intitule: secours.intitule, reponses: secours.reponses, bonne: secours.bonne, urlYoutube: null, videoId: null, debut: null, fin: null, statutVerification: "texte-sans-video-integrable", questionSecours: null, note: CHOIX[i.cle] ? `vidéo ${CHOIX[i.cle]} non intégrable (${m?.o?.statut ?? "?"})` : "aucune vidéo intégrable trouvée : question textuelle jouée à la place" };
  const gen = i.type.startsWith("generique");
  let debut, source;
  if (gen) { debut = 0; source = "debut-du-generique"; } else ({ debut, source } = debutChanson(m.duree));
  const longueur = Math.min(LONGUEUR_EXTRAIT[gen ? "generique" : "chanson"], Math.max(10, m.duree - debut));
  return { ...base, urlYoutube: `https://www.youtube.com/watch?v=${m.id}`, videoId: m.id, titreVideo: m.o.titre, chaine: m.o.auteur, dureeVideo: m.duree, debut, fin: debut + longueur, sourceDebut: source, statutVerification: "integration-testee-plage-estimee", questionSecours: secours };
});

const sortie = { version: 1, titre: "Réveillon 2027 : musique et télé 1982-2010", genere: new Date().toISOString().slice(0, 10), manches: MANCHES, notes: ["Les identifiants vidéo proviennent de recherches YouTube réelles. L'intégration de chacun a été testée dans un vrai lecteur (Chrome sans fenêtre, scripts/pack-musique-tv/tester-integration.mjs) : seules les vidéos « ok » sont utilisées. Certaines sont des versions live ou des archives, pas l'enregistrement d'origine.", "Les plages debut/fin n'ont pas été écoutées : « plage-estimee » = 45 s pour une chanson, début du générique pour un générique : à confirmer à l'oreille.", "Chaque extrait a une question de secours textuelle (questionSecours)."], questions };
writeFileSync(new URL("../../data/reveillon-2027.json", import.meta.url), JSON.stringify(sortie, null, 2) + "\n");
const nb = (f) => questions.filter(f).length;
const aVerifier = questions.filter((q) => q.videoId && INTEGRATION[q.videoId] !== "ok");
if (aVerifier.length) { console.error("vidéo non testée ok :", aVerifier.map((q) => q.id).join(", ")); process.exit(1); }
console.log(`questions: ${questions.length} | avec vidéo lisible: ${nb((q) => q.videoId)} | texte faute de vidéo: ${nb((q) => q.statutVerification === "texte-sans-video-integrable")} | texte prévu: ${nb((q) => q.statutVerification === "texte-seul")}`);
console.log(`chansons (début 45 s): ${nb((q) => q.sourceDebut === "defaut-45s")} | génériques (début 0): ${nb((q) => q.sourceDebut === "debut-du-generique")}`);
const sansDuree = questions.filter((q) => q.videoId && !q.dureeVideo);
console.log(sansDuree.length ? "durée inconnue: " + sansDuree.map((q) => q.id).join(", ") : "toutes les durées sont connues");
for (const q of questions.filter((q) => q.videoId && (q.fin <= q.debut || q.fin > q.dureeVideo))) console.log("  plage incohérente:", q.id, q.debut, q.fin, q.dureeVideo);

// ---- Source TypeScript du quiz (lib/banques/annees-80-2010.ts), générée depuis le JSON : le JSON reste la référence réutilisable.
const lettre = (rep, id) => rep.findIndex((r) => r.id === id);
const lignes = questions.map((q) => {
  const o = { id: q.id, cat: q.categorie, texte: q.intitule, choix: q.reponses.map((r) => r.texte), bonne: lettre(q.reponses, q.bonne), explication: q.explication, duree: q.dureeReponse, manche: q.manche };
  if (q.videoId) o.media = { videoId: q.videoId, debut: q.debut, fin: q.fin };
  if (q.questionSecours) o.secours = { texte: q.questionSecours.intitule, choix: q.questionSecours.reponses.map((r) => r.texte), bonne: lettre(q.questionSecours.reponses, q.questionSecours.bonne), explication: q.explication };
  return "  " + JSON.stringify(o) + ",";
});
writeFileSync(new URL("../../lib/banques/annees-80-2010.ts", import.meta.url), `// GÉNÉRÉ par scripts/pack-musique-tv/construire-json.mjs à partir de data/reveillon-2027.json. Ne pas modifier à la main :\n// corrige plutôt le catalogue ou le JSON, puis relance \`npm run pack:construire\`.\nimport type { Question } from "../types";\n\nexport const QUESTIONS_ANNEES_80_2010: Question[] = [\n${lignes.join("\n")}\n];\n`);
console.log("lib/banques/annees-80-2010.ts écrit :", questions.length, "questions");
