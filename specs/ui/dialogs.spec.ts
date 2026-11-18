import { test, expect } from '@fixtures';

test.describe('Native dialogs', () => {
  test.beforeEach(async ({ dialogsPage }) => {
    await dialogsPage.open();
  });

  test('accepts an alert and checks its message', async ({ dialogsPage, page }) => {
    const dialog = page.waitForEvent('dialog');
    const click = dialogsPage.alertButton.click();
    const d = await dialog;

    expect(d.type()).toBe('alert');
    expect(d.message()).toBe('Das ist ein Alert!');
    await d.accept();
    await click;
    await expect(dialogsPage.result).toContainText('alert');
  });

  for (const accept of [true, false]) {
    test(`${accept ? 'accepts' : 'dismisses'} a confirm dialog`, async ({ dialogsPage, page }) => {
      page.once('dialog', (d) => (accept ? d.accept() : d.dismiss()));
      await dialogsPage.confirmButton.click();

      await expect(dialogsPage.result).toContainText(accept ? 'bestätigt' : 'abgebrochen');
    });
  }

  test('types into a prompt dialog', async ({ dialogsPage, page }) => {
    page.once('dialog', (d) => d.accept('Ada Lovelace'));
    await dialogsPage.promptButton.click();

    await expect(dialogsPage.result).toContainText('Ada Lovelace');
  });
});

test.describe('Tabs, windows, modals and hover', () => {
  test.beforeEach(async ({ dialogsPage }) => {
    await dialogsPage.open();
  });

  test('handles a link opening a new tab', { tag: '@smoke' }, async ({ dialogsPage, context }) => {
    const [newTab] = await Promise.all([context.waitForEvent('page'), dialogsPage.newTabLink.click()]);

    await newTab.waitForLoadState();
    await expect(newTab).toHaveURL(/\/new-tab$/);
    await expect(newTab.getByTestId('new-tab-text')).toBeVisible();
    await newTab.close();
  });

  test('handles a popup window', async ({ dialogsPage, page }) => {
    const [popup] = await Promise.all([page.waitForEvent('popup'), dialogsPage.popupButton.click()]);

    await expect(popup.getByTestId('new-tab-text')).toBeVisible();
    await popup.close();
  });

  test('modal closes with the Escape key and receives focus', async ({ dialogsPage, page }) => {
    await dialogsPage.openModalButton.click();

    await expect(dialogsPage.modal).toBeVisible();
    await expect(dialogsPage.closeModalButton).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialogsPage.modal).toBeHidden();
  });

  test('modal closes on backdrop click but not on content click', async ({ dialogsPage }) => {
    await dialogsPage.openModalButton.click();

    await dialogsPage.modal.click();
    await expect(dialogsPage.modal).toBeVisible();

    await dialogsPage.backdrop.click({ position: { x: 5, y: 5 } });
    await expect(dialogsPage.modal).toBeHidden();
  });

  test('tooltip is shown on hover', async ({ dialogsPage }) => {
    await expect(dialogsPage.tooltip).toBeHidden();
    await dialogsPage.tooltipHost.hover();
    await expect(dialogsPage.tooltip).toBeVisible();
  });

  test('hover menu items are only clickable after hovering', async ({ dialogsPage }) => {
    test.skip(test.info().project.name === 'mobile', 'Hover does not exist on touch devices');

    await expect(dialogsPage.menuItems.first()).toBeHidden();
    await dialogsPage.hoverMenu.hover();
    await dialogsPage.menuItems.nth(1).click();

    await expect(dialogsPage.menuResult).toContainText('Einstellungen');
  });
});
