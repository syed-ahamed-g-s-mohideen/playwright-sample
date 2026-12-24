import { expect, type Page } from '@playwright/test';
import type { User } from '@utils/users';
import selectors from './selectors';

/**
 * The sign-in page.
 */
export class LoginPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * @param page - The page under test.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens the page.
     * @param path - Page to ask for. A signed-out visitor is sent to the sign-in form.
     */
    async open(path = '/') {
        await this.page.goto(path);
    }

    /**
     * Fills the form and sends it.
     * @param user - Account to sign in with.
     */
    async signIn({ username, password }: User) {
        await this.selectors.username.fill(username);
        await this.selectors.password.fill(password);
        await this.selectors.loginButton.click();
    }

    /**
     * Verifies why the sign-in was refused.
     * @param message - Text the page shows after "Epic sadface: ".
     */
    async verifyRefused(message: string) {
        await expect(this.selectors.error).toHaveText(`Epic sadface: ${message}`);
    }

    /**
     * Verifies that the sign-in form is shown.
     */
    async verifyOpen() {
        await expect(this.selectors.loginButton).toBeVisible();
    }
}
