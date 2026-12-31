import { createHash, timingSafeEqual } from "node:crypto";
import { erreur, json, proteger } from "@/lib/http";
import { instantane } from "@/lib/jeu";
import { QUESTIONS } from "@/lib/questions";
import { ecrireJeu, lire, reinitialiser, retirerJoueur, transition } from "@/lib/store";

const hash = (s: string) => createHash("sha256").update(s).digest();

export const POST = (req: Request) =>
  proteger(async () => {
    const attendu = process.env.ANIMATEUR_CODE ?? "";
    if (attendu.length < 12) return erreur("Définis ANIMATEUR_CODE (12 caractères minimum) dans les variables d'environnement.", 503);
    // Pas de blocage après N essais : toute la salle partage le wifi, un curieux pourrait verrouiller l'animateur.
    if (!timingSafeEqual(hash(req.headers.get("x-code") ?? ""), hash(encodeURIComponent(attendu)))) return erreur("Code incorrect.", 401);

    const b = await req.json().catch(() => ({}));
    const { jeu } = await lire();
    const now = Date.now();

    switch (b.action) {
      case "lire":
        break;
      case "lancer": {
        if (jeu.phase !== "lobby") break;
        const total = Math.min(QUESTIONS.length, Math.max(1, Number.isInteger(b.total) ? b.total : QUESTIONS.length));
        await transition(jeu, { phase: "question", q: 0, debut: now, auto: Boolean(b.auto), total });
        break;
      }
      case "reveler":
        if (jeu.phase === "question") await transition(jeu, { ...jeu, phase: "reveal", debut: now });
        break;
      case "suivant":
        if (jeu.phase === "reveal")
          await transition(jeu, jeu.q + 1 < jeu.total ? { ...jeu, phase: "question", q: jeu.q + 1, debut: now } : { ...jeu, phase: "podium", debut: now });
        break;
      case "auto":
        await ecrireJeu({ ...jeu, auto: Boolean(b.valeur) });
        break;
      case "retirer":
        if (typeof b.id === "string") await retirerJoueur(b.id);
        break;
      case "rejouer":
        await reinitialiser(true);
        break;
      case "effacer":
        await reinitialiser(false);
        break;
      default:
        return erreur("Action inconnue.");
    }
    return json(await instantane(undefined, true));
  });
