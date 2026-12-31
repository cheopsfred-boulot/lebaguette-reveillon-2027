import { randomUUID } from "node:crypto";
import { LIMITES } from "@/lib/config";
import { erreur, ip, json, proteger } from "@/lib/http";
import { ajouterJoueur, limiteDepassee } from "@/lib/store";

export const POST = (req: Request) =>
  proteger(async () => {
    const b = await req.json().catch(() => null);
    const pseudo = typeof b?.pseudo === "string" ? b.pseudo.replace(/\s+/g, " ").trim().slice(0, LIMITES.pseudo) : "";
    if (pseudo.length < 2) return erreur("Choisis un pseudo d'au moins 2 caractères.");
    if (limiteDepassee(`rejoindre:${ip(req)}`, LIMITES.envoisParMinute, 60)) return erreur("Trop d'essais. Réessaie dans une minute.", 429);
    const id = randomUUID();
    const r = await ajouterJoueur(id, pseudo);
    if (r === "pris") return erreur("Ce pseudo est déjà pris, essaie-en un autre.", 409);
    if (r === "plein") return erreur("La salle est pleine.", 409);
    return json({ id, pseudo }, 201);
  });
