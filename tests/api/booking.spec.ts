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

        const found = await bookingApi.findByLastName(booking.lastname);

        expect(idListSchema.parse(await found.json())).toEqual([{ bookingid: id }]);
    });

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
