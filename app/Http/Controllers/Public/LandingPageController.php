<?php

declare(strict_types=1);

namespace App\Http\Controllers\Public;

use App\Domains\Catalogs\Models\Wilaya;
use App\Domains\Inventory\Exceptions\InsufficientStockException;
use App\Domains\Orders\Actions\CreateOrderAction;
use App\Domains\Orders\Enums\OrderSource;
use App\Domains\Products\Enums\ProductStatus;
use App\Domains\Products\Models\ProductVariant;
use App\Domains\Stores\Models\LandingPage;
use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class LandingPageController extends Controller
{
    public function show(Request $request, LandingPage $landingPage): Response
    {
        abort_unless($landingPage->is_published, 404);
        $landingPage->loadMissing(['organization', 'product.variants.inventoryItem']);
        abort_unless(
            $landingPage->organization !== null
            && $landingPage->organization->isActive()
            && $landingPage->product !== null
            && $landingPage->product->status === ProductStatus::Active,
            404,
        );

        $product = $landingPage->product;
        $defaultVariant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();
        $regularPriceMinor = $defaultVariant->price_minor ?? 0;
        $effectivePriceMinor = $landingPage->promo_price_minor !== null && $landingPage->promo_price_minor < $regularPriceMinor
            ? $landingPage->promo_price_minor
            : $regularPriceMinor;

        $wilayas = Wilaya::query()
            ->where('is_active', true)
            ->orderBy('code')
            ->get(['id', 'code', 'name_fr'])
            ->map(static fn (Wilaya $w): array => ['id' => $w->id, 'label' => "{$w->code} - {$w->name_fr}"])
            ->all();

        return Inertia::render('storefront/landing-page', [
            'landingPage' => [
                'slug' => $landingPage->slug,
                'title' => $landingPage->title,
                'headline' => $landingPage->headline,
                'subheadline' => $landingPage->subheadline,
                'benefits' => $landingPage->benefits,
                'regular_price_minor' => $regularPriceMinor,
                'effective_price_minor' => $effectivePriceMinor,
                'currency_code' => $defaultVariant->currency_code ?? 'DZD',
                'product_name' => $product->name,
                'default_variant_id' => $defaultVariant?->id,
                'organization_name' => $landingPage->organization->name,
            ],
            'utm' => [
                'utm_source' => is_string($request->query('utm_source')) ? $request->query('utm_source') : null,
                'utm_medium' => is_string($request->query('utm_medium')) ? $request->query('utm_medium') : null,
                'utm_campaign' => is_string($request->query('utm_campaign')) ? $request->query('utm_campaign') : null,
            ],
            'wilayas' => $wilayas,
        ]);
    }

    public function checkout(
        Request $request,
        LandingPage $landingPage,
        CreateOrderAction $createOrder,
    ): RedirectResponse {
        abort_unless($landingPage->is_published, 404);
        $landingPage->loadMissing(['organization', 'product.variants']);
        $organization = $landingPage->organization;
        $product = $landingPage->product;

        abort_unless($organization !== null && $organization->isActive() && $product !== null && $product->status === ProductStatus::Active, 404);

        /** @var array{
         *     quantity: int,
         *     customer_name: string,
         *     customer_phone: string,
         *     wilaya_id: int,
         *     delivery_address?: string|null,
         *     utm_source?: string|null,
         *     utm_medium?: string|null,
         *     utm_campaign?: string|null
         * } $validated
         */
        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'customer_name' => ['required', 'string', 'min:2', 'max:140'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
            'wilaya_id' => ['required', 'integer', 'exists:wilayas,id'],
            'delivery_address' => ['nullable', 'string', 'max:500'],
            'utm_source' => ['nullable', 'string', 'max:100'],
            'utm_medium' => ['nullable', 'string', 'max:100'],
            'utm_campaign' => ['nullable', 'string', 'max:120'],
        ]);

        /** @var ProductVariant|null $variant */
        $variant = $product->variants->firstWhere('is_default', true) ?? $product->variants->first();
        abort_if($variant === null, 422, 'Product has no active variant.');

        // Server-side promotional discount calculation (never trust client prices, BR-15).
        $discountPerUnit = $landingPage->promo_price_minor !== null && $landingPage->promo_price_minor < $variant->price_minor
            ? ($variant->price_minor - $landingPage->promo_price_minor)
            : 0;
        $discountMinor = $discountPerUnit * $validated['quantity'];

        try {
            $order = $createOrder->execute($organization, [
                'store_id' => $landingPage->store_id,
                'source' => OrderSource::LandingPage->value,
                'customer_name' => $validated['customer_name'],
                'customer_phone' => $validated['customer_phone'],
                'wilaya_id' => $validated['wilaya_id'],
                'delivery_address' => $validated['delivery_address'] ?? null,
                'discount_minor' => $discountMinor,
                'delivery_fee_minor' => 0,
                'items' => [[
                    'product_variant_id' => $variant->id,
                    'quantity' => $validated['quantity'],
                ]],
            ]);
        } catch (InsufficientStockException|InvalidArgumentException $e) {
            return back()->withErrors(['quantity' => $e->getMessage()]);
        }

        // Persist campaign attribution metadata cleanly on the central order.
        $order->update([
            'metadata' => array_merge($order->metadata, [
                'landing_page_slug' => $landingPage->slug,
                'utm_source' => $validated['utm_source'] ?? null,
                'utm_medium' => $validated['utm_medium'] ?? null,
                'utm_campaign' => $validated['utm_campaign'] ?? null,
            ]),
        ]);

        if ($request->user() !== null && $order->customer_email === null && $request->user()->email !== '') {
            $order->update(['customer_email' => $request->user()->email]);
        } else {
            $request->session()->put('recent_guest_order_ulid', $order->ulid);
        }

        return redirect()->route('public.orders.track', $order->ulid);
    }
}
