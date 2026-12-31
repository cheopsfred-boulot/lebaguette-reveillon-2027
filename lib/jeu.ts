import { JEU, LIMITES } from "./config";
import { QUESTIONS } from "./questions";
import { points } from "./score";
import { lire, repondre, transition } from "./store";
import type { Brut, Classement, Instantane, Jeu } from "./types";

const dureeMs = (q: number) => (QUESTIONS[q]?.duree ?? JEU.dureeQuestion) * 1000;

/** Étape suivante en mode automatique, ou null si rien à faire. */
function suivant(j: Jeu, now: number): Jeu | null {
  if (!j.auto) return null;
  if (j.phase === "question" && now >= j.debut + dureeMs(j.q)) return { ...j, phase: "reveal", debut: now };
  if (j.phase === "reveal" && now >= j.debut + JEU.dureeRevelation * 1000)
    return j.q + 1 < j.total ? { ...j, phase: "question", q: j.q + 1, debut: now } : { ...j, phase: "podium", debut: now };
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
export async function instantane(joueur?: string, admin = false): Promise<Instantane> {
  let brut = await lire(joueur);
  const now = Date.now();
  const prochain = suivant(brut.jeu, now);
  if (prochain) {
    await transition(brut.jeu, prochain); // si une autre requête a déjà avancé, on relit simplement
    brut = await lire(joueur);
  }
  const { jeu } = brut;
  const q = QUESTIONS[jeu.q];
  const enCours = jeu.phase === "question" || jeu.phase === "reveal";
  const revele = jeu.phase === "reveal" || jeu.phase === "podium";
  const tous = classer(brut.scores);
  const lui = joueur ? tous.find((s) => s.id === joueur) : undefined;
  const nbReponses = Object.values(brut.repartition).reduce((a, b) => a + b, 0);

  return {
    jeu,
    maintenant: now,
    fin: jeu.phase === "question" ? jeu.debut + dureeMs(jeu.q) : jeu.phase === "reveal" && jeu.auto ? jeu.debut + JEU.dureeRevelation * 1000 : null,
    question:
      enCours && q
        ? {
            index: jeu.q,
            total: jeu.total,
            cat: q.cat,
            texte: q.texte,
            choix: q.choix,
            ...(revele || admin ? { bonne: q.bonne, explication: q.explication } : {}),
          }
        : null,
    nbBanque: QUESTIONS.length,
    nbJoueurs: brut.scores.length,
    joueurs: jeu.phase === "lobby" ? brut.scores.map((s) => s.pseudo).sort((a, b) => a.localeCompare(b, "fr")).slice(0, 80) : [],
    nbReponses,
    repartition: revele && q ? q.choix.map((_, i) => brut.repartition[i] ?? 0) : null,
    classement: tous.slice(0, 10),
    moi: lui
      ? {
          id: lui.id,
          pseudo: lui.pseudo,
          points: lui.points,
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
  const question = QUESTIONS[q];
  if (!question || !Number.isInteger(choix) || choix < 0 || choix >= question.choix.length) return "invalide";
  const now = Date.now();
  if (jeu.phase !== "question" || jeu.q !== q || now > jeu.debut + dureeMs(q) + JEU.graceMs) return "ferme";
  const restant = jeu.debut + dureeMs(q) - now;
  return repondre(joueur, q, choix, points(choix === question.bonne, restant, dureeMs(q)));
}

export { LIMITES };
