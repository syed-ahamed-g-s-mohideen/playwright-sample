import { test as base } from '@playwright/test';
import { BookingApi } from '@api/bookingApi/bookingApi';
import { buildBooking } from '@api/bookingApi/bookingData';
import type { Booking } from '@api/bookingApi/schemas';

type ApiFixtures = {
    bookingApi: BookingApi;
    booking: { id: number; data: Booking };
};

export const test = base.extend<ApiFixtures>({
    bookingApi: async ({ request }, use) => {
        await use(new BookingApi(request));
    },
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
