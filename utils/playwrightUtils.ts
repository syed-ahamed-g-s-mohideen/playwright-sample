import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Verifies the URL path.
 * @param page - Browser page.
 * @param path - E.g. "/cart.html".
 */
export async function verifyPath(page: Page, path: string) {
    await expect.poll(() => new URL(page.url()).pathname).toBe(path);
}

/**
 * Verifies a badge, hidden at 0.
 * @param badge - Badge locator.
 * @param count - Expected number.
 */
export async function verifyBadge(badge: Locator, count: number) {
    if (count === 0) await expect(badge).toHaveCount(0);
    else await expect(badge).toHaveText(String(count));
}

/**
 * Formats cents as dollars.
 * @param cents - Amount.
 * @returns E.g. "$29.99".
 */
export function formatCents(cents: number) {
    return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Sums numbers.
 * @param values - Numbers.
 * @returns Sum.
 */
export function sumOf(values: readonly number[]) {
    return values.reduce((sum, value) => sum + value, 0);
}

/**
 * Sorts a copy.
 * @param values - All numbers or all text.
 * @param isReversed - Descending.
 * @returns Sorted copy.
 */
export function sortedCopy(values: readonly (number | string)[], isReversed: boolean) {
    const sorted = [...values].sort((a, b) =>
        typeof a === 'number' ? a - (b as number) : a.localeCompare(b as string),
    );

    if (isReversed) sorted.reverse();
    return sorted;
}

/**
 * Extracts a label's amount.
 * @param text - Label.
 * @returns Amount.
 */
export function toAmount(text: string) {
    return Number(text.slice(text.indexOf('$') + 1));
}

/**
 * Extracts a label's amount in cents.
 * @param text - Label.
 * @returns Cents.
 */
export function toCents(text: string) {
    const match = text.match(/\$(\d+)\.(\d{2})/);

    if (!match) throw new Error(`No dollar amount found in "${text}"`);
    return Number(match[1]) * 100 + Number(match[2]);
}

/**
 * Reads all prices in page order.
 * @param prices - Price labels.
 * @returns Amounts.
 */
export async function readAmounts(prices: Locator) {
    return (await prices.allTextContents()).map(toAmount);
}

/**
 * Reads all prices as cents.
 * @param prices - Price labels.
 * @returns Cents.
 */
export async function readCents(prices: Locator) {
    return (await prices.allTextContents()).map(toCents);
}

/**
 * Blocks images.
 * @param page - Browser page.
 * @returns Blocked URLs, filled as requested.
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
 * Runs a WCAG A and AA scan.
 * @param page - Browser page.
 * @returns Broken rules with targets, sorted.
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
 * Verifies the text of each locator given an expectation.
 * @param checks - Locator and expected text pairs.
 */
export async function verifyTexts(checks: [Locator, string | string[] | undefined][]) {
    for (const [locator, text] of checks) {
        if (text !== undefined) await expect(locator).toHaveText(text);
    }
}

/**
 * Verifies the value of each box given an expectation.
 * @param checks - Box and expected value pairs.
 */
export async function verifyValues(checks: [Locator, string | undefined][]) {
    for (const [box, value] of checks) {
        if (value !== undefined) await expect(box).toHaveValue(value);
    }
}

/**
 * Verifies the number of matches of each locator given an expectation.
 * @param checks - Locator and expected count pairs.
 */
export async function verifyCounts(checks: [Locator, number | undefined][]) {
    for (const [locator, count] of checks) {
        if (count !== undefined) await expect(locator).toHaveCount(count);
    }
}

/**
 * Rejects empty expectations.
 * @param expected - Expectations given.
 */
export function requireExpectations(expected: object) {
    if (Object.values(expected).every((value) => value === undefined)) {
        throw new Error('Nothing to check: give at least one expected value.');
    }
}

/**
 * Rejects an unknown option value.
 * @param option - Option name.
 * @param value - Given value.
 * @param choices - Allowed values.
 */
export function requireChoice(option: string, value: string, choices: readonly string[]) {
    if (!choices.includes(value)) {
        throw new Error(`Invalid ${option} "${value}". Valid values: ${choices.join(', ')}.`);
    }
}
