import type { Page } from '@playwright/test';

/**
 * The parts of the product list.
 * @param page - The page under test.
 * @returns A locator for each part, or a function that finds the part of one product.
 */
const selectors = (page: Page) => {
    /**
     * Finds the card of one product.
     * @param name - Product name as listed.
     * @returns The card.
     */
    const card = (name: string) => page.getByTestId('inventory-item').filter({ hasText: name });

    return {
        title: page.getByTestId('title'), // "Products"
        items: page.getByTestId('inventory-item'), // One card per product
        names: page.getByTestId('inventory-item-name'), // Product names, in list order
        prices: page.getByTestId('inventory-item-price'), // Product prices, in list order
        pictures: page.getByTestId('inventory-list').getByRole('img'), // Product photos
        sort: page.getByTestId('product-sort-container'), // Sort list
        cartLink: page.getByTestId('shopping-cart-link'), // Opens the cart
        cartCount: page.getByTestId('shopping-cart-badge'), // Number of products in the cart
        menuButton: page.getByRole('button', { name: 'Open Menu' }), // Opens the side menu
        logout: page.getByRole('button', { name: 'Logout' }), // "Logout" in the side menu
        loginButton: page.getByRole('button', { name: 'Login' }), // Shown once signed out
        /**
         * Finds the price label of one product.
         * @param name - Product name as listed.
         * @returns The label.
         */
        price: (name: string) => card(name).getByTestId('inventory-item-price'),
        /**
         * Finds the "Add to cart" button of one product.
         * @param name - Product name as listed.
         * @returns The button.
         */
        addToCart: (name: string) => card(name).getByRole('button', { name: 'Add to cart' }),
        /**
         * Finds the "Remove" button of one product.
         * @param name - Product name as listed.
         * @returns The button.
         */
        remove: (name: string) => card(name).getByRole('button', { name: 'Remove' }),
    };
};

export default selectors;
