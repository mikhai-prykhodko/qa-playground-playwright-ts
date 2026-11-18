/**
 * Demo credentials of the QA Playground app (public, documented on its login page).
 * Can be overridden through env vars to run against another environment.
 */
const PASSWORD = process.env.QA_PASSWORD ?? 'Test1234!';

export const USERS = {
  standard: { username: process.env.QA_USER ?? 'standard_user', password: PASSWORD, displayName: 'Standard User', role: 'user' },
  admin: { username: 'admin_user', password: PASSWORD, displayName: 'Admin User', role: 'admin' },
  locked: { username: 'locked_user', password: PASSWORD, displayName: 'Locked User', role: 'user' },
} as const;

export type UserKey = keyof typeof USERS;
