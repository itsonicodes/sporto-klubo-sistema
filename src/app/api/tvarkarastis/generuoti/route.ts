import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import pool from "@/lib/db";

export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Neprisijungęs" }, { status: 401 });

  try {
    // 1. Gauname anketą
    const [apklausos]: any = await pool.execute(
      "SELECT * FROM Apklausos WHERE fk_Naudotojas = ?", 
      [user.id]
    );

    if (apklausos.length === 0) {
      return NextResponse.json({ error: "Pirmiausia užpildykite anketą profilyje." }, { status: 400 });
    }

    const anketa = apklausos[0];
    const frequency = Number(anketa.treniruocių_daznis) || 3; // Pataisytas stulpelio pavadinimas!
    const megstamasTipas = anketa.megstama_treniruotė; 
    const megstamasLaikas = anketa.megstamas_laikas;   

    // 2. Gauname tipo ID
    const [tipai]: any = await pool.execute(
      "SELECT id_Treniruotes_tipas FROM Treniruotes_tipas WHERE name = ?",
      [megstamasTipas]
    );

    if (tipai.length === 0) {
      return NextResponse.json({ error: `Nerastas treniruočių tipas „${megstamasTipas}“.` }, { status: 400 });
    }

    const tipoId = tipai[0].id_Treniruotes_tipas;

    // 3. Nustatome laiko intervalą
    let laikoSąlyga = "";
    if (megstamasLaikas === "Ryte") {
      laikoSąlyga = "AND TIME(pradzia) >= '06:00:00' AND TIME(pradzia) < '12:00:00'";
    } else if (megstamasLaikas === "Dieną") {
      laikoSąlyga = "AND TIME(pradzia) >= '12:00:00' AND TIME(pradzia) < '18:00:00'";
    } else if (megstamasLaikas === "Vakare") {
      laikoSąlyga = "AND TIME(pradzia) >= '17:00:00' AND TIME(pradzia) < '23:59:59'";
    }

    // 4. Ieškome treniruočių (IŠTRINAME CURDATE(), kad nebeliktų datų problemų)
    let [treniruotes]: any = await pool.execute(
      `SELECT id_Treniruote, pradzia, pabaiga 
       FROM Treniruotes 
       WHERE atsaukta = 0 AND tipas = ? ${laikoSąlyga}
       ORDER BY pradzia ASC`,
      [tipoId]
    );

    let warnings: string[] = [];

    // 5. Fallback: jei pagal laiką nieko nėra, imame visas to tipo treniruotes
    if (treniruotes.length === 0) {
      const [visosTreniruotes]: any = await pool.execute(
        `SELECT id_Treniruote, pradzia, pabaiga 
         FROM Treniruotes 
         WHERE atsaukta = 0 AND tipas = ?
         ORDER BY pradzia ASC`,
        [tipoId]
      );
      treniruotes = visosTreniruotes;
      
      if (treniruotes.length > 0) {
        warnings.push(`Neradome „${megstamasTipas}“ treniruočių ${megstamasLaikas.toLowerCase()} laiku, todėl į tvarkaraštį įtraukėme kitokiu laiku vykstančias treniruotes.`);
      }
    }

    // 6. Jei visai nėra jokių treniruočių
    if (treniruotes.length === 0) {
      return NextResponse.json({ 
        success: false,
        error: `Šiuo metu sporto klube apskritai nėra „${megstamasTipas}“ tipo treniruočių. Tvarkaraštis nebuvo sukurtas.` 
      }, { status: 400 });
    }

    // 7. Ištriname senus
    await pool.execute(
      "DELETE ti FROM Tvarkarascio_irasai ti JOIN Tvarkarasciai tv ON ti.fk_Tvarkarastis = tv.id_Tvarkarastis WHERE tv.fk_Naudotojas = ?",
      [user.id]
    );
    await pool.execute("DELETE FROM Tvarkarasciai WHERE fk_Naudotojas = ?", [user.id]);

    // 8. Nustatome savaitės datas (imame pirmąją rastą treniruotę kaip atspirties tašką)
    const pirmosTreniruotesData = new Date(treniruotes[0].pradzia);
    const dayOfWeek = pirmosTreniruotesData.getDay(); 
    const diffToMonday = pirmosTreniruotesData.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(pirmosTreniruotesData.setDate(diffToMonday));
    monday.setHours(0, 0, 0, 0); 
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const formatDate = (d: Date) => {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; 
    };

    // 9. Sukuriame tvarkaraštį
    const [tvarkarascioRezultatas]: any = await pool.execute(
      "INSERT INTO Tvarkarasciai (savaites_pradzia, savaites_pabaiga, sukurtas_automatiskai, sukurimo_data, fk_Naudotojas) VALUES (?, ?, ?, NOW(), ?)",
      [formatDate(monday), formatDate(sunday), 1, user.id]
    );
    
    const tvarkarastisId = tvarkarascioRezultatas.insertId;
    const values = [];
    const params = [];
    let pridetuIrasu = 0;

    // 10. Generuojame įrašus
    for (const treniruote of treniruotes) {
      if (pridetuIrasu >= frequency) break;

      const dateStr = treniruote.pradzia.split(" ")[0];
      const pradziosLaikas = treniruote.pradzia.split(" ")[1];
      const pabaigosLaikas = treniruote.pabaiga.split(" ")[1];

      const treniruotesData = new Date(dateStr + "T00:00:00");
      const treniruotesDiena = treniruotesData.getDay();
      const savaitesDiena = treniruotesDiena === 0 ? 7 : treniruotesDiena;

      const datosData = new Date(monday);
      datosData.setDate(monday.getDate() + (savaitesDiena - 1));

      values.push("(?, ?, ?, 1, ?, ?)");
      params.push(formatDate(datosData), pradziosLaikas, pabaigosLaikas, treniruote.id_Treniruote, tvarkarastisId);
      
      pridetuIrasu++;
    }

    // 11. Įrašome į DB
    if (values.length > 0) {
      await pool.execute(
        `INSERT INTO Tvarkarascio_irasai (data, pradzios_laikas, pabaigos_laikas, busena, fk_Treniruotė, fk_Tvarkarastis) VALUES ${values.join(", ")}`,
        params
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: `Tvarkaraštis sėkmingai sugeneruotas (${pridetuIrasu} treniruotės)!`,
      warnings: warnings.length > 0 ? warnings : undefined
    });

  } catch (error: any) {
    console.error("BENDRA KLAIDA:", error);
    return NextResponse.json({ error: "Klaida: " + error.message }, { status: 500 });
  }
}