import { expect, test } from '@fixtures';
import { normalizeSpaces, roundToStep } from '@utils/money';

/**
 * No catalog knowledge in these tests: every test first DISCOVERS what the live shop
 * offers (ids, stock, prices) and then checks it against the market's business rules.
 */

test.describe('Shop catalog', { tag: '@market' }, () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
  });

  test('every product opens its own detail page', { tag: '@SHOP-11' }, async ({ shopPage, productPage, page }) => {
    const ids = await shopPage.productIds();

    expect(ids.length, 'the shop should list products').toBeGreaterThan(0);

    for (const id of ids) {
      await test.step(`${id}: the card opens a page with the same name and price`, async () => {
        const card = await shopPage.card(id).read();

        await shopPage.card(id).open();

        await expect(page).toHaveURL(new RegExp(`/shop/${id}$`));
        await expect(productPage.notFound).toHaveCount(0);
        await expect(productPage.title).toHaveText(card.name);
        await expect(productPage.price).toHaveAttribute('data-amount', String(card.price));

        await page.goBack();
        await shopPage.waitForProducts();
      });
    }
  });

  test(
    'the shop shows exactly what the catalog API offers for this market',
    { tag: '@SHOP-12' },
    async ({ request, shopPage, ctx }) => {
      // Read (never modify) the live data the page is built from — with Playwright's HTTP client,
      // not the browser: a reload may answer from cache (304, no body), e.g. in Firefox.
      const expected =
        await test.step(`read the products offered in ${ctx.market.toUpperCase()} from the API`, async () => {
          const response = await request.get('api/products.json');

          expect(response.ok()).toBe(true);
          const catalog = (await response.json()) as { id: string; markets: string[]; price: Record<string, number> }[];

          return catalog
            .filter((p) => p.markets.includes(ctx.market) && p.price[ctx.market] !== undefined)
            .map((p) => p.id);
        });

      await test.step(`the shop lists exactly those ${expected.length} products`, async () => {
        expect((await shopPage.productIds()).sort()).toEqual(expected.sort());
      });
    },
  );

  test('sold-out products cannot be added to the cart', { tag: '@SHOP-13' }, async ({ shopPage, ctx }) => {
    const soldOut = await shopPage.outOfStockProductIds();

    test.skip(soldOut.length === 0, `Nothing is sold out in ${ctx.market} right now`);

    for (const id of soldOut) {
      await test.step(`${id}: the add button is disabled and says "sold out"`, async () => {
        await expect(shopPage.card(id).addButton).toBeDisabled();
        await expect(shopPage.card(id).addButton).toHaveText(ctx.texts.shop.outOfStock);
      });
    }
  });

  test('sale prices follow the market rounding rule', { tag: '@SHOP-14' }, async ({ shopPage, ctx }) => {
    const onSale = await shopPage.saleProductIds();

    test.skip(onSale.length === 0, `No sale in ${ctx.market} right now`);

    for (const id of onSale) {
      await test.step(`${id}: sale price = regular − discount, rounded`, async () => {
        const card = shopPage.card(id);
        const regular = Number(await card.regularPrice.getAttribute('data-amount'));
        const percent = Number(((await card.badge('sale').textContent()) ?? '').replace(/\D/g, ''));
        const expected = roundToStep((regular * (100 - percent)) / 100, ctx.data.roundingStep);

        expect(await card.priceAmount(), `${id}: ${regular} − ${percent}%`).toBe(expected);
      });
    }
  });

  test('prices are formatted in the market currency and locale', { tag: '@SHOP-15' }, async ({ shopPage, ctx }) => {
    const [id] = await shopPage.productIds();
    const card = shopPage.card(id);

    await test.step(`the price is in ${ctx.data.currency}`, async () => {
      await expect(card.price).toHaveAttribute('data-currency', ctx.data.currency);
    });

    await test.step(`the price is formatted for ${ctx.locale}`, async () => {
      expect(normalizeSpaces((await card.price.textContent()) ?? '')).toBe(shopPage.money(await card.priceAmount()));
    });
  });
});
