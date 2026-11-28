import { expect, test } from '@playwright/test';

import { step } from '@utils/step';

import { BaseFlow } from './BaseFlow';

export interface AddedProduct {
  id: string;
  name: string;
  /** Unit price the customer pays (after discount). */
  price: number;
  quantity: number;
  size?: string;
  color?: string;
}

/**
 * Shopping steps that work with whatever the live catalog offers.
 * Every method discovers candidates first, so it never picks a sold-out product.
 */
export class ShoppingFlow extends BaseFlow {
  @step('Open the shop')
  async openShop() {
    await this.pages.shopPage.open();
    await this.pages.shopPage.waitForProducts();
  }

  /** Adds an in-stock product that needs no options, straight from the grid. */
  @step((quantity = 1) => `Add an in-stock product to the cart ×${quantity}`)
  async addAnyInStockProduct(quantity = 1): Promise<AddedProduct> {
    const { shopPage } = this.pages;
    const [id] = await shopPage.directlyAddableProductIds();

    if (!id) test.skip(true, 'No in-stock product can be added straight from the shop');

    const card = await shopPage.card(id).read();

    await shopPage.addToCart(id, quantity);

    return { id, name: card.name, price: card.price, quantity };
  }

  /** The cheapest directly addable product below a price limit (e.g. the free-shipping threshold). */
  @step((limit: number) => `Add the cheapest product below ${limit}`)
  async addCheapestProductBelow(limit: number): Promise<AddedProduct> {
    const { shopPage } = this.pages;
    const ids = await shopPage.directlyAddableProductIds();
    const priced = await Promise.all(ids.map(async (id) => ({ id, price: await shopPage.card(id).priceAmount() })));
    const cheapest = priced.filter((p) => p.price < limit).sort((a, b) => a.price - b.price)[0];

    if (!cheapest) test.skip(true, `No addable product below ${limit}`);

    const card = await shopPage.card(cheapest.id).read();

    await shopPage.addToCart(cheapest.id);

    return { id: cheapest.id, name: card.name, price: card.price, quantity: 1 };
  }

  /**
   * Opens an in-stock product that has sizes/colours (from the grid card), chooses the first
   * available options and adds it. Returns null when the catalog has no such product.
   */
  @step((quantity = 1, productId?: string) => `Add ${productId ?? 'a product'} with options ×${quantity}`)
  async addProductWithOptions(quantity = 1, productId?: string): Promise<AddedProduct | null> {
    const { shopPage, productPage } = this.pages;
    const id = productId ?? (await shopPage.productIdsWithOptions())[0];

    if (!id) return null;

    await shopPage.card(id).chooseOptionsLink.click();
    const chosen = await productPage.chooseAvailableOptions();

    if (quantity > 1) await productPage.quantity.set(quantity);

    const name = (await productPage.title.textContent())?.trim() ?? '';
    const price = await productPage.priceAmount();

    await productPage.addButton.click();
    await expect(productPage.addedToast).toBeVisible();

    return { id, name, price, quantity, ...chosen };
  }

  @step('Open the cart')
  async openCart() {
    await this.pages.cartPage.open();
  }
}
