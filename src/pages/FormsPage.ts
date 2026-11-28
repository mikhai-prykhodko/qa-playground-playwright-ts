import type { Locator } from '@playwright/test';

import { step } from '@utils/step';

import { BasePage } from './BasePage';

export interface RegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  birthDate?: string; // yyyy-mm-dd
  postalCode: string;
  phone?: string;
  gender: 'female' | 'male' | 'other';
  interests?: ('sports' | 'music' | 'tech')[];
  contact?: 'email' | 'phone' | 'post';
  experience?: number;
  newsletter?: boolean;
  cv?: { name: string; mimeType: string; buffer: Buffer };
  comments?: string;
  acceptTerms: boolean;
}

export class FormsPage extends BasePage {
  protected readonly path = 'forms';

  readonly form = this.page.getByTestId('registration-form');
  readonly firstName = this.page.getByTestId('first-name');
  readonly lastName = this.page.getByTestId('last-name');
  readonly email = this.page.getByTestId('email');
  readonly password = this.page.getByTestId('password');
  readonly passwordStrength = this.page.getByTestId('password-strength');
  readonly birthDate = this.page.getByTestId('birth-date');
  readonly postalCode = this.page.getByTestId('postal-code');
  readonly phonePrefix = this.page.getByTestId('phone-prefix');
  readonly phone = this.page.getByTestId('phone');
  readonly contactTrigger = this.page.getByTestId('contact-select-trigger');
  readonly experience = this.page.getByTestId('experience');
  readonly experienceLabel = this.page.getByTestId('experience-label');
  readonly newsletter = this.page.getByTestId('newsletter');
  readonly cvUpload = this.page.getByTestId('cv-upload');
  readonly cvName = this.page.getByTestId('cv-name');
  readonly terms = this.page.getByTestId('terms');
  readonly submitButton = this.page.getByTestId('submit');
  readonly resetButton = this.page.getByTestId('reset');
  readonly success = this.page.getByTestId('form-success');
  readonly result = this.page.getByTestId('form-result');

  /** The comments textarea has no test id on purpose — locate it via its accessible role. */
  readonly comments = this.page.getByRole('textbox', { name: /comments|kommentare|commentaires|commenti/i });

  genderRadio(value: RegistrationData['gender']): Locator {
    return this.page.locator(`input[name="gender"][value="${value}"]`);
  }

  interestCheckbox(value: string): Locator {
    return this.page.locator(`input[name="interests"][value="${value}"]`);
  }

  fieldError(field: string): Locator {
    return this.page.getByTestId(`error-${field}`);
  }

  /** Custom (non-native) dropdown: open it and click an option by its visible label. */
  @step((label: string) => `Choose contact "${label}"`)
  async chooseContact(label: string) {
    await this.contactTrigger.click();
    await this.page.getByRole('option', { name: label, exact: true }).click();
  }

  @step((data: RegistrationData) => `Fill in the registration for ${data.firstName} ${data.lastName}`)
  async fill(data: RegistrationData) {
    await this.firstName.fill(data.firstName);
    await this.lastName.fill(data.lastName);
    await this.email.fill(data.email);
    await this.password.fill(data.password);

    if (data.birthDate) await this.birthDate.fill(data.birthDate);

    await this.postalCode.fill(data.postalCode);

    if (data.phone) await this.phone.fill(data.phone);

    await this.genderRadio(data.gender).check();
    for (const interest of data.interests ?? []) await this.interestCheckbox(interest).check();

    if (data.contact) {
      await this.contactTrigger.click();
      await this.page
        .getByRole('listbox')
        .getByRole('option')
        .nth(['email', 'phone', 'post'].indexOf(data.contact))
        .click();
    }

    if (data.experience !== undefined) await this.experience.fill(String(data.experience));

    if (data.newsletter) await this.newsletter.click();

    if (data.cv) await this.cvUpload.setInputFiles(data.cv);

    if (data.comments) await this.comments.fill(data.comments);

    if (data.acceptTerms) await this.terms.check();
  }

  @step('Submit the registration')
  async submit() {
    await this.submitButton.click();
  }

  async resultJson<T = Record<string, unknown>>(): Promise<T> {
    return JSON.parse((await this.result.textContent()) ?? '{}') as T;
  }
}
