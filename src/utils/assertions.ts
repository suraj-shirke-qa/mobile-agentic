import type { Locator } from 'mobilewright';
import { env } from './env';

const POLL_INTERVAL_MS = 300;

/** Default observation window for negative checks: long enough for the app to react to the last action. */
export function defaultObservationMs(): number {
  return 4_000 * env.timeoutMultiplier;
}

/**
 * Asserts that something does NOT happen: the element must stay hidden for the whole window.
 * A plain `expect(x).not.toBeVisible()` passes instantly if the UI simply hasn't updated yet,
 * which makes negative tests pass for the wrong reason.
 */
export async function expectToStayHidden(
  locator: Locator,
  description: string,
  durationMs = defaultObservationMs(),
): Promise<void> {
  const deadline = Date.now() + durationMs;
  while (Date.now() < deadline) {
    if (await locator.isVisible()) {
      throw new Error(`Expected ${description} to stay hidden for ${durationMs}ms, but it appeared`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

/** Asserts that an element keeps exactly the given text for the whole window (e.g. a total that must not change). */
export async function expectTextToStay(
  locator: Locator,
  expected: string,
  description: string,
  durationMs = defaultObservationMs(),
): Promise<void> {
  const deadline = Date.now() + durationMs;
  while (Date.now() < deadline) {
    const actual = (await locator.getText()).trim();
    if (actual !== expected) {
      throw new Error(`Expected ${description} to stay "${expected}", but it changed to "${actual}"`);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}
