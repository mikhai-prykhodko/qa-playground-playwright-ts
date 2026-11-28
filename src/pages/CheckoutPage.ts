import type { Locator } from '@playwright/test';

import { step } from '@utils/step';

import { BasePage } from './BasePage';

export interface Address {
  fullName?: string;
  street: string;
  postal: string;
  city: string;
}

export class CheckoutPage extends BasePage {
  protected readonly path = 'checkout';

  readonly fullName = this.page.getByTestId('checkout-fullName');
  readonly street = this.page.getByTestId('checkout-street');
  readonly postal = this.page.getByTestId('checkout-postal');
  readonly city = this.page.getByTestId('checkout-city');
  readonly paymentOptions = this.page.getByTestId('payment-methods').getByRole('radio');
  readonly total = this.page.getByTestId('checkout-total');
  readonly placeOrderButton = this.page.getByTestId('place-order');
  readonly confirmation = this.page.getByTestId('order-confirmation');
  readonly orderNumber = this.page.getByTestId('order-number');

  payment(method: string): Locator {
    return this.page.getByTestId(`payment-${method}`);
  }

  error(field: string): Locator {
    return this.page.getByTestId(`checkout-error-${field}`);
  }

  @step('Read the offered payment methods')
  async paymentMethods(): Promise<string[]> {
    return this.paymentOptions.evaluateAll((inputs) => inputs.map((i) => (i as HTMLInputElement).value));
  }

  @step((address: Address) => `Fill in the address (${address.city})`)
  async fillAddress(address: Address) {
    if (address.fullName !== undefined) await this.fullName.fill(address.fullName);

    await this.street.fill(address.street);
    await this.postal.fill(address.postal);
    await this.city.fill(address.city);
  }

  @step((_address: Address, payment: string) => `Place the order, pay with ${payment}`)
  async placeOrder(address: Address, payment: string) {
    await this.fillAddress(address);
    await this.payment(payment).check();
    await this.placeOrderButton.click();
  }
}
