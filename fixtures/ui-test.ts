import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login-page';
import { ProductsPage } from '../pages/products-page';
import { USERS } from './users';

type Pages = {
  /** The sign-in page, already open. */
  loginPage: LoginPage;
  /** The product list, already signed in. */
  productsPage: ProductsPage;
};

export const test = base.extend<Pages>({
  loginPage: async ({ page }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.open();
    await use(loginPage);
  },
  productsPage: async ({ page, loginPage }, use) => {
    await loginPage.signIn(USERS.standard.username, USERS.standard.password);
    await use(new ProductsPage(page));
  },
});

export { expect } from '@playwright/test';
