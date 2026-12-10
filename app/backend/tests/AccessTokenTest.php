<?php

declare(strict_types=1);

namespace Recall\Tests;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Psr\Http\Server\RequestHandlerInterface;
use Recall\Http\AccessToken;
use Slim\Psr7\Factory\ResponseFactory;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Response;
use Testo\Assert;
use Testo\Test;

/** Вход по токену: что пропускаем, что отклоняем и что бывает без токена. */
final class AccessTokenTest
{
    #[Test]
    public function withoutConfiguredTokenNothingIsServed(): void
    {
        Assert::same($this->status('', 'GET', '/notes', ''), 503);
        Assert::same($this->status('', 'GET', '/public/progress', ''), 503);
    }

    #[Test]
    public function missingOrWrongTokenIsRejected(): void
    {
        Assert::same($this->status('secret', 'GET', '/notes', ''), 401);
        Assert::same($this->status('secret', 'GET', '/notes', 'Bearer wrong'), 401);
        Assert::same($this->status('secret', 'GET', '/notes', 'secret'), 401);
    }

    #[Test]
    public function rightTokenOpensPrivateData(): void
    {
        Assert::same($this->status('secret', 'GET', '/notes', 'Bearer secret'), 200);
        Assert::same($this->status('secret', 'POST', '/reviews', 'Bearer secret'), 200);
    }

    #[Test]
    public function publicPageAndPreflightNeedNoToken(): void
    {
        Assert::same($this->status('secret', 'GET', '/public/progress', ''), 200);
        Assert::same($this->status('secret', 'OPTIONS', '/notes', ''), 200);
    }

    private function status(string $token, string $method, string $path, string $authorization): int
    {
        $request = (new ServerRequestFactory())->createServerRequest($method, $path);
        if ($authorization !== '') {
            $request = $request->withHeader('Authorization', $authorization);
        }
        $passThrough = new class implements RequestHandlerInterface {
            public function handle(ServerRequestInterface $request): ResponseInterface
            {
                return new Response(200);
            }
        };

        return (new AccessToken($token, new ResponseFactory()))->process($request, $passThrough)->getStatusCode();
    }
}
