/**
 * Test tags. CI runs one of @e2e / @smoke / @sanity; feature tags allow narrower runs
 * (e.g. `npx mobilewright test --grep @cart`).
 *
 * - @smoke  : critical happy paths. If these fail, the build is not worth testing further.
 * - @sanity : focused checks that each feature's core rules still hold (validation, totals, cancellation...).
 * - @e2e    : everything (full regression).
 * - @known-defect : asserts the EXPECTED behaviour of a reported bug; marked test.fail() until fixed.
 * - @network : needs internet on the device; skipped when DEVICE_NETWORK=off (the CI default).
 */
export const Tag = {
  e2e: '@e2e',
  smoke: '@smoke',
  sanity: '@sanity',
  knownDefect: '@known-defect',
  network: '@network',
  registration: '@registration',
  validation: '@validation',
  cart: '@cart',
  checkout: '@checkout',
  coupon: '@coupon',
  order: '@order',
} as const;
