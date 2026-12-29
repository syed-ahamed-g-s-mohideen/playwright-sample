import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    firstName: page.getByTestId('firstName'),
    lastName: page.getByTestId('lastName'),
    postalCode: page.getByTestId('postalCode'),
    continueButton: page.getByRole('button', { name: 'Continue' }), // Goes to the overview
    error: page.getByTestId('error'), // What is missing
    prices: page.getByTestId('inventory-item-price'), // Price of each product in the overview
    subtotal: page.getByTestId('subtotal-label'), // Sum of the products
    tax: page.getByTestId('tax-label'),
    total: page.getByTestId('total-label'), // What is paid
    finish: page.getByRole('button', { name: 'Finish' }), // Places the order
    confirmation: page.getByTestId('complete-header'), // Thank-you heading
});

export default selectors;
