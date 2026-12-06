import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { getUser } from '@/lib/auth';
import { isDemoEmail } from '@/lib/demo';
import { errorResponse, isDuplicate, parseProfile, readBody } from '@/lib/validation';
export const runtime = 'nodejs';
export async function PATCH(request: Request) {
  try {
    const user = await getUser();
    if (!user) return errorResponse('Pirmiausia prisijunkite.', 401);
    const body = await readBody(request);
    const profile = body && parseProfile(body);
    if (!profile) return errorResponse('Patikrinkite asmens duomenis.');
    if (profile.email !== user.email && (isDemoEmail(user.email) || isDemoEmail(profile.email))) return errorResponse('Demonstracinės paskyros el. pašto keisti negalima.');
    await pool.execute('UPDATE Naudotojai SET vardas=?,pavarde=?,el_pastas=?,telefono_nr=?,gimimo_data=? WHERE id_Naudotojas=?', [profile.firstName,profile.lastName,profile.email,profile.phone,profile.birthDate,user.id]);
    return NextResponse.json({ success: true, profile });
  } catch (error) { if (isDuplicate(error)) return errorResponse('Šis el. paštas jau naudojamas.', 409); console.error('Profile:', error); return errorResponse('Profilio išsaugoti nepavyko.', 500); }
}
