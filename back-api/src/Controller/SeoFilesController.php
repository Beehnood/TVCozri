<?php

namespace App\Controller;

use App\Repository\BlogRepository;
use App\Service\SeoPages;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;

#[\Symfony\Component\HttpKernel\Attribute\AsController]
final class SeoFilesController
{
    private const SIZE = 40000;

    public function __construct(
        private SeoPages $seo,
        private BlogRepository $blogs,
        #[Autowire(service: 'seo.cache')] private CacheInterface $cache,
    ) {}

    #[Route('/robots.txt', name: 'seo_robots', methods: ['GET'])]
    public function robots(): Response
    {
        $body = "User-agent: *\nAllow: /\n";
        foreach (['api/', 'login', 'register', 'logout', 'user-profile', 'randomizer', 'create-blog',
            'edit-blog/', 'admin', 'account', 'settings', 'search', 'recherche', 'app-shell.html', 'web-entry'] as $path) {
            $body .= "Disallow: /$path\n";
        }
        return new Response($body."\nSitemap: ".$this->seo->base."/sitemap.xml\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    #[Route('/sitemap.xml', name: 'seo_sitemap', defaults: ['part' => 0], methods: ['GET'])]
    #[Route('/sitemap-{part}.xml', name: 'seo_sitemap_part', requirements: ['part' => '[1-9][0-9]{0,5}'], methods: ['GET'])]
    public function sitemap(int $part): Response
    {
        try {
            $xml = $this->cache->get('sitemap.'.sha1($this->seo->base).'.'.$part, function (ItemInterface $item) use ($part) {
                $item->expiresAfter(3600);
                $count = $this->blogs->count([]);
                $pages = (int) ceil($count / self::SIZE);
                $urls = [];
                if ($pages > 1 && !$part) {
                    for ($i = 1; $i <= $pages; ++$i) {
                        $urls["/sitemap-$i.xml"] = null;
                    }
                    return $this->xml($urls, true);
                }
                if ($part > $pages || ($part && $pages <= 1)) {
                    throw new NotFoundHttpException();
                }
                if ($part <= 1) {
                    $urls = array_fill_keys(array_keys(SeoPages::PUBLIC), null);
                    $urls += array_fill_keys(array_keys($this->seo->feed('genre/movie/list')), null);
                    foreach (SeoPages::FEEDS as $feed) {
                        $urls += array_fill_keys(array_keys($this->seo->feed($feed)), null);
                    }
                }
                foreach ($this->seo->articles(max(0, $part - 1) * self::SIZE, self::SIZE) as $row) {
                    $date = $row['updatedAt'] ?? $row['createdAt'];
                    $urls[SeoPages::path('blog', $row['id'], $row['title'])] = $date?->format(DATE_ATOM);
                }
                return $this->xml($urls, false);
            });
        } catch (\Symfony\Contracts\HttpClient\Exception\ExceptionInterface|\Doctrine\DBAL\Exception) {
            return new Response('', 503, ['Retry-After' => '300']);
        }
        return new Response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    private function xml(array $urls, bool $index): string
    {
        $root = $index ? 'sitemapindex' : 'urlset';
        $tag = $index ? 'sitemap' : 'url';
        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n<$root xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">";
        foreach ($urls as $path => $modified) {
            $xml .= "\n<$tag><loc>".htmlspecialchars($this->seo->base.$path, ENT_XML1 | ENT_QUOTES, 'UTF-8').'</loc>';
            $xml .= ($modified ? "<lastmod>$modified</lastmod>" : '')."</$tag>";
        }
        return $xml."\n</$root>\n";
    }
}
