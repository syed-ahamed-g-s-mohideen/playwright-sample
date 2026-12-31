import type { Booking } from './schemas';

/**
 * Builds a valid booking with a unique surname.
 * @param overrides - Fields to set.
 * @returns Booking.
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
