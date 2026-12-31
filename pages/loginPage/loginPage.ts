import { expect, type Page } from '@playwright/test';
import { requireChoice, requireExpectations } from '@utils/playwrightUtils';
import selectors from './selectors';

const SUBMIT_WITH = ['button', 'enter', 'none'] as const;

/**
 * What to do on the sign-in form. A value left out is left alone.
 */
export type SignInForm = {
    username?: string;
    password?: string;
    submit?: (typeof SUBMIT_WITH)[number];
    dismissError?: boolean;
};

/**
 * What the sign-in form must show. A value left out is not checked.
 */
export type SignInState = {
    /**
     * Text after "Epic sadface: ", or null when no reason must be shown.
     */
    error?: string | null;
    username?: string;
    password?: string;
    isPasswordHidden?: boolean;
};

/**
 * The sign-in page.
 */
export class LoginPage {
    private readonly selectors: ReturnType<typeof selectors>;

    /**
     * Binds the page object to a browser page.
     * @param page - The page under test.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens a page as a signed-out visitor and waits for the sign-in form.
     * @param path - Page to ask for. A signed-out visitor is sent to the sign-in form.
     */
    async open(path = '/') {
        await this.page.goto(path);
        await expect(this.selectors.loginButton).toBeVisible();
    }

    /**
     * Works the sign-in form: closes a shown reason, fills the boxes and sends the form. After sending, it waits
     * until the page answers, with either a reason or the page behind the form.
     * @param config - What to do.
     * @param config.username - User name to type. An empty one empties the box.
     * @param config.password - Password to type. An empty one empties the box.
     * @param config.submit - How to send the form: 'button' (default), 'enter' from the password box, or 'none'.
     * @param config.dismissError - True to close the shown reason before anything else.
     * @example
     * await loginPage.configureSignIn({ ...USERS.standard, submit: 'enter' });
     */
    async configureSignIn({ username, password, submit = 'button', dismissError }: SignInForm) {
        requireChoice('submit', submit, SUBMIT_WITH);

        if (dismissError) await this.dismissError();
        if (username !== undefined) await this.configureBox('username', username);
        if (password !== undefined) await this.configureBox('password', password);
        if (submit === 'none') return;

        if (submit === 'button') await this.selectors.loginButton.click();
        else await this.selectors.password.press('Enter');
        await expect(this.selectors.error.or(this.selectors.signedIn)).toBeVisible();
    }

    /**
     * Verifies that the sign-in form is shown, and what it holds.
     * @param expected - What the form must show.
     * @param expected.error - Text after "Epic sadface: ", or null when no reason must be shown.
     * @param expected.username - Content of the user name box.
     * @param expected.password - Content of the password box.
     * @param expected.isPasswordHidden - Whether the password box hides what is typed.
     * @example
     * await loginPage.checkSignIn({ error: 'Username is required' });
     */
    async checkSignIn(expected: SignInState) {
        requireExpectations(expected);
        const { error, username, password, isPasswordHidden } = expected;

        await expect(this.selectors.loginButton).toBeVisible();
        if (error === null) await expect(this.selectors.error).toHaveCount(0);
        else if (error !== undefined) await expect(this.selectors.error).toHaveText(`Epic sadface: ${error}`);
        if (username !== undefined) await expect(this.selectors.username).toHaveValue(username);
        if (password !== undefined) await expect(this.selectors.password).toHaveValue(password);
        if (isPasswordHidden !== undefined) {
            await expect(this.selectors.password).toHaveAttribute('type', isPasswordHidden ? 'password' : 'text');
        }
    }

    /**
     * Types into one box and waits for the box to hold it.
     * @param box - Which box.
     * @param value - What to type.
     */
    private async configureBox(box: 'username' | 'password', value: string) {
        await this.selectors[box].fill(value);
        await expect(this.selectors[box]).toHaveValue(value);
    }

    /**
     * Closes the reason for a refusal and waits for it to go.
     */
    private async dismissError() {
        await this.selectors.dismissError.click();
        await expect(this.selectors.error).toHaveCount(0);
    }
}
