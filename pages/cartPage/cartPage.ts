import { expect, type Page } from '@playwright/test';
import {
    formatCents,
    requireChoice,
    requireExpectations,
    verifyBadge,
    verifyPath,
    verifyTexts,
} from '@utils/playwrightUtils';
import selectors from './selectors';

const PROCEED_TO = { checkout: '/checkout-step-one.html', continueShopping: '/inventory.html' } as const;

/**
 * Cart actions; omitted keys are skipped.
 */
export type CartChanges = {
    remove?: string[];
    proceed?: keyof typeof PROCEED_TO;
};

/**
 * Cart checks; omitted keys are skipped.
 */
export type CartState = {
    /**
     * In added order; empty for an empty cart.
     */
    names?: string[];
    quantities?: number[];
    /**
     * Unit prices in cents.
     */
    prices?: number[];
    /**
     * 0 for no badge.
     */
    cartCount?: number;
};

/**
 * The cart.
 */
export class CartPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * Takes the page.
     * @param page - Browser page.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the cart, signed in.
     */
    async open() {
        await this.page.goto('/cart.html');
        await expect(this.selectors.title).toHaveText('Your Cart');
    }

    /**
     * Removes products and optionally leaves.
     * @param config - Actions.
     * @param config.remove - Product names.
     * @param config.proceed - 'checkout' or 'continueShopping'.
     * @example
     * await cartPage.configureCart({ remove: ['Sauce Labs Backpack'], proceed: 'checkout' });
     */
    async configureCart({ remove = [], proceed }: CartChanges) {
        for (const name of remove) {
            await this.selectors.remove(name).click();
            await expect(this.selectors.remove(name)).toHaveCount(0);
        }
        if (proceed === undefined) return;

        requireChoice('proceed', proceed, Object.keys(PROCEED_TO));
        await this.selectors[proceed].click();
        await verifyPath(this.page, PROCEED_TO[proceed]);
    }

    /**
     * Verifies the cart.
     * @param expected - Checks.
     * @param expected.names - In added order; empty for none.
     * @param expected.quantities - Same order.
     * @param expected.prices - Cents, same order.
     * @param expected.cartCount - 0 for no badge.
     * @example
     * await cartPage.checkCart({ names: ['Sauce Labs Backpack'], quantities: [1], cartCount: 1 });
     */
    async checkCart(expected: CartState) {
        requireExpectations(expected);
        const { names, quantities, prices, cartCount } = expected;

        await verifyPath(this.page, '/cart.html');
        await expect(this.selectors.title).toHaveText('Your Cart');
        await verifyTexts([
            [this.selectors.names, names],
            [this.selectors.quantities, quantities?.map(String)],
            [this.selectors.prices, prices?.map(formatCents)],
        ]);
        if (cartCount !== undefined) await verifyBadge(this.selectors.cartCount, cartCount);
    }
}
