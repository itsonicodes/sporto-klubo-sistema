import { NextResponse } from 'next/server';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import type { PoolConnection } from 'mysql2/promise';
import { getUser } from '@/lib/auth';
import pool from '@/lib/db';
import { errorResponse, readBody } from '@/lib/validation';

export const runtime = 'nodejs';

interface PaymentMethodRow extends RowDataPacket {
  id: number;
  cardholder: string;
  lastFour: string;
  expiry: string;
  isDefault: number;
  isActive: number;
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);

    const [rows] = await pool.execute<PaymentMethodRow[]>(
      `SELECT id_Mokejimo_metodas AS id, \`vardas_pavardė\` AS cardholder,
        RIGHT(korteles_nr, 4) AS lastFour, galiojimo_data AS expiry,
        numatytasis AS isDefault, aktyvus AS isActive
       FROM Mokejimo_metodai
       WHERE fk_Naudotojas=?
       ORDER BY numatytasis DESC, id_Mokejimo_metodas DESC`,
      [user.id],
    );
    return NextResponse.json({
      paymentMethods: rows.map((row) => ({
        id: row.id,
        cardholder: row.cardholder,
        lastFour: row.lastFour,
        expiry: row.expiry,
        isDefault: row.isDefault === 1,
        isActive: row.isActive === 1,
      })),
    });
  } catch (error) {
    console.error('Payment methods:', error);
    return errorResponse('Mokėjimo būdų gauti nepavyko.', 500);
  }
}

export async function POST(request: Request) {
  let connection: PoolConnection | undefined;
  let transactionStarted = false;
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);

    const body = await readBody(request);
    if (!body) return errorResponse('Patikrinkite kortelės duomenis.');

    const cardholder = typeof body.cardholder === 'string' ? body.cardholder.trim() : '';
    const cardNumber = typeof body.cardNumber === 'string' ? body.cardNumber.replace(/\s/g, '') : '';
    const expiry = typeof body.expiry === 'string' ? body.expiry : '';
    const securityCode = typeof body.securityCode === 'string' ? body.securityCode : '';
    const isDefault = body.default === true;
    const currentMonth = new Date().toISOString().slice(0, 7);

    if (
      !cardholder ||
      cardholder.length > 255 ||
      cardNumber !== '4242424242424242' ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(expiry) ||
      expiry < currentMonth ||
      securityCode !== '123' ||
      typeof body.default !== 'boolean'
    ) {
      return errorResponse('Įveskite galiojančius testinės kortelės duomenis.');
    }

    const expiryDate = new Date(Date.UTC(
      Number(expiry.slice(0, 4)),
      Number(expiry.slice(5, 7)),
      0,
    )).toISOString().slice(0, 10);
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    if (isDefault) {
      await connection.execute(
        'UPDATE Mokejimo_metodai SET numatytasis=0 WHERE fk_Naudotojas=?',
        [user.id],
      );
    }
    await connection.execute<ResultSetHeader>(
      `INSERT INTO Mokejimo_metodai
        (\`vardas_pavardė\`, korteles_nr, galiojimo_data, numatytasis, aktyvus, saugos_kodas, fk_Naudotojas)
       VALUES (?, ?, ?, ?, 1, ?, ?)`,
      [cardholder, cardNumber, expiryDate, isDefault ? 1 : 0, securityCode, user.id],
    );
    await connection.commit();
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Payment method rollback:', rollbackError);
      }
    }
    console.error('Payment method:', error);
    return errorResponse('Mokėjimo būdo išsaugoti nepavyko.', 500);
  } finally {
    connection?.release();
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);

    const body = await readBody(request);
    if (!body || typeof body.id !== 'number' || !Number.isSafeInteger(body.id) || body.id <= 0) {
      return errorResponse('Nurodykite mokėjimo būdą.');
    }

    const [result] = await pool.execute<ResultSetHeader>(
      'DELETE FROM Mokejimo_metodai WHERE id_Mokejimo_metodas=? AND fk_Naudotojas=?',
      [body.id, user.id],
    );
    if (result.affectedRows === 0) return errorResponse('Mokėjimo būdas nerastas.', 404);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'errno' in error && error.errno === 1451) {
      return errorResponse('Kortelės ištrinti negalima, nes ji susieta su mokėjimu.', 409);
    }
    console.error('Payment method deletion:', error);
    return errorResponse('Mokėjimo būdo ištrinti nepavyko.', 500);
  }
}
