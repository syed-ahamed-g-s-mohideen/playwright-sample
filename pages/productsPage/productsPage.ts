import { expect, type Page } from '@playwright/test';
import {
    formatCents,
    readAmounts,
    requireChoice,
    requireExpectations,
    sortedCopy,
    verifyBadge,
    verifyPath,
} from '@utils/playwrightUtils';
import selectors from './selectors';

const SORT_ORDERS = ['az', 'za', 'lohi', 'hilo'] as const;
const PROCEED = ['cart', 'signOut'] as const;

export type SortOrder = (typeof SORT_ORDERS)[number];

/**
 * Product list actions; omitted keys are skipped.
 */
export type ProductListChanges = {
    /**
     * One order, or several in turn.
     */
    sortBy?: SortOrder | SortOrder[];
    add?: string[];
    remove?: string[];
    proceed?: (typeof PROCEED)[number];
};

/**
 * Product list checks; omitted keys are skipped.
 */
export type ProductListState = {
    count?: number;
    names?: string[];
    /**
     * Cents by product name.
     */
    prices?: Record<string, number>;
    sortedBy?: SortOrder;
    inCart?: string[];
    notInCart?: string[];
    /**
     * 0 for no badge.
     */
    cartCount?: number;
    pictureCount?: number;
    hasOwnPictures?: true;
};

/**
 * The product list.
 */
export class ProductsPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * Takes the page.
     * @param page - Browser page.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the list, signed in.
     */
    async open() {
        await this.page.goto('/inventory.html');
        await expect(this.selectors.title).toHaveText('Products');
    }

    /**
     * Sorts, adds, removes, then optionally leaves.
     * @param config - Actions.
     * @param config.sortBy - 'az', 'za', 'lohi', 'hilo' or a list.
     * @param config.add - Names to add.
     * @param config.remove - Names to remove.
     * @param config.proceed - 'cart' or 'signOut'.
     * @example
     * await productsPage.configureProducts({ add: ['Sauce Labs Backpack'], proceed: 'cart' });
     */
    async configureProducts({ sortBy, add, remove, proceed }: ProductListChanges) {
        if (proceed !== undefined) requireChoice('proceed', proceed, PROCEED);

        if (sortBy !== undefined) await this.configureSort([sortBy].flat());
        if (add !== undefined) await this.configureAdded(add);
        if (remove !== undefined) await this.configureRemoved(remove);
        switch (proceed) {
            case 'cart':
                await this.openCart();
                break;
            case 'signOut':
                await this.signOut();
                break;
        }
    }

    /**
     * Verifies the product list.
     * @param expected - Checks.
     * @param expected.count - Products listed.
     * @param expected.names - All, in order.
     * @param expected.prices - Cents by name.
     * @param expected.sortedBy - Sort order.
     * @param expected.inCart - Names offering "Remove".
     * @param expected.notInCart - Names offering "Add to cart".
     * @param expected.cartCount - 0 for no badge.
     * @param expected.pictureCount - Pictures shown.
     * @param expected.hasOwnPictures - No shared pictures.
     * @example
     * await productsPage.checkProducts({ cartCount: 1, inCart: ['Sauce Labs Backpack'] });
     */
    async checkProducts(expected: ProductListState) {
        requireExpectations(expected);
        const { count, names, sortedBy, cartCount, pictureCount, hasOwnPictures } = expected;

        await verifyPath(this.page, '/inventory.html');
        await expect(this.selectors.title).toHaveText('Products');
        if (count !== undefined) await expect(this.selectors.items).toHaveCount(count);
        if (names !== undefined) await expect(this.selectors.names).toHaveText(names);
        if (sortedBy !== undefined) await this.checkOrder(sortedBy);
        if (cartCount !== undefined) await verifyBadge(this.selectors.cartCount, cartCount);
        await this.checkCards(expected);
        if (pictureCount !== undefined) await expect(this.selectors.pictures).toHaveCount(pictureCount);
        if (hasOwnPictures) await this.checkOwnPictures();
    }

    /**
     * Applies sort orders in turn.
     * @param orders - Sort orders.
     */
    private async configureSort(orders: SortOrder[]) {
        for (const order of orders) {
            requireChoice('sortBy', order, SORT_ORDERS);
            await this.selectors.sort.selectOption(order);
            await expect(this.selectors.sort).toHaveValue(order);
        }
    }

    /**
     * Opens the cart.
     */
    private async openCart() {
        await this.selectors.cartLink.click();
        await verifyPath(this.page, '/cart.html');
    }

    /**
     * Signs out through the menu.
     */
    private async signOut() {
        await this.selectors.menuButton.click();
        await this.selectors.logout.click();
        await expect(this.selectors.loginButton).toBeVisible();
    }

    /**
     * Adds products.
     * @param names - Product names.
     */
    private async configureAdded(names: string[]) {
        for (const name of names) {
            await this.selectors.addToCart(name).click();
            await expect(this.selectors.remove(name)).toBeVisible();
        }
    }

    /**
     * Removes products.
     * @param names - Product names.
     */
    private async configureRemoved(names: string[]) {
        for (const name of names) {
            await this.selectors.remove(name).click();
            await expect(this.selectors.addToCart(name)).toBeVisible();
        }
    }

    /**
     * Verifies price and button per product.
     * @param expected - Checks.
     * @param expected.prices - Cents by name.
     * @param expected.inCart - Names offering "Remove".
     * @param expected.notInCart - Names offering "Add to cart".
     */
    private async checkCards({ prices = {}, inCart = [], notInCart = [] }: ProductListState) {
        for (const [name, cents] of Object.entries(prices)) {
            await expect(this.selectors.price(name)).toHaveText(formatCents(cents));
        }
        for (const name of inCart) await expect(this.selectors.remove(name)).toBeVisible();
        for (const name of notInCart) await expect(this.selectors.addToCart(name)).toBeVisible();
    }

    /**
     * Verifies the order of all six products.
     * @param order - Sort order.
     */
    private async checkOrder(order: SortOrder) {
        const byPrice = order === 'lohi' || order === 'hilo';

        await expect(this.selectors.sort).toHaveValue(order);
        await expect(async () => {
            const shown = byPrice
                ? await readAmounts(this.selectors.prices)
                : await this.selectors.names.allTextContents();

            expect(shown).toHaveLength(6);
            expect(shown).toEqual(sortedCopy(shown, order === 'za' || order === 'hilo'));
        }).toPass();
    }

    /**
     * Verifies no picture is shared.
     */
    private async checkOwnPictures() {
        const sources = await this.selectors.pictures.evaluateAll((images) =>
            images.map((image) => image.getAttribute('src')),
        );

        expect(sources.length).toBeGreaterThan(0);
        expect(sources.every(Boolean)).toBe(true);
        expect(new Set(sources).size).toBe(sources.length);
    }
}
