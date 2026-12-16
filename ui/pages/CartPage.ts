import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from './components/HeaderComponent';
import { readProductLines } from './readProductLines';
import type { ProductLine } from './types';

export class CartPage {
  readonly header: HeaderComponent;
  readonly items: Locator;
  readonly itemNames: Locator;
  readonly checkoutButton: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.items = page.getByTestId('inventory-item');
    this.itemNames = this.items.getByTestId('inventory-item-name');
    this.checkoutButton = page.getByTestId('checkout');
  }

  async getItems(): Promise<ProductLine[]> {
    return readProductLines(this.items);
  }

  async removeItem(name: string): Promise<void> {
    await this.items
      .filter({ has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }) })
      .getByRole('button', { name: 'Remove' })
      .click();
  }

  async checkout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
