# IT Support Site

Site minimal pour présenter des problèmes rencontrés par les utilisateurs et les solutions proposées par le support IT. Permet aussi à un utilisateur d'enregistrer son problème via un formulaire.

Prérequis
- Node.js 14+

Installation

```bash
cd it-support-site
npm install
# le projet utilise express-session pour la partie admin sécurisée
npm install express-session
npm start
```

Le serveur écoute par défaut sur http://localhost:3000

## Déploiement sur Render

### Étapes de déploiement

1. **Préparer le repo**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/votre-nom/it-support-site.git
   git push -u origin main
   ```

2. **Sur Render.com**
   - Connectez-vous avec votre compte GitHub
   - Cliquez sur "New" → "Web Service"
   - Sélectionnez votre repo
   - Render détectera automatiquement Node.js et installera les dépendances

3. **Variables d'environnement**
   - Dans les paramètres Render, ajoutez :
     - `ADMIN_PASSWORD` : votre mot de passe d'admin
     - `SESSION_SECRET` : une clé de session sécurisée
     - `NODE_ENV` : production

4. **Déployer**
   - Cliquez sur "Deploy"
   - Votre site sera accessible à l'URL fournie par Render

Routes principales
- `/` : liste des problèmes et solutions (nouveau design moderne)
- `/submit` : formulaire pour un cas particulier (stylé), demande les noms, prénom, titre, description et e‑mail optionnel
- `/admin` : interface d'administration (accès protégé par mot de passe)
- `/submissions` : (JSON) voir les soumissions enregistrées

Un lien vers la page admin est visible dans la barre de navigation. L'administrateur doit se connecter avec le mot de passe défini par la variable d'environnement `ADMIN_PASSWORD` (par défaut `admin123`).

**Remplacement du logo** : le fichier `public/logo.svg` contient une image d'exemple. Remplacez-le par votre propre logo (SVG, PNG, etc.) ou modifiez le chemin dans les en-têtes des templates si nécessaire.
Stockage
Les soumissions sont enregistrées dans `data/submissions.json`.

Améliorations possibles
- Passage à une base de données (SQLite, Postgres)
- Gestion avancée des soumissions (état, édition, suppression)
- Autorisation fine pour plusieurs comptes administrateurs
- Mise en production du style CSS ou utilisation d'un framework (Bootstrap, Tailwind)

