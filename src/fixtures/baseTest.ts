import { test as base, expect } from '@mobilewright/test';
import {
  CartPage,
  CheckoutPage,
  OrderConfirmationPage,
  ProductsPage,
  RegistrationPage,
} from '../pages';
import type { OrderScenarioData, UserProfile } from '../types/testData.types';
import { env } from '../utils/env';
import { createLogger } from '../utils/logger';
import { TestDataFactory } from '../utils/testDataManager';

const log = createLogger('fixtures');

type TestInfo = ReturnType<typeof base.info>;

type PageFixtures = {
  registrationPage: RegistrationPage;
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  orderConfirmationPage: OrderConfirmationPage;
};

type DataFixtures = {
  /** Unique data generated for this test run; attached to the report for debugging. */
  orderData: OrderScenarioData;
  /**
   * Precondition for shopping tests: a freshly generated user registered through the form,
   * with the app left on the Products page.
   */
  registeredUser: UserProfile;
};

/** Logs generated data and attaches it to the HTML report so a failed run can be reproduced. */
export async function attachTestData(testInfo: TestInfo, name: string, data: unknown): Promise<void> {
  log.info(`Test data "${name}" for "${testInfo.title}" (env: ${env.testEnv})`, data);
  await testInfo.attach(`${name}.json`, { body: JSON.stringify(data, null, 2), contentType: 'application/json' });
}

/**
 * Marks the current test as covering a known, unfixed defect: the test asserts the expected
 * behaviour and is reported as an expected failure. Once the bug is fixed the test starts
 * "unexpectedly passing", which fails the run so the marker gets removed.
 */
export function markKnownDefect(summary: string, issueId?: string): void {
  test.info().annotations.push({ type: 'known-defect', description: issueId ? `${issueId}: ${summary}` : summary });
  test.fail(true, `Known defect${issueId ? ` ${issueId}` : ''}: ${summary}`);
}

/** Use this `test` in every spec instead of the one from @mobilewright/test. */
export const test = base.extend<PageFixtures & DataFixtures>({
  registrationPage: async ({ screen }, use) => use(new RegistrationPage(screen)),
  productsPage: async ({ screen }, use) => use(new ProductsPage(screen)),
  cartPage: async ({ screen }, use) => use(new CartPage(screen)),
  checkoutPage: async ({ screen }, use) => use(new CheckoutPage(screen)),
  orderConfirmationPage: async ({ screen }, use) => use(new OrderConfirmationPage(screen)),

  orderData: async ({}, use, testInfo) => {
    const data = TestDataFactory.createOrderScenario();
    testInfo.annotations.push({ type: 'environment', description: env.testEnv });
    await attachTestData(testInfo, 'test-data', data);
    await use(data);
  },

  registeredUser: async ({ registrationPage, productsPage }, use, testInfo) => {
    const user = TestDataFactory.createUser();
    testInfo.annotations.push({ type: 'environment', description: env.testEnv });
    await attachTestData(testInfo, 'registered-user', user);
    await test.step('Precondition: register a new user and open Products', async () => {
      await registrationPage.waitForDisplayed();
      await registrationPage.registerSuccessfully(user);
      await registrationPage.shopNow();
      await productsPage.waitForDisplayed();
    });
    await use(user);
  },
});

export { expect };
