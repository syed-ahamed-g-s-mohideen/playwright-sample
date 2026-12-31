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
    /**
     * Hands a test the sign-in page.
     * @param fixtures - Playwright's own fixtures.
     * @param fixtures.page - The browser page.
     * @param use - Runs the test with the page object.
     */
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    /**
     * Hands a test the product list.
     * @param fixtures - Playwright's own fixtures.
     * @param fixtures.page - The browser page.
     * @param use - Runs the test with the page object.
     */
    productsPage: async ({ page }, use) => {
        await use(new ProductsPage(page));
    },
    /**
     * Hands a test the cart.
     * @param fixtures - Playwright's own fixtures.
     * @param fixtures.page - The browser page.
     * @param use - Runs the test with the page object.
     */
    cartPage: async ({ page }, use) => {
        await use(new CartPage(page));
    },
    /**
     * Hands a test the checkout steps.
     * @param fixtures - Playwright's own fixtures.
     * @param fixtures.page - The browser page.
     * @param use - Runs the test with the page object.
     */
    checkoutPage: async ({ page }, use) => {
        await use(new CheckoutPage(page));
    },
});

export { expect } from '@playwright/test';
