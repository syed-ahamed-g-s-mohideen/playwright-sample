import type { Booking } from './schemas';

/**
 * A valid booking with a surname of its own, so parallel runs can tell their bookings apart.
 * @param overrides - The fields a test cares about.
 * @returns The booking.
 */
export function buildBooking(overrides: Partial<Booking> = {}): Booking {
    return {
        firstname: 'Test',
        lastname: `Guest${Date.now()}${Math.floor(Math.random() * 10_000)}`,
        totalprice: 120,
        depositpaid: true,
        bookingdates: { checkin: '2027-01-10', checkout: '2027-01-12' },
        additionalneeds: 'Breakfast',
        ...overrides,
    };
}
