<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Exceptions;

use RuntimeException;

final class InsufficientStockException extends RuntimeException
{
    public function __construct(
        public readonly int $productVariantId,
        public readonly int $requestedQty,
        public readonly int $availableQty,
    ) {
        parent::__construct(
            "Insufficient available stock for variant #{$productVariantId}: requested {$requestedQty}, available {$availableQty}."
        );
    }

    public static function forVariant(int $productVariantId, int $requestedQty, int $availableQty): self
    {
        return new self($productVariantId, $requestedQty, $availableQty);
    }
}
