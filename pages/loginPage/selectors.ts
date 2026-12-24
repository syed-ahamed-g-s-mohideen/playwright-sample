import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    username: page.locator('[data-test=username]'),
    password: page.locator('[data-test=password]'),
    loginButton: page.locator('[data-test=login-button]'), // Sends the form
    error: page.locator('[data-test=error]'), // Why the sign-in was refused
});

export default selectors;
