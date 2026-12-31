import { expect, type Page } from '@playwright/test';
import { formatCents, requireChoice, requireExpectations, verifyBadge, verifyPath } from '@utils/playwrightUtils';
import selectors from './selectors';

const PROCEED_TO = { checkout: '/checkout-step-one.html', continueShopping: '/inventory.html' } as const;

/**
 * What to do in the cart. A value left out is left alone.
 */
export type CartChanges = {
    remove?: string[];
    proceed?: keyof typeof PROCEED_TO;
};

/**
 * What the cart must show. A value left out is not checked.
 */
export type CartState = {
    /**
     * Product names, in the order they were added. An empty list means an empty cart.
     */
    names?: string[];
    quantities?: number[];
    /**
     * Price of each product in whole cents.
     */
    prices?: number[];
    /**
     * 0 means that the cart shows no number.
     */
    cartCount?: number;
};

/**
 * The cart.
 */
export class CartPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * Binds the page object to a browser page.
     * @param page - The page under test.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the page and waits for the cart. The browser must already be signed in.
     */
    async open() {
        await this.page.goto('/cart.html');
        await expect(this.selectors.title).toHaveText('Your Cart');
    }

    /**
     * Works the cart: takes products out, then leaves for the next page. Each step waits for the page to show it.
     * @param config - What to do.
     * @param config.remove - Names of the products to take out.
     * @param config.proceed - Where to go afterwards: 'checkout' or 'continueShopping'.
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
     * Verifies that the cart is shown, and what it holds.
     * @param expected - What the cart must show.
     * @param expected.names - Product names, in the order they were added. An empty list means an empty cart.
     * @param expected.quantities - Pieces of each product, in the same order.
     * @param expected.prices - Price of each product in whole cents, in the same order.
     * @param expected.cartCount - Number on the cart. 0 means that no number is shown.
     * @example
     * await cartPage.checkCart({ names: ['Sauce Labs Backpack'], quantities: [1], cartCount: 1 });
     */
    async checkCart(expected: CartState) {
        requireExpectations(expected);
        const { names, quantities, prices, cartCount } = expected;

        await verifyPath(this.page, '/cart.html');
        await expect(this.selectors.title).toHaveText('Your Cart');
        if (names !== undefined) await expect(this.selectors.names).toHaveText(names);
        if (quantities !== undefined) await expect(this.selectors.quantities).toHaveText(quantities.map(String));
        if (prices !== undefined) {
            await expect(this.selectors.prices).toHaveText(prices.map(formatCents));
        }
        if (cartCount !== undefined) await verifyBadge(this.selectors.cartCount, cartCount);
    }
}
