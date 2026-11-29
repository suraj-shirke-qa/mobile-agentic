import { attachTestData, expect, markKnownDefect, test } from '../fixtures/baseTest';
import { Tag } from '../fixtures/tags';
import type { CartPage, CheckoutPage, ProductsPage } from '../pages';
import type { CartItem } from '../types/testData.types';
import { expectTextToStay, expectToStayHidden } from '../utils/assertions';
import { cartTotal, escapeRegExp, formatPrice, lineTotal } from '../utils/format';
import { TestData, TestDataFactory } from '../utils/testDataManager';

const { expected } = TestData.all();
const price = (amount: number) => formatPrice(amount, expected.currencySymbol);
const totalOf = (items: CartItem[]) => cartTotal(items.map((i) => ({ price: i.product.price, quantity: i.quantity })));

/** From the Products page: add the items, verify the cart total, and open Checkout. */
async function goToCheckoutWith(
  items: CartItem[],
  pages: { productsPage: ProductsPage; cartPage: CartPage; checkoutPage: CheckoutPage },
): Promise<void> {
  const { productsPage, cartPage, checkoutPage } = pages;
  await test.step(`Add ${items.map((i) => `${i.product.name} x${i.quantity}`).join(', ')} and open checkout`, async () => {
    for (const { product, quantity } of items) {
      await productsPage.addToCart(product.name, quantity);
    }
    await productsPage.openCart();
    await cartPage.waitForDisplayed();
    await expect(cartPage.cartTotal).toHaveText(`Total: ${price(totalOf(items))}`);
    await cartPage.proceedToCheckout();
    await checkoutPage.waitForDisplayed();
  });
}

test.describe('Checkout', () => {
  test('places an order for several products and shows every item and the total on the confirmation', {
    tag: [Tag.smoke, Tag.e2e, Tag.checkout, Tag.order],
  }, async ({ registeredUser: _user, registrationPage, productsPage, cartPage, checkoutPage, orderConfirmationPage }) => {
    const items = TestDataFactory.createCartItems();
    const delivery = TestDataFactory.createDeliveryDetails();
    const total = price(totalOf(items));
    await attachTestData(test.info(), 'order', { items, delivery });

    await goToCheckoutWith(items, { productsPage, cartPage, checkoutPage });

    await test.step('Order summary lists every product with quantity and line total', async () => {
      for (const { product, quantity } of items) {
        await expect(checkoutPage.orderSummary).toContainText(
          `${product.name}  x${quantity}  —  ${price(lineTotal(product.price, quantity))}`,
        );
      }
      await expect(checkoutPage.grandTotal).toHaveText(`Grand Total: ${total}`);
    });

    await test.step('Place the order', async () => {
      await checkoutPage.fillDeliveryDetails(delivery);
      await checkoutPage.placeOrder();
      await orderConfirmationPage.waitForDisplayed();
    });

    await test.step('Confirmation shows order ID, every product and the amount paid', async () => {
      await expect(orderConfirmationPage.title).toHaveText(expected.orderSuccessTitle);
      await expect(orderConfirmationPage.orderId).toHaveText(new RegExp(expected.confirmationIdPattern));
      for (const { product, quantity } of items) {
        await expect(orderConfirmationPage.itemsOrdered).toContainText(`${product.name}  x${quantity}`);
      }
      await expect(orderConfirmationPage.amountPaid).toHaveText(`Amount Paid: ${total}`);
      test.info().annotations.push({ type: 'orderId', description: await orderConfirmationPage.getOrderId() });
    });

    await test.step('The cart is empty after the order', async () => {
      await orderConfirmationPage.backToHome();
      await registrationPage.waitForDisplayed();
      await registrationPage.shopNow();
      await productsPage.waitForDisplayed();
      await expectToStayHidden(productsPage.cartCount, 'the cart badge');
      await productsPage.openCart();
      await cartPage.waitForDisplayed();
      await expect(cartPage.emptyCartMessage).toContainText(expected.emptyCartMessage);
    });
  });

  test('requires a delivery address', {
    tag: [Tag.sanity, Tag.e2e, Tag.checkout, Tag.validation],
  }, async ({ registeredUser: _user, productsPage, cartPage, checkoutPage, orderConfirmationPage }) => {
    const items: CartItem[] = [{ product: TestDataFactory.pickProduct(), quantity: 1 }];
    const delivery = TestDataFactory.createDeliveryDetails();
    await attachTestData(test.info(), 'order', { items, delivery: { ...delivery, address: '' } });

    await goToCheckoutWith(items, { productsPage, cartPage, checkoutPage });
    await checkoutPage.fillDeliveryDetails({ ...delivery, address: '' });
    await checkoutPage.placeOrder();

    await expect(checkoutPage.fieldError(expected.validation.addressRequired)).toBeVisible();
    await expectToStayHidden(orderConfirmationPage.title, 'the order confirmation');
  });

  test('does not change the total for an invalid coupon and charges the full price', {
    tag: [Tag.sanity, Tag.e2e, Tag.checkout, Tag.coupon],
  }, async ({ registeredUser: _user, productsPage, cartPage, checkoutPage, orderConfirmationPage }) => {
    const product = TestDataFactory.pickProduct();
    const coupon = TestDataFactory.invalidCoupon();
    const delivery = TestDataFactory.createDeliveryDetails();
    const fullPrice = price(product.price);
    await attachTestData(test.info(), 'order', { product, coupon, delivery });

    await goToCheckoutWith([{ product, quantity: 1 }], { productsPage, cartPage, checkoutPage });

    await test.step(`Apply invalid coupon "${coupon}"`, async () => {
      await checkoutPage.applyCoupon(coupon);
      // The rejection itself is a Toast (not in the accessibility tree); the observable effect is no discount.
      await expectTextToStay(checkoutPage.grandTotal, `Grand Total: ${fullPrice}`, 'the grand total');
    });

    await test.step('Order is charged the full price', async () => {
      await checkoutPage.fillDeliveryDetails(delivery);
      await checkoutPage.placeOrder();
      await orderConfirmationPage.waitForDisplayed();
      await expect(orderConfirmationPage.itemsOrdered).toHaveText(new RegExp(`${escapeRegExp(product.name)}\\s+x1$`));
      await expect(orderConfirmationPage.amountPaid).toHaveText(`Amount Paid: ${fullPrice}`);
    });
  });

  test('requires a city', {
    tag: [Tag.e2e, Tag.knownDefect, Tag.checkout, Tag.validation],
  }, async ({ registeredUser: _user, productsPage, cartPage, checkoutPage, orderConfirmationPage }) => {
    markKnownDefect('City is not validated: an order can be placed with an empty city');
    const items: CartItem[] = [{ product: TestDataFactory.pickProduct(), quantity: 1 }];
    const delivery = { ...TestDataFactory.createDeliveryDetails(), city: '' };
    await attachTestData(test.info(), 'order', { items, delivery });

    await goToCheckoutWith(items, { productsPage, cartPage, checkoutPage });
    await checkoutPage.fillDeliveryDetails(delivery);
    await checkoutPage.placeOrder();

    await expectToStayHidden(orderConfirmationPage.title, 'the order confirmation');
  });
});
