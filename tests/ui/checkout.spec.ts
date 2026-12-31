import { test } from '@fixtures/uiTest';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';
const CUSTOMER = { firstName: 'Test', lastName: 'Buyer', postalCode: '600001' };
const PAYMENT = 'SauceCard #31337';
const SHIPPING = 'Free Pony Express Delivery!';
const CONFIRMATION = {
    header: 'Thank you for your order!',
    message: 'Your order has been dispatched, and will arrive just as fast as the pony can get there!',
};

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
        await productsPage.configureProducts({ add: [BACKPACK], openCart: true });
    });

    /**
     * Test Description: Orders a product and verifies the totals, the confirmation and that the cart is empty
     * afterwards.
     */
    test('Places an order', TEST_TAG_SMOKE, async ({ productsPage, cartPage, checkoutPage }) => {
        await productsPage.open();
        const expectedPrices = await productsPage.readPrices(BACKPACK);

        await productsPage.configureProducts({ openCart: true });
        await cartPage.checkCart({ names: [BACKPACK], quantities: [1], prices: expectedPrices });
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'continue' });
        await checkoutPage.checkOverview({
            names: [BACKPACK],
            quantities: [1],
            prices: expectedPrices,
            payment: PAYMENT,
            shipping: SHIPPING,
        });
        await checkoutPage.configureOverview({ proceed: 'finish' });
        await checkoutPage.checkConfirmation({ ...CONFIRMATION, cartCount: 0 });

        await checkoutPage.backToProducts();
        await productsPage.checkProducts({ cartCount: 0, notInCart: [BACKPACK] });
        await cartPage.open();
        await cartPage.checkCart({ names: [], cartCount: 0 });
    });

    /**
     * Test Description: Reloads the cart and verifies that the product is still in it.
     */
    test('Keeps the cart after a reload', TEST_TAG_REGRESSION, async ({ page, cartPage }) => {
        await page.reload();
        await cartPage.checkCart({ names: [BACKPACK], quantities: [1], cartCount: 1 });
    });

    /**
     * Test Description: Goes back to the list from the cart and verifies that the count is unchanged.
     */
    test('Keeps the count when shopping continues', TEST_TAG_REGRESSION, async ({ cartPage, productsPage }) => {
        await cartPage.configureCart({ proceed: 'continueShopping' });
        await productsPage.checkProducts({ cartCount: 1, inCart: [BACKPACK] });
    });

    /**
     * Test Description: Removes the product from the cart and verifies that the cart and the list both show it.
     */
    test('Empties the cart', TEST_TAG_REGRESSION, async ({ cartPage, productsPage }) => {
        await cartPage.configureCart({ remove: [BACKPACK] });
        await cartPage.checkCart({ names: [], cartCount: 0 });

        await cartPage.configureCart({ proceed: 'continueShopping' });
        await productsPage.checkProducts({ cartCount: 0, notInCart: [BACKPACK] });
    });

    for (const { field, label } of REQUIRED) {
        /**
         * Test Description: Leaves one detail empty, verifies that the checkout names it and keeps the others,
         * then fills it in and continues.
         */
        test(`Stops without the ${label.toLowerCase()}`, TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
            const incomplete = { ...CUSTOMER, [field]: '' };

            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureDetails({ ...incomplete, proceed: 'continue' });
            await checkoutPage.checkDetails({ ...incomplete, missingField: label });

            await checkoutPage.configureDetails({ dismissError: true, [field]: CUSTOMER[field] });
            await checkoutPage.checkDetails({ ...CUSTOMER, missingField: null });
            await checkoutPage.configureDetails({ proceed: 'continue' });
            await checkoutPage.checkOverview({ names: [BACKPACK] });
        });
    }

    /**
     * Test Description: Sends the empty form and verifies that the first missing detail is named.
     */
    test('Names the first detail when all are missing', TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureDetails({ proceed: 'continue' });
        await checkoutPage.checkDetails({ firstName: '', lastName: '', postalCode: '', missingField: 'First Name' });
    });

    /**
     * Test Description: Cancels at the details step and verifies that the cart is unchanged.
     */
    test('Keeps the cart when the details are cancelled', TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'cancel' });
        await cartPage.checkCart({ names: [BACKPACK], quantities: [1], cartCount: 1 });
    });

    /**
     * Test Description: Cancels at the overview and verifies that nothing was ordered.
     */
    test(
        'Keeps the cart when the overview is cancelled',
        TEST_TAG_REGRESSION,
        async ({ cartPage, checkoutPage, productsPage }) => {
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'continue' });
            await checkoutPage.configureOverview({ proceed: 'cancel' });
            await productsPage.checkProducts({ cartCount: 1, inCart: [BACKPACK] });
        },
    );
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
            const { lastName, ...others } = CUSTOMER;

            await loginPage.open();
            await loginPage.configureSignIn(USERS.error);
            await productsPage.configureProducts({ add: [BACKPACK], openCart: true });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureDetails(others);
            await checkoutPage.checkDetails(others);
            test.fail(true, 'error_user cannot type a last name');
            await checkoutPage.configureDetails({ lastName });
            await checkoutPage.checkDetails({ lastName });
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

        await productsPage.configureProducts({ add: [BACKPACK, BIKE_LIGHT] });
        await productsPage.checkProducts({ cartCount: 2 });
        await productsPage.configureProducts({ openCart: true });
        await cartPage.checkCart({ names: [BACKPACK, BIKE_LIGHT], quantities: [1, 1], prices: expectedPrices });
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'continue' });
        await checkoutPage.checkOverview({ names: [BACKPACK, BIKE_LIGHT], quantities: [1, 1], prices: expectedPrices });
    });

    /**
     * Test Description: Takes one of two products out of the cart and verifies that only the other is charged.
     */
    test(
        'Charges only what stays in the cart',
        TEST_TAG_REGRESSION,
        async ({ productsPage, cartPage, checkoutPage }) => {
            await productsPage.open();
            const expectedPrices = await productsPage.readPrices(BIKE_LIGHT);

            await productsPage.configureProducts({ add: [BACKPACK, BIKE_LIGHT], openCart: true });
            await cartPage.configureCart({ remove: [BACKPACK] });
            await cartPage.checkCart({ names: [BIKE_LIGHT], prices: expectedPrices, cartCount: 1 });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureDetails({ ...CUSTOMER, proceed: 'continue' });
            await checkoutPage.checkOverview({ names: [BIKE_LIGHT], quantities: [1], prices: expectedPrices });
        },
    );
});
