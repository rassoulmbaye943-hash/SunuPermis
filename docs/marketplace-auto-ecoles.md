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
3. L'apprenant complète les informations nécessaires et envoie une demande d'inscription. Le paiement reste indisponible tant que PayDunya n'a pas rouvert les inscriptions marchands.
4. Le serveur enregistre la demande sans initier de transaction ni débiter de moyen de paiement.
5. Aucun paiement n'est confirmé pendant la période de suspension.
6. Le dossier reste en attente du futur processus de paiement et de validation.
7. Le responsable accepte ou refuse le dossier. L'acceptation seule ne débloque pas les contenus : l'accès complet exige également un paiement confirmé côté serveur. Pendant la suspension actuelle, aucun dossier ne peut satisfaire cette condition de paiement.
8. Un refus déclenche une procédure de remboursement à suivre et à tracer ; il ne doit pas être présenté comme remboursé tant que le prestataire ne l'a pas confirmé.

### Commission

- Commission SunuPermis : **5 % du montant brut payé**, calculée avant les frais du prestataire.
- Part brute de l'auto-école : **95 % du montant payé**.
- Exemple pour 100 000 FCFA : 5 000 FCFA pour SunuPermis et 95 000 FCFA pour l'auto-école, avant frais de traitement.
- La commission et la part de l'auto-école sont enregistrées en XOF au moment de la création de la transaction ; elles ne doivent pas être recalculées avec un taux qui aurait changé ultérieurement.
- Les frais du prestataire doivent être affichés et leur prise en charge définie dans le contrat marchand. Le modèle visé est que la commission de 5 % reste calculée sur le brut, sans diminuer les 95 % de l'école.

## État d'implémentation actuel

- La page des offres propose maintenant un formulaire de demande d'inscription pour un apprenant connecté.
- Le serveur vérifie le compte apprenant, l'auto-école publiée, la catégorie proposée et un tarif composé d'un montant XOF unique et explicite.
- La demande est enregistrée en `pending_payment`. Le serveur calcule les montants 5 % / 95 % à partir du tarif enregistré, sans faire confiance au navigateur.
- Une demande existante active pour le même apprenant et la même école est réutilisée afin d'éviter les doublons.
- **Le paiement en ligne n'est pas encore activé** : aucune transaction n'est débitée, aucun webhook n'est traité et aucun contenu réservé n'est débloqué à cette étape.
- Les tarifs textuels, les fourchettes et les tarifs non chiffrés ne peuvent pas démarrer une inscription en ligne ; l'école doit d'abord renseigner un montant unique.

## Prestataire de paiement — intégration suspendue

PayDunya est le prestataire retenu pour une intégration future. Toutefois, les inscriptions de nouveaux marchands sont temporairement fermées. En conséquence :

- Aucun prestataire de paiement n'est actuellement activé.
- Aucun paiement réel, lien de paiement, webhook ou décaissement n'est déclenché par SunuPermis.
- Aucune clé API de paiement ni variable d'environnement de paiement ne doit être ajoutée tant que l'ouverture du compte marchand PayDunya n'est pas possible.
- L'intégration technique reste suspendue jusqu'à la réouverture des inscriptions et à la validation du compte marchand.
- Le mécanisme de redistribution 5 % / 95 % devra être confirmé par PayDunya avant son développement ou toute promesse de versement automatique.
- La préparation technique PayDunya est conservée séparément sur la branche `feature/paydunya-payment-preparation`.

Les règles commerciales restent inchangées : 5 % du montant brut pour SunuPermis et 95 % pour l'auto-école, avant frais éventuels du prestataire. Ces parts sont une règle métier et ne signifient pas qu'un partage ou décaissement est actuellement opérationnel.


## Espaces

### Apprenant
- Voir le statut de son inscription et le reçu.
- Consulter les contenus gratuits.
- Débloquer les contenus après validation du paiement et acceptation par l'école.

### Auto-école
- Modifier sa fiche et son tarif, sous réserve des règles de validation SunuPermis.
- Consulter ses inscriptions et leurs statuts. La gestion des règlements, paiements et commissions restera inactive tant que PayDunya n'est pas opérationnel.
- Accepter/refuser une inscription avec motif.
- Voir la progression des apprenants inscrits (quiz, examens, cours), sans accéder aux données privées inutiles.

### Administration SunuPermis
- Vérifier les auto-écoles et leurs justificatifs.
- Consulter les dossiers et préparer les contrôles administratifs. Les fonctions de règlement, transactions, remboursements et commissions resteront inactives pendant la suspension.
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

La mise en service réelle nécessite la réouverture des inscriptions marchands PayDunya, la validation du compte SunuPermis, la confirmation écrite du mécanisme de redistribution 5 % / 95 %, puis une intégration et des tests dédiés. Jusqu'à ces validations, aucun paiement, webhook, décaissement ni secret de paiement ne doit être activé. Aucun secret ne doit être envoyé dans une conversation ou commité dans Git.
