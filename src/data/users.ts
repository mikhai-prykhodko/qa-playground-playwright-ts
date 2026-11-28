/**
 * Test users of the QA Playground app. Defaults are the public demo accounts
 * (documented on the app's login page); override them in .env to run against
 * another environment.
 */
const env = (name: string, fallback: string) => process.env[name]?.trim() || fallback;

const PASSWORD = env('QA_PASSWORD', 'Test1234!');

export const USERS = {
  standard: {
    username: env('QA_STANDARD_USER', 'standard_user'),
    password: PASSWORD,
    displayName: 'Standard User',
    role: 'user',
  },
  admin: { username: env('QA_ADMIN_USER', 'admin_user'), password: PASSWORD, displayName: 'Admin User', role: 'admin' },
  locked: {
    username: env('QA_LOCKED_USER', 'locked_user'),
    password: PASSWORD,
    displayName: 'Locked User',
    role: 'user',
  },
} as const;

export type UserKey = keyof typeof USERS;
