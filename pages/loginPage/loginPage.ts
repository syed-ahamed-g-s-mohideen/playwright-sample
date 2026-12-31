import { expect, type Page } from '@playwright/test';
import { requireChoice, requireExpectations, verifyValues } from '@utils/playwrightUtils';
import selectors from './selectors';

const SUBMIT_WITH = ['button', 'enter', 'none'] as const;

/**
 * Sign-in actions; omitted keys are skipped.
 */
export type SignInForm = {
    username?: string;
    password?: string;
    submit?: (typeof SUBMIT_WITH)[number];
    dismissError?: boolean;
};

/**
 * Sign-in checks; omitted keys are skipped.
 */
export type SignInState = {
    /**
     * Text after "Epic sadface: ", or null for none.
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
     * Takes the page.
     * @param page - Browser page.
     */
    constructor(private readonly page: Page) {
        this.selectors = selectors(page);
    }

    /**
     * Opens a page signed out and waits for the form.
     * @param path - Requested page.
     */
    async open(path = '/') {
        await this.page.goto(path);
        await expect(this.selectors.loginButton).toBeVisible();
    }

    /**
     * Fills and submits the form, then awaits the answer.
     * @param config - Actions.
     * @param config.username - Empty clears.
     * @param config.password - Empty clears.
     * @param config.submit - 'button' (default), 'enter' or 'none'.
     * @param config.dismissError - Closes the error first.
     * @example
     * await loginPage.configureSignIn({ ...USERS.standard, submit: 'enter' });
     */
    async configureSignIn({ username, password, submit = 'button', dismissError }: SignInForm) {
        requireChoice('submit', submit, SUBMIT_WITH);

        if (dismissError) await this.dismissError();
        if (username !== undefined) await this.configureBox('username', username);
        if (password !== undefined) await this.configureBox('password', password);
        switch (submit) {
            case 'none':
                return;
            case 'enter':
                await this.selectors.password.press('Enter');
                break;
            default:
                await this.selectors.loginButton.click();
        }
        await expect(this.selectors.error.or(this.selectors.signedIn)).toBeVisible();
    }

    /**
     * Verifies the sign-in form.
     * @param expected - Checks.
     * @param expected.error - Error text, or null.
     * @param expected.username - Box value.
     * @param expected.password - Box value.
     * @param expected.isPasswordHidden - Whether it is masked.
     * @example
     * await loginPage.checkSignIn({ error: 'Username is required' });
     */
    async checkSignIn(expected: SignInState) {
        requireExpectations(expected);
        const { error, username, password, isPasswordHidden } = expected;

        await expect(this.selectors.loginButton).toBeVisible();
        switch (error) {
            case undefined:
                break;
            case null:
                await expect(this.selectors.error).toHaveCount(0);
                break;
            default:
                await expect(this.selectors.error).toHaveText(`Epic sadface: ${error}`);
        }
        await verifyValues([
            [this.selectors.username, username],
            [this.selectors.password, password],
        ]);
        if (isPasswordHidden !== undefined) {
            await expect(this.selectors.password).toHaveAttribute('type', isPasswordHidden ? 'password' : 'text');
        }
    }

    /**
     * Fills a box.
     * @param box - Which box.
     * @param value - Text.
     */
    private async configureBox(box: 'username' | 'password', value: string) {
        await this.selectors[box].fill(value);
        await expect(this.selectors[box]).toHaveValue(value);
    }

    /**
     * Closes the error.
     */
    private async dismissError() {
        await this.selectors.dismissError.click();
        await expect(this.selectors.error).toHaveCount(0);
    }
}
