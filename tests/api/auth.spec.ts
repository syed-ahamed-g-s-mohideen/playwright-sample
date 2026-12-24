import { ADMIN } from '@api/bookingApi/bookingApi';
import { expect, test } from '@fixtures/apiTest';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';

test.describe('Booking API: access', () => {
    /**
     * Test Description: Verifies that the service is up.
     */
    test('Answers the health check', TEST_TAG_SMOKE, async ({ bookingApi }) => {
        expect((await bookingApi.ping()).status()).toBe(201);
    });

    /**
     * Test Description: Asks for a token with a wrong password. The API answers 200 and puts the refusal
     * in the body, so the body is what is checked.
     */
    test('Gives no token for a wrong password', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const response = await bookingApi.auth({ ...ADMIN, password: 'wrong' });

        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({ reason: 'Bad credentials' });
    });
});
