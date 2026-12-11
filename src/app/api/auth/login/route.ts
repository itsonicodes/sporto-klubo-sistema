import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import pool from '@/lib/db';
import { destroySession, verifyPassword } from '@/lib/auth';
import { demoEnabled, isDemoEmail } from '@/lib/demo';
import { errorResponse, readBody } from '@/lib/validation';
import { startTwoFactor } from '@/lib/two-factor';
import { twoFactorErrorResponse } from '@/lib/two-factor-response';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body || typeof body.email !== 'string' || typeof body.password !== 'string' || body.email.length > 255 || body.password.length > 128) return errorResponse('Įveskite el. paštą ir slaptažodį.');
  const email = body.email.trim().toLowerCase();
  try {
    const [rows] = await pool.execute<RowDataPacket[]>('SELECT id_Naudotojas, slaptazodzio_hash, aktyvus, role FROM Naudotojai WHERE el_pastas=? LIMIT 1', [email]);
    const user = rows[0];
    if (!user || !user.aktyvus || (isDemoEmail(email) && !demoEnabled()) || !(await verifyPassword(body.password, user.slaptazodzio_hash))) return errorResponse('Neteisingas el. paštas arba slaptažodis.', 401);
    await destroySession();
    await startTwoFactor(user.id_Naudotojas, user.slaptazodzio_hash);
    return NextResponse.json({ requiresTwoFactor: true });
  } catch (error) { return twoFactorErrorResponse(error); }
}
