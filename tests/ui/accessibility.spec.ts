import { expect, test } from '@fixtures/uiTest';
import { findAccessibilityViolations } from '@utils/playwrightUtils';
import { TEST_TAG_REGRESSION } from '@utils/tags';

const PAGES: { name: string; pageObject: 'productsPage' | 'cartPage' | 'checkoutPage' }[] = [
    { name: 'product list', pageObject: 'productsPage' },
    { name: 'cart', pageObject: 'cartPage' },
    { name: 'checkout details', pageObject: 'checkoutPage' },
];

test.describe('Accessibility', () => {
    for (const { name, pageObject } of PAGES) {
        /**
         * Test Description: Scans the page and verifies that no accessibility rule is broken.
         */
        test(
            `Has no violations on the ${name}`,
            TEST_TAG_REGRESSION,
            async ({ page, productsPage, cartPage, checkoutPage }) => {
                const opened = { productsPage, cartPage, checkoutPage }[pageObject];
                await opened.open();
                await opened.verifyOpen();

                expect(await findAccessibilityViolations(page)).toEqual([]);
            },
        );
    }
});
