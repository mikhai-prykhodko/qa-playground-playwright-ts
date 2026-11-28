import { LOW_STOCK_THRESHOLD } from '@data/markets';
import { expect, test } from '@fixtures';

/**
 * Product detail page: nested blocks (gallery, option groups, tabs, specs table,
 * reviews with replies, related products). Products are discovered from the shop first.
 */
test.describe('Product page', () => {
  test.beforeEach(async ({ shopPage }) => {
    await shopPage.open();
    await shopPage.waitForProducts();
  });

  test(
    'requires options to be chosen before adding to the cart',
    { tag: ['@PDP-01', '@market'] },
    async ({ shopPage, productPage, ctx }) => {
      const [id] = await shopPage.productIdsWithOptions();

      test.skip(!id, `No product with options in ${ctx.market}`);
      await shopPage.card(id).chooseOptionsLink.click();

      await test.step('adding without options shows an error, nothing is added', async () => {
        await productPage.addButton.click();
        await expect(productPage.variantError).toBeVisible();
        await expect(productPage.header.cartCount).toHaveText('0');
      });

      const chosen = await productPage.chooseAvailableOptions();

      await test.step('with options chosen the product is added', async () => {
        await productPage.addButton.click();
        await expect(productPage.variantError).toBeHidden();
        await expect(productPage.header.cartCount).toHaveText('1');
      });

      await test.step('the mini-cart line shows the chosen variant', async () => {
        await productPage.header.miniCart.open();

        if (chosen.size) await expect(productPage.header.miniCart.line(id).variant).toContainText(chosen.size);
      });
    },
  );

  test('unavailable options cannot be selected', { tag: '@PDP-02' }, async ({ shopPage, productPage }) => {
    // find a product with an unavailable option by visiting products with options
    for (const id of await shopPage.productIdsWithOptions()) {
      await productPage.openProduct(id);
      for (const group of [productPage.sizes, productPage.colors]) {
        if (!(await group.root.count())) continue;

        const [unavailable] = await group.values('unavailable');

        if (!unavailable) continue;

        await test.step(`option "${unavailable}" of ${id} is disabled`, async () => {
          // Playwright treats aria-disabled as disabled: a normal click() would wait forever
          await expect(group.option(unavailable)).toBeDisabled();
        });

        await test.step('a forced click does not select it', async () => {
          // eslint-disable-next-line playwright/no-force-option -- a forced click must still not select it
          await group.option(unavailable).click({ force: true });
          await expect(group.option(unavailable)).toHaveAttribute('aria-checked', 'false');
        });

        return;
      }
    }
    test.skip(true, 'No product currently has an unavailable option');
  });

  test(
    'quantity cannot exceed the stock of a low-stock product',
    { tag: '@PDP-03' },
    async ({ shopPage, productPage }) => {
      const ids = await shopPage.inStockProductIds();

      let lowId = '';
      for (const id of ids)
        if ((await shopPage.card(id).stockStatus()) === 'low') {
          lowId = id;
          break;
        }
      test.skip(!lowId, 'No low-stock product right now');

      const stock = await test.step(`open low-stock product ${lowId}`, async () => {
        await productPage.openProduct(lowId);
        const left = Number(((await productPage.stock.textContent()) ?? '').replace(/\D/g, ''));

        expect(left).toBeLessThanOrEqual(LOW_STOCK_THRESHOLD);

        return left;
      });

      await test.step(`asking for ${stock + 10} is capped at the ${stock} in stock`, async () => {
        await productPage.quantity.set(stock + 10);
        await expect(productPage.quantity.input).toHaveValue(String(stock));
        await expect(productPage.quantity.increaseButton).toBeDisabled();
      });
    },
  );

  test('tabs follow the ARIA keyboard pattern', { tag: '@PDP-04' }, async ({ shopPage, productPage, page }) => {
    await productPage.openProduct((await shopPage.productIds())[0]);
    await expect(productPage.panel('description')).toBeVisible();

    await test.step('ArrowRight moves focus and selection to the next tab', async () => {
      await productPage.tab('description').focus();
      await page.keyboard.press('ArrowRight');
      await expect(productPage.tab('specs')).toBeFocused();
      await expect(productPage.tab('specs')).toHaveAttribute('aria-selected', 'true');
      await expect(productPage.panel('specs')).toBeVisible();
      await expect(productPage.panel('description')).toBeHidden(); // still attached, just hidden
    });

    await test.step('End selects the last tab', async () => {
      await page.keyboard.press('End');
      await expect(productPage.tab('reviews')).toHaveAttribute('aria-selected', 'true');
    });

    await test.step('ArrowRight on the last tab wraps around to the first', async () => {
      await page.keyboard.press('ArrowRight');
      await expect(productPage.tab('description')).toHaveAttribute('aria-selected', 'true');
    });
  });

  test(
    'specs table: every row has a translated label and a value',
    { tag: ['@PDP-05', '@market'] },
    async ({ shopPage, productPage }) => {
      await productPage.openProduct((await shopPage.productIds())[0]);
      await productPage.openTab('specs');

      const rows = productPage.specsTable.getByRole('row');

      expect(await rows.count()).toBeGreaterThan(0);
      for (const label of await rows.getByRole('rowheader').allTextContents()) {
        expect(label, 'no raw translation key').not.toMatch(/^spec\./);
        await expect(productPage.spec(label)).not.toBeEmpty(); // value found by its label, not by position
      }
    },
  );

  test(
    'reviews: count matches the tab, replies are nested inside their review',
    { tag: '@PDP-06' },
    async ({ shopPage, productPage }) => {
      // discover a product that has reviews (rating-count > 0 on its card)
      let id = '';
      for (const pid of await shopPage.productIds()) {
        const count = await shopPage
          .card(pid)
          .root.getByTestId('rating-count')
          .textContent()
          .catch(() => null);

        if (count && Number(count.replace(/\D/g, '')) > 0) {
          id = pid;
          break;
        }
      }
      test.skip(!id, 'No reviewed product right now');

      await productPage.openProduct(id);
      await productPage.openTab('reviews');
      const announced = Number(((await productPage.tab('reviews').textContent()) ?? '').replace(/\D/g, ''));

      await test.step(`the tab announces ${announced} reviews, the list has as many`, async () => {
        await expect(productPage.topLevelReviews).toHaveCount(announced);
      });

      await test.step('all review cards = reviews + the replies nested inside them', async () => {
        // replies are only reachable through their parent review
        let replies = 0;
        for (let i = 0; i < announced; i++) replies += await productPage.review(i).replies.count();
        await expect(productPage.reviewList.getByTestId('review-card')).toHaveCount(announced + replies);
      });
    },
  );

  test('"Helpful" toggles a vote on that review only', { tag: '@PDP-07' }, async ({ shopPage, productPage }) => {
    for (const pid of await shopPage.productIds()) {
      await productPage.openProduct(pid);

      if (!(await productPage.reviewList.count())) continue;

      await productPage.openTab('reviews');

      const first = productPage.review(0);
      const before = await first.helpfulCount();

      await test.step(`vote: pressed, ${before} → ${before + 1}`, async () => {
        await first.helpfulButton.click();
        await expect(first.helpfulButton).toHaveAttribute('aria-pressed', 'true');
        expect(await first.helpfulCount()).toBe(before + 1);
      });

      await test.step(`vote again: back to ${before}`, async () => {
        await first.helpfulButton.click();
        expect(await first.helpfulCount()).toBe(before);
      });

      return;
    }
    test.skip(true, 'No reviewed product right now');
  });

  test(
    'related products link to other products',
    { tag: ['@PDP-08', '@market'] },
    async ({ shopPage, productPage, page }) => {
      const [id] = await shopPage.productIds();

      await productPage.openProduct(id);
      test.skip(!(await productPage.related.count()), 'No related products shown');

      await test.step('the product does not recommend itself', async () => {
        const relatedIds = await productPage.relatedCards.evaluateAll((cs) =>
          cs.map((c) => c.getAttribute('data-product-id')),
        );

        expect(relatedIds).not.toContain(id);
      });

      const target = productPage.relatedCard(0);
      const { id: targetId, name } = await target.read();

      await test.step(`the first related card opens ${targetId}`, async () => {
        await target.open();
        await expect(page).toHaveURL(new RegExp(`/shop/${targetId}$`));
        await expect(productPage.title).toHaveText(name);
      });
    },
  );

  test('gallery thumbnails switch the main image', { tag: '@PDP-09' }, async ({ shopPage, productPage }) => {
    await productPage.openProduct((await shopPage.productIds())[0]);
    const thumbs = await productPage.galleryThumbs.count();

    for (let i = thumbs - 1; i >= 0; i--) {
      await test.step(`thumbnail ${i + 1} of ${thumbs} becomes the main image`, async () => {
        await productPage.galleryThumbs.nth(i).click();
        await expect(productPage.galleryMain).toHaveAttribute('data-image', String(i));
        await expect(productPage.galleryThumbs.nth(i)).toHaveAttribute('aria-current', 'true');
      });
    }
  });

  test(
    'an unknown product shows a not-found state, not a crash',
    { tag: ['@PDP-10', '@market'] },
    async ({ productPage }) => {
      await productPage.openProduct(`p-does-not-exist-${Date.now()}`);
      await expect(productPage.notFound).toBeVisible();
      await expect(productPage.root).toHaveCount(0);
    },
  );
});
