import { expect, test } from '@fixtures';

/**
 * XPath — the last resort, but sometimes the only tool: it can walk UP the tree (ancestor),
 * SIDEWAYS (following/preceding-sibling) and do arithmetic (find a column by its header).
 * Typical in old enterprise tables and forms. The LegacyPage page object wraps these.
 */
test.describe('XPath', () => {
  test.beforeEach(async ({ legacyPage }) => {
    await legacyPage.open();
  });

  test('a row by the text of its first cell', { tag: '@LOC-24' }, async ({ legacyPage }) => {
    await expect(legacyPage.orderRow('A-20598')).toHaveCount(1);
    await expect(legacyPage.orderRow('A-20598')).toContainText('Shipped');
  });

  test(
    'a cell by row AND column header — survives reordered columns',
    { tag: '@LOC-25' },
    async ({ legacyPage, page }) => {
      await test.step('the page object: Items and Status of A-20598', async () => {
        await expect(legacyPage.orderCell('A-20598', 'Items')).toHaveText('6');
        await expect(legacyPage.orderCell('A-20598', 'Status')).toHaveText('Shipped');
      });

      await test.step('the same query written inline finds the same Total', async () => {
        const total = page.locator(
          "xpath=//table[caption='Order history']/tbody/tr[td[1]='A-20598']" +
            "/td[count(//table[caption='Order history']/thead/tr/th[.='Total']/preceding-sibling::th) + 1]",
        );

        await expect(total).toHaveText(await legacyPage.orderCell('A-20598', 'Total').innerText());
      });
    },
  );

  test('following-sibling: the details row after an order row', { tag: '@LOC-26' }, async ({ legacyPage }) => {
    await test.step('no details row before expanding', async () => {
      await expect(legacyPage.detailsRow('A-20598')).toHaveCount(0);
    });

    await test.step('after expanding, the following sibling row holds the 3 items', async () => {
      await legacyPage.detailsLink('A-20598').click();
      await expect(legacyPage.detailsRow('A-20598')).toBeVisible();
      await expect(legacyPage.detailItems('A-20598')).toHaveCount(3);
      await expect(legacyPage.detailsLink('A-20598')).toHaveText('Hide');
    });
  });

  test('ancestor: from a nested cell back up to its order row', { tag: '@LOC-27' }, async ({ legacyPage, page }) => {
    await legacyPage.detailsLink('A-20598').click();

    // start at an item SKU in the nested table, climb to the detail row, then step to the order row before it
    const orderRow = page.locator(
      "xpath=//td[normalize-space()='MG-35']/ancestor::tr[contains(@class,'dt')]/preceding-sibling::tr[1]",
    );

    await expect(orderRow.locator('td').first()).toHaveText('A-20598');
  });

  test('a form field found from the caption text in the next cell', { tag: '@LOC-28' }, async ({ legacyPage }) => {
    // no <label>, no id — only the visible caption "Name:" in a neighbouring <td>
    await legacyPage.nameByCaption.fill('Anna Müller');
    await expect(legacyPage.newsletter.locator('input[name="fullname"]')).toHaveValue('Anna Müller');
  });

  test('the lifetime total equals the sum of non-cancelled orders', { tag: '@LOC-29' }, async ({ legacyPage }) => {
    const totalOf = async (row: number) =>
      Number(
        (
          (await legacyPage.orderRows.nth(row).locator('xpath=td[4]').innerText()).match(/[\d.,’']+/)?.[0] ?? '0'
        ).replace(/[’',]/g, ''),
      );

    const sum = await test.step('add up the totals of the non-cancelled orders', async () => {
      const rows = await legacyPage.orderRows.count();

      let total = 0;
      for (let i = 0; i < rows; i++) {
        const cancelled = await legacyPage.orderRows.nth(i).locator('.lbl-cancelled').count();

        if (!cancelled) total += await totalOf(i);
      }

      return total;
    });

    await test.step(`the lifetime total shown equals ${sum}`, async () => {
      const lifetime = Number(
        ((await legacyPage.lifetimeTotal.innerText()).match(/[\d.,’']+/)?.[0] ?? '0').replace(/[’',]/g, ''),
      );

      expect(lifetime).toBeCloseTo(sum, 2);
    });
  });
});
