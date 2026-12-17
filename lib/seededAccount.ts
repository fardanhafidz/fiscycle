export const SEEDED_ACCOUNT_IDS = new Set([
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000004',
]);

export const SEEDED_ACCOUNT_EMAILS = new Set([
  'mitra@fiscycle.com',
  'b2b@fiscycle.com',
  'b2c@fiscycle.com',
  'admin@fiscycle.com',
]);

export function isSeededDemoAccount(
  user?: {
    id?: string | null;
    email?: string | null;
    isSeededAccount?: boolean;
  } | null
): boolean {
  if (!user) return false;
  if (user.isSeededAccount === true) return true;
  if (user.id) {
    if (SEEDED_ACCOUNT_IDS.has(user.id)) return true;
    if (
      typeof process !== 'undefined' &&
      process.env?.FISCYCLE_DEMO_USER_ID &&
      user.id === process.env.FISCYCLE_DEMO_USER_ID
    ) {
      return true;
    }
  }
  if (user.email && SEEDED_ACCOUNT_EMAILS.has(user.email.trim().toLowerCase())) {
    return true;
  }
  return false;
}
