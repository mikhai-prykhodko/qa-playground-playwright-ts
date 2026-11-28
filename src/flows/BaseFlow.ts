import type { Page } from '@playwright/test';

import type { MarketContext } from '@pages/BasePage';
import type { CartPage } from '@pages/CartPage';
import type { CheckoutPage } from '@pages/CheckoutPage';
import type { HomePage } from '@pages/HomePage';
import type { LoginPage } from '@pages/LoginPage';
import type { ProductPage } from '@pages/ProductPage';
import type { ShopPage } from '@pages/ShopPage';

/** The page objects a flow may combine. */
export interface FlowPages {
  page: Page;
  ctx: MarketContext;
  homePage: HomePage;
  shopPage: ShopPage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  loginPage: LoginPage;
}

/**
 * Flows are the layer above page objects: business steps ("add any product in stock",
 * "complete checkout") composed from several pages. Journeys in specs/e2e read as flows;
 * features in specs/features use page objects directly.
 *
 * The only constructor lives here; flows declare methods only.
 */
export abstract class BaseFlow {
  constructor(protected readonly pages: FlowPages) {}
}
