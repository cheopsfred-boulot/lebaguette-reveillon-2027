"use client";
import { useEffect, useState } from "react";
import Avatar from "@/components/Avatar";
import Compte, { useRestant } from "@/components/Compte";
import { redimensionner } from "@/components/photo";
import { usePoll } from "@/components/usePoll";
import { SOIREE } from "@/lib/config";

const CLE = "liveinteract-joueur";
const LETTRES = ["A", "B", "C", "D"];

export default function Joueur() {
  const [id, setId] = useState<string | null | undefined>(undefined); // undefined = lecture du stockage local
  const [pseudo, setPseudo] = useState("");
  const [saisie, setSaisie] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [pris, setPris] = useState(false);
  const [local, setLocal] = useState<{ q: number; choix: number } | null>(null);
  const { snap, pour, decalage, hors, rafraichir } = usePoll(id, id !== undefined);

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
    if (id && snap && pour === id && !snap.moi) {
      localStorage.removeItem(CLE);
      setId(null);
      setMessage("La partie a été réinitialisée : rejoins-la à nouveau.");
    }
  }, [id, snap, pour]);

  const restant = useRestant(snap?.fin ?? null, decalage);

  async function choisirPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      setPhoto(await redimensionner(f));
      setMessage("");
    } catch {
      setMessage("Cette photo n'a pas pu être lue. Essaie-en une autre, ou continue sans photo.");
    }
  }

  async function rejoindre(e?: React.FormEvent, reprendre = false) {
    e?.preventDefault();
    setEnvoi(true);
    setMessage("");
    setPris(false);
    try {
      const r = await fetch("/api/rejoindre", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(reprendre ? { pseudo: saisie, reprendre: true } : { pseudo: saisie, photo }) });
      const b = await r.json();
      if (!r.ok) {
        setPris(r.status === 409 && !reprendre && /déjà pris/.test(b.erreur ?? ""));
        return setMessage(b.erreur ?? "Impossible de rejoindre.");
      }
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
        <form onSubmit={(e) => rejoindre(e)}>
          <label className="champ">
            <span>Ton pseudo</span>
            <input value={saisie} onChange={(e) => setSaisie(e.target.value)} maxLength={20} autoComplete="off" autoCapitalize="words" required />
          </label>
          <div className="champ photo">
            <span>Ta photo <small>(facultatif)</small></span>
            <div className="photo-ligne">
              {photo ? <img className="avatar grand" src={photo} alt="Aperçu de ta photo" /> : <span className="avatar grand initiale" style={{ background: "#3a4392" }} aria-hidden="true">{saisie.trim().charAt(0).toUpperCase() || "?"}</span>}
              <label className="bouton">
                {photo ? "Changer" : "Prendre ou choisir une photo"}
                <input type="file" accept="image/*" onChange={choisirPhoto} hidden />
              </label>
              {photo && <button type="button" className="bouton" onClick={() => setPhoto(null)}>Retirer</button>}
            </div>
            <small className="mention">Elle sera affichée sur l'écran de la soirée, à côté de ton pseudo.</small>
          </div>
          {message && <p className="avis ko" role="alert">{message}</p>}
          {pris && (
            <div className="reprise">
              <p>C'est toi qui avais déjà ce pseudo, sur un autre appareil ou avant un rechargement ?</p>
              <button type="button" className="bouton" disabled={envoi} onClick={() => rejoindre(undefined, true)}>C'est déjà mon pseudo, reprendre ma place</button>
            </div>
          )}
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
        <strong className="moi">{snap?.moi && <Avatar id={snap.moi.id} pseudo={snap.moi.pseudo} photo={snap.moi.photo} />}{pseudo}</strong>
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
          {q.extrait && <p className="mention">🎧 Écoute l'extrait sur l'écran</p>}
          {jeu.pause > 0 ? (
            <p className="avis" role="status">⏸ Pause : le jeu reprend dans un instant.</p>
          ) : choisi !== null ? (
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

      {jeu?.phase === "bilan" && snap?.moi && (
        <section className="attente">
          <p className="meta">Bilan après {jeu.q + 1} question{jeu.q + 1 > 1 ? "s" : ""}</p>
          <h1>{snap.moi.rang}{snap.moi.rang === 1 ? "er" : "e"} sur {snap.nbJoueurs}</h1>
          <p className="gain">{snap.moi.bonnes} / {jeu.q + 1}</p>
          <p>bonne{snap.moi.bonnes > 1 ? "s" : ""} réponse{snap.moi.bonnes > 1 ? "s" : ""} · {snap.moi.points} pts</p>
          <p className="mention">Le classement est à l'écran. {jeu.auto ? `La suite arrive dans quelques secondes.` : "L'animateur lance la suite."}</p>
        </section>
      )}

      {jeu?.phase === "podium" && snap?.moi && (
        <section className="attente">
          <h1>Partie terminée</h1>
          <p className="gain">{snap.moi.rang}{snap.moi.rang === 1 ? "er" : "e"} · {snap.moi.points} pts</p>
          <p>{snap.moi.bonnes} bonne{snap.moi.bonnes > 1 ? "s" : ""} réponse{snap.moi.bonnes > 1 ? "s" : ""} sur {jeu.total}</p>
          <ol className="top">
            {snap.classement.slice(0, 3).map((c) => (
              <li key={c.id}><b>{c.rang}</b><Avatar id={c.id} pseudo={c.pseudo} photo={c.photo} />{c.pseudo} <span>{c.points} pts</span></li>
            ))}
          </ol>
          <p>Bonne année 2027 !</p>
        </section>
      )}
    </main>
  );
}
