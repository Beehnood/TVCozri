<?php

namespace App\EventListener;

use Lexik\Bundle\JWTAuthenticationBundle\Event\JWTNotFoundEvent;
use Lexik\Bundle\JWTAuthenticationBundle\Events;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\JsonResponse;

#[AsEventListener(event: Events::JWT_NOT_FOUND)]
final class RandomizerAuthenticationListener
{
    public function __invoke(JWTNotFoundEvent $event): void
    {
        // Keep the existing API error when the firewall rejects the request before the controller.
        if ($event->getRequest()?->attributes->get('_route') === 'api_randomize') {
            $event->setResponse(new JsonResponse(['error' => 'Non authentifié'], 401, [
                'WWW-Authenticate' => 'Bearer',
            ]));
        }
    }
}
