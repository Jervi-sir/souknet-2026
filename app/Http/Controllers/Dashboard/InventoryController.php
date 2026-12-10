<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboard;

use App\Domains\Authorization\Support\TenantContext;
use App\Domains\Inventory\Actions\AdjustStockAction;
use App\Domains\Inventory\Actions\InspectReturnedStockAction;
use App\Domains\Inventory\Enums\StockMovementType;
use App\Domains\Inventory\Models\InventoryItem;
use App\Domains\Products\Models\Product;
use App\Domains\Products\Models\ProductVariant;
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

        $products = Product::query()
            ->with(['category:id,name_en', 'variants.inventoryItem'])
            ->where('organization_id', $organization->id)
            ->orderByDesc('id')
            ->get()
            ->map(static function (Product $product): ?array {
                $variants = $product->variants
                    ->filter(static fn (ProductVariant $v): bool => $v->inventoryItem !== null)
                    ->values()
                    ->map(static function (ProductVariant $v): array {
                        /** @var InventoryItem $inv */
                        $inv = $v->inventoryItem;

                        return [
                            'id' => $inv->id,
                            'variant_name' => $v->name,
                            'sku' => $v->sku,
                            'options' => $v->options,
                            'physical_qty' => $inv->physical_qty,
                            'reserved_qty' => $inv->reserved_qty,
                            'available_qty' => $inv->availableQty(),
                            'damaged_qty' => $inv->damaged_qty,
                        ];
                    })
                    ->all();

                if ($variants === []) {
                    return null;
                }

                return [
                    'ulid' => $product->ulid,
                    'name' => $product->name,
                    'category_name' => $product->category?->name_en,
                    'image_url' => $product->imageUrl(),
                    'total_physical' => array_sum(array_column($variants, 'physical_qty')),
                    'total_reserved' => array_sum(array_column($variants, 'reserved_qty')),
                    'total_available' => array_sum(array_column($variants, 'available_qty')),
                    'total_damaged' => array_sum(array_column($variants, 'damaged_qty')),
                    'variants' => $variants,
                ];
            })
            ->filter()
            ->values()
            ->all();

        return Inertia::render('dashboard/inventory/index', [
            'products' => $products,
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

        /** @var array{quantity_delta: int|string, notes?: string|null} $validated */
        $validated = $request->validate([
            'quantity_delta' => ['required', 'integer', 'not_in:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $delta = (int) $validated['quantity_delta'];

        $type = $delta > 0
            ? StockMovementType::Received
            : StockMovementType::Adjustment;

        try {
            $adjustStock->execute(
                inventoryItem: $inventoryItem,
                quantityDelta: $delta,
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

        /** @var array{sellable_qty: int|string, damaged_qty: int|string, notes?: string|null} $validated */
        $validated = $request->validate([
            'sellable_qty' => ['required', 'integer', 'min:0'],
            'damaged_qty' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $inspectReturn->execute(
                inventoryItem: $inventoryItem,
                sellableQty: (int) $validated['sellable_qty'],
                damagedQty: (int) $validated['damaged_qty'],
                actor: $request->user(),
                notes: $validated['notes'] ?? null,
            );
        } catch (InvalidArgumentException $e) {
            return back()->withErrors(['sellable_qty' => $e->getMessage()]);
        }

        return back()->with('status', 'Returned stock inspected.');
    }
}
