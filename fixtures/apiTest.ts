import { test as base } from '@playwright/test';
import { BookingApi } from '@api/bookingApi/bookingApi';

export const test = base.extend<{ bookingApi: BookingApi }>({
    bookingApi: async ({ request }, use) => {
        await use(new BookingApi(request));
    },
});

export { expect } from '@playwright/test';
