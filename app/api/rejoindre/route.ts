import { randomUUID } from "node:crypto";
import { LIMITES } from "@/lib/config";
import { erreur, ip, json, proteger } from "@/lib/http";
import { ajouterJoueur, limiteDepassee, trouverJoueur } from "@/lib/store";

const PREFIXE = "data:image/jpeg;base64,";

/** Photo envoyée par le navigateur : petit JPEG déjà redimensionné. On revérifie tout côté serveur. */
function photoValide(v: unknown): string | null | "invalide" {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || !v.startsWith(PREFIXE) || v.length > LIMITES.photoCaracteres) return "invalide";
  const b64 = v.slice(PREFIXE.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return "invalide";
  const buf = Buffer.from(b64, "base64");
  if (buf.length > LIMITES.photoOctets || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) return "invalide";
  return b64;
}

export const POST = (req: Request) =>
  proteger(async () => {
    const b = await req.json().catch(() => null);
    const pseudo = typeof b?.pseudo === "string" ? b.pseudo.replace(/\s+/g, " ").trim().slice(0, LIMITES.pseudo) : "";
    if (pseudo.length < 2) return erreur("Choisis un pseudo d'au moins 2 caractères.");
    if (b?.reprendre === true) {
      // Retour sur un autre appareil, ou après un effacement du navigateur : on rend l'identifiant du pseudo existant.
      if (limiteDepassee(`reprendre:${ip(req)}`, 60, 60)) return erreur("Trop d'essais. Réessaie dans une minute.", 429);
      const existant = await trouverJoueur(pseudo);
      return existant ? json(existant) : erreur("Aucun joueur n'a ce pseudo. Choisis-le comme nouveau pseudo.", 404);
    }
    const photo = photoValide(b?.photo);
    if (photo === "invalide") return erreur("Photo non acceptée : choisis-en une autre.");
    if (limiteDepassee(`rejoindre:${ip(req)}`, LIMITES.envoisParMinute, 60)) return erreur("Trop d'essais. Réessaie dans une minute.", 429);
    const id = randomUUID();
    const r = await ajouterJoueur(id, pseudo, photo);
    if (r === "pris") return erreur("Ce pseudo est déjà pris, essaie-en un autre.", 409);
    if (r === "plein") return erreur("La salle est pleine.", 409);
    return json({ id, pseudo }, 201);
  });
