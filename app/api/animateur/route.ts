import { createHash, timingSafeEqual } from "node:crypto";
import { erreur, json, proteger } from "@/lib/http";
import { apres, instantane } from "@/lib/jeu";
import { BANQUES, trouverBanque } from "@/lib/questions";
import { ecrireJeu, effacerReponses, lire, reinitialiser, retirerJoueur, transition } from "@/lib/store";
import { questionsDe } from "@/lib/questions";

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
        const nb = trouverBanque(jeu.banque).questions.length;
        if (nb === 0) return erreur("Ce quiz ne contient pas encore de questions.");
        const total = Math.min(nb, Math.max(1, Number.isInteger(b.total) ? b.total : nb));
        await transition(jeu, { ...jeu, phase: "question", q: 0, debut: now, auto: Boolean(b.auto), total, essai: 0, secours: false, pause: 0 });
        break;
      }
      case "banque": {
        // Le choix du quiz n'est possible qu'au salon, avant le premier tour.
        if (jeu.phase !== "lobby") return erreur("Le quiz ne se change qu'avant le lancement. Utilise « Rejouer » pour revenir au salon.", 409);
        const choisie = BANQUES.find((x) => x.id === b.id);
        if (!choisie) return erreur("Quiz inconnu.");
        if (choisie.questions.length === 0) return erreur("Ce quiz ne contient pas encore de questions.");
        await transition(jeu, { ...jeu, banque: choisie.id, total: choisie.questions.length });
        break;
      }
      case "reveler":
        if (jeu.phase === "question") await transition(jeu, { ...jeu, phase: "reveal", debut: now, pause: 0 });
        break;
      case "suivant":
        if (jeu.phase === "reveal" || jeu.phase === "bilan") await transition(jeu, apres(jeu, now));
        break;
      case "pause":
        // Fige le chrono : plus de réponses acceptées, plus d'avance automatique.
        if (["question", "reveal", "bilan"].includes(jeu.phase) && !jeu.pause) await transition(jeu, { ...jeu, pause: now });
        break;
      case "reprise":
        // Le temps passé en pause est ajouté au début du tour : il reste exactement le même temps qu'avant.
        if (jeu.pause) await transition(jeu, { ...jeu, debut: jeu.debut + (now - jeu.pause), pause: 0 });
        break;
      case "replay":
        // L'écran relance l'extrait (le chrono ne bouge pas).
        if ((jeu.phase === "question" || jeu.phase === "reveal") && questionsDe(jeu.banque)[jeu.q]?.media && !jeu.secours) await transition(jeu, { ...jeu, essai: jeu.essai + 1 });
        break;
      case "secours": {
        // Extrait indisponible : on joue la question textuelle de secours. Les réponses déjà données portaient sur d'autres choix : on les efface et le chrono repart.
        const brute = questionsDe(jeu.banque)[jeu.q];
        if (jeu.phase !== "question" || !brute?.secours) return erreur("Pas de question de secours disponible ici.", 409);
        if (!jeu.secours) {
          await effacerReponses(jeu.q);
          await transition(jeu, { ...jeu, secours: true, debut: now, pause: 0 });
        }
        break;
      }
      case "auto":
        await ecrireJeu({ ...jeu, auto: Boolean(b.valeur) });
        break;
      case "retirer":
        if (typeof b.id === "string") await retirerJoueur(b.id);
        break;
      case "rejouer":
        await reinitialiser(true);
        // On garde le quiz choisi : l'animateur peut en changer au salon.
        await ecrireJeu({ phase: "lobby", q: 0, debut: 0, auto: false, total: trouverBanque(jeu.banque).questions.length, banque: jeu.banque, essai: 0, secours: false, pause: 0 });
        break;
      case "effacer":
        await reinitialiser(false);
        break;
      default:
        return erreur("Action inconnue.");
    }
    return json(await instantane(undefined, true));
  });
