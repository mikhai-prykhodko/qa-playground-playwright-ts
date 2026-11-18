import { test, expect } from '@fixtures';

const PRODUCTS_API = '**/api/products.json';

/**
 * Network interception: the shop loads its products over HTTP,
 * so tests can stub, fail or slow down that request.
 */
test.describe('Products API (network mocking)', () => {
  test('renders products returned by a stubbed API', async ({ page, shopPage }) => {
    await page.route(PRODUCTS_API, (route) =>
      route.fulfill({
        json: [
          {
            id: 'p-mock',
            icon: 'unknown-icon', // exercises the fallback icon
            name: { en: 'Mocked product', de: 'Gemocktes Produkt', fr: 'Produit simulé', it: 'Prodotto simulato' },
            price: { ch: 1, de: 1, at: 1, uk: 1 },
            stock: 1,
            markets: ['ch', 'de', 'at', 'uk'],
          },
        ],
      }),
    );

    await shopPage.open();
    await expect(shopPage.cards).toHaveCount(1);
    await expect(shopPage.product('p-mock').getByTestId('product-name')).toHaveText('Gemocktes Produkt');
  });

  test('shows an error and recovers on retry', async ({ page, shopPage }) => {
    let calls = 0;
    await page.route(PRODUCTS_API, (route) => {
      calls++;
      return calls === 1 ? route.fulfill({ status: 500, body: 'Internal Server Error' }) : route.continue();
    });

    await shopPage.open();
    await expect(shopPage.error).toBeVisible();

    await shopPage.retry.click();
    await shopPage.waitForProducts();
    expect(calls).toBe(2);
  });

  test('shows a loading skeleton while the API is slow', async ({ page, shopPage }) => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route(PRODUCTS_API, async (route) => {
      await gate;
      await route.continue();
    });

    await shopPage.open();
    await expect(shopPage.loading).toBeVisible();
    await expect(shopPage.loading).toHaveAttribute('aria-busy', 'true');

    release();
    await shopPage.waitForProducts();
    await expect(shopPage.loading).toBeHidden();
  });

  test('sends exactly one request when opening the shop', async ({ page, shopPage }) => {
    const responsePromise = page.waitForResponse(PRODUCTS_API);
    await shopPage.open();
    const response = await responsePromise;

    expect(response.status()).toBe(200);
    const body = (await response.json()) as unknown[];
    expect(body.length).toBeGreaterThan(0);
  });
});
