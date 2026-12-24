import { test } from '@fixtures/uiTest';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';
import { SIGNED_OUT_STATE, USERS } from '@utils/users';

test.use({ storageState: SIGNED_OUT_STATE });

const REFUSALS = [
    { when: 'the account is locked', user: USERS.lockedOut, message: 'Sorry, this user has been locked out.' },
    {
        when: 'the password is wrong',
        user: { ...USERS.standard, password: 'wrong' },
        message: 'Username and password do not match any user in this service',
    },
    { when: 'the user name is empty', user: { ...USERS.standard, username: '' }, message: 'Username is required' },
    { when: 'the password is empty', user: { ...USERS.standard, password: '' }, message: 'Password is required' },
];

test.describe('Sign in', () => {
    /**
     * Test Description: Signs in with a valid account, signs out again and verifies that the sign-in form
     * is back.
     */
    test('Signs in and out', TEST_TAG_SMOKE, async ({ loginPage, productsPage }) => {
        await loginPage.open();
        await loginPage.signIn(USERS.standard);
        await productsPage.verifyOpen();

        await productsPage.logout();
        await loginPage.verifyOpen();
    });

    for (const { when, user, message } of REFUSALS) {
        /**
         * Test Description: Sends a sign-in that must be refused and verifies the reason shown.
         */
        test(`Refuses the sign-in when ${when}`, TEST_TAG_REGRESSION, async ({ loginPage }) => {
            await loginPage.open();
            await loginPage.signIn(user);
            await loginPage.verifyRefused(message);
        });
    }

    /**
     * Test Description: Asks for the product list without signing in and verifies that it is refused.
     */
    test('Keeps a signed-out visitor away from the products', TEST_TAG_REGRESSION, async ({ loginPage }) => {
        await loginPage.open('/inventory.html');
        await loginPage.verifyRefused("You can only access '/inventory.html' when you are logged in.");
    });
});
