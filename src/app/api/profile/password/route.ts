import { NextResponse } from 'next/server';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '@/lib/db';
import { getUser, hashPassword, verifyPassword, destroySession } from '@/lib/auth';
import { isDemoEmail } from '@/lib/demo';
import { errorResponse, readBody, validPassword } from '@/lib/validation';
export const runtime = 'nodejs';
export async function PATCH(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);
    if (isDemoEmail(user.email)) return errorResponse('Bendros testinės paskyros slaptažodžio keisti negalima. Užregistruokite savo testinę paskyrą.');
    const body = await readBody(request);
    if (!body || typeof body.currentPassword !== 'string' || body.currentPassword.length > 128 || !validPassword(body.newPassword)) return errorResponse('Naujas slaptažodis turi būti 8–128 simbolių.');
    const [rows] = await pool.execute<RowDataPacket[]>('SELECT slaptazodzio_hash FROM Naudotojai WHERE id_Naudotojas=?', [user.id]);
    const old = rows[0]?.slaptazodzio_hash;
    if (!old || !(await verifyPassword(body.currentPassword, old))) return errorResponse('Dabartinis slaptažodis neteisingas.', 400);
    const hash = await hashPassword(body.newPassword);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>('UPDATE Naudotojai SET slaptazodzio_hash=? WHERE id_Naudotojas=? AND slaptazodzio_hash=?', [hash,user.id,old]);
      if (!result.affectedRows) { await connection.rollback(); return errorResponse('Slaptažodis jau pakeistas. Prisijunkite iš naujo.',409); }
      await connection.execute('DELETE FROM Auth_sessions WHERE user_id=?', [user.id]);
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; } finally { connection.release(); }
    await destroySession();
    return NextResponse.json({ success: true });
  } catch (error) { console.error('Password:', error); return errorResponse('Slaptažodžio pakeisti nepavyko.',500); }
}
