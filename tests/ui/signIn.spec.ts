import { test } from '@fixtures/uiTest';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

test.use({ storageState: SIGNED_OUT_STATE });

const NO_MATCH = 'Username and password do not match any user in this service';

const REFUSALS = [
    { when: 'the account is locked', user: USERS.lockedOut, message: 'Sorry, this user has been locked out.' },
    { when: 'the password is wrong', user: { ...USERS.standard, password: 'wrong' }, message: NO_MATCH },
    {
        when: 'the user name is in another case',
        user: { ...USERS.standard, username: 'Standard_User' },
        message: NO_MATCH,
    },
    { when: 'the user name is empty', user: { ...USERS.standard, username: '' }, message: 'Username is required' },
    { when: 'the password is empty', user: { ...USERS.standard, password: '' }, message: 'Password is required' },
    { when: 'both boxes are empty', user: { username: '', password: '' }, message: 'Username is required' },
];

const GUARDED_PATHS = [
    '/cart.html',
    '/checkout-step-one.html',
    '/checkout-step-two.html',
    '/checkout-complete.html',
    '/inventory-item.html',
];

test.describe('Sign in', () => {
    /**
     * Test Description: Signs in with a valid account, signs out again and verifies that the sign-in form
     * is back, empty, and that the session is over.
     */
    test('Signs in and out', TEST_TAG_SMOKE, async ({ loginPage, productsPage }) => {
        await loginPage.open();
        await loginPage.checkSignIn({ error: null, username: '', password: '', isPasswordHidden: true });
        await loginPage.configureSignIn(USERS.standard);
        await productsPage.checkProducts({ count: 6, cartCount: 0 });

        await productsPage.configureProducts({ proceed: 'signOut' });
        await loginPage.checkSignIn({ error: null, username: '', password: '' });

        await loginPage.open('/inventory.html');
        await loginPage.checkSignIn({ error: "You can only access '/inventory.html' when you are logged in." });
    });

    /**
     * Test Description: Sends the form with the Enter key instead of the button.
     */
    test('Signs in with the Enter key', TEST_TAG_REGRESSION, async ({ loginPage, productsPage }) => {
        await loginPage.open();
        await loginPage.configureSignIn({ ...USERS.standard, submit: 'enter' });
        await productsPage.checkProducts({ count: 6 });
    });

    for (const { when, user, message } of REFUSALS) {
        /**
         * Test Description: Sends a sign-in that must be refused and verifies the reason shown, and that the
         * boxes keep what was typed.
         */
        test(`Refuses the sign-in when ${when}`, TEST_TAG_REGRESSION, async ({ loginPage }) => {
            await loginPage.open();
            await loginPage.configureSignIn(user);
            await loginPage.checkSignIn({ error: message, ...user, isPasswordHidden: true });
        });
    }

    /**
     * Test Description: Closes the reason for a refusal and verifies that the form then works.
     */
    test('Signs in after the reason is closed', TEST_TAG_REGRESSION, async ({ loginPage, productsPage }) => {
        await loginPage.open();
        await loginPage.configureSignIn({ ...USERS.standard, password: 'wrong' });
        await loginPage.checkSignIn({ error: NO_MATCH });

        await loginPage.configureSignIn({ dismissError: true, submit: 'none' });
        await loginPage.checkSignIn({ error: null, username: USERS.standard.username, password: 'wrong' });

        await loginPage.configureSignIn({ password: USERS.standard.password });
        await productsPage.checkProducts({ count: 6 });
    });

    /**
     * Test Description: Asks for the product list without signing in and verifies that it is refused.
     */
    test('Keeps a signed-out visitor away from the products', TEST_TAG_REGRESSION, async ({ loginPage }) => {
        await loginPage.open('/inventory.html');
        await loginPage.checkSignIn({ error: "You can only access '/inventory.html' when you are logged in." });
    });

    for (const path of GUARDED_PATHS) {
        /**
         * Test Description: Asks for a page behind the sign-in and verifies that it is refused.
         */
        test(`Keeps a signed-out visitor away from ${path}`, TEST_TAG_REGRESSION, async ({ loginPage }) => {
            await loginPage.open(path);
            await loginPage.checkSignIn({ error: `You can only access '${path}' when you are logged in.` });
        });
    }
});
