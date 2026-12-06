import { NextResponse } from 'next/server';
import pool from '@/lib/db';
export const runtime = 'nodejs';
export async function GET() {
  if (process.env.NODE_ENV !== 'development') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try { await pool.query('SELECT 1'); return NextResponse.json({ success: true }); }
  catch (error) { console.error('Database:', error); return NextResponse.json({ success: false }, { status: 500 }); }
}
