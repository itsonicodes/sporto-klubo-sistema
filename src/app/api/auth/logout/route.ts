import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth';
import { errorResponse, readBody } from '@/lib/validation';
import { clearPendingTwoFactor } from '@/lib/two-factor';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!(await readBody(request))) return errorResponse('Netinkama užklausa.');
  try { await destroySession(); await clearPendingTwoFactor(); return NextResponse.json({ success: true }); }
  catch (error) { console.error('Logout:', error); return errorResponse('Atsijungti nepavyko.', 500); }
}
