<?php

namespace App\Controller;

use App\Service\TMDBClient;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Routing\Attribute\Route;

final class TMDBController extends AbstractController
{
    #[Route('/api/tmdb/{route}', name: 'api_tmdb_catalog', requirements: [
        'route' => 'movie/(?:popular|top_rated|now_playing|[0-9]{1,10}(?:/videos)?)|tv/(?:popular|[0-9]{1,10})|genre/movie/list|discover/movie|search/movie',
    ], methods: ['GET'])]
    public function catalog(
        string $route,
        Request $request,
        TMDBClient $client,
        #[Autowire(service: 'limiter.catalog')] RateLimiterFactory $limiter,
    ): JsonResponse {
        if (!$limiter->create($request->getClientIp())->consume()->isAccepted()) {
            return new JsonResponse(['error' => 'Réessayez dans un instant.'], 429);
        }
        $params = $request->query;
        $search = trim($params->getString('query'));
        $genres = $params->getString('with_genres');
        if (($route === 'search/movie' && ($search === '' || mb_strlen($search) > 250))
            || ($genres !== '' && !preg_match('/^[0-9]{1,6}(?:,[0-9]{1,6}){0,2}$/D', $genres))) {
            return new JsonResponse(['error' => 'Recherche invalide.'], 400);
        }
        try {
            $data = $client->catalog($route, [
                'query' => $search,
                'with_genres' => $genres,
                'language' => $params->getString('language'),
                'region' => $params->getString('region'),
            ]);
            return new JsonResponse($data);
        } catch (\Symfony\Contracts\HttpClient\Exception\ClientExceptionInterface $e) {
            if ($e->getResponse()->getStatusCode() === 404) {
                return new JsonResponse(['error' => 'Fiche introuvable.'], 404);
            }
            return new JsonResponse(['error' => 'Service TMDB indisponible.'], 502);
        } catch (\Symfony\Contracts\HttpClient\Exception\ExceptionInterface) {
            return new JsonResponse(['error' => 'Service TMDB indisponible.'], 502);
        }
    }

    #[Route('/api/tmdb/config', name: 'api_tmdb_config', methods: ['GET'])]
    public function getTmdbConfig(TMDBClient $tmdbClient): JsonResponse
    {
        try {
            $config = $tmdbClient->fetchConfiguration();
            return $this->json($config);
        } catch (\Exception $e) {
            return $this->json(['error' => 'Service TMDB indisponible.'], 500);
        }
    }
}
