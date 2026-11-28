import { expect, test } from '@fixtures';

/**
 * 1st choice: USER-FACING locators — find elements the way a user (or a screen reader)
 * perceives them. They survive refactors of markup and CSS, and they fail when
 * accessibility breaks, which is a feature, not a bug.
 *
 *   getByRole       buttons, links, headings, form controls, landmarks   ← default
 *   getByLabel      form fields with a <label> / aria-label
 *   getByPlaceholder  inputs without a visible label (search boxes)
 *   getByText       non-interactive content (paragraphs, status messages)
 *   getByAltText    images
 *   getByTitle      elements with a title tooltip
 */
test.describe('User-facing locators', () => {
  test(
    'getByRole: landmarks, headings and links by accessible name',
    { tag: '@LOC-18' },
    async ({ homePage, page, ctx }) => {
      await homePage.open();

      await test.step('landmarks: banner, main, contentinfo', async () => {
        await expect(page.getByRole('banner')).toBeVisible(); // <header>
        await expect(page.getByRole('main')).toBeVisible(); // <main>
        await expect(page.getByRole('contentinfo')).toBeVisible(); // <footer>
      });

      await test.step('the level-1 heading', async () => {
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(/QA Playground/);
      });

      await test.step('a link inside the named main navigation', async () => {
        await expect(
          page.getByRole('navigation', { name: ctx.texts.nav.main }).getByRole('link', { name: ctx.texts.nav.shop }),
        ).toBeVisible();
      });
    },
  );

  test(
    'getByLabel: form fields by their label, in the current language',
    { tag: ['@LOC-19', '@market'] },
    async ({ loginPage, page, ctx }) => {
      await loginPage.open();

      await page.getByLabel(ctx.texts.login.username, { exact: true }).fill('standard_user');
      await expect(loginPage.username).toHaveValue('standard_user'); // the page object uses the same strategy
    },
  );

  test(
    'getByPlaceholder: the search box has no visible label',
    { tag: ['@LOC-20', '@market'] },
    async ({ homePage, page, ctx }) => {
      await homePage.open();

      const search = page.getByPlaceholder(ctx.texts.search.placeholder);

      await search.fill('xyz');
      await expect(homePage.header.search.input).toHaveValue('xyz');
    },
  );

  test('getByText: exact vs substring vs regular expression', { tag: '@LOC-21' }, async ({ homePage, page }) => {
    await homePage.open();

    await test.step('substring and regular expression', async () => {
      await expect(page.getByText('© 2026 QA Playground', { exact: false })).toBeVisible();
      await expect(page.getByText(/^© \d{4} QA Playground/)).toBeVisible();
    });

    await test.step('exact: only elements whose WHOLE text is the brand', async () => {
      // header logo, home h1, the brand inside the copyright…
      await expect(page.getByText('QA Playground', { exact: true })).toHaveCount(3);
      // …but not the copyright line itself, which merely CONTAINS it
      await expect(page.getByText(/^© \d{4}/).getByText('QA Playground', { exact: true })).toHaveCount(1);
    });
  });

  test('getByAltText: product images by their alt text', { tag: '@LOC-22' }, async ({ shopping, shopPage, page }) => {
    await shopping.openShop();
    const [id] = await shopPage.productIds();
    const { name } = await shopPage.card(id).read();

    const image = page.getByAltText(name, { exact: true });

    await test.step(`the image with alt "${name}" is shown`, async () => {
      await expect(image).toBeVisible();
    });

    await test.step('it is actually loaded, not a broken image', async () => {
      await expect(image).toHaveJSProperty('complete', true);
      expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    });
  });

  test(
    'getByTitle: tooltip text on card images and footer badges',
    { tag: ['@LOC-23', '@market'] },
    async ({ shopping, shopPage, page, ctx }) => {
      await shopping.openShop();
      const [id] = await shopPage.productIds();
      const { name } = await shopPage.card(id).read();

      await test.step('the card image by its tooltip', async () => {
        await expect(page.getByTitle(name, { exact: true })).toBeVisible();
      });

      await test.step('one titled footer badge per market payment method', async () => {
        // (filter({ hasNot }) looks at DESCENDANTS, not the element itself — so select span[title] directly)
        await expect(shopPage.footer.root.locator('span[title]')).toHaveCount(ctx.data.payments.length);
      });
    },
  );
});
