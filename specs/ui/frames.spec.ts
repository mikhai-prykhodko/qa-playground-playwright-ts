import { test, expect } from '@fixtures';

test.describe('Frames & Shadow DOM', () => {
  test.beforeEach(async ({ framesPage }) => {
    await framesPage.open();
  });

  test('interacts with elements inside an iframe', { tag: '@smoke' }, async ({ framesPage }) => {
    await framesPage.simpleFrame.getByTestId('frame-name').fill('Playwright');
    await framesPage.simpleFrame.getByTestId('frame-greet').click();

    await expect(framesPage.simpleFrame.getByTestId('frame-output')).toHaveText('Hello, Playwright!');
  });

  test('reaches a button inside nested iframes', async ({ framesPage }) => {
    await expect(framesPage.outerFrame.getByTestId('outer-text')).toBeVisible();

    const button = framesPage.innerFrame.getByTestId('inner-button');
    await button.click();
    await expect(button).toHaveText('Clicked inside nested frame');
  });

  test('clicks buttons inside a shadow root', async ({ framesPage }) => {
    await framesPage.shadowIncrement.click();
    await framesPage.shadowIncrement.click();
    await framesPage.shadowIncrement.click();
    await framesPage.shadowDecrement.click();

    await expect(framesPage.shadowCount).toHaveText('2');
  });

  test('reads text from nested shadow roots', async ({ framesPage }) => {
    await expect(framesPage.shadowUserCard.getByTestId('shadow-user-name')).toHaveText('Anna Müller');
    // <qa-badge> is a shadow host inside another shadow root.
    await expect(framesPage.shadowUserCard.getByTestId('shadow-badge')).toHaveText('admin');
  });
});
