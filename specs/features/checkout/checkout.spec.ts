import { ADDRESSES } from '@data/addresses';
import { expect, test } from '@fixtures';

test.describe('Checkout form', () => {
  test.use({ loggedInAs: 'standard' });

  test.beforeEach(async ({ shopping }) => {
    await shopping.openShop();
    await shopping.addAnyInStockProduct();
  });

  test(
    'offers only the payment methods of the market',
    { tag: ['@CHK-01', '@market'] },
    async ({ checkoutPage, ctx }) => {
      await checkoutPage.open();
      expect(await checkoutPage.paymentMethods()).toEqual(ctx.data.payments);
    },
  );

  test('validates the postal code for the market', { tag: ['@CHK-02', '@market'] }, async ({ checkoutPage, ctx }) => {
    const postal = ctx.data.postal.invalid[0];

    await test.step(`order with the invalid postal code "${postal}"`, async () => {
      await checkoutPage.open();
      await checkoutPage.placeOrder({ ...ADDRESSES[ctx.market], postal }, ctx.data.payments[0]);
    });

    await test.step('the postal code error names the market', async () => {
      await expect(checkoutPage.error('postal')).toHaveText(
        ctx.texts.forms.postalError(ctx.texts.marketName[ctx.market]),
      );
    });
  });

  test('all fields are required', { tag: ['@CHK-03', '@market'] }, async ({ checkoutPage, ctx }) => {
    await test.step('submit the empty form', async () => {
      await checkoutPage.open();
      await checkoutPage.fullName.fill('');
      await checkoutPage.placeOrderButton.click();
    });

    await test.step('every field shows "required", no order is placed', async () => {
      for (const field of ['fullName', 'street', 'postal', 'city', 'payment']) {
        await expect(checkoutPage.error(field)).toHaveText(ctx.texts.forms.required);
      }

      await expect(checkoutPage.confirmation).toHaveCount(0);
    });
  });

  test('the confirmation sentence states the order number', { tag: '@CHK-04' }, async ({ checkoutPage, checkout }) => {
    await checkoutPage.open();
    const order = await checkout.placeOrder();

    await test.step(`the confirmation sentence contains ${order.orderNumber}`, async () => {
      // the sentence itself (first paragraph of the confirmation) must contain the number
      await expect(checkoutPage.confirmation.locator('p').first()).toContainText(order.orderNumber);
    });
  });

  test('an empty cart cannot be checked out', { tag: '@CHK-05' }, async ({ cartPage, checkoutPage, page }) => {
    await test.step('empty the cart', async () => {
      await cartPage.open();
      await cartPage.lines.first().getByTestId('line-remove').click();
      await expect(cartPage.empty).toBeVisible();
    });

    await test.step('opening checkout directly redirects to the cart', async () => {
      await page.goto(checkoutPage.url());
      await expect(page).toHaveURL(/\/cart$/);
    });
  });
});
