/** Public practice accounts, printed on the sign-in page of the site itself. */
const PASSWORD = 'secret_sauce';

export const USERS = {
    standard: { username: 'standard_user', password: PASSWORD },
    lockedOut: { username: 'locked_out_user', password: PASSWORD },
    problem: { username: 'problem_user', password: PASSWORD },
    error: { username: 'error_user', password: PASSWORD },
} as const;

export type User = { username: string; password: string };

/** Where the signed-in browser state is saved for the tests that start signed in. */
export const SIGNED_IN_STATE = '.auth/standard.json';

/** A browser with nothing saved, for the tests that start signed out. */
export const SIGNED_OUT_STATE = { cookies: [], origins: [] };
