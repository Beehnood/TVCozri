<?php

namespace App\Controller;

use App\Entity\RandomizerLog;
use App\Entity\User;
use Doctrine\DBAL\LockMode;
use App\Service\TMDBClient;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Annotation\Route;

class RandomizerController extends AbstractController
{
    #[Route('/api/randomize', name: 'api_randomize', methods: ['GET'])]
    public function randomizeById(
        TMDBClient $tmdbClient,
        Security $security,
        Request $request,
        EntityManagerInterface $em
    ): JsonResponse {
        $user = $security->getUser();
        if (!$user instanceof User) {
            return new JsonResponse(['error' => 'Non authentifié'], Response::HTTP_UNAUTHORIZED);
        }

        $limit = $user->isPremium() ? 3 : 1;
        if ($this->countToday($em, $user) >= $limit) {
            return $this->quotaExceeded();
        }

        // —— Lecture des plateformes demandées (ex: ?providers=337,8) ——
        $providersParam = (string) $request->query->get('providers', '');
        $providerIds = array_values(array_filter(array_map('intval', preg_split('/[,\|]/', $providersParam))));
        // Optionnel : region + monétisation
        $region = (string) $request->query->get('region', 'FR');
        $monetization = (string) $request->query->get('monetization', 'flatrate');

        try {
            $ids = array_filter(array_map('intval', explode(',', $request->query->get('candidates', ''))), fn ($id) => $id > 0);
            if ($ids) {
                $movie = $tmdbClient->fetchMovieDetails($ids[array_rand($ids)]);
            } else {
                $movie = $providerIds
                    ? $tmdbClient->fetchRandomMovieByProviders($providerIds, $region, $monetization)
                    : $tmdbClient->fetchRandomMovie();
            }

            return $em->wrapInTransaction(function () use ($em, $user, $movie, $limit) {
                // Vérifier à nouveau sous verrou après la requête TMDB.
                $em->lock($user, LockMode::PESSIMISTIC_WRITE);
                $count = $this->countToday($em, $user);
                if ($count >= $limit) {
                    return $this->quotaExceeded();
                }
                // Sauvegarde du tirage en base
                $log = new RandomizerLog();
                $log->setUser($user);
                $em->persist($log);

                return new JsonResponse([
                    'id' => $movie['id'],
                    'title' => $movie['title'],
                    'poster_path' => $movie['poster_path']
                        ? 'https://image.tmdb.org/t/p/w200' . $movie['poster_path']
                        : null,
                    'overview' => $movie['overview'],
                    'vote_average' => $movie['vote_average'],
                    'release_date' => $movie['release_date'],
                    'tries_left' => $limit - ($count + 1)
                ]);
            });
        } catch (\Exception $e) {
            return new JsonResponse(
                ['error' => 'Service TMDB indisponible.'],
                Response::HTTP_SERVICE_UNAVAILABLE
            );
        }
    }

    private function countToday(EntityManagerInterface $em, User $user): int
    {
        $start = new \DateTimeImmutable('today');
        return (int) $em->getRepository(RandomizerLog::class)->createQueryBuilder('r')
            ->select('COUNT(r.id)')
            ->where('r.user = :user AND r.createdAt >= :start AND r.createdAt < :end')
            ->setParameter('user', $user)
            ->setParameter('start', $start)
            ->setParameter('end', $start->modify('+1 day'))
            ->getQuery()->getSingleScalarResult();
    }

    private function quotaExceeded(): JsonResponse
    {
        return new JsonResponse(
            ['error' => 'Quota quotidien atteint. Revenez demain.', 'tries_left' => 0],
            Response::HTTP_FORBIDDEN
        );
    }
}
