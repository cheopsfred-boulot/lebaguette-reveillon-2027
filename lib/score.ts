import { JEU } from "./config";

/** Calcul définitif des points, toujours côté serveur. 500 + jusqu'à 500 de bonus selon le temps restant. */
export function points(correct: boolean, restantMs: number, dureeMs: number): number {
  if (!correct) return 0;
  const part = Math.min(1, Math.max(0, restantMs / dureeMs));
  return JEU.pointsBase + Math.round(JEU.pointsBonusMax * part);
}
