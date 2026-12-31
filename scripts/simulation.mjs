// Simulation multijoueur contre un serveur lancé : node scripts/simulation.mjs [url] (ANIMATEUR_CODE requis)
const base = process.argv[2] ?? "http://localhost:3123";
const code = process.env.ANIMATEUR_CODE;
let echecs = 0;
const verifie = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) echecs++; };
const post = async (chemin, corps, h = {}) => {
  const r = await fetch(base + chemin, { method: "POST", headers: { "content-type": "application/json", ...h }, body: JSON.stringify(corps) });
  return { status: r.status, body: await r.json() };
};
const anim = (action, extra = {}) => post("/api/animateur", { action, ...extra }, { "x-code": encodeURIComponent(code) }).then((r) => r.body);
const etat = (j) => fetch(`${base}/api/etat${j ? `?joueur=${j}` : ""}`).then((r) => r.json());

await anim("effacer");
const noms = ["Alice", "Bob", "Chloé", "David", "Éva"];
const joueurs = [];
for (const pseudo of noms) joueurs.push({ pseudo, ...(await post("/api/rejoindre", { pseudo })).body });
verifie(joueurs.every((j) => j.id), "5 joueurs rejoignent");
verifie((await post("/api/rejoindre", { pseudo: "alice" })).status === 409, "pseudo en double refusé (insensible à la casse)");
verifie((await etat()).nbJoueurs === 5, "salon : 5 joueurs");
verifie((await post("/api/animateur", { action: "lire" }, { "x-code": "mauvais" })).status === 401, "code animateur incorrect refusé");

// --- Choix du quiz par l'animateur (au salon uniquement) ---
const animStatut = (corps) => post("/api/animateur", corps, { "x-code": encodeURIComponent(code) });
const avant = await anim("lire");
const quizOk = avant.banques.filter((b) => b.nb > 0);
verifie(avant.banques.length >= 2 && avant.banque.nb > 0 && quizOk.length >= 1, `l'animateur voit ${avant.banques.length} quiz : ${avant.banques.map((b) => `${b.id} (${b.nb})`).join(", ")}`);
verifie((await animStatut({ action: "banque", id: "n-existe-pas" })).status === 400, "quiz inconnu refusé");
const vide = avant.banques.find((b) => b.nb === 0);
if (vide) verifie((await animStatut({ action: "banque", id: vide.id })).status === 400, `quiz vide (${vide.id}) refusé : « bientôt disponible »`);
const autre = quizOk.find((b) => b.id !== avant.banque.id);
if (autre) {
  const apresChoix = await anim("banque", { id: autre.id });
  verifie(apresChoix.banque.id === autre.id && apresChoix.jeu.total === autre.nb, `choix du quiz « ${autre.id} » : ${autre.nb} questions`);
  await anim("lancer", { total: 2 });
  const q1 = await anim("lire");
  verifie(q1.jeu.banque === autre.id && q1.question.total === 2 && q1.question.index === 0, "la partie démarre sur le quiz choisi, limitée à 2 questions");
  verifie((await animStatut({ action: "banque", id: avant.banque.id })).status === 409, "changer de quiz en cours de partie : refusé");
  await anim("rejouer");
  const rejoue = await anim("lire");
  verifie(rejoue.jeu.phase === "lobby" && rejoue.banque.id === autre.id, "rejouer garde le quiz choisi");
  const retour = await anim("banque", { id: avant.banque.id });
  verifie(retour.banque.id === avant.banque.id && retour.jeu.total === avant.banque.nb, "retour au premier quiz");
} else console.log("INFO un seul quiz non vide : test de changement de quiz ignoré");

await anim("lancer", { total: 3 });
let s = await etat(joueurs[0].id);
verifie(s.jeu.phase === "question" && s.question.index === 0, "question 1 lancée");
verifie(!("bonne" in s.question) && !JSON.stringify(s).includes("explication"), "bonne réponse absente de l'état public pendant la question");

const admin = await anim("lire");
const bonne = admin.question.bonne;
const faux = (bonne + 1) % admin.question.choix.length;
const ids = Object.fromEntries(joueurs.map((j) => [j.pseudo, j.id]));
await new Promise((r) => setTimeout(r, 2500)); // laisse du temps s'écouler : le bonus doit baisser
verifie((await post("/api/repondre", { joueur: ids.Alice, q: 0, choix: bonne })).status === 201, "Alice répond juste");
verifie((await post("/api/repondre", { joueur: ids.Alice, q: 0, choix: faux })).body.deja === true, "second envoi d'Alice ignoré");
await post("/api/repondre", { joueur: ids.Bob, q: 0, choix: faux });
await post("/api/repondre", { joueur: ids.Chloé, q: 0, choix: bonne });
verifie((await post("/api/repondre", { joueur: "inconnu", q: 0, choix: 0 })).status === 404, "joueur inconnu refusé");
verifie((await post("/api/repondre", { joueur: ids.David, q: 0, choix: 99 })).status === 400, "choix hors limites refusé");
verifie((await post("/api/repondre", { joueur: ids.David, q: 1, choix: 0 })).status === 409, "réponse à une autre question refusée");
verifie((await etat()).nbReponses === 3, "3 réponses comptées");

await anim("reveler");
s = await etat(ids.Alice);
verifie(s.jeu.phase === "reveal" && s.question.bonne === bonne, "révélation : bonne réponse visible");
verifie(s.moi.gain > 500 && s.moi.gain < 1000, `Alice : gain ${s.moi.gain} (500 + bonus de rapidité < 500 après ~2,5 s)`);
const b = await etat(ids.Bob), d = await etat(ids.David);
verifie(b.moi.gain === 0 && d.moi.gain === 0 && d.moi.choix === null, "mauvaise réponse et absence de réponse : 0 pt");
verifie(s.classement[0].points >= s.classement[1].points && s.moi.rang <= 2, "classement trié, Alice et Chloé en tête");
verifie(s.repartition.reduce((a, c) => a + c, 0) === 3, "répartition des réponses");
verifie((await post("/api/repondre", { joueur: ids.David, q: 0, choix: bonne })).status === 409, "réponse après révélation refusée");

await anim("suivant");
await post("/api/repondre", { joueur: ids.Alice, q: 1, choix: 0 });
await anim("reveler"); await anim("suivant");
await anim("reveler"); await anim("suivant");
s = await etat(ids.Alice);
verifie(s.jeu.phase === "podium" && s.classement.length === 5, "podium atteint après 3 questions");
await anim("retirer", { id: ids.Éva });
verifie((await etat()).nbJoueurs === 4, "joueur retiré par l'animateur");

// --- Photo de profil et bilan toutes les 5 questions ---
const jpeg = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9]).toString("base64");
await anim("effacer");
const avecPhoto = (await post("/api/rejoindre", { pseudo: "Photo", photo: jpeg })).body;
const sansPhoto = (await post("/api/rejoindre", { pseudo: "Sans" })).body;
verifie(avecPhoto.id && sansPhoto.id, "inscription avec et sans photo");
verifie((await post("/api/rejoindre", { pseudo: "Faux", photo: "data:image/png;base64,AAAA" })).status === 400, "photo non JPEG refusée");
verifie((await post("/api/rejoindre", { pseudo: "Gros", photo: "data:image/jpeg;base64," + "A".repeat(40000) })).status === 400, "photo trop lourde refusée");
verifie((await post("/api/rejoindre", { pseudo: "Faux2", photo: "data:image/jpeg;base64," + Buffer.from("pas un jpeg").toString("base64") })).status === 400, "fichier qui n'est pas un JPEG refusé");
const repris = await post("/api/rejoindre", { pseudo: "PHOTO", reprendre: true });
verifie(repris.status === 200 && repris.body.id === avecPhoto.id, "reprendre ma place : même identifiant, pseudo insensible à la casse");
verifie((await post("/api/rejoindre", { pseudo: "Inconnu", reprendre: true })).status === 404, "reprendre ma place avec un pseudo inconnu : 404");
verifie((await etat()).nbJoueurs === 2, "reprendre ma place ne crée pas de nouveau joueur");
const lobby = await etat();
verifie(lobby.joueurs.find((j) => j.pseudo === "Photo")?.photo === true && lobby.joueurs.find((j) => j.pseudo === "Sans")?.photo === false, "l'état indique qui a une photo");
const img = await fetch(`${base}/api/photo/${avecPhoto.id}`);
verifie(img.status === 200 && img.headers.get("content-type") === "image/jpeg" && (await img.arrayBuffer()).byteLength === 22, "la photo est servie en image/jpeg");
verifie((await fetch(`${base}/api/photo/${sansPhoto.id}`)).status === 404, "pas de photo : 404");
verifie(!JSON.stringify(lobby).includes("/9j/") && !JSON.stringify(lobby).includes("base64"), "l'état n'embarque jamais la photo");

await anim("lancer", { total: 7 });
for (let q = 0; q < 5; q++) {
  const a = await anim("lire");
  await post("/api/repondre", { joueur: avecPhoto.id, q, choix: a.question.bonne }); // toujours juste
  await post("/api/repondre", { joueur: sansPhoto.id, q, choix: q % 2 === 0 ? a.question.bonne : (a.question.bonne + 1) % a.question.choix.length }); // juste 1 fois sur 2
  await anim("reveler");
  if (q < 4) { verifie((await anim("suivant")).jeu.phase === "question", `question ${q + 2} après la question ${q + 1}`); }
}
s = await anim("suivant");
verifie(s.jeu.phase === "bilan" && s.jeu.q === 4, "bilan affiché après la 5e question");
const bilan = await etat(avecPhoto.id);
verifie(bilan.question === null && bilan.repartition === null, "pendant le bilan, aucune question ni bonne réponse");
const lignes = Object.fromEntries(bilan.classement.map((c) => [c.pseudo, c]));
verifie(lignes.Photo.bonnes === 5 && lignes.Sans.bonnes === 3, `bonnes réponses : Photo ${lignes.Photo.bonnes}/5, Sans ${lignes.Sans.bonnes}/5`);
verifie(bilan.moi.bonnes === 5 && bilan.moi.rang === 1, "le joueur voit ses bonnes réponses et son rang");
s = await anim("suivant");
verifie(s.jeu.phase === "question" && s.jeu.q === 5, "après le bilan : question 6");
await anim("reveler"); s = await anim("suivant");
await anim("reveler"); s = await anim("suivant");
verifie(s.jeu.phase === "podium", "pas de bilan après la dernière question : podium direct (7 questions)");

await anim("rejouer");
s = await etat(avecPhoto.id);
verifie(s.jeu.phase === "lobby" && s.moi?.points === 0 && s.moi?.bonnes === 0, "rejouer : retour au salon, joueurs conservés, scores à 0");

if (process.env.AUTO) {
  await anim("lancer", { total: 1, auto: true });
  await new Promise((r) => setTimeout(r, 21500));
  verifie((await etat()).jeu.phase === "reveal", "mode auto : révélation à la fin du chrono");
  await new Promise((r) => setTimeout(r, 8500));
  verifie((await etat()).jeu.phase === "podium", "mode auto : podium après la révélation");
}
await anim("effacer");
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est OK");
process.exit(echecs ? 1 : 0);
