# Déploiement Vercel, Neon et Groq

Ce guide décrit le contrat du code local; il ne confirme pas l’état actuel des paramètres Vercel ou Neon. Aucune valeur d’environnement ne doit être copiée dans Git, le navigateur, les journaux ou le chat.

## Architecture attendue

- Vercel transmet les requêtes `/api/*` au handler `api/[...path].js`, qui charge l’application Express.
- En production, `DATABASE_URL` est obligatoire et l’application utilise PostgreSQL (`server/lib/postgres-repository.js`). Le repository JSON dans `server/data/db.json` est réservé au développement local.
- L’API vérifie que les dix tables attendues existent avant de servir les routes, y compris les deux tables nécessaires à la vérification par e-mail. Les migrations ne s’exécutent pas automatiquement au démarrage.
- Raoul utilise le fournisseur Groq côté serveur. `GROQ_API_KEY` n’est utile que pour cette fonctionnalité; aucune clé ne doit être placée dans le code client.

## Variables à configurer

Configure-les dans les variables protégées du bon projet et du bon environnement Vercel. Vérifie les noms et les statuts dans l’interface sans copier les valeurs dans un terminal partagé ou un ticket.

| Variable | Usage |
| --- | --- |
| `DATABASE_URL` | Obligatoire pour l’API de production. Doit viser la base PostgreSQL qui contient le schéma SunuPermis. |
| `JWT_SECRET` | Obligatoire pour l’inscription et la connexion; au moins 32 caractères aléatoires. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Nécessaires à la connexion administrateur; l’adresse est réservée à l’inscription publique. |
| `CORS_ORIGINS` | Origines du site autorisées, séparées par des virgules. Ajoute tout domaine personnalisé utilisé. Le code autorise toujours `https://sunupermis.vercel.app`; si cette variable est absente, les origines localhost sont utilisées par défaut. |
| `GROQ_API_KEY` | Facultative pour l’inscription; requise seulement si Raoul doit appeler Groq. À enregistrer comme secret côté serveur. |
| `GROQ_MODEL` | Facultative; modèle Groq de Raoul. Par défaut `openai/gpt-oss-20b`. |
| `GROQ_TIMEOUT` | Facultative; délai maximal en millisecondes (20 000 par défaut). |
| `BREVO_API_KEY` | Clé API Brevo, à enregistrer comme secret côté serveur. Prioritaire pour l'envoi des codes OTP de connexion et de suppression. |
| `EMAIL_FROM` | Adresse expéditrice vérifiée/authentifiée dans Brevo (domaine et expéditeur validés). |
| `EMAIL_FROM_NAME` | Facultative; nom affiché comme expéditeur. Par défaut `SunuPermis`. |
| `SMS_SENDER` | Identifiant expéditeur SMS Brevo. Par défaut `SunuPermis`; doit être autorisé/enregistré par Brevo pour le Sénégal. |
| `RESEND_API_KEY` | Ancienne solution conservée temporairement en secours pour les e-mails si `BREVO_API_KEY` n'est pas configurée. Resend ne sert pas aux SMS. |
| `DATABASE_URL_UNPOOLED` | Utilisée par `npm run db:migrate` en priorité; l’API utilise `DATABASE_URL`. |

`DATABASE_URL` ou `JWT_SECRET` absente/invalide peut faire échouer l’inscription. Le fichier `.env.example` doit rester un exemple sans secret; les valeurs réelles restent dans `.env` local (ignoré par Git) ou dans l’interface protégée de l’hébergeur.

## Préparation de la base

1. Dans Neon, confirme le projet, la branche et la base ciblés avant toute migration.
2. Applique `server/data/schema.sql` à la base de production autorisée. Il crée les tables et index requis avec `IF NOT EXISTS`; il n’importe aucune donnée locale. La mise à jour ajoute aussi la colonne `sp_users.phone` et son index unique partiel; les comptes existants gardent un numéro vide et peuvent toujours recevoir leurs codes par e-mail.
3. Ne lance pas `npm run db:migrate` à l’aveugle : ce script charge le `.env` local. Vérifie la cible de connexion par une voie protégée avant toute exécution.
4. Vérifie que `sp_users`, `sp_admins`, `sp_progress`, `sp_questions`, `sp_inscriptions`, `sp_messages`, `sp_auto_ecoles`, `sp_auto_ecole_files`, `sp_email_otp_challenges` et `sp_trusted_devices` existent. Le serveur ne crée pas ces tables automatiquement.

## Avant et après déploiement

- Pour activer les SMS, il faut aussi un compte Brevo autorisé à envoyer des SMS transactionnels au Sénégal, un expéditeur SMS approuvé et des crédits SMS disponibles. Tant que ces conditions ne sont pas réunies, sélectionne l’e-mail. Le code ne bascule pas silencieusement vers l’e-mail après un échec SMS.
- Vérifie que les variables requises sont présentes pour l’environnement que tu vas publier, puis déploie la version souhaitée depuis Vercel. Ce dépôt ne réalise pas le déploiement.
- Contrôle `GET /api/health` : une réponse `200` avec `status: "ok"` indique que le repository répond; `503` signifie que le service de données est indisponible.
- Teste l’inscription et la connexion d’abord sur une préproduction avec une adresse de test contrôlée, puis supprime ce compte de test si nécessaire.
- Vérifie aussi le parcours OTP : nouvel appareil = code e-mail; appareil reconnu = connexion sans code; suppression = mot de passe + code e-mail à chaque fois. Après changement du mot de passe, les appareils reconnus sont révoqués et devront refaire une vérification e-mail.
- Les limites de requêtes actuelles sont conservées en mémoire du processus Node. Sur Vercel serverless, elles ne constituent pas une protection globale partagée entre toutes les instances; une limitation centralisée dans la base sera une amélioration distincte à planifier. N’effectue pas un test qui crée un compte dans les données réelles sans autorisation.
- Teste `/api/raoul` séparément seulement si cette fonctionnalité est activée; son échec n’empêche pas l’inscription.

## Diagnostic de l’inscription

Pour `POST /api/users/register`, les résultats attendus sont :

- `201` : compte créé et jeton retourné;
- `400` : champs invalides (nom, adresse e-mail ou mot de passe);
- `409` : adresse déjà utilisée ou réservée à l’administrateur;
- `429` : limite de requêtes atteinte;
- `503` : configuration d’authentification ou repository indisponible. Vérifie `JWT_SECRET`, `DATABASE_URL`, la connectivité de la base et la présence du schéma.

Si le navigateur n’affiche qu’une erreur réseau, vérifie dans **Réseau** le statut HTTP et le champ `erreur` de la réponse, en masquant l’adresse e-mail et toute donnée personnelle. Une origine manquante dans `CORS_ORIGINS` peut aussi bloquer un domaine personnalisé. Ne partage jamais un jeton, un mot de passe, une clé API ou une URL de base contenant des identifiants.

Les codes e-mail utilisent Brevo dès que `BREVO_API_KEY` est configurée; l'ancienne intégration Resend reste temporairement disponible en secours. Les vérifications locales disponibles sont `npm run check` et `npm test`; elles ne valident ni l’instance Vercel, ni Neon, ni les variables de production.

## Références

- [Express sur Vercel](https://vercel.com/docs/frameworks/backend/express)
- [Configuration du projet Vercel](https://vercel.com/docs/project-configuration/vercel-json)
- [Documentation Neon](https://neon.com/docs)
