import type { Locator } from '@playwright/test';

import { BasePage } from './BasePage';

/**
 * Legacy account tools: no test ids, no labels, generated class names.
 * This page object deliberately shows CSS and XPath strategies — each with the reason
 * it is needed here. Prefer role/label locators wherever the markup allows them.
 */
export class LegacyPage extends BasePage {
  protected readonly path = 'legacy';

  // ---------------------------------------------------------------- order history (table)

  /** CSS + Playwright text pseudo-class: the table whose <caption> says "Order history". */
  readonly orderTable = this.page.locator('table.tbl:has(> caption:text-is("Order history"))');
  /** Direct rows only (`:scope >`): the nested item tables inside detail rows are excluded. */
  readonly orderRows = this.orderTable.locator(':scope > tbody > tr.ordr');
  readonly lifetimeTotal = this.orderTable.locator('tfoot td.num');

  /** XPath: the row whose FIRST cell is the order number. */
  orderRow(orderNo: string): Locator {
    return this.page.locator(
      `xpath=//table[caption[normalize-space()='Order history']]/tbody/tr[td[1][normalize-space()='${orderNo}']]`,
    );
  }

  /**
   * XPath: a cell by row AND column header text — the column index is computed from the
   * header (count of preceding <th> + 1), so the test survives reordered columns.
   */
  orderCell(orderNo: string, column: string): Locator {
    return this.orderRow(orderNo).locator(
      `xpath=td[count(ancestor::table[1]/thead/tr/th[normalize-space()='${column}']/preceding-sibling::th) + 1]`,
    );
  }

  /** XPath axis: the details row is the row FOLLOWING the order row. */
  detailsRow(orderNo: string): Locator {
    return this.orderRow(orderNo).locator('xpath=following-sibling::tr[1][contains(@class, "dt")]');
  }

  /** The nested items table inside a details row. */
  detailItems(orderNo: string): Locator {
    return this.detailsRow(orderNo).locator('table tbody tr');
  }

  /** Role + name inside a CSS-scoped row: the "Details"/"Hide" link and the "Reorder" button. */
  detailsLink(orderNo: string): Locator {
    return this.orderRow(orderNo).getByRole('link', { name: /Details|Hide/ });
  }

  reorderButton(orderNo: string): Locator {
    return this.orderRow(orderNo).getByRole('button', { name: 'Reorder' });
  }

  readonly reorderMessage = this.page.locator('.legacy__block .msg-ok').first();

  // ---------------------------------------------------------------- newsletter (no labels)

  readonly newsletter = this.page.locator('form[name="newsletter"]');
  /** CSS attribute selector: no <label>, so getByLabel cannot work. */
  readonly email = this.newsletter.locator('input[name="email"]');
  /** XPath from the caption text in the neighbouring cell — useful when even `name` is missing. */
  readonly nameByCaption = this.newsletter.locator(
    "xpath=.//td[normalize-space()='Name:']/following-sibling::td[1]/input",
  );

  readonly frequency = this.newsletter.locator('select[name="freq"]');
  readonly agree = this.newsletter.locator('input[type="checkbox"][name="agree"]');
  /** <input type="submit" value="…"> has role "button" with its value as the name. */
  readonly subscribeButton = this.newsletter.getByRole('button', { name: 'Subscribe' });
  readonly clearButton = this.newsletter.getByRole('button', { name: 'Clear' });
  /** The message sits AFTER the form: adjacent-sibling combinator. */
  readonly message = this.page.locator('form[name="newsletter"] + .msg');

  // ---------------------------------------------------------------- third-party chat widget

  /** Class names are random per page load — only ARIA and the title are stable. */
  readonly chatBubble = this.page.getByRole('button', { name: /support chat/i });
  readonly chatDialog = this.page.getByRole('dialog', { name: 'Support chat' });
  readonly chatLog = this.chatDialog.getByRole('log');
  readonly chatInput = this.chatDialog.getByPlaceholder('Type a message…');
  readonly chatSend = this.chatDialog.getByRole('button', { name: 'Send message' });
}
