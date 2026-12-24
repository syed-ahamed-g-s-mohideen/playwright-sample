const endpoints = {
    auth: '/auth', // Gives the token that changes and deletions need
    ping: '/ping', // Health check
    bookings: '/booking', // List and create
    /**
     * One booking.
     * @param id - Booking id.
     * @returns Its path.
     */
    booking: (id: number) => `/booking/${id}`,
};

export default endpoints;
