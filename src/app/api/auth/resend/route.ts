import { NextResponse } from 'next/server';
import { resendTwoFactor } from '@/lib/two-factor';
import { twoFactorErrorResponse } from '@/lib/two-factor-response';
import { errorResponse, readBody } from '@/lib/validation';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  if (!(await readBody(request))) return errorResponse('Netinkama užklausa.');
  try { return NextResponse.json(await resendTwoFactor()); }
  catch (error) { return twoFactorErrorResponse(error); }
}
