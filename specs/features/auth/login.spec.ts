import type { Texts } from '@data/i18n';
import { USERS } from '@data/users';
import { expect, test } from '@fixtures';
import { idSuffix } from '@utils/test-id';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test(
    'standard user can log in and out',
    { tag: ['@AUTH-01', '@smoke', '@market'] },
    async ({ loginPage, page, ctx }) => {
      await test.step('log in: back on the home page, greeted by name', async () => {
        await loginPage.login(USERS.standard.username, USERS.standard.password);
        await expect(page).toHaveURL(new RegExp(`/${ctx.market}/${ctx.lang}$`));
        await expect(loginPage.header.loggedInUser).toContainText(USERS.standard.displayName);
      });

      await test.step('log out: the login link is back', async () => {
        await loginPage.header.logout();
        await expect(loginPage.header.loginLink).toBeVisible();
      });
    },
  );

  // Data-driven negative scenarios: one test per row.
  const negativeCases: { name: string; username: string; password: string; error: keyof Texts['login'] }[] = [
    { name: 'wrong password', username: USERS.standard.username, password: 'wrong', error: 'invalid' },
    { name: 'unknown user', username: 'ghost_user', password: USERS.standard.password, error: 'invalid' },
    { name: 'locked user', username: USERS.locked.username, password: USERS.locked.password, error: 'locked' },
    { name: 'empty credentials', username: '', password: '', error: 'required' },
  ];

  for (const c of negativeCases) {
    test(
      `shows a translated error for ${c.name}`,
      { tag: [`@AUTH-02-${idSuffix(c.name)}`, '@market'] },
      async ({ loginPage, ctx }) => {
        await loginPage.login(c.username, c.password);

        await test.step(`the "${c.error}" error is shown, the user stays logged out`, async () => {
          await expect(loginPage.error).toHaveText(ctx.texts.login[c.error]);
          await expect(loginPage.header.loginLink).toBeVisible();
        });
      },
    );
  }

  test(
    'session survives a page reload but not a new browser context',
    { tag: '@AUTH-03' },
    async ({ loginPage, page, browser, ctx }) => {
      await test.step('log in', async () => {
        await loginPage.login(USERS.admin.username, USERS.admin.password);
        await expect(loginPage.header.loggedInUser).toBeVisible();
      });

      await test.step('still logged in after a reload', async () => {
        await page.reload();
        await expect(loginPage.header.loggedInUser).toContainText(USERS.admin.displayName);
      });

      await test.step('a new browser context is logged out', async () => {
        const other = await browser.newContext();
        const otherPage = await other.newPage();

        await otherPage.goto(`${ctx.market}/${ctx.lang}`);
        await expect(otherPage.getByTestId('login-link')).toBeVisible();
        await other.close();
      });
    },
  );
});
