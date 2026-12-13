import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { RowDataPacket } from 'mysql2';
import { getUser, ROLE } from '@/lib/auth';
import pool from '@/lib/db';
import { programs } from '../data/programs';
import TrainingList, { type Training, type TrainingType } from './TrainingList';
import styles from './treniruotes.module.css';

export const runtime = 'nodejs';

export default async function TreniruotesPage() {
  const user = await getUser();
  if (!user) redirect('/login');
  const isTrainer = user.role === ROLE.trainer;

  const [rows] = await pool.execute<RowDataPacket[]>(`SELECT t.id_Treniruote AS id,
    t.pavadinimas, t.aprasymas, t.sale, t.pradzia, t.pabaiga, t.vietu_sk, t.kaina,
    t.atsaukta, t.fk_Naudotojas, tt.name AS tipo_pavadinimas,
    CONCAT(u.vardas, ' ', u.pavarde) AS treneris
    FROM Treniruotes t
    JOIN Treniruotes_tipas tt ON tt.id_Treniruotes_tipas=t.tipas
    JOIN Naudotojai u ON u.id_Naudotojas=t.fk_Naudotojas
    WHERE t.atsaukta=0 OR (?=1 AND t.fk_Naudotojas=?)
    ORDER BY t.atsaukta, t.pradzia, t.id_Treniruote`, [isTrainer ? 1 : 0, user.id]);
  const trainings: Training[] = rows.map(row => ({
    id: Number(row.id), pavadinimas: row.pavadinimas, aprasymas: row.aprasymas,
    sale: row.sale, pradzia: row.pradzia, pabaiga: row.pabaiga,
    vietu_sk: Number(row.vietu_sk), kaina: row.kaina == null ? null : Number(row.kaina),
    atsaukta: Boolean(row.atsaukta), tipo_pavadinimas: row.tipo_pavadinimas,
    treneris: row.treneris, mano: isTrainer && Number(row.fk_Naudotojas) === user.id,
  }));
  let types: TrainingType[] = [];
  if (isTrainer) {
    const [typeRows] = await pool.execute<RowDataPacket[]>('SELECT id_Treniruotes_tipas AS id, name FROM Treniruotes_tipas ORDER BY id_Treniruotes_tipas');
    types = typeRows.map(row => ({ id: Number(row.id), name: row.name }));
  }


let registeredIds: number[] = [];

if (!isTrainer) {
  const [registeredRows] = await pool.execute<RowDataPacket[]>(
    `SELECT DISTINCT ti.fk_Treniruotė AS id
     FROM Tvarkarascio_irasai ti
     JOIN Tvarkarasciai tv
       ON tv.id_Tvarkarastis = ti.fk_Tvarkarastis
     WHERE tv.fk_Naudotojas = ?
       AND ti.busena = 1`,
    [user.id]
  );

  registeredIds = registeredRows.map(row => Number(row.id));
}


  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.logo} href="/dashboard">Gym<span>−</span></Link>
          <Link className={styles.back} href="/dashboard">← Atgal į pradžią</Link>
        </div>
      </header>
      <main className={styles.main}>
        <h1>Treniruotės ir programos</h1>
        <p className={styles.subtitle}>{isTrainer ? 'Kurkite ir valdykite savo treniruotes.' : 'Peržiūrėkite trenerių sukurtas treniruotes.'}</p>
        <TrainingList trainings={trainings} types={types} isTrainer={isTrainer} registeredIds={registeredIds}/>
        {!isTrainer && (
          <section className={styles.demoSection}>
            <h2>Pavyzdinės programos</h2>
            <p className={styles.subtitle}>Demonstraciniai duomenys – rezervacijos šioje skiltyje dar nėra prijungtos prie duomenų bazės.</p>
            <div className={styles.grid}>
              {programs.map(program => (
                <Link href={`/treniruotes/${program.slug}`} key={program.slug} className={styles.card}>
                  <h2>{program.title}</h2>
                  <p className={styles.description}>{program.description}</p>
                  <div className={styles.cardFooter}>
                    <span className={styles.trainer}><span className={styles.avatar}>{program.initials}</span>{program.trainer}</span>
                    <span className={styles.detail}>Rinktis laiką →</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
