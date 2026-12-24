import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    title: page.locator('[data-test=title]'), // "Your Cart"
    names: page.locator('[data-test=inventory-item-name]'), // Products in the cart
    checkout: page.locator('[data-test=checkout]'), // Starts the checkout
    continueShopping: page.locator('[data-test=continue-shopping]'), // Back to the list
    /**
     * "Remove" button of one product.
     * @param name - Product name as listed.
     * @returns The button.
     */
    remove: (name: string) =>
        page.locator('[data-test=inventory-item]', { hasText: name }).locator('button[data-test^=remove]'),
});

export default selectors;
