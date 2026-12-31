"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Instantane } from "@/lib/types";

/** Interroge /api/etat toutes les 2 s. `decalage` = heure du serveur moins heure de ce poste. */
export function usePoll(joueur?: string | null, actif = true, vue?: "ecran") {
  const [snap, setSnap] = useState<Instantane | null>(null);
  const [decalage, setDecalage] = useState(0);
  const [hors, setHors] = useState(false);
  // Identifiant du joueur pour lequel `snap` a été lu : un état reçu avant l'inscription ne dit rien sur le joueur.
  const [pour, setPour] = useState<string | null>(null);
  const enCours = useRef(false);

  const rafraichir = useCallback(async () => {
    if (enCours.current) return;
    enCours.current = true;
    try {
      const params = new URLSearchParams();
      if (joueur) params.set("joueur", joueur);
      if (vue) params.set("vue", vue);
      const r = await fetch(`/api/etat${params.size ? `?${params}` : ""}`, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const s: Instantane = await r.json();
      setSnap(s);
      setPour(joueur ?? null);
      setDecalage(s.maintenant - Date.now());
      setHors(false);
    } catch {
      setHors(true);
    } finally {
      enCours.current = false;
    }
  }, [joueur, vue]);

  useEffect(() => {
    if (!actif) return;
    rafraichir();
    const i = setInterval(rafraichir, 2000);
    return () => clearInterval(i);
  }, [rafraichir, actif]);

  return { snap, pour, decalage, hors, rafraichir };
}
