<?php

use App\Http\Controllers\Webhooks\StoreIntegrationWebhookController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/webhooks/integrations/{integration}', [StoreIntegrationWebhookController::class, 'receive'])
    ->middleware('throttle:120,1')
    ->name('webhooks.integrations.receive');
