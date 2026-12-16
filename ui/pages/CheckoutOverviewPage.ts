import type { Locator, Page } from '@playwright/test';
import { readProductLines } from './readProductLines';
import type { ProductLine } from './types';

export class CheckoutOverviewPage {
  readonly items: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly finishButton: Locator;

  constructor(page: Page) {
    this.items = page.getByTestId('inventory-item');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.finishButton = page.getByTestId('finish');
  }

  async getItems(): Promise<ProductLine[]> {
    return readProductLines(this.items);
  }

  async getSubtotalText(): Promise<string> {
    return this.subtotalLabel.innerText();
  }

  async getTaxText(): Promise<string> {
    return this.taxLabel.innerText();
  }

  async getTotalText(): Promise<string> {
    return this.totalLabel.innerText();
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }
}
