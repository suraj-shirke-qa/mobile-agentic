import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';

const cache = new Map<string, unknown>();

/** Project root (this file lives in <root>/src/utils). */
export const PROJECT_ROOT = resolve(__dirname, '..', '..');

export function resolveFromRoot(filePath: string): string {
  return isAbsolute(filePath) ? filePath : resolve(PROJECT_ROOT, filePath);
}

/** Reads and parses a JSON file once per process; later calls return the cached object. */
export function readJson<T>(filePath: string): T {
  const absolutePath = resolveFromRoot(filePath);
  if (cache.has(absolutePath)) return cache.get(absolutePath) as T;

  if (!existsSync(absolutePath)) {
    throw new Error(`JSON file not found: ${absolutePath}`);
  }
  let parsed: T;
  try {
    parsed = JSON.parse(readFileSync(absolutePath, 'utf-8')) as T;
  } catch (error) {
    throw new Error(`Invalid JSON in ${absolutePath}: ${(error as Error).message}`);
  }
  cache.set(absolutePath, parsed);
  return parsed;
}

export function jsonFileExists(filePath: string): boolean {
  return existsSync(resolveFromRoot(filePath));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Returns a new object with `override` merged into `base`.
 * Nested objects are merged key by key; arrays and primitive values are replaced.
 */
export function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return (override === undefined ? base : override) as T;
  }
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    result[key] = deepMerge(result[key], value);
  }
  return result as T;
}

/**
 * Reads a nested value by dot path, e.g. getByPath(data, 'registration.email.domains').
 * Throws when any segment is missing so typos fail loudly instead of returning undefined.
 */
export function getByPath<T>(source: unknown, path: string): T {
  let current: unknown = source;
  for (const segment of path.split('.')) {
    if (current === null || typeof current !== 'object' || !(segment in current)) {
      throw new Error(`Key "${path}" not found (missing segment "${segment}")`);
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current as T;
}
