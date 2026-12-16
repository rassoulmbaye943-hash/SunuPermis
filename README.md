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
- `GROQ_API_KEY` : facultative, nécessaire à l’assistant Raoul. Garde-la dans `.env` en local ou dans les variables d’environnement du serveur (par exemple Vercel), jamais dans le navigateur.
- `GROQ_MODEL` : modèle Groq de Raoul; par défaut `openai/gpt-oss-20b`.
- `GROQ_TIMEOUT` : délai maximal de l’appel Groq en millisecondes (20 000 par défaut).
- `ELEVENLABS_API_KEY`, `ELEVENLABS_STT_MODEL`, `ELEVENLABS_TTS_MODEL`, `ELEVENLABS_VOICE_ID_FR` et `ELEVENLABS_VOICE_ID_WO` : configuration facultative de la transcription et de la voix de Raoul. Les identifiants restent côté serveur.
- `RAOUL_STT_PRIMARY_LANGUAGE` : `wo` par défaut pour le public sénégalais, ou `fr`; l’autre langue est déclarée comme langue secondaire pour les phrases mixtes.
- `CORS_ORIGINS` : domaines autorisés, séparés par des virgules.

Ne publie jamais `.env`, une clé API ou les données contenues dans `server/data/`.

Si ElevenLabs est configuré, Raoul peut transcrire les messages vocaux et répondre avec une voix française ou wolof distincte. Sans cette configuration, le chat écrit reste disponible et la lecture française peut utiliser la voix native du navigateur lorsqu’elle est prise en charge. La qualité du wolof parlé dépend à la fois de Scribe, de la voix wolof configurée et d’une validation par un locuteur natif.

Raoul utilise l’API Groq compatible OpenAI `https://api.groq.com/openai/v1/chat/completions`. Configure `GROQ_API_KEY` côté serveur avant de l’utiliser; le modèle par défaut est `openai/gpt-oss-20b`. Aucun appel externe n’est requis pour lancer les tests.
Les anciennes variables `NVIDIA_API_KEY`, `NVIDIA_MODEL` et `GEMINI_API_KEY` ne sont plus utilisées par le serveur.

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
