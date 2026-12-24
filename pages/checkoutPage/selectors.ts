import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    firstName: page.locator('[data-test=firstName]'), // First name
    lastName: page.locator('[data-test=lastName]'), // Last name
    postalCode: page.locator('[data-test=postalCode]'), // Postal code
    continueButton: page.locator('[data-test=continue]'), // Goes to the overview
    error: page.locator('[data-test=error]'), // What is missing
    prices: page.locator('[data-test=inventory-item-price]'), // Price of each product in the overview
    subtotal: page.locator('[data-test=subtotal-label]'), // Sum of the products
    tax: page.locator('[data-test=tax-label]'), // Tax
    total: page.locator('[data-test=total-label]'), // What is paid
    finish: page.locator('[data-test=finish]'), // Places the order
    confirmation: page.locator('[data-test=complete-header]'), // Thank-you heading
});

export default selectors;
