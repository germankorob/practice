<?php

declare(strict_types=1);

namespace Recall\Http;

use Psr\Http\Message\ResponseFactoryInterface;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\MiddlewareInterface;
use Psr\Http\Server\RequestHandlerInterface;

/**
 * Заметки личные: всё, кроме публичной страницы (/public/...), отдаём только
 * с заголовком «Authorization: Bearer <токен>».
 *
 * Без токена сервер не отдаёт ничего: так нельзя по забывчивости выставить
 * заметки в сеть без защиты.
 */
final readonly class AccessToken implements MiddlewareInterface
{
    public function __construct(
        private string $token,
        private ResponseFactoryInterface $responses,
    ) {}

    public function process(ServerRequestInterface $request, RequestHandlerInterface $handler): ResponseInterface
    {
        // Предварительный CORS-запрос браузера без заголовков: пропускаем всегда.
        if ($request->getMethod() === 'OPTIONS') {
            return $handler->handle($request);
        }
        if ($this->token === '') {
            return Json::error($this->responses->createResponse(), 'сервер не настроен: задайте RECALL_ACCESS_TOKEN', 503);
        }
        if (str_starts_with($request->getUri()->getPath(), '/public/')) {
            return $handler->handle($request);
        }
        if (hash_equals('Bearer ' . $this->token, $request->getHeaderLine('Authorization'))) {
            return $handler->handle($request);
        }

        return Json::error($this->responses->createResponse(), 'нужен токен доступа', 401);
    }
}
