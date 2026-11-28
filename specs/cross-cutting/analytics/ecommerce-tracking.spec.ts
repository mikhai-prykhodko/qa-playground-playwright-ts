import { ADDRESSES } from '@data/addresses';
import { expect, test } from '@fixtures';
import { type EcommerceEntry, ecommerceEvents, eventNames, recordDataLayer } from '@utils/analytics';
import { round2 } from '@utils/money';

/**
 * Analytics: the app pushes GA4 ecommerce events to window.dataLayer.
 * Expected values (ids, prices, currency) are read from the live page, never hardcoded.
 */
test.describe('Ecommerce tracking (dataLayer)', { tag: '@market' }, () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
  });

  test(
    'view_item_list lists exactly the products shown, in the market currency',
    { tag: '@ANA-01' },
    async ({ shopPage, page, ctx }) => {
      const [event] = await ecommerceEvents(page, 'view_item_list');

      await test.step(`view_item_list was pushed, in ${ctx.data.currency}`, async () => {
        expect(event, 'view_item_list was pushed').toBeTruthy();
        expect(event.ecommerce.currency).toBe(ctx.data.currency);
      });

      await test.step('its items are exactly the products shown, in order', async () => {
        expect(event.ecommerce.items.map((i) => i.item_id)).toEqual(await shopPage.productIds());
      });
    },
  );

  test(
    'opening a product sends select_item and view_item with the card price',
    { tag: '@ANA-02' },
    async ({ shopPage, page }) => {
      const [id] = await shopPage.productIds();
      const card = await shopPage.card(id).read();

      await shopPage.card(id).open();

      await expect.poll(async () => (await ecommerceEvents(page, 'view_item')).length).toBe(1);

      for (const name of ['select_item', 'view_item']) {
        await test.step(`${name}: ${id} with the card name and price`, async () => {
          const [e] = await ecommerceEvents(page, name);

          expect(e.ecommerce.items[0]).toMatchObject({
            item_id: id,
            item_name: card.name,
            price: card.price,
            quantity: 1,
          });
        });
      }
    },
  );

  test(
    'add_to_cart carries quantity, value and variant',
    { tag: '@ANA-03' },
    async ({ shopPage, productPage, page, ctx }) => {
      const [id] = await shopPage.productIdsWithOptions();

      test.skip(!id, `No product with options in ${ctx.market}`);
      await shopPage.card(id).chooseOptionsLink.click();
      const price = await productPage.priceAmount();
      const chosen = await productPage.chooseAvailableOptions();

      await test.step('add 2 with the chosen options', async () => {
        await productPage.quantity.set(2);
        await productPage.addButton.click();
        await expect.poll(async () => (await ecommerceEvents(page, 'add_to_cart')).length).toBe(1);
      });

      const [event] = await ecommerceEvents(page, 'add_to_cart');

      await test.step('add_to_cart: value = 2 × price, in the market currency', async () => {
        expect(event.ecommerce).toMatchObject({ currency: ctx.data.currency, value: round2(price * 2) });
        expect(event.ecommerce.items[0]).toMatchObject({ item_id: id, price, quantity: 2 });
      });

      await test.step('the variant is "size / colour"', async () => {
        expect(event.ecommerce.items[0].item_variant).toBe([chosen.size, chosen.color].filter(Boolean).join(' / '));
      });
    },
  );

  test('removing from the cart sends remove_from_cart', { tag: '@ANA-04' }, async ({ shopPage, cartPage, page }) => {
    const [id] = await shopPage.directlyAddableProductIds();

    await test.step(`add ${id}, then remove it in the cart`, async () => {
      await shopPage.addToCart(id);
      await cartPage.open();
      await cartPage.line(id).removeButton.click();
    });

    await test.step(`remove_from_cart names ${id}, quantity 1`, async () => {
      const [event] = await ecommerceEvents(page, 'remove_from_cart');

      expect(event.ecommerce.items[0]).toMatchObject({ item_id: id, quantity: 1 });
    });
  });

  test.describe('purchase', () => {
    test.use({ loggedInAs: 'standard' });

    test(
      'purchase matches the order: id, total, shipping and tax',
      { tag: '@ANA-05' },
      async ({ shopPage, cartPage, checkoutPage, page, ctx }) => {
        const [id] = await shopPage.directlyAddableProductIds();

        const { total, shipping, vat } = await test.step('note the cart amounts', async () => {
          await shopPage.addToCart(id);
          await cartPage.open();

          return {
            total: await cartPage.amount('total'),
            shipping: await cartPage.amount('shipping'),
            vat: await cartPage.amount('vat'),
          };
        });

        const orderNumber = await test.step('check out and place the order', async () => {
          await cartPage.checkoutButton.click();
          await checkoutPage.placeOrder(ADDRESSES[ctx.market], ctx.data.payments[0]);

          return (await checkoutPage.orderNumber.textContent())?.trim();
        });

        await test.step(`purchase matches order ${orderNumber}: total, shipping, tax, payment`, async () => {
          const [purchase] = await ecommerceEvents(page, 'purchase');

          expect(purchase.ecommerce).toMatchObject({
            transaction_id: orderNumber,
            currency: ctx.data.currency,
            value: total,
            shipping,
            tax: vat,
            payment_type: ctx.data.payments[0],
          });
        });

        await test.step('begin_checkout was sent exactly once', async () => {
          expect((await eventNames(page)).filter((e) => e === 'begin_checkout')).toHaveLength(1);
        });
      },
    );
  });

  test('every page view is tracked exactly once', { tag: '@ANA-06' }, async ({ shopPage, page }) => {
    const before = (await eventNames(page)).filter((e) => e === 'page_view').length;

    await test.step('navigate home and back to the shop', async () => {
      await shopPage.header.navLink('home').click();
      await shopPage.header.navLink('shop').click();
      await shopPage.waitForProducts();
    });

    await test.step('exactly two more page_view events', async () => {
      expect((await eventNames(page)).filter((e) => e === 'page_view')).toHaveLength(before + 2);
    });
  });
});

test.describe('Ecommerce funnel', { tag: ['@journey', '@market'] }, () => {
  test.use({ loggedInAs: 'standard' });

  let recorder: { events: Record<string, unknown>[] };

  test.beforeEach(async ({ page, shopping }) => {
    // capture events as they are pushed — a full page load (e.g. cartPage.open()) resets dataLayer.
    // Must be installed before the first navigation.
    recorder = await recordDataLayer(page);
    await shopping.openShop();
  });

  test(
    'a purchase produces the full funnel, in order, with consistent values',
    { tag: '@ANA-07' },
    async ({ shopPage, cartPage, checkout, page, ctx }) => {
      const [id] = await shopPage.directlyAddableProductIds();
      const { price } = await shopPage.card(id).read();

      await test.step('view the product, then go back (select_item, view_item)', async () => {
        await shopPage.card(id).open();
        await expect(page.getByTestId('product-page')).toBeVisible(); // view_item fires once the product has loaded
        await page.goBack();
        await shopPage.waitForProducts();
      });

      const total = await test.step('add it and view the cart (add_to_cart, view_cart)', async () => {
        await shopPage.addToCart(id);
        await cartPage.open();

        return cartPage.amount('total');
      });

      const order = await test.step('check out and buy (begin_checkout, purchase)', async () => {
        await checkout.startFromCart();

        return checkout.placeOrder();
      });

      const funnel = [
        'view_item_list',
        'select_item',
        'view_item',
        'add_to_cart',
        'view_cart',
        'begin_checkout',
        'purchase',
      ];

      await expect.poll(() => recorder.events.some((e) => e.event === 'purchase')).toBe(true);
      const recorded = (name: string) => recorder.events.filter((e) => e.event === name) as unknown as EcommerceEntry[];

      await test.step('every funnel event was sent, in funnel order', async () => {
        const names = recorder.events.map((e) => e.event as string).filter((e) => funnel.includes(e));
        // first occurrence of each
        const firstIndex = funnel.map((step) => names.indexOf(step));

        expect(
          firstIndex.every((i) => i >= 0),
          `all funnel steps present: ${names.join(' → ')}`,
        ).toBe(true);
        expect(firstIndex).toEqual([...firstIndex].sort((a, b) => a - b));
      });

      await test.step(`the same product, price and ${ctx.data.currency} all the way down`, async () => {
        for (const step of funnel.slice(1)) {
          const [event] = recorded(step);

          expect(event.ecommerce.currency, step).toBe(ctx.data.currency);
          expect(
            event.ecommerce.items.map((i) => i.item_id),
            step,
          ).toContain(id);
          expect(event.ecommerce.items.find((i) => i.item_id === id)?.price, step).toBe(price);
        }
      });

      await test.step(`purchase carries order ${order.orderNumber} and the cart total`, async () => {
        const [purchase] = recorded('purchase');

        expect(purchase.ecommerce).toMatchObject({ transaction_id: order.orderNumber, value: total });
      });
    },
  );
});
