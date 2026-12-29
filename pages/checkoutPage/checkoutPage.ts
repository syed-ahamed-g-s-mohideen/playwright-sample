import { expect, type Page } from '@playwright/test';
import { readCents, toCents, verifyPath } from '@utils/playwrightUtils';
import selectors from './selectors';

type Customer = { firstName: string; lastName: string; postalCode: string };

// Sales tax rate applied by Sauce Demo on checkout overview.
const TAX_RATE = 0.08;

/**
 * The three checkout steps: details, overview and confirmation.
 */
export class CheckoutPage {
    private readonly selectors: ReturnType<typeof selectors>;

    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the details step. The browser must already be signed in.
     */
    async open() {
        await this.page.goto('/checkout-step-one.html');
    }

    /**
     * Verifies that the details form is shown.
     */
    async verifyOpen() {
        await verifyPath(this.page, '/checkout-step-one.html');
        await expect(this.selectors.firstName).toBeVisible();
    }

    /**
     * Fills the details and continues. An empty value leaves that box empty.
     * @param customer - Who the order is for.
     */
    async enterDetails(customer: Customer) {
        await this.fillDetails(customer);
        await this.selectors.continueButton.click();
    }

    /**
     * Fills the details and stays on the form.
     * @param customer - Who the order is for.
     */
    async fillDetails({ firstName, lastName, postalCode }: Customer) {
        await this.selectors.firstName.fill(firstName);
        await this.selectors.lastName.fill(lastName);
        await this.selectors.postalCode.fill(postalCode);
    }

    /**
     * Verifies what the last name box holds.
     * @param value - Expected content.
     */
    async verifyLastName(value: string) {
        await expect(this.selectors.lastName).toHaveValue(value);
    }

    /**
     * Verifies which detail stopped the checkout.
     * @param field - Name the page gives the missing detail.
     */
    async verifyMissing(field: string) {
        await expect(this.selectors.error).toHaveText(`Error: ${field} is required`);
    }

    /**
     * Verifies that the overview lists the expected prices in whole cents, applies the expected tax rate,
     * and sums to the total.
     * @param expectedPrices - Expected price of each line in cents, in page order.
     * @param taxRate - Expected tax rate as a decimal fraction.
     */
    async verifyTotals(expectedPrices: number[], taxRate = TAX_RATE) {
        await verifyPath(this.page, '/checkout-step-two.html');
        // The amounts are read once, so every line has to be on screen first.
        await expect(this.selectors.prices).toHaveCount(expectedPrices.length);

        const prices = await readCents(this.selectors.prices);
        const subtotal = toCents(await this.selectors.subtotal.innerText());
        const tax = toCents(await this.selectors.tax.innerText());
        const total = toCents(await this.selectors.total.innerText());

        const expectedSubtotal = expectedPrices.reduce((sum, price) => sum + price, 0);
        const expectedTax = Math.round(expectedSubtotal * taxRate);

        expect(prices).toEqual(expectedPrices);
        expect(subtotal).toBe(expectedSubtotal);
        expect(tax).toBe(expectedTax);
        expect(total).toBe(expectedSubtotal + expectedTax);
    }

    /**
     * Places the order.
     */
    async finish() {
        await this.selectors.finish.click();
    }

    /**
     * Verifies that the order was accepted.
     */
    async verifyComplete() {
        await verifyPath(this.page, '/checkout-complete.html');
        await expect(this.selectors.confirmation).toHaveText('Thank you for your order!');
    }
}
