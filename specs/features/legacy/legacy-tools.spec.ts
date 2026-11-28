import { expect, test } from '@fixtures';

/**
 * Functional tests of the legacy page through its page object (which uses CSS/XPath
 * internally). The tests themselves stay readable — the "how" lives in LegacyPage.
 */
test.describe('Legacy account tools', () => {
  test.beforeEach(async ({ legacyPage }) => {
    await legacyPage.open();
  });

  test('order details expand and collapse', { tag: '@LEG-01' }, async ({ legacyPage }) => {
    await test.step('"details" shows the 2 items of order A-20231', async () => {
      await legacyPage.detailsLink('A-20231').click();
      await expect(legacyPage.detailItems('A-20231')).toHaveCount(2);
    });

    await test.step('a second click hides them', async () => {
      await legacyPage.detailsLink('A-20231').click();
      await expect(legacyPage.detailsRow('A-20231')).toHaveCount(0);
    });
  });

  test('a cancelled order cannot be reordered, others can', { tag: '@LEG-02' }, async ({ legacyPage }) => {
    await test.step('the cancelled order A-20412 has a disabled "reorder"', async () => {
      await expect(legacyPage.reorderButton('A-20412')).toBeDisabled();
    });

    await test.step('reordering A-20702 is confirmed', async () => {
      await legacyPage.reorderButton('A-20702').click();
      await expect(legacyPage.reorderMessage).toContainText('A-20702');
    });
  });

  test.describe('newsletter form without labels', () => {
    test('rejects an invalid e-mail', { tag: '@LEG-03' }, async ({ legacyPage }) => {
      await legacyPage.email.fill('not-an-email');
      await legacyPage.subscribeButton.click();
      await expect(legacyPage.message).toHaveClass(/msg-err/);
      await expect(legacyPage.message).toHaveText('Please enter a valid e-mail address.');
    });

    test('requires the consent checkbox', { tag: '@LEG-04' }, async ({ legacyPage }) => {
      await legacyPage.email.fill('anna@example.com');
      await legacyPage.subscribeButton.click();
      await expect(legacyPage.message).toHaveText('You must agree to receive e-mails.');
    });

    test(
      'subscribes with the chosen frequency; Clear resets everything',
      { tag: '@LEG-05' },
      async ({ legacyPage }) => {
        await test.step('subscribe daily: confirmed with the address and frequency', async () => {
          await legacyPage.email.fill('anna@example.com');
          await legacyPage.nameByCaption.fill('Anna');
          await legacyPage.frequency.selectOption('daily');
          await legacyPage.agree.check();
          await legacyPage.subscribeButton.click();
          await expect(legacyPage.message).toHaveClass(/msg-ok/);
          await expect(legacyPage.message).toContainText('anna@example.com will receive the daily newsletter');
        });

        await test.step('"Clear" empties the form and the message', async () => {
          await legacyPage.clearButton.click();
          await expect(legacyPage.email).toHaveValue('');
          await expect(legacyPage.agree).not.toBeChecked();
          await expect(legacyPage.message).toHaveCount(0);
        });
      },
    );
  });

  test.describe('third-party support chat', () => {
    test('opens, sends a message and gets an automatic reply', { tag: '@LEG-06' }, async ({ legacyPage }) => {
      await test.step('the bubble opens the chat with focus in the input', async () => {
        await legacyPage.chatBubble.click();
        await expect(legacyPage.chatDialog).toBeVisible();
        await expect(legacyPage.chatInput).toBeFocused();
      });

      await test.step('a sent message appears in the log', async () => {
        await legacyPage.chatInput.fill('Where is my order A-20598?');
        await legacyPage.chatSend.click();
        await expect(legacyPage.chatLog.getByText('Where is my order A-20598?')).toBeVisible();
      });

      await test.step('an automatic reply follows', async () => {
        await expect(legacyPage.chatLog.getByText('An agent will reply shortly')).toBeVisible();
      });
    });

    test(
      'the bubble is found by its tooltip too, and toggles the panel',
      { tag: '@LEG-07' },
      async ({ legacyPage, page }) => {
        const bubble = page.getByTitle('Chat with us');

        await test.step('a click opens the panel', async () => {
          await bubble.click();
          await expect(bubble).toHaveAttribute('aria-expanded', 'true');
        });

        await test.step('a second click closes it', async () => {
          await bubble.click();
          await expect(legacyPage.chatDialog).toBeHidden();
        });
      },
    );
  });
});
