import { expect } from '@playwright/test';

import { ADDRESSES } from '@data/addresses';
import { type UserKey, USERS } from '@data/users';
import type { Address } from '@pages/CheckoutPage';
import { step } from '@utils/step';

import { BaseFlow } from './BaseFlow';

export interface PlacedOrder {
  orderNumber: string;
  payment: string;
}

/** From the cart to the order confirmation. */
export class CheckoutFlow extends BaseFlow {
  /** Clicks "checkout" on the cart page; anonymous users end up on the login page. */
  @step('Start checkout from the cart')
  async startFromCart() {
    await this.pages.cartPage.checkoutButton.click();
  }

  /** On the login page reached via the checkout redirect: log in and land back on checkout. */
  @step((user: UserKey = 'standard') => `Log in as ${user} when asked`)
  async loginWhenAsked(user: UserKey = 'standard') {
    const { loginPage, page } = this.pages;

    await expect(page).toHaveURL(/\/login\?redirect=/);
    await loginPage.login(USERS[user].username, USERS[user].password);
    await expect(page).toHaveURL(/\/checkout$/);
  }

  /** Fills the address, picks a payment method (default: the market's last one) and places the order. */
  @step('Place the order')
  async placeOrder(options: { address?: Address; payment?: string } = {}): Promise<PlacedOrder> {
    const { checkoutPage, ctx } = this.pages;
    const payment = options.payment ?? ctx.data.payments[ctx.data.payments.length - 1];

    await checkoutPage.placeOrder(options.address ?? ADDRESSES[ctx.market], payment);
    await expect(checkoutPage.confirmation).toContainText(ctx.texts.checkout.success);
    const orderNumber = ((await checkoutPage.orderNumber.textContent()) ?? '').trim();

    return { orderNumber, payment };
  }
}
