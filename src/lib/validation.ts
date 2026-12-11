import { NextResponse } from 'next/server';
import { normalizePhone } from './phone';

export const errorResponse = (error: string, status = 400) => NextResponse.json({ error }, { status });
export function isDuplicate(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}
export function parseProfile(body: Record<string, unknown>) {
  const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
  const firstName = text(body.firstName), lastName = text(body.lastName), email = text(body.email).toLowerCase(), phone = normalizePhone(text(body.phone)), birthDate = text(body.birthDate);
  const date = new Date(`${birthDate}T00:00:00Z`);
  if (!firstName || !lastName || !phone || [firstName, lastName, email, phone].some(value => value.length > 255) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[0-9+()\s-]{5,30}$/.test(phone) || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== birthDate || birthDate < '1900-01-01' || date > new Date()) return null;
  return { firstName, lastName, email, phone, birthDate };
}
export const validPassword = (value: unknown): value is string => typeof value === 'string' && value.length >= 8 && value.length <= 128;
// JSON-only, same-origin mutations; avoids cross-origin form submissions.
export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return null;
  if (request.headers.get('sec-fetch-site') === 'cross-site') return null;
  try { const body = await request.json(); return body && typeof body === 'object' && !Array.isArray(body) ? body : null; } catch { return null; }
}
