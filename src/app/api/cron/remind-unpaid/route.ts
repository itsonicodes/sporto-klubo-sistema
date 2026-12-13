import { NextResponse } from 'next/server';
import mysql from 'mysql2/promise';
import nodemailer from 'nodemailer';

export async function GET() {
  try {
    // 1. Prisijungiame prie duomenų bazės
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });

    // 2. Ieškome naudotojų, kurie turi NEAPMOKĖTĄ sąskaitą (busena = 2) arba VĖLUOJANČIĄ (busena = 3)
    const [rows] = await connection.execute(`
      SELECT n.el_pastas, n.vardas, s.suma, s.busena
      FROM Naudotojai n
      JOIN Saskaitos s ON n.id_Naudotojas = s.fk_Naudotojas
      WHERE s.busena IN (2, 3)
    `);

    await connection.end();

    // Jei tokių naudotojų nėra, gražiname pranešimą
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ message: 'Nėra naudotojų su neapmokėtomis sąskaitomis.' });
    }

    // 3. Nustatome Nodemailer transporterį
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    // 4. Siunčiame priminimo laiškus visiems rastiems naudotojams
    const sendPromises = (rows as any[]).map(async (user) => {
      
      // Suformatuojame sumą, kad laiške atrodytų gražiai (pvz., 30.00)
      const formattedSuma = Number(user.suma).toFixed(2);

      const mailOptions = {
        from: `"Sporto Klubas" <${process.env.GMAIL_USER}>`,
        to: user.el_pastas,
        subject: 'Priminimas: Turite neapmokėtą sąskaitą',
        text: `Sveiki, ${user.vardas},\n\nPrimename, kad turite neapmokėtą sąskaitą${user.suma ? ` už ${formattedSuma} €` : ''}.\n\nPrašome kuo greičiau atlikti mokėjimą, kad išvengtumėte nesklandumų naudojantis sporto klubo paslaugomis.\n\nPagarbiai,\nSporto Klubo Administracija`,
      };

      return transporter.sendMail(mailOptions);
    });

    // Palaukiame, kol visi laiškai bus išsiųsti
    await Promise.all(sendPromises);

    return NextResponse.json({ 
      message: `Sėkmingai išsiųsti priminimai: ${rows.length}`,
      sentTo: (rows as any[]).map(r => r.el_pastas)
    });

  } catch (error: any) {
    console.error('Klaida siunčiant priminimus:', error);
    return NextResponse.json({ error: 'Įvyko klaida', details: error.message }, { status: 500 });
  }
}