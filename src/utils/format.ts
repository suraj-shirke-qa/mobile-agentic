/** Formats a price the way the app renders it, e.g. 59.5 -> "$59.50". */
export function formatPrice(amount: number, currencySymbol = '$'): string {
  return `${currencySymbol}${amount.toFixed(2)}`;
}

/** Escapes a string so it can be embedded literally in a RegExp. */
export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Money maths in integer cents so totals never suffer floating-point drift (0.1 + 0.2). */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** price × quantity, e.g. lineTotal(59.5, 2) -> 119 */
export function lineTotal(price: number, quantity: number): number {
  return (toCents(price) * quantity) / 100;
}

/** Sum of price × quantity over all lines. */
export function cartTotal(lines: Array<{ price: number; quantity: number }>): number {
  return lines.reduce((cents, line) => cents + toCents(line.price) * line.quantity, 0) / 100;
}
