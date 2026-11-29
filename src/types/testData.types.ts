/** Shape of src/data/testData.json. Keep in sync when the JSON changes. */
export interface TestDataFile {
  app: {
    name: string;
    android: { packageName: string };
  };
  registration: {
    firstNames: string[];
    lastNames: string[];
    email: { prefix: string; domains: string[] };
    phone: { length: number; allowedFirstDigits: string[] };
    countries: string[];
    genders: Gender[];
    interests: Interest[];
    interestsToSelect: { min: number; max: number };
  };
  products: Product[];
  delivery: {
    streets: string[];
    areas: string[];
    cities: string[];
    paymentMethods: PaymentMethod[];
  };
  cart: {
    distinctProducts: { min: number; max: number };
    quantityPerProduct: { min: number; max: number };
  };
  negative: {
    invalidEmails: InvalidInput[];
    invalidPhones: InvalidInput[];
    invalidCouponPrefix: string;
  };
  expected: {
    currencySymbol: string;
    orderSuccessTitle: string;
    confirmationIdPattern: string;
    genderNotSpecified: string;
    emptyCartMessage: string;
    /** Case-insensitive pattern for titles of error pages (e.g. in the events WebView). */
    errorPagePattern: string;
    validation: {
      nameRequired: string;
      invalidEmail: string;
      addressRequired: string;
    };
    cancelOrderDialog: {
      title: string;
      /** {orderId} is replaced with the confirmation ID. */
      message: string;
    };
  };
}

export type Gender = 'Male' | 'Female';
export type Interest = 'Electronics' | 'Fashion' | 'Books' | 'Sports';
export type PaymentMethod = 'Cash on Delivery' | 'Credit Card' | 'UPI' | 'Net Banking';

/**
 * A value the app must reject. `knownDefect` describes an open bug where the app accepts it anyway:
 * the test then runs as an expected failure. Delete `knownDefect` once the bug is fixed.
 */
export interface InvalidInput {
  value: string;
  knownDefect?: string;
}

export interface Product {
  name: string;
  price: number;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  gender: Gender;
  interests: Interest[];
}

/** What the registration form is filled with; omitted/empty fields are left untouched (for negative tests). */
export interface RegistrationForm {
  fullName?: string;
  email?: string;
  phone?: string;
  country?: string;
  gender?: Gender;
  interests?: Interest[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DeliveryDetails {
  address: string;
  city: string;
  paymentMethod: PaymentMethod;
}

/** Everything a single "place order" scenario needs, generated fresh for every test run. */
export interface OrderScenarioData {
  runId: string;
  user: UserProfile;
  product: Product;
  delivery: DeliveryDetails;
}
