import type { RowDataPacket } from 'mysql2';
import pool from './db';

export interface InvoiceRow extends RowDataPacket {
  id: number;
  number: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  description: string | null;
  status: string;
  statusId: number;
}

export async function getUserInvoices(userId: number) {
  const [invoices] = await pool.execute<InvoiceRow[]>(
    `SELECT s.id_Saskaita AS id, s.numeris AS number, s.suma AS amount,
      s.israsymo_data AS issueDate, s.terminas AS dueDate, s.aprasymas AS description,
      sb.name AS status, sb.id_Saskaitos_busena AS statusId
     FROM Saskaitos s
     JOIN Saskaitos_busena sb ON sb.id_Saskaitos_busena=s.busena
     WHERE s.fk_Naudotojas=?
     ORDER BY s.israsymo_data DESC, s.id_Saskaita DESC`,
    [userId],
  );
  return invoices;
}
