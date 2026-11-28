import { expect, test } from '@fixtures';
import { round2, roundToStep, vatOf } from '@utils/money';

/** Cart summary maths: VAT included in prices, shipping threshold, market rounding. */
test.describe('Cart calculations', { tag: '@market' }, () => {
  test.beforeEach(async ({ shopping }) => {
    await shopping.openShop();
  });

  test(
    'charges shipping below the free-shipping threshold',
    { tag: '@CART-01' },
    async ({ shopping, shopPage, cartPage, ctx }) => {
      const { id, price } = await shopping.addCheapestProductBelow(ctx.data.freeShippingFrom);

      await test.step('the header counts 1 item', async () => {
        await expect(shopPage.header.cartCount).toHaveText('1');
      });

      await test.step('the cart shows the line, subtotal and the included VAT', async () => {
        await cartPage.open();
        await expect(cartPage.line(id).root).toBeVisible();
        await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(price));
        await expect(cartPage.vat).toHaveAttribute('data-amount', String(vatOf(price, ctx.data.vatRate)));
      });

      await test.step('shipping is charged, the total is rounded for the market', async () => {
        await expect(cartPage.shipping).toHaveAttribute('data-amount', String(ctx.data.shippingFee));
        await expect(cartPage.total).toHaveAttribute(
          'data-amount',
          String(roundToStep(price + ctx.data.shippingFee, ctx.data.roundingStep)),
        );
        await expect(cartPage.freeShippingHint).toBeVisible();
      });
    },
  );

  test('shipping is free at or above the threshold', { tag: '@CART-02' }, async ({ shopping, cartPage, ctx }) => {
    const { id, price } = await shopping.addAnyInStockProduct();
    const qty = Math.min(99, Math.ceil(ctx.data.freeShippingFrom / price));

    await test.step(`raise the quantity to ${qty} to reach the threshold`, async () => {
      await cartPage.open();
      await cartPage.line(id).stepper.set(qty);
      await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(round2(price * qty)));
    });

    await test.step('shipping is free, the total is the subtotal', async () => {
      await expect(cartPage.shipping).toHaveText(ctx.texts.cart.free);
      await expect(cartPage.total).toHaveAttribute(
        'data-amount',
        String(roundToStep(price * qty, ctx.data.roundingStep)),
      );
    });
  });

  test('carts are isolated per market', { tag: '@CART-03' }, async ({ shopping, shopPage, cartPage, page, ctx }) => {
    const otherMarket = ctx.market === 'uk' ? 'ch' : 'uk';

    await test.step(`add a product in ${ctx.market.toUpperCase()}`, async () => {
      await shopping.addAnyInStockProduct();
      await expect(shopPage.header.cartCount).toHaveText('1');
    });

    await test.step(`the ${otherMarket.toUpperCase()} cart is empty`, async () => {
      await shopPage.header.switchMarket(otherMarket);
      await expect(page).toHaveURL(new RegExp(`/${otherMarket}/`));
      await expect(shopPage.header.cartCount).toHaveText('0');
    });

    await test.step(`back in ${ctx.market.toUpperCase()}, the product is still there`, async () => {
      await cartPage.open();
      await expect(cartPage.lines).toHaveCount(1);
    });
  });
});

/**
 * Boundary value: free shipping must start EXACTLY at the threshold (>=, not >).
 * The live catalog has no prices that add up to the threshold exactly, so this is one of the
 * few places where the test controls the data: the products API is mocked with one product
 * priced at half the threshold. (Missing before — the bug hunt's free-shipping-boundary escaped.)
 */
test.describe('Free-shipping boundary (controlled data)', { tag: '@market' }, () => {
  test.beforeEach(async ({ page, ctx }) => {
    const half = ctx.data.freeShippingFrom / 2;

    await page.route('**/api/products.json', (route) =>
      route.fulfill({
        json: [
          {
            id: 'p-boundary',
            icon: 'gift',
            category: 'home',
            name: { en: 'Boundary item', de: 'Grenzwert-Artikel', fr: 'Article limite', it: 'Articolo limite' },
            description: { en: 'Test', de: 'Test', fr: 'Test', it: 'Test' },
            price: { [ctx.market]: half },
            stock: 10,
            markets: [ctx.market],
            specs: [],
            reviews: [],
          },
        ],
      }),
    );
  });

  test(
    'shipping is charged one item below and free exactly at the threshold',
    { tag: '@CART-04' },
    async ({ shopPage, cartPage, ctx }) => {
      await test.step('one item (half the threshold): shipping is charged', async () => {
        await shopPage.open();
        await shopPage.waitForProducts();
        await shopPage.addToCart('p-boundary');
        await cartPage.open();
        await expect(cartPage.shipping).toHaveAttribute('data-amount', String(ctx.data.shippingFee));
      });

      await test.step('two items (exactly the threshold): shipping is free', async () => {
        await cartPage.line('p-boundary').stepper.increaseButton.click();
        await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(ctx.data.freeShippingFrom));
        await expect(cartPage.shipping).toHaveText(ctx.texts.cart.free);
      });
    },
  );
});
