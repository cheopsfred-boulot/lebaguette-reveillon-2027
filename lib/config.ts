// Réglages du jeu. Contenu des questions : lib/questions.ts. Accès base : lib/store.ts uniquement.
export const SOIREE = { titre: "LiveInteract", sousTitre: "Réveillon 2027" };

export const JEU = {
  dureeQuestion: 20, // secondes (une question peut avoir sa propre durée)
  dureeRevelation: 8, // secondes, en mode automatique seulement
  dureeBilan: 14, // secondes, bilan des scores en mode automatique
  bilanTousLes: 5, // un bilan des scores et des bonnes réponses toutes les N questions
  graceMs: 1500, // tolérance réseau après la fin du chrono
  pointsBase: 500, // bonne réponse
  pointsBonusMax: 500, // bonus de rapidité, proportionnel au temps restant
};

export const LIMITES = { pseudo: 20, joueurs: 300, envoisParMinute: 600, photoOctets: 24000, photoCaracteres: 34000 };
