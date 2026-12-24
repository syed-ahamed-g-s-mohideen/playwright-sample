import { expect, type Page } from '@playwright/test';
import { verifyPath } from '@utils/playwrightUtils';
import selectors from './selectors';

/**
 * The cart.
 */
export class CartPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * @param page - The page under test.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Verifies that the cart is shown with exactly these products.
     * @param names - Product names, in the order they were added.
     */
    async verifyHolds(...names: string[]) {
        await verifyPath(this.page, '/cart.html');
        await expect(this.selectors.title).toHaveText('Your Cart');
        await expect(this.selectors.names).toHaveText(names);
    }

    /**
     * Goes back to the product list.
     */
    async continueShopping() {
        await this.selectors.continueShopping.click();
    }

    /**
     * Takes a product out of the cart.
     * @param name - Product name as listed.
     */
    async remove(name: string) {
        await this.selectors.remove(name).click();
    }

    /**
     * Starts the checkout.
     */
    async checkout() {
        await this.selectors.checkout.click();
    }
}
