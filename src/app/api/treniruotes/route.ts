import { NextResponse } from 'next/server';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { getUser, ROLE } from '@/lib/auth';
import pool from '@/lib/db';
import { errorResponse, readBody } from '@/lib/validation';

export const runtime = 'nodejs';

// Datetime-local values are Lithuanian local calendar times, not UTC instants.
function parseDateTime(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || value < '1000-01-01T00:00') return null;
  const date = new Date(`${value}:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 16) !== value) return null;
  return value.replace('T', ' ') + ':00';
}

export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);
    if (user.role !== ROLE.trainer) return errorResponse('Treniruotes kurti gali tik treneris.', 403);
    const body = await readBody(request);
    if (!body) return errorResponse('Netinkami duomenys.');
    const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
    const pavadinimas = text(body.pavadinimas), aprasymas = text(body.aprasymas), sale = text(body.sale);
    const pradzia = parseDateTime(body.pradzia), pabaiga = parseDateTime(body.pabaiga);
    const { vietu_sk, kaina, tipas } = body;
    if ([pavadinimas, aprasymas, sale].some(v => !v || v.length > 255)) return errorResponse('Įveskite pavadinimą, aprašymą ir salę (iki 255 simbolių).');
    if (!pradzia || !pabaiga || pabaiga <= pradzia) return errorResponse('Pabaiga turi būti vėlesnė už pradžią.');
    if (typeof vietu_sk !== 'number' || !Number.isInteger(vietu_sk) || vietu_sk < 1 || vietu_sk > 2147483647) return errorResponse('Vietų skaičius turi būti teigiamas sveikasis skaičius.');
    if (kaina !== null && (typeof kaina !== 'number' || !Number.isFinite(kaina) || kaina < 0 || kaina > 9999999.99 || Math.abs(kaina * 100 - Math.round(kaina * 100)) > 0.00001)) return errorResponse('Nurodykite tinkamą kainą (iki dviejų skaitmenų po kablelio) arba palikite tuščią.');
    if (typeof tipas !== 'number' || !Number.isInteger(tipas) || tipas < 1 || tipas > 2147483647) return errorResponse('Pasirinkite treniruotės tipą.');
    const [types] = await pool.execute<RowDataPacket[]>('SELECT id_Treniruotes_tipas FROM Treniruotes_tipas WHERE id_Treniruotes_tipas=?', [tipas]);
    if (!types.length) return errorResponse('Tokio treniruotės tipo nėra.');

    // Owner is always obtained from the authenticated session, never the request body.
    const [result] = await pool.execute<ResultSetHeader>(`INSERT INTO Treniruotes
      (pavadinimas, aprasymas, sale, pradzia, pabaiga, vietu_sk, kaina, tipas, fk_Naudotojas)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [pavadinimas, aprasymas, sale, pradzia, pabaiga, vietu_sk, kaina, tipas, user.id]);
    return NextResponse.json({ success: true, id: result.insertId }, { status: 201 });
  } catch (error) {
    console.error('Create training:', error);
    return errorResponse('Treniruotės sukurti nepavyko.', 500);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);
    if (user.role !== ROLE.trainer) return errorResponse('Treniruotes atšaukti gali tik treneris.', 403);
    const body = await readBody(request);
    const id = body?.id;
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || id > 2147483647) return errorResponse('Netinkamas treniruotės ID.');
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      // Atomic ownership check; no cancellation of another trainer's session.
      const [result] = await connection.execute<ResultSetHeader>(`UPDATE Treniruotes SET atsaukta=1
        WHERE id_Treniruote=? AND fk_Naudotojas=? AND atsaukta=0`, [id, user.id]);
      if (result.affectedRows !== 1) {
        await connection.rollback();
        return errorResponse('Treniruotė nerasta, jau atšaukta arba priklauso kitam treneriui.', 404);
      }
      // Existing active registrations and planned schedule entries are cancelled, not deleted.
      await connection.execute(`UPDATE Registracijos SET busena=3, atsaukimo_data=CURRENT_DATE()
        WHERE fk_Treniruote=? AND busena IN (1, 2) AND dalyvavo=0`, [id]);
      await connection.execute(`UPDATE Tvarkarascio_irasai SET busena=3
        WHERE fk_Treniruotė=? AND busena=1`, [id]);
      await connection.commit();
      return NextResponse.json({ success: true });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Cancel training:', error);
    return errorResponse('Treniruotės atšaukti nepavyko.', 500);
  }
}
