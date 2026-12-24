import { expect, test } from '@fixtures/uiTest';
import type { SortOrder } from '@pages/productsPage/productsPage';
import { blockImages } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

const ORDERS: { order: SortOrder; label: string }[] = [
    { order: 'az', label: 'name, A to Z' },
    { order: 'za', label: 'name, Z to A' },
    { order: 'lohi', label: 'price, low to high' },
    { order: 'hilo', label: 'price, high to low' },
];

test.describe('Products', () => {
    /**
     * Test Description: Verifies that every product is listed, each with its own picture.
     */
    test('Lists every product', TEST_TAG_SMOKE, async ({ productsPage }) => {
        await productsPage.open();
        await productsPage.verifyOpen();
        await productsPage.verifyProductCount(6);
        await productsPage.verifyPictureCount(6);
        await productsPage.verifyOwnPictures();
    });

    for (const { order, label } of ORDERS) {
        /**
         * Test Description: Sorts the list and verifies the order shown.
         */
        test(`Sorts by ${label}`, TEST_TAG_REGRESSION, async ({ productsPage }) => {
            await productsPage.open();
            // The list opens sorted A to Z, so another order comes first.
            await productsPage.sortBy('za');
            await productsPage.sortBy(order);
            await productsPage.verifySorted(order);
        });
    }

    /**
     * Test Description: Blocks every picture and verifies that a product can still be added to the cart.
     */
    test('Still sells when pictures fail to load', TEST_TAG_REGRESSION, async ({ page, productsPage }) => {
        const blocked = await blockImages(page);
        await productsPage.open();
        await productsPage.addToCart('Sauce Labs Backpack');
        await productsPage.verifyCartCount(1);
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
        await loginPage.signIn(USERS.problem);
        await productsPage.verifyOpen();
        await productsPage.verifyPictureCount(6);
        test.fail(true, 'problem_user sees the same picture on every product');
        await productsPage.verifyOwnPictures();
    });
});
