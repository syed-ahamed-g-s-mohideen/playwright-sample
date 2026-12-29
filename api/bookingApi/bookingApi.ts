import { expect, type APIRequestContext } from '@playwright/test';
import endpoints from './endpoints';
import { createdSchema, type Booking } from './schemas';

// The administrator account published in the API's own documentation.
export const ADMIN = { username: 'admin', password: process.env.BOOKER_PASSWORD ?? 'password123' };

/**
 * Sends booking requests and returns the raw response, so each test decides what to check.
 */
export class BookingApi {
    constructor(private readonly request: APIRequestContext) {}

    /**
     * Asks for a token.
     * @param credentials - Account to ask with.
     * @returns The response.
     */
    auth(credentials: Record<string, unknown> = ADMIN) {
        return this.request.post(endpoints.auth, { data: credentials });
    }

    /**
     * Asks for a token and returns it.
     * @returns The token.
     */
    async token() {
        const { token } = (await (await this.auth()).json()) as { token?: string };

        expect(token).toBeTruthy();
        return token!;
    }

    /**
     * Health check.
     * @returns The response.
     */
    ping() {
        return this.request.get(endpoints.ping);
    }

    /**
     * Creates a booking.
     * @param booking - What to book.
     * @returns The response.
     */
    create(booking: Booking | Record<string, unknown>) {
        return this.request.post(endpoints.bookings, { data: booking });
    }

    /**
     * Creates a booking for a test that needs one to exist.
     * @param booking - What to book.
     * @returns Its id.
     */
    async createAndReturnId(booking: Booking) {
        const response = await this.create(booking);

        expect(response.status()).toBe(200);
        return createdSchema.parse(await response.json()).bookingid;
    }

    /**
     * Reads one booking.
     * @param id - Booking id.
     * @returns The response.
     */
    get(id: number) {
        return this.request.get(endpoints.booking(id));
    }

    /**
     * Searches bookings.
     * @param filters - Fields to filter by, such as lastname or checkin.
     * @returns The response.
     */
    find(filters: Record<string, string>) {
        return this.request.get(endpoints.bookings, { params: filters });
    }

    /**
     * Replaces a booking.
     * @param id - Booking id.
     * @param booking - New content.
     * @param token - Token from auth. Leave out to send none.
     * @returns The response.
     */
    replace(id: number, booking: Booking | Record<string, unknown>, token?: string) {
        return this.request.put(endpoints.booking(id), { data: booking, headers: tokenHeader(token) });
    }

    /**
     * Changes some fields of a booking.
     * @param id - Booking id.
     * @param changes - Fields to change.
     * @param token - Token from auth. Leave out to send none.
     * @returns The response.
     */
    update(id: number, changes: Partial<Booking> | Record<string, unknown>, token?: string) {
        return this.request.patch(endpoints.booking(id), { data: changes, headers: tokenHeader(token) });
    }

    /**
     * Deletes a booking.
     * @param id - Booking id.
     * @param token - Token from auth. Leave out to send none.
     * @returns The response.
     */
    remove(id: number, token?: string) {
        return this.request.delete(endpoints.booking(id), { headers: tokenHeader(token) });
    }
}

/**
 * The header the API reads the token from.
 * @param token - Token from auth, if any.
 * @returns The headers to send.
 */
function tokenHeader(token?: string): Record<string, string> {
    return token ? { Cookie: `token=${token}` } : {};
}
