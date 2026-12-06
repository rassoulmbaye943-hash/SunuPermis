# Auto-écoles partenaires, vérification et offres

## Parcours auto-école

La page `espace-auto-ecole.html` propose la création d'un compte et la connexion. Le dépôt comprend les informations commerciales et pédagogiques, le tarif communiqué par l'établissement, ses coordonnées géographiques, ses modes de paiement et les justificatifs.

### Justificatifs du dossier

- **Obligatoires :** numéro NINEA; numéro et copie de l'agrément; adresse figurant sur l'agrément; date de délivrance de l'agrément.
- **À fournir si applicable :** numéro RCCM.
- La **copie de l'agrément** est téléversée en PDF, JPG ou PNG (maximum 2 Mo). Elle et le NINEA sont demandés pour l'identification et la vérification administrative; l'administrateur conserve la décision de validation.
- Le logo est facultatif (PNG, JPG ou WebP, maximum 512 Ko). Il ne paraît publiquement qu'une fois la fiche vérifiée.

Le formulaire demande aussi le nom de l'auto-école, le téléphone, l'adresse e-mail et un mot de passe, le nom du responsable, l'adresse physique, la région, la ville/commune, le lien Google Maps et les coordonnées latitude/longitude, le tarif, la durée de formation, les documents nécessaires aux apprenants, les catégories de permis, les horaires, les modes de paiement (Espèces, Wave, Orange Money) et la possibilité de paiement échelonné.

1. **Inscription :** l'établissement dépose les renseignements et justificatifs, puis reçoit une référence de dossier et peut se reconnecter à son compte.
2. **Vérification :** l'administrateur SunuPermis examine les informations et consulte les justificatifs privés depuis l'administration.
3. **Décision :** les états enregistrés sont `en_attente`, `verifiee` ou `rejetee`. Un motif est requis pour le rejet.
4. **Publication :** seule une fiche `verifiee` apparaît dans l'annuaire et sur la carte. La décision `rejetee` reste privée et le motif est présenté dans le compte partenaire.

## Stockage et accès

- En local, le repository persiste les dossiers dans `server/data/db.json`; le mot de passe est haché. Les justificatifs sont conservés en privé dans la base locale et jamais inclus dans la réponse de l'annuaire.
- En environnement PostgreSQL (`DATABASE_URL`), les dossiers sont enregistrés dans `sp_auto_ecoles` et les fichiers séparés dans `sp_auto_ecole_files`. Appliquer le schéma avec `npm run db:migrate` avant d'utiliser ces routes dans un déploiement PostgreSQL.
- Le catalogue public ne renvoie que les établissements vérifiés. Les métadonnées de justificatifs et le téléchargement des dossiers sont réservés à l'administration authentifiée.
- La limite actuelle d'inscription est de 8 tentatives par adresse IP et par heure. La soumission API accepte un corps JSON jusqu'à 4 Mo.

## Carte et page des offres

`carte-senegal.html` charge le catalogue public, permet de choisir une région et affiche les écoles vérifiées qui y sont disponibles. La fiche présente les coordonnées, le lien Google Maps, le tarif et les renseignements que l'établissement a déclarés.

La sélection d'une auto-école enregistrée dans le navigateur conduit à `offres.html`; cette page recharge le catalogue et vérifie que cette sélection existe encore avant d'afficher le tarif déclaré et les informations de l'établissement. Sans sélection valide, elle propose de retourner à la carte. Il s'agit d'un contrôle de parcours côté interface, pas d'une autorisation de sécurité ou d'un paiement en ligne.

## Vérification locale

- `npm run check` : syntaxe JavaScript et références des scripts/pages.
- `npm test` : tests automatiques existants et tests du parcours API auto-école (dépôt, données publiques/privées, session, vérification admin et publication).
