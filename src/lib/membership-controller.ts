import pool from './db';

export async function getMemberships() {
    const [rows] = await pool.query(`SELECT id_Naryste, kaina, pavadinimas, aktyvi, treniruotes FROM Narystes`);

    return rows as any
}


export async function getMembership(id: number) {
    const [rows] = await pool.execute<any>(`SELECT id_Naryste, kaina, pavadinimas, aktyvi, treniruotes FROM Narystes WHERE id_Naryste = ?`, [id]);

    return rows[0] ?? null;
}

export async function createMembership(pavadinimas: string, kaina: number, treniruotes: boolean) {
    const [result] = await pool.execute<any>(`INSERT INTO Narystes (pavadinimas, kaina, treniruotes, aktyvi) VALUES (?, ?, ?, ?)`, [pavadinimas, kaina, treniruotes ? 1 : 0, 1]);

    return result.insertId;
}