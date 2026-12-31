const endpoints = {
    auth: '/auth', // Gives the token that changes and deletions need
    ping: '/ping', // Health check
    bookings: '/booking', // List and create
    /**
     * The address of one booking.
     * @param id - Booking id.
     * @returns The path.
     */
    booking: (id: number | string) => `/booking/${id}`,
};

export default endpoints;
