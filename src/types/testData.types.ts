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
  expected: {
    currencySymbol: string;
    orderSuccessTitle: string;
    confirmationIdPattern: string;
  };
}

export type Gender = 'Male' | 'Female';
export type Interest = 'Electronics' | 'Fashion' | 'Books' | 'Sports';
export type PaymentMethod = 'Cash on Delivery' | 'Credit Card' | 'UPI' | 'Net Banking';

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
