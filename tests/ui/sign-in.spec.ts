import { expect, test } from '../../fixtures/ui-test';
import { USERS } from '../../fixtures/users';

test.describe('Sign in', () => {
  test('a valid account reaches the product list', async ({ page, loginPage }) => {
    await loginPage.signIn(USERS.standard.username, USERS.standard.password);

    await expect(page).toHaveURL(/inventory/);
  });
});
