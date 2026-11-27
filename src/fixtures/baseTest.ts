import { test as base, expect } from '@mobilewright/test';
import {
  CartPage,
  CheckoutPage,
  OrderConfirmationPage,
  ProductsPage,
  RegistrationPage,
} from '../pages';
import type { OrderScenarioData } from '../types/testData.types';
import { env } from '../utils/env';
import { createLogger } from '../utils/logger';
import { TestDataFactory } from '../utils/testDataManager';

const log = createLogger('fixtures');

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
};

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
    log.info(`Generated test data for "${testInfo.title}" (env: ${env.testEnv})`, data);
    await testInfo.attach('test-data.json', {
      body: JSON.stringify(data, null, 2),
      contentType: 'application/json',
    });
    await use(data);
  },
});

export { expect };
