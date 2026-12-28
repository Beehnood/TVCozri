<?php

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\{JsonResponse, Request, Response};
use Symfony\Component\Routing\Annotation\Route;

class DefaultController extends AbstractController
{
    #[Route('/', name: 'api_root', methods: ['GET'])]
    public function index(Request $request, SeoEntryController $entry): Response
    {
        if (str_contains($request->headers->get('Accept', ''), 'text/html')) {
            return $entry->entry($request, '');
        }
        return $this->json(['message' => 'Bienvenue sur l\'API !']);
    }
}