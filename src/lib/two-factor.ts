import { randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { PoolConnection } from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2';
import pool from './db';
import { createSession, tokenHash } from './auth';
import { demoEnabled, getDemoAccount, isDemoEmail } from './demo';
import { maskPhone, normalizePhone } from './phone';
import { assertSmsConfigured, checkSmsVerification, sendSmsVerification, SmsError } from './twilio-verify';

const COOKIE = 'gym_2fa';
const TTL = 10 * 60;
const COOLDOWN = 60;
const MAX_ATTEMPTS = 5;
const MAX_SENDS = 5;
const MAX_RECENT_FAILURES = 10;

export class TwoFactorError extends Error {
  status: number;
  terminal: boolean;
  retryAfter: number;
  constructor(message: string, status = 400, terminal = false, retryAfter = 0) {
    super(message);
    this.name = 'TwoFactorError';
    this.status = status;
    this.terminal = terminal;
    this.retryAfter = retryAfter;
  }
}

interface Account extends RowDataPacket {
  id_Naudotojas: number; el_pastas: string; telefono_nr: string;
  slaptazodzio_hash: string; aktyvus: number; role: number;
}
interface Challenge extends RowDataPacket {
  token_hash: string; user_id: number; email: string; phone: string;
  password_fingerprint: string; method: 'sms' | 'demo'; verification_sid: string | null;
  attempts: number; send_count: number; consumed: number; remaining: number; retry_after: number;
}
interface Budget extends RowDataPacket { sends: number; failures: number; retry_after: number }
export interface TwoFactorInfo {
  method: 'sms' | 'demo'; maskedPhone: string; demoCode: string | null;
  expiresIn: number; retryAfter: number;
}

const expired = () => new TwoFactorError('Patvirtinimo laikas baigėsi. Prisijunkite iš naujo.', 410, true);
async function transaction<T>(action: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await action(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally { connection.release(); }
}

async function pendingToken() {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

async function lockAccount(connection: PoolConnection, userId: number) {
  const [rows] = await connection.execute<Account[]>(`SELECT id_Naudotojas, el_pastas, telefono_nr,
    slaptazodzio_hash, aktyvus, role FROM Naudotojai WHERE id_Naudotojas=? FOR UPDATE`, [userId]);
  return rows[0];
}

async function budget(connection: PoolConnection, userId: number) {
  const [rows] = await connection.execute<Budget[]>(`SELECT COALESCE(SUM(send_count),0) AS sends,
    COALESCE(SUM(attempts),0) AS failures,
    COALESCE(GREATEST(0,60-TIMESTAMPDIFF(SECOND,MAX(last_sent_at),UTC_TIMESTAMP())),0) AS retry_after
    FROM Auth_challenges WHERE user_id=? AND created_at>DATE_SUB(UTC_TIMESTAMP(),INTERVAL 15 MINUTE)`, [userId]);
  return rows[0];
}

function checkSendBudget(recent: Budget) {
  if (Number(recent.sends) >= MAX_SENDS) {
    throw new TwoFactorError('Pasiektas SMS siuntimo limitas. Pabandykite po 15 minučių.', 429, false, 900);
  }
  if (Number(recent.retry_after) > 0) {
    throw new TwoFactorError(`Kitą kodą galėsite siųsti po ${recent.retry_after} sek.`, 429, false, Number(recent.retry_after));
  }
}

function matches(challenge: Challenge, user: Account | undefined) {
  if (!user?.aktyvus || challenge.consumed || challenge.remaining <= 0 || challenge.attempts >= MAX_ATTEMPTS) return false;
  if (user.el_pastas.toLowerCase() !== challenge.email || tokenHash(user.slaptazodzio_hash) !== challenge.password_fingerprint) return false;
  if (challenge.method === 'demo') return demoEnabled() && isDemoEmail(user.el_pastas);
  return !isDemoEmail(user.el_pastas) && normalizePhone(user.telefono_nr) === challenge.phone;
}

function publicInfo(challenge: Challenge): TwoFactorInfo {
  return {
    method: challenge.method,
    maskedPhone: challenge.method === 'sms' ? maskPhone(challenge.phone) : '',
    demoCode: challenge.method === 'demo' ? getDemoAccount(challenge.email)!.verificationCode : null,
    expiresIn: Number(challenge.remaining), retryAfter: Number(challenge.retry_after),
  };
}

const challengeQuery = `SELECT c.*, TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),c.expires_at) AS remaining,
  GREATEST(0,60-TIMESTAMPDIFF(SECOND,c.last_sent_at,UTC_TIMESTAMP())) AS retry_after
  FROM Auth_challenges c WHERE c.token_hash=?`;

export async function clearPendingTwoFactor() {
  const token = await pendingToken();
  if (token) await pool.execute('UPDATE Auth_challenges SET consumed=1 WHERE token_hash=?', [tokenHash(token)]);
  (await cookies()).delete(COOKIE);
}

export async function startTwoFactor(userId: number, passwordHash: string): Promise<void> {
  const token = randomBytes(32).toString('hex');
  const hash = tokenHash(token);
  const previous = await pendingToken();
  // Keep expired records for a day: their sends/failed checks still count toward rate limits.
  await pool.execute('DELETE FROM Auth_challenges WHERE created_at<DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 DAY)');
  const destination = await transaction(async connection => {
    const user = await lockAccount(connection, userId);
    if (!user?.aktyvus || user.slaptazodzio_hash !== passwordHash) throw expired();
    const demo = getDemoAccount(user.el_pastas);
    if (demo && !demoEnabled()) throw expired();
    const phone = demo ? '' : normalizePhone(user.telefono_nr);
    if (phone === null) throw new TwoFactorError('Paskyros telefono numeris netinkamas SMS siuntimui. Kreipkitės į administratorių.');
    const recent = await budget(connection, userId);
    if (Number(recent.failures) >= MAX_RECENT_FAILURES) {
      throw new TwoFactorError('Per daug neteisingų kodų. Pabandykite po 15 minučių.', 429, false, 900);
    }
    if (!demo) { assertSmsConfigured(); checkSendBudget(recent); }
    if (previous) await connection.execute('UPDATE Auth_challenges SET consumed=1 WHERE token_hash=?', [tokenHash(previous)]);
    await connection.execute(`INSERT INTO Auth_challenges
      (token_hash,user_id,email,phone,password_fingerprint,method,expires_at,created_at,last_sent_at)
      VALUES (?,?,?,?,?,?,DATE_ADD(UTC_TIMESTAMP(),INTERVAL 10 MINUTE),UTC_TIMESTAMP(),UTC_TIMESTAMP())`,
    [hash, userId, user.el_pastas.toLowerCase(), phone, tokenHash(user.slaptazodzio_hash), demo ? 'demo' : 'sms']);
    return { phone, demo: !!demo };
  });

  try {
    if (!destination.demo) {
      const sid = await sendSmsVerification(destination.phone);
      await pool.execute('UPDATE Auth_challenges SET verification_sid=? WHERE token_hash=?', [sid, hash]);
    }
    (await cookies()).set(COOKIE, token, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: TTL,
    });
  } catch (error) {
    await pool.execute('UPDATE Auth_challenges SET consumed=1 WHERE token_hash=?', [hash]);
    throw error;
  }
}

export async function getPendingTwoFactor(): Promise<TwoFactorInfo | null> {
  const token = await pendingToken();
  if (!token) return null;
  const [challenges] = await pool.execute<Challenge[]>(challengeQuery, [tokenHash(token)]);
  const challenge = challenges[0];
  if (!challenge) return null;
  const [users] = await pool.execute<Account[]>('SELECT id_Naudotojas,el_pastas,telefono_nr,slaptazodzio_hash,aktyvus,role FROM Naudotojai WHERE id_Naudotojas=?', [challenge.user_id]);
  return matches(challenge, users[0]) ? publicInfo(challenge) : null;
}

// Every verification/resend locks the user first, then the challenge. Parallel
// requests cannot reuse a challenge or bypass its send/check limits.
async function withPending<T>(action: (connection: PoolConnection, challenge: Challenge, user: Account) => Promise<T>) {
  const token = await pendingToken();
  if (!token) throw expired();
  const hash = tokenHash(token);
  const [found] = await pool.execute<Challenge[]>('SELECT user_id FROM Auth_challenges WHERE token_hash=?', [hash]);
  if (!found[0]) throw expired();
  return transaction(async connection => {
    const user = await lockAccount(connection, found[0].user_id);
    const [rows] = await connection.execute<Challenge[]>(`${challengeQuery} FOR UPDATE`, [hash]);
    const challenge = rows[0];
    if (!challenge || !matches(challenge, user)) throw expired();
    const recent = await budget(connection, challenge.user_id);
    if (Number(recent.failures) >= MAX_RECENT_FAILURES) {
      throw new TwoFactorError('Per daug neteisingų kodų. Pabandykite po 15 minučių.', 429, true, 900);
    }
    return action(connection, challenge, user);
  });
}

export async function verifyTwoFactor(code: string): Promise<{ id: number; role: number }> {
  if (!/^\d{6}$/.test(code)) throw new TwoFactorError('Įveskite šešių skaitmenų kodą.');
  const result = await withPending(async (connection, challenge, user) => {
    let approved = false;
    try {
      if (challenge.method === 'demo') {
        const expected = getDemoAccount(challenge.email)!.verificationCode;
        approved = code.length === expected.length && timingSafeEqual(Buffer.from(code), Buffer.from(expected));
      } else {
        if (!challenge.verification_sid) throw expired();
        approved = await checkSmsVerification(challenge.verification_sid, code);
      }
    } catch (error) {
      if (!(error instanceof SmsError) || !error.terminal) throw error;
      await connection.execute('UPDATE Auth_challenges SET consumed=1 WHERE token_hash=?', [challenge.token_hash]);
      return { error };
    }
    if (!approved) {
      await connection.execute('UPDATE Auth_challenges SET attempts=attempts+1 WHERE token_hash=?', [challenge.token_hash]);
      const terminal = challenge.attempts + 1 >= MAX_ATTEMPTS;
      return { error: new TwoFactorError(terminal ? 'Per daug bandymų. Prisijunkite iš naujo.' : 'Neteisingas patvirtinimo kodas.', terminal ? 410 : 401, terminal) };
    }
    await connection.execute('UPDATE Auth_challenges SET consumed=1 WHERE token_hash=?', [challenge.token_hash]);
    // Keep approval, single-use consumption and session creation atomic while
    // the account is locked, including concurrent password changes.
    await createSession(user.id_Naudotojas, connection);
    return { user: { id: user.id_Naudotojas, role: user.role } };
  });
  if (result.error) throw result.error;
  (await cookies()).delete(COOKIE);
  return result.user!;
}

export async function resendTwoFactor(): Promise<TwoFactorInfo> {
  return withPending(async (connection, challenge) => {
    if (challenge.retry_after > 0) throw new TwoFactorError('Prieš siųsdami dar kartą palaukite.', 429, false, Number(challenge.retry_after));
    if (challenge.send_count >= MAX_SENDS) throw new TwoFactorError('Pasiektas siuntimo limitas. Prisijunkite iš naujo.', 429);
    if (challenge.method === 'sms') checkSendBudget(await budget(connection, challenge.user_id));
    // Reserve the send before contacting the provider, including failed sends.
    await connection.execute('UPDATE Auth_challenges SET send_count=send_count+1,last_sent_at=UTC_TIMESTAMP() WHERE token_hash=?', [challenge.token_hash]);
    let error: unknown;
    if (challenge.method === 'sms') {
      try {
        const sid = await sendSmsVerification(challenge.phone);
        await connection.execute('UPDATE Auth_challenges SET verification_sid=? WHERE token_hash=?', [sid, challenge.token_hash]);
      } catch (caught) { error = caught; }
    }
    return { ...publicInfo(challenge), retryAfter: COOLDOWN, error };
  }).then(result => {
    if (result.error) throw result.error;
    return { method: result.method, maskedPhone: result.maskedPhone, demoCode: result.demoCode, expiresIn: result.expiresIn, retryAfter: result.retryAfter };
  });
}
