# Plan de test EasyBooking

Le sujet fixe un minimum de quatre familles de dix cas. Le projet retient cinq familles et vise 50 cas automatisés. Les résultats d’exécution seront consignés dans la fiche de tests avec la version de l’application et la preuve correspondante.

## Périmètre et risques

- **Compte et session** · Valider les données d’inscription, l’unicité de l’e-mail, le stockage du mot de passe, la connexion et l’invalidation à la déconnexion.
- **Chambres et créneaux** · Vérifier le nom, la capacité et la disponibilité par date. Une chambre réservée sur un créneau reste disponible sur ses autres créneaux libres.
- **Réservation** · Vérifier la confirmation d’un créneau futur d’une heure, de 08 h à 18 h, en heure de Paris. Les confirmations concurrentes ne produisent qu’une réservation.
- **Historique** · Vérifier la distinction entre réservations passées et futures, la confidentialité et l’état vide pour un nouveau compte.

## Environnement et données

Docker Compose initialise la base PostgreSQL de test avec le même schéma que le développement. Jest couvre les règles métier. Jest et Supertest appellent Express et la base de test pour l’intégration et la sécurité. Cypress vérifie les parcours depuis l’interface sur un serveur branché sur la base de test. k6 mesure les temps de réponse de l’API avec un jeu de données et un profil de charge documentés.

Les tests d’inscription utilisent des adresses distinctes dans `example.com`. Les tests de disponibilité créent une chambre et un créneau occupé dans la base de test, puis les retirent à la fin du scénario. Les tests de réservation utiliseront des comptes et des chambres identifiables, ainsi que des créneaux passés et futurs. Les dates de référence seront fixées avant l’exécution des cas sensibles aux limites horaires.

## Catalogue

| Cas | Unitaire · Jest                                | Intégration · Jest et Supertest                                    | Sécurité · Jest, Supertest et Cypress                              | Bout en bout · Cypress                                  |
| --- | ---------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------- |
| 01  | `UT-01` E-mail valide accepté                  | `IT-01` Compte créé en base                                        | `ST-01` Hash Argon2id vérifiable                                   | `E2E-01` Inscription et confirmation visibles           |
| 02  | `UT-02` E-mail invalide refusé                 | `IT-02` Adresse déjà utilisée, conflit                             | `ST-02` Réponse limitée aux données publiques                      | `E2E-02` Connexion et accès aux chambres                |
| 03  | `UT-03` Mot de passe de 14 caractères refusé   | `IT-03` Identifiants valides, connexion réussie                    | `ST-03` Accès anonyme refusé                                       | `E2E-03` Erreur de connexion visible                    |
| 04  | `UT-04` Mot de passe de 15 caractères accepté  | `IT-04` Session reconnue à la requête suivante                     | `ST-04` Entrées SQL transmises comme paramètres                    | `E2E-04` Cartes avec nom et capacité                    |
| 05  | `UT-05` Mot de passe de 16 caractères accepté  | `IT-05` Liste des chambres et capacités                            | `ST-05` Texte utilisateur rendu comme texte                        | `E2E-05` Créneau réservé bloqué, créneau suivant libre  |
| 06  | `UT-06` Nom d’utilisateur vide refusé          | `IT-06` Réservation enregistrée                                    | `ST-06` Requête sans protection CSRF valide refusée                | `E2E-06` Date, heure et récapitulatif corrects          |
| 07  | `UT-07` Créneau passé refusé                   | `IT-07` Deuxième réservation successive refusée                    | `ST-07` Réservations d’un autre compte absentes                    | `E2E-07` Réservation confirmée et visible dans la liste |
| 08  | `UT-08` Départ à 18 h refusé                   | `IT-08` Une seule réservation après deux confirmations simultanées | `ST-08` Réservation au compte connecté malgré un identifiant tiers | `E2E-08` Historique passé et futur avec les détails     |
| 09  | `UT-09` Départ à 14 h 30 refusé                | `IT-09` Historique personnel retourné                              | `ST-09` Ancienne session rejetée après déconnexion                 | `E2E-09` Historique vide pour un nouveau compte         |
| 10  | `UT-10` Disponibilité calculée pour un créneau | `IT-10` Créneau passé refusé sans écriture en base                 | `ST-10` Limitation des tentatives de connexion                     | `E2E-10` Page protégée inaccessible après déconnexion   |

| Performance · k6 | Scénario                                                          |
| ---------------- | ----------------------------------------------------------------- |
| `PT-01`          | Liste des chambres                                                |
| `PT-02`          | Connexion réussie                                                 |
| `PT-03`          | Calcul des disponibilités                                         |
| `PT-04`          | Confirmation sur des créneaux libres                              |
| `PT-05`          | Historique volumineux                                             |
| `PT-06`          | Parcours mixte avec 10 utilisateurs virtuels                      |
| `PT-07`          | Parcours mixte avec 50 utilisateurs virtuels                      |
| `PT-08`          | Confirmations sur le même créneau, une seule réservation acceptée |
| `PT-09`          | Pic de trafic de 10 à 50 utilisateurs virtuels                    |
| `PT-10`          | Charge continue pendant cinq minutes                              |

Les scénarios s’exécutent successivement sur l’API compilée qui écoute sur une adresse locale. La préparation utilise `DATABASE_TEST_URL`, 50 comptes préauthentifiés, 10 chambres dédiées et 600 réservations passées pour `PT-05`. Les données propres à la campagne sont retirées à la fin de l’exécution.

- `PT-01` à `PT-05` · 30 mesures par opération. La connexion inclut la vérification du mot de passe. Les 30 confirmations utilisent des créneaux distincts.
- `PT-06` et `PT-07` · 30 secondes à respectivement 10 et 50 utilisateurs virtuels. Chaque itération consulte la liste des chambres, les disponibilités et l’historique, puis attend une seconde.
- `PT-08` · Deux confirmations concurrentes par deux comptes. Les réponses attendues sont `201` et `409`, avec exactement une réservation en base.
- `PT-09` · 5 secondes à 10 utilisateurs, montée à 50 en 1 seconde, maintien 10 secondes, descente à 10 en 1 seconde et retour à 10 pendant 8 secondes. Le p95 est relevé pour chaque phase.
- `PT-10` · 10 utilisateurs virtuels pendant 5 minutes. Comparaison du p95 de la première et de la dernière minute.

Chaque scénario doit mesurer un p95 inférieur ou égal à 500 ms, un taux d’erreurs inattendues inférieur ou égal à 1 % et réussir toutes ses assertions. Les phases mesurées de `PT-09` et `PT-10` ont aussi un seuil p95 de 500 ms. Le conflit prévu par `PT-08` entre dans les réponses attendues. La synthèse indique la machine utilisée, les volumes mesurés et les limites de l’environnement local.

## Critères de fin

La fiche associe à chaque cas ses préconditions, ses données, ses étapes, le résultat attendu, le résultat observé et le verdict. La synthèse rend compte de la couverture, des mesures, des anomalies, des corrections confirmées et des limites observées. Les preuves sont rattachées à la même révision Git que le code exécuté.
