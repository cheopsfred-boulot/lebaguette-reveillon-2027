import { LIMITES } from "@/lib/config";
import { erreur, ip, json, proteger } from "@/lib/http";
import { enregistrerReponse } from "@/lib/jeu";
import { limiteDepassee } from "@/lib/store";

export const POST = (req: Request) =>
  proteger(async () => {
    const b = await req.json().catch(() => null);
    if (!b || typeof b.joueur !== "string" || b.joueur.length > 64 || !Number.isInteger(b.q) || !Number.isInteger(b.choix)) return erreur("Envoi illisible.");
    if (limiteDepassee(`repondre:${ip(req)}`, LIMITES.envoisParMinute, 60)) return erreur("Trop d'envois d'un coup.", 429);
    switch (await enregistrerReponse(b.joueur, b.q, b.choix)) {
      case "ok":
        return json({ ok: true }, 201);
      case "deja":
        return json({ ok: true, deja: true });
      case "ferme":
        return erreur("Trop tard : la question est fermée.", 409);
      case "inconnu":
        return erreur("Joueur inconnu : rejoins la partie à nouveau.", 404);
      default:
        return erreur("Réponse invalide.");
    }
  });
