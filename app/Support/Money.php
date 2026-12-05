<?php

declare(strict_types=1);

namespace App\Support;

use InvalidArgumentException;
use Stringable;

/**
 * Immutable exact monetary value represented in integer minor units (e.g., centimes).
 */
final readonly class Money implements Stringable
{
    public const string DEFAULT_CURRENCY = 'DZD';

    public const int MINOR_UNIT_FACTOR = 100;

    public function __construct(
        public int $amountMinor,
        public string $currency = self::DEFAULT_CURRENCY,
    ) {
        if (strlen($currency) !== 3 || strtoupper($currency) !== $currency) {
            throw new InvalidArgumentException("Currency must be a 3-letter uppercase ISO code, got [{$currency}].");
        }
    }

    public static function fromMinor(int $amountMinor, string $currency = self::DEFAULT_CURRENCY): self
    {
        return new self($amountMinor, strtoupper($currency));
    }

    public static function fromMajor(int $amountMajor, string $currency = self::DEFAULT_CURRENCY): self
    {
        return new self($amountMajor * self::MINOR_UNIT_FACTOR, strtoupper($currency));
    }

    public static function zero(string $currency = self::DEFAULT_CURRENCY): self
    {
        return new self(0, strtoupper($currency));
    }

    public function add(self $other): self
    {
        $this->assertSameCurrency($other);

        return new self($this->amountMinor + $other->amountMinor, $this->currency);
    }

    public function subtract(self $other): self
    {
        $this->assertSameCurrency($other);

        return new self($this->amountMinor - $other->amountMinor, $this->currency);
    }

    public function multiply(int $factor): self
    {
        return new self($this->amountMinor * $factor, $this->currency);
    }

    public function isNegative(): bool
    {
        return $this->amountMinor < 0;
    }

    public function isZero(): bool
    {
        return $this->amountMinor === 0;
    }

    public function equals(self $other): bool
    {
        return $this->currency === $other->currency && $this->amountMinor === $other->amountMinor;
    }

    public function format(): string
    {
        $sign = $this->amountMinor < 0 ? '-' : '';
        $abs = abs($this->amountMinor);
        $major = intdiv($abs, self::MINOR_UNIT_FACTOR);
        $minor = $abs % self::MINOR_UNIT_FACTOR;

        $formattedMajor = number_format($major, 0, '.', ',');

        if ($minor === 0) {
            return "{$sign}{$formattedMajor} {$this->currency}";
        }

        $formattedMinor = str_pad((string) $minor, 2, '0', STR_PAD_LEFT);

        return "{$sign}{$formattedMajor}.{$formattedMinor} {$this->currency}";
    }

    public function __toString(): string
    {
        return $this->format();
    }

    private function assertSameCurrency(self $other): void
    {
        if ($this->currency !== $other->currency) {
            throw new InvalidArgumentException("Cannot operate on mismatched currencies [{$this->currency}] and [{$other->currency}].");
        }
    }
}
