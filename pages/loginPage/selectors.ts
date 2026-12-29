import type { Page } from '@playwright/test';

const selectors = (page: Page) => ({
    username: page.getByTestId('username'),
    password: page.getByTestId('password'),
    loginButton: page.getByRole('button', { name: 'Login' }), // Sends the form
    error: page.getByTestId('error'), // Why the sign-in was refused
});

export default selectors;
