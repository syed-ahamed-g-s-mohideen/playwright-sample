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
     * Hands a test the booking client.
     * @param fixtures - Playwright's own fixtures.
     * @param fixtures.request - Sends the requests.
     * @param use - Runs the test with the client.
     */
    bookingApi: async ({ request }, use) => {
        await use(new BookingApi(request));
    },
    /**
     * Creates a booking for one test and deletes it afterwards.
     * @param fixtures - The fixtures this one builds on.
     * @param fixtures.bookingApi - Creates and deletes the booking.
     * @param use - Runs the test with the booking's id and content.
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
