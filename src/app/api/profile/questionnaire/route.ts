import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getUser } from '@/lib/auth';
import { errorResponse, readBody } from '@/lib/validation';
export const runtime = 'nodejs';
export async function PUT(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.',401);
    const body = await readBody(request);
    if (!body || typeof body.time !== 'string' || !['Ryte','Dieną','Vakare'].includes(body.time) || typeof body.workout !== 'string' || !['Jėgos','Ištvermės','Funkcinė','Mobilumo','Kita'].includes(body.workout) || typeof body.frequency !== 'number' || !Number.isInteger(body.frequency) || body.frequency < 1 || body.frequency > 7 || typeof body.comment !== 'string' || body.comment.length > 255) return errorResponse('Patikrinkite anketos laukus.');
    await pool.execute('INSERT INTO Apklausos (uzpildymo_data,megstamas_laikas,`megstama_treniruotė`,`treniruocių_daznis`,komentaras,fk_Naudotojas) VALUES (CURRENT_DATE(),?,?,?,?,?) ON DUPLICATE KEY UPDATE uzpildymo_data=CURRENT_DATE(),megstamas_laikas=VALUES(megstamas_laikas),`megstama_treniruotė`=VALUES(`megstama_treniruotė`),`treniruocių_daznis`=VALUES(`treniruocių_daznis`),komentaras=VALUES(komentaras)', [body.time,body.workout,body.frequency,body.comment.trim() || null,user.id]);
    return NextResponse.json({ success: true });
  } catch (error) { console.error('Questionnaire:',error); return errorResponse('Anketos išsaugoti nepavyko.',500); }
}
