import type { Locator } from '@playwright/test';
import { toCents } from '../utils/money';
import type { ProductLine } from './types';

/** Reads name and price of every item row (inventory, cart and overview share the same markup). */
export async function readProductLines(items: Locator): Promise<ProductLine[]> {
  const lines: ProductLine[] = [];
  for (const item of await items.all()) {
    const name = (await item.getByTestId('inventory-item-name').innerText()).trim();
    const price = await item.getByTestId('inventory-item-price').innerText();
    lines.push({ name, priceCents: toCents(price) });
  }
  return lines;
}
