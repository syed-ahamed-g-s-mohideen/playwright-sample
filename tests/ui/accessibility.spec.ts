import { expect, test } from '@fixtures/uiTest';
import { findAccessibilityViolations } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION } from '@utils/tags';
import { SIGNED_OUT_STATE } from '@utils/users';

const BACKPACK = 'Sauce Labs Backpack';
const CUSTOMER = { firstName: 'Test', lastName: 'Buyer', postalCode: '600001' };

const SIGNED_IN_PAGES: { name: string; pageObject: 'productsPage' | 'cartPage' | 'checkoutPage' }[] = [
    { name: 'product list', pageObject: 'productsPage' },
    { name: 'cart', pageObject: 'cartPage' },
    { name: 'checkout details', pageObject: 'checkoutPage' },
];

test.describe('Accessibility: signed out', () => {
    test.use({ storageState: SIGNED_OUT_STATE });

    /**
     * Test Description: Scans the sign-in page and verifies that no accessibility rule is broken.
     */
    test('Has no violations on the sign-in page', TEST_TAG_REGRESSION, async ({ page, loginPage }) => {
        await loginPage.open();
        await loginPage.verifyOpen();

        expect(await findAccessibilityViolations(page)).toEqual([]);
    });
});

test.describe('Accessibility', () => {
    for (const { name, pageObject } of SIGNED_IN_PAGES) {
        /**
         * Test Description: Scans the page and verifies that no accessibility rule is broken.
         */
        test(
            `Has no violations on the ${name}`,
            TEST_TAG_REGRESSION,
            async ({ page, productsPage, cartPage, checkoutPage }) => {
                const opened = { productsPage, cartPage, checkoutPage }[pageObject];
                await opened.open();
                await opened.verifyOpen();

                expect(await findAccessibilityViolations(page)).toEqual([]);
            },
        );
    }

    /**
     * Test Description: Scans the checkout overview and verifies that no accessibility rule is broken.
     */
    test(
        'Has no violations on the checkout overview',
        TEST_TAG_REGRESSION,
        async ({ page, productsPage, cartPage, checkoutPage }) => {
            await productsPage.open();
            const expectedPrices = await productsPage.readPrices(BACKPACK);
            await productsPage.addToCart(BACKPACK);
            await productsPage.openCart();
            await cartPage.checkout();
            await checkoutPage.enterDetails(CUSTOMER);
            await checkoutPage.verifyTotals(expectedPrices);

            expect(await findAccessibilityViolations(page)).toEqual([]);
        },
    );

    /**
     * Test Description: Scans the order confirmation and verifies that no accessibility rule is broken.
     */
    test(
        'Has no violations on the checkout confirmation',
        TEST_TAG_REGRESSION,
        async ({ page, productsPage, cartPage, checkoutPage }) => {
            await productsPage.open();
            await productsPage.addToCart(BACKPACK);
            await productsPage.openCart();
            await cartPage.checkout();
            await checkoutPage.enterDetails(CUSTOMER);
            await checkoutPage.finish();
            await checkoutPage.verifyComplete();

            expect(await findAccessibilityViolations(page)).toEqual([]);
        },
    );
});
