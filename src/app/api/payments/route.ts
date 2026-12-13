import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getUser, ROLE } from '@/lib/auth';
import pool from '@/lib/db';
import { registerMembershipPayment, registerTrainerPayment } from '@/lib/payment-controller';
import { errorResponse, readBody } from '@/lib/validation';

export const runtime = 'nodejs';

interface TrainerOption extends RowDataPacket {
  id: number;
  firstName: string;
  lastName: string;
}

interface PaymentMethodOption extends RowDataPacket {
  id: number;
  lastFour: string;
  expiry: string;
  isDefault: number;
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);
    if (user.role !== ROLE.admin) return errorResponse('Šį veiksmą gali atlikti tik administratorius.', 403);

    const [trainers] = await pool.execute<TrainerOption[]>(
      `SELECT id_Naudotojas AS id, vardas AS firstName, pavarde AS lastName
       FROM Naudotojai WHERE role=? AND aktyvus=1 ORDER BY pavarde, vardas`,
      [ROLE.trainer],
    );
    const [methods] = await pool.execute<PaymentMethodOption[]>(
      `SELECT id_Mokejimo_metodas AS id, RIGHT(korteles_nr, 4) AS lastFour,
        galiojimo_data AS expiry, numatytasis AS isDefault
       FROM Mokejimo_metodai
       WHERE fk_Naudotojas=? AND aktyvus=1 AND galiojimo_data>=CURRENT_DATE()
       ORDER BY numatytasis DESC, id_Mokejimo_metodas DESC`,
      [user.id],
    );
    return NextResponse.json({
      trainers: trainers.map((trainer) => ({
        id: trainer.id,
        firstName: trainer.firstName,
        lastName: trainer.lastName,
      })),
      paymentMethods: methods.map((method) => ({
        id: method.id,
        lastFour: method.lastFour,
        expiry: method.expiry,
        isDefault: method.isDefault === 1,
      })),
    });
  } catch (error) {
    console.error('Payment options:', error);
    return errorResponse('Mokėjimo duomenų gauti nepavyko.', 500);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);

    const body = await readBody(request);
    if (!body) {
      return errorResponse('Patikrinkite mokėjimo duomenis.');
    }

    if (body.type === 'membership') {
      if (user.role !== ROLE.client) return errorResponse('Narystę gali įsigyti tik klientas.', 403);
      if (
        typeof body.membershipId !== 'number' ||
        !Number.isSafeInteger(body.membershipId) ||
        body.membershipId <= 0 ||
        (body.duration !== 'monthly' && body.duration !== 'yearly') ||
        typeof body.paymentMethodId !== 'number' ||
        !Number.isSafeInteger(body.paymentMethodId) ||
        body.paymentMethodId <= 0
      ) {
        return errorResponse('Patikrinkite mokėjimo duomenis.');
      }

      const result = await registerMembershipPayment(
        user.id,
        body.membershipId,
        body.duration,
        body.paymentMethodId,
      );
      if (result.kind === 'membership_unavailable') return errorResponse('Narystė nepasiekiama.', 404);
      if (result.kind === 'payment_method_unavailable') return errorResponse('Pasirinkite galiojantį savo mokėjimo būdą.');
      return NextResponse.json(
        { message: 'Narystė apmokėta ir aktyvuota.', invoiceNumber: result.invoiceNumber, amount: result.amount },
        { status: 201 },
      );
    }

    if (body.type === 'trainer') {
      if (user.role !== ROLE.admin) return errorResponse('Šį veiksmą gali atlikti tik administratorius.', 403);
      const amountText = typeof body.amount === 'string' ? body.amount : '';
      const paymentDate = typeof body.paymentDate === 'string' ? body.paymentDate : '';
      const date = new Date(`${paymentDate}T00:00:00Z`);
      if (
        typeof body.trainerId !== 'number' ||
        !Number.isSafeInteger(body.trainerId) ||
        body.trainerId <= 0 ||
        typeof body.paymentMethodId !== 'number' ||
        !Number.isSafeInteger(body.paymentMethodId) ||
        body.paymentMethodId <= 0 ||
        !/^\d+(\.\d{1,2})?$/.test(amountText) ||
        !Number.isFinite(Number(amountText)) ||
        Number(amountText) <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate) ||
        !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== paymentDate ||
        paymentDate < '1000-01-01'
      ) {
        return errorResponse('Patikrinkite trenerio mokėjimo duomenis.');
      }

      const result = await registerTrainerPayment(
        user.id,
        body.trainerId,
        body.paymentMethodId,
        Number(amountText),
        paymentDate,
      );
      if (result.kind === 'trainer_unavailable') return errorResponse('Treneris nerastas.', 404);
      if (result.kind === 'payment_method_unavailable') return errorResponse('Pasirinkite galiojantį savo mokėjimo būdą.');
      return NextResponse.json(
        { message: 'Mokėjimas treneriui užregistruotas.', invoiceNumber: result.invoiceNumber, amount: result.amount },
        { status: 201 },
      );
    }

    return errorResponse('Nenurodytas mokėjimo tipas.');
  } catch (error) {
    console.error('Payment registration:', error);
    return errorResponse('Mokėjimo užregistruoti nepavyko.', 500);
  }
}
