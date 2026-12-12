# Guide de test et des captures – LAB13

Ce guide accompagne [`GUIDE_LAB13.md`](GUIDE_LAB13.md). Pour chaque étape qui produit quelque chose de vérifiable, il donne :

- **les commandes de test** à exécuter (en local ou sur GitHub) ;
- **le résultat attendu** (critère de réussite) ;
- **la capture à prendre**, avec son nom de fichier exact.

Toutes les captures vont dans `captures/resultats/`. Le [`README.md`](README.md) les affiche déjà à leur place : dès qu'un fichier portant le bon nom est déposé dans ce dossier (et poussé sur GitHub), il apparaît dans le README.

------------------------------------------------------------------------

## Sommaire

| Test | Étape(s) | Ce qui est vérifié | Captures |
|------------|-----------|----------------------------------------------|-----|
| [T00](#t00--outils-installés-étape-0) | 0 | Outils installés | 1 |
| [T04](#t04--dépôt-github-étape-4) | 4 | Dépôt créé et structure poussée | 2 |
| [T05](#t05--pipeline-ci-spring-boot-étape-5) | 5 | Build Maven local + run « Spring Boot CI » vert | 2 |
| [T06](#t06--rapports-junit-étape-6) | 6 | Artifact `spring-test-results` (y compris en cas d'échec) | 2 |
| [T07](#t07--pipeline-ci-expressjs-étape-7) | 7 | Tests Jest locaux + run « Express.js CI » vert | 2 |
| [T08](#t08--analyse-eslint-étape-8) | 8 | Lint vert, puis pipeline arrêté par une erreur ESLint | 2 |
| [T09](#t09--pipeline-ci-laravel-étape-9) | 9 | Tests PHPUnit locaux + run « Laravel CI » vert | 2 |
| [T10-11](#t10-11--mysql-de-test-et-variables-étapes-10-et-11) | 10 · 11 | Service MySQL démarré, tests d'intégration exécutés | 2 |
| [T12](#t12--cache-des-dépendances-étape-12) | 12 | Cache absent au 1ᵉʳ run, restauré au 2ᵉ | 2 |
| [T13](#t13--secret-api_key-étape-13) | 13 | Secret créé et masqué dans les logs | 2 |
| [T14-16](#t14-16--images-docker-en-local-étapes-14-à-16) | 14 · 15 · 16 | Les 3 images se construisent et répondent | 4 |
| [T17-18](#t17-18--build-docker-et-publication-ghcr-étapes-17-et-18) | 17 · 18 | Gate, build des 3 images, paquets GHCR | 4 |
| [T19-20](#t19-20--cd-demo-et-tests-de-fumée-étapes-19-et-20) | 19 · 20 | Déploiement de démonstration + tests de fumée | 3 |
| [T21](#t21--permissions-et-dependabot-étape-21) | 21 | Permissions du token, Dependabot actif | 2 |
| [T22](#t22--exercices-et-vue-densemble-étape-22) | 22 | Trivy, canary, Slack, vue d'ensemble | 4 |
| [Récapitulatif](#récapitulatif-des-captures) | – | Liste complète des 36 captures | – |

Les étapes 1, 2 et 3 (introduction et concepts) ne produisent rien à tester : leur contenu est résumé dans le README.

------------------------------------------------------------------------

## Avant de commencer

### Préparer le dossier des captures

Depuis la racine `backend-cicd-lab\` :

``` powershell
New-Item -ItemType Directory -Force captures\resultats | Out-Null
```

### Prendre une bonne capture

- **Windows :** `Win + Maj + S`, puis collez dans Paint et enregistrez en **PNG** dans `captures\resultats\` sous le nom indiqué. Respectez exactement les noms : c'est ce qui les fait apparaître dans le README.
- **Terminal :** cadrez la commande **et** son résultat ; agrandissez la police (`Ctrl + molette`).
- **GitHub Actions :** ouvrez le run (*Actions → nom du workflow → run*), puis le job ; dépliez le step concerné. La pastille verte/rouge, le nom du workflow, le commit et la durée doivent être visibles.
- **Masquez** les informations personnelles inutiles (adresse e-mail, jetons). Le nom du dépôt peut rester visible.

### Suivre les runs depuis le terminal (facultatif)

``` powershell
gh auth login                      # une seule fois
gh run list --limit 10             # derniers runs de tous les workflows
gh run watch                       # suit le run en cours
```

### Convention des encadrés

- ✅ **Attendu** : critère de réussite.
- 📸 **Capture** : nom du fichier à enregistrer.
- ↩️ **Remise en état** : commandes pour revenir à un pipeline vert après un test d'échec volontaire.

------------------------------------------------------------------------

## T00 – Outils installés (étape 0)

``` powershell
git --version
java -version
mvn -v
node -v ; npm -v
php -v ; composer -V
php -m | Select-String -Pattern "pdo_mysql|pdo_sqlite"
docker version --format "{{.Server.Version}}" ; docker compose version
```

✅ **Attendu :** Java 21, Maven ≥ 3.9, Node ≥ 20, PHP ≥ 8.2 avec `pdo_mysql` et `pdo_sqlite`, Docker Desktop démarré.

> Si `pdo_sqlite` manque (tests Laravel locaux) : dans `php.ini`, décommentez `extension=pdo_sqlite` et `extension=sqlite3`.

📸 **Capture :** `etape00_versions.png`

------------------------------------------------------------------------

## T04 – Dépôt GitHub (étape 4)

``` powershell
cd "D:\08_ETUDES\0851_FORMATIONS\MASTER IAIDDWM\SEMESTRE 2\M10_Développement Backend\LAB13\backend-cicd-lab"
if (Test-Path _github) { Rename-Item _github .github }   # voir GUIDE_LAB13, 0.2
git init
git add .
git commit -m "Init structure lab 13"
git branch -M main
git remote add origin git@github.com:USER/backend-cicd-lab.git
git push -u origin main
git log --oneline -1 ; git remote -v
```

✅ **Attendu :** le push se termine par `branch 'main' set up to track 'origin/main'`. Sur GitHub, la page du dépôt montre `.github/`, `spring-api/`, `express-api/`, `laravel-api/`. Le push déclenche déjà les trois CI (onglet *Actions*).

📸 **Captures :** - `etape04_git_push.png` – terminal : commit + push. - `etape04_depot_github.png` – page d'accueil du dépôt sur GitHub (arborescence visible).

------------------------------------------------------------------------

## T05 – Pipeline CI Spring Boot (étape 5)

**En local :**

``` powershell
mvn -B package --file spring-api/pom.xml
```

✅ **Attendu :** `Tests run: …, Failures: 0, Errors: 0` puis `BUILD SUCCESS` ; le fichier `spring-api\target\spring-api.jar` existe. Sans variable `DB_HOST`, les 2 tests d'intégration sont ignorés (*Skipped*) : c'est normal.

**Sur GitHub :** *Actions → Spring Boot CI →* run du dernier push.

✅ **Attendu :** pastille verte ; le step `Run mvn -B package --file spring-api/pom.xml` affiche `BUILD SUCCESS`.

📸 **Captures :** - `etape05_mvn_package_local.png` – fin de la sortie Maven locale (résumé des tests + `BUILD SUCCESS`). - `etape05_spring_ci_vert.png` – run « Spring Boot CI » vert, steps dépliés.

------------------------------------------------------------------------

## T06 – Rapports JUnit (étape 6)

**Cas nominal :** en bas de la page du run « Spring Boot CI », section **Artifacts** : `spring-test-results`. Téléchargez-le et ouvrez un `TEST-ma.lab13.products.ProductControllerTest.xml`.

✅ **Attendu :** l'artifact contient les fichiers `TEST-*.xml` et `*.txt` de Surefire ; dans le pipeline, `ProductApiIntegrationTest` est **exécuté** (base MySQL présente).

**Cas d'échec (démontre `if: always()`) :** cassez volontairement un test.

``` powershell
# dans ProductControllerTest.java, remplacez .value("Clavier") par .value("Clavier-KO")
git commit -am "test: échec volontaire (T06)" ; git push
```

✅ **Attendu :** run rouge, le step `Run Tests` est sauté **mais** `Upload Test Report` s'exécute : l'artifact existe et le `.txt` indique l'assertion en échec. `Docker Build` est annulé par le gate (aucune image construite).

↩️ **Remise en état :** `git revert --no-edit HEAD ; git push`

📸 **Captures :** - `etape06_artifact_spring.png` – section *Artifacts* du run vert + contenu du rapport. - `etape06_test_echec_rapport.png` – run rouge où `Upload Test Report` est quand même exécuté.

------------------------------------------------------------------------

## T07 – Pipeline CI Express.js (étape 7)

**En local (depuis la racine, comme dans le pipeline) :**

``` powershell
npm ci --prefix express-api
npm test --prefix express-api
```

✅ **Attendu :** `Tests: 2 skipped, 9 passed, 11 total` (les 2 tests d'intégration sont ignorés sans `DB_HOST`) ; fichier `express-api\reports\junit.xml` créé.

**Sur GitHub :** *Actions → Express.js CI*.

✅ **Attendu :** run vert ; dans le step `npm test`, `Tests: 11 passed, 11 total` (intégration exécutée sur MySQL) ; artifact `express-test-results`.

📸 **Captures :** - `etape07_npm_test_local.png` – sortie Jest locale. - `etape07_express_ci_vert.png` – run « Express.js CI » vert, step `npm test` déplié.

------------------------------------------------------------------------

## T08 – Analyse ESLint (étape 8)

**Lint vert en local :**

``` powershell
npm run lint --prefix express-api
```

✅ **Attendu :** aucune sortie après `> eslint .` (code de retour 0).

**Lint en échec dans le pipeline :**

``` powershell
Add-Content express-api\src\app.js "`nvar inutilise = 1;"
npm run lint --prefix express-api          # 2 erreurs : no-var, no-unused-vars
git commit -am "test: erreur ESLint volontaire (T08)" ; git push
```

✅ **Attendu :** « Express.js CI » rouge ; le step `Lint Code` est en erreur et les steps suivants (`npm test`) ne s'exécutent pas.

↩️ **Remise en état :** `git revert --no-edit HEAD ; git push`

📸 **Captures :** - `etape08_lint_local.png` – terminal : lint vert puis les 2 erreurs après la modification. - `etape08_lint_echec_pipeline.png` – run rouge, step `Lint Code` déplié, `npm test` grisé.

------------------------------------------------------------------------

## T09 – Pipeline CI Laravel (étape 9)

**En local (SQLite en mémoire, aucune base à installer) :**

``` powershell
cd laravel-api
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan test
cd ..
```

✅ **Attendu :** `Tests: 9 passed` (7 tests `ProductApiTest` + 2 tests d'exemple) ; fichier `laravel-api\reports\junit.xml` créé.

**Sur GitHub :** *Actions → Laravel CI*.

✅ **Attendu :** run vert ; step `Run php artisan test` : 9 tests passés **sur MySQL** ; artifact `laravel-test-results`.

📸 **Captures :** - `etape09_artisan_test_local.png` – sortie de `php artisan test` en local. - `etape09_laravel_ci_vert.png` – run « Laravel CI » vert.

------------------------------------------------------------------------

## T10-11 – MySQL de test et variables (étapes 10 et 11)

**Sur GitHub :** ouvrez le job `build` d'un run CI (n'importe lequel des trois).

✅ **Attendu :** - step **Initialize containers** : `mysql:8.0` téléchargé, puis `mysql service is healthy` ; - step `npm test` (Express) : `Intégration MySQL › CRUD complet` **passé** (et non *skipped*) ; pour Spring, `ProductApiIntegrationTest` apparaît dans `Tests run` sans *Skipped*.

**Facultatif – même test en local avec MySQL :**

``` powershell
docker compose up -d --wait mysql                       # MySQL sur le port 3307
$env:DB_HOST="127.0.0.1"; $env:DB_PORT="3307"; $env:DB_DATABASE="products_db"
$env:DB_USERNAME="root"; $env:DB_PASSWORD="root"
npm test --prefix express-api                           # Tests: 11 passed
Remove-Item Env:DB_HOST, Env:DB_PORT, Env:DB_DATABASE, Env:DB_USERNAME, Env:DB_PASSWORD
docker compose down -v
```

📸 **Captures :** - `etape10_service_mysql.png` – step *Initialize containers* déplié (service healthy). - `etape11_tests_integration.png` – tests d'intégration exécutés dans le pipeline (ou en local avec `DB_HOST`).

------------------------------------------------------------------------

## T12 – Cache des dépendances (étape 12)

1.  Premier run après le push initial : step **Cache Maven packages** → `Cache not found for input keys: Linux-maven-…`. En fin de job, step *Post Cache Maven packages* → `Cache saved`.
2.  Relancez : *Actions → Spring Boot CI → Run workflow* (ou *Re-run all jobs*).

✅ **Attendu :** au 2ᵉ run, `Cache restored from key: Linux-maven-…` et une durée du step Maven nettement plus courte. Même chose pour Laravel (`Cache Composer packages`) et Express (`setup-node` : `Cache restored`). La liste des caches est visible dans *Actions → Caches* (menu de gauche).

📸 **Captures :** - `etape12_cache_miss.png` – 1ᵉʳ run : *Cache not found*. - `etape12_cache_hit.png` – 2ᵉ run : *Cache restored* (ou la page *Actions → Caches*).

------------------------------------------------------------------------

## T13 – Secret API_KEY (étape 13)

1.  **Settings → Secrets and variables → Actions → New repository secret** : `API_KEY` = `lab13-demo-key-123`.
2.  Après le prochain déploiement (T19), ouvrez le job `deploy` de « CD Demo », step **Deploy**.

✅ **Attendu :** la page des secrets montre `API_KEY` (valeur jamais réaffichée) ; le log affiche `Using key ***`.

📸 **Captures :** - `etape13_secret_api_key.png` – page *Actions secrets* avec `API_KEY`. - `etape13_secret_masque.png` – log du step `Deploy` avec `***`.

------------------------------------------------------------------------

## T14-16 – Images Docker en local (étapes 14 à 16)

``` powershell
mvn -B package -DskipTests --file spring-api/pom.xml
docker build -t lab13/spring-api:local  spring-api
docker build -t lab13/express-api:local express-api
docker build -t lab13/laravel-api:local laravel-api
docker images "lab13/*"
```

✅ **Attendu :** les trois builds se terminent par `naming to docker.io/lab13/…:local` ; `docker images` liste les trois images.

**Les trois API ensemble (MySQL + 3 conteneurs) :**

``` powershell
docker compose up -d --build --wait
docker compose ps
.\scripts\smoke-test.ps1 http://localhost:8080 http://localhost:3000 http://localhost:8000
Invoke-RestMethod -Method Post http://localhost:8000/api/products -ContentType "application/json" -Body '{"name":"Test Docker","price":9.99}'
docker compose down -v
```

✅ **Attendu :** 4 services `running`/`healthy` ; le script affiche trois fois `API is healthy` puis `Tous les tests de fumee sont passes.` ; le POST Laravel renvoie le produit créé.

📸 **Captures :** - `etape14_docker_build_spring.png` – fin du `docker build` Spring Boot. - `etape15_docker_build_express.png` – fin du `docker build` Express.js (on voit `npm ci --only=production`). - `etape16_docker_build_laravel.png` – fin du `docker build` Laravel. - `etape16_compose_smoke_local.png` – `docker compose ps` + sortie de `smoke-test.ps1`.

------------------------------------------------------------------------

## T17-18 – Build Docker et publication GHCR (étapes 17 et 18)

Après un push sur `main`, les trois CI se terminent puis déclenchent chacune `Docker Build`.

✅ **Attendu dans *Actions → Docker Build* :** - deux exécutions **annulées** (gris) : le log du job `gate` liste les 3 CI avec au moins une `en cours`, et le résumé indique `2/3 pipelines CI au vert` (ou `1/3`) ; - une exécution **verte** : `gate` affiche `3/3`, puis les jobs `build (spring-api)`, `build (express-api)`, `build (laravel-api)` sont verts ; le step `docker/build-push-action` se termine par `pushing manifest for ghcr.io/<owner>/<api>:latest`.

**Paquets publiés :** page du dépôt → colonne de droite *Packages* (ou *Profil → Packages*) : `spring-api`, `express-api`, `laravel-api`, chacun avec les tags `latest` et `<sha>`.

**Téléchargement d'une image (facultatif) :** créez un *Personal access token (classic)* avec le droit `read:packages`, puis :

``` powershell
docker login ghcr.io -u USER          # mot de passe = le token
docker pull ghcr.io/<owner-en-minuscules>/express-api:latest
docker logout ghcr.io
```

📸 **Captures :** - `etape17_gate_annule.png` – exécution annulée, log du `gate` (`1/3` ou `2/3`). - `etape17_docker_build_vert.png` – exécution verte avec les 3 jobs de la matrice. - `etape18_ghcr_packages.png` – liste des 3 paquets GHCR (ou la page d'un paquet avec ses tags). - `etape18_docker_pull.png` – `docker pull` réussi (ou step *push* dans le log du build).

------------------------------------------------------------------------

## T19-20 – CD Demo et tests de fumée (étapes 19 et 20)

Le run vert de `Docker Build` déclenche **CD Demo**.

✅ **Attendu :** - job `deploy` vert ; step `Deploy to Demo` : `Deploying to demo environment...` ; - step `Start demo environment` : 4 conteneurs `Healthy`/`Started` ; - step `Smoke tests` : pour chaque URL, `{"status":"UP",...}` puis `API is healthy`, et à la fin `Tous les tests de fumée sont passés.` - les exécutions de CD Demo déclenchées par les `Docker Build` **annulés** ont le job `deploy` **skipped** (condition `if` de l'étape 19).

**Test d'échec du test de fumée (facultatif) :** dans `scripts/smoke-test.sh`, remplacez `/api/health` par `/api/healthz` dans la ligne `curl -fsS`, poussez : le step `Smoke tests` échoue (`404`), puis `Show container logs on failure` s'exécute. ↩️ `git revert --no-edit HEAD ; git push`

📸 **Captures :** - `etape19_cd_demo_vert.png` – run « CD Demo » vert, steps dépliés. - `etape19_deploy_skipped.png` – un run « CD Demo » avec le job `deploy` *skipped*. - `etape20_smoke_tests.png` – step `Smoke tests` déplié (`API is healthy` ×3).

------------------------------------------------------------------------

## T21 – Permissions et Dependabot (étape 21)

1.  Dans n'importe quel job, step **Set up job**, dépliez **GITHUB_TOKEN Permissions**. ✅ CI : `Contents: read` uniquement ; Docker Build : `Actions: write`, `Contents: read`, `Packages: write`.
2.  **Settings → Code security** : activez *Dependency graph*, *Dependabot alerts*, *Dependabot security updates*.
3.  **Insights → Dependency graph → Dependabot** : les 5 écosystèmes (`maven`, `npm`, `composer`, `docker`, `github-actions`) apparaissent avec leur dernier contrôle ; les pull requests de mise à jour arrivent dans l'onglet *Pull requests*.

📸 **Captures :** - `etape21_permissions_token.png` – section *GITHUB_TOKEN Permissions* du job `build` de Docker Build. - `etape21_dependabot.png` – page Dependabot (écosystèmes surveillés ou alertes / PR ouvertes).

------------------------------------------------------------------------

## T22 – Exercices et vue d'ensemble (étape 22)

**Exercice 1 – Trivy :** se lance tout seul après chaque `Docker Build` vert (ou *Actions → Security Scan → Run workflow*). ✅ 3 jobs `trivy (…)` ; le step `Show report` affiche le tableau des vulnérabilités ; artifacts `trivy-spring-api`, `trivy-express-api`, `trivy-laravel-api`.

**Exercice 2 – Canary :** *Actions → Canary Express → Run workflow* (laisser les valeurs par défaut, `canary_weight` = 10). ✅ Le résumé du run affiche un tableau `stable 90 / canary 10 / erreurs 0` et « Canary **promu** ».

**Exercice 3 – Slack :** créez le secret `SLACK_WEBHOOK_URL` (voir GUIDE_LAB13, étape 22), puis provoquez un échec (T08). ✅ Un message `:x: Échec du workflow Express.js CI sur main` arrive dans le canal Slack. Sans secret : avertissement jaune dans le run « Notify Failure ».

**Vue d'ensemble :** onglet *Actions*, filtre « All workflows », après un push propre.

📸 **Captures :** - `etape22_trivy.png` – rapport Trivy d'une image. - `etape22_canary.png` – résumé du run Canary Express (répartition du trafic). - `etape22_slack.png` – message reçu dans Slack (ou avertissement du run Notify Failure). - `etape22_vue_ensemble_actions.png` – liste des runs : 3 CI → Docker Build → CD Demo → Security Scan, tous verts.

------------------------------------------------------------------------

## Nettoyage final

``` powershell
docker compose down -v
docker compose -f docker-compose.demo.yml down -v 2>$null
docker image rm lab13/spring-api:local lab13/express-api:local lab13/laravel-api:local
```

Sur GitHub, les caches et artifacts expirent seuls ; les paquets GHCR restent (supprimables depuis *Package settings → Delete this package*).

------------------------------------------------------------------------

## Récapitulatif des captures {#récapitulatif-des-captures}

| \#  | Fichier                            | Test   |
|-----|------------------------------------|--------|
| 1   | `etape00_versions.png`             | T00    |
| 2   | `etape04_git_push.png`             | T04    |
| 3   | `etape04_depot_github.png`         | T04    |
| 4   | `etape05_mvn_package_local.png`    | T05    |
| 5   | `etape05_spring_ci_vert.png`       | T05    |
| 6   | `etape06_artifact_spring.png`      | T06    |
| 7   | `etape06_test_echec_rapport.png`   | T06    |
| 8   | `etape07_npm_test_local.png`       | T07    |
| 9   | `etape07_express_ci_vert.png`      | T07    |
| 10  | `etape08_lint_local.png`           | T08    |
| 11  | `etape08_lint_echec_pipeline.png`  | T08    |
| 12  | `etape09_artisan_test_local.png`   | T09    |
| 13  | `etape09_laravel_ci_vert.png`      | T09    |
| 14  | `etape10_service_mysql.png`        | T10-11 |
| 15  | `etape11_tests_integration.png`    | T10-11 |
| 16  | `etape12_cache_miss.png`           | T12    |
| 17  | `etape12_cache_hit.png`            | T12    |
| 18  | `etape13_secret_api_key.png`       | T13    |
| 19  | `etape13_secret_masque.png`        | T13    |
| 20  | `etape14_docker_build_spring.png`  | T14-16 |
| 21  | `etape15_docker_build_express.png` | T14-16 |
| 22  | `etape16_docker_build_laravel.png` | T14-16 |
| 23  | `etape16_compose_smoke_local.png`  | T14-16 |
| 24  | `etape17_gate_annule.png`          | T17-18 |
| 25  | `etape17_docker_build_vert.png`    | T17-18 |
| 26  | `etape18_ghcr_packages.png`        | T17-18 |
| 27  | `etape18_docker_pull.png`          | T17-18 |
| 28  | `etape19_cd_demo_vert.png`         | T19-20 |
| 29  | `etape19_deploy_skipped.png`       | T19-20 |
| 30  | `etape20_smoke_tests.png`          | T19-20 |
| 31  | `etape21_permissions_token.png`    | T21    |
| 32  | `etape21_dependabot.png`           | T21    |
| 33  | `etape22_trivy.png`                | T22    |
| 34  | `etape22_canary.png`               | T22    |
| 35  | `etape22_slack.png`                | T22    |
| 36  | `etape22_vue_ensemble_actions.png` | T22    |

Vérifier qu'aucune capture ne manque (PowerShell, depuis la racine) :

``` powershell
$attendues = (Select-String -Path GUIDE_TESTS.md -Pattern '\| `(etape\d\d_[a-z0-9_]+\.png)` \|').Matches | ForEach-Object { $_.Groups[1].Value }
$attendues | Where-Object { -not (Test-Path "captures\resultats\$_") }
```

La commande n'affiche rien quand les 36 captures sont présentes.

## Checklist finale du rendu

- [ ] Les 3 CI sont vertes sur le dernier commit de `main`.
- [ ] `Docker Build` a une exécution verte avec les 3 images ; les 3 paquets sont visibles dans GHCR.
- [ ] `CD Demo` est vert et ses tests de fumée passent.
- [ ] Les artifacts `spring-test-results`, `express-test-results`, `laravel-test-results` sont présents.
- [ ] Le secret `API_KEY` existe ; Dependabot est activé.
- [ ] Les 36 captures sont dans `captures/resultats/` et s'affichent dans le README sur GitHub.
- [ ] Dans le README : `USER` remplacé par votre identifiant GitHub (badges et liens).
