import { defineConfig, devices } from '@playwright/test';
import { SIGNED_IN_STATE } from './utils/users';

const SHOP_URL = 'https://www.saucedemo.com';
// Pull requests use the stand-in.
const IS_MOCKED = process.env.MOCK_API === 'true';
const API_URL = IS_MOCKED ? 'http://localhost:4400' : 'https://restful-booker.herokuapp.com';

/**
 * Builds a signed-in browser project.
 * @param name - Project name.
 * @param device - Device profile.
 * @returns Project.
 */
function browser(name: string, device: keyof typeof devices) {
    return {
        name,
        testDir: './tests/ui',
        dependencies: ['setup'],
        use: { ...devices[device], baseURL: SHOP_URL, storageState: SIGNED_IN_STATE },
    };
}

export default defineConfig({
    fullyParallel: true,
    // Public sites can be slow.
    timeout: 60_000,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    // Flakiness against the stand-in is a fault.
    failOnFlakyTests: IS_MOCKED,
    webServer: IS_MOCKED ? { command: 'node mock/bookingService.ts', url: `${API_URL}/ping` } : undefined,
    workers: process.env.CI ? 2 : 4,
    reporter: process.env.SHARDED
        ? [['github'], ['blob']]
        : [[process.env.CI ? 'github' : 'list'], ['html', { open: 'never' }]],
    use: {
        testIdAttribute: 'data-test',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
    projects: [
        { name: 'setup', testDir: './tests/setup', testMatch: '*.setup.ts', use: { baseURL: SHOP_URL } },
        browser('chromium', 'Desktop Chrome'),
        browser('firefox', 'Desktop Firefox'),
        browser('webkit', 'Desktop Safari'),
        browser('mobile', 'Pixel 7'),
        {
            name: 'api',
            testDir: './tests/api',
            use: { baseURL: API_URL, extraHTTPHeaders: { Accept: 'application/json' } },
        },
    ],
});
