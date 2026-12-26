<?php


namespace App\Tests\Controller;

use App\Controller\RandomizerController;
use App\Entity\User;
use App\Service\TMDBClient;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\Request;

class RandomizerControllerTest extends IsolatedWebTestCase
{
    public function testRandomFilmWithoutAuth(): void
    {
        $this->client->request('GET', '/api/randomize');

        $this->assertResponseStatusCodeSame(401);
    }

    public function testDailyLimits(): void
    {
        $em = static::getContainer()->get(EntityManagerInterface::class);
        $controller = new RandomizerController();
        foreach ([1, 3] as $limit) {
            $user = (new User())->setEmail("test$limit@example.org")->setUsername("test$limit")
                ->setPassword('unused')->setPoints(0)->setIsPremium($limit === 3);
            $em->persist($user);
            $em->flush();
            $security = $this->createStub(Security::class);
            $security->method('getUser')->willReturn($user);
            $tmdb = $this->createMock(TMDBClient::class);
            $tmdb->expects($this->exactly($limit))->method('fetchMovieDetails')->with(42)->willReturn([
                'id' => 42, 'title' => 'Film', 'poster_path' => null, 'overview' => '',
                'vote_average' => 7, 'release_date' => '2025-01-01',
            ]);
            $request = new Request(['candidates' => '42']);
            for ($i = 1; $i <= $limit + 1; ++$i) {
                $response = $controller->randomizeById($tmdb, $security, $request, $em);
                self::assertSame($i <= $limit ? 200 : 403, $response->getStatusCode());
                self::assertSame(max(0, $limit - $i), json_decode($response->getContent(), true)['tries_left']);
            }
        }
    }
}
