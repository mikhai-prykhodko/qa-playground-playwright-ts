import { expect, test } from '@fixtures';

test.describe('Native dialogs', () => {
  test.beforeEach(async ({ dialogsPage }) => {
    await dialogsPage.open();
  });

  test('accepts an alert and checks its message', { tag: '@DLG-01' }, async ({ dialogsPage, page }) => {
    const dialog = page.waitForEvent('dialog');
    const click = dialogsPage.alertButton.click();
    const d = await dialog;

    await test.step('an alert with the expected message opens', async () => {
      expect(d.type()).toBe('alert');
      expect(d.message()).toBe('Das ist ein Alert!');
    });

    await test.step('accepting it is reported on the page', async () => {
      await d.accept();
      await click;
      await expect(dialogsPage.result).toContainText('alert');
    });
  });

  for (const accept of [true, false]) {
    test(
      `${accept ? 'accepts' : 'dismisses'} a confirm dialog`,
      { tag: `@DLG-02-${accept ? 'accept' : 'dismiss'}` },
      async ({ dialogsPage, page }) => {
        page.once('dialog', (d) => (accept ? d.accept() : d.dismiss()));
        await dialogsPage.confirmButton.click();

        await expect(dialogsPage.result).toContainText(accept ? 'bestätigt' : 'abgebrochen');
      },
    );
  }

  test('types into a prompt dialog', { tag: '@DLG-03' }, async ({ dialogsPage, page }) => {
    page.once('dialog', (d) => d.accept('Ada Lovelace'));
    await dialogsPage.promptButton.click();

    await expect(dialogsPage.result).toContainText('Ada Lovelace');
  });
});

test.describe('Tabs, windows, modals and hover', () => {
  test.beforeEach(async ({ dialogsPage }) => {
    await dialogsPage.open();
  });

  test('handles a link opening a new tab', { tag: ['@DLG-04', '@smoke'] }, async ({ dialogsPage, context }) => {
    const [newTab] = await Promise.all([context.waitForEvent('page'), dialogsPage.newTabLink.click()]);

    await test.step('the new tab shows its page', async () => {
      await newTab.waitForLoadState();
      await expect(newTab).toHaveURL(/\/new-tab$/);
      await expect(newTab.getByTestId('new-tab-text')).toBeVisible();
    });

    await newTab.close();
  });

  test('handles a popup window', { tag: '@DLG-05' }, async ({ dialogsPage, page }) => {
    const [popup] = await Promise.all([page.waitForEvent('popup'), dialogsPage.popupButton.click()]);

    await expect(popup.getByTestId('new-tab-text')).toBeVisible();
    await popup.close();
  });

  test('modal closes with the Escape key and receives focus', { tag: '@DLG-06' }, async ({ dialogsPage, page }) => {
    await test.step('the modal opens with focus on its close button', async () => {
      await dialogsPage.openModalButton.click();
      await expect(dialogsPage.modal).toBeVisible();
      await expect(dialogsPage.closeModalButton).toBeFocused();
    });

    await test.step('Escape closes it', async () => {
      await page.keyboard.press('Escape');
      await expect(dialogsPage.modal).toBeHidden();
    });
  });

  test('modal closes on backdrop click but not on content click', { tag: '@DLG-07' }, async ({ dialogsPage }) => {
    await dialogsPage.openModalButton.click();

    await test.step('a click on the content keeps it open', async () => {
      await dialogsPage.modal.click();
      await expect(dialogsPage.modal).toBeVisible();
    });

    await test.step('a click on the backdrop closes it', async () => {
      await dialogsPage.backdrop.click({ position: { x: 5, y: 5 } });
      await expect(dialogsPage.modal).toBeHidden();
    });
  });

  test('tooltip is shown on hover', { tag: '@DLG-08' }, async ({ dialogsPage }) => {
    await test.step('hidden before hover', async () => {
      await expect(dialogsPage.tooltip).toBeHidden();
    });

    await test.step('visible on hover', async () => {
      await dialogsPage.tooltipHost.hover();
      await expect(dialogsPage.tooltip).toBeVisible();
    });
  });

  test('hover menu items are only clickable after hovering', { tag: '@DLG-09' }, async ({ dialogsPage }) => {
    test.skip(test.info().project.name === 'mobile', 'Hover does not exist on touch devices');

    await test.step('the menu items are hidden before hover', async () => {
      await expect(dialogsPage.menuItems.first()).toBeHidden();
    });

    await test.step('hover, then pick "Einstellungen"', async () => {
      await dialogsPage.hoverMenu.hover();
      await dialogsPage.menuItems.nth(1).click();
      await expect(dialogsPage.menuResult).toContainText('Einstellungen');
    });
  });
});
