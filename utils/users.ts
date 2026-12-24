const PASSWORD = 'secret_sauce'; // Public, printed on the sign-in page

export const USERS = {
    standard: { username: 'standard_user', password: PASSWORD },
    lockedOut: { username: 'locked_out_user', password: PASSWORD },
    problem: { username: 'problem_user', password: PASSWORD },
    error: { username: 'error_user', password: PASSWORD },
} as const;

export type User = { username: string; password: string };

export const SIGNED_IN_STATE = '.auth/standard.json'; // Saved once by the setup project
export const SIGNED_OUT_STATE = { cookies: [], origins: [] }; // For tests that start signed out
