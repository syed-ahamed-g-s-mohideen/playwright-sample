import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    title: page.getByTestId('title'), // "Your Cart"
    names: page.getByTestId('inventory-item-name'), // Products in the cart
    checkout: page.getByRole('button', { name: 'Checkout' }), // Starts the checkout
    continueShopping: page.getByRole('button', { name: 'Continue Shopping' }), // Back to the list
    // "Remove" button of one product, by its name
    remove: (name: string) =>
        page.getByTestId('inventory-item').filter({ hasText: name }).getByRole('button', { name: 'Remove' }),
});

export default selectors;
