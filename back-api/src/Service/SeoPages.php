<?php

namespace App\Service;

use App\Repository\BlogRepository;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;
use Symfony\Contracts\HttpClient\Exception\ClientExceptionInterface;

final class SeoPages
{
    public const PUBLIC = [
        '/' => ['TVCozri – Films, séries et communauté cinéphile', 'Découvrez les films à l’affiche et les séries populaires, regardez les bandes-annonces et partagez vos coups de cœur avec la communauté cinéphile de TVCozri.'],
        '/films' => ['Films à l’affiche et films populaires', 'Parcourez les sorties cinéma et les films populaires. Retrouvez les synopsis, les distributions et les plateformes de streaming en France.'],
        '/series' => ['Séries populaires', 'Explorez les séries populaires, leurs saisons, leurs personnages et les plateformes où les regarder en France.'],
        '/collection' => ['Collection de films par genre', 'Explorez les films par genre, de la comédie au thriller, et choisissez votre prochaine séance.'],
        '/blogs' => ['Le journal de la communauté', 'Lisez les articles et les découvertes de la communauté TVCozri autour des films, des séries et de la culture cinéphile.'],
        '/contact' => ['Contacter TVCozri', 'Contactez l’équipe de TVCozri pour une question ou une suggestion sur le site.'],
    ];
    private const PRIVATE_PAGES = [
        '/login' => ['Connexion', 'Connectez-vous à votre compte TVCozri.'],
        '/register' => ['Inscription', 'Créez votre compte et choisissez vos genres préférés.'],
        '/logout' => ['Déconnexion', 'Fermez votre session TVCozri.'],
        '/user-profile' => ['Mon profil', 'Consultez les informations de votre compte TVCozri.'],
        '/randomizer' => ['Tirage de film', 'Tirez un film au sort pour votre prochaine séance.'],
        '/create-blog' => ['Nouvel article', 'Rédigez un article pour le journal de TVCozri.'],
    ];
    private const PARENTS = ['film' => '/films', 'serie' => '/series', 'blog' => '/blogs'];
    public readonly string $base;

    public function __construct(
        string $publicUrl,
        private TMDBClient $tmdb,
        private BlogRepository $blogs,
        #[Autowire(service: 'seo.cache')] private CacheInterface $cache,
    ) {
        $this->base = rtrim($publicUrl, '/');
    }

    public static function path(string $type, int $id, string $title): string
    {
        $title = strtr(mb_strtolower($title), ['œ' => 'oe', 'æ' => 'ae', 'ß' => 'ss']);
        $slug = preg_replace('/[^a-z0-9]+/', '-', preg_replace('/\p{Mn}/u', '', \Normalizer::normalize($title, \Normalizer::FORM_D)));
        return '/'.$type.'/'.$id.'-'.(trim(substr($slug, 0, 90), '-') ?: $type);
    }

    private function plain(string $text, int $limit = 158): string
    {
        $text = trim(preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5)));
        if (mb_strlen($text) <= $limit) {
            return $text;
        }
        $cut = mb_substr($text, 0, $limit - 1);
        $space = mb_strrpos($cut, ' ');
        return rtrim($space > $limit * .75 ? mb_substr($cut, 0, $space) : $cut, ' ,.;:').'…';
    }

    private function catalog(string $route, array $params = []): array
    {
        return $this->cache->get('catalog.'.hash('sha256', $route.http_build_query($params)), function (ItemInterface $item) use ($route, $params) {
            $item->expiresAfter(900);
            return $this->tmdb->catalog($route, $params);
        });
    }

    public function resolve(string $path, bool $search = false): array
    {
        $path = '/'.trim(strtolower($path), '/');
        $path = ['/bloglist' => '/blogs', '/userprofile' => '/user-profile', '/createblog_page' => '/create-blog'][$path] ?? $path;
        $path = preg_replace('~^/editblog/(\d+)$~', '/edit-blog/$1', $path);
        try {
            if (isset(self::PUBLIC[$path])) {
                [$name, $description] = self::PUBLIC[$path];
                $page = $this->page($path, $name, $description);
                if ($path === '/series') {
                    $page['cards'] = $this->cards('tv/popular');
                }
            } elseif (isset(self::PRIVATE_PAGES[$path])) {
                $page = $this->page($path, ...self::PRIVATE_PAGES[$path]);
                $page['index'] = false;
            } elseif (preg_match('~^/edit-blog/[1-9]\d*$~D', $path)) {
                $page = $this->page($path, 'Modifier un article', 'Modifiez votre publication sur TVCozri.');
                $page['index'] = false;
            } elseif (preg_match('~^/liste/([1-9]\d{0,5})(?:-[a-z0-9-]+)?$~D', $path, $m)) {
                $genre = $this->genres()[(int) $m[1]] ?? null;
                if (!$genre) {
                    return $this->error(404);
                }
                $page = $this->page(self::path('liste', (int) $m[1], $genre), 'Films · '.$genre,
                    "Découvrez notre sélection de films dans la catégorie $genre, leurs résumés et les plateformes où les regarder.");
                $page['parent'] = '/collection';
                $page['cards'] = $this->cards('discover/movie', ['with_genres' => $m[1]]);
            } elseif (preg_match('~^/(film|serie|blog)/([1-9]\d{0,9})(?:-[a-z0-9-]+)?$~D', $path, $m)) {
                $page = $this->detail($m[1], (int) $m[2]);
            } else {
                return $this->error(404);
            }
        } catch (ClientExceptionInterface $e) {
            return $this->error($e->getResponse()->getStatusCode() === 404 ? 404 : 503);
        } catch (\Symfony\Contracts\HttpClient\Exception\ExceptionInterface|\Doctrine\DBAL\Exception $e) {
            return $this->error(503);
        }
        if ($search) {
            $page['index'] = false;
        }
        return $page;
    }

    private function page(string $path, string $name, string $description): array
    {
        $image = $this->base.'/Refined%20TVCozri%20Logo%20on%20Black-1.png';
        $title = $name.($path === '/' ? '' : ' | TVCozri');
        return compact('path', 'name', 'title', 'description', 'image') + [
            'url' => $this->base.$path, 'index' => true, 'status' => 200,
            'type' => 'website', 'schema' => [], 'crumbs' => [],
        ];
    }

    public function error(int $status): array
    {
        $page = $status === 404
            ? $this->page('/', 'Page introuvable', 'Cette page est introuvable. Retrouvez le catalogue sur TVCozri.')
            : $this->page('/', 'Page temporairement indisponible', 'Veuillez réessayer dans quelques instants.');
        $page['status'] = $status;
        $page['index'] = false;
        return $page;
    }

    private function detail(string $type, int $id): array
    {
        if ($type === 'blog') {
            $article = $this->blogs->find($id);
            if (!$article) {
                return $this->error(404);
            }
            $name = $article->getTitle();
            $page = $this->page(self::path($type, $id, $name), $name, $this->plain($article->getContent()) ?: 'Article du journal TVCozri.');
            $page['type'] = 'article';
            $page['text'] = $this->plain($article->getContent(), 3000);
            $page['article'] = ['id' => $id, 'title' => $name, 'content' => $article->getContent(),
                'image' => $article->getImage(), 'video' => $article->getVideo(), 'user' => ['id' => $article->getUser()?->getId()]];
        } else {
            $tv = $type === 'serie';
            $data = $this->catalog(($tv ? 'tv/' : 'movie/').$id);
            $name = $data[$tv ? 'name' : 'title'] ?? '';
            if (!$name || ($data['id'] ?? null) !== $id) {
                return $this->error(503);
            }
            $date = $data[$tv ? 'first_air_date' : 'release_date'] ?? '';
            $genres = array_column($data['genres'] ?? [], 'name');
            $summary = $this->plain($data['overview'] ?? '', 3000);
            $label = $name.($date ? ' ('.substr($date, 0, 4).')' : '').' – '.($genres[0] ?? ($tv ? 'Série' : 'Film'));
            $page = $this->page(self::path($type, $id, $name), $name, $this->plain($label.'. '.$summary));
            $page['title'] = $label.' | TVCozri';
            $page['text'] = $summary;
            $page['type'] = $tv ? 'video.tv_show' : 'video.movie';
            $poster = ($data['backdrop_path'] ?? null) ?: ($data['poster_path'] ?? null);
            if ($poster) {
                $page['image'] = 'https://image.tmdb.org/t/p/original'.$poster;
            }
            $directors = array_values(array_filter($data['credits']['crew'] ?? [], fn ($p) => ($p['job'] ?? '') === 'Director'));
            $rating = ($data['vote_count'] ?? 0) > 0 && ($data['vote_average'] ?? 0) > 0 ? [
                '@type' => 'AggregateRating', 'ratingValue' => round($data['vote_average'], 1),
                'ratingCount' => $data['vote_count'], 'bestRating' => 10, 'worstRating' => 0,
            ] : null;
            $page['schema'][] = array_filter([
                '@context' => 'https://schema.org', '@type' => $tv ? 'TVSeries' : 'Movie',
                'name' => $name, 'description' => $summary ?: $page['description'], 'image' => $page['image'],
                'url' => $page['url'], ($tv ? 'startDate' : 'datePublished') => $date, 'genre' => $genres,
                'numberOfSeasons' => $tv ? ($data['number_of_seasons'] ?? null) : null,
                'director' => $tv ? null : array_map(fn ($p) => ['@type' => 'Person', 'name' => $p['name']], $directors),
                'aggregateRating' => $rating,
            ]);
            $page['media'] = [
                'title' => $name, 'overview' => $summary, 'release_date' => $date, 'genres' => $genres,
                'runtime' => $data['runtime'] ?? null, 'seasons' => $data['number_of_seasons'] ?? null,
                'backdrop_path' => $poster,
                'hero' => $poster ? 'https://image.tmdb.org/t/p/'.(!empty($data['backdrop_path']) ? 'w1280' : 'w780').$poster : '',
                'rating' => $rating, 'directors' => array_column($directors, 'name'),
                'cast' => array_slice($data['credits']['cast'] ?? [], 0, 5),
                'providers' => $data['watch/providers']['results']['FR']['flatrate'] ?? [],
            ];
        }
        $page['parent'] = self::PARENTS[$type];
        return $page;
    }

    // The local Film, Liste and User records belong to accounts. Only the public
    // TMDB feeds and the same articles as GET /api/blogs are discoverable.
    public const FEEDS = ['movie/popular', 'movie/now_playing', 'movie/top_rated', 'tv/popular', 'discover/movie'];

    public function genres(): array
    {
        return array_column($this->catalog('genre/movie/list')['genres'] ?? [], 'name', 'id');
    }

    public function links(array $page): array
    {
        $path = $page['path'];
        if (isset($page['cards'])) {
            return array_column($page['cards'], 'name', 'path');
        }
        if ($path === '/blogs') {
            $links = [];
            foreach ($this->articles(0, 100) as $row) {
                $links[self::path('blog', $row['id'], $row['title'])] = $row['title'];
            }
            return $links;
        }
        $feed = match ($path) {
            '/' => 'movie/popular', '/films' => 'movie/now_playing',
            '/collection' => 'genre/movie/list', default => null,
        };
        if (!$feed) {
            return [];
        }
        try {
            return $this->feed($feed);
        } catch (\Symfony\Contracts\HttpClient\Exception\ExceptionInterface) {
            return [];
        }
    }

    public function feed(string $route): array
    {
        if ($route === 'genre/movie/list') {
            $links = [];
            foreach ($this->genres() as $id => $genre) {
                $links[self::path('liste', $id, $genre)] = $genre;
            }
            return $links;
        }
        return array_column($this->cards($route), 'name', 'path');
    }

    private function cards(string $route, array $params = []): array
    {
        $items = $this->catalog($route, $params)['results'] ?? [];
        $cards = [];
        foreach ($items as $item) {
            $name = $item['title'] ?? $item['name'] ?? '';
            if ($name !== '' && ($item['id'] ?? 0) > 0) {
                $cards[] = ['name' => $name, 'poster' => $item['poster_path'] ?? null,
                    'path' => self::path($route === 'tv/popular' ? 'serie' : 'film', $item['id'], $name)];
            }
        }
        return $cards;
    }

    public function articles(int $offset, int $limit): array
    {
        return $this->blogs->createQueryBuilder('b')
            ->select('b.id, b.title, b.updatedAt, b.createdAt')
            ->orderBy('b.id', 'DESC')->setFirstResult($offset)->setMaxResults($limit)
            ->getQuery()->getArrayResult();
    }

    public function structured(array $page): array
    {
        if (!$page['index']) {
            $page['schema'] = [];
        } elseif ($page['path'] === '/') {
            $page['schema'][] = ['@context' => 'https://schema.org', '@type' => 'WebSite', 'name' => 'TVCozri', 'url' => $this->base.'/'];
        } else {
            $paths = ['/'=>'Accueil'];
            if (isset($page['parent'])) {
                $paths[$page['parent']] = self::PUBLIC[$page['parent']][0];
            }
            $paths[$page['path']] = $page['name'];
            $items = [];
            foreach ($paths as $path => $name) {
                $page['crumbs'][] = compact('name', 'path');
                $items[] = ['@type' => 'ListItem', 'position' => count($items) + 1, 'name' => $name, 'item' => $this->base.$path];
            }
            $page['schema'][] = ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $items];
        }
        return $page;
    }
}
