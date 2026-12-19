<?php

declare(strict_types=1);

namespace App\Domains\Orders\Actions;

use App\Domains\Delivery\Models\Shipment;
use App\Domains\Orders\Models\Order;
use App\Domains\Orders\Models\OrderItem;
use App\Domains\Orders\Models\OrderTimelineEvent;

/**
 * Builds the sanitized public order-tracking payload (UD-11).
 * Omits internal notes, actor identities, and full private contact details.
 */
final class BuildPublicOrderTrackingPayloadAction
{
    /**
     * @return array<string, mixed>
     */
    public function execute(Order $order): array
    {
        $order->loadMissing([
            'items',
            'timelineEvents' => static fn ($q) => $q->orderBy('id'),
        ]);

        $shipment = Shipment::query()
            ->with('company:id,name')
            ->where('order_id', $order->id)
            ->orderByDesc('id')
            ->first();

        $metadata = $order->metadata;
        $deliveryType = is_string($metadata['delivery_type'] ?? null) ? $metadata['delivery_type'] : null;
        $deskName = is_string($metadata['desk_name'] ?? null) ? $metadata['desk_name'] : null;

        return [
            'ulid' => $order->ulid,
            'reference' => $order->reference,
            'source' => $order->source->value,
            'status' => $order->status->value,
            'confirmation_status' => $order->confirmation_status->value,
            'fulfillment_status' => $order->fulfillment_status->value,
            'delivery_status' => $order->delivery_status->value,
            'customer_name' => $order->customer_name,
            'customer_phone_masked' => $this->maskPhone($order->customer_phone),
            'wilaya_name' => $order->wilaya_name,
            'commune_name' => $order->commune_name,
            'delivery_type' => $deliveryType,
            'desk_name' => $deskName,
            'subtotal_minor' => $order->subtotal_minor,
            'discount_minor' => $order->discount_minor,
            'delivery_fee_minor' => $order->delivery_fee_minor,
            'total_minor' => $order->total_minor,
            'currency_code' => $order->currency_code,
            'created_at' => $order->created_at?->toIso8601String(),
            'shipment' => $shipment !== null ? [
                'tracking_number' => $shipment->tracking_number,
                'carrier_name' => $shipment->company->name ?? null,
                'status' => $shipment->status->value,
                'delivered_at' => $shipment->delivered_at?->toIso8601String(),
            ] : null,
            'items' => $order->items->map(static fn (OrderItem $i): array => [
                'id' => $i->id,
                'product_name' => $i->product_name,
                'variant_name' => $i->variant_name,
                'sku' => $i->sku,
                'quantity' => $i->quantity,
                'unit_price_minor' => $i->unit_price_minor,
                'line_total_minor' => $i->line_total_minor,
                'currency_code' => $i->currency_code,
            ])->all(),
            'timeline' => $order->timelineEvents->map(static fn (OrderTimelineEvent $e): array => [
                'id' => $e->id,
                'event_type' => $e->event_type,
                'summary' => $e->summary,
                'created_at' => $e->created_at?->toIso8601String(),
            ])->all(),
        ];
    }

    private function maskPhone(string $phone): string
    {
        $trimmed = trim($phone);
        $len = strlen($trimmed);
        if ($len <= 4) {
            return str_repeat('•', $len);
        }

        return substr($trimmed, 0, 4).' •••• '.substr($trimmed, -2);
    }
}
