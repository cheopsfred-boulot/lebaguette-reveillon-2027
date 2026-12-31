# Déploiement : Vercel + Neon (≈ 15 minutes)

Projet Vercel et base Neon **dédiés au réveillon**, sans lien avec tes autres projets.

## 0. Avant de commencer
- Un code animateur de 12 caractères minimum, difficile à deviner (garde-le dans ton gestionnaire de mots de passe).
- Aucun secret n'est dans le dépôt : `.env*` est ignoré, seul `.env.example` est versionné.

## 1. Neon : une base dédiée
1. console.neon.tech → **New Project** : nom `liveinteract-reveillon-2027`, région **AWS Europe (Frankfurt) `eu-central-1`** (proche de la région Vercel `fra1` fixée dans `vercel.json`).
2. Ne crée aucune table : l'application les crée seule au premier appel (`li_jeu`, `li_joueurs`, `li_reponses`).
3. Tu n'as pas à copier la chaîne de connexion si tu utilises l'intégration Vercel (étape 3).

## 2. GitHub
```bash
cd /home/fred/Documents/DATA/CLAUDE_CREATE/apps/liveinteract-reveillon-2027
git add -A && git commit -m "LiveInteract réveillon 2027"
git branch -M main
# crée un dépôt PRIVÉ vide sur github.com, puis :
git remote add origin git@github.com:<ton-compte>/liveinteract-reveillon-2027.git
git push -u origin main
```

## 3. Vercel
1. vercel.com → **Add New Project** → importe le dépôt. Next.js est reconnu : garde les réglages proposés.
2. Onglet **Storage** → **Connect Database** → **Neon** → choisis le projet de l'étape 1. Vercel ajoute `DATABASE_URL` à l'environnement *Production*.
   (Sans l'intégration : Settings → Environment Variables → `DATABASE_URL` = chaîne de connexion **pooled** de Neon.)
3. Settings → Environment Variables (Production) :
   | Variable | Valeur |
   | --- | --- |
   | `ANIMATEUR_CODE` | ton code, 12 caractères minimum |
   | `SESSION_ID` | `reveillon-2027` |
4. **Redéploie** (Deployments → ⋯ → Redeploy) : les variables ne s'appliquent qu'aux nouveaux déploiements.
5. Désactive la protection de déploiement pour la production si les téléphones demandent une connexion Vercel : Settings → Deployment Protection → *Standard Protection* ne doit pas s'appliquer au domaine de production.

## 4. Contrôle avant la soirée
1. Ouvre `https://<ton-projet>.vercel.app/animateur`, entre le code. Un message « Base Neon non reliée » signifie que `DATABASE_URL` manque ou que le redéploiement n'a pas eu lieu.
2. Lance la simulation (elle **efface** la partie de `SESSION_ID`, à faire AVANT l'arrivée des joueurs) :
   ```bash
   ANIMATEUR_CODE='<ton code>' AUTO=1 node scripts/simulation.mjs https://<ton-projet>.vercel.app
   ```
   Attendu : `Tout est OK` (23 vérifications, environ 40 s).
3. Ouvre `/ecran` sur la télévision à l'adresse de production, plein écran (F11) : le QR code reprend l'adresse de la page. Une adresse locale ou de prévisualisation donnerait un QR inutilisable.
4. Scanne ce QR code avec un téléphone en 4G, rejoins la partie, puis dans `/animateur` : **Tout effacer**.

## 5. Le soir même
- Animateur sur ton téléphone (`/animateur`), télévision sur `/ecran`.
- En cas de coupure : l'écran garde le dernier état et reprend seul. Les téléphones se reconnectent sans ressaisir le pseudo.
- Joueur gênant : **Retirer** dans `/animateur`.

## Dépannage
| Symptôme | Cause probable |
| --- | --- |
| « Base Neon non reliée » | `DATABASE_URL` absent, ou pas de redéploiement |
| « Définis ANIMATEUR_CODE » | variable absente ou < 12 caractères, puis redéployer |
| Téléphone qui demande une connexion Vercel | protection de déploiement active, ou QR imprimé depuis une adresse de prévisualisation |
| QR vers localhost | `/ecran` ouvert en local : rouvre-le à l'adresse de production |
| Réponses lentes | région Neon différente de `fra1` : vérifier les deux régions |

## Après la soirée
Supprime le projet Neon ou le projet Vercel pour effacer les pseudos et réponses, ou utilise **Tout effacer**.
