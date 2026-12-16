import { test, expect } from '../fixtures/app.fixture';

// Productos con precios distintos, para que el más caro no quede empatado.
const PRODUCTS = ['Sauce Labs Backpack', 'Sauce Labs Bike Light', 'Sauce Labs Bolt T-Shirt'];

test.describe('Flujo 2: carrito y validación del checkout', () => {
  test('quita el producto más caro del carrito y exige First Name al continuar sin datos', async ({
    page,
    inventoryPage,
    cartPage,
    checkoutInfoPage,
  }) => {
    for (const name of PRODUCTS) {
      await inventoryPage.addToCart(name);
    }
    await expect(inventoryPage.header.cartBadge).toHaveText('3');

    await inventoryPage.header.openCart();
    await expect(cartPage.items).toHaveCount(3);

    const cartItems = await cartPage.getItems();
    expect(cartItems.map((i) => i.name).sort()).toEqual([...PRODUCTS].sort());

    // Precondición de datos: el máximo es único.
    const maxPrice = Math.max(...cartItems.map((i) => i.priceCents));
    const atMax = cartItems.filter((i) => i.priceCents === maxPrice);
    expect(atMax, 'el precio máximo no debe estar empatado').toHaveLength(1);
    const mostExpensive = atMax[0]!;
    const remaining = cartItems.filter((i) => i !== mostExpensive);

    await cartPage.removeItem(mostExpensive.name);

    await expect(cartPage.header.cartBadge).toHaveText('2');
    await expect(cartPage.items).toHaveCount(2);
    await expect(cartPage.itemNames).not.toContainText([mostExpensive.name]);
    expect(await cartPage.getItems()).toEqual(remaining);

    await cartPage.checkout();
    await expect(page).toHaveURL(/\/checkout-step-one\.html$/);

    await checkoutInfoPage.continue();
    await expect(checkoutInfoPage.errorMessage).toHaveText('Error: First Name is required');
    await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
  });
});
