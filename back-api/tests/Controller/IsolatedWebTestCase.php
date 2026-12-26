<?php

namespace App\Tests\Controller;

use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

abstract class IsolatedWebTestCase extends WebTestCase
{
    protected KernelBrowser $client;

    protected function setUp(): void
    {
        parent::setUp();
        static::ensureKernelShutdown();
        $this->client = static::createClient(['environment' => 'test']);
        // Keep the in-memory connection across registration and login requests.
        $this->client->disableReboot();
        $em = static::getContainer()->get(EntityManagerInterface::class);
        $params = $em->getConnection()->getParams();
        if (static::$kernel->getEnvironment() !== 'test'
            || ($params['driver'] ?? null) !== 'pdo_sqlite'
            || ($params['memory'] ?? false) !== true
            || isset($params['path'])) {
            throw new \RuntimeException('Controller tests require in-memory SQLite.');
        }

        (new SchemaTool($em))->createSchema($em->getMetadataFactory()->getAllMetadata());
    }
}
