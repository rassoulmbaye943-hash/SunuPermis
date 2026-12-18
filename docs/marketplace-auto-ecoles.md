# Marketplace SunuPermis — auto-écoles partenaires

## Modèle commercial validé

SunuPermis ne vend pas d'abonnement premium. La navigation générale du site reste accessible aux comptes gratuits. Les contenus pédagogiques avancés sont débloqués lorsqu'un apprenant a payé son inscription auprès d'une auto-école partenaire et que cette auto-école a validé son dossier.

### Accès apprenant

- Compte gratuit : accès aux pages publiques et aux cours libres, quota limité de quiz, sélection limitée de panneaux et de vidéos.
- Contenus réservés : quiz complets, banque complète de panneaux, examens blancs et vidéos premium.
- Les contenus verrouillés sont annoncés clairement dans l'interface (cadenas, voile/flou et appel à choisir une auto-école).
- L'API doit appliquer les restrictions côté serveur. Masquer seulement des éléments dans le navigateur ne constitue pas une protection.
- L'accès complet est accordé uniquement pour une inscription dont le paiement a été confirmé par le prestataire ET dont le statut est `approved` après validation de l'auto-école.

### Inscription et validation

1. L'apprenant connecté sélectionne une auto-école publiée.
2. SunuPermis affiche le tarif d'inscription structuré en XOF, les documents requis et les conditions.
3. L'apprenant complète les informations nécessaires et démarre le paiement.
4. Le serveur crée une inscription et une transaction en attente, puis initialise le paiement auprès du prestataire.
5. Le serveur confirme le paiement par vérification serveur-à-serveur et webhook signé. Un retour navigateur seul ne suffit jamais.
6. Une fois payé, le dossier apparaît dans l'espace privé de l'auto-école avec le statut « À valider ».
7. Le responsable accepte ou refuse le dossier. L'acceptation débloque les contenus réservés.
8. Un refus déclenche une procédure de remboursement à suivre et à tracer ; il ne doit pas être présenté comme remboursé tant que le prestataire ne l'a pas confirmé.

### Commission

- Commission SunuPermis : **10 % du montant brut payé**, calculée avant les frais du prestataire.
- Part brute de l'auto-école : **90 % du montant payé**.
- Exemple pour 100 000 FCFA : 10 000 FCFA pour SunuPermis et 90 000 FCFA pour l'auto-école, avant frais de traitement.
- La commission et la part de l'auto-école sont enregistrées en XOF au moment de la création de la transaction ; elles ne doivent pas être recalculées avec un taux qui aurait changé ultérieurement.
- Les frais du prestataire doivent être affichés et leur prise en charge définie dans le contrat marchand. Le modèle visé est que la commission de 10 % reste calculée sur le brut, sans diminuer les 90 % de l'école.

## Prestataire de paiement envisagé

**Flutterwave** est le candidat technique prioritaire à valider : sa documentation décrit les paiements Wave et Orange Money au Sénégal (XOF), les transferts et les split payments vers des sous-comptes bancaires. Le compte marchand doit être approuvé et l'éligibilité marketplace/split pour le Sénégal confirmée avant toute transaction réelle.

- Chaque auto-école doit être vérifiée avant l'activation de son sous-compte de règlement.
- Le serveur doit créer/associer le sous-compte du bénéficiaire et configurer la commission de plateforme à 10 %.
- Les identifiants secrets Flutterwave restent uniquement dans les variables d'environnement Vercel.
- La base ne conserve que l'identifiant du sous-compte du prestataire, jamais les identifiants bancaires complets ni les clés API.
- Les paiements restent en mode test jusqu'à validation du compte marchand, des règlements bancaires, des remboursements, des frais et des webhooks.

## Espaces

### Apprenant
- Voir le statut de son inscription et le reçu.
- Consulter les contenus gratuits.
- Débloquer les contenus après validation du paiement et acceptation par l'école.

### Auto-école
- Modifier sa fiche et son tarif, sous réserve des règles de validation SunuPermis.
- Gérer son profil de règlement.
- Voir les paiements, la commission, sa part et les inscriptions.
- Accepter/refuser une inscription avec motif.
- Voir la progression des apprenants inscrits (quiz, examens, cours), sans accéder aux données privées inutiles.

### Administration SunuPermis
- Vérifier les auto-écoles et leurs justificatifs.
- Activer/désactiver les comptes de règlement.
- Consulter les transactions, remboursements, commissions et litiges.
- Suspendre une école et gérer les contenus gratuits/limites.
- Auditer chaque événement de paiement et chaque décision d'inscription.

## États métier

- Inscription : `pending_payment` → `pending_validation` → `approved` ou `rejected`.
- Paiement : `pending`, `successful`, `failed`, `cancelled`, `refunded`.
- Une transaction réussie ne peut pas être créditée deux fois : références et événements prestataire idempotents.
- Une inscription refusée après paiement passe par `refund_pending`, puis `refunded` uniquement après confirmation du remboursement.

## Protection et conformité

- Calcul des montants et de la commission exclusivement côté serveur.
- Vérification cryptographique des webhooks et vérification de transaction côté serveur.
- Idempotence sur les références et événements prestataire.
- Autorisation par rôle et par auto-école : une école ne peut voir que ses propres apprenants.
- Journal d'audit immuable pour paiements, commissions, validations et remboursements.
- Politique de confidentialité, conditions de service, contrat partenaire et politique de remboursement à publier avant la mise en production.
- Ne jamais collecter les numéros de carte ou codes secrets Mobile Money dans SunuPermis.

## Mise en production — blocages externes

La mise en service réelle nécessite que le propriétaire de SunuPermis ouvre/valide le compte marchand Flutterwave, fournisse les clés de test via les variables Vercel, puis fasse valider le modèle de marketplace et les règlements directs aux comptes bancaires des auto-écoles. Aucun secret ne doit être envoyé dans une conversation ou commité dans Git.
