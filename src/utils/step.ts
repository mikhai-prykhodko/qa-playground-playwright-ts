import { test } from '@playwright/test';

type Title<This, Args extends unknown[]> = string | ((this: This, ...args: Args) => string);

/**
 * Method decorator: runs a page-object, component or flow method as a test.step, so the HTML
 * report and trace show business actions ("Add p-jacket to the cart ×2") with the clicks and
 * assertions nested under them, instead of a flat list of low-level calls.
 *
 *   @step((productId: string, times = 1) => `Add ${productId} to the cart ×${times}`)
 *   async addToCart(productId: string, times = 1) { … }
 *
 * The title gets the method's arguments (and `this` when written as a function). Never put
 * secrets in it: titles end up in reports and CI logs. Without a title, the method name is used.
 * Decorate actions and discovery queries; not locator helpers or per-element reads that run in
 * loops (they would flood the report).
 */
export function step<This, Args extends unknown[], Return>(title?: Title<This, Args>) {
  return function (
    method: (this: This, ...args: Args) => Promise<Return>,
    context: ClassMethodDecoratorContext<This, (this: This, ...args: Args) => Promise<Return>>,
  ) {
    return function (this: This, ...args: Args): Promise<Return> {
      const name = typeof title === 'function' ? title.call(this, ...args) : (title ?? humanize(String(context.name)));

      return test.step(name, () => method.call(this, ...args));
    };
  };
}

/** addAnyInStockProduct → "Add any in stock product" */
function humanize(methodName: string): string {
  const words = methodName.replace(/([A-Z])/g, ' $1').toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
}
