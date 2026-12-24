import { buildBooking } from '@api/bookingApi/bookingData';
import { bookingSchema, createdSchema, idListSchema } from '@api/bookingApi/schemas';
import { expect, test } from '@fixtures/apiTest';
import { TEST_TAG_REGRESSION, TEST_TAG_SMOKE } from '@utils/tags';

test.describe('Booking API: bookings', () => {
    /**
     * Test Description: Creates a booking, verifies the shape of the answer and reads it back.
     */
    test('Reads a new booking back', TEST_TAG_SMOKE, async ({ bookingApi }) => {
        const booking = buildBooking();

        const created = await bookingApi.create(booking);
        expect(created.status()).toBe(200);
        const { bookingid } = createdSchema.parse(await created.json());

        const fetched = await bookingApi.get(bookingid);
        expect(fetched.status()).toBe(200);
        expect(bookingSchema.parse(await fetched.json())).toEqual(booking);
    });

    /**
     * Test Description: Searches by surname and verifies that only the new booking is found.
     */
    test('Finds a booking by surname', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const booking = buildBooking();
        const id = await bookingApi.createAndReturnId(booking);

        const found = await bookingApi.find({ lastname: booking.lastname });

        expect(idListSchema.parse(await found.json())).toEqual([{ bookingid: id }]);
    });

    /**
     * Test Description: Searches from the day before the check-in and verifies that the booking is found.
     */
    test('Finds a booking that starts after the searched date', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const booking = buildBooking();
        const id = await bookingApi.createAndReturnId(booking);

        const found = await bookingApi.find({ lastname: booking.lastname, checkin: '2027-01-09' });

        expect(idListSchema.parse(await found.json())).toEqual([{ bookingid: id }]);
    });

    // The documentation says both date filters return bookings on or after the date. The service does
    // otherwise. These are expected to fail, and report when it is fixed.
    const DATE_DEFECTS: { title: string; filter: Record<string, string> }[] = [
        { title: 'Includes a booking that starts on the searched date', filter: { checkin: '2027-01-10' } },
        { title: 'Includes a booking that ends after the searched date', filter: { checkout: '2027-01-11' } },
    ];

    for (const { title, filter } of DATE_DEFECTS) {
        /**
         * Test Description: Searches by a date and verifies the result the documentation promises.
         */
        test(title, TEST_TAG_REGRESSION, async ({ bookingApi }) => {
            const booking = buildBooking();
            const id = await bookingApi.createAndReturnId(booking);

            const found = await bookingApi.find({ lastname: booking.lastname, ...filter });

            const ids = idListSchema.parse(await found.json());

            test.fail(true, 'The date filters do not follow the documentation');
            expect(ids).toEqual([{ bookingid: id }]);
        });
    }

    /**
     * Test Description: Replaces a booking, changes one field and verifies what is stored after each.
     */
    test('Replaces and changes a booking', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const id = await bookingApi.createAndReturnId(buildBooking());
        const token = await bookingApi.token();
        const replacement = buildBooking({ totalprice: 200, depositpaid: false });

        expect((await bookingApi.replace(id, replacement, token)).status()).toBe(200);
        expect(await (await bookingApi.get(id)).json()).toEqual(replacement);

        expect((await bookingApi.update(id, { totalprice: 250 }, token)).status()).toBe(200);
        expect(await (await bookingApi.get(id)).json()).toEqual({ ...replacement, totalprice: 250 });
    });

    /**
     * Test Description: Deletes a booking and verifies that it is gone.
     */
    test('Deletes a booking', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const id = await bookingApi.createAndReturnId(buildBooking());

        const removed = await bookingApi.remove(id, await bookingApi.token());

        expect(removed.status()).toBe(201);
        expect((await bookingApi.get(id)).status()).toBe(404);
    });

    /**
     * Test Description: Tries to change and delete without a token and verifies that both are refused and
     * the booking is unchanged.
     */
    test('Refuses changes without a token', TEST_TAG_REGRESSION, async ({ bookingApi }) => {
        const booking = buildBooking();
        const id = await bookingApi.createAndReturnId(booking);

        expect((await bookingApi.replace(id, buildBooking())).status()).toBe(403);
        expect((await bookingApi.update(id, { totalprice: 1 })).status()).toBe(403);
        expect((await bookingApi.remove(id)).status()).toBe(403);
        expect(await (await bookingApi.get(id)).json()).toEqual(booking);
    });
});
