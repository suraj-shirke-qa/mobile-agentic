import { attachTestData, expect, markKnownDefect, test } from '../fixtures/baseTest';
import { Tag } from '../fixtures/tags';
import type { CartPage, CheckoutPage, OrderConfirmationPage, ProductsPage } from '../pages';
import type { DeliveryDetails, Product } from '../types/testData.types';
import { expectToStayHidden } from '../utils/assertions';
import { env } from '../utils/env';
import { TestData, TestDataFactory } from '../utils/testDataManager';

const { expected } = TestData.all();

type Pages = {
  productsPage: ProductsPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  orderConfirmationPage: OrderConfirmationPage;
};

/** From the Products page: buy one product and return the confirmation ID. */
async function placeOrder(product: Product, delivery: DeliveryDetails, pages: Pages): Promise<string> {
  const { productsPage, cartPage, checkoutPage, orderConfirmationPage } = pages;
  return test.step(`Place an order for "${product.name}"`, async () => {
    await productsPage.addToCart(product.name);
    await productsPage.openCart();
    await cartPage.waitForDisplayed();
    await cartPage.proceedToCheckout();
    await checkoutPage.waitForDisplayed();
    await checkoutPage.fillDeliveryDetails(delivery);
    await checkoutPage.placeOrder();
    await orderConfirmationPage.waitForDisplayed();
    await expect(orderConfirmationPage.orderId).toHaveText(new RegExp(expected.confirmationIdPattern));
    return orderConfirmationPage.getOrderId();
  });
}

test.describe('Order confirmation', () => {
  test('cancelling asks for confirmation, "keep" keeps the order and "yes" cancels it and clears the cart', {
    tag: [Tag.sanity, Tag.e2e, Tag.order],
  }, async ({ registeredUser: _user, registrationPage, productsPage, cartPage, checkoutPage, orderConfirmationPage }) => {
    const product = TestDataFactory.pickProduct();
    const delivery = TestDataFactory.createDeliveryDetails();
    await attachTestData(test.info(), 'order', { product, delivery });

    const orderId = await placeOrder(product, delivery, { productsPage, cartPage, checkoutPage, orderConfirmationPage });
    test.info().annotations.push({ type: 'orderId', description: orderId });
    const expectedDialog = {
      title: expected.cancelOrderDialog.title,
      message: expected.cancelOrderDialog.message.replace('{orderId}', orderId),
    };

    await test.step('"No, keep order" keeps the order on screen', async () => {
      const dialog = await orderConfirmationPage.cancelOrder({ confirm: false });
      expect(dialog).toEqual(expectedDialog);
      await expect(orderConfirmationPage.title).toHaveText(expected.orderSuccessTitle);
      await expect(orderConfirmationPage.orderId).toHaveText(orderId);
    });

    await test.step('"Yes, cancel" cancels the order and returns to the home form', async () => {
      const dialog = await orderConfirmationPage.cancelOrder({ confirm: true });
      expect(dialog).toEqual(expectedDialog);
      await registrationPage.waitForDisplayed();
      expect(await orderConfirmationPage.isDisplayed(), 'The order confirmation screen should be closed').toBe(false);
    });

    await test.step('The cart is empty after cancelling', async () => {
      await registrationPage.shopNow();
      await productsPage.waitForDisplayed();
      await expectToStayHidden(productsPage.cartCount, 'the cart badge');
      await productsPage.openCart();
      await cartPage.waitForDisplayed();
      await expect(cartPage.emptyCartMessage).toContainText(expected.emptyCartMessage);
    });
  });

  test('loads the "Upcoming QA Events" web page', {
    tag: [Tag.e2e, Tag.knownDefect, Tag.network, Tag.order],
  }, async ({ registeredUser: _user, productsPage, cartPage, checkoutPage, orderConfirmationPage }) => {
    test.skip(env.deviceNetwork === 'off', 'Needs internet on the device; DEVICE_NETWORK=off (CI runs offline so tests do not depend on third-party web content)');
    markKnownDefect('The "Upcoming QA Events" WebView shows "Page Not Found" instead of the events page');
    const product = TestDataFactory.pickProduct();
    const delivery = TestDataFactory.createDeliveryDetails();
    await attachTestData(test.info(), 'order', { product, delivery });

    await placeOrder(product, delivery, { productsPage, cartPage, checkoutPage, orderConfirmationPage });

    const title = await orderConfirmationPage.eventsPageTitle();
    test.info().annotations.push({ type: 'events-page-title', description: title });
    expect(title, 'The events WebView should not show an error page').not.toMatch(new RegExp(expected.errorPagePattern, 'i'));
  });
});
