import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    username: page.locator('[data-test=username]'), // User name box
    password: page.locator('[data-test=password]'), // Password box
    loginButton: page.locator('[data-test=login-button]'), // Sends the form
    error: page.locator('[data-test=error]'), // Why the sign-in was refused
});

export default selectors;
