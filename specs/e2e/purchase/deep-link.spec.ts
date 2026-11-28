import type { BrowserContext, Page } from '@playwright/test';

import { CookieBanner } from '@components/CookieBanner';
import { ADDRESSES } from '@data/addresses';
import { USERS } from '@data/users';
import { expect, test } from '@fixtures';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { LoginPage } from '@pages/LoginPage';
import { ProductPage } from '@pages/ProductPage';

/**
 * Someone shares a product link (chat, newsletter, social media). The recipient opens it
 * in a completely fresh browser — no history, no cart, no session — and buys.
 */
test.describe('Shared product links', { tag: ['@journey', '@market'] }, () => {
  let shared: { id: string; name: string; price: number; link: string };
  let recipientContext: BrowserContext;
  let recipient: Page;

  test.beforeEach(async ({ shopping, shopPage, browser, ctx }) => {
    // the sender picks a product in the live shop (not always the first one)
    await shopping.openShop();
    const ids = await shopPage.inStockProductIds();
    const id = ids[ids.length - 1];
    const { name, price } = await shopPage.card(id).read();

    shared = { id, name, price, link: `${ctx.market}/${ctx.lang}/shop/${id}` };

    // the recipient: a brand-new browser context, nothing shared with the sender
    recipientContext = await browser.newContext();
    await recipientContext.addInitScript((key) => localStorage.setItem(key, 'all'), CookieBanner.STORAGE_KEY);
    recipient = await recipientContext.newPage();
  });

  test.afterEach(async () => {
    await recipientContext.close();
  });

  test(
    'a shared link opens the product in a fresh browser and leads to a purchase',
    { tag: '@E2E-10' },
    async ({ ctx }) => {
      const productPage = new ProductPage(recipient, ctx);
      const cartPage = new CartPage(recipient, ctx);
      const checkoutPage = new CheckoutPage(recipient, ctx);

      await test.step('open the shared link directly', async () => {
        await recipient.goto(shared.link);
        await expect(productPage.title).toHaveText(shared.name);
        await expect(productPage.price).toHaveAttribute('data-amount', String(shared.price));
        await expect(productPage.header.cartCount).toHaveText('0');
      });

      await test.step('add it to the cart', async () => {
        await productPage.chooseAvailableOptions();
        await productPage.addButton.click();
        await expect(productPage.header.cartCount).toHaveText('1');
      });

      await test.step('check out as a registered customer', async () => {
        await cartPage.open();
        await cartPage.checkoutButton.click();
        await new LoginPage(recipient, ctx).login(USERS.standard.username, USERS.standard.password);
        await expect(recipient).toHaveURL(/\/checkout$/);
        await checkoutPage.placeOrder(ADDRESSES[ctx.market], ctx.data.payments[0]);
        await expect(checkoutPage.confirmation).toContainText(ctx.texts.checkout.success);
      });
    },
  );
});
