<?php

declare(strict_types=1);

namespace App\Domains\Billing\Actions;

use App\Domains\Billing\Enums\InvoiceStatus;
use App\Domains\Billing\Enums\SubscriptionStatus;
use App\Domains\Billing\Models\Invoice;
use App\Domains\Billing\Models\Subscription;
use Illuminate\Support\Facades\DB;

/**
 * Idempotent invoice settlement handler (safe for duplicate payment webhooks, BR-28).
 */
final class MarkInvoicePaidAction
{
    public function execute(Invoice $invoice, string $externalPaymentReference): Invoice
    {
        return DB::transaction(static function () use ($invoice, $externalPaymentReference): Invoice {
            $locked = Invoice::query()->lockForUpdate()->findOrFail($invoice->id);

            if ($locked->status === InvoiceStatus::Paid) {
                return $locked;
            }

            $now = now()->utc();

            $locked->update([
                'status' => InvoiceStatus::Paid,
                'paid_at' => $now,
                'external_payment_reference' => $externalPaymentReference,
            ]);

            if ($locked->subscription_id !== null) {
                Subscription::query()
                    ->whereKey($locked->subscription_id)
                    ->update([
                        'status' => SubscriptionStatus::Active,
                        'grace_ends_at' => null,
                    ]);
            }

            return $locked->refresh();
        });
    }
}
