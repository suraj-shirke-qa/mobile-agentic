import type { Locator } from 'mobilewright';
import type { DeliveryDetails, PaymentMethod } from '../types/testData.types';
import { BasePage } from './BasePage';

/** Checkout screen: order summary, delivery details, payment and coupon. */
export class CheckoutPage extends BasePage {
  protected readonly pageIdentifier = this.byId('tv_checkout_title');

  private readonly summary = this.byId('tv_order_summary');
  private readonly addressInput = this.byId('et_address');
  private readonly cityInput = this.byId('et_city');
  private readonly paymentDropdown = this.byId('spinner_payment');
  private readonly total = this.byId('tv_grand_total');
  private readonly placeOrderButton = this.byId('btn_place_order');

  /** e.g. "👟 Running Shoes  x1  —  $59.50" */
  get orderSummary(): Locator {
    return this.summary;
  }

  /** e.g. "Grand Total: $59.50" */
  get grandTotal(): Locator {
    return this.total;
  }

  async enterAddress(address: string): Promise<void> {
    await this.type(this.addressInput, address, 'Address');
  }

  async enterCity(city: string): Promise<void> {
    await this.type(this.cityInput, city, 'City');
  }

  async selectPaymentMethod(method: PaymentMethod): Promise<void> {
    await this.selectDropdownOption(this.paymentDropdown, method, 'Payment Method');
  }

  async fillDeliveryDetails(delivery: DeliveryDetails): Promise<void> {
    this.log.info(`Delivering to ${delivery.address}, ${delivery.city} via ${delivery.paymentMethod}`);
    await this.enterAddress(delivery.address);
    await this.enterCity(delivery.city);
    await this.hideKeyboard();
    await this.selectPaymentMethod(delivery.paymentMethod);
  }

  async placeOrder(): Promise<void> {
    await this.placeOrderButton.tap();
  }
}
