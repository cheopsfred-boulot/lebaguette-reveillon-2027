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

await anim("rejouer");
s = await etat(ids.Alice);
verifie(s.jeu.phase === "lobby" && s.moi?.points === 0, "rejouer : retour au salon, joueurs conservés, scores à 0");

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
