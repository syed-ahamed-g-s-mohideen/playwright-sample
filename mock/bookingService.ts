import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

// A stand-in for the public booking service, so that a pull request does not depend on it. It answers as the service
// does today, known defects included. The weekly run checks the real one, which shows when the two differ.

type Booking = Record<string, unknown> & { bookingdates: { checkin: string; checkout: string } };
type Answer = { status: number; body: unknown };

const bookings = new Map<number, Booking>();
const tokens = new Set<string>();
let lastId = 0;

/**
 * A plain text answer.
 * @param status - HTTP status.
 * @param body - The text.
 * @returns The answer.
 */
const text = (status: number, body: string): Answer => ({ status, body });
/**
 * Tells whether a value is a date the service can read.
 * @param value - Any value.
 * @returns Whether it is a text that holds a date.
 */
const isDate = (value: unknown) => typeof value === 'string' && !Number.isNaN(Date.parse(value));

/**
 * Tells whether a booking has every required field, each of the right type.
 * @param body - What was sent.
 * @returns Whether it can be saved.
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
 * Lists the ids of the bookings that match the filters.
 * @param filters - Query of the request.
 * @returns The answer. Both date filters leave out what the documentation promises, as the service does.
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
 * Changes or deletes one booking.
 * @param method - PUT, PATCH or DELETE.
 * @param id - Booking id.
 * @param body - What was sent.
 * @returns The answer. An unknown id gives 405 and a wrong price is saved as null, as the service does.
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
 * Answers one request.
 * @param method - HTTP method.
 * @param url - Address called.
 * @param token - Token in the cookie.
 * @param body - What was sent.
 * @returns The answer.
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
 * Reads a request and answers it.
 * @param request - What came in.
 * @param response - Where the answer goes.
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
