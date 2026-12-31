import { expect, type Page } from '@playwright/test';
import {
    readCents,
    requireChoice,
    requireExpectations,
    sumOf,
    toCents,
    verifyBadge,
    verifyPath,
    verifyTexts,
    verifyValues,
} from '@utils/playwrightUtils';
import selectors from './selectors';

// The shop's sales tax.
const TAX_RATE = 0.08;

const DETAIL_STEPS = ['continue', 'cancel', 'none'] as const;
const OVERVIEW_STEPS = { finish: '/checkout-complete.html', cancel: '/inventory.html' } as const;

/**
 * Checkout actions; omitted keys are skipped.
 */
export type CheckoutChanges = {
    firstName?: string;
    lastName?: string;
    postalCode?: string;
    /**
     * Closes the error first.
     */
    dismissError?: boolean;
    /**
     * 'continue', 'cancel' or 'none'.
     */
    details?: (typeof DETAIL_STEPS)[number];
    /**
     * How to leave the overview.
     */
    overview?: keyof typeof OVERVIEW_STEPS;
    /**
     * Returns to the product list.
     */
    backToProducts?: boolean;
};

/**
 * Details checks; omitted keys are skipped.
 */
export type DetailsState = {
    firstName?: string;
    lastName?: string;
    postalCode?: string;
    /**
     * Missing field in the error, or null for no error.
     */
    missingField?: string | null;
};

/**
 * Overview checks; omitted keys are skipped.
 */
export type OverviewState = {
    names?: string[];
    quantities?: number[];
    /**
     * Line prices in cents; totals derive from them.
     */
    prices?: number[];
    taxRate?: number;
    payment?: string;
    shipping?: string;
};

/**
 * Confirmation checks; omitted keys are skipped.
 */
export type ConfirmationState = {
    header?: string;
    message?: string;
    /**
     * 0 for no badge.
     */
    cartCount?: number;
};

/**
 * The three checkout steps.
 */
export class CheckoutPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * Takes the page.
     * @param page - Browser page.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the details step, signed in.
     */
    async open() {
        await this.page.goto('/checkout-step-one.html');
        await expect(this.selectors.firstName).toBeVisible();
    }

    /**
     * Works the checkout steps in order, as far as asked.
     * @param config - Actions.
     * @param config.firstName - Empty clears.
     * @param config.lastName - Empty clears.
     * @param config.postalCode - Empty clears.
     * @param config.dismissError - Closes the error first.
     * @param config.details - 'continue', 'cancel' or 'none' (default).
     * @param config.overview - 'finish' or 'cancel'.
     * @param config.backToProducts - Returns to the list.
     * @example
     * await checkoutPage.configureCheckout({
     *     firstName: 'Test',
     *     lastName: 'Buyer',
     *     postalCode: '1',
     *     details: 'continue',
     *     overview: 'finish',
     * });
     */
    async configureCheckout({
        details = 'none',
        overview,
        backToProducts,
        dismissError,
        firstName,
        lastName,
        postalCode,
    }: CheckoutChanges) {
        requireChoice('details', details, DETAIL_STEPS);
        if (overview !== undefined) requireChoice('overview', overview, Object.keys(OVERVIEW_STEPS));

        if (dismissError) await this.dismissError();
        await this.configureDetails({ firstName, lastName, postalCode });
        await this.leaveDetails(details);
        if (overview !== undefined) await this.leaveOverview(overview);
        if (backToProducts) await this.leaveConfirmation();
    }

    /**
     * Verifies the details form.
     * @param expected - Checks.
     * @param expected.firstName - Box value.
     * @param expected.lastName - Box value.
     * @param expected.postalCode - Box value.
     * @param expected.missingField - Field in the error, or null.
     * @example
     * await checkoutPage.checkDetails({ missingField: 'Last Name' });
     */
    async checkDetails(expected: DetailsState) {
        requireExpectations(expected);
        const { firstName, lastName, postalCode, missingField } = expected;

        await verifyPath(this.page, '/checkout-step-one.html');
        await expect(this.selectors.firstName).toBeVisible();
        await verifyValues([
            [this.selectors.firstName, firstName],
            [this.selectors.lastName, lastName],
            [this.selectors.postalCode, postalCode],
        ]);
        switch (missingField) {
            case undefined:
                break;
            case null:
                await expect(this.selectors.error).toHaveCount(0);
                break;
            default:
                await expect(this.selectors.error).toHaveText(`Error: ${missingField} is required`);
        }
    }

    /**
     * Verifies the overview, including every amount when prices are given.
     * @param expected - Checks.
     * @param expected.names - In page order.
     * @param expected.quantities - In page order.
     * @param expected.prices - Cents, in page order.
     * @param expected.taxRate - Fraction; the shop's by default.
     * @param expected.payment - Payment text.
     * @param expected.shipping - Shipping text.
     * @example
     * await checkoutPage.checkOverview({ prices: [2999], shipping: 'Free Pony Express Delivery!' });
     */
    async checkOverview(expected: OverviewState) {
        requireExpectations(expected);
        const { names, quantities, prices, taxRate = TAX_RATE, payment, shipping } = expected;

        await verifyPath(this.page, '/checkout-step-two.html');
        await verifyTexts([
            [this.selectors.names, names],
            [this.selectors.quantities, quantities?.map(String)],
            [this.selectors.payment, payment],
            [this.selectors.shipping, shipping],
        ]);
        if (prices !== undefined) await this.checkTotals(prices, taxRate);
    }

    /**
     * Verifies the order confirmation.
     * @param expected - Checks.
     * @param expected.header - Heading.
     * @param expected.message - Body text.
     * @param expected.cartCount - 0 for no badge.
     * @example
     * await checkoutPage.checkConfirmation({ header: 'Thank you for your order!', cartCount: 0 });
     */
    async checkConfirmation(expected: ConfirmationState) {
        requireExpectations(expected);
        const { header, message, cartCount } = expected;

        await verifyPath(this.page, '/checkout-complete.html');
        await verifyTexts([
            [this.selectors.confirmation, header],
            [this.selectors.confirmationText, message],
        ]);
        if (cartCount !== undefined) await verifyBadge(this.selectors.cartCount, cartCount);
    }

    /**
     * Closes the error.
     */
    private async dismissError() {
        await this.selectors.dismissError.click();
        await expect(this.selectors.error).toHaveCount(0);
    }

    /**
     * Fills the given detail boxes.
     * @param values - Box values.
     * @param values.firstName - First name.
     * @param values.lastName - Last name.
     * @param values.postalCode - Postal code.
     */
    private async configureDetails({ firstName, lastName, postalCode }: CheckoutChanges) {
        const values = { firstName, lastName, postalCode };

        for (const box of ['firstName', 'lastName', 'postalCode'] as const) {
            const value = values[box];

            if (value === undefined) continue;
            await this.selectors[box].fill(value);
            await expect(this.selectors[box]).toHaveValue(value);
        }
    }

    /**
     * Leaves the details step.
     * @param step - 'continue', 'cancel' or 'none'.
     */
    private async leaveDetails(step: (typeof DETAIL_STEPS)[number]) {
        switch (step) {
            case 'cancel':
                await this.selectors.cancel.click();
                await verifyPath(this.page, '/cart.html');
                break;
            case 'continue':
                await this.selectors.continueButton.click();
                // Wait for the overview or an error.
                await expect(this.selectors.subtotal.or(this.selectors.error)).toBeVisible();
                break;
        }
    }

    /**
     * Leaves the overview.
     * @param step - 'finish' or 'cancel'.
     */
    private async leaveOverview(step: keyof typeof OVERVIEW_STEPS) {
        await this.selectors[step].click();
        await verifyPath(this.page, OVERVIEW_STEPS[step]);
    }

    /**
     * Returns to the product list.
     */
    private async leaveConfirmation() {
        await this.selectors.backHome.click();
        await verifyPath(this.page, '/inventory.html');
    }

    /**
     * Verifies the overview amounts.
     * @param expectedPrices - Cents, in page order.
     * @param taxRate - Fraction.
     */
    private async checkTotals(expectedPrices: number[], taxRate: number) {
        // Amounts are read once, so wait for every line.
        await expect(this.selectors.prices).toHaveCount(expectedPrices.length);

        const prices = await readCents(this.selectors.prices);
        const subtotal = toCents(await this.selectors.subtotal.innerText());
        const tax = toCents(await this.selectors.tax.innerText());
        const total = toCents(await this.selectors.total.innerText());

        const expectedSubtotal = sumOf(expectedPrices);
        const expectedTax = Math.round(expectedSubtotal * taxRate);

        expect(prices).toEqual(expectedPrices);
        expect(subtotal).toBe(expectedSubtotal);
        expect(tax).toBe(expectedTax);
        expect(total).toBe(expectedSubtotal + expectedTax);
    }
}
