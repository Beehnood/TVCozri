#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
: "${APP_SECRET:?Missing APP_SECRET}"
: "${DATABASE_URL:?Missing DATABASE_URL}"
: "${TMDB_API_KEY:?Missing TMDB_API_KEY}"
: "${TMDB_BASE_URL:?Missing TMDB_BASE_URL}"
: "${JWT_PRIVATE_KEY_BASE64:?Missing JWT_PRIVATE_KEY_BASE64}"
: "${JWT_PASSPHRASE:?Missing JWT_PASSPHRASE}"

mkdir -p config/jwt
chmod 0700 config/jwt
php -d display_errors=0 -r '
    $pem = base64_decode(getenv("JWT_PRIVATE_KEY_BASE64"), true);
    if (!$pem || !str_starts_with($pem, "-----BEGIN ENCRYPTED PRIVATE KEY-----")) {
        fwrite(STDERR, "An encrypted PKCS#8 signing key is required.\n");
        exit(1);
    }
    $key = openssl_pkey_get_private($pem, getenv("JWT_PASSPHRASE"));
    $details = $key ? openssl_pkey_get_details($key) : false;
    if (!$details || $details["type"] !== OPENSSL_KEYTYPE_RSA || $details["bits"] < 3072) {
        fwrite(STDERR, "Invalid JWT signing key.\n");
        exit(1);
    }
    foreach (["private" => $pem, "public" => $details["key"]] as $name => $data) {
        $path = "config/jwt/$name.pem";
        $tmp = tempnam("config/jwt", ".key-");
        try {
            if (!$tmp || file_put_contents($tmp, $data) !== strlen($data)
                || !chmod($tmp, 0600) || !rename($tmp, $path) || !is_readable($path)) {
                throw new RuntimeException("JWT key installation failed.");
            }
        } finally {
            if ($tmp && is_file($tmp)) {
                unlink($tmp);
            }
        }
    }
'
unset JWT_PRIVATE_KEY_BASE64
export APP_ENV=prod APP_DEBUG=0
export SERVER_NAME=":${PORT:-8080}"
php bin/console cache:warmup --no-interaction
exec frankenphp run --config /etc/caddy/Caddyfile --adapter caddyfile
