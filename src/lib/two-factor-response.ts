import { NextResponse } from 'next/server';
import { TwoFactorError } from './two-factor';
import { SmsError } from './twilio-verify';

export function twoFactorErrorResponse(error: unknown) {
  if (error instanceof TwoFactorError || error instanceof SmsError) {
    const retryAfter = error instanceof TwoFactorError ? error.retryAfter : (error.status === 429 ? 60 : 0);
    const response = NextResponse.json({ error: error.message, terminal: error.terminal, retryAfter }, {
      status: error.status,
      ...(retryAfter ? { headers: { 'Retry-After': String(retryAfter) } } : {}),
    });
    if (error.terminal) response.cookies.delete('gym_2fa');
    return response;
  }
  // Avoid logging SQL values: they can contain credentials or personal data.
  console.error('Two-factor authentication failed:', error instanceof Error ? error.name : 'Unknown error');
  return NextResponse.json({ error: 'Patvirtinimas nepavyko. Pabandykite vėliau.' }, { status: 500 });
}
