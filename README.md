# EasyBooking

EasyBooking est une mini-application de réservation de chambres réalisée pour un cours de tests logiciels. Une fois connecté, l’utilisateur peut consulter les chambres, confirmer une réservation et retrouver ses créneaux dans « Mes réservations ». Le [plan de test](docs/test-plan.md) décrit les parcours et les cas prévus pour le rendu.

## Installation locale

Prérequis · Node.js 24, pnpm 12 et Docker avec Compose. Docker fournit PostgreSQL et k6.

```powershell
pnpm install --frozen-lockfile
if (-not (Test-Path .env)) {
  Copy-Item .env.example .env
  $sessionSecret = node -p "require('node:crypto').randomBytes(32).toString('hex')"
  Add-Content .env "SESSION_SECRET=$sessionSecret"
}
docker compose up -d --wait postgres
pnpm dev
```

Ouvrir <http://127.0.0.1:5173/inscription>. Sur un volume neuf, PostgreSQL prépare `easybooking_dev` et `easybooking_test` avec les mêmes tables et trois chambres de départ. Le volume `postgres-data` conserve les données entre les redémarrages. L’application utilise `DATABASE_URL`, les tests utilisent `DATABASE_TEST_URL`.

## Vérifications

```powershell
pnpm check
pnpm test
```

Pour Cypress, lancer `pnpm dev:test` dans un premier terminal et le laisser tourner. Le frontend de test écoute sur le port 5174. Son API utilise `DATABASE_TEST_URL`, comme les tests Jest qui interrogent PostgreSQL.

Dans un second terminal, lancer `pnpm test:e2e`. Cypress utilise son propre navigateur sans ouvrir de fenêtre et affiche les résultats dans ce second terminal. Le terminal du serveur peut rester silencieux pendant les tests.

Pour voir les actions de Cypress en direct, lancer `pnpm test:e2e --headed` dans le second terminal. Après les tests, arrêter le serveur avec `Ctrl+C` dans le premier terminal.

Pour la performance, exécuter `pnpm test:performance`. Compose prépare le conteneur k6, démarre sa base de test si nécessaire et écrit les exports dans `test-results/performance/`. `pnpm test:performance PT-01 PT-08` permet de rejouer deux cas précis. Le lanceur démarre sa propre instance de l’API et nettoie les données qu’il a créées dans la base de test.

Pousser les changements sur `dev`, puis ouvrir une pull request de `dev` vers `main`. La fusion sur `main` requiert une approbation et le succès du contrôle `tests-main`. GitHub Actions lance les vérifications, Jest et Cypress lors des envois et des pull requests. Les pull requests vers `main` exécutent aussi k6. Pour rejouer k6 manuellement, cocher `performance` dans **Actions → EasyBooking → Run workflow**. Le workflow publie les exports dans l’artefact `preuves-easybooking`.

## Livrables

- [Plan de test, PDF](docs/test-plan.pdf)
- [Fiche des 50 cas de test, Excel](docs/test-cases.xlsx)
- [Synthèse qualité, PDF](docs/quality-report.pdf)
- [Exports Jest, Cypress et k6 et rapport de couverture](docs/evidence/)

## API

Swagger UI est disponible sur <http://127.0.0.1:3001/api/docs/> et charge le [contrat OpenAPI](docs/openapi.yaml) depuis `/api/openapi.yaml`. Pour essayer les opérations qui modifient une donnée depuis Swagger, ouvrir <http://127.0.0.1:5173/api/docs/>. Cette adresse passe par le même proxy que les formulaires. Depuis un client HTTP, envoyer l’en-tête `Origin` du frontend pour ces opérations. Il vaut `http://127.0.0.1:5173` en développement et `http://127.0.0.1:5174` en test. `APP_ORIGIN` permet de configurer l’origine de développement.

Le navigateur conserve un cookie de session, que l’API vérifie à partir de PostgreSQL. La session survit au rechargement de la page. La déconnexion la supprime, et les sessions inactives expirent en base après 24 heures. La connexion répond `429` à partir de la onzième tentative infructueuse par adresse IP en quinze minutes.

La consultation des chambres requiert une session. La disponibilité dépend de la date choisie et des réservations en base. Les créneaux d’une heure vont de 08 h à 18 h, en heure de Paris. L’API transmet leurs instants en UTC et l’interface les affiche en heure de Paris.

À la confirmation, l’API rattache la réservation au compte connecté et vérifie que le créneau est encore réservable. PostgreSQL garantit l’unicité du créneau pour chaque chambre. Si une autre réservation a pris le créneau, l’API renvoie `409` et l’interface actualise les disponibilités.

L’historique affiche uniquement les réservations du compte connecté. Un créneau rejoint « Passées » dès son heure de début.
