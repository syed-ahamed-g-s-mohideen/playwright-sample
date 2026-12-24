import { z } from 'zod';

/** Shape of one booking. Unknown fields are refused. */
export const bookingSchema = z.strictObject({
    firstname: z.string(),
    lastname: z.string(),
    totalprice: z.number(),
    depositpaid: z.boolean(),
    bookingdates: z.strictObject({ checkin: z.iso.date(), checkout: z.iso.date() }),
    additionalneeds: z.string().optional(),
});

/** Answer to a new booking. */
export const createdSchema = z.strictObject({ bookingid: z.number().int().positive(), booking: bookingSchema });

/** Answer to a search. */
export const idListSchema = z.array(z.strictObject({ bookingid: z.number().int().positive() }));

export type Booking = z.infer<typeof bookingSchema>;
