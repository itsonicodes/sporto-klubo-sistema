import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import type { RowDataPacket } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';
import pool from './db';
import { demoEnabled, isDemoEmail } from './demo';

const derive = promisify(scrypt);
const COOKIE = 'gym_session';
const MAX_AGE = 60 * 60 * 24 * 7;
export const ROLE = { trainer: 1, admin: 2, client: 3 } as const;
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64) as Buffer;
  return `scrypt$${salt}$${key.toString('hex')}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [algorithm, salt, hash] = stored.split('$');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt ?? '') || !/^[a-f0-9]{128}$/.test(hash ?? '')) return false;
  const candidate = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export async function createSession(userId: number, executor: Pick<PoolConnection, 'execute'> = pool) {
  const jar = await cookies();
  const previous = jar.get(COOKIE)?.value;
  const token = randomBytes(32).toString('hex');
  if (previous) await executor.execute('DELETE FROM Auth_sessions WHERE token_hash = ?', [tokenHash(previous)]);
  await executor.execute('DELETE FROM Auth_sessions WHERE expires_at <= UTC_TIMESTAMP()');
  await executor.execute('INSERT INTO Auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))', [tokenHash(token), userId]);
  jar.set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: MAX_AGE });
}
export interface User extends RowDataPacket {
  id: number; firstName: string; lastName: string; email: string; phone: string;
  birthDate: string; registeredAt: string; role: number; roleName: string;
}
export async function getUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const [rows] = await pool.execute<User[]>(`SELECT u.id_Naudotojas AS id, u.vardas AS firstName, u.pavarde AS lastName,
    u.el_pastas AS email, u.telefono_nr AS phone, u.gimimo_data AS birthDate,
    u.registracijos_data AS registeredAt, u.role, r.name AS roleName
    FROM Auth_sessions s JOIN Naudotojai u ON u.id_Naudotojas=s.user_id
    JOIN \`Role\` r ON r.id_Role=u.role
    WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() AND u.aktyvus=1`, [tokenHash(token)]);
  const user = rows[0];
  if (!user || (isDemoEmail(user.email) && !demoEnabled())) return null;
  return user;
}
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await pool.execute('DELETE FROM Auth_sessions WHERE token_hash=?', [tokenHash(token)]);
  jar.delete(COOKIE);
}
