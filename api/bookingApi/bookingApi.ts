import { expect, type APIRequestContext } from '@playwright/test';
import endpoints from './endpoints';
import { bookingSchema, createdSchema, idListSchema, type Booking } from './schemas';

// Published in the API's documentation.
export const ADMIN = { username: 'admin', password: process.env.BOOKER_PASSWORD ?? 'password123' };

/**
 * Booking API client returning raw responses.
 */
export class BookingApi {
    /**
     * Takes the request context.
     * @param request - HTTP client.
     */
    constructor(private readonly request: APIRequestContext) {}

    /**
     * Requests a token.
     * @param credentials - Login.
     * @returns Response.
     */
    auth(credentials: Record<string, unknown> = ADMIN) {
        return this.request.post(endpoints.auth, { data: credentials });
    }

    /**
     * Fetches a token.
     * @returns Token.
     */
    async token() {
        const { token } = (await (await this.auth()).json()) as { token?: string };

        expect(token).toBeTruthy();
        return token!;
    }

    /**
     * Checks service health.
     * @returns Response.
     */
    ping() {
        return this.request.get(endpoints.ping);
    }

    /**
     * Creates a booking.
     * @param booking - Body.
     * @returns Response.
     */
    create(booking: Booking | Record<string, unknown>) {
        return this.request.post(endpoints.bookings, { data: booking });
    }

    /**
     * Creates a booking a test depends on.
     * @param booking - Body.
     * @returns Its id.
     */
    async createAndReturnId(booking: Booking) {
        const response = await this.create(booking);

        expect(response.status()).toBe(200);
        return createdSchema.parse(await response.json()).bookingid;
    }

    /**
     * Reads a booking.
     * @param id - Id, or a word for no booking.
     * @returns Response.
     */
    get(id: number | string) {
        return this.request.get(endpoints.booking(id));
    }

    /**
     * Verifies a stored booking.
     * @param id - Booking id.
     * @param expected - Whole booking, or null for none.
     * @example
     * await bookingApi.checkBooking(id, null);
     */
    async checkBooking(id: number, expected: Booking | null) {
        const response = await this.get(id);

        expect(response.status()).toBe(expected ? 200 : 404);
        if (expected) expect(bookingSchema.parse(await response.json())).toEqual(expected);
    }

    /**
     * Verifies search results.
     * @param filters - E.g. lastname or checkin.
     * @param ids - Exact ids expected.
     * @example
     * await bookingApi.checkSearch({ lastname: 'Guest1' }, []);
     */
    async checkSearch(filters: Record<string, string>, ids: number[]) {
        const response = await this.find(filters);

        expect(response.status()).toBe(200);
        expect(idListSchema.parse(await response.json())).toEqual(ids.map(toListEntry));
    }

    /**
     * Searches bookings.
     * @param filters - E.g. lastname or checkin.
     * @returns Response.
     */
    find(filters: Record<string, string>) {
        return this.request.get(endpoints.bookings, { params: filters });
    }

    /**
     * Replaces a booking.
     * @param id - Booking id.
     * @param booking - Body.
     * @param token - Omit to send none.
     * @returns Response.
     */
    replace(id: number, booking: Booking | Record<string, unknown>, token?: string) {
        return this.request.put(endpoints.booking(id), { data: booking, headers: tokenHeader(token) });
    }

    /**
     * Patches a booking.
     * @param id - Booking id.
     * @param changes - Fields to change.
     * @param token - Omit to send none.
     * @returns Response.
     */
    update(id: number, changes: Partial<Booking> | Record<string, unknown>, token?: string) {
        return this.request.patch(endpoints.booking(id), { data: changes, headers: tokenHeader(token) });
    }

    /**
     * Deletes a booking.
     * @param id - Booking id.
     * @param token - Omit to send none.
     * @returns Response.
     */
    remove(id: number, token?: string) {
        return this.request.delete(endpoints.booking(id), { headers: tokenHeader(token) });
    }
}

/**
 * Builds a search result entry.
 * @param bookingid - Booking id.
 * @returns Entry.
 */
function toListEntry(bookingid: number) {
    return { bookingid };
}

/**
 * Builds the token header.
 * @param token - Auth token.
 * @returns Headers.
 */
function tokenHeader(token?: string): Record<string, string> {
    return token ? { Cookie: `token=${token}` } : {};
}
