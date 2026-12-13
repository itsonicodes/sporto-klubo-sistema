
import pool from "./db";

export async function getUserRecommendations(userId: number) {
    const [userTrainerHistory] = await pool.execute<any[]>(
        `
        SELECT t.fk_Naudotojas AS trainer_id
        FROM Registracijos r
        INNER JOIN Treniruotes t
            ON r.fk_Treniruote = t.id_Treniruote
        WHERE r.fk_Naudotojas = ?
          AND r.dalyvavo = 1
          AND t.atsaukta = 0
        ORDER BY t.pradzia DESC
        LIMIT 30
        `,
        [userId]
    );

    if (userTrainerHistory.length === 0) {
        return [];
    }

    const trainerIds: number[] = [];

    for (const trainer of userTrainerHistory) {
        if (!trainerIds.includes(trainer.trainer_id)) {
            trainerIds.push(trainer.trainer_id);
        }
    }

    const [rows] = await pool.execute<any[]>(
        `
        SELECT
            t.*,
            HOUR(t.pradzia) AS pradzios_valanda,
            n.vardas AS trenerio_vardas,
            n.pavarde AS trenerio_pavarde
        FROM Treniruotes t
        LEFT JOIN Naudotojai n
            ON t.fk_Naudotojas = n.id_Naudotojas
        WHERE t.pradzia > NOW()
          AND t.atsaukta = 0
        ORDER BY t.pradzia ASC
        `
    );

    const recommendations = [];

    for (const training of rows) {
        if (trainerIds.includes(training.fk_Naudotojas)) {
            recommendations.push(training);
        }
    }

    const [userChoices] = await pool.execute<any[]>(
        `
        SELECT megstamas_laikas, treniruocių_daznis
        FROM Apklausos
        WHERE fk_Naudotojas = ?
        `,
        [userId]
    );

    const apklausa = userChoices[0];

    if (apklausa) {
        const laikas = apklausa.megstamas_laikas;
        const daznis = Number(apklausa["treniruocių_daznis"]);

        let nuo = 0;
        let iki = 24;

        switch (laikas) {
            case "Ryte": {
                nuo = 6;
                iki = 12;
                break;
            }

            case "Diena": {
                nuo = 12;
                iki = 18;
                break;
            }

            case "Vakare": {
                nuo = 18;
                iki = 23;
                break;
            }
        }

        const pagalLaika = [];

        for (const training of recommendations) {
            if (
                training.pradzios_valanda >= nuo &&
                training.pradzios_valanda < iki
            ) {
                pagalLaika.push(training);
            }
        }

        const filtruotosRekomendacijos = [];
        const savaiciuTreniruotes: { [savaite: string]: number } = {};

        for (const training of pagalLaika) {
            const data = new Date(training.pradzia);

            const diena = data.getDay();
            const skirtumas = diena === 0 ? 6 : diena - 1;

            const pirmadienis = new Date(data);
            pirmadienis.setDate(data.getDate() - skirtumas);
            pirmadienis.setHours(0, 0, 0, 0);

            const savaitesRaktas = pirmadienis.toISOString().split("T")[0];

            if (!savaiciuTreniruotes[savaitesRaktas]) {
                savaiciuTreniruotes[savaitesRaktas] = 0;
            }

            if (
                daznis > 0 &&
                savaiciuTreniruotes[savaitesRaktas] < daznis
            ) {
                filtruotosRekomendacijos.push(training);
                savaiciuTreniruotes[savaitesRaktas]++;
            }
        }

        return filtruotosRekomendacijos;
    }

    return recommendations;
}
