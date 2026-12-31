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

## Contenu

100 questions dans `lib/questions.ts` (culture générale, années 80 à 2026, musique et cinéma, réveillon, vrai ou faux, devinettes, insolite). Ajoute les tiennes avec `c(...)` ou `vf(...)`, par exemple pour la famille et les amis.

## Données personnelles

Le pseudo, la photo facultative (petit JPEG, affiché sur l'écran de la soirée) et les réponses sont conservés. L'animateur peut retirer un joueur dont la photo ne convient pas. Ne publie pas l'adresse du site : la photo d'un joueur est lisible par quiconque connaît son identifiant interne. « Tout effacer » dans `/animateur` supprime tout.
