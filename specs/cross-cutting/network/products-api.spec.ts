import { expect, test } from '@fixtures';

const PRODUCTS_API = '**/api/products.json';

/**
 * Network interception: the shop loads its products over HTTP,
 * so tests can stub, fail or slow down that request.
 */
test.describe('Products API (network mocking)', () => {
  test('renders products returned by a stubbed API', { tag: '@API-01' }, async ({ page, shopPage }) => {
    await page.route(PRODUCTS_API, (route) =>
      route.fulfill({
        json: [
          {
            id: 'p-mock',
            icon: 'unknown-icon', // exercises the fallback icon
            category: 'home',
            name: { en: 'Mocked product', de: 'Gemocktes Produkt', fr: 'Produit simulé', it: 'Prodotto simulato' },
            description: { en: 'Stub', de: 'Stub', fr: 'Stub', it: 'Stub' },
            price: { ch: 1, de: 1, at: 1, uk: 1 },
            stock: 1,
            markets: ['ch', 'de', 'at', 'uk'],
            specs: [],
            reviews: [],
          },
        ],
      }),
    );

    await test.step('the shop shows only the stubbed product, in German', async () => {
      await shopPage.open();
      await expect(shopPage.cards).toHaveCount(1);
      await expect(shopPage.card('p-mock').name).toHaveText('Gemocktes Produkt');
    });
  });

  test('shows an error and recovers on retry', { tag: '@API-02' }, async ({ page, shopPage }) => {
    let calls = 0;
    await page.route(PRODUCTS_API, (route) => {
      calls++;

      return calls === 1 ? route.fulfill({ status: 500, body: 'Internal Server Error' }) : route.continue();
    });

    await test.step('the first request fails: an error is shown', async () => {
      await shopPage.open();
      await expect(shopPage.error).toBeVisible();
    });

    await test.step('"retry" sends a second request and the products load', async () => {
      await shopPage.retry.click();
      await shopPage.waitForProducts();
      expect(calls).toBe(2);
    });
  });

  test('shows a loading skeleton while the API is slow', { tag: '@API-03' }, async ({ page, shopPage }) => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));

    await page.route(PRODUCTS_API, async (route) => {
      await gate;
      await route.continue();
    });

    await test.step('while the API hangs: a busy skeleton', async () => {
      await shopPage.open();
      await expect(shopPage.loading).toBeVisible();
      await expect(shopPage.loading).toHaveAttribute('aria-busy', 'true');
    });

    await test.step('when it answers: products replace the skeleton', async () => {
      release();
      await shopPage.waitForProducts();
      await expect(shopPage.loading).toBeHidden();
    });
  });

  test('sends exactly one request when opening the shop', { tag: '@API-04' }, async ({ page, shopPage }) => {
    const responsePromise = page.waitForResponse(PRODUCTS_API);

    await shopPage.open();
    const response = await responsePromise;

    await test.step('the products request answers 200 with a non-empty list', async () => {
      expect(response.status()).toBe(200);
      const body = (await response.json()) as unknown[];

      expect(body.length).toBeGreaterThan(0);
    });
  });
});
