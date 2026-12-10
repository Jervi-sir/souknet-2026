<?php

declare(strict_types=1);

use App\Domains\Agents\Enums\OperationalDepartment;
use App\Domains\Agents\Models\Agent;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('renders the agent auth page for guests', function (): void {
    $this->get('/agent/auth')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('agent/auth'));
});

it('registers a confirmateur agent and redirects to confirmation workspace', function (): void {
    $this->post('/agent/auth/register', [
        'name' => 'Confirmateur User',
        'email' => 'confirmateur@example.com',
        'role' => 'confirmateur',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect(route('agent.confirmation.workspace'));

    $user = User::query()->where('email', 'confirmateur@example.com')->firstOrFail();
    $agent = Agent::query()->where('user_id', $user->id)->firstOrFail();

    expect($agent->is_active)->toBeTrue()
        ->and($agent->belongsToDepartment(OperationalDepartment::Confirmation))->toBeTrue()
        ->and($agent->belongsToDepartment(OperationalDepartment::Followup))->toBeFalse();

    $this->actingAs($user)->get('/agent/confirmation')->assertOk();
    $this->actingAs($user)->get('/agent/followup')->assertForbidden();
});

it('registers a suivi agent and redirects to followup workspace', function (): void {
    $this->post('/agent/auth/register', [
        'name' => 'Suivi User',
        'email' => 'suivi@example.com',
        'role' => 'suivi',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect(route('agent.followup.workspace'));

    $user = User::query()->where('email', 'suivi@example.com')->firstOrFail();
    $agent = Agent::query()->where('user_id', $user->id)->firstOrFail();

    expect($agent->is_active)->toBeTrue()
        ->and($agent->belongsToDepartment(OperationalDepartment::Followup))->toBeTrue()
        ->and($agent->belongsToDepartment(OperationalDepartment::Confirmation))->toBeFalse();

    $this->actingAs($user)->get('/agent/followup')->assertOk();
    $this->actingAs($user)->get('/agent/confirmation')->assertForbidden();
});

it('blocks non-agents from logging in via agent auth and signs in active agents', function (): void {
    $nonAgent = User::factory()->create(['password' => 'Password123!']);

    $this->post('/agent/auth/login', [
        'email' => $nonAgent->email,
        'password' => 'Password123!',
    ])->assertSessionHasErrors('email');

    $this->assertGuest();

    $this->post('/agent/auth/register', [
        'name' => 'Both Agent',
        'email' => 'both@example.com',
        'role' => 'both',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect(route('agent.confirmation.workspace'));

    auth()->logout();
    session()->flush();

    $this->post('/agent/auth/login', [
        'email' => 'both@example.com',
        'password' => 'Password123!',
    ])->assertRedirect(route('agent.confirmation.workspace'));
});
