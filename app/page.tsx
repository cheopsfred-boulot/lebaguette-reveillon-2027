"use client";
import { useEffect, useState } from "react";
import Compte, { useRestant } from "@/components/Compte";
import { usePoll } from "@/components/usePoll";
import { SOIREE } from "@/lib/config";

const CLE = "liveinteract-joueur";
const LETTRES = ["A", "B", "C", "D"];

export default function Joueur() {
  const [id, setId] = useState<string | null | undefined>(undefined); // undefined = lecture du stockage local
  const [pseudo, setPseudo] = useState("");
  const [saisie, setSaisie] = useState("");
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [local, setLocal] = useState<{ q: number; choix: number } | null>(null);
  const { snap, decalage, hors, rafraichir } = usePoll(id, id !== undefined);

  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(CLE) ?? "null");
      if (s?.id) {
        setId(s.id);
        setPseudo(s.pseudo);
        return;
      }
    } catch {}
    setId(null);
  }, []);

  // Joueur inconnu du serveur (retiré, ou partie réinitialisée) : on repart du formulaire.
  useEffect(() => {
    if (id && snap && !snap.moi) {
      localStorage.removeItem(CLE);
      setId(null);
      setMessage("La partie a été réinitialisée : rejoins-la à nouveau.");
    }
  }, [id, snap]);

  const restant = useRestant(snap?.fin ?? null, decalage);

  async function rejoindre(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setMessage("");
    try {
      const r = await fetch("/api/rejoindre", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pseudo: saisie }) });
      const b = await r.json();
      if (!r.ok) return setMessage(b.erreur ?? "Impossible de rejoindre.");
      localStorage.setItem(CLE, JSON.stringify(b));
      setId(b.id);
      setPseudo(b.pseudo);
    } catch {
      setMessage("Pas de réseau. Réessaie.");
    } finally {
      setEnvoi(false);
    }
  }

  async function repondre(choix: number) {
    if (!snap?.question || !id) return;
    const q = snap.question.index;
    setLocal({ q, choix });
    setMessage("");
    try {
      const r = await fetch("/api/repondre", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ joueur: id, q, choix }) });
      if (!r.ok) {
        setLocal(null);
        setMessage((await r.json()).erreur ?? "Réponse non envoyée.");
      }
      rafraichir();
    } catch {
      setLocal(null);
      setMessage("Pas de réseau : touche à nouveau ta réponse.");
    }
  }

  if (id === undefined) return <main className="mobile" />;

  if (id === null)
    return (
      <main className="mobile accueil">
        <p className="kicker">{SOIREE.sousTitre}</p>
        <h1>{SOIREE.titre}</h1>
        <form onSubmit={rejoindre}>
          <label className="champ">
            <span>Ton pseudo</span>
            <input value={saisie} onChange={(e) => setSaisie(e.target.value)} maxLength={20} autoComplete="off" autoCapitalize="words" required />
          </label>
          {message && <p className="avis ko" role="alert">{message}</p>}
          <button className="principal" disabled={envoi || saisie.trim().length < 2}>Rejoindre la partie</button>
        </form>
      </main>
    );

  const jeu = snap?.jeu;
  const q = snap?.question;
  const choisi = snap?.moi?.choix ?? (q && local?.q === q.index ? local.choix : null);

  return (
    <main className="mobile jeu">
      <header className="barre">
        <strong>{pseudo}</strong>
        <span>{snap?.moi ? `${snap.moi.points} pts` : ""}</span>
      </header>
      {hors && <p className="avis ko" role="status">Connexion perdue, on réessaie…</p>}
      {message && <p className="avis ko" role="alert">{message}</p>}

      {!snap && <p className="attente">Chargement…</p>}

      {jeu?.phase === "lobby" && (
        <section className="attente">
          <h1>Tu es dans la partie !</h1>
          <p>{snap!.nbJoueurs} joueur{snap!.nbJoueurs > 1 ? "s" : ""} connecté{snap!.nbJoueurs > 1 ? "s" : ""}. L'animateur lance le jeu.</p>
        </section>
      )}

      {jeu?.phase === "question" && q && (
        <section>
          <p className="meta">Question {q.index + 1}/{q.total} · {q.cat}<Compte fin={snap!.fin} decalage={decalage} /></p>
          <h1 className="q">{q.texte}</h1>
          {choisi !== null ? (
            <p className="avis ok" role="status">Réponse envoyée : {LETTRES[choisi]}. Réponse à la fin du temps.</p>
          ) : restant === 0 ? (
            <p className="avis ko" role="status">Temps écoulé.</p>
          ) : (
            <div className="choix">
              {q.choix.map((c, i) => (
                <button key={i} className={`c${i}`} onClick={() => repondre(i)}><b>{LETTRES[i]}</b>{c}</button>
              ))}
            </div>
          )}
        </section>
      )}

      {jeu?.phase === "reveal" && q && snap?.moi && (
        <section className="attente">
          <p className="meta">Question {q.index + 1}/{q.total}</p>
          <h1 className={snap.moi.choix === null ? "" : snap.moi.choix === q.bonne ? "bravo" : "rate"}>
            {snap.moi.choix === null ? "Pas de réponse" : snap.moi.choix === q.bonne ? "Bonne réponse !" : "Raté"}
          </h1>
          <p className="gain">+{snap.moi.gain ?? 0} pts</p>
          <p>Bonne réponse : <strong>{q.bonne !== undefined ? q.choix[q.bonne] : ""}</strong></p>
          {q.explication && <p className="mention">{q.explication}</p>}
          <p>Tu es {snap.moi.rang}{snap.moi.rang === 1 ? "er" : "e"} avec {snap.moi.points} pts.</p>
        </section>
      )}

      {jeu?.phase === "podium" && snap?.moi && (
        <section className="attente">
          <h1>Partie terminée</h1>
          <p className="gain">{snap.moi.rang}{snap.moi.rang === 1 ? "er" : "e"} · {snap.moi.points} pts</p>
          <ol className="top">
            {snap.classement.slice(0, 3).map((c) => (
              <li key={c.id}><b>{c.rang}</b> {c.pseudo} <span>{c.points} pts</span></li>
            ))}
          </ol>
          <p>Bonne année 2027 !</p>
        </section>
      )}
    </main>
  );
}
