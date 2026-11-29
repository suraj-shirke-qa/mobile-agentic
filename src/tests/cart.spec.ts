import { attachTestData, expect, test } from '../fixtures/baseTest';
import { Tag } from '../fixtures/tags';
import { cartTotal, formatPrice, lineTotal } from '../utils/format';
import { TestData, TestDataFactory } from '../utils/testDataManager';

const { expected } = TestData.all();
const price = (amount: number) => formatPrice(amount, expected.currencySymbol);

test.describe('Cart', { tag: [Tag.sanity, Tag.e2e, Tag.cart] }, () => {
  test('keeps quantities, line totals and the cart total correct while items are added, changed and removed', async ({
    registeredUser: _user,
    productsPage,
    cartPage,
  }) => {
    const [first, second] = TestDataFactory.pickProducts(2);
    // Mutable model of the cart that every UI check is compared against.
    const cart = new Map([
      [first.name, { price: first.price, quantity: 2 }],
      [second.name, { price: second.price, quantity: 1 }],
    ]);
    await attachTestData(test.info(), 'cart-products', { first, second });

    const expectCartMatchesModel = async () => {
      for (const [name, line] of cart) {
        await expect(cartPage.itemQuantity(name), `${name} quantity`).toHaveText(String(line.quantity));
        await expect(cartPage.itemLineTotal(name), `${name} line total`).toHaveText(price(lineTotal(line.price, line.quantity)));
      }
      await expect(cartPage.cartTotal).toHaveText(`Total: ${price(cartTotal([...cart.values()]))}`);
    };

    await test.step(`Add "${first.name}" twice and "${second.name}" once`, async () => {
      await productsPage.addToCart(first.name, 2);
      await productsPage.addToCart(second.name, 1);
      // Adding the same product again increases its quantity instead of adding a new line.
      await productsPage.expectCartCount(3);
    });

    await test.step('Cart shows each product with correct quantity and totals', async () => {
      await productsPage.openCart();
      await cartPage.waitForDisplayed();
      await expect(cartPage.itemName(first.name)).toHaveText(first.name);
      await expect(cartPage.itemName(second.name)).toHaveText(second.name);
      await expectCartMatchesModel();
    });

    await test.step(`"+" on "${second.name}" increases its quantity and totals`, async () => {
      await cartPage.increaseQuantity(second.name);
      cart.get(second.name)!.quantity = 2;
      await expectCartMatchesModel();
    });

    await test.step(`"−" on "${first.name}" decreases its quantity and totals`, async () => {
      await cartPage.decreaseQuantity(first.name);
      cart.get(first.name)!.quantity = 1;
      await expectCartMatchesModel();
    });

    await test.step(`"−" at quantity 1 removes "${first.name}" from the cart`, async () => {
      await cartPage.decreaseQuantity(first.name);
      cart.delete(first.name);
      await expect(cartPage.item(first.name)).toBeHidden();
      await expectCartMatchesModel();
    });

    await test.step('Removing the last product empties the cart and disables checkout', async () => {
      await cartPage.decreaseQuantity(second.name);
      await cartPage.decreaseQuantity(second.name);
      await expect(cartPage.item(second.name)).toBeHidden();
      await expect(cartPage.emptyCartMessage).toContainText(expected.emptyCartMessage);
      await expect(cartPage.cartTotal).toHaveText(`Total: ${price(0)}`);
      await expect(cartPage.checkoutButton).toBeDisabled();
    });
  });
});
