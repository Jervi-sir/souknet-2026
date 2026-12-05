<?php

declare(strict_types=1);

namespace App\Domains\Delivery\Exceptions;

use RuntimeException;

class DeliveryProviderException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly string $category = 'server_error',
        public readonly ?int $retryAfterSeconds = null,
    ) {
        parent::__construct($message);
    }

    public static function timeout(string $message): self
    {
        return new self($message, 'timeout');
    }

    public static function authFailed(string $message): self
    {
        return new self($message, 'auth_failed');
    }

    public static function rateLimited(string $message, ?int $retryAfterSeconds = null): self
    {
        return new self($message, 'rate_limited', $retryAfterSeconds);
    }

    public static function validation(string $message): self
    {
        return new self($message, 'validation_error');
    }

    public static function unsupportedCapability(string $capability): self
    {
        return new self("Delivery provider does not support capability [{$capability}].", 'unsupported_capability');
    }
}
