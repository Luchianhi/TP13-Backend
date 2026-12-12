# LAB13 - étape 16 : Dockerfile de l'API Laravel
# Les lignes de l'énoncé sont conservées dans leur ordre :
#   FROM php:8.2-apache / RUN docker-php-ext-install pdo_mysql / COPY . /var/www/html
#   RUN composer install --no-dev / EXPOSE 80 / CMD ["apache2-foreground"]
# Les lignes marquées [complément] sont nécessaires pour que l'image se construise et réponde :
# composer n'existe pas dans l'image php officielle, Apache doit servir le dossier public/
# avec les réécritures d'URL de Laravel, et Laravel a besoin d'un .env et d'une APP_KEY.
FROM php:8.2-apache

# [complément] outils utilisés par composer pour télécharger les paquets
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libzip-dev \
    && rm -rf /var/lib/apt/lists/*

RUN docker-php-ext-install pdo_mysql

# [complément] composer copié depuis l'image officielle composer:2
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# [complément] Apache sert public/ et autorise le .htaccess de Laravel (mod_rewrite)
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!AllowOverride None!AllowOverride All!g' /etc/apache2/apache2.conf \
    && a2enmod rewrite

WORKDIR /var/www/html
COPY . /var/www/html

# [complément] .env créé depuis .env.example (jamais versionné), dossiers inscriptibles
RUN cp .env.example .env \
    && chown -R www-data:www-data storage bootstrap/cache

RUN composer install --no-dev --optimize-autoloader --no-interaction --no-progress

# [complément] clé de chiffrement propre à l'image
RUN php artisan key:generate --force

EXPOSE 80
CMD ["apache2-foreground"]
