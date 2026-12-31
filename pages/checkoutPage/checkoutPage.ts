import { expect, type Page } from '@playwright/test';
import {
    readCents,
    requireChoice,
    requireExpectations,
    sumOf,
    toCents,
    verifyBadge,
    verifyPath,
} from '@utils/playwrightUtils';
import selectors from './selectors';

// Sales tax rate applied by Sauce Demo on checkout overview.
const TAX_RATE = 0.08;

const DETAIL_STEPS = ['continue', 'cancel', 'none'] as const;
const OVERVIEW_STEPS = { finish: '/checkout-complete.html', cancel: '/inventory.html' } as const;

/**
 * What to do in the checkout. A value left out is left alone.
 */
export type CheckoutChanges = {
    firstName?: string;
    lastName?: string;
    postalCode?: string;
    /**
     * True to close the shown reason before anything else.
     */
    dismissError?: boolean;
    /**
     * How to leave the details step: 'continue', 'cancel', or 'none' to stay.
     */
    details?: (typeof DETAIL_STEPS)[number];
    /**
     * How to leave the overview.
     */
    overview?: keyof typeof OVERVIEW_STEPS;
    /**
     * True to leave the confirmation for the product list.
     */
    backToProducts?: boolean;
};

/**
 * What the details step must show. A value left out is not checked.
 */
export type DetailsState = {
    firstName?: string;
    lastName?: string;
    postalCode?: string;
    /**
     * Name the page gives the missing detail, or null when no reason must be shown.
     */
    missingField?: string | null;
};

/**
 * What the overview must show. A value left out is not checked.
 */
export type OverviewState = {
    names?: string[];
    quantities?: number[];
    /**
     * Price of each line in whole cents. The subtotal, tax and total are worked out from them.
     */
    prices?: number[];
    taxRate?: number;
    payment?: string;
    shipping?: string;
};

/**
 * What the confirmation step must show. A value left out is not checked.
 */
export type ConfirmationState = {
    header?: string;
    message?: string;
    /**
     * 0 means that the cart shows no number.
     */
    cartCount?: number;
};

/**
 * The three checkout steps: details, overview and confirmation.
 */
export class CheckoutPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * Binds the page object to a browser page.
     * @param page - The page under test.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the details step and waits for its form. The browser must already be signed in.
     */
    async open() {
        await this.page.goto('/checkout-step-one.html');
        await expect(this.selectors.firstName).toBeVisible();
    }

    /**
     * Works the three checkout steps in order, each only as far as asked: the details form, leaving the overview,
     * and leaving the confirmation. Each step waits for the page it leads to.
     * @param config - What to do.
     * @param config.firstName - First name to type. An empty one empties the box.
     * @param config.lastName - Last name to type. An empty one empties the box.
     * @param config.postalCode - Postal code to type. An empty one empties the box.
     * @param config.dismissError - True to close the shown reason before anything else.
     * @param config.details - 'continue' to the overview, 'cancel' back to the cart, or 'none' (default) to stay.
     * @param config.overview - 'finish' places the order, 'cancel' goes back to the product list.
     * @param config.backToProducts - True to leave the confirmation for the product list.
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
     * Verifies that the details form is shown, and what it holds.
     * @param expected - What the form must show.
     * @param expected.firstName - Content of the first name box.
     * @param expected.lastName - Content of the last name box.
     * @param expected.postalCode - Content of the postal code box.
     * @param expected.missingField - Detail the page says is missing, or null when it must say nothing.
     * @example
     * await checkoutPage.checkDetails({ missingField: 'Last Name' });
     */
    async checkDetails(expected: DetailsState) {
        requireExpectations(expected);
        const { firstName, lastName, postalCode, missingField } = expected;

        await verifyPath(this.page, '/checkout-step-one.html');
        await expect(this.selectors.firstName).toBeVisible();
        if (firstName !== undefined) await expect(this.selectors.firstName).toHaveValue(firstName);
        if (lastName !== undefined) await expect(this.selectors.lastName).toHaveValue(lastName);
        if (postalCode !== undefined) await expect(this.selectors.postalCode).toHaveValue(postalCode);
        if (missingField === null) await expect(this.selectors.error).toHaveCount(0);
        else if (missingField !== undefined) {
            await expect(this.selectors.error).toHaveText(`Error: ${missingField} is required`);
        }
    }

    /**
     * Verifies that the overview is shown, and what it lists. With prices given, every amount is verified in whole
     * cents: each line, the subtotal, the tax at the rate and the total.
     * @param expected - What the overview must show.
     * @param expected.names - Product names, in page order.
     * @param expected.quantities - Pieces of each product, in page order.
     * @param expected.prices - Price of each line in cents, in page order.
     * @param expected.taxRate - Tax rate as a decimal fraction. The shop's own when left out.
     * @param expected.payment - How the order is paid.
     * @param expected.shipping - How the order is sent.
     * @example
     * await checkoutPage.checkOverview({ prices: [2999], shipping: 'Free Pony Express Delivery!' });
     */
    async checkOverview(expected: OverviewState) {
        requireExpectations(expected);
        const { names, quantities, prices, taxRate = TAX_RATE, payment, shipping } = expected;

        await verifyPath(this.page, '/checkout-step-two.html');
        if (names !== undefined) await expect(this.selectors.names).toHaveText(names);
        if (quantities !== undefined) await expect(this.selectors.quantities).toHaveText(quantities.map(String));
        if (payment !== undefined) await expect(this.selectors.payment).toHaveText(payment);
        if (shipping !== undefined) await expect(this.selectors.shipping).toHaveText(shipping);
        if (prices !== undefined) await this.checkTotals(prices, taxRate);
    }

    /**
     * Verifies that the order was accepted.
     * @param expected - What the confirmation must show.
     * @param expected.header - The thank-you heading.
     * @param expected.message - The text about what happens next.
     * @param expected.cartCount - Number on the cart. 0 means that no number is shown.
     * @example
     * await checkoutPage.checkConfirmation({ header: 'Thank you for your order!', cartCount: 0 });
     */
    async checkConfirmation(expected: ConfirmationState) {
        requireExpectations(expected);
        const { header, message, cartCount } = expected;

        await verifyPath(this.page, '/checkout-complete.html');
        if (header !== undefined) await expect(this.selectors.confirmation).toHaveText(header);
        if (message !== undefined) await expect(this.selectors.confirmationText).toHaveText(message);
        if (cartCount !== undefined) await verifyBadge(this.selectors.cartCount, cartCount);
    }

    /**
     * Closes the reason for stopping and waits for it to go.
     */
    private async dismissError() {
        await this.selectors.dismissError.click();
        await expect(this.selectors.error).toHaveCount(0);
    }

    /**
     * Fills the boxes that are given and waits for each to hold its value.
     * @param values - Content of the boxes. A box left out is left alone.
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
     * Continues or cancels from the details step.
     * @param step - 'continue', 'cancel', or 'none' to stay.
     */
    private async leaveDetails(step: (typeof DETAIL_STEPS)[number]) {
        if (step === 'cancel') {
            await this.selectors.cancel.click();
            await verifyPath(this.page, '/cart.html');
        }
        if (step === 'continue') {
            await this.selectors.continueButton.click();
            // Either the overview opens or the page says what is missing.
            await expect(this.selectors.subtotal.or(this.selectors.error)).toBeVisible();
        }
    }

    /**
     * Finishes or cancels from the overview.
     * @param step - 'finish' or 'cancel'.
     */
    private async leaveOverview(step: keyof typeof OVERVIEW_STEPS) {
        await this.selectors[step].click();
        await verifyPath(this.page, OVERVIEW_STEPS[step]);
    }

    /**
     * Goes from the confirmation back to the product list.
     */
    private async leaveConfirmation() {
        await this.selectors.backHome.click();
        await verifyPath(this.page, '/inventory.html');
    }

    /**
     * Verifies the amounts of the overview.
     * @param expectedPrices - Expected price of each line in cents, in page order.
     * @param taxRate - Expected tax rate as a decimal fraction.
     */
    private async checkTotals(expectedPrices: number[], taxRate: number) {
        // The amounts are read once, so every line has to be on screen first.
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
