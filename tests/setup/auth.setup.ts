import { test as setup } from '@fixtures/uiTest';
import { SIGNED_IN_STATE, USERS } from '@utils/users';

/**
 * Test Description: saves a signed-in session for other tests.
 */
setup('Sign in and save the session', async ({ page, loginPage, productsPage }) => {
    await loginPage.open();
    await loginPage.configureSignIn(USERS.standard);
    await productsPage.checkProducts({ count: 6 });
    await page.context().storageState({ path: SIGNED_IN_STATE });
});
