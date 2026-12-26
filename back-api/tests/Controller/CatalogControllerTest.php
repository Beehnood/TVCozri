<?php

namespace App\Tests\Controller;

use App\Service\TMDBClient;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

final class CatalogControllerTest extends WebTestCase
{
    public function testCatalogOnlyForwardsAllowedParameters(): void
    {
        $browser = static::createClient();
        $browser->disableReboot();
        $calls = [];
        $http = new MockHttpClient(static function ($method, $url) use (&$calls) {
            parse_str(parse_url($url, PHP_URL_QUERY), $params);
            $calls[parse_url($url, PHP_URL_PATH)] = $params;
            return new MockResponse('{"results":[]}');
        });
        static::getContainer()->set(TMDBClient::class, new TMDBClient($http, 'fixture', 'https://example.invalid/3'));
        foreach ([
            'movie/popular', 'movie/now_playing?region=FR', 'movie/top_rated', 'tv/popular',
            'search/movie?query=Film&api_key=ignored', 'discover/movie?with_genres=35,18',
            'genre/movie/list', 'movie/42', 'movie/42/videos?language=en-US',
        ] as $route) {
            $browser->request('GET', '/api/tmdb/'.$route);
            self::assertResponseIsSuccessful();
            self::assertJsonStringEqualsJsonString('{"results":[]}', $browser->getResponse()->getContent());
        }
        self::assertSame('fixture', $calls['/3/search/movie']['api_key']);
        self::assertSame('35,18', $calls['/3/discover/movie']['with_genres']);
        self::assertSame('credits,watch/providers', $calls['/3/movie/42']['append_to_response']);
        self::assertSame('en-US', $calls['/3/movie/42/videos']['language']);
        self::assertSame('FR', $calls['/3/movie/now_playing']['region']);
        $browser->request('GET', '/api/tmdb/discover/movie?with_genres=invalid');
        self::assertResponseStatusCodeSame(400);
        $browser->request('GET', '/api/tmdb/account');
        self::assertResponseStatusCodeSame(405);
        self::assertSame(9, $http->getRequestsCount());
    }
}
