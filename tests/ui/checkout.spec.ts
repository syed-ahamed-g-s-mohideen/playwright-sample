import { test } from '@fixtures/uiTest';
import { BACKPACK, BIKE_LIGHT, CATALOG } from '@utils/catalog';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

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
     * Adds a product and opens the cart.
     */
    test.beforeEach('Put a product in the cart', async ({ productsPage }) => {
        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK], proceed: 'cart' });
    });

    /**
     * Test Description: totals, confirmation and an emptied cart.
     */
    test('Places an order', TEST_TAG_SMOKE, async ({ productsPage, cartPage, checkoutPage }) => {
        const expectedPrices = [CATALOG[BACKPACK]];

        await cartPage.checkCart({ names: [BACKPACK], quantities: [1], prices: expectedPrices });
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'continue' });
        await checkoutPage.checkOverview({
            names: [BACKPACK],
            quantities: [1],
            prices: expectedPrices,
            payment: PAYMENT,
            shipping: SHIPPING,
        });
        await checkoutPage.configureCheckout({ overview: 'finish' });
        await checkoutPage.checkConfirmation({ ...CONFIRMATION, cartCount: 0 });

        await checkoutPage.configureCheckout({ backToProducts: true });
        await productsPage.checkProducts({ cartCount: 0, notInCart: [BACKPACK] });
        await cartPage.open();
        await cartPage.checkCart({ names: [], cartCount: 0 });
    });

    /**
     * Test Description: the product survives a reload.
     */
    test('Keeps the cart after a reload', TEST_TAG_REGRESSION, async ({ page, cartPage }) => {
        await page.reload();
        await cartPage.checkCart({ names: [BACKPACK], quantities: [1], cartCount: 1 });
    });

    /**
     * Test Description: the count is unchanged.
     */
    test('Keeps the count when shopping continues', TEST_TAG_REGRESSION, async ({ cartPage, productsPage }) => {
        await cartPage.configureCart({ proceed: 'continueShopping' });
        await productsPage.checkProducts({ cartCount: 1, inCart: [BACKPACK] });
    });

    /**
     * Test Description: cart and list both show the removal.
     */
    test('Empties the cart', TEST_TAG_REGRESSION, async ({ cartPage, productsPage }) => {
        await cartPage.configureCart({ remove: [BACKPACK] });
        await cartPage.checkCart({ names: [], cartCount: 0 });

        await cartPage.configureCart({ proceed: 'continueShopping' });
        await productsPage.checkProducts({ cartCount: 0, notInCart: [BACKPACK] });
    });

    for (const { field, label } of REQUIRED) {
        /**
         * Test Description: the field is named, others kept, then it continues.
         */
        test(`Stops without the ${label.toLowerCase()}`, TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
            const incomplete = { ...CUSTOMER, [field]: '' };

            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureCheckout({ ...incomplete, details: 'continue' });
            await checkoutPage.checkDetails({ ...incomplete, missingField: label });

            await checkoutPage.configureCheckout({ dismissError: true, [field]: CUSTOMER[field] });
            await checkoutPage.checkDetails({ ...CUSTOMER, missingField: null });
            await checkoutPage.configureCheckout({ details: 'continue' });
            await checkoutPage.checkOverview({ names: [BACKPACK] });
        });
    }

    /**
     * Test Description: the first field is named.
     */
    test('Names the first detail when all are missing', TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureCheckout({ details: 'continue' });
        await checkoutPage.checkDetails({ firstName: '', lastName: '', postalCode: '', missingField: 'First Name' });
    });

    /**
     * Test Description: the cart is unchanged.
     */
    test('Keeps the cart when the details are cancelled', TEST_TAG_REGRESSION, async ({ cartPage, checkoutPage }) => {
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'cancel' });
        await cartPage.checkCart({ names: [BACKPACK], quantities: [1], cartCount: 1 });
    });

    /**
     * Test Description: nothing is ordered.
     */
    test(
        'Keeps the cart when the overview is cancelled',
        TEST_TAG_REGRESSION,
        async ({ cartPage, checkoutPage, productsPage }) => {
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'continue', overview: 'cancel' });
            await productsPage.checkProducts({ cartCount: 1, inCart: [BACKPACK] });
        },
    );
});

test.describe('Checkout: known defect of the error account', () => {
    test.use({ storageState: SIGNED_OUT_STATE });

    /**
     * Test Description: known defect, the last name box takes no typing.
     */
    test(
        'Keeps the typed last name',
        TEST_TAG_REGRESSION,
        async ({ loginPage, productsPage, cartPage, checkoutPage }) => {
            const { lastName, ...others } = CUSTOMER;

            await loginPage.open();
            await loginPage.configureSignIn(USERS.error);
            await productsPage.configureProducts({ add: [BACKPACK], proceed: 'cart' });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureCheckout(others);
            await checkoutPage.checkDetails(others);
            test.fail(true, 'error_user cannot type a last name');
            await checkoutPage.configureCheckout({ lastName });
            await checkoutPage.checkDetails({ lastName });
        },
    );
});

test.describe('Checkout: more than one product', () => {
    /**
     * Test Description: the sum covers both.
     */
    test('Adds up the prices', TEST_TAG_REGRESSION, async ({ productsPage, cartPage, checkoutPage }) => {
        const expectedPrices = [CATALOG[BACKPACK], CATALOG[BIKE_LIGHT]];

        await productsPage.open();
        await productsPage.configureProducts({ add: [BACKPACK, BIKE_LIGHT] });
        await productsPage.checkProducts({ cartCount: 2 });
        await productsPage.configureProducts({ proceed: 'cart' });
        await cartPage.checkCart({ names: [BACKPACK, BIKE_LIGHT], quantities: [1, 1], prices: expectedPrices });
        await cartPage.configureCart({ proceed: 'checkout' });
        await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'continue' });
        await checkoutPage.checkOverview({ names: [BACKPACK, BIKE_LIGHT], quantities: [1, 1], prices: expectedPrices });
    });

    /**
     * Test Description: only the remaining product is charged.
     */
    test(
        'Charges only what stays in the cart',
        TEST_TAG_REGRESSION,
        async ({ productsPage, cartPage, checkoutPage }) => {
            const expectedPrices = [CATALOG[BIKE_LIGHT]];

            await productsPage.open();
            await productsPage.configureProducts({ add: [BACKPACK, BIKE_LIGHT], proceed: 'cart' });
            await cartPage.configureCart({ remove: [BACKPACK] });
            await cartPage.checkCart({ names: [BIKE_LIGHT], prices: expectedPrices, cartCount: 1 });
            await cartPage.configureCart({ proceed: 'checkout' });
            await checkoutPage.configureCheckout({ ...CUSTOMER, details: 'continue' });
            await checkoutPage.checkOverview({ names: [BIKE_LIGHT], quantities: [1], prices: expectedPrices });
        },
    );
});
