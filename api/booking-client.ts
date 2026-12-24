import type { APIRequestContext } from '@playwright/test';

export type Booking = {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds?: string;
};

/**
 * Sends booking requests and returns the raw response, so each test decides what to check.
 */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  create(booking: Booking) {
    return this.request.post('/booking', { data: booking });
  }

  get(id: number) {
    return this.request.get(`/booking/${id}`);
  }
}
