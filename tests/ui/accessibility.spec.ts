import { expect, test } from '@fixtures/uiTest';
import type { CartPage } from '@pages/cartPage/cartPage';
import type { CheckoutPage } from '@pages/checkoutPage/checkoutPage';
import type { ProductsPage } from '@pages/productsPage/productsPage';
import { BACKPACK, CATALOG } from '@utils/catalog';
import { findAccessibilityViolations } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

const CUSTOMER = { firstName: 'Test', lastName: 'Buyer', postalCode: '600001' };

type Pages = { productsPage: ProductsPage; cartPage: CartPage; checkoutPage: CheckoutPage };

const SIGNED_IN_PAGES = [
    {
        name: 'product list',
        /**
         * Opens and verifies the product list.
         * @param pages - Page objects.
         * @param pages.productsPage - Product list.
         */
        show: async ({ productsPage }: Pages) => {
            await productsPage.open();
            await productsPage.checkProducts({ count: 6 });
        },
    },
    {
        name: 'cart',
        /**
         * Opens and verifies the empty cart.
         * @param pages - Page objects.
         * @param pages.cartPage - Cart.
         */
        show: async ({ cartPage }: Pages) => {
            await cartPage.open();
            await cartPage.checkCart({ names: [] });
        },
    },
    {
        name: 'checkout details',
        /**
         * Opens and verifies the details step.
         * @param pages - Page objects.
         * @param pages.checkoutPage - Checkout.
         */
        show: async ({ checkoutPage }: Pages) => {
            await checkoutPage.open();
            await checkoutPage.checkDetails({ firstName: '' });
        },
    },
];

test.describe('Accessibility: signed out', () => {
    test.use({ storageState: SIGNED_OUT_STATE });

    /**
     * Test Description: scans the sign-in page.
     */
    test('Has no violations on the sign-in page', TEST_TAG_REGRESSION, async ({ page, loginPage }) => {
        await loginPage.open();
        await loginPage.checkSignIn({ error: null });

        expect(await findAccessibilityViolations(page)).toEqual([]);
    });

    /**
     * Test Description: scans with the error shown.
     */
    test('Has no violations on a refused sign-in', TEST_TAG_REGRESSION, async ({ page, loginPage }) => {
        await loginPage.open();
        await loginPage.configureSignIn(USERS.lockedOut);
        await loginPage.checkSignIn({ error: 'Sorry, this user has been locked out.' });

        expect(await findAccessibilityViolations(page)).toEqual([]);
    });
});

test.describe('Accessibility', () => {
    for (const { name, show } of SIGNED_IN_PAGES) {
        /**
         * Test Description: scans the page.
         */
        test(
            `Has no violations on the ${name}`,
            TEST_TAG_REGRESSION,
            async ({ page, productsPage, cartPage, checkoutPage }) => {
                await show({ productsPage, cartPage, checkoutPage });

                expect(await findAccessibilityViolations(page)).toEqual([]);
            },
        );
    }

    /**
     * Test Description: scans a cart with a product.
     */
    test('Has no violations on a filled cart', TEST_TAG_REGRESSION, async ({ page, productsPage, cartPage }) => {
        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK], proceed: 'cart' });
        await cartPage.checkCart({ names: [BACKPACK] });

        expect(await findAccessibilityViolations(page)).toEqual([]);
    });

    /**
     * Test Description: scans the overview.
     */
    test(
        'Has no violations on the checkout overview',
        TEST_TAG_REGRESSION,
        async ({ page, productsPage, cartPage, checkoutPage }) => {
            await productsPage.open();
            await productsPage.configureProducts({ add: [BACKPACK], proceed: 'cart' });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'continue' });
            await checkoutPage.checkOverview({ prices: [CATALOG[BACKPACK]] });

            expect(await findAccessibilityViolations(page)).toEqual([]);
        },
    );

    /**
     * Test Description: scans the confirmation.
     */
    test(
        'Has no violations on the checkout confirmation',
        TEST_TAG_REGRESSION,
        async ({ page, productsPage, cartPage, checkoutPage }) => {
            await productsPage.open();
            await productsPage.configureProducts({ add: [BACKPACK], proceed: 'cart' });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'continue', overview: 'finish' });
            await checkoutPage.checkConfirmation({ header: 'Thank you for your order!' });

            expect(await findAccessibilityViolations(page)).toEqual([]);
        },
    );
});
