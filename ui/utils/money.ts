// Montos en centavos (enteros): la suma en coma flotante binaria acumula errores
// (0.1 + 0.2 !== 0.3). Es justo la causa de UI-01 ("Item total: $59.980000000000004").
// Con enteros el oráculo de montos es exacto e independiente de la UI.

export const TAX_RATE_PERCENT = 8;

/**
 * Converts a displayed amount ("$29.99", "Item total: $59.980000000000004") to integer cents.
 * Rounds to the nearest cent so the check targets the calculation, not the format.
 */
export function toCents(text: string): number {
  const numeric = text.replace(/[^0-9.-]/g, '');
  const value = Number(numeric);
  if (numeric === '' || Number.isNaN(value)) {
    throw new Error(`Cannot parse amount from "${text}"`);
  }
  return Math.round(value * 100);
}

export function sumCents(amounts: readonly number[]): number {
  return amounts.reduce((total, cents) => total + cents, 0);
}

/** Tax rounded to the nearest cent (SauceDemo applies 8 %). */
export function taxCents(subtotalCents: number, ratePercent: number = TAX_RATE_PERCENT): number {
  return Math.round((subtotalCents * ratePercent) / 100);
}

/** Formats integer cents as "$59.98". */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}$${dollars}.${rest}`;
}
