"use client";
import Compte from "@/components/Compte";
import QR from "@/components/QR";
import { usePoll } from "@/components/usePoll";
import { SOIREE } from "@/lib/config";

const LETTRES = ["A", "B", "C", "D"];

export default function Ecran() {
  const { snap, decalage, hors } = usePoll();
  if (!snap) return <main className="ecran vide"><h1>{SOIREE.titre}</h1></main>;
  const { jeu, question: q } = snap;
  const total = Math.max(1, snap.nbJoueurs);

  return (
    <main className="ecran">
      <header>
        <span>{SOIREE.titre} · {SOIREE.sousTitre}</span>
        <p>{q ? `Question ${q.index + 1} sur ${q.total} · ${q.cat}` : ""}</p>
        <Compte fin={snap.fin} decalage={decalage} />
      </header>
      {hors && <p className="bandeau">Connexion perdue, on réessaie…</p>}

      {jeu.phase === "lobby" && (
        <section className="salon">
          <div>
            <h1>Rejoins la partie</h1>
            <p className="gros">Scanne le QR code et choisis un pseudo</p>
            <p className="gros nb">{snap.nbJoueurs} joueur{snap.nbJoueurs > 1 ? "s" : ""}</p>
          </div>
          <QR chemin="/" titre="QR code pour rejoindre la partie" />
          <ul className="pseudos">{snap.joueurs.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      )}

      {(jeu.phase === "question" || jeu.phase === "reveal") && q && (
        <section className="manche">
          <h1>{q.texte}</h1>
          <ul className="grille">
            {q.choix.map((c, i) => {
              const n = snap.repartition?.[i] ?? 0;
              const etat = jeu.phase === "reveal" ? (i === q.bonne ? "juste" : "faux") : "";
              return (
                <li key={i} className={`c${i} ${etat}`}>
                  <b>{LETTRES[i]}</b><span>{c}</span>
                  {snap.repartition && <em style={{ width: `${(100 * n) / total}%` }} data-n={n} />}
                  {snap.repartition && <i>{n}</i>}
                </li>
              );
            })}
          </ul>
          <footer>
            {jeu.phase === "question" ? `${snap.nbReponses} réponse${snap.nbReponses > 1 ? "s" : ""} sur ${snap.nbJoueurs}` : q.explication ?? ""}
            {jeu.phase === "reveal" && (
              <ol className="top5">
                {snap.classement.slice(0, 5).map((c) => <li key={c.id}><b>{c.rang}</b> {c.pseudo} <span>{c.points}</span></li>)}
              </ol>
            )}
          </footer>
        </section>
      )}

      {jeu.phase === "podium" && (
        <section className="podium">
          <h1>Podium</h1>
          <div className="marches">
            {[1, 0, 2].map((i) => {
              const c = snap.classement[i];
              return c ? (
                <div key={c.id} className={`marche m${i}`}>
                  <strong>{c.pseudo}</strong><span>{c.points} pts</span><b>{c.rang}</b>
                </div>
              ) : <div key={i} />;
            })}
          </div>
          <ol className="suite">
            {snap.classement.slice(3, 10).map((c) => <li key={c.id}><b>{c.rang}</b> {c.pseudo} <span>{c.points}</span></li>)}
          </ol>
          <p className="voeux">Bonne année 2027 !</p>
        </section>
      )}
    </main>
  );
}
