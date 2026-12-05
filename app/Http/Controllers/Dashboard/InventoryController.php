<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Inventory\Actions\AdjustStockAction;
use App\Domains\Inventory\Actions\InspectReturnedStockAction;
use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Models\InventoryItem;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class InventoryController extends Controller
{
    public function index(TenantContext $tenantContext): Response
    {
        $organization = $tenantContext->organizationOrFail();
        Gate::authorize('viewAny', InventoryItem::class);

        $items = InventoryItem::query()
            ->with(['variant.product'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->get()
            ->map(static fn (InventoryItem $item): array => [
                'id' => $item->id,
                'product_name' => $item->variant->product->name ?? 'Product',
                'variant_name' => $item->variant->name ?? 'Default',
                'sku' => $item->variant->sku ?? null,
                'physical_qty' => $item->physical_qty,
                'reserved_qty' => $item->reserved_qty,
                'available_qty' => $item->availableQty(),
                'damaged_qty' => $item->damaged_qty,
            ])
            ->all();

        return Inertia::render('dashboard/inventory/index', [
            'items' => $items,
        ]);
    }

    public function adjust(
        Request $request,
        InventoryItem $inventoryItem,
        TenantContext $tenantContext,
        AdjustStockAction $adjustStock,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($inventoryItem->organization_id === $organization->id, 404);
        Gate::authorize('adjust', $inventoryItem);

        /** @var array{quantity_delta: int, notes?: string|null} $validated */
        $validated = $request->validate([
            'quantity_delta' => ['required', 'integer', 'not_in:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $type = $validated['quantity_delta'] > 0
            ? StockMovementType::Received
            : StockMovementType::Adjustment;

        try {
            $adjustStock->execute(
                inventoryItem: $inventoryItem,
                quantityDelta: $validated['quantity_delta'],
                type: $type,
                actor: $request->user(),
                notes: $validated['notes'] ?? null,
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['quantity_delta' => $e->getMessage()]);
        }

        return back()->with('status', 'Stock adjusted.');
    }

    public function inspectReturn(
        Request $request,
        InventoryItem $inventoryItem,
        TenantContext $tenantContext,
        InspectReturnedStockAction $inspectReturn,
    ): RedirectResponse {
        $organization = $tenantContext->organizationOrFail();
        abort_unless($inventoryItem->organization_id === $organization->id, 404);
        Gate::authorize('inspectReturns', $inventoryItem);

        /** @var array{sellable_qty: int, damaged_qty: int, notes?: string|null} $validated */
        $validated = $request->validate([
            'sellable_qty' => ['required', 'integer', 'min:0'],
            'damaged_qty' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $inspectReturn->execute(
                inventoryItem: $inventoryItem,
                sellableQty: $validated['sellable_qty'],
                damagedQty: $validated['damaged_qty'],
                actor: $request->user(),
                notes: $validated['notes'] ?? null,
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['sellable_qty' => $e->getMessage()]);
        }

        return back()->with('status', 'Returned stock inspected.');
    }
}
