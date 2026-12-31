import { erreur, proteger } from "@/lib/http";
import { lirePhoto } from "@/lib/store";

export const GET = (_req: Request, { params }: { params: Promise<{ id: string }> }) =>
  proteger(async () => {
    const { id } = await params;
    if (id.length > 64) return erreur("Introuvable.", 404);
    const b64 = await lirePhoto(id);
    if (!b64) return erreur("Introuvable.", 404);
    // L'identifiant est un UUID aléatoire : l'image peut être mise en cache longtemps par le navigateur.
    return new Response(Buffer.from(b64, "base64"), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, immutable", "X-Content-Type-Options": "nosniff" },
    });
  });
