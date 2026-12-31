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
     * Provides the sign-in page.
     * @param fixtures - Built-in fixtures.
     * @param fixtures.page - Browser page.
     * @param use - Runs the test.
     */
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    /**
     * Provides the product list.
     * @param fixtures - Built-in fixtures.
     * @param fixtures.page - Browser page.
     * @param use - Runs the test.
     */
    productsPage: async ({ page }, use) => {
        await use(new ProductsPage(page));
    },
    /**
     * Provides the cart.
     * @param fixtures - Built-in fixtures.
     * @param fixtures.page - Browser page.
     * @param use - Runs the test.
     */
    cartPage: async ({ page }, use) => {
        await use(new CartPage(page));
    },
    /**
     * Provides the checkout.
     * @param fixtures - Built-in fixtures.
     * @param fixtures.page - Browser page.
     * @param use - Runs the test.
     */
    checkoutPage: async ({ page }, use) => {
        await use(new CheckoutPage(page));
    },
});

export { expect } from '@playwright/test';
