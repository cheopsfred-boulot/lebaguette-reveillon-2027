import { json, proteger } from "@/lib/http";
import { instantane } from "@/lib/jeu";

export const dynamic = "force-dynamic";

export const GET = (req: Request) =>
  proteger(async () => {
    const p = new URL(req.url).searchParams;
    const joueur = p.get("joueur") ?? undefined;
    return json(await instantane(joueur && joueur.length <= 64 ? joueur : undefined, false, p.get("vue") === "ecran"));
  });
