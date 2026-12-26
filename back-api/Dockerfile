FROM dunglas/frankenphp:php8.4

ENV APP_DEBUG=0
ENV APP_ENV=prod
ENV LOCK_DSN=flock
ENV COMPOSER_ALLOW_SUPERUSER=1

WORKDIR /app

RUN install-php-extensions \
    pdo_mysql \
    opcache \
    intl \
    zip \
    redis

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY composer.json composer.lock ./

RUN APP_ENV=prod composer install --no-dev --optimize-autoloader --no-interaction --no-scripts

COPY . .

# Only warm Symfony after the runtime secrets and signing files are available.
RUN touch .env && composer dump-autoload --no-dev --optimize --no-scripts

CMD ["sh", "bin/start-railway.sh"]
