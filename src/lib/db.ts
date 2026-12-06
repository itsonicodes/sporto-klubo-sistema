import mysql from 'mysql2/promise';
import type { Pool } from 'mysql2/promise';

const globalDb = globalThis as typeof globalThis & { gymPool?: Pool };
const pool = globalDb.gymPool ?? mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'false' ? undefined : {
    rejectUnauthorized: true,
    verifyIdentity: true,
    ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, '\n') } : {}),
  },
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  dateStrings: true,
});
if (process.env.NODE_ENV !== 'production') globalDb.gymPool = pool;
export default pool;
