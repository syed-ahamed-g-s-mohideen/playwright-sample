import { buildBooking } from '../../api/booking-data';
import { expect, test } from '../../fixtures/api-test';

test.describe('Bookings', () => {
  test('a new booking can be read back', async ({ bookings }) => {
    const booking = buildBooking({ lastname: 'Readback' });

    const created = await bookings.create(booking);
    expect(created.status()).toBe(200);
    const { bookingid } = await created.json();

    const fetched = await bookings.get(bookingid);
    expect(fetched.status()).toBe(200);
    expect(await fetched.json()).toEqual(booking);
  });
});
