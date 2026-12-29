import { expect, type Page } from '@playwright/test';
import { readAmounts, toCents, verifyPath } from '@utils/playwrightUtils';
import selectors from './selectors';

export type SortOrder = 'az' | 'za' | 'lohi' | 'hilo';

/**
 * The product list.
 */
export class ProductsPage {
    private readonly selectors: ReturnType<typeof selectors>;

    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the page. The browser must already be signed in.
     */
    async open() {
        await this.page.goto('/inventory.html');
    }

    /**
     * Verifies that the list is shown.
     */
    async verifyOpen() {
        await verifyPath(this.page, '/inventory.html');
        await expect(this.selectors.title).toHaveText('Products');
    }

    /**
     * Verifies how many products are listed.
     * @param count - Expected number.
     */
    async verifyProductCount(count: number) {
        await expect(this.selectors.items).toHaveCount(count);
    }

    /**
     * Sorts the list.
     * @param order - Order to pick.
     */
    async sortBy(order: SortOrder) {
        await this.selectors.sort.selectOption(order);
    }

    /**
     * Verifies that the list is in the picked order.
     * @param order - Order that was picked.
     */
    async verifySorted(order: SortOrder) {
        const byPrice = order === 'lohi' || order === 'hilo';

        await expect(async () => {
            const shown = byPrice
                ? await readAmounts(this.selectors.prices)
                : await this.selectors.names.allTextContents();
            const expected = [...shown].sort((a, b) =>
                typeof a === 'number' ? a - (b as number) : a.localeCompare(b as string),
            );

            if (order === 'za' || order === 'hilo') expected.reverse();
            expect(shown).toHaveLength(6);
            expect(shown).toEqual(expected);
        }).toPass();
    }

    /**
     * Adds products to the cart.
     * @param names - Product names as listed.
     */
    async addToCart(...names: string[]) {
        for (const name of names) await this.selectors.addToCart(name).click();
    }

    /**
     * Reads the prices of the named products in whole cents.
     * @param names - Product names as listed.
     * @returns The prices in cents, in the same order as the names.
     */
    async readPrices(...names: string[]) {
        const prices: number[] = [];

        for (const name of names) prices.push(toCents(await this.selectors.price(name).innerText()));
        return prices;
    }

    /**
     * Verifies the number shown on the cart.
     * @param count - Expected number.
     */
    async verifyCartCount(count: number) {
        await expect(this.selectors.cartCount).toHaveText(String(count));
    }

    /**
     * Verifies how many pictures are shown.
     * @param count - Expected number.
     */
    async verifyPictureCount(count: number) {
        await expect(this.selectors.pictures).toHaveCount(count);
    }

    /**
     * Verifies that each product has a picture of its own.
     */
    async verifyOwnPictures() {
        const sources = await this.selectors.pictures.evaluateAll((images) =>
            images.map((image) => image.getAttribute('src')),
        );

        expect(new Set(sources).size).toBe(sources.length);
    }

    /**
     * Opens the cart.
     */
    async openCart() {
        await this.selectors.cartLink.click();
    }

    /**
     * Signs out through the side menu.
     */
    async logout() {
        await this.selectors.menuButton.click();
        await this.selectors.logout.click();
    }
}
