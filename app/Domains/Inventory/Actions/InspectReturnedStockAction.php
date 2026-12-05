<?php

declare(strict_types=1);

namespace App\Domains\Inventory\Actions;

use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Inventory\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Restores physically inspected returned goods into sellable vs. damaged stock (BR-12).
 */
final class InspectReturnedStockAction
{
    public function execute(
        InventoryItem $inventoryItem,
        int $sellableQty,
        int $damagedQty,
        ?User $actor = null,
        ?string $notes = null,
    ): InventoryItem {
        if ($sellableQty < 0 || $damagedQty < 0 || ($sellableQty === 0 && $damagedQty === 0)) {
            throw new InvalidArgumentException('Return inspection must specify positive sellable or damaged quantities.');
        }

        return DB::transaction(static function () use ($inventoryItem, $sellableQty, $damagedQty, $actor, $notes): InventoryItem {
            $locked = InventoryItem::query()->lockForUpdate()->findOrFail($inventoryItem->id);

            $locked->update([
                'physical_qty' => $locked->physical_qty + $sellableQty,
                'damaged_qty' => $locked->damaged_qty + $damagedQty,
            ]);

            if ($sellableQty > 0) {
                StockMovement::query()->create([
                    'organization_id' => $locked->organization_id,
                    'inventory_item_id' => $locked->id,
                    'type' => StockMovementType::ReturnRestocked,
                    'quantity_delta' => $sellableQty,
                    'actor_id' => $actor?->id,
                    'notes' => $notes ?? 'Returned stock inspected as sellable',
                    'created_at' => now()->utc(),
                ]);
            }

            if ($damagedQty > 0) {
                StockMovement::query()->create([
                    'organization_id' => $locked->organization_id,
                    'inventory_item_id' => $locked->id,
                    'type' => StockMovementType::ReturnDamaged,
                    'quantity_delta' => $damagedQty,
                    'actor_id' => $actor?->id,
                    'notes' => $notes ?? 'Returned stock inspected as damaged',
                    'created_at' => now()->utc(),
                ]);
            }

            return $locked->refresh();
        });
    }
}
