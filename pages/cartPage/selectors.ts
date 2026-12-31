import type { Page } from '@playwright/test';

/**
 * Cart locators.
 * @param page - Browser page.
 * @returns Locators.
 */
const selectors = (page: Page) => ({
    title: page.getByTestId('title'), // "Your Cart"
    names: page.getByTestId('inventory-item-name'), // Products in the cart
    quantities: page.getByTestId('item-quantity'), // Pieces of each product
    prices: page.getByTestId('inventory-item-price'), // Price of each product
    cartCount: page.getByTestId('shopping-cart-badge'), // Number of products in the cart
    checkout: page.getByRole('button', { name: 'Checkout' }), // Starts the checkout
    continueShopping: page.getByRole('button', { name: 'Continue Shopping' }), // Back to the list
    /**
     * Locates a product's "Remove" button.
     * @param name - Product name.
     * @returns Button.
     */
    remove: (name: string) =>
        page.getByTestId('inventory-item').filter({ hasText: name }).getByRole('button', { name: 'Remove' }),
});

export default selectors;
