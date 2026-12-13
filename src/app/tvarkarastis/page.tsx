// src/app/tvarkarastis/page.tsx
import Link from "next/link";
import { getUser } from "@/lib/auth";
import pool from "@/lib/db";
import { redirect } from "next/navigation";
import styles from "./tvarkarastis.module.css";

export default async function TvarkarastisPage() {
  const user = await getUser();
  if (!user) redirect("/login");

  // Nuskaitome vartotojo sugeneruotus įrašus iš DB
  const [irasai]: any = await pool.execute(`
    SELECT 
      ti.data, 
      ti.pradzios_laikas, 
      ti.pabaigos_laikas, 
      ti.busena,
      t.pavadinimas as treniruotes_pavadinimas,
      t.aprasymas as treniruotes_aprasymas
    FROM Tvarkarascio_irasai ti
    JOIN Tvarkarasciai tv ON ti.fk_Tvarkarastis = tv.id_Tvarkarastis
    LEFT JOIN Treniruotes t ON ti.fk_Treniruotė = t.id_Treniruote
    WHERE tv.fk_Naudotojas = ?
    ORDER BY ti.data ASC, ti.pradzios_laikas ASC
  `, [user.id]);

  const daysMap: Record<string, string> = {
    "1": "Pirmadienis", "2": "Antradienis", "3": "Trečiadienis",
    "4": "Ketvirtadienis", "5": "Penktadienis", "6": "Šeštadienis", "0": "Sekmadienis"
  };

  // Sugrupuojame įrašus pagal savaitės dieną
  const sugrupuotiIrasai: Record<string, any[]> = {};
  
  irasai.forEach((irasas: any) => {
    const date = new Date(irasas.data);
    const dayName = daysMap[date.getDay().toString()];
    if (!sugrupuotiIrasai[dayName]) sugrupuotiIrasai[dayName] = [];
    sugrupuotiIrasai[dayName].push(irasas);
  });

  // Patikriname, ar apskritai yra bent vienas įrašas
  const arYraIrasu = irasai && irasai.length > 0;
  // Patikriname, ar yra bent viena tikra treniruotė (ne tuščias įrašas)
  const arYraTikruTreniruociu = irasai.some((i: any) => i.treniruotes_pavadinimas !== null);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.logo} href="/dashboard">
            Gym<span>−</span>
          </Link>
          <Link className={styles.back} href="/dashboard">
            ← Atgal į pradžią
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <h1>Savaitės tvarkaraštis</h1>
        <p className={styles.subtitle}>Jūsų sugeneruotas tvarkaraštis pagal anketą.</p>

        {!arYraIrasu ? (
          // 1. Jei apskritai nėra jokio sugeneruoto tvarkaraščio
          <div style={{ textAlign: "center", marginTop: "40px", padding: "40px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "8px" }}>
            <h2 style={{ fontSize: "1.5rem", marginBottom: "10px" }}>Neturite sugeneruoto tvarkaraščio</h2>
            <p style={{ color: "#aaa" }}>Grįžkite į pradžią ir spauskite „Sukurti tvarkaraštį pagal anketą“.</p>
          </div>
        ) : !arYraTikruTreniruociu ? (
          // 2. Jei tvarkaraštis sukurtas, bet jame nėra jokių treniruočių (mūsų back-end įrašė tuščią eilutę)
          <div style={{ textAlign: "center", marginTop: "40px", padding: "40px", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "8px", border: "1px solid rgba(255, 200, 0, 0.3)" }}>
            <div style={{ fontSize: "3rem", marginBottom: "10px" }}>📅</div>
            <h2 style={{ fontSize: "1.5rem", marginBottom: "10px", color: "#ffcc00" }}>Tvarkaraštis tuščias</h2>
            <p style={{ color: "#aaa", maxWidth: "500px", margin: "0 auto", lineHeight: "1.5" }}>
              Jūsų tvarkaraštis buvo sėkmingai sukurtas, tačiau šiuo metu sporto klube nėra treniruočių, atitinkančių jūsų anketos pasirinkimus (tipą ir laiką).
            </p>
            <Link 
              href="/dashboard" 
              style={{ display: "inline-block", marginTop: "20px", padding: "10px 20px", backgroundColor: "#3b82f6", color: "white", borderRadius: "6px", textDecoration: "none" }}
            >
              Grįžti į pradžią
            </Link>
          </div>
        ) : (
          // 3. Jei yra tikrų treniruočių – rodome gražų sąrašą
          Object.entries(sugrupuotiIrasai).map(([day, dienosIrasai]) => (
            <section key={day} className={styles.daySection}>
              <h2>{day}</h2>
              <div className={styles.grid}>
                {dienosIrasai.map((w, index) => {
                  // Praleidžiame tuščius įrašus (jei tokių pasitaikytų dienų grupavime)
                  if (!w.treniruotes_pavadinimas) return null;
                  
                  return (
                    <div key={index} className={styles.card}>
                      <div className={styles.cardTop}>
                        <span>{w.pradzios_laikas.slice(0,5)} - {w.pabaigos_laikas.slice(0,5)}</span>
                        <span className={styles.places}>
                          {w.busena === 1 ? "Suplanuota" : w.busena === 2 ? "Įvykdyta" : "Atšaukta"}
                        </span>
                      </div>
                      <h3>{w.treniruotes_pavadinimas}</h3>
                      <p>{w.treniruotes_aprasymas || "Treniruotės aprašymas nerastas."}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}