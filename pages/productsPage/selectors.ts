import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    title: page.locator('[data-test=title]'), // "Products"
    items: page.locator('[data-test=inventory-item]'), // One card per product
    names: page.locator('[data-test=inventory-item-name]'), // Product names, in list order
    prices: page.locator('[data-test=inventory-item-price]'), // Product prices, in list order
    pictures: page.locator('[data-test=inventory-list] img'), // Product photos
    sort: page.locator('[data-test=product-sort-container]'), // Sort list
    cartLink: page.locator('[data-test=shopping-cart-link]'), // Opens the cart
    cartCount: page.locator('[data-test=shopping-cart-badge]'), // Number of products in the cart
    menuButton: page.locator('#react-burger-menu-btn'), // Opens the side menu
    logout: page.locator('[data-test=logout-sidebar-link]'), // "Logout" in the side menu
    /**
     * "Add to cart" button of one product.
     * @param name - Product name as listed.
     * @returns The button.
     */
    addToCart: (name: string) =>
        page.locator('[data-test=inventory-item]', { hasText: name }).locator('button[data-test^=add-to-cart]'),
});

export default selectors;
