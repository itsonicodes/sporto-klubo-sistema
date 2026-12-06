import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { hashPassword, ROLE } from '@/lib/auth';
import { isDemoEmail } from '@/lib/demo';
import { errorResponse, isDuplicate, parseProfile, readBody, validPassword } from '@/lib/validation';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body) return errorResponse('Netinkama užklausa.');
  const profile = parseProfile(body);
  if (!profile || isDemoEmail(profile.email)) return errorResponse('Patikrinkite asmens duomenis.');
  if (!validPassword(body.password) || body.password !== body.confirmPassword) return errorResponse('Slaptažodžiai turi sutapti ir būti 8–128 simbolių.');
  try {
    const hash = await hashPassword(body.password);
    await pool.execute(`INSERT INTO Naudotojai (vardas,pavarde,gimimo_data,slaptazodzio_hash,el_pastas,telefono_nr,registracijos_data,aktyvus,role) VALUES (?,?,?,?,?,?,CURRENT_DATE(),1,?)`, [profile.firstName, profile.lastName, profile.birthDate, hash, profile.email, profile.phone, ROLE.client]);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) { if (isDuplicate(error)) return errorResponse('Šis el. paštas jau užregistruotas.', 409); console.error('Register:', error); return errorResponse('Registracija nepavyko.', 500); }
}
