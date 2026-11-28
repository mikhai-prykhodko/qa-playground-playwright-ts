import { expect, test } from '@fixtures';

/**
 * Layout pseudo-classes :right-of(), :left-of(), :above(), :below(), :near() — find an element
 * by where it is RENDERED relative to another. Handy for label/value layouts without any
 * markup relation, but fragile on responsive designs: use sparingly.
 */
test.describe('Layout selectors', () => {
  test.beforeEach(async ({ legacyPage }) => {
    await legacyPage.open();
  });

  test(':right-of() — the input to the right of its caption cell', { tag: '@LOC-14' }, async ({ page }) => {
    const email = page.locator('form[name="newsletter"] input:right-of(td:text-is("E-mail:"))').first();

    await email.fill('layout@example.com');
    await expect(page.locator('input[name="email"]')).toHaveValue('layout@example.com');
  });

  test(
    ':below() — the first input below the "Name:" caption is the frequency select',
    { tag: '@LOC-15' },
    async ({ page }) => {
      const select = page.locator('form[name="newsletter"] select:below(td:text-is("Name:"))').first();

      await expect(select).toHaveAttribute('name', 'freq');
    },
  );

  test(
    ':right-of() sorts by distance — the closest "Reorder" is in the same row',
    { tag: '@LOC-16' },
    async ({ page }) => {
      // :near() would be wrong here: the button sits in the last column, far from the order number.
      const reorder = page.locator('button:text-is("Reorder"):right-of(td:text-is("A-20412"))').first();

      await expect(reorder).toBeDisabled(); // A-20412 is the cancelled order
    },
  );

  test(':near() — the Subscribe and Clear buttons sit next to each other', { tag: '@LOC-17' }, async ({ page }) => {
    await expect(page.locator('input[type="reset"]:near(input[type="submit"], 50)')).toHaveValue('Clear');
  });
});
