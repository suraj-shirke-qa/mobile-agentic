import type {
  CartItem,
  DeliveryDetails,
  OrderScenarioData,
  Product,
  TestDataFile,
  UserProfile,
} from '../types/testData.types';
import { dirname, join } from 'node:path';
import { env } from './env';
import { deepMerge, getByPath, jsonFileExists, readJson } from './jsonReader';
import { pickMany, pickOne, randomInt, randomLetter, uniqueId, uniqueNumericId } from './random';

const DEFAULT_TEST_DATA_FILE = 'src/data/testData.json';

/**
 * Read-only access to the static test data in testData.json, with optional
 * environment overrides from testData.<TEST_ENV>.json in the same folder.
 */
export class TestData {
  private static merged?: TestDataFile;

  static get file(): string {
    return env.testDataFile ?? DEFAULT_TEST_DATA_FILE;
  }

  /** e.g. src/data/testData.uat.json - only values that differ from the base file go here. */
  static get environmentFile(): string {
    return join(dirname(TestData.file), `testData.${env.testEnv}.json`);
  }

  static all(): TestDataFile {
    if (!TestData.merged) {
      const base = readJson<TestDataFile>(TestData.file);
      TestData.merged = jsonFileExists(TestData.environmentFile)
        ? deepMerge(base, readJson(TestData.environmentFile))
        : base;
    }
    return TestData.merged;
  }

  /** Dot-path lookup, e.g. TestData.get<string>('app.android.packageName'). */
  static get<T>(path: string): T {
    return getByPath<T>(TestData.all(), path);
  }
}

/**
 * Builds fresh, unique test data from the pools in testData.json.
 * Every call returns new values, so each test run uses data never used before.
 */
export class TestDataFactory {
  static createUser(overrides: Partial<UserProfile> = {}): UserProfile {
    const { registration } = TestData.all();
    const id = uniqueId();

    const firstName = overrides.firstName ?? pickOne(registration.firstNames);
    const lastName = overrides.lastName ?? pickOne(registration.lastNames);
    const domain = pickOne(registration.email.domains);
    const { min, max } = registration.interestsToSelect;
    const interestCount = randomInt(min, Math.min(max, registration.interests.length));

    const user: UserProfile = {
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      email: `${registration.email.prefix}.${firstName}.${lastName}.${id}@${domain}`.toLowerCase(),
      phone:
        pickOne(registration.phone.allowedFirstDigits) +
        uniqueNumericId(registration.phone.length - 1),
      country: pickOne(registration.countries),
      gender: pickOne(registration.genders),
      interests: pickMany(registration.interests, interestCount),
    };
    return { ...user, ...overrides, fullName: overrides.fullName ?? `${firstName} ${lastName}` };
  }

  static createDeliveryDetails(overrides: Partial<DeliveryDetails> = {}): DeliveryDetails {
    const { delivery } = TestData.all();
    const houseNumber = `${randomInt(1, 999)}${randomLetter()}`;
    return {
      address: `${houseNumber}, ${pickOne(delivery.streets)}, ${pickOne(delivery.areas)}`,
      city: pickOne(delivery.cities),
      paymentMethod: pickOne(delivery.paymentMethods),
      ...overrides,
    };
  }

  static pickProduct(name?: string): Product {
    const { products } = TestData.all();
    if (!name) return pickOne(products);
    const product = products.find((p) => p.name === name);
    if (!product) throw new Error(`Product "${name}" is not defined in ${TestData.file}`);
    return product;
  }

  /** `count` different products, in catalogue order. */
  static pickProducts(count: number): Product[] {
    return pickMany(TestData.all().products, count);
  }

  /** Random cart: distinct products with random quantities, within the ranges in testData.json. */
  static createCartItems(): CartItem[] {
    const { cart } = TestData.all();
    const count = randomInt(cart.distinctProducts.min, cart.distinctProducts.max);
    return TestDataFactory.pickProducts(count).map((product) => ({
      product,
      quantity: randomInt(cart.quantityPerProduct.min, cart.quantityPerProduct.max),
    }));
  }

  /** A coupon code that cannot exist, unique per run, e.g. "INVALID-MX3K9A2F1C". */
  static invalidCoupon(): string {
    return `${TestData.all().negative.invalidCouponPrefix}-${uniqueId().toUpperCase()}`;
  }

  static createOrderScenario(
    overrides: { user?: Partial<UserProfile>; delivery?: Partial<DeliveryDetails>; productName?: string } = {},
  ): OrderScenarioData {
    return {
      runId: uniqueId(),
      user: TestDataFactory.createUser(overrides.user),
      product: TestDataFactory.pickProduct(overrides.productName),
      delivery: TestDataFactory.createDeliveryDetails(overrides.delivery),
    };
  }
}
