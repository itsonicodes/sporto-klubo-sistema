import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth';
import { errorResponse, readBody } from '@/lib/validation';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!(await readBody(request))) return errorResponse('Netinkama užklausa.');
  try { await destroySession(); return NextResponse.json({ success: true }); }
  catch (error) { console.error('Logout:', error); return errorResponse('Atsijungti nepavyko.', 500); }
}
