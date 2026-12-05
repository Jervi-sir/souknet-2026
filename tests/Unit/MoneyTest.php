<?php

declare(strict_types=1);

use App\Support\Money;

test('money performs exact minor-unit arithmetic and formatting', function () {
    $price = Money::fromMajor(2500);
    $delivery = Money::fromMinor(60050);

    $total = $price->add($delivery);

    expect($total->amountMinor)->toBe(310050)
        ->and($total->currency)->toBe('DZD')
        ->and($total->format())->toBe('3,100.50 DZD')
        ->and($price->format())->toBe('2,500 DZD')
        ->and($price->multiply(2)->amountMinor)->toBe(500000);
});

test('money rejects mismatched currencies', function () {
    $dzd = Money::fromMajor(100, 'DZD');
    $eur = Money::fromMajor(10, 'EUR');

    $dzd->add($eur);
})->throws(InvalidArgumentException::class);
