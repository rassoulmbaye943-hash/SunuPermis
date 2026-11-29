# SunuPermis

Plateforme pédagogique consacrée au code de la route sénégalais. Le dépôt contient le site statique, les ressources pédagogiques, une API Express et des tests autonomes.

## Prérequis et installation

- Node.js 18 ou supérieur
- npm

```bash
npm install
cp .env.example .env
```

Configure ensuite les variables dans `.env` :

- `JWT_SECRET` : secret aléatoire d’au moins 32 caractères.
- `ADMIN_EMAIL` et `ADMIN_PASSWORD` : identifiants du compte administrateur initial.
- `DATABASE_URL` : facultative en développement local (le repository JSON est utilisé sinon), obligatoire en production.
- `DATABASE_URL_UNPOOLED` : utilisée uniquement par le script de migration; l’API se connecte avec `DATABASE_URL`.
- `NVIDIA_API_KEY` : facultative, nécessaire à l’assistant Raoul. Garde-la dans `.env` en local ou dans les variables d’environnement du serveur (par exemple Vercel), jamais dans le navigateur.
- `NVIDIA_MODEL` : modèle NVIDIA utilisé par Raoul; par défaut `nvidia/nemotron-3.5-lightning-30b-a3b`.
- `NVIDIA_TIMEOUT` : délai maximal de l’appel NVIDIA en millisecondes (20 000 par défaut).
- `CORS_ORIGINS` : domaines autorisés, séparés par des virgules.

Ne publie jamais `.env`, une clé API ou les données contenues dans `server/data/`.

Raoul utilise l’API NVIDIA `https://integrate.api.nvidia.com/v1/chat/completions`. Configure `NVIDIA_API_KEY` côté serveur avant de l’utiliser; aucun appel externe n’est requis pour lancer les tests.
Si tu utilisais Gemini auparavant, remplace `GEMINI_API_KEY` par `NVIDIA_API_KEY` dans ta configuration locale ou celle de l’hébergeur. L’ancienne variable Gemini n’est plus utilisée par le serveur.

## Lancer le site et l’API

```bash
npm start
```

Le serveur écoute sur `http://localhost:3000`, sert le site et expose les routes `/api`. Le premier compte administrateur est créé lors de sa première connexion réussie à `/api/admin/login`, avec les identifiants définis dans `.env`.

Pour le développement avec redémarrage automatique :

```bash
npm run dev
```

Sans `DATABASE_URL`, les données locales sont stockées dans `server/data/db.json` (créé au premier enregistrement). Ce stockage JSON sert uniquement au développement local : il n’est ni persistant ni adapté à la production serverless. En production, configure PostgreSQL avant le démarrage; l’API refuse de démarrer ou répond indisponible si la base ou son schéma manque.

Pour les étapes Vercel/Neon et le diagnostic de l’inscription, consulte le [guide de déploiement](docs/VERCEL-NEON.md).

## Vérification

```bash
npm run check
npm test
```

`npm run check` vérifie la syntaxe JavaScript du dépôt. `npm test` exécute une suite d’intégration isolée sur un port temporaire et une base temporaire ; elle ne nécessite ni serveur déjà lancé, ni compte ou données de l’utilisateur.

## Sécurité et production

- Les mots de passe sont hachés avec bcrypt et les jetons JWT expirent.
- L’adresse configurée dans `ADMIN_EMAIL` est réservée et ne peut pas être inscrite par le formulaire public.
- Les permissions sont relues depuis le repository à chaque requête protégée : suppression ou rétrogradation d’un compte révoque aussi ses anciens jetons.
- Les origines CORS et les limites de requêtes sont configurables côté serveur.
- Utilise HTTPS, une base de données robuste, des sauvegardes et un gestionnaire de secrets pour une mise en production.
- Une inscription réussie renvoie `201`; `400` signale des champs invalides, `409` une adresse déjà utilisée/réservée, `429` une limite de requêtes et `503` une configuration ou une base indisponible. En cas d’échec, relève le code HTTP et le message assaini de la réponse; ne partage jamais de secret.

Le contenu pédagogique est informatif : les règles applicables doivent être vérifiées auprès des organismes compétents et d’une auto-école agréée.
