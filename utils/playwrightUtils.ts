import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Verifies the path of the open page, ignoring the host.
 * @param page - The page under test.
 * @param path - Expected path, such as "/cart.html".
 */
export async function verifyPath(page: Page, path: string) {
    await expect.poll(() => new URL(page.url()).pathname).toBe(path);
}

/**
 * Reads the number out of a price label such as "Item total: $39.98".
 * @param text - The label.
 * @returns The amount.
 */
export function toAmount(text: string) {
    return Number(text.slice(text.indexOf('$') + 1));
}

/**
 * Reads every price a locator matches, in page order.
 * @param prices - Locator of the price labels.
 * @returns The amounts.
 */
export async function readAmounts(prices: Locator) {
    return (await prices.allTextContents()).map(toAmount);
}

/**
 * Stops pictures from loading, to show a page still works without them.
 * @param page - The page under test.
 * @returns The addresses stopped so far, filled as the page asks for them.
 */
export async function blockImages(page: Page) {
    const blocked: string[] = [];

    await page.route('**/*.{png,jpg,jpeg,svg}', (route) => {
        blocked.push(route.request().url());
        return route.abort();
    });
    return blocked;
}

/**
 * Runs an accessibility scan of the open page against WCAG 2 A and AA.
 * @param page - The page under test.
 * @returns The ids of the rules that are broken, sorted.
 */
export async function findAccessibilityViolations(page: Page) {
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();

    return violations.map((violation) => violation.id).sort();
}
