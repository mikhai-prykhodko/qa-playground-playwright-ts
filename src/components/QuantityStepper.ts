import { step } from '@utils/step';

import { BaseComponent } from './BaseComponent';

/** − [ n ] +  control. Root: [data-testid="quantity-stepper"] inside a buy box, mini-cart or cart line. */
export class QuantityStepper extends BaseComponent {
  readonly decreaseButton = this.root.getByTestId('quantity-decrease');
  readonly increaseButton = this.root.getByTestId('quantity-increase');
  readonly input = this.root.getByTestId('quantity-input');

  async value(): Promise<number> {
    return Number(await this.input.inputValue());
  }

  @step((quantity: number) => `Set the quantity to ${quantity}`)
  async set(quantity: number) {
    await this.input.fill(String(quantity));
  }
}
