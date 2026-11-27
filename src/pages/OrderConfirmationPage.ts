import type { Locator } from 'mobilewright';
import { BasePage } from './BasePage';

/** "Order Placed Successfully!" screen. */
export class OrderConfirmationPage extends BasePage {
  protected readonly pageIdentifier = this.byId('tv_confirmation_title');

  private readonly confirmationId = this.byId('tv_confirmation_id');
  private readonly orderedItems = this.byId('tv_ordered_items');
  private readonly paidTotal = this.byId('tv_paid_total');
  private readonly backHomeButton = this.byId('btn_back_home');

  get title(): Locator {
    return this.pageIdentifier;
  }

  get orderId(): Locator {
    return this.confirmationId;
  }

  /** e.g. "👟 Running Shoes  x1" */
  get itemsOrdered(): Locator {
    return this.orderedItems;
  }

  /** e.g. "Amount Paid: $59.50" */
  get amountPaid(): Locator {
    return this.paidTotal;
  }

  async getOrderId(): Promise<string> {
    return (await this.confirmationId.getText()).trim();
  }

  async backToHome(): Promise<void> {
    await this.backHomeButton.tap();
  }
}
