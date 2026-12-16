import { test, expect } from '../fixtures/app.fixture';
import { PASSWORD, USERS, VALID_CUSTOMER } from '../data/users';

// Defectos conocidos (documentation/manual-exploration-ui.md, sección 3).
// test.fail(): el test describe el comportamiento CORRECTO y hoy falla. Si el defecto
// se corrige, Playwright lo marca como "passed unexpectedly" y avisa para quitar el fail.

test.describe('Defectos conocidos', () => {
  test(
    'UI-01: Item total de Bike Light + Fleece Jacket se muestra exactamente como $59.98',
    {
      annotation: {
        type: 'issue',
        description: 'UI-01 Item total se muestra con error de coma flotante ($59.980000000000004)',
      },
    },
    async ({ page, inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage }) => {
      test.fail();
      await inventoryPage.addToCart('Sauce Labs Bike Light');
      await inventoryPage.addToCart('Sauce Labs Fleece Jacket');
      await inventoryPage.header.openCart();
      await cartPage.checkout();
      await checkoutInfoPage.fill(VALID_CUSTOMER);
      await checkoutInfoPage.continue();
      await expect(page).toHaveURL(/\/checkout-step-two\.html$/);

      await expect(checkoutOverviewPage.subtotalLabel).toHaveText('Item total: $59.98');
    },
  );

  test(
    'UI-02: el carrito queda vacío al cerrar sesión y entrar con otro usuario en el mismo navegador',
    {
      annotation: {
        type: 'issue',
        description: 'UI-02 El carrito persiste al cambiar de usuario (localStorage no se limpia en logout)',
      },
    },
    async ({ page, inventoryPage, loginPage, cartPage }) => {
      test.fail();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.addToCart('Sauce Labs Bike Light');
      await expect(inventoryPage.header.cartBadge).toHaveText('2');

      await inventoryPage.header.logout();
      await expect(loginPage.loginButton).toBeVisible();

      await loginPage.login(USERS.problem, PASSWORD);
      await expect(page).toHaveURL(/\/inventory\.html$/);

      // El contador del header no se muestra tras el cambio de usuario;
      // la fuga solo es visible al abrir el carrito.
      await expect(inventoryPage.header.cartBadge).toBeHidden();
      await inventoryPage.header.openCart();
      await expect(cartPage.items).toHaveCount(0);
    },
  );

  test(
    'UI-03: tras Reset App State los botones vuelven a "Add to cart" sin recargar',
    {
      annotation: {
        type: 'issue',
        description: 'UI-03 Reset App State vacía el carrito pero los botones siguen en "Remove"',
      },
    },
    async ({ inventoryPage }) => {
      test.fail();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.addToCart('Sauce Labs Onesie');
      await expect(inventoryPage.removeButtons).toHaveCount(2);

      await inventoryPage.header.resetAppState();

      await expect(inventoryPage.header.cartBadge).toBeHidden();
      await expect(inventoryPage.removeButtons).toHaveCount(0);
      await expect(inventoryPage.itemButton('Sauce Labs Backpack')).toHaveText('Add to cart');
      await expect(inventoryPage.itemButton('Sauce Labs Onesie')).toHaveText('Add to cart');
    },
  );

  test(
    'UI-04: el checkout rechaza First Name, Last Name y Zip con solo espacios',
    {
      annotation: {
        type: 'issue',
        description: 'UI-04 El checkout acepta campos obligatorios que solo tienen espacios',
      },
    },
    async ({ page, inventoryPage, cartPage, checkoutInfoPage }) => {
      test.fail();
      await inventoryPage.addToCart('Sauce Labs Backpack');
      await inventoryPage.header.openCart();
      await cartPage.checkout();

      await checkoutInfoPage.fill({ firstName: ' ', lastName: ' ', postalCode: ' ' });
      await checkoutInfoPage.continue();

      await expect(checkoutInfoPage.errorMessage).toBeVisible();
      await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
    },
  );
});
