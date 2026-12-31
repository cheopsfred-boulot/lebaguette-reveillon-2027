"use client";
import { useCallback, useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import Compte from "@/components/Compte";
import { JEU } from "@/lib/config";
import type { Instantane } from "@/lib/types";

const CLE = "liveinteract-code";
const LETTRES = ["A", "B", "C", "D"];

export default function Animateur() {
  const [code, setCode] = useState("");
  const [saisie, setSaisie] = useState("");
  const [snap, setSnap] = useState<Instantane | null>(null);
  const [decalage, setDecalage] = useState(0);
  const [erreur, setErreur] = useState("");
  const [choixTotal, setChoixTotal] = useState<number | null>(null);
  const [auto, setAuto] = useState(false);
  const [confirme, setConfirme] = useState<"" | "rejouer" | "effacer">("");

  const agir = useCallback(
    async (action: string, extra: object = {}, c = code) => {
      try {
        const r = await fetch("/api/animateur", { method: "POST", headers: { "content-type": "application/json", "x-code": encodeURIComponent(c) }, body: JSON.stringify({ action, ...extra }) });
        const b = await r.json();
        if (!r.ok) {
          setErreur(b.erreur ?? "Erreur.");
          if (r.status === 401) {
            sessionStorage.removeItem(CLE);
            setCode("");
          }
          return;
        }
        setErreur("");
        setSnap(b);
        setDecalage(b.maintenant - Date.now());
      } catch {
        setErreur("Pas de réseau.");
      }
    },
    [code],
  );

  useEffect(() => {
    const c = sessionStorage.getItem(CLE);
    if (c) setCode(c);
  }, []);
  useEffect(() => {
    if (!code) return;
    agir("lire");
    const i = setInterval(() => agir("lire"), 2000);
    return () => clearInterval(i);
  }, [code, agir]);

  if (!code)
    return (
      <main className="mobile">
        <h1>Animateur</h1>
        <form onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem(CLE, saisie); setCode(saisie); }}>
          <label className="champ"><span>Code animateur</span><input type="password" value={saisie} onChange={(e) => setSaisie(e.target.value)} autoComplete="off" /></label>
          {erreur && <p className="avis ko">{erreur}</p>}
          <button className="principal">Entrer</button>
        </form>
      </main>
    );

  const jeu = snap?.jeu;
  const q = snap?.question;
  const banque = snap?.banque.nb ?? 1;
  const total = Math.min(choixTotal ?? banque, banque);
  const sur = (a: "rejouer" | "effacer") => (confirme === a ? (agir(a), setConfirme("")) : setConfirme(a));

  return (
    <main className="mobile anim">
      <h1>Animateur</h1>
      {erreur && <p className="avis ko" role="alert">{erreur}</p>}
      {!snap && <p>Chargement…</p>}
      {snap && jeu && (
        <>
          <p className="meta">
            {jeu.phase === "lobby" ? "Salon" : jeu.phase === "podium" ? "Podium" : jeu.phase === "bilan" ? `Bilan après ${jeu.q + 1} questions` : `Question ${jeu.q + 1}/${jeu.total} · ${jeu.phase === "question" ? "en cours" : "révélée"}`}
            <Compte fin={snap.fin} decalage={decalage} />
          </p>
          <p>{snap.nbJoueurs} joueur{snap.nbJoueurs > 1 ? "s" : ""} · {snap.nbReponses} réponse{snap.nbReponses > 1 ? "s" : ""} · mode {jeu.auto ? "automatique" : "manuel"}</p>

          {q && (
            <div className="carte">
              {q.media && <p className="mention">🎵 Extrait sur l'écran (vidéo {q.media.videoId}, {q.media.debut} s → {q.media.fin} s)</p>}
              {q.secours && <p className="mention">Version de secours en cours : l'extrait n'est plus joué.</p>}
              <strong>{q.texte}</strong>
              <ol>{q.choix.map((c, i) => <li key={i} className={i === q.bonne ? "juste" : ""}>{LETTRES[i]}. {c}{snap.repartition ? ` (${snap.repartition[i]})` : ""}</li>)}</ol>
            </div>
          )}

          {jeu.phase === "lobby" && (
            <div className="carte">
              <fieldset className="quiz">
                <legend>Quel quiz ?</legend>
                {snap.banques.map((b) => (
                  <label key={b.id} className={`quiz-option ${b.nb === 0 ? "indispo" : ""}`}>
                    <input type="radio" name="quiz" checked={snap.banque.id === b.id} disabled={b.nb === 0} onChange={() => { setChoixTotal(null); agir("banque", { id: b.id }); }} />
                    <span>
                      <strong>{b.titre}</strong>
                      <small>{b.nb === 0 ? "Bientôt disponible : aucune question pour l'instant" : `${b.nb} questions · ${b.description}`}</small>
                    </span>
                  </label>
                ))}
              </fieldset>
              <label className="champ"><span>Nombre de questions (max {banque})</span>
                <input type="number" min={1} max={banque} value={total} onChange={(e) => setChoixTotal(Number(e.target.value))} />
              </label>
              <label className="option"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />Enchaînement automatique</label>
              <button className="principal" disabled={snap.nbJoueurs === 0} onClick={() => agir("lancer", { total, auto })}>Lancer la partie</button>
            </div>
          )}
          {jeu.phase === "question" && <button className="principal" onClick={() => agir("reveler")}>Révéler la réponse</button>}
          {["question", "reveal", "bilan"].includes(jeu.phase) && (
            <div className="rangee commandes">
              <button onClick={() => agir(jeu.pause ? "reprise" : "pause")}>{jeu.pause ? "▶ Reprendre" : "⏸ Pause"}</button>
              {q?.media && <button onClick={() => agir("replay")}>↻ Rejouer l'extrait</button>}
              {q?.media && jeu.phase === "question" && <button onClick={() => agir("secours")}>⚠ Extrait en panne : question de secours</button>}
            </div>
          )}
          {jeu.pause > 0 && <p className="avis" role="status">Jeu en pause : chrono figé, réponses fermées.</p>}
          {(jeu.phase === "reveal" || jeu.phase === "bilan") && (
            <button className="principal" onClick={() => agir("suivant")}>
              {jeu.phase === "reveal" && jeu.q + 1 >= jeu.total ? "Voir le podium" : jeu.phase === "reveal" && (jeu.q + 1) % snap.banque.bilanTousLes === 0 ? "Afficher le bilan des scores" : "Question suivante"}
            </button>
          )}
          {jeu.phase !== "lobby" && jeu.phase !== "podium" && (
            <label className="option"><input type="checkbox" checked={jeu.auto} onChange={(e) => agir("auto", { valeur: e.target.checked })} />Enchaînement automatique</label>
          )}

          <h2>Joueurs</h2>
          <ul className="joueurs">
            {(snap.tous ?? []).map((j) => (
              <li key={j.id}><Avatar id={j.id} pseudo={j.pseudo} photo={j.photo} />{j.rang}. {j.pseudo} <span>{j.points} pts · {j.bonnes} bonnes</span><button onClick={() => agir("retirer", { id: j.id })} aria-label={`Retirer ${j.pseudo}`}>Retirer</button></li>
            ))}
          </ul>

          <h2>Réinitialiser</h2>
          <div className="rangee">
            <button onClick={() => sur("rejouer")}>{confirme === "rejouer" ? "Confirmer : rejouer" : "Rejouer (garder les joueurs)"}</button>
            <button onClick={() => sur("effacer")}>{confirme === "effacer" ? "Confirmer : tout effacer" : "Tout effacer"}</button>
            {confirme && <button onClick={() => setConfirme("")}>Annuler</button>}
          </div>
          <p className="mention">Écran à projeter : <a href="/ecran">/ecran</a> (plein écran avec F11). Pour jouer toi aussi, ouvre <a href="/" target="_blank" rel="noreferrer">la page des joueurs</a> dans un autre onglet ou sur un second appareil.</p>
        </>
      )}
    </main>
  );
}
