import { expect, test } from '@fixtures';
import type { RegistrationData } from '@pages/FormsPage';
import { idSuffix } from '@utils/test-id';

const validUser = (postalCode: string): RegistrationData => ({
  firstName: 'Anna',
  lastName: 'Müller',
  email: 'anna.mueller@example.com',
  password: 'Str0ng!Pass',
  birthDate: '1990-05-17',
  postalCode,
  phone: '79 123 45 67',
  gender: 'female',
  interests: ['music', 'tech'],
  contact: 'phone',
  experience: 7,
  newsletter: true,
  cv: { name: 'cv.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 demo') },
  comments: 'Hello from Playwright',
  acceptTerms: true,
});

test.describe('Registration form', () => {
  test.beforeEach(async ({ formsPage }) => {
    await formsPage.open();
  });

  test(
    'submits a complete valid registration',
    { tag: ['@FORM-01', '@smoke', '@market'] },
    async ({ formsPage, ctx }) => {
      await formsPage.fill(validUser(ctx.data.postal.valid[0]));
      await formsPage.submit();

      await test.step('the success message is shown', async () => {
        await expect(formsPage.success).toContainText(ctx.texts.forms.success);
      });

      const result = await formsPage.resultJson();

      await test.step('the submitted data is complete, with the market phone prefix', async () => {
        expect(result).toMatchObject({
          market: ctx.market,
          firstName: 'Anna',
          postalCode: ctx.data.postal.valid[0],
          phone: `${ctx.data.phonePrefix} 79 123 45 67`,
          gender: 'female',
          interests: ['music', 'tech'],
          contact: 'phone',
          experience: 7,
          newsletter: true,
          cv: 'cv.pdf',
          terms: true,
        });
      });

      await test.step('the password is never echoed back', async () => {
        expect(result).not.toHaveProperty('password');
      });
    },
  );

  test('shows required-field errors on empty submit', { tag: ['@FORM-02', '@market'] }, async ({ formsPage, ctx }) => {
    await formsPage.submit();

    await test.step('every required field shows "required"', async () => {
      for (const field of ['firstName', 'lastName', 'email', 'postalCode', 'gender']) {
        await expect(formsPage.fieldError(field)).toHaveText(ctx.texts.forms.required);
      }

      await expect(formsPage.fieldError('terms')).toBeVisible();
    });

    await test.step('nothing is submitted', async () => {
      await expect(formsPage.success).toBeHidden();
    });
  });

  test.describe('market-specific postal code validation', { tag: '@market' }, () => {
    test('accepts valid postal codes', { tag: '@FORM-03' }, async ({ formsPage, ctx }) => {
      for (const code of ctx.data.postal.valid) {
        await test.step(`"${code}" is accepted`, async () => {
          await formsPage.postalCode.fill(code);
          await formsPage.submit();
          await expect(formsPage.fieldError('postalCode'), `postal code "${code}"`).toBeHidden();
        });
      }
    });

    test('rejects invalid postal codes', { tag: '@FORM-04' }, async ({ formsPage, ctx }) => {
      for (const code of ctx.data.postal.invalid) {
        await test.step(`"${code}" is rejected`, async () => {
          await formsPage.postalCode.fill(code);
          await formsPage.submit();
          await expect(formsPage.fieldError('postalCode'), `postal code "${code}"`).toHaveText(
            ctx.texts.forms.postalError(ctx.texts.marketName[ctx.market]),
          );
        });
      }
    });
  });

  test('phone prefix matches the market', { tag: ['@FORM-05', '@market'] }, async ({ formsPage, ctx }) => {
    await expect(formsPage.phonePrefix).toHaveText(ctx.data.phonePrefix);
  });

  const strengthCases = [
    { password: 'abc', strength: 'weak' },
    { password: 'abcdefgh', strength: 'weak' },
    { password: 'abcdefg1', strength: 'medium' },
    { password: 'Abcdef1!', strength: 'strong' },
  ];

  for (const { password, strength } of strengthCases) {
    test(
      `password "${password}" is rated ${strength}`,
      { tag: `@FORM-06-${idSuffix(password)}` },
      async ({ formsPage }) => {
        await formsPage.password.fill(password);
        await expect(formsPage.passwordStrength).toHaveAttribute('data-strength', strength);
      },
    );
  }

  test('range slider, toggle and file upload update their labels', { tag: '@FORM-07' }, async ({ formsPage }) => {
    await test.step('the slider at 15 shows 15 years', async () => {
      await formsPage.experience.fill('15');
      await expect(formsPage.experienceLabel).toContainText('15');
    });

    await test.step('the newsletter switch toggles on', async () => {
      await expect(formsPage.newsletter).toHaveAttribute('aria-checked', 'false');
      await formsPage.newsletter.click();
      await expect(formsPage.newsletter).toHaveAttribute('aria-checked', 'true');
    });

    await test.step('the uploaded file name is shown', async () => {
      await formsPage.cvUpload.setInputFiles({ name: 'resume.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') });
      await expect(formsPage.cvName).toHaveText('resume.txt');
    });
  });

  test('custom dropdown is operable by keyboard', { tag: '@FORM-08' }, async ({ formsPage, page }) => {
    await test.step('Enter opens the list', async () => {
      await formsPage.contactTrigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('listbox')).toBeVisible();
    });

    await test.step('Escape closes it', async () => {
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox')).toBeHidden();
    });
  });

  test('reset clears all fields', { tag: '@FORM-09' }, async ({ formsPage }) => {
    await formsPage.fill(validUser('8001'));

    await test.step('"reset" empties text fields and unchecks boxes', async () => {
      await formsPage.resetButton.click();
      await expect(formsPage.firstName).toHaveValue('');
      await expect(formsPage.terms).not.toBeChecked();
      await expect(formsPage.comments).toHaveValue('');
    });
  });
});
