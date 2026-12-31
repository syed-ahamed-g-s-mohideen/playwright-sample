import { defineConfig, devices } from '@playwright/test';
import { SIGNED_IN_STATE } from './utils/users';

const SHOP_URL = 'https://www.saucedemo.com';
// Pull requests test against the stand-in of this repository, and not against the public service.
const IS_MOCKED = process.env.MOCK_API === 'true';
const API_URL = IS_MOCKED ? 'http://localhost:4400' : 'https://restful-booker.herokuapp.com';

/**
 * A browser project of the shop tests. Each starts from the session the setup project saved.
 * @param name - Project name.
 * @param device - Device to copy.
 * @returns The project.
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
    // Public practice sites can be slow to load, above all with several browsers at once.
    timeout: 60_000,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    // Nothing outside this repository can be slow here, so a flaky test is a fault. Live runs only name them.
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
