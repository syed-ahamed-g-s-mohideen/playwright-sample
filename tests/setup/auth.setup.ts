import { test as setup } from '@fixtures/uiTest';
import { SIGNED_IN_STATE, USERS } from '@utils/users';

/**
 * Test Description: Signs in once through the form and saves the browser state, so the other tests
 * start signed in.
 */
setup('Sign in and save the session', async ({ page, loginPage, productsPage }) => {
    await loginPage.open();
    await loginPage.configureSignIn(USERS.standard);
    await productsPage.checkProducts({ count: 6 });
    await page.context().storageState({ path: SIGNED_IN_STATE });
});
