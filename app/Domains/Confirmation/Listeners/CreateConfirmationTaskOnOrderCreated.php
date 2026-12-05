<?php

declare(strict_types=1);

namespace App\Domains\Confirmation\Listeners;

use App\Domains\Confirmation\Actions\EnqueueConfirmationTaskAction;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Orders\Events\OrderCreated;
use App\Domains\Orders\Models\Order;

final class CreateConfirmationTaskOnOrderCreated
{
    public function __construct(
        private readonly EnqueueConfirmationTaskAction $enqueueTask,
    ) {}

    public function handle(OrderCreated $event): void
    {
        $order = Order::query()->find($event->orderId);
        if ($order === null || $order->confirmation_status === ConfirmationStatus::NotRequired) {
            return;
        }

        $this->enqueueTask->execute($order);
    }
}
