import type { Question } from "../types";

// Aides pour écrire une banque de questions.
//   c(id, catégorie, texte, [choix…], indexBonneRéponse, explication?)   2 à 4 choix, index à partir de 0
//   vf(id, texte, vrai, explication?)                                     vrai ou faux
// `bonne` ne doit jamais arriver au navigateur avant la révélation : voir lib/jeu.ts.
export const c = (id: string, cat: string, texte: string, choix: string[], bonne: number, explication?: string): Question => ({ id, cat, texte, choix, bonne, explication });
export const vf = (id: string, texte: string, vrai: boolean, explication?: string): Question => c(id, "Vrai ou faux", texte, ["Vrai", "Faux"], vrai ? 0 : 1, explication);
