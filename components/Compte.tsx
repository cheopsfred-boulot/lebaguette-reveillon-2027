"use client";
import { useEffect, useState } from "react";

/** Secondes restantes jusqu'à `fin` (heure du serveur). Tous les écrans affichent le même temps. */
export function useRestant(fin: number | null, decalage: number) {
  const [, tic] = useState(0);
  useEffect(() => {
    const i = setInterval(() => tic((n) => n + 1), 200);
    return () => clearInterval(i);
  }, []);
  if (fin === null) return null;
  return Math.max(0, fin - (Date.now() + decalage));
}

export default function Compte({ fin, decalage }: { fin: number | null; decalage: number }) {
  const ms = useRestant(fin, decalage);
  if (ms === null) return null;
  const s = Math.ceil(ms / 1000);
  return (
    <span className={`compte ${s <= 5 ? "urgent" : ""}`} role="timer" aria-label={`${s} secondes restantes`}>
      {s}
    </span>
  );
}
