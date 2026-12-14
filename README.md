# LAB 13 – Pipeline CI/CD pour Applications Backend avec GitHub Actions

![Spring Boot CI](https://github.com/Luchianhi/TP13-Backend/actions/workflows/spring-ci.yml/badge.svg)
![Express.js CI](https://github.com/Luchianhi/TP13-Backend/actions/workflows/express-ci.yml/badge.svg)
![Laravel CI](https://github.com/Luchianhi/TP13-Backend/actions/workflows/laravel-ci.yml/badge.svg)
![Docker Build](https://github.com/Luchianhi/TP13-Backend/actions/workflows/docker-build.yml/badge.svg)
![CD Demo](https://github.com/Luchianhi/TP13-Backend/actions/workflows/cd-demo.yml/badge.svg)

> **Module :** M10 – Développement Backend avec Java, Node.js et PHP · **Master :** IAIDDWM – Semestre 2
> **Lab :** LAB 13 · **Dépôt :** [`Luchianhi/TP13-Backend`](https://github.com/Luchianhi/TP13-Backend) · **Images :** [GHCR](https://github.com/Luchianhi?tab=packages&repo_name=TP13-Backend)

Ce dépôt automatise, avec **GitHub Actions**, le cycle complet de trois API REST identiques (`/api/products`) écrites avec **Spring Boot**, **Express.js** et **Laravel** : compilation, analyse statique, tests unitaires et d'intégration sur MySQL, construction des images Docker, publication sur **GitHub Container Registry (GHCR)**, déploiement de démonstration et tests de fumée.

---

## Sommaire

1. [Architecture du pipeline](#1-architecture-du-pipeline)
2. [Structure du dépôt](#2-structure-du-dépôt)
3. [Démarrage rapide](#3-démarrage-rapide)
4. [Étapes réalisées et résultats](#4-étapes-réalisées-et-résultats)
5. [Problèmes rencontrés et solutions](#5-problèmes-rencontrés-et-solutions)
6. [Sécurité du dépôt](#6-sécurité-du-dépôt)
7. [Livrables](#7-livrables)
8. [Conclusion](#8-conclusion)

---

## 1. Architecture du pipeline

**Concepts (étapes 2 et 3).** L'intégration continue (CI) valide la qualité du code à chaque push, la livraison continue (CD) prépare l'artefact (image Docker), et le déploiement continu le met en service automatiquement. GitHub Actions enchaîne ces phases : un **événement Git** déclenche un **workflow** (YAML), composé de **jobs** exécutés sur des **runners** isolés, eux-mêmes faits de **steps**. Les **artifacts** conservent les rapports et les **secrets** protègent les données sensibles.

```mermaid
flowchart LR
    P[git push sur main] --> S[Spring Boot CI<br/>Maven · JUnit · MySQL]
    P --> E[Express.js CI<br/>npm · ESLint · Jest · MySQL]
    P --> L[Laravel CI<br/>Composer · PHPUnit · MySQL]
    S -- workflow_run --> D[Docker Build<br/>gate 3/3 · 3 images → GHCR]
    E -- workflow_run --> D
    L -- workflow_run --> D
    D -- workflow_run --> C[CD Demo<br/>déploiement · tests de fumée]
    D -. exercice 1 .-> T[Security Scan<br/>Trivy]
```

| Workflow | Déclencheur | Rôle | Étapes du lab |
|---|---|---|---|
| `spring-ci.yml` | push sur `main` | `mvn package` + tests JUnit (unitaires + intégration MySQL), rapport Surefire | 5 · 6 · 10 · 11 · 12 · 21 |
| `express-ci.yml` | push sur `main` | `npm ci`, ESLint, tests Jest/Supertest, rapport JUnit | 7 · 8 · 10 · 11 · 12 · 21 |
| `laravel-ci.yml` | push sur `main` | `composer install`, tests PHPUnit sur MySQL, rapport JUnit | 9 · 10 · 11 · 12 · 21 |
| `docker-build.yml` | fin des 3 CI | vérifie que les 3 CI sont vertes, construit et pousse les 3 images (`latest` + `sha`) | 17 · 18 · 21 |
| `cd-demo.yml` | fin de Docker Build | utilise le secret `API_KEY`, déploie les images, lance les tests de fumée | 13 · 19 · 20 · 21 |
| `security-scan.yml` | fin de Docker Build | scan Trivy des 3 images | 22 (exercice 1) |
| `canary-express.yml` | manuel | stable 90 % / canary 10 % derrière Nginx | 22 (exercice 2) |
| `notify-failure.yml` | fin d'un workflow en échec | notification Slack | 22 (exercice 3) |

Contrat commun des trois API :

| Méthode | Route | Réponse |
|---|---|---|
| `GET` | `/api/health` | `200 {"status":"UP"}` · `503` si la base ne répond pas |
| `GET` | `/api/products` · `/api/products/{id}` | `200` · `404` |
| `POST` | `/api/products` | `201` · `400` |
| `PUT` | `/api/products/{id}` | `200` · `404` |
| `DELETE` | `/api/products/{id}` | `204` · `404` |

## 2. Structure du dépôt

```text
TP13-Backend/
├── .github/workflows/      # 8 workflows (CI ×3, Docker Build, CD Demo, exercices ×3)
├── .github/dependabot.yml  # mises à jour maven, npm, composer, docker, github-actions
├── spring-api/             # Spring Boot 3.4 · Java 21 · port 8080 · Dockerfile
├── express-api/            # Express.js · Node 20 · port 3000 · Dockerfile
├── laravel-api/            # Laravel 12 · PHP 8.2 · port 80 (8000 en local) · Dockerfile
├── deploy/canary/          # Nginx stable/canary (exercice 2)
├── scripts/                # smoke-test.sh · smoke-test.ps1
├── docker-compose.yml      # les 3 images construites en local + MySQL
├── docker-compose.demo.yml # les 3 images GHCR + MySQL (CD Demo)
└── captures/resultats/     # captures des tests
```

## 3. Démarrage rapide

**Tests en local**

```powershell
cd spring-api; .\mvnw.cmd -B package; cd ..          # Spring Boot : build + JUnit (Maven Wrapper)
npm ci --prefix express-api
npm run lint --prefix express-api                    # ESLint
npm test --prefix express-api                        # Jest
cd laravel-api; composer install; Copy-Item .env.example .env; php artisan key:generate; php artisan test; cd ..
```

**Les trois API dans Docker**

```powershell
cd spring-api; .\mvnw.cmd -B package -DskipTests; cd ..   # le Dockerfile Spring copie target/*.jar
docker compose up -d --build --wait
.\scripts\smoke-test.ps1 http://localhost:8080 http://localhost:3000 http://localhost:8000
docker compose down -v
```

> Sous Windows, si `docker compose` signale `port is already allocated` pour MySQL (3307), le port est dans une plage réservée par Windows (`netsh interface ipv4 show excludedportrange protocol=tcp`) : publiez MySQL sur un autre port avec un `docker-compose.override.yml` local (non versionné).

**Sur GitHub** : poussez sur `main`, créez le secret `API_KEY` (*Settings → Secrets and variables → Actions*) et suivez l'onglet *Actions*.

---

## 4. Étapes réalisées et résultats

### Étape 0 – Environnement

![Versions des outils](captures/resultats/etape00_versions.png)

### Étape 4 – Dépôt GitHub

Dépôt `TP13-Backend` (nommé `backend-cicd-lab` dans l'énoncé) : structure en trois sous-dossiers (`spring-api`, `express-api`, `laravel-api`) et `.github/workflows`, poussée sur `main`.

![git push](captures/resultats/etape04_git_push.png)

![Dépôt GitHub](captures/resultats/etape04_depot_github.png)

### Étapes 5 et 6 – Pipeline CI Spring Boot et rapports JUnit

`mvn -B package` compile et exécute 10 tests JUnit 5 (8 tests MockMvc sans base, 2 tests d'intégration sur MySQL). Le rapport Surefire est conservé comme artifact, même en cas d'échec (`if: always()`).

![Build Maven local](captures/resultats/etape05_mvn_package_local.png)

![Spring Boot CI vert](captures/resultats/etape05_spring_ci_vert.png)

![Artifact spring-test-results](captures/resultats/etape06_artifact_spring.png)

![Rapport conservé malgré l'échec](captures/resultats/etape06_test_echec_rapport.png)

### Étapes 7 et 8 – Pipeline CI Express.js et ESLint

`npm ci` (cache npm), ESLint **avant** les tests (le pipeline s'arrête sur une erreur), puis 11 tests Jest/Supertest.

![Tests Jest locaux](captures/resultats/etape07_npm_test_local.png)

![Express.js CI vert](captures/resultats/etape07_express_ci_vert.png)

![ESLint local](captures/resultats/etape08_lint_local.png)

![Pipeline arrêté par ESLint](captures/resultats/etape08_lint_echec_pipeline.png)

### Étape 9 – Pipeline CI Laravel

`composer install`, préparation du `.env`, puis 9 tests PHPUnit (SQLite en local, MySQL dans le pipeline).

![Tests PHPUnit locaux](captures/resultats/etape09_artisan_test_local.png)

![Laravel CI vert](captures/resultats/etape09_laravel_ci_vert.png)

### Étapes 10 et 11 – Base MySQL de test et variables d'environnement

Service `mysql:8.0` avec health-check, variables `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` au niveau du job : les tests d'intégration s'activent automatiquement.

![Service MySQL](captures/resultats/etape10_service_mysql.png)

![Tests d'intégration](captures/resultats/etape11_tests_integration.png)

### Étape 12 – Cache des dépendances

Cache Maven (`actions/cache`), npm (`setup-node`) et Composer, clé basée sur le hash des fichiers de dépendances.

![Cache absent](captures/resultats/etape12_cache_miss.png)

![Cache restauré](captures/resultats/etape12_cache_hit.png)

| Pipeline | Durée sans cache | Durée avec cache |
|---|---|---|
| Spring Boot CI (job `build`) | 1 min 07 s (`Cache not found`) | 1 min 02 s (`Cache hit`, ~75 Mo restaurés) |

Le gain est modeste ici car la durée du job est dominée par le démarrage du service MySQL (~25 s) et les tests ; le cache évite surtout de retélécharger ~75 Mo de dépendances Maven à chaque exécution.

### Étape 13 – Gestion des secrets

![Secret API_KEY](captures/resultats/etape13_secret_api_key.png)

![Secret masqué](captures/resultats/etape13_secret_masque.png)

### Étapes 14 à 16 – Images Docker

| Image | Base | Port |
|---|---|---|
| `spring-api` | `eclipse-temurin:21-jre` + jar | 8080 |
| `express-api` | `node:20-alpine`, dépendances de production | 3000 |
| `laravel-api` | `php:8.2-apache` + `pdo_mysql` | 80 |

![Build Spring Boot](captures/resultats/etape14_docker_build_spring.png)

![Build Express.js](captures/resultats/etape15_docker_build_express.png)

![Build Laravel](captures/resultats/etape16_docker_build_laravel.png)

![Compose local et tests de fumée](captures/resultats/etape16_compose_smoke_local.png)

### Étapes 17 et 18 – Build Docker et publication sur GHCR

Déclenché par `workflow_run` ; le job `gate` attend que les 3 CI soient vertes pour le même commit, puis une matrice construit et pousse les 3 images avec `docker/login-action` et `GITHUB_TOKEN`.

![Exécution annulée par le gate](captures/resultats/etape17_gate_annule.png)

![Docker Build vert](captures/resultats/etape17_docker_build_vert.png)

![Paquets GHCR](captures/resultats/etape18_ghcr_packages.png)

![docker pull](captures/resultats/etape18_docker_pull.png)

### Étapes 19 et 20 – Livraison continue et tests de fumée

`cd-demo.yml` ne déploie que si `Docker Build` a réussi, démarre les images du commit testé et vérifie `GET /api/health` et `GET /api/products` sur les trois API.

![CD Demo vert](captures/resultats/etape19_cd_demo_vert.png)

![Déploiement sauté](captures/resultats/etape19_deploy_skipped.png)

![Tests de fumée](captures/resultats/etape20_smoke_tests.png)

### Étape 21 – DevSecOps

Permissions minimales par workflow (`contents: read`, `packages: write` uniquement pour la publication) et Dependabot sur les 5 écosystèmes.

![Permissions du GITHUB_TOKEN](captures/resultats/etape21_permissions_token.png)

![Dependabot](captures/resultats/etape21_dependabot.png)

### Étape 22 – Exercices d'approfondissement

![Scan Trivy](captures/resultats/etape22_trivy.png)

![Déploiement canary](captures/resultats/etape22_canary.png)

![Notification Slack](captures/resultats/etape22_slack.png)

![Vue d'ensemble des workflows](captures/resultats/etape22_vue_ensemble_actions.png)

---

## 5. Problèmes rencontrés et solutions

| Problème | Cause | Solution |
|---|---|---|
| `php artisan test --working-dir=laravel-api` échoue (énoncé, étape 9) | `--working-dir` est une option de Composer, pas d'Artisan | `working-directory: laravel-api` sur le step |
| Laravel CI : `composer install` en échec | `laravel/pint` récent exige PHP 8.3, la CI tourne en PHP 8.2 (poste local en PHP 8.4) | `composer config platform.php 8.2.0`, retrait de `laravel/pint`, `composer.lock` versionné |
| Express.js CI : tests d'intégration en échec | MySQL 8 (`caching_sha2_password`) sans TLS : `mysql2` refuse de récupérer la clé RSA du serveur | option `allowPublicKeyRetrieval: true` (base de test uniquement) |
| Test PHPUnit `Failed asserting that 12 is identical to 12.0` | `json_encode` écrit `12.0` sous la forme `12` | comparaison numérique dans le test |
| Dockerfile Laravel de l'énoncé : `composer: not found`, 404 sur les routes | l'image `php:8.2-apache` n'a pas Composer et sert `/var/www/html` | Composer copié depuis `composer:2`, `DocumentRoot` sur `public/`, `mod_rewrite` |
| Docker Build déclenché 3 fois par push | chaque CI terminée déclenche `workflow_run` | job `gate` : construit seulement quand les 3 CI sont vertes pour le même commit |
| GHCR : `repository name must be lowercase` | propriétaire `Luchianhi` avec une majuscule | nom converti en minuscules (`${GITHUB_REPOSITORY_OWNER,,}`) |
| MySQL local : `port is already allocated` (3307) | port dans une plage réservée par Windows | autre port via `docker-compose.override.yml` local |

## 6. Sécurité du dépôt

- **Aucun secret dans le code** : `API_KEY` et `SLACK_WEBHOOK_URL` sont des *secrets GitHub Actions* ; GHCR utilise le `GITHUB_TOKEN` éphémère de chaque run.
- **Fichiers exclus** (`.gitignore`) : `.env`, `vendor/`, `node_modules/`, `target/`, rapports de tests, `docker-compose.override.yml`.
- Le `.env` Laravel est recréé dans le pipeline et dans l'image depuis `.env.example` (aucune clé `APP_KEY` versionnée).
- Permissions minimales par workflow, Dependabot actif, scan Trivy des images.

## 7. Livrables

| Livrable | Où le trouver |
|---|---|
| Dépôt GitHub avec workflows YAML commentés | [`.github/workflows/`](.github/workflows) |
| Images Docker publiées sur GHCR | [Packages](https://github.com/Luchianhi?tab=packages&repo_name=TP13-Backend) : `spring-api`, `express-api`, `laravel-api` (tags `latest` et SHA du commit) |
| Rapports de tests JUnit, Jest et PHPUnit | artifacts `spring-test-results`, `express-test-results`, `laravel-test-results` des runs CI ([Actions](https://github.com/Luchianhi/TP13-Backend/actions)) |
| README documentant le pipeline | ce fichier |

## 8. Conclusion

Les trois API, bien que construites avec des écosystèmes différents (Maven, npm, Composer), suivent la même chaîne : chaque push est compilé, analysé et testé sur une vraie base MySQL ; seul un commit validé par les trois pipelines produit des images, publiées sur GHCR avec le tag de leur commit ; ces images sont déployées puis vérifiées par des tests de fumée. Le moindre privilège, les secrets masqués, Dependabot et le scan Trivy complètent la sécurité de la chaîne.

Le pipeline a joué son rôle dès sa mise en place : il a détecté des écarts invisibles sur le poste de développement (PHP 8.4 en local contre PHP 8.2 en référence, authentification MySQL 8, différence de typage JSON) et bloqué toute publication d'image tant qu'un des trois pipelines était rouge. Les échecs volontaires (test JUnit cassé, erreur ESLint) ont confirmé que les rapports sont conservés, que le déploiement est sauté et que l'équipe est notifiée sur Slack.
