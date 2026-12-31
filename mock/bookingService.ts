import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

// Stand-in for the public booking service, known defects included; the weekly live run shows drift.

type Booking = Record<string, unknown> & { bookingdates: { checkin: string; checkout: string } };
type Answer = { status: number; body: unknown };

const bookings = new Map<number, Booking>();
const tokens = new Set<string>();
let lastId = 0;

/**
 * Builds a text answer.
 * @param status - HTTP status.
 * @param body - Text.
 * @returns Answer.
 */
const text = (status: number, body: string): Answer => ({ status, body });
/**
 * Checks for a readable date.
 * @param value - Any value.
 * @returns Whether it is one.
 */
const isDate = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value));

/**
 * Checks the required fields and types.
 * @param body - Request body.
 * @returns Whether it is valid.
 */
function isBooking(body: Record<string, unknown>): body is Booking {
    const dates = body.bookingdates as Partial<Booking['bookingdates']> | undefined;

    return (
        typeof body.firstname === 'string' &&
        typeof body.lastname === 'string' &&
        typeof body.totalprice === 'number' &&
        typeof body.depositpaid === 'boolean' &&
        isDate(dates?.checkin) &&
        isDate(dates?.checkout)
    );
}

/**
 * Finds matching booking ids.
 * @param filters - Query.
 * @returns Answer; the date filters are wrong, like the service's.
 */
function search(filters: URLSearchParams): Answer {
    const checkin = filters.get('checkin');
    const checkout = filters.get('checkout');
    if ([checkin, checkout].some((date) => date !== null && !isDate(date))) return text(500, 'Internal Server Error');

    const found = [...bookings].filter(
        ([, { firstname, lastname, bookingdates }]) =>
            [firstname, null].includes(filters.get('firstname')) &&
            [lastname, null].includes(filters.get('lastname')) &&
            (checkin === null || bookingdates.checkin > checkin) &&
            (checkout === null || bookingdates.checkout < checkout),
    );
    return { status: 200, body: found.map(([bookingid]) => ({ bookingid })) };
}

/**
 * Changes or deletes a booking.
 * @param method - PUT, PATCH or DELETE.
 * @param id - Booking id.
 * @param body - Request body.
 * @returns Answer, with the service's 405 and null price quirks.
 */
function change(method: string, id: number, body: Record<string, unknown>): Answer {
    const booking = bookings.get(id);
    if (!booking) return text(405, 'Method Not Allowed');
    if (method === 'DELETE') {
        bookings.delete(id);
        return text(201, 'Created');
    }
    if (method === 'PUT' && !isBooking(body)) return text(400, 'Bad Request');

    const changed = (method === 'PUT' ? body : { ...booking, ...body }) as Booking;
    if (typeof changed.totalprice !== 'number') changed.totalprice = null;
    bookings.set(id, changed);
    return { status: 200, body: changed };
}

/**
 * Routes a request.
 * @param method - HTTP method.
 * @param url - Address.
 * @param token - Cookie token.
 * @param body - Request body.
 * @returns Answer.
 */
function answer(method: string, url: URL, token: string, body: Record<string, unknown>): Answer {
    const id = Number(url.pathname.split('/')[2]);

    if (url.pathname === '/ping') return text(201, 'Created');
    if (url.pathname === '/auth') {
        if (body.username !== 'admin' || body.password !== 'password123') {
            return { status: 200, body: { reason: 'Bad credentials' } };
        }
        const created = randomUUID();
        tokens.add(created);
        return { status: 200, body: { token: created } };
    }
    if (method === 'GET' && url.pathname === '/booking') return search(url.searchParams);
    if (method === 'GET') {
        return bookings.has(id) ? { status: 200, body: bookings.get(id) } : text(404, 'Not Found');
    }
    if (method === 'POST') {
        if (!isBooking(body)) return text(500, 'Internal Server Error');
        lastId += 1;
        bookings.set(lastId, body);
        return { status: 200, body: { bookingid: lastId, booking: body } };
    }
    return tokens.has(token) ? change(method, id, body) : text(403, 'Forbidden');
}

/**
 * Serves one request.
 * @param request - Incoming request.
 * @param response - Outgoing response.
 */
async function handle(request: IncomingMessage, response: ServerResponse) {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);

    const sent = chunks.length ? (JSON.parse(Buffer.concat(chunks).toString()) as Record<string, unknown>) : {};
    const token = /token=([^;]+)/.exec(request.headers.cookie ?? '')?.[1] ?? '';
    const { status, body } = answer(request.method!, new URL(request.url!, 'http://localhost'), token, sent);

    response.writeHead(status, { 'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json' });
    response.end(typeof body === 'string' ? body : JSON.stringify(body));
}

createServer((request, response) => void handle(request, response)).listen(Number(process.env.PORT ?? 4400));
