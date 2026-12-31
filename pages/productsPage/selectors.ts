import type { Page } from '@playwright/test';

/**
 * Product list locators.
 * @param page - Browser page.
 * @returns Locators.
 */
const selectors = (page: Page) => {
    /**
     * Locates a product's card.
     * @param name - Product name.
     * @returns Card.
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
         * Locates a product's price.
         * @param name - Product name.
         * @returns Label.
         */
        price: (name: string) => card(name).getByTestId('inventory-item-price'),
        /**
         * Locates a product's "Add to cart" button.
         * @param name - Product name.
         * @returns Button.
         */
        addToCart: (name: string) => card(name).getByRole('button', { name: 'Add to cart' }),
        /**
         * Locates a product's "Remove" button.
         * @param name - Product name.
         * @returns Button.
         */
        remove: (name: string) => card(name).getByRole('button', { name: 'Remove' }),
    };
};

export default selectors;
