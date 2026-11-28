import { expect, test } from '@fixtures';

/** Footer: landmarks and text only. Links are discovered, not hardcoded. */
test.describe('Footer', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test(
    'every footer link opens a page titled like the link',
    { tag: ['@NAV-01', '@market'] },
    async ({ homePage, page }) => {
      const names = (await homePage.footer.links.allInnerTexts()).map((n) => n.trim());

      expect(names.length).toBeGreaterThan(0);

      for (const name of names) {
        await test.step(`"${name}" opens a page titled "${name}"`, async () => {
          await homePage.footer.link(name).click();
          await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
          await expect(page.getByTestId('not-found')).toHaveCount(0);
        });
      }
    },
  );

  test('link columns are navigation landmarks named by their heading', { tag: '@NAV-02' }, async ({ homePage }) => {
    const columns = await homePage.footer.columns.count();

    expect(columns).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < columns; i++) {
      const heading = (await homePage.footer.columns.nth(i).getByRole('heading').innerText()).trim();

      await test.step(`column "${heading}" is a navigation landmark with that name`, async () => {
        await expect(homePage.footer.column(new RegExp(`^${heading}$`, 'i'))).toBeVisible();
      });
    }
  });

  test(
    'payment badges match the market payment methods',
    { tag: ['@NAV-03', '@market'] },
    async ({ homePage, ctx }) => {
      const badges = homePage.footer.root.locator('.payment-badge');

      await test.step(`one badge per payment method (${ctx.data.payments.join(', ')})`, async () => {
        await expect(badges).toHaveCount(ctx.data.payments.length);
      });

      for (const badge of await badges.all()) {
        const label = (await badge.innerText()).trim();

        await test.step(`"${label}" is found again by its tooltip`, async () => {
          await expect(homePage.footer.paymentBadge(label)).toBeVisible();
        });
      }
    },
  );

  test('copyright and "back to top"', { tag: '@NAV-04' }, async ({ homePage, page }) => {
    await test.step('the copyright is shown', async () => {
      await expect(homePage.footer.copyright).toBeVisible();
    });

    await test.step('"back to top" jumps to #top', async () => {
      await homePage.footer.backToTop.click();
      await expect(page).toHaveURL(/#top$/);
    });
  });
});
