import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from './db';

interface UserMembershipRow extends RowDataPacket {
    pradzios_data: string;
    pabaigos_data: string;
    nutraukimo_data: string | null;
    narystes_busena: number;
    busena: string;
    id_Naudotojo_naryste: number;
    fk_Naudotojas: number;
    narystes_pavadinimas: string;
}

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

export async function getUserMembership(userId: number) {
const [rows] = await pool.execute<UserMembershipRow[]>(
    `SELECT
        un.pradzios_data,
        un.pabaigos_data,
        un.nutraukimo_data,
        un.narystes_busena,
        nb.name AS busena,
        un.id_Naudotojo_naryste,
        un.fk_Naudotojas,
        n.pavadinimas AS narystes_pavadinimas
    FROM Naudotoju_narystes AS un
    LEFT JOIN Narystes AS n
        ON n.id_Naryste = un.fk_Naryste
    LEFT JOIN Narystes_busena AS nb
        ON nb.id_Narystes_busena = un.narystes_busena
    WHERE un.fk_Naudotojas = ?
      AND un.narystes_busena = 1
      AND un.pradzios_data <= CURRENT_DATE()
      AND un.pabaigos_data >= CURRENT_DATE()
    ORDER BY un.pabaigos_data DESC, un.id_Naudotojo_naryste DESC
    LIMIT 1`,
    [userId]
);    
return rows[0] ?? null;
}

export async function cancelUserMembership(membershipId: number, userId: number) {
    const [result] = await pool.execute<ResultSetHeader>(
        `UPDATE Naudotoju_narystes
         SET narystes_busena = 3,
             nutraukimo_data = CURDATE()
         WHERE id_Naudotojo_naryste = ?
         AND fk_Naudotojas = ?
         AND narystes_busena = 1`,
        [membershipId, userId]
    );

    return result.affectedRows > 0;
}


export async function extendUserMembership(membershipId: number, userId: number, duration: "month" | "year") {
    let query: string;

    if (duration === "month") {
        query = `
            UPDATE Naudotoju_narystes
            SET pabaigos_data = DATE_ADD(
                GREATEST(COALESCE(pabaigos_data, CURDATE()), CURDATE()),
                INTERVAL 1 MONTH
            )
            WHERE id_Naudotojo_naryste = ?
            AND fk_Naudotojas = ?
            AND narystes_busena = 1
            AND pradzios_data <= CURRENT_DATE()
            AND pabaigos_data >= CURRENT_DATE()
        `;
    } else if (duration === "year") {
        query = `
            UPDATE Naudotoju_narystes
            SET pabaigos_data = DATE_ADD(
                GREATEST(COALESCE(pabaigos_data, CURDATE()), CURDATE()),
                INTERVAL 1 YEAR
            )
            WHERE id_Naudotojo_naryste = ?
            AND fk_Naudotojas = ?
            AND narystes_busena = 1
        `;
    } else {
        return false;
    }

    const [result] = await pool.execute<any>(
        query,
        [membershipId, userId]
    );

    return result.affectedRows > 0;
}