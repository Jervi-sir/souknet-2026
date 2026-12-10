<?php

declare(strict_types=1);

namespace App\Domains\Stores\Models;

use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Configurable storefront layout & theme variant supporting multiple designs per store
 * for traffic & conversion comparison.
 *
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int $store_id
 * @property string $name
 * @property string $slug
 * @property bool $is_active
 * @property string $theme_preset
 * @property string $primary_color
 * @property array<string, mixed> $sections
 * @property int $views_count
 * @property int $orders_count
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable([
    'ulid',
    'organization_id',
    'store_id',
    'name',
    'slug',
    'is_active',
    'theme_preset',
    'primary_color',
    'sections',
    'views_count',
    'orders_count',
])]
class StorefrontDesign extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $design): void {
            if (empty($design->ulid)) {
                $design->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sections' => 'array',
            'views_count' => 'integer',
            'orders_count' => 'integer',
        ];
    }

    public function getRouteKeyName(): string
    {
        return 'ulid';
    }

    /**
     * Default structured sections for a new storefront design.
     *
     * @return array<string, mixed>
     */
    public static function defaultSections(string $storeName): array
    {
        return [
            'announcement' => [
                'enabled' => true,
                'text' => 'Cash on Delivery across all 58 Algerian wilayas · Fast phone confirmation',
            ],
            'hero' => [
                'enabled' => true,
                'eyebrow' => 'Official Storefront',
                'headline' => "Welcome to {$storeName}",
                'subheadline' => 'Discover curated products with fast nationwide COD delivery and easy order tracking.',
                'cta_label' => 'Shop Collection',
                'alignment' => 'start',
            ],
            'trust_bar' => [
                'enabled' => true,
                'items' => [
                    'Pay Cash on Delivery',
                    '58-Wilaya Carrier Delivery',
                    'Phone Order Confirmation',
                ],
            ],
            'catalog' => [
                'enabled' => true,
                'title' => 'Featured Products',
                'columns' => 3,
                'show_description' => true,
            ],
            'about' => [
                'enabled' => false,
                'title' => "Why shop with {$storeName}?",
                'body' => 'Every order is verified before dispatch so you receive authentic quality right to your doorstep.',
            ],
        ];
    }

    /**
     * @return BelongsTo<Organization, $this>
     */
    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    /**
     * @return BelongsTo<Store, $this>
     */
    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }
}
