import { randomBytes, randomInt as cryptoRandomInt } from 'node:crypto';

/** Random integer in [min, max], both inclusive. */
export function randomInt(min: number, max: number): number {
  if (max < min) throw new Error(`randomInt: max (${max}) is less than min (${min})`);
  return cryptoRandomInt(min, max + 1);
}

export function pickOne<T>(items: readonly T[]): T {
  if (items.length === 0) throw new Error('pickOne: cannot pick from an empty list');
  return items[randomInt(0, items.length - 1)];
}

/** Picks `count` distinct items, preserving their original order. */
export function pickMany<T>(items: readonly T[], count: number): T[] {
  if (count > items.length) {
    throw new Error(`pickMany: requested ${count} items but only ${items.length} available`);
  }
  const indexes = new Set<number>();
  while (indexes.size < count) indexes.add(randomInt(0, items.length - 1));
  return [...indexes].sort((a, b) => a - b).map((i) => items[i]);
}

export function randomDigits(length: number): string {
  let digits = '';
  for (let i = 0; i < length; i++) digits += randomInt(0, 9).toString();
  return digits;
}

export function randomLetter(): string {
  return String.fromCharCode(65 + randomInt(0, 25));
}

/**
 * Collision-resistant id: base36 timestamp + random bytes, e.g. "mi7k2x9a4f1c".
 * Unique across runs and across parallel workers.
 */
export function uniqueId(): string {
  return `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
}

/**
 * Numeric id of the given length built from the current time plus random digits,
 * so values like phone numbers do not repeat between runs.
 */
export function uniqueNumericId(length: number): string {
  const timePart = Date.now().toString().slice(-Math.min(length, 7));
  return (timePart + randomDigits(length)).slice(0, length);
}
