
import { NextResponse } from 'next/server';
import { getUser, ROLE } from '@/lib/auth';
import pool from '@/lib/db';
import type { RowDataPacket } from 'mysql2';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const user = await getUser();

  if (!user) {
    return NextResponse.json({ error: 'Neprisijungęs.' }, { status: 401 });
  }

  if (user.role === ROLE.trainer) {
    return NextResponse.json(
      { error: 'Treneriai negali registruotis į savo treniruotes.' },
      { status: 403 }
    );
  }

  let connection;

  try {
    const { id } = await request.json();
    const trainingId = Number(id);

    if (!Number.isInteger(trainingId) || trainingId <= 0) {
      return NextResponse.json(
        { error: 'Neteisingas treniruotės ID.' },
        { status: 400 }
      );
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Gauname treniruotę ir užrakiname jos įrašą registracijos metu.
    const [trainings] = await connection.execute<RowDataPacket[]>(
      `SELECT
        id_Treniruote,
        DATE_FORMAT(pradzia, '%Y-%m-%d') AS data,
        DATE_FORMAT(pradzia, '%H:%i:%s') AS pradzios_laikas,
        DATE_FORMAT(pabaiga, '%H:%i:%s') AS pabaigos_laikas,
        vietu_sk,
        atsaukta
       FROM Treniruotes
       WHERE id_Treniruote = ?
       FOR UPDATE`,
      [trainingId]
    );

    if (trainings.length === 0) {
      await connection.rollback();
      return NextResponse.json(
        { error: 'Treniruotė nerasta.' },
        { status: 404 }
      );
    }

    const training = trainings[0];

    if (Boolean(training.atsaukta)) {
      await connection.rollback();
      return NextResponse.json(
        { error: 'Ši treniruotė yra atšaukta.' },
        { status: 400 }
      );
    }

    // Tikriname, ar treniruotė dar neprasidėjo.
    const [timeCheck] = await connection.execute<RowDataPacket[]>(
      'SELECT pradzia > NOW() AS ateityje FROM Treniruotes WHERE id_Treniruote = ?',
      [trainingId]
    );

    if (!Boolean(timeCheck[0].ateityje)) {
      await connection.rollback();
      return NextResponse.json(
        { error: 'Į praėjusią arba jau prasidėjusią treniruotę registruotis negalima.' },
        { status: 400 }
      );
    }

    // Tikriname, ar naudotojas jau užsiregistravęs.
    const [existing] = await connection.execute<RowDataPacket[]>(
      `SELECT ti.id_Tvarkarascio_irasas
       FROM Tvarkarascio_irasai ti
       JOIN Tvarkarasciai tv
         ON tv.id_Tvarkarastis = ti.fk_Tvarkarastis
       WHERE tv.fk_Naudotojas = ?
         AND ti.fk_Treniruotė = ?
         AND ti.busena = 1`,
      [user.id, trainingId]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return NextResponse.json(
        { error: 'Jūs jau užsiregistravote į šią treniruotę.' },
        { status: 400 }
      );
    }

    // Tikriname laisvas vietas.
    const [counts] = await connection.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS uzsiregistrave
       FROM Tvarkarascio_irasai ti
       WHERE ti.fk_Treniruotė = ?
         AND ti.busena = 1`,
      [trainingId]
    );

    if (Number(counts[0].uzsiregistrave) >= Number(training.vietu_sk)) {
      await connection.rollback();
      return NextResponse.json(
        { error: 'Deja, visos vietos šioje treniruotėje užimtos.' },
        { status: 400 }
      );
    }

    // Apskaičiuojame treniruotės savaitės pirmadienį ir sekmadienį.
    const [weekResult] = await connection.execute<RowDataPacket[]>(
      `SELECT
        DATE_SUB(?, INTERVAL WEEKDAY(?) DAY) AS pirmadienis,
        DATE_ADD(
          DATE_SUB(?, INTERVAL WEEKDAY(?) DAY),
          INTERVAL 6 DAY
        ) AS sekmadienis`,
      [
        training.data,
        training.data,
        training.data,
        training.data
      ]
    );

    const weekStart = String(weekResult[0].pirmadienis).slice(0, 10);
    const weekEnd = String(weekResult[0].sekmadienis).slice(0, 10);

    // Ieškome naudotojo tos savaitės tvarkaraščio.
    const [schedules] = await connection.execute<RowDataPacket[]>(
      `SELECT id_Tvarkarastis
       FROM Tvarkarasciai
       WHERE fk_Naudotojas = ?
         AND savaites_pradzia = ?
         AND savaites_pabaiga = ?
       ORDER BY id_Tvarkarastis DESC
       LIMIT 1
       FOR UPDATE`,
      [user.id, weekStart, weekEnd]
    );

    let scheduleId: number;

    if (schedules.length > 0) {
      scheduleId = Number(schedules[0].id_Tvarkarastis);
    } else {
      const [result]: any = await connection.execute(
        `INSERT INTO Tvarkarasciai
         (savaites_pradzia, savaites_pabaiga,
          sukurtas_automatiskai, sukurimo_data, fk_Naudotojas)
         VALUES (?, ?, 0, NOW(), ?)`,
        [weekStart, weekEnd, user.id]
      );

      scheduleId = Number(result.insertId);
    }

    // Įrašome treniruotę į naudotojo tvarkaraštį.
    await connection.execute(
      `INSERT INTO Tvarkarascio_irasai
       (data, pradzios_laikas, pabaigos_laikas,
        busena, fk_Treniruotė, fk_Tvarkarastis)
       VALUES (?, ?, ?, 1, ?, ?)`,
      [
        training.data,
        training.pradzios_laikas,
        training.pabaigos_laikas,
        trainingId,
        scheduleId
      ]
    );

    await connection.commit();

    return NextResponse.json({
      success: true,
      message: 'Sėkmingai užsiregistravote! Treniruotė pridėta į jūsų tvarkaraštį.'
    });

  } catch (error: any) {
    if (connection) await connection.rollback();

    console.error('REGISTRACIJOS KLAIDA:', error);

    return NextResponse.json(
      { error: 'Nepavyko užsiregistruoti: ' + error.message },
      { status: 500 }
    );
  } finally {
    connection?.release();
  }
}
