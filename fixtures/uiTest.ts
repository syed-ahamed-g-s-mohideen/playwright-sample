import { test as base } from '@playwright/test';
import { CartPage } from '@pages/cartPage/cartPage';
import { CheckoutPage } from '@pages/checkoutPage/checkoutPage';
import { LoginPage } from '@pages/loginPage/loginPage';
import { ProductsPage } from '@pages/productsPage/productsPage';

type Pages = {
    loginPage: LoginPage;
    productsPage: ProductsPage;
    cartPage: CartPage;
    checkoutPage: CheckoutPage;
};

export const test = base.extend<Pages>({
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    productsPage: async ({ page }, use) => {
        await use(new ProductsPage(page));
    },
    cartPage: async ({ page }, use) => {
        await use(new CartPage(page));
    },
    checkoutPage: async ({ page }, use) => {
        await use(new CheckoutPage(page));
    },
});

export { expect } from '@playwright/test';
