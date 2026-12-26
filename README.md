# TVCozri

TVCozri est une application de découverte de films. On peut parcourir les films du moment, consulter une fiche, laisser le hasard choisir un film et enregistrer ses découvertes dans une collection personnelle.

## Évolution envisagée

TVCozri a vocation à devenir un réseau social consacré aux films et aux séries. Le catalogue de séries, le partage de recommandations et les discussions entre passionnés font partie des pistes envisagées. Ces fonctions sociales ne sont pas encore disponibles.

## Aperçu du Projet

Le dépôt contient deux applications principales :

- `back-api` : API backend développée avec Symfony, API Platform, Doctrine et JWT.
- `front-cine` : interface web développée avec React, TypeScript, Vite et Tailwind CSS.

Le backend centralise l’authentification, les utilisateurs, les blogs, les films sauvegardés et certains appels vers TMDB. Le frontend consomme l’API Symfony et utilise aussi TMDB directement pour certaines vues de catalogue.

## Fonctionnalités disponibles

### Authentification et Utilisateurs

- Inscription utilisateur.
- Connexion avec JWT.
- Récupération du profil connecté.
- Mise à jour et suppression d’utilisateurs.
- Gestion des rôles utilisateur et administrateur.

### Films et TMDB

- Affichage des films populaires.
- Affichage des films du moment.
- Recherche et consultation de films par genre.
- Détail d’un film : résumé, note, date de sortie, affiche, crédits et plateformes.
- Randomizer de films.
- Import de films TMDB en base de données via commandes Symfony.

### Espace Utilisateur

- Ajout de films dans une collection personnelle.
- Consultation des films sauvegardés.
- Suppression d’un film sauvegardé.
- Pages protégées côté frontend.

### Blog

- Liste des articles.
- Page détail d’un article.
- Création, modification et suppression d’articles.
- Upload d’images et de vidéos dans `back-api/public/uploads/blogs`.

### Administration

- Route réservée aux administrateurs.
- Consultation, mise à jour et suppression des utilisateurs via l’API.

## Stack Technique

### Backend

- PHP `>= 8.2 < 8.5` hors dépendances de développement
- Symfony `7.2`
- API Platform `4`
- Doctrine ORM
- Doctrine Migrations
- LexikJWTAuthenticationBundle
- Nelmio CORS
- VichUploaderBundle
- Predis / SncRedisBundle
- PHPUnit

### Frontend

- React `18`
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Swiper
- Lucide React
- Vitest
- Testing Library

### Services Externes

- TMDB API v3
- MySQL pour l’installation locale

## Structure du Dépôt

```text
.
├── back-api/
│   ├── bin/                    # Console Symfony et PHPUnit
│   ├── config/                 # Configuration Symfony, sécurité, CORS, Doctrine
│   ├── migrations/             # Migrations Doctrine
│   ├── public/                 # Point d’entrée public et fichiers uploadés
│   ├── src/
│   │   ├── Command/            # Commandes d’import TMDB
│   │   ├── Controller/         # Routes API
│   │   ├── Entity/             # Entités Doctrine et ressources API
│   │   ├── EventListener/      # Personnalisation JWT
│   │   ├── OpenApi/            # Décorateurs documentation API
│   │   ├── Repository/         # Repositories Doctrine
│   │   ├── Service/            # Client TMDB
│   │   └── Validator/          # Validateurs custom
│   ├── templates/              # Templates Twig générés par Symfony
│   └── tests/                  # Tests backend
│
├── front-cine/
│   ├── public/                 # Images et assets publics
│   ├── src/
│   │   ├── assets/             # Assets React
│   │   ├── components/         # Composants réutilisables
│   │   ├── contexts/           # Contextes React
│   │   ├── layouts/            # Layouts de pages
│   │   ├── pages/              # Pages principales
│   │   ├── service/            # Services HTTP
│   │   ├── App.tsx             # Routes principales
│   │   ├── config.ts           # URL de l’API backend
│   │   └── main.tsx            # Entrée React
│   └── coverage/               # Rapports de couverture Vitest
│
└── docker/
    ├── compose.yml             # Stack PHP, MySQL et phpMyAdmin
    └── Dockerfile
```

## Installation locale

Les commandes de chaque section partent de la racine du dépôt. Le nom du dossier parent est libre. Les deux applications restent dans `back-api/` et `front-cine/`.

### Prérequis

- PHP 8.3 ou 8.4 pour installer les dépendances de développement, dont PHPUnit 12. Prévoir PDO MySQL, PDO SQLite pour les tests et OpenSSL.
- Composer 2, MySQL et la CLI Symfony pour le serveur local.
- Node.js 24.3.0 selon `front-cine/.nvmrc` et npm.
- Accès à TMDB. Le client Redis est configuré pour un serveur local sur le port 6379.

### API Symfony

1. Créez `back-api/.env.local` avec vos propres paramètres de développement. Configurez `APP_ENV` en mode `dev`, `APP_SECRET`, `DATABASE_URL`, `JWT_PASSPHRASE`, `TMDB_API_KEY` et `TMDB_BASE_URL`. Utilisez un compte MySQL dédié et une base locale vide. Le nom technique historique `MyDigiPro` reste compatible avec la configuration existante.
2. Installez les dépendances verrouillées.

```bash
cd back-api
composer install
```

3. Utilisez une paire de clés JWT propre à votre environnement. Des clés sont actuellement suivies dans `back-api/config/jwt/`. Écartez-les dans votre copie locale avant de générer la paire de développement. Ne publiez jamais la clé privée. Dans le même terminal, une fois les deux emplacements libres, lancez la génération puis vérifiez la configuration.

```bash
php bin/console lexik:jwt:generate-keypair
php bin/console lint:yaml config
php bin/console lint:twig templates
```

4. Vérifiez la cible de Doctrine avant toute écriture. Pour une nouvelle installation uniquement, créez la base si elle n’existe pas et appliquez les migrations depuis `back-api/`. Si votre compte ne dispose pas du droit de création, faites provisionner la base et passez directement aux migrations.

```bash
php bin/console doctrine:database:create --if-not-exists
php bin/console doctrine:migrations:migrate
symfony server:start --no-tls --port=8000
```

L’API locale est accessible sous `http://localhost:8000/api`. Laissez ce terminal ouvert. Le chargement des fixtures peut purger des données et reste facultatif.

### Interface React

Dans un second terminal, créez `front-cine/.env.local` à partir de `front-cine/.env.example`. Renseignez les trois paramètres suivants.

| Variable | Usage |
| --- | --- |
| `VITE_API_BASE_URL` | URL de Symfony avec le suffixe `/api`. Par défaut, `http://localhost:8000/api`. |
| `VITE_TMDB_BASE_URL` | URL de base de l’API TMDB v3 |
| `VITE_TMDB_API_KEY` | Clé utilisée par les vues qui interrogent directement TMDB. Elle est visible dans le navigateur. |

```bash
cd front-cine
npm ci
npm run dev
```

Ouvrez l’adresse indiquée par Vite. Redémarrez Vite après une modification des variables locales.

## Vérifications et commandes utiles

Depuis `front-cine/`, exécutez `npm test -- --run` pour une passe de Vitest, `npm run build` pour produire `dist/` et `npm run preview` pour vérifier le résultat. Les scripts `npm run lint`, `npm run typecheck` et `npm run test:coverage` sont aussi disponibles.

Depuis `back-api/`, utilisez `composer validate` et `php bin/console debug:config api_platform title`. Les commandes `app:import:film` et `app:import:popular-films` de la console Symfony écrivent dans la base configurée.

**Attention aux tests backend.** Les tests de contrôleurs appellent `dropDatabase()`. Le fichier `back-api/phpunit.dist.xml` prévoit SQLite, tandis que `back-api/.env.test` contient des paramètres MySQL. Avant de lancer `php bin/phpunit` depuis `back-api/`, isolez la suite sans accès aux bases persistantes et vérifiez que la connexion Doctrine effective utilise `pdo_sqlite` avec un fichier temporaire dédié. Le seul choix de l’environnement `test` ne garantit pas cette isolation.

## Routes API Principales

### Authentification

- `POST /api/register` : créer un compte.
- `POST /api/login` : se connecter et récupérer un token JWT.
- `GET /api/me` : récupérer le profil de l’utilisateur connecté.

### Films

- `GET /api/movies/popular` : récupérer les films populaires.
- `GET /api/movies/list` : récupérer une liste de films depuis TMDB.
- `GET /api/movies/by-genre/{genreId}` : récupérer les films par genre.
- `GET /api/movies/genres` : récupérer les genres TMDB.
- `GET /api/movies/details/{id}` : récupérer le détail d’un film.
- `GET /api/movies/{id}` : récupérer un film par son identifiant TMDB.
- `GET /api/movie/{id}/providers` : récupérer les plateformes disponibles.
- `GET /api/randomize` : récupérer un film aléatoire.
- `GET /api/tmdb/config` : récupérer la configuration TMDB.

### Films Utilisateur

- `POST /api/user/films` : ajouter un film à une liste utilisateur.
- `GET /api/user/films` : récupérer les films sauvegardés.
- `DELETE /api/user/films/{tmdbId}/{type}` : supprimer un film sauvegardé.

### Blog

- `GET /api/blogs` : récupérer tous les articles.
- `GET /api/blogs/{id}` : récupérer un article.
- `POST /api/blogs` : créer un article.
- `PUT /api/blogs/{id}` : modifier un article.
- `PATCH /api/blogs/{id}` : modifier partiellement un article.
- `POST /api/blogs/{id}` : modifier un article avec upload.
- `DELETE /api/blogs/{id}` : supprimer un article.

### Administration

- `GET /api/users` : récupérer les utilisateurs.
- `PUT /api/users/{id}` : modifier un utilisateur.
- `DELETE /api/users/{id}` : supprimer un utilisateur.
- `GET /api/admin/secret` : route réservée au rôle administrateur.

## Docker

La configuration `docker/compose.yml` regroupe PHP, MySQL et phpMyAdmin. Vérifiez les chemins de volumes et les ports propres à votre machine avant de la lancer. Le fichier `back-api/compose.yaml` est une configuration distincte pour PostgreSQL. Les migrations de l’installation décrite ici ciblent MySQL.

## Gestion des secrets

Réservez les identifiants MySQL et les secrets de signature au serveur. Utilisez des fichiers locaux ignorés par Git en développement et un gestionnaire de secrets en déploiement. Les fichiers déjà suivis doivent être assainis avant diffusion. Toute variable `VITE_*` utilisée par l’interface est publique, même si sa valeur provient d’un fichier ignoré.
