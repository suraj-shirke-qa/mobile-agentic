import type { Locator } from 'mobilewright';
import { BasePage } from './BasePage';

/** "My Cart" screen. */
export class CartPage extends BasePage {
  protected readonly pageIdentifier = this.byId('tv_cart_title');

  private readonly total = this.byId('tv_cart_total');
  private readonly checkout = this.byId('btn_checkout');
  private readonly emptyMessage = this.byId('tv_empty_cart');
  private readonly backButton = this.byId('btn_cart_back');

  /** The cart row of a product; hidden once the product is removed. */
  item(productName: string): Locator {
    return this.screen.getByLabel(`cart_item_${productName}`);
  }

  itemName(productName: string): Locator {
    return this.item(productName).getByTestId('tv_cart_item_name');
  }

  itemQuantity(productName: string): Locator {
    return this.item(productName).getByTestId('tv_qty_value');
  }

  itemLineTotal(productName: string): Locator {
    return this.item(productName).getByTestId('tv_cart_line_total');
  }

  /** e.g. "Total: $59.50" */
  get cartTotal(): Locator {
    return this.total;
  }

  /** e.g. "🛒 Your cart is empty.\nGo add something you like!" */
  get emptyCartMessage(): Locator {
    return this.emptyMessage;
  }

  get checkoutButton(): Locator {
    return this.checkout;
  }

  async increaseQuantity(productName: string): Promise<void> {
    this.log.debug(`+1 ${productName}`);
    await this.item(productName).getByTestId('btn_qty_plus').tap();
  }

  /** At quantity 1 this removes the product from the cart. */
  async decreaseQuantity(productName: string): Promise<void> {
    this.log.debug(`-1 ${productName}`);
    await this.item(productName).getByTestId('btn_qty_minus').tap();
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkout.tap();
  }

  async goBack(): Promise<void> {
    await this.backButton.tap();
  }
}
