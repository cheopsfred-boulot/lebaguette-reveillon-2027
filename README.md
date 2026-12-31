# LiveInteract · Réveillon 2027

Quiz multijoueur en direct. Next.js, TypeScript, Neon PostgreSQL, Vercel. Pas de compte pour les joueurs : QR code et pseudo.

| Adresse | Pour qui |
| --- | --- |
| `/` | Joueur (téléphone) : pseudo, réponses, résultat, podium |
| `/ecran` | Projection (télévision) : QR code, question, résultats, podium |
| `/animateur` | Animateur (protégé par code) : lancer, révéler, suivant, mode automatique, retirer un joueur, rejouer |

Photo facultative à l'inscription (recadrée en carré, 128 px, quelques Ko, affichée sur l'écran et dans les classements). Bilan des scores et des bonnes réponses toutes les 5 questions (`JEU.bilanTousLes` dans `lib/config.ts`).

Rafraîchissement : interrogation toutes les 2 s. Score : 500 pts + jusqu'à 500 de bonus de rapidité, calculé côté serveur.

## Essayer en local

```bash
npm install
cp .env.example .env.local   # renseigner ANIMATEUR_CODE (12 caractères minimum)
npm run dev
```

Sans `DATABASE_URL`, tout reste en mémoire (développement seulement). Ouvre `/animateur`, `/ecran`, puis `/` sur un téléphone du même réseau.

## Mettre en ligne

Procédure détaillée : [DEPLOIEMENT.md](DEPLOIEMENT.md). Résumé :

1. Dépôt GitHub privé, puis nouveau projet Vercel indépendant.
2. Vercel > Storage : ajouter une base **Neon** dédiée au réveillon (ajoute `DATABASE_URL`).
3. Variables : `ANIMATEUR_CODE` (12 caractères minimum) et `SESSION_ID` (par exemple `reveillon-2027`).
4. Redéployer, puis ouvrir `/ecran` **à l'adresse de production** : le QR code reprend l'adresse de la page.
5. Les tables sont créées automatiquement au premier appel.

## Tester

```bash
npm run build && ANIMATEUR_CODE=un-code-de-12-car npx next start -p 3217
ANIMATEUR_CODE=un-code-de-12-car AUTO=1 node scripts/simulation.mjs http://localhost:3217
```

## Contenu : deux quiz au choix

L'animateur choisit le quiz dans le salon de `/animateur`.

- **Réveillon** : 100 questions (`lib/banques/reveillon.ts`), bilan toutes les 5 questions.
- **Musique et télé 1982-2010** : 60 questions en 6 manches de 10, bilan à la fin de chaque manche (`lib/banques/annees-80-2010.ts`). Blind tests 80, 90 et 2000-2010, génériques de séries, de dessins animés et d'émissions, culture musicale et télé. Les extraits sont lus sur `/ecran` par le lecteur officiel YouTube.

`npm run verifier` contrôle le format de tous les quiz (ids, choix, bonne réponse, extraits, questions de secours).

### Quiz musique et télé : fonctionnement

- **Écran** : clique une fois sur « activer le son » (salon, ou voile de l'extrait après un rechargement) : le navigateur n'autorise la lecture automatique qu'après un clic. Le lecteur est caché sous un voile « Écoute bien… » pour ne pas montrer le titre.
- **Animateur** : pause / reprise (le chrono est figé, les réponses sont fermées), « rejouer l'extrait », et « extrait en panne : question de secours » (chaque extrait a une question textuelle de remplacement ; les réponses déjà données sont effacées et le chrono repart).
- **Jouer aussi** : ouvre la page des joueurs (`/`) sur un second appareil ou un autre onglet.
- **Les extraits ne sont jamais envoyés aux téléphones** : seul `/api/etat?vue=ecran` contient l'identifiant vidéo, car il trahirait la réponse. Ce n'est pas un secret fort (quiconque ajoute `?vue=ecran` le lit) ; c'est une protection contre la triche involontaire.
- **Données** : `data/reveillon-2027.json` (60 questions, 18 champs dont URL YouTube, identifiant vidéo, début, fin, statut, question de secours). `lib/banques/annees-80-2010.ts` en est généré (`npm run pack:construire`) : ne le modifie pas à la main.

### Refaire ou corriger les vidéos

```bash
npm run pack:chercher       # cherche des candidats YouTube (métadonnées seulement, rien n'est téléchargé)
npm run pack:integration    # teste chaque candidat dans un vrai lecteur : seules les vidéos « ok » sont intégrables
npm run pack:construire     # reconstruit le JSON et le fichier TypeScript, puis : npm run verifier
```

**État actuel : 37 questions avec extrait lisible, 23 en texte** (10 prévues en texte, 13 dont aucune vidéo ne peut être intégrée : beaucoup de titres des grandes maisons de disques interdisent l'intégration, code YouTube 150). Plusieurs extraits sont des versions live ou des archives, pas l'enregistrement d'origine. Pour en retrouver, relance `npm run pack:chercher` puis `npm run pack:integration`, ajoute l'identifiant dans `CHOIX` (`construire-json.mjs`), puis `npm run pack:construire`.

Les plages (`debut`/`fin`) n'ont **pas été écoutées** : 45 s pour une chanson, début du générique pour un générique. Écoute chaque extrait avant la soirée et corrige `debut` / `fin` dans `scripts/pack-musique-tv/construire-json.mjs` si besoin.

Tests : `JOUEURS=4|6|8 ANIMATEUR_CODE=... node scripts/simulation-pack.mjs <url>` joue les 60 questions (réponses simultanées, reconnexion, pause, replay, secours, bilans de manche).

## Données personnelles

Le pseudo, la photo facultative (petit JPEG, affiché sur l'écran de la soirée) et les réponses sont conservés. L'animateur peut retirer un joueur dont la photo ne convient pas. Ne publie pas l'adresse du site : la photo d'un joueur est lisible par quiconque connaît son identifiant interne. « Tout effacer » dans `/animateur` supprime tout.
