import { expect, test } from '@fixtures';

test.describe('Frames & Shadow DOM', () => {
  test.beforeEach(async ({ framesPage }) => {
    await framesPage.open();
  });

  test('interacts with elements inside an iframe', { tag: ['@FRM-01', '@smoke'] }, async ({ framesPage }) => {
    await test.step('type a name in the frame and press "greet"', async () => {
      await framesPage.simpleFrame.getByTestId('frame-name').fill('Playwright');
      await framesPage.simpleFrame.getByTestId('frame-greet').click();
    });

    await test.step('the greeting inside the frame uses the name', async () => {
      await expect(framesPage.simpleFrame.getByTestId('frame-output')).toHaveText('Hello, Playwright!');
    });
  });

  test('reaches a button inside nested iframes', { tag: '@FRM-02' }, async ({ framesPage }) => {
    await test.step('the outer frame is loaded', async () => {
      await expect(framesPage.outerFrame.getByTestId('outer-text')).toBeVisible();
    });

    await test.step('the button in the inner frame reacts to a click', async () => {
      const button = framesPage.innerFrame.getByTestId('inner-button');

      await button.click();
      await expect(button).toHaveText('Clicked inside nested frame');
    });
  });

  test('clicks buttons inside a shadow root', { tag: '@FRM-03' }, async ({ framesPage }) => {
    await test.step('+ three times, − once: the counter shows 2', async () => {
      await framesPage.shadowIncrement.click();
      await framesPage.shadowIncrement.click();
      await framesPage.shadowIncrement.click();
      await framesPage.shadowDecrement.click();
      await expect(framesPage.shadowCount).toHaveText('2');
    });
  });

  test('reads text from nested shadow roots', { tag: '@FRM-04' }, async ({ framesPage }) => {
    await expect(framesPage.shadowUserCard.getByTestId('shadow-user-name')).toHaveText('Anna Müller');
    // <qa-badge> is a shadow host inside another shadow root.
    await expect(framesPage.shadowUserCard.getByTestId('shadow-badge')).toHaveText('admin');
  });
});
