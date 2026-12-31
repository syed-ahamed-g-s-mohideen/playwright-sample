import { test as base } from '@playwright/test';
import { BookingApi } from '@api/bookingApi/bookingApi';
import { buildBooking } from '@api/bookingApi/bookingData';
import type { Booking } from '@api/bookingApi/schemas';

type ApiFixtures = {
    bookingApi: BookingApi;
    booking: { id: number; data: Booking };
};

export const test = base.extend<ApiFixtures>({
    /**
     * Provides the booking client.
     * @param fixtures - Built-in fixtures.
     * @param fixtures.request - HTTP client.
     * @param use - Runs the test.
     */
    bookingApi: async ({ request }, use) => {
        await use(new BookingApi(request));
    },
    /**
     * Provides a booking and deletes it afterwards.
     * @param fixtures - Dependencies.
     * @param fixtures.bookingApi - Booking client.
     * @param use - Runs the test.
     */
    booking: async ({ bookingApi }, use) => {
        const data = buildBooking();
        const id = await bookingApi.createAndReturnId(data);

        try {
            await use({ id, data });
        } finally {
            await bookingApi.remove(id, await bookingApi.token());
        }
    },
});

export { expect } from '@playwright/test';
