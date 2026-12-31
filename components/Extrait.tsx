"use client";
import { useEffect, useRef, useState } from "react";
import type { Media } from "@/lib/types";

/**
 * Lit un extrait avec le lecteur officiel YouTube (iframe, aucun téléchargement). Le lecteur est recouvert d'un voile :
 * le titre et la vignette de la vidéo donneraient la réponse du blind test. `essai` change = replay.
 * Si YouTube refuse la lecture (vidéo supprimée ou intégration interdite), un avertissement s'affiche pour l'animateur.
 */
export default function Extrait({ media, essai, pause, son, onSon }: { media: Media; essai: number; pause: boolean; son: boolean; onSon: () => void }) {
  const cadre = useRef<HTMLIFrameElement>(null);
  const [erreur, setErreur] = useState<number | null>(null);
  const cle = `${media.videoId}-${media.debut}-${essai}`;
  const src = `https://www.youtube-nocookie.com/embed/${media.videoId}?start=${media.debut}&end=${media.fin}&autoplay=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1&origin=${typeof window === "undefined" ? "" : encodeURIComponent(window.location.origin)}`;

  const commande = (func: string) => cadre.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");

  useEffect(() => {
    setErreur(null);
  }, [cle]);
  useEffect(() => {
    commande(pause ? "pauseVideo" : "playVideo");
  }, [pause]);
  useEffect(() => {
    const ecoute = (e: MessageEvent) => {
      if (e.source !== cadre.current?.contentWindow || typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data);
        if (d.event === "onError") setErreur(Number(d.info) || 0);
      } catch {}
    };
    window.addEventListener("message", ecoute);
    return () => window.removeEventListener("message", ecoute);
  }, []);

  return (
    <div className="extrait" aria-live="polite">
      {son && (
        <iframe
          key={cle}
          ref={cadre}
          src={src}
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
          title="Extrait sonore"
          tabIndex={-1}
          onLoad={() => cadre.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")}
        />
      )}
      <div className="voile">
        <div className="egaliseur" aria-hidden><i /><i /><i /><i /><i /></div>
        <strong>{erreur !== null ? "Extrait indisponible" : pause ? "Pause" : "Écoute bien…"}</strong>
        {erreur !== null && <small data-erreur={erreur}>YouTube refuse cette vidéo (code {erreur}) : l'animateur peut passer à la question de secours.</small>}
        {!son && <button className="son" onClick={onSon}>🔊 Clique ici pour activer le son</button>}
      </div>
    </div>
  );
}
