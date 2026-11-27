import { expect, test } from '../fixtures/baseTest';
import { escapeRegExp, formatPrice } from '../utils/format';
import { createLogger } from '../utils/logger';
import { TestData } from '../utils/testDataManager';

const log = createLogger('placeOrder.spec');

test.describe('QA Shop - place order', () => {
  test('registered user can buy a product and sees an order confirmation with order ID', {
    tag: ['@e2e', '@smoke', '@sanity', '@checkout'],
  }, async ({ registrationPage, productsPage, cartPage, checkoutPage, orderConfirmationPage, orderData }) => {
    const { user, product, delivery } = orderData;
    const expected = TestData.all().expected;
    const price = formatPrice(product.price, expected.currencySymbol);

    await test.step('Fill and submit the registration form', async () => {
      await registrationPage.waitForDisplayed();
      await registrationPage.fillForm(user);
      await registrationPage.submit();

      await expect(registrationPage.welcomeMessage).toContainText(
        `Welcome ${user.fullName}! (${user.gender}, ${user.country})`,
      );
      await expect(registrationPage.welcomeMessage).toContainText(`Interests: ${user.interests.join(', ')}`);
    });

    await test.step('Open the product catalogue', async () => {
      await registrationPage.shopNow();
      await productsPage.waitForDisplayed();
      await expect(productsPage.greetingMessage).toHaveText(`Hi ${user.fullName}, happy shopping!`);
    });

    await test.step(`Add "${product.name}" to the cart`, async () => {
      await productsPage.addToCart(product.name);
      await productsPage.expectCartCount(1);
    });

    await test.step('Verify the cart', async () => {
      await productsPage.openCart();
      await cartPage.waitForDisplayed();
      await expect(cartPage.itemName(product.name)).toHaveText(product.name);
      await expect(cartPage.itemQuantity(product.name)).toHaveText('1');
      await expect(cartPage.itemLineTotal(product.name)).toHaveText(price);
      await expect(cartPage.cartTotal).toHaveText(`Total: ${price}`);
    });

    await test.step('Checkout with delivery details', async () => {
      await cartPage.proceedToCheckout();
      await checkoutPage.waitForDisplayed();
      await expect(checkoutPage.orderSummary).toContainText(`${product.name}  x1  —  ${price}`);
      await expect(checkoutPage.grandTotal).toHaveText(`Grand Total: ${price}`);

      await checkoutPage.fillDeliveryDetails(delivery);
      await checkoutPage.placeOrder();
    });

    await test.step('Verify order confirmation with order ID', async () => {
      await orderConfirmationPage.waitForDisplayed();
      await expect(orderConfirmationPage.title).toHaveText(expected.orderSuccessTitle);
      await expect(orderConfirmationPage.orderId).toHaveText(new RegExp(expected.confirmationIdPattern));
      await expect(orderConfirmationPage.itemsOrdered).toHaveText(new RegExp(`${escapeRegExp(product.name)}\\s+x1$`));
      await expect(orderConfirmationPage.amountPaid).toHaveText(`Amount Paid: ${price}`);

      const orderId = await orderConfirmationPage.getOrderId();
      test.info().annotations.push({ type: 'orderId', description: orderId });
      log.info(`Order placed successfully. Order ID: ${orderId}`);
    });
  });
});
