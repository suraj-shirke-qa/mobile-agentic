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
  private readonly couponInput = this.byId('et_coupon');
  private readonly applyCouponButton = this.byId('btn_apply_coupon');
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

  async fillDeliveryDetails(delivery: Partial<DeliveryDetails>): Promise<void> {
    this.log.info(`Delivering to ${delivery.address || '(no address)'}, ${delivery.city || '(no city)'} via ${delivery.paymentMethod ?? 'default payment'}`);
    if (delivery.address) await this.enterAddress(delivery.address);
    if (delivery.city) await this.enterCity(delivery.city);
    await this.hideKeyboard();
    if (delivery.paymentMethod) await this.selectPaymentMethod(delivery.paymentMethod);
  }

  async applyCoupon(code: string): Promise<void> {
    this.log.info(`Applying coupon "${code}"`);
    await this.type(this.couponInput, code, 'Coupon Code');
    await this.hideKeyboard();
    await this.applyCouponButton.tap();
  }

  async placeOrder(): Promise<void> {
    await this.placeOrderButton.tap();
  }
}
