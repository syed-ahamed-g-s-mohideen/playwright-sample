import { test } from '@fixtures/uiTest';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';
const CUSTOMER = { firstName: 'Test', lastName: 'Buyer', postalCode: '600001' };

const REQUIRED = [
    { field: 'firstName', label: 'First Name' },
    { field: 'lastName', label: 'Last Name' },
    { field: 'postalCode', label: 'Postal Code' },
] as const;

test.describe('Checkout', () => {
    /**
     * Adds one product and opens the cart before each test.
     */
    test.beforeEach('Put a product in the cart', async ({ productsPage }) => {
        await productsPage.open();
        await productsPage.addToCart(BACKPACK);
        await productsPage.openCart();
    });

    /**
     * Test Description: Orders a product and verifies the totals and the confirmation.
     */
    test('Places an order', TEST_TAG_SMOKE, async ({ productsPage, cartPage, checkoutPage }) => {
        await productsPage.open();
        const expectedPrices = await productsPage.readPrices(BACKPACK);

        await productsPage.openCart();
        await cartPage.verifyHolds(BACKPACK);
        await cartPage.checkout();
        await checkoutPage.enterDetails(CUSTOMER);
        await checkoutPage.verifyTotals(expectedPrices);
        await checkoutPage.finish();
        await checkoutPage.verifyComplete();
    });

    /**
     * Test Description: Reloads the cart and verifies that the product is still in it.
     */
    test('Keeps the cart after a reload', TEST_TAG_REGRESSION, async ({ page, cartPage }) => {
        await page.reload();
        await cartPage.verifyHolds(BACKPACK);
    });

    /**
     * Test Description: Goes back to the list from the cart and verifies that the count is unchanged.
     */
    test('Keeps the count when shopping continues', TEST_TAG_REGRESSION, async ({ cartPage, productsPage }) => {
        await cartPage.continueShopping();
        await productsPage.verifyOpen();
        await productsPage.verifyCartCount(1);
    });

    /**
     * Test Description: Removes the product from the cart and verifies that the cart is empty.
     */
    test('Empties the cart', TEST_TAG_REGRESSION, async ({ cartPage }) => {
        await cartPage.remove(BACKPACK);
        await cartPage.verifyHolds();
    });

    for (const { field, label } of REQUIRED) {
        /**
         * Test Description: Leaves one detail empty and verifies that the checkout names it.
         */
        test(`Stops without the ${label.toLowerCase()}`, TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
            await cartPage.checkout();
            await checkoutPage.enterDetails({ ...CUSTOMER, [field]: '' });
            await checkoutPage.verifyMissing(label);
        });
    }
});

test.describe('Checkout: known defect of the error account', () => {
    test.use({ storageState: SIGNED_OUT_STATE });

    /**
     * Test Description: The last name box of this account takes no typing. The test is expected to fail,
     * and reports when the defect is fixed.
     */
    test(
        'Keeps the typed last name',
        TEST_TAG_REGRESSION,
        async ({ loginPage, productsPage, cartPage, checkoutPage }) => {
            await loginPage.open();
            await loginPage.signIn(USERS.error);
            await productsPage.addToCart(BACKPACK);
            await productsPage.openCart();
            await cartPage.checkout();
            await checkoutPage.fillDetails(CUSTOMER);
            test.fail(true, 'error_user cannot type a last name');
            await checkoutPage.verifyLastName(CUSTOMER.lastName);
        },
    );
});

test.describe('Checkout: more than one product', () => {
    /**
     * Test Description: Orders two products and verifies that the sum covers both.
     */
    test('Adds up the prices', TEST_TAG_REGRESSION, async ({ productsPage, cartPage, checkoutPage }) => {
        await productsPage.open();
        const expectedPrices = await productsPage.readPrices(BACKPACK, BIKE_LIGHT);

        await productsPage.addToCart(BACKPACK, BIKE_LIGHT);
        await productsPage.verifyCartCount(2);
        await productsPage.openCart();
        await cartPage.verifyHolds(BACKPACK, BIKE_LIGHT);
        await cartPage.checkout();
        await checkoutPage.enterDetails(CUSTOMER);
        await checkoutPage.verifyTotals(expectedPrices);
    });
});
