<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Actions;

use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Inventory\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class AdjustStockAction
{
    public function execute(
        InventoryItem $inventoryItem,
        int $quantityDelta,
        StockMovementType $type = StockMovementType::Adjustment,
        ?User $actor = null,
        ?string $notes = null,
    ): InventoryItem {
        if ($quantityDelta === 0) {
            throw new InvalidArgumentException('Quantity delta must be non-zero.');
        }

        return DB::transaction(static function () use ($inventoryItem, $quantityDelta, $type, $actor, $notes): InventoryItem {
            $locked = InventoryItem::query()->lockForUpdate()->findOrFail($inventoryItem->id);
            $nextPhysical = $locked->physical_qty + $quantityDelta;

            if ($nextPhysical < 0) {
                throw new InvalidArgumentException('Physical stock cannot become negative.');
            }

            if ($nextPhysical < $locked->reserved_qty) {
                throw new InvalidArgumentException('Physical stock cannot be reduced below currently reserved quantity.');
            }

            $locked->update(['physical_qty' => $nextPhysical]);

            StockMovement::query()->create([
                'organization_id' => $locked->organization_id,
                'inventory_item_id' => $locked->id,
                'type' => $type,
                'quantity_delta' => $quantityDelta,
                'actor_id' => $actor?->id,
                'notes' => $notes,
                'created_at' => now()->utc(),
            ]);

            return $locked->refresh();
        });
    }
}
