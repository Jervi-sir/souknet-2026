<?php

declare(strict_types=1);

namespace App\Domains\Customers\Support;

/**
 * Normalizes Algerian phone numbers into canonical E.164-like format (+213XXXXXXXXX)
 * for organization-scoped customer deduplication (UD-05).
 */
final class AlgerianPhoneNormalizer
{
    public static function normalize(string $phone): string
    {
        $stripped = preg_replace('/[^\d+]/', '', trim($phone)) ?? '';

        if (str_starts_with($stripped, '00213')) {
            return '+213'.substr($stripped, 5);
        }

        if (str_starts_with($stripped, '+2130')) {
            return '+213'.substr($stripped, 5);
        }

        if (str_starts_with($stripped, '+213')) {
            return $stripped;
        }

        if (str_starts_with($stripped, '213') && strlen($stripped) >= 12) {
            return '+'.$stripped;
        }

        if (str_starts_with($stripped, '0') && strlen($stripped) === 10) {
            return '+213'.substr($stripped, 1);
        }

        return $stripped;
    }
}
