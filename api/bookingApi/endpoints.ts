const endpoints = {
    auth: '/auth', // Gives the token that changes and deletions need
    ping: '/ping', // Health check
    bookings: '/booking', // List and create
    booking: (id: number) => `/booking/${id}`, // One booking
};

export default endpoints;
