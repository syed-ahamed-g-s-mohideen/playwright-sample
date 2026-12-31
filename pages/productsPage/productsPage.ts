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
 * What to do on the product list. A value left out is left alone.
 */
export type ProductListChanges = {
    /**
     * Order to pick, or several to pick one after another.
     */
    sortBy?: SortOrder | SortOrder[];
    add?: string[];
    remove?: string[];
    proceed?: (typeof PROCEED)[number];
};

/**
 * What the product list must show. A value left out is not checked.
 */
export type ProductListState = {
    count?: number;
    names?: string[];
    /**
     * Price in whole cents of some products, by name.
     */
    prices?: Record<string, number>;
    sortedBy?: SortOrder;
    inCart?: string[];
    notInCart?: string[];
    /**
     * 0 means that the cart shows no number.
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
     * Binds the page object to a browser page.
     * @param page - The page under test.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the page and waits for the list. The browser must already be signed in.
     */
    async open() {
        await this.page.goto('/inventory.html');
        await expect(this.selectors.title).toHaveText('Products');
    }

    /**
     * Works the product list: sorts it, adds and removes products, then leaves it. Each step waits for the page to
     * show it.
     * @param config - What to do.
     * @param config.sortBy - Order to pick: 'az', 'za', 'lohi' or 'hilo', or a list of them picked one after another.
     * @param config.add - Names of the products to put in the cart.
     * @param config.remove - Names of the products to take out of the cart.
     * @param config.proceed - 'cart' to open the cart, or 'signOut' through the side menu to the sign-in form.
     * @example
     * await productsPage.configureProducts({ add: ['Sauce Labs Backpack'], proceed: 'cart' });
     */
    async configureProducts({ sortBy, add, remove, proceed }: ProductListChanges) {
        if (proceed !== undefined) requireChoice('proceed', proceed, PROCEED);

        if (sortBy !== undefined) await this.configureSort([sortBy].flat());
        if (add !== undefined) await this.configureAdded(add);
        if (remove !== undefined) await this.configureRemoved(remove);
        if (proceed === 'cart') await this.openCart();
        if (proceed === 'signOut') await this.signOut();
    }

    /**
     * Verifies that the list is shown, and what it holds.
     * @param expected - What the list must show.
     * @param expected.count - Number of products listed.
     * @param expected.names - Every product name, in list order.
     * @param expected.prices - Price in whole cents of some products, by name.
     * @param expected.sortedBy - Order the list must be in.
     * @param expected.inCart - Products that must offer "Remove".
     * @param expected.notInCart - Products that must offer "Add to cart".
     * @param expected.cartCount - Number on the cart. 0 means that no number is shown.
     * @param expected.pictureCount - Number of pictures shown.
     * @param expected.hasOwnPictures - True when every product must have a picture of its own.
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
     * Picks orders in the sort list, one after another.
     * @param orders - Orders to pick.
     */
    private async configureSort(orders: SortOrder[]) {
        for (const order of orders) {
            requireChoice('sortBy', order, SORT_ORDERS);
            await this.selectors.sort.selectOption(order);
            await expect(this.selectors.sort).toHaveValue(order);
        }
    }

    /**
     * Opens the cart from the page header.
     */
    private async openCart() {
        await this.selectors.cartLink.click();
        await verifyPath(this.page, '/cart.html');
    }

    /**
     * Signs out through the side menu and waits for the sign-in form.
     */
    private async signOut() {
        await this.selectors.menuButton.click();
        await this.selectors.logout.click();
        await expect(this.selectors.loginButton).toBeVisible();
    }

    /**
     * Puts products in the cart.
     * @param names - Product names as listed.
     */
    private async configureAdded(names: string[]) {
        for (const name of names) {
            await this.selectors.addToCart(name).click();
            await expect(this.selectors.remove(name)).toBeVisible();
        }
    }

    /**
     * Takes products out of the cart.
     * @param names - Product names as listed.
     */
    private async configureRemoved(names: string[]) {
        for (const name of names) {
            await this.selectors.remove(name).click();
            await expect(this.selectors.addToCart(name)).toBeVisible();
        }
    }

    /**
     * Verifies the price and the cart button of single products.
     * @param expected - What the list must show.
     * @param expected.prices - Price in whole cents, by product name.
     * @param expected.inCart - Products that must offer "Remove".
     * @param expected.notInCart - Products that must offer "Add to cart".
     */
    private async checkCards({ prices = {}, inCart = [], notInCart = [] }: ProductListState) {
        for (const [name, cents] of Object.entries(prices)) {
            await expect(this.selectors.price(name)).toHaveText(formatCents(cents));
        }
        for (const name of inCart) await expect(this.selectors.remove(name)).toBeVisible();
        for (const name of notInCart) await expect(this.selectors.addToCart(name)).toBeVisible();
    }

    /**
     * Verifies that all six products are listed in an order.
     * @param order - Order the list must be in.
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
     * Verifies that no two products share a picture.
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
