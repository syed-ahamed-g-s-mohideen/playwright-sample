import { expect, test } from '@fixtures/uiTest';
import { findAccessibilityViolations } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION } from '@utils/tags';

/** Broken rules the site has today. A new one fails the test, and so does a fix. */
const PAGES: { name: string; path: string; known: string[] }[] = [
    { name: 'product list', path: '/inventory.html', known: [] },
    { name: 'cart', path: '/cart.html', known: [] },
    { name: 'checkout details', path: '/checkout-step-one.html', known: [] },
];

test.describe('Accessibility', () => {
    for (const { name, path, known } of PAGES) {
        /**
         * Test Description: Scans the page and verifies that no new accessibility rule is broken.
         */
        test(`Has no new violations on the ${name}`, TEST_TAG_REGRESSION, async ({ page }) => {
            await page.goto(path);
            await expect(page.locator('[data-test=title]')).toBeVisible();

            expect(await findAccessibilityViolations(page)).toEqual(known);
        });
    }
});
