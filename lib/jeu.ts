import { JEU, LIMITES } from "./config";
import { BANQUES, questionJouee, questionsDe, trouverBanque } from "./questions";
import { points } from "./score";
import { lire, repondre, transition } from "./store";
import type { Brut, Classement, Instantane, Jeu } from "./types";

const dureeMs = (j: Pick<Jeu, "banque">, q: number) => (questionsDe(j.banque)[q]?.duree ?? JEU.dureeQuestion) * 1000;

/** Étape qui suit la révélation (ou le bilan) : bilan toutes les N questions, question suivante, ou podium. */
export function apres(j: Jeu, now: number): Jeu {
  const n = j.q + 1;
  const frais = { debut: now, pause: 0 };
  if (j.phase === "reveal") {
    if (n >= j.total) return { ...j, ...frais, phase: "podium" };
    if (n % (trouverBanque(j.banque).bilanTousLes ?? JEU.bilanTousLes) === 0) return { ...j, ...frais, phase: "bilan" };
  }
  return { ...j, ...frais, phase: "question", q: n, secours: false };
}

/** Étape suivante en mode automatique, ou null si rien à faire. */
function suivant(j: Jeu, now: number): Jeu | null {
  if (!j.auto || j.pause) return null; // en pause, plus rien n'avance
  if (j.phase === "question" && now >= j.debut + dureeMs(j, j.q)) return { ...j, phase: "reveal", debut: now, pause: 0 };
  if (j.phase === "reveal" && now >= j.debut + JEU.dureeRevelation * 1000) return apres(j, now);
  if (j.phase === "bilan" && now >= j.debut + JEU.dureeBilan * 1000) return apres(j, now);
  return null;
}

const classer = (scores: Brut["scores"]): Classement[] => {
  const tri = [...scores].sort((a, b) => b.points - a.points || a.pseudo.localeCompare(b.pseudo, "fr"));
  return tri.map((s, i) => ({ ...s, rang: i > 0 && tri[i - 1].points === s.points ? 0 : i + 1 })).reduce<Classement[]>((acc, s) => {
    acc.push({ ...s, rang: s.rang || acc[acc.length - 1].rang });
    return acc;
  }, []);
};

/** Vue publique de l'état. `bonne` n'en sort qu'à la révélation (ou pour l'animateur). */
/** `ecran` : vue de la télévision, la seule à recevoir l'extrait vidéo (son identifiant trahirait la réponse). */
export async function instantane(joueur?: string, admin = false, ecran = false): Promise<Instantane> {
  let brut = await lire(joueur);
  const now = Date.now();
  const prochain = suivant(brut.jeu, now);
  if (prochain) {
    await transition(brut.jeu, prochain); // si une autre requête a déjà avancé, on relit simplement
    brut = await lire(joueur);
  }
  const { jeu } = brut;
  const liste = questionsDe(jeu.banque);
  const brute = liste[jeu.q];
  const q = questionJouee(brute, jeu.secours);
  const enCours = jeu.phase === "question" || jeu.phase === "reveal";
  const revele = jeu.phase === "reveal" || jeu.phase === "podium";
  const tous = classer(brut.scores);
  const lui = joueur ? tous.find((s) => s.id === joueur) : undefined;
  const nbReponses = Object.values(brut.repartition).reduce((a, b) => a + b, 0);

  return {
    jeu,
    maintenant: now,
    fin:
      jeu.pause
        ? null // chrono figé pendant la pause
        : jeu.phase === "question"
        ? jeu.debut + dureeMs(jeu, jeu.q)
        : jeu.auto && jeu.phase === "reveal"
          ? jeu.debut + JEU.dureeRevelation * 1000
          : jeu.auto && jeu.phase === "bilan"
            ? jeu.debut + JEU.dureeBilan * 1000
            : null,
    question:
      enCours && q
        ? {
            index: jeu.q,
            total: jeu.total,
            cat: q.cat,
            texte: q.texte,
            choix: q.choix,
            ...(revele || admin ? { bonne: q.bonne, explication: q.explication } : {}),
            ...((ecran || admin) && q.media ? { media: q.media } : {}),
            ...(jeu.secours && brute?.secours ? { secours: true } : {}),
            ...(q.media ? { extrait: true } : {}),
          }
        : null,
    titreBilan: jeu.phase === "bilan" && brute?.manche ? brute.cat : null,
    banque: { id: trouverBanque(jeu.banque).id, titre: trouverBanque(jeu.banque).titre, nb: liste.length, extraits: liste.some((x) => x.media), bilanTousLes: trouverBanque(jeu.banque).bilanTousLes ?? JEU.bilanTousLes },
    banques: BANQUES.map((b) => ({ id: b.id, titre: b.titre, description: b.description, nb: b.questions.length })),
    nbJoueurs: brut.scores.length,
    joueurs:
      jeu.phase === "lobby"
        ? brut.scores.map((s) => ({ id: s.id, pseudo: s.pseudo, photo: s.photo })).sort((a, b) => a.pseudo.localeCompare(b.pseudo, "fr")).slice(0, 80)
        : [],
    nbReponses,
    repartition: revele && q ? q.choix.map((_, i) => brut.repartition[i] ?? 0) : null,
    classement: tous.slice(0, 10),
    moi: lui
      ? {
          id: lui.id,
          pseudo: lui.pseudo,
          photo: lui.photo,
          points: lui.points,
          bonnes: lui.bonnes,
          rang: lui.rang,
          choix: brut.moi?.choix ?? null,
          gain: revele ? (brut.moi?.points ?? 0) : null,
        }
      : null,
    ...(admin ? { tous } : {}),
  };
}

export type ResultatReponse = "ok" | "deja" | "inconnu" | "ferme" | "invalide";

/** Valide et enregistre une réponse. Le score est calculé ici, avec l'heure du serveur. */
export async function enregistrerReponse(joueur: string, q: number, choix: number): Promise<ResultatReponse> {
  const { jeu } = await lire();
  const question = questionJouee(questionsDe(jeu.banque)[q], jeu.secours);
  if (!question || !Number.isInteger(choix) || choix < 0 || choix >= question.choix.length) return "invalide";
  const now = Date.now();
  if (jeu.phase !== "question" || jeu.pause || jeu.q !== q || now > jeu.debut + dureeMs(jeu, q) + JEU.graceMs) return "ferme";
  const restant = jeu.debut + dureeMs(jeu, q) - now;
  return repondre(joueur, q, choix, points(choix === question.bonne, restant, dureeMs(jeu, q)));
}

export { LIMITES };
