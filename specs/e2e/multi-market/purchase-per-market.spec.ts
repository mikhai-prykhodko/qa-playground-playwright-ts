import { expect, test } from '@fixtures';
import type { AddedProduct } from '@flows/ShoppingFlow';
import { round2, roundToStep } from '@utils/money';

/**
 * The same purchase in every market (runs once per market project). Everything that is
 * market-specific must line up: currency, totals, rounding, payment methods, order number.
 */
test.describe('Purchase in every market', { tag: ['@journey', '@critical', '@market'] }, () => {
  test.use({ loggedInAs: 'standard' });

  let simple: AddedProduct;
  let configured: AddedProduct | null;

  test.beforeEach(async ({ shopping }) => {
    // a basket with one simple product and, if the market has one, a product with options
    await shopping.openShop();
    simple = await shopping.addAnyInStockProduct();
    configured = await shopping.addProductWithOptions();
  });

  test(
    'a full purchase follows the market rules',
    { tag: '@E2E-09' },
    async ({ cartPage, checkoutPage, checkout, ctx }) => {
      const expectedSubtotal = round2(simple.price + (configured?.price ?? 0));

      await test.step('cart: subtotal, shipping and rounded total follow the market rules', async () => {
        await cartPage.open();
        await expect(cartPage.lines).toHaveCount(configured ? 2 : 1);
        await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(expectedSubtotal));
        const shipping = expectedSubtotal >= ctx.data.freeShippingFrom ? 0 : ctx.data.shippingFee;

        await expect(cartPage.shipping).toHaveAttribute('data-amount', String(shipping));
        await expect(cartPage.total).toHaveAttribute(
          'data-amount',
          String(roundToStep(expectedSubtotal + shipping, ctx.data.roundingStep)),
        );
      });

      const cartTotal = await cartPage.amount('total');

      await test.step('checkout: the market payment methods and the same total', async () => {
        await checkout.startFromCart();
        expect(await checkoutPage.paymentMethods()).toEqual(ctx.data.payments);
        await expect(checkoutPage.total).toHaveText(cartPage.money(cartTotal));
      });

      await test.step('order: market-prefixed number, cart emptied', async () => {
        const order = await checkout.placeOrder();

        expect(order.orderNumber).toMatch(new RegExp(`^ORD-${ctx.market.toUpperCase()}-\\d{6}$`));
        await expect(checkoutPage.header.cartCount).toHaveText('0');
      });
    },
  );
});
