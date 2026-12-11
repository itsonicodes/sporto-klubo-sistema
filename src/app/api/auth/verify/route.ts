import { NextResponse } from 'next/server';
import { verifyTwoFactor } from '@/lib/two-factor';
import { twoFactorErrorResponse } from '@/lib/two-factor-response';
import { errorResponse, readBody } from '@/lib/validation';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  const body = await readBody(request);
  if (!body || typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) {
    return errorResponse('Įveskite šešių skaitmenų kodą.');
  }
  try {
    const user = await verifyTwoFactor(body.code);
    return NextResponse.json({ success: true, role: user.role });
  } catch (error) { return twoFactorErrorResponse(error); }
}
