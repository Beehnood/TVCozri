<?php

namespace App\Tests\Controller;

use App\Entity\Blog;
use App\Service\TMDBClient;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

final class SeoEntryControllerTest extends IsolatedWebTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $http = new MockHttpClient(static function ($method, $url) {
            $route = parse_url($url, PHP_URL_PATH);
            if ($route === '/app-shell.html') {
                return new MockResponse('<!doctype html><html lang="fr"><head><!--seo--></head><body><div id="root"></div></body></html>');
            }
            $film = ['id'=>42, 'title'=>'Été à Noël', 'release_date'=>'2025-11-07', 'genres'=>[['name'=>'Drame']],
                'overview'=>'Une aventure familiale.', 'vote_average'=>8.4, 'vote_count'=>17,
                'credits'=>['crew'=>[['job'=>'Director', 'name'=>'Alice']]]];
            $tv = ['id'=>9, 'name'=>'Demain', 'first_air_date'=>'2023-02-01', 'number_of_seasons'=>3, 'vote_count'=>0];
            $data = match ($route) {
                '/genre/movie/list' => ['genres' => [['id' => 35, 'name' => 'Comédie']]],
                '/movie/42' => $film, '/tv/9' => $tv, '/tv/popular' => ['results'=>[$tv]],
                '/movie/999' => null, '/movie/888' => false,
                default => ['results'=>[$film]],
            };
            return new MockResponse(json_encode($data), ['http_code' => $data === null ? 404 : ($data === false ? 503 : 200)]);
        });
        static::getContainer()->set('http_client', $http);
        static::getContainer()->set(TMDBClient::class, new TMDBClient($http, 'fixture', 'https://example.invalid'));
    }

    private function get(string $url, int $status = 200): string
    {
        $this->client->request('GET', $url, [], [], ['HTTP_ACCEPT'=>'text/html']);
        self::assertResponseStatusCodeSame($status);
        return $this->client->getResponse()->getContent();
    }

    public function testCanonicalUrlsAndMarkup(): void
    {
        $html = $this->get('/');
        self::assertStringContainsString('"@type":"WebSite"', $html);
        self::assertStringContainsString('<h1>TVCozri – Films, séries et communauté cinéphile</h1>', $html);
        self::assertSame(1, substr_count($html, '<title'));
        $this->get('/film/42', 301);
        self::assertResponseRedirects('https://tvcozri.watercode.dev/film/42-ete-a-noel', 301);
        $html = $this->get('/film/42-ete-a-noel?utm_source=x&sort=test');
        self::assertStringContainsString('rel="canonical" href="https://tvcozri.watercode.dev/film/42-ete-a-noel"', $html);
        self::assertStringContainsString('Été à Noël (2025) – Drame', $html);
        self::assertStringContainsString('"@type":"Movie"', $html);
        self::assertStringContainsString('"@type":"BreadcrumbList"', $html);
        self::assertStringContainsString('"ratingCount":17', $html);
        self::assertStringContainsString('"name":"Alice"', $html);
        $html = $this->get('/serie/9-demain');
        self::assertStringContainsString('"@type":"TVSeries"', $html);
        self::assertStringContainsString('"numberOfSeasons":3', $html);
        self::assertStringNotContainsString('aggregateRating', $html);
        self::assertStringContainsString('/film/42-ete-a-noel', $this->get('/liste/35-comedie'));
        $this->get('/liste/98765', 404);
        $this->get('/api/seo?path=/film/42-ete-a-noel');
        self::assertSame('Été à Noël (2025) – Drame | TVCozri', json_decode($this->client->getResponse()->getContent(), true)['title']);
    }

    public function testUnavailablePrivateAndMissing(): void
    {
        foreach (['/login','/register','/user-profile','/create-blog','/?q=film'] as $url) {
            $html = $this->get($url);
            self::assertStringContainsString('noindex, nofollow', $html);
            self::assertStringNotContainsString('rel="canonical"', $html);
        }
        foreach (['/film/999','/serie/missing','/blog/999','/membre/inconnu','/liste/1','/inconnu'] as $url) {
            self::assertStringContainsString('id="root"', $this->get($url, 404));
        }
        $this->get('/film/888', 503);
        $this->client->request('GET', '/', [], [], ['HTTP_ACCEPT'=>'application/json']);
        self::assertResponseHeaderSame('Content-Type', 'application/json');
    }

    public function testPublicArticlesRobotsAndSitemap(): void
    {
        $article = (new Blog())->setTitle('Un "film" </script><script>danger</script>')->setContent('Critique & cinéma.');
        $em = static::getContainer()->get(EntityManagerInterface::class);
        $em->persist($article);
        $em->flush();
        $this->get('/blog/'.$article->getId(), 301);
        $url = $this->client->getResponse()->headers->get('Location');
        $html = $this->get(parse_url($url, PHP_URL_PATH));
        self::assertStringNotContainsString('</script><script>danger', $html);
        self::assertStringContainsString('&lt;/script&gt;', $html);
        self::assertStringEndsWith("Sitemap: https://tvcozri.watercode.dev/sitemap.xml\n", $this->get('/robots.txt'));
        $xml = $this->get('/sitemap.xml');
        self::assertResponseHeaderSame('Content-Type', 'application/xml; charset=UTF-8');
        self::assertNotFalse(simplexml_load_string($xml));
        self::assertStringContainsString($url, $xml);
        self::assertStringContainsString('<lastmod>', $xml);
        self::assertSame(1, substr_count($xml, '/film/42-ete-a-noel'));
        self::assertStringContainsString('/serie/9-demain', $xml);
        self::assertStringContainsString('/liste/35-comedie', $xml);
        self::assertStringNotContainsString('/login', $xml);
    }
}
