# Guide complet du LAB13 (de A à Z)

## Lab 13 – Pipeline CI/CD pour Applications Backend avec GitHub Actions

> **Module :** M10 – Développement Backend avec Java, Node.js et PHP **Master :** IAIDDWM – Semestre 2 **Objet :** automatiser la compilation, les tests, la construction des images Docker, leur publication sur GitHub Container Registry (GHCR) et le déploiement de démonstration de trois API REST (Spring Boot, Express.js, Laravel) avec GitHub Actions.

------------------------------------------------------------------------

## Sommaire

| Partie | Étapes du lab | Contenu |
|--------------------------------------------------|-------------------|---------------------------------------------------------------------|
| [Étape 0 – Préparation](#étape-0--préparation-de-lenvironnement) | – | Outils, compte GitHub, récupération du projet, ordre d'exécution |
| [Partie A – Cadrage et concepts](#partie-a--cadrage-et-concepts) | 1 · 2 · 3 | Prérequis, notions CI/CD, architecture de GitHub Actions |
| [Partie B – Dépôt GitHub](#partie-b--dépôt-github) | 4 | Création et structure du dépôt `backend-cicd-lab` |
| [Partie C – Pipeline CI Spring Boot](#partie-c--pipeline-ci-spring-boot) | 5 · 6 | Workflow Maven, tests JUnit et rapports |
| [Partie D – Pipeline CI Express.js](#partie-d--pipeline-ci-expressjs) | 7 · 8 | Workflow Node.js, tests Jest, analyse ESLint |
| [Partie E – Pipeline CI Laravel](#partie-e--pipeline-ci-laravel) | 9 | Workflow PHP, Composer, tests PHPUnit |
| [Partie F – Base de test, variables, cache, secrets](#partie-f--base-de-test-variables-cache-et-secrets) | 10 · 11 · 12 · 13 | Service MySQL, `env`, cache, secrets |
| [Partie G – Images Docker](#partie-g--images-docker) | 14 · 15 · 16 | Dockerfiles Spring Boot, Express.js, Laravel |
| [Partie H – Construction et publication](#partie-h--construction-et-publication-des-images) | 17 · 18 | Workflow `docker-build.yml`, push sur GHCR |
| [Partie I – Livraison continue](#partie-i--livraison-continue-et-vérification) | 19 · 20 | Workflow `cd-demo.yml`, tests de fumée |
| [Partie J – DevSecOps](#partie-j--bonnes-pratiques-devsecops) | 21 | Permissions minimales, Dependabot |
| [Partie K – Exercices et conclusion](#partie-k--exercices-dapprofondissement-et-conclusion) | 22 | Trivy, canary, notification Slack, livrables |

Les 22 étapes de l'énoncé sont reprises **dans leur ordre et avec leur contenu d'origine** (titres, textes, codes) dans les encadrés « Énoncé ». Les étapes liées sont seulement regroupées en parties. Tout ce qui a été ajouté pour que le pipeline fonctionne réellement est signalé par **[complément]** ou **[correction]** dans le code, et expliqué dans les paragraphes « Mise en œuvre » et « À savoir ».

Documents associés :

- [`GUIDE_TESTS.md`](GUIDE_TESTS.md) : les tests à exécuter après chaque étape et les captures à prendre pour le `README.md` (renvois **T00 … T22** dans ce guide).
- [`README.md`](README.md) : la présentation du pipeline et vos captures.

------------------------------------------------------------------------

## Arborescence livrée

``` text
backend-cicd-lab/
├── .github/
│   ├── workflows/
│   │   ├── spring-ci.yml          # étapes 5, 6, 10, 11, 12, 21
│   │   ├── express-ci.yml         # étapes 7, 8, 10, 11, 12, 21
│   │   ├── laravel-ci.yml         # étapes 9, 10, 11, 12, 21
│   │   ├── docker-build.yml       # étapes 17, 18, 21
│   │   ├── cd-demo.yml            # étapes 13, 19, 20, 21
│   │   ├── security-scan.yml      # étape 22 – exercice 1 (Trivy)
│   │   ├── canary-express.yml     # étape 22 – exercice 2 (canary)
│   │   └── notify-failure.yml     # étape 22 – exercice 3 (Slack)
│   └── dependabot.yml             # étape 21
├── spring-api/                    # API Spring Boot 3.4 (Java 21) – port 8080
│   ├── src/main/java/ma/lab13/products/
│   │   ├── ProductsApplication.java
│   │   ├── Product.java · ProductRepository.java
│   │   ├── ProductController.java   # CRUD /api/products
│   │   └── HealthController.java    # GET /api/health (étape 20)
│   ├── src/main/resources/application.properties   # DB_* lues dans l'environnement
│   ├── src/test/java/ma/lab13/products/
│   │   ├── ProductControllerTest.java       # JUnit 5 + MockMvc (sans base)
│   │   ├── HealthControllerTest.java
│   │   └── ProductApiIntegrationTest.java   # MySQL réel (si DB_HOST défini)
│   ├── pom.xml · mvnw · mvnw.cmd
│   └── Dockerfile                 # étape 14
├── express-api/                   # API Express.js (Node 20) – port 3000
│   ├── server.js                  # point d'entrée (CMD de l'étape 15)
│   ├── src/app.js · src/db.js
│   ├── tests/                     # Jest + Supertest (+ intégration MySQL)
│   ├── eslint.config.js           # étape 8
│   ├── package.json · package-lock.json
│   └── Dockerfile                 # étape 15
├── laravel-api/                   # API Laravel 12 (PHP 8.2) – port 80 dans l'image
│   ├── app/ · routes/api.php      # CRUD /api/products + /api/health
│   ├── tests/Feature/ProductApiTest.php      # PHPUnit
│   ├── phpunit.xml                # rapport JUnit -> reports/junit.xml
│   └── Dockerfile                 # étape 16
├── deploy/canary/                 # exercice 2 : Nginx stable/canary
├── scripts/
│   ├── smoke-test.sh              # étape 20 (Linux / runner GitHub / Git Bash)
│   └── smoke-test.ps1             # étape 20 (Windows PowerShell)
├── docker-compose.yml             # exécution locale des 3 images (build depuis les sources)
├── docker-compose.demo.yml        # environnement de démonstration (images GHCR)
├── captures/resultats/            # VOS captures (voir GUIDE_TESTS.md)
├── GUIDE_LAB13.md                 # ce guide
├── GUIDE_TESTS.md                 # guide de test et des captures
└── README.md                      # présentation du pipeline + captures
```

Les trois API exposent le même contrat (repris du LAB12, plus l'endpoint de santé) :

| Méthode | Route | Réponse |
|------------------------|------------------------|------------------------|
| `GET` | `/api/health` | `200 {"status":"UP"}` si la base répond · `503 {"status":"DOWN"}` sinon |
| `GET` | `/api/products` | `200` – tableau JSON |
| `GET` | `/api/products/{id}` | `200` – un produit · `404` si absent |
| `POST` | `/api/products` | `201` – produit créé · `400` si `name` ou `price` manque |
| `PUT` | `/api/products/{id}` | `200` – produit modifié · `404` si absent |
| `DELETE` | `/api/products/{id}` | `204` · `404` si absent |

### Vue d'ensemble de la chaîne CI/CD

``` mermaid
flowchart LR
    P[git push sur main] --> S[Spring Boot CI]
    P --> E[Express.js CI]
    P --> L[Laravel CI]
    S -- workflow_run --> D[Docker Build<br/>gate : 3 CI au vert ?]
    E -- workflow_run --> D
    L -- workflow_run --> D
    D -- 3 images poussées sur GHCR --> C[CD Demo<br/>déploiement + tests de fumée]
    D -. exercice 1 .-> T[Security Scan<br/>Trivy]
    S & E & L & D -. échec .-> N[Notify Failure<br/>Slack]
```

------------------------------------------------------------------------

## Étape 0 – Préparation de l'environnement

### 0.1 Outils à installer

| Outil | Version | Vérification | Rôle dans le lab |
|--------------------------|----------------------|-----------------------------------------------|------------------------------------------|
| Git | 2.40+ | `git --version` | versionner et pousser le dépôt |
| Compte GitHub | – | <https://github.com> | héberger le dépôt, exécuter les workflows, GHCR |
| JDK | 21 | `java -version` | compiler/tester `spring-api` en local |
| Maven | 3.9+ (ou `mvnw`) | `mvn -v` | build Spring Boot |
| Node.js / npm | 20+ / 10+ | `node -v` · `npm -v` | `express-api` |
| PHP / Composer | 8.2+ / 2.x | `php -v` · `composer -V` | `laravel-api` (extensions `pdo_mysql`, `pdo_sqlite`, `mbstring`, `xml`, `zip`) |
| Docker Desktop | 4.x (Compose v2) | `docker version` · `docker compose version` | construire et lancer les images, MySQL 8.0 |
| GitHub CLI (facultatif) | 2.x | `gh --version` | suivre les workflows depuis le terminal |

> **Test → T00** (versions des outils).

### 0.2 Récupérer le projet

Le dossier livré est `LAB13\backend-cicd-lab\`.

> **Important – dossier `.github`.** Les workflows et `dependabot.yml` doivent se trouver dans `.github\`. Si votre copie contient un dossier `_github\` à la place (livraison directe sur le poste, où `.github` ne pouvait pas être écrit), **renommez-le avant le premier commit** :
>
> ``` powershell
> cd "D:\08_ETUDES\0851_FORMATIONS\MASTER IAIDDWM\SEMESTRE 2\M10_Développement Backend\LAB13\backend-cicd-lab"
> Rename-Item _github .github
> Get-ChildItem .github\workflows      # 8 fichiers .yml
> ```
>
> GitHub n'exécute que les workflows situés dans `.github/workflows/`.

Il contient déjà la structure de l'étape 4, les trois API (reprises du LAB12 et complétées par des tests) et tous les workflows. Le guide explique, étape par étape, comment chaque fichier est construit ; vous pouvez soit utiliser directement les fichiers livrés, soit les recréer en suivant les étapes.

Installez les dépendances une première fois en local (PowerShell, depuis `backend-cicd-lab\`) :

``` powershell
cd spring-api;  mvn -B package;  cd ..          # ou .\mvnw.cmd -B package
cd express-api; npm ci;          cd ..
cd laravel-api; composer update; cd ..          # crée composer.lock (voir « À savoir »)
```

> **À savoir – `composer.lock`.** Le projet Laravel du LAB12 n'avait pas de `composer.lock`. `composer install` fonctionne sans lui mais résout les versions à chaque exécution. Lancez une fois `composer update` en local et **versionnez `composer.lock`** : les builds deviennent reproductibles, la clé de cache de l'étape 12 devient stable et Dependabot (étape 21) peut proposer des mises à jour précises.

### 0.3 Réglages GitHub à vérifier

1.  **Settings → Actions → General → Actions permissions** : *Allow all actions and reusable workflows*.
2.  **Settings → Actions → General → Workflow permissions** : laissez *Read repository contents and packages permissions* (valeur la plus sûre). Les workflows demandent eux-mêmes les droits supplémentaires nécessaires avec le bloc `permissions` (étape 21).
3.  Les workflows déclenchés par `workflow_run` (étapes 17 et 19) ne sont pris en compte **que s'ils sont présents sur la branche par défaut** (`main`).

### 0.4 Conventions de ce guide

- **Encadré « Énoncé »** : contenu de l'étape tel qu'il figure dans le lab.
- **Mise en œuvre** : le fichier du projet qui réalise l'étape et ce qui a été ajouté.
- **[complément]** : ajout nécessaire au fonctionnement réel ; **[correction]** : commande de l'énoncé qui échouerait telle quelle.
- Les commandes locales sont données pour **PowerShell** (Windows) ; sur le runner GitHub elles s'exécutent sous Linux (bash).

### 0.5 Ordre d'exécution conseillé

``` text
1. Étapes 1-3   lire les concepts
2. Étape 4      créer le dépôt GitHub et pousser la structure
3. Étapes 5-9   les 3 pipelines CI (vérifier en local, puis pousser)
4. Étapes 10-13 MySQL de test, variables, cache, secret API_KEY
5. Étapes 14-16 Dockerfiles (tester en local avec docker-compose.yml)
6. Étapes 17-18 docker-build.yml -> images sur GHCR
7. Étapes 19-20 cd-demo.yml -> déploiement et tests de fumée
8. Étape 21     permissions + Dependabot
9. Étape 22     exercices, README, livrables
```

Si vous voulez montrer la progression dans l'historique Git (et dans l'onglet *Actions*), poussez un commit par groupe d'étapes ; sinon, poussez tout d'un coup : les workflows livrés sont déjà dans leur état final (après l'étape 21).

------------------------------------------------------------------------

## Partie A – Cadrage et concepts

### Étape 1 – Introduction et Prérequis

> **Énoncé**
>
> **Objectifs d'apprentissage** Ce lab a pour objectif de maîtriser la mise en place de pipelines CI/CD pour des applications backend hétérogènes. Vous apprendrez à configurer GitHub Actions pour automatiser l'intégration, les tests et la livraison continue.
>
> **Prérequis techniques** - Git et GitHub (compte avec permissions d'écriture) - JDK 21, Maven 3.9+, Node.js 20+, npm - PHP 8.2+, Composer, Laravel 10+ - Docker Desktop et MySQL 8.0
>
> **Ce que vous allez apprendre** Vous allez configurer trois pipelines distincts pour Spring Boot, Express.js et Laravel, intégrer des bases de données de test, générer des images Docker et les publier sur GHCR.

**Mise en œuvre.** Les prérequis correspondent au tableau 0.1. Le projet utilise Laravel 12 (≥ 10 demandé). MySQL 8.0 n'a pas besoin d'être installé sur Windows : il tourne en conteneur, en local (`docker-compose.yml`) comme dans GitHub Actions (section `services`).

### Étape 2 – Concepts Fondamentaux CI/CD

> **Énoncé**
>
> **Définitions Clés** L'**Intégration Continue (CI)** consiste à fusionner fréquemment les modifications de code et à exécuter des tests automatiques. La **Livraison Continue (CD)** prépare le code pour le déploiement, tandis que le **Déploiement Continu** automatise la mise en production.
>
> **Différence entre CI et CD** *La CI valide la qualité du code, la CD prépare l'artefact, et le CD continu le déploie automatiquement.*
>
> GitHub Actions orchestre ces étapes via des workflows YAML déclenchés par des événements Git.

**Dans ce lab :**

| Notion | Réalisation |
|------------------------------------|------------------------------------|
| CI | `spring-ci.yml`, `express-ci.yml`, `laravel-ci.yml` : build, lint, tests à chaque `push` |
| Livraison continue | `docker-build.yml` : l'artefact (image Docker) est construit et publié sur GHCR |
| Déploiement continu | `cd-demo.yml` : l'image publiée est déployée et vérifiée automatiquement |

### Étape 3 – Architecture de GitHub Actions

> **Énoncé**
>
> **Composants du Système** GitHub Actions repose sur quatre concepts : les **workflows** (fichiers YAML), les **jobs** (séquences de steps), les **steps** (commandes individuelles) et les **runners** (machines d'exécution).
>
> **Schéma d'Architecture**
>
> ``` text
> Événement Git -> Workflow -> Job 1 (Build) -> Job 2 (Test) -> Job 3 (Deploy)
> ```
>
> Chaque job s'exécute sur un runner isolé. Les **artifacts** permettent de partager les fichiers entre jobs, et les **secrets** protègent les informations sensibles.

**Correspondance avec le projet :**

| Concept | Exemple dans le projet |
|------------------------------------|------------------------------------|
| Événement | `push` sur `main`, `workflow_run` (fin d'un autre workflow), `workflow_dispatch` (lancement manuel) |
| Workflow | un fichier de `.github/workflows/` |
| Job | `build` (CI), `gate` puis `build` ×3 (Docker Build), `deploy` (CD) |
| Step | `uses: actions/checkout@v4`, `run: mvn -B package ...` |
| Runner | `runs-on: ubuntu-latest` (machine virtuelle neuve à chaque job) |
| Artifact | `spring-test-results`, `express-test-results`, `laravel-test-results` |
| Secret | `API_KEY` (étape 13), `GITHUB_TOKEN` (étape 18) |

------------------------------------------------------------------------

## Partie B – Dépôt GitHub

### Étape 4 – Préparation du Dépôt GitHub

> **Énoncé**
>
> **Création du Dépôt** Créez un dépôt GitHub nommé `backend-cicd-lab`. Structurez-le avec trois sous-dossiers : `spring-api`, `express-api` et `laravel-api`.
>
> **Commandes de Configuration**
>
> ``` bash
> mkdir backend-cicd-lab && cd backend-cicd-lab
> mkdir -p spring-api express-api laravel-api .github/workflows
> git init
> git add .
> git commit -m "Init structure lab 13"
> git remote add origin git@github.com:USER/backend-cicd-lab.git
> git push -u origin main
> ```
>
> Assurez-vous que les trois API développées dans les LAB précédents sont présentes et fonctionnelles localement.

**Mise en œuvre.**

1.  Sur GitHub : **New repository** → nom `backend-cicd-lab` → *Private* ou *Public* → **ne cochez pas** « Add a README » (le dépôt doit être vide).
2.  La structure existe déjà dans le dossier livré (les `mkdir` de l'énoncé sont faits). Depuis `LAB13\backend-cicd-lab\` :

``` powershell
git init
git add .
git commit -m "Init structure lab 13"
git branch -M main                       # [complément] force le nom de branche "main"
git remote add origin git@github.com:USER/backend-cicd-lab.git
git push -u origin main
```

Remplacez `USER` par votre identifiant GitHub.

> **À savoir.** - `git branch -M main` : selon la configuration de Git, la première branche peut s'appeler `master` ; `git push -u origin main` échouerait alors (« src refspec main does not match any »). - Sans clé SSH configurée, utilisez l'URL HTTPS : `git remote add origin https://github.com/USER/backend-cicd-lab.git` (Git demandera un *Personal Access Token* ou passera par Git Credential Manager). - `mkdir -p` est une commande bash ; sous PowerShell, l'équivalent est `New-Item -ItemType Directory -Force spring-api, express-api, laravel-api, .github\workflows`. Git ne versionne pas les dossiers vides : dans le projet livré, ils contiennent déjà les API. - Les trois API viennent du LAB12 (même contrat `/api/products`). Vérifiez-les en local avant de pousser (T04 et T05 à T09).

> **Test → T04.**

------------------------------------------------------------------------

## Partie C – Pipeline CI Spring Boot

### Étape 5 – Pipeline CI : Spring Boot

> **Énoncé**
>
> **Configuration du Workflow Maven** Créez le fichier `.github/workflows/spring-ci.yml`. Ce workflow déclenche la compilation et les tests JUnit à chaque push sur la branche `main`.
>
> **Code YAML Commenté**
>
> ``` yaml
> name: Spring Boot CI
> on:
>   push:
>     branches: [ main ]
> jobs:
>   build:
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>       - uses: actions/setup-java@v4
>         with:
>           java-version: '21'
>           distribution: 'temurin'
>       - run: mvn -B package --file spring-api/pom.xml
> ```
>
> Le flag `-B` active le mode batch pour éviter les interactions interactives.

**Explication ligne par ligne.**

| Ligne | Rôle |
|------------------------------------|------------------------------------|
| `name: Spring Boot CI` | nom affiché dans l'onglet *Actions* ; c'est aussi ce nom que `docker-build.yml` écoute (étape 17) |
| `on: push: branches: [ main ]` | déclenchement à chaque push sur `main` |
| `runs-on: ubuntu-latest` | runner Linux hébergé par GitHub |
| `actions/checkout@v4` | récupère le code du dépôt dans le runner |
| `actions/setup-java@v4` | installe le JDK 21 Temurin (Eclipse Adoptium) |
| `mvn -B package --file spring-api/pom.xml` | compile, **exécute les tests** (phase `test`), puis produit `spring-api/target/spring-api.jar` |

**Mise en œuvre dans le projet.**

- `spring-api/pom.xml` : Spring Boot 3.4.1, Java 21, `finalName` = `spring-api` (jar `target/spring-api.jar`).
- Tests JUnit 5 ajoutés dans `spring-api/src/test/java/ma/lab13/products/` :
  - `ProductControllerTest` (6 tests) et `HealthControllerTest` (2 tests) : `@WebMvcTest` + `MockMvc`, le dépôt JPA et le `JdbcTemplate` sont simulés avec `@MockitoBean`. **Ils ne demandent aucune base de données**, donc le workflow ci-dessus (sans MySQL) passe au vert dès cette étape.
  - `ProductApiIntegrationTest` (2 tests) : `@SpringBootTest` sur une vraie base MySQL, activé seulement si la variable `DB_HOST` existe (`@EnabledIfEnvironmentVariable`). Il sera exécuté à partir des étapes 10-11.
- `application.properties` lit la connexion dans l'environnement : `jdbc:mysql://${DB_HOST:localhost}:${DB_PORT:3306}/${DB_DATABASE:products_db}`, et `ddl-auto=update` crée la table `products` dans la base de test vide.
- [complément] `workflow_dispatch:` ajouté sous `on:` dans le fichier livré : permet de relancer le workflow à la main (*Actions → Spring Boot CI → Run workflow*), pratique pour refaire une capture.

Extrait du test unitaire :

``` java
@WebMvcTest(ProductController.class)
class ProductControllerTest {
    @Autowired private MockMvc mockMvc;
    @MockitoBean private ProductRepository repository;

    @Test
    @DisplayName("GET /api/products/{id} renvoie 404 si le produit est absent")
    void findOneReturns404() throws Exception {
        when(repository.findById(99)).thenReturn(Optional.empty());
        mockMvc.perform(get("/api/products/99"))
               .andExpect(status().isNotFound())
               .andExpect(jsonPath("$.message").value("Produit introuvable"));
    }
}
```

> **Test → T05** (build local + premier run vert).

### Étape 6 – Tests JUnit et Rapports

> **Énoncé**
>
> **Intégration des Tests Unitaires** Modifiez le workflow Spring pour exécuter les tests et générer un rapport JUnit XML. Utilisez la tâche `actions/upload-artifact` pour conserver les résultats.
>
> **Ajout des Étapes de Test**
>
> ``` yaml
> - name: Run Tests
>   run: mvn -B test --file spring-api/pom.xml
> - name: Upload Test Report
>   if: always()
>   uses: actions/upload-artifact@v4
>   with:
>     name: spring-test-results
>     path: spring-api/target/surefire-reports/
> ```
>
> La condition `if: always()` garantit l'upload même en cas d'échec des tests.

**Mise en œuvre.** Les deux steps sont ajoutés à la fin de `spring-ci.yml`, après `mvn -B package`. Le plugin Maven Surefire écrit un fichier `TEST-<classe>.xml` (format JUnit XML) et un `.txt` par classe de test dans `spring-api/target/surefire-reports/`. L'artifact `spring-test-results` est téléchargeable en bas de la page du run (section *Artifacts*), pendant 90 jours par défaut.

> **À savoir.** - `mvn package` exécute déjà la phase `test` : les tests tournent donc deux fois (une fois dans `package`, une fois dans `Run Tests`). On garde les deux steps de l'énoncé ; en projet réel, on écrirait `mvn -B package -DskipTests` puis `mvn -B test`, ou un seul `mvn -B verify`. - Si un test échoue dans `package`, le step `Run Tests` est sauté mais `Upload Test Report` s'exécute quand même grâce à `if: always()` : c'est précisément ce que vous montrerez en T06.

> **Test → T06.**

------------------------------------------------------------------------

## Partie D – Pipeline CI Express.js

### Étape 7 – Pipeline CI : Express.js

> **Énoncé**
>
> **Configuration du Workflow Node.js** Créez `.github/workflows/express-ci.yml`. Ce pipeline installe les dépendances npm et exécute les tests Jest ou Vitest.
>
> **Code YAML Commenté**
>
> ``` yaml
> name: Express.js CI
> on:
>   push:
>     branches: [ main ]
> jobs:
>   build:
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>       - uses: actions/setup-node@v4
>         with:
>           node-version: '20'
>           cache: 'npm'
>           cache-dependency-path: express-api/package-lock.json
>       - run: npm ci --prefix express-api
>       - run: npm test --prefix express-api
> ```
>
> La directive `cache: 'npm'` accélère l'installation en réutilisant le cache des dépendances.

**Mise en œuvre dans le projet.**

L'API Express du LAB12 tenait dans un seul fichier qui démarrait le serveur, ce qui empêche de la tester sans MySQL. Elle a été découpée :

| Fichier | Rôle |
|------------------------------------|------------------------------------|
| `src/app.js` | `createApp(pool)` construit l'application Express (routes CRUD + `/api/health`) **sans** démarrer le serveur |
| `src/db.js` | `createPool()` (variables `DB_*`) et `initSchema()` (crée la table `products` si elle n'existe pas) |
| `server.js` | point d'entrée : crée le pool, la table, puis `listen(3000)` – c'est le fichier lancé par le Dockerfile de l'étape 15 |
| `tests/products.test.js` | 7 tests Jest + Supertest ; la base est un faux pool `{ query: jest.fn() }` |
| `tests/health.test.js` | 2 tests de `/api/health` (UP / DOWN) |
| `tests/integration.test.js` | 2 tests sur MySQL réel, ignorés si `DB_HOST` n'est pas défini |

`package.json` :

``` json
"scripts": {
  "start": "node server.js",
  "test": "jest --ci",
  "lint": "eslint ."
},
"jest": {
  "testEnvironment": "node",
  "reporters": ["default", ["jest-junit", { "outputDirectory": "reports", "outputName": "junit.xml" }]]
}
```

Dépendances de développement : `jest`, `supertest`, `jest-junit`, `eslint`, `@eslint/js`, `globals`. `npm ci` installe exactement les versions de `package-lock.json` (échoue si le lock et `package.json` ne correspondent pas).

`--prefix express-api` exécute la commande npm dans le dossier `express-api` sans faire de `cd` : c'est ce qui permet de garder un seul dépôt pour les trois API.

> **[complément]** Un step `Upload Test Report` (artifact `express-test-results`, fichier `express-api/reports/junit.xml`) est ajouté sur le modèle de l'étape 6 : le livrable de l'étape 22 demande les rapports « JUnit, Jest et PHPUnit ».

> **Test → T07.**

### Étape 8 – Analyse Statique du Code Node.js

> **Énoncé**
>
> **Intégration de l'Analyse Statique** Ajoutez une étape d'analyse avec ESLint pour détecter les erreurs de style et les bugs potentiels avant les tests.
>
> **Étape ESLint**
>
> ``` yaml
> - name: Lint Code
>   run: npm run lint --prefix express-api
>   continue-on-error: false
> ```
>
> Si l'analyse échoue, le pipeline s'arrête immédiatement. Cela force les développeurs à corriger les problèmes de qualité avant la fusion.

**Mise en œuvre.** Le step `Lint Code` est placé entre `npm ci` et `npm test` (« avant les tests »). La configuration ESLint 9 (format *flat config*) est dans `express-api/eslint.config.js` :

``` js
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/', 'reports/', 'coverage/'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } },
    rules: { 'no-unused-vars': 'error', 'no-undef': 'error', eqeqeq: 'error', 'no-var': 'error', 'prefer-const': 'error' },
  },
  { files: ['tests/**/*.js'], languageOptions: { globals: { ...globals.jest } } },
];
```

`continue-on-error: false` est la valeur par défaut ; l'écrire rend l'intention explicite. Avec `true`, une erreur ESLint serait affichée mais le pipeline continuerait.

> **Test → T08** (lint vert, puis lint volontairement cassé → pipeline rouge).

------------------------------------------------------------------------

## Partie E – Pipeline CI Laravel

### Étape 9 – Pipeline CI : Laravel

> **Énoncé**
>
> **Configuration du Workflow PHP** Créez `.github/workflows/laravel-ci.yml`. Ce pipeline installe Composer, configure l'environnement Laravel et exécute les tests PHPUnit ou Pest.
>
> **Code YAML Commenté**
>
> ``` yaml
> name: Laravel CI
> on:
>   push:
>     branches: [ main ]
> jobs:
>   build:
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>       - uses: shivammathur/setup-php@v2
>         with:
>           php-version: '8.2'
>           coverage: xdebug
>       - run: composer install --working-dir=laravel-api
>       - run: php artisan test --working-dir=laravel-api
> ```
>
> L'action `setup-php` gère la configuration spécifique de PHP et des extensions nécessaires.

**Mise en œuvre dans le projet.**

``` yaml
      - run: composer install --working-dir=laravel-api

      # [complément] Laravel a besoin d'un .env et d'une APP_KEY pour démarrer
      - name: Prepare Laravel environment
        working-directory: laravel-api
        run: |
          cp .env.example .env
          php artisan key:generate

      # [correction] "artisan" n'a pas d'option --working-dir
      - run: php artisan test
        working-directory: laravel-api
```

> **[correction] `php artisan test --working-dir=laravel-api`.** `--working-dir` est une option de **Composer**, pas d'Artisan. Lancée depuis la racine du dépôt, la commande échoue avant même de lire l'option : `Could not open input file: artisan`. La clé `working-directory: laravel-api` du step fait l'équivalent d'un `cd laravel-api`.

> **[complément] `.env` et `APP_KEY`.** Le `.env` n'est jamais versionné (il contient la clé de chiffrement). Sans lui, le test `ExampleTest` (page d'accueil `/`, qui chiffre les cookies) échoue avec *No application encryption key has been specified*. Le step le recrée depuis `.env.example` et génère une clé propre au run.

Tests PHPUnit ajoutés (`laravel-api/tests/Feature/ProductApiTest.php`, 7 tests) : liste, création (201), création sans prix (400), produit absent (404), modification, suppression (204), `/api/health`. Le trait `RefreshDatabase` recrée les tables avant chaque test.

`phpunit.xml` :

- en local, la base de test est **SQLite en mémoire** (`DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`) : aucun MySQL nécessaire ;
- dans GitHub Actions, les variables `DB_CONNECTION=mysql`, `DB_DATABASE=test_db`… du job (étapes 10-11) sont déjà définies ; PHPUnit **ne les remplace pas** (pas de `force="true"`), donc les tests tournent sur MySQL ;
- [complément] `<logging><junit outputFile="reports/junit.xml"/></logging>` produit le rapport PHPUnit, publié comme artifact `laravel-test-results`.

`coverage: xdebug` installe Xdebug pour pouvoir mesurer la couverture (`php artisan test --coverage`) ; `setup-php` active par défaut les extensions `pdo_mysql`, `mbstring`, `xml`, etc.

> **Test → T09.**

------------------------------------------------------------------------

## Partie F – Base de test, variables, cache et secrets

Ces quatre étapes modifient les trois workflows CI (10, 11, 12) et le workflow CD (13).

### Étape 10 – Intégration de MySQL pour les Tests

> **Énoncé**
>
> **Service de Base de Données** Les tests d'intégration nécessitent une base MySQL. Utilisez la section `services` de GitHub Actions pour démarrer un conteneur MySQL isolé.
>
> **Configuration du Service**
>
> ``` yaml
> services:
>   mysql:
>     image: mysql:8.0
>     env:
>       MYSQL_ROOT_PASSWORD: root
>       MYSQL_DATABASE: test_db
>     ports:
>       - 3306:3306
>     options: >-
>       --health-cmd="mysqladmin ping"
>       --health-interval=10s
>       --health-timeout=5s
>       --health-retries=3
> ```
>
> Le health-check garantit que la base est prête avant le lancement des tests.

**Mise en œuvre.** Le bloc `services` est placé **au niveau du job `build`** (même indentation que `runs-on` et `steps`) dans `spring-ci.yml`, `express-ci.yml` et `laravel-ci.yml`. GitHub démarre le conteneur avant le premier step (section *Initialize containers* du log) et attend que le health-check soit vert. `ports: 3306:3306` publie MySQL sur le runner : les tests s'y connectent via `127.0.0.1:3306`.

> **À savoir.** Pendant son initialisation, l'image MySQL démarre un serveur temporaire qui répond déjà à `mysqladmin ping` (par le socket local) alors que le port TCP n'est pas encore ouvert. Les tests d'intégration en tiennent compte : HikariCP (Spring) réessaie pendant 60 s (`initialization-fail-timeout`), le test Express réessaie la connexion pendant 60 s, et `composer install` (Laravel) dure assez longtemps pour que MySQL soit prêt.

### Étape 11 – Configuration des Variables d'Environnement

> **Énoncé**
>
> **Gestion des Variables** Configurez les variables d'environnement pour connecter les applications à la base de données de test. Utilisez la section `env` au niveau du job.
>
> **Exemple de Configuration**
>
> ``` yaml
> env:
>   DB_HOST: 127.0.0.1
>   DB_PORT: 3306
>   DB_DATABASE: test_db
>   DB_USERNAME: root
>   DB_PASSWORD: root
> ```
>
> Ces variables sont injectées dans le processus d'exécution des tests, permettant une configuration dynamique sans modifier le code.

**Mise en œuvre.** Le bloc `env` est ajouté au niveau du job dans les trois workflows CI. Chaque API lit ces mêmes noms :

| API | Lecture des variables |
|------------------------------------|------------------------------------|
| Spring Boot | `application.properties` : `${DB_HOST:localhost}`, `${DB_PORT:3306}`, `${DB_DATABASE:products_db}`, `${DB_USERNAME:root}`, `${DB_PASSWORD:root}` |
| Express.js | `src/db.js` : `process.env.DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` |
| Laravel | `config/database.php` : `env('DB_HOST')`… (les variables du job sont prioritaires sur `.env` et `phpunit.xml`) |

[complément] `laravel-ci.yml` ajoute `DB_CONNECTION: mysql` : sans elle, `phpunit.xml` imposerait SQLite.

Effet visible : la présence de `DB_HOST` **active les tests d'intégration** Spring (`@EnabledIfEnvironmentVariable`) et Express (`describe` au lieu de `describe.skip`). En local sans `DB_HOST` ils sont *skipped* ; dans le pipeline ils sont exécutés sur `test_db`.

> **Test → T10-11.**

### Étape 12 – Cache des Dépendances

> **Énoncé**
>
> **Optimisation par le Cache** Le cache réduit significativement le temps d'exécution des pipelines. Configurez le cache pour Maven, npm et Composer.
>
> **Exemple de Cache Maven**
>
> ``` yaml
> - name: Cache Maven packages
>   uses: actions/cache@v4
>   with:
>     path: ~/.m2
>     key: ${{ runner.os }}-maven-${{ hashFiles('**/pom.xml') }}
>     restore-keys: |
>       ${{ runner.os }}-maven-
> ```
>
> La clé de cache est basée sur le hash des fichiers de configuration, assurant une invalidation automatique lors des changements.

**Mise en œuvre pour les trois gestionnaires :**

| Pipeline | Cache | Clé |
|------------------------|------------------------|------------------------|
| Spring Boot | step `Cache Maven packages` de l'énoncé (avant `setup-java`) | `Linux-maven-<hash des pom.xml>` |
| Express.js | `cache: 'npm'` de `setup-node` (déjà présent à l'étape 7) | hash de `express-api/package-lock.json` |
| Laravel | deux steps : lecture du dossier de cache Composer, puis `actions/cache@v4` | `Linux-composer-<hash de composer.json + composer.lock>` |

``` yaml
      - name: Get Composer cache directory
        id: composer-cache
        run: echo "dir=$(composer config cache-files-dir)" >> "$GITHUB_OUTPUT"
      - name: Cache Composer packages
        uses: actions/cache@v4
        with:
          path: ${{ steps.composer-cache.outputs.dir }}
          key: ${{ runner.os }}-composer-${{ hashFiles('laravel-api/composer.json', 'laravel-api/composer.lock') }}
          restore-keys: |
            ${{ runner.os }}-composer-
```

`restore-keys` : si aucune entrée ne correspond exactement (un `pom.xml` a changé), GitHub restaure la plus récente qui commence par `Linux-maven-` ; Maven ne télécharge alors que la différence.

> **Test → T12** (premier run : *Cache not found* ; deuxième run : *Cache restored* et durée réduite).

### Étape 13 – Gestion des Secrets

> **Énoncé**
>
> **Protection des Informations Sensibles** Les secrets (clés API, mots de passe) ne doivent jamais être en clair dans le code. GitHub Actions permet de stocker des secrets au niveau du dépôt.
>
> **Accès aux Secrets**
>
> ``` yaml
> - name: Deploy
>   env:
>     API_KEY: ${{ secrets.API_KEY }}
>   run: echo "Using key $API_KEY"
> ```
>
> *Avertissement : Ne jamais afficher les secrets dans les logs. Utilisez des variables d'environnement temporaires.*
>
> Configurez les secrets via l'interface GitHub : Settings \> Secrets and variables \> Actions.

**Mise en œuvre.**

1.  **Settings → Secrets and variables → Actions → New repository secret** : nom `API_KEY`, valeur de votre choix (par exemple `lab13-demo-key-123`).
2.  Le step `Deploy` de l'énoncé est placé dans le job `deploy` de `cd-demo.yml` (étape 19), là où un déploiement réel utiliserait la clé.

> **À savoir.** Le `echo "Using key $API_KEY"` de l'énoncé montre la mécanique : GitHub **masque automatiquement** la valeur d'un secret dans les logs (`Using key ***`). Ce masquage ne fonctionne que pour la valeur exacte : un secret transformé (encodé en base64, découpé…) apparaîtrait en clair. D'où l'avertissement : on passe le secret par une variable d'environnement **du step** (portée minimale) et on ne l'affiche jamais volontairement. Si le secret n'est pas créé, `secrets.API_KEY` vaut une chaîne vide (pas d'erreur).

> **Test → T13.**

------------------------------------------------------------------------

## Partie G – Images Docker

Les trois Dockerfiles peuvent être testés **en local** avant d'être utilisés par le pipeline, grâce à `docker-compose.yml` (MySQL + 3 API construites depuis les sources).

### Étape 14 – Construction des Images Docker : Spring Boot

> **Énoncé**
>
> **Création du Dockerfile** Créez un `Dockerfile` dans `spring-api` pour containeriser l'application Spring Boot.
>
> **Code Dockerfile**
>
> ``` dockerfile
> FROM eclipse-temurin:21-jre
> WORKDIR /app
> COPY target/*.jar app.jar
> EXPOSE 8080
> ENTRYPOINT ["java", "-jar", "app.jar"]
> ```
>
> Cette image légère contient uniquement le JRE et le jar de l'application, optimisant la taille et la sécurité.

**Mise en œuvre.** `spring-api/Dockerfile` reprend exactement ce code. Le jar doit exister **avant** `docker build` :

``` powershell
mvn -B package --file spring-api/pom.xml      # produit spring-api/target/spring-api.jar
docker build -t lab13/spring-api:local spring-api
```

> **À savoir.** - `COPY target/*.jar` ne copie qu'un fichier : le plugin Spring Boot renomme le jar non exécutable en `spring-api.jar.original`, qui ne correspond pas au motif `*.jar`. - `spring-api/.dockerignore` exclut `src/`, `.mvn/`, `target/classes`… : seul le jar est envoyé au démon Docker (build plus rapide). - Image `21-jre` au lieu de `21-jdk-jammy` utilisée au LAB12 : sans compilateur ni outils de développement, elle est nettement plus légère et expose moins de composants vulnérables.

### Étape 15 – Construction des Images Docker : Express.js

> **Énoncé**
>
> **Containerisation Node.js** Créez un `Dockerfile` pour l'API Express.js. Utilisez une image Node.js officielle et copiez uniquement les fichiers nécessaires.
>
> **Code Dockerfile**
>
> ``` dockerfile
> FROM node:20-alpine
> WORKDIR /app
> COPY package*.json ./
> RUN npm ci --only=production
> COPY . .
> EXPOSE 3000
> CMD ["node", "server.js"]
> ```
>
> L'utilisation de `npm ci` assure une installation reproductible des dépendances de production.

**Mise en œuvre.** `express-api/Dockerfile` reprend ce code. Le `CMD ["node", "server.js"]` explique la création de `server.js` à la racine d'`express-api` (étape 7). « Copiez uniquement les fichiers nécessaires » est assuré par `express-api/.dockerignore` (`node_modules`, `tests`, `reports`, `eslint.config.js`…).

> **À savoir.** - Copier `package*.json` **avant** le code permet à Docker de réutiliser la couche `npm ci` tant que les dépendances ne changent pas. - Avec npm 10, `--only=production` est accepté mais signalé comme obsolète (`npm warn config only Use --omit=dev instead`). Le résultat est le même : `jest`, `eslint`, `supertest` ne sont pas installés dans l'image (vérifié). L'écriture moderne est `npm ci --omit=dev`.

### Étape 16 – Construction des Images Docker : Laravel

> **Énoncé**
>
> **Containerisation PHP/Laravel** Créez un `Dockerfile` pour Laravel. Utilisez une image PHP avec les extensions requises (pdo_mysql, etc.).
>
> **Code Dockerfile**
>
> ``` dockerfile
> FROM php:8.2-apache
> RUN docker-php-ext-install pdo_mysql
> COPY . /var/www/html
> RUN composer install --no-dev
> EXPOSE 80
> CMD ["apache2-foreground"]
> ```
>
> Cette configuration prépare l'environnement PHP avec les extensions nécessaires pour la connexion à MySQL.

**Mise en œuvre.** `laravel-api/Dockerfile` conserve les six instructions de l'énoncé dans leur ordre et ajoute ce qui manque pour que l'image se construise et réponde :

``` dockerfile
FROM php:8.2-apache
# [complément] outils utilisés par composer pour télécharger les paquets
RUN apt-get update && apt-get install -y --no-install-recommends git unzip libzip-dev && rm -rf /var/lib/apt/lists/*
RUN docker-php-ext-install pdo_mysql
# [complément] composer copié depuis l'image officielle composer:2
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
# [complément] Apache sert public/ et autorise le .htaccess de Laravel (mod_rewrite)
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!AllowOverride None!AllowOverride All!g' /etc/apache2/apache2.conf \
    && a2enmod rewrite
WORKDIR /var/www/html
COPY . /var/www/html
# [complément] .env créé depuis .env.example, dossiers inscriptibles par Apache
RUN cp .env.example .env && chown -R www-data:www-data storage bootstrap/cache
RUN composer install --no-dev --optimize-autoloader --no-interaction --no-progress
# [complément] clé de chiffrement propre à l'image
RUN php artisan key:generate --force
EXPOSE 80
CMD ["apache2-foreground"]
```

| Complément | Sans lui |
|------------------------------------|------------------------------------|
| `COPY --from=composer:2 …` | `composer: not found` – l'image `php` officielle ne contient pas Composer |
| `git unzip` | Composer ne peut pas extraire les archives des paquets |
| `APACHE_DOCUMENT_ROOT` + `AllowOverride All` + `a2enmod rewrite` | Apache sert `/var/www/html` (le code source !) et `/api/products` renvoie 404 : le point d'entrée de Laravel est `public/index.php` |
| `.env` + `key:generate` | erreur *No application encryption key* au premier appel |
| `chown www-data` | Laravel ne peut pas écrire dans `storage/` (logs, cache des vues) |

La table `products` est créée au démarrage du conteneur par `php artisan migrate --force` (commande définie dans `docker-compose.yml` et `docker-compose.demo.yml`, le `CMD` de l'image restant celui de l'énoncé).

**Test local des trois images** (depuis `backend-cicd-lab\`) :

``` powershell
mvn -B package --file spring-api/pom.xml
docker compose up -d --build --wait
docker compose ps
.\scripts\smoke-test.ps1 http://localhost:8080 http://localhost:3000 http://localhost:8000
docker compose down -v
```

> **Test → T14-16.**

------------------------------------------------------------------------

## Partie H – Construction et publication des images

### Étape 17 – Workflow de Build Docker

> **Énoncé**
>
> **Automatisation de la Construction** Créez un workflow `docker-build.yml` qui se déclenche après la réussite des tests CI. Il construit et tag les images Docker.
>
> **Code YAML**
>
> ``` yaml
> name: Docker Build
> on:
>   workflow_run:
>     workflows: ["Spring Boot CI", "Express.js CI", "Laravel CI"]
>     types: [completed]
> jobs:
>   build:
>     runs-on: ubuntu-latest
>     steps:
>       - uses: actions/checkout@v4
>       - uses: docker/build-push-action@v5
>         with:
>           context: ./spring-api
>           push: false
>           tags: ghcr.io/user/spring-api:latest
> ```
>
> Le déclenchement par `workflow_run` assure la séquence logique des pipelines.

**Mise en œuvre.** Le déclencheur `workflow_run` de l'énoncé est conservé. Pour que le workflow fonctionne réellement, quatre compléments sont nécessaires :

1.  **« après la réussite des tests CI »** : `types: [completed]` se déclenche aussi quand une CI **échoue**. De plus, chaque push termine trois CI, donc déclenche trois fois `Docker Build`. Le job **`gate`** interroge l'API GitHub (`gh api …/actions/workflows/<fichier>/runs?head_sha=<commit>`) : tant que les trois CI ne sont pas toutes `success` pour le commit, l'exécution s'annule elle-même (statut gris *cancelled*, qui n'est pas un échec). La dernière CI terminée déclenche l'exécution qui construit les images.
2.  **Les trois images** : une matrice `api: [spring-api, express-api, laravel-api]` reprend le step `build-push-action` de l'énoncé pour chaque dossier (`context: ./${{ matrix.api }}`).
3.  **Le jar Spring Boot** : le runner part d'un dépôt vierge ; le Dockerfile de l'étape 14 copie `target/*.jar`, il faut donc lancer `mvn -B package -DskipTests` avant `docker build` (steps limités à `matrix.api == 'spring-api'`).
4.  **Le bon commit** : `actions/checkout` reçoit `ref: ${{ github.event.workflow_run.head_sha }}`, sinon il prendrait le dernier commit de `main`, qui n'est pas forcément celui qui a été testé.

``` yaml
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - name: Check that the 3 CI pipelines succeeded for this commit
        env:
          GH_TOKEN: ${{ github.token }}
          SHA: ${{ github.event.workflow_run.head_sha }}
          TRIGGER_CONCLUSION: ${{ github.event.workflow_run.conclusion }}
        run: |
          ok=0
          for wf in spring-ci.yml express-ci.yml laravel-ci.yml; do
            c=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/$wf/runs?head_sha=$SHA&per_page=1" \
                  --jq '.workflow_runs[0].conclusion // "en cours"')
            if [ "$c" = "success" ]; then ok=$((ok+1)); fi
          done
          if [ "$TRIGGER_CONCLUSION" != "success" ] || [ "$ok" -ne 3 ]; then
            gh run cancel "$GITHUB_RUN_ID" -R "$GITHUB_REPOSITORY"; sleep 120; exit 1
          fi

  build:
    needs: gate
    strategy:
      matrix:
        api: [spring-api, express-api, laravel-api]
    ...
```

`concurrency: group: docker-build-<sha>` évite que deux exécutions du même commit construisent en parallèle.

> **À savoir.** `workflows:` référence le **nom** (`name:`) des workflows, pas le nom du fichier : renommer `name: Spring Boot CI` casserait la chaîne. Le déclencheur `workflow_run` ne fonctionne que pour un workflow présent sur la branche par défaut.

### Étape 18 – Publication sur GitHub Container Registry

> **Énoncé**
>
> **Push vers GHCR** Modifiez le workflow pour publier les images sur GHCR. Utilisez l'action `docker/login-action` avec les secrets GitHub.
>
> **Étapes de Publication**
>
> ``` yaml
> - uses: docker/login-action@v3
>   with:
>     registry: ghcr.io
>     username: ${{ github.actor }}
>     password: ${{ secrets.GITHUB_TOKEN }}
> - uses: docker/build-push-action@v5
>   with:
>     push: true
>     tags: ghcr.io/${{ github.repository_owner }}/spring-api:latest
> ```
>
> Le token `GITHUB_TOKEN` est fourni automatiquement par GitHub Actions pour les dépôts privés.

**Mise en œuvre** (job `build` de `docker-build.yml`) :

``` yaml
      - name: Lowercase repository owner              # [complément]
        run: echo "OWNER=${GITHUB_REPOSITORY_OWNER,,}" >> "$GITHUB_ENV"

      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - uses: docker/build-push-action@v5
        with:
          context: ./${{ matrix.api }}
          push: true
          tags: |
            ghcr.io/${{ env.OWNER }}/${{ matrix.api }}:latest
            ghcr.io/${{ env.OWNER }}/${{ matrix.api }}:${{ github.event.workflow_run.head_sha }}
          labels: |
            org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}
```

| Complément | Raison |
|------------------------------------|------------------------------------|
| `permissions: packages: write` (en tête du fichier) | sans ce droit, le `GITHUB_TOKEN` ne peut pas pousser : `denied: installation not allowed to Write organization package` / `permission_denied: write_package` |
| `OWNER` en minuscules | les noms d'images Docker doivent être en minuscules : `ghcr.io/Luchianhi/...` est refusé (`repository name must be lowercase`). `${VAR,,}` est la conversion en minuscules de bash |
| tag `:<sha>` en plus de `:latest` | chaque image est traçable jusqu'à son commit ; le CD déploie exactement l'image testée |
| label `org.opencontainers.image.source` | GHCR rattache le paquet au dépôt (il apparaît dans *Packages* sur la page du dépôt) |

> **À savoir.** `GITHUB_TOKEN` est créé automatiquement pour **chaque run, dans les dépôts publics comme privés**, et expire à la fin du job. Aucun secret n'est à créer pour GHCR. Les images sont privées par défaut : **Profil → Packages → spring-api → Package settings → Change visibility** pour les rendre publiques si besoin.

> **Test → T17-18.**

------------------------------------------------------------------------

## Partie I – Livraison continue et vérification

### Étape 19 – Pipeline de Livraison Continue (CD)

> **Énoncé**
>
> **Déploiement vers l'Environnement de Démonstration** Créez un workflow `cd-demo.yml` qui déploie les images vers un serveur de démonstration (ex: Fly.io, Render ou un VPS) après la publication sur GHCR.
>
> **Conditions de Déploiement**
>
> ``` yaml
> name: CD Demo
> on:
>   workflow_run:
>     workflows: ["Docker Build"]
>     types: [completed]
>     branches: [ main ]
> jobs:
>   deploy:
>     if: ${{ github.event.workflow_run.conclusion == 'success' }}
>     runs-on: ubuntu-latest
>     steps:
>       - name: Deploy to Demo
>         run: echo "Deploying to demo environment..."
> ```
>
> La condition `if` garantit que le déploiement n'a lieu que si le build a réussi.

**Mise en œuvre.** Le workflow de l'énoncé est conservé (déclencheur, condition `if`, step `Deploy to Demo`). Pour qu'il y ait réellement quelque chose à vérifier à l'étape 20, l'environnement de démonstration est **le runner lui-même** : les trois images publiées sur GHCR y sont démarrées avec `docker-compose.demo.yml` (MySQL + 3 API, tag = SHA du commit).

``` yaml
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.workflow_run.head_sha }}
      - name: Deploy                      # étape 13
        env:
          API_KEY: ${{ secrets.API_KEY }}
        run: echo "Using key $API_KEY"
      - name: Deploy to Demo              # étape 19
        run: echo "Deploying to demo environment..."
      - name: Lowercase repository owner
        run: echo "OWNER=${GITHUB_REPOSITORY_OWNER,,}" >> "$GITHUB_ENV"
      - uses: docker/login-action@v3      # images privées : connexion pour les télécharger
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - name: Start demo environment
        env:
          TAG: ${{ github.event.workflow_run.head_sha }}
        run: docker compose -f docker-compose.demo.yml up -d --wait
      - name: Smoke tests                 # étape 20
        run: bash scripts/smoke-test.sh http://localhost:8080 http://localhost:3000 http://localhost:8000
```

Les exécutions de `Docker Build` annulées par le `gate` ont la conclusion `cancelled` : la condition `if` de l'énoncé saute alors le job `deploy` (statut *skipped*). C'est la démonstration directe de la phrase « le déploiement n'a lieu que si le build a réussi ».

> **Vers un vrai serveur.** Remplacez le step `Start demo environment` par la commande de la plateforme, en gardant le reste : - **Render** : `curl -fsS -X POST "${{ secrets.RENDER_DEPLOY_HOOK }}"` (Deploy Hook du service). - **Fly.io** : `uses: superfly/flyctl-actions/setup-flyctl@master` puis `flyctl deploy --image ghcr.io/<owner>/express-api:<sha>` avec le secret `FLY_API_TOKEN`. - **VPS** : connexion SSH (`appleboy/ssh-action`) puis `docker compose pull && docker compose up -d`.
>
> et passez l'URL publique au script : `bash scripts/smoke-test.sh https://mon-api.onrender.com`.

### Étape 20 – Vérification du Bon Fonctionnement

> **Énoncé**
>
> **Tests de Fumée Post-Déploiement** Ajoutez une étape de vérification qui envoie des requêtes HTTP aux endpoints de l'API déployée pour confirmer leur disponibilité.
>
> **Script de Vérification**
>
> ``` bash
> curl -f http://demo.example.com/api/health || exit 1
> echo "API is healthy"
> ```
>
> Ce test de fumée détecte rapidement les erreurs de configuration ou de déploiement avant que les utilisateurs ne les rencontrent.

**Mise en œuvre.**

- L'endpoint `/api/health` est ajouté aux trois API (`HealthController.java`, route dans `src/app.js`, route dans `routes/api.php`). Il exécute `SELECT 1` : réponse `200 {"status":"UP"}` si MySQL répond, `503 {"status":"DOWN"}` sinon. Ainsi `curl -f` (qui échoue sur tout code HTTP ≥ 400) détecte aussi une mauvaise configuration de la base.
- `scripts/smoke-test.sh` applique les deux lignes de l'énoncé à chaque URL reçue (`http://demo.example.com` par défaut), avec trois ajouts : une attente de 60 s maximum le temps que l'API démarre, `-sS` (pas de barre de progression dans les logs) et un contrôle de `GET /api/products`.

``` bash
for BASE in "$@"; do
  for i in $(seq 1 30); do curl -fs -o /dev/null "$BASE/api/health" && break; sleep 2; done
  curl -fsS "$BASE/api/health" || exit 1
  echo "API is healthy"
  curl -fs -o /dev/null "$BASE/api/products" || exit 1
done
```

- `scripts/smoke-test.ps1` fait la même chose sous Windows pour vos tests locaux.
- En cas d'échec, le step `Show container logs on failure` (`if: failure()`) affiche les logs des conteneurs dans le run.

> **Test → T19-20.**

------------------------------------------------------------------------

## Partie J – Bonnes pratiques DevSecOps

### Étape 21 – Bonnes Pratiques DevSecOps

> **Énoncé**
>
> **Sécurité et Meilleur Privilège** Appliquez le principe du moindre privilège en limitant les permissions des workflows. Utilisez `permissions` pour restreindre l'accès aux secrets.
>
> **Configuration des Permissions**
>
> ``` yaml
> permissions:
>   contents: read
>   packages: write
> ```
>
> Activez l'analyse des dépendances (Dependabot) pour détecter les vulnérabilités dans les bibliothèques tierces. Évitez l'exposition d'informations sensibles dans les logs.

**Mise en œuvre – permissions.** Chaque workflow déclare uniquement ce dont il a besoin ; toute permission non citée vaut `none`.

| Workflow | `permissions` | Pourquoi |
|------------------------|------------------------|------------------------|
| `spring-ci.yml`, `express-ci.yml`, `laravel-ci.yml` | `contents: read` | lire le code, rien d'autre |
| `docker-build.yml` | `contents: read` · `packages: write` · `actions: write` | bloc de l'énoncé + droit d'annuler sa propre exécution (job `gate`) |
| `cd-demo.yml`, `security-scan.yml`, `canary-express.yml` | `contents: read` · `packages: read` | télécharger les images, sans pouvoir les modifier |
| `notify-failure.yml` | `contents: read` | – |

Les permissions effectives d'un job sont visibles dans son log : step **Set up job → GITHUB_TOKEN Permissions**.

**Mise en œuvre – Dependabot.**

1.  **Settings → Code security** (ou *Security & analysis*) : activez **Dependency graph**, **Dependabot alerts** et **Dependabot security updates**.
2.  `.github/dependabot.yml` (livré) demande des mises à jour hebdomadaires pour les cinq écosystèmes du dépôt : `maven` (`/spring-api`), `npm` (`/express-api`), `composer` (`/laravel-api`), `docker` (les trois Dockerfiles) et `github-actions` (les versions des actions des workflows).

**Autres bonnes pratiques appliquées :**

- secrets passés par `env:` au niveau du **step** (étape 13), jamais écrits dans le code ni dans `docker-compose` ;
- `.env` exclu de Git (`.gitignore`) et des images (`.dockerignore`) ; la clé Laravel est générée dans le runner ou dans l'image ;
- actions tierces référencées par une **version fixe** (`@v4`, `@v0.36.0`) ; en production, épinglez-les par SHA de commit (`uses: owner/action@<sha40>`) ;
- images de production minimales (`21-jre`, `node:20-alpine`, dépendances `--no-dev` / `--only=production`).

> **Test → T21.**

------------------------------------------------------------------------

## Partie K – Exercices d'approfondissement et conclusion

### Étape 22 – Exercices d'Approfondissement et Conclusion

> **Énoncé**
>
> **Exercices Proposés** 1. Ajouter un pipeline de sécurité avec Trivy pour scanner les images Docker. 2. Configurer un déploiement canary pour l'API Express.js. 3. Implémenter une notification Slack en cas d'échec du pipeline.
>
> **Livrables Attendus** - Dépôt GitHub avec workflows YAML commentés - Images Docker publiées sur GHCR - Rapports de tests JUnit, Jest et PHPUnit - README documentant le pipeline
>
> **Compétences Acquises** Vous maîtrisez désormais la mise en place de pipelines CI/CD robustes, sécurisés et automatisés pour des architectures backend hétérogènes.

#### Exercice 1 – Pipeline de sécurité Trivy (`security-scan.yml`)

- Déclenché après chaque `Docker Build` réussi (et à la main via *Run workflow*).
- Matrice sur les trois images `ghcr.io/<owner>/<api>:latest` ; `aquasecurity/trivy-action` produit un tableau des vulnérabilités **CRITICAL** et **HIGH** corrigeables (`ignore-unfixed: true`), affiché dans le log et publié en artifact `trivy-<api>`.
- `exit-code: '0'` : le scan informe sans bloquer. Passez à `'1'` pour faire échouer le pipeline dès qu'une faille critique est trouvée (politique *security gate*).

> **Sécurité de la chaîne d'approvisionnement.** En mars 2026, des identifiants compromis ont servi à détourner les anciens tags de `aquasecurity/trivy-action` vers un code malveillant (avis GitHub GHSA-69fq-xp46-6x23). Le workflow utilise la release immuable `v0.36.0`. C'est un exemple concret de la recommandation de l'étape 21 : épinglez les actions tierces par SHA et laissez Dependabot proposer les mises à jour.

#### Exercice 2 – Déploiement canary d'Express.js (`canary-express.yml`)

- Lancement manuel : *Actions → Canary Express → Run workflow*, avec `canary_tag` (ex. SHA d'un commit), `stable_tag` (`latest`) et `canary_weight` (`10` %).
- `deploy/canary/docker-compose.canary.yml` démarre MySQL, `express-stable`, `express-canary` et **Nginx** sur le port 8081. `nginx.conf.template` répartit le trafic par poids : `server express-stable:3000 weight=90; server express-canary:3000 weight=10;`.
- Le workflow envoie 100 requêtes à `/api/health` ; le champ `version` (variable `APP_VERSION`) indique quelle instance a répondu. Le résumé du run affiche la répartition (≈ 90 / 10).
- Aucune erreur → canary **promu** ; au moins une erreur → **rollback** (le job échoue, ce qui déclenche aussi la notification Slack).

#### Exercice 3 – Notification Slack (`notify-failure.yml`)

1.  Dans Slack : *Apps → Incoming Webhooks* (ou <https://api.slack.com/apps> → *Create App* → *Incoming Webhooks* → *Add New Webhook to Workspace*) → choisir un canal → copier l'URL `https://hooks.slack.com/services/...`.
2.  GitHub : secret `SLACK_WEBHOOK_URL` avec cette URL.
3.  Le workflow écoute la fin de `Spring Boot CI`, `Express.js CI`, `Laravel CI` et `Docker Build` ; si la conclusion est `failure`, `slackapi/slack-github-action@v2.1.0` publie le nom du workflow, la branche et le lien du run. Sans secret, il affiche seulement un avertissement.

> **À savoir.** GitHub limite les chaînes `workflow_run` à **trois niveaux** (CI → Docker Build → CD Demo). `CD Demo` n'est donc pas écouté par `notify-failure.yml` (ce serait un 4ᵉ niveau, jamais déclenché) ; pour lui, on ajouterait un step Slack `if: failure()` directement dans `cd-demo.yml`.

#### Livrables – où les trouver

| Livrable | Emplacement |
|------------------------------------|------------------------------------|
| Dépôt GitHub avec workflows YAML commentés | `https://github.com/USER/backend-cicd-lab` – `.github/workflows/*.yml` (chaque fichier commence par un en-tête qui renvoie aux étapes) |
| Images Docker publiées sur GHCR | page du dépôt → *Packages* : `spring-api`, `express-api`, `laravel-api` (tags `latest` et `<sha>`) |
| Rapports de tests JUnit, Jest et PHPUnit | artifacts `spring-test-results`, `express-test-results`, `laravel-test-results` de chaque run CI |
| README documentant le pipeline | `README.md` (complété avec vos captures, voir `GUIDE_TESTS.md`) |

**Compétences acquises.** Trois pipelines CI hétérogènes (Maven, npm, Composer) avec base de test, variables, cache et rapports ; une chaîne de livraison (`workflow_run`) qui construit, publie et déploie uniquement du code testé ; et les réflexes DevSecOps : moindre privilège, secrets, Dependabot, scan d'images.

> **Test → T22** (exercices + vue d'ensemble).

------------------------------------------------------------------------

## Annexe – Dépannage

| Symptôme | Cause probable | Solution |
|------------------------|------------------------|------------------------|
| `docker-build.yml` ne se déclenche jamais | workflow absent de `main`, ou `name:` des CI modifié | pousser sur `main` ; garder `Spring Boot CI`, `Express.js CI`, `Laravel CI` |
| Toutes les exécutions `Docker Build` sont *cancelled* | une des trois CI est rouge pour ce commit | corriger la CI en échec ; le `gate` affiche l'état des 3 CI dans son log |
| `denied: permission_denied: write_package` | `packages: write` manquant, ou paquet créé par un autre dépôt | vérifier `permissions` ; *Package settings → Manage Actions access* → ajouter le dépôt en *Write* |
| `repository name must be lowercase` | propriétaire avec majuscules | utiliser `env.OWNER` (step *Lowercase repository owner*) |
| `COPY failed: no source files were specified` (Spring) | jar non construit avant `docker build` | `mvn -B package` avant le build (step *Build Spring Boot jar*) |
| `Could not open input file: artisan` | commande Artisan lancée hors de `laravel-api` | `working-directory: laravel-api` |
| `No application encryption key has been specified` | pas de `.env` / `APP_KEY` | step *Prepare Laravel environment* |
| Tests d'intégration *skipped* dans le pipeline | bloc `env` absent ou mal indenté | `env:` au niveau du job, aligné sur `runs-on` |
| `Communications link failure` / `ECONNREFUSED 127.0.0.1:3306` | MySQL pas encore prêt ou service absent | vérifier `services:` et le health-check ; relancer le job |
| `npm ci` : *lock file out of sync* | `package.json` modifié sans `npm install` | `npm install --prefix express-api` puis commit du `package-lock.json` |
| `manifest unknown` au `docker compose pull` du CD | image du tag `<sha>` absente | vérifier que le run `Docker Build` correspondant a bien construit les 3 images |
