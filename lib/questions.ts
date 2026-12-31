import { QUESTIONS_ANNEES_80_2010 } from "./banques/annees-80-2010";
import { QUESTIONS_REVEILLON } from "./banques/reveillon";
import type { Question } from "./types";

export type Banque = { id: string; titre: string; description: string; questions: Question[]; bilanTousLes?: number };

// Mélange stable des choix (même ordre à chaque appel, sur tous les serveurs) pour que la bonne réponse
// ne tombe pas toujours au même endroit. Les vrai/faux et les choix qui commencent par un chiffre gardent leur ordre.
function melanger(q: Question): Question {
  const m = melangerChoix(q.id, q.choix, q.bonne);
  const s = q.secours ? { ...q.secours, ...melangerChoix(`${q.id}/secours`, q.secours.choix, q.secours.bonne) } : undefined;
  return { ...q, ...m, ...(s ? { secours: s } : {}) };
}

function melangerChoix(id: string, choix: string[], bonne: number): { choix: string[]; bonne: number } {
  if (choix.length < 3 || choix.every((x) => /^\d/.test(x))) return { choix, bonne };
  let graine = 0;
  for (const ch of id) graine = (graine * 31 + ch.charCodeAt(0)) >>> 0;
  const alea = () => ((graine = (graine + 0x6d2b79f5) >>> 0), ((t) => ((t = Math.imul(t ^ (t >>> 15), t | 1)), (t ^= t + Math.imul(t ^ (t >>> 7), t | 61)), ((t ^ (t >>> 14)) >>> 0) / 4294967296))(graine));
  const ordre = choix.map((_, i) => i);
  for (let i = ordre.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  return { choix: ordre.map((i) => choix[i]), bonne: ordre.indexOf(bonne) };
}

/** Registre des quiz proposés à l'animateur. Pour en ajouter un : créer lib/banques/<nom>.ts, puis l'ajouter ici. */
export const BANQUES: Banque[] = [
  {
    id: "reveillon",
    titre: "Réveillon : culture générale et traditions",
    description: "Culture générale, années 80 à 2026, musique et cinéma, réveillon, vrai ou faux, devinettes, insolite.",
    questions: QUESTIONS_REVEILLON.map(melanger),
  },
  {
    id: "annees-80-2010",
    titre: "Musique et télé 1982-2010 : blind test et génériques",
    description: "6 manches de 10 questions : blind tests 80, 90 et 2000, génériques de séries, de dessins animés et d'émissions, culture musicale et télé. Extraits lus sur l'écran.",
    questions: QUESTIONS_ANNEES_80_2010.map(melanger),
    bilanTousLes: 10, // classement intermédiaire après chaque manche
  },
];

export const BANQUE_DEFAUT = "reveillon";
export const trouverBanque = (id: string): Banque => BANQUES.find((b) => b.id === id) ?? BANQUES[0];
/** La question telle qu'elle est jouée : sa version de secours (texte seul) si l'animateur l'a demandée. */
export function questionJouee(q: Question | undefined, secours: boolean): Question | undefined {
  if (!q || !secours || !q.secours) return q;
  return { ...q, texte: q.secours.texte, choix: q.secours.choix, bonne: q.secours.bonne, explication: q.secours.explication ?? q.explication, media: undefined };
}

export const questionsDe = (id: string): Question[] => trouverBanque(id).questions;

/** Contrôle de format d'une banque : renvoie la liste des problèmes (vide si tout est correct). */
export function valider(b: Banque): string[] {
  const e: string[] = [];
  const ids = new Set<string>();
  b.questions.forEach((q, i) => {
    const o = `${b.id} #${i + 1} (${q.id ?? "sans id"})`;
    if (!q.id || ids.has(q.id)) e.push(`${o} : id manquant ou en double`);
    ids.add(q.id);
    if (!q.texte?.trim()) e.push(`${o} : texte vide`);
    if (!q.cat?.trim()) e.push(`${o} : catégorie vide`);
    if (!Array.isArray(q.choix) || q.choix.length < 2 || q.choix.length > 4) e.push(`${o} : il faut 2 à 4 choix`);
    else {
      if (q.choix.some((x) => typeof x !== "string" || !x.trim())) e.push(`${o} : un choix est vide`);
      if (new Set(q.choix.map((x) => x.trim().toLowerCase())).size !== q.choix.length) e.push(`${o} : deux choix identiques`);
      if (!Number.isInteger(q.bonne) || q.bonne < 0 || q.bonne >= q.choix.length) e.push(`${o} : la bonne réponse (${q.bonne}) n'est pas un index de choix`);
    }
    if (q.duree !== undefined && !(q.duree >= 5 && q.duree <= 120)) e.push(`${o} : durée hors de 5 à 120 secondes`);
    if (q.media) {
      if (!/^[A-Za-z0-9_-]{11}$/.test(q.media.videoId ?? "")) e.push(`${o} : identifiant vidéo invalide`);
      if (!(q.media.debut >= 0 && q.media.fin - q.media.debut >= 5 && q.media.fin - q.media.debut <= 30)) e.push(`${o} : extrait de 5 à 30 secondes attendu (debut ${q.media.debut}, fin ${q.media.fin})`);
      if (!q.secours) e.push(`${o} : une question de secours est obligatoire pour un extrait vidéo`);
    }
    if (q.secours) {
      const s = q.secours;
      if (!s.texte?.trim() || !Array.isArray(s.choix) || s.choix.length < 2 || s.choix.length > 4) e.push(`${o} : question de secours incomplète`);
      else if (!Number.isInteger(s.bonne) || s.bonne < 0 || s.bonne >= s.choix.length || new Set(s.choix.map((x) => x.trim().toLowerCase())).size !== s.choix.length) e.push(`${o} : question de secours invalide (bonne réponse ou choix en double)`);
    }
  });
  return e;
}
