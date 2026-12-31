import type { Page } from '@playwright/test';

/**
 * The parts of the three checkout steps.
 * @param page - The page under test.
 * @returns A locator for each part.
 */
const selectors = (page: Page) => ({
    firstName: page.getByTestId('firstName'),
    lastName: page.getByTestId('lastName'),
    postalCode: page.getByTestId('postalCode'),
    continueButton: page.getByRole('button', { name: 'Continue' }), // Goes to the overview
    cancel: page.getByTestId('cancel'), // Leaves the checkout
    error: page.getByTestId('error'), // What is missing
    dismissError: page.getByTestId('error-button'), // Closes the reason
    names: page.getByTestId('inventory-item-name'), // Products in the overview
    quantities: page.getByTestId('item-quantity'), // Pieces of each product in the overview
    prices: page.getByTestId('inventory-item-price'), // Price of each product in the overview
    payment: page.getByTestId('payment-info-value'), // How it is paid
    shipping: page.getByTestId('shipping-info-value'), // How it is sent
    subtotal: page.getByTestId('subtotal-label'), // Sum of the products
    tax: page.getByTestId('tax-label'),
    total: page.getByTestId('total-label'), // What is paid
    finish: page.getByRole('button', { name: 'Finish' }), // Places the order
    confirmation: page.getByTestId('complete-header'), // Thank-you heading
    confirmationText: page.getByTestId('complete-text'), // What happens next
    backHome: page.getByTestId('back-to-products'), // Back to the list after the order
    cartCount: page.getByTestId('shopping-cart-badge'), // Number of products in the cart
});

export default selectors;
