import { expect, type Page } from '@playwright/test';
import { readAmounts, toAmount, verifyPath } from '@utils/playwrightUtils';
import selectors from './selectors';

type Customer = { firstName: string; lastName: string; postalCode: string };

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
     * Verifies that the sum matches the listed prices and that the total is the sum plus tax.
     * @param lines - How many products the overview must list.
     */
    async verifyTotals(lines: number) {
        await verifyPath(this.page, '/checkout-step-two.html');
        // The amounts are read once, so every line has to be on screen first.
        await expect(this.selectors.prices).toHaveCount(lines);

        const prices = await readAmounts(this.selectors.prices);
        const subtotal = toAmount(await this.selectors.subtotal.innerText());
        const tax = toAmount(await this.selectors.tax.innerText());
        const total = toAmount(await this.selectors.total.innerText());

        expect(subtotal).toBeCloseTo(
            prices.reduce((sum, price) => sum + price, 0),
            2,
        );
        expect(total).toBeCloseTo(subtotal + tax, 2);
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
