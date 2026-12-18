# Marketplace SunuPermis — auto-écoles partenaires

## Modèle commercial validé

SunuPermis ne vend pas d'abonnement premium. La navigation générale du site reste accessible aux comptes gratuits. Les contenus pédagogiques avancés sont débloqués lorsqu'un apprenant a payé son inscription auprès d'une auto-école partenaire et que cette auto-école a validé son dossier.

### Accès apprenant

- Compte gratuit : accès aux pages publiques et aux cours libres, quota limité de quiz, sélection limitée de panneaux et de vidéos.
- Contenus réservés : quiz complets, banque complète de panneaux, examens blancs et vidéos premium.
- Les contenus verrouillés sont annoncés clairement dans l'interface.
- L'API applique les restrictions côté serveur.
- L'accès complet est accordé uniquement pour une inscription dont le paiement a été confirmé par le prestataire ET dont le statut est `approved` après validation de l'auto-école.

### Inscription et validation

1. L'apprenant connecté sélectionne une auto-école publiée.
2. SunuPermis affiche le tarif d'inscription structuré en XOF, les documents requis et les conditions.
3. L'apprenant complète les informations nécessaires et démarre le paiement.
4. Le serveur crée une inscription et une transaction en attente, puis initialise le paiement auprès de PayDunya.
5. Le serveur confirme le paiement via IPN vérifié et contrôle du statut auprès de l'API PayDunya. Un retour navigateur seul ne suffit jamais.
6. Une fois payé, le dossier apparaît dans l'espace privé de l'auto-école avec le statut « À valider ».
7. Le responsable accepte ou refuse le dossier. L'acceptation débloque les contenus réservés.
8. Un refus déclenche une procédure de remboursement à suivre et à tracer ; il ne doit pas être présenté comme remboursé tant que PayDunya ne l'a pas confirmé.

### Commission

- Commission SunuPermis : **5 % du montant brut payé**, calculée avant les frais du prestataire.
- Part brute de l'auto-école : **95 % du montant payé**.
- Exemple pour 100 000 FCFA : 5 000 FCFA pour SunuPermis et 95 000 FCFA pour l'auto-école, avant frais de traitement.
- La commission et la part de l'auto-école sont enregistrées en XOF au moment de la création de la transaction ; elles ne sont pas recalculées avec un taux qui aurait changé ultérieurement.
- Les frais PayDunya et les éventuels frais de redistribution doivent être confirmés et leur prise en charge définie avant la production. La règle commerciale 5/95 ne change pas sans décision explicite.

## État d'implémentation actuel

- Le formulaire de demande d'inscription existe pour un apprenant connecté.
- Le serveur vérifie le compte apprenant, l'auto-école publiée, la catégorie proposée et un tarif composé d'un montant XOF unique et explicite.
- La demande est enregistrée en `pending_payment`. Le serveur calcule les montants 5 % / 95 % à partir du tarif enregistré, sans faire confiance au navigateur.
- Une demande active existante pour le même apprenant et la même école est réutilisée afin d'éviter les doublons.
- **Le paiement en ligne n'est pas encore activé** : aucune transaction n'est débitée, aucun webhook/IPN n'est traité et aucun contenu réservé n'est débloqué par un simple retour de paiement.
- Les tarifs textuels, les fourchettes et les tarifs non chiffrés ne peuvent pas démarrer une inscription en ligne ; l'école doit d'abord renseigner un montant unique.

## Paiements suspendus — PayDunya en attente de réouverture des inscriptions

**Décision actuelle : aucun paiement en ligne ne doit être activé.** Les inscriptions marchands PayDunya sont temporairement fermées. L'intégration est donc mise en pause jusqu'à leur réouverture et à la validation du compte marchand SunuPermis. PayDunya reste le prestataire envisagé en priorité, en remplacement de Flutterwave, mais il n'est pas considéré comme opérationnel ni disponible à ce stade.

La préparation documentaire décrit à titre prévisionnel l'API **Paiement et Redirection (PAR / Checkout Invoice)**. Elle ne constitue pas une intégration active et ne doit déclencher aucun encaissement, aucune redirection de paiement ni aucun transfert.

La documentation PayDunya décrit séparément :
- PAR / Checkout Invoice : création d'une facture et redirection du client vers la page de paiement.
- IPN : notification serveur-à-serveur permettant de confirmer l'état final du paiement.
- PER (Paiement et Redistribution) : transfert de fonds vers des comptes clients PayDunya partenaires, à activer explicitement dans la configuration de l'application.

**Point important sur le partage 5/95 :** la documentation présente PER comme une API de redistribution distincte du paiement initial, et non comme une garantie de partage atomique au moment du Checkout. L'implémentation doit donc traiter le paiement puis la redistribution comme deux opérations serveur distinctes, avec états, journal d'audit, reprises idempotentes et rapprochement. Avant d'activer les paiements réels, PayDunya doit confirmer par écrit l'éligibilité du compte marchand, l'ouverture/validation des comptes bénéficiaires des auto-écoles, les frais, les limites, les délais et la procédure de remboursement. Ne jamais annoncer un versement automatique instantané 95/5 tant que ces points ne sont pas validés.

### Architecture d'intégration prévue

- Un module serveur dédié PayDunya isolera les appels HTTP et la configuration du prestataire ; aucune clé secrète ne sera envoyée au navigateur.
- Création de facture uniquement depuis le serveur, avec montant XOF calculé à partir du tarif stocké en base et référence interne unique.
- Les URL de retour (succès/annulation) ne valideront jamais seules une transaction.
- L'IPN sera traité sur une route dédiée : vérification du hash selon la documentation PayDunya, validation du token et du montant par vérification serveur-à-serveur, contrôle de la référence interne et traitement idempotent.
- Le paiement ne passera à `successful` qu'après confirmation vérifiée par PayDunya.
- Le dossier passera à `pending_validation` après confirmation du paiement. L'accès pédagogique complet exigera toujours en plus le statut d'inscription `approved`.
- Les transferts PER 5 % / 95 % seront suivis séparément du statut de paiement. Une redistribution échouée ne devra ni marquer le paiement comme échoué ni provoquer un second débit client.
- Les remboursements et les redistributions feront l'objet d'états séparés et d'un rapprochement avant clôture.
- Les clés d'API resteront dans les variables d'environnement Vercel, jamais dans Git, la base de données ou le navigateur. Aucune variable Vercel ne sera ajoutée ou modifiée avant validation des noms exacts et accord de l'utilisateur.

### Conditions de reprise après réouverture des inscriptions

1. Confirmation officielle de la réouverture des inscriptions marchands PayDunya.
2. Compte marchand SunuPermis accepté et activé par PayDunya.
3. Application API créée en **mode TEST**.
3. Clés de test disponibles dans le tableau de bord (ne jamais les transmettre dans le chat).
4. Fonction PER explicitement activée si PayDunya autorise le modèle de redistribution pour le compte.
5. Informations sur les comptes bénéficiaires et exigences de vérification des auto-écoles confirmées par PayDunya.
6. URL IPN publique HTTPS configurée pour le projet.
7. Tests de bout en bout réalisés en sandbox avant toute activation live.

## Espaces

### Apprenant
- Voir le statut de son inscription et le reçu.
- Consulter les contenus gratuits.
- Débloquer les contenus après confirmation du paiement et acceptation par l'école.

### Auto-école
- Modifier sa fiche et son tarif, sous réserve des règles de validation SunuPermis.
- Gérer son profil de règlement.
- Voir les paiements, la commission, sa part et les inscriptions.
- Accepter/refuser une inscription avec motif.
- Voir la progression des apprenants inscrits (quiz, examens, cours), sans accéder aux données privées inutiles.

### Administration SunuPermis
- Vérifier les auto-écoles et leurs justificatifs.
- Activer/désactiver les comptes de règlement.
- Consulter les transactions, redistributions, remboursements, commissions et litiges.
- Suspendre une école et gérer les contenus gratuits/limites.
- Auditer chaque événement de paiement, redistribution et décision d'inscription.

## États métier

- Inscription : `pending_payment` → `pending_validation` → `approved` ou `rejected`.
- Paiement : `pending`, `successful`, `failed`, `cancelled`, `refunded`.
- Redistribution : à définir séparément (par exemple `pending`, `processing`, `successful`, `failed`, `reversed`) après confirmation des statuts réellement retournés par PER.
- Une transaction et un événement IPN ne peuvent pas être traités deux fois : références et événements prestataire idempotents.
- Une inscription refusée après paiement passe par `refund_pending`, puis `refunded` uniquement après confirmation du remboursement.

## Protection et conformité

- Calcul des montants et de la commission exclusivement côté serveur.
- Vérification du hash IPN, puis vérification de la transaction côté serveur.
- Idempotence sur les références, tokens de facture et événements prestataire.
- Autorisation par rôle et par auto-école : une école ne peut voir que ses propres apprenants.
- Journal d'audit des paiements, redistributions, commissions, validations et remboursements.
- Politique de confidentialité, conditions de service, contrat partenaire et politique de remboursement à publier avant la mise en production.
- Ne jamais collecter les numéros de carte ou codes secrets Mobile Money dans SunuPermis.

## Mise en production — blocages externes

La reprise de l'intégration est suspendue jusqu'à la réouverture des inscriptions marchands PayDunya. D'ici là, aucun prestataire de paiement n'est configuré, aucun paiement réel ou sandbox n'est lancé, aucune clé de paiement n'est requise et aucune transaction ne doit être débitée. Après réouverture, il faudra obtenir l'accord de PayDunya sur le modèle marketplace et PER, confirmer les frais et remboursements, puis réussir les tests sandbox et les contrôles de sécurité avant toute activation. Aucun secret ne doit être envoyé dans une conversation ou commité dans Git.
