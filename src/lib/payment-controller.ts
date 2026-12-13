import { randomUUID } from 'node:crypto';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from './db';
import { getPrice } from './pricing';

interface MembershipRow extends RowDataPacket {
  id_Naryste: number;
  kaina: number;
  pavadinimas: string;
}

interface PaymentMethodRow extends RowDataPacket {
  id_Mokejimo_metodas: number;
}

interface TrainerRow extends RowDataPacket {
  vardas: string;
  pavarde: string;
}

type PaymentOutcome =
  | { kind: 'completed'; invoiceNumber: string; amount: number };
export type MembershipPaymentResult =
  | PaymentOutcome
  | { kind: 'membership_unavailable' }
  | { kind: 'payment_method_unavailable' };
export type TrainerPaymentResult =
  | PaymentOutcome
  | { kind: 'trainer_unavailable' }
  | { kind: 'payment_method_unavailable' };

export async function registerMembershipPayment(
  userId: number,
  membershipId: number,
  duration: 'monthly' | 'yearly',
  paymentMethodId: number,
): Promise<MembershipPaymentResult> {
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [memberships] = await connection.execute<MembershipRow[]>(
      'SELECT id_Naryste, kaina, pavadinimas FROM Narystes WHERE id_Naryste=? AND aktyvi=1 FOR UPDATE',
      [membershipId],
    );
    if (!memberships[0]) {
      await connection.rollback();
      transactionStarted = false;
      return { kind: 'membership_unavailable' };
    }

    const [methods] = await connection.execute<PaymentMethodRow[]>(
      `SELECT id_Mokejimo_metodas FROM Mokejimo_metodai
       WHERE id_Mokejimo_metodas=? AND fk_Naudotojas=? AND aktyvus=1 AND galiojimo_data>=CURRENT_DATE()
       FOR UPDATE`,
      [paymentMethodId, userId],
    );
    if (!methods[0]) {
      await connection.rollback();
      transactionStarted = false;
      return { kind: 'payment_method_unavailable' };
    }

    const membership = memberships[0];
    const amount = Math.round(getPrice(Number(membership.kaina), duration) * 100) / 100;
    if (!Number.isFinite(amount) || amount <= 0) {
      await connection.rollback();
      transactionStarted = false;
      return { kind: 'membership_unavailable' };
    }
    const invoiceNumber = `INV-${randomUUID()}`;
    const operationNumber = `PAY-${randomUUID()}`;
    const description = `Narystė: ${membership.pavadinimas} (${duration === 'yearly' ? '12 mėn.' : '1 mėn.'})`.slice(0, 255);
    const [invoice] = await connection.execute<ResultSetHeader>(
      `INSERT INTO Saskaitos
        (suma, numeris, israsymo_data, terminas, aprasymas, busena, fk_Naudotojas)
       VALUES (?, ?, CURRENT_DATE(), CURRENT_DATE(), ?, 2, ?)`,
      [amount, invoiceNumber, description, userId],
    );
    const [payment] = await connection.execute<ResultSetHeader>(
      `INSERT INTO Mokejimai
        (data, suma, operacijos_nr, valiuta, busena, fk_Saskaita, fk_Mokejimo_metodas)
       VALUES (CURRENT_DATE(), ?, ?, 'EUR', 1, ?, ?)`,
      [amount, operationNumber, invoice.insertId, paymentMethodId],
    );

    await connection.execute(
      'UPDATE Mokejimai SET busena=? WHERE id_Mokejimas=?',
      [2, payment.insertId],
    );
    await connection.execute(
      'UPDATE Saskaitos SET busena=? WHERE id_Saskaita=?',
      [1, invoice.insertId],
    );

    const durationInterval = duration === 'yearly' ? '1 YEAR' : '1 MONTH';
    await connection.execute(
      `INSERT INTO Naudotoju_narystes
        (pradzios_data, pabaigos_data, nutraukimo_data, narystes_busena, fk_Naryste, fk_Naudotojas)
       VALUES (CURRENT_DATE(), DATE_ADD(CURRENT_DATE(), INTERVAL ${durationInterval}), NULL, 1, ?, ?)`,
      [membershipId, userId],
    );

    await connection.commit();
    transactionStarted = false;
    return {
      kind: 'completed',
      invoiceNumber,
      amount,
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Membership payment rollback:', rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function registerTrainerPayment(
  adminId: number,
  trainerId: number,
  paymentMethodId: number,
  amount: number,
  paymentDate: string,
): Promise<TrainerPaymentResult> {
  const connection = await pool.getConnection();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [trainers] = await connection.execute<TrainerRow[]>(
      `SELECT vardas, pavarde FROM Naudotojai
       WHERE id_Naudotojas=? AND role=1 AND aktyvus=1 FOR UPDATE`,
      [trainerId],
    );
    if (!trainers[0]) {
      await connection.rollback();
      transactionStarted = false;
      return { kind: 'trainer_unavailable' };
    }

    const [methods] = await connection.execute<PaymentMethodRow[]>(
      `SELECT id_Mokejimo_metodas FROM Mokejimo_metodai
       WHERE id_Mokejimo_metodas=? AND fk_Naudotojas=? AND aktyvus=1 AND galiojimo_data>=CURRENT_DATE()
       FOR UPDATE`,
      [paymentMethodId, adminId],
    );
    if (!methods[0]) {
      await connection.rollback();
      transactionStarted = false;
      return { kind: 'payment_method_unavailable' };
    }

    const invoiceNumber = `INV-${randomUUID()}`;
    const operationNumber = `PAY-${randomUUID()}`;
    const [invoice] = await connection.execute<ResultSetHeader>(
      `INSERT INTO Saskaitos
        (suma, numeris, israsymo_data, terminas, aprasymas, busena, fk_Naudotojas)
       VALUES (?, ?, ?, ?, 'Išmoka treneriui', 2, ?)`,
      [amount, invoiceNumber, paymentDate, paymentDate, trainerId],
    );
    const [payment] = await connection.execute<ResultSetHeader>(
      `INSERT INTO Mokejimai
        (data, suma, operacijos_nr, valiuta, busena, fk_Saskaita, fk_Mokejimo_metodas)
       VALUES (?, ?, ?, 'EUR', 1, ?, ?)`,
      [paymentDate, amount, operationNumber, invoice.insertId, paymentMethodId],
    );

    await connection.execute(
      'UPDATE Mokejimai SET busena=? WHERE id_Mokejimas=?',
      [2, payment.insertId],
    );
    await connection.execute(
      'UPDATE Saskaitos SET busena=? WHERE id_Saskaita=?',
      [1, invoice.insertId],
    );

    await connection.commit();
    transactionStarted = false;
    return {
      kind: 'completed',
      invoiceNumber,
      amount,
    };
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Trainer payment rollback:', rollbackError);
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}
