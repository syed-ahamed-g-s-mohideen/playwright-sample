import { expect, test } from '@fixtures/uiTest';
import type { SortOrder } from '@pages/productsPage/productsPage';
import { blockImages } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

// Every product and its price in cents, in the order the list opens with.
const CATALOG = {
    'Sauce Labs Backpack': 2999,
    'Sauce Labs Bike Light': 999,
    'Sauce Labs Bolt T-Shirt': 1599,
    'Sauce Labs Fleece Jacket': 4999,
    'Sauce Labs Onesie': 799,
    'Test.allTheThings() T-Shirt (Red)': 1599,
};
const NAMES = Object.keys(CATALOG);
const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';

const ORDERS: { order: SortOrder; label: string }[] = [
    { order: 'az', label: 'name, A to Z' },
    { order: 'za', label: 'name, Z to A' },
    { order: 'lohi', label: 'price, low to high' },
    { order: 'hilo', label: 'price, high to low' },
];

test.describe('Products', () => {
    /**
     * Test Description: Verifies that every product is listed with its price and a picture of its own, and that
     * nothing is in the cart.
     */
    test('Lists every product', TEST_TAG_SMOKE, async ({ productsPage }) => {
        await productsPage.open();
        await productsPage.checkProducts({
            count: 6,
            names: NAMES,
            prices: CATALOG,
            pictureCount: 6,
            hasOwnPictures: true,
            notInCart: NAMES,
            cartCount: 0,
        });
    });

    for (const { order, label } of ORDERS) {
        /**
         * Test Description: Sorts the list and verifies the order shown, and that each product keeps its price.
         */
        test(`Sorts by ${label}`, TEST_TAG_REGRESSION, async ({ productsPage }) => {
            await productsPage.open();
            // The list opens sorted A to Z, so another order comes first.
            await productsPage.configureProducts({ sortBy: 'za' });
            await productsPage.configureProducts({ sortBy: order });
            await productsPage.checkProducts({ count: 6, sortedBy: order, prices: CATALOG });
        });
    }

    /**
     * Test Description: Puts two products in the cart and takes one out again from the list.
     */
    test('Adds and removes products from the list', TEST_TAG_REGRESSION, async ({ productsPage }) => {
        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK, BIKE_LIGHT] });
        await productsPage.checkProducts({ cartCount: 2, inCart: [BACKPACK, BIKE_LIGHT] });

        await productsPage.configureProducts({ remove: [BACKPACK] });
        await productsPage.checkProducts({ cartCount: 1, inCart: [BIKE_LIGHT], notInCart: [BACKPACK] });

        await productsPage.configureProducts({ remove: [BIKE_LIGHT] });
        await productsPage.checkProducts({ cartCount: 0, notInCart: NAMES });
    });

    /**
     * Test Description: Sorts and reloads with a product in the cart and verifies that it stays in the cart.
     */
    test('Keeps the cart while the list is sorted', TEST_TAG_REGRESSION, async ({ page, productsPage }) => {
        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK], sortBy: 'lohi' });
        await productsPage.checkProducts({ sortedBy: 'lohi', cartCount: 1, inCart: [BACKPACK] });

        await page.reload();
        await productsPage.checkProducts({ cartCount: 1, inCart: [BACKPACK], notInCart: [BIKE_LIGHT] });
    });

    /**
     * Test Description: Puts every product in the cart and verifies the count.
     */
    test('Takes every product at once', TEST_TAG_REGRESSION, async ({ productsPage, cartPage }) => {
        await productsPage.open();
        await productsPage.configureProducts({ add: NAMES, openCart: true });
        await cartPage.checkCart({ names: NAMES, prices: Object.values(CATALOG), cartCount: 6 });
    });

    /**
     * Test Description: Blocks every picture and verifies that a product can still be added to the cart.
     */
    test('Still sells when pictures fail to load', TEST_TAG_REGRESSION, async ({ page, productsPage }) => {
        const blocked = await blockImages(page);
        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK] });
        await productsPage.checkProducts({ cartCount: 1, inCart: [BACKPACK] });
        expect(blocked.length).toBeGreaterThan(0);
    });
});

test.describe('Products: known defect of the problem account', () => {
    test.use({ storageState: SIGNED_OUT_STATE });

    /**
     * Test Description: The site gives this account one picture for every product. The test is expected to
     * fail, and reports when the defect is fixed.
     */
    test('Shows each product its own picture', TEST_TAG_REGRESSION, async ({ loginPage, productsPage }) => {
        await loginPage.open();
        await loginPage.configureSignIn(USERS.problem);
        await productsPage.checkProducts({ count: 6, pictureCount: 6 });
        test.fail(true, 'problem_user sees the same picture on every product');
        await productsPage.checkProducts({ hasOwnPictures: true });
    });
});
