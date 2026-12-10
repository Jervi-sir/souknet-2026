<?php

declare(strict_types=1);

namespace App\Http\Controllers\Webhooks;

use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Stores\Actions\ImportExternalOrderAction;
use App\Domains\Stores\Models\StoreIntegration;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class StoreIntegrationWebhookController extends Controller
{
    public function receive(
        Request $request,
        StoreIntegration $integration,
        ImportExternalOrderAction $importOrder,
    ): JsonResponse {
        if (! $integration->is_active) {
            return response()->json(['message' => 'Integration is paused.'], 403);
        }

        if (! $this->verifySecret($request, $integration)) {
            return response()->json(['message' => 'Invalid webhook secret.'], 401);
        }

        try {
            /** @var array<string, mixed> $payload */
            $payload = $request->all();
            $result = $importOrder->execute($integration, $payload);
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            $integration->update(['last_error' => $e->getMessage()]);

            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'order_ulid' => $result['order']->ulid,
            'reference' => $result['order']->reference,
            'deduplicated' => $result['deduplicated'],
        ], $result['deduplicated'] ? 200 : 201);
    }

    private function verifySecret(Request $request, StoreIntegration $integration): bool
    {
        $expected = $integration->webhook_secret;
        if ($expected === '') {
            return false;
        }

        $headerSecret = $request->header('X-Souknet-Secret');
        if (is_string($headerSecret) && hash_equals($expected, $headerSecret)) {
            return true;
        }

        $querySecret = $request->query('secret');
        if (is_string($querySecret) && hash_equals($expected, $querySecret)) {
            return true;
        }

        $shopifyHmac = $request->header('X-Shopify-Hmac-Sha256');
        if (is_string($shopifyHmac) && $shopifyHmac !== '') {
            $computed = base64_encode(hash_hmac('sha256', $request->getContent(), $expected, true));
            if (hash_equals($computed, $shopifyHmac)) {
                return true;
            }
        }

        return false;
    }
}
