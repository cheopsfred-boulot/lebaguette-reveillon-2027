# Consignes pour un agent de code

- Next.js App Router, TypeScript strict, CSS dans `app/globals.css`. Pas de nouvelle dépendance sans raison.
- Textes en français, le joueur est tutoyé.
- Réglages : `lib/config.ts`. Questions : `lib/questions.ts`. Accès base : `lib/store.ts` uniquement. Règles du jeu : `lib/jeu.ts`, score : `lib/score.ts`.
- Le score se calcule uniquement côté serveur (`lib/jeu.ts`, `enregistrerReponse`). Ne jamais envoyer `bonne` au navigateur avant la révélation, ni importer `lib/questions.ts` dans un composant client.
- Toute donnée reçue est validée dans `app/api/*/route.ts`.
- `/ecran` se lit à 10 mètres : tailles en `--u`, sans défilement, testé en 1280x720 et 1920x1080.
- Avant de livrer : `npm run build`, puis `ANIMATEUR_CODE=... node scripts/simulation.mjs <url>` sur un serveur lancé.
