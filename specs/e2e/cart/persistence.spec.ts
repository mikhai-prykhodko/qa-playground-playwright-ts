import { USERS } from '@data/users';
import { expect, test } from '@fixtures';
import { CartPage } from '@pages/CartPage';

/** The cart is kept in the browser (per market) and must survive normal shopper behaviour. */
test.describe('Cart persistence', { tag: '@journey' }, () => {
  test.beforeEach(async ({ shopping }) => {
    await shopping.openShop();
  });

  test(
    'survives a reload, a new tab, and logging in and out',
    { tag: '@E2E-06' },
    async ({ shopping, cartPage, loginPage, context, page, ctx }) => {
      const product = await shopping.addAnyInStockProduct(2);

      await test.step('reload', async () => {
        await page.reload();
        await expect(cartPage.header.cartCount).toHaveText('2');
      });

      await test.step('a second tab sees the same cart', async () => {
        const tab = await context.newPage();
        const cartInTab = new CartPage(tab, ctx);

        await cartInTab.open();
        await expect(cartInTab.line(product.id).stepper.input).toHaveValue('2');
        await tab.close();
      });

      await test.step('log in and out: the cart is not tied to the session', async () => {
        await loginPage.open();
        await loginPage.login(USERS.standard.username, USERS.standard.password);
        await expect(loginPage.header.loggedInUser).toBeVisible();
        await expect(loginPage.header.cartCount).toHaveText('2');

        await loginPage.header.logout();
        await expect(loginPage.header.loginLink).toBeVisible();
        await cartPage.open();
        await expect(cartPage.line(product.id).stepper.input).toHaveValue('2');
      });
    },
  );

  test(
    'a change in one tab shows up in another tab after reload',
    { tag: '@E2E-07' },
    async ({ shopping, context, ctx }) => {
      const tabB = await context.newPage();
      const cartInB = new CartPage(tabB, ctx);

      await test.step('tab B: the cart is empty', async () => {
        await cartInB.open();
        await expect(cartInB.empty).toBeVisible();
      });

      // tab A (the default page, already on the shop) adds a product
      const product = await test.step('tab A: add a product', () => shopping.addAnyInStockProduct());

      await test.step('tab B: after a reload the product is in the cart', async () => {
        await tabB.reload();
        await expect(cartInB.line(product.id).root).toBeVisible();
      });

      await tabB.close();
    },
  );
});
