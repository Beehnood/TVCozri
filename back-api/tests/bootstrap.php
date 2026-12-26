<?php
use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';

if (file_exists(dirname(__DIR__).'/config/bootstrap.php')) {
    require dirname(__DIR__).'/config/bootstrap.php';
} elseif (method_exists(Dotenv::class, 'bootEnv')) {
    (new Dotenv())->bootEnv(dirname(__DIR__).'/.env');
}
// Never read the development PEM files or reuse runner credentials in tests.
if (($_SERVER['APP_ENV'] ?? $_ENV['APP_ENV'] ?? null) !== 'test') {
    throw new RuntimeException('PHPUnit requires APP_ENV=test.');
}

(static function (): void {
    $passphrase = bin2hex(random_bytes(32));
    $key = openssl_pkey_new([
        'private_key_type' => OPENSSL_KEYTYPE_RSA,
        'private_key_bits' => 3072,
    ]);
    if (!$key || !openssl_pkey_export($key, $private, $passphrase)
        || !($details = openssl_pkey_get_details($key))) {
        throw new RuntimeException('Unable to prepare ephemeral JWT keys.');
    }

    foreach ([
        'APP_SECRET' => bin2hex(random_bytes(32)),
        'TEST_JWT_PRIVATE_KEY' => $private,
        'TEST_JWT_PUBLIC_KEY' => $details['key'],
        'JWT_PASSPHRASE' => $passphrase,
        'TMDB_API_KEY' => 'test-only',
    ] as $name => $value) {
        $_SERVER[$name] = $_ENV[$name] = $value;
    }
})();
