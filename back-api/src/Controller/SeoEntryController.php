<?php

namespace App\Controller;

use App\Service\SeoPages;
use Symfony\Component\HttpFoundation\{JsonResponse, RedirectResponse, Request, Response};
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Contracts\HttpClient\HttpClientInterface;

#[\Symfony\Component\HttpKernel\Attribute\AsController]
final class SeoEntryController
{
    private const JSON = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_INVALID_UTF8_SUBSTITUTE;

    public function __construct(
        private SeoPages $seo,
        private string $projectDir,
        private HttpClientInterface $http,
    ) {}

    private function page(Request $request, string $path): array
    {
        $search = (bool) array_intersect(['q', 'query', 'search', 'recherche'], $request->query->keys());
        return $this->seo->structured($this->seo->resolve($path, $search));
    }

    #[Route('/api/seo', name: 'seo_navigation', methods: ['GET'])]
    public function navigation(Request $request): JsonResponse
    {
        $page = $this->page($request, $request->query->getString('path', '/'));
        return new JsonResponse($page, $page['status']);
    }

    private static function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    private function head(array $p): string
    {
        $head = '<title data-seo>'.self::escape($p['title']).'</title>';
        if (!empty($p['media']['hero'])) {
            $head .= '<link data-seo rel="preload" as="image" fetchpriority="high" href="'.self::escape($p['media']['hero']).'">';
        }
        if ($p['index']) {
            $head .= '<link data-seo rel="canonical" href="'.self::escape($p['url']).'">';
        }
        foreach ([
            'description' => $p['description'], 'robots' => $p['index'] ? 'index, follow' : 'noindex, nofollow',
            'og:type' => $p['type'], 'og:site_name' => 'TVCozri', 'og:locale' => 'fr_FR',
            'og:title' => $p['title'], 'og:description' => $p['description'], 'og:url' => $p['url'],
            'og:image' => $p['image'], 'og:image:alt' => $p['name'],
            'twitter:card' => 'summary_large_image', 'twitter:title' => $p['title'],
            'twitter:description' => $p['description'], 'twitter:image' => $p['image'],
        ] as $key => $value) {
            $attr = str_starts_with($key, 'og:') ? 'property' : 'name';
            $head .= '<meta data-seo '.$attr.'="'.$key.'" content="'.self::escape($value).'">';
        }
        foreach ($p['schema'] as $schema) {
            $head .= '<script data-seo type="application/ld+json">'.json_encode($schema, self::JSON).'</script>';
        }
        return $head;
    }

    private function content(array $page): string
    {
        $links = [];
        foreach ($page['crumbs'] as $crumb) {
            $links[] = '<a href="'.self::escape($crumb['path']).'">'.self::escape($crumb['name']).'</a>';
        }
        $html = $links ? '<nav aria-label="Fil d’Ariane">'.implode(' / ', $links).'</nav>' : '';
        $html .= '<main><h1>'.self::escape($page['name']).'</h1><p>'.self::escape($page['text'] ?? $page['description']).'</p>';
        if (isset($page['media'])) {
            $media = $page['media'];
            $html .= '<p>'.self::escape(implode(' · ', array_filter([$media['release_date'], ...$media['genres'], ...$media['directors'], $media['seasons'] ? $media['seasons'].' saison(s)' : '']))).'</p>';
            if ($rating = $media['rating']) {
                $html .= '<p>TMDB : '.$rating['ratingValue'].'/10 ('.(int) $rating['ratingCount'].' votes)</p>';
            }
        }
        $html .= '<nav aria-label="Explorer">';
        foreach (SeoPages::PUBLIC as $path => [$name]) {
            $html .= '<a href="'.$path.'">'.self::escape($path === '/' ? 'Accueil' : $name).'</a> ';
        }
        $html .= '</nav>';
        foreach ($page['links'] ?? [] as $path => $title) {
            $html .= '<p><a href="'.self::escape($path).'">'.self::escape($title).'</a></p>';
        }
        return $html.'</main>';
    }

    #[Route('/web-entry', name: 'seo_home', defaults: ['path' => ''], methods: ['GET'])]
    #[Route('/{path}', name: 'seo_entry', requirements: ['path' => '(?!api(?:/|$)|_profiler|_wdt|assets/|uploads/|bundles/|app-shell\.html).+'], priority: -100, methods: ['GET'])]
    public function entry(Request $request, string $path): Response
    {
        $page = $this->page($request, '/'.$path);
        if ($page['status'] === 200 && $page['path'] !== '/'.$path) {
            return new RedirectResponse($this->seo->base.$page['path'], 301);
        }
        try {
            $file = $this->projectDir.'/../front-cine/dist/app-shell.html';
            // On Railway only the backend is packaged. Vercel serves this static, versioned-by-build shell.
            $shell = is_file($file) ? file_get_contents($file) : $this->http->request('GET', $this->seo->base.'/app-shell.html', [
                'max_redirects' => 0, 'timeout' => 5,
            ])->getContent();
            if (!str_contains($shell, '<div id="root"></div>') || !str_contains($shell, '<!--seo-->')) {
                throw new \RuntimeException('Missing SPA markers.');
            }
        } catch (\Exception) {
            return new Response('Application temporairement indisponible.', 503, ['Retry-After' => '60', 'X-Robots-Tag' => 'noindex']);
        }
        if ($page['index']) {
            $page['links'] = $this->seo->links($page);
        }
        $payload = '<script id="initial-page" type="application/json">'.json_encode($page, self::JSON).'</script>';
        $html = strtr($shell, ['<!--seo-->' => $this->head($page).$payload,
            '<div id="root"></div>' => '<div id="root">'.$this->content($page).'</div>']);
        return new Response($html, $page['status'], ['Content-Type' => 'text/html; charset=UTF-8']);
    }
}
