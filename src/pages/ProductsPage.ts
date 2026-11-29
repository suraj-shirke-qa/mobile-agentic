import type { Locator } from 'mobilewright';
import { expect } from '@mobilewright/test';
import { BasePage } from './BasePage';

/** Product catalogue reached via "SHOP NOW". */
export class ProductsPage extends BasePage {
  protected readonly pageIdentifier = this.byId('tv_products_title');

  private readonly greeting = this.byId('tv_products_greeting');
  private readonly cartIcon = this.byId('layout_cart_icon');
  private readonly cartBadge = this.byId('tv_cart_badge');

  /** Product card in the list (not the "Deal of the Day" carousel, which uses a featured_ label). */
  private productCard(productName: string): Locator {
    return this.screen.getByLabel(`product_${productName}`);
  }

  get greetingMessage(): Locator {
    return this.greeting;
  }

  get cartCount(): Locator {
    return this.cartBadge;
  }

  async addToCart(productName: string, quantity = 1): Promise<void> {
    this.log.info(`Adding "${productName}" x${quantity} to cart`);
    const addButton = this.productCard(productName).getByTestId('btn_add_to_cart');
    await this.scrollUntilVisible(addButton);
    for (let i = 0; i < quantity; i++) {
      await addButton.tap();
    }
  }

  async expectCartCount(count: number): Promise<void> {
    await expect(this.cartBadge, `Cart badge should show ${count}`).toHaveText(String(count));
  }

  async openCart(): Promise<void> {
    await this.cartIcon.tap();
  }
}
