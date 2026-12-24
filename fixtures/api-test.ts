import { test as base } from '@playwright/test';
import { BookingClient } from '../api/booking-client';

export const test = base.extend<{ bookings: BookingClient }>({
  bookings: async ({ request }, use) => {
    await use(new BookingClient(request));
  },
});

export { expect } from '@playwright/test';
