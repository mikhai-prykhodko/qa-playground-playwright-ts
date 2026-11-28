import { expect, test } from '@fixtures';

/**
 * Resilience: the products API fails on the first try. The shopper retries and the
 * purchase continues normally — nothing from the failed attempt leaks into the flow.
 */
test.describe('Recovering from a failed catalog load', { tag: '@journey' }, () => {
  test.use({ loggedInAs: 'standard' });

  let apiCalls: number;

  test.beforeEach(async ({ page, shopPage }) => {
    apiCalls = 0;
    await page.route('**/api/products.json', (route) => {
      apiCalls++;

      return apiCalls === 1 ? route.fulfill({ status: 503, body: 'Service Unavailable' }) : route.continue();
    });
    await shopPage.open();
  });

  test(
    'shopper retries after an error and still buys',
    { tag: '@E2E-12' },
    async ({ shopPage, shopping, cartPage, checkout }) => {
      await test.step('the shop shows an error with a retry button', async () => {
        await expect(shopPage.error).toBeVisible();
        await expect(shopPage.grid).toHaveCount(0);
      });

      await test.step('retry loads the catalog', async () => {
        await shopPage.retry.click();
        await shopPage.waitForProducts();
        expect(apiCalls).toBe(2);
      });

      await test.step('the purchase works as usual', async () => {
        await shopping.addAnyInStockProduct();
        await cartPage.open();
        await checkout.startFromCart();
        const order = await checkout.placeOrder();

        expect(order.orderNumber).not.toBe('');
      });
    },
  );
});
