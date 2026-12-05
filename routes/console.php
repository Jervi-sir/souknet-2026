<?php

declare(strict_types=1);

use App\Domains\Billing\Actions\ProcessExpiredSubscriptionsAction;
use App\Domains\Confirmation\Actions\AssignPendingConfirmationTasksAction;
use App\Domains\Confirmation\Actions\ExpireStaleAssignmentsAction;
use App\Domains\Confirmation\Enums\ConfirmationPoolType;
use App\Domains\Confirmation\Models\ConfirmationTask;
use App\Domains\Delivery\Actions\SyncDeliveryAccountAction;
use App\Domains\Delivery\Models\DeliveryAccount;
use App\Domains\FollowUp\Actions\AssignPendingFollowUpCasesAction;
use App\Domains\FollowUp\Enums\FollowUpCaseStatus;
use App\Domains\FollowUp\Models\FollowUpCase;
use App\Domains\Orders\Enums\ConfirmationStatus;
use App\Domains\Platform\Enums\PlatformRole;
use App\Domains\Platform\Models\PlatformRoleAssignment;
use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function (): void {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('confirmation:dispatch-assignments', function (AssignPendingConfirmationTasksAction $assign): void {
    $sharedAssigned = $assign->execute(ConfirmationPoolType::SouknetShared);

    $merchantOrgIds = ConfirmationTask::query()
        ->where('pool_type', ConfirmationPoolType::Merchant)
        ->whereIn('status', [ConfirmationStatus::Queued, ConfirmationStatus::Scheduled])
        ->distinct()
        ->pluck('organization_id');

    $merchantAssigned = 0;
    foreach ($merchantOrgIds as $orgId) {
        $merchantAssigned += $assign->execute(ConfirmationPoolType::Merchant, (int) $orgId);
    }

    $this->info("Dispatched {$sharedAssigned} shared and {$merchantAssigned} merchant confirmation tasks.");
})->purpose('Assign eligible confirmation tasks to available agents using tenant-fair round-robin');

Artisan::command('confirmation:expire-assignments', function (ExpireStaleAssignmentsAction $expire): void {
    $count = $expire->execute();
    $this->info("Expired and requeued {$count} stale confirmation assignments.");
})->purpose('Expire untreated confirmation assignments and return tasks to queue');

Schedule::command('confirmation:expire-assignments')->everyMinute()->withoutOverlapping()->onOneServer();
Schedule::command('confirmation:dispatch-assignments')->everyMinute()->withoutOverlapping()->onOneServer();

Artisan::command('delivery:dispatch-sync', function (SyncDeliveryAccountAction $syncAccount): void {
    $now = now()->utc();
    $dueAccounts = DeliveryAccount::query()
        ->where('is_active', true)
        ->where('credentials_valid', true)
        ->where(static fn ($q) => $q->whereNull('next_sync_at')->orWhere('next_sync_at', '<=', $now))
        ->where(static fn ($q) => $q->whereNull('sync_lock_until')->orWhere('sync_lock_until', '<', $now))
        ->limit(50)
        ->get();

    $synced = 0;
    foreach ($dueAccounts as $account) {
        $account->update(['sync_lock_until' => $now->copy()->addMinutes(5)]);
        $syncAccount->execute($account);
        $synced++;
    }

    $this->info("Synchronized {$synced} due delivery account(s).");
})->purpose('Account-centric carrier tracking synchronization dispatcher');

Artisan::command('followup:dispatch-assignments', function (AssignPendingFollowUpCasesAction $assign): void {
    $shared = $assign->execute(ConfirmationPoolType::SouknetShared);
    $orgIds = FollowUpCase::query()
        ->where('pool_type', ConfirmationPoolType::Merchant)
        ->whereIn('status', [FollowUpCaseStatus::Open, FollowUpCaseStatus::Scheduled])
        ->distinct()
        ->pluck('organization_id');

    $merchant = 0;
    foreach ($orgIds as $orgId) {
        $merchant += $assign->execute(ConfirmationPoolType::Merchant, (int) $orgId);
    }

    $this->info("Assigned {$shared} shared and {$merchant} merchant follow-up case(s).");
})->purpose('Assign open follow-up cases using tenant-fair round-robin');

Schedule::command('delivery:dispatch-sync')->everyMinute()->withoutOverlapping()->onOneServer();
Schedule::command('followup:dispatch-assignments')->everyMinute()->withoutOverlapping()->onOneServer();

Artisan::command('billing:check-subscriptions', function (ProcessExpiredSubscriptionsAction $process): void {
    $count = $process->execute();
    $this->info("Processed {$count} expired/grace-period subscription transition(s).");
})->purpose('Transition expired subscriptions through grace periods without deleting business data');

Schedule::command('billing:check-subscriptions')->hourly()->withoutOverlapping()->onOneServer();

Artisan::command('platform:grant-admin {email}', function (string $email): void {
    $user = User::query()->where('email', $email)->first();
    if ($user === null) {
        $this->error("No user found with email [{$email}].");

        return;
    }

    PlatformRoleAssignment::query()->firstOrCreate([
        'user_id' => $user->id,
        'role' => PlatformRole::Admin,
    ]);

    $this->info("Granted platform_admin role to {$user->name} ({$user->email}).");
})->purpose('Grant the platform_admin role to an existing user by email');
