// Simulation du pack « Musique et télé 1982-2010 » : JOUEURS=4|6|8 ANIMATEUR_CODE=... node scripts/simulation-pack.mjs [url]
// Efface la partie en cours (comme simulation.mjs) : ne jamais la lancer pendant une vraie soirée.
const base = process.argv[2] ?? "http://localhost:3123";
const code = process.env.ANIMATEUR_CODE;
const N = Number(process.env.JOUEURS ?? 6);
let echecs = 0;
const verifie = (ok, msg) => { console.log(`${ok ? "OK  " : "FAIL"} ${msg}`); if (!ok) echecs++; };
const post = async (chemin, corps, h = {}) => { const r = await fetch(base + chemin, { method: "POST", headers: { "content-type": "application/json", ...h }, body: JSON.stringify(corps) }); return { status: r.status, body: await r.json() }; };
const anim = (action, extra = {}) => post("/api/animateur", { action, ...extra }, { "x-code": encodeURIComponent(code) });
const lire = () => anim("lire").then((r) => r.body);
const etat = (j, vue) => fetch(`${base}/api/etat?${new URLSearchParams({ ...(j ? { joueur: j } : {}), ...(vue ? { vue } : {}) })}`).then((r) => r.json());
const attends = (ms) => new Promise((r) => setTimeout(r, ms));

await anim("effacer");
const noms = ["Alice", "Bob", "Chloé", "David", "Éva", "Farid", "Gaëlle", "Hugo"].slice(0, N);
const joueurs = [];
for (const pseudo of noms) joueurs.push({ pseudo, ...(await post("/api/rejoindre", { pseudo })).body });
verifie(joueurs.every((j) => j.id) && (await etat()).nbJoueurs === N, `${N} joueurs rejoignent`);

const avant = await lire();
const quiz = avant.banques.find((b) => b.id === "annees-80-2010");
verifie(quiz && quiz.nb === 60, `le quiz musique et télé propose 60 questions (trouvé : ${quiz?.nb})`);
await anim("banque", { id: "annees-80-2010" });
verifie((await lire()).banque.extraits === true, "le quiz est signalé « avec extraits » (bouton son sur l'écran)");
await anim("lancer", { total: 60, auto: false });

// Chaque question : on lit la vue admin pour connaître la bonne réponse, puis tout le monde répond en même temps.
let secoursFait = false, vuMediaPublic = false, bilans = [], mediaEcranManquant = 0, nbMedia = 0, nbTexte = 0;
for (let i = 0; i < 60; i++) {
  const a = await lire();
  verifie(a.jeu.phase === "question" && a.question.index === i, `question ${i + 1} ouverte`) ;
  const pub = await etat(joueurs[0].id);
  const ecr = await etat(undefined, "ecran");
  if (JSON.stringify(pub).includes("videoId")) vuMediaPublic = true;
  if (a.question.media) { nbMedia++; if (!ecr.question.media) mediaEcranManquant++; if (!pub.question.extrait) mediaEcranManquant++; } else nbTexte++;

  if (i === 1) {
    // --- Pause : chrono figé, réponses refusées, reprise sans perte de temps ---
    const t0 = (await lire()).jeu.debut;
    await anim("pause");
    const p = await lire();
    verifie(p.jeu.pause > 0 && p.fin === null, "pause : chrono figé (fin = null)");
    verifie((await post("/api/repondre", { joueur: joueurs[0].id, q: i, choix: a.question.bonne })).status === 409, "pause : réponse refusée");
    await attends(1500);
    await anim("reprise");
    const r = await lire();
    verifie(r.jeu.pause === 0 && r.jeu.debut >= t0 + 1400, `reprise : le début du tour est décalé de la durée de la pause (+${r.jeu.debut - t0} ms)`);
  }
  if (i === 2) {
    // --- Replay : le compteur change, le chrono et la question ne bougent pas ---
    const e0 = (await lire()).jeu;
    await anim("replay");
    const e1 = (await lire()).jeu;
    verifie(a.question.media ? e1.essai === e0.essai + 1 && e1.debut === e0.debut : e1.essai === e0.essai, "replay : compteur +1, chrono inchangé (ignoré si pas d'extrait)");
  }
  if (!secoursFait && i >= 3 && a.question.media) {
    secoursFait = true;
    // --- Extrait en panne : question de secours, réponses déjà données effacées, chrono relancé ---
    await post("/api/repondre", { joueur: joueurs[0].id, q: i, choix: a.question.bonne });
    verifie((await etat()).nbReponses === 1, "avant secours : 1 réponse");
    const rs = await anim("secours");
    const s = rs.body;
    verifie(rs.status === 200 && s.jeu.secours === true && s.question.secours === true, "secours : la question de secours remplace l'extrait");
    verifie(s.question.texte !== a.question.texte && s.nbReponses === 0, "secours : nouveau texte, anciennes réponses effacées");
    verifie(!(await etat(undefined, "ecran")).question.media, "secours : plus d'extrait sur l'écran");
    a.question = s.question;
  }

  // Réponses simultanées de tous les joueurs ; les deux premiers ont toujours juste.
  const resultats = await Promise.all(joueurs.map((j, k) => post("/api/repondre", { joueur: j.id, q: i, choix: k < 2 || (i + k) % 3 === 0 ? a.question.bonne : (a.question.bonne + 1) % a.question.choix.length })));
  const dejaRepondu = i === 3 ? 1 : 0; // Alice a déjà répondu avant le test du secours... mais sa réponse a été effacée
  void dejaRepondu;
  if (i < 2 || i === 3 || i === 4) verifie(resultats.every((r) => r.status === 201), `${N} réponses simultanées acceptées (question ${i + 1})`);
  if (i === 4) verifie((await etat()).nbReponses === N, `compteur de réponses en direct = ${N}`);

  await anim("reveler");
  const rev = await lire();
  if (i === 0) verifie(rev.classement[0].points > 500, `les premiers marquent plus de 500 points (${rev.classement[0].points})`);
  if (i === 5) {
    // --- Reconnexion : un joueur revient avec un autre appareil et retrouve sa place ---
    const re = await post("/api/rejoindre", { pseudo: noms[1].toLowerCase(), reprendre: true });
    verifie(re.body.id === joueurs[1].id, "reconnexion : « reprendre ma place » rend le même identifiant");
  }
  await anim("suivant");
  const apres = await lire();
  if (apres.jeu.phase === "bilan") {
    bilans.push({ apresQuestion: i + 1, titre: apres.titreBilan });
    await anim("suivant");
  }
}
const fin = await lire();
verifie(fin.jeu.phase === "podium", "podium atteint après 60 questions");
verifie(!vuMediaPublic, "aucun identifiant vidéo dans l'API publique");
verifie(mediaEcranManquant === 0 && nbMedia + nbTexte === 60 && nbMedia >= 30, `${nbMedia} extraits visibles de l'écran (signalés « extrait » aux téléphones) et ${nbTexte} questions texte`);
verifie(secoursFait, "la bascule vers la question de secours a été testée sur un vrai extrait");
verifie(bilans.length === 5 && bilans.map((b) => b.apresQuestion).join() === "10,20,30,40,50", `5 classements de manche après les questions ${bilans.map((b) => b.apresQuestion).join(", ")}`);
verifie(bilans.every((b) => b.titre), `titres de manche : ${bilans.map((b) => b.titre).join(" | ")}`);
verifie(fin.classement.length === Math.min(10, N) && fin.classement[0].rang === 1, "classement final cohérent");
const sommeEgale = fin.tous.every((j, k, t) => k === 0 || t[k - 1].points >= j.points);
verifie(sommeEgale, "classement final trié par points");
await anim("effacer");
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est OK");
process.exit(echecs ? 1 : 0);
