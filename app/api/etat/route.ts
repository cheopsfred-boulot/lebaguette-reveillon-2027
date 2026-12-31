import { json, proteger } from "@/lib/http";
import { instantane } from "@/lib/jeu";

export const dynamic = "force-dynamic";

export const GET = (req: Request) =>
  proteger(async () => {
    const joueur = new URL(req.url).searchParams.get("joueur") ?? undefined;
    return json(await instantane(joueur && joueur.length <= 64 ? joueur : undefined));
  });
