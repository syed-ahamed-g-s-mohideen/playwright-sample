import type { Page } from '@playwright/test';

/**
 * The parts of the sign-in page.
 * @param page - The page under test.
 * @returns A locator for each part.
 */
const selectors = (page: Page) => ({
    username: page.getByTestId('username'),
    password: page.getByTestId('password'),
    loginButton: page.getByRole('button', { name: 'Login' }), // Sends the form
    error: page.getByTestId('error'), // Why the sign-in was refused
    dismissError: page.getByTestId('error-button'), // Closes the reason
    signedIn: page.getByTestId('title'), // Heading of the page behind the form
});

export default selectors;
