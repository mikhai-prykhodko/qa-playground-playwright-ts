import { expect, test } from '@fixtures';
import type { AddedProduct } from '@flows/ShoppingFlow';
import { round2, roundToStep } from '@utils/money';

/**
 * A shopper below the free-shipping threshold keeps adding until shipping is free.
 * The hint, shipping line and total must follow every step.
 */
test.describe('Free shipping threshold', { tag: ['@journey', '@market'] }, () => {
  let product: AddedProduct;

  test.beforeEach(async ({ shopping, cartPage, ctx }) => {
    // start with one product that is cheaper than the free-shipping threshold
    await shopping.openShop();
    product = await shopping.addCheapestProductBelow(ctx.data.freeShippingFrom);
    await cartPage.open();
  });

  test('raising the quantity until shipping becomes free, and back', { tag: '@E2E-05' }, async ({ cartPage, ctx }) => {
    const { freeShippingFrom, shippingFee, roundingStep } = ctx.data;
    const line = cartPage.line(product.id);

    await test.step('below the threshold: fee charged, hint shown', async () => {
      await expect(cartPage.shipping).toHaveAttribute('data-amount', String(shippingFee));
      await expect(cartPage.freeShippingHint).toContainText(cartPage.money(freeShippingFrom));
    });

    await test.step('add one more at a time until the threshold is reached', async () => {
      let qty = 1;
      while (round2(product.price * qty) < freeShippingFrom && qty < 99) {
        await line.stepper.increaseButton.click();
        qty++;
        await expect(line.stepper.input).toHaveValue(String(qty));
        const subtotal = round2(product.price * qty);

        await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(subtotal));
        const fee = subtotal >= freeShippingFrom ? 0 : shippingFee;

        await expect(cartPage.total).toHaveAttribute('data-amount', String(roundToStep(subtotal + fee, roundingStep)));
      }
    });

    await test.step('at the threshold: shipping free, hint gone', async () => {
      await expect(cartPage.shipping).toHaveText(ctx.texts.cart.free);
      await expect(cartPage.freeShippingHint).toBeHidden();
    });

    await test.step('one less: back below the threshold, fee returns', async () => {
      await line.stepper.decreaseButton.click();
      await expect(cartPage.shipping).toHaveAttribute('data-amount', String(shippingFee));
      await expect(cartPage.freeShippingHint).toBeVisible();
    });
  });
});
