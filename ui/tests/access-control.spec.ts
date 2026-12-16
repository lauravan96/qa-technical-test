import { test, expect } from '@playwright/test';
import { PASSWORD, USERS } from '../data/users';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';

// Regresión de autenticación y control de acceso (OBS-05, OBS-09, OBS-10, OBS-12).
// Sin la fixture de login: cada test parte sin sesión.

const LOGIN_URL = /saucedemo\.com\/$/;

test.describe('Control de acceso', () => {
  test('el login con campos vacíos muestra el error de usuario obligatorio', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.loginButton.click();

    await expect(loginPage.errorMessage).toHaveText('Epic sadface: Username is required');
    await expect(page).toHaveURL(LOGIN_URL);
  });

  test('locked_out_user no puede iniciar sesión y ve el mensaje de usuario bloqueado', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(USERS.lockedOut, PASSWORD);

    await expect(loginPage.errorMessage).toHaveText(
      'Epic sadface: Sorry, this user has been locked out.',
    );
    await expect(page).toHaveURL(LOGIN_URL);
  });

  test('entrar a /inventory.html sin sesión redirige al login con mensaje de acceso', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await page.goto('/inventory.html');

    await expect(page).toHaveURL(LOGIN_URL);
    await expect(loginPage.errorMessage).toHaveText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
  });

  test('al expirar la sesión (cookie borrada) la recarga lleva al login', async ({ page, context }) => {
    const loginPage = new LoginPage(page);
    const inventoryPage = new InventoryPage(page);
    await loginPage.goto();
    await loginPage.login(USERS.standard, PASSWORD);
    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(inventoryPage.title).toHaveText('Products');

    // Simula la expiración de 10 minutos (OBS-05) sin esperar.
    await context.clearCookies();
    await page.reload();

    await expect(page).toHaveURL(LOGIN_URL);
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loginPage.errorMessage).toContainText("You can only access '/inventory.html'");
  });
});
