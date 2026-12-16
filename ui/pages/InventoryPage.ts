import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from './components/HeaderComponent';
import { readProductLines } from './readProductLines';
import type { ProductLine } from './types';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage {
  readonly header: HeaderComponent;
  readonly title: Locator;
  readonly sortSelect: Locator;
  readonly activeSortOption: Locator;
  readonly items: Locator;
  readonly addToCartButtons: Locator;
  readonly removeButtons: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.title = page.getByTestId('title');
    this.sortSelect = page.getByTestId('product-sort-container');
    this.activeSortOption = page.getByTestId('active-option');
    this.items = page.getByTestId('inventory-item');
    this.addToCartButtons = this.items.getByRole('button', { name: 'Add to cart' });
    this.removeButtons = this.items.getByRole('button', { name: 'Remove' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
  }

  async getProducts(): Promise<ProductLine[]> {
    return readProductLines(this.items);
  }

  item(name: string): Locator {
    return this.items.filter({
      has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }),
    });
  }

  itemButton(name: string): Locator {
    return this.item(name).getByRole('button');
  }

  async addToCart(name: string): Promise<void> {
    await this.item(name).getByRole('button', { name: 'Add to cart' }).click();
  }
}
