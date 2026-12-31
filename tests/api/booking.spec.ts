import type { BookingApi } from '@api/bookingApi/bookingApi';
import { buildBooking } from '@api/bookingApi/bookingData';
import { bookingSchema, createdSchema, idListSchema } from '@api/bookingApi/schemas';
import { expect, test } from '@fixtures/apiTest';
import type { APIResponse } from '@playwright/test';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';

const UNKNOWN_ID = 999_999_999;

/**
 * Deletes a booking if a negative creation request unexpectedly succeeded.
 * @param api - Booking API client.
 * @param response - Response returned by create.
 */
async function deleteIfCreated(api: BookingApi, response: APIResponse) {
    if (response.status() !== 200) return;

    const { bookingid } = createdSchema.parse(await response.json());
    await api.remove(bookingid, await api.token());
}

test.describe('Booking API: bookings', () => {
    /**
     * Test Description: Creates a booking, verifies the shape of the answer and reads it back.
     */
    test('Reads a new booking back', TEST_TAG_SMOKE, async ({ bookingApi }) => {
        const booking = buildBooking();

        const created = await bookingApi.create(booking);
        expect(created.status()).toBe(200);
        const { bookingid } = createdSchema.parse(await created.json());

        try {
            const fetched = await bookingApi.get(bookingid);
            expect(fetched.status()).toBe(200);
            expect(bookingSchema.parse(await fetched.json())).toEqual(booking);
        } finally {
            await bookingApi.remove(bookingid, await bookingApi.token());
        }
    });

    /**
     * Test Description: Searches by surname and verifies that only the new booking is found.
     */
    test('Finds a booking by surname', TEST_TAG_REGRESSION, async ({ bookingApi, booking }) => {
        const found = await bookingApi.find({ lastname: booking.data.lastname });

        expect(idListSchema.parse(await found.json())).toEqual([{ bookingid: booking.id }]);
    });

    /**
     * Test Description: Searches from the day before the check-in and verifies that the booking is found.
     */
    test(
        'Finds a booking that starts after the searched date',
        TEST_TAG_REGRESSION,
        async ({ bookingApi, booking }) => {
            const found = await bookingApi.find({ lastname: booking.data.lastname, checkin: '2027-01-09' });

            expect(idListSchema.parse(await found.json())).toEqual([{ bookingid: booking.id }]);
        },
    );

    // The documentation says both date filters return bookings on or after the date. The service does
    // otherwise. These are expected to fail, and report when it is fixed.
    const DATE_DEFECTS: { title: string; filter: Record<string, string> }[] = [
        { title: 'Includes a booking that starts on the searched date', filter: { checkin: '2027-01-10' } },
        { title: 'Includes a booking that ends after the searched date', filter: { checkout: '2027-01-11' } },
    ];

    for (const { title, filter } of DATE_DEFECTS) {
        /**
         * Test Description: Searches by a date and verifies the result the documentation promises.
         */
        test(title, TEST_TAG_REGRESSION, async ({ bookingApi, booking }) => {
            const found = await bookingApi.find({ lastname: booking.data.lastname, ...filter });

            const ids = idListSchema.parse(await found.json());

            test.fail(true, 'The date filters do not follow the documentation');
            expect(ids).toEqual([{ bookingid: booking.id }]);
        });
    }

    /**
     * Test Description: Replaces a booking, changes one field and verifies what is stored after each.
     */
    test('Replaces and changes a booking', TEST_TAG_REGRESSION, async ({ bookingApi, booking }) => {
        const token = await bookingApi.token();
        const replacement = buildBooking({ totalprice: 200, depositpaid: false });

        expect((await bookingApi.replace(booking.id, replacement, token)).status()).toBe(200);
        expect(await (await bookingApi.get(booking.id)).json()).toEqual(replacement);

        expect((await bookingApi.update(booking.id, { totalprice: 250 }, token)).status()).toBe(200);
        expect(await (await bookingApi.get(booking.id)).json()).toEqual({ ...replacement, totalprice: 250 });
    });

    /**
     * Test Description: Deletes a booking and verifies that it is gone.
     */
    test('Deletes a booking', TEST_TAG_REGRESSION, async ({ bookingApi, booking }) => {
        const removed = await bookingApi.remove(booking.id, await bookingApi.token());

        expect(removed.status()).toBe(201);
        expect((await bookingApi.get(booking.id)).status()).toBe(404);
    });

    /**
     * Test Description: Tries to change and delete without a token and verifies that both are refused and
     * the booking is unchanged.
     */
    test('Refuses changes without a token', TEST_TAG_REGRESSION, async ({ bookingApi, booking }) => {
        expect((await bookingApi.replace(booking.id, buildBooking())).status()).toBe(403);
        expect((await bookingApi.update(booking.id, { totalprice: 1 })).status()).toBe(403);
        expect((await bookingApi.remove(booking.id)).status()).toBe(403);
        expect(await (await bookingApi.get(booking.id)).json()).toEqual(booking.data);
    });

    /**
     * Test Description: Searches with an invalid date filter and expects a client error.
     */
    test('Refuses an invalid date filter', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const response = await bookingApi.find({ checkin: 'not-a-date' });

        expect([400, 500]).toContain(response.status()); // a service that is down is not the known defect
        test.fail(true, 'Invalid date filter returns 500 instead of 400');
        expect(response.status()).toBe(400);
    });

    const BAD_CREATE_BODIES: {
        title: string;
        body: Record<string, unknown>;
        statusToday: number;
        knownDefect: string;
    }[] = [
        {
            title: 'Refuses a new booking with missing fields',
            body: { firstname: 'OnlyFirst' },
            statusToday: 500,
            knownDefect: 'Missing required fields return 500 instead of 400',
        },
        {
            title: 'Refuses a new booking with wrong field types',
            body: { ...buildBooking(), firstname: 123, totalprice: 'notanumber', depositpaid: 'yes' },
            statusToday: 500,
            knownDefect: 'Wrong field types return 500 instead of 400',
        },
        {
            title: 'Refuses a new booking ending before it starts',
            body: buildBooking({ bookingdates: { checkin: '2027-01-15', checkout: '2027-01-10' } }),
            statusToday: 200,
            knownDefect: 'Accepts checkout before checkin with 200 instead of 400',
        },
    ];

    for (const { title, body, statusToday, knownDefect } of BAD_CREATE_BODIES) {
        /**
         * Test Description: Sends an invalid body when creating a booking and expects 400.
         */
        test(title, TEST_TAG_REGRESSION, async ({ bookingApi }) => {
            const response = await bookingApi.create(body);

            await deleteIfCreated(bookingApi, response);
            expect([400, statusToday]).toContain(response.status());
            test.fail(true, knownDefect);
            expect(response.status()).toBe(400);
        });
    }

    const BAD_CHANGE_BODIES: {
        title: string;
        method: 'replace' | 'update';
        body: Record<string, unknown>;
        statusToday?: number;
        knownDefect?: string;
    }[] = [
        { title: 'Refuses replacing a booking with an empty body', method: 'replace', body: {} },
        {
            title: 'Refuses replacing a booking ending before it starts',
            method: 'replace',
            body: buildBooking({ bookingdates: { checkin: '2027-01-15', checkout: '2027-01-10' } }),
            statusToday: 200,
            knownDefect: 'Accepts checkout before checkin with 200 instead of 400',
        },
        {
            title: 'Refuses updating a booking with wrong field types',
            method: 'update',
            body: { totalprice: 'bad' },
            statusToday: 200,
            knownDefect: 'Coerces invalid totalprice to null and returns 200 instead of 400',
        },
        {
            title: 'Refuses updating a booking ending before it starts',
            method: 'update',
            body: { bookingdates: { checkin: '2027-01-20', checkout: '2027-01-10' } },
            statusToday: 200,
            knownDefect: 'Accepts checkout before checkin with 200 instead of 400',
        },
    ];

    for (const { title, method, body, statusToday = 400, knownDefect } of BAD_CHANGE_BODIES) {
        /**
         * Test Description: Sends an invalid body when replacing or updating an existing booking and expects 400.
         */
        test(title, TEST_TAG_REGRESSION, async ({ bookingApi, booking }) => {
            const token = await bookingApi.token();
            const response = await bookingApi[method](booking.id, body, token);

            expect([400, statusToday]).toContain(response.status());
            test.fail(Boolean(knownDefect), knownDefect ?? '');
            expect(response.status()).toBe(400);
        });
    }

    const UNKNOWN_ID_CASES: {
        title: string;
        send: (api: BookingApi, token: string) => ReturnType<BookingApi['get']>;
        statusToday?: number;
        knownDefect?: string;
    }[] = [
        { title: 'Returns 404 for GET with an unknown id', send: (api) => api.get(UNKNOWN_ID) },
        {
            title: 'Returns 404 for PUT with an unknown id',
            send: (api, token) => api.replace(UNKNOWN_ID, buildBooking(), token),
            statusToday: 405,
            knownDefect: 'Returns 405 instead of 404 for an unknown id',
        },
        {
            title: 'Returns 404 for PATCH with an unknown id',
            send: (api, token) => api.update(UNKNOWN_ID, { totalprice: 20 }, token),
            statusToday: 405,
            knownDefect: 'Returns 405 instead of 404 for an unknown id',
        },
        {
            title: 'Returns 404 for DELETE with an unknown id',
            send: (api, token) => api.remove(UNKNOWN_ID, token),
            statusToday: 405,
            knownDefect: 'Returns 405 instead of 404 for an unknown id',
        },
    ];

    for (const { title, send, statusToday = 404, knownDefect } of UNKNOWN_ID_CASES) {
        /**
         * Test Description: Sends a request for an id that does not exist and expects 404.
         */
        test(title, TEST_TAG_REGRESSION, async ({ bookingApi }) => {
            const token = await bookingApi.token();
            const response = await send(bookingApi, token);

            expect([404, statusToday]).toContain(response.status());
            test.fail(Boolean(knownDefect), knownDefect ?? '');
            expect(response.status()).toBe(404);
        });
    }
});
