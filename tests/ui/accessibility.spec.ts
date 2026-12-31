import { expect, test } from '@fixtures/uiTest';
import type { CartPage } from '@pages/cartPage/cartPage';
import type { CheckoutPage } from '@pages/checkoutPage/checkoutPage';
import type { ProductsPage } from '@pages/productsPage/productsPage';
import { findAccessibilityViolations } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

const BACKPACK = 'Sauce Labs Backpack';
const CUSTOMER = { firstName: 'Test', lastName: 'Buyer', postalCode: '600001' };

type Pages = { productsPage: ProductsPage; cartPage: CartPage; checkoutPage: CheckoutPage };

const SIGNED_IN_PAGES = [
    {
        name: 'product list',
        /**
         * Opens the product list and verifies that it is shown.
         * @param pages - The page objects.
         * @param pages.productsPage - The product list.
         */
        show: async ({ productsPage }: Pages) => {
            await productsPage.open();
            await productsPage.checkProducts({ count: 6 });
        },
    },
    {
        name: 'cart',
        /**
         * Opens the empty cart and verifies that it is shown.
         * @param pages - The page objects.
         * @param pages.cartPage - The cart.
         */
        show: async ({ cartPage }: Pages) => {
            await cartPage.open();
            await cartPage.checkCart({ names: [] });
        },
    },
    {
        name: 'checkout details',
        /**
         * Opens the details step and verifies that it is shown.
         * @param pages - The page objects.
         * @param pages.checkoutPage - The checkout steps.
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
     * Test Description: Scans the sign-in page and verifies that no accessibility rule is broken.
     */
    test('Has no violations on the sign-in page', TEST_TAG_REGRESSION, async ({ page, loginPage }) => {
        await loginPage.open();
        await loginPage.checkSignIn({ error: null });

        expect(await findAccessibilityViolations(page)).toEqual([]);
    });

    /**
     * Test Description: Scans the sign-in page while it shows why a sign-in was refused.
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
         * Test Description: Scans the page and verifies that no accessibility rule is broken.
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
     * Test Description: Scans the cart while it holds a product.
     */
    test('Has no violations on a filled cart', TEST_TAG_REGRESSION, async ({ page, productsPage, cartPage }) => {
        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK], openCart: true });
        await cartPage.checkCart({ names: [BACKPACK] });

        expect(await findAccessibilityViolations(page)).toEqual([]);
    });

    /**
     * Test Description: Scans the checkout overview and verifies that no accessibility rule is broken.
     */
    test(
        'Has no violations on the checkout overview',
        TEST_TAG_REGRESSION,
        async ({ page, productsPage, cartPage, checkoutPage }) => {
            await productsPage.open();
            const expectedPrices = await productsPage.readPrices(BACKPACK);
            await productsPage.configureProducts({ add: [BACKPACK], openCart: true });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'continue' });
            await checkoutPage.checkOverview({ prices: expectedPrices });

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
            await productsPage.configureProducts({ add: [BACKPACK], openCart: true });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'continue' });
            await checkoutPage.configureOverview({ proceed: 'finish' });
            await checkoutPage.checkConfirmation({ header: 'Thank you for your order!' });

            expect(await findAccessibilityViolations(page)).toEqual([]);
        },
    );
});
