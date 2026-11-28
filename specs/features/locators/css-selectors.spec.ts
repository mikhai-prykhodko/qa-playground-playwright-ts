import { expect, test } from '@fixtures';

/**
 * CSS selectors — for markup WITHOUT accessible names or test ids (legacy pages,
 * third-party widgets), and for structural queries. Prefer stable attributes
 * (name, type, data-*) over classes; never rely on generated class names.
 */
test.describe('CSS selectors', () => {
  test.beforeEach(async ({ legacyPage }) => {
    await legacyPage.open();
  });

  test('attribute selectors: inputs without labels, by name and type', { tag: '@LOC-01' }, async ({ page }) => {
    await test.step('fill the unlabelled form by name and type', async () => {
      await page.locator('form[name="newsletter"] input[name="email"]').fill('anna@example.com');
      await page.locator('input[type="checkbox"][name="agree"]').check();
      await page.locator('select[name="freq"]').selectOption('monthly');
      await page.locator('input[type="submit"][value="Subscribe"]').click();
    });

    await test.step('the success message right after the form confirms it', async () => {
      await expect(page.locator('form[name="newsletter"] + .msg.msg-ok')).toContainText(
        'anna@example.com will receive the monthly newsletter',
      );
    });
  });

  test('attribute operators: prefix ^=, suffix $=, contains *=', { tag: '@LOC-02' }, async ({ page }) => {
    // the order statuses are styled with classes lbl-delivered, lbl-shipped …
    await test.step('^= prefix: all 6 status labels', async () => {
      await expect(page.locator('span[class^="lbl"]')).toHaveCount(6);
    });

    await test.step('$= suffix: the cancelled one', async () => {
      await expect(page.locator('span[class$="-cancelled"]')).toHaveText('Cancelled');
    });

    await test.step('*= contains: the 3 delivered ones', async () => {
      await expect(page.locator('span[class*="lbl-deliv"]')).toHaveCount(3);
    });
  });

  test(':has() — a row that contains a certain status', { tag: '@LOC-03' }, async ({ page }) => {
    const cancelled = page.locator('tr.ordr:has(span.lbl-cancelled)');

    await expect(cancelled).toHaveCount(1);
    await expect(cancelled.locator('button')).toBeDisabled(); // cancelled orders cannot be reordered
  });

  test(':not() and :nth-child()/:nth-of-type()', { tag: '@LOC-04' }, async ({ page }) => {
    const rows = page.locator('table.tbl > tbody > tr.ordr');
    const notCancelled = page.locator('table.tbl > tbody > tr.ordr:not(:has(.lbl-cancelled))');

    await test.step(':not(): every order row except the cancelled one', async () => {
      await expect(notCancelled).toHaveCount((await rows.count()) - 1);
    });

    await test.step(':first-of-type / :nth-child(2): the date of the first order', async () => {
      await expect(page.locator('table.tbl > tbody > tr.ordr:first-of-type > td:nth-child(2)')).toHaveText(/\d/);
    });
  });

  test(
    'Playwright text pseudo-classes: :text-is() exact, :has-text() substring',
    { tag: '@LOC-05' },
    async ({ page }) => {
      await test.step(':text-is(): the table captioned exactly "Order history"', async () => {
        await expect(page.locator('table:has(> caption:text-is("Order history"))')).toHaveCount(1);
      });

      await test.step(':has-text(): the row containing "Processing"', async () => {
        await expect(page.locator('tr.ordr:has-text("Processing")')).toHaveCount(1);
      });
    },
  );

  test(
    'combinators: child >, descendant, adjacent +, general sibling ~',
    { tag: '@LOC-06' },
    async ({ page, legacyPage }) => {
      await legacyPage.detailsLink('A-20231').click();

      await test.step('+ adjacent sibling and descendant: the 2 items in the detail row', async () => {
        const detail = page.locator('tr.ordr:has(td:text-is("A-20231")) + tr.dt');

        await expect(detail.locator('table tbody tr')).toHaveCount(2);
      });

      await test.step('~ general sibling: the 5 order rows after it', async () => {
        await expect(page.locator('tr.ordr:has(td:text-is("A-20231")) ~ tr.ordr')).toHaveCount(5);
      });
    },
  );

  test('generated class names change on every load — never use them', { tag: '@LOC-07' }, async ({ page }) => {
    const classesOf = () =>
      page
        .getByRole('button', { name: /support chat/i })
        .evaluate((el) => [...el.classList].filter((c) => /^x[a-z0-9]{5}$/.test(c)));

    const first = await test.step('read the generated class', async () => {
      const classes = await classesOf();

      expect(classes).toHaveLength(1);

      return classes;
    });

    await test.step('after a reload it is a different one', async () => {
      await page.reload();
      expect(await classesOf()).not.toEqual(first); // a selector like ".xjjtzk" would break on the next run
    });
  });
});
