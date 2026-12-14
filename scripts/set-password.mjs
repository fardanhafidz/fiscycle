// Membuat atau memperbarui akun login di Neon.
// Pakai: pnpm user:set
import { createInterface } from 'node:readline/promises';
import { randomBytes, scryptSync } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

const VALID_ROLES = new Set(['mitra', 'b2b', 'b2c', 'admin']);

const rl = createInterface({ input: process.stdin, output: process.stdout });
const email = (await rl.question('Email: ')).trim().toLowerCase();
const roleInput = ((await rl.question('Role (mitra/b2b/b2c/admin) [mitra]: ')).trim().toLowerCase() || 'mitra');
const nameInput = ((await rl.question('Nama [Pengguna Fiscycle]: ')).trim() || 'Pengguna Fiscycle');
const password = await rl.question('Password (min. 8 karakter, terlihat saat diketik): ');
rl.close();

if (!email.includes('@') || password.length < 8 || !VALID_ROLES.has(roleInput)) {
  console.error('Email tidak valid, role tidak valid, atau password terlalu pendek.');
  process.exit(1);
}

const salt = randomBytes(16);
const hash = `scrypt:${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;

const sql = neon(process.env.DATABASE_URL);
const [existing] = await sql`SELECT id FROM users WHERE lower(email) = ${email}`;
if (existing) {
  await sql`
    UPDATE users
    SET password_hash = ${hash}, role = ${roleInput}, name = ${nameInput}
    WHERE id = ${existing.id}
  `;
} else {
  await sql`
    INSERT INTO users (email, name, role, password_hash, partner_token_verified, onboarding_completed)
    VALUES (${email}, ${nameInput}, ${roleInput}, ${hash}, ${roleInput !== 'mitra'}, ${roleInput !== 'mitra'})
  `;
}
console.log(`Akun ${email} (${roleInput}) siap dipakai login.`);
