import type { Locator } from 'mobilewright';
import { BasePage } from './BasePage';

/** "My Cart" screen. */
export class CartPage extends BasePage {
  protected readonly pageIdentifier = this.byId('tv_cart_title');

  private readonly total = this.byId('tv_cart_total');
  private readonly checkoutButton = this.byId('btn_checkout');

  private cartItem(productName: string): Locator {
    return this.screen.getByLabel(`cart_item_${productName}`);
  }

  itemName(productName: string): Locator {
    return this.cartItem(productName).getByTestId('tv_cart_item_name');
  }

  itemQuantity(productName: string): Locator {
    return this.cartItem(productName).getByTestId('tv_qty_value');
  }

  itemLineTotal(productName: string): Locator {
    return this.cartItem(productName).getByTestId('tv_cart_line_total');
  }

  /** e.g. "Total: $59.50" */
  get cartTotal(): Locator {
    return this.total;
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.tap();
  }
}
