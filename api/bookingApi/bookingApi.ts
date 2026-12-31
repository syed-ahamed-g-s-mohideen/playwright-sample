import { expect, type APIRequestContext } from '@playwright/test';
import endpoints from './endpoints';
import { bookingSchema, createdSchema, idListSchema, type Booking } from './schemas';

// The administrator account published in the API's own documentation.
export const ADMIN = { username: 'admin', password: process.env.BOOKER_PASSWORD ?? 'password123' };

/**
 * Sends booking requests and returns the raw response, so each test decides what to check.
 */
export class BookingApi {
    /**
     * Binds the client to a request context.
     * @param request - Sends the requests.
     */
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
     * @param id - Booking id. A word can be given, to ask for an address that holds no booking.
     * @returns The response.
     */
    get(id: number | string) {
        return this.request.get(endpoints.booking(id));
    }

    /**
     * Verifies what is stored under an id.
     * @param id - Booking id.
     * @param expected - The whole booking, or null when there must be none.
     * @example
     * await bookingApi.checkBooking(id, null);
     */
    async checkBooking(id: number, expected: Booking | null) {
        const response = await this.get(id);

        expect(response.status()).toBe(expected ? 200 : 404);
        if (expected) expect(bookingSchema.parse(await response.json())).toEqual(expected);
    }

    /**
     * Verifies which bookings a search finds.
     * @param filters - Fields to filter by, such as lastname or checkin.
     * @param ids - Ids the search must return, and no others.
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
 * One line of a search result.
 * @param bookingid - Booking id.
 * @returns The line.
 */
function toListEntry(bookingid: number) {
    return { bookingid };
}

/**
 * The header the API reads the token from.
 * @param token - Token from auth, if any.
 * @returns The headers to send.
 */
function tokenHeader(token?: string): Record<string, string> {
    return token ? { Cookie: `token=${token}` } : {};
}
