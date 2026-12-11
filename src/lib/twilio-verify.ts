export class SmsError extends Error {
  status: number;
  terminal: boolean;
  constructor(message: string, status = 503, terminal = false) {
    super(message);
    this.name = 'SmsError';
    this.status = status;
    this.terminal = terminal;
  }
}

function configuration() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID?.trim();
  if (!/^AC[\da-f]{32}$/i.test(accountSid ?? '') || !authToken ||
      !/^VA[\da-f]{32}$/i.test(serviceSid ?? '')) {
    throw new SmsError('SMS paslauga nesukonfigūruota. Kreipkitės į administratorių.');
  }
  return { accountSid, authToken, serviceSid };
}

export function assertSmsConfigured() { configuration(); }

type Verification = { sid?: string; status?: string; code?: number };
async function post(resource: string, parameters: Record<string, string>, checking = false) {
  const { accountSid, authToken, serviceSid } = configuration();
  let response: Response;
  let result: Verification;
  try {
    response = await fetch(`https://verify.twilio.com/v2/Services/${serviceSid}/${resource}`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(parameters),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    result = await response.json();
  } catch {
    throw new SmsError('SMS paslauga laikinai nepasiekiama. Pabandykite vėliau.');
  }
  if (!result || typeof result !== 'object') throw new SmsError('Netinkamas SMS paslaugos atsakymas.');
  if (!response.ok) {
    if (checking && (response.status === 404 || result.code === 60202)) {
      throw new SmsError('Kodas nebegalioja. Prisijunkite iš naujo.', 410, true);
    }
    if (response.status === 429 || result.code === 60203) {
      throw new SmsError('Per daug SMS užklausų. Pabandykite vėliau.', 429);
    }
    // Do not expose provider responses, credentials or full phone numbers.
    throw new SmsError('SMS patvirtinimas nepavyko. Patikrinkite paslaugos nustatymus arba bandykite vėliau.');
  }
  return result;
}

export async function sendSmsVerification(phone: string): Promise<string> {
  const result = await post('Verifications', { To: phone, Channel: 'sms' });
  if (!/^VE[\da-f]{32}$/i.test(result.sid ?? '') || result.status !== 'pending') {
    throw new SmsError('Nepavyko išsiųsti patvirtinimo kodo.');
  }
  return result.sid!;
}

export async function checkSmsVerification(sid: string, code: string): Promise<boolean> {
  const result = await post('VerificationCheck', { VerificationSid: sid, Code: code }, true);
  if (result.status === 'approved') return true;
  if (result.status === 'pending') return false;
  throw new SmsError('Kodas nebegalioja. Prisijunkite iš naujo.', 410, true);
}
