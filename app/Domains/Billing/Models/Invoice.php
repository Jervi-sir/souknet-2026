<?php

declare(strict_types=1);

namespace App\Domains\Billing\Models;

use App\Domains\Billing\Enums\InvoiceStatus;
use App\Domains\Organizations\Models\Organization;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $ulid
 * @property int $organization_id
 * @property int|null $subscription_id
 * @property string $invoice_number
 * @property InvoiceStatus $status
 * @property int $amount_minor
 * @property string $currency_code
 * @property Carbon|null $due_at
 * @property Carbon|null $paid_at
 * @property string|null $external_payment_reference
 */
#[Fillable([
    'ulid',
    'organization_id',
    'subscription_id',
    'invoice_number',
    'status',
    'amount_minor',
    'currency_code',
    'due_at',
    'paid_at',
    'external_payment_reference',
])]
class Invoice extends Model
{
    protected static function booted(): void
    {
        static::creating(static function (self $invoice): void {
            if (empty($invoice->ulid)) {
                $invoice->ulid = (string) Str::ulid();
            }
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => InvoiceStatus::class,
            'amount_minor' => 'integer',
            'due_at' => 'datetime',
            'paid_at' => 'datetime',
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
     * @return BelongsTo<Subscription, $this>
     */
    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }
}
