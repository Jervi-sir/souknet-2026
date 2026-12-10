<?php

declare(strict_types=1);

namespace App\Domains\Stores\Enums;

enum IntegrationPlatform: string
{
    case Shopify = 'shopify';
    case WooCommerce = 'woocommerce';
    case GoogleSheets = 'google_sheets';
    case CustomWebhook = 'custom_webhook';

    public function label(): string
    {
        return match ($this) {
            self::Shopify => 'Shopify',
            self::WooCommerce => 'WooCommerce',
            self::GoogleSheets => 'Google Sheets',
            self::CustomWebhook => 'Custom Webhook / API',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Shopify => 'Receive new Shopify orders automatically via Orders Creation webhook.',
            self::WooCommerce => 'Receive WooCommerce orders via Order Created REST webhook.',
            self::GoogleSheets => 'Push COD orders from Google Sheets using a simple Apps Script POST.',
            self::CustomWebhook => 'Connect any custom storefront, landing page, or n8n/Zapier workflow.',
        };
    }
}
