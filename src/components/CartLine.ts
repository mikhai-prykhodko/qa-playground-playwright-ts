import { BaseComponent } from './BaseComponent';
import { QuantityStepper } from './QuantityStepper';

/**
 * One cart line. The app renders the same component in the header mini-cart and on the
 * cart page, so it must always be created from a container-scoped locator.
 */
export class CartLine extends BaseComponent {
  readonly name = this.root.getByTestId('line-name');
  readonly variant = this.root.getByTestId('line-variant');
  readonly unitPrice = this.root.getByTestId('line-unit-price');
  readonly total = this.root.getByTestId('line-total');
  readonly removeButton = this.root.getByTestId('line-remove');
  readonly stepper = new QuantityStepper(this.root.getByTestId('quantity-stepper'));

  async totalAmount(): Promise<number> {
    return Number(await this.total.getAttribute('data-amount'));
  }
}
