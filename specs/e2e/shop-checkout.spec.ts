import { test, expect } from '@fixtures';
import { ADDRESSES } from '@data/addresses';
import { USERS } from '@data/users';
import { round2, vatOf } from '@utils/money';

test.describe('Shop assortment', { tag: '@market' }, () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
  });

  test('shows only the products sold in this market', async ({ shopPage, ctx }) => {
    expect((await shopPage.productIds()).sort()).toEqual([...ctx.data.products.visible].sort());
    for (const hidden of ctx.data.products.hidden) {
      await expect(shopPage.product(hidden)).toHaveCount(0);
    }
  });

  test('prices are shown in the market currency and locale', async ({ shopPage, ctx }) => {
    for (const [id, price] of Object.entries(ctx.data.prices)) {
      const priceEl = shopPage.product(id).getByTestId('product-price');
      await expect(priceEl).toHaveAttribute('data-currency', ctx.data.currency);
      await expect(priceEl).toHaveAttribute('data-amount', String(price));
      const text = ((await priceEl.textContent()) ?? '').replace(/[  ]/g, ' ').replace(/’/g, "'");
      expect(text).toBe(shopPage.money(price));
    }
  });

  test('out-of-stock products cannot be added', async ({ shopPage, ctx }) => {
    test.skip(ctx.data.products.outOfStock.length === 0, `No out-of-stock products in ${ctx.market}`);
    for (const id of ctx.data.products.outOfStock) {
      const button = shopPage.product(id).getByTestId('add-to-cart');
      await expect(button).toBeDisabled();
      await expect(button).toHaveText(ctx.texts.shop.outOfStock);
    }
  });
});

test.describe('Cart calculations', { tag: '@market' }, () => {
  test('charges shipping below the free-shipping threshold', async ({ shopPage, cartPage, ctx }) => {
    const price = ctx.data.prices['p-bottle'];
    await shopPage.open();
    await shopPage.waitForProducts();
    await shopPage.addToCart('p-bottle');
    await expect(shopPage.header.cartCount).toHaveText('1');

    await cartPage.open();
    await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(price));
    await expect(cartPage.vat).toHaveAttribute('data-amount', String(vatOf(price, ctx.data.vatRate)));
    await expect(cartPage.shipping).toHaveAttribute('data-amount', String(ctx.data.shippingFee));
    await expect(cartPage.total).toHaveAttribute('data-amount', String(round2(price + ctx.data.shippingFee)));
    await expect(cartPage.freeShippingHint).toBeVisible();
  });

  test('shipping becomes free once the threshold is reached', async ({ shopPage, cartPage, ctx }) => {
    const price = ctx.data.prices['p-bottle'];
    const qty = Math.ceil(ctx.data.freeShippingFrom / price);
    await shopPage.open();
    await shopPage.waitForProducts();
    await shopPage.addToCart('p-bottle');

    await cartPage.open();
    await cartPage.setQuantity('p-bottle', qty);

    await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(round2(price * qty)));
    await expect(cartPage.shipping).toHaveText(ctx.texts.cart.free);
    await expect(cartPage.total).toHaveAttribute('data-amount', String(round2(price * qty)));
  });

  test('carts are isolated per market', async ({ shopPage, cartPage, page, ctx }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
    await shopPage.addToCart('p-backpack');
    await expect(shopPage.header.cartCount).toHaveText('1');

    const otherMarket = ctx.market === 'uk' ? 'ch' : 'uk';
    await shopPage.header.switchMarket(otherMarket);
    await expect(page).toHaveURL(new RegExp(`/${otherMarket}/`));
    await expect(shopPage.header.cartCount).toHaveText('0');

    await cartPage.open();
    await expect(cartPage.items).toHaveCount(1);
  });
});

test.describe('Checkout', () => {
  test('anonymous user is sent to login and back to checkout', { tag: '@market' }, async ({ shopPage, cartPage, loginPage, page }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
    await shopPage.addToCart('p-knife');
    await cartPage.open();
    await cartPage.checkoutButton.click();

    await expect(page).toHaveURL(/\/login\?redirect=/);
    await loginPage.login(USERS.standard.username, USERS.standard.password);
    await expect(page).toHaveURL(/\/checkout$/);
  });

  test.describe('as a logged-in user', () => {
    test.use({ loggedInAs: 'standard' });

    test('offers only the payment methods of the market', { tag: '@market' }, async ({ shopPage, checkoutPage, ctx }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart('p-bottle');
      await checkoutPage.open();

      expect(await checkoutPage.paymentMethods()).toEqual(ctx.data.payments);
    });

    test('validates the postal code for the market', { tag: '@market' }, async ({ shopPage, checkoutPage, ctx }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart('p-bottle');
      await checkoutPage.open();

      await checkoutPage.placeOrder({ ...ADDRESSES[ctx.market], postal: ctx.data.postal.invalid[0] }, ctx.data.payments[0]);
      await expect(checkoutPage.error('postal')).toHaveText(ctx.texts.forms.postalError(ctx.data.name));
    });

    test('places an order end-to-end', { tag: ['@smoke', '@market'] }, async ({ shopPage, cartPage, checkoutPage, ctx }) => {
      await shopPage.open();
      await shopPage.waitForProducts();
      await shopPage.addToCart('p-backpack');
      await shopPage.addToCart('p-bottle', 2);
      await expect(shopPage.header.cartCount).toHaveText('3');

      await cartPage.open();
      const expectedSubtotal = round2(ctx.data.prices['p-backpack'] + 2 * ctx.data.prices['p-bottle']);
      await expect(cartPage.subtotal).toHaveAttribute('data-amount', String(expectedSubtotal));
      await cartPage.checkoutButton.click();

      // The last payment method is market-specific (invoice / paypal…).
      await checkoutPage.placeOrder(ADDRESSES[ctx.market], ctx.data.payments.at(-1)!);

      await expect(checkoutPage.confirmation).toContainText(ctx.texts.checkout.success);
      await expect(checkoutPage.orderNumber).toHaveText(new RegExp(`^ORD-${ctx.market.toUpperCase()}-\\d{6}$`));
      await expect(checkoutPage.header.cartCount).toHaveText('0');
    });
  });
});
