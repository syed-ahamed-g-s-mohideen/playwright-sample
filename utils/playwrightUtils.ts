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
 * Verifies a counter badge. A count of 0 means that no badge is shown.
 * @param badge - Locator of the badge.
 * @param count - Expected number.
 */
export async function verifyBadge(badge: Locator, count: number) {
    if (count === 0) await expect(badge).toHaveCount(0);
    else await expect(badge).toHaveText(String(count));
}

/**
 * Writes an amount in whole cents as a dollar price, such as "$29.99".
 * @param cents - The amount in cents.
 * @returns The price.
 */
export function formatCents(cents: number) {
    return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Adds numbers up.
 * @param values - The numbers.
 * @returns Their sum, 0 for none.
 */
export function sumOf(values: readonly number[]) {
    return values.reduce((sum, value) => sum + value, 0);
}

/**
 * Sorts a copy of some values: numbers by size, text by the alphabet.
 * @param values - Numbers or text, all of one kind.
 * @param isReversed - True to put the largest or the last first.
 * @returns The sorted copy.
 */
export function sortedCopy(values: readonly (number | string)[], isReversed: boolean) {
    const sorted = [...values].sort((a, b) =>
        typeof a === 'number' ? a - (b as number) : a.localeCompare(b as string),
    );

    if (isReversed) sorted.reverse();
    return sorted;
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
 * Reads a dollar label such as "Item total: $39.98" as whole cents.
 * @param text - The label.
 * @returns The amount in cents.
 */
export function toCents(text: string) {
    const match = text.match(/\$(\d+)\.(\d{2})/);

    if (!match) throw new Error(`No dollar amount found in "${text}"`);
    return Number(match[1]) * 100 + Number(match[2]);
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
 * Reads every price a locator matches as whole cents, in page order.
 * @param prices - Locator of the price labels.
 * @returns The amounts in cents.
 */
export async function readCents(prices: Locator) {
    return (await prices.allTextContents()).map(toCents);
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

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * Runs an accessibility scan of the open page against WCAG 2.0, 2.1 and 2.2 A and AA.
 * @param page - The page under test.
 * @returns Each broken rule id with its affected element targets, sorted by rule id.
 */
export async function findAccessibilityViolations(page: Page) {
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();

    return violations
        .map((violation) => ({
            id: violation.id,
            nodes: violation.nodes.map((node) => node.target.join(' ')),
        }))
        .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Refuses an expectation with nothing in it, which would pass without checking anything.
 * @param expected - What a check method was given.
 */
export function requireExpectations(expected: object) {
    if (Object.values(expected).every((value) => value === undefined)) {
        throw new Error('Nothing to check: give at least one expected value.');
    }
}

/**
 * Refuses an option value a method does not know.
 * @param option - Name of the option.
 * @param value - What was given.
 * @param choices - What the method accepts.
 */
export function requireChoice(option: string, value: string, choices: readonly string[]) {
    if (!choices.includes(value)) {
        throw new Error(`Invalid ${option} "${value}". Valid values: ${choices.join(', ')}.`);
    }
}
