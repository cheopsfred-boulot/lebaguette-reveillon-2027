import { BaseAbsente } from "./store";

export const json = (corps: unknown, status = 200) =>
  Response.json(corps, { status, headers: { "Cache-Control": "no-store" } });

export const erreur = (message: string, status = 400) => json({ erreur: message }, status);

export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

export async function proteger(f: () => Promise<Response>) {
  try {
    return await f();
  } catch (e) {
    if (e instanceof BaseAbsente) return erreur(e.message, 503);
    console.error(e);
    return erreur("Le serveur ne répond pas correctement. Réessaie.", 500);
  }
}
