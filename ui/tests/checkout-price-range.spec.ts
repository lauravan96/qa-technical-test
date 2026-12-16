import { test, expect } from '../fixtures/app.fixture';
import { VALID_CUSTOMER } from '../data/users';
import type { ProductLine } from '../pages/types';
import { sumCents, taxCents, toCents } from '../utils/money';

const byName = (a: ProductLine, b: ProductLine) => a.name.localeCompare(b.name);

test.describe('Flujo 1: compra del producto más barato y el más caro', () => {
  test('ordena por precio, compra el más barato y el más caro y los montos del checkout cuadran', async ({
    page,
    inventoryPage,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
    checkoutCompletePage,
  }) => {
    await inventoryPage.sortBy('lohi');
    await expect(inventoryPage.sortSelect).toHaveValue('lohi');
    await expect(inventoryPage.activeSortOption).toHaveText('Price (low to high)');
    await expect(inventoryPage.items.first()).toBeVisible();

    const products = await inventoryPage.getProducts();
    expect(products.length).toBeGreaterThanOrEqual(2);

    // Orden no decreciente: no se asume orden entre precios iguales (OBS-11).
    const prices = products.map((p) => p.priceCents);
    for (let i = 1; i < prices.length; i++) {
      expect(prices[i]!, `precio en la posición ${i}`).toBeGreaterThanOrEqual(prices[i - 1]!);
    }

    // Se eligen leyendo los precios, no por nombre.
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const cheapest = products.find((p) => p.priceCents === minPrice)!;
    const mostExpensive = products.find((p) => p.priceCents === maxPrice)!;
    const selected = [cheapest, mostExpensive];

    for (const product of selected) {
      await inventoryPage.addToCart(product.name);
    }
    await expect(inventoryPage.header.cartBadge).toHaveText(String(selected.length));

    await inventoryPage.header.openCart();
    await expect(cartPage.items).toHaveCount(selected.length);
    await cartPage.checkout();

    await checkoutInfoPage.fill(VALID_CUSTOMER);
    await checkoutInfoPage.continue();
    await expect(page).toHaveURL(/\/checkout-step-two\.html$/);
    await expect(checkoutOverviewPage.items).toHaveCount(selected.length);

    const overviewItems = await checkoutOverviewPage.getItems();
    expect([...overviewItems].sort(byName)).toEqual([...selected].sort(byName));

    // Oráculo calculado en el código, en centavos; Item total se parsea numéricamente
    // (redondeado a centavos) para validar el cálculo y no el formato (ver UI-01).
    const expectedSubtotal = sumCents(selected.map((p) => p.priceCents));
    const expectedTax = taxCents(expectedSubtotal);

    const subtotal = toCents(await checkoutOverviewPage.getSubtotalText());
    const tax = toCents(await checkoutOverviewPage.getTaxText());
    const total = toCents(await checkoutOverviewPage.getTotalText());

    expect(subtotal, 'Item total').toBe(expectedSubtotal);
    expect(tax, 'Tax (8 % redondeado)').toBe(expectedTax);
    expect(total, 'Item total + Tax = Total').toBe(subtotal + tax);
    expect(total, 'Total esperado').toBe(expectedSubtotal + expectedTax);

    await checkoutOverviewPage.finish();
    await expect(page).toHaveURL(/\/checkout-complete\.html$/);
    await expect(checkoutCompletePage.completeHeader).toHaveText('Thank you for your order!');
  });
});
