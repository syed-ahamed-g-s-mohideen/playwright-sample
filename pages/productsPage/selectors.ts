import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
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
    // Price label of one product, by its name
    price: (name: string) =>
        page.getByTestId('inventory-item').filter({ hasText: name }).getByTestId('inventory-item-price'),
    // "Add to cart" button of one product, by its name
    addToCart: (name: string) =>
        page.getByTestId('inventory-item').filter({ hasText: name }).getByRole('button', { name: 'Add to cart' }),
});

export default selectors;
