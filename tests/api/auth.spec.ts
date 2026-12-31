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
     * Test Description: Asks for a token with the documented account.
     */
    test('Gives a token for the documented account', TEST_TAG_SMOKE, async ({ bookingApi }) => {
        const response = await bookingApi.auth();

        expect(response.status()).toBe(200);
        expect(await response.json()).toEqual({ token: expect.stringMatching(/^\w[\w-]{9,}$/) });
    });

    const BAD_AUTH_BODIES: { title: string; body: Record<string, unknown> }[] = [
        { title: 'Gives no token for a wrong password', body: { ...ADMIN, password: 'wrong' } },
        { title: 'Gives no token without a password', body: { username: ADMIN.username } },
        { title: 'Gives no token without a username', body: { password: ADMIN.password } },
        { title: 'Gives no token for an empty body', body: {} },
        { title: 'Gives no token for wrong field types', body: { username: 123, password: true } },
    ];

    for (const { title, body } of BAD_AUTH_BODIES) {
        /**
         * Test Description: Asks for a token with invalid credentials. The API answers 200 and puts the
         * refusal in the body, so the body is what is checked.
         */
        test(title, TEST_TAG_REGRESSION, async ({ bookingApi }) => {
            const response = await bookingApi.auth(body);

            expect(response.status()).toBe(200);
            expect(await response.json()).toEqual({ reason: 'Bad credentials' });
        });
    }
});
