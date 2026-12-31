export type Phase = "lobby" | "question" | "reveal" | "bilan" | "podium";

export type Jeu = {
  phase: Phase;
  q: number;
  debut: number;
  auto: boolean;
  total: number;
  banque: string;
  essai: number; // compteur de « replay » de l'extrait (l'écran relance la vidéo quand il change)
  secours: boolean; // la question en cours est remplacée par sa question textuelle de secours
  pause: number; // 0, ou l'heure (ms serveur) à laquelle l'animateur a mis en pause
};

/** Extrait YouTube lu sur l'écran : lecteur officiel, aucune donnée téléchargée. */
export type Media = { videoId: string; debut: number; fin: number };

export type Question = {
  id: string;
  cat: string;
  texte: string;
  choix: string[];
  bonne: number;
  explication?: string;
  duree?: number;
  manche?: number;
  media?: Media; // extrait à lire sur l'écran (blind test, génériques)
  secours?: { texte: string; choix: string[]; bonne: number; explication?: string }; // question textuelle si l'extrait est indisponible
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
    media?: Media; // vue écran seulement (l'identifiant vidéo trahirait la réponse)
    secours?: boolean; // cette question est la version de secours
    extrait?: boolean; // un extrait sonore passe sur l'écran (sans en dire plus)
  };
  titreBilan: string | null; // nom de la manche qui vient de se terminer (quiz à manches)
  banque: { id: string; titre: string; nb: number; extraits: boolean; bilanTousLes: number }; // quiz en cours
  banques: { id: string; titre: string; description: string; nb: number }[]; // quiz proposés (animateur)
  nbJoueurs: number;
  joueurs: { id: string; pseudo: string; photo: boolean }[]; // au salon seulement
  nbReponses: number;
  repartition: number[] | null; // après la révélation seulement
  classement: Classement[]; // top 10
  moi: null | { id: string; pseudo: string; photo: boolean; points: number; bonnes: number; rang: number; choix: number | null; gain: number | null };
  tous?: Classement[]; // animateur seulement
};
