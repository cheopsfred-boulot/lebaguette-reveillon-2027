export type Phase = "lobby" | "question" | "reveal" | "bilan" | "podium";

export type Jeu = { phase: Phase; q: number; debut: number; auto: boolean; total: number };

export type Question = {
  id: string;
  cat: string;
  texte: string;
  choix: string[];
  bonne: number;
  explication?: string;
  duree?: number;
};

export type LigneScore = { id: string; pseudo: string; points: number; bonnes: number; photo: boolean };
export type Classement = LigneScore & { rang: number };

/** Données brutes lues en base, avant mise en forme. */
export type Brut = {
  jeu: Jeu;
  scores: LigneScore[];
  repartition: Record<number, number>;
  moi: { choix: number; points: number } | null;
};

export type Instantane = {
  jeu: Jeu;
  maintenant: number;
  fin: number | null; // heure de fin du chrono en cours (ms serveur)
  question: null | {
    index: number;
    total: number;
    cat: string;
    texte: string;
    choix: string[];
    bonne?: number;
    explication?: string;
  };
  nbBanque: number;
  nbJoueurs: number;
  joueurs: { id: string; pseudo: string; photo: boolean }[]; // au salon seulement
  nbReponses: number;
  repartition: number[] | null; // après la révélation seulement
  classement: Classement[]; // top 10
  moi: null | { id: string; pseudo: string; photo: boolean; points: number; bonnes: number; rang: number; choix: number | null; gain: number | null };
  tous?: Classement[]; // animateur seulement
};
