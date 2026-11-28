import { USERS } from '@data/users';
import { expect, test } from '@fixtures';

/**
 * Checkout requires a login. These journeys use the REAL login form (not the
 * loggedInAs fixture), because they test what happens around the session.
 */
test.describe('Checkout access', { tag: '@journey' }, () => {
  test.beforeEach(async ({ shopping, cartPage }) => {
    await shopping.openShop();
    await shopping.addAnyInStockProduct();
    await cartPage.open();
  });

  test(
    'anonymous shopper is sent to login and comes back to checkout',
    { tag: ['@E2E-01', '@market'] },
    async ({ checkout, checkoutPage }) => {
      await checkout.startFromCart();
      await checkout.loginWhenAsked('standard');
      await expect(checkoutPage.placeOrderButton).toBeVisible();
    },
  );

  test(
    'a locked user cannot get to checkout, the cart stays intact',
    { tag: '@E2E-02' },
    async ({ checkout, loginPage, page, ctx }) => {
      await test.step('try to check out as a locked user', async () => {
        await checkout.startFromCart();
        await loginPage.login(USERS.locked.username, USERS.locked.password);
      });

      await test.step('stays on login with the "locked" error, the cart is intact', async () => {
        await expect(loginPage.error).toHaveText(ctx.texts.login.locked);
        await expect(page).toHaveURL(/\/login\?redirect=/);
        await expect(loginPage.header.cartCount).toHaveText('1');
      });
    },
  );

  test(
    'logging out during checkout returns to login; logging in again resumes with the cart',
    { tag: '@E2E-03' },
    async ({ checkout, checkoutPage, page }) => {
      await test.step('reach checkout as the standard user', async () => {
        await checkout.startFromCart();
        await checkout.loginWhenAsked('standard');
      });

      await test.step('log out: back to login, the cart is kept', async () => {
        await checkoutPage.header.logout();
        await expect(page).toHaveURL(/\/login\?redirect=.*checkout/);
        await expect(checkoutPage.header.cartCount).toHaveText('1');
      });

      await test.step('log in as another user and buy', async () => {
        await checkout.loginWhenAsked('admin');
        const order = await checkout.placeOrder();

        expect(order.orderNumber).not.toBe('');
      });
    },
  );
});
